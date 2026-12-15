/* =====================================================================
   recursos/armas/mg08_dotacion.js · DOTACIÓN DE MG 08 (window.MG08D)
   Recurso reutilizable: la «cabeza» de una ametralladora pesada servida por NPC (apuntador + proveedor).
   No dibuja nada ni conoce el mapa: el nivel le pasa lo que ve y ella decide cuándo sale cada tiro,
   con cuánto error y qué hace la dotación. Pensado para el MG 08 (mkMG08 del motor), sirve para
   cualquier arma de cinta servida (MG 08/15 en trípode, Maxim, Schwarzlose) cambiando el perfil.

   Realismo que modela
     · Cadencia real (≈ 450 dpm → 0,133 s) con ráfagas disciplinadas de 6–20 tiros y pausa para corregir.
     · Dispersión: cono base del afuste de trineo + crecimiento con el largo de la ráfaga (el arma «camina»),
       con el calor, con la supresión y con el cansancio. Error de puntería inicial que se corrige ráfaga a ráfaga.
     · Retroceso: cada tiro empuja la boca (yaw/pitch) y el afuste lo devuelve con un resorte; el nivel lo
       aplica al modelo (rec.y / rec.p) para que se vea temblar el arma.
     · Calentamiento: camisa de agua (lenta): sube por tiro, enfría sola; con la camisa hirviendo sale vapor
       (heat > 0,75) y la dotación alarga las pausas; a 1 hay parada forzada hasta rellenar agua.
     · Cinta de 250: cambio con tiempo real (8–11 s con dos servidores, 15–20 s con uno solo).
     · Interrupciones (encasquillado) con probabilidad por tiro que crece con el calor; se despeja en 3–6 s.
     · Factor humano: tiempo de reacción ante un blanco nuevo, miedo/supresión (impactos y explosiones cerca)
       que hace agacharse a la dotación y dejar de tirar, nerviosismo que abre el cono, cansancio con el tiempo.
     · Bajas en la dotación: si cae el apuntador el proveedor toma el arma (más lento y menos preciso).

   API
     MG08D.PERFIL                     perfiles {mg08, mg0815, maxim}
     MG08D.nuevo(perfil?, o?)         → estado S (o: {veterania 0..1, cinta, rng})
     MG08D.paso(S, dt, env)           env: { blanco:bool, nuevo:bool, alineado:bool, dist:m, servidores:1|2,
                                             amenaza:0..1 (fuego enemigo cercano este cuadro) }
                                      → n.º de tiros que salen en este cuadro (0..2)
     MG08D.error(S, dist)             → {h, v, cono}: desvío en metros del tiro (horizontal / vertical) a esa distancia
     MG08D.impacto(S, dist, o?)       → probabilidad de herir a un hombre (o.expuesto 0..1, o.mueve) según el cono
     MG08D.susto(S, k)                el nivel avisa de un impacto o explosión cerca (k 0..1)
     MG08D.estado(S)                  texto corto ('fuego','pausa','cinta','agua','interrupción','cubierto','apuntando')
     S.rec.y / S.rec.p                retroceso actual (rad) para sumar al giro y la elevación del arma
     S.cinta, S.calor, S.sup, S.fase, S.cuenta (tiros totales), S.vapor (bool)
   ===================================================================== */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.MG08D) return;
  var R = Math.random;
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }

  var PERFIL = {
    /* cad: s entre tiros · cono0: rad (1σ) · camina: rad por tiro de ráfaga · calor: por tiro · enfria: por s
       cinta: tiros · cambio: s [2 servidores, 1 servidor] · jam: prob/tiro base · rec: retroceso (rad) */
    mg08: { n: 'MG 08', cad: 0.133, cono0: 0.0032, camina: 0.00022, conoMax: 0.016, calor: 0.003, enfria: 0.006, cinta: 250, cambio: [[8, 11], [15, 20]], jam: 0.0012, rec: 0.0035, rafaga: [6, 20], pausa: [1.1, 2.6] },
    mg0815: { n: 'MG 08/15', cad: 0.12, cono0: 0.0048, camina: 0.0004, conoMax: 0.022, calor: 0.002, enfria: 0.01, cinta: 100, cambio: [[5, 7], [9, 12]], jam: 0.0016, rec: 0.0055, rafaga: [5, 14], pausa: [1.0, 2.2] },
    maxim: { n: 'Maxim', cad: 0.11, cono0: 0.0034, camina: 0.00024, conoMax: 0.016, calor: 0.0015, enfria: 0.012, cinta: 250, cambio: [[8, 11], [15, 20]], jam: 0.0014, rec: 0.0036, rafaga: [6, 20], pausa: [1.0, 2.4] }
  };

  function rango(a) { return a[0] + R() * (a[1] - a[0]); }

  function nuevo(perfil, o) {
    o = o || {}; var P = typeof perfil === 'string' ? PERFIL[perfil] || PERFIL.mg08 : perfil || PERFIL.mg08;
    var vet = o.veterania === undefined ? 0.35 + R() * 0.4 : cl(o.veterania, 0, 1);
    return {
      P: P, vet: vet, cinta: o.cinta === undefined ? P.cinta : o.cinta, calor: 0, sup: 0, cans: 0,
      fase: 'apuntando', t: 0, raf: 0, enRaf: 0, sht: 0, cd: 0.6 + R(), react: 0, aimErr: 0.006 + (1 - vet) * 0.008,
      rec: { y: 0, p: 0, vy: 0, vp: 0 }, cuenta: 0, vapor: false, jamT: 0, cambioT: 0, aguaT: 0, cubT: 0
    };
  }

  /* ---------------------------------------------------------------- un cuadro */
  function paso(S, dt, env) {
    var P = S.P, n = 0, srv = env.servidores === undefined ? 2 : env.servidores;
    S.t += dt;
    /* resorte del afuste: devuelve la boca a cero */
    var r = S.rec; r.vy += (-r.y * 160 - r.vy * 18) * dt; r.vp += (-r.p * 160 - r.vp * 18) * dt; r.y += r.vy * dt; r.p += r.vp * dt;
    /* calor y supresión decaen solos */
    S.calor = Math.max(0, S.calor - P.enfria * dt * (S.fase === 'agua' ? 4 : 1)); S.vapor = S.calor > 0.75;
    if (env.amenaza) S.sup = Math.min(1, S.sup + env.amenaza * (1.1 - S.vet * 0.6));
    S.sup = Math.max(0, S.sup - dt * (0.12 + S.vet * 0.12));
    S.cans = Math.min(1, S.cans + dt / 900);
    if (srv <= 0) { S.fase = 'sin dotación'; return 0; }

    /* estados que no tiran */
    if (S.fase === 'cinta') { S.cambioT -= dt; if (S.cambioT <= 0) { S.cinta = P.cinta; S.fase = 'apuntando'; S.cd = 0.4 + R() * 0.6; } return 0; }
    if (S.fase === 'interrupción') { S.jamT -= dt; if (S.jamT <= 0) { S.fase = 'apuntando'; S.cd = 0.3; } return 0; }
    if (S.fase === 'agua') { S.aguaT -= dt; if (S.aguaT <= 0 && S.calor < 0.55) { S.fase = 'apuntando'; S.cd = 0.5; } return 0; }
    /* miedo: con mucha supresión la dotación se agacha detrás del escudo y deja de tirar un rato */
    if (S.fase === 'cubierto') { S.cubT -= dt; if (S.cubT <= 0 && S.sup < 0.7) { S.fase = 'apuntando'; S.react = 0.6 + R() * 0.8; } return 0; }
    if (S.sup > 0.85 - S.vet * 0.15 && R() < dt * 1.5) { S.fase = 'cubierto'; S.cubT = 1.5 + R() * 3 * (1 - S.vet); S.raf = 0; return 0; }
    if (S.calor >= 1) { S.fase = 'agua'; S.aguaT = srv > 1 ? 14 + R() * 6 : 24 + R() * 8; S.raf = 0; return 0; }
    if (S.cinta <= 0) { S.fase = 'cinta'; S.cambioT = rango(P.cambio[srv > 1 ? 0 : 1]) * (1.25 - S.vet * 0.35) * (1 + S.sup * 0.5); S.raf = 0; return 0; }

    /* blanco nuevo: tiempo de reacción y error de puntería inicial */
    if (env.nuevo) { S.react = (0.5 + R() * 0.9) * (1.3 - S.vet * 0.5) * (1 + S.sup); S.aimErr = 0.006 + (1 - S.vet) * 0.01 + S.sup * 0.01; S.raf = 0; }
    if (S.react > 0) { S.react -= dt; S.fase = 'apuntando'; return 0; }
    if (!env.blanco) { S.raf = 0; S.fase = 'apuntando'; S.aimErr = Math.min(0.02, S.aimErr + dt * 0.002); return 0; }

    if (S.raf <= 0) {
      S.cd -= dt; S.fase = 'pausa';
      if (S.cd > 0 || !env.alineado) return 0;
      /* disciplina de tiro: ráfagas más cortas a más distancia, más largas si el enemigo está encima */
      var lg = rango(P.rafaga) * (env.dist > 250 ? 0.6 : env.dist < 70 ? 1.35 : 1) * (S.vapor ? 0.6 : 1);
      S.raf = Math.max(3, Math.round(lg)); S.enRaf = 0; S.sht = 0; S.fase = 'fuego';
    }
    S.sht -= dt;
    while (S.sht <= 0 && S.raf > 0 && n < 2) {
      S.sht += P.cad * (srv > 1 ? 1 : 1.08); S.raf--; S.enRaf++; S.cinta--; S.cuenta++; n++;
      S.calor = Math.min(1, S.calor + P.calor * (1 + S.cans * 0.2));
      r.vy += (R() - 0.5) * P.rec * 90; r.vp += (0.4 + R() * 0.6) * P.rec * 70;
      if (R() < P.jam * (1 + S.calor * 3) * (srv > 1 ? 1 : 1.4)) { S.fase = 'interrupción'; S.jamT = (3 + R() * 3) * (srv > 1 ? 1 : 1.5); S.raf = 0; break; }
      if (S.cinta <= 0) { S.raf = 0; break; }
    }
    if (S.raf <= 0 && S.fase === 'fuego') {
      /* fin de ráfaga: pausa para corregir; la corrección achica el error de puntería */
      var pz = rango(P.pausa) * (S.vapor ? 1.8 : 1) * (1 + S.sup * 0.8) * (srv > 1 ? 1 : 1.3);
      S.cd = pz; S.aimErr = Math.max(0.0012, S.aimErr * (0.55 + (1 - S.vet) * 0.2)); S.fase = 'pausa';
    }
    return n;
  }

  /* cono actual (1σ, rad) */
  function cono(S) {
    var P = S.P;
    return cl(P.cono0 + S.enRaf * P.camina + S.calor * 0.004 + S.sup * 0.009 + S.cans * 0.0015 + S.aimErr * 0.5 + Math.abs(S.rec.y) + Math.abs(S.rec.p) * 0.5, P.cono0, P.conoMax);
  }
  function gauss() { var u = 1 - R(), v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2831853 * v); }
  function error(S, dist) {
    var c = cono(S), d = Math.max(5, dist || 100);
    /* el error de puntería es sesgo (toda la ráfaga corrida para el mismo lado), el cono es azar */
    if (S.bias === undefined || S.enRaf <= 1) S.bias = (R() - 0.5) * 2 * S.aimErr;
    return { h: (gauss() * c + S.bias) * d, v: (gauss() * c * 0.7 + S.rec.p * 0.5) * d, cono: c };
  }
  /* probabilidad de que un tiro hiera a un hombre a esa distancia (silueta ~0,45 × 1,1 m expuesta) */
  function impacto(S, dist, o) {
    o = o || {}; var c = cono(S), d = Math.max(5, dist || 100), sx = c * d + 0.05, sy = c * d * 0.7 + 0.05;
    var bx = Math.abs(S.bias || 0) * d;
    var px = Math.exp(-(bx * bx) / (2 * sx * sx)) * (1 - Math.exp(-(0.22 * 0.22) / (2 * sx * sx))) * 1.6;
    var py = 1 - Math.exp(-(0.55 * 0.55) / (2 * sy * sy));
    var p = cl(px, 0, 1) * cl(py, 0, 1) * (o.expuesto === undefined ? 0.65 : o.expuesto) * (o.mueve ? 0.7 : 1);
    return cl(p, 0, 0.6);
  }
  function susto(S, k) { S.sup = Math.min(1, S.sup + (k || 0.3) * (1.1 - S.vet * 0.6)); }
  function estado(S) { return S.fase; }

  window.MG08D = { version: '1.0', PERFIL: PERFIL, nuevo: nuevo, paso: paso, error: error, impacto: impacto, susto: susto, estado: estado, cono: cono };
})();
