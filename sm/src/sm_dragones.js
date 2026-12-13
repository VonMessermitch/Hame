/* SM.DR · DRAGONES · «El Último Bastión de Sarmiento» (nivel 23) · REUTILIZABLE
   ======================================================================================================
   Dragones del mundo de Aethrion para cualquier modo del motor (v50 / V.GAI): modelo propio (cuerpo del motor mkDraco10 +
   alas articuladas de tres tramos con membrana), jinete opcional, pasadas de ataque ANUNCIADAS (sombra roja en el suelo,
   rugido, aviso por callback), fuego en línea que queda ardiendo, aterrizaje sobre un punto elegido, daño por zonas
   (cabeza, cuerpo, ala izquierda, ala derecha), vuelo dañado (ala rota → aterrizaje forzoso; dos alas rotas o cuerpo a cero → caída
   abatida con humo y choque) y el Gran Dragón (estandarte, escolta y barra de jefe).

   TIPOS
     'celestial'  Dragón Celestial de Zheng-Hua (con pacto): lleva jinete, es AMIGO del bando 'zh' y ENEMIGO de todo lo demás.
     'salvaje'    Dragón salvaje atraído por el cristal: ataca a CUALQUIER bando (también a 'zh'), sin jinete.
     'gran'       Gran Dragón del almirante: celestial enorme con estandarte; trae escolta de celestiales (opts.escolta).

   API (todo en window.SM.DR; no depende del resto de SM salvo SM.emit/SM.warn si existen)
     SM.DR.spawn(tipo, x, y, z, opts) -> dragon          opts: {centro:[x,z], radio, alt, rider:false, escolta:n, hpK, vel, pasadas, aterrizar:[x,z,y]}
     SM.DR.list                                          dragones vivos o en caída (no los ya retirados)
     SM.DR.boss                                          el Gran Dragón activo o null
     SM.DR.tick(dt)                                      avanza todo (lo llama quien use el módulo, una vez por fotograma)
     SM.DR.hit(d, dmg, src, zona)                        daño directo; zona: 'cuerpo'|'cabeza'|'alaI'|'alaD' (por defecto 'cuerpo')
     SM.DR.splash(x,y,z,r,dmg,src)                       daño en esfera a todas las zonas dentro de r (explosiones, resonancia)
     SM.DR.hitscan(ox,oy,oz,dx,dy,dz,len,dmg,src)        rayo contra las zonas -> {d,zona,t} o null
     SM.DR.aterrizar(d, x, y, z)                         ordena aterrizar en un punto (p. ej. la muralla); despega solo
     SM.DR.clear()                                       quita todos
     SM.DR.hookEngine(fnActivo)                          engancha las balas del jugador (v9Hit) si fnActivo() es true
   CALLBACKS (asignables; todos opcionales)
     SM.DR.getTargets = function(){ return [{x,y,z,fac,ref}] }   objetivos posibles. fac 'zh' = amigos de los celestiales.
                                                                 Por defecto sólo el jugador (fac 'jugador').
     SM.DR.onDamage   = function(x,z,r,dmg,from,fuego){}         daño a no-jugadores (el que use el módulo mata soldados, etc.)
     SM.DR.onAviso    = function(d, texto, rumbo){}              pasada anunciada (texto listo para subtítulo/radio)
     SM.DR.groundY    = function(x,z){ return 0 }                altura del terreno (por defecto SM.W.groundY si existe)
     SM.DR.onFlame    = function(d, x, z){}                      un fuego nuevo encendido
   EVENTOS (SM.emit): 'dragon:aviso' {d}, 'dragon:abatido' {tipo,d}, 'dragon:jinete' {d}, 'dragon:ala' {d,lado}, 'dragon:aterrizo' {d}
   ====================================================================================================== */
(function () {
  'use strict';
  window.SM = window.SM || {};
  var SM = window.SM, T3 = window.THREE;
  if (!T3) { console.warn('[SM.DR] sin THREE'); return; }
  var DR = SM.DR = SM.DR || {};
  DR.list = []; DR.boss = null; DR.kills = 0; DR.fuegos = [];
  var scene_ = function () { try { return scene; } catch (e) { return null; } };
  var emit = function (ev, d) { try { if (SM.emit) SM.emit(ev, d); } catch (e) { } };
  var rnd = Math.random, PI = Math.PI, hyp = Math.hypot;
  function gY(x, z) { try { if (DR.groundY) return DR.groundY(x, z) || 0; if (SM.W && SM.W.groundY) return SM.W.groundY(x, z) || 0; } catch (e) { } return 0; }
  function sfx(f, d, t, v) { try { if (typeof snd === 'function') snd(f, d, t || 'sawtooth', v === undefined ? 0.1 : v); } catch (e) { } }
  function parts(x, y, z, c, n, l, s) { try { if (typeof burst === 'function') burst(x, y, z, c, n, l, s); } catch (e) { } }
  function plr() { try { return P.g.position; } catch (e) { return { x: 0, y: 0, z: 0 }; } }
  function dirName(dx, dz) { var a = Math.atan2(dx, -dz) * 180 / PI; return a > -45 && a <= 45 ? 'norte' : a > 45 && a <= 135 ? 'este' : a < -45 && a >= -135 ? 'oeste' : 'sur'; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function angDiff(a, b) { var d = ((b - a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return d; }

  /* ---------------------------------------------------------------- materiales y texturas compartidos */
  var TEX = null, MAT = {};
  function glowTex() {
    if (TEX) return TEX;
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,250,210,1)'); g.addColorStop(0.25, 'rgba(255,170,50,.85)'); g.addColorStop(0.6, 'rgba(220,60,10,.35)'); g.addColorStop(1, 'rgba(120,20,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); TEX = new T3.CanvasTexture(c); return TEX;
  }
  function fireSprite(s) {
    var m = new T3.SpriteMaterial({ map: glowTex(), blending: T3.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.9 });
    var sp = new T3.Sprite(m); sp.scale.setScalar(s || 3); return sp;
  }
  function smokeSprite() {
    if (!MAT.smoke) {
      var c = document.createElement('canvas'); c.width = c.height = 32; var x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 1, 16, 16, 15);
      g.addColorStop(0, 'rgba(40,36,34,.8)'); g.addColorStop(1, 'rgba(40,36,34,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); MAT.smoke = new T3.CanvasTexture(c);
    }
    var sp = new T3.Sprite(new T3.SpriteMaterial({ map: MAT.smoke, transparent: true, depthWrite: false, opacity: 0.7 })); sp.scale.setScalar(3); return sp;
  }

  /* ---------------------------------------------------------------- modelo: alas articuladas */
  function membrane(pts, col, op) {
    var g = new T3.BufferGeometry(), v = [], i;
    for (i = 1; i < pts.length - 1; i++) { v.push(pts[0][0], pts[0][1], pts[0][2], pts[i][0], pts[i][1], pts[i][2], pts[i + 1][0], pts[i + 1][1], pts[i + 1][2]); }
    g.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    return new T3.Mesh(g, new T3.MeshLambertMaterial({ color: col, side: T3.DoubleSide, transparent: op < 1, opacity: op || 1 }));
  }
  function bone(len, r, col, s) {
    var m = new T3.Mesh(new T3.CylinderGeometry(r * 0.7, r, len, 5), new T3.MeshLambertMaterial({ color: col }));
    m.rotation.z = PI / 2; m.position.x = s * len / 2; return m;
  }
  function makeWing(s, col, memCol, edge) {
    var sh = new T3.Group(), el = new T3.Group(), wr = new T3.Group();
    sh.add(bone(1.7, 0.13, col, s)); sh.add(membrane([[0, 0, -0.1], [s * 1.7, 0, 0], [s * 1.7, 0, -1.2], [0, 0, -1.5]], memCol));
    el.position.set(s * 1.7, 0, 0); sh.add(el);
    el.add(bone(1.6, 0.09, col, s)); el.add(membrane([[0, 0, 0], [s * 1.6, 0, 0], [s * 1.6, 0, -1.35], [0, 0, -1.2]], memCol));
    wr.position.set(s * 1.6, 0, 0); el.add(wr);
    var tips = [[s * 2.0, 0, 0.15], [s * 1.8, 0, -0.8], [s * 1.25, 0, -1.55]], i;
    for (i = 0; i < tips.length; i++) {
      var L = hyp(tips[i][0], tips[i][2]);
      var q = new T3.Mesh(new T3.BoxGeometry(0.06, 0.06, L), new T3.MeshLambertMaterial({ color: col })); q.position.set(tips[i][0] / 2, 0, tips[i][2] / 2); q.rotation.y = Math.atan2(tips[i][0], tips[i][2]); wr.add(q);
    }
    wr.add(membrane([[0, 0, -0.1], tips[0], tips[1], tips[2], [0, 0, -1.2]], shadeC(memCol, 1.12)));
    var edgeM = new T3.Mesh(new T3.BoxGeometry(1.7, 0.03, 0.05), new T3.MeshLambertMaterial({ color: edge })); edgeM.position.set(s * 1.0, 0.01, -1.45); el.add(edgeM);
    return { sh: sh, el: el, wr: wr, s: s };
  }
  function shadeC(c, k) { var r = ((c >> 16) & 255) * k, g = ((c >> 8) & 255) * k, b = (c & 255) * k; return (clamp(r, 0, 255) << 16) | (clamp(g, 0, 255) << 8) | clamp(b, 0, 255); }

  function bodyModel(tipo) {
    var K = { celestial: { kind: 'asalto', a: 0x8a2c22, b: 0x241210, mem: 0x5a1c18, edge: 0xd8b040, sc: 1.45 },
      salvaje: { kind: 'rastreo', a: 0x5a6258, b: 0x1c2018, mem: 0x3a3a34, edge: 0x8a8a70, sc: 1.5 },
      gran: { kind: 'pesado', a: 0x2a1a1c, b: 0x7a1a18, mem: 0x4a1218, edge: 0xe8c050, sc: 2.4 } }[tipo];
    var D = null;
    try { if (typeof mkDraco10 === 'function') { D = mkDraco10(K.kind, K.a, K.b); if (D.g.parent) D.g.parent.remove(D.g); var sh = D.g.children[D.g.children.length - 1]; if (sh && sh.rotation && sh.material === (typeof shM !== 'undefined' ? shM : null)) sh.visible = false; } } catch (e) { D = null; }
    var root = new T3.Group(), inner = new T3.Group(); root.add(inner);
    var o = { K: K, root: root, inner: inner, wings: [], D: D };
    if (D) {
      inner.add(D.g); o.bd = D.bd; o.head = D.head; o.jaw = D.jaw; o.neck = D.neck; o.tail = D.tail; o.legs = D.legs; o.base = D.s || 1; D.g.scale.setScalar(o.base);
      if (D.legs) D.legs.forEach(function (l) { l[0].visible = tipo === 'salvaje' ? true : false; });
    } else {
      /* respaldo: dragón de cajas, para que el módulo no dependa del motor */
      var bd = new T3.Group(); bd.position.y = 1.5; var m1 = new T3.Mesh(new T3.BoxGeometry(2, 1.6, 4), new T3.MeshLambertMaterial({ color: K.a })); bd.add(m1);
      var hd = new T3.Group(); hd.position.set(0, 1.4, 2.6); hd.add(new T3.Mesh(new T3.BoxGeometry(0.8, 0.7, 1.4), new T3.MeshLambertMaterial({ color: K.b }))); bd.add(hd);
      var tl = new T3.Mesh(new T3.BoxGeometry(0.6, 0.6, 3), new T3.MeshLambertMaterial({ color: K.a })); tl.position.set(0, 0, -3.5); bd.add(tl);
      inner.add(bd); o.bd = bd; o.head = hd; o.base = 1;
    }
    var k = K.sc / (o.base || 1); inner.scale.setScalar(K.sc); o.sc = K.sc;
    for (var sd = -1; sd <= 1; sd += 2) {
      var w = makeWing(sd, K.a, K.mem, K.edge); w.sh.position.set(sd * 0.7, 0.62, 0.75); (D ? D.bd : o.bd).add(w.sh); o.wings.push(w);
      w.hp = 0; w.max = 0; w.rota = false;
    }
    return o;
  }

  function banner() {
    var g = new T3.Group(), pole = new T3.Mesh(new T3.CylinderGeometry(0.05, 0.05, 4.2, 5), new T3.MeshLambertMaterial({ color: 0x3a2a18 })); pole.position.y = 2.1; g.add(pole);
    var c = document.createElement('canvas'); c.width = 128; c.height = 192; var x = c.getContext('2d');
    x.fillStyle = '#b01c1c'; x.fillRect(0, 0, 128, 192); x.strokeStyle = '#e8c050'; x.lineWidth = 5; x.strokeRect(5, 5, 118, 182);
    x.fillStyle = '#e8c050'; x.beginPath(); x.moveTo(30, 150); x.bezierCurveTo(20, 90, 60, 100, 70, 60); x.bezierCurveTo(80, 30, 100, 40, 98, 70); x.bezierCurveTo(96, 100, 60, 120, 82, 150); x.bezierCurveTo(60, 130, 50, 160, 30, 150); x.fill();
    x.fillStyle = '#b01c1c'; x.beginPath(); x.arc(86, 62, 4, 0, 7); x.fill();
    var cloth = new T3.Mesh(new T3.PlaneGeometry(1.5, 2.2), new T3.MeshLambertMaterial({ map: new T3.CanvasTexture(c), side: T3.DoubleSide })); cloth.position.set(0.8, 3.0, 0); cloth.rotation.y = 0; g.add(cloth); g.userData.cloth = cloth;
    return g;
  }
  function mkRider(sc) {
    var g = null;
    try { if (typeof mkSoldier === 'function') g = mkSoldier({ coat: 0x5a3a26, pants: 0x5f7184, hat: 'helm', hatC: 0x4e5a3c, trim: 0xc8322a, leather: 0x6a4424, scale: 0.62, pack: false }); } catch (e) { g = null; }
    if (!g) { g = new T3.Group(); var b = new T3.Mesh(new T3.BoxGeometry(0.5, 1.0, 0.4), new T3.MeshLambertMaterial({ color: 0x5a3a26 })); b.position.y = 0.7; g.add(b); var h = new T3.Mesh(new T3.BoxGeometry(0.3, 0.3, 0.3), new T3.MeshLambertMaterial({ color: 0xd2a679 })); h.position.y = 1.4; g.add(h); }
    if (g.parent) g.parent.remove(g);
    try { var u = g.userData; if (u && u.l1) { u.l1.rotation.x = -1.2; u.l2.rotation.x = -1.2; u.k1.rotation.x = 1.6; u.k2.rotation.x = 1.6; } } catch (e) { }
    /* sombra del soldado del motor: fuera */
    g.children.forEach(function (c) { if (c.rotation && Math.abs(c.rotation.x + 1.5708) < 0.01 && c.position.y < 0.1) c.visible = false; });
    return g;
  }

  /* ---------------------------------------------------------------- alta */
  var HP = { celestial: { cuerpo: 360, ala: 110, cabeza: 0 }, salvaje: { cuerpo: 300, ala: 100, cabeza: 0 }, gran: { cuerpo: 1900, ala: 520, cabeza: 0 } };
  var UID = 1;
  DR.spawn = function (tipo, x, y, z, opts) {
    opts = opts || {}; tipo = HP[tipo] ? tipo : 'celestial';
    var sc = scene_(); if (!sc) return null;
    var o = bodyModel(tipo), root = o.root, hk = opts.hpK || 1;
    var d = {
      id: UID++, tipo: tipo, fac: tipo === 'salvaje' ? 'salvaje' : 'zh', root: root, g: root, o: o, st: 'orbita', t: 0, hdg: opts.hdg !== undefined ? opts.hdg : rnd() * 6.28, vel: 0, vy: 0,
      cuerpo: HP[tipo].cuerpo * hk, cuerpoMax: HP[tipo].cuerpo * hk, alaI: HP[tipo].ala * hk, alaD: HP[tipo].ala * hk, alaMax: HP[tipo].ala * hk,
      centro: opts.centro || [x, z], radio: opts.radio || (tipo === 'gran' ? 150 : 110), alt: opts.alt || (tipo === 'gran' ? 72 : 48), dirOrb: rnd() < 0.5 ? 1 : -1, th: rnd() * 6.28,
      vmax: opts.vel || (tipo === 'gran' ? 30 : tipo === 'salvaje' ? 38 : 36), ph: rnd() * 6.28, flap: 1, bank: 0, pitchA: 0,
      pasadas: opts.pasadas === undefined ? 99 : opts.pasadas, pasadasHechas: 0, cd: opts.cd !== undefined ? opts.cd : 4 + rnd() * 3, plan: null, fuegoOn: false,
      danoPuesto: false, muerto: false, retirado: false, rider: null, escolta: [], lider: null, aterrizar: opts.aterrizar || null, tPos: 0, fire: [], humo: [], tag: opts.tag || '', hpK: hk, ult: null, golpes: 0
    };
    o.wings.forEach(function (w) { w.max = HP[tipo].ala * hk; w.hp = w.max; });
    sc.add(root); root.position.set(x, y, z);
    root.scale.setScalar(1);
    if (tipo !== 'salvaje' && opts.rider !== false) {
      d.rider = { g: mkRider(), hp: 60, alive: true };
      var rp = tipo === 'gran' ? [0, 1.1, -0.1] : [0, 1.05, 0.1];
      d.rider.g.position.set(rp[0], rp[1], rp[2]); d.rider.g.scale.multiplyScalar(tipo === 'gran' ? 1.0 : 0.9); o.bd.add(d.rider.g);
    }
    if (tipo === 'gran') { d.estandarte = banner(); d.estandarte.position.set(0, 1.0, -0.9); d.estandarte.scale.setScalar(1.0); o.bd.add(d.estandarte); DR.boss = d; }
    /* decoración sonora y visual */
    d.sombra = new T3.Mesh(new T3.CircleGeometry(1, 16), new T3.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }));
    d.sombra.rotation.x = -PI / 2; sc.add(d.sombra);
    DR.list.push(d);
    if (tipo === 'gran' && (opts.escolta | 0) > 0) {
      for (var i = 0; i < opts.escolta; i++) { var e = DR.spawn('celestial', x + (i ? 40 : -40), y - 6, z - 30 - i * 14, { centro: opts.centro, radio: 120, alt: 52 + i * 6, pasadas: 99, cd: 7 + i * 4, hdg: d.hdg }); if (e) { e.lider = d; d.escolta.push(e); } }
    }
    d.zonas = {};
    return d;
  };

  /* ---------------------------------------------------------------- zonas de daño */
  var _v = new T3.Vector3(), _w = new T3.Vector3();
  function zonePos(d, z, out) {
    var o = d.o, n = null;
    if (z === 'cuerpo') n = o.bd; else if (z === 'cabeza') n = o.head; else if (z === 'alaI') n = o.wings[0].el; else if (z === 'alaD') n = o.wings[1].el;
    if (!n) return out.copy(d.root.position);
    n.getWorldPosition(out); return out;
  }
  function zoneR(d, z) { var s = d.o.sc * (d.o.base || 1); return z === 'cuerpo' ? 2.1 * s : z === 'cabeza' ? 0.95 * s : 2.5 * s; }
  var ZN = ['cabeza', 'alaI', 'alaD', 'cuerpo'];
  function alive(d) { return !d.muerto && !d.retirado; }
  function hitable(d) { return !d.retirado && (!d.muerto || false); }

  DR.hitscan = function (ox, oy, oz, dx, dy, dz, len, dmg, src) {
    var best = null, i, j;
    for (i = 0; i < DR.list.length; i++) {
      var d = DR.list[i]; if (!hitable(d)) continue;
      d.root.updateMatrixWorld(true);
      for (j = 0; j < ZN.length; j++) {
        var zn = ZN[j]; if ((zn === 'alaI' && d.alaI <= 0) || (zn === 'alaD' && d.alaD <= 0)) continue;
        zonePos(d, zn, _v); var rx = _v.x - ox, ry = _v.y - oy, rz = _v.z - oz, t = rx * dx + ry * dy + rz * dz;
        t = clamp(t, 0, len); var px = ox + dx * t - _v.x, py = oy + dy * t - _v.y, pz = oz + dz * t - _v.z, r = zoneR(d, zn);
        if (px * px + py * py + pz * pz < r * r && (!best || t < best.t)) best = { d: d, zona: zn, t: t };
      }
    }
    if (best) { best.p = [ox + dx * best.t, oy + dy * best.t, oz + dz * best.t]; DR.hit(best.d, dmg, src, best.zona, best.p); }
    return best;
  };

  DR.splash = function (x, y, z, r, dmg, src, opts) {
    opts = opts || {}; var n = 0;
    DR.list.forEach(function (d) {
      if (!hitable(d)) return; d.root.updateMatrixWorld(true);
      ZN.forEach(function (zn) {
        if ((zn === 'alaI' && d.alaI <= 0) || (zn === 'alaD' && d.alaD <= 0)) return;
        zonePos(d, zn, _v); var dd = hyp(_v.x - x, _v.y - y, _v.z - z) - zoneR(d, zn) * 0.6;
        if (dd < r) { var k = 1 - clamp(dd, 0, r) / r * (opts.falloff === undefined ? 0.6 : opts.falloff); if (zn === 'cabeza' || (zn === 'cuerpo' && opts.noCuerpo)) return; DR.hit(d, dmg * k, src, zn, [x, y, z]); n++; }
      });
    });
    return n;
  };

  DR.hit = function (d, dmg, src, zona, p) {
    if (!d || d.retirado || dmg <= 0) return;
    zona = zona || 'cuerpo';
    d.golpes++; d.ult = src || null;
    var fx = p || [d.root.position.x, d.root.position.y + 1.5, d.root.position.z];
    parts(fx[0], fx[1], fx[2], 0xff7a3a, 4, 0.3, 4);
    if (d.muerto) { return; }
    if (zona === 'cabeza') { dmg *= 1.6; zona = 'cuerpo'; }
    if (zona === 'alaI' || zona === 'alaD') {
      var k = zona === 'alaI' ? 'alaI' : 'alaD'; if (d[k] <= 0) { dmg *= 0.3; zona = 'cuerpo'; }
      else {
        d[k] -= dmg; if (d[k] <= 0) { d[k] = 0; romperAla(d, zona === 'alaI' ? 0 : 1); }
        d.cuerpo -= dmg * 0.18;
      }
    }
    if (zona === 'cuerpo') d.cuerpo -= dmg;
    if (d.cuerpo <= 0) return abatir(d, 'cuerpo');
    if (d.alaI <= 0 && d.alaD <= 0) return abatir(d, 'alas');
    /* jinete: a un dragón con el jinete herido se le ve el castigo; tiros al cuerpo pueden alcanzarlo */
    if (d.rider && d.rider.alive && zona === 'cuerpo' && rnd() < 0.18) { d.rider.hp -= dmg * 0.5; if (d.rider.hp <= 0) matarJinete(d); }
    if (d.st === 'posado') { d.tPos += 0.8; }
  };
  function romperAla(d, i) {
    var w = d.o.wings[i]; w.rota = true; w.wr.visible = false; w.el.rotation.z = -w.s * 1.3; w.sh.rotation.z = -w.s * 0.6;
    parts(d.root.position.x, d.root.position.y + 2, d.root.position.z, 0xaa3322, 12, 0.7, 6); sfx(120, 0.4, 'square', 0.1);
    emit('dragon:ala', { d: d, lado: i ? 'derecha' : 'izquierda' });
    if (d.alaI <= 0 !== d.alaD <= 0 && !d.muerto && d.st !== 'caida') { d.forzoso = true; if (d.st !== 'posado') { d.st = 'forzoso'; d.t = 0; } }
  }
  function matarJinete(d) {
    if (!d.rider || !d.rider.alive) return; d.rider.alive = false; d.rider.g.visible = false; emit('dragon:jinete', { d: d });
    parts(d.root.position.x, d.root.position.y + 2.5, d.root.position.z, 0xaa1a14, 10, 0.6, 5);
    /* sin jinete el pacto se rompe: el dragón se ofusca y se retira (el Gran Dragón sigue: el estandarte lo sostiene) */
    if (d.tipo === 'celestial') { d.furia = true; d.pasadas = Math.min(d.pasadas, d.pasadasHechas + 1); }
  }
  function abatir(d, causa) {
    if (d.muerto) return; d.muerto = true; d.st = 'caida'; d.t = 0; d.vy = Math.min(d.vy, -2); d.spin = (rnd() < 0.5 ? -1 : 1) * (1.2 + rnd()); d.fuegoOn = false;
    DR.kills++; if (DR.boss === d) { /* el jefe sigue en la lista hasta el choque */ }
    sfx(60, 1.2, 'sawtooth', 0.16); sfx(95, 0.9, 'square', 0.09);
    emit('dragon:abatido', { tipo: d.tipo, d: d, causa: causa });
    if (d.estandarte) d.estandarte.visible = true;
  }

  /* ---------------------------------------------------------------- objetivos */
  function targets() {
    var arr = [];
    try { if (DR.getTargets) arr = DR.getTargets() || []; } catch (e) { arr = []; }
    if (!arr.length) { var p = plr(); arr = [{ x: p.x, y: p.y, z: p.z, fac: 'jugador', ref: 'jugador' }]; }
    return arr;
  }
  function pickTarget(d) {
    var arr = targets(), c = d.centro, best = null, bs = 1e9, p = plr();
    for (var i = 0; i < arr.length; i++) {
      var a = arr[i];
      if (d.fac === 'zh' && a.fac === 'zh') continue;           /* un celestial no ataca a los suyos */
      var dc = hyp(a.x - c[0], a.z - c[1]), dp = hyp(a.x - p.x, a.z - p.z);
      var s = dc * 0.6 + dp * 0.5 + rnd() * 60 - (a.fac === 'jugador' ? 25 : 0) - (a.peso || 0);
      if (d.tipo === 'salvaje' && dc > 420 && dp > 280) continue; /* los salvajes no cruzan medio mapa */
      if (s < bs) { bs = s; best = a; }
    }
    return best;
  }

  /* ---------------------------------------------------------------- pasada anunciada */
  function planPasada(d, tg) {
    var gx = tg.x, gz = tg.z, p = d.root.position;
    var ang = Math.atan2(gx - p.x, gz - p.z) + (rnd() - 0.5) * 1.2;
    if (d.tipo === 'gran') ang = Math.atan2(gx - p.x, gz - p.z) + (rnd() - 0.5) * 0.7;
    var dx = Math.sin(ang), dz = Math.cos(ang), L0 = d.tipo === 'gran' ? 210 : 150, L1 = d.tipo === 'gran' ? 220 : 170;
    var A = [gx - dx * L0, gz - dz * L0], B = [gx + dx * L1, gz + dz * L1];
    var altA = d.tipo === 'gran' ? 62 : 52, alt0 = (d.tipo === 'gran' ? 20 : 15), g0 = gY(gx, gz);
    return { A: A, B: B, dx: dx, dz: dz, len: L0 + L1, ti: L0, tg: tg, alt0: g0 + alt0, altA: altA + g0, f0: 0.36, f1: 0.62, tgx: gx, tgz: gz, s: 0, g0: g0, strip: null, avisoT: d.tipo === 'salvaje' ? 1.7 : 3.4 };
  }
  function mkStrip(plan, col) {
    var sc = scene_(), len = plan.len, m = new T3.Mesh(new T3.PlaneGeometry(1, 1), new T3.MeshBasicMaterial({ color: col || 0xff2a14, transparent: true, opacity: 0.35, depthWrite: false, side: T3.DoubleSide }));
    m.rotation.x = -PI / 2; m.rotation.z = 0; var grp = new T3.Group(); grp.add(m); m.scale.set(8, len * 0.5, 1); m.rotation.order = 'YXZ'; m.rotation.set(-PI / 2, 0, 0);
    grp.position.set((plan.A[0] + plan.B[0]) / 2 + 0, plan.g0 + 0.5, (plan.A[1] + plan.B[1]) / 2); grp.rotation.y = Math.atan2(plan.dx, plan.dz);
    /* la franja se dibuja sólo sobre el tramo de fuego (desde 25% hasta 75% del recorrido) */
    var a = len * 0.28, b = len * 0.70; m.scale.set(8, b - a, 1); m.position.z = ((plan.A[1] + plan.B[1]) / 2 * 0) + ((a + b) / 2 - len / 2);
    sc.add(grp); return grp;
  }
  function iniciarAviso(d) {
    var tg = pickTarget(d); if (!tg) { d.cd = 2; return; }
    d.plan = planPasada(d, tg); d.st = 'aviso'; d.t = 0;
    d.plan.strip = mkStrip(d.plan, d.fac === 'salvaje' ? 0xe0a020 : 0xff2a14);
    var txt = d.tipo === 'gran' ? '¡EL GRAN DRAGÓN prepara una pasada por el ' + dirName(d.plan.A[0] - tg.x, d.plan.A[1] - tg.z) + '!' : d.tipo === 'salvaje' ? '¡Dragón salvaje por el ' + dirName(d.plan.A[0] - tg.x, d.plan.A[1] - tg.z) + '!' : '¡Dragón sobre el ' + dirName(d.plan.A[0] - tg.x, d.plan.A[1] - tg.z) + '! ¡Cubran!';
    sfx(d.tipo === 'gran' ? 48 : 85, 1.1, 'sawtooth', 0.2); sfx(d.tipo === 'gran' ? 70 : 130, 0.8, 'square', 0.08);
    try { if (DR.onAviso) DR.onAviso(d, txt, dirName(d.plan.A[0] - tg.x, d.plan.A[1] - tg.z), tg); } catch (e) { }
    emit('dragon:aviso', { d: d, texto: txt });
  }

  /* ---------------------------------------------------------------- fuego */
  var firePool = [];
  function encender(d, x, z, big) {
    var sc = scene_(); if (!sc) return;
    var f = firePool.pop(); if (!f) { f = { sp: fireSprite(big ? 5 : 3.5), t: 0 }; }
    f.sp.scale.setScalar(big ? 6 : 4); f.sp.position.set(x, gY(x, z) + 1.4, z); f.t = big ? 7 : 5; f.max = f.t; f.r = big ? 4.6 : 3.6; f.d = d; f.sp.material.opacity = 0.95; f.dmg = d && d.tipo === 'gran' ? 14 : 9;
    sc.add(f.sp); DR.fuegos.push(f); try { if (DR.onFlame) DR.onFlame(d, x, z); } catch (e) { }
  }
  function fuegoTick(dt) {
    var p = plr();
    for (var i = DR.fuegos.length - 1; i >= 0; i--) {
      var f = DR.fuegos[i]; f.t -= dt; var k = f.t / f.max;
      f.sp.material.opacity = clamp(k * 1.3, 0, 0.95) * (0.8 + 0.2 * Math.sin(f.t * 22 + i)); f.sp.scale.setScalar(f.r * (1.1 + 0.25 * Math.sin(f.t * 14 + i)) * (0.5 + 0.5 * clamp(k * 2, 0, 1)));
      f.sp.position.y += Math.sin(f.t * 9 + i) * dt * 0.4;
      /* daño por segundos: al jugador y a los demás (callback) */
      f.acc = (f.acc || 0) + dt;
      if (f.acc >= 0.4) {
        var a = f.acc; f.acc = 0;
        var dd = hyp(p.x - f.sp.position.x, p.z - f.sp.position.z);
        if (dd < f.r && Math.abs(p.y + 1 - f.sp.position.y) < 4) { try { if (typeof hitP === 'function') hitP(f.dmg * a * 1.6); } catch (e) { } }
        try { if (DR.onDamage) DR.onDamage(f.sp.position.x, f.sp.position.z, f.r, f.dmg * a * 2.2, f.d && f.d.fac, true); } catch (e) { }
      }
      if (f.t <= 0) { if (f.sp.parent) f.sp.parent.remove(f.sp); DR.fuegos.splice(i, 1); firePool.push(f); }
    }
  }

  /* ---------------------------------------------------------------- aterrizaje */
  DR.aterrizar = function (d, x, y, z) { if (!d || d.muerto) return; d.land = { x: x, y: y, z: z }; d.st = 'aterriza'; d.t = 0; };

  /* ---------------------------------------------------------------- movimiento */
  function steer(d, dt, wx, wy, wz, speed, turn, climb) {
    var p = d.root.position, dx = wx - p.x, dz = wz - p.z, want = Math.atan2(dx, dz), da = angDiff(d.hdg, want), mx = (turn || 1.2) * dt;
    var step = clamp(da, -mx, mx); d.hdg += step; d.bank += (clamp(step / dt * 0.45, -0.7, 0.7) - d.bank) * Math.min(1, dt * 3);
    d.vel += (speed - d.vel) * Math.min(1, dt * 1.2);
    var hz = d.vel, vy = clamp((wy - p.y) * 1.1, -(climb || 18), (climb || 18)); d.vy += (vy - d.vy) * Math.min(1, dt * 2.2);
    p.x += Math.sin(d.hdg) * hz * dt; p.z += Math.cos(d.hdg) * hz * dt; p.y += d.vy * dt;
    d.pitchA += (clamp(-d.vy / Math.max(8, d.vel), -0.7, 0.7) - d.pitchA) * Math.min(1, dt * 3);
  }

  function orbitar(d, dt, speedK) {
    var c = d.centro; if (typeof c === 'function') c = c();
    if (d.lider && !d.lider.muerto) c = [d.lider.root.position.x, d.lider.root.position.z];
    var p = d.root.position, cx = c[0], cz = c[1], ang = Math.atan2(p.x - cx, p.z - cz), R = d.radio;
    var da = (d.dirOrb) * 0.55; var tx = cx + Math.sin(ang + da) * R, tz = cz + Math.cos(ang + da) * R;
    var ty = gY(cx, cz) + d.alt + Math.sin(d.ph * 0.4) * 5;
    steer(d, dt, tx, ty, tz, d.vmax * (speedK || 0.85), 1.1);
  }

  function animar(d, dt) {
    var o = d.o, vol = d.st === 'posado' ? 0.18 : d.st === 'caida' ? 0.5 : 1, ratio = clamp(d.vel / 34, 0.3, 1.2);
    d.ph += dt * (d.st === 'posado' ? 2.2 : d.st === 'aterriza' || d.st === 'despega' || d.st === 'forzoso' ? 9 : 4.2 + 2.2 * (1 - ratio));
    var A = d.st === 'posado' ? 0.35 : d.st === 'caida' ? 0.9 : (d.st === 'pasada' ? 0.28 : 0.5), ph = d.ph;
    o.wings.forEach(function (w, i) {
      if (w.rota) { return; }
      var s = w.s, glide = (d.st === 'orbita' || d.st === 'pasada' || d.st === 'aviso') && Math.sin(ph * 0.25) > 0.35 ? 0.12 : 1;
      var folded = d.st === 'posado' ? 1 : 0;
      w.sh.rotation.z = s * (Math.sin(ph) * A * glide + (folded ? 0.65 : 0.12));
      w.el.rotation.z = s * (Math.sin(ph - 0.9) * A * 0.75 * glide - (folded ? 1.1 : 0));
      w.wr.rotation.z = s * (Math.sin(ph - 1.8) * A * 0.55 * glide - (folded ? 0.6 : 0));
      w.sh.rotation.x = folded ? 0.0 : -0.05 * Math.sin(ph);
    });
    var roll = d.bank, root = d.root;
    root.rotation.set(0, d.hdg, 0); d.o.inner.rotation.set(d.pitchA, 0, -roll * 1.0);
    if (d.st === 'caida') { d.o.inner.rotation.z += d.spin * d.t * 0.8; d.o.inner.rotation.x += 0.4 + d.t * 0.2; }
    if (o.jaw) { o.jaw.rotation.x = d.fuegoOn ? 0.5 + 0.15 * Math.sin(d.ph * 5) : (d.st === 'aviso' ? 0.3 : 0.05 + 0.05 * Math.sin(d.ph)); }
    if (o.neck) { o.neck.rotation.x = -0.35 + (d.fuegoOn ? 0.5 : 0) + Math.sin(d.ph * 0.5) * 0.05; }
    if (o.tail) o.tail.forEach(function (t, i) { t.rotation.y = Math.sin(d.ph * 0.7 - i * 0.8) * 0.18 * (d.st === 'posado' ? 2 : 1); t.rotation.x = (d.st === 'caida' ? 0.2 : 0) + d.pitchA * -0.1; });
    if (o.legs && d.tipo === 'salvaje') o.legs.forEach(function (l) { l[0].visible = d.st === 'posado' || d.st === 'aterriza'; });
    if (d.estandarte) { var cl = d.estandarte.userData.cloth; if (cl) { cl.rotation.y = Math.sin(d.ph * 1.7) * 0.25; } }
    /* sombra en el suelo */
    var p = root.position, gy = gY(p.x, p.z), h = Math.max(0, p.y - gy), s = (d.tipo === 'gran' ? 9 : 5) * (1 + h * 0.012);
    d.sombra.position.set(p.x, gy + 0.25, p.z); d.sombra.scale.set(s, s * 1.7, 1); d.sombra.rotation.z = -d.hdg; d.sombra.material.opacity = clamp(0.38 - h * 0.003, 0.08, 0.38);
    d.sombra.visible = d.st !== 'caida' || d.t < 3;
  }

  /* ---------------------------------------------------------------- fuego en línea: boca -> suelo */
  function respirar(d, dt) {
    var pl = d.plan, p = d.root.position, k = pl.s / pl.len, on = k >= pl.f0 && k <= pl.f1;
    d.fuegoOn = on;
    if (!on) return;
    d.fx = (d.fx || 0) - dt;
    /* la franja de fuego va delante del dragón: punto del suelo adelantado según la velocidad */
    var ah = Math.max(6, (p.y - pl.g0) * 0.9), gx = p.x + Math.sin(d.hdg) * ah, gz = p.z + Math.cos(d.hdg) * ah;
    if (d.fx <= 0) { d.fx = d.tipo === 'gran' ? 0.07 : 0.1; encender(d, gx + (rnd() - 0.5) * 2, gz + (rnd() - 0.5) * 2, d.tipo === 'gran'); if (d.tipo === 'gran') { encender(d, gx + Math.cos(d.hdg) * 5, gz - Math.sin(d.hdg) * 5, false); encender(d, gx - Math.cos(d.hdg) * 5, gz + Math.sin(d.hdg) * 5, false); } }
    /* chorro visible: sprites entre la boca y el suelo */
    d.chorro = d.chorro || [];
    var sc = scene_(); while (d.chorro.length < 7) { var s = fireSprite(2.6); sc.add(s); d.chorro.push(s); }
    var hp = _w; if (d.o.head) d.o.head.getWorldPosition(hp); else hp.copy(p);
    for (var i = 0; i < d.chorro.length; i++) { var u = (i + 0.5) / d.chorro.length, c = d.chorro[i]; c.visible = true; c.position.set(hp.x + (gx - hp.x) * u + (rnd() - 0.5) * u * 1.8, hp.y + (gY(gx, gz) + 1.2 - hp.y) * u, hp.z + (gz - hp.z) * u + (rnd() - 0.5) * u * 1.8); c.scale.setScalar(1.6 + u * 4.5); c.material.opacity = 0.9 - u * 0.25; }
    if (d.fx > 0.0 && rnd() < 0.5) sfx(180 + rnd() * 60, 0.12, 'sawtooth', 0.025);
  }
  function apagarChorro(d) { if (d.chorro) d.chorro.forEach(function (c) { c.visible = false; }); }

  /* ---------------------------------------------------------------- IA por dragón */
  function ia(d, dt) {
    var p = d.root.position, g = gY(p.x, p.z);
    d.t += dt; d.cd -= dt;
    if (d.st === 'orbita' || d.st === 'despega') {
      orbitar(d, dt);
      if (d.st === 'despega' && p.y > g + d.alt * 0.7) d.st = 'orbita';
      if (d.st === 'orbita' && d.cd <= 0 && d.pasadasHechas < d.pasadas && !d.forzoso) iniciarAviso(d);
      if (d.st === 'orbita' && d.pasadasHechas >= d.pasadas) { d.st = 'huye'; d.t = 0; }
      if (d.aterrizar && d.st === 'orbita' && d.pasadasHechas >= 1 && d.tipo !== 'salvaje') { var a = d.aterrizar; d.aterrizar = null; DR.aterrizar(d, a[0], a[2] !== undefined ? a[2] : gY(a[0], a[1]), a[1]); }
    } else if (d.st === 'aviso') {
      /* se coloca en el punto de entrada mientras suena el aviso */
      var pl = d.plan; steer(d, dt, pl.A[0], pl.altA, pl.A[1], d.vmax, 1.6);
      if (pl.strip) pl.strip.children[0].material.opacity = 0.18 + 0.2 * Math.abs(Math.sin(d.t * 7));
      var da = hyp(p.x - pl.A[0], p.z - pl.A[1]);
      if (d.t >= pl.avisoT && da < 70 || d.t > pl.avisoT + 6) { d.st = 'pasada'; d.t = 0; pl.s = hyp(p.x - pl.A[0], p.z - pl.A[1]) * 0; pl.s = Math.max(0, (p.x - pl.A[0]) * pl.dx + (p.z - pl.A[1]) * pl.dz); sfx(100, 0.5, 'sawtooth', 0.15); }
    } else if (d.st === 'pasada') {
      var pl2 = d.plan, sp = d.vmax * (d.tipo === 'gran' ? 1.12 : 1.25);
      pl2.s = Math.max(pl2.s, (p.x - pl2.A[0]) * pl2.dx + (p.z - pl2.A[1]) * pl2.dz);
      var kk = pl2.s / pl2.len, ah = Math.min(pl2.len, pl2.s + 60);
      var wx = pl2.A[0] + pl2.dx * ah, wz = pl2.A[1] + pl2.dz * ah;
      var ty = kk < 0.5 ? pl2.altA + (pl2.alt0 - pl2.altA) * clamp(kk / 0.36, 0, 1) : pl2.alt0 + (pl2.altA - pl2.alt0 + 8) * clamp((kk - 0.62) / 0.38, 0, 1);
      steer(d, dt, wx, ty, wz, sp, 2.4, 30);
      respirar(d, dt);
      if (pl2.strip) pl2.strip.children[0].material.opacity = Math.max(0.05, pl2.strip.children[0].material.opacity - dt * 0.12);
      if (kk >= 0.99 || d.t > 14) { d.pasadasHechas++; d.st = 'orbita'; d.fuegoOn = false; apagarChorro(d); if (pl2.strip) { scene_().remove(pl2.strip); pl2.strip = null; } d.plan = null; d.cd = (d.tipo === 'gran' ? 7.5 : d.tipo === 'salvaje' ? 6 : 8) + rnd() * 4; }
    } else if (d.st === 'aterriza') {
      var L = d.land, dl = hyp(L.x - p.x, L.z - p.z), hy = Math.max(L.y, 0);
      steer(d, dt, L.x, dl > 40 ? L.y + Math.min(30, dl * 0.4) : L.y + 0.3, L.z, dl > 40 ? d.vmax * 0.8 : Math.max(5, dl * 0.4), 1.4, 14);
      if (dl < 6 && p.y < L.y + 2.5) { d.st = 'posado'; d.t = 0; d.tPos = 0; d.vel = 0; d.vy = 0; p.set(L.x, L.y, L.z); d.cd = 2; sfx(50, 0.6, 'square', 0.14); try { if (typeof shake !== 'undefined') shake = Math.max(shake, 1.2); } catch (e) { } emit('dragon:aterrizo', { d: d }); }
      if (d.t > 40) { d.st = 'orbita'; }
    } else if (d.st === 'posado') {
      d.vel = 0; d.vy = 0; var pp = plr();
      var dp = hyp(pp.x - p.x, pp.z - p.z); var toP = Math.atan2(pp.x - p.x, pp.z - p.z);
      var best = null, bd2 = 40; targets().forEach(function (a) { if (d.fac === 'zh' && a.fac === 'zh') return; var q = hyp(a.x - p.x, a.z - p.z); if (q < bd2) { bd2 = q; best = a; } });
      if (best) d.hdg += clamp(angDiff(d.hdg, Math.atan2(best.x - p.x, best.z - p.z)), -1.5 * dt, 1.5 * dt);
      /* llamarada corta al más cercano */
      d.fx = (d.fx || 0) - dt;
      if (best && d.fx <= 0 && d.cd <= 0) { d.cd = 3.2 + rnd() * 2; d.fuegoOn = true; d.fx = 0.5; sfx(110, 0.6, 'sawtooth', 0.14); for (var q = 0; q < 6; q++) { var u = 7 + q * 2.4; encender(d, p.x + Math.sin(d.hdg) * u + (rnd() - 0.5) * 3, p.z + Math.cos(d.hdg) * u + (rnd() - 0.5) * 3, false); } setTimeout(function () { d.fuegoOn = false; }, 700); }
      if (d.t > (d.forzoso ? 28 : 16 + (d.tipo === 'gran' ? 6 : 0)) && !d.forzoso) { d.st = 'despega'; d.t = 0; d.vel = 8; }
      if (d.forzoso && d.t > 30) { d.cuerpo -= dt * 18; if (d.cuerpo <= 0) abatir(d, 'herida'); }
    } else if (d.st === 'forzoso') {
      /* ala rota: pierde altura describiendo círculos hasta el suelo más cercano */
      var th = d.t * 0.8; steer(d, dt, p.x + Math.sin(d.hdg + 0.8) * 60, g + 1, p.z + Math.cos(d.hdg + 0.8) * 60, 22, 1.3, 14); d.bank = clamp(d.bank + 0.02, -0.8, 0.8);
      if (p.y <= g + 1.4) { d.st = 'posado'; d.t = 0; d.vel = 0; d.vy = 0; p.y = g; parts(p.x, g + 0.5, p.z, 0xc8b890, 14, 0.7, 6); sfx(45, 0.7, 'square', 0.16); try { if (typeof shake !== 'undefined') shake = Math.max(shake, 1.5); } catch (e) { } emit('dragon:aterrizo', { d: d, forzoso: true }); }
    } else if (d.st === 'huye') {
      var cc = d.centro; steer(d, dt, p.x + Math.sin(d.hdg) * 100, g + 80, p.z + Math.cos(d.hdg) * 100, d.vmax, 0.4, 20);
      if (d.t > 9) retirar(d);
    } else if (d.st === 'caida') {
      d.vy -= 24 * dt * (d.tipo === 'gran' ? 0.7 : 1); p.y += d.vy * dt; var ve = Math.max(6, d.vel * 0.7); p.x += Math.sin(d.hdg) * ve * dt; p.z += Math.cos(d.hdg) * ve * dt; d.vel *= (1 - dt * 0.25); d.hdg += d.spin * dt * 0.5;
      /* humo y chispas */
      d.humoT = (d.humoT || 0) - dt; if (d.humoT <= 0) { d.humoT = 0.09; var sm = d.humo.shift(); if (!sm || sm.parent == null) { sm = smokeSprite(); } if (sm.parent) sm.parent.remove(sm); sm.position.set(p.x + (rnd() - 0.5) * 2, p.y + 2, p.z + (rnd() - 0.5) * 2); sm.scale.setScalar(3 + rnd() * 3); sm.material.opacity = 0.7; scene_().add(sm); sm.userData.t = 3; d.humo.push(sm); if (d.humo.length > 24) { var old = d.humo.shift(); if (old.parent) old.parent.remove(old); } }
      if (rnd() < 0.3) parts(p.x, p.y + 2, p.z, 0xff7a20, 2, 0.4, 4);
      if (p.y <= g + 0.8) { choque(d); }
    } else if (d.st === 'muerto') {
      d.tM = (d.tM || 0) + dt; if (d.tM > 30) retirar(d);
    }
    animar(d, dt);
    /* escudo anti-agujero: nada por debajo del terreno salvo en caída */
    if (d.st !== 'caida' && d.st !== 'muerto' && d.st !== 'posado') { var g2 = gY(p.x, p.z); if (p.y < g2 + 8 && d.st !== 'aterriza' && d.st !== 'forzoso') p.y = g2 + 8; }
  }
  function choque(d) {
    var p = d.root.position, g = gY(p.x, p.z); p.y = g + 0.4; d.st = 'muerto'; d.vel = 0; d.vy = 0; d.tM = 0;
    parts(p.x, p.y + 1, p.z, 0xff6a20, 30, 0.9, 12); parts(p.x, p.y + 1, p.z, 0x555555, 20, 1.2, 8);
    try { if (typeof shake !== 'undefined') shake = Math.max(shake, d.tipo === 'gran' ? 3.2 : 2); } catch (e) { }
    sfx(40, 1.3, 'sawtooth', 0.22);
    var R = d.tipo === 'gran' ? 16 : 9;
    var pp = plr(); if (hyp(pp.x - p.x, pp.z - p.z) < R) { try { hitP(35 * (1 - hyp(pp.x - p.x, pp.z - p.z) / R)); } catch (e) { } }
    try { if (DR.onDamage) DR.onDamage(p.x, p.z, R, 160, d.fac, false); } catch (e) { }
    for (var i = 0; i < (d.tipo === 'gran' ? 8 : 3); i++) encender(d, p.x + (rnd() - 0.5) * R, p.z + (rnd() - 0.5) * R, true);
    d.o.inner.rotation.set(0.15, 0, d.spin > 0 ? 1.2 : -1.2); d.o.inner.position.y = 0.4;
    apagarChorro(d); d.fuegoOn = false;
    d.sombra.visible = false;
    if (d.plan && d.plan.strip) { scene_().remove(d.plan.strip); d.plan.strip = null; }
    if (DR.boss === d) DR.bossMuerto = d;
  }
  function retirar(d) {
    d.retirado = true; if (d.root.parent) d.root.parent.remove(d.root); if (d.sombra && d.sombra.parent) d.sombra.parent.remove(d.sombra);
    if (d.plan && d.plan.strip && d.plan.strip.parent) d.plan.strip.parent.remove(d.plan.strip);
    if (d.chorro) d.chorro.forEach(function (c) { if (c.parent) c.parent.remove(c); });
    d.humo.forEach(function (s) { if (s.parent) s.parent.remove(s); });
    var i = DR.list.indexOf(d); if (i >= 0) DR.list.splice(i, 1);
    if (DR.boss === d) DR.boss = null;
  }

  DR.tick = function (dt) {
    dt = Math.min(dt || 0.016, 0.05);
    for (var i = DR.list.length - 1; i >= 0; i--) {
      var d = DR.list[i]; if (d.retirado) continue;
      try { ia(d, dt); } catch (e) { if (!d._err) { d._err = 1; console.warn('[SM.DR] ia', e); } }
      /* humo que se apaga */
      for (var j = d.humo.length - 1; j >= 0; j--) { var s = d.humo[j]; s.userData.t -= dt; s.material.opacity = Math.max(0, s.userData.t / 3 * 0.7); s.position.y += dt * 2; if (s.userData.t <= 0 && s.parent) s.parent.remove(s); }
    }
    fuegoTick(dt);
  };
  DR.clear = function () {
    DR.list.slice().forEach(function (d) { retirar(d); });
    DR.list.length = 0; DR.boss = null; DR.kills = 0;
    DR.fuegos.forEach(function (f) { if (f.sp.parent) f.sp.parent.remove(f.sp); firePool.push(f); }); DR.fuegos.length = 0;
  };
  DR.vivos = function (tipo) { return DR.list.filter(function (d) { return !d.muerto && !d.retirado && (!tipo || d.tipo === tipo); }); };

  /* ---------------------------------------------------------------- balas del jugador (motor) */
  var hooked = false, lastDt = 0.016;
  DR.hookEngine = function (fnActivo) {
    if (hooked) { DR._act = fnActivo || DR._act; return; } hooked = true; DR._act = fnActivo;
    try {
      var _v9 = v9Hit;
      v9Hit = function (b) {
        try {
          if (DR.list.length && !b.by && (!DR._act || DR._act())) {
            var pos = b.m.position, pr = b._drp; if (!pr) pr = b._drp = new T3.Vector3().copy(pos).addScaledVector(b.v, -0.017);
            var dx = pos.x - pr.x, dy = pos.y - pr.y, dz = pos.z - pr.z, l = hyp(dx, dy, dz);
            if (l > 0.001) {
              var h = DR.hitscan(pr.x, pr.y, pr.z, dx / l, dy / l, dz / l, l + 0.3, b.dmg * (DR.balaK || 0.8), 'jugador');
              if (h) { var cr = document.getElementById('cr'); if (cr) { cr.classList.add(h.zona === 'cabeza' ? 'head' : 'hit'); setTimeout(function () { cr.classList.remove('hit', 'head'); }, 120); } return true; }
            }
            pr.copy(pos);
          }
        } catch (e) { if (!DR._e1) { DR._e1 = 1; console.warn('[SM.DR] v9Hit', e); } }
        return _v9(b);
      };
    } catch (e) { console.warn('[SM.DR] sin v9Hit', e); }
  };

  console.info('[SM] sm_dragones listo');
})();
