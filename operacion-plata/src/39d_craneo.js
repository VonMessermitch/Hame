/* CRÁNEO · los cuerpos «Tommy» traen un Brodie modelado en la cabeza. Se hace como en los juegos de la época: la cabeza queda completa y el casco es una pieza aparte,
   enganchada al hueso. La copa del Brodie se reduce hasta la forma del cráneo, cosida al borde de la frente, las sienes y la nuca; el ala se saca. */
'use strict';
const CASCO_AJ = { e: .84, y: 1.788, z: .078, x: -.0085, rx: -.085 };   /* cómo calza el Adrian: escala, borde, centro e inclinación */
const CRISMA = { y: 1.912, cx: -.0085, cz: .078, borde: [[-9, 1795, -37], [-69, 1791, -20], [-95, 1800, 28], [-97, 1806, 67], [-93, 1815, 88], [-85, 1821, 134], [-75, 1823, 166], [-60, 1825, 183], [-9, 1833, 194], [45, 1835, 180], [56, 1835, 167], [70, 1834, 122], [76, 1830, 89], [80, 1812, 67], [77, 1816, 26], [53, 1801, -23]] };
function geoAdrian() {
  const D = (s, C) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new C(a.buffer); }, p = D(ADRIAN.p, Int16Array), I = D(ADRIAN.i, Uint16Array), n = I.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), F = [], de = {};
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = p[I[i] * 3 + k] / 1e5;
  for (let i = 0; i < n; i += 3) { a.fromArray(pos, i * 3); b.fromArray(pos, i * 3 + 3).sub(a); c.fromArray(pos, i * 3 + 6).sub(a); const f = new T.Vector3().crossVectors(b, c), u = f.clone().normalize(); F.push([f, u]); for (let j = 0; j < 3; j++) (de[I[i + j]] = de[I[i + j]] || []).push(i / 3); }
  /* liso en la copa, filo en la cresta, la insignia y el canto del ala */ for (let i = 0; i < n; i++) { const u = F[i / 3 | 0][1]; a.set(0, 0, 0); for (const f of de[I[i]]) if (F[f][1].dot(u) > .72) a.add(F[f][0]); a.normalize().toArray(nor, i * 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); return g;
}
/* devuelve una copia del cuerpo con cráneo en lugar de casco */
function craneo(geo) {
  const q = geo.clone(), P = q.attributes.position, U = q.attributes.uv, N = q.attributes.normal, C = q.attributes.color, I = q.index.array, K = [], S = new Set(), { cx, cz, y } = CRISMA;
  const B = CRISMA.borde.map(([a, b, c]) => { const X = a / 1000 - cx, Z = c / 1000 - cz; return [Math.atan2(X, Z), hyp(X, Z), b / 1000]; }).sort((a, b) => a[0] - b[0]), borde = (t) => { let i = B.findIndex((b) => b[0] >= t); const b = i < 0 ? [B[0][0] + 2 * PI, B[0][1], B[0][2]] : B[i], a = i > 0 ? B[i - 1] : i < 0 ? B[B.length - 1] : [B[B.length - 1][0] - 2 * PI, ...B[B.length - 1].slice(1)], k = (t - a[0]) / (b[0] - a[0] || 1); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  const isla = (i) => { if (P.getY(i) < 1.76) return 0; const u = U.getX(i), v = 2 - U.getY(i); return u > .52 && u < .72 && v > .255 && v < .51 && !(u > .565 && v < .2755 && P.getY(i) < 1.836 && hyp(P.getX(i) - cx, P.getZ(i) - cz) < .13) ? 1 : u > .43 && u < .565 && v > .155 && v < .275 ? 2 : 0; }, Q = new Uint8Array(P.count); for (let i = 0; i < P.count; i++) Q[i] = isla(i);
  for (let i = 0; i < I.length; i += 3) { const a = Q[I[i]], b = Q[I[i + 1]], c = Q[I[i + 2]]; if (a === 2 || b === 2 || c === 2) continue; K.push(I[i], I[i + 1], I[i + 2]); if (a === 1 && b === 1 && c === 1) S.add(I[i]).add(I[i + 1]).add(I[i + 2]); }
  /* pelo: se toma del costado de la cara, así sigue a la textura que tenga el cuerpo */
  for (const i of S) { const X = P.getX(i) + .0075, Z = P.getZ(i) - .0825, t = Math.atan2(X, Z), s = Math.min(1, hyp(X / .155, Z / .172) / .8), [r, y0] = borde(t), f = s * PI / 2, R_ = (r - .001) * Math.sin(f); P.setXYZ(i, cx + Math.sin(t) * R_, y0 - .002 + (y - y0) * Math.cos(f), cz + Math.cos(t) * R_); N.setXYZ(i, Math.sin(t) * Math.sin(f), Math.cos(f) + .05, Math.cos(t) * Math.sin(f)); U.setXY(i, .968 + .012 * Math.sin(t), 2 - (.2 + .02 * Math.cos(t))); C.setX(i, 0); }
  q.setIndex(K); return q;
}
