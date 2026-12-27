#!/usr/bin/env python3
"""Terreno real de «Los fantasmas del Miriñay»: un recodo del río Miriñay (Corrientes), alturas satelitales abiertas.
   python3 tools/mirinay_relieve.py DEM.tif RIO.json [vista.png] > src/12e_mirinay_relieve.js
   DEM.tif: https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_S30_00_W058_00_DEM/Copernicus_DSM_COG_10_S30_00_W058_00_DEM.tif
   RIO.json: Overpass, way["waterway"]["name"~"Miri"](-30.6,-58.6,-28.4,-56.8) con «out geom»: solo une el cauce donde los árboles lo tapan desde arriba.
   Es un modelo de superficie: trae las copas de los árboles. Se separan cuatro capas: suelo, distancia al agua (el río viene aplanado en el dato), copas y bajos inundables.
   Escala 1:4 en planta y 1:2 en altura. x al este, z al sur; el norte es -z. Necesita numpy, scipy, tifffile e imagecodecs.
   Nada sale de Google Maps: ni imágenes, ni trazas, ni medidas."""
import sys, math, base64, json, numpy as np, tifffile
from scipy import ndimage as nd
LA, LO, ESC, EV = -29.6682, -57.5762, 4, 2
H = tifffile.imread(sys.argv[1]).astype(float); my = 111320 / 3600; mx = my * math.cos(math.radians(LA)); ci = (LO + 58) * 3600; cj = (-29 - LA) * 3600
j0, j1, i0, i1 = int(cj) - 190, int(cj) + 190, int(ci) - 210, int(ci) + 210; W = H[max(0, j0):j1, i0:i1]; j0 = max(0, j0)
# el agua viene aplanada: valores iguales entre vecinos y muy por debajo del llano
fondo = nd.percentile_filter(W, 30, 25); agua = (W < fondo - 2.3); agua = nd.binary_closing(agua, iterations=1); et, n = nd.label(agua, np.ones((3, 3))); t = nd.sum(agua, et, range(1, n + 1)); agua = np.isin(et, 1 + np.where(t > 24)[0])
# suelo: lo más bajo de alrededor sin contar el agua ni las copas
S = np.where(nd.binary_dilation(agua), np.nan, W); q = nd.generic_filter(S, lambda v: np.nanpercentile(v, 15) if np.isfinite(v).any() else np.nan, 11); m = np.isnan(q); ix = nd.distance_transform_edt(m, return_distances=False, return_indices=True); q = q[tuple(ix)]; suelo = nd.gaussian_filter(q, 2)
copa = np.clip(W - suelo - .9, 0, 9) * ~agua; bajo = np.clip((nd.gaussian_filter(suelo, 9) - suelo) / 1.2, 0, 1)
f = nd.zoom(agua.astype(float), 4, order=1, grid_mode=True, mode='nearest'); f = nd.gaussian_filter(f, 2.4) > .47; f0 = nd.distance_transform_edt(~f)
for e in json.load(open(sys.argv[2]))['elements']:   # cauce tapado: tramos de la línea de OSM a menos de 14 m de juego del agua medida
    P = [((((g['lon'] + 58) * 3600 - i0) + .5) * 4 - .5, (((-29 - g['lat']) * 3600 - j0) + .5) * 4 - .5) for g in e.get('geometry', [])]
    for (a, b), (c, e_) in zip(P, P[1:]):
        for u in np.linspace(0, 1, 24):
            X, Y = a + (c - a) * u, b + (e_ - b) * u; i, j = int(X), int(Y)
            if 8 < i < f.shape[1] - 8 and 8 < j < f.shape[0] - 8 and f0[j, i] < 9: yy, xx = np.ogrid[-3:4, -3:4]; f[j - 3:j + 4, i - 3:i + 4] |= xx * xx + yy * yy < 9
f = nd.gaussian_filter(nd.binary_closing(f, iterations=5).astype(float), 1.6) > .5; d = (nd.distance_transform_edt(~f) - nd.distance_transform_edt(f)) * (mx + my) / 2 / 4 / ESC
def lee(F, x, z, k=1): return nd.map_coordinates(F, [(((cj + z * ESC / my) - j0) + .5) * k - .5, (((ci + x * ESC / mx) - i0) + .5) * k - .5], order=1, mode='nearest')
h0 = float(lee(suelo, np.array([0.]), np.array([0.]))[0]); b = lambda a, t: base64.b64encode(a.astype(t).tobytes()).decode()
def capa(x0, x1, z0, z1, p):
    X, Z = np.meshgrid(np.arange(x0, x1 + .1, p), np.arange(z0, z1 + .1, p)); a = (lee(suelo, X, Z) - h0) / EV; r = lee(d, X, Z, 4); c = lee(copa, X, Z); w = lee(bajo, X, Z)
    print('suelo %.1f a %.1f m de juego, agua %.0f %%, copas %.0f %%' % (a.min(), a.max(), (r < 0).mean() * 100, (c > 1.5).mean() * 100), file=sys.stderr)
    return (X, Z, a, r, c, w), '{ x0: %g, z0: %g, p: %g, w: %d, h: %d, s: "%s", r: "%s", c: "%s", b: "%s" }' % (x0, z0, p, X.shape[1], X.shape[0], b(np.clip(np.round(a * 100), -32000, 32000), '<i2'), b(np.clip(np.round(r * 4), -127, 127), 'i1'), b(np.clip(c * 28, 0, 255), 'u1'), b(w * 255, 'u1'))
C, c = capa(-260, 260, -260, 260, 4); L, l = capa(-1000, 1000, -1000, 1000, 20)
print("""/* LOS FANTASMAS DEL MIRIÑAY · terreno real del río Miriñay (29°40' S, 57°35' O), generado por tools/mirinay_relieve.py. No editar a mano.
   Alturas: Copernicus DEM GLO-30, © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, provisto bajo COPERNICUS por la Unión Europea y la ESA; todos los derechos reservados.
   Cauce tapado por los árboles: © los colaboradores de OpenStreetMap, ODbL 1.0.
   cerca/lejos: s suelo en centímetros (int16) · r distancia al agua en cuartos de metro, negativa adentro (int8) · c altura de las copas (uint8, 28 por metro real) · b bajo inundable (uint8). x al este, z al sur. */
'use strict';
const RELM = { h0: %.0f, cerca: %s,
lejos: %s };""" % (h0, c, l))
if len(sys.argv) > 3:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p; X, Z, a, r, c, w = C; F, ax = p.subplots(1, 2, figsize=(26, 13))
    im = np.stack([.62 - .4 * (c > 1.5) - .1 * w, .62 - .15 * (c > 1.5), .4 - .1 * (c > 1.5) + .25 * w], 2); im[r < 0] = [.35, .25, .15]
    for A, I, k in ((ax[0], im, {}), (ax[1], a, {'cmap': 'terrain'})): A.imshow(I, extent=(-262, 262, 262, -262), **k); A.contour(X, Z, r, [0], colors='k', linewidths=.8); A.set_xticks(range(-260, 261, 20)); A.set_yticks(range(-260, 261, 20)); A.tick_params(axis='x', rotation=90); A.grid(alpha=.3)
    F.savefig(sys.argv[3], dpi=55, bbox_inches='tight')
