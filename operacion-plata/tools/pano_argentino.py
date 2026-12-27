#!/usr/bin/env python3
"""Pasa el paño de las láminas argentinas al marrón oliva de la chaqueta de recursos/infanteria/chaqueta_correaje.jpg (tono medido sobre pecho, mangas y falda).
   No toca caras, manos, botas, cascos, cinto pintado ni insignias. Parte siempre de las láminas originales:  python3 tools/pano_argentino.py [commit de origen = 7685ec1]"""
import sys, os, io, subprocess, numpy as np
from PIL import Image
from scipy import ndimage as nd
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); REV = sys.argv[1] if len(sys.argv) > 1 else '7685ec1'
g = np.asarray(Image.open(A + '/recursos/infanteria/chaqueta_correaje.jpg').convert('RGB')).astype(float) / 255
z = lambda x0, y0, x1, y1: np.median(g[y0:y1, x0:x1].reshape(-1, 3), 0)
TONO = (z(45, 110, 75, 170) + z(180, 130, 215, 180)) / 2; TONO *= np.array([1, 1.01, .97]) * 1.13   # matiz de manga y pecho (la falda quedó lavada por el flash), con la claridad media de la chaqueta
SM = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); LU = np.array([.3, .59, .11])
for n in ('1', '2', '3', '4', '5', '6', 'cabo', 'cabo2', 'of'):
    f = 'modelos/skin_arg_%s.jpg' % n; im = np.asarray(Image.open(io.BytesIO(subprocess.check_output(['git', 'show', REV + ':./' + f], cwd=A))).convert('RGB')).astype(np.float32) / 255; W = len(im); E = W / 1024; o = im.copy(); yy, xx = np.mgrid[:W, :W] / E
    Z = [(0, 98, 503, 507), (0, 507, 487, 1024), (487, 692, 1024, 1024)]
    for x0, y0, x1, y1 in Z:
        s = np.s_[int(y0 * E):int(y1 * E), int(x0 * E):int(x1 * E)]; p = im[s]; L = p @ LU; c = np.stack([p[..., 0] - p[..., 1], p[..., 2] - p[..., 1]], -1) / (L[..., None] + .06); m0 = np.median(c[L > .12], 0) if (L > .12).any() else np.median(c.reshape(-1, 2), 0)
        d = np.sqrt(((c - m0) ** 2).sum(-1)) * SM(.03, .16, L); d = nd.gaussian_filter(d, 1.2 * E); d = np.maximum(d, .5 * SM(.62, .95, nd.gaussian_filter((p[..., 0] - p[..., 2]) / (L + .06), .8 * E) - (m0[0] - m0[1])) * SM(.12, .25, L)); w = 1 - SM(.16, .34, d); w = nd.gaussian_filter(w, .8 * E)   # insignias, botones y cuero quedan afuera
        l = np.log(L + .06); b = nd.gaussian_filter(l, 16 * E); t = np.exp(np.tanh((l - b) * 1.1) * .5 + np.clip(b - np.median(l), -.55, .5) * .3); q = np.clip(TONO * t[..., None], 0, 1); o[s] = p * (1 - w[..., None]) + q * w[..., None]
    if n in ('cabo', 'cabo2', 'of'):   # gorra: el paño toma el tono; visera, cordón, escudo, escarapela y vivos quedan como estaban
        k = W / 2048; s = np.s_[int(500 * k):int(1010 * k), int(1006 * k):W]; p = im[s]; h, a = p.shape[:2]; y, x = np.mgrid[:h, :a] / k; L = p @ LU
        disco = (x - 170) ** 2 + (y - 145) ** 2 < 164 ** 2; pa = disco | (y > 262); cx = 533; vis = (((x - cx) / 176) ** 2 + ((y - 282) / 78) ** 2 < 1) & (y < 284) | (abs(x - cx) < 178) & (y > 270) & (y < 308)
        sat = p.max(-1) - p.min(-1); ins = nd.binary_dilation(((sat > .16) | (L > .5)) & (abs(x - cx) < 75) & (y > 295), iterations=int(3 * k)); ins = nd.binary_closing(ins, iterations=int(8 * k)); ins |= ((x - 170) ** 2 + (y - 145) ** 2 < 34 ** 2) if n == 'cabo2' else False
        viv = (L - nd.gaussian_filter(L, 9 * k) > .07) & (y > 262) & (n == 'of'); q, m = nd.label(viv, np.ones((3, 3))); viv = np.isin(q, 1 + np.flatnonzero(nd.sum(viv, q, range(1, m + 1)) > 500 * k * k)) if m else viv; viv = nd.binary_dilation(viv, iterations=2)
        w = nd.gaussian_filter((pa & ~vis & ~ins & ~viv).astype(np.float32), .9 * k)[..., None]; l = np.log(L + .05); b = nd.gaussian_filter(l, 12 * k); t = np.exp(np.tanh((l - b) * 1.1) * .4) * np.where((y > 262) & (y < 368), .84, 1.); o[s] = o[s] * (1 - w) + np.clip(TONO * t[..., None], 0, 1) * w
    Image.fromarray((np.clip(o, 0, 1) * 255 + .5).astype(np.uint8)).save(A + '/' + f, quality=93); print(n, W, os.path.getsize(A + '/' + f) // 1024, 'KB')
print('tono', (TONO * 255).round())
