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
  const ST = { inst: 0, errs: 0, err: '', shots: 0, ms: 0, ops: 0 };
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
      brass: L({ color: 0xc09a3c, emissive: 0x2a1e06 }), wood: L({ color: 0xd8b088, map: woodTex }), rub: L({ color: 0x3a3e32 }), dark: L({ color: 0x07080a }),
      cloth: L({ color: 0xcfcab0, map: clothTex }), tip: L({ color: 0x8a5a38 }), box: L({ map: boxTex, color: 0xffffff }), glove: L({ color: 0x4a4636 }), sleeve: L({ color: 0x55604a }),
      flash: null
    };
    return MT;
  }

  /* ------------------------------------------------------------------ fusión de geometría por material */
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3(), _n3 = new T.Matrix3(), _w = new T.Vector3();
  const Bk = () => ({ p: [], n: [], u: [], i: [] });
  function put(bk, geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e); _v.set(x || 0, y || 0, z || 0); _s.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
    _m.compose(_v, _q, _s); _n3.getNormalMatrix(_m);
    const pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv, base = bk.p.length / 3;
    for (let i = 0; i < pa.count; i++) {
      _w.fromBufferAttribute(pa, i).applyMatrix4(_m); bk.p.push(_w.x, _w.y, _w.z);
      _w.fromBufferAttribute(na, i).applyMatrix3(_n3).normalize(); bk.n.push(_w.x, _w.y, _w.z);
      bk.u.push(ua ? ua.getX(i) : 0, ua ? ua.getY(i) : 0);
    }
    if (geo.index) for (let i = 0; i < geo.index.count; i++) bk.i.push(geo.index.getX(i) + base); else for (let i = 0; i < pa.count; i++) bk.i.push(base + i);
  }
  function geoOf(bk) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(bk.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(bk.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(bk.u, 2));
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
    box(gs, .075, .05, .08, 0, .17, -.1); box(gs, .03, .21, .014, 0, .29, -.115, -.12, 0, 0);
    box(gs, .06, .035, .03, 0, .31, -.12); box(gs, .012, .012, .03, 0, .43, -.135);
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
    const sh = new T.Shape(), W = .5, H0 = -.37, H1 = .58, c = .13;
    sh.moveTo(-W + c, H0); sh.lineTo(W - c * .4, H0); sh.lineTo(W, H0 + c * .4); sh.lineTo(W, H1 - c); sh.lineTo(W - c, H1); sh.lineTo(-W + c * .5, H1); sh.lineTo(-W, H1 - c * .5); sh.lineTo(-W, H0 + c); sh.closePath();
    const h1 = new T.Path(); h1.moveTo(-.16, -.2); h1.lineTo(-.16, .27); h1.lineTo(.16, .27); h1.lineTo(.16, -.2); h1.closePath();
    const h2 = new T.Path(); h2.moveTo(-.085, .34); h2.lineTo(-.085, .46); h2.lineTo(.085, .46); h2.lineTo(.085, .34); h2.closePath();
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
    for (const grp of [g, bar]) while (grp.children.length) grp.remove(grp.children[0]);
    const mk = (geo, mat, par, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); (par || bar).add(m); return m; };
    const sm = {};
    /* montaje */
    mk(G.mount, M.steel, g); mk(G.mbox, M.wood, g); mk(G.mboxS, M.steel, g); mk(G.mboxB, M.brass, g);
    const decal = new T.Mesh(G.decal, M.box); decal.position.set(.43 + .171, .6, .04); decal.rotation.y = PI / 2; g.add(decal);
    const dec2 = new T.Mesh(G.decal, M.box); dec2.position.set(.43 - .171, .6, .04); dec2.rotation.y = -PI / 2; g.add(dec2);
    const lid = new T.Mesh(G.boxLid, M.wood); lid.position.set(.43, .73, .04 - .26); g.add(lid); sm.lid = lid;
    mk(G.coil, M.brass, g, .43, .731, .04);
    const shield = new T.Group(); shield.position.set(0, 1.15, .42); shield.rotation.x = -.12; g.add(shield);
    const shm = new T.Mesh(G.shield, M.plate); shm.position.y = 1.15 - 1.15 + .105; shield.add(shm);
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

  window.MG50 = { v: 50, ST, mats, template, dress, setBolt, setRod };
})();
