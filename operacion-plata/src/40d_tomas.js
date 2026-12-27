/* TOMAS · capturas de cuerpo entero y maneras de andar, en archivos aparte que se bajan al arrancar (los hornea tools/captura_hornea.py):
     movs/capturas_libres.json    100STYLE (CC BY 4.0) y Quaternius (CC0)
     movs/capturas_privadas.json  LAFAN1 (uso personal): no está en el repositorio. Si falta, el juego usa lo que haya
   hacer(e, 'cae_atras', { vel, bucle, seg, metros, espejo, funde, sigue, fin }) reproduce una toma en un soldado; tomaDe('x') dice si existe.
   Mientras dura, la toma manda: el cuerpo se desplaza de verdad (e.x, e.z, e.yaw) y la IA espera. La muerte la interrumpe. */
'use strict';
const TOMAS = {}, tomaDe = (n) => TOMAS[n] || MV[n];
const decMov = (m) => { const u = Uint8Array.from(atob(m.q), (c) => c.charCodeAt(0)), s = new Int16Array(u.buffer), q = new Float32Array(s.length); for (let i = 0; i < s.length; i += 4) { let l = hyp(s[i], s[i + 1], s[i + 2], s[i + 3]) || 1; const a = i - NB * 4; if (a >= 0 && s[i] * q[a] + s[i + 1] * q[a + 1] + s[i + 2] * q[a + 2] + s[i + 3] * q[a + 3] < 0) l = -l; for (let j = 0; j < 4; j++) q[i + j] = s[i + j] / l; } return { d: m.d, v: m.v, n: m.n, h: m.h, q, b: m.b, m: m.b === undefined ? 1 : 0 }; };
for (const n of ['quieto', 'quieto2', 'paso', 'paso2', 'paso3', 'carrera', 'carrera2', 'pique', 'agachado']) MV[n].m = 1;   /* las de siempre también son cíclicas */
/* bisagra de la rodilla: los clips de Quaternius traen el muslo girado sobre sí mismo hasta 55° respecto del plano en que dobla la rodilla, y la malla se retorcía de costado. Se gira cada tramo
   alrededor de su propio largo hasta que la bisagra quede en el eje X: no se mueve ni la rodilla ni el pie. Con la pierna casi estirada manda el giro que traía. Una sola vez, al cargar */
function bisagra(c) {
  const [A, B, G] = nQ(3), [a, b, x, y, z, _v] = nV(6), M = new T.Matrix4(), q = c.q, lee = (o, n) => o.set(q[n], q[n + 1], q[n + 2], q[n + 3]), pon = (o, n) => { const s = o.x * q[n] + o.y * q[n + 1] + o.z * q[n + 2] + o.w * q[n + 3] < 0 ? -1 : 1; q[n] = o.x * s; q[n + 1] = o.y * s; q[n + 2] = o.z * s; q[n + 3] = o.w * s; };
  for (const [u, w] of [[5, 6], [9, 10]]) { for (let f = 0; f < c.n; f++) { const i = (f * NB + u) * 4, j = (f * NB + w) * 4; lee(A, i); lee(B, j); a.set(0, -1, 0).applyQuaternion(A); b.set(0, -1, 0).applyQuaternion(B); x.crossVectors(a, b); y.set(1, 0, 0).applyQuaternion(A); if (x.dot(y) < 0) continue; x.addScaledVector(y, .1); for (const [Q, d, n] of [[A, a, i], [B, b, j]]) { y.copy(d).negate(); z.copy(x).addScaledVector(y, -x.dot(y)).normalize(); G.setFromRotationMatrix(M.makeBasis(z, y, _v.crossVectors(z, y))); pon(G, n); } } }
  return c;
}
const CAPTURAS = { libres: 0, privadas: 0, listo: null };
CAPTURAS.listo = Promise.all(['libres', 'privadas'].map((k) => fetch('movs/capturas_' + k + '.json').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(abreGz).then((b) => JSON.parse(new TextDecoder().decode(b))).then((o) => { for (const n in o.M) MV[n] = bisagra(decMov(o.M[n])); for (const n in o.C) TOMAS[n] = bisagra(decMov(o.C[n])); CAPTURAS[k] = Object.keys(o.M).length + Object.keys(o.C).length; }).catch(() => 0)));
/* ---------- maneras de andar ---------- */
const POZO_PASO = [0, 'l_camina', 'p_pesado', 0, 'l_camina2', 'p_orgulloso', 0, 'l_camina3', 'p_neutro', 'p_bolsillos'], POZO_CORRE = [0, 'l_corre', 'l_corre2', 0, 'l_trota', 'l_corre2', 'l_corre'], CON_BRAZOS = /^p_(manos_atras|jarra|cruzado|bolsillos|viejo|abatido|oscuridad|borracho|baston|contento|enojado|hombros|canchero|cubierto|asalto|marcha)$/;
/* qué andar le toca: el que pidió un guion (e.paso), el del herido, el del que anda bajo fuego o el suyo propio */
function andarDe(e, v, base, atras) {
  if (e.paso && MV[e.paso]) return MV[e.paso]; if (!e.g.J.prop) return base; let n = andarRol(e, v, atras); if (n && MV[n]) return MV[n]; n = 0;
  if (atras) n = 'a_neutro'; else if (e.hp < e.hpM * .42 && !e.inm) n = v > 1.05 ? 'c_rengo' : e.id % 2 ? 'p_rengo_i' : 'p_rengo_d'; else if (e.sup > .7) n = e.id % 2 ? 'p_seguido' : 'p_encorvado'; else if (/_of$/.test(e.uni) && !e.obj) n = v < 1.2 ? 'p_manos_atras' : 'p_orgulloso'; else n = POZO_PASO[(e.id || 0) % POZO_PASO.length]; return n && MV[n] || base;
}
const corridaDe = (e, base) => e.corre && MV[e.corre] || corridaRol(e) || e.g.J.prop && MV[POZO_CORRE[(e.id || 0) % POZO_CORRE.length]] || base;
/* cambio de andar sin salto: el anterior se apaga en un tercio de segundo */
function andar(e, c, dt, O, h) {
  const L = e.g.H.L; if (e.anA !== c) { if (e.anA) { e.anB = e.anA; e.anK = 1; } e.anA = c; } muestra(c, e.fase, O, h); ALZ.y = alzaEn(c, L, e.fase); if (e.anK > 0) { e.anK = Math.max(0, e.anK - dt * 3); const k = e.anK * e.anK * (3 - 2 * e.anK); muestra(e.anB, e.fase, CA0, _ch); mezcla(O, CA0, k); h.lerp(_ch, k); ALZ.y = lerp(ALZ.y, alzaEn(e.anB, L, e.fase), k); }
}
/* ---------- pies que no patinan ---------- */
/* zancada: camino por ciclo (en largos de pierna) medido en el pie que apoya, con las piernas de este esqueleto; la velocidad que trae la captura es la de otra persona */
const _paQ = nQ(NB), _paV = nV(4), _paH = new T.Vector3();
function zancada(c, L) {
  const K = L.R.gen = L.R.gen || (L.R.c / L.R.d).toFixed(2); c.zn = c.zn || {}; if (c.zn[K]) return c.zn[K]; const N = 48, LP = L.R.c + L.R.d, S = [[], []], v = _paV[0], w = _paV[1];
  for (let j = 0; j <= N; j++) { muestra(c, j / N, _paQ, _paH); const y = []; for (let i = 0; i < 2; i++) { const l = L[i ? 'L' : 'R'], n = i ? 5 : 9; v.set(0, -l.c, 0).applyQuaternion(_paQ[n]).add(w.set(0, -l.d, 0).applyQuaternion(_paQ[n + 1])); let m = 9, z = 0; for (const q of [-.08, .14]) { w.set(0, -TOB, q).applyQuaternion(_paQ[n + 2]); if (v.y + w.y < m) { m = v.y + w.y; } } w.set(0, -TOB, .08).applyQuaternion(_paQ[n + 2]); z = v.z + w.z; y.push([m, z]); } const b = Math.min(y[0][0], y[1][0]); for (let i = 0; i < 2; i++) S[i].push([y[i][0] - b + _paH.y * 0, y[i][1]]); }
  const D = []; for (const s of S) for (let j = 0; j < N; j++) if (s[j][0] < .012 && s[j + 1][0] < .012) D.push((s[j][1] - s[j + 1][1]) * N / LP); D.sort((a, b) => a - b); const base = Math.abs(c.v * c.d), a = D.length ? D.slice(D.length * .25 | 0, Math.ceil(D.length * .75)) : [], r = Math.abs(a.reduce((x, y) => x + y, 0) / (a.length || 1)); return c.zn[K] = r > base * .6 && r < base * 1.7 || base < .1 && r > .1 ? r : base || 1;
}
/* altura de la cadera a lo largo del paso, para las piernas de este esqueleto. Apoyar siempre el pie más bajo hacía saltar la cadera 7 cm en un cuadro cada vez
   que cambiaba el pie de apoyo (más de 20 g corriendo); acá se ajusta una curva de dos ondas por ciclo, que en el apoyo pesa entera y en el aire casi nada */
const DE_PIE = { quieto: 1, senala: 1, cura: 1, manos: 1, acto: 1, radio: 1 };   /* modos en los que se está parado en el piso */
const ALZ = { y: 0, h: [0, 0] }, N_ALZ = 48;
function alzaDe(c, L) {
  const K = L.R.gen = L.R.gen || (L.R.c / L.R.d).toFixed(2); c.al = c.al || {}; if (c.al[K]) return c.al[K]; const N = N_ALZ, LP = L.R.c + L.R.d, y = [], w = [], p = new Float32Array(N), v = _paV[0], u = _paV[1];
  for (let j = 0; j < N; j++) { muestra(c, j / N, _paQ, _paH); let m = 9; for (let i = 0; i < 2; i++) { const l = L[i ? 'L' : 'R'], n = i ? 5 : 9; v.set(0, -l.c, 0).applyQuaternion(_paQ[n]).add(u.set(0, -l.d, 0).applyQuaternion(_paQ[n + 1])); m = Math.min(m, suelaDe(v, _paQ[n + 2])); } const h = _paH.y * LP; y.push(h - m - TOB * 0); w.push(Math.max(.08, Math.exp(-h / .012))); p[j] = y[j]; }
  for (let v_ = 0; v_ < 24; v_++) { const q = y.map((a, j) => a * w[j] + p[j] * (1 - w[j])); p.fill(0); for (let h = 0; h < 3; h++) { let A = 0, B = 0; for (let j = 0; j < N; j++) { const a = 2 * PI * h * j / N; A += q[j] * Math.cos(a); B += q[j] * Math.sin(a); } A *= (h ? 2 : 1) / N; B *= 2 / N; for (let j = 0; j < N; j++) { const a = 2 * PI * h * j / N; p[j] += A * Math.cos(a) + (h ? B * Math.sin(a) : 0); } } }
  return c.al[K] = p;
}
function alzaEn(c, L, f) { const p = alzaDe(c, L), x = (((f % 1) + 1) % 1) * N_ALZ, i = x | 0; return lerp(p[i % N_ALZ], p[(i + 1) % N_ALZ], x - i); }
/* lo más bajo de la suela (talón o punta) con el tobillo en P y el pie girado qf */
const _suV = new T.Vector3(); function suelaDe(P, qf) { return P.y + Math.min(_suV.set(0, -TOB, -.08).applyQuaternion(qf).y, _suV.set(0, -TOB, .14).applyQuaternion(qf).y); }
/* parado: cada planta queda donde está aunque el cuerpo gire, apunte o cambie de postura; cuando el lugar que le toca queda lejos, da un paso, de a un pie */
const _plV = new T.Vector3(), _plQ = new T.Quaternion(), _plR = new T.Quaternion();
function plantaPie(e, i, P, qf, dt) {
  const F = e.pieF || (e.pieF = [{ x: 0, z: 0 }, { x: 0, z: 0 }]), f = F[i], o = F[1 - i], s = Math.sin(e.yaw), c = Math.cos(e.yaw), X = e.x + (P.x * c + P.z * s) * KS, Z = e.z + (-P.x * s + P.z * c) * KS, qw = _plQ.setFromAxisAngle(EJY, e.yaw).multiply(qf);
  if (f.q === undefined || hyp(X - f.wx, Z - f.wz) > 1.1) { /* recién frena: planta donde lo dejó el paso */ f.q = f.q || new T.Quaternion(); f.q0 = f.q0 || new T.Quaternion(); f.wx = X + (f.X !== undefined ? f.x : 0); f.wz = Z + (f.X !== undefined ? f.z : 0); f.q.copy(qw); f.k = 1; f.y = P.y; } f.X = undefined; f.x = f.z = 0;
  const d = hyp(X - f.wx, Z - f.wz), a = f.q.angleTo(qw); if (f.k >= 1 && (!(o.k < 1) || d > .3) && (d > .1 || a > .38 || (f.ocio = d > .03 || a > .12 ? (f.ocio || 0) + dt : 0) > 1.1)) { f.k = 0; f.sx = f.wx; f.sz = f.wz; f.q0.copy(f.q); f.al = cl(.03 + d * .16, .035, .085); f.ocio = 0; }
  let up = 0; if (f.k < 1) { f.k = Math.min(1, f.k + dt / (e.sup > .5 || d > .3 ? .2 : .29)); const k = tramo(f.k, .1, .92); f.wx = lerp(f.sx, X, k); f.wz = lerp(f.sz, Z, k); f.q.copy(f.q0).slerp(qw, k); up = Math.sin(Math.pow(f.k, .75) * PI) * f.al; }
  const x = (f.wx - e.x) / KS, z = (f.wz - e.z) / KS; P.x = x * c - z * s; P.z = x * s + z * c; P.y += up; qf.copy(_plR.setFromAxisAngle(EJY, -e.yaw)).multiply(f.q);
}
/* arranca: lo que la planta estaba corrida pasa al andar, que lo devuelve en el aire */
function sueltaPie(e, i, P) {
  const f = e.pieF && e.pieF[i]; if (!f || f.wx === undefined || f.X !== undefined) return; const s = Math.sin(e.yaw), c = Math.cos(e.yaw); f.x = cl(f.wx - e.x - (P.x * c + P.z * s) * KS, -TOPE_PIE, TOPE_PIE); f.z = cl(f.wz - e.z - (-P.x * s + P.z * c) * KS, -TOPE_PIE, TOPE_PIE); f.wx = f.q = undefined;
}
/* clavo: mientras la planta toca, el pie se queda donde pisó; al despegar, lo corrido se devuelve en el aire. P: tobillo (cadera del cuerpo), qf: giro del pie, h: alto de la suela */
const TOPE_PIE = .3;
function clavaPie(e, i, P, qf, h, dt, w) {
  const F = e.pieF || (e.pieF = [{ x: 0, z: 0 }, { x: 0, z: 0 }]), f = F[i], b = _paV[2].set(0, -TOB, .08).applyQuaternion(qf).add(P), s = Math.sin(e.yaw), c = Math.cos(e.yaw), X = e.x + (b.x * c + b.z * s) * KS, Z = e.z + (-b.x * s + b.z * c) * KS, V = Math.max(.8, hyp(e.vf, e.vl), e.vT || 0), sp = f.X === undefined || dt <= 0 ? 9 : hyp(X - f.X, Z - f.Z) / dt / V, k = w * (1 - tramo(h, .015, .055)) * (1 - tramo(sp, .55, 1.15)); /* en el aire el pie va más rápido que el cuerpo; apoyado, casi quieto */
  if (f.X !== undefined && dt > 0) { const dx = X - f.X, dz = Z - f.Z; if (hyp(dx, dz) < .7) { f.x -= dx * k; f.z -= dz * k; } else f.x = f.z = 0; const g = Math.exp(-dt * 13 * (1 - k)); f.x *= g; f.z *= g; const l = hyp(f.x, f.z); if (l > TOPE_PIE) { f.x *= TOPE_PIE / l; f.z *= TOPE_PIE / l; } } f.X = X; f.Z = Z;
  /* el que pasa adelante no roza el piso: algunas capturas lo llevan a menos de un centímetro */ f.va = (f.va || 0) + ((sp > 1.1 && sp < 9 ? 1 : 0) - (f.va || 0)) * (1 - Math.exp(-dt * 22)); if (h < .034) P.y += (.034 - h) * f.va * w;
  const x = f.x / KS, z = f.z / KS; P.x += x * c - z * s; P.z += x * s + z * c;
}
/* ---------- cuerpo entero ---------- */
const _toQ = nQ(6), _toV = nV(8), PAR_ESP = [[5, 9], [6, 10], [7, 11], [8, 12], [13, 16], [14, 17], [15, 18]], DE_PEL = ['b', 'l1', 'l2'], PADRE = { b: 0, es: 'b', ch: 'es', cu: 'ch', hd: 'cu', cR: 'ch', aR: 'cR', eR: 'aR', mR: 'eR', cL: 'ch', aL: 'cL', eL: 'aL', mL: 'eL', l1: 0, k1: 'l1', p1: 'k1', d1: 'p1', l2: 0, k2: 'l2', p2: 'k2', d2: 'p2' };
function leeToma(c, f, esp, O, h) { if (c.m || c.b) muestra(c, f, O, h); else unaVez(c, f, O, h); if (!esp) return; h.x = -h.x; for (const [a, b] of PAR_ESP) { _toQ[0].copy(O[a]); O[a].copy(O[b]); O[b].copy(_toQ[0]); } for (const q of O) q.set(q.x, -q.y, -q.z, q.w); }
/* rumbo de la cadera; acostado, manda la cabeza (igual que al hornear) */
function rumboQ(q) { const d = _toV[0].set(0, 0, 1).applyQuaternion(q); if (hyp(d.x, d.z) < .5) { const s = d.y < 0 ? 1 : -1; d.set(0, 1, 0).applyQuaternion(q).multiplyScalar(s); } return Math.atan2(d.x, d.z); }
const fotoPose = (e) => { const H = e.g.H, o = { p: H.pel.position.clone() }; for (const k of HMU) o[k] = H[k].quaternion.clone(); return o; };
function hacer(e, n, o) {
  const c = tomaDe(n); o = o || {}; if (!c || e.muerto) { if (o.fin) o.fin(); return null; } const ant = e.toma, q = { n, c, t: (o.desde || 0) * c.d, vel: o.vel || 1, bu: o.bucle || c.m || c.b ? 1 : 0, seg: o.seg || (o.bucle ? 1e9 : c.m || c.b ? o.metros ? 1e9 : c.d : 0), metros: o.metros, esp: o.espejo ? 1 : 0, fu: o.funde === undefined ? .25 : o.funde, hasta: o.hasta || 1, sigue: o.sigue, fin: o.fin, arma: o.arma, quieto: o.quieto, libre: o.libre, gira: o.gira, T: 0, an: 0, mq: ant && ant.mq2 || fotoPose(e), ox: 0, oz: 0 };
  leeToma(c, q.t / c.d, q.esp, CA1, _ch); q.ox = _ch.x; q.oz = _ch.z; q.yaw = e.yaw; e.toma = q; e.ruta = null; e.dx = undefined; e.raf = 0; e.ap = 0; e.vf = e.vl = 0; e.golpe = 0; if (e.cub && !o.quieto) { e.cub.oc = null; e.cub = null; } return q;
}
/* corta la toma; la pose de salida se funde con lo que siga */
function dejaToma(e) {
  const q = e.toma; if (!q) return; const m = q.c; let y = 0; if (!m.m && !q.quieto) { leeToma(m, q.bu ? q.t / m.d : cl(q.t / m.d, 0, q.hasta), q.esp, CA1, _ch); y = rumboQ(CA1[0]); }
  const s = fotoPose(e), g = _toQ[1].setFromAxisAngle(EJY, -y); for (const k of DE_PEL) s[k].premultiply(g); s.p.applyQuaternion(g); e.yaw += y; e.g.rotation.y = e.yaw; e.toma = null; e.sal = s; e.salK = 1; const f = q.fin;
  if (q.sigue && q.sigue.length) { const [a, b] = Array.isArray(q.sigue[0]) ? q.sigue[0] : [q.sigue[0]]; const z = hacer(e, a, Object.assign({ espejo: q.esp, funde: .2, sigue: q.sigue.slice(1), fin: f }, b)); if (z) { z.mq = s; z.ocio = q.ocio; e.salK = 0; } } else if (f) f(e);
}
function pasoToma(e, dt) {
  const q = e.toma, m = q.c, LP = (e.g.H.L.R.c + e.g.H.L.R.d) * KS, s = Math.sin(e.yaw), c = Math.cos(e.yaw); if (q.gira !== undefined) e.yaw += cl(angD(e.yaw, q.gira), -dt * 9, dt * 9); /* encara girando, no de un salto */ q.T += dt; q.t += dt * q.vel; let dx = 0, dz = 0;
  if (!q.quieto) { if (m.v && q.bu) { const d = zancada(m, e.g.H.L) / m.d * q.vel * LP * dt * (/^a_/.test(q.n) ? -1 : 1); dx = s * d; dz = c * d; q.an += Math.abs(d); } else if (!q.bu) { leeToma(m, cl(q.t / m.d, 0, q.hasta), q.esp, CA1, _ch); const X = (_ch.x - q.ox) * LP, Z = (_ch.z - q.oz) * LP; q.ox = _ch.x; q.oz = _ch.z; dx = X * c + Z * s; dz = -X * s + Z * c; } }
  if ((dx || dz) && !e.en) { e.x += dx; e.z += dz; if (!q.libre) empuja(e, .33, 1.6); } if (!e.en && e.yF === undefined) { const y = suelo(e.x, e.z, e.y + .1); e.y = y > e.y ? Math.min(y, e.y + dt * 5) : Math.max(y, e.y - dt * 8); }
  if (m.m && e.lej < 14) { const p = Math.floor(q.t / m.d * 2); if (p !== e.pU) { e.pU = p; SON.en(pisada(e.x, e.z, e.y), e.x, e.y, e.z, .2, .12); } }
  return q.bu ? q.T >= q.seg || q.metros && q.an >= q.metros : q.t >= m.d * q.hasta;
}
function poseToma(e, dt) {
  const q = e.toma, m = q.c, H = e.g.H, L = H.L, Q = GQ, k = q.fu > 0 ? tramo(q.T, 0, q.fu) : 1, h = _ch; leeToma(m, q.bu ? q.t / m.d : cl(q.t / m.d, 0, q.hasta), q.esp, CA1, h); const LP = L.R.c + L.R.d;
  Q.b.copy(CA1[0]); Q.ch.copy(CA1[2]); Q.es.copy(CA1[1]); Q.hd.copy(CA1[4]); Q.cu.copy(CA1[3]); for (const [a, i] of [['l2', 5], ['k2', 6], ['p2', 7], ['d2', 8], ['l1', 9], ['k1', 10], ['p1', 11], ['d1', 12]]) Q[a].copy(CA1[i]);
  if (e.miraT) { /* que la cabeza busque a alguien durante la toma */ const a = cl(angD(e.yaw + rumboQ(Q.hd), Math.atan2(e.miraT.x - e.x, e.miraT.z - e.z)), -1, 1); Q.hd.premultiply(_toQ[2].setFromAxisAngle(EJY, a * .8)); Q.cu.copy(Q.ch).slerp(Q.hd, .5); }
  for (const [s, i, g] of [['L', 14, HP], ['R', 17, -HP]]) { const al = _toQ[0].setFromAxisAngle(_toV[1].set(0, 0, 1), g); Q['c' + s].copy(CA1[i - 1]); Q['a' + s].copy(CA1[i]).multiply(al); Q['e' + s].copy(CA1[i + 1]).multiply(al); Q['m' + s].copy(Q['e' + s]); }
  /* altura: lo más bajo del cuerpo apoya en el piso */
  const al_ = [9, 9]; const P = _toV[2].set(q.quieto || !q.bu ? 0 : h.x * LP, 0, q.quieto || !q.bu ? 0 : h.z * LP); let pie = 9, otro = 9; const v = _toV[3], w = _toV[4];
  for (const [n, s] of [[1, 'R'], [2, 'L']]) { const l = L[s]; v.set(l.px, l.py, 0).applyQuaternion(Q.b); v.add(w.set(0, -l.c, 0).applyQuaternion(Q['l' + n])); otro = Math.min(otro, v.y - .07); v.add(w.set(0, -l.d, 0).applyQuaternion(Q['k' + n])); for (const z of [-.08, .14]) al_[n - 1] = Math.min(al_[n - 1], v.y + w.set(0, -TOB, z).applyQuaternion(Q['p' + n]).y); pie = Math.min(pie, al_[n - 1]); }
  { const tr = _toV[5].set(0, YES - HIP, 0).applyQuaternion(Q.b); tr.add(w.set(0, CHY - YES, 0).applyQuaternion(Q.es)); otro = Math.min(otro, -.1, tr.y - .13, tr.y + w.set(0, .46, .02).applyQuaternion(Q.ch).y - .1); for (const s of ['R', 'L']) { const l = L[s]; v.copy(l.cl).add(l.s).applyQuaternion(Q.ch).add(tr); v.add(w.set(0, -l.lA, 0).applyQuaternion(Q['a' + s])); otro = Math.min(otro, v.y - .05); v.add(w.set(0, -l.lB, 0).applyQuaternion(Q['e' + s])); otro = Math.min(otro, v.y - .035); } }
  if (m.m && m.v && q.bu) P.y = alzaEn(m, L, q.t / m.d) - .006; /* la curva pareja de la marcha de todos los días: atada al pie más bajo, la cadera daba sacudones */ else if (m.m) P.y = -pie + h.y * LP; else { P.y = h.y * .863 + .1 * cl(1 - h.y, 0, 1); const b = Math.min(pie, otro) + P.y; if (b < 0) P.y -= b; else if (h.y > .6) P.y -= b * tramo(h.y, .6, .78) * (1 - tramo(b, .05, .11)); }
  if (m.m && m.v && !q.quieto && !e.en && dt > 0) { /* en marcha, el pie de apoyo también se clava */ e.vT = zancada(m, L) / m.d * q.vel * LP * KS; for (const [n, s] of [[1, 'R'], [2, 'L']]) { const l = L[s], S = _V.s.set(l.px, l.py, 0).applyQuaternion(Q.b).add(P), D = _V.p.set(0, -l.c, 0).applyQuaternion(Q['l' + n]).add(S), po = _V.o.set(0, 0, 1).applyQuaternion(Q['l' + n]); D.add(w.set(0, -l.d, 0).applyQuaternion(Q['k' + n])); const x = D.x, y = D.y, z = D.z, r = al_[n - 1] - pie + h.y * LP; D.y += Math.max(0, lerp(al_[n - 1] + P.y, r, 1 - tramo(r, .012, .07))) - al_[n - 1] - P.y; clavaPie(e, n - 1, D, Q['p' + n], r, dt, k); if (hyp(D.x - x, D.y - y, D.z - z) > .002) dosHuesos(S, D, l.c, l.d, po, Q['l' + n], Q['k' + n], 1); } e.vT = 0; }
  H.pel.position.copy(q.mq.p).lerp(P, k); e.g.inn.rotation.set(0, 0, 0); e.g.inn.position.y = 0; for (const n of HMU) { const x = _toQ[1]; if (PADRE[n]) x.copy(Q[PADRE[n]]).invert().multiply(Q[n]); else x.copy(Q[n]); H[n].quaternion.copy(q.mq[n]).slerp(x, k); }
  for (const i of [1, 2]) H['l' + i].position.set(L[i === 1 ? 'R' : 'L'].px, L[i === 1 ? 'R' : 'L'].py, 0).applyQuaternion(H.b.quaternion); for (const n of ['rR', 'rL']) H[n].quaternion.slerp(_toQ[1].identity(), Math.min(1, dt * 6));
  anatomia(e, dt); libraBrazos(e, dt, q.manda ? 0 : 1); if (e.falda) faldaSent(e, 0); formas(e, dt, 0, 0); if (H.kit) pasoKit(e, dt, 0, 0, h.y < .5 ? 1 : 0); if (h.y < .45 && e.lej < 40) { apoyaMochila(e); apoyaBrazos(e); } munecas(e);
  const W = e.arma3; if (W && !e.colgada) { /* el fusil en la derecha, por el centro, apuntando adelante */ W.visible = q.arma !== 0; if (W.visible) { H.mR.updateWorldMatrix(true, false); const G = EMP[e.arma] || EMP.fusil, f = e.arma === 'pistola' ? 0 : .45, a = _toV[6].copy(PALM3.R).applyMatrix4(H.mR.matrixWorld); e.g.inn.worldToLocal(a); const y = rumboQ(q.esp ? CA1[0] : CA1[0]), ti = _toQ[3].setFromAxisAngle(EJY, y + PI + .12), g = _toV[7].copy(G.R).lerp(G.L, f).multiplyScalar(W.scale.x); ti.multiply(_toQ[4].setFromAxisAngle(_toV[1].set(1, 0, 0), h.y > .8 ? -.12 : 0)); if (h.y < .5) ti.multiply(_toQ[4].setFromAxisAngle(_toV[1].set(0, 0, 1), HP * .9)); g.applyQuaternion(ti); a.sub(g); a.y = Math.max(a.y, .06); const j = k >= 1 ? 1 - Math.exp(-dt * 18) : k; W.position.lerp(a, j); W.quaternion.slerp(ti, j); } }
}
/* al volver de una toma, la pose de siempre entra de a poco */
function salidaToma(e, dt) { e.salK = Math.max(0, e.salK - dt * 2.8); const k = e.salK * e.salK * (3 - 2 * e.salK), H = e.g.H; if (k <= 0) { e.sal = null; return; } for (const n of HMU) H[n].quaternion.slerp(e.sal[n], k); H.pel.position.lerp(e.sal.p, k); for (const i of [1, 2]) H['l' + i].position.set(H.L[i === 1 ? 'R' : 'L'].px, H.L[i === 1 ? 'R' : 'L'].py, 0).applyQuaternion(H.b.quaternion); }
/* ---------- qué hace el juego con esto ---------- */
const azar = (L) => { const M = L.filter((n) => TOMAS[n]); return M.length ? M[Math.random() * M.length | 0] : null; };
const libreToma = (e) => !e.toma && !e.muerto && e.g.J.prop && !e.modo && !e.en && !e.montura && !e.mg && !e.mort && !e.salto && !e.cargMG && !e.fijo && e.yF === undefined && !(e.tuS > .3) && !e.atq && !e.mudo && !e.balc && !e.colgada && !(e.cala > 0);
/* golpe que no mata: la onda expansiva lo voltea y se levanta; una bala corriendo lo hace tropezar */
function tumba(e, d, o) {
  if (!libreToma(e)) return; const f = Math.sin(e.yaw) * (o.dx || 0) + Math.cos(e.yaw) * (o.dz || 0), corre = e.vf > 2.6, op = { espejo: R() < .5, vel: 1.12, funde: .12 }; let n = null;
  if (o.expl) { if (d < 12) return; n = corre && f > -.3 ? azar(['cae_corriendo2', 'cae_corriendo3', 'voltereta2']) : f > .35 ? azar(['cae_frente', 'cae_frente2', 'cae_frente3', 'empujado_cae']) : f < -.35 ? azar(['cae_atras', 'cae_atras2', 'cae_atras3', 'cae_atras4']) : azar(['cae_lado', 'cae_lado2', 'cae_girando']); }
  else if (corre && R() < .3) n = azar(['tropieza', 'tropieza2', 'tropieza3', 'tropieza4', 'tropieza5', 'tropieza6', 'pozo']); else if (!corre && !e.ap && d > 20 && R() < .16) n = azar(['rodilla', 'empujado', 'empujado2', 'empujado3', 'empujado4', 'resbala', 'resbala2', 'esquiva']);
  if (!n) return; hacer(e, n, op); if (e.lej < 45) SON.en('caida', e.x, e.y + .3, e.z, .45);
}
/* muertes de más: [toma, velocidad, segundo en que queda tendido] */
Object.assign(MUC, { 8: ['cae_frente', 1.1, 2.35], 9: ['cae_frente4', 1.1, 2.05], 10: ['cae_atras', 1.1, 2.3], 11: ['cae_atras2', 1.15, 2.4], 12: ['cae_atras4', 1.1, 2.3], 13: ['cae_lado', 1.15, 2.6], 14: ['desploma', 1.15, 2.6], 15: ['cae_corriendo', 1.2, 2.75], 16: ['cae_girando', 1.1, 2.0], 17: ['cae_frente2', 1.05, 1.75], 18: ['agoniza', 1.7, 4.2], 19: ['cae_frente5', 1.1, 2.4], 20: ['cae_atras5', 1.1, 2.4], 21: ['cae_rodando', 1.3, 2.9], 22: ['empujado_cae2', 1.15, 2.5] });
function muerteToma(e, o, c) { const f = Math.sin(e.yaw) * (o.dx || 0) + Math.cos(e.yaw) * (o.dz || 0), L = (o.expl ? [16, 13, 15, 11, 22] : e.vf > 2.6 ? [15, 21, 17, 8] : f > .3 ? [8, 9, 17, 14, 19] : f < -.3 ? [10, 11, 12, 13, 20] : [13, 14, 18, 16, 19]).filter((n) => TOMAS[MUC[n][0]]); if (!L.length || R() < .3) return c; e.mEsp = R() < .5; return L[R() * L.length | 0]; }
/* descanso: el que está de guardia sin novedad se sienta un rato, se estira o apoya la rodilla. Con alarma se levanta enseguida */
const OCIOS = [['sienta_piso2', ['sentado_piso2', { seg: 14 }], 'alza_piso2'], ['sienta_piso3', ['sentado_piso3', { seg: 18 }], 'alza_piso3'], ['abraza_rodillas', ['rodillas', { seg: 16 }], 'alza_rodillas'], ['estira'], ['arrodilla2'], ['q_mira_arriba', 1], ['q_abatido', 1], ['q_neutro', 1], ['dolor_espalda'], ['arrodilla'], ['en_cuclillas', 1], ['recostado', 1], ['apoyado_codo', 1]], ALZAS = { sienta_piso2: 'alza_piso2', sentado_piso2: 'alza_piso2', sienta_piso3: 'alza_piso3', sentado_piso3: 'alza_piso3', abraza_rodillas: 'alza_rodillas', rodillas: 'alza_rodillas' };
function ocio(e) {
  if (e.toma || e.obj || e.sup > .02 || e.vf > .05 || e.ruta || e.b === JUG.b || !e.orden || e.orden.t !== 'def' || e.cub || e.gesto || !libreToma(e) || !TOMAS.sienta_piso2 || JUG.st === 'cine') { e.ocT = RELOJ + ra(6, 22); return; } if (e.ocT === undefined) e.ocT = RELOJ + ra(3, 16); if (RELOJ < e.ocT || e.lej > 90) return; e.ocT = RELOJ + ra(25, 60); if (e.id % 3 === 0) return;
  const L = ocioDe(e), q = hacer(e, L[0], Object.assign({ espejo: R() < .5 }, L[1] === 1 ? { bucle: 1, seg: ra(9, 18), quieto: 1, funde: .5 } : { sigue: L.slice(1), quieto: 0 })); if (q) q.ocio = 1;
}
function ocioAlerta(e, dt) { e.tT -= dt; if (e.tT <= 0) { const q = e.toma; pensar(e); e.ruta = null; e.dx = undefined; e.toma = q; } if (!(e.obj || e.sup > .25)) return; const n = ALZAS[e.toma.n]; e.toma.sigue = null; if (!n) { dejaToma(e); return; } const s = fotoPose(e), z = hacer(e, n, { espejo: e.toma.esp, vel: 1.9, funde: .2 }); if (z) z.mq = s; }
