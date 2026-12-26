/* TROPA PARAGUAYA · lo que cambia la silueta respecto de los uruguayos, según lo que cuentan las fuentes de la posguerra del Chaco (docs/PARAGUAY_1938.md):
     geoAla    sombrero de paño de ala ancha, blando y ya vencido por el uso; tres hormas distintas
     pieDe     pies: descalzo, con polainas de cuero o con botines (UNI.pies) */
'use strict';
function geoAla(v) {
  const N = 26, P = [], C = [], I = [], S = [.37, 1.9, 4.1][v] || 0, onda = (t) => Math.sin(t * 2 + S) * .55 + Math.sin(t * 3 + S * 2.3) * .3 + Math.sin(t * 5 + S) * .15, caida = [.03, .016, .042][v], lado = [.016, .05, -.006][v];
  /* anillos: [semieje x, semieje z, alto, tono, 1 ala / 2 copa] de afuera adentro y hacia arriba */
  const A = [[.236, .262, 0, .9, 1], [.232, .258, .006, 1, 1], [.19, .216, .004, .96, 1], [.146, .176, .004, .86, 1], [.134, .165, .012, .5, 2], [.132, .162, .042, .52, 2], [.131, .16, .046, .92, 2], [.124, .152, .092, 1.04, 2], [.108, .136, .13, 1.06, 2], [.07, .1, .142, .98, 2], [.02, .05, .128, .84, 2]];
  for (const [rx, rz, y, c, q] of A) for (let i = 0; i < N; i++) { const t = i / N * 2 * PI, s = Math.sin(t), k = Math.cos(t); let Y = y, f = 1; if (q === 1) { const o = tramo(rx, .14, .236); Y += -caida * o * (1 + .5 * onda(t)) + lado * o * s * s * (v === 1 ? (s > 0 ? 1.3 : .2) : .6) - .012 * o * k * k; f = 1 + .025 * onda(t + 1) * o; } else if (y > .08) { Y += .008 * onda(t); /* hundido al medio y pellizcado adelante */ Y -= .03 * Math.exp(-((rx * s / .05) ** 2)) * tramo(y, .1, .14); f = 1 - .1 * tramo(k, .55, 1) * tramo(Math.abs(s), .15, .5) * tramo(y, .06, .12); } P.push(rx * s * f, Y, rz * k * (q === 2 ? 1 : f)); const g = c * (.94 + .06 * Math.sin(i * 7.3 + v * 3 + y * 90)); C.push(g, g, g * (c < .6 ? .82 : 1)); }
  for (let j = 0; j < A.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, c = a + N, d = b + N; I.push(a, b, c, b, d, c); } const n = P.length / 3; P.push(0, .118, .0); C.push(.8, .8, .8); for (let i = 0; i < N; i++) I.push((A.length - 1) * N + i, (A.length - 1) * N + (i + 1) % N, n);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const PIES_G = {};
/* pie descalzo: el botín se achata y se angosta. El color lo pone telaMat por la altura en la malla, así el borde queda limpio aunque el triángulo sea grande */
function pieDe(geo, id) {
  if (PIES_G[id]) return PIES_G[id]; const q = geo.clone(), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), z = P.getZ(i), x = P.getX(i); if (y > .13 || Math.abs(x) > .4) continue; const cx = sgn(x) * .115, d = tramo(z, .05, .15), a = 1 - tramo(y, .09, .13); P.setXYZ(i, lerp(x, cx + (x - cx) * lerp(.82, .97, d), a), y > .03 ? y * lerp(1, lerp(.95, .62, d), a) : y, z > .1 ? .1 + (z - .1) * lerp(1, .82, a) : z); }
  q.computeVertexNormals(); q.boundingSphere = geo.boundingSphere; return PIES_G[id] = q;
}
const PIE_GLSL = 'if(uPie>.5){float y=vPb.y+.004*sin(vPb.x*90.+vPb.z*60.),lz=dot(diffuseColor.rgb,vec3(.3,.59,.11));if(uPie<1.5){if(y<.112){diffuseColor.rgb=vec3(.43,.335,.275)*(.86+.3*lz)*(1.-.3*smoothstep(.03,.0,y));if(vPb.z>.135)diffuseColor.rgb*=.82+.18*smoothstep(.0,.35,abs(fract(vPb.x*62.)-.5)*2.);}}else if(y>.115&&y<.405){float t=(y-.115)/.29,h=smoothstep(.0,.09,abs(fract(t*3.)-.5));diffuseColor.rgb=mix(vec3(.13,.105,.08),vec3(.27,.215,.16)*(.7+.5*lz),h)*(.85+.15*smoothstep(.0,.04,abs(t-.98)));}}\n';
