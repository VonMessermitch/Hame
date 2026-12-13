/* voz40.js — reproductor de voces pregrabadas (Kokoro en local) para el HTML único.
 *
 * Aditivo: si no hay VOZ40.datos, no hace nada. Usa el AudioContext y el bus
 * maestro del juego (ac / AB()) si existen; si no, crea el suyo.
 *
 *   VOZ40.decir('koller_01')      -> reproduce ese clip
 *   VOZ40.porTexto('¡Vamos, recluta! ...') -> id o null
 *   VOZ40.engancharTalk()         -> engancha el reproductor a talk() y say() sin tocar subtítulos
 *
 * Integración: el build (v40/tools/build_v40.py) inyecta este archivo y
 * v40/data/voces_v40.js antes del arranque y llama a VOZ40.engancharTalk()
 * dentro de un try. No hace falta editar el HTML a mano.
 */
(function () {
  'use strict';
  var VOZ = window.VOZ40 || (window.VOZ40 = {});
  var cache = {}, ctx = null, ganancia = null, activo = null;
  var picos = {}, busVoz = null, duck = null, duckTimer = null;

  /* Comprime el clip a -3 dBFS aproximados: todas las líneas suenan parejas
     aunque Kokoro las haya generado con picos distintos. */
  var PICO_OBJETIVO = 0.7;
  function picoDe(buf) {
    var d = buf.getChannelData(0), p = 0, i = d.length;
    while (i--) { var v = d[i] < 0 ? -d[i] : d[i]; if (v > p) p = v; }
    return p;
  }

  function normalizar(t) {
    return String(t || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[«»¡!¿?.,;:"'()\[\]—–-]/g, ' ')
      .toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function audio() {
    /* El motor declara `let ac` (enlace global léxico, no propiedad de
       window): se usa ese contexto para compartir reloj y reanudación. */
    try { if (typeof ac === 'object' && ac && ac.decodeAudioData) return ac; } catch (e) {}
    if (window.ac && window.ac.decodeAudioData) return window.ac;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    return ctx;
  }
  VOZ.contexto = audio;

  function destino(ac) {
    var bus = null;
    try { if (typeof window.AB === 'function') bus = AB(); } catch (e) { bus = null; }
    if (!bus) { if (!ganancia) { ganancia = ac.createGain(); ganancia.gain.value = 1; ganancia.connect(ac.destination); } bus = ganancia; }
    return bus;
  }

  function b64aBytes(b64) {
    var bin = atob(b64), n = bin.length, out = new Uint8Array(n);
    for (var i = 0; i < n; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  var pend = {};
  /* Unificado: si el clip no está embebido (VOZ.datos[id] vacío), VOZ.files[id] da la URL de un mp3 suelto. */
  function desdeArchivo(id, url, ac, cb) {
    if (pend[id]) { pend[id].push(cb); return; }
    pend[id] = [cb];
    function fin(err, buf) { var l = pend[id] || []; delete pend[id]; for (var i = 0; i < l.length; i++) { try { l[i](err, buf); } catch (e) {} } }
    try {
      fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then(function (ab) { return new Promise(function (ok, no) { var p = ac.decodeAudioData(ab, ok, no); if (p && p.catch) p.catch(no); }); })
        .then(function (buf) { cache[id] = buf; fin(null, buf); })
        .catch(function () { fin(new Error('no se pudo cargar: ' + id)); });
    } catch (e) { fin(e); }
  }

  function decodificar(id, cb) {
    if (cache[id]) { cb(null, cache[id]); return; }
    var b64 = VOZ.datos && VOZ.datos[id];
    var ac = audio();
    if (!b64) {
      var url = VOZ.files && VOZ.files[id];
      if (!url) { cb(new Error('sin clip: ' + id)); return; }
      if (!ac) { cb(new Error('sin AudioContext')); return; }
      desdeArchivo(id, url, ac, cb); return;
    }
    if (!ac) { cb(new Error('sin AudioContext')); return; }
    ac.decodeAudioData(b64aBytes(b64).buffer, function (buf) {
      cache[id] = buf;
      try { picos[id] = picoDe(buf); } catch (e) { picos[id] = 0; }
      cb(null, buf);
    }, function () { cb(new Error('no se pudo decodificar: ' + id)); });
  }

  /* Precarga (pantalla de carga): descarga y decodifica los clips pedidos, con progreso real. */
  VOZ.precargar = function (ids, onProg, conc) {
    return new Promise(function (resolve) {
      ids = (ids || []).filter(function (i) { return !cache[i]; });
      var total = ids.length, hechos = 0, ok = 0, i = 0, vivos = 0; conc = conc || 4;
      if (!total) { resolve({ total: 0, ok: 0 }); return; }
      function paso() {
        while (vivos < conc && i < total) {
          (function (id) {
            vivos++;
            decodificar(id, function (err) { vivos--; hechos++; if (!err) ok++; if (onProg) { try { onProg(hechos, total); } catch (e) {} } if (hechos >= total) resolve({ total: total, ok: ok }); else paso(); });
          })(ids[i++]);
        }
      }
      paso();
    });
  };
  VOZ.idsArchivo = function (prefijos) {
    var out = [], f = VOZ.files || {};
    for (var k in f) { if (!prefijos || !prefijos.length) { out.push(k); continue; } for (var j = 0; j < prefijos.length; j++) if (k.indexOf(prefijos[j]) === 0) { out.push(k); break; } }
    return out;
  };
  VOZ._cache = cache;

  VOZ.porTexto = function (texto) {
    if (!VOZ.texto) return null;
    return VOZ.texto[normalizar(texto)] || null;
  };

  /* Atenúa la música y el ambiente mientras habla una voz (ducking -6 dB) y
     los devuelve al terminar. Solo toca el bus maestro; la voz va aparte. */
  function bajarFondo(ac) {
    if (duck) return;
    try {
      if (typeof window.AB !== 'function') return;
      var bus = AB();
      if (!bus || !bus.gain) return;
      duck = { bus: bus, valor: bus.gain.value, t: ac.currentTime };
      bus.gain.cancelScheduledValues(ac.currentTime);
      bus.gain.setTargetAtTime(duck.valor * 0.5, ac.currentTime, 0.06);
    } catch (e) { duck = null; }
  }
  function subirFondo(ac) {
    if (!duck) return;
    try {
      var t = ac.currentTime;
      duck.bus.gain.cancelScheduledValues(t);
      duck.bus.gain.setTargetAtTime(duck.valor, t, 0.12);
    } catch (e) {}
    duck = null;
  }

  /* El subtítulo dura lo que dura la voz: nunca se corta una frase a mitad. */
  function sostenerSubtitulo(dur, durPedida) {
    try {
      var e = document.getElementById('sub');
      if (!e || !e.textContent) return;
      if (e.style.opacity === '0' || e.style.opacity === '') return;
      var objetivo = dur + 0.6;
      /* Solo alarga: si el subtítulo ya duraba más que la voz, no lo acorta. */
      if (durPedida && objetivo <= durPedida) return;
      if (typeof subT !== 'undefined' && subT) clearTimeout(subT);
      subT = setTimeout(function () { e.style.opacity = 0; }, objetivo * 1000);
    } catch (err) {}
  }

  VOZ.decir = function (id, volumen, durPedida) {
    decodificar(id, function (err, buf) {
      if (err) return;
      var ac = audio(), src, g, bus;
      if (!ac) return;
      try { if (ac.state === 'suspended' && ac.resume) ac.resume(); } catch (e) {}
      src = ac.createBufferSource(); g = ac.createGain();
      src.buffer = buf;
      var p = picos[id] || 0, gan = p > 0.01 ? PICO_OBJETIVO / p : 1;
      gan = gan < 0.4 ? 0.4 : gan > 3 ? 3 : gan;
      var vol = volumen == null ? 1 : volumen;
      try { if (typeof G === 'object' && G && G.vol != null) vol *= G.vol; } catch (e) {}
      g.gain.value = gan * vol;
      /* La voz va directo a la salida, fuera del bus que se atenúa. */
      if (!busVoz) { busVoz = ac.createGain(); busVoz.connect(ac.destination); }
      bus = busVoz;
      src.connect(g); g.connect(bus);
      try { if (activo) { activo._fade = true; activo.stop(ac.currentTime + 0.08); } } catch (e) {}
      activo = src;
      if (duckTimer) { clearTimeout(duckTimer); duckTimer = null; }
      bajarFondo(ac);
      sostenerSubtitulo(buf.duration || 3, durPedida);
      src.onended = function () {
        if (activo !== src) return;
        activo = null;
        subirFondo(ac);
      };
      duckTimer = setTimeout(function () { if (!activo) subirFondo(ac); duckTimer = null; }, ((buf.duration || 3) + 0.4) * 1000);
      src.start();
    });
  };

  /* Precarga los clips en el primer gesto del jugador: la primera línea ya
     suena sin esperar a decodificar. */
  (function precargaAlTocar() {
    function quitar() {
      window.removeEventListener('pointerdown', arrancar, true);
      window.removeEventListener('keydown', arrancar, true);
    }
    function arrancar() {
      quitar();
      var ids = VOZ.datos ? Object.keys(VOZ.datos) : [];
      if (ids.length && VOZ.precargar) { try { VOZ.precargar(ids); } catch (e) {} }
    }
    window.addEventListener('pointerdown', arrancar, true);
    window.addEventListener('keydown', arrancar, true);
  })();

  /* Extrae el texto hablado de una línea de subtítulo. Acepta
     [hablante, texto, dur], {text}, o una cadena "Hablante: «texto»". */
  function textoDe(l) {
    if (typeof l === 'string') {
      var m = l.match(/«([^»]*)»/);
      return m ? m[1] : l;
    }
    if (Array.isArray(l)) return String(l[1] == null ? '' : l[1]);
    if (l && typeof l === 'object' && l.text != null) return String(l.text);
    return '';
  }

  /* Un clip por frase y ventana de 250 ms: evita que un mismo texto suene
     dos veces si el juego lo muestra por dos canales distintos. */
  VOZ._ultimo = null;
  function sonarTexto(texto, durPedida) {
    var id = VOZ.porTexto(texto);
    if (!id) return false;
    var ahora = Date.now();
    if (VOZ._ultimo && VOZ._ultimo.id === id && ahora - VOZ._ultimo.t < 250) return false;
    VOZ._ultimo = { id: id, t: ahora };
    VOZ.decir(id, null, durPedida);
    return true;
  }
  VOZ.sonarTexto = sonarTexto;
  VOZ.textoDe = textoDe;

  /* Engancha talk() (subtítulos de nivel) y say() (subtítulos de cinemática,
     que sayN13 compone como "Hablante: «texto»"). Nunca toca lo que se ve. */
  VOZ.engancharTalk = function () {
    if (VOZ._enganchado) return false;
    var enganchado = false;

    if (typeof window.talk === 'function' && !window.talk._voz40) {
      var talkOriginal = window.talk;
      window.talk = function () {
        try {
          var lineas = arguments[0];
          if (lineas && lineas.forEach) lineas.forEach(function (l) { sonarTexto(textoDe(l)); });
        } catch (e) {}
        return talkOriginal.apply(this, arguments);
      };
      window.talk._voz40 = true;
      enganchado = true;
    }

    if (typeof window.say === 'function' && !window.say._voz40) {
      var sayOriginal = window.say;
      window.say = function () {
        /* Primero el subtítulo (para que exista) y después la voz, que puede
           alargar su duración hasta el final del clip. */
        var r = sayOriginal.apply(this, arguments);
        try {
          var dur = typeof arguments[1] === 'number' ? arguments[1] : 0;
          for (var i = 0; i < arguments.length; i++) {
            if (typeof arguments[i] === 'string' && sonarTexto(textoDe(arguments[i]), dur)) break;
          }
        } catch (e) {}
        return r;
      };
      window.say._voz40 = true;
      enganchado = true;
    }

    VOZ._enganchado = enganchado;
    return enganchado;
  };

  VOZ.normalizar = normalizar;
})();
