#!/usr/bin/env python3
"""Relieve real de «El Paso de los Andes» (RIM 22): alturas satelitales abiertas y trazas de OpenStreetMap.
   python3 tools/andes22_relieve.py CARPETA > src/12d_andes22_relieve.js
   CARPETA/z13/{x}-{y}.png  y  CARPETA/marq/{x}-{y}.png : mosaicos «terrarium» de zoom 13, https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/{x}/{y}.png (altura = R*256+G+B/256-32768)
   CARPETA/*.osm : https://api.openstreetmap.org/api/0.6/map?bbox=…   (-70.16,-32.80,-70.06,-32.70 y -70.12,-32.84,-69.98,-32.74)
   Escala pareja 1:6 (largo, ancho y alto): las pendientes son las verdaderas. x al este, z al sur; el norte es -z.
   Nada sale de Google Maps: ni imágenes, ni trazas, ni medidas."""
import sys, os, glob, math, base64, re, numpy as np, xml.etree.ElementTree as ET
from PIL import Image
D = sys.argv[1]; ESC = 6; Z = 8192
def mosaico(c):
    F = [tuple(map(int, re.findall(r'\d+', os.path.basename(f))[:2])) for f in glob.glob(f'{D}/{c}/*-*.png')]; x0 = min(a for a, b in F); y0 = min(b for a, b in F); nx = max(a for a, b in F) - x0 + 1; ny = max(b for a, b in F) - y0 + 1; H = np.zeros((ny * 256, nx * 256))
    for x, y in F: a = np.asarray(Image.open(f'{D}/{c}/{x}-{y}.png').convert('RGB')).astype(float); H[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    return H, x0, y0
def lee(H, x, y):
    x = np.clip(x, 0, H.shape[1] - 1.001); y = np.clip(y, 0, H.shape[0] - 1.001); i = x.astype(int); j = y.astype(int); u = x - i; v = y - j
    return (H[j, i] * (1 - u) + H[j, i + 1] * u) * (1 - v) + (H[j + 1, i] * (1 - u) + H[j + 1, i + 1] * u) * v
def suave(H, n):
    for _ in range(n): H = (H + np.roll(H, 1, 0) + np.roll(H, -1, 0) + np.roll(H, 1, 1) + np.roll(H, -1, 1)) / 5
    return H
b64 = lambda a: base64.b64encode(np.clip(np.round(a * 20), -32000, 32000).astype('<i2').tobytes()).decode()
W = {}; NO = {}
for f in glob.glob(f'{D}/*.osm'):
    r = ET.parse(f).getroot(); N = {n.get('id'): (float(n.get('lat')), float(n.get('lon'))) for n in r.iter('node')}
    for w in r.iter('way'): L = [N[q.get('ref')] for q in w.iter('nd') if q.get('ref') in N]; W[w.get('id')] = max(W.get(w.get('id'), []), L, key=len)
def mapa(nom, car, la, lo, cerca, lejos, vias, paso):
    H, X0, Y0 = mosaico(car); m = 156543.03392 * math.cos(math.radians(la)) / Z / ESC
    px = lambda la, lo: ((lo + 180) / 360 * Z * 256 - X0 * 256, (1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * Z * 256 - Y0 * 256)
    ox, oy = px(la, lo); h0 = float(lee(H, np.array([ox]), np.array([oy]))[0]); o = []
    for (x0, x1, z0, z1, p), S in ((cerca, H), (lejos, suave(H, 3))):
        X, Y = np.meshgrid(np.arange(x0, x1 + .1, p), np.arange(z0, z1 + .1, p)); a = (lee(S, ox + X / m, oy + Y / m) - h0) / ESC; o.append('[%g,%g,%g,%d,%d,"%s"]' % (x0, z0, p, X.shape[1], X.shape[0], b64(a)))
        print(nom, a.shape, 'alturas %.0f a %.0f' % (a.min(), a.max()), 'real en el centro %.0f m' % h0, file=sys.stderr)
    V = []
    for n, ids in vias.items():
        L = []
        for i in ids:
            q = [((a - ox) * m, (b - oy) * m) for a, b in (px(*p) for p in W[i.strip('-')])]; q = q[::-1] if i[0] == '-' else q; L += q
        R = cerca; L = [p for p in L if R[0] - 20 < p[0] < R[1] + 20 and R[2] - 20 < p[1] < R[3] + 20]; S = L[:1]
        for p in L[1:]:
            if math.dist(p, S[-1]) >= paso: S.append(p)
        V.append('%s:[%s]' % (n, ','.join('[%.1f,%.1f]' % p for p in S)))
    return '%s: { h0: %.0f, cerca: %s, lejos: %s, %s }' % (nom, h0, o[0], o[1], ', '.join(V))
print("""/* EL PASO DE LOS ANDES · relieve real a escala 1:6, generado por tools/andes22_relieve.py. No editar a mano.
   Alturas: Terrain Tiles de Mapzen/AWS Open Data (SRTM de NASA/USGS y otras fuentes abiertas). Trazas: © los colaboradores de OpenStreetMap, ODbL 1.0 (openstreetmap.org/copyright).
   cerca/lejos: [x0, z0, paso, columnas, filas, enteros de 16 bits en vigésimos de metro]. x al este, z al sur. */
'use strict';
const REL22 = {""")
print(',\n'.join([
    # quebrada de Matienzo al pie de la Laguna del Potrero Escondido
    mapa('potrero', 'z13', -32.75235, -70.1063, (-290, 210, -190, 180, 2.5), (-1240, 1240, -1240, 1240, 20), {'laguna': ['804407189'], 'desague': ['1566055119'], 'rio': ['169450168'], 'senda': ['-1318134475']}, 2.5),
    # Las Cuevas: el camino, la vía y la boca de la quebrada de Matienzo
    mapa('cuevas', 'z13', -32.81245, -70.0561, (-240, 260, -170, 170, 2.5), (-1240, 1240, -1240, 1240, 20), {'ruta': ['121140775', '296781628', '296781937', '-326085206', '326085208'], 'via': ['1561087474', '169450167', '1488714346', '1488714348', '296781818'], 'rio': ['169450168'], 'senda': ['1318134475']}, 4),
    # Marquesado, San Juan: el llano al pie de la sierra
    mapa('marquesado', 'marq', -31.5222, -68.6312, (-200, 200, -200, 200, 5), (-1000, 1000, -1000, 1000, 20), {}, 4)]))
print('};')
