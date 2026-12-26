#!/usr/bin/env python3
"""Skins uruguayas: toma las dos láminas pintadas (1254 px, sobre la plantilla del sanitario) y arma soldado 1, soldado 2 y sanitario a 2048.
   python3 tools/skins_uruguay.py LAMINA_1 LAMINA_2   El brazalete vino pintado como cinturón: en los soldados pasa a tela (la de la otra manga, espejada)."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
M = __file__.rsplit('/tools/', 1)[0] + '/modelos/' if '/tools/' in __file__ else 'modelos/'
arr = lambda i: np.asarray(i, np.float32)
def masc(P, r): m = Image.new('L', (1254, 1254)); ImageDraw.Draw(m).polygon(P, fill=255); return arr(m.filter(ImageFilter.GaussianBlur(r)))[..., None] / 255
def tela(a):
    """manga sin cinturón"""
    e = np.zeros_like(a); x = np.clip(903 - np.arange(1254), 0, 1253); e = a[:, x]
    m = masc([(622, 868), (600, 952), (690, 985), (715, 1006), (828, 1010), (900, 1010), (896, 906), (760, 880)], 5)
    # iguala el tono de las dos mangas alrededor del parche
    z = np.zeros((1254, 1254), bool); z[840:868, 680:860] = 1; z[1015:1050, 680:860] = 1
    return a * (1 - m) + np.clip(e * (a[z].mean(0) / e[z].mean(0)), 0, 255) * m
def sale(a, n): Image.fromarray(np.clip(a + .5, 0, 255).astype('uint8')).resize((2048, 2048), Image.LANCZOS).save(M + n + '.jpg', quality=95, subsampling=0); print(n)
A, B = [arr(Image.open(f).convert('RGB').resize((1254, 1254), Image.LANCZOS)) for f in sys.argv[1:3]]
a, b = tela(A), tela(B); sale(a, 'skin_uru_1'); sale(b, 'skin_uru_2')
# sanitario: la primera lámina con el brazalete blanco y la cruz, sobre la trama de la tela
l = a @ np.array([.3, .59, .11], np.float32); l = l / arr(Image.fromarray(l.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(40))); ban = [(637, 884), (614, 942), (895, 992), (882, 926)]
m = masc(ban, 1.2); bl = np.clip(l[..., None] ** .8 * np.array([186, 180, 164], np.float32), 0, 255); s = a * (1 - m) + bl * m
u = np.array([.985, .17]); v = np.array([-.17, .985]); c = np.array([770., 942.]); q = lambda w, h: [tuple(c + u * x + v * y) for x, y in ((-w, -h), (w, -h), (w, h), (-w, h))]
k = np.maximum(masc(q(21, 7), 1), masc(q(7, 21), 1)); s = s * (1 - k) + np.clip(l[..., None] * np.array([128, 26, 24], np.float32), 0, 255) * k; sale(s, 'skin_uru_med')
