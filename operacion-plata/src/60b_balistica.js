/* BALÍSTICA · las armas con `bala` en ARMAS no pegan al instante: la bala sale a v0, pierde velocidad por el aire (k, por metro), cae con la gravedad y pega con la energía que le queda.
   `cero`: distancia en metros a la que coincide con la mira. Las demás armas siguen con el rayo de siempre. */
'use strict';
const BALAS = [];
function sueltaBala(j, a, C, d) { const q = a.bala, t = (Math.exp(q.k * q.cero) - 1) / (q.k * q.v0), v = new T.Vector3(d.x, d.y + 4.9 * t * t / q.cero, d.z).normalize().multiplyScalar(q.v0); if (BALAS.length > 40) BALAS.shift(); BALAS.push({ j, q, dano: a.dano, x: C.x, y: C.y, z: C.z, v, s: 0, alc: a.alc, cab: j.cab }); }
const _blD = new T.Vector3();
function pasoBalas(dt) {
  for (let i = BALAS.length - 1; i >= 0; i--) { const b = BALAS[i], V = b.v.length(), l = V * dt; _blD.copy(b.v).divideScalar(V); _blD.y -= 4.9 * dt * dt / l; _blD.normalize();   /* tramo recto por cuadro, con la caída adentro */
    const L = rayo(b.x, b.y, b.z, _blD.x, _blD.y, _blD.z, l), B = _rb, n = _rn.clone(), g = rayoGente(b.x, b.y, b.z, _blD.x, _blD.y, _blD.z, L), h = g ? g.t : L;
    if (g || h < l - 1e-3) { BALAS.splice(i, 1); const v = V * Math.exp(-b.q.k * h), e = v / b.q.v0; pegaBala(b.j, b.dano * e * e, g, true, b.x + _blD.x * h, b.y + _blD.y * h, b.z + _blD.z * h, _blD.clone(), B, n); continue; }
    b.x += _blD.x * l; b.y += _blD.y * l; b.z += _blD.z * l; b.s += l; b.v.multiplyScalar(Math.exp(-b.q.k * l)); b.v.y -= 9.8 * dt; if (b.s > b.alc || b.y < -60) BALAS.splice(i, 1);
  }
}
{ const p0 = pasoLuz; pasoLuz = function (dt) { if (BALAS.length) pasoBalas(dt); return p0(dt); }; }
{ const l0 = limpiarMundo; limpiarMundo = function () { BALAS.length = 0; return l0(); }; }
