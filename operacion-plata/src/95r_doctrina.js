/* DOCTRINA · lo que se enseñaba, vuelto conducta. Vale para todos los bandos; las fuentes y lo que es suposición están en docs/DOCTRINA_1938.md
   1. Relevo del tirador: si cae el del fusil ametrallador, el compañero más cercano se lo saca y sigue el fuego (el grupo se arma alrededor de esa pieza).
   2. Señales con bandera: los carros livianos de entonces no traían radio; el jefe asoma la bandera por la torreta y los demás la repiten. */
'use strict';
const DOC = { t: 0, voz: 0, relevos: 0 };
function tomarFM(e, m) {
  const a = e.arma3; if (a && a.parent) a.parent.remove(a); if (e.bayo) e.bayo = 0; e.arma = 'fm'; e.arma3 = arma3('fm', e.fac, e.uni); e.g.inn.add(e.arma3); e.pis = undefined; dotar(e, Math.max(60, (m.balas || 0) + (m.cart || 0))); e.rec = 0; e.raf = 0; e.orden = e.ordV; e.dx = undefined; e.vaFM = null; if (m.arma3) m.arma3.visible = false; DOC.relevos++;
}
function pasoDoctrina() {
  if (RELOJ < DOC.t) { if (DOC.t - RELOJ > 2) DOC.t = 0; return; } DOC.t = RELOJ + .4;
  for (const m of ENT) {
    if (!m.muerto || m.arma !== 'fm' || m.fuera || m.relevo) continue; if (m.caT_ === undefined) { m.caT_ = RELOJ; continue; } if (RELOJ - m.caT_ > 20) { m.relevo = 1; continue; }
    let q = null, d = 11; for (const e of ENT) { if (e.muerto || e.fuera || e.b !== m.b || e.fac !== m.fac || e.arma !== 'fusil' || e.fijo || e.inm || e.modo || e.act || e.rend || e.sinArma || e.atC || e.vaFM || e.sup > 1.3 || !e.orden || !/^(def|seg|ret)$/.test(e.orden.t) || /_(of|med)$/.test(e.uni)) continue; const D = hyp(e.x - m.x, e.z - m.z); if (D < d && Math.abs(e.y - m.y) < 1.2) { d = D; q = e; } }
    if (!q || RELOJ - m.caT_ < 1.2) continue; m.relevo = 1; q.vaFM = m; q.vaT = RELOJ; q.ordV = q.orden; q.orden = { t: 'ya', x: m.x, z: m.z }; q.dx = undefined; if (m.fac === 'uru' && JUEGO.cap === 6 && RELOJ > DOC.voz && hyp(m.x - CAM.position.x, m.z - CAM.position.z) < 70) { DOC.voz = RELOJ + 45; decir('vk50'); }
  }
  for (const e of ENT) if (e.vaFM) { if (e.muerto) { e.vaFM.relevo = 0; e.vaFM = null; } else if (hyp(e.x - e.vaFM.x, e.z - e.vaFM.z) < 1.5) tomarFM(e, e.vaFM); else if (RELOJ - e.vaT > 9) { e.orden = e.ordV; e.dx = undefined; e.vaFM = null; } }
}
/* bandera de señales. que: 'haga' (como yo: sube y baja) · 'columna' (adelante y atrás) · 'linea' (a los lados) · 'quieta' (no me sigan) */
const BANDERA = (() => { let g = null; return () => { if (!g) { g = new T.PlaneGeometry(.46, .34, 5, 2); g.translate(.23, .72, 0); } return g; }; })();
function banderin(v, que, seg) {
  if (!v || v.hp <= 0 || !(v.p && v.p.torreta)) return; const P = v.p.torreta; let b = v.ban; if (!b) { b = v.ban = new T.Group(); const palo = new T.Mesh(gC6, new T.MeshLambertMaterial({ color: 0x8a6a42 })), t = new T.Mesh(BANDERA().clone(), new T.MeshLambertMaterial({ color: 0xd8b13a, side: T.DoubleSide })); palo.scale.set(.022, .95, .022); palo.position.y = .45; b.add(palo, t); b.tela = t; b.position.set(-.08, .5, -.1); P.add(b); }
  b.visible = true; b.que = que; b.t0 = RELOJ; b.fin = RELOJ + (seg || 2.6); if (!v.banL) { v.banL = 1; MUN.anim.push(() => { const k = v.ban; if (!k.visible) return; const t = RELOJ - k.t0, s = Math.min(1, t * 4, Math.max(0, k.fin - RELOJ) * 4), w = Math.sin(t * 7); if (RELOJ > k.fin || v.hp <= 0) { k.visible = false; return; } k.position.y = .05 + .45 * s + (k.que === 'haga' ? .16 * w * s : 0); k.rotation.set(k.que === 'columna' ? w * .75 : 0, 0, k.que === 'linea' ? w * .75 : 0); const A = k.tela.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i); A.setZ(i, Math.sin(RELOJ * 9 - x * 11) * .05 * x / .46); } A.needsUpdate = true; k.tela.geometry.computeVertexNormals(); }); }
}
/* el jefe da la señal y los demás la repiten, uno detrás del otro */
function senal(L, que, seg) { L.forEach((v, i) => lateral((function* () { yield .05 + i * .7; banderin(v, que, seg); })())); }
{ const p0 = pasoEnt; pasoEnt = function (dt) { p0(dt); pasoDoctrina(); }; }
