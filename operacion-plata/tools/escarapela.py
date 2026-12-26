"""Pinta la escarapela argentina en el casco de las pieles de soldado, sólo del lado derecho.
El casco tiene su franja propia en la textura, sin espejo: u .865, v .588 es el costado derecho, a la altura de la sien.
Parte siempre de la versión guardada en git, así se puede repetir sin acumular capas:
    git show REV:operacion-plata/modelos/skin_arg_1.jpg > DIR/skin_arg_1.jpg ; python3 tools/escarapela.py DIR"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
SAL = Path(__file__).resolve().parent.parent / 'modelos'
U, V, D = .865, .588, .048                 # centro en la textura; diámetro en metros
PU, PV = .65, .73                          # vueltas de textura por metro, a lo ancho y a lo alto
CELESTE, BLANCO, BORDE = (104, 158, 204), (222, 220, 210), (58, 78, 96)
for n in ('skin_arg_1', 'skin_arg_2'):
    im = Image.open(Path(sys.argv[1]) / (n + '.jpg')).convert('RGB'); W, H = im.size; k = 8
    cx, cy, rx, ry = U * W, (1 - V) * H, D / 2 * PU * W, D / 2 * PV * H
    x0, y0, x1, y1 = int(cx - rx - 4), int(cy - ry - 4), int(cx + rx + 5), int(cy + ry + 5)
    yy, xx = np.mgrid[0:(y1 - y0) * k, 0:(x1 - x0) * k]; r = np.hypot(((xx + .5) / k + x0 - cx) / rx, ((yy + .5) / k + y0 - cy) / ry)
    c = np.zeros(r.shape + (4,)); c[r < 1] = (*BORDE, 255); c[r < .95] = (*CELESTE, 255); c[r < .66] = (*BLANCO, 255); c[r < .33] = (*CELESTE, 255)
    c[..., :3] *= c[..., 3:] / 255; c = c.reshape(y1 - y0, k, x1 - x0, k, 4).mean((1, 3)); a = c[..., 3:] / 255
    z = np.asarray(im.crop((x0, y0, x1, y1))).astype(float); luz = z.mean(2, keepdims=True); luz = np.clip(1 + (luz - luz.mean()) / luz.mean() * .7, .7, 1.25)   # el desgaste del casco sigue por encima de la pintura
    im.paste(Image.fromarray(np.clip(z * (1 - a) + c[..., :3] * luz, 0, 255).astype('uint8')), (x0, y0)); im.save(SAL / (n + '.jpg'), quality=97, subsampling=0); print(n, (W, H), 'centro', round(cx), round(cy), 'radio', round(rx), round(ry))
