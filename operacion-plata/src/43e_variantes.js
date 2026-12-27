/* VARIANTES DE UNIFORME · la infantería argentina sin nombre alterna su lámina con otras hechas de las prendas que aportó el dueño del proyecto (tools/skins_argentinas.py):
   3 y 4 chaqueta del 6 con cinto (la 4 con bayoneta pintada) y casco oliva · 5 uniforme de siempre con casco oliva · 6 chaqueta del 6 con el casco de siempre · cabo2 chaqueta y gorra de paño.
   Los que tienen nombre no cambian. No entran en Colonia (los paracaidistas llevan overol) ni en los cortos y desfiles, que van parejos. Se bajan solo si alguien las lleva puestas,
   dos por misión, para cuidar la memoria de video. VARU.on = 0 las apaga. */
'use strict';
const VARU = { on: 1, n: 0, cap: -1, pide: 0, base: { 311: 301, 312: 302, 313: 301, 314: 302, 315: 310 }, f: { 311: 'skin_arg_3', 312: 'skin_arg_4', 313: 'skin_arg_5', 314: 'skin_arg_6', 315: 'skin_arg_cabo2' }, re: { 311: 'arg_3', 312: 'arg_4', 314: 'arg_6' }, hd: {}, baja: {} };
const varImg = (n, fl) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.flipY = fl; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = fl ? 8 : 4; t.needsUpdate = true; ok(t); }; i.onerror = () => no(Error(n)); i.src = 'modelos/' + n + '.jpg'; });
/* una vez por textura y por misión; si falla o se cambió de misión, siguen con la de base */
function varBaja(clave, fn) { if (VARU.baja[clave] || location.protocol === 'file:') return; const v = VARU.vez, B = VARU.baja; B[clave] = 1; fn(() => v === VARU.vez).catch((e) => console.warn('variante: ' + e.message)); }
function varSkin(n) { varBaja(n, async (vale) => { const t = await varImg(VARU.f[n], true); if (!vale() || !TEX[VARU.base[n]]) return t.dispose(); TEX[n] = t; ORI.mem.skins_arg = (ORI.mem.skins_arg || 0) + t.image.width * t.image.height * 5.34; cambiaSkins(); }); }
/* mientras no llega la variante se ve la lámina de base del mismo cuerpo */
{ const p0 = ponSkin; ponSkin = function (q) { p0(q); const b = VARU.base[q._sk.n]; if (b && !TEX[q._sk.n] && TEX[b]) { q.map = TEX[b]; q._sk.u.value = 1; } }; }
{ const t0 = telaMat; telaMat = function (m, U, cor, n, pie) {
  const s = VARU.pide && U.sk === SKA && SKA[n.replace(/p$/, '')] || VARU.pide && U.sk && U.sk[n]; if (!s) return t0(m, U, cor, n, pie);
  const q = +Object.keys(VARU.base).find((k) => +k < 316 && VARU.base[k] === s && (s === 310 || (+k > 312) === (JUEGO.cap % 2 === 1))); if (!q) return t0(m, U, cor, n, pie); varSkin(q); VARU.ult = q; return t0(m, Object.assign({}, U, { sk: { [n]: q } }), cor, n, pie);
}; }
/* al cambiar de misión se sueltan las que esa misión no usa (316 a 318: paracaidistas, 43g) */
const varSirve = (n) => +n > 315 ? colActivo() : n === '315' || (+n > 312) === (JUEGO.cap % 2 === 1);
function varLimpia() { for (const n in VARU.base) if (TEX[n] && !varSirve(n)) { const t = TEX[n], r = VARU.re[n]; delete TEX[n]; delete VARU.baja[n]; ORI.mem.skins_arg -= t.image.width * t.image.height * 5.34; if (VARU.hd[r]) { VARU.hd[r].forEach((q) => q.dispose()); delete VARU.hd[r]; delete VARU.baja[r]; } cambiaSkins(); t.dispose(); } }
{ const s0 = soldado; soldado = function (uni, x, z, o) {
  const c = CAPS[JUEGO.cap]; if (VARU.cap !== c) { VARU.cap = c; VARU.n = 0; varLimpia(); }
  const va = VARU.on && /^arg(_med|_cab|_cabo)?$/.test(uni) && !(o && o.n) && c && c.c !== 'cine' && c.id !== 'col1' && !SALA.on; VARU.ult = 0; VARU.pide = va && (VARU.n++ * 7 % 5) < 3 ? 1 : 0; try { const e = s0(uni, x, z, o); if (VARU.ult === 312) e.vaP = 1; return e; } finally { VARU.pide = 0; }
}; }
/* cuerpo fino: la chaqueta nueva trae su relieve y su brillo; hasta que bajan queda el cuerpo liviano */
{ const b0 = bajaHd; bajaHd = async function () { await b0(); if (LOD.hd !== 1) return; for (const k in LOD.cu) { const c = LOD.cu[k]; if (!c.hd || c.varu) continue; c.varu = 1; const v0 = c.vale, m0 = c.mat, cual = (s) => { const m = s.malla.material.map; for (const n in VARU.base) if (VARU.base[n] === c.sk && m && m === TEX[n]) return +n; return 0; };
  c.vale = (s) => { if (v0(s)) return true; const n = cual(s); if (!n) return false; const r = VARU.re[n]; if (!r || VARU.hd[r]) return true; varBaja(r, async (vale) => { const [a, b] = await Promise.all([varImg('relieve_' + r, false), varImg('brillo_' + r, false)]); if (!vale()) { a.dispose(); b.dispose(); return; } VARU.hd[r] = [a, b]; }); return false; };
  c.mat = (s) => { const n = cualDe(s), r = n && VARU.hd[VARU.re[n]]; return r ? matHd(s.liv[1], r[0], r[1]) : m0(s); }; } }; }
function cualDe(s) { const m = s.liv[1].map; for (const n in VARU.base) if (m && m === TEX[n]) return +n; return 0; }
{ const s0 = sueltaSkins; sueltaSkins = function (D) { const r = s0(D); if (D.f === 'skins_arg') { VARU.vez = (VARU.vez || 0) + 1; VARU.baja = {}; const L = []; for (const n in VARU.base) if (TEX[n]) { L.push(TEX[n]); delete TEX[n]; } for (const k in VARU.hd) L.push(...VARU.hd[k]); VARU.hd = {}; cambiaSkins(); for (const t of L) t.dispose(); } return r; }; }
