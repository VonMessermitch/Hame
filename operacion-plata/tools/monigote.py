"""Láminas de control: dibuja con palitos los giros ya convertidos (los mismos que recibe el juego), sobre un cuerpo de medidas propias."""
import numpy as np
from PIL import Image, ImageDraw
from scipy.spatial.transform import Rotation as R
PA = [-1, 0, 1, 2, 3, 0, 5, 6, 7, 0, 9, 10, 11, 2, 13, 14, 2, 16, 17]
OF = np.array([[0,0,0],[0,.12,0],[0,.22,0],[0,.28,0],[0,.1,0],[.11,0,0],[0,-.5,0],[0,-.5,0],[0,-.07,.15],[-.11,0,0],[0,-.5,0],[0,-.5,0],[0,-.07,.15],[.05,.2,0],[.14,0,0],[.33,0,0],[-.05,.2,0],[-.14,0,0],[-.33,0,0]])
PT = [(4, [0, .22, 0]), (8, [0, 0, .07]), (12, [0, 0, .07]), (15, [.3, 0, 0]), (18, [-.3, 0, 0]), (4, [0, .12, .14])]
def cuerpo(q, h):  # q [19,4], h cadera en piernas → puntos y tramos
    G = R.from_quat(q); P = [np.array(h, float)]
    for i in range(1, 19): P.append(P[PA[i]] + G[PA[i]].apply(OF[i]))
    L = [(PA[i], i) for i in range(1, 19)]
    for k, (i, o) in enumerate(PT): P.append(P[i] + G[i].apply(o)); L.append((i, 19 + k))
    return np.array(P), L
def color(i): return (210, 60, 40) if i in (5, 6, 7, 8, 20, 13, 14, 15, 22) else (40, 80, 200) if i in (9, 10, 11, 12, 21, 16, 17, 18, 23) else (30, 30, 30)
def dibuja(d, q, h, x, y, e, giro=.7):
    P, L = cuerpo(q, h); c, s = np.cos(giro), np.sin(giro); X = x + e * (P[:, 0] * c + P[:, 2] * s); prof = -P[:, 0] * s + P[:, 2] * c; Y = y - e * (P[:, 1] - prof * .15)
    for a, b in L: d.line([X[a], Y[a], X[b], Y[b]], fill=color(b), width=2 if e > 22 else 1)
def lamina(cuadros, f, col=30, ancho=46, alto=62, e=24, giro=.7):  # cuadros: [(q,h,etiqueta)]
    fi = (len(cuadros) + col - 1) // col; im = Image.new('RGB', (col * ancho, fi * alto), 'white'); d = ImageDraw.Draw(im)
    for i, (q, h, t) in enumerate(cuadros):
        x, y = i % col * ancho, i // col * alto; d.line([x, y + alto - 8, x + ancho, y + alto - 8], fill=(200, 200, 200)); dibuja(d, q, h, x + ancho / 2, y + alto - 8, e, giro)
        if t: d.text((x + 1, y), t, fill=(0, 120, 0))
    im.save(f)
