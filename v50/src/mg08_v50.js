/* ===========================================================================
   v50 · mg08_v50 · MG 08 «Maxim» a detalle: modelo en pedestal con escudo, uso del jugador
   (cámara tras el alza, límites del afuste, retroceso, cinta, casquillos, vapor, recarga animada)
   y servidor/cargador NPC (sin fusil, pistola enfundada, IK de manos, recarga de cinta).

   Se monta SOBRE mkMG08 (wrap): mantiene M.g (yaw), M.bar (pitch, y=1.15, cañón hacia +z),
   M.x/M.z/M.y/M.lv y el registro MGS, de modo que posiciones y lógica existente no cambian.
   Geometrías compartidas entre todas las MG (una plantilla), fusionadas por material.
   API: window.MG50 {cost(), stats(), crew(M,n,opts)}
   =========================================================================== */
(function () {
  'use strict';
  if (typeof T === 'undefined' || typeof mkMG08 !== 'function' || typeof MGS === 'undefined' || typeof update !== 'function') return;
  if (window.MG50 && window.MG50.v) return;
  const PI = Math.PI, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, rnd = Math.random;
  const cl = (x, a, b) => x < a ? a : x > b ? b : x;
  const sst = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
  const angd = (a, b) => { let d = (a - b) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };
  const ST = { mx: 0, inst: 0, errs: 0, err: '', shots: 0, ms: 0, ops: 0 };
  const TRL = 4.0;                       /* duración de la recarga de cinta (s) */

  /* ------------------------------------------------------------------ texturas y materiales */
  function ctex(w, h, fn, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }
  function noise(c, w, h, n, cols, s) { for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; c.fillRect(rnd() * w, rnd() * h, 1 + rnd() * (s || 2), 1 + rnd() * (s || 2)); } }
  let MT = null;
  function mats() {
    if (MT) return MT;
    const steelTex = ctex(128, 128, (c, w, h) => {              /* acero pavonado gastado: bordes claros, rayas */
      c.fillStyle = '#2c3339'; c.fillRect(0, 0, w, h); noise(c, w, h, 500, ['#394147', '#232a2f', '#445058'], 3);
      for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(150,160,168,' + (.12 + rnd() * .22) + ')'; c.lineWidth = 1; c.beginPath(); const x = rnd() * w, y = rnd() * h, a = rnd() * 6.28, l = 6 + rnd() * 26; c.moveTo(x, y); c.lineTo(x + cos(a) * l, y + sin(a) * l); c.stroke(); }
      c.strokeStyle = 'rgba(120,128,134,.55)'; c.lineWidth = 3; c.strokeRect(0, 0, w, h); noise(c, w, h, 30, ['rgba(110,60,30,.5)'], 5);
    }, true);
    const plateTex = ctex(256, 256, (c, w, h) => {              /* escudo: chapa rayada, abollada */
      c.fillStyle = '#3d4348'; c.fillRect(0, 0, w, h); noise(c, w, h, 1400, ['#4a5157', '#33393e', '#59616a'], 3);
      for (let i = 0; i < 90; i++) { c.strokeStyle = 'rgba(190,196,202,' + (.1 + rnd() * .3) + ')'; c.lineWidth = 1; c.beginPath(); const x = rnd() * w, y = rnd() * h, a = rnd() * 6.28, l = 8 + rnd() * 50; c.moveTo(x, y); c.lineTo(x + cos(a) * l, y + sin(a) * l); c.stroke(); }
      for (let i = 0; i < 5; i++) { const g = c.createRadialGradient(rnd() * w, rnd() * h, 2, rnd() * w, rnd() * h, 40); g.addColorStop(0, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
      noise(c, w, h, 40, ['rgba(120,70,40,.5)'], 6); c.strokeStyle = 'rgba(170,176,182,.6)'; c.lineWidth = 4; c.strokeRect(0, 0, w, h);
    }, true);
    const woodTex = ctex(64, 64, (c, w, h) => { c.fillStyle = '#7a4a26'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { c.fillStyle = 'rgba(' + (rnd() < .5 ? '0,0,0,.12' : '255,200,120,.08') + ')'; c.fillRect(0, y, w, 1); } noise(c, w, h, 80, ['#5a3418', '#9a6a3a'], 2); });
    const clothTex = ctex(32, 64, (c, w, h) => { c.fillStyle = '#6d6a4c'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { c.fillStyle = y % 4 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,220,.1)'; c.fillRect(0, y, w, 1); } c.fillStyle = 'rgba(30,25,15,.5)'; c.fillRect(2, 0, 1, h); c.fillRect(w - 3, 0, 1, h); });
    const boxTex = ctex(256, 128, (c, w, h) => {                /* caja de munición: madera amarilla con estarcido negro */
      c.fillStyle = '#b3873f'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { c.fillStyle = 'rgba(' + (rnd() < .5 ? '60,35,10,.14' : '255,225,150,.1') + ')'; c.fillRect(0, y, w, 1); }
      noise(c, w, h, 200, ['#8a6430', '#c89a52'], 3); c.fillStyle = '#16120d'; c.textAlign = 'center';
      c.font = 'bold 26px monospace'; c.fillText('7,92mm', w / 2, 36); c.fillText('PATR. 1908', w / 2, 68); c.font = 'bold 30px monospace'; c.fillText('MG08', w / 2, 104);
      c.strokeStyle = 'rgba(20,14,8,.5)'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4); c.font = '9px monospace'; c.fillText('N°7714', 36, 120);
    });
    const L = (o) => new T.MeshLambertMaterial(o);
    MT = {
      steel: L({ color: 0x9aa3a8, map: steelTex }), steelLt: L({ color: 0xd0d6da, map: steelTex }), plate: L({ color: 0xb4bcc2, map: plateTex, side: T.DoubleSide }),
      brass: L({ color: 0x8c6c2a }), wood: L({ color: 0xa8886a, map: woodTex }), rub: L({ color: 0x3a3e32 }), dark: L({ color: 0x07080a }),
      cloth: L({ color: 0xcfcab0, map: clothTex }), tip: L({ color: 0x8a5a38 }), box: L({ map: boxTex, color: 0xa89878 }), glove: L({ color: 0x4a4636 }), sleeve: L({ color: 0x55604a }),
      flash: null
    };
    return MT;
  }

  /* ------------------------------------------------------------------ fusión de geometría por material */
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3(), _n3 = new T.Matrix3(), _w = new T.Vector3();
  let CC = null;
  const Bk = () => ({ p: [], n: [], u: [], i: [], c: [] });
  function put(bk, geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e); _v.set(x || 0, y || 0, z || 0); _s.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
    _m.compose(_v, _q, _s); _n3.getNormalMatrix(_m);
    const pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv, base = bk.p.length / 3;
    for (let i = 0; i < pa.count; i++) {
      _w.fromBufferAttribute(pa, i).applyMatrix4(_m); bk.p.push(_w.x, _w.y, _w.z);
      _w.fromBufferAttribute(na, i).applyMatrix3(_n3).normalize(); bk.n.push(_w.x, _w.y, _w.z);
      bk.u.push(ua ? ua.getX(i) : 0, ua ? ua.getY(i) : 0); if (CC) bk.c.push(CC[0], CC[1], CC[2]);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) bk.i.push(geo.index.getX(i) + base); else for (let i = 0; i < pa.count; i++) bk.i.push(base + i);
  }
  function geoOf(bk) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(bk.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(bk.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(bk.u, 2));
    if (bk.c.length) g.setAttribute('color', new T.Float32BufferAttribute(bk.c, 3));
    g.setIndex(bk.i); g.computeBoundingSphere(); return g;
  }
  /* primitivas cacheadas (caja unitaria, cilindros por (segmentos, r2/r1)) */
  const GC = {};
  const BOX = () => GC.box || (GC.box = new T.BoxGeometry(1, 1, 1));
  const CYL = (seg, rr) => { const k = 'c' + seg + '_' + (rr || 1); return GC[k] || (GC[k] = new T.CylinderGeometry(rr || 1, 1, 1, seg, 1)); };   /* radio sup = rr, inf = 1, alto 1 */
  const box = (bk, w, h, d, x, y, z, rx, ry, rz) => put(bk, BOX(), x, y, z, rx, ry, rz, w, h, d);
  /* cilindro a lo largo de Z: r radio, len largo, centro (x,y,z); rr=r2/r1 (cono hacia +z si rr<1) */
  const cylZ = (bk, r, len, x, y, z, seg, rr) => put(bk, CYL(seg || 10, rr ? 1 / rr : 1), x, y, z, PI / 2, 0, 0, r, len, r);
  const cylY = (bk, r, h, x, y, z, seg, rr) => put(bk, CYL(seg || 10, rr), x, y, z, 0, 0, 0, r, h, r);
  const cylX = (bk, r, len, x, y, z, seg) => put(bk, CYL(seg || 10), x, y, z, 0, 0, PI / 2, r, len, r);
  function tube(bk, p0, p1, r, seg) {                       /* tubo entre dos puntos */
    const d = new T.Vector3().subVectors(p1, p0), l = d.length(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
    _e.setFromQuaternion(q, 'YXZ'); const c = p0.clone().add(p1).multiplyScalar(.5); put(bk, CYL(seg || 8), c.x, c.y, c.z, _e.x, _e.y, _e.z, r, l, r);
  }

  /* ------------------------------------------------------------------ plantilla compartida */
  let TPL = null;
  function template() {
    if (TPL) return TPL;
    const M = mats(), V = (x, y, z) => new T.Vector3(x, y, z);
    /* ---- montaje (marco M, estático): pedestal, ménsula, brazos traseros, hexágonos, caja ---- */
    const ms = Bk(), mb = Bk();
    cylY(ms, .47, .07, 0, .035, 0, 8);                                              /* base octogonal atornillada */
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39; cylY(ms, .03, .035, cos(a) * .38, .085, sin(a) * .38, 6); }  /* pernos hexagonales */
    cylY(ms, .15, .22, 0, .17, 0, 14, .55);                                         /* faldón cónico */
    cylY(ms, .115, .05, 0, .3, 0, 14);
    const gus = new T.Shape(); gus.moveTo(0, 0); gus.lineTo(.27, 0); gus.lineTo(.03, .36); gus.lineTo(0, .36); gus.closePath();
    const gg = new T.ExtrudeGeometry(gus, { depth: .035, bevelEnabled: false }); gg.translate(0, 0, -.0175);
    for (let i = 0; i < 4; i++) put(ms, gg, 0, .07, 0, 0, i * PI / 2, 0, 1, 1, 1);  /* 4 cartelas triangulares */
    cylY(ms, .075, .6, 0, .62, 0, 14); cylY(ms, .105, .06, 0, .56, 0, 14);         /* columna + collar */
    cylY(ms, .13, .1, 0, .93, 0, 16);                                               /* collar de giro */
    box(ms, .34, .05, .22, 0, 1.0, -.02);                                           /* plato de la horquilla */
    for (const s of [-1, 1]) { box(ms, .045, .3, .16, s * .135, 1.14, 0); cylX(ms, .045, .05, s * .17, 1.15, 0, 10); }   /* horquilla y muñones */
    box(ms, .32, .1, .16, 0, .93, -.15);                                            /* ménsula trasera */
    for (const s of [-1, 1]) { const a = V(s * .1, .95, -.12), b = V(s * .23, .83, -.88); tube(ms, a, b, .022, 8); cylY(ms, .032, .03, b.x, b.y, b.z, 8); put(ms, CYL(8), b.x, b.y, b.z, PI / 2 + .14, 0, 0, .033, .04, .033); box(ms, .06, .06, .03, s * .1, .95, -.15); }
    tube(ms, V(0, .76, -.07), V(0, .76, -.32), .02, 8);                              /* soporte del tornillo de elevación */
    cylY(ms, .035, .12, 0, .76, -.32, 8);
    /* caja de munición (marco M): cuerpo madera + flejes acero + cierres latón */
    const BX = .43, BY = .6, BZ = .04;
    box(mb, .34, .26, .5, BX, BY, BZ);
    const bs = Bk(), bb = Bk();
    for (const z of [-.2, .2]) for (const s of [-1, 1]) { box(bs, .355, .27, .03, BX, BY, BZ + z); }
    box(bs, .36, .03, .52, BX, BY - .13, BZ);
    for (const z of [-.12, .12]) box(bb, .04, .05, .02, BX + .176, BY + .05, BZ + z);
    cylZ(bb, .012, .06, BX, BY + .14, BZ - .26, 6);
    /* ---- partes del arma (marco bar: eje del ánima = z, +z boca, +x izquierda del servidor) ---- */
    const gs = Bk(), gb = Bk(), gw = Bk(), gr = Bk(), gd = Bk(), gl = Bk();
    box(gs, .2, .24, .6, 0, 0, -.16);                                               /* cajón del mecanismo */
    box(gs, .15, .045, .42, 0, .14, -.2);                                           /* chapa superior */
    box(gs, .28, .21, .035, 0, 0, -.48);                                            /* placa trasera */
    box(gs, .2, .13, .22, .2, .02, .03);                                            /* alimentador lateral izquierdo */
    box(gs, .22, .03, .24, .2, -.06, .03);
    cylZ(gs, .1, .1, 0, 0, .19, 14); cylZ(gs, .09, .08, 0, 0, .25, 14);              /* collarín del cajón a la camisa */
    cylX(gs, .028, .38, 0, 0, 0, 8);                                                /* eje de muñones */
    box(gs, .06, .06, .1, 0, -.15, -.3);                                            /* orejeta de elevación */
    cylX(gs, .02, .1, 0, -.18, -.3, 6);
    /* alza de cuadrante: base, hoja alta plegable, cursor y tambor */
    box(gs, .075, .05, .08, 0, .17, -.1); box(gs, .03, .15, .014, 0, .25, -.115, -.12, 0, 0);
    box(gs, .06, .03, .03, 0, .27, -.12); box(gs, .014, .02, .03, 0, .335, -.13);
    cylX(gb, .02, .09, 0, .2, -.07, 8);
    /* punto de mira en la boca de la camisa, con orejas */
    box(gs, .05, .03, .06, 0, .085, 1.22); box(gs, .008, .05, .016, 0, .12, 1.22); for (const s of [-1, 1]) box(gs, .008, .06, .03, s * .028, .115, 1.22);
    /* camisa: anillos y tapa; abrazadera delantera */
    for (const z of [.25, .68, 1.1]) cylZ(gs, .086, .035, 0, 0, z, 18);
    cylZ(gs, .092, .04, 0, 0, 1.285, 18); cylZ(gs, .07, .015, 0, 0, 1.32, 18, .8);
    cylZ(gs, .033, .34, 0, 0, 1.49, 10); cylZ(gs, .055, .1, 0, 0, 1.69, 10, .72);    /* cañón saliente + bocacha cónica */
    cylZ(gs, .062, .012, 0, 0, 1.74, 10);
    for (const s of [-1, 1]) cylZ(gs, .006, .22, s * .052, .02, 1.5, 4);
    /* ranuras de ventilación de la camisa (sobre la generatriz superior) */
    for (const [z, l, x] of [[.48, .2, .014], [.78, .26, -.016], [.99, .08, .018]]) box(gd, .022, .009, l, x, .0765, z);
    box(gd, .07, .006, .3, 0, .171, -.22);                                          /* ventana del mecanismo (toggle) */
    /* latón: tapón de llenado con garganta, pernos, virola de empuñaduras, botón de disparo */
    cylY(gb, .03, .035, 0, .09, .95, 12); cylY(gb, .04, .012, 0, .112, .95, 12); cylY(gb, .018, .02, 0, .125, .95, 8);
    cylY(gb, .02, .03, 0, -.09, .35, 8);                                            /* tapón de vaciado */
    for (const s of [-1, 1]) cylX(gb, .035, .02, s * .2, 0, 0, 10);                 /* tuercas de muñón */
    box(gb, .05, .03, .035, 0, .075, -.5); cylY(gb, .012, .02, 0, .1, -.5, 6);      /* palanca de disparo (mariposa) */
    for (const s of [-1, 1]) { box(gb, .045, .05, .025, s * .13, -.03, -.505); cylY(gb, .029, .018, s * .13, .06, -.585, 10); }
    /* madera: empuñaduras de pala */
    for (const s of [-1, 1]) { put(gw, CYL(10), s * .13, -.01, -.585, -.22, 0, 0, .026, .17, .026); box(gw, .05, .09, .035, s * .13, -.01, -.52); }
    box(gs, .02, .02, .08, .13, -.01, -.53); box(gs, .02, .02, .08, -.13, -.01, -.53);
    /* manguera de condensación y latita */
    const hc = new T.CatmullRomCurve3([V(.04, .06, 1.28), V(.2, .1, 1.22), V(.34, -.02, 1.0), V(.36, -.2, .72), V(.3, -.27, .6)]);
    put(gr, new T.TubeGeometry(hc, 18, .011, 6, false), 0, 0, 0);
    cylY(gr, .045, .11, .3, -.31, .56, 10); cylY(gb, .047, .02, .3, -.245, .56, 10);
    box(gs, .03, .09, .03, .3, -.18, .56); box(gs, .11, .015, .1, .15, -.14, .25);
    /* cinta: tira de tela + cartuchos (el tramo se desplaza hacia el alimentador) */
    const rb = Bk(), rt = Bk(), PITCH = .05, NR = 14;
    for (let i = 0; i < NR; i++) { const y = -i * PITCH; cylX(rb, .0105, .062, 0, y, 0, 8); cylX(rt, .009, .03, .046, y, 0, 6, .6); cylX(rb, .012, .01, -.03, y, 0, 8); }
    box(gl, .064, NR * PITCH, .009, 0, -(NR - 1) * PITCH / 2, -.012); box(gl, .05, .1, .008, -.46, -.02, .02);   /* tira y cola de cinta vacía (lado derecho) */
    /* pieza de recarga: placas varias */
    const TPLX = {
      mount: geoOf(ms), mbox: geoOf(mb), mboxS: geoOf(bs), mboxB: geoOf(bb), gunS: geoOf(gs), gunB: geoOf(gb), gunW: geoOf(gw), gunR: geoOf(gr), gunD: geoOf(gd),
      rounds: geoOf(rb), tips: geoOf(rt), tape: geoOf(gl), PITCH, NR
    };
    /* camisa de agua (material propio por instancia: calentamiento) */
    TPLX.jacket = new T.CylinderGeometry(.075, .075, 1.1, 28, 1); TPLX.jacket.rotateX(PI / 2); TPLX.jacket.translate(0, 0, .75);
    /* escudo: chapa con esquinas biseladas, ventana de puntería y abertura para la camisa */
    const sh = new T.Shape(), W = .5, H0 = -.27, H1 = .68, c = .13;
    sh.moveTo(-W + c, H0); sh.lineTo(W - c * .4, H0); sh.lineTo(W, H0 + c * .4); sh.lineTo(W, H1 - c); sh.lineTo(W - c, H1); sh.lineTo(-W + c * .5, H1); sh.lineTo(-W, H1 - c * .5); sh.lineTo(-W, H0 + c); sh.closePath();
    const h1 = new T.Path(); h1.moveTo(-.12, -.2); h1.lineTo(-.12, .2); h1.lineTo(.12, .2); h1.lineTo(.12, -.2); h1.closePath();
    const h2 = new T.Path(); h2.moveTo(-.08, .3); h2.lineTo(-.08, .42); h2.lineTo(.08, .42); h2.lineTo(.08, .3); h2.closePath();
    sh.holes.push(h1, h2);
    TPLX.shield = new T.ExtrudeGeometry(sh, { depth: .035, bevelEnabled: false }); TPLX.shield.translate(0, 0, -.0175);
    /* piezas animadas pequeñas */
    TPLX.link = new T.BoxGeometry(.034, .026, .135); TPLX.link.translate(0, 0, .0675);
    TPLX.blk = new T.BoxGeometry(.075, .06, .1);
    TPLX.lid = new T.BoxGeometry(.2, .026, .22); TPLX.lid.translate(-.1, .013, 0);
    TPLX.hnd = (() => { const b = Bk(); box(b, .028, .026, .17, 0, 0, .085); cylX(b, .02, .05, -.03, 0, .17, 8); cylY(b, .012, .05, 0, 0, 0, 6); return geoOf(b); })();
    TPLX.boxLid = new T.BoxGeometry(.36, .026, .52); TPLX.boxLid.translate(0, .013, .26);
    TPLX.coil = new T.BoxGeometry(.3, .012, .44);
    TPLX.decal = new T.PlaneGeometry(.5, .26);
    TPLX.rod = (() => { const g = new T.CylinderGeometry(.012, .012, 1, 6); g.translate(0, .5, 0); return g; })();
    TPLX.wheel = (() => { const b = Bk(); const tg = new T.TorusGeometry(.07, .011, 6, 14); put(b, tg, 0, 0, 0, 0, PI / 2, 0); for (let i = 0; i < 4; i++) put(b, CYL(5), 0, 0, 0, 0, 0, i * PI / 4, .008, .14, .008); cylX(b, .018, .06, 0, 0, 0, 8); box(b, .03, .03, .03, .035, .07, 0); return geoOf(b); })();
    TPLX.cas = new T.CylinderGeometry(.009, .009, .055, 6); TPLX.cas.rotateZ(PI / 2);
    TPLX.flash = (() => { const b = Bk(); const cg = new T.ConeGeometry(.09, .55, 7); cg.rotateX(PI / 2); cg.translate(0, 0, .28); put(b, cg, 0, 0, 0); put(b, new T.SphereGeometry(.07, 6, 5), 0, 0, 0); const pl = new T.PlaneGeometry(.5, .08); put(b, pl, 0, 0, .1); put(b, pl, 0, 0, .1, 0, 0, PI / 2); return geoOf(b); })();
    TPLX.fist = new T.BoxGeometry(.085, .09, .11);
    TPLX.arm = new T.BoxGeometry(.1, .1, 1); TPLX.arm.translate(0, 0, .5);
    TPL = TPLX; return TPL;
  }
  function vcount(g) { return g && g.attributes ? g.attributes.position.count : 0; }

  /* ------------------------------------------------------------------ instancia (3.ª persona / mundo) */
  const SHIELD_LV_OFF = { 18: 1 };                               /* nidos antiaéreos: sin escudo (apuntan alto) */
  function dress(o) {
    const M = mats(), G = template(), g = o.g, bar = o.bar;
    while (g.children.length) g.remove(g.children[0]); while (bar.children.length) bar.remove(bar.children[0]); g.add(bar);
    const mk = (geo, mat, par, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); (par || bar).add(m); return m; };
    const sm = {};
    /* montaje */
    mk(G.mount, M.steel, g); mk(G.mbox, M.wood, g); mk(G.mboxS, M.steel, g); mk(G.mboxB, M.brass, g);
    const decal = new T.Mesh(G.decal, M.box); decal.position.set(.43 + .171, .6, .04); decal.rotation.y = PI / 2; g.add(decal);
    const dec2 = new T.Mesh(G.decal, M.box); dec2.position.set(.43 - .171, .6, .04); dec2.rotation.y = -PI / 2; g.add(dec2);
    const lid = new T.Mesh(G.boxLid, M.wood); lid.position.set(.43, .73, .04 - .26); g.add(lid); sm.lid = lid;
    mk(G.coil, M.brass, g, .43, .731, .04);
    const shield = new T.Group(); shield.position.set(0, 1.15, .42); shield.rotation.x = -.12; g.add(shield);
    const shm = new T.Mesh(G.shield, M.plate); shm.position.y = 0; shield.add(shm);
    sm.shield = shield; shield.visible = !SHIELD_LV_OFF[o.lv];
    const rod = new T.Mesh(G.rod, M.steelLt); rod.position.set(0, .74, -.32); g.add(rod); sm.rod = rod;
    const wheel = new T.Mesh(G.wheel, M.steelLt); wheel.position.set(.075, .74, -.32); g.add(wheel); sm.wheel = wheel;
    /* arma (marco bar) */
    mk(G.gunS, M.steel); mk(G.gunB, M.brass); mk(G.gunW, M.wood); mk(G.gunR, M.rub); mk(G.gunD, M.dark);
    const jm = M.steel.clone(); jm.color.setHex(0xb0b8bd); jm.emissive = new T.Color(0); sm.jm = jm;      /* camisa: material propio (calor) */
    mk(G.jacket, jm);
    /* cerrojo de palanca (toggle): 2 bielas + bloque; se anima con setBolt */
    const tA = mk(G.link, M.steelLt, bar, 0, .185, -.4), tB = mk(G.link, M.steelLt, bar, 0, .2, -.27), blk = mk(G.blk, M.steelLt, bar, 0, .19, -.14);
    sm.tA = tA; sm.tB = tB; sm.blk = blk;
    /* palanca de recarga (lado derecho) */
    const hnd = mk(G.hnd, M.steelLt, bar, -.11, .01, -.3); sm.hnd = hnd;
    /* tapa del alimentador (bisagra en x=+.3) */
    const cov = mk(G.lid, M.steel, bar, .3, .095, .03); sm.cov = cov;
    /* cinta */
    const belt = new T.Group(); belt.position.set(.25, -.03, .03); bar.add(belt);
    belt.add(new T.Mesh(G.rounds, M.brass), new T.Mesh(G.tips, M.tip)); belt.add(new T.Mesh(G.tape, M.cloth));
    sm.belt = belt;
    const tail = new T.Mesh(G.tape, M.cloth); tail.visible = false; sm.tail = tail;
    /* manos de 1.ª persona */
    const hands = new T.Group(); hands.visible = false; bar.add(hands);
    const hL = new T.Mesh(G.fist, M.glove), hR = new T.Mesh(G.fist, M.glove), aL = new T.Mesh(G.arm, M.sleeve), aR = new T.Mesh(G.arm, M.sleeve);
    hands.add(hL, hR, aL, aR); sm.hands = hands; sm.hL = hL; sm.hR = hR; sm.aL = aL; sm.aR = aR;
    /* lock: la 1.ª persona de vGAI oculta M.bar; el arma real se mantiene visible */
    try { Object.defineProperty(bar, 'visible', { get: () => true, set: () => { }, configurable: true }); } catch (e) { }
    const st = {
      belt: 250, nb: 250, heat: 0, k: 0, adv: 0, advD: 0, cover: 0, lidA: 0, handle: 0, bolt: 0, rl: 0, rlT: 0, rest: undefined, lim: o.lv === 18 ? 1.2 : .7, elUp: o.lv === 18 ? 1.2 : .6, elDn: .22,
      steamT: 0, flashT: 0, fl: null, ph: rnd() * 6, pitch: 9, lastShot: -9, sm
    };
    o.mg50 = st; o.shield = sm.shield; o.muzzle = new T.Vector3(0, 0, 1.76);
    setBolt(o, 0); setRod(o);
    ST.inst++;
    return o;
  }
  /* toggle: b=0 cerrado, 1 retraído */
  function setBolt(o, b) {
    const sm = o.mg50.sm, d = .26 - .17 * b, h = Math.sqrt(Math.max(.0004, .1352 * .1352 - d * d / 4)) - .1 * 0, P0z = -.4, y0 = .185;
    const hh = Math.max(0, h - .12);                         /* elevación de la rótula sobre la línea (solo cuando se pliega) */
    const ang = Math.atan2(hh + .0001, d / 2);
    sm.tA.position.set(0, y0, P0z); sm.tA.rotation.x = -ang;
    sm.tB.position.set(0, y0 + hh, P0z + d / 2); sm.tB.rotation.x = ang;
    sm.blk.position.set(0, y0 + .005, P0z + d);
  }
  function setRod(o) {
    const st = o.mg50, sm = st.sm, ph = o.bar.rotation.x; if (Math.abs(ph - st.pitch) < .002) return; st.pitch = ph;
    const ay = 1.15 + (-.18) * cos(ph) - (-.3) * sin(ph), az = (-.18) * sin(ph) + (-.3) * cos(ph);       /* punto de la orejeta en marco M */
    const dy = ay - .74, dz = az + .32, L = hyp(dy, dz);
    sm.rod.rotation.x = Math.atan2(dz, dy); sm.rod.scale.y = L; sm.wheel.rotation.x = ph * 7;
  }
  /* ------------------------------------------------------------------ wrap de mkMG08 */
  const _mk = mkMG08;
  mkMG08 = function () {
    const o = _mk.apply(this, arguments);
    try {
      if (o && o.g && o.bar) {
        if (typeof STAT !== 'undefined' && STAT) {            /* si estamos en construcción estática, sacar las mallas originales del lote */
          const rm = new Set(); o.g.traverse(c => { if (c.isMesh) rm.add(c); });
          for (let i = STAT.length - 1; i >= 0; i--) if (rm.has(STAT[i])) STAT.splice(i, 1);
        }
        dress(o);
      }
    } catch (e) { ST.errs++; ST.err = String(e && e.stack || e).slice(0, 300); console.warn('mg08_v50 dress', e); }
    return o;
  };
  window.mkMG08 = mkMG08;


  /* ================================================================== ANIMACIÓN DE INSTANCIAS */
  const V3 = () => new T.Vector3();
  const w0 = V3(), w1 = V3(), w2 = V3(), w3 = V3();
  const GL = ['b', .13, -.01, -.58], GR = ['b', -.13, -.01, -.58];
  const KEYL = [[0, GL], [.08, ['b', .24, .2, -.02]], [.14, ['b', .25, .07, 0]], [.3, ['b', .27, -.35, .03]], [.38, ['m', .43, .9, .05]], [.46, ['m', .43, .82, .05]], [.56, ['m', .43, .9, .04]],
    [.7, ['b', .26, .1, .02]], [.8, ['b', .22, .2, 0]], [.9, ['b', .22, .2, -.1]], [1, GL]];
  const KEYR = [[0, GR], [.8, GR], [.84, ['b', -.15, .04, -.13]], [.9, ['b', -.27, .04, -.255]], [.95, ['b', -.15, .04, -.13]], [1, GR]];
  const KEYLD = [[0, ['b', .27, -.2, .03]], [.12, ['b', .27, -.2, .03]], [.3, ['b', .27, -.35, .03]], [.38, ['m', .43, .9, .05]], [.46, ['m', .43, .82, .05]], [.56, ['m', .43, .9, .04]], [.7, ['b', .26, .1, .02]], [.8, ['b', .24, .12, .02]], [.9, ['b', .27, -.2, .03]], [1, ['b', .27, -.2, .03]]];
  const KEYLDR = [[0, ['m', .43, .84, .1]], [1, ['m', .43, .84, .1]]];
  function kpos(o, k, out) { (k[0] === 'b' ? o.bar : o.g).updateWorldMatrix(true, false); (k[0] === 'b' ? o.bar : o.g).localToWorld(out.set(k[1], k[2], k[3])); return out; }
  function path(o, keys, u, out) {
    let i = 0; while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], t = sst((u - a[0]) / Math.max(1e-4, b[0] - a[0]));
    kpos(o, a[1], w2); kpos(o, b[1], w3); return out.copy(w2).lerp(w3, t);
  }
  const rl = {
    cover: u => u < .1 ? u / .1 : u < .72 ? 1 : u < .82 ? 1 - (u - .72) / .1 : 0,
    lid: u => u < .3 ? 0 : u < .38 ? (u - .3) / .08 : u < .62 ? 1 : u < .7 ? 1 - (u - .62) / .08 : 0,
    handle: u => u < .84 ? 0 : u < .9 ? (u - .84) / .06 : u < .95 ? 1 - (u - .9) / .05 : 0,
    belt: u => u < .2 || u > .55
  };
  /* progreso de recarga: jugador (M.rl, TRL) o NPC (st.rlN) */
  function rlU(o) {
    const st = o.mg50;
    if (typeof curMG !== 'undefined' && curMG === o && P.mg && o.rl > 0) return cl(1 - o.rl / (st.rlDur || 3.2), 0, 1);
    if (st.rlN > 0) return cl(1 - st.rlN / TRL, 0, 1);
    return -1;
  }
  /* casquillos (pool) */
  const CAS = []; let casI = 0;
  function initCas() {
    if (CAS.length) return; const G = template(), M = mats();
    for (let i = 0; i < 20; i++) { const m = new T.Mesh(G.cas, M.brass); m.visible = false; scene.add(m); CAS.push({ m, vx: 0, vy: 0, vz: 0, t: 0, on: false }); }
  }
  function eject(o) {
    initCas(); const c = CAS[casI]; casI = (casI + 1) % CAS.length; o.bar.updateWorldMatrix(true, false);
    o.bar.localToWorld(w0.set(-.12, .06, -.1)); c.m.position.copy(w0); c.m.visible = true; c.on = true; c.t = 0;
    w1.set(-1, .5, -.2).transformDirection(o.bar.matrixWorld); c.vx = w1.x * (1.5 + rnd()) + (rnd() - .5); c.vy = 1.5 + rnd() * 1.2; c.vz = w1.z * (1.5 + rnd()) + (rnd() - .5);
    c.m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
  }
  function tickCas(dt) {
    for (const c of CAS) if (c.on) {
      c.t += dt; c.vy -= 9.8 * dt; const p = c.m.position; p.x += c.vx * dt; p.y += c.vy * dt; p.z += c.vz * dt; c.m.rotation.x += dt * 14;
      if (p.y < .03) { p.y = .03; c.vy *= -.35; c.vx *= .5; c.vz *= .5; }
      if (c.t > 2.2) { c.on = false; c.m.visible = false; }
    }
  }
  function muzzleW(o, out) { o.bar.updateWorldMatrix(true, false); return o.bar.localToWorld(out.copy(o.muzzle)); }
  function flashOf(o) {
    const st = o.mg50; if (st.fl) return st.fl; const G = template();
    const m = new T.Mesh(G.flash, new T.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false }));
    m.position.copy(o.muzzle); m.visible = false; o.bar.add(m); st.fl = m; return m;
  }
  const nearCam = o => hyp(o.x - cam.position.x, o.z - cam.position.z) < 70;
  /* un disparo (jugador o NPC): retroceso, cerrojo, cinta, casquillo, fogonazo, humo */
  function onShot(o, ply) {
    const st = o.mg50; st.k = 1; st.adv++; ST.shots++;
    if (!ply && !(st.k0 > 0)) { }
    if (!nearCam(o) && !ply) return;
    eject(o); const f = flashOf(o); f.visible = true; f.scale.setScalar(.7 + rnd() * .6); f.rotation.z = rnd() * 6; st.flashT = .045;
    if (rnd() < .4) { muzzleW(o, w1); smoke(w1.x, w1.y, w1.z, .22, .5, 0xb8b8b4, .5, .22); }
    o.bar.position.z = -.06; st.hz = rnd();
  }
  function tickInst(o, dt) {
    const st = o.mg50, sm = st.sm; if (st.rest === undefined) st.rest = o.g.rotation.y;
    if (o.belt === undefined) { o.belt = 250; o.heat = 0; }
    st.k *= Math.exp(-dt * 11); if (st.k < .01) st.k = 0;
    if (st.flashT > 0) { st.flashT -= dt; if (st.flashT <= 0 && st.fl) st.fl.visible = false; }
    const using = typeof curMG !== 'undefined' && curMG === o && P.mg;
    /* enfriado de las MG que no usa el jugador (la lógica existente solo enfría la propia) */
    if (!using && sm.hands.visible) { sm.hands.visible = false; sm.shield.visible = !SHIELD_LV_OFF[o.lv]; }
    if (!using) { o.heat = Math.max(0, o.heat - (o.oh > 0 ? .3 : .18) * dt); if (o.oh > 0) { o.oh -= dt; if (o.oh <= 0) o.heat = 0; } if (o.bar.position.z < 0) o.bar.position.z *= Math.exp(-dt * 12); if (o.bar.position.z > -.002) o.bar.position.z = 0; }
    const bv = st.k > .02 ? st.k : 0; if (bv !== st.bolt || bv) { st.bolt = bv; setBolt(o, bv); }
    st.advD += (st.adv * template().PITCH - st.advD) * Math.min(1, dt * 28); sm.belt.position.y = -.03 + (st.advD % template().PITCH);
    /* recarga */
    const u = rlU(o);
    let cv = 0, ld = 0, hd = 0, bt = true;
    if (u >= 0) { cv = rl.cover(u); ld = rl.lid(u); hd = rl.handle(u); bt = rl.belt(u); if (hd > .9 && !st.hk) { st.hk = 1; st.k = 1; if (typeof snd === 'function') try { snd(500, .05, 'square', .05); } catch (e) { } } if (hd < .1) st.hk = 0; if (u < .32 && !st.sc) { st.sc = 1; try { snd(180, .06, 'square', .04); } catch (e) { } } if (u > .9) st.sc = 0; }
    else if (o.rl > 0 && !using) bt = false;
    st.cover += (cv - st.cover) * Math.min(1, dt * 14); st.lidA += (ld - st.lidA) * Math.min(1, dt * 14); st.handle += (hd - st.handle) * Math.min(1, dt * 20);
    sm.cov.rotation.z = -st.cover * 1.45; sm.lid.rotation.x = -st.lidA * 1.3; sm.hnd.rotation.y = -st.handle * 1.3;
    sm.belt.visible = bt && (o.belt > 0 || u >= 0);
    /* calor y vapor de la camisa */
    const hh = Math.max(0, (o.heat || 0) - .35) / .65; sm.jm.emissive.setRGB(hh * .5, hh * .12, 0);
    if ((o.heat || 0) > .55 || o.oh > 0) { st.steamT -= dt; if (st.steamT <= 0) { st.steamT = (o.oh > 0 ? .08 : .16); o.bar.updateWorldMatrix(true, false); o.bar.localToWorld(w0.set(0, .09, .95)); { const pl = using && typeof fpv !== 'undefined' && fpv; smoke(w0.x, w0.y, w0.z, pl ? .12 + hh * .1 : .22 + hh * .3, .6, 0xeef2f4, .9, pl ? .14 : .3); } } }
    setRod(o);
    if (st.k > .05 && (using || st.k0)) { o.bar.position.x = (rnd() - .5) * .006 * st.k; o.bar.position.y = 1.15 + (rnd() - .5) * .005 * st.k; } else { o.bar.position.x = 0; o.bar.position.y = 1.15; }
  }

  /* ================================================================== JUGADOR */
  let inFire = null;
  const _mfx = muzzleFX;
  muzzleFX = function (o, v, big) { if (inFire) { o = muzzleW(inFire, w0).clone(); } return _mfx.call(this, o, v, big); };
  const _mgF = mgFire;
  mgFire = function () {
    const M = typeof curMG !== 'undefined' ? curMG : null;
    if (!M || !M.mg50 || !P.mg || level === 7) return _mgF.apply(this, arguments);
    const n0 = bullets.length, rl0 = M.rl, st = M.mg50; inFire = M;
    try { _mgF.apply(this, arguments); } finally { inFire = null; }
    if (M.rl > 0 && !(rl0 > 0) && M.rl === 3.2) { M.rl = TRL; st.rlDur = TRL; }
    if (bullets.length > n0) {
      cam.getWorldDirection(dv); w3.copy(cam.position).addScaledVector(dv, 120); muzzleW(M, w0);
      for (let i = n0; i < bullets.length; i++) {
        const b = bullets[i], sp = b.v.length(); w1.copy(b.v).normalize().sub(dv).multiplyScalar(120);   /* dispersión original */
        w2.copy(w3).add(w1).sub(w0).normalize().multiplyScalar(sp); b.v.copy(w2); b.m.position.copy(w0); b.m.lookAt(w1.copy(w0).add(w2));
      }
      onShot(M, true); M.bar.position.z = -.08;
    }
  };
  /* recarga manual de la cinta (botón REC) mientras se usa la MG */
  if (typeof reload === 'function') {
    const _rl = reload;
    reload = function () { const M = typeof curMG !== 'undefined' ? curMG : null; if (P.mg && M && M.mg50 && level !== 7 && level !== 12) { if (!(M.rl > 0) && M.belt < 250) { M.rl = TRL; M.mg50.rlDur = TRL; if (typeof say === 'function') say('Recargando cinta…', 1.5); } return; } return _rl.apply(this, arguments); };
  }
  const SH_L = V3(.45, -.6, -1.6), SH_R = V3(-.45, -.6, -1.6);
  let hid = false;
  function playerTick(o, dt) {
    const st = o.mg50;
    if (o.y0 === undefined) {
      const th = yaw + PI, d = angd(th, st.rest), lim = st.lim;
      if (Math.abs(d) > lim) yaw = st.rest + cl(d, -lim, lim) - PI;
      pitch = cl(pitch, -st.elUp, st.elDn);
    }
    o.g.rotation.y = Math.atan2(-sin(yaw), -cos(yaw)); o.bar.rotation.x = pitch;
    o.g.updateMatrixWorld(true);
    const hands = st.sm.hands, using1 = typeof fpv !== 'undefined' && fpv;
    if (using1) { P.g.visible = false; hid = true; }
    hands.visible = using1; st.sm.shield.visible = using1 ? false : !SHIELD_LV_OFF[o.lv];
    if (hands.visible) {
      const u = rlU(o); const hl = w0, hr = w1;
      if (u >= 0) { path(o, KEYL, u, hl); path(o, KEYR, u, hr); } else { kpos(o, GL, hl); kpos(o, GR, hr); }
      const j = st.k * .012; hl.x += (rnd() - .5) * j; hl.y += (rnd() - .5) * j; hr.y += (rnd() - .5) * j;
      o.bar.worldToLocal(hl); o.bar.worldToLocal(hr);
      st.sm.hL.position.copy(hl); st.sm.hR.position.copy(hr);
      for (const [h, a, S] of [[st.sm.hL, st.sm.aL, SH_L], [st.sm.hR, st.sm.aR, SH_R]]) { a.position.copy(h.position); o.bar.localToWorld(w2.copy(S)); a.lookAt(w2); a.scale.z = h.position.distanceTo(S); }
    }
    if (using1 && playing && !(L9.cine)) {
      o.bar.updateWorldMatrix(true, false); o.bar.localToWorld(w0.set(0, .39, -.9));
      const k = st.k, jx = (rnd() - .5) * .004 * k, jy = (rnd() - .5) * .004 * k;
      cam.position.set(w0.x + jx, w0.y + jy, w0.z + jx);
      const cp = cos(pitch + (rnd() - .5) * .004 * k);
      cam.lookAt(cam.position.x - sin(yaw) * cp, cam.position.y - sin(pitch), cam.position.z - cos(yaw) * cp);
    }
  }
  /* la 1.ª persona de vGAI (viewmodel) queda apagada: el arma real y las manos del modelo la reemplazan */
  function lockVM() {
    try {
      if (!VM32 || !VM32.R) return;
      for (const k in VM32.R) {
        const r = VM32.R[k] && VM32.R[k].root; if (!r || r.__mg50) continue; r.__mg50 = 1; let v = r.visible;
        Object.defineProperty(r, 'visible', { get: () => k !== 'MG' && !(P.mg && curMG && curMG.mg50 && level !== 7 && !curMG.k15) && v, set: x => { v = x; }, configurable: true });
      }
    } catch (e) { }
  }

  /* ================================================================== SERVIDORES NPC */
  /* funda + pistola: geometría con colores de vértice, una por facción; material propio por soldado */
  const EQG = {};
  function eqGeo(fac) {
    if (EQG[fac]) return EQG[fac]; const lea = fac === 'E' ? [.1, .1, .11] : [.33, .2, .1], wd = [.25, .15, .08], st = [.08, .08, .09];
    const h = Bk(); CC = lea; box(h, .085, .2, .15, 0, -.1, 0); box(h, .09, .035, .16, 0, .0, 0); box(h, .02, .17, .02, .045, -.1, .075); CC = [lea[0] * .6, lea[1] * .6, lea[2] * .6]; box(h, .09, .1, .03, 0, -.02, .09);
    const pi = Bk(); CC = wd; box(pi, .03, .09, .05, 0, .09, -.02, -.25, 0, 0); CC = st; box(pi, .032, .035, .1, 0, .13, .01);
    const pd = Bk(); CC = wd; box(pd, .032, .045, .09, 0, 0, 0, .0, 0, 0); box(pd, .03, .09, .04, 0, -.01, -.03, .0, 0, 0); CC = st; box(pd, .03, .045, .2, 0, -.12, .0);
    /* orientación en mano: cañón hacia -y del marcador de mano */
    const pd2 = Bk(); CC = wd; box(pd2, .036, .05, .09, 0, .02, -.02); CC = st; box(pd2, .03, .18, .045, 0, -.1, .0); box(pd2, .016, .03, .03, 0, -.2, .0);
    CC = null; return EQG[fac] = { hol: geoOf(h), pin: geoOf(pi), pis: geoOf(pd2) };
  }
  function equip(n) {
    if (n.mg50eq) return n.mg50eq; const u = n.u; if (!u || !u.b || !u.mR) return null;
    const fac = String(n.v32k || '').charAt(0) === 'E' ? 'E' : 'V', G = eqGeo(fac);
    const mat = () => new T.MeshLambertMaterial({ vertexColors: true });
    const m1 = mat(), hol = new T.Mesh(G.hol, m1); hol.position.set(-.31, .02, .04); u.b.add(hol);
    const pin = new T.Mesh(G.pin, m1); pin.position.set(-.31, .02, .04); u.b.add(pin);
    const pis = new T.Mesh(G.pis, mat()); pis.visible = false; u.mR.add(pis);
    n.pis = pis; n.mg50eq = { hol, pin, pis, fac }; return n.mg50eq;
  }
  /* IK de 2 huesos para un brazo (marco del pecho) */
  const A1 = .36, A2 = .42, UY = V3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), vS = V3(), vD = V3(), vP = V3(), vE = V3(), vH = V3(), vX = V3();
  UY.set(0, -1, 0);
  function ik(n, side, tw, rise) {
    const u = n.u, arm = side === 'L' ? u.aL : u.aR, el = side === 'L' ? u.eL : u.eR, ch = u.ch;
    vH.copy(tw); ch.worldToLocal(vH); vS.copy(arm.position); vD.subVectors(vH, vS); let D = vD.length(); const mx = (A1 + A2) * .995; if (D > mx) { D = mx; } if (D < .12) D = .12;
    vD.normalize(); const x = (D * D + A1 * A1 - A2 * A2) / (2 * D), h = Math.sqrt(Math.max(0, A1 * A1 - x * x));
    vP.set(side === 'L' ? .7 : -.7, -.8 + (rise || 0), -.4); vP.addScaledVector(vD, -vP.dot(vD)).normalize();
    vE.copy(vS).addScaledVector(vD, x).addScaledVector(vP, h);
    vX.copy(vE).sub(vS).normalize(); q1.setFromUnitVectors(UY, vX); arm.quaternion.copy(q1);
    vX.copy(vS).addScaledVector(vD, D).sub(vE).normalize(); q2.setFromUnitVectors(UY, vX); el.quaternion.copy(q1.clone().invert().multiply(q2));
  }
  function releaseOp(n) {
    if (!n.mg50on) return; n.mg50on = false; const u = n.u;
    if (n.g && n.g.userData && n.g.userData.psOn) { const q = n.mg50eq; if (q) q.pis.visible = q.pin.visible = q.hol.visible = false; return; }
    u.l1.position.y = u.l2.position.y = .8; u.hd.rotation.z = 0;
    const e = n.mg50eq; if (e) { e.pin.visible = true; e.pis.visible = false; }
  }
  const CREW = new Map();
  function scan(dt) {
    CREW.clear(); const list = typeof NPC11 !== 'undefined' ? NPC11 : [];
    for (const n of list) {
      if (n.lv !== level || !n.g.visible) { if (n.mg50on) releaseOp(n); continue; }
      let M = null, role = null;
      if (n.mgM && n.mgM.mg50) { M = n.mgM; role = 'op'; }
      else if (n.gmg && n.gmg.mg50 && n.gr === 'mg') { M = n.gmg; role = n.act === 'mgload' ? 'ld' : 'op'; }
      else if (n.mgOp18 && n.mgOp18.mg50) { M = n.mgOp18; role = 'op'; }
      else if (n.mg50x && n.mg50x.mg50) { M = n.mg50x; role = n.mg50role || 'op'; }
      const dead = n.dead17 || n.down17 || (n.hp !== undefined && n.hp <= 0);
      if (!M || dead) { if (n.mg50op) { n.mg50op = null; releaseOp(n); } continue; }
      equip(n); if (n.rif) n.rif.visible = false; if (n.grip) n.grip.visible = false;
      const c = n.mg50op && n.mg50op.M === M ? n.mg50op : (n.mg50op = { M, role, mode: 'idle', pt: 0, tg: null });
      c.role = role; c.dt = dt; const e = CREW.get(M) || (CREW.set(M, {}), CREW.get(M)); if (role === 'op') e.op = n; else e.ld = n; c.e = e;
    }
    ST.ops = 0;
    for (const [M, e] of CREW) {
      const st = M.mg50, r = M.g.rotation.y, playerOn = P.mg && curMG === M;
      if (e.op && !playerOn) {
        const n = e.op, c = n.mg50op, p = n.g.position, px = M.x - sin(r) * 1.2, pz = M.z - cos(r) * 1.2;
        if (hyp(p.x - px, p.z - pz) < 1.25) {            /* en el puesto: se acomoda detrás del afuste */
          const k = Math.min(1, dt * 6); p.x += (px - p.x) * k; p.z += (pz - p.z) * k; n.g.rotation.y = r; n.f = r; n.vx = n.vz = 0; if (n.post18) { n.post18[0] = px; n.post18[1] = pz; }
          c.on = true; n.mg50on = true; ST.ops++;
        } else c.on = false;
        /* objetivo: apuntar el cañón en elevación (la travesía ya la mueve la lógica existente) */
        const tg = n.tg && n.tg.hp > 0 && enemies.includes(n.tg) ? n.tg : null; c.tg = tg;
        const want = tg ? -Math.atan2((tg.g.position.y + 1.1) - ((M.y || 0) + 1.25), Math.max(4, hyp(tg.g.position.x - M.x, tg.g.position.z - M.z))) : 0;
        M.bar.rotation.x += (cl(want, -.5, .25) - M.bar.rotation.x) * Math.min(1, dt * 3);
        /* recarga de cinta */
        if (st.rlN > 0) { st.rlN -= dt; if (st.rlN <= 0) { M.belt = 250; M.heat = 0; } n.mc = Math.max(n.mc || 0, .25); }
        else if (M.belt <= 0) { st.rlN = TRL; }
        if (M.oh > 0) n.mc = Math.max(n.mc || 0, .25);
        st.k0 = 1;
        /* defensa con pistola si hay un enemigo encima */
        c.pt -= dt; let foe = null, bd = 6; for (const en of enemies) { if (en.hp <= 0) continue; const q = en.g.position, d = hyp(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; foe = en; } }
        c.foe = foe && c.on ? foe : null;
      }
      if (e.ld && !playerOn) {
        const n = e.ld, c = n.mg50op, p = n.g.position, px = M.x + cos(r) * .95 - sin(r) * .05, pz = M.z - sin(r) * .95 - cos(r) * .05;
        if (hyp(p.x - px, p.z - pz) < 1.3) { const k = Math.min(1, dt * 6); p.x += (px - p.x) * k; p.z += (pz - p.z) * k; n.g.rotation.y = r - PI / 2; n.f = r - PI / 2; n.vx = n.vz = 0; c.on = true; n.mg50on = true; ST.ops++; } else c.on = false;
        let foe = null, bd = 22; for (const en of enemies) { if (en.hp <= 0) continue; const q = en.g.position, d = hyp(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; foe = en; } }
        c.foe = foe; c.pt -= dt;
        /* sin servidor: el cargador no empuña la MG, se defiende con la pistola */
        if (foe && !e.op && c.pt <= 0) pistolShot(n, foe, c);
      } else if (e.ld) e.ld.mg50op.on = false;
      if (e.op && e.op.mg50op.foe && !playerOn && e.op.mg50op.pt <= 0) pistolShot(e.op, e.op.mg50op.foe, e.op.mg50op);
    }
    /* operadores desplazados por el jugador: pasan a cargador junto a la caja (o pistola si hay un enemigo cerca) */
    for (const n of list) {
      const c = n.mg50op; if (!c || n.lv !== level) continue; const M = c.M, playerOn = P.mg && curMG === M;
      if (playerOn && c.role === 'op' && !(n.dead17 || n.down17)) {
        const r = M.g.rotation.y, p = n.g.position, px = M.x + cos(r) * DSP_X + sin(r) * DSP_Z, pz = M.z - sin(r) * DSP_X + cos(r) * DSP_Z, k = Math.min(1, dt * 6);
        if (hyp(p.x - px, p.z - pz) < 1.9) { p.x += (px - p.x) * k; p.z += (pz - p.z) * k; n.g.rotation.y = r - PI / 2; n.f = r - PI / 2; n.vx = n.vz = 0; c.on = true; n.mg50on = true; c.role2 = 'ld'; } else c.on = false;
        c.pt -= dt; let foe = null, bd = 20; for (const en of enemies) { if (en.hp <= 0) continue; const q = en.g.position, d = hyp(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; foe = en; } }
        c.foe = foe; if (foe && c.pt <= 0) pistolShot(n, foe, c);
      } else if (c.role2) c.role2 = null;
    }
  }
  /* v50.10 · puesto del servidor desplazado cuando el jugador usa la MG: a la izquierda y ATRÁS del plano de la cámara (cámara en z=-.9 del marco del arma),
     así su casco queda fuera del cono de visión (antes x=.95, z=-.05: a ~50° del eje, tapaba el borde izquierdo de la pantalla) */
  const DSP_X = 1.5, DSP_Z = -1.35;
  function pistolShot(n, foe, c) {
    c.pt = 1 + rnd() * .9; const e = n.mg50eq; if (!e) return; c.draw = 1.2;
    const u = n.u; u.mR.updateWorldMatrix(true, false); const o = u.mR.localToWorld(V3().set(0, -.35, 0)), q = foe.g.position, t = V3().set(q.x + (rnd() - .5) * 1.4, 1.1, q.z + (rnd() - .5) * 1.4);
    if (typeof trc16 === 'function') trc16(o, t, 0xffe0a0); if (typeof burst === 'function') burst(o.x, o.y, o.z, 0xffd080, 2, .1, 2);
    if (typeof npcShot === 'function') npcShot('pistol', n.g.position.x, n.g.position.z);
    if (rnd() < .3 && typeof hurt === 'function') hurt(foe, 14, 'b', { name: n.name });
  }
  /* pose del servidor / cargador, aplicada después de la animación base del soldado */
  const _na = npcAnim11;
  npcAnim11 = function (n, dt) {
    _na.call(this, n, dt); const c = n.mg50op; if (!c) return;
    if (c.draw > 0) c.draw -= dt;
    /* tanda 12: el soldado procedural (esqueleto nuevo) lo posa ANIMSOLD.servir desde procsold; la IK de acá es del rig viejo */
    if (n.g && n.g.userData && n.g.userData.psOn) { const q = n.mg50eq; if (q) { q.pis.visible = q.pin.visible = q.hol.visible = false; } return; }
    try {
      if (c.on) poseOp(n, c, dt); else if (c.draw > 0 && n.mg50eq) poseDraw(n, c);
      else if (n.mg50eq) { n.mg50eq.pin.visible = true; n.mg50eq.pis.visible = false; }
    } catch (e) { ST.errs++; ST.err = String(e && e.stack || e).slice(0, 300); }
  };
  function poseDraw(n, c) {
    const e = n.mg50eq, u = n.u; e.pin.visible = false; e.pis.visible = true; const f = c.foe; if (!f) return;
    n.g.updateMatrixWorld(true); const q = f.g.position; w0.set(q.x, 1.2, q.z);
    u.ch.localToWorld(w1.copy(u.aR.position)); w2.subVectors(w0, w1).normalize(); w3.copy(w1).addScaledVector(w2, .72); ik(n, 'R', w3, 0);
    u.ch.localToWorld(w1.copy(u.aL.position)); w3.copy(w1).addScaledVector(w2, .35); w3.y -= .1; ik(n, 'L', w3, 0);
  }
  function poseOp(n, c, dt) {
    const u = n.u, M = c.M, st = M.mg50, e = c.e, t = n.t, role = c.role2 || c.role, fire = st.k > .2, ru = rlU(M);
    const draw = c.draw > 0 && c.foe && role === 'op' && hyp(c.foe.g.position.x - n.g.position.x, c.foe.g.position.z - n.g.position.z) < 6;
    const k = Math.min(1, dt * 10), bl = (a, b) => a + (b - a) * k;
    /* postura: arrodillado sobre la rodilla derecha, pie izquierdo adelante, torso inclinado hacia las empuñaduras */
    u.l1.position.y = u.l2.position.y = .58; u.b.position.y = bl(u.b.position.y, .58);
    u.l1.rotation.x = bl(u.l1.rotation.x, .05); u.k1.rotation.x = bl(u.k1.rotation.x, 1.55); u.l2.rotation.x = bl(u.l2.rotation.x, -1.05); u.k2.rotation.x = bl(u.k2.rotation.x, 1.05);
    const lean = role === 'op' ? .2 : .32; u.b.rotation.x = bl(u.b.rotation.x, lean + (fire ? .03 : 0));
    u.ch.rotation.x = Math.sin(t * 1.8) * .012 + (fire ? st.k * .02 : 0);
    const look = Math.sin(t * .45 + st.ph) * (fire || c.tg ? .08 : .55);
    u.hd.rotation.y = bl(u.hd.rotation.y, role === 'op' ? look : .6 * Math.sin(t * .6) - 1.0); u.hd.rotation.x = bl(u.hd.rotation.x, role === 'op' ? (c.tg || fire ? .12 : .02) : .25);
    n.g.updateMatrixWorld(true); M.g.updateMatrixWorld(true);
    if (draw) { poseDraw(n, c); return; }
    const e2 = n.mg50eq; if (e2) { e2.pin.visible = true; e2.pis.visible = false; }
    const hl = w0, hr = w1, j = fire ? st.k * .014 : .0015;
    if (role === 'op') {
      if (ru >= 0) { if (e.ld) kpos(M, GL, hl); else path(M, KEYL, ru, hl); path(M, KEYR, ru, hr); }
      else { kpos(M, GL, hl); kpos(M, GR, hr); }
      hl.x += (rnd() - .5) * j; hl.y += (rnd() - .5) * j; hr.y += (rnd() - .5) * j; hr.z += (rnd() - .5) * j;
      ik(n, 'L', hl, 0); ik(n, 'R', hr, 0);
    } else {
      if (ru >= 0) path(M, KEYLD, ru, hl); else { kpos(M, KEYLD[0][1], hl); hl.y += Math.sin(st.advD * 20) * .01; }
      kpos(M, KEYLDR[0][1], hr);
      if (ru >= 0 && ru > .3 && ru < .7) hr.y += .06 * Math.sin((ru - .3) / .4 * 3.14);
      ik(n, 'L', hl, 0); ik(n, 'R', hr, 0);
    }
  }

  /* tiros de las dotaciones: se detectan en mgCrew17 (cinta, calor, retroceso, cerrojo, casquillo, fogonazo) */
  if (typeof mgCrew17 === 'function') {
    const _mc = mgCrew17;
    mgCrew17 = function (n, dt) {
      const M = n.mgM;
      if (M && M.mg50) {
        if (P.mg && curMG === M) {              /* el jugador la usa: el servidor se corre al lado de la caja (no delante de la cámara) */
          const r = M.g.rotation.y, tx = M.x + cos(r) * DSP_X + sin(r) * DSP_Z, tz = M.z - sin(r) * DSP_X + cos(r) * DSP_Z, p = n.g.position;
          if (hyp(p.x - tx, p.z - tz) > .7) { n.tgt = [tx, tz]; n.sp = 4; } else { n.tgt = null; n.act = 'crouch'; }
          return;
        }
        if (M.mg50.rlN > 0 || M.oh > 0) n.mc = Math.max(n.mc || 0, .3);
      }
      const mb0 = n.mb, r = _mc.apply(this, arguments);
      if (M && M.mg50 && n.mb !== mb0 && !(P.mg && curMG === M)) {
        M.belt--; M.heat += .02; if (M.heat >= 1 && !(M.oh > 0)) M.oh = 2.6; onShot(M, false);
      }
      return r;
    };
  }
  /* la lógica de tiro del servidor existente se detiene mientras recarga/sobrecalienta (ver scan: n.mc) */
  if (typeof aaNest18 === 'function') {
    const _aa = aaNest18;
    aaNest18 = function () { const r = _aa.apply(this, arguments); try { if (r && r.gn && r.M) { r.gn.mgOp18 = r.M; } } catch (e) { } return r; };
  }

  /* ------------------------------------------------------------------ bucle principal */
  const _upd = update;
  update = function (dt) {
    const r = _upd.apply(this, arguments);
    if (typeof playing === 'undefined' || !playing) return r;
    const t0 = performance.now();
    try {
      const d = Math.min(dt || .016, .06); lockVM();
      for (const o of MGS) {
        if (!o.mg50 || o.lv !== level) continue;
        if (o.mg50.rest === undefined) o.mg50.rest = o.g.rotation.y;
        if (P.mg && curMG === o && level !== 7 && !o.k15) playerTick(o, d);
        tickInst(o, d);
      }
      if (hid && !(P.mg && curMG && curMG.mg50)) { P.g.visible = true; hid = false; }
      scan(d); tickCas(d);
    } catch (e) { ST.errs++; ST.err = String(e && e.stack || e).slice(0, 300); if (ST.errs < 4) console.warn('mg08_v50', e); }
    { const dtm = performance.now() - t0; ST.ms += (dtm - ST.ms) * .05; if (dtm > ST.mx) ST.mx = dtm; }
    return r;
  };

  /* ------------------------------------------------------------------ API / costo */
  function cost() {
    const G = template(), n = k => vcount(G[k]);
    const mg = ['mount', 'mbox', 'mboxS', 'mboxB', 'gunS', 'gunB', 'gunW', 'gunR', 'gunD', 'jacket', 'shield', 'rounds', 'tips', 'tape', 'wheel', 'rod', 'link', 'blk', 'lid', 'hnd', 'boxLid', 'coil', 'fist', 'arm'].reduce((a, k) => a + n(k), 0) + 4 + 8 * 2 + vcount(G.link);
    const sol = eqGeo('V'); return { mgVertsPerInstance: mg, holsterPistolVertsPerSoldier: vcount(sol.hol) + vcount(sol.pin) + vcount(sol.pis), meshesPerMG: 22 };
  }
  window.MG50 = {
    v: 50, ST, cost, mats, template, dress, setBolt, CREW, TRL,
    stats: () => ({ inst: ST.inst, shots: ST.shots, errs: ST.errs, err: ST.err, ops: ST.ops, ms: +ST.ms.toFixed(3), maxMs: +ST.mx.toFixed(2) }),
    crew: (M, n, role) => { n.mg50x = M; n.mg50role = role || 'op'; },     /* registrar un servidor/cargador en cualquier NPC */
    startReload: M => { if (M && M.mg50) { if (P.mg && curMG === M) { M.rl = TRL; M.mg50.rlDur = TRL; } else M.mg50.rlN = TRL; } }
  };
})();
