/* SOLDADO DE COMUNICACIONES · telefonista o tendedor de línea del Ejército Argentino: casco de ala, guerrera verde oliva de cuatro bolsillos, hombreras azules, breeches, polainas de cuero y guantes.
   El diseño es el de la imagen que aportó el dueño del proyecto; las hombreras azules y el casco salen de ahí, no de un reglamento. Malla y láminas: tools/soldado_comunicaciones.py.
   Base: el infante argentino (Soldier 14 y modelos/arg_infante_1.glb), sobre los cuerpos de Blush Bunny Girl (CC BY 4.0). Quedan la cabeza, los ojos, la boca, las manos y el esqueleto; todo va en una sola malla.
   Uso: soldado('arg_com', x, z, {...}) en una misión cuyo PIDE incluya 'skins_com'; sin esas láminas sale el infante de siempre. Tres caras.
   Equipo de línea (teléfono en su estuche y carretel de cable): { com: 1 } al crearlo, o comEquipo(e, 1) y comEquipo(e, 0) después. Sin pedirlo no lleva nada, como en la imagen. */
'use strict';
ORI_T.skins_com = { f: 'skins_com', skins: { 360: 'skin_com_1', 361: 'skin_com_2', 362: 'skin_com_3', 363: 'relieve_com', 364: 'brillo_com' } };
const COM = { c: ['s_ComASoldier14', 's_ComBSoldier14', 's_ComCSoldier14'], sk: { s_ComASoldier14p: 360, s_ComBSoldier14p: 361, s_ComCSoldier14p: 362 }, lim: [5, 8, 12], n: [2, 4, 6] }, comOn = () => !!TEX[360] && !!CAB.m_com, comGeo = (n) => { const g = geoDe(CAB[n].p[0].m[0]); if (g.boundingSphere.radius !== 1.9) g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.9); return g; };
UNI.arg_com = { c: COM.c, t: 0x5e5f4a, k: .86, sk: COM.sk };
/* tres copias del infante, con las medidas corregidas de siempre (40b_proporcion.js): cada una con su cara */
function comCopias() {
  if (CAB[COM.c[0]]) return; const o = 's_Soldier14'; for (const k of COM.c) { CAB[k] = Object.assign({}, CAB[o], { piel: Object.assign({}, CAB[o].piel), J: JSON.parse(JSON.stringify(CAB[o].J)) }); delete CAB[k].cara; delete CAB[k].inv; delete CAB[k].nom; delete CAB[k].piel.g; delete CAB[k].J.prop; LABIOS[k] = LABIOS[o]; OJO_CARA[k] = OJO_CARA[o]; }
  UNI.arg_com.pr = 1; UNI.arg_com.c = cuerposPropios(COM.c);
}
{ const c0 = cuerpo; cuerpo = function (uni) {
  if (uni !== 'arg_com') return c0.apply(this, arguments); if (!comOn()) return c0.call(this, 'arg'); comCopias(); const g = c0.apply(this, arguments); g.malla.geometry = comGeo('m_com3'); g.cm = { so: null, on: 0, m: g.malla.material, eq: null }; return g;
}; }
/* de cerca, la malla completa con relieve y la liviana para la sombra; de lejos, la liviana sola */
function comModo(g, on) {
  const q = g.cm, m = g.malla; if (q.on === on) return; q.on = on; if (on) { q.m = m.material; m.geometry = comGeo('m_com'); if (TEX[363] && TEX[364]) m.material = matHd(q.m, TEX[363], TEX[364]); m.castShadow = false; if (!q.so) { const s = q.so = new T.SkinnedMesh(comGeo('m_com3'), SOMBP); s.bind(m.skeleton, m.bindMatrix); s.bindMode = m.bindMode; s.frustumCulled = m.frustumCulled; s._lz = 1; s.castShadow = true; m.parent.add(s); } } else { m.geometry = comGeo('m_com3'); m.material = q.m; m.castShadow = true; }
  if (q.so) q.so.visible = !!on; if (q.eq) { q.eq.geometry = comGeo(on ? 'm_comeq' : 'm_comeq3'); q.eq.material = m.material; }
}
const _cmQ = [];
{ const p0 = pasoCuerpos; pasoCuerpos = function (C) {
  p0(C); if (!TEX[360]) return; const D = COM.lim[CAL.v], N = COM.n[CAL.v]; _cmQ.length = 0; CAM.getWorldDirection(_lf);
  for (const e of ENT) { const g = e.g, q = g && g.cm; if (!q) continue; _ld.setFromMatrixPosition(g.malla.matrixWorld); _ld.y += .9; _ld.sub(C); const d = _ld.length(); if (g.visible && d < (q.on ? D + 1 : D) && (d < 1.5 || _ld.dot(_lf) > d * .3)) { q.d = d - (q.on ? .7 : 0); _cmQ.push(g); } else comModo(g, 0); }
  if (_cmQ.length > 1) _cmQ.sort((a, b) => a.cm.d - b.cm.d); for (let i = 0; i < _cmQ.length; i++) comModo(_cmQ[i], i < N ? 1 : 0);
}; }
/* el relieve y el brillo se leen con el renglón de arriba primero, como los del cuerpo fino */
{ const b0 = bajaSkins; bajaSkins = async function (D) { await b0(D); if (D.f === 'skins_com') for (const k of [363, 364]) if (TEX[k] && TEX[k].flipY) { TEX[k].flipY = false; TEX[k].needsUpdate = true; } }; }
/* equipo de línea: una malla más, con el mismo esqueleto y la misma lámina */
function comEquipo(e, on) {
  const g = e.g, q = g.cm; if (!q) return; if (!on) { if (q.eq) { q.eq.parent.remove(q.eq); q.eq = null; } return; } if (q.eq) return; const m = g.malla, s = q.eq = new T.SkinnedMesh(comGeo(q.on ? 'm_comeq' : 'm_comeq3'), m.material); s.bind(m.skeleton, m.bindMatrix); s.bindMode = m.bindMode; s.frustumCulled = m.frustumCulled; s.castShadow = true; m.parent.add(s);
}
/* sin correaje, como en la imagen; el que lo quiera lo pide con { kit: 'fusilero' } */
{ const k0 = ponerKit; ponerKit = function (e, id, vr) { return e.g.cm && !id ? undefined : k0.apply(this, arguments); }; }
{ const s0 = soldado; soldado = function (uni, x, z, o) { const e = s0.apply(this, arguments); if (o && o.com && e.g.cm) comEquipo(e, 1); return e; }; }
