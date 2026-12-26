/* CONTROL DE «PATHFINDER» · el suelo lejano de la caída. Antes eran tres planos lisos y desde arriba se veían los cantos rectos; ahora una sola lámina con costa quebrada,
   horizonte que se deshace en el cielo y un borde irregular que tapa el canto del terreno jugable (x ±200, z −330…250). Dibujo aproximado, no un plano. */
'use strict';
let COLQA_T = null;
function colQaSuelo(G) {
  if (!COLQA_T) { const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N), D = d.data;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -900 + (i + .5) * 1800 / N, z = -900 + (j + .5) * 1800 / N, r = n2(x * .021 + 3, z * .021 + 9) - .5 + (n2(x * .09, z * .09 + 4) - .5) * .35;
      const rio = x < -330 + r * 70 && !(hyp((x + 372) / 62, (z + 20) / 125) < 1 + r * .6) /* la punta de la ciudad entra en el río */, col = rio ? [0x20, 0x2e, 0x40] : [0x23, 0x2b, 0x1f];
      const horizonte = 1 - tramo(hyp(x, z) + r * 90, 560, 880), dentro = Math.min(200 - Math.abs(x), 250 - z, z + 330) + r * 75; /* cuánto se está metido en el terreno jugable */
      const k = (j * N + i) * 4; D[k] = col[0]; D[k + 1] = col[1]; D[k + 2] = col[2]; D[k + 3] = 255 * horizonte * (1 - tramo(dentro, 4, 85)); }
    g.putImageData(d, 0, 0); COLQA_T = new T.CanvasTexture(c); }
  const mat = new T.MeshBasicMaterial({ map: COLQA_T, transparent: true, depthWrite: false, fog: false }), geo = new T.PlaneGeometry(1800, 1800).rotateX(-HP); geo.propia = 1;
  /* la de abajo es el país; la de arriba, al ras de las copas, funde el canto del terreno */ for (const y of [-7, 9]) { const m = new T.Mesh(geo, mat); m.position.y = y; m.renderOrder = -1; G.add(m); }
}
