#!/usr/bin/env python3
"""Subfusil de los paracaidistas, copiado de la foto recursos/paracaidista/subfusil.jpg.
   La base es la «MP40» de Sketchfab (CC BY 4.0, ver docs/CREDITOS_MODELOS.md): cañón, tuerca, miras, gatillo y cargador. Cajón de mecanismos, empuñaduras,
   guardamonte y culata de varilla se modelan sobre el contorno de la foto, y la foto enderezada es la textura de los dos lados.
   python3 tools/arma_paraca.py DIR   con DIR/mp40.glb (uid 7ec7e1f9656e4319b8edae0d785699ad). Sale a assets/paraca_arma/: m_paraca (primera persona), m_paraca3 (soldados), t320 color, t321 relieve, t322 aspereza y metal."""
import sys, os, json, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ); A = os.path.dirname(AQ)
from leer_glb import glb
from malla_juego import Bin
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
S = A + '/assets/paraca_arma/'; os.makedirs(S, exist_ok=True)
# --- foto enderezada. Todo se mide en estos píxeles: x hacia la boca, y hacia abajo
E = .000312; OX, OY = 640, 945   # metros por píxel y dónde apoya la palma. Escala de la Halcón ML-63: 500 mm con la culata plegada, cañón de 170 mm
X0, Y0, W, H = 262, 566, 1640, 940; TW, TH = 2048, 1536; K = TW / W
im = Image.open(A + '/recursos/paracaidista/subfusil.jpg').convert('RGB').filter(ImageFilter.MedianFilter(3)); im = im.resize((im.width * 4, im.height * 4), Image.LANCZOS).rotate(-23.4, resample=Image.BICUBIC, expand=True, fillcolor=(232, 228, 228)); f = im.width / 2034
im = im.crop([int(v * f) for v in (X0, Y0, X0 + W, Y0 + H)]).resize((TW, int(H * K)), Image.LANCZOS); a = np.asarray(im).astype(float) / 255
PX = lambda x, y: ((x - X0) * K, (y - Y0) * K)
def zona(pts, sua=0):
    m = Image.new('L', (TW, a.shape[0])); ImageDraw.Draw(m).polygon([PX(*p) for p in pts], fill=255); m = np.asarray(m) / 255.; return nd.gaussian_filter(m, sua) if sua else m
EMP = [(545, 848), (722, 848), (722, 950), (598, 1158), (584, 1171), (562, 1170), (418, 1106), (414, 1092), (574, 918), (578, 895), (566, 866)]
DEL = [(1083, 779), (1243, 779), (1251, 930), (1261, 1078), (1116, 1078), (1100, 1055), (1070, 1027), (1064, 1005), (1070, 850), (1082, 838)]
# el fondo blanco se reemplaza por el color del arma más cercano, para que ningún canto quede con halo
l = a.mean(2); lab, n = nd.label(l > .56); borde = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}; g = np.unique(lab[int((900 - Y0) * K), int((890 - X0) * K)]); fon = np.isin(lab, list(borde | set(g) - {0}))
fon = nd.binary_dilation(fon, iterations=11); idx = nd.distance_transform_edt(fon, return_distances=False, return_indices=True); a = a[idx[0], idx[1]]
# la perilla del cerrojo va aparte, en volumen: acá queda la ranura
def copia(x, y, w, h, x2):
    (p, q), (r, s), (t, _) = PX(x, y), PX(x + w, y + h), PX(x2, y); p, q, r, s, t = map(int, (p, q, r, s, t)); m = np.zeros(a.shape[:2]); m[q:s, p:r] = 1; m = nd.gaussian_filter(m, 5)[..., None]; b = np.roll(a, p - t, 1); a[:] = a * (1 - m) + b * m
copia(946, 652, 74, 68, 868)
gris = a.mean(2, keepdims=True); rng = np.random.RandomState(7); ru = lambda s: (lambda q: q / q.std())(nd.gaussian_filter(rng.randn(TH, TW), s))
yy, xx = np.mgrid[0:TH, 0:TW]; B = np.zeros((TH, TW, 3)); h0 = a.shape[0]; B[:h0] = a
# muestras lisas de abajo: pavonado (izquierda), varilla (centro) y baquelita (derecha)
for x0, x1, c in ((0, 700, (.105, .11, .125)), (700, 1400, (.13, .135, .15)), (1400, 2048, (.14, .105, .09))): B[h0:, x0:x1] = c
baq = np.zeros((TH, TW)); baq[:h0] = np.maximum(zona(EMP, 2), zona(DEL, 2)); baq[h0:, 1400:] = 1
# grano fino y arañazos: la foto es chica y de cerca se vería borrosa
gr = ru(1.0) * .5 + ru(3) * .35 + ru(14) * .4; ray = nd.gaussian_filter(rng.randn(TH, TW), (.6, 26)); ray /= ray.std(); ray = np.clip(ray - 2.5, 0, 2)
B *= 1 + (.05 * gr * (1 - baq) + .035 * ru(1.2) * baq)[..., None]; B += (.055 * ray * (1 - baq))[..., None]
# picado de las cachas: rombos finos en la parte rayada de cada empuñadura
PIC = np.zeros((TH, TW)); PIC[:h0] = np.maximum(zona([(600, 962), (690, 962), (572, 1132), (455, 1082)], 3), zona([(1112, 806), (1226, 806), (1240, 1058), (1130, 1058), (1108, 1000)], 3))
p = 9.; d = np.maximum(np.abs(((xx + yy * .6) / p) % 1 - .5), np.abs(((xx - yy * .6) / p) % 1 - .5)) * 2; d = nd.gaussian_filter(d, .7); B *= (1 - .34 * PIC * np.clip((d - .55) / .4, 0, 1))[..., None]
pav = 1 - baq; g_ = B.mean(2, keepdims=True); B = B * (1 - .7 * pav[..., None]) + g_ * np.array([.97, 1., 1.06]) * .7 * pav[..., None]; B = np.clip(B * 1.02, 0, 1)   # el reflejo rosado del papel no es del arma
PIEL = A + '/recursos/paracaidista/subfusil_skin.jpg'   # lámina de color repintada sobre la misma silueta: si está, manda ella y trae su propio picado
if os.path.exists(PIEL): B = np.asarray(Image.open(PIEL).convert('RGB').resize((TW, TH), Image.LANCZOS)) / 255.; PIC = PIC * 0
lum = B.mean(2); alt = (lum - nd.gaussian_filter(lum, 9)) * (.6 if os.path.exists(PIEL) else 1.6) + .05 * gr * .4 - .5 * PIC * np.clip((d - .55) / .4, 0, 1) - .1 * ray
gx, gy = nd.sobel(nd.gaussian_filter(alt, .8), 1), nd.sobel(nd.gaussian_filter(alt, .8), 0); N = np.stack([-gx, gy, np.full_like(gx, 1.5)], 2); N /= np.linalg.norm(N, axis=2, keepdims=True)
gasta = np.clip((lum - .3) * 1.6, 0, 1) * pav; ru_ = np.clip((.5 + .06 * gr + .08 * ru(40) - .2 * gasta) * pav + (.66 + .05 * gr) * baq, .2, 1); me = .82 * pav
med = PX(636, 922); q = np.hypot(xx - med[0], yy - med[1]) < 30 * K; ru_[q] = .34; me[q] = .85
sal = lambda n, x, q: (Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype('u1')).save(S + 't%d.jpg' % n, quality=q, optimize=True, subsampling=0), print(n, os.path.getsize(S + 't%d.jpg' % n) // 1024, 'KB'))
sal(320, B, 92) if not os.path.exists(PIEL) else open(S + 't320.jpg', 'wb').write(open(PIEL, 'rb').read()); sal(321, N * .5 + .5, 88); sal(322, np.stack([np.ones_like(ru_), ru_, me], 2), 82)
# --- malla. Coordenadas de trabajo en píxeles de la foto (x, y, z) con z hacia la derecha del arma
def uv(x, y): x = np.asarray(x, float); return np.stack([(x - X0) * K / TW, (np.asarray(y, float) - Y0) * K / TH], -1)
LIS = {'pav': (350, 0), 'var': (1050, 0), 'baq': (1720, 0)}
def liso(c, P): return np.stack([(LIS[c][0] + np.clip(P[:, 0] - 1000, -900, 900) * .3) / TW, (h0 + 175 + np.clip(P[:, 1] - 900, -500, 500) * .25) / TH], -1)
class Obra:
    def __init__(s): s.p = {}
    def pon(s, parte, P, U, F): s.p.setdefault(parte, []).append((np.asarray(P, float), np.asarray(U, float), np.asarray(F, int).reshape(-1, 3)))
    def torno(s, parte, per, cy, n, c=None, cz=0):   # sólido de revolución a lo largo de x; perfil [(x, radio)]. La foto se reparte por el ángulo: no se estira arriba
        P, U = [], []; t = np.arange(n + 1) / n * 2 * np.pi - np.pi / 2
        for x, r in per:
            for q in t: P.append((x, cy - r * np.sin(q), cz + r * np.cos(q))); k = np.arcsin(np.clip(np.sin(q), -1, 1)) / (np.pi / 2); U.append(uv(x, cy - r * .93 * k))
        P = np.array(P); m = n + 1; F = [t_ for i in range(len(per) - 1) for j in range(n) for t_ in ((i * m + j, i * m + j + 1, (i + 1) * m + j + 1), (i * m + j, (i + 1) * m + j + 1, (i + 1) * m + j))]; s.pon(parte, P, liso(c, P) if c else U, F)
    def placa(s, parte, pol, an, bis, c=None, z=0, canto=None):   # contorno de la foto con espesor y canto matado
        pol = np.array(pol, float); n = len(pol); ar = np.sum(pol[:, 0] * np.roll(pol[:, 1], -1) - np.roll(pol[:, 0], -1) * pol[:, 1]); pol = pol if ar > 0 else pol[::-1]
        d = np.roll(pol, -1, 0) - pol; d /= np.linalg.norm(d, axis=1)[:, None]; nn = np.stack([-d[:, 1], d[:, 0]], 1); b = nn + np.roll(nn, 1, 0); b /= np.maximum((b * nn).sum(1), .5)[:, None]
        an_ = [(0., an - bis), (bis * .3, an - bis * .3), (bis, an)]; an_ = an_ if bis > 3 else [(0., an - bis), (bis, an)]
        for lado in (1, -1):
            R = [(pol + b * q, w) for q, w in an_]; V = np.concatenate([np.c_[r, np.full(n, z + lado * w)] for r, w in R]); F = []
            for i in range(len(R) - 1):
                for j in range(n): j2 = (j + 1) % n; F += [(i * n + j, i * n + j2, (i + 1) * n + j2), (i * n + j, (i + 1) * n + j2, (i + 1) * n + j)]
            U = np.concatenate([pol + b * max(q, 5) for q, _ in an_]); s.pon(parte, V, liso(c, V) if c else uv(U[:, 0], U[:, 1]), F)
            q = R[-1][0]; F = oreja(q); V = np.c_[q, np.full(n, z + lado * an)]; s.pon(parte, V, liso(c, V) if c else uv(q[:, 0], q[:, 1]), F)
        w = an - bis; V = np.concatenate([np.c_[pol, np.full(n, z + w)], np.c_[pol, np.full(n, z - w)]]); F = [t for j in range(n) for t in ((j, (j + 1) % n, n + (j + 1) % n), (j, n + (j + 1) % n, n + j))]; U = np.tile(pol + b * 7, (2, 1)); W_ = V[:, [1, 0, 2]] + V[:, [2, 0, 1]] * (1, 0, 0) if canto else V; c = canto or c; s.pon(parte, V, liso(c, W_ + (400, 0, 0) if canto else V) if c else uv(U[:, 0], U[:, 1]), F)
    def tubo(s, parte, L, r, n, c='var', cierra=False):   # varilla doblada
        L = np.array(L, float); m = len(L); P = []; u = None
        for i in range(m):
            t = (L[(i + 1) % m] - L[i - 1]) if cierra else L[min(i + 1, m - 1)] - L[max(i - 1, 0)]; t /= np.linalg.norm(t); u = np.cross(t, (0, 0, 1.)) if u is None else u - t * (u @ t); u = u if np.linalg.norm(u) > .05 else np.cross(t, (0, 1., 0)); u /= np.linalg.norm(u); w = np.cross(t, u)
            for k in range(n): q = k / n * 2 * np.pi; P.append(L[i] + r * (np.cos(q) * u + np.sin(q) * w))
        F = [t for i in range(m if cierra else m - 1) for k in range(n) for t in ((i * n + k, i * n + (k + 1) % n, (i + 1) % m * n + (k + 1) % n), (i * n + k, (i + 1) % m * n + (k + 1) % n, (i + 1) % m * n + k))]
        if not cierra:
            for i, o in ((0, 1), (m - 1, -1)): F += [(i * n, i * n + k, i * n + k + 1)[::o] for k in range(1, n - 1)]
        P = np.array(P); s.pon(parte, P, liso(c, P), F)
def oreja(q):   # triangula un contorno simple
    q = np.asarray(q); I = list(range(len(q))); F = []; cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); s = np.sign(np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1]))
    while len(I) > 3:
        for k in range(len(I)):
            a, b, c = I[k - 1], I[k], I[(k + 1) % len(I)]
            if cr(q[a], q[b], q[c]) * s <= 1e-9: continue
            if any(cr(q[a], q[b], q[p]) * s >= 0 and cr(q[b], q[c], q[p]) * s >= 0 and cr(q[c], q[a], q[p]) * s >= 0 for p in I if p not in (a, b, c)): continue
            F.append((a, b, c)); I.pop(k); break
        else: I.pop(0)
    return F + [tuple(I)]
def curva(P, n):   # pasa por los puntos (Catmull-Rom)
    P = np.array(P, float); Q = np.r_[[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]]; O = []
    for i in range(1, len(P)):
        for t in np.arange(n) / n: a, b, c, d = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]; O.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(O + [P[-1]])
sys.path.insert(0, AQ)
def piezas():   # componentes sueltos de la MP40
    L = []
    for o in glb(sys.argv[1] + '/mp40.glb'):
        for q in o if isinstance(o, list) else []:
            V = np.array(q[1]); F = np.array(q[3]).reshape(-1, 3); _, h = np.unique((V * 2e4).round().astype(int), axis=0, return_inverse=True); h = h.ravel(); p = np.arange(h.max() + 1); G = h[F]
            while 1:
                m = p[G].min(1); r = p.copy(); [np.minimum.at(r, G[:, i], m) for i in range(3)]; r = r[r]
                if (r == p).all(): break
                p = r
            for k in np.unique(p[G[:, 0]]): L.append(V[F[p[G[:, 0]] == k]])
    return L
PZ = piezas()
def pieza(n, lo, tol=.004):   # se la busca por cuántos triángulos tiene y dónde empieza
    r = [t for t in PZ if len(t) == n and abs(t.reshape(-1, 3).min(0) - lo).max() < tol]; assert len(r) == 1, (n, lo, len(r)); return r[0].reshape(-1, 3)
def encaja(t, x0, x1, y0, y1, z=None):   # la lleva al recuadro de la foto (y0 arriba)
    a, b = t.min(0), t.max(0); P = np.empty_like(t); P[:, 0] = x0 + (t[:, 0] - a[0]) / (b[0] - a[0]) * (x1 - x0); P[:, 1] = y1 - (t[:, 1] - a[1]) / (b[1] - a[1]) * (y1 - y0); c = (a[2] + b[2]) / 2; P[:, 2] = (t[:, 2] - c) * ((2 * z / (b[2] - a[2])) if z else (x1 - x0) / (b[0] - a[0])); return P
def mete(o, parte, P, c=None, inc=None): F = np.arange(len(P)).reshape(-1, 3)[:, ::-1] if inc is None else inc; o.pon(parte, P, liso(c, P) if c else uv(P[:, 0], P[:, 1]), F)
def arma(d):   # d: 1 primera persona, 0 soldados
    o = Obra(); n = 28 if d else 9; R = 'raiz'
    # cajón de mecanismos: tapa moleteada, tubo y tuerca del cañón
    o.torno(R, [(414, 0), (414, 52), (420, 60), (430, 63), (478, 63), (482, 60), (536, 60), (541, 62)] if d else [(414, 0), (416, 61), (541, 61)], 684, n); o.torno(R, [(541, 62), (800, 62), (1036, 61), (1036, 65), (1286, 65), (1290, 67), (1336, 67), (1341, 62), (1341, 34)] if d else [(541, 62), (1036, 62), (1036, 66), (1341, 66), (1341, 34)], 686, n)
    if d:
        mete(o, R, encaja(pieza(268, (.366, .08, -.02)), 1341, 1372, 648, 732, 42)[:, :], 'pav')
        mete(o, R, encaja(pieza(36, (.403, .088, -.012)), 1360, 1716, 666, 737, 35))
        mete(o, R, encaja(pieza(364, (.549, .09, -.01)), 1716, 1773, 603, 700, 15)); mete(o, R, encaja(pieza(50, (.55, .113, -.003)), 1733, 1754, 606, 664, 5), 'pav')
        mete(o, R, encaja(pieza(388, (.158, .116, -.01)), 625, 708, 600, 640, 24)); mete(o, R, encaja(pieza(118, (.168, .124, -.01)), 640, 690, 584, 612, 17))
    else:
        o.torno(R, [(1341, 35), (1716, 35)], 700, 7); o.placa(R, [(1718, 664), (1770, 664), (1756, 604), (1732, 604)], 9, 1); o.placa(R, [(625, 632), (708, 632), (690, 598), (664, 584), (640, 598)], 16, 1)
    o.torno(R, [(1712, 35), (1712, 39), (1770, 40), (1774, 36), (1868, 36), (1882, 30), (1882, 17), (1850, 15)] if d else [(1712, 39), (1882, 35), (1882, 16)], 702, 24 if d else 8)
    # caja de abajo, riel del costado y pasador
    o.placa(R, [(537, 752), (1243, 752), (1243, 842), (537, 842)], 44, 5 if d else 2)
    if d:
        for z in (50, -50): o.tubo(R, curva([(530, 762, z), (900, 763, z), (1364, 764, z)], 2), 9, 8)
        o.placa(R, [(642, 744), (660, 744), (660, 832), (642, 832)], 49, 2)
    # culata de varilla recogida: dos varillas que salen por detrás y la apoyatura que cae
    for z in (50, -50): o.tubo(R, curva([(560, 764, z), (500, 762, z), (380, 758, z), (330, 760, z * .98), (312, 780, z * .9), (306, 822, z * .84), (322, 930, z * .8), (346, 1040, z * .8), (336, 1100, z * .8), (296, 1200, z * .72)] if d else [(560, 764, z), (312, 762, z), (306, 822, z), (346, 1040, z), (296, 1200, z)], 4 if d else 1), 10, 9 if d else 4)
    o.tubo(R, curva([(296, 1200, 36), (288, 1212, 20), (286, 1215, 0), (288, 1212, -20), (296, 1200, -36)] if d else [(296, 1200, 40), (296, 1200, -40)], 3 if d else 1), 10, 9 if d else 4)
    # empuñadura con medallón, cacha delantera, guardamonte y los dos gatillos
    o.placa(R, EMP, 46, 14 if d else 6, canto='var'); o.placa(R, DEL, 47, 11 if d else 6, canto='baq')
    if d:
        for z in (1, -1): t = np.arange(24) / 24 * 2 * np.pi; V = np.r_[[(636, 922, 48.5 * z)], np.c_[636 + 30 * np.cos(t), 922 + 30 * np.sin(t), np.full(24, 48 * z)], np.c_[636 + 32 * np.cos(t), 922 + 32 * np.sin(t), np.full(24, 45 * z)]]; o.pon(R, V, uv(V[:, 0], V[:, 1]), [q for i in range(24) for q in ((0, 1 + i, 1 + (i + 1) % 24), (1 + i, 25 + i, 25 + (i + 1) % 24), (1 + i, 25 + (i + 1) % 24, 1 + (i + 1) % 24))])
        L = curva([(918, 838, 0), (918, 900, 0), (912, 932, 0), (886, 950, 0), (820, 952, 0), (716, 953, 0)], 5)
        for z in (-14, -5, 5, 14): o.tubo(R, L + (0, 0, z), 6, 6, 'pav')
        for x in (764, 846): t = pieza(89, (.054, .019, -.005)); P = encaja(t, x - 14, x + 28, 838, 935, 11); mete(o, R, P, 'pav')
        # argollas del portafusil, en punta como las de la foto
        for x0, x1, y0, y1, z in ((312, 410, 630, 716, 0), (1196, 1308, 640, 748, 70)): o.tubo(R, curva([(x1 - 6, (y0 + y1) / 2 + 6, z), (x1 - 14, y0 + 8, z), (x1 - 40, y0 + 4, z), (x0 + 6, y1 - 24, z), (x0 + 10, y1 - 6, z), (x1 - 20, y1 - 6, z), (x1 - 6, (y0 + y1) / 2 + 6, z)] if z == 0 else [(1236, 642, z), (1200, 726, z), (1212, 744, z), (1296, 736, z), (1308, 716, z), (1258, 644, z)], 4), 5, 7, cierra=z != 0)
    else: o.tubo(R, [(918, 838, 0), (912, 940, 0), (720, 952, 0)], 9, 4, 'pav')
    # cargador (pieza móvil) y perilla del cerrojo (pieza móvil)
    C = 'cargador'; inc = lambda P: np.c_[P[:, 0] + (P[:, 1] - 1080) * .083, P[:, 1], P[:, 2]]
    if d:
        P = inc(encaja(pieza(266, (.289, -.145, -.008)), 1136, 1247, 860, 1474, 27)); t = P.reshape(-1, 3, 3); nz = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); k = np.repeat(np.abs(nz[:, 2]) > .4 * np.linalg.norm(nz, axis=1), 3); mete(o, C, P[k]); mete(o, C, P[~k], 'pav'); P = encaja(pieza(108, (.289, -.147, -.009)), 1168, 1282, 1470, 1486, 31); mete(o, C, P)
        T = 'cerrojo'; o.torno(T, [(962, 0), (964, 9), (970, 16), (981, 20), (992, 16), (998, 9), (1000, 0)], 686, 14, 'var', 84); o.tubo(T, [(981, 686, 50), (981, 686, 80)], 9, 9)
    else: o.placa(R, [(1138, 1060), (1246, 1060), (1282, 1480), (1172, 1486)], 27, 1, canto='pav')
    return o
B_ = Bin(); m_ = lambda P: np.stack([P[:, 2] * E, -(P[:, 1] - OY) * E, -(P[:, 0] - OX) * E], 1)
for n, d in (('m_paraca', 1), ('m_paraca3', 0)): B_.emite(n, {k: [(m_(P), U, F) for P, U, F in L] for k, L in arma(d).p.items()}, 't320')
B_.guarda(S + 'paraca_arma')
