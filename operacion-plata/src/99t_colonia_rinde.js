/* RENDIMIENTO DE COLONIA (col1) · tres cosas que no cambian lo que se ve:
   1) al armar cada mapa se crea y se saca un soldado de cada uniforme y cara que va a aparecer: la geometría del cuerpo y del vestuario (trazado de rayos) y las armas
      quedan hechas con la pantalla en negro, no cuando aparece la patrulla (daba cuadros de 0,3 s);
   2) con esos cuerpos puestos se compilan los sombreadores de todo lo que hay en el mapa, también lo que todavía no está a la vista (cada uno era un tirón al girar);
   3) en la ciudad, las bolsas chicas de la obra (vanos, rejas, veredas…) se juntan de a 3 × 3 manzanas: menos llamadas de dibujo, casi los mismos triángulos. */
'use strict';
const colR_GENTE = {
  campo: [['arg'], ['arg_cabo'], ['uru'], ['uru_so'], ['uru_re'], ['gua_c'], ['civ', 'Anselmo']],
  ciudad: [['arg'], ['uru'], ['uru_so'], ['uru_sv'], ['uru_mar'], ['gua_c'], ['civ', 'Elvira'], ['civ', 'Ciriaco']]
};
function colR_calienta(L) {
  if (!colActivo() || !REN) return;
  const D = [];
  for (const [u, n] of L) for (let i = 0, N = UNI[u] ? UNI[u].c.length : 1; i <= (N > 1 ? N : 0); i++) D.push(soldado(u, 0, 0, n ? { n, y: 0 } : { y: 0 }));
  /* los equipos: cada cuerpo tiene varias variantes de correaje y cada una se arma al estrenarse */
  for (const e of D) { if (!/^(arg|uru|gua)$/.test(e.fac)) continue; for (const arma of ['fusil', 'subfusil', 'fm', 'pistola']) { let id = kitPara({ uni: e.uni, fac: e.fac, modo: e.modo, arma }); if (!esArg(e.fac) && id[1] !== '_') id = 'u_' + id; if (KITS[id]) for (let v = 0; v < KITS[id].length; v++) kitDe(e.g.nom, id, v); } }
  if (LUZ.on) marcaLuz(ESC, 0);
  REN.compile(ESC, CAM); for (const p of REN.info.programs) p.getUniforms();   /* sin esto el enlace se paga en el primer dibujo */
  for (const e of D) { quitarEnt(e); const i = ENT.indexOf(e); if (i >= 0) ENT.splice(i, 1); }
}
function colR_junta(O) {
  const J = {};
  for (const q in O.b) {
    const B = O.b[q]; if (B.v >= 600 || MAT[B.k] && MAT[B.k].transparent) continue;
    const [k, i, j] = q.split('|'), c = k + '|j' + Math.floor(i / 3) + '|' + Math.floor(j / 3), A = J[c]; delete O.b[q];
    if (!A) { J[c] = B; continue; }
    for (const a of ['p', 'n', 'u', 'c']) for (const v of B[a]) A[a].push(v);
    for (const v of B.i) A.i.push(v + A.v); A.v += B.v;
  }
  Object.assign(O.b, J);
}
{ const m0 = mapaColonia; mapaColonia = function () { const c0 = Obra.prototype.cierra; if (colActivo()) Obra.prototype.cierra = function (g) { if (!g && this.sec === 84) colR_junta(this); return c0.call(this, g); };
    try { m0(); } finally { Obra.prototype.cierra = c0; } colR_calienta(colR_GENTE.ciudad); };
  const k0 = mapaCampoCol; mapaCampoCol = function (f) { k0(f); colR_calienta(colR_GENTE.campo); };
  const a0 = mapaCabina; mapaCabina = function () { a0(); colR_calienta(colR_GENTE.campo); }; /* lo del suelo se hace ya, detrás de la tarjeta del principio: el salto queda corto */ }
/* las bolsas de arpillera, claras para el día de Formosa, de noche parecían un cuerpo: acá van con la tela más oscura y gris (material propio de la escena) */
{ const m0 = mapaColonia, apaga = () => { const ref = new Set(); modelo('e_sacos').traverse((q) => q.isMesh && ref.add(q.material.map)); const M = new Map(); MUN.g.traverse((q) => { if (!q.isMesh || !q.material.map || !ref.has(q.material.map)) return; let m = M.get(q.material); if (!m) { m = q.material.clone(); m.onBeforeCompile = q.material.onBeforeCompile; m.color.multiply(new T.Color(0x4c5564)); M.set(q.material, m); } q.material = m; }); return M.size; };
  mapaColonia = function (...a) { const r = m0(...a); COLSACOS = apaga(); return r; }; }
var COLSACOS = 0;
