#!/usr/bin/env python3
"""Fusil Mauser argentino modelo 1891, hecho a partir del «Mannlicher M95» de Vasikle (Sketchfab, CC BY 4.0, ver docs/CREDITOS_MODELOS.md), con el mismo camino que tools/arma_paraca.py.
   Del Mannlicher salen la cola del disparador, el alza de librillo y las dos anillas del portafusil. Caja, guardamano, cañón, cajón de mecanismos, cerrojo, cargador, guardamonte
   y abrazaderas se modelan sobre las medidas del 1891 (1235 mm, cañón de 740). Las texturas son pintadas por este programa: no se usa ninguna foto.
   python3 tools/arma_mauser91.py     Sale a assets/mauser91/: m_mau91 (primera persona: raiz, cerrojo, percutor), m_mau91_3 (soldados), m_bay91* m_env91_3 m_vai91_3 (bayoneta y vaina), t340 color, t341 relieve, t342 aspereza y metal."""
import sys, os, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ); A = os.path.dirname(AQ); H = os.path.dirname(A)
from leer_glb import glb
from malla_juego import Bin
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
S = A + '/assets/mauser91/'; os.makedirs(S, exist_ok=True)
# --- medidas: cuartos de píxel de la foto de perfil (qx hacia la boca, qy hacia abajo) llevados a metros del juego. Palma derecha en el origen, boca a -z
E, ZC, EJE = .0004323, .261, .0445        # escala, culata y altura del eje del ánima
z_ = lambda q: ZC - (np.asarray(q, float) - 38) * E
y_ = lambda q: EJE - (np.asarray(q, float) - 539) * E
# ------------------------------------------------ textura
TW, TH, D = 2048, 1024, 3300.   # píxeles por metro de madera
rng = np.random.RandomState(91)
def ru(s, h=TH, w=TW): q = nd.gaussian_filter(rng.randn(h, w), s, mode='wrap'); return q / q.std()
F1, F2, GM = 215, 540, 742      # fila del costado de la caja: culata, delantera; y borde del guardamano
C, ME, RU, AL = np.zeros((TH, TW, 3)), np.zeros((TH, TW)), np.full((TH, TW), .6), np.zeros((TH, TW))
def madera():   # nogal aceitado: la misma tabla para las tres zonas, así la veta sigue de una a otra
    h, w = 700, 4100; yy, xx = np.mgrid[0:h, 0:w] / D; g = lambda *s: ru(s, h, w)
    d = 1.4e-3 * g(60, 420) + .5e-3 * g(18, 160); v = yy + d + .62 * np.clip(.30 - xx, 0, 1) ** 1.7   # en la culata la veta sube hacia el lomo
    anillo = .5 + .5 * np.sin(v / .0042 * 2 * np.pi + 1.2 * g(30, 300)); fino = .5 + .5 * np.sin(v / .00115 * 2 * np.pi + .8 * g(8, 200))
    t = .5 * anillo ** 1.6 + .22 * fino + .13 * g(2, 40) + .16 * g(40, 200); t = np.clip((t - .1) / .75, 0, 1)[..., None]
    c = np.array([.435, .287, .192]) * (1 - t) + np.array([.240, .152, .104]) * t
    poro = nd.gaussian_filter((rng.rand(h, w) > .9965).astype(float), (.55, 7)); poro = np.clip(poro / .02, 0, 1); c *= (1 - .42 * poro)[..., None]
    c *= (1 + .10 * np.clip(g(70, 110), -1.6, 1.6) + .05 * g(26, 9))[..., None]; c *= 1 + (.05 * g(60, 200))[..., None] * np.array([1, .2, -.4]); man = np.clip(g(34, 60) - 1.1, 0, 1.5) * .16 + np.clip(g(9, 14) - 2.3, 0, 1) * .3; c *= (1 - np.clip(man, 0, .45))[..., None]   # manchas de aceite y golpes
    ray = np.clip(g(.5, 34) - 2.9, 0, 1.2); c += .08 * ray[..., None]
    c *= (1 + .045 * g(1, 5))[..., None]; return np.clip(c, 0, 1), -.5 * poro - .10 * t[..., 0] - .35 * np.clip(g(9, 14) - 2.3, 0, 1) + .03 * g(1.2, 16), np.clip(.50 + .08 * t[..., 0] + .05 * g(20, 40) + .12 * poro, .3, .9)
mc, ma, mr = madera()
def pega(y0, y1, x0, x1, fila, X0):   # la fila de la tabla 330 es el costado
    s = (slice(330 + y0 - fila, 330 + y1 - fila), slice(int(X0 * D), int(X0 * D) + x1 - x0)); C[y0:y1, x0:x1] = mc[s]; AL[y0:y1, x0:x1] = ma[s]; RU[y0:y1, x0:x1] = mr[s]
XC = .60; pega(0, 430, 0, TW, F1, 0); pega(430, 650, 0, TW, F2, XC); pega(650, 742, 0, 440, 742, .62)
for u in (76, 285):   # las dos ranuras del guardamano
    C[650:742, u - 3:u + 3] *= .3; AL[650:742, u - 3:u + 3] -= 1.2
C[728:742, 0:440] *= np.linspace(1, .55, 14)[:, None, None]
def acero(y0, y1, x0, x1, base, me, r, gasta, pica):
    s = (slice(y0, y1), slice(x0, x1)); h, w = y1 - y0, x1 - x0; g = lambda *q: ru(q, h, w); n = .5 * g(1.1, 1.1) + .5 * g(14, 20); c = np.array(base) * (1 + .07 * n)[..., None]
    v = np.clip(g(6, 18) * .6 + g(1.5, 3) * .55 - 1.15, 0, 1.4) * gasta; c += (v * .16)[..., None]; ray = np.clip(g(.5, 22) - 2.6, 0, 1.2); c += .10 * ray[..., None]
    p = np.clip(g(1.6, 1.6) * .6 + g(9, 9) * .7 - 1.25, 0, 1.2) * pica; c *= (1 - .45 * np.clip(p, 0, 1))[..., None]; c += np.clip(p, 0, 1)[..., None] * np.array([.05, .025, .008])
    C[s] = c; ME[s] = me * (1 - .35 * np.clip(p, 0, 1)); RU[s] = np.clip(r + .05 * n - .12 * v + .3 * p, .18, .95); AL[s] = .03 * n - .5 * np.clip(p, 0, 1) - .15 * ray
acero(742, 1024, 0, 1000, (.150, .156, .172), .88, .40, .8, .25)        # pavonado
acero(742, 1024, 1000, 1500, (.47, .47, .465), .92, .33, .5, .9)        # acero en blanco del cerrojo, con sus manchas
acero(742, 1024, 1560, 2048, (.275, .28, .285), .80, .50, .7, .6)       # chapa gris del cargador
acero(650, 742, 440, 1460, (.165, .172, .188), .88, .38, .5, .1)         # costado izquierdo del cajón, con la inscripción
C[742:1024, 1500:1560] = .035; ME[742:1024, 1500:1560] = .2; RU[742:1024, 1500:1560] = .9
C[650:742, 1460:] = .035; RU[650:742, 1460:] = .9
def inscribe():   # punzonada a 4x y bajada: cuesta leerla, como en el fusil
    k = 4; im = Image.new('L', (780 * k, 92 * k)); d = ImageDraw.Draw(im); P = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
    f = ImageFont.truetype(P, 31 * k) if os.path.exists(P) else ImageFont.load_default()
    for t, y in (('MAUSER MODELO ARGENTINO 1891', 28), ('MANUFACTURA LOEWE BERLIN', 65)):
        w = d.textlength(t, font=f); s = Image.new('L', (int(w), 44 * k)); ImageDraw.Draw(s).text((0, 0), t, fill=255, font=f); an = int((700 if y < 40 else 660) * k); s = s.resize((an, 44 * k), Image.LANCZOS); im.paste(s, ((780 * k - an) // 2, (y - 19) * k))
    m = np.asarray(im.resize((780, 92), Image.LANCZOS)) / 255.; s = (slice(650, 742), slice(500, 1280)); luz = np.roll(m, 1, 0) * (1 - m)
    C[s] = C[s] * (1 - .3 * m)[..., None] + (.27 * m + .12 * luz)[..., None]; AL[s] -= 1.3 * m; RU[s] = np.clip(RU[s] + .3 * m, 0, 1); ME[s] *= 1 - .5 * m
inscribe()
PIEL = A + '/recursos/mauser91/skin.jpg'   # lámina de color pintada a mano sobre las mismas zonas: si está, manda ella
acero(652, 742, 1470, 1765, (.62, .50, .27), .92, .36, .55, .5); acero(652, 742, 1765, 2048, (.37, .35, .315), .85, .45, .9, 1.)        # bronce del mango de la bayoneta y acero manchado de la funda
if os.path.exists(PIEL):   # el relieve sigue a lo pintado: rayas, picado y bordes
    C = np.asarray(Image.open(PIEL).convert('RGB').resize((TW, TH), Image.LANCZOS)) / 255.; lu = C.mean(2); de = lu - nd.gaussian_filter(lu, 7); AL = AL * .35 + np.clip(de, -.2, .2) * np.where(ME > .3, .9, 1.1); RU = np.clip(RU - .5 * np.clip(de, -.15, .15) * (ME > .3), .18, .95)
C = np.clip(C, 0, 1); h_ = nd.gaussian_filter(AL, .6); N = np.stack([-nd.sobel(h_, 1), nd.sobel(h_, 0), np.full_like(h_, 2.2)], 2); N /= np.linalg.norm(N, axis=2, keepdims=True)
def sal(n, x, q, lado=1): im = Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype('u1')); im = im if lado == 1 else im.resize((TW // lado, TH // lado), Image.LANCZOS); im.save(S + 't%d.jpg' % n, quality=q, optimize=True, subsampling=0 if q > 85 else 2); print(n, os.path.getsize(S + 't%d.jpg' % n) // 1024, 'KB')
sal(340, C, 90) if not os.path.exists(PIEL) else open(S + 't340.jpg', 'wb').write(open(PIEL, 'rb').read()); sal(341, N * .5 + .5, 84); sal(342, np.stack([np.ones_like(RU), RU, ME], 2), 82, 2)
# ------------------------------------------------ desplegado
ZONA = {'pav': (20, 760, 960, 240), 'bla': (1015, 760, 470, 240), 'chapa': (1575, 760, 460, 240), 'negro': (1510, 800, 40, 100), 'bron': (1480, 662, 275, 70), 'funda': (1775, 662, 263, 70)}
def uvm(c, a, b):   # metal: a lo largo y alrededor, en metros, dentro de su zona
    x, y, w, h = ZONA[c]; k = 2600.; t = lambda v, m: np.abs((v * k / m) % 2 - 1) * m; a, b = np.asarray(a, float), np.asarray(b, float)
    if c == 'negro': return np.stack([np.full(a.shape, (x + 20) / TW), np.full(a.shape, (y + 50) / TH)], -1)
    ca, cb = a.mean(), b.mean(); o = (abs(ca) * 7919 % 1) * max(0, w - np.ptp(a) * k); q = (abs(cb) * 6101 % 1) * max(0, h - np.ptp(b) * k)   # cada pieza cae entera, sin plegar, en un lugar propio
    pa = (a - a.min()) * k + o if np.ptp(a) * k <= w else (a - a.min()) / np.ptp(a) * w; pb = (b - b.min()) * k + q if np.ptp(b) * k <= h else (b - b.min()) / np.ptp(b) * h
    return np.stack([(x + pa) / TW, (y + pb) / TH], -1)
def oreja(q):   # triangula un contorno simple
    q = np.asarray(q, float); I = list(range(len(q))); F = []; cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); s = np.sign(np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]))
    while len(I) > 3:
        for k in range(len(I)):
            a, b, c = I[k - 1], I[k], I[(k + 1) % len(I)]
            if cr(q[a], q[b], q[c]) * s <= 1e-14: continue
            if any(cr(q[a], q[b], q[p]) * s >= 0 and cr(q[b], q[c], q[p]) * s >= 0 and cr(q[c], q[a], q[p]) * s >= 0 for p in I if p not in (a, b, c)): continue
            F.append((a, b, c)); I.pop(k); break
        else: I.pop(0)
    return F + [tuple(I)]
class Obra:
    def __init__(s): s.p = {}
    def pon(s, parte, P, U, F, fijo=0):   # fijo: 1 respeta el sentido de las caras, -1 lo invierte (huecos); si no, hacia afuera por el volumen
        P, U, F = np.asarray(P, float), np.asarray(U, float), np.asarray(F, int).reshape(-1, 3); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); ok = np.linalg.norm(f, axis=1) > 1e-11; F, f = F[ok], f[ok]
        plano = np.linalg.svd(P - P.mean(0), compute_uv=False)[2] < 1e-6 if len(P) > 2 else 1
        if fijo < 1 and not plano and np.einsum('ij,ij->', P[F].mean(1) - P.mean(0), f) * (fijo or 1) < 0: F = F[:, ::-1]
        s.p.setdefault(parte, []).append((P, U, F))
    def torno(s, parte, per, n, c, cx=0., cy=EJE, a0=0., a1=2 * np.pi, fijo=0):   # revolución a lo largo de z; perfil [(z, radio)]
        t = np.linspace(a0, a1, n + 1)
        while len(per) > 2 and per[-1][1] == 0 and per[-1][0] == per[-2][0]:   # tapa plana, con el desplegado sin pellizcar
            z, r = per[-2]; V = np.array([(cx + r * np.cos(q), cy + r * np.sin(q), z) for q in t[:-1]]); s.pon(parte, V, uvm(c, V[:, 0], V[:, 1]), afuera(V, [(0, i, i + 1) for i in range(1, n - 1)], (0, 0, np.sign(z - per[0][0]) * (fijo or 1))), 1); per = per[:-1]
        P = np.array([(cx + r * np.cos(q), cy + r * np.sin(q), z) for z, r in per for q in t]); L = np.r_[0, np.cumsum([np.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(per, per[1:])])]; rm = max(r for _, r in per)
        m = n + 1; F = [q for i in range(len(per) - 1) for j in range(n) for q in ((i * m + j, i * m + j + 1, (i + 1) * m + j + 1), (i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j))]; s.pon(parte, P, uvm(c, np.repeat(L, m), np.tile(t * rm, len(per))), F, fijo)
    def placa(s, parte, pol, an, bis, c, x=0., canto=None):   # contorno (z, y) con espesor en x y canto matado
        pol = np.array(pol, float); n = len(pol); ar = np.sum(pol[:, 0] * np.roll(pol[:, 1], -1) - np.roll(pol[:, 0], -1) * pol[:, 1]); pol = pol if ar > 0 else pol[::-1]
        d = np.roll(pol, -1, 0) - pol; d /= np.linalg.norm(d, axis=1)[:, None]; nn = np.stack([-d[:, 1], d[:, 0]], 1); b = nn + np.roll(nn, 1, 0); b /= np.maximum((b * nn).sum(1), .5)[:, None]
        R = [(0., -an + bis), (bis, -an), (bis, an), (0., an - bis)] if bis else [(0., -an), (0., an)]; T_ = oreja(pol + b * bis); L = np.r_[0, np.cumsum(np.linalg.norm(np.roll(pol, -1, 0) - pol, axis=1))]
        for lado in (1, -1): V = pol + b * bis; s.pon(parte, np.c_[np.full(n, x + lado * an), V[:, 1], V[:, 0]], uvm(c, V[:, 0], V[:, 1]), afuera(np.c_[np.full(n, 0.), V[:, 1], V[:, 0]], T_, (lado, 0, 0)))
        tir = [(0., -an + bis), (0., an - bis)]; J = np.r_[np.arange(n), 0]
        for par in ([tir, R[:2], R[2:]] if bis else [tir]):
            V = np.concatenate([np.c_[np.full(n + 1, x + w), (pol + b * q)[J, 1], (pol + b * q)[J, 0]] for q, w in par]); s.pon(parte, V, uvm(canto or c, np.tile(L, 2), np.repeat([0, par[1][1] - par[0][1]], n + 1)), [q for j in range(n) for q in ((j, j + 1, n + j + 2), (j, n + j + 2, n + j + 1))])
    def barra(s, parte, sec, z0, z1, c, uv=None):   # perfil (x, y) corrido de z0 a z1, con tapas
        sec = np.array(sec, float); n = len(sec); L = np.r_[0, np.cumsum(np.linalg.norm(np.roll(sec, -1, 0) - sec, axis=1))]
        for j in range(n):   # cara por cara: los cantos quedan vivos y cada una elige su textura
            a, b = sec[j], sec[(j + 1) % n]; V = np.array([(*a, z0), (*b, z0), (*b, z1), (*a, z1)]); s.pon(parte, V, uvm(c, V[:, 2], np.array([L[j], L[j + 1], L[j + 1], L[j]])) if uv is None or uv(a, b) is None else uv(a, b), cara(V, np.r_[sec.mean(0), (z0 + z1) / 2]))
        for z in (z0, z1): V = np.c_[sec, np.full(n, z)]; s.pon(parte, V, uvm(c, V[:, 0], V[:, 1]), afuera(V, oreja(sec), (0, 0, np.sign(z - (z0 + z1) / 2))))
    def tubo(s, parte, L, r, n, c, ap=1., tapa=True):   # varilla doblada; ap achata el espesor (cinta)
        L = np.array(L, float); m = len(L); P = []; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; X = np.array((1., 0, 0))
        for i in range(m):
            t = L[min(i + 1, m - 1)] - L[max(i - 1, 0)]; t /= np.linalg.norm(t); u = X - t * (X @ t); u = u if np.linalg.norm(u) > .3 else np.array((0, 1., 0)) - t * t[1]; u /= np.linalg.norm(u); w = np.cross(t, u); R = r[i] if np.ndim(r) else r
            for k in range(n + 1): q = (k + .5 * (n == 4)) / n * 2 * np.pi; P.append(L[i] + R * (np.cos(q) * u + ap * np.sin(q) * w))
        a = n + 1; F = [q for i in range(m - 1) for k in range(n) for q in ((i * a + k, i * a + k + 1, (i + 1) * a + k + 1), (i * a + k, (i + 1) * a + k + 1, (i + 1) * a + k))]
        if tapa:
            for i, o in ((0, 1), (m - 1, -1)): F += [(i * a, i * a + k, i * a + k + 1)[::o] for k in range(1, n - 1)]
        s.pon(parte, P, uvm(c, np.repeat(l, a), np.tile(np.arange(a) / n * 2 * np.pi * np.max(r), m)), F)
def cara(V, c):   # cuadrilátero mirando hacia afuera de c
    n = np.cross(V[1] - V[0], V[2] - V[0]); F = np.array([(0, 1, 2), (0, 2, 3)]); return F if n @ (V.mean(0) - c) > 0 else F[:, ::-1]
def afuera(V, F, d): F = np.array(F).reshape(-1, 3); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]).sum(0); return F if n @ np.array(d, float) > 0 else F[:, ::-1]
def curva(P, n):   # pasa por los puntos (Catmull-Rom)
    P = np.array(P, float); Q = np.r_[[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]; O = []
    for i in range(1, len(P)):
        for t in np.arange(n) / n: a, b, c, d = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]; O.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(O + [P[-1]])
# ------------------------------------------------ piezas del Mannlicher, en metros del juego y centradas en x
def piezas():
    M = {}
    for _, V, _, F, m in glb(H + '/assets/models/gai/mannlicher_m95_infanterie_repetier-gewehr_m.95.glb')[0]:
        P = (V - [.6, .024, .032]) * .636; P = np.stack([-P[:, 2] - .0029, P[:, 1], P[:, 0]], 1); h = np.unique((P * 2e4).round().astype(int), axis=0, return_inverse=True)[1].ravel(); p = np.arange(h.max() + 1); G = h[F]
        while 1:
            a = p[G].min(1); r = p.copy(); [np.minimum.at(r, G[:, i], a) for i in range(3)]; r = r[r]
            if (r == p).all(): break
            p = r
        c = p[G[:, 0]]; M[m[0]] = [P[F[c == k]].reshape(-1, 3) for k in np.unique(c)]
    return M
PZ = piezas()
def pieza(mat, n, z): r = [t for t in PZ[mat] if len(t) == 3 * n and abs(t[:, 2].min() - z) < .003]; assert len(r) == 1, (mat, n, z, len(r)); return r[0]
def mete(o, parte, P, c):   # los triángulos vienen sueltos. Desplegado por caja, cara a cara
    P = np.asarray(P); T = P.reshape(-1, 3, 3); n = np.abs(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0])); k = n.argmax(1); a, b = np.where(k == 2, 0, 2), np.where(k == 1, 0, 1); V = T.reshape(-1, 3); i = np.arange(len(V)); o.pon(parte, V, uvm(c, V[i, np.repeat(a, 3)], V[i, np.repeat(b, 3)]), i, 1)
# ------------------------------------------------ caja: secciones a lo largo, con el lomo cada vez más plano hacia adelante
interp = lambda x, T: np.interp(x, [q[0] for q in T], [q[1] for q in T])
from scipy.interpolate import PchipInterpolator as PC
pc = lambda T: PC([q[0] for q in T], [q[1] for q in T], extrapolate=True)
ARR = pc([(30, 651), (120, 638), (200, 628), (300, 614), (400, 600), (480, 589), (525, 586), (548, 592), (568, 605), (592, 613), (618, 611), (650, 600), (700, 578), (740, 563), (775, 557), (870, 556), (955, 556), (1132, 553), (1230, 549), (2660, 549)])
ABA = pc([(30, 925), (78, 908), (200, 862), (320, 815), (450, 768), (600, 715), (700, 681), (750, 667), (830, 648), (905, 643), (1130, 633), (1300, 627), (1480, 622), (1990, 608), (2660, 597)])
ANC = pc([(38, 20.5), (200, 21.5), (400, 19.6), (500, 18), (570, 16.6), (630, 16.4), (700, 17.6), (800, 21), (880, 23), (1230, 23), (1400, 22), (1560, 21), (1990, 18), (2660, 15.6)])
NTO = [(38, 2.1), (560, 2.1), (700, 2.2), (780, 3.2), (870, 5), (1230, 6), (2660, 5)]
SES = [(38, .155), (200, .11), (400, .04), (560, 0), (2700, 0)]     # la cantonera va inclinada
def seccion(q, d, crece=0.):   # media sección derecha, de abajo hacia arriba: x, y, z, arco desde el costado; las tres últimas son la canal
    s = interp(q, SES); yt = float(ARR(q)); qb = q
    for _ in range(6): qb = q + s * (float(ABA(qb)) - yt)
    yb = float(ABA(qb)); w = float(ANC(q)) * 1e-3 + crece; t, b = float(y_(yt)) + crece, float(y_(yb)) - crece; nt = interp(q, NTO); plano = tramo(q, 700, 870); ym = b + (t - b) * (.5 + .1 * plano); xc = min(.0165, w * .8) * plano + w * .30 * (1 - plano)
    P = [(w * np.cos(a) ** (2 / 2.35) if a > -np.pi / 2 + 1e-6 else 0., ym - (ym - b) * np.sin(-a) ** (2 / 2.35)) for a in np.linspace(-np.pi / 2, 0, 9 if d else 4)]
    Y = lambda x: ym + (t - ym) * max(0., 1 - (x / w) ** nt) ** (1 / nt)
    for a in np.linspace(0, 1, 7 if d else 3)[1:]: x = w + (xc - w) * a ** (2. if nt < 3 else 2.6); P.append((x, Y(x)))
    P += [(xc * .97, Y(xc * .97)), (0., t)]; P = np.array(P); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; m = np.argmin(abs(P[:, 1] - ym)); return P, z_(q + s * (539 - (P[:, 1] - EJE) / E - yt)), L[m] - L
def tramo(k, a, b): k = np.clip((k - a) / (b - a), 0, 1); return k * k * (3 - 2 * k)
def caja(o, d):
    ve = [38, 60, 120, 200, 300, 400, 470, 510, 530, 545, 557, 570, 584, 600, 622, 650, 680, 710, 740, 775, 820, 870, 930, 1172, 1230, 1300, 1426, 1600, 1990, 2300, 2660] if d else [38, 200, 400, 520, 556, 590, 650, 740, 870, 930, 1172, 1426, 1990, 2660]
    for tira in ([q for q in ve if q <= 1426], [q for q in ve if q >= 1426]):   # corte en XC, donde la textura cambia de fila
        X0, f0 = (0, F1) if tira[0] == 38 else (XC, F2)
        for lado in (1, -1):
            P, U, m = [], [], 0
            for q in tira:
                R, z, s = seccion(q, d); m = len(R); P.append(np.c_[R[:, 0] * lado, R[:, 1], np.broadcast_to(z, m)]); U.append(np.stack([(ZC - P[-1][:, 2] - X0) * D / TW, (f0 + s * D) / TH], -1))
            F = []
            for i in range(len(tira) - 1):
                for j in range(m - 1):
                    if d and tira[i] == 930 and j >= m - 2: continue   # ventana de carga
                    a, b, c, e = i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j; F += [(a, b, c), (a, c, e)] if lado > 0 else [(a, c, b), (a, e, c)]
            o.pon('raiz', np.concatenate(P), np.concatenate(U), F)
    # punta de la caja
    R, z, _ = seccion(2660, d); V = np.concatenate([np.c_[R, np.full(len(R), z[0])], np.c_[-R[::-1, 0], R[::-1, 1], np.full(len(R), z[0])]]); U = np.stack([.9 + V[:, 0] * D / TW, (F2 + (V[:, 1] - .03) * D) / TH], -1); o.pon('raiz', V, U, afuera(V, [(0, i, i + 1) for i in range(1, len(V) - 1)], (0, 0, -1)))
    # cantonera de acero
    A_ = []
    for q, k in ((38, 0.), (36, .0004), (32.5, 0.), (31, -.0022)): R, z, _ = seccion(38, d, k); A_.append(np.c_[np.r_[R[:, 0], -R[-2:0:-1, 0]], np.r_[R[:, 1], R[-2:0:-1, 1]], np.r_[z, z[-2:0:-1]] + (38 - q) * E])
    n = len(A_[0]); V = np.concatenate(A_); F = [t for i in range(3) for j in range(n) for t in ((i * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n), (i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n))]; o.pon('raiz', V, uvm('pav', V[:, 1], V[:, 0] + V[:, 2]), F); V = A_[-1]; V = np.r_[V, [V.mean(0)]]; o.pon('raiz', V, uvm('pav', V[:, 1], V[:, 0]), afuera(V, [(n, j, (j + 1) % n) for j in range(n)], (0, 0, 1)))
def arco(z, w, y0, yt, n):   # media caña de lado a lado
    a = np.linspace(0, np.pi, n + 1); return np.c_[w * np.cos(a), y0 + (yt - y0) * np.sin(a) ** .8, np.full(n + 1, z)]
def aro(o, z0, z1, d, g, y1, c='pav'):   # abrazadera: sigue la madera y sube por encima del cañón
    q0 = 38 + (ZC - (z0 + z1) / 2) / E; R, _, _ = seccion(q0, d); R = R[R[:, 1] < .036]; w = R[-1, 0]; a = np.linspace(0, np.pi / 2, 7 if d else 3); C_ = np.c_[w * np.cos(a), .036 + (y1 - g - .036) * np.sin(a)]; M = np.r_[R, C_]; X = np.r_[M, (M[::-1] * (-1, 1))[1:-1]]
    t = np.roll(X, -1, 0) - np.roll(X, 1, 0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-12; nn = np.stack([t[:, 1], -t[:, 0]], 1); b = min(.0012, g * .5); P = [(X + nn * k, z) for k, z in ((-.001, z0), (g - b * .6, z0), (g, z0 - b), (g, z1 + b), (g - b * .6, z1), (-.001, z1))]; n = len(X) ; J = np.r_[np.arange(n), 0]; L = np.r_[0, np.cumsum(np.linalg.norm(np.roll(X, -1, 0) - X, axis=1))]
    V = np.concatenate([np.c_[p[J], np.full(n + 1, z)] for p, z in P]); m = n + 1; F = [q for i in range(5) for j in range(n) for q in ((i * m + j, i * m + j + 1, (i + 1) * m + j + 1), (i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j))]; o.pon('raiz', V, uvm(c, np.repeat([0, .002, .003, abs(z1 - z0), abs(z1 - z0) + .001, abs(z1 - z0) + .003], m), np.tile(L, 6)), F)
def tornillo(o, x, y, z, r, d, eje=0):   # cabeza de tornillo al costado
    s = np.sign(x); t = np.linspace(0, 2 * np.pi, 15 if d else 7)[:-1]; n = len(t); f = lambda k, e: np.c_[np.full(n, x + s * e), y + k * np.sin(t), z + k * np.cos(t)]; V = np.r_[f(r, -.001), f(r, .0006), f(r * .7, .0013), [(x + s * .0013, y, z)]]
    F = [q for i in range(2) for j in range(n) for q in ((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n), (i * n + j, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))] + [(3 * n, 2 * n + j, 2 * n + (j + 1) % n) for j in range(n)]; o.pon('raiz', V, uvm('chapa', V[:, 2], V[:, 1]), F)
def muesca(P): P = P.copy(); k = P[:, 1] > .066; P[k, 1] += .0012; k &= abs(P[:, 0]) < .0033; P[k, 0] *= 1.35; return P   # la V del alza, más honda y abierta: se tiene que ver el punto
def arma(d):   # d: 1 primera persona, 0 soldados
    o = Obra(); R = 'raiz'; n = 24 if d else 7; caja(o, d); Z = lambda q: float(z_(q)); Y = lambda q: float(y_(q)); r1 = .0163
    # ---- cañón y aro del cajón
    o.torno(R, [(Z(1132), .0106), (Z(1132), r1 - .0006), (Z(1134), r1), (Z(1222), r1), (Z(1225), r1 - .0008), (Z(1228), .0138), (Z(1240), .0136), (Z(1244), .0124), (Z(1345), .0116), (Z(1520), .0108), (Z(1815), .0089), (Z(2300), .0081), (Z(2891), .0075), (Z(2895), .0068), (Z(2895), .0038)] if d else [(Z(1132), r1), (Z(1226), r1), (Z(1228), .0128), (Z(1815), .0092), (Z(2895), .0078), (Z(2895), .001)], n, 'pav')
    if d: o.torno(R, [(Z(2895), .0039), (Z(2870), .0036), (Z(2870), 0.)], 12, 'negro', fijo=-1); o.torno(R, [(Z(1132), .0106), (Z(1168), .0106), (Z(1168), 0.)], 18, 'negro', fijo=-1)
    # ---- cajón: paredes de la ventana, puente partido con guía para el peine y cola
    a = lambda g0, g1, r, k: [(r * np.cos(np.radians(g)), EJE + r * np.sin(np.radians(g))) for g in np.linspace(g0, g1, k)]; z0, z1 = Z(955), Z(1132); ye = .0365
    izq = a(210, 158, r1, 6) + [(-.0112, EJE + .0061), (-.0112, .031), (-.0141, .031)]; der = a(-32, -9, r1, 4) + [(.0112, EJE - .0026), (.0112, .031), (.0138, .031)]
    if d:
        def rot(p, q):   # la inscripción va sobre la pared izquierda, vista de costado
            if p[0] < -.0136 and q[0] < -.0136 and p[1] > .0340 and q[1] < .0512 and p[1] < q[1] + 1e-9: f = lambda y: (742 - (y - .0364) / .0146 * 91) / TH; u = lambda z: (440 + (z1 - z) / (z1 - z0) * 900) / TW; return np.array([(u(z0), f(p[1])), (u(z0), f(q[1])), (u(z1), f(q[1])), (u(z1), f(p[1]))])
        izq_uv = lambda p, q: rot(p, q); o.barra(R, izq, z0, z1, 'pav', izq_uv); o.barra(R, der, z0, z1, 'pav')
        # fondo: elevador con el cartucho encima y paredes oscuras de la caja del cargador
        V = np.array([(x, y, z) for z in (Z(930), Z(1172)) for x, y in ((-.0163, .0372), (-.0088, .0345), (-.0082, .012), (.0082, .012), (.0088, .0345), (.0163, .0372))]); F = [q for j in range(5) for q in ((j, 6 + j + 1, j + 1), (j, 6 + j, 6 + j + 1))]; o.pon(R, V, uvm('negro', V[:, 2], V[:, 0]), afuera(V, F, (0, 1, 0)), 1)
        for z, s_ in ((Z(930), -1), (Z(1172), 1)): V = np.array([(-.0163, .0372, z), (-.0082, .012, z), (.0082, .012, z), (.0163, .0372, z)]); o.pon(R, V, uvm('negro', V[:, 0], V[:, 1]), afuera(V, [(0, 1, 2), (0, 2, 3)], (0, 0, s_)))
        o.barra(R, [(-.0058, .0225), (.0058, .0225), (.0058, .0205), (-.0058, .0205)], Z(948), Z(1126), 'bla')
    else: o.placa(R, [(z0, .034), (z0, .0535), (z1, .0535), (z1, .034)], .0105, .002, 'bla'); o.placa(R, [(z0, .034), (z0, .0505), (z1, .0505), (z1, .034)], .0025, 0, 'pav', -.0138)
    zb = Z(868)
    if d:
        o.torno(R, [(zb, .0100), (zb, r1 - .0008), (zb - .001, r1), (z0 + .001, r1), (z0, r1 - .0008), (z0, .0100)], 24, 'pav', a0=np.radians(103), a1=np.radians(437))   # partido arriba
        for s in (1, -1): o.barra(R, [(s * .0036, EJE + .0100), (s * .0036, EJE + .0181), (s * .0075, EJE + .0181), (s * .0092, EJE + .0135)], Z(925), z0, 'pav')
        V = [(-.0040, EJE + .0110), (.0040, EJE + .0110), (.0040, EJE + .0158), (-.0040, EJE + .0158)]; o.barra(R, V, zb, Z(922), 'pav')   # puente detrás de la guía
        o.placa(R, [(Z(955), .0425), (Z(955), .0545), (Z(905), .0545), (Z(900), .0425)], .0032, .0006, 'pav', -.0178)   # retén del cerrojo
        o.barra(R, [(-.0085, .0362), (-.0085, .0395), (-.0062, .0350), (.0062, .0350), (.0085, .0395), (.0085, .0362), (.0040, .0320), (-.0040, .0320)], Z(792), zb, 'pav')
    else: o.torno(R, [(zb, .005), (zb, r1), (z0, r1), (z0, .005)], 7, 'pav')
    # ---- guardamano de madera
    P, U = [], []; m = 14 if d else 5
    for q, w, yt in [(1522, .0166, .0592), (1528, .0172, .0600), (1700, .0165, .0592), (1790, .0156, .0585), (1806, .0148, .0575), (1815, .0122, .0550)] if d else [(1522, .0170, .0598), (1806, .0152, .0580), (1815, .0125, .0550)]:
        V = arco(Z(q), w, .0392, yt, m); P.append(V); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(V, axis=0), axis=1))]; L = np.minimum(L, L[-1] - L); U.append(np.c_[np.full(m + 1, (q - 1522) * E * D / TW + 2 / TW), (740 - L * D) / TH])
    k = len(P); F = [q for i in range(k - 1) for j in range(m) for q in ((i * (m + 1) + j, i * (m + 1) + j + 1, (i + 1) * (m + 1) + j + 1), (i * (m + 1) + j, (i + 1) * (m + 1) + j + 1, (i + 1) * (m + 1) + j))]; o.pon(R, np.concatenate(P), np.concatenate(U), F)
    for V, s in ((P[0], 1), (P[-1], -1)): u = np.stack([.1 + V[:, 0] * D / TW, (700 + (V[:, 1] - .05) * D) / TH], -1); o.pon(R, V, u, afuera(V, [(0, i, i + 1) for i in range(1, m)], (0, 0, s)))
    # ---- alza de librillo: la del Mannlicher sobre un zócalo propio
    o.placa(R, [(Z(1336), .050), (Z(1340), .0562), (Z(1512), .0562), (Z(1516), .050)], .0082, .0008 if d else 0, 'pav')
    if d:
        for t in (pieza('Tangent_Sight', 98, -.3874), pieza('Tangent_Sight', 54, -.3277), pieza('Tangent_Sight', 227, -.3265), pieza('Tangent_Sight', 257, -.3923), pieza('Tangent_Sight', 578, -.3787)): mete(o, R, np.c_[t[:, 0] * .92, .0559 + (t[:, 1] - .0582) * .83, t[:, 2] + .0107], 'pav') if len(t) != 681 else mete(o, R, muesca(np.c_[t[:, 0] * .92, .0559 + (t[:, 1] - .0582) * .83, t[:, 2] + .0107]), 'pav')
        for s in (1, -1): o.torno(R, [(-.3145, .0016), (-.3145, 0.)], 6, 'pav', s * .0112, .0585)
    else: o.placa(R, [(Z(1358), .0562), (Z(1358), .0670), (Z(1372), .0640), (Z(1520), .0632), (Z(1520), .0562)], .0085, 0, 'pav')
    # ---- punto de mira: zócalo y grano de cebada
    o.placa(R, [(Z(2838), .0500), (Z(2843), .0555), (Z(2872), .0555), (Z(2878), .0500)], .0052, .0008 if d else 0, 'pav'); g = [(-.0036, .0550), (.0036, .0550), (.0009, PUN), (-.0009, PUN)]; o.barra(R, g, Z(2848), Z(2868), 'pav')
    # ---- abrazadera media con anilla y su resorte, trompetilla con tetón, baqueta
    aro(o, Z(1988), Z(2022), d, .0016, .0562); aro(o, Z(2650), Z(2704), d, .0016, .0545); yb = seccion(2650, d)[0][0, 1]
    o.placa(R, [(Z(2646), yb + .002), (Z(2646), yb - .0035), (Z(2654), yb - .0055), (Z(2684), yb - .0055), (Z(2690), yb + .002)], .0042, .0008 if d else 0, 'pav')
    o.placa(R, [(Z(2650), yb - .0050), (Z(2650), yb - .0085), (Z(2682), yb - .0085), (Z(2682), yb - .0050)], .0062, .0008 if d else 0, 'pav')
    t = np.array(curva([(0, .0289, Z(2690)), (0, .0289, Z(2845))], 2)); o.tubo(R, t, .0024, 10 if d else 4, 'bla'); V = seccion(2704, 1)[0]
    # tapa de la trompetilla
    w = V[V[:, 1] < .036][-1, 0] + .0008; a_ = np.linspace(0, 2 * np.pi, 25 if d else 9)[:-1]; yc = (yb + .0535) / 2; P = np.c_[w * np.cos(a_), yc + (.0535 - yb) / 2 * np.sin(a_), np.full(len(a_), Z(2702))]; o.pon(R, P, uvm('pav', P[:, 0], P[:, 1]), afuera(P, [(0, i, i + 1) for i in range(1, len(P) - 1)], (0, 0, -1)))
    yb = seccion(2005, d)[0][0, 1]
    if d:
        an = pieza('Metal_Front', 496, -.6166); q = np.radians(62); T = np.c_[an[:, 0], an[:, 1] - .0183, an[:, 2] + .6117] * (.86, .86, .86); T = np.c_[T[:, 0], T[:, 1] * np.cos(q) - T[:, 2] * np.sin(q), T[:, 1] * np.sin(q) + T[:, 2] * np.cos(q)]; mete(o, R, T + (0, yb - .0055, Z(2008)), 'pav')
        for t in [x for x in PZ['Metal_Front'] if len(x) in (84, 144)]: mete(o, R, (t - (0, .0183, -.6117)) + (0, yb - .0055, Z(2008)), 'pav')
        x = float(ANC(2090)) * 1e-3; o.placa(R, [(Z(2024), .0290), (Z(2024), .0322), (Z(2150), .0318), (Z(2153), .0306), (Z(2150), .0294)], .0009, .0003, 'bla', x)
        # anilla de culata
        for k in (388, 384):
            for t in [x for x in PZ['Iron_Bottom_Back'] if len(x) == 3 * k]:
                T = t - (0, -.0680, .1333)
                if k == 384: q = np.radians(-68); T = np.c_[T[:, 0] * .8, T[:, 1:] * .8]; T = np.c_[T[:, 0], T[:, 1] * np.cos(q) - T[:, 2] * np.sin(q), T[:, 1] * np.sin(q) + T[:, 2] * np.cos(q)] + (0, -.0015, 0)
                mete(o, R, T + (0, float(y_(ABA(333))) - .0004, .1333), 'pav')
    else: o.placa(R, [(Z(2000), yb + .001), (Z(2000), yb - .007), (Z(2030), yb - .009), (Z(2030), yb + .001)], .013, 0, 'pav'); y = float(y_(ABA(333))); o.placa(R, [(Z(300), y + .001 - .004), (Z(306), y - .009), (Z(360), y - .001), (Z(360), y + .008)], .010, 0, 'pav')
    # ---- cargador: chapa plana de una hilera con el frente inclinado y el tornillo arriba
    mag = [(900, 636), (900, 716), (906, 725), (916, 726), (1000, 712), (1092, 696), (1106, 692), (1122, 686), (1131, 678), (1134, 667), (1129, 656), (1118, 651), (1112, 640), (1112, 628)] if d else [(900, 636), (904, 726), (1100, 695), (1134, 667), (1112, 645), (1112, 628)]
    o.placa(R, [(Z(a), Y(b)) for a, b in mag], .0086, .0011 if d else 0, 'chapa')
    if d:
        for s in (1, -1): tornillo(o, s * .0086, Y(669), Z(1120), .0034, 1); tornillo(o, s * .0086, Y(660), Z(913), .0026, 1)
        o.placa(R, [(Z(900), Y(642)), (Z(900), Y(654)), (Z(1150), Y(641)), (Z(1190), Y(634)), (Z(1190), Y(626)), (Z(1150), Y(628))], .0108, .001, 'pav')   # tapeta alrededor del cargador
    # ---- guardamonte de cinta y disparador
    gm = curva([(748, 666), (762, 672), (771, 694), (784, 713), (806, 723), (840, 724), (872, 718), (894, 706), (905, 690)], 3) if d else np.array([(750, 666), (771, 698), (806, 723), (860, 721), (904, 695)]); o.tubo(R, np.c_[np.zeros(len(gm)), y_(gm[:, 1]), z_(gm[:, 0])], .0062, 10 if d else 4, 'pav', .24)
    o.placa(R, [(Z(742), Y(662)), (Z(742), Y(671)), (Z(765), Y(671)), (Z(830), Y(655)), (Z(905), Y(651)), (Z(905), Y(642)), (Z(830), Y(645))], .0068, .0008 if d else 0, 'pav')
    t = pieza('Trigger', 82, -.0881) if d else None
    if d: mete(o, R, np.c_[t[:, 0] * 1.05, -.0262 + (t[:, 1] + .0263) * .86, t[:, 2] - .0035], 'bla')
    else: o.placa(R, [(Z(846), Y(650)), (Z(820), Y(680)), (Z(828), Y(708)), (Z(834), Y(700)), (Z(832), Y(680)), (Z(858), Y(650))], .003, 0, 'bla')
    # ---- cerrojo (gira y corre) y percutor con el seguro de aleta (solo corre)
    B, G = ('cerrojo', 'percutor') if d else (R, R); hz = Z(848)
    if d:
        o.torno(B, [(Z(1160), 0.), (Z(1160), .0088), (Z(1156), .0098), (Z(812), .0098), (Z(810), .0092), (Z(810), 0.)], 20, 'bla'); o.torno(B, [(hz + .0085, .0100), (hz + .0080, .0112), (hz - .0080, .0112), (hz - .0088, .0100)], 20, 'bla')
        o.barra(B, [(-.0080, EJE - .0042), (-.0140, EJE - .0036), (-.0140, EJE + .0036), (-.0080, EJE + .0042)], Z(1164), Z(1140), 'bla')   # tetón de acerrojado
        o.tubo(B, [(.006, EJE - .0005, hz), (.0145, EJE - .0015, hz)], [.0100, .0088], 4, 'bla')
    MB = [(.0135, EJE - .0014, hz), (.024, EJE - .0036, hz), (.036, EJE - .0068, hz), (.046, EJE - .0092, hz)]; o.tubo(B, MB if d else [MB[0], MB[3]], [.0058, .0048, .0042, .0044] if d else .0048, 12 if d else 4, 'bla')
    cb = np.array((.0545, EJE - .0114, hz)); a_ = np.linspace(-np.pi / 2, np.pi / 2, 11 if d else 4); b_ = np.linspace(0, 2 * np.pi, 19 if d else 6); rb = .0096; V = np.array([(cb[0] + rb * np.cos(q) * np.cos(p), cb[1] + rb * np.sin(q), cb[2] + rb * np.cos(q) * np.sin(p)) for q in a_ for p in b_]); m = len(b_); F = [q for i in range(len(a_) - 1) for j in range(m - 1) for q in ((i * m + j, i * m + j + 1, (i + 1) * m + j + 1), (i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j))]; o.pon(B, V, uvm('bla', np.repeat(a_, m) * rb, np.tile(b_, len(a_)) * rb), F)
    o.torno(G, [(Z(826), .0098), (Z(824), .0122), (Z(800), .0122), (Z(797), .0114), (Z(796), .0092), (Z(776), .0092), (Z(773), .0082), (Z(773), 0.)] if d else [(Z(830), .0115), (Z(775), .0100), (Z(773), 0.)], 20 if d else 6, 'bla')
    if d:
        o.torno(G, [(Z(818), 0.), (Z(818), .0042), (Z(816), .0048), (Z(785), .0048), (Z(783), .0042), (Z(783), 0.)], 14, 'bla', 0, EJE + .0112)
        o.placa(G, [(Z(806), .0535), (Z(806), .0570), (Z(784), .0570), (Z(782), .0535)], .0001 + .0085, .0008, 'bla', -.0060)   # aleta volcada a la izquierda: tirar
        for q in range(5): o.barra(G, [(-.0145, .0568), (-.0050, .0568), (-.0050, .0576), (-.0145, .0576)], Z(787 + q * 4), Z(789 + q * 4), 'bla')
    else: o.placa(R, [(Z(815), .052), (Z(812), .0600), (Z(786), .0600), (Z(784), .052)], .007, 0, 'bla')
    return o
# ------------------------------------------------ bayoneta 1891: hoja de 400 mm con vaceo, mango de bronce con estrías, pomo de acero con pico, aro para el cañón y gavilán en gancho
BO = np.array((0., .0225, -.934))   # origen común con la bayoneta del juego (hoja3): la hoja va a -y y el aro queda hacia -z
def tira(o, sec, est, c, tapas=(1, 1)):   # sección (x, y) corrida por estaciones (z, x por, y por, y más)
    sec = np.array(sec, float); n = len(sec); J = np.r_[np.arange(n), 0]; L = np.r_[0, np.cumsum(np.linalg.norm(np.roll(sec, -1, 0) - sec, axis=1))]; A_ = [np.c_[sec[:, 0] * a, sec[:, 1] * b + y, np.full(n, z)] for z, a, b, y in est]; m = n + 1
    F = [q for i in range(len(est) - 1) for j in range(n) for q in ((i * m + j, i * m + j + 1, (i + 1) * m + j + 1), (i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j))]; o.pon('raiz', np.concatenate([a[J] for a in A_]), uvm(c, np.repeat([-e[0] for e in est], m), np.tile(L, len(est))), F)
    for k, V, s in ((tapas[0], A_[0], np.sign(est[0][0] - est[-1][0])), (tapas[1], A_[-1], np.sign(est[-1][0] - est[0][0]))):
        if k: o.pon('raiz', V, uvm(c, V[:, 0], V[:, 1]), afuera(V, oreja(sec), (0, 0, s)))
def ovalo(w, h, n, e=2.8): t = np.linspace(0, 2 * np.pi, n + 1)[:-1]; return np.c_[w * np.sign(np.cos(t)) * abs(np.cos(t)) ** (2 / e), h * np.sign(np.sin(t)) * abs(np.sin(t)) ** (2 / e)]
def bola(o, c, r, d, mat='bla'):
    a, b = np.linspace(-np.pi / 2, np.pi / 2, 9 if d else 4), np.linspace(0, 2 * np.pi, 13 if d else 6); V = np.array([(c[0] + r * np.cos(q) * np.cos(p), c[1] + r * np.sin(q), c[2] + r * np.cos(q) * np.sin(p)) for q in a for p in b]); m = len(b); o.pon('raiz', V, uvm(mat, np.repeat(a, m) * r, np.tile(b, len(a)) * r), [q for i in range(len(a) - 1) for j in range(m - 1) for q in ((i * m + j, i * m + j + 1, (i + 1) * m + j + 1), (i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j))])
def bayoneta(d, hoja=1, mango=1, vaina=0):
    o = Obra(); yc, zg = .0035, -.9665   # eje del mango y cara de atrás de la cruz
    if hoja:
        S_ = [(.0024, .0115), (.0030, .0092), (.0013, .0070), (.0013, .0018), (.0031, -.0010), (.0003, -.0115)] if d else [(.0028, .0115), (.0028, -.0010), (.0003, -.0115)]; S_ = S_ + [(-x, y) for x, y in S_[::-1]]
        o_ = [(zg - .003, 1, 1, 0), (zg - .200, .97, .97, 0), (zg - .345, .92, .93, 0), (zg - .372, .85, .80, -.0002), (zg - .390, .66, .50, -.0004), (zg - .400, .40, .24, -.0005), (zg - .4055, .12, .03, -.0006)]; tira(o, S_, [(z, a, b, y + yc) for z, a, b, y in (o_ if d else o_[::2])], 'bla')
    if mango:
        n = 20 if d else 8; est, k = [], 14; z0, z1 = zg + .0905, zg + .0005; paso = (z0 - z1) / k
        panza = lambda z: 1 + .07 * np.sin(np.pi * (z - z1) / (z0 - z1))
        if d:
            for i in range(k):
                for t, q in ((.0, .915), (.22, .985), (.5, 1.), (.78, .985)): z = z0 - (i + t) * paso; est.append((z, q * panza(z), q * panza(z), yc))
            est.append((z1, .915, .915, yc))
        else: est = [(z0, .97, .97, yc), ((z0 + z1) / 2, 1.04, 1.04, yc), (z1, .97, .97, yc)]
        tira(o, ovalo(.0088, .0116, n, 2.6), est, 'bron', (0, 0))
        # pomo: sigue al mango y termina en un pico hacia abajo
        zp = zg + .1165; o.placa('raiz', [(z0 - .0005, yc + .0114), (zp - .003, yc + .0118), (zp, yc + .0095), (zp + .0005, yc - .0125), (zp - .0015, yc - .0185), (zp - .0065, yc - .0195), (zp - .0125, yc - .0150), (z0 - .0005, yc - .0118)], .0091, .0016 if d else 0, 'bla')
        if d:
            o.placa('raiz', [(zp + .0006, yc + .0110), (zp + .0006, yc + .0121), (z0 + .001, yc + .0117), (z0 + .001, yc + .0108)], .0026, 0, 'negro')   # canal del tetón
            for s, r_ in ((1, .0042), (-1, .0030)): tornillo(o, s * .0091, yc + .0035, z0 + .0125, r_, 1)   # botón del retén y su tornillo
        # cruz: chapa que sube hasta el aro
        cr = [(-.0080, yc - .0135), (.0080, yc - .0135), (.0098, yc), (.0092, yc + .0125), (.0062, .0325), (-.0062, .0325), (-.0092, yc + .0125), (-.0098, yc)]; o.barra('raiz', cr, zg - .0055, zg, 'bla')
        n = 22 if d else 9; a_ = [(zg - .0068, .0081), (zg - .0068, .0112), (zg - .0060, .0120), (zg + .0002, .0120), (zg + .0010, .0112), (zg + .0010, .0081)] if d else [(zg - .0066, .0081), (zg - .0066, .0118), (zg + .0008, .0118), (zg + .0008, .0081)]; o.torno('raiz', a_ + a_[:1], n, 'bla')
        G_ = curva([(0, yc - .0110, zg - .0028), (0, yc - .0230, zg - .0035), (0, yc - .0335, zg - .0080), (0, yc - .0385, zg - .0180), (0, yc - .0360, zg - .0280), (0, yc - .0290, zg - .0330)], 4 if d else 1); o.tubo('raiz', G_, np.interp(np.linspace(0, 1, len(G_)), [0, .5, 1], [.0052, .0042, .0032]), 10 if d else 4, 'bla'); bola(o, G_[-1], .0050, d)
    if vaina:
        n = 18 if d else 8; z = zg - .0062; tira(o, ovalo(.0064, .0148, n, 2.3), [(z, 1, 1, yc), (z - .004, 1, 1, yc), (z - .0045, .93, .96, yc), *([(z - .092, .905, .91, yc), (z - .0922, .96, .95, yc), (z - .0965, .96, .95, yc), (z - .0967, .90, .905, yc)] if d else []), (z - .110, .90, .90, yc), (z - .300, .80, .80, yc), (z - .380, .70, .62, yc), (z - .410, .55, .32, yc), (z - .418, .45, .20, yc)], 'funda'); bola(o, (0, yc, z - .420), .0042, d, 'funda')
        o.torno('raiz', [(0, .0030), (.0045, .0030), (.0050, .0052), (.0070, .0048), (.0078, .0030), (.0078, 0.)], 14 if d else 6, 'bla'); P, U, F = o.p['raiz'][-1]; o.p['raiz'].pop()
        # botón para el tahalí, al costado de afuera (torneado sobre z y girado a x)
        for P, U, F in [(P, U, F)] + ([o.p['raiz'].pop()] if len(o.p['raiz']) and o.p['raiz'][-1][0][:, 2].max() < .02 and o.p['raiz'][-1][0][:, 2].min() > -.02 else []): o.p['raiz'].append((np.c_[P[:, 2] + .0050, P[:, 1] - EJE + yc, -P[:, 0] + z - .030], U, F))
    for i, (P, U, F) in enumerate(o.p['raiz']): Q = P - BO; o.p['raiz'][i] = (np.c_[Q[:, 0], Q[:, 2], -Q[:, 1]], U, F)
    return o
PUN = .0675   # alto del punto de mira
if __name__ == '__main__':
    B_ = Bin()
    for nom, d in (('m_mau91', 1), ('m_mau91_3', 0)):
        B_.emite(nom, arma(d).p, 't340', canto=36, orienta=False)
        for q in B_.M[nom]['p'][1:]: q['t'] = [0, EJE, 0]; q['m'][0]['lo'][1] = round(q['m'][0]['lo'][1] - EJE, 5)   # el cerrojo gira sobre el eje del ánima
    for nom, q in (('m_bay91', (1,)), ('m_bay91_3', (0,)), ('m_env91_3', (0, 0, 1, 1)), ('m_vai91_3', (0, 0, 0, 1)), ('m_vai91', (1, 0, 0, 1))): B_.emite(nom, bayoneta(*q).p, 't340', canto=36, orienta=False)   # hoja, hoja de la tropa, envainada y vaina vacía
    B_.guarda(S + 'mauser91')
