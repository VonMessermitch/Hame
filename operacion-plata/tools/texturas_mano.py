#!/usr/bin/env python3
"""Texturas retocadas a mano por el autor -> modelos/tex_*.jpg, a 2048 y sin achicar.
   Fachadas: saca el manchado del revoque y las ménsulas que se salían de su cuadro. Adoquín y chapa: solo empalma los bordes.
   chapa_sana: la misma chapa sin los agujeros grandes, para interiores (repetidos cada metro se notan).
   Uso: python3 tools/texturas_mano.py fachada|adoquin|chapa|chapa_sana ENTRADA.jpg"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
n, f = sys.argv[1:3]; im = Image.open(f).convert('RGB'); assert im.size == (2048, 2048); a = np.array(im).astype(np.float32)
bl = lambda x, r: np.asarray(Image.fromarray(np.clip(x, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)
if n == 'fachada':
    K = 2048 / 1932; m = Image.new('L', im.size, 255); d = ImageDraw.Draw(m)
    # lo que no es revoque: x0, y0, x1, y1 medidos sobre la imagen a 1932
    for q in [(545, 90, 890, 412), (1050, 8, 1345, 483), (1449, 105, 1932, 412), (12, 552, 470, 966), (608, 540, 836, 966), (1065, 565, 1335, 908), (1480, 530, 1915, 900), (118, 1055, 352, 1382), (585, 1035, 852, 1400), (975, 1008, 1428, 1449), (1449, 1449, 1932, 1932), (110, 1552, 360, 1884), (590, 1512, 856, 1932), (1095, 1580, 1312, 1800), (0, 1442, 483, 1456), (0, 1564, 483, 1580), (0, 1685, 483, 1700), (0, 1806, 483, 1822), (966, 1604, 1449, 1620), (966, 1770, 1449, 1784)]: d.rectangle([int(v * K) for v in q], fill=0)
    M = np.asarray(m.filter(ImageFilter.GaussianBlur(5))).astype(np.float32)[..., None] / 255; M[np.asarray(m) == 0] = 0
    # ménsulas y sombra del balcón que caen en el cuadro de abajo: se tapan con revoque limpio del mismo cuadro
    y0, y1, x0, x1 = 512, int(568 * K), 1024, int(1400 * K); h = y1 - y0; sy = int(912 * K); p = a[sy:sy + h, x0:x1].copy(); w = np.clip(np.minimum(1, (np.arange(x1 - x0)[::-1]) / 40), 0, 1)[None, :, None]; a[y0:y1, x0:x1] = p * w + a[y0:y1, x0:x1] * (1 - w)
    yb = int(640 * K); xs = int(1088 * K); p = a[sy:sy + 60, x0:xs]; q = np.concatenate([p, p[::-1]])[:yb - y1]; w = np.minimum(1, np.minimum(np.arange(yb - y1)[::-1] / 20, 1))[:, None, None]; a[y1:yb, x0:xs] = q * w[:len(q)] + a[y1:yb, x0:xs] * (1 - w[:len(q)])
    # manchado: se quita la banda de 15 a 90 px y quedan grano fino, grietas e impactos
    md = np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).filter(ImageFilter.MedianFilter(9)).resize((2048, 2048), Image.BICUBIC)).astype(np.float32)
    W = bl(np.repeat(M * 255, 3, 2), 60) / 255; g = bl(md * M, 60) / np.maximum(W, .02); a = a + (g - md) * .8 * M
else:
    if n == 'chapa_sana':   # cada agujero se tapa con un pedazo sano de la misma chapa: centro, radio, de dónde
        for x, y, r, u, v in ((1497, 440, 175, 1500, 1320), (560, 1440, 215, 880, 1600), (1500, 1645, 165, 1180, 1760), (1360, 1005, 120, 640, 900), (545, 410, 75, 700, 330)):
            x, y, r, u, v = (int(q * 2048 / 1932) for q in (x, y, r, u, v)); Y, X = np.mgrid[-r:r, -r:r]; w = np.clip((1 - np.hypot(X, Y) / r) / .35, 0, 1)[..., None]; w = w * w * (3 - 2 * w); p = np.asarray(im).astype(np.float32)[v - r:v + r, u - r:u + r]; d = a[y - r:y + r, x - r:x + r]; a[y - r:y + r, x - r:x + r] = p * w + d * (1 - w)
    # empalme: la diferencia entre bordes opuestos se reparte en una franja angosta (solo tono, no detalle)
    for e in (0, 1):
        a = np.swapaxes(a, 0, 1) if e else a; L = 48; A = a[:, :4].mean(1); B = a[:, -4:].mean(1); k = np.ones(31) / 31
        D = np.stack([np.convolve(np.pad((B - A)[:, c], 15, 'wrap'), k, 'valid') for c in range(3)], 1)[:, None]; r = (.5 * (1 - np.arange(L) / L) ** 2)[None, :, None]
        a[:, :L] += D * r; a[:, -L:] -= D * r[:, ::-1]; a = np.swapaxes(a, 0, 1) if e else a
s = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'modelos', 'tex_%s.jpg' % n); Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8)).save(s, quality=94, subsampling=0); print(s, os.path.getsize(s) // 1024, 'KB', 'media', a.mean((0, 1)).round())
