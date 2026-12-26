# -*- coding: utf-8 -*-
"""Láminas de Colonia del Sacramento, 1938: siete frentes, teja, empedrado y mampostería. Se dibujan por código (relieve + color + luz) y salen a modelos/tex_col_*.jpg, 1024×1024.
Uso: python3 tools/texturas_colonia.py [nombre…]. Si después se retoca una a mano, se guarda con el mismo nombre y el mismo encuadre y el juego toma la nueva: no volver a correr esto encima.
Criterio (HISTORICAL_AUDIT.md): casco portugués de piedra encalada, vanos chicos con dintel y postigos; avenida con frentes italianizantes, persianas y cortinas de chapa. Son tipos, no casas reales."""
import sys, os
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont
N = 1024; A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); Y, X = np.mgrid[0:N, 0:N].astype(np.float32)
def ruido(s, esc, ax=1, ay=1):
    """ruido que empalma en los cuatro lados; esc: tamaño de la mancha en píxeles"""
    g = np.random.default_rng(s).normal(size=(N, N)); f = np.fft.fft2(g); fy, fx = np.fft.fftfreq(N)[:, None] * ay, np.fft.fftfreq(N)[None] * ax; r = np.hypot(fx, fy) * esc
    o = np.fft.ifft2(f * np.exp(-r * r * 2)).real; return ((o - o.mean()) / o.std()).astype(np.float32)
def fbm(s, esc, n=5, **k): return sum(ruido(s + i, esc / 2 ** i, **k) * .55 ** i for i in range(n)) / 1.8
def suave(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def rgb(*c): return np.array(c, np.float32) / 255
class Lam:
    def __init__(L, s): L.s = s; L.h = np.zeros((N, N), np.float32); L.c = np.ones((N, N, 3), np.float32); L.sm = np.ones((N, N), np.float32)
    def pinta(L, m, col, k=1.): m = (m * k)[..., None]; L.c = L.c * (1 - m) + np.asarray(col, np.float32) * m
    def mult(L, v): L.c *= v[..., None]
    def rec(L, x0, y0, x1, y1, d=1.): return np.clip(np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y)) / d + .5, 0, 1)
    def bisel(L, x0, y0, x1, y1, w): return np.clip(np.minimum(np.minimum(X - x0, x1 - X), np.minimum(Y - y0, y1 - Y)) / w, 0, 1)
    def sombra(L, x0, y0, x1, y1, w, k=.55):
        """sombra que arroja algo que sobresale, hacia abajo y a la derecha"""
        m = nd.gaussian_filter(L.rec(x0, y0, x1, y1), w * .35); m = nd.shift(m, (w, w * .55), order=1); L.sm *= 1 - k * m
    def sale(L, n, fz=1.):
        gy, gx = np.gradient(L.h); nz = 1 / np.sqrt(1 + (gx * fz) ** 2 + (gy * fz) ** 2); d = np.clip((.48 * gx * fz + .72 * gy * fz + 1) * nz, .25, 1.6); ao = np.clip(1 - np.clip(nd.gaussian_filter(L.h, 9) - L.h, 0, 40) * .035, .35, 1) * np.clip(1 - np.clip(nd.gaussian_filter(L.h, 2.5) - L.h, 0, 20) * .06, .4, 1)
        o = L.c * (d * ao * L.sm)[..., None]; g = np.random.default_rng(9).normal(size=(N, N, 1)) * .012; o = np.clip(o + g, 0, 1) ** .96
        Image.fromarray((o * 255).astype(np.uint8)).save('%s/modelos/tex_col_%s.jpg' % (A, n), quality=92, subsampling=0); print(n, o.mean((0, 1)).round(2))
# ---------------------------------------------------------------- materiales
def piedras(s, nx, ny, plano=.55, jun=5):
    """mampostería de piedra irregular: celdas por hiladas, con junta de barro y cal. Devuelve relieve 0–1, número de piedra y máscara de piedra"""
    r = np.random.default_rng(s); P = []
    for j in range(ny):
        o = r.random()
        for i in range(nx): P.append((((i + o + r.uniform(-.26, .26)) / nx % 1) * N, ((j + .5 + r.uniform(-.3, .3)) / ny) * N))
    P = np.array(P, np.float32); ax, ay = nx / N, ny / N; wx = X + fbm(s + 40, 60, 3) * 7; wy = Y + fbm(s + 50, 60, 3) * 7; d1 = np.full((N, N), 9e9, np.float32); d2 = d1.copy(); id_ = np.zeros((N, N), int)
    for k, (px, py) in enumerate(P):
        dx = np.abs(wx - px); dx = np.minimum(dx, np.abs(N - dx)); dy = np.abs(wy - py); dy = np.minimum(dy, np.abs(N - dy)); d = ((dx * ax) ** 2.6 + (dy * ay * 1.05) ** 2.6) ** (1 / 2.6); n = d < d1; d2 = np.where(n, d1, np.minimum(d2, d)); d1 = np.where(n, d, d1); id_ = np.where(n, k, id_)
    e = (d2 - d1) * N / max(nx, ny) * .8; m = suave(jun * .5, jun * 1.8, e + fbm(s + 60, 14, 3) * 1.6); dom = np.clip(e / 60, 0, 1) ** .45; return m * (plano + (1 - plano) * dom), id_, m, len(P)
def colorea(L, id_, m, n, pal, junta, s, m0=None):
    r = np.random.default_rng(s); C = np.array([np.array(pal[r.integers(len(pal))]) * r.uniform(.8, 1.16) for _ in range(n)], np.float32) / 255; c = C[id_] * (1 + fbm(s + 3, 26, 5) * .11)[..., None]; j = np.asarray(junta, np.float32) * (1 + fbm(s + 9, 30) * .1)[..., None]; c = j * (1 - m[..., None]) + c * m[..., None]; L.c = c if m0 is None else L.c * (1 - m0[..., None]) + c * m0[..., None]
PIE = [(132, 122, 106), (118, 110, 100), (146, 130, 108), (104, 100, 96), (138, 116, 94), (124, 120, 112)]
def enlucido(L, col, s, onda=1.):
    """revoque a la cal, varias manos: ondula, tiene cuarteado, chorreaduras y humedad que sube del piso"""
    L.h += fbm(s, 260, 3) * 5 * onda + fbm(s + 7, 40, 4) * .9 + fbm(s + 11, 7, 3) * .32; t = fbm(s + 20, 180, 5); L.c = np.asarray(col, np.float32) * (1 + t * .055 + fbm(s + 24, 18, 4) * .035)[..., None]
    L.pinta(suave(.5, 1.6, fbm(s + 30, 130, 5)), rgb(236, 230, 214), .35); ch = ruido(s + 33, 60, ax=.22, ay=5) + ruido(s + 34, 20, ax=.3, ay=9) * .6; L.mult(1 - .16 * suave(.4, 2, ch) * suave(1, .1, Y / N))
    hu = suave(.7, 1.02, Y / N + fbm(s + 36, 150, 5) * .085); L.pinta(hu, rgb(112, 106, 84), .5); L.pinta(suave(.86, 1.04, Y / N + fbm(s + 38, 70, 5) * .05), rgb(74, 80, 54), .42)
    g = np.abs(fbm(s + 44, 120, 4)); gr = suave(.022, .0, g) * suave(.2, 1.1, fbm(s + 45, 200, 2)); L.h -= gr * 2.4; L.mult(1 - gr * .4)
def pela(L, m, s, tipo='piedra'):
    """el revoque caído deja ver la pared"""
    if tipo == 'piedra': h, i, q, n = piedras(s, 8, 9); P, J = PIE, rgb(150, 138, 116)
    else:
        f = 26; j = (Y // f).astype(int); w = 66; x = X + (j % 2) * w / 2; i = ((x // w).astype(int) % 16 + j * 16); q = np.minimum(np.minimum(x % w, w - x % w), np.minimum(Y % f, f - Y % f)); q = suave(1.2, 4, q + fbm(s, 12, 3) * .8); h = q * .8; n = 16 * 41; P = [(150, 82, 58), (134, 70, 50), (164, 98, 70), (120, 66, 52)]; J = rgb(158, 146, 124)
    b = nd.gaussian_filter(m, 1.2); H = L.h.copy(); colorea(L, i, q, n, P, J, s + 1, b); L.h = H * (1 - b) + (H - 13 + h * 9 + fbm(s + 5, 12, 4) * 1.1) * b; bo = nd.gaussian_filter(m, 5) * (1 - m); L.pinta(np.clip(bo * 2.4, 0, 1), rgb(214, 204, 182), .7)
def caido(s, k, esc=190): return suave(k, k + .06, fbm(s, esc, 6))
def tablas(L, x0, y0, x1, y1, n, col, s, prof=-16, gast=.5, hor=0):
    """tablas de madera pintada y gastada"""
    m = L.rec(x0, y0, x1, y1, 1.2); w = (x1 - x0) / n if not hor else (y1 - y0) / n; u = ((X - x0) if not hor else (Y - y0)) / w; k = np.floor(u).astype(int); d = np.minimum(u % 1, 1 - u % 1) * w; r = np.random.default_rng(s).uniform(.86, 1.12, 400); v = ruido(s, 34, ax=6, ay=.28) if not hor else ruido(s, 34, ax=.28, ay=6)
    h = prof + suave(0, 3.4, d) * 4 + v * .45; L.h = L.h * (1 - m) + h * m; mad = np.array([126, 106, 82], np.float32) / 255 * (1 + v * .16)[..., None]; pin = np.asarray(col, np.float32) * (r[k % 400] * (1 + v * .06 + fbm(s + 2, 60) * .06))[..., None]; g = suave(gast, gast + .5, fbm(s + 6, 60, 5, ax=3, ay=.6) + suave(.55, 1, (Y - y0) / (y1 - y0)) * .7)[..., None]; c = (pin * (1 - g) + mad * g) * (.55 + .45 * suave(0, 4, d))[..., None]; L.c = L.c * (1 - m[..., None]) + c * m[..., None]
def clavos(L, pts, r=4.5):
    for x, y in pts: d = np.hypot(X - x, Y - y); m = suave(r + 1, r - 1, d); L.h += m * 4 * np.sqrt(np.clip(1 - (d / (r + 1)) ** 2, 0, 1)); L.pinta(m, rgb(46, 40, 36), .9); L.mult(1 - .3 * suave(26, 0, Y - y) * (Y > y) * suave(3, 1, np.abs(X - x)))
def sillares(L, R_, s, col=(168, 156, 134)):
    """piezas de piedra labrada: (x0, y0, x1, y1)"""
    r = np.random.default_rng(s)
    for i, (x0, y0, x1, y1) in enumerate(R_):
        m = L.rec(x0, y0, x1, y1, 1.5); b = L.bisel(x0, y0, x1, y1, 7); L.h = L.h * (1 - m) + (7 * np.sqrt(b) + fbm(s + i * 13, 22, 4) * 1.3) * m; L.pinta(m, np.array(col, np.float32) / 255 * r.uniform(.86, 1.1)); L.c *= (1 + m * fbm(s + 5 + i, 30, 5) * .1)[..., None]; L.mult(1 - m * .45 * (1 - suave(0, .3, b)))
def hueco(L, x0, y0, x1, y1, prof=20, k=.6):
    m = L.rec(x0, y0, x1, y1, 1.5); L.h = L.h * (1 - m) - prof * m; L.sm *= 1 - m * k * np.clip(suave(46, 0, Y - y0) * .9 + suave(30, 0, X - x0) * .75, 0, 1); return m
def panel(L, x0, y0, x1, y1, w=9, d=5):
    b = L.bisel(x0, y0, x1, y1, w); m = L.rec(x0, y0, x1, y1); L.h -= m * d * suave(0, 1, 1 - np.abs(b * 2 - 1)) ; L.mult(1 - .22 * m * (b < .5))
def persiana(L, x0, y0, x1, y1, n, col, s):
    m = L.rec(x0, y0, x1, y1, 1.2); p = (y1 - y0) / n; u = ((Y - y0) / p) % 1; h = -9 + u * 6; L.h = L.h * (1 - m) + h * m; c = np.asarray(col, np.float32) * ((.5 + .62 * suave(.05, .5, u)) * (1 + fbm(s, 40, 4) * .1))[..., None]; g = suave(.75, 1.5, fbm(s + 3, 50, 5, ax=.6, ay=2))[..., None]; c = c * (1 - g) + rgb(134, 116, 92) * g; L.c = L.c * (1 - m[..., None]) + c * m[..., None]
def moldura(L, x0, x1, y, alto, perf, col, s, sombra=26):
    """cornisa corrida: perf = [(fracción de alto, vuelo)]"""
    m = L.rec(x0, y, x1, y + alto, 1.2); L.sombra(x0, y + alto * .3, x1, y + alto, sombra); t = np.clip((Y - y) / alto, 0, 1); h = np.interp(t, [p[0] for p in perf], [p[1] for p in perf]); L.h = L.h * (1 - m) + (h + fbm(s, 24, 4) * .7) * m; L.pinta(m, col); L.c *= (1 + m * (fbm(s + 2, 60, 5) * .08 - .1 * suave(.5, 1.6, ruido(s + 4, 26, ax=.4, ay=6))))[..., None]; L.sm = L.sm * (1 - m) + np.maximum(L.sm, .97) * m * (1 - .35 * suave(.55, 1, t))
CAL = rgb(212, 202, 180); OCRE = rgb(206, 178, 128); ROSA = rgb(204, 168, 146); GRIS = rgb(198, 192, 178)
# ---------------------------------------------------------------- láminas
def piedra_puerta():
    L = Lam(100); h, i, m, n = piedras(101, 9, 11, jun=4.5); colorea(L, i, m, n, PIE, rgb(158, 146, 122), 102); L.h = h * 11 + fbm(103, 16, 5) * 1.5 + fbm(104, 300, 2) * 3; cal = suave(.55, .95, fbm(105, 210, 6)); L.pinta(cal * (.45 + .55 * m), CAL, .72); L.h += cal * 1.5
    L.pinta(suave(.82, 1.02, Y / N + fbm(106, 80, 5) * .05), rgb(70, 76, 50), .45); x0, x1, y0 = 318, 706, 250; J = [(x0 - 74 - (k % 2) * 34, y0 + k * 130, x0, y0 + k * 130 + 128) for k in range(6)] + [(x1, y0 + k * 130, x1 + 74 + ((k + 1) % 2) * 34, y0 + k * 130 + 128) for k in range(6)]; sillares(L, [(x0 - 116, y0 - 92, x1 + 116, y0 - 2)] + J, 107); hueco(L, x0, y0, x1, N, 22); tablas(L, x0 + 6, y0 + 8, x1 - 6, N - 34, 6, rgb(62, 84, 66), 108, -20, .55); L.sm *= 1 - .5 * L.rec(x0, y0, x1, N) * suave(60, 0, Y - y0)
    for y in (360, 610, 860): b = L.rec(x0 + 8, y, x1 - 8, y + 16, 1.5); L.h += b * 3; L.pinta(b, rgb(50, 44, 38), .85); clavos(L, [(x0 + 40 + k * 62, y + 8) for k in range(6)], 5)
    sillares(L, [(x0 - 30, N - 36, x1 + 30, N + 20)], 109, (146, 138, 122)); d = np.hypot(X - 648, Y - 700); L.pinta(suave(20, 17, d) * suave(11, 14, d), rgb(40, 34, 30)); L.sale('piedra_puerta')
def cal_ventana():
    L = Lam(200); enlucido(L, CAL, 201); pela(L, np.maximum(caido(210, 1.02), suave(.0, .05, caido(212, .5, 120) * suave(.86, .95, Y / N + fbm(213, 60) * .04) - .4)), 220); x0, x1, y0, y1 = 336, 688, 330, 730; sillares(L, [(x0 - 88, y0 - 66, x1 + 88, y0 - 2), (x0 - 66, y1 + 2, x1 + 66, y1 + 46)], 221); L.sombra(x0 - 66, y1 + 20, x1 + 66, y1 + 46, 16); hueco(L, x0, y0, x1, y1, 18); fr = rgb(66, 92, 98)
    tablas(L, x0 + 4, y0 + 4, (x0 + x1) / 2 - 2, y1 - 4, 3, fr, 222, -14, .7); tablas(L, (x0 + x1) / 2 + 2, y0 + 4, x1 - 4, y1 - 4, 3, fr, 223, -14, .7); L.sm *= 1 - .5 * L.rec(x0, y0, x1, y1) * np.clip(suave(44, 0, Y - y0) + suave(20, 0, X - x0) * .5, 0, 1)
    for a, b in ((x0 + 8, 508), (516, x1 - 8)):
        for y in (400, 640): q = L.rec(a, y, b, y + 22, 1.5); L.h += q * 4; L.pinta(q, fr * .8, .9); clavos(L, [(a + 24, y + 11), ((a + b) / 2, y + 11), (b - 24, y + 11)], 4)
    L.sale('cal_ventana')
def cal_reja():
    L = Lam(300); enlucido(L, OCRE, 301); pela(L, caido(310, 1.25), 320, 'ladrillo'); x0, x1, y0, y1 = 330, 694, 250, 790; L.h += L.rec(x0 - 34, y0 - 34, x1 + 34, y1, 3) * 5; L.pinta(L.rec(x0 - 34, y0 - 34, x1 + 34, y1, 2), CAL, .55); hueco(L, x0, y0, x1, y1, 24); v = rgb(70, 60, 48)
    for a, b in ((x0 + 6, 508), (516, x1 - 6)): tablas(L, a, y0 + 6, b, y1 - 4, 1, v, 322 + int(a), -20, 1.2); [panel(L, a + 22, y, b - 22, y + 214, 12, 6) for y in (y0 + 34, y0 + 282)]
    L.sm *= 1 - .55 * L.rec(x0, y0, x1, y1) * np.clip(suave(90, 0, Y - y0) + suave(40, 0, X - x0) * .6, 0, 1); moldura(L, x0 - 60, x1 + 60, y1, 42, [(0, 16), (.4, 16), (.55, 10), (1, 2)], GRIS * .95, 330, 22); moldura(L, x0 - 56, x1 + 56, y0 - 64, 34, [(0, 14), (.5, 14), (1, 3)], GRIS, 331, 20)
    b = np.zeros((N, N), np.float32); xs = np.linspace(x0 - 26, x1 + 26, 11)
    for x in xs: b = np.maximum(b, np.clip(1 - np.abs(X - x) / 5.5, 0, 1) * L.rec(0, y0 - 30, N, y1))
    for y in (y0 + 6, y0 + 170, y0 + 350, y1 - 26): b = np.maximum(b, np.clip(1 - np.abs(Y - y) / 7, 0, 1) * L.rec(x0 - 30, 0, x1 + 30, N))
    s = nd.shift(nd.gaussian_filter((b > .1).astype(np.float32), 3), (26, 18), order=1); L.sm *= 1 - .5 * s; q = suave(.02, .2, b); L.h = L.h * (1 - q) + (18 + np.sqrt(b) * 6) * q; L.pinta(q, rgb(38, 35, 33)); L.pinta(q * suave(.4, 1.3, fbm(333, 24, 4)), rgb(104, 60, 38), .6); L.sale('cal_reja', .8)
def cal_ciega():
    L = Lam(400); enlucido(L, CAL, 401, 1.3); pela(L, np.clip(caido(411, .3, 240) * suave(.12, .3, Y / N), 0, 1), 420); pela(L, caido(431, 1.35, 120), 440, 'ladrillo'); q = L.rec(150, 0, 164, N, 3); L.h += q * 0; L.sale('cal_ciega')
def rustico(L, col, s, y0=0, y1=N, p=128):
    enlucido(L, col, s, .5); d = np.abs((Y - y0 + p / 2) % p - p / 2); m = suave(7, 2, d) * (Y > y0) * (Y < y1); L.h -= m * 5; L.mult(1 - m * .2)
def ital_puerta():
    L = Lam(500); rustico(L, OCRE * .5 + CAL * .5, 501, 150, 900); x0, x1, y0 = 336, 688, 160; B = GRIS * 1.03
    for a in (x0 - 92, x1 + 14): L.sombra(a, y0 - 10, a + 78, N, 18, .4); m = L.rec(a, y0 - 20, a + 78, N, 2); L.h = L.h * (1 - m) + (9 * np.sqrt(L.bisel(a, y0 - 20, a + 78, N, 6)) + fbm(503, 30, 4) * .6) * m; L.pinta(m, B); panel(L, a + 18, y0 + 90, a + 60, 850, 6, 4)
    moldura(L, x0 - 118, x1 + 118, y0 - 78, 66, [(0, 30), (.25, 30), (.32, 22), (.55, 18), (.62, 12), (1, 6)], B, 505, 34); hueco(L, x0, y0, x1, N, 26); g = L.rec(x0 + 16, y0 + 16, x1 - 16, y0 + 150, 1.5); L.h = L.h * (1 - g) - 22 * g; L.pinta(g, rgb(40, 48, 54)); L.c += (g * suave(.2, 1.4, fbm(507, 90, 3)) * .09)[..., None]; v = rgb(72, 48, 34)
    for k in range(5): x = x0 + 16 + (x1 - x0 - 32) * k / 4; q = L.rec(x - 5, y0 + 8, x + 5, y0 + 158, 1.2); L.h += q * 7; L.pinta(q, v)
    q = L.rec(x0, y0 + 150, x1, y0 + 176, 1.5); L.h += q * 8; L.pinta(q, v)
    for a, b in ((x0 + 6, 510), (514, x1 - 6)): tablas(L, a, y0 + 178, b, N - 26, 1, v, 510 + int(a), -18, 1.0); [(panel(L, a + 20, y, b - 20, y + d, 13, 7), panel(L, a + 40, y + 20, b - 40, y + d - 20, 8, -4)) for y, d in ((y0 + 204, 250), (y0 + 480, 90), (y0 + 596, 214))]
    L.sm *= 1 - .5 * L.rec(x0, y0, x1, N) * np.clip(suave(70, 0, Y - y0) + suave(34, 0, X - x0) * .6, 0, 1); clavos(L, [(494, 660), (530, 660)], 9); sillares(L, [(x0 - 20, N - 28, x1 + 20, N + 20)], 520, (196, 190, 176)); L.sale('ital_puerta')
def ital_ventana():
    L = Lam(600); rustico(L, ROSA * .45 + CAL * .55, 601, 150, 900); x0, x1, y0, y1 = 346, 678, 190, 760; B = GRIS * 1.03
    for a in (x0 - 70, x1 + 10): m = L.rec(a, y0 - 16, a + 60, y1, 2); L.sombra(a, y0, a + 60, y1, 14, .35); L.h = L.h * (1 - m) + (8 * np.sqrt(L.bisel(a, y0 - 16, a + 60, y1, 6)) + fbm(603, 30, 4) * .6) * m; L.pinta(m, B)
    moldura(L, x0 - 104, x1 + 104, y0 - 74, 62, [(0, 28), (.25, 28), (.32, 20), (.6, 15), (.68, 9), (1, 5)], B, 605, 32)
    for a in (x0 - 84, x1 + 40): sillares(L, [(a, y0 - 14, a + 44, y0 + 58)], 606, (204, 198, 184))
    hueco(L, x0, y0, x1, y1, 24); v = rgb(74, 92, 74)
    for a, b in ((x0 + 4, 510), (514, x1 - 4)): tablas(L, a, y0 + 4, b, y1 - 2, 1, v, 610 + int(a), -16, 1.1); persiana(L, a + 20, y0 + 26, b - 20, y0 + 300, 17, v, 620); persiana(L, a + 20, y0 + 322, b - 20, y1 - 26, 14, v, 621)
    L.sm *= 1 - .55 * L.rec(x0, y0, x1, y1) * np.clip(suave(70, 0, Y - y0) + suave(34, 0, X - x0) * .6, 0, 1); hueco(L, x0 - 40, y1 + 30, x1 + 40, 930, 14, .8); L.pinta(L.rec(x0 - 40, y1 + 30, x1 + 40, 930, 2), B * .72)
    for k in range(7):  # balaustrada ciega bajo la ventana
        cx = x0 - 8 + k * (x1 - x0 + 16) / 6; t = np.clip((Y - y1 - 30) / 140, 0, 1); r = np.interp(t, [0, .1, .16, .3, .55, .8, .88, .94, 1], [15, 15, 7, 9, 19, 9, 8, 15, 15]); d = np.abs(X - cx) / r; m = (d < 1) * L.rec(0, y1 + 30, N, 930); L.h = L.h * (1 - m) + (-12 + 17 * np.sqrt(np.clip(1 - d * d, 0, 1))) * m; L.pinta(m.astype(np.float32), B)
    moldura(L, x0 - 74, x1 + 74, y1, 34, [(0, 22), (.45, 22), (.6, 14), (1, 6)], B, 630, 24); moldura(L, x0 - 74, x1 + 74, 928, 28, [(0, 12), (1, 6)], B, 631, 12); L.sale('ital_ventana')
def almacen():
    L = Lam(700); enlucido(L, OCRE * .6 + ROSA * .4, 701, .6); x0, x1, y0 = 150, 874, 300; B = GRIS
    moldura(L, -20, N + 20, 40, 44, [(0, 24), (.4, 24), (.5, 14), (1, 5)], B, 703, 26); hueco(L, x0, y0, x1, N, 22); m = L.rec(x0 + 16, y0 + 10, x1 - 16, N - 24, 1.2); u = (Y - y0) / 25 * 2 * np.pi; L.h = L.h * (1 - m) + (-16 + np.sin(u) * 3.6 + fbm(705, 120, 3) * 1.2) * m; ox = suave(.35, 1.5, fbm(706, 70, 6) + suave(.6, 1, Y / N) * .8); c = rgb(128, 134, 134) * (1 + fbm(707, 40, 5) * .06)[..., None]; c = c * (1 - .75 * ox[..., None]) + rgb(122, 78, 50) * (.75 * ox[..., None]); L.c = L.c * (1 - m[..., None]) + c * m[..., None]; L.sm *= 1 - .55 * L.rec(x0, y0, x1, N) * np.clip(suave(80, 0, Y - y0) + suave(24, 0, X - x0) * .5, 0, 1)
    for a in (x0, x1 - 16): q = L.rec(a, y0, a + 16, N, 1.5); L.h = L.h * (1 - q) - 8 * q; L.pinta(q, rgb(58, 60, 60))
    q = L.rec(x0, N - 44, x1, N - 22, 1.5); L.h += q * 6; L.pinta(q, rgb(66, 62, 58)); clavos(L, [(512, N - 60)], 11)
    a0, a1, b0, b1 = 176, 848, 128, 262; L.sombra(a0, b0, a1, b1, 20, .5); tablas(L, a0, b0, a1, b1, 4, rgb(48, 66, 62), 710, 8, 1.0, 1); f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', 92); im = Image.new('L', (N, N)); d = ImageDraw.Draw(im); w = d.textlength('ALMACÉN', f) + 6 * 14; x = 512 - w / 2
    for ch in 'ALMACÉN': d.text((x, b0 + 10), ch, 255, f); x += d.textlength(ch, f) + 14
    t = np.asarray(im, np.float32) / 255; ga = 1 - .75 * suave(.25, 1.1, fbm(712, 34, 5)); L.pinta(nd.shift(t, (3, 3), order=1), rgb(24, 28, 26), .6); L.pinta(t, rgb(214, 194, 146), .92 * ga)
    for r in ((a0, b0, a1, b0 + 12), (a0, b1 - 12, a1, b1), (a0, b0, a0 + 12, b1), (a1 - 12, b0, a1, b1)): q = L.rec(*r, 1.5); L.h += q * 4; L.pinta(q, rgb(110, 84, 52), .9)
    L.sale('almacen')
def teja():
    L = Lam(800); r = np.random.default_rng(801); nx, ny = 10, 9; w, a = N / nx, N / ny; i = np.floor(X / w).astype(int); jt = r.uniform(-9, 9, (nx, ny + 1)); jt[:, ny] = jt[:, 0]; yy = Y + jt[i, 0] * 0; j = np.zeros((N, N), int); v = np.zeros((N, N), np.float32); d0 = np.full((N, N), -1e9, np.float32); fx = (X / w) % 1
    lab = 10 * (1 - np.sqrt(np.clip(1 - (2 * fx - 1) ** 2, 0, 1)))  # el borde de cada teja es curvo
    o = jt[i, 0]; q = (Y + o + lab) / a; j = np.floor(q).astype(int) % ny; v = q % 1; arco = np.sqrt(np.clip(1 - ((2 * fx - 1) * 1.04) ** 2, 0, 1)); L.h = arco * 30 - (1 - v) * 9 + fbm(803, 14, 5) * .9 + r.uniform(-2, 2, (nx, ny))[i, j]; P = [(168, 98, 66), (150, 82, 56), (184, 118, 84), (132, 74, 54), (172, 112, 76), (118, 84, 66)]; C = np.array([[np.array(P[r.integers(6)]) * r.uniform(.86, 1.12) for _ in range(ny)] for _ in range(nx)]) / 255; L.c = (C[i, j] * (1 + fbm(804, 30, 6) * .13)[..., None]).astype(np.float32)
    L.mult(.42 + .58 * suave(0, .55, arco)); L.mult(1 - .5 * suave(.09, 0, v)); li = suave(.5, 1.3, fbm(806, 60, 6)); L.pinta(li, rgb(112, 112, 84), .55); L.pinta(suave(1.0, 1.7, fbm(808, 24, 5)), rgb(190, 184, 150), .5); L.pinta(suave(.35, 0, arco) * suave(-.3, .8, fbm(809, 80, 4)), rgb(58, 62, 40), .6); L.sale('teja', .5)
def empedrado():
    L = Lam(900); h, i, m, n = piedras(901, 15, 17, .1, 6); r = np.random.default_rng(902); P = [(120, 114, 106), (104, 102, 100), (134, 122, 108), (92, 90, 90), (128, 108, 92), (112, 116, 114)]; colorea(L, i, m, n, P, rgb(74, 66, 54), 903); L.h = h * 17 + r.uniform(-2.5, 2.5, n)[i] * m + fbm(904, 12, 5) * .8 + fbm(905, 260, 2) * 3; L.pinta((1 - m) * suave(-.2, .8, fbm(906, 90, 5)), rgb(70, 78, 44), .7); L.pinta(m * suave(.8, 1, h), rgb(160, 154, 144), .22); L.sale('empedrado', .7)
def mamposteria():
    L = Lam(1000); h, i, m, n = piedras(1001, 8, 10, .5, 5); colorea(L, i, m, n, PIE, rgb(138, 126, 104), 1002); L.h = h * 13 + fbm(1003, 14, 5) * 1.6 + np.random.default_rng(1004).uniform(-1.5, 1.5, n)[i] * m; L.pinta(suave(.5, 1.3, fbm(1005, 50, 6)), rgb(150, 150, 118), .4); L.pinta((1 - m) * suave(0, 1, fbm(1006, 70, 5)), rgb(64, 70, 42), .6); L.sale('mamposteria')
T = [piedra_puerta, cal_ventana, cal_reja, cal_ciega, ital_puerta, ital_ventana, almacen, teja, empedrado, mamposteria]
A_MANO = {'cal_reja', 'teja', 'ital_puerta', 'cal_ventana', 'piedra_puerta'}   # ya retocadas a mano (2048×2048): no se vuelven a dibujar salvo que se pidan por su nombre
if __name__ == '__main__':
    for f in T:
        if f.__name__ in sys.argv[1:] or len(sys.argv) < 2 and f.__name__ not in A_MANO: f()
