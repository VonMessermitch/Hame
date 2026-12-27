/* EQUIPO ORIGINAL · las planchas de Tripo tal como salieron (modelos/tripo_equipo_*.glb): de cerca, el soldado lleva cada pieza con toda su malla y la textura original.
   Se arma con las mismas cuentas que el kit liviano (kitArma), de a poco entre cuadros, y comparte esqueleto con él. De lejos y para la sombra queda el liviano. */
'use strict';
LOD.kit = {}; const KITZ = new Map(), KITF = [];
function ponKits(D) { const g = {}; let m = null; ORI.f[D.f].sc.traverse((o) => { if (o.isMesh) { g[o.name] = o.geometry; m = o.material; } }); const t = m.map; t.encoding = T.LinearEncoding; t.anisotropy = 4; LOD.kit[D.kit] = { g, m: Object.assign(new T.MeshLambertMaterial({ map: t, vertexColors: true, skinning: true }), { color: new T.Color(...D.luz) }) }; }
function sueltaKits(k) { for (const e of ENT) { const K = e.g && e.g.H.kit; if (K && K.z && K.id[1] === '_' === (k === 'u')) kitLleno(K, 0); } for (const [q, v] of KITZ) if (v.k === k) { v.geo && v.geo.dispose(); KITZ.delete(q); } KITF.length = 0; const L = LOD.kit[k]; if (k === 'e') cuSuelta(); if (L) { L.m.map.dispose(); L.m.dispose(); for (const n in L.g) L.g[n].dispose(); } delete LOD.kit[k]; }
function kitLleno(K, on) {
  if (!!K.z === !!on) return; const m = K.m; if (on) { K.z = 1; m.geometry = on.geo; m.material = K.G.tex === 'arg' ? [cuMat('pieza', LOD.kit[on.k].m), cuMat('cerca')] : [LOD.kit[on.k].m, matKit(K.G.tex)]; m._lz = 1; K.cs = m.castShadow; m.castShadow = false; m.receiveShadow = true; if (!K.so) { const q = K.so = new T.SkinnedMesh(K.G.g1, SOMBP); q.bind(m.skeleton, m.bindMatrix); q.bindMode = 'attached'; q._lz = 1; q.castShadow = true; m.parent.add(q); } K.so.visible = true; }
  else { K.z = 0; m.geometry = K.G.g1; m.material = matKit(K.G.tex); m.castShadow = K.cs !== false; if (K.so) { m.parent && m.parent.remove(K.so); K.so = null; } }
}
/* los más cercanos y a la vista llevan lo suyo entero */
function pasoKits(C) {
  if (!LOD.kit.e && !LOD.kit.u) return; const D = [4, 7, 11][CAL.v], N = [1, 2, 3][CAL.v], Q = [];
  for (const e of ENT) { const g = e.g, K = g && g.H && g.H.kit; if (!K) continue; const k = K.id[1] === '_' ? 'u' : 'e'; if (!LOD.kit[k]) continue; _ld.setFromMatrixPosition(g.malla.matrixWorld); _ld.y += .9; _ld.sub(C); const d = _ld.length(); if (g.visible && K.m.visible && !e.fuera && d < (K.z ? D + 1 : D) && (d < 1.5 || _ld.dot(_lf) > d * .3)) Q.push([d - (K.z ? .7 : 0), K, k, g.nom, LOD.cu[g.nom] && g.malla.geometry === LOD.cu[g.nom].geo ? g.malla.geometry : null]); else if (K.z) kitLleno(K, 0); }
  Q.sort((a, b) => a[0] - b[0]).forEach(([, K, k, n, fino], i) => { if (i >= N) return kitLleno(K, 0); const id = n + K.id + K.vr + (fino && k === 'e' ? '+' : ''); let z = KITZ.get(id); if (!z) { KITZ.set(id, z = { k, id, t: RELOJ, it: kitArma(n, K.id, K.vr, LOD.kit[k].g, fino) }); KITF.push(z); } z.t = RELOJ; if (z.geo) { if (K.z && K.m.geometry !== z.geo) kitLleno(K, 0); kitLleno(K, z); } });
  /* los que nadie usa hace rato dejan la memoria */ if (KITZ.size > 8) for (const [q, v] of KITZ) if (v.geo && RELOJ - v.t > 25 && !ENT.some((e) => e.g && e.g.H.kit && e.g.H.kit.z && e.g.H.kit.m.geometry === v.geo)) { v.geo.dispose(); KITZ.delete(q); }
}
/* un paso de armado por cuadro */
function armaKits() { const z = KITF[0]; if (!z) return; const r = z.it.next(); if (r.done) { z.geo = r.value; z.it = null; KITF.shift(); } }
{ const p0 = pasoLuz; pasoLuz = function (dt) { armaKits(); return p0(dt); }; }
