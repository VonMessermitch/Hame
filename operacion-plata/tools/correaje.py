#!/usr/bin/env python3
"""CORREAJE ARGENTINO · hoja de cuero, lona y bronce:  python3 tools/correaje.py [DIR_SALIDA]   (numpy, scipy y Pillow)
Escribe assets/correaje/t325.jpg (color) y t326.jpg (R y G: relieve; B: brillo, y de 0,8 para arriba metal).
Color, reflejo gastado y tono del pasador: recursos/infanteria/chaqueta_correaje.jpg (foto que aportó el dueño del proyecto, 599x333).
Manchas y vetas: el cinto de recursos/skins_fuente/chaqueta_arg.jpg (también suyo). De esos recortes sale el espectro; el dibujo se sintetiza con fase al azar, así
no se repite ni copia el pliegue de la foto. El poro, más fino que lo que resuelve cualquiera de las dos, es procedural (celdas de 1 mm).
Medidas de la hoja (px desde arriba, 2048 x 512); las mismas están en src/42b_correaje.js: CUH
  0-127    cinto entero, una vuelta          128-255  lengüeta con agujeros y puntera (0-511) · hebilla pintada (560-759) · pasador (800-911) · bronce (944-1135) · blanco (1168-1263) · canto (1296-1391)
  256-351  correa angosta, 0,72 m por vuelta  352-447  lengüeta angosta con ojales (0-255) · hebilla chica pintada (304-463) · pasador chico (496-559)      448-511  cinta de lona"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.spatial import cKDTree
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); R = A + '/recursos/'; SAL = sys.argv[1] if len(sys.argv) > 1 else A + '/assets/correaje'
W, H = 2048, 512; az = np.random.default_rng(1938); ab = lambda p: np.asarray(Image.open(p).convert('RGB')).astype(float)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); gau = lambda a, s: nd.gaussian_filter(a, s, mode='wrap')
# --- color de la foto guía: la mediana de lo que es cuero (rojo por encima del verde), sin el reflejo del flash
F = ab(R + 'infanteria/chaqueta_correaje.jpg')
def cuero(x0, y0, x1, y1):
    c = F[y0:y1, x0:x1].reshape(-1, 3); c = c[(c[:, 0] - c[:, 1] > 18) & (c.sum(1) > 60)]; l = c.sum(1); return np.median(c[(l < np.percentile(l, 60)) & (l > np.percentile(l, 8))], 0)
C_CIN = (cuero(112, 200, 155, 222) + cuero(175, 190, 200, 214) + cuero(405, 198, 450, 222)) / 3; C_BAN = cuero(125, 105, 185, 175); C_PAS = cuero(195, 192, 204, 208); C_PIS = cuero(65, 165, 115, 250)
C_CIN = C_CIN * .45 + C_BAN * .6   # el cinto está quemado por el flash: se lo acerca a la bandolera del mismo juego
# --- manchas: espectro del cinto grande, fase al azar, repetible a lo largo
G = ab(R + 'skins_fuente/chaqueta_arg.jpg').mean(2)
def mancha(al, an):
    s = np.zeros((al, an))
    for x0, y0, x1, y1 in ((835, 262, 965, 306), (75, 706, 200, 742), (410, 706, 515, 742)):
        q = G[y0:y1, x0:x1]; q = q - nd.gaussian_filter(q, 14); q = q * np.outer(np.hanning(q.shape[0]), np.hanning(q.shape[1])); m = np.abs(np.fft.fft2(q)); fy, fx = np.fft.fftfreq(al)[:, None] * 2.4, np.fft.fftfreq(an)[None] * 2.1   # la foto tiene 1 px por mm; la hoja 2
        d = nd.map_coordinates(np.fft.fftshift(m), [(fy + .5) * q.shape[0] + 0 * fx, (fx + .5) * q.shape[1] + 0 * fy], order=1, mode='constant'); s += d
    r = np.fft.ifft2(s * np.exp(2j * np.pi * az.random((al, an)))).real; return r / r.std()
def bajo(al, an, sy, sx): r = nd.gaussian_filter(az.standard_normal((al, an)), (sy, sx), mode='wrap'); return r / r.std()
# --- poro: distancia al borde entre celdas
def poro(al, an, paso):
    n = int(al * an / paso ** 2); p = az.random((n, 2)) * (al, an); P = np.concatenate([p + (i * al, j * an) for i in (-1, 0, 1) for j in (-1, 0, 1)]); P = P[(P[:, 0] > -20) & (P[:, 0] < al + 20) & (P[:, 1] > -20) & (P[:, 1] < an + 20)]
    y, x = np.mgrid[0:al, 0:an]; d = cKDTree(P).query(np.stack([y.ravel(), x.ravel()], 1) * 1., k=2)[0]; return sm(0, 1.1, (d[:, 1] - d[:, 0]).reshape(al, an))
MAN, BAJ, POR = gau(mancha(H, W), 1.5), bajo(H, W, 14, 60), poro(H, W, 2.6)
MAN = MAN / MAN.std()
# rayas sueltas y grietas finas de uso
im = Image.new('L', (W * 2, H * 2), 0); d = ImageDraw.Draw(im)
for _ in range(330):
    x, y, a, l = az.random() * W * 2, az.random() * H * 2, az.normal(0, .5) + (np.pi / 2 if az.random() < .35 else 0), az.exponential(26) + 6; p = [(x, y)]
    for k in range(5): a += az.normal(0, .18); x += np.cos(a) * l / 5; y += np.sin(a) * l / 5; p.append((x, y))
    d.line(p, fill=int(az.integers(70, 230)), width=1)
RAY = np.asarray(im.resize((W, H), Image.BOX)) / 255.
C = np.zeros((H, W, 3)); Z = np.zeros((H, W)); B = np.zeros((H, W))   # color, altura (px) y brillo
def pana(y0, y1, x0, x1, col, bordes=1, cos=9, gas=1.):
    """un paño de cuero: base, manchas, poro, rayas, canto bruñido y gastado, y costura a `cos` px del borde"""
    s = np.s_[y0:y1, x0:x1]; al = y1 - y0; y = np.arange(al)[:, None] + .5; b = np.minimum(y, al - y) if bordes else np.full((al, 1), 99.); man, baj = MAN[s], BAJ[s]
    l = 1 + .062 * man + .075 * baj + .07 * (POR[s] - .75) * 2; l = np.clip(l, .5, 1.6); des = np.clip(.42 + .28 * baj + .2 * man, 0, 1) ** 2 * .24 * gas   # gastado: claro y rosado, como el reflejo del cinto de la foto
    c = col[None, None] * l[..., None]; c = c + (np.array([152, 106, 80.]) - c) * des[..., None]; r = RAY[s] * gas; c = c + (np.array([168, 118, 88.]) - c) * (r * .45)[..., None]
    z = POR[s] * .6 + man * .1 - r * .5; g = .42 + .1 * baj - .14 * (1 - POR[s]) + .22 * des
    if bordes:
        ru = np.clip(1.5 + 1.2 * bajo(1, x1 - x0, 0, 5) + .6 * man, 0, 5); can = 1 - sm(1.2, 4, b + 0 * man); c = c * (1 - .52 * can)[..., None]; fil = np.exp(-((b - 4.6) / 1.3) ** 2) * np.clip(.35 + .35 * ru / 2, 0, 1) * gas; c = c + (np.array([172, 122, 86.]) - c) * (fil * .55)[..., None]; z = z - 3.2 * (1 - sm(0, 6, b)); g = g + .1 * fil
        if cos: costura(c, z, g, b, x1 - x0, cos)
    C[s] = c; Z[s] = z; B[s] = np.clip(g, .08, .72)
def costura(c, z, g, b, an, cos):
    x = np.arange(an)[None] + .5; f = np.exp(-((b - cos) / 1.7) ** 2); p = 8.; n = max(1, round(an / p)); u = (x * n / an) % 1; hi = np.exp(-((b - cos) / 1.05) ** 2) * sm(.1, .24, u) * sm(.98, .84, u)
    c *= (1 - .5 * f)[..., None]; c += (np.array([168, 130, 92.]) - c) * (hi * .85)[..., None]; z += -1.3 * f + 1.5 * hi; g += -.12 * hi
def cosido(y0, x0, d, m):   # costura por una curva cualquiera: d = distancia con signo a la curva (px), m = avance (px)
    s = np.s_[y0:y0 + d.shape[0], x0:x0 + d.shape[1]]; f = np.exp(-(d / 1.7) ** 2); u = (m / 8) % 1; hi = np.exp(-(d / 1.05) ** 2) * sm(.1, .24, u) * sm(.98, .84, u); C[s] *= (1 - .5 * f)[..., None]; C[s] += (np.array([168, 130, 92.]) - C[s]) * (hi * .85)[..., None]; Z[s] += -1.3 * f + 1.5 * hi
def agujero(cy, cx, r, ojal=0):
    y, x = np.mgrid[0:H, 0:W]; q = np.hypot(y + .5 - cy, x + .5 - cx); k = 1 - sm(r - .8, r + .5, q); C[:] = C * (1 - .85 * k)[..., None]; Z[:] = Z - 3.5 * k; B[:] = B * (1 - k)
    if ojal: o = sm(r - .3, r + .6, q) * (1 - sm(r + 2.2, r + 3.2, q)); C[:] = C + (BRO * (1.05 - .25 * (y + .5 - cy) / (r + 3))[..., None] - C) * o[..., None]; Z[:] = Z + 2 * o; B[:] = B * (1 - o) + .9 * o
    else: o = np.exp(-((q - r - 1.6) / 1.4) ** 2); C[:] = C * (1 - .22 * o)[..., None]; Z[:] = Z - .7 * o
BRO = np.array([166, 131, 74.])
pana(0, 128, 0, W, C_CIN * .97)                                                              # cinto
pana(128, 256, 0, 536, C_CIN * 1.02)                                                         # lengüeta: agujeros cada 24 mm y costura en punta
for x in range(94, 380, 57): agujero(192, x, 4.2)
y, x = np.mgrid[0:128, 0:200] + .5; v = np.abs(y - 64); cur = 178 - (v / 55) ** 2 * 120; dd = (x - cur) * .62; dd[(v > 55)] = 99; cosido(128, 330, dd, v * 1.5)
pana(256, 352, 0, W, C_BAN * .98, cos=8); pana(352, 448, 0, 280, C_BAN * 1.03, cos=8)          # correa angosta y su lengüeta
for x in range(36, 200, 34): agujero(400, x, 3.6, 1)
# hebilla pintada (de lejos) sobre un pedazo de cinto y otro de correa
def pintada(y0, x0, al, an, hw, hh, g, col):
    pana(y0, y0 + al, x0, x0 + an, col); y, x = np.mgrid[0:al, 0:an] + .5; q = np.maximum(np.abs(x - an / 2) - hw, np.abs(y - al / 2) - hh); som = 1 - sm(0, 9, np.abs(q + g / 2)); k = sm(-g - .8, -g + .6, q) * (1 - sm(-.6, .8, q)); pu = (np.abs(y - al / 2) < g * .42) & (x < an / 2) & (x > an / 2 - hw + 2); k = np.maximum(k, pu)
    s = np.s_[y0:y0 + al, x0:x0 + an]; C[s] *= (1 - .5 * som)[..., None]; l = 1.0 + .16 * MAN[s] * .5 + .3 * np.where(q > -g / 2, -1, 1) * np.sign(y - al / 2) * .5; C[s] += (BRO * l[..., None] - C[s]) * k[..., None]; B[s] = B[s] * (1 - k) + .88 * k; Z[s] += 3 * k
pintada(128, 560, 128, 200, 64, 61, 11, C_CIN); pintada(352, 304, 96, 160, 50, 44, 9, C_BAN)
pana(128, 256, 800, 912, C_PAS * .92, cos=0); pana(352, 448, 496, 560, C_PAS * .9, cos=0)
# bronce: tono parejo con pátina en lo hondo y rayitas de lustrado
s = np.s_[128:256, 944:1136]; l = 1 + .07 * MAN[s] + .1 * BAJ[s] + .1 * bajo(128, 192, .7, 12); C[s] = BRO * l[..., None]; pt = np.clip(.4 * BAJ[s] + .35 * MAN[s] - .25, 0, 1); C[s] += (np.array([88, 78, 48.]) - C[s]) * (pt * .55)[..., None]; Z[s] = .35 * bajo(128, 192, .8, 9); B[s] = .9 - .06 * pt
C[128:256, 1168:1264] = 255; B[128:256, 1168:1264] = .15
s = np.s_[128:256, 1296:1392]; C[s] = C_CIN * .42 * (1 + .14 * MAN[s] + .1 * BAJ[s])[..., None]; Z[s] = MAN[s] * .4; B[s] = .3   # canto teñido
# cinta de lona tejida en espiga
y, x = np.mgrid[0:64, 0:W]; e = np.where((y // 8) % 2, 1, -1); u = ((x + e * y) / 4.) % 1; t = np.sin(np.pi * u) ** 2; s = np.s_[448:512, 0:W]; b = np.minimum(y, 63 - y) + .5; l = .86 + .2 * t + .06 * MAN[s] + .07 * BAJ[s]; C[s] = np.array([129, 118, 83.]) * (l * (1 - .3 * (1 - sm(0, 3, b))))[..., None]; Z[s] = t * 1.1 - 2 * (1 - sm(0, 4, b)); B[s] = .08
# relieve
gx = (np.roll(Z, -1, 1) - np.roll(Z, 1, 1)) / 2; gy = np.gradient(Z, axis=0); k = .55; N = np.stack([-gx * k, gy * k, np.ones_like(Z)], 2); N /= np.linalg.norm(N, axis=2, keepdims=True); T = np.dstack([N[..., 0] * .5 + .5, N[..., 1] * .5 + .5, B]) * 255
os.makedirs(SAL, exist_ok=True); f = lambda a: Image.fromarray(np.clip(a + .5, 0, 255).astype(np.uint8))
f(C).save(SAL + '/t325.jpg', quality=90, subsampling=0, optimize=True); f(T).save(SAL + '/t326.jpg', quality=88, subsampling=0, optimize=True)
print('cinto %s · correa %s · pasador %s · pistolera %s' % tuple(tuple(int(v) for v in q) for q in (C_CIN, C_BAN, C_PAS, C_PIS)), [os.path.getsize(SAL + '/t%d.jpg' % i) for i in (325, 326)])
