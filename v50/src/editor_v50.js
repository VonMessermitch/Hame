/* v50 · editor_v50 — «Editor de mapas» (fase 1)
   Entrada: botón «Editor de mapas» en el menú del códice (#codL).
   Terreno base: campo vacío · mapa del 17 sin misión · mapa del 18 sin misión.
   Contrato compartido: window.PIEZAS50 = {list, byId, reg(p)} (idempotente: si piezas_v50 ya lo creó, se reutiliza).
     p = {id, nombre, cat, origen, params:{variante:[..], escala:[min,max], fac:[..], rolPor:{fac:[..]}, ..},
          crear(x,z,ry,opts)->{g, ob:[colisiones], quitar()}, costo:{tris,draws}, icono?, disponible?:false, motivo?}
   x,z de crear() son coordenadas ABSOLUTAS de mundo; ry en radianes; opts = {variante, escala, ...params elegidos}.
   API: EDIT50 {launch, items, add, remove, select, undo, redo, test, back, save, load, exportar, importar, cost, destroy}
   Nada se crea por cuadro; al salir se libera todo (quitar() de cada pieza + recarga limpia). */
(function () {
'use strict';
if (typeof T === 'undefined' || typeof window === 'undefined' || window.EDIT50) return;
const PI = Math.PI, $e = id => document.getElementById(id);
const clampN = (v, a, b) => v < a ? a : v > b ? b : v;

/* ====================================================================== contrato PIEZAS50 */
const PZ = window.PIEZAS50 = window.PIEZAS50 || { list: [], byId: {} };
PZ.list = PZ.list || []; PZ.byId = PZ.byId || {};
if (typeof PZ.reg !== 'function') PZ.reg = function (p) {
  if (!p || !p.id) return null; const i = PZ.list.findIndex(q => q.id === p.id);
  if (i >= 0) PZ.list[i] = p; else PZ.list.push(p); PZ.byId[p.id] = p; PZ.ver = (PZ.ver | 0) + 1; return p;
};

/* ====================================================================== bases de terreno */
const CQM = (window.CQ50 && window.CQ50.maps) || {};
const X17_ = typeof X17 !== 'undefined' ? X17 : (CQM[17] ? CQM[17].X : 160000);
const X18_ = typeof X18 !== 'undefined' ? X18 : (CQM[18] ? CQM[18].X : 200000);
const BASES = {
  vacio: { id: 'vacio', map: 17, X: X17_, Z: 2600, nombre: 'Campo vacío', hw: 160, start: [0, 0], vacio: true },
  m17: { id: 'm17', map: 17, X: X17_, Z: 0, nombre: 'Mapa del 17 · Karsk (sin misión)', start: [46, 34], bounds: (CQM[17] && CQM[17].bounds) || [-215, 255, -975, 95] },
  m18: { id: 'm18', map: 18, X: X18_, Z: 0, nombre: 'Mapa del 18 · Varnholt (sin misión)', start: [1, 39], bounds: (CQM[18] && CQM[18].bounds) || [-315, 315, -915, 118] }
};
const LIM = { tris: 50000, draws: 80 };   // presupuesto de lo agregado por el editor (Moto G84 / Adreno 619)
const CATS = [['inicio', 'Inicio', '*'], ['muralla', 'Murallas', '#'], ['casa', 'Casas', 'H'], ['tienda', 'Tiendas', 'A'], ['trinchera', 'Trincheras', '='], ['fortif', 'Fortificaciones', 'F'],
  ['vehiculo', 'Vehículos', 'V'], ['soldado', 'Soldados', 'S'], ['arma', 'Armas', '+'], ['utileria', 'Utilería', 'U'], ['vegetacion', 'Vegetación', 'T'], ['terreno', 'Terreno', '~'], ['bandera', 'Banderas', 'P']];

/* ====================================================================== utilidades de piezas */
const rmFrom = (a, o) => { const i = a.indexOf(o); if (i >= 0) a.splice(i, 1); };
function dropOb(list) { if (!list) return; for (const o of list) { rmFrom(obst, o); rmFrom(obstB, o); rmFrom(covers, o); } }
function disposeG(g) { if (!g) return; g.traverse(m => { if (m.isMesh && m.geometry) { try { m.geometry.dispose(); } catch (e) { } } }); }
function bakeG(g) {   // funde un grupo estático en pocas mallas (1 por textura): multiplica color de vértice × color de material
  try {
    let bad = false; g.traverse(m => { if (m.isSprite || m.isLine || m.isPoints || m.isInstancedMesh || m.isSkinnedMesh) bad = true; }); if (bad) return g;
    const vis = m => { for (let o = m; o; o = o.parent) { if (o.visible === false) return false; if (o === g) break; } return true; };
    g.updateMatrixWorld(true); const inv = new T.Matrix4().copy(g.matrixWorld).invert(), by = new Map();
    g.traverse(m => { if (m.isMesh && m.geometry && m.geometry.attributes.position && vis(m)) { const mt = Array.isArray(m.material) ? m.material[0] : m.material; const k = (mt.map ? mt.map.uuid : '-') + '|' + (mt.transparent ? 1 : 0) + '|' + mt.side + '|' + (mt.isMeshBasicMaterial ? 'b' : 'l'); let a = by.get(k); if (!a) by.set(k, a = { mt, ms: [] }); a.ms.push(m); } });
    if (!by.size) return g; const out = new T.Group(), v = new T.Vector3(), nm = new T.Matrix3();
    for (const [k, { mt, ms }] of by) {
      let nv = 0, ni = 0; for (const m of ms) { const q = m.geometry; nv += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), cl = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let vo = 0, io = 0;
      for (const m of ms) {
        const q = m.geometry, pa = q.attributes.position, na = q.attributes.normal, ua = q.attributes.uv, ca = q.attributes.color, mm = Array.isArray(m.material) ? m.material[0] : m.material, mc = mm.color || { r: 1, g: 1, b: 1 };
        const mx = new T.Matrix4().multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(mx);
        for (let i = 0; i < pa.count; i++) {
          v.fromBufferAttribute(pa, i).applyMatrix4(mx); pos.set([v.x, v.y, v.z], (vo + i) * 3);
          if (na) { v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (vo + i) * 3); }
          if (ua) { uv[(vo + i) * 2] = ua.getX(i); uv[(vo + i) * 2 + 1] = ua.getY(i); }
          const uc = mm.vertexColors && ca; cl[(vo + i) * 3] = (uc ? ca.getX(i) : 1) * mc.r; cl[(vo + i) * 3 + 1] = (uc ? ca.getY(i) : 1) * mc.g; cl[(vo + i) * 3 + 2] = (uc ? ca.getZ(i) : 1) * mc.b;
        }
        if (q.index) for (let i = 0; i < q.index.count; i++) idx[io++] = q.index.getX(i) + vo; else for (let i = 0; i < pa.count; i++) idx[io++] = vo + i;
        vo += pa.count;
      }
      const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); G.setAttribute('uv', new T.BufferAttribute(uv, 2)); G.setAttribute('color', new T.BufferAttribute(cl, 3)); G.setIndex(new T.BufferAttribute(idx, 1)); G.computeBoundingSphere();
      const M = mt.isMeshBasicMaterial ? new T.MeshBasicMaterial({ map: mt.map, vertexColors: true, side: mt.side, transparent: mt.transparent }) : new T.MeshLambertMaterial({ map: mt.map, vertexColors: true, side: mt.side, transparent: mt.transparent, opacity: mt.opacity });
      out.add(new T.Mesh(G, M));
    }
    const par = g.parent; out.position.copy(g.position); out.rotation.copy(g.rotation); out.scale.copy(g.scale); if (par) par.remove(g); disposeG(g); (par || scene).add(out); return out;
  } catch (e) { return g; }
}
function wrapPiece(g, ob, extra) {
  return { g, ob: ob || [], quitar() { try { if (extra) extra(); } catch (e) { } if (g) { if (g.parent) g.parent.remove(g); disposeG(g); } dropOb(this.ob); this.ob = []; } };
}
function capture(fn) {   // agrupa lo que una función del juego agregó a la escena y a las colisiones
  const s0 = scene.children.length, o0 = obst.length, b0 = obstB.length, c0 = covers.length;
  const ret = fn(); const g = new T.Group(); g.userData.abs = 1;
  for (const ch of scene.children.slice(s0)) g.add(ch); scene.add(g);
  return { g, ret, ob: obst.slice(o0).concat(obstB.slice(b0), covers.slice(c0)) };
}
const circ = (x, z, r) => { const o = { x, z, r }; obst.push(o); return o; };
function slices(cx, cz, w, d, h, ry, y0) {   // caja girada → hileras de AABB (colisiones alineadas a ejes)
  const out = [], q = ((Math.round(ry / (PI / 2)) % 4) + 4) % 4;
  if (Math.abs(ry - Math.round(ry / (PI / 2)) * PI / 2) < .02) { const sw = q % 2; const o = { x: cx, z: cz, hw: (sw ? d : w) / 2, hd: (sw ? w : d) / 2, h }; if (y0) o.y0 = y0; obstB.push(o); return [o]; }
  const L = Math.max(w, d), s = Math.min(w, d), ax = w >= d ? 0 : 1, step = Math.max(s * .7, .35), n = Math.max(1, Math.ceil(L / step));
  const ux = Math.cos(ry), uz = -Math.sin(ry), vx = Math.sin(ry), vz = Math.cos(ry);   // ejes locales x, z del objeto girado por rotation.y
  const dx = ax ? vx : ux, dz = ax ? vz : uz;
  for (let i = 0; i < n; i++) { const t = (i + .5) / n * L - L / 2, o = { x: cx + dx * t, z: cz + dz * t, hw: s / 2 * .95, hd: s / 2 * .95, h }; if (y0) o.y0 = y0; obstB.push(o); out.push(o); }
  return out;
}

/* ====================================================================== estado del editor */
const ED = window.EDIT50 = { ver: 'v50.1', on: false, mode: 'off', pend: null, cfg: null, items: [], sel: null, brush: null, tool: 'place', grid: 1, rotStep: 15, brushR: 0, brushO: {}, hist: [], hi: 0, slotsKey: 'ed50_slots', autoKey: 'ed50_auto' };
let B = BASES.vacio, UID = 1, INST = new Map(), C_ = { tx: 0, tz: 0, ty: 0, dist: 42, yaw: 0, pitch: 0.95 };
let ROOT = null, OV = null, GRIDH = null, RING = null, HOVER = null, started = false, saveT = 0, lastCost = { tris: 0, draws: 0, n: 0 };
let fogSave = null, camSave = null, hudHidden = [], nameMap = '';

const gh = (x, z) => { try { if (B.vacio) return 0; return (B.map === 17 ? floor17(x - B.X, z) : floor18(x - B.X, z)) || 0; } catch (e) { return 0; } };

/* ====================================================================== piezas propias (las que ya tienen función en el juego) */
const RECIPE = { done: {} };
function hasFn(n) { try { return typeof eval(n) === 'function'; } catch (e) { return false; } }
const E50 = () => window.EIS50 && window.EIS50.mod;
function regM(p) {   // registra una pieza propia; si otro módulo ya tiene ese id, la mía se llama id_ed
  p._ed = 1; const ex = PZ.byId[p.id]; if (ex && !ex._ed) { p.id += '_ed'; p.nombre += ' (editor)'; }
  return PZ.reg(p);
}
function regSoldiers() {
  const V = (typeof KNL32 !== 'undefined' && KNL32.V) ? Object.keys(KNL32.V) : ['rifle', 'mg', 'officer', 'medic', 'sapper', 'mortar', 'observer'];
  const Ev = (typeof KNL32 !== 'undefined' && KNL32.E) ? Object.keys(KNL32.E) : ['rifle', 'assault', 'gren', 'mg', 'officer', 'eng', 'crew', 'scout', 'naval'];
  const tr = E50() && E50().tropas, roles = tr && tr.ROLES ? Object.keys(tr.ROLES).filter(r => r !== 'verwundet') : [];
  const rolPor = { volskaya: V, veyrn: Ev }; if (roles.length) rolPor.eisenmark = roles;
  regM({
    id: 'soldado', nombre: 'Soldado', cat: 'soldado', origen: 'mkSoldier · volsk32 / veyrn32 / EIS50.tropas', params: { fac: Object.keys(rolPor), rolPor, escala: [.85, 1.2] }, costo: { tris: 1200, draws: 4 },
    crear(x, z, ry, o) {
      o = o || {}; const fac = o.fac || 'volskaya', rol = o.rol || (rolPor[fac] || [])[0], esc = o.escala || 1;
      if (fac === 'eisenmark') {
        const m = E50() && E50().tropas; if (!m) return null;
        const f = m.make(rol, { x, z, ry, stat: true, plinth: false }); if (!f) return null; if (!f.parent) scene.add(f); if (esc !== 1) f.scale.multiplyScalar(esc);
        const ob = [circ(x, z, .4)]; return wrapPiece(f, ob);
      }
      const team = fac === 'veyrn', n = npc11(x, z, { name: 'Soldado', coat: team ? 0x3a3f4a : 0x56604a, hat: 'helm', hatC: team ? 0x2a2c2e : 0x56604c, officer: rol === 'officer', f: ry });
      n.lv = -9; try { arm13(n, rol === 'mg' ? 'lmg' : rol === 'assault' ? 'smg' : rol === 'officer' ? 'p' : 'r'); } catch (e) { }
      try { if (team) veyrn32(n, rol); else volsk32(n, rol); } catch (e) { try { (team ? veyrn32 : volsk32)(n, 'rifle'); } catch (e2) { } }
      try { for (let i = 0; i < 22; i++) { n.act = 'idle'; npcAnim11(n, .05); } } catch (e) { }
      n.g.rotation.y = ry; if (esc !== 1) n.g.scale.multiplyScalar(esc);
      rmFrom(NPC11, n); const g = bakeG(n.g);
      return wrapPiece(g, [circ(x, z, .4)]);
    }
  });
}
function regMG() {
  if (!hasFn('mkMG08')) return;
  regM({
    id: 'mg08', nombre: 'MG 08 Maxim', cat: 'arma', origen: 'mkMG08 (nivel 9+)', params: { escala: [1, 1] }, costo: { tris: 900, draws: 10 },
    crear(x, z, ry) { const m = mkMG08(x, z, 0, level); m.g.rotation.y = ry; const ob = [circ(x, z, .55)]; return wrapPiece(m.g, ob, () => rmFrom(MGS, m)); }
  });
}
function regVehicles() {
  const side = s => s === 'veyrn' ? 'veyrn' : 'volsk';
  const addV = (id, nombre, params, make) => regM({
    id, nombre, cat: 'vehiculo', origen: 'VEH32', params, costo: { tris: 4000, draws: 12 },
    crear(x, z, ry, o) {
      o = o || {}; const v = make(o); if (!v) return null; vehSpawn32(v, x - VEH32.X, z, ry);
      if (o.escala && o.escala !== 1) v.g.scale.setScalar(o.escala);
      v.ally = true; v.crewHp = 0;
      return { g: v.g, ob: [v.ob].filter(Boolean), v, quitar() { try { v.alive = false; v.on = false; rmFrom(VEH32.list, v); if (v.hit) rmFrom(HIT9, v.hit); if (v.ob) rmFrom(obstB, v.ob); if (v.g.parent) v.g.parent.remove(v.g); disposeG(v.g); } catch (e) { } } };
    }
  });
  if (hasFn('tank32')) addV('veh_tanque', 'Tanque (VEH32)', { variante: ['volsk:light', 'veyrn:medium', 'volsk:medium', 'veyrn:light'], escala: [1, 1] }, o => { const [s, k] = (o.variante || 'volsk:light').split(':'); return tank32(side(s), k); });
  if (hasFn('armcar32')) addV('veh_autoametr', 'Autoametralladora', { variante: ['volsk', 'veyrn'], escala: [1, 1] }, o => armcar32(side(o.variante)));
  if (hasFn('truck32')) addV('veh_camion', 'Camión', { variante: ['volsk', 'veyrn'], escala: [1, 1] }, o => truck32(side(o.variante)));
  if (typeof VEH32 !== 'undefined' && typeof VEH32.eis32 === 'function') addV('veh_eis', 'Blindado Eisenmark E-1…E-4', { variante: ['E1', 'E2', 'E3', 'E4'], escala: [1, 1] }, o => VEH32.eis32(o.variante || 'E1', 'veyrn'));
  if (hasFn('mkTank16')) regM({
    id: 'veh_tank16', nombre: 'Tanque pesado (mkTank16)', cat: 'vehiculo', origen: 'mkTank16', params: { variante: ['sh', 'en', 'st', 'wr', 'hero'], escala: [.9, 1.1] }, costo: { tris: 5000, draws: 14 },
    crear(x, z, ry, o) { o = o || {}; const g = mkTank16(o.variante || 'sh'); g.position.set(x, 0, z); g.rotation.y = ry - PI / 2; if (o.escala) g.scale.setScalar(o.escala); scene.add(g); const ob = slices(x, z, 7, 3.4, 2.6, ry); return wrapPiece(bakeG(g), ob); }
  });
}
function regCampo() {
  const m = E50() && E50().campo; if (!m || typeof m.segment !== 'function') return;
  const SEG = ['recto', 'angulo', 'curva', 'entrada', 'fuego', 'refugio', 'ramal'];
  const mkSeg = (isNest) => function (x, z, ry, o) {
    o = o || {}; const s = isNest ? m.nest(x, z, ry, { estado: 3, sacos: o.sacos === 'doble' ? 2 : 1 }) : m.segment(x, z, ry, { tipo: o.variante || 'recto', estado: 3, sacos: o.sacos === 'doble' ? 2 : 1 });
    if (!s) return null; return { g: s.g, ob: s.ob, quitar() { try { s.remove(); } catch (e) { } } };
  };
  regM({ id: 'trinchera', nombre: 'Tramo de trinchera', cat: 'trinchera', origen: 'EIS50.campo.segment', params: { variante: SEG, sacos: ['simple', 'doble'], escala: [1, 1] }, costo: { tris: 2500, draws: 8 }, crear: mkSeg(false), snap90: true });
  regM({ id: 'nido_mg', nombre: 'Nido de ametralladora', cat: 'trinchera', origen: 'EIS50.campo.nest', params: { sacos: ['simple', 'doble'], escala: [1, 1] }, costo: { tris: 3000, draws: 10 }, crear: mkSeg(true), snap90: true });
  if (typeof m.wire === 'function') regM({
    id: 'alambrada', nombre: 'Alambrada', cat: 'fortif', origen: 'EIS50.campo.wire', params: { variante: ['10 x 3', '6 x 2', '16 x 3'], escala: [1, 1] }, costo: { tris: 600, draws: 3 }, snap90: true,
    crear(x, z, ry, o) { const [w, d] = String((o && o.variante) || '10 x 3').split(' x ').map(Number), sw = Math.round(ry / (PI / 2)) % 2 !== 0; const g = sw ? m.wire(x, z, d, w) : m.wire(x, z, w, d); return wrapPiece(g, []); }
  });
  regM({ id: 'panzergraben', nombre: 'Panzergraben (foso antitanque)', cat: 'trinchera', origen: 'EIS50.campo.panzergraben', params: {}, costo: { tris: 8000, draws: 10 }, disponible: false, motivo: 'Se construye en un lugar fijo del nivel 11; no se puede mover.', crear() { return null; } });
}
function regSacos() {
  if (!hasFn('sb9')) return;
  regM({
    id: 'sacos_sb9', nombre: 'Muro de sacos terreros', cat: 'fortif', origen: 'sb9 (instanciado)', params: { variante: ['4 x 1,2 x 1,2', '6 x 1,2 x 1,2', '3 x 1 x 1,6', '8 x 1,4 x 1,5'], escala: [1, 1] }, costo: { tris: 12, draws: 0 }, snap90: true,
    crear(x, z, ry, o) {
      const [w, d, h] = String((o && o.variante) || '4 x 1,2 x 1,2').split(' x ').map(s => parseFloat(s.replace(',', '.'))), sw = Math.round(ry / (PI / 2)) % 2 !== 0;
      const c = sb9(x, z, sw ? d : w, sw ? w : d, h); if (!c) return null;
      return { g: new T.Group(), ob: [c.ob], rad: Math.max(w, d) / 2 + .3, cx: x, cz: z, quitar() { try { rmFrom(obstB, c.ob); rmFrom(covers, c.cv); rmFrom(COV9, c); c.w = c.d = 0; sbSet(c, .001); } catch (e) { } } };
    }
  });
}
function regVarios() {
  /* cajas de munición */
  if (typeof PB === 'function') regM({
    id: 'caja_municion', nombre: 'Caja de munición', cat: 'utileria', origen: 'propio', params: { variante: ['apilada x1', 'apilada x2', 'apilada x4'], escala: [.8, 1.4] }, costo: { tris: 48, draws: 1 },
    crear(x, z, ry, o) {
      o = o || {}; const n = parseInt(String(o.variante || 'x1').replace(/\D/g, '')) || 1, s = o.escala || 1, q = PB(), g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
      for (let i = 0; i < n; i++) { const lx = (i % 2 ? .45 : -.45) * (n > 1 ? 1 : 0), ly = Math.floor(i / 2) * .36; pBox(q, .8, .34, .5, 0x4a5236, lx, .17 + ly, 0); pBox(q, .82, .04, .52, 0x2c3220, lx, .36 + ly, 0); pBox(q, .5, .02, .06, 0xd8c890, lx, .372 + ly, 0); pBox(q, .06, .2, .52, 0x2c3220, lx - .25, .17 + ly, 0); pBox(q, .06, .2, .52, 0x2c3220, lx + .25, .17 + ly, 0); }
      pbMesh(q, g); g.scale.setScalar(s); scene.add(g); return wrapPiece(g, slices(x, z, (n > 1 ? 1.7 : .8) * s, .55 * s, (.36 * (1 + Math.floor((n - 1) / 2))) * s, ry));
    }
  });
  /* árboles y roca */
  if (typeof PB === 'function') {
    regM({
      id: 'pino', nombre: 'Pino', cat: 'vegetacion', origen: 'propio', params: { variante: ['mediano', 'alto', 'joven'], escala: [.8, 1.5] }, costo: { tris: 90, draws: 1 },
      crear(x, z, ry, o) { o = o || {}; const hk = { mediano: 1, alto: 1.5, joven: .6 }[o.variante] || 1, q = PB(), g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const h = 5 * hk;
        pCyl(q, .16, .26, h * .5, 0x4a3320, 0, h * .25, 0, 0, 0, 0, 6); for (let i = 0; i < 4; i++) pCyl(q, .05, 1.7 * hk - i * .33 * hk, h * .36, i % 2 ? 0x2c4a28 : 0x35562f, 0, h * (.38 + i * .17), 0, 0, 0, 0, 7);
        pbMesh(q, g); g.scale.setScalar(o.escala || 1); scene.add(g); return wrapPiece(g, [circ(x, z, .35 * (o.escala || 1))]); }
    });
    regM({
      id: 'arbusto', nombre: 'Arbusto', cat: 'vegetacion', origen: 'propio', params: { variante: ['verde', 'seco'], escala: [.7, 1.6] }, costo: { tris: 60, draws: 1 },
      crear(x, z, ry, o) { o = o || {}; const q = PB(), g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const c = o.variante === 'seco' ? [0x7a6a3a, 0x6a5a30] : [0x3e6a2c, 0x34582a];
        for (let i = 0; i < 5; i++) { const a = i * 1.26; pBox(q, .7, .55, .7, c[i % 2], Math.cos(a) * .35, .3, Math.sin(a) * .35, 0, a, 0); } pbMesh(q, g); g.scale.setScalar(o.escala || 1); scene.add(g); return wrapPiece(g, []); }
    });
    regM({
      id: 'roca', nombre: 'Roca', cat: 'terreno', origen: 'propio', params: { variante: ['chica', 'grande'], escala: [.7, 2.2] }, costo: { tris: 60, draws: 1 },
      crear(x, z, ry, o) { o = o || {}; const k = (o.variante === 'grande' ? 2 : 1) * (o.escala || 1), q = PB(), g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
        pBox(q, 1.3 * k, .8 * k, 1.1 * k, 0x7a7870, 0, .35 * k, 0, .1, .4, .08); pBox(q, .9 * k, .6 * k, .8 * k, 0x6a6862, .4 * k, .25 * k, .3 * k, .2, .9, 0); pbMesh(q, g); scene.add(g); return wrapPiece(g, [circ(x, z, .7 * k)]); }
    });
  }
  /* palmera del nivel 1 (capturada) */
  if (hasFn('palm')) regM({ id: 'palmera', nombre: 'Palmera', cat: 'vegetacion', origen: 'palm()', params: { escala: [1, 1] }, costo: { tris: 220, draws: 14 }, crear(x, z, ry) { const c = capture(() => palm(x, z)); return wrapPiece(bakeG(c.g), c.ob); } });
  /* caballos */
  const cab = E50() && E50().caballos;
  if (cab && typeof cab.horse === 'function') regM({
    id: 'caballo', nombre: 'Caballo', cat: 'soldado', origen: 'EIS50.caballos.horse', params: { variante: ['bay', 'dark', 'grey', 'black', 'chestnut', 'roan'], jinete: ['sin jinete', 'con jinete'], escala: [1, 1] }, costo: { tris: 1800, draws: 8 },
    crear(x, z, ry, o) { o = o || {}; const h = cab.horse(x, z, { coat: o.variante || 'bay', ry, rider: o.jinete === 'con jinete' ? 'reiter' : undefined, mountable: false }); if (!h) return null; return { g: h.g, ob: [circ(x, z, .8)], quitar() { try { h.dispose(); rmFrom(cab.free || [], h); } catch (e) { } disposeG(h.g); dropOb(this.ob); } }; }
  });
  /* banderas de Conquista A–E y bases */
  if (typeof PB === 'function') {
    const COLB = { neutral: 0xa6a6a0, volskaya: 0x62b873, veyrn: 0xd4523f }, TXC = {};
    const letterT = (L) => { if (TXC[L]) return TXC[L]; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = 'rgba(20,16,10,.7)'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.fillStyle = '#ffe9a8'; x.font = 'bold 40px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(L, 32, 34); return TXC[L] = new T.CanvasTexture(c); };
    regM({
      id: 'bandera', nombre: 'Bandera de Conquista', cat: 'bandera', origen: 'Conquista (CQ50)', params: { letra: ['A', 'B', 'C', 'D', 'E'], bando: ['neutral', 'volskaya', 'veyrn'], escala: [1, 1] }, costo: { tris: 90, draws: 3 },
      crear(x, z, ry, o) {
        o = o || {}; const g = new T.Group(); g.position.set(x, 0, z); const q = PB(); pCyl(q, .09, .12, 9, 0x4a3a2a, 0, 4.5, 0, 0, 0, 0, 8); pCyl(q, .7, .9, .35, 0x6b6a62, 0, .17, 0, 0, 0, 0, 10); pCyl(q, .16, .16, .3, 0xc8a848, 0, 9.1, 0, 0, 0, 0, 8); pbMesh(q, g);
        const cl = new T.Mesh(new T.PlaneGeometry(2.6, 1.7, 4, 3), new T.MeshLambertMaterial({ color: COLB[o.bando] || COLB.neutral, side: T.DoubleSide })); cl.geometry.translate(1.3, 0, 0); cl.position.set(.1, 8.1, 0); cl.rotation.y = ry; g.add(cl);
        const sp = new T.Sprite(new T.SpriteMaterial({ map: letterT(o.letra || 'A'), transparent: true, depthWrite: false })); sp.scale.set(2.4, 2.4, 1); sp.position.y = 11.2; g.add(sp);
        scene.add(g); const ob = [{ x, z, hw: .45, hd: .45, h: 9 }]; obstB.push(ob[0]); return wrapPiece(g, ob);
      }
    });
    regM({
      id: 'base_spawn', nombre: 'Base de despliegue', cat: 'bandera', origen: 'Conquista (CQ50)', params: { bando: ['volskaya', 'veyrn'], escala: [1, 1] }, costo: { tris: 60, draws: 2 },
      crear(x, z, ry, o) { o = o || {}; const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const q = PB(); pCyl(q, 3, 3, .12, o.bando === 'veyrn' ? 0x6a2a24 : 0x2f5a3a, 0, .06, 0, 0, 0, 0, 14); pBox(q, .15, 3.4, .15, 0x4a3a2a, 0, 1.7, 0); pBox(q, 1.3, .8, .05, o.bando === 'veyrn' ? 0xd4523f : 0x62b873, .7, 3, 0); pbMesh(q, g); scene.add(g); return wrapPiece(g, []); }
    });
  }
}
function regAll() { for (const f of [regSoldiers, regMG, regVehicles, regCampo, regSacos, regVarios]) { if (RECIPE.done[f.name]) continue; try { const n0 = PZ.list.length; f(); if (PZ.list.length > n0 || PZ.byId[{ regSoldiers: 'soldado', regMG: 'mg08' }[f.name]]) RECIPE.done[f.name] = 1; } catch (e) { console.warn('ED reg', f.name, e); } } }

/* ====================================================================== instancias */
function costOf(g, p) {
  let tris = 0, draws = 0;
  if (g) g.traverse(m => { if ((m.isMesh || m.isLine || m.isPoints) && m.geometry) { const gg = m.geometry, n = gg.index ? gg.index.count / 3 : (gg.attributes.position ? gg.attributes.position.count / 3 : 0), k = m.isInstancedMesh ? (m.count || 1) : 1; tris += n * k; draws += Array.isArray(m.material) ? m.material.length : 1; } else if (m.isSprite) draws += 1; });
  if (!draws && p && p.costo) { tris = p.costo.tris || 0; draws = p.costo.draws || 0; }
  return { tris: Math.round(tris), draws };
}
function build(item) {
  if (item.id === '_inicio') return buildStart(item);
  const p = PZ.byId[item.id]; if (!p || p.disponible === false || typeof p.crear !== 'function') return null;
  const wx = B.X + item.x, wz = B.Z + item.z, ry = item.r * PI / 180; let r = null;
  try { r = p.crear(wx, wz, ry, Object.assign({}, item.o || {})); } catch (e) { console.warn('ED crear', item.id, e); return null; }
  if (!r) return null; if (!r.g) r.g = new T.Group();
  if (!r.g.parent) scene.add(r.g);
  const bb = new T.Box3().setFromObject(r.g), sz = new T.Vector3(), ct = new T.Vector3(); let cx = wx, cz = wz, rad = r.rad || 0;
  if (!bb.isEmpty()) { bb.getSize(sz); bb.getCenter(ct); if (Math.hypot(ct.x - wx, ct.z - wz) < 30) { cx = ct.x; cz = ct.z; } rad = rad || Math.max(.7, Math.min(40, Math.max(sz.x, sz.z) / 2)); }
  else if (!r.g.position.lengthSq() && r.g.children.length === 0) rad = rad || .8;
  if (r.cx !== undefined) { cx = r.cx; cz = r.cz; }
  const inst = { item, r, cx, cz, rad: rad || .8, cost: costOf(r.g, p), g0: r.g.position.clone() };
  r.g.userData.edUid = item.u; INST.set(item.u, inst); return inst;
}
function buildStart(item) {
  const g = new T.Group(); const wx = B.X + item.x, wz = B.Z + item.z, ry = item.r * PI / 180; g.position.set(wx, gh(wx, wz), wz); g.rotation.y = ry; g.userData.edOnly = 1;
  const m = new T.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: .9, depthTest: false });
  const c = new T.Mesh(new T.CylinderGeometry(.5, .5, 1.7, 10), m); c.position.y = .85; c.renderOrder = 998; const a = new T.Mesh(new T.ConeGeometry(.5, 1.2, 4), m); a.rotation.x = -PI / 2; a.position.set(0, 1.1, -1.1); a.renderOrder = 998; g.add(c); g.add(a);
  const ring = new T.Mesh(new T.RingGeometry(1.2, 1.4, 24).rotateX(-PI / 2), m); ring.position.y = .05; g.add(ring); scene.add(g);
  const inst = { item, r: { g, ob: [], quitar() { if (g.parent) g.parent.remove(g); disposeG(g); m.dispose(); } }, cx: wx, cz: wz, rad: 1.5, cost: { tris: 0, draws: 0 }, g0: g.position.clone(), start: 1 };
  g.userData.edUid = item.u; INST.set(item.u, inst); return inst;
}
function unbuild(u) {
  const inst = INST.get(u); if (!inst) return; INST.delete(u);
  try { inst.r.quitar && inst.r.quitar(); } catch (e) { console.warn('ED quitar', e); }
  const g = inst.r.g; if (g && g.parent) g.parent.remove(g); dropOb(inst.r.ob);
}
const strip = it => ({ u: it.u, id: it.id, x: it.x, z: it.z, r: it.r, o: it.o || {} });
function snap() { return JSON.stringify(ED.items.map(strip)); }
function commit() { ED.hist = ED.hist.slice(0, ED.hi + 1); ED.hist.push(snap()); if (ED.hist.length > 80) ED.hist.shift(); ED.hi = ED.hist.length - 1; autosaveSoon(); refreshUI(); }
function applySnap(s) {
  const nw = JSON.parse(s), by = new Map(nw.map(i => [i.u, i])), old = ED.items, oldBy = new Map(old.map(i => [i.u, i]));
  for (const it of old) { const n = by.get(it.u); if (!n || JSON.stringify(strip(it)) !== JSON.stringify(n)) unbuild(it.u); }
  for (const it of nw) { const o = oldBy.get(it.u); if (!o || !INST.has(it.u)) build(it); }
  const selU = ED.sel && ED.sel.u; ED.items = nw; ED.sel = selU ? nw.find(i => i.u === selU) || null : null; refreshUI();
}
function undo() { if (ED.hi > 0) { ED.hi--; applySnap(ED.hist[ED.hi]); autosaveSoon(); } }
function redo() { if (ED.hi < ED.hist.length - 1) { ED.hi++; applySnap(ED.hist[ED.hi]); autosaveSoon(); } }
function defaults(p) {
  const o = {}; const pr = p.params || {};
  for (const k in pr) { const v = pr[k]; if (k === 'rolPor') continue; if (k === 'escala' && Array.isArray(v)) o.escala = clampN(1, v[0], v[1]); else if (Array.isArray(v) && v.length) o[k] = v[0]; }
  if (pr.rolPor) { const fac = o.fac || Object.keys(pr.rolPor)[0]; o.rol = (pr.rolPor[fac] || [])[0]; }
  return o;
}
function addItem(id, x, z, r, o, noCommit) {
  const p = PZ.byId[id]; if (id !== '_inicio' && !p) return null;
  if (id === '_inicio') { const ex = ED.items.find(i => i.id === '_inicio'); if (ex) { unbuild(ex.u); ED.items.splice(ED.items.indexOf(ex), 1); } }
  const q = p && p.snap90 ? Math.round(r / 90) * 90 : r;
  const it = { u: UID++, id, x, z, r: ((q % 360) + 360) % 360, o: Object.assign(p ? defaults(p) : {}, o || {}) };
  ED.items.push(it); build(it); if (!noCommit) commit(); return it;
}
function removeItem(it, noCommit) { if (!it) return; unbuild(it.u); const i = ED.items.indexOf(it); if (i >= 0) ED.items.splice(i, 1); if (ED.sel === it) ED.sel = null; if (!noCommit) commit(); }
function rebuild(it) { unbuild(it.u); build(it); }
function totals() { let tris = 0, draws = 0, n = 0; for (const [u, i] of INST) { tris += i.cost.tris; draws += i.cost.draws; if (!i.start) n++; } return lastCost = { tris, draws, n }; }

/* ====================================================================== guardado */
function serialize() { return { v: 1, base: ED.cfg ? ED.cfg.base : 'vacio', nombre: ED.nombre || 'Mapa sin título', grid: ED.grid, cam: { tx: +C_.tx.toFixed(1), tz: +C_.tz.toFixed(1), dist: +C_.dist.toFixed(1), yaw: +C_.yaw.toFixed(2) }, items: ED.items.map(it => [it.id, it.x, it.z, it.r, it.o || {}]) }; }
function parseData(d) {
  if (typeof d === 'string') d = JSON.parse(d);
  if (d && d.b !== undefined && d.i) d = { v: 1, base: d.b, items: d.i, nombre: d.n };
  if (!d || !Array.isArray(d.items)) throw new Error('formato inválido');
  return d;
}
function loadItems(d, noCommit) {
  for (const it of ED.items.slice()) removeItem(it, true);
  ED.items = []; ED.sel = null; ED.nombre = d.nombre || 'Mapa sin título';
  let miss = 0;
  for (const a of d.items) { const it = Array.isArray(a) ? { id: a[0], x: a[1], z: a[2], r: a[3], o: a[4] || {} } : a; if (it.id !== '_inicio' && !PZ.byId[it.id]) { miss++; continue; } addItem(it.id, it.x, it.z, it.r, it.o, true); }
  if (!ED.items.find(i => i.id === '_inicio')) addItem('_inicio', B.start[0], B.start[1], 0, {}, true);
  if (d.cam) { C_.tx = d.cam.tx; C_.tz = d.cam.tz; C_.dist = d.cam.dist || C_.dist; C_.yaw = d.cam.yaw || 0; }
  if (!noCommit) { ED.hist = []; ED.hi = -1; commit(); }
  return miss;
}
function slots() { try { return JSON.parse(localStorage.getItem(ED.slotsKey) || '{}'); } catch (e) { return {}; } }
function saveSlot(n) { const s = slots(), d = serialize(); s[n] = { t: Date.now(), nombre: d.nombre, base: d.base, n: ED.items.length - 1, data: d }; try { localStorage.setItem(ED.slotsKey, JSON.stringify(s)); } catch (e) { toast('No se pudo guardar (almacenamiento lleno)'); return false; } toast('Guardado en la ranura ' + n); return true; }
function loadSlot(n) { const s = slots()[n]; if (!s) return false; if (s.base !== ED.cfg.base) { ED.launch({ base: s.base, data: s.data }); return true; } const m = loadItems(s.data); toast('Cargado: ' + s.nombre + (m ? ' (' + m + ' piezas sin catálogo)' : '')); return true; }
function delSlot(n) { const s = slots(); delete s[n]; try { localStorage.setItem(ED.slotsKey, JSON.stringify(s)); } catch (e) { } refreshUI(); }
function autosaveSoon() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(ED.autoKey, JSON.stringify(serialize())); } catch (e) { } }, 600); }
const b64u = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
function compact() { const d = serialize(); return JSON.stringify({ b: d.base, n: d.nombre, i: d.items }); }
async function pack() {
  const str = compact(), u8 = new TextEncoder().encode(str);
  if (typeof CompressionStream === 'function') { try { const cs = new CompressionStream('deflate-raw'), w = cs.writable.getWriter(); w.write(u8); w.close(); return 'ED50Z:' + b64u(new Uint8Array(await new Response(cs.readable).arrayBuffer())); } catch (e) { } }
  return 'ED50B:' + b64u(u8);
}
async function unpack(t) {
  t = String(t).trim(); if (t[0] === '{') return parseData(t);
  const k = t.slice(0, 6), body = t.slice(6);
  if (k === 'ED50B:') return parseData(new TextDecoder().decode(unb64u(body)));
  if (k === 'ED50Z:') { const ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(); w.write(unb64u(body)); w.close(); return parseData(new TextDecoder().decode(new Uint8Array(await new Response(ds.readable).arrayBuffer()))); }
  throw new Error('código no reconocido');
}
async function importText(t) { const d = await unpack(t); if (d.base && d.base !== ED.cfg.base && BASES[d.base]) { ED.launch({ base: d.base, data: d }); return 'reinicia'; } const m = loadItems(d); return m; }

/* ====================================================================== cámara y entrada */
const ray = new T.Raycaster(), v2 = new T.Vector2();
function camApply() {
  const c = C_, ce = Math.cos(c.pitch);
  const hb = B.vacio ? B.hw : 0;
  if (B.vacio) { c.tx = clampN(c.tx, -hb, hb); c.tz = clampN(c.tz, -hb, hb); } else { c.tx = clampN(c.tx, B.bounds[0], B.bounds[1]); c.tz = clampN(c.tz, B.bounds[2], B.bounds[3]); }
  c.dist = clampN(c.dist, 5, 260); c.pitch = clampN(c.pitch, .2, 1.5);
  const wx = B.X + c.tx, wz = B.Z + c.tz; c.ty = gh(wx, wz);
  cam.position.set(wx + Math.sin(c.yaw) * ce * c.dist, c.ty + Math.sin(c.pitch) * c.dist, wz + Math.cos(c.yaw) * ce * c.dist);
  cam.up.set(0, 1, 0); cam.lookAt(wx, c.ty, wz); cam.updateMatrixWorld(true);
}
function pickGround(px, py) {
  v2.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1); ray.setFromCamera(v2, cam); const o = ray.ray.origin, d = ray.ray.direction; let y = 0, x = 0, z = 0;
  for (let i = 0; i < 3; i++) { if (d.y > -1e-4) return null; const t = (y - o.y) / d.y; x = o.x + d.x * t; z = o.z + d.z * t; y = gh(x, z); }
  return { x: x - B.X, z: z - B.Z, y };
}
function pickPiece(px, py) {
  v2.set(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1); ray.setFromCamera(v2, cam); ray.far = 700;
  const gs = []; for (const [u, i] of INST) if (i.r.g && i.r.g.visible !== false) gs.push(i.r.g);
  let hit = null; try { const h = ray.intersectObjects(gs, true); if (h.length) { let o = h[0].object; while (o && o.userData.edUid === undefined) o = o.parent; if (o) hit = o.userData.edUid; } } catch (e) { }
  if (hit !== null) return ED.items.find(i => i.u === hit) || null;
  const g = pickGround(px, py); if (!g) return null; let best = null, bs = 1e9;
  for (const [u, i] of INST) { const d = Math.hypot(i.cx - B.X - g.x, i.cz - B.Z - g.z); if (d < i.rad + .3 && d / i.rad < bs) { bs = d / i.rad; best = i.item; } }
  return best;
}
const sn = v => ED.grid ? Math.round(v / ED.grid) * ED.grid : Math.round(v * 100) / 100;
const PT = new Map(); let GST = { tapOk: true, drag: null, pinch: null, t0: 0 };
function onDown(e) {
  if (ED.mode !== 'edit') return; try { OV.setPointerCapture(e.pointerId); } catch (er) { }
  PT.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, mouse: e.pointerType === 'mouse', btn: e.button });
  if (PT.size === 1) {
    GST = { tapOk: true, drag: null, pinch: null, t0: performance.now(), moved: 0 };
    if (ED.tool === 'select' && ED.sel && e.button === 0) { const h = pickPiece(e.clientX, e.clientY); if (h === ED.sel) { const g = pickGround(e.clientX, e.clientY); if (g) GST.drag = { it: ED.sel, ox: ED.sel.x - g.x, oz: ED.sel.z - g.z, nx: ED.sel.x, nz: ED.sel.z }; } }
  } else if (PT.size === 2) {
    cancelDrag(); GST.tapOk = false; const [a, b] = [...PT.values()]; GST.pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, a0: Math.atan2(b.y - a.y, b.x - a.x), my0: (a.y + b.y) / 2, dist0: C_.dist, yaw0: C_.yaw, pit0: C_.pitch };
  }
  e.preventDefault();
}
function cancelDrag() { const d = GST.drag; if (d) { const i = INST.get(d.it.u); if (i) i.r.g.position.copy(i.g0); GST.drag = null; } }
function onMove(e) {
  if (ED.mode !== 'edit') return; const p = PT.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse') hoverAt(e.clientX, e.clientY); return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (PT.size === 1) {
    GST.moved += Math.abs(dx) + Math.abs(dy); if (GST.moved > 9) GST.tapOk = false;
    if (p.mouse && (e.buttons & 6)) { C_.yaw -= dx * .006; C_.pitch = clampN(C_.pitch + dy * .005, .2, 1.5); return; }
    if (GST.drag && !GST.tapOk) {
      const g = pickGround(e.clientX, e.clientY); if (g) { const d = GST.drag, nx = sn(g.x + d.ox), nz = sn(g.z + d.oz); d.nx = nx; d.nz = nz; const i = INST.get(d.it.u); if (i) { i.r.g.position.set(i.g0.x + nx - d.it.x, i.g0.y, i.g0.z + nz - d.it.z); } } return;
    }
    if (!GST.tapOk) { const k = 2 * C_.dist * Math.tan(cam.fov * PI / 360) / innerHeight, c = Math.cos(C_.yaw), s = Math.sin(C_.yaw), kv = k / Math.max(.35, Math.sin(C_.pitch));
      C_.tx -= dx * k * c; C_.tz += dx * k * s; C_.tx -= dy * kv * s; C_.tz -= dy * kv * c; }
    if (e.pointerType === 'mouse') hoverAt(e.clientX, e.clientY);
  } else if (PT.size === 2 && GST.pinch) {
    const [a, b] = [...PT.values()], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, ang = Math.atan2(b.y - a.y, b.x - a.x), P0 = GST.pinch;
    C_.dist = clampN(P0.dist0 * P0.d0 / d, 5, 260); let da = ang - P0.a0; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI; C_.yaw = P0.yaw0 - da; C_.pitch = clampN(P0.pit0 + ((a.y + b.y) / 2 - P0.my0) * .004, .2, 1.5);
  }
  e.preventDefault();
}
function onUp(e) {
  const p = PT.get(e.pointerId); if (!p) return; PT.delete(e.pointerId);
  if (ED.mode !== 'edit') return;
  if (PT.size === 0) {
    if (GST.drag && !GST.tapOk) { const d = GST.drag; GST.drag = null; if (d.nx !== d.it.x || d.nz !== d.it.z) { d.it.x = d.nx; d.it.z = d.nz; rebuild(d.it); commit(); } else { const i = INST.get(d.it.u); if (i) i.r.g.position.copy(i.g0); } }
    else if (e.type === 'pointerup' && GST.tapOk && performance.now() - GST.t0 < 600 && p.btn === 0) onTap(p.x, p.y);
    GST.drag = null;
  } else if (PT.size === 1) { GST.pinch = null; GST.tapOk = false; GST.moved = 99; }
}
function onTap(px, py) {
  if (ED.tool === 'place' && ED.brush) {
    const g = pickGround(px, py); if (!g) return; const it = addItem(ED.brush, sn(g.x), sn(g.z), ED.brushR, Object.assign({}, ED.brushO[ED.brush] || {}));
    if (it) { ED.sel = it; } return;
  }
  const h = pickPiece(px, py); ED.sel = h; refreshUI();
}
function hoverAt(px, py) { const g = pickGround(px, py); if (!g || !HOVER) return; HOVER.visible = ED.tool === 'place' && !!ED.brush; HOVER.position.set(B.X + sn(g.x), g.y + .1, B.Z + sn(g.z)); }
function onWheel(e) { if (ED.mode !== 'edit') return; C_.dist = clampN(C_.dist * Math.exp(e.deltaY * .0012), 5, 260); e.preventDefault(); }
const KS = {};
function onKey(e, down) {
  if (!ED.on) return; if (ED.mode === 'test') { if (down && e.code === 'Backspace') { e.preventDefault(); ED.back(); } return; }
  if (ED.mode !== 'edit') return; const tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT') return;
  e.stopImmediatePropagation(); KS[e.code] = down; if (!down) return;
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.shiftKey ? redo() : undo(); e.preventDefault(); return; }
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') { redo(); e.preventDefault(); return; }
  if (e.code === 'Delete' || e.code === 'Backspace') { if (ED.sel) removeItem(ED.sel); }
  else if (e.code === 'KeyR') rotSel(e.shiftKey ? -1 : 1);
  else if (e.code === 'KeyD') dupSel();
  else if (e.code === 'Escape') { ED.sel = null; ED.brush = null; refreshUI(); }
  else if (e.code === 'Tab') { ED.tool = ED.tool === 'place' ? 'select' : 'place'; refreshUI(); e.preventDefault(); }
}
function rotSel(dir) {
  const st = dir * ED.rotStep; if (ED.sel) { const p = PZ.byId[ED.sel.id]; ED.sel.r = (((ED.sel.r + (p && p.snap90 ? 90 * dir : st)) % 360) + 360) % 360; rebuild(ED.sel); commit(); } else { ED.brushR = (((ED.brushR + st) % 360) + 360) % 360; refreshUI(); }
}
function dupSel() { const s = ED.sel; if (!s || s.id === '_inicio') return; const it = addItem(s.id, s.x + (ED.grid || 1) * 2, s.z, s.r, JSON.parse(JSON.stringify(s.o || {}))); if (it) { ED.sel = it; refreshUI(); } }

/* ====================================================================== bucle del editor / prueba */
function setHud(on) { document.body.classList.toggle('ed50e', !on); }
function editFrame(dt) {
  dt = Math.min(dt, .1); const k = dt * C_.dist * .9, c = Math.cos(C_.yaw), s = Math.sin(C_.yaw);
  let mx = (KS.KeyD || KS.ArrowRight ? 1 : 0) - (KS.KeyA || KS.ArrowLeft ? 1 : 0), mz = (KS.KeyS || KS.ArrowDown ? 1 : 0) - (KS.KeyW || KS.ArrowUp ? 1 : 0);
  if (mx || mz) { C_.tx += (mx * c - mz * s) * k * .8; C_.tz += (-mx * s - mz * c) * k * .8; }
  if (KS.KeyQ) C_.yaw += dt * 1.4; if (KS.KeyE) C_.yaw -= dt * 1.4; if (KS.Equal || KS.NumpadAdd) C_.dist *= 1 - dt; if (KS.Minus || KS.NumpadSubtract) C_.dist *= 1 + dt;
  try { if (B.map === 17) fx17(dt, false); else fx18(dt, false); } catch (e) { }
  camApply(); P.g.position.set(B.X + C_.tx, C_.ty, B.Z + C_.tz); P.g.visible = false;
  try { skyMesh.position.copy(cam.position); } catch (e) { }
  // grilla y selección
  const gx = Math.round(C_.tx), gz = Math.round(C_.tz); GRIDH.position.set(B.X + gx, C_.ty + .08, B.Z + gz); GRIDH.visible = true;
  const s2 = ED.sel && INST.get(ED.sel.u); if (s2) { RING.visible = true; RING.position.set(s2.cx, gh(s2.cx, s2.cz) + .12, s2.cz); RING.scale.setScalar(s2.rad + .35); } else RING.visible = false;
  if (!(ED.tool === 'place' && ED.brush)) HOVER.visible = false;
  ED._t = (ED._t || 0) + dt; if (ED._t > .5) { ED._t = 0; uiTick(); }
}
function lvTest(dt, lv) {
  const pp = P.g.position;
  try { if (lv === 17) fx17(dt, false); else fx18(dt, false); } catch (e) { }
  if (B.vacio) { pp.x = clampN(pp.x, B.X - B.hw, B.X + B.hw); pp.z = clampN(pp.z, B.Z - B.hw, B.Z + B.hw); }
  else { pp.x = clampN(pp.x, B.X + B.bounds[0], B.X + B.bounds[1]); pp.z = clampN(pp.z, B.bounds[2], B.bounds[3]); }
  const f = gh(pp.x, pp.z); if (pp.y < f) { pp.y = f; P.vy = Math.max(0, P.vy); P.gnd = true; }
}
{ const _u = update; update = function (dt) {
    if (ED.on && ED.mode === 'edit') return editFrame(dt);
    if (ED.on && ED.mode === 'test') { const r = _u.apply(this, arguments); try { $e('obj').textContent = 'Prueba del mapa · Retroceso o el botón rojo: volver al editor'; $e('arrow').style.display = 'none'; } catch (e) { } return r; }
    return _u.apply(this, arguments); }; }
{ const _a = updT17; updT17 = function (dt) { if (ED.on && ED.mode === 'test' && level === 17) return lvTest(dt, 17); return _a.apply(this, arguments); }; }
{ const _a = updT18; updT18 = function (dt) { if (ED.on && ED.mode === 'test' && level === 18) return lvTest(dt, 18); return _a.apply(this, arguments); }; }
{ const _e = end; end = function (w) { if (ED.on && ED.mode === 'test') { P.hp = 100; return; } return _e.apply(this, arguments); }; }
{ const _h = hitP; hitP = function () { if (ED.on) return; return _h.apply(this, arguments); }; }
for (const [ev, dn] of [['keydown', true], ['keyup', false]]) addEventListener(ev, e => onKey(e, dn), true);

/* ====================================================================== arranque / salida */
let groundMesh = null;
function begin() {
  const cfg = ED.pend; ED.pend = null; if (!cfg) return;
  B = BASES[cfg.base] || BASES.vacio; ED.cfg = cfg; ED.on = true; ED.mode = 'edit'; level = B.map;
  try { if (B.map === 17) { clearAll17(); N17.arm = []; N17.at = null; } else { clearAll18(); N18.arm = []; } } catch (e) { console.warn('ED clear', e); }
  L9.cine = 0; L9.tick = null; L9.obj = null; L9.tgts = []; L9.def = false; try { L13.tq = []; L13.ev = {}; } catch (e) { }
  try { if (B.map === 17 && typeof atmo17 === 'function') atmo17(2); else if (B.map === 18) sky18('morning'); } catch (e) { }
  $e('fade12').style.opacity = 0; playing = true; try { WC.x = B.X; WC.z = B.Z; WC.r = 1e5; } catch (e) { }
  if (B.vacio) buildGround();
  fogSave = scene.fog ? { n: scene.fog.near, f: scene.fog.far } : null; if (scene.fog) { scene.fog.near = 260; scene.fog.far = 1100; }
  camSave = { fov: cam.fov, far: cam.far }; cam.fov = 55; cam.far = 1500; cam.updateProjectionMatrix();
  for (const id of ['score', 'combo', 'style']) { const e = $e(id); if (e) e.style.display = 'none'; }
  mkHelpers(); buildUI(); regAll(); setHud(false);
  ED.items = []; INST = new Map(); UID = 1; ED.hist = []; ED.hi = -1; ED.sel = null; ED.brush = null; ED.tool = 'place';
  C_ = { tx: B.start[0], tz: B.start[1], ty: 0, dist: B.vacio ? 38 : 48, yaw: 0, pitch: .95 };
  if (cfg.data) { try { loadItems(parseData(cfg.data)); } catch (e) { console.warn('ED data', e); } }
  else if (cfg.auto) { try { loadItems(parseData(localStorage.getItem(ED.autoKey))); } catch (e) { } }
  if (!ED.items.length) { addItem('_inicio', B.start[0], B.start[1], 0, {}, true); ED.hist = []; ED.hi = -1; commit(); }
  refreshUI(); toast('Editor de mapas · ' + B.nombre);
}
function buildGround() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#6f7a48'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 700; i++) { x.fillStyle = 'rgba(' + (60 + Math.random() * 60 | 0) + ',' + (80 + Math.random() * 50 | 0) + ',' + (40 + Math.random() * 30 | 0) + ',.35)'; x.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 4, 2 + Math.random() * 4); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(70, 70);
  groundMesh = new T.Mesh(new T.PlaneGeometry(2 * B.hw + 400, 2 * B.hw + 400).rotateX(-PI / 2), new T.MeshLambertMaterial({ map: t })); groundMesh.position.set(B.X, .02, B.Z); scene.add(groundMesh);
}
function mkHelpers() {
  GRIDH = new T.GridHelper(80, 80, 0xffe9a0, 0xffe9a0); GRIDH.material.transparent = true; GRIDH.material.opacity = .22; GRIDH.material.depthWrite = false; scene.add(GRIDH);
  RING = new T.Mesh(new T.RingGeometry(.92, 1, 40).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xffd24a, depthTest: false, transparent: true, opacity: .95 })); RING.renderOrder = 999; RING.visible = false; scene.add(RING);
  HOVER = new T.Mesh(new T.RingGeometry(.35, .5, 20).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0x66ff88, depthTest: false, transparent: true, opacity: .9 })); HOVER.renderOrder = 999; HOVER.visible = false; scene.add(HOVER);
}
function startItem() { return ED.items.find(i => i.id === '_inicio') || { x: B.start[0], z: B.start[1], r: 0 }; }
ED.test = function () {
  if (!ED.on || ED.mode !== 'edit') return; const st = startItem(); ED.mode = 'test'; ED.sel = null;
  cancelDrag(); PT.clear(); for (const k in KS) KS[k] = false;
  for (const [u, i] of INST) if (i.r.g && i.r.g.userData.edOnly) i.r.g.visible = false;
  GRIDH.visible = RING.visible = HOVER.visible = false; setHud(true); OV.style.display = 'none'; ROOT.classList.add('test');
  if (scene.fog && fogSave) { scene.fog.near = fogSave.n; scene.fog.far = fogSave.f; } if (camSave) { cam.fov = 65; cam.far = Math.max(camSave.far, 500); cam.updateProjectionMatrix(); }
  const wx = B.X + st.x, wz = B.Z + st.z; P.g.position.set(wx, gh(wx, wz), wz); P.vy = 0; P.mvx = P.mvz = 0; P.hp = 100; P.inv = 1e9; yaw = st.r * PI / 180; pitch = 0; P.g.visible = true; $e('tc').style.display = 'block';
  try { VEH32.allyDown = false; } catch (e) { } try { $e('obj').textContent = 'Prueba del mapa · Retroceso o el botón rojo: volver al editor'; L9.obj = null; } catch (e) { } refreshUI();
};
ED.back = function () {
  if (!ED.on || ED.mode !== 'test') return; ED.mode = 'edit';
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } try { firing = false; keys.KeyW = keys.KeyA = keys.KeyS = keys.KeyD = false; P.mvx = P.mvz = 0; } catch (e) { }
  for (const [u, i] of INST) if (i.r.g && i.r.g.userData.edOnly) i.r.g.visible = true;
  setHud(false); OV.style.display = 'block'; ROOT.classList.remove('test'); $e('tc').style.display = 'none';
  const pp = P.g.position; C_.tx = pp.x - B.X; C_.tz = pp.z - B.Z; cam.fov = 55; cam.far = 1500; cam.updateProjectionMatrix(); if (scene.fog) { scene.fog.near = 260; scene.fog.far = 1100; }
  refreshUI();
};
ED.destroy = function () {
  for (const it of ED.items.slice()) removeItem(it, true);
  for (const o of [GRIDH, RING, HOVER, groundMesh]) if (o) { if (o.parent) o.parent.remove(o); if (o.geometry) o.geometry.dispose(); }
  if (ROOT && ROOT.parentNode) ROOT.parentNode.removeChild(ROOT); document.body.classList.remove('ed50e'); ED.on = false; ED.mode = 'off'; INST.clear();
};
ED.salir = function () { try { localStorage.setItem(ED.autoKey, JSON.stringify(serialize())); } catch (e) { } ED.destroy(); location.reload(); };
ED.launch = function (cfg) {
  cfg = Object.assign({ base: 'vacio' }, cfg || {}); if (!BASES[cfg.base]) cfg.base = 'vacio'; const b = BASES[cfg.base];
  const dirty = ED.on || (window.CQ50 && window.CQ50.played) || playing || (typeof N17 !== 'undefined' && (N17.built || (typeof N18 !== 'undefined' && N18.built)));
  if (dirty) { try { sessionStorage.setItem('ed50', JSON.stringify(cfg)); } catch (e) { } if (ED.on) { try { localStorage.setItem(ED.autoKey, JSON.stringify(serialize())); } catch (e) { } ED.destroy(); } location.reload(); return 'reload'; }
  ED.pend = cfg; const s = $e('lvsel'); s.value = String(b.map); s.dispatchEvent(new Event('change', { bubbles: true })); $e('go').click(); return 'go';
};
{ const _g = typeof go17 === 'function' ? go17 : null; if (_g) go17 = function () { if (ED.pend && ED.pend && BASES[ED.pend.base].map === 17) return begin(); return _g.apply(this, arguments); }; }
{ const _g = typeof go18 === 'function' ? go18 : null; if (_g) go18 = function () { if (ED.pend && BASES[ED.pend.base].map === 18) return begin(); return _g.apply(this, arguments); }; }

/* ====================================================================== interfaz */
let toastT = 0;
function toast(t) { const e = $e('ed_toast'); if (!e) return; e.textContent = t; e.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => e.style.opacity = 0, 2600); }
const CSS = `
body.ed50e>*:not(#ed50r):not(canvas:first-child){display:none!important}
#ed50r{position:fixed;inset:0;z-index:60;pointer-events:none;font:13px/1.25 system-ui,sans-serif;color:#f3e6c4;user-select:none;-webkit-user-select:none}
#ed50r *{box-sizing:border-box}
#ed_ov{position:absolute;inset:0;pointer-events:auto;touch-action:none}
#ed50r button,#ed50r select,#ed50r input,#ed50r textarea{font:inherit;color:#f3e6c4;background:#2c2114;border:1px solid #a77b35;border-radius:6px;padding:7px 9px;min-height:36px}
#ed50r button{cursor:pointer}#ed50r button:active,#ed50r button.on{background:#7a5a22;border-color:#ffd24a}#ed50r button:disabled{opacity:.4}
#ed_top{position:absolute;left:0;right:0;top:0;padding:4px;display:flex;flex-wrap:wrap;gap:4px;pointer-events:none}
#ed_top>*{pointer-events:auto}
#ed_cost{position:absolute;left:4px;top:var(--edtop,84px);padding:4px 8px;border-radius:6px;background:rgba(20,15,8,.85);border:1px solid #a77b35;pointer-events:none;font-size:12px}
#ed_cost.w{border-color:#ffb02e;color:#ffd98a}#ed_cost.r{border-color:#ff5040;color:#ff9a8a;background:rgba(60,12,8,.9)}
#ed_dock{position:absolute;pointer-events:auto;background:rgba(22,16,9,.94);border:1px solid #a77b35;display:flex;flex-direction:column;min-height:0}
#ed_dock.h{display:none}
@media (orientation:portrait){#ed_dock{left:0;right:0;bottom:0;height:40vh}}
@media (orientation:landscape){#ed_dock{right:0;top:0;bottom:0;width:min(330px,38vw)}#ed_top{right:min(330px,38vw)}#ed_back{right:8px}}
#ed_tabs{display:flex;gap:3px;padding:3px}#ed_tabs button{flex:1}
#ed_body{flex:1;overflow:auto;padding:5px;min-height:0;-webkit-overflow-scrolling:touch}
#ed_cats{display:flex;flex-wrap:wrap;gap:3px;margin-bottom:5px}#ed_cats button{padding:4px 7px;min-height:30px;font-size:12px}
#ed_pal{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:5px}
.edp{display:flex;flex-direction:column;align-items:center;text-align:center;padding:5px 3px!important;min-height:78px!important;line-height:1.15}
.edp i{font:normal 700 26px/1 monospace;width:44px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:5px;margin-bottom:3px;color:#fff;text-shadow:0 1px 2px #000}
.edp small{font-size:10px;opacity:.7;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.edr{display:flex;align-items:center;gap:6px;margin:4px 0}.edr label{width:78px;flex:none}.edr select,.edr input[type=range]{flex:1;min-width:0}
#ed_top button{padding:5px 8px;min-height:34px;font-size:12px}
#ed_toast{position:absolute;left:50%;bottom:44vh;transform:translateX(-50%);padding:8px 14px;background:rgba(20,15,8,.92);border:1px solid #ffd24a;border-radius:8px;opacity:0;transition:opacity .3s;pointer-events:none;max-width:80vw;text-align:center}
#ed_back{position:absolute;right:8px;top:8px;display:none;pointer-events:auto;background:#7a2a1a!important;border-color:#ff9a6a!important;padding:10px 14px!important;font-weight:700}
#ed50r.test #ed_back{display:block}#ed50r.test #ed_top,#ed50r.test #ed_dock,#ed50r.test #ed_cost{display:none}
.edslot{display:flex;gap:4px;align-items:center;margin:3px 0}.edslot span{flex:1;font-size:12px}.edslot button{padding:4px 7px;min-height:30px}
#ed50r textarea{width:100%;height:70px;font:11px monospace}
#ed_modal{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.78);display:none;align-items:center;justify-content:center;font:14px system-ui,sans-serif;color:#f3e6c4}
#ed_modal .c{background:#1c1409;border:2px solid #a77b35;border-radius:10px;padding:16px;width:min(520px,94vw);max-height:92vh;overflow:auto}
#ed_modal h2{margin:0 0 8px;color:#ffd98a;letter-spacing:2px;font-size:18px}
#ed_modal button{font:inherit;color:#f3e6c4;background:#2c2114;border:1px solid #a77b35;border-radius:6px;padding:9px 12px;margin:3px;cursor:pointer;min-height:40px}
#ed_modal button.on{background:#7a5a22;border-color:#ffd24a}
#cbED50{border-color:#7ab0c9!important;color:#bfe6ff!important}#cbED50 small{color:#8fb8cc!important}`;
function buildUI() {
  if ($e('ed50r')) return; const st = document.createElement('style'); st.id = 'ed50css'; st.textContent = CSS; document.head.appendChild(st);
  ROOT = document.createElement('div'); ROOT.id = 'ed50r';
  ROOT.innerHTML = '<div id="ed_ov"></div><div id="ed_top"></div><div id="ed_cost"></div><div id="ed_dock"><div id="ed_tabs"></div><div id="ed_body"></div></div><div id="ed_toast"></div><button id="ed_back">Volver al editor</button>';
  document.body.appendChild(ROOT); OV = $e('ed_ov');
  OV.addEventListener('pointerdown', onDown); OV.addEventListener('pointermove', onMove); OV.addEventListener('pointerup', onUp); OV.addEventListener('pointercancel', onUp);
  OV.addEventListener('wheel', onWheel, { passive: false }); OV.addEventListener('contextmenu', e => e.preventDefault());
  $e('ed_back').addEventListener('click', e => { e.preventDefault(); ED.back(); });
  const top = $e('ed_top'), mk = (t, f, id) => { const b = document.createElement('button'); b.textContent = t; if (id) b.id = id; b.addEventListener('click', e => { e.preventDefault(); f(); }); top.appendChild(b); return b; };
  mk('Deshacer', undo, 'ed_undo'); mk('Rehacer', redo, 'ed_redo'); mk('Colocar', () => { ED.tool = ED.tool === 'place' ? 'select' : 'place'; refreshUI(); }, 'ed_tool');
  mk('Grilla 1 m', () => { ED.grid = ED.grid === 1 ? .5 : ED.grid === .5 ? 0 : 1; refreshUI(); }, 'ed_grid'); mk('Giro 15°', () => { ED.rotStep = ED.rotStep === 15 ? 90 : 15; refreshUI(); }, 'ed_rs');
  mk('Girar -', () => rotSel(-1)); mk('Girar +', () => rotSel(1)); mk('Duplicar', dupSel, 'ed_dup'); mk('Borrar', () => { if (ED.sel) removeItem(ED.sel); }, 'ed_del');
  mk('Probar', () => ED.test(), 'ed_test'); mk('Panel', () => { $e('ed_dock').classList.toggle('h'); }, 'ed_panel');
  ED.tab = ED.tab || 'piezas'; ED.cat = ED.cat || '';
  const tabs = $e('ed_tabs'); for (const [k, n] of [['piezas', 'Piezas'], ['objeto', 'Objeto'], ['archivo', 'Archivo']]) { const b = document.createElement('button'); b.textContent = n; b.dataset.t = k; b.addEventListener('click', () => { ED.tab = k; refreshUI(); }); tabs.appendChild(b); }
  const fit = () => { const t = $e('ed_top'); if (t) ROOT.style.setProperty('--edtop', (t.offsetHeight + 6) + 'px'); }; fit(); addEventListener('resize', fit); setTimeout(fit, 300);
  ED.fit = fit;
}
const hue = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; };
let palSig = '';
function refreshUI() {
  if (!ROOT) return; const g = (id) => $e(id);
  g('ed_tool').textContent = ED.tool === 'place' ? 'Modo: Colocar' : 'Modo: Seleccionar'; g('ed_tool').classList.toggle('on', ED.tool === 'place');
  g('ed_grid').textContent = ED.grid === 1 ? 'Grilla 1 m' : ED.grid === .5 ? 'Grilla 0,5 m' : 'Grilla libre'; g('ed_rs').textContent = 'Giro ' + ED.rotStep + '°';
  g('ed_undo').disabled = ED.hi <= 0; g('ed_redo').disabled = ED.hi >= ED.hist.length - 1; g('ed_dup').disabled = g('ed_del').disabled = !ED.sel || ED.sel.id === '_inicio'; g('ed_del').disabled = !ED.sel;
  for (const b of $e('ed_tabs').children) b.classList.toggle('on', b.dataset.t === ED.tab);
  if (ED.fit) ED.fit(); uiBody(); uiTick(true);
}
function uiTick(force) {
  if (!ROOT) return; const c = totals(), el = $e('ed_cost'); if (!el) return;
  const f = Math.max(c.tris / LIM.tris, c.draws / LIM.draws); el.className = f >= 1 ? 'r' : f >= .7 ? 'w' : '';
  const tot = '';
  el.textContent = c.n + ' piezas · ' + (c.tris / 1000).toFixed(1) + 'k/' + (LIM.tris / 1000) + 'k tri · ' + c.draws + '/' + LIM.draws + ' draws' + (f >= 1 ? ' · LÍMITE: el Moto G84 va a sufrir' : f >= .7 ? ' · cerca del límite' : '') + tot;
  if (ED.tab === 'piezas' && ED.mode === 'edit') { const sig = PZ.list.length + ':' + (PZ.ver | 0); if (sig !== palSig && !force) { regAll(); uiBody(); } }
}
function uiBody() {
  const b = $e('ed_body'); if (!b) return; const tab = ED.tab; b.innerHTML = '';
  if (tab === 'piezas') {
    regAll(); palSig = PZ.list.length + ':' + (PZ.ver | 0);
    const has0 = {}; for (const p of PZ.list) has0[p.cat] = 1; has0.inicio = 1; if (!ED.cat || !has0[ED.cat]) { const f = CATS.find(c => has0[c[0]] && c[0] !== 'inicio'); ED.cat = f ? f[0] : 'inicio'; }
    const cats = $e('ed_cats') || document.createElement('div'); cats.id = 'ed_cats'; cats.innerHTML = '';
    const has = {}; for (const p of PZ.list) has[p.cat] = (has[p.cat] || 0) + 1; has.inicio = 1;
    const known = CATS.map(c => c[0]); for (const c in has) if (known.indexOf(c) < 0) CATS.push([c, c[0].toUpperCase() + c.slice(1), '?']);
    for (const [k, n] of CATS) { if (!has[k]) continue; const bt = document.createElement('button'); bt.textContent = n + ' ' + has[k]; bt.classList.toggle('on', ED.cat === k); bt.addEventListener('click', () => { ED.cat = k; uiBody(); }); cats.appendChild(bt); }
    b.appendChild(cats); const pal = document.createElement('div'); pal.id = 'ed_pal'; b.appendChild(pal);
    const list = ED.cat === 'inicio' ? [{ id: '_inicio', nombre: 'Punto de inicio', cat: 'inicio', origen: 'jugador', icono: '*' }] : PZ.list.filter(p => p.cat === ED.cat);
    for (const p of list) {
      const bt = document.createElement('button'); bt.className = 'edp'; bt.classList.toggle('on', ED.brush === p.id); const ic = p.icono || (CATS.find(c => c[0] === p.cat) || [0, 0, '?'])[2];
      const i = document.createElement('i'); i.style.background = 'hsl(' + hue(p.id) + ',35%,32%)'; if (String(ic).indexOf('data:') === 0) { i.style.backgroundImage = 'url(' + ic + ')'; i.style.backgroundSize = 'cover'; } else i.textContent = ic;
      bt.appendChild(i); bt.appendChild(document.createTextNode(p.nombre || p.id)); const sm = document.createElement('small'); sm.textContent = p.disponible === false ? 'no disponible' : (p.origen || ''); bt.appendChild(sm);
      if (p.disponible === false) { bt.disabled = true; bt.title = p.motivo || ''; }
      bt.addEventListener('click', () => { ED.brush = p.id; ED.tool = 'place'; ED.sel = null; if (p.id !== '_inicio' && !ED.brushO[p.id]) ED.brushO[p.id] = defaults(p); ED.tab = (p.params && Object.keys(p.params).length && p.id !== '_inicio') ? 'objeto' : 'piezas'; if (ED.tab === 'objeto') toast('Elegí opciones y tocá el mapa para colocar'); refreshUI(); });
      pal.appendChild(bt);
    }
    if (!list.length) pal.textContent = 'Sin piezas en esta categoría todavía.';
  } else if (tab === 'objeto') uiObjeto(b);
  else uiArchivo(b);
}
function uiObjeto(b) {
  const it = ED.sel, id = it ? it.id : ED.brush, p = id && PZ.byId[id]; const h = document.createElement('div'); b.appendChild(h);
  if (!id) { h.textContent = 'Tocá una pieza en el mapa (modo Seleccionar) o elegí una de la paleta.'; return; }
  const o = it ? (it.o = it.o || {}) : (ED.brushO[id] = ED.brushO[id] || (p ? defaults(p) : {}));
  h.innerHTML = '<b>' + (it ? 'Seleccionado: ' : 'Para colocar: ') + (id === '_inicio' ? 'Punto de inicio' : (p ? p.nombre : id)) + '</b>' + (it ? '<br><small>x ' + it.x.toFixed(1) + ' · z ' + it.z.toFixed(1) + ' · giro ' + it.r + '°</small>' : '<br><small>giro ' + ED.brushR + '°</small>');
  if (!p) return;
  const apply = () => { if (it) { rebuild(it); commit(); } else refreshUI(); };
  const pr = p.params || {};
  for (const k in pr) {
    const v = pr[k]; if (k === 'rolPor' || !Array.isArray(v)) continue; const row = document.createElement('div'); row.className = 'edr'; const lb = document.createElement('label'); lb.textContent = ({ variante: 'Variante', escala: 'Escala', fac: 'Facción', rol: 'Rol', letra: 'Letra', bando: 'Bando', sacos: 'Sacos', jinete: 'Jinete' })[k] || k; row.appendChild(lb);
    if (k === 'escala') { const r = document.createElement('input'); r.type = 'range'; r.min = v[0]; r.max = v[1]; r.step = .05; r.value = o.escala || 1; const n = document.createElement('span'); n.textContent = (+r.value).toFixed(2); r.addEventListener('input', () => { n.textContent = (+r.value).toFixed(2); }); r.addEventListener('change', () => { o.escala = +r.value; apply(); }); if (v[0] === v[1]) r.disabled = true; row.appendChild(r); row.appendChild(n); }
    else { const s = document.createElement('select'); for (const x of v) { const op = document.createElement('option'); op.value = op.textContent = x; s.appendChild(op); } s.value = o[k] !== undefined ? o[k] : v[0]; s.addEventListener('change', () => { o[k] = s.value; if (k === 'fac' && pr.rolPor) { o.rol = (pr.rolPor[s.value] || [])[0]; } apply(); uiBody(); }); row.appendChild(s); }
    b.appendChild(row);
  }
  if (pr.rolPor) { const fac = o.fac || Object.keys(pr.rolPor)[0], row = document.createElement('div'); row.className = 'edr'; const lb = document.createElement('label'); lb.textContent = 'Rol'; row.appendChild(lb); const s = document.createElement('select'); for (const x of pr.rolPor[fac] || []) { const op = document.createElement('option'); op.value = op.textContent = x; s.appendChild(op); } s.value = o.rol || (pr.rolPor[fac] || [])[0]; s.addEventListener('change', () => { o.rol = s.value; apply(); }); row.appendChild(s); b.appendChild(row); }
  if (it) { const info = document.createElement('div'); const inst = INST.get(it.u); info.innerHTML = '<small>Costo: ' + (inst ? inst.cost.tris + ' tri · ' + inst.cost.draws + ' draws' : '—') + '</small>'; b.appendChild(info); }
  if (p.motivo) { const m = document.createElement('div'); m.innerHTML = '<small>' + p.motivo + '</small>'; b.appendChild(m); }
  if (!it) { const cl = document.createElement('button'); cl.textContent = 'Soltar pieza (dejar de colocar)'; cl.addEventListener('click', () => { ED.brush = null; ED.tab = 'piezas'; refreshUI(); }); b.appendChild(cl); }
}
function uiArchivo(b) {
  const d = document.createElement('div'); b.appendChild(d); d.innerHTML = '<div class="edr"><label>Nombre</label><input id="ed_nm" type="text" value=""></div>'; const nm = d.querySelector('#ed_nm'); nm.value = ED.nombre || ''; nm.placeholder = 'Mapa sin título'; nm.addEventListener('change', () => { ED.nombre = nm.value; autosaveSoon(); });
  const sl = slots(); for (let n = 1; n <= 8; n++) {
    const r = document.createElement('div'); r.className = 'edslot'; const s = sl[n]; const sp = document.createElement('span'); sp.textContent = n + '. ' + (s ? s.nombre + ' (' + s.n + ' piezas · ' + (BASES[s.base] ? BASES[s.base].nombre.split(' ')[0] + ' ' + (s.base === 'vacio' ? '' : s.base.slice(1)) : '') + ')' : 'vacía'); r.appendChild(sp);
    const bs = document.createElement('button'); bs.textContent = 'Guardar'; bs.addEventListener('click', () => { ED.nombre = nm.value || ED.nombre; saveSlot(n); uiBody(); }); r.appendChild(bs);
    const bl = document.createElement('button'); bl.textContent = 'Cargar'; bl.disabled = !s; bl.addEventListener('click', () => loadSlot(n)); r.appendChild(bl);
    const bd = document.createElement('button'); bd.textContent = 'x'; bd.disabled = !s; bd.addEventListener('click', () => delSlot(n)); r.appendChild(bd); b.appendChild(r);
  }
  const ta = document.createElement('textarea'); ta.id = 'ed_ta'; ta.placeholder = 'Acá aparece el texto exportado; pegá uno para importar'; b.appendChild(ta);
  const row = document.createElement('div'); b.appendChild(row);
  const mk = (t, f) => { const x = document.createElement('button'); x.textContent = t; x.addEventListener('click', f); row.appendChild(x); };
  mk('Exportar JSON', () => { ta.value = JSON.stringify(serialize()); ta.select(); });
  mk('Código corto', async () => { ta.value = await pack(); ta.select(); try { await navigator.clipboard.writeText(ta.value); toast('Código copiado (' + ta.value.length + ' caracteres)'); } catch (e) { toast('Código listo: ' + ta.value.length + ' caracteres'); } });
  mk('Copiar', async () => { ta.select(); try { await navigator.clipboard.writeText(ta.value); toast('Copiado'); } catch (e) { document.execCommand && document.execCommand('copy'); } });
  mk('Importar', async () => { try { const m = await importText(ta.value); if (m !== 'reinicia') toast('Importado' + (m ? ' (' + m + ' piezas sin catálogo)' : '')); } catch (e) { toast('No se pudo importar: ' + e.message); } });
  const row2 = document.createElement('div'); b.appendChild(row2); row2.style.marginTop = '6px';
  const m2 = (t, f) => { const x = document.createElement('button'); x.textContent = t; x.addEventListener('click', f); row2.appendChild(x); };
  m2('Vaciar mapa', () => { if (confirm('¿Borrar todas las piezas?')) { for (const it of ED.items.slice()) if (it.id !== '_inicio') removeItem(it, true); commit(); } });
  for (const k in BASES) m2('Base: ' + BASES[k].nombre.split(' (')[0] + (ED.cfg && ED.cfg.base === k ? ' *' : ''), () => { if (ED.cfg.base !== k && confirm('Cambiar de terreno recarga el juego (se conserva el diseño). ¿Seguir?')) ED.launch({ base: k, data: serialize() }); });
  m2('Salir del editor', () => ED.salir());
}

/* ----- menú del códice + ventana de arranque ----- */
function menuModal() {
  let m = $e('ed_modal'); if (!m) {
    if (!$e('ed50css')) { const st = document.createElement('style'); st.id = 'ed50css'; st.textContent = CSS; document.head.appendChild(st); }
    m = document.createElement('div'); m.id = 'ed_modal'; document.body.appendChild(m);
  }
  const sl = slots(); let sel = menuModal.sel || 'vacio'; menuModal.sel = sel;
  const auto = (() => { try { return JSON.parse(localStorage.getItem(ED.autoKey)); } catch (e) { return null; } })();
  m.innerHTML = '<div class="c"><h2>EDITOR DE MAPAS</h2><div>Terreno base</div><div id="edm_b"></div><div style="margin-top:8px">Diseños guardados</div><div id="edm_s"></div><div style="margin-top:10px"><button id="edm_go" class="on">Abrir editor</button><button id="edm_x">Cerrar</button></div></div>';
  const bb = m.querySelector('#edm_b'); for (const k in BASES) { const x = document.createElement('button'); x.textContent = BASES[k].nombre; x.className = menuModal.sel === k ? 'on' : ''; x.addEventListener('click', () => { menuModal.sel = k; menuModal(); }); bb.appendChild(x); }
  const ss = m.querySelector('#edm_s'); let any = false;
  if (auto && auto.items) { any = true; const x = document.createElement('button'); x.textContent = 'Retomar autoguardado (' + (auto.nombre || '') + ', ' + (auto.items.length - 1) + ' piezas)'; x.addEventListener('click', () => { m.style.display = 'none'; ED.launch({ base: auto.base || 'vacio', data: auto }); }); ss.appendChild(x); }
  for (const n in sl) { any = true; const s = sl[n], x = document.createElement('button'); x.textContent = n + '. ' + s.nombre + ' (' + s.n + ' piezas)'; x.addEventListener('click', () => { m.style.display = 'none'; ED.launch({ base: s.base, data: s.data }); }); ss.appendChild(x); }
  if (!any) ss.textContent = 'Todavía no guardaste ningún diseño.';
  m.querySelector('#edm_go').addEventListener('click', () => { m.style.display = 'none'; ED.launch({ base: menuModal.sel }); }); m.querySelector('#edm_x').addEventListener('click', () => { m.style.display = 'none'; });
  m.style.display = 'flex';
}
function addMenu() {
  const L = $e('codL'); if (!L) return false; if ($e('cbED50')) return true;
  if (!$e('ed50css')) { const st = document.createElement('style'); st.id = 'ed50css'; st.textContent = CSS; document.head.appendChild(st); }
  const b = document.createElement('button'); b.className = 'cb'; b.id = 'cbED50'; b.type = 'button'; b.innerHTML = 'Editor de mapas<small>Colocá piezas, guardá, exportá y probá en primera persona</small>';
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); menuModal(); });
  const ref = L.querySelector('.cb[data-p="cpO"]'); if (ref) L.insertBefore(b, ref); else L.appendChild(b); return true;
}
ED.menu = menuModal; ED.api = { add: addItem, remove: removeItem, undo, redo, serialize, loadItems, pack, unpack, importText, saveSlot, loadSlot, totals, tap: onTap, pick: pickPiece, ground: pickGround, cam: () => C_, base: () => B, inst: () => INST, bases: BASES, rebuild, commit, rotSel, dupSel };
Object.defineProperty(ED, 'brushId', { get() { return ED.brush; }, set(v) { ED.brush = v; } });
ED.setBrush = id => { ED.brush = id; ED.tool = 'place'; if (!ED.brushO[id]) { const p = PZ.byId[id]; ED.brushO[id] = p ? defaults(p) : {}; } refreshUI(); };
ED.select = it => { ED.sel = typeof it === 'number' ? ED.items.find(i => i.u === it) : it; refreshUI(); };
ED.cost = totals; ED.regAll = regAll; ED.undo = undo; ED.redo = redo;
regAll(); setTimeout(regAll, 1500); setTimeout(regAll, 5000);
{ let n = 0; const iv = setInterval(() => { if (addMenu() || ++n > 120) clearInterval(iv); }, 250); }
/* relanzamiento tras recarga (no hay gesto de usuario: el bloqueo del puntero rechazaría la promesa) */
try {
  const sv = sessionStorage.getItem('ed50');
  if (sv) {
    sessionStorage.removeItem('ed50'); const cfg = JSON.parse(sv);
    try { const P0 = Element.prototype.requestPointerLock; Element.prototype.requestPointerLock = function () { try { const r = P0.apply(this, arguments); if (r && r.catch) r.catch(() => { }); return r; } catch (e) { } }; } catch (e) { }
    let n = 0; const iv = setInterval(() => { if ($e('go') && $e('lvsel') && typeof startLevel17 === 'function' && (++n > 3)) { clearInterval(iv); try { ED.launch(cfg); } catch (e) { console.warn('ED relaunch', e); } } else if (n > 80) clearInterval(iv); }, 250);
  }
} catch (e) { }
})();
