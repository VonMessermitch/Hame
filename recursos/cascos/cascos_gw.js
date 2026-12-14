/* =====================================================================================
   CASCOS_GW · cascos de la Gran Guerra como recurso del juego
   Modelo fuente: «Great War helmets» de Volmet (Sketchfab, CC-BY-4.0)
     https://sketchfab.com/3d-models/great-war-helmets-bbb1f1743a144b9791ba8622485f59f1
   Archivo: assets/models/helmets/great_war_helmets.glb  (3 mallas: Brodie, Adrian, Stahlhelm)

   El GLB trae Z arriba, cada casco mirando a un lado distinto y una textura de un solo color
   plano. Este módulo, al cargar:
     · lleva cada malla a Y arriba, con el frente hacia +Z (el frente del hueso hd de mkSoldier),
       la base del ala en y=0 y el ancho ajustado a la cabeza del motor;
     · pinta por vértice (sin texturas: barato para el móvil) la pintura de la facción con
       moteado, ala y borde oscurecidos, desgaste en las aristas y saltaduras de pintura;
     · pega la insignia de la facción (calcomanía de pocos triángulos) sobre la superficie.

   API (window.CASCOS_GW):
     cargar()                      -> Promise<bool>   (idempotente)
     listo                         true cuando las mallas están normalizadas
     crear(faccion, o)             -> THREE.Mesh      faccion: clave de PALETAS u objeto {tipo, base, ...}
                                      o: {semilla, sucio (0..1), insignia (false para quitarla), nieve}
     poner(hd, faccion, o)         -> Mesh            lo cuelga del hueso de la cabeza (y = BASE_Y)
     PALETAS, TIPOS, BASE_Y, ANCHO
   La geometría se cachea por tipo+paleta+semilla: los soldados de una escuadra la comparten.
   ===================================================================================== */
(function (g) {
  'use strict';
  const T = g.THREE; if (!T) return;
  const URL = 'assets/models/helmets/great_war_helmets.glb';
  const TIPOS = ['Brodie', 'Adrian', 'Stahlhelm'];
  /* giro (Y) que lleva el frente de cada malla a +Z: el Adrian mira a +X, el Stahlhelm a -X */
  const FRENTE = { Brodie: 0, Adrian: -Math.PI / 2, Stahlhelm: -Math.PI / 2 };
  /* ancho total del ala (m, marco del hd) y altura del borde inferior sobre el origen del hd.
     La cabeza de mkSoldier es un cubo de 0,40 × 0,385 (x ±0,2, y −0,025…0,36, z −0,2…0,225): las esquinas
     superiores quedan a 0,283 del eje, así que la copa tiene que cubrirlas. Referencia: el casco «helm» de v16
     mide 0,70 de ala con la copa hasta y=0,50; el de Volskaya (v32) 0,75 hasta 0,53. */
  const ANCHO = { Brodie: .8, Adrian: .78, Stahlhelm: .72 }, BASE_Y = { Brodie: .25, Adrian: .2, Stahlhelm: .235 };

  /* paletas por facción (colores tomados del canon de cada una; ver docs/*_FACCION.md y recursos/uniformes) */
  const PALETAS = {
    eisenmark: { tipo: 'Stahlhelm', base: 0x3a4148, borde: 0x23282d, insignia: 'hexagono', ins: 0x5a6068, ins2: 0x7a1a24, lado: 1 }, // Stahlhelm hechtgrau, escudo de hierro con ribete granate
    veyrn:     { tipo: 'Stahlhelm', base: 0x2e3236, borde: 0x1a1c1e, insignia: 'franja', ins: 0x2e4c7e },                     // acero oscuro, franja azul de cuello
    volskaya:  { tipo: 'Adrian',    base: 0x56603f, borde: 0x3a402a, insignia: 'escarapela', ins: 0xe6e2d6, ins2: 0x2c6a3a },  // verde ruso, escarapela blanca y verde
    zhenghua:  { tipo: 'Brodie',    base: 0x6a6440, borde: 0x4a462c, insignia: 'estrella', ins: 0xd0201a },                    // caqui de la infantería de marina, estrella roja
    praga:     { tipo: 'Brodie',    base: 0x2c2e2a, borde: 0x1c1d1a, insignia: 'escarapela', ins: 0xd8d4c8, ins2: 0xb02020 },  // ala ancha negra (vz.20) — opcional, Praga ya tiene PRAGA_CASCO
    nilo:      { tipo: 'Brodie',    base: 0x4e5a52, borde: 0x343c36, insignia: false },                                        // reemplazo del casco «helm» genérico de los capítulos I–IX
    aliado:    { tipo: 'Adrian',    base: 0x5a6a7c, borde: 0x3a4652, insignia: 'escarapela', ins: 0xe6e2d6, ins2: 0x2a3a7a }
  };

  const C = g.CASCOS_GW = { listo: false, fallo: null, PALETAS, TIPOS, BASE_Y, ANCHO, geo: {}, cache: new Map(), stats: { geos: 0 } };
  let prom = null;

  /* ---------- carga y normalización ---------- */
  function normalizar(scene) {
    scene.updateMatrixWorld(true);
    for (const n of TIPOS) {
      const o = scene.getObjectByName(n); if (!o) throw new Error('falta la malla ' + n);
      let m = null; o.traverse((x) => { if (x.isMesh && !m) m = x; });
      let geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld);
      geo.rotateY(FRENTE[n]);
      geo.computeBoundingBox(); let bb = geo.boundingBox; const sz = bb.getSize(new T.Vector3()), ce = bb.getCenter(new T.Vector3());
      geo.translate(-ce.x, -bb.min.y, -ce.z);
      const k = ANCHO[n] / Math.max(sz.x, sz.z); geo.scale(k, k, k);
      geo.deleteAttribute('uv'); if (geo.attributes.uv2) geo.deleteAttribute('uv2');   // la textura del GLB es un color plano: no se usa
      if (!geo.index) geo = toIndexed(geo);
      geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
      C.geo[n] = geo;
    }
  }
  function toIndexed(geo) { return geo; }
  function cargar() {
    if (prom) return prom;
    prom = new Promise((ok) => {
      try {
        if (!T.GLTFLoader) throw new Error('sin GLTFLoader');
        new T.GLTFLoader().load(URL, (gl) => { try { normalizar(gl.scene); C.listo = true; ok(true); } catch (e) { C.fallo = e.message; ok(false); } },
          undefined, (e) => { C.fallo = String((e && e.message) || e); ok(false); });
      } catch (e) { C.fallo = e.message; ok(false); }
    });
    return prom;
  }
  C.cargar = cargar;
  /* para herramientas: normalizar desde un ArrayBuffer ya leído */
  C.desdeBuffer = (buf) => new Promise((ok) => new T.GLTFLoader().parse(buf, '', (gl) => { try { normalizar(gl.scene); C.listo = true; ok(true); } catch (e) { C.fallo = e.message; ok(false); } }, (e) => { C.fallo = String(e); ok(false); }));

  /* ---------- pintura por vértice ---------- */
  const fr = (x) => x - Math.floor(x);
  const h3 = (x, y, z, s) => fr(Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.19) * 43758.5453);
  function ruido(x, y, z, s) {                               // ruido de valor suave (trilineal)
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz); let r = 0;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++)
      r += h3(ix + a, iy + b, iz + c, s) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
    return r;
  }
  function pintar(geo, P, o) {
    const pos = geo.attributes.position, nor = geo.attributes.normal, n = pos.count, col = new Float32Array(n * 3);
    const base = new T.Color(P.base), borde = new T.Color(P.borde || P.base), metal = new T.Color(0x8a8c88), oxido = new T.Color(0x5a3a22), nieve = new T.Color(0xeef2f4);
    const sd = (o.semilla || 1) * 7.31, sucio = o.sucio == null ? .5 : o.sucio, H = geo.boundingBox.max.y || .2;
    const c = new T.Color();
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), ny = nor.getY(i), yy = y / H;
      const m = ruido(x * 22, y * 22, z * 22, sd) * .6 + ruido(x * 60, y * 60, z * 60, sd + 3) * .4;   // moteado de la pintura
      c.copy(base).multiplyScalar(.86 + m * .24);
      if (yy < .14) c.lerp(borde, .55 * (1 - yy / .14) + .2);                                        // ala y canto, más oscuros
      if (ny < -.3) c.lerp(borde, .45);                                                               // cara interior del ala
      if (yy > .8 && ny > .6) c.multiplyScalar(1.07);                                                 // copa más gastada por el sol
      const ar = ruido(x * 90, y * 90, z * 90, sd + 9);                                               // saltaduras: metal desnudo en aristas y ala
      if (ar > .78 - sucio * .1 && (yy < .2 || Math.abs(ny) < .25)) c.lerp(metal, .55);
      if (sucio > .3 && ruido(x * 14, y * 14, z * 14, sd + 21) > .74 && yy < .45) c.lerp(oxido, .35 * sucio);   // óxido y barro bajo
      if (o.nieve && ny > .45) c.lerp(nieve, Math.min(1, (ny - .45) * 2.2) * .85);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
  }

  /* ---------- insignias: calcomanías apoyadas en la superficie ---------- */
  const _rc = new T.Raycaster();
  function sobreSuperficie(mesh, dir, h) {                    // punto y normal del casco en la dirección horizontal dir, a la altura h (0..1)
    const H = mesh.geometry.boundingBox.max.y, o = new T.Vector3(dir.x * 2, h * H, dir.z * 2), d = new T.Vector3(-dir.x, 0, -dir.z).normalize();
    _rc.set(o, d); const r = _rc.intersectObject(mesh, false)[0]; if (!r) return null;
    const nrm = r.face.normal.clone(); return { p: r.point, n: nrm };
  }
  function decal(geos, forma, s, P, mesh, dir, h, c1, c2) {
    const hit = sobreSuperficie(mesh, dir, h); if (!hit) return;
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), hit.n);
    const mq = new T.Matrix4().makeRotationFromQuaternion(q);
    const put = (gm, col, off) => { gm.applyMatrix4(mq); gm.translate(hit.p.x + hit.n.x * off, hit.p.y + hit.n.y * off, hit.p.z + hit.n.z * off); pintaPlano(gm, col); geos.push(gm); };
    if (forma === 'hexagono') { const a = new T.CircleGeometry(s, 6); put(a, c2, .002); const b = new T.CircleGeometry(s * .74, 6); put(b, c1, .003); }
    else if (forma === 'escarapela') { put(new T.CircleGeometry(s, 14), c1, .002); put(new T.CircleGeometry(s * .55, 12), c2, .003); }
    else if (forma === 'estrella') { put(estrella(s), c1, .002); }
    else if (forma === 'cruz') { put(new T.CircleGeometry(s, 14), c2 != null ? c2 : 0xf2f2ee, .002); put(new T.PlaneGeometry(s * 1.3, s * .36), c1, .003); put(new T.PlaneGeometry(s * .36, s * 1.3), c1, .0031); }
    else if (forma === 'franja') { put(new T.PlaneGeometry(s * 3.2, s * .7), c1, .002); }
  }
  function estrella(s) { const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? s * .42 : s; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); } return new T.ShapeGeometry(sh); }
  function pintaPlano(gm, hex) { const c = new T.Color(hex), n = gm.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } gm.setAttribute('color', new T.BufferAttribute(a, 3)); if (gm.attributes.uv) gm.deleteAttribute('uv'); }
  function unir(lista) {                                       // fusión simple (posición, normal, color; todo indexado)
    let nv = 0, ni = 0; const L = lista.map((x) => x.index ? x : x.setIndex([...Array(x.attributes.position.count).keys()]));
    for (const x of L) { nv += x.attributes.position.count; ni += x.index.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), Cc = new Float32Array(nv * 3), I = new Uint32Array(ni); let ov = 0, oi = 0;
    for (const x of L) { const c = x.attributes.position.count; if (!x.attributes.normal) x.computeVertexNormals();
      P.set(x.attributes.position.array, ov * 3); N.set(x.attributes.normal.array, ov * 3); Cc.set(x.attributes.color.array, ov * 3);
      for (let k = 0; k < x.index.count; k++) I[oi + k] = x.index.array[k] + ov; ov += c; oi += x.index.count; }
    const gm = new T.BufferGeometry(); gm.setAttribute('position', new T.BufferAttribute(P, 3)); gm.setAttribute('normal', new T.BufferAttribute(N, 3)); gm.setAttribute('color', new T.BufferAttribute(Cc, 3));
    gm.setIndex(new T.BufferAttribute(I, 1)); gm.computeBoundingBox(); gm.computeBoundingSphere(); return gm;
  }

  /* ---------- casco por facción ---------- */
  const MAT = new T.MeshLambertMaterial({ vertexColors: true });
  C.MAT = MAT;
  function paleta(f) { return typeof f === 'string' ? (PALETAS[f] || PALETAS.nilo) : Object.assign({ tipo: 'Brodie', base: 0x4e5a52 }, f || {}); }
  function geometria(f, o) {
    o = o || {}; const P = paleta(f), tipo = TIPOS.indexOf(P.tipo) >= 0 ? P.tipo : 'Brodie';
    const key = [tipo, P.base, P.borde, o.insignia === false ? 0 : P.insignia, o.semilla || 1, o.sucio == null ? .5 : o.sucio, o.nieve ? 1 : 0].join('|');
    let gm = C.cache.get(key); if (gm) return gm;
    const g0 = C.geo[tipo].clone(); pintar(g0, P, o);
    const partes = [g0];
    if (P.insignia && o.insignia !== false) {
      const tmp = new T.Mesh(C.geo[tipo]); tmp.updateMatrixWorld(true);
      if (P.insignia === 'hexagono') decal(partes, 'hexagono', .034, P, tmp, new T.Vector3(P.lado || -1, 0, .15).normalize(), .52, P.ins, P.ins2);   // costado izquierdo, como la calcomanía de escudo
      else if (P.insignia === 'franja') decal(partes, 'franja', .02, P, tmp, new T.Vector3(0, 0, -1), .34, P.ins);
      else decal(partes, P.insignia, P.insignia === 'estrella' ? .058 : P.insignia === 'cruz' ? .05 : .03, P, tmp, new T.Vector3(0, 0, 1), tipo === 'Brodie' ? .62 : .5, P.ins, P.ins2);
    }
    gm = partes.length > 1 ? unir(partes) : g0; C.cache.set(key, gm); C.stats.geos++; return gm;
  }
  function crear(f, o) {
    if (!C.listo) return null;
    const m = new T.Mesh(geometria(f, o), MAT); m.name = 'casco_gw'; m.castShadow = true;
    m.userData.cascoGW = { faccion: typeof f === 'string' ? f : 'custom', tipo: paleta(f).tipo };
    return m;
  }
  C.crear = crear;
  C.poner = function (hd, f, o) { const m = crear(f, o); if (!m || !hd) return m; m.position.set(0, BASE_Y[m.userData.cascoGW.tipo] + ((o && o.dy) || 0), (o && o.dz) || 0); hd.add(m); return m; };
})(typeof window !== 'undefined' ? window : globalThis);
