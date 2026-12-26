#!/usr/bin/env python3
"""Skin del cabo argentino. Toma la lámina pintada (1254 px, desplegado del oficial, cabeza abajo a la izquierda) y la lleva a la plantilla real:
   la gorra viene dibujada de frente y el modelo la usa en tiras (copa, cinta, visera y tapa); los ojos se bajan hasta los párpados del modelo.
   python3 tools/skin_cabo.py LAMINA SALIDA.jpg"""
import sys, numpy as np
from PIL import Image, ImageFilter
N = 2048; K = 1254 / N
im = Image.open(sys.argv[1]).convert('RGB').resize((N, N), Image.LANCZOS); A = np.asarray(im, np.float32); R = A.copy()
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
def toma(X, Y):
    X = np.clip(X, 0, N - 1.01); Y = np.clip(Y, 0, N - 1.01); i = X.astype(int); j = Y.astype(int); a = (X - i)[..., None]; b = (Y - j)[..., None]
    return (A[j, i] * (1 - a) + A[j, i + 1] * a) * (1 - b) + (A[j + 1, i] * (1 - a) + A[j + 1, i + 1] * a) * b
def curva(x, P):
    """interpolación cúbica monótona"""
    P = np.array(P, float); X, Y = P.T; h = np.diff(X); d = np.diff(Y) / h; m = np.r_[d[0], np.where(d[1:] * d[:-1] > 0, 2 * d[1:] * d[:-1] / (d[1:] + d[:-1] + 1e-9), 0), d[-1]]
    x = np.clip(x, X[0], X[-1]); i = np.clip(np.searchsorted(X, x) - 1, 0, len(h) - 1); t = (x - X[i]) / h[i]
    return Y[i] * (2 * t**3 - 3 * t**2 + 1) + h[i] * m[i] * (t**3 - 2 * t**2 + t) + Y[i + 1] * (3 * t**2 - 2 * t**3) + h[i] * m[i + 1] * (t**3 - t**2)
suave = lambda m, r: np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), np.float32)[..., None] / 255
def pone(C, m): global R; R = R * (1 - m) + C * m
# ---- cara: ojos, nariz y boca sobre los del modelo
FY = [(1478, 1466), (1622, 1587), (1716, 1682), (1750, 1715), (1827, 1806), (1883, 1866), (1970, 1972), (2047, 2047)]
FX = [(0, 0), (195, 195), (262, 250), (356, 357), (414, 424), (473, 492), (572, 590), (640, 640), (850, 850)]
y0 = np.arange(1478, N); x0 = np.arange(0, 851); X, Y = np.meshgrid(curva(x0, FX), curva(y0, FY)); p = R.copy(); p[1478:, :851] = toma(X, Y)
m = np.zeros((N, N), np.float32); m[1478:, :838] = 1; pone(p, m[..., None])
# ---- gorra. Coordenadas de la lámina original (1254) para el dibujo; de 2048 para la plantilla
fondo = np.median(A[1390:1470, 20:60].reshape(-1, 3), 0); z = np.zeros((N, N), np.float32); z[1016:1478, :1030] = 1; z[1470:1600, 842:1046] = 1; pone(np.broadcast_to(fondo, A.shape), z[..., None])
c = lambda x, y: (x / 1.588 / K, ((y - 555) / 1.588 + 620) / K)      # del recorte medido a 2048
def lam(x, y): return toma(*c(x, y))
CX, A0, A1 = 508., 8., 1016.; u = np.clip((xx - CX) / 504, -1, 1); au = np.abs(u)
ARR = [(12, 694), (100, 660), (200, 627), (300, 604), (400, 587), (500, 579), (600, 587), (700, 604), (800, 630), (900, 660), (988, 694)]
ABA = [(12, 712), (130, 783), (250, 766), (500, 758), (750, 766), (865, 783), (988, 712)]
def ladoX(a, b): return np.where(u < 0, b - au * (b - a), 1000 - b + au * (b - a))            # a los costados del escudo, que se vuelve a poner aparte
sx = ladoX(16, 404); mez = np.clip((xx - CX) / 60 + .5, 0, 1)[..., None]
def cruza(f, a, b): return f(b - np.clip((CX - xx) / 504, -.1, 1) * (b - a)) * (1 - mez) + f(1000 - b + np.clip((xx - CX) / 504, -.1, 1) * (b - a)) * mez
top = curva(xx, [(8, 1170), (120, 1150), (250, 1118), (380, 1082), (508, 1061), (640, 1082), (770, 1118), (900, 1150), (1016, 1170)]); COS = 1178
v = np.clip((yy - top) / (COS - top), .03, .98)
pone(cruza(lambda s: lam(s, curva(s, ARR) * (1 - v) + curva(s, ABA) * v), 16, 404), suave((yy > top - 14) & (yy < COS + 1) & (xx < 1030), 1))
w = np.clip((yy - COS) / 92, 0, 1); pone(cruza(lambda s: lam(s, 790 + 28 * w), 158, 404), suave((yy >= COS) & (yy < 1284) & (xx < 1030), .8))
som = 1 - .38 * np.exp(-((yy - COS - 3) / 5) ** 2); m = z * ((yy > top - 14) & (yy < 1284)); R *= 1 - (m * (1 - som))[..., None]
# visera
t = (xx - 509) / 170; at = np.clip(np.abs(t), 0, 1); bd = 1262 + 76 * np.sqrt(1 - at ** 2.2); bs = 888 + 104 * np.sqrt(1 - at ** 2.6); vv = np.clip((yy - 1256) / (bd - 1256 + 1e-3), 0, .985)
pone(lam(505 + t * 372, 888 + (bs - 888) * vv), suave((np.abs(t) < 1) & (yy > 1256) & (yy < bd + 3), 1))
# cordón dorado con sus nudos
gx, gy = 496 + (xx - 509) * (392 / 176), 854 + (yy - 1256) * (28 / 16); q = lam(gx, gy); oro = np.clip(((q[..., 0] - q[..., 2]) - 26) / 22, 0, 1); dentro = (np.abs(gx - 496) < 372) & (np.abs(gy - 854) < 25)
pone(q, suave(((np.abs(gx - 496) < 396) & (np.abs(gy - 854) < 32)) * np.maximum(oro, dentro), .6))
# escudo y escarapela
e = .66 * 1.028; ex, ey = 512 + (xx - 509) / e, 751 + (yy - 1178) / e; q = lam(ex, ey); l = q.max(-1); o = np.clip((q[..., 0] - q[..., 2] - 24) / 20, 0, 1) * np.clip((l - 50) / 30, 0, 1); el = ((ex - 512) / 99) ** 2 + ((ey - 751) / 97) ** 2 < 1; nuc = ((ex - 512) / 52) ** 2 + ((ey - 752) / 56) ** 2 < 1
mm = suave(np.maximum(o, nuc) * el, .7); R *= 1 - .45 * np.roll(suave(mm[..., 0], 3), 3, 0) * (1 - mm); pone(q, mm)
r = 22.; k_ = 35 / r; q = lam(511 + (xx - 509) * k_, 626.5 + (yy - 1098) * k_); pone(q, suave(np.hypot(xx - 509, yy - 1098) < r, .8))
# tapa: la trama del disco pintado con el paño de la copa
d = lam(923 + np.clip((xx - 871) / 155, -1, 1) * 72, 999 + np.clip((yy - 1405) / 134, -1, 1) * 72); pa = np.median(R[1120:1170, 300:420].reshape(-1, 3), 0); md = np.median(d[1340:1470, 800:940].reshape(-1, 3), 0); d = d * (pa / md); d *= (1.08 - .3 * np.clip(np.hypot((xx - 871) / 146, (yy - 1405) / 125), 0, 1) ** 3)[..., None]
pone(d, suave((np.hypot((xx - 871) / 158, (yy - 1405) / 136) < 1) & (yy < 1533), 1))
# la jineta viene pintada en la espalda: pasa a la manga, y en la espalda queda el paño de al lado
from PIL import ImageDraw
P = np.array([(1918, 171), (1957, 183), (2005, 271), (1948, 302), (1900, 206)], float); c0 = P.mean(0); mk = Image.new('L', (N, N)); ImageDraw.Draw(mk).polygon([tuple(c0 + (q - c0) * 1.06) for q in P], fill=255)
im = Image.fromarray(np.clip(R, 0, 255).astype('uint8')).convert('RGBA'); im.putalpha(mk.filter(ImageFilter.GaussianBlur(1))); r = im.crop([int(v) for v in (c0[0] - 120, c0[1] - 120, c0[0] + 120, c0[1] + 120)]).rotate(-28.6, resample=Image.BICUBIC).resize((250, 250), Image.LANCZOS)
b = suave(np.asarray(mk.filter(ImageFilter.MaxFilter(23)), np.float32) / 255, 5); pone(R[:, np.clip(2 * 1553 - np.arange(N), 0, N - 1)], b)
O = Image.fromarray(np.clip(R, 0, 255).astype('uint8')).convert('RGBA'); O.alpha_composite(r, (1822 - 125, 1255 - 125)); R = np.asarray(O.convert('RGB'), np.float32)
Image.fromarray(np.clip(R + .5, 0, 255).astype('uint8')).transpose(Image.ROTATE_180).save(sys.argv[2], quality=95, subsampling=0)
