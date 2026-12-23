/* VOCES DE LOS ANIMALES · cada bicho suena cada tanto desde donde está, se calla si alguien habla y se asusta con los tiros. Muestras a_* del banco (tools/animales_audio.py) */
'use strict';
/* v: muestras · cada: segundos entre voces · d: hasta dónde se oye · g: volumen · s: probabilidad de contestar a un tiro cercano · m: qué dice asustado */
const VOZB = (() => { const L = (n, k) => Array.from({ length: k }, (_, i) => 'a_' + n + (i + 1)), cab = [...L('bufa', 5), ...L('bufa', 5), 'a_caballo2']; return {
  k_vaca: { v: L('vaca', 4), cada: [14, 38], d: 75, g: .8, s: .35 }, k_oveja: { v: L('oveja', 5), cada: [9, 26], d: 60, g: .6, s: .5 }, k_perro: { v: L('perro', 4), cada: [12, 30], d: 80, g: .75, s: .8, m: ['a_perro1', 'a_perro4', 'a_grune'] },
  k_caballo: { v: cab, cada: [12, 32], d: 50, g: .6, s: .6, m: L('caballo', 3) }, k_carpincho: { v: L('carpincho', 3), cada: [10, 24], d: 26, g: .55, s: 0 }, k_yacare: { v: L('yacare', 2), cada: [22, 50], d: 38, g: .7, s: 0 },
  c_pinguino: { v: L('pinguino', 4), cada: [10, 28], d: 60, g: .55, s: .3 }, c_foca: { v: L('foca', 4), cada: [9, 24], d: 80, g: .75, s: .3 }, gaviota: { v: L('gaviota', 4), cada: [9, 24], d: 90, g: .5, s: .25 }, c_orca: { v: ['a_orca1'], cada: [4, 4], d: 110, g: 1, s: 0 } }; })();
const BVOZ = { L: [], cd: 0, t: 0, ult: {} };
function daVoz(n, g, x, z) { const D = VOZB[n]; if (D) BVOZ.L.push({ D, n, g, x, z, en: MUN.g, t: ra(1, D.cada[1]), ay: -9 }); }
{ const a0 = animal; animal = function (n, c, v) { const g = a0(n, c, v); daVoz(n, g); return g; };
  const g0 = gaviotas; gaviotas = function (n, x, z, y, r) { g0(n, x, z, y, r); for (let i = 0; i < Math.min(3, n); i++) daVoz('gaviota', null, x + ra(-.7, .7) * r, z + ra(-.7, .7) * r); };
  const h0 = hacerNav; hacerNav = function (p) { const k = DECOK; if (k && DECO[k]) for (const q of DECO[k]) if (q[0] === 'k_caballo') daVoz('k_caballo', null, q[1], q[2]); return h0(p); };
  const c0 = caballo; caballo = function (...a) { const h = c0(...a); daVoz('k_caballo', h.g); return h; };
  const t0 = PELEA.tiro; PELEA.tiro = (x, z) => { t0(x, z); BVOZ.tx = x; BVOZ.tz = z; BVOZ.tt = RELOJ; };
  const n0 = PELEA.nueva; PELEA.nueva = () => { n0(); BVOZ.tt = -99; BVOZ.cd = 1; };
  const o0 = pasoOido; pasoOido = (dt) => { o0(dt); pasoVozB(dt); }; }
const _vz = new T.Vector3(), vivoB = (q) => { if (!q.g) return q.en === MUN.g; let o = q.g; while (o.parent) o = o.parent; return o === ESC; };
/* de a uno: como mucho una voz cada 1,2 s, y el que está más cerca no repite muestra */
function pasoVozB(dt) {
  BVOZ.cd -= dt; if ((BVOZ.t += dt) < .25) return; const e = BVOZ.t; BVOZ.t = 0; if (!BVOZ.L.length) return; const C = CAM.position, tiro = RELOJ - BVOZ.tt < .3; let hay = 0;
  for (let i = BVOZ.L.length; i--;) { const q = BVOZ.L[i], D = q.D; q.t -= e; if (q.t > 0 && !tiro && q.n !== 'c_orca') continue;
    if (!vivoB(q)) { if (q.v0) BVOZ.L.splice(i, 1); else { q.v0 = 1; q.t = 3; } continue; } q.v0 = 0; if (q.g && !q.g.visible) { q.t = Math.max(q.t, .5); continue; }
    let x = q.x, y = 1, z = q.z; if (q.g) { q.g.getWorldPosition(_vz); x = _vz.x; y = _vz.y; z = _vz.z; } else if (q.n === 'gaviota') y = 12; const d = hyp(x - C.x, z - C.z);
    if (q.n === 'c_orca') { /* sopla en lo más alto del salto */ const sube = y > q.y0; if (!sube && q.sube && d < D.d && SON.hay('a_orca1')) SON.en('a_orca1', x, y, z, D.g, .06); q.sube = sube; q.y0 = y; continue; }
    if (d > D.d) { q.t = Math.max(q.t, ra(2, 5)); continue; } let L = D.v, g = D.g;
    if (tiro && RELOJ - q.ay > 9 && hyp(x - BVOZ.tx, z - BVOZ.tz) < 45) { q.ay = RELOJ; if (R() > D.s) continue; L = D.m || D.v; g *= 1.25; } else if (q.t > 0) continue;
    if (BVOZ.cd > 0 || hay || SON.va) { q.t = Math.max(q.t, ra(.6, 2.5)); continue; }
    const l = L.filter((n) => n !== BVOZ.ult[q.n]), m = SON.una(l.length ? l : L); if (!m) { q.t = 2; continue; } BVOZ.ult[q.n] = m; SON.en(m, x, y + .8, z, g, .07); BVOZ.cd = 1.2; hay = 1; q.t = ra(...D.cada); }
}
