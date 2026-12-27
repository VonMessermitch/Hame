"""Color de lo nuevo: óxido, veta, mugre y sombra horneados por texel, y acomodo de las islas en la textura común"""
import numpy as np
from scipy.ndimage import map_coordinates, distance_transform_edt, gaussian_filter, binary_dilation
from scipy.spatial import cKDTree
from .malla import nor, suelda
from .formas import normales
_R = np.random.default_rng(1938).random((64, 64, 64)).astype('f4')
def ruido(p, e, oct=4, s=0):
    """ruido suave de 0 a 1. e: tamaño de la mancha en metros"""
    p = np.asarray(p, float); r = 0; a = 1; t = 0
    if p.shape[1] == 2: p = np.c_[p, np.full(len(p), .37)]
    for o in range(oct): r = r + a * map_coordinates(_R, ((p / e * 2 ** o + 17.3 * o + s * 7.77).T) % 64, order=1, mode='grid-wrap'); t += a; a *= .55
    return np.clip((r / t - .5) * 1.7 + .5, 0, 1)
def paso(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mez(a, b, t): return np.asarray(a, float) * (1 - t[:, None]) + np.asarray(b, float) * t[:, None]

def trama(T, A, pad=1., adentro=False):
    """rasteriza triángulos T (n,3,2) en píxeles con atributos A (n,3,k). Devuelve x, y, atributos y triángulo de cada texel"""
    lo = np.floor(T.min(1) - pad).astype(int); hi = np.ceil(T.max(1) + pad).astype(int); w = (hi - lo + 1); cl = np.ceil(np.log2(np.maximum(w, 1))).astype(int); X, Y, Z, K, S = [], [], [], [], []; d = (T[:, 1, 0] - T[:, 0, 0]) * (T[:, 2, 1] - T[:, 0, 1]) - (T[:, 2, 0] - T[:, 0, 0]) * (T[:, 1, 1] - T[:, 0, 1])
    for c in np.unique(cl, axis=0):
        i = np.where((cl == c).all(1) & (np.abs(d) > 1e-9))[0]; W, H = 1 << c[0], 1 << c[1]; gx, gy = np.meshgrid(np.arange(W), np.arange(H)); paq = max(1, 2_000_000 // (W * H))
        for j in range(0, len(i), paq):
            q = i[j:j + paq]; x = lo[q, 0, None] + gx.ravel(); y = lo[q, 1, None] + gy.ravel(); t = T[q]; D = d[q, None]; b1 = ((x - t[:, 0, 0, None]) * (t[:, 2, 1] - t[:, 0, 1])[:, None] - (t[:, 2, 0] - t[:, 0, 0])[:, None] * (y - t[:, 0, 1, None])) / D; b2 = ((t[:, 1, 0] - t[:, 0, 0])[:, None] * (y - t[:, 0, 1, None]) - (x - t[:, 0, 0, None]) * (t[:, 1, 1] - t[:, 0, 1])[:, None]) / D
            L = np.maximum(np.maximum(np.linalg.norm(t[:, 1] - t[:, 0], axis=1), np.linalg.norm(t[:, 2] - t[:, 1], axis=1)), np.linalg.norm(t[:, 0] - t[:, 2], axis=1)); e = np.minimum(pad * L / np.abs(d[q]), 3.)[:, None]; ok = (b1 >= -e) & (b2 >= -e) & (b1 + b2 <= 1 + e); a, b = np.where(ok); B = np.clip(np.stack([1 - b1[ok] - b2[ok], b1[ok], b2[ok]], 1), 0, 1); B /= B.sum(1, keepdims=True); X.append(x[ok]); Y.append(y[ok]); Z.append(np.einsum('ij,ijk->ik', B, A[q[a]])); K.append(q[a]); S.append(np.minimum(np.minimum(b1[ok], b2[ok]), 1 - b1[ok] - b2[ok]) > -1e-6)
    if not X: return np.zeros(0, int), np.zeros(0, int), np.zeros((0, A.shape[2])), np.zeros(0, int)
    S = np.concatenate(S); o = np.argsort(S, kind='stable'); R = [np.concatenate(v)[o] for v in (X, Y, Z, K)]; return R + [S[o]] if adentro else R   # los de adentro van últimos: mandan sobre los estirados de los bordes

def muestras(V, F, n, rng, *A):
    t = V[F]; a = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1); k = rng.choice(len(F), n, p=a / a.sum()); u = rng.random((n, 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; b = np.c_[1 - u.sum(1), u]; return k, np.einsum('ij,ijk->ik', b, t[k]), *[np.einsum('ij,ijk->ik', b, q[k]) for q in A]
def dirs(n):
    i = np.arange(n) + .5; y = 1 - 2 * i / n; r = np.sqrt(1 - y * y); a = np.pi * (1 + 5 ** .5) * i; return np.stack([r * np.cos(a), y, r * np.sin(a)], 1)
def sombra(P, N, nube, n=72, paso_=None, alc=.0):
    """cuánto cielo ve cada punto (0 a 1), con mapas de profundidad de la pieza entera. El piso también tapa"""
    e = paso_ or np.ptp(nube, 0).max() / 620; s = np.zeros(len(P)); t = np.zeros(len(P)); Pq = P + N * e * 1.6
    for d in dirs(n):
        if d[1] < -.35: continue
        c = N @ d; m = c > .02
        if not m.any(): continue
        u = nor(np.cross(d, [.31, .9, .17])); v = np.cross(d, u); a = nube @ np.stack([u, v], 1); o = a.min(0) - e; ij = ((a - o) / e).astype(int); W, H = ij.max(0) + 2; z = np.full(W * H, -1e9); np.maximum.at(z, ij[:, 0] * H + ij[:, 1], nube @ d); q = ((Pq[m] @ np.stack([u, v], 1) - o) / e).astype(int); den = (q >= 0).all(1) & (q[:, 0] < W) & (q[:, 1] < H); q = np.clip(q, 0, [W - 1, H - 1]); lib = ~(den & (z[q[:, 0] * H + q[:, 1]] > Pq[m] @ d + e * 1.5)); w = c[m] * (1. if d[1] > .1 else .45); s[m] += w * lib; t[m] += w
    return s / np.maximum(t, 1e-6)

# ------------------------------------------------------------------ materiales: c = datos del texel (P posición, N normal, T metros sobre la hoja, L largo y ancho de la hoja, s semilla, filo y rincón de 0 a 1, ao)
def _madera(c, claro, osc, veta=1., pelado=None):
    a, b = c['T'].T; v = ruido(np.c_[a * .9, b * 26, np.full(len(a), c['s'])], .55, 4); f = ruido(np.c_[a * 3, b * 160, np.full(len(a), c['s'] * 1.3)], .6, 3, 2); m = ruido(c['P'], .22, 3, 4); q = mez(osc, claro, np.clip(.16 + .62 * v + .3 * (f - .5) * veta + .28 * (m - .5), 0, 1)); gr = paso(ruido(np.c_[a * 1.2, b * 70, np.full(len(a), c['s'] + 5)], .5, 2, 9), .8, .9) * .5 * veta; q = mez(q, np.asarray(osc) * .45, gr); return q
def madera(claro=(176, 132, 88), osc=(112, 76, 46), veta=1.):
    def m(c): q = _madera(c, claro, osc, veta); w = c['filo'] * paso(ruido(c['P'], .05, 3, 3), .3, .7); return mez(q, np.minimum(np.asarray(claro) * 1.18 + 10, 255), w * .55)
    return m
def pintada(col=(74, 78, 62), abajo=(142, 116, 86), gasto=.5, base='madera', brillo=.12):
    """pintura vieja sobre madera o chapa: salta en los cantos"""
    def m(c):
        P = c['P']; g = ruido(P, .3, 4, 1); f = ruido(P, .035, 3, 2); q = np.asarray(col, float) * (.84 + .3 * g + brillo * (f - .5))[:, None]; b, a = c['T'][:, 0], c['T'][:, 1]; est = ruido(np.c_[c['T'][:, 0] * .8, c['T'][:, 1] * 14, np.full(len(P), c['s'])], .3, 3); q *= (.93 + .14 * est)[:, None]; bajo = _madera(c, np.asarray(abajo) * 1.1, np.asarray(abajo) * .7) if base == 'madera' else mez(np.asarray(abajo) * .75, np.asarray(abajo) * 1.15, ruido(P, .03, 3, 5))
        sal = paso(c['filo'] * .62 + ruido(P, .055, 4, 7) * .62 + (gasto - .5) * .5, .8, .92); q = mez(q, bajo, sal); pol = paso(c['N'][:, 1], .5, 1) * paso(g, .3, .8) * .22; return mez(q, (150, 138, 112), pol)
    return m
def hierro(col=(62, 58, 53), oxido=(112, 70, 44), ox=.35, pulido=.5):
    def m(c):
        P = c['P']; g = ruido(P, .16, 4, 1); f = ruido(P, .018, 3, 2); q = np.asarray(col, float) * (.78 + .34 * g + .22 * (f - .5))[:, None]; o = paso(ruido(P, .07, 4, 3) + .35 * c['rincon'] + .12 * (f - .5), .86 - .5 * ox, 1.06 - .5 * ox); q = mez(q, np.asarray(oxido) * (.72 + .5 * f)[:, None], o * .8); w = c['filo'] * paso(ruido(P, .04, 3, 6), .22, .62) * pulido; return mez(q, (158, 150, 136), w)
    return m
def metal(col=(150, 118, 66), sucio=(66, 56, 38)):
    def m(c): P = c['P']; g = ruido(P, .06, 4, 1); f = ruido(P, .01, 3, 2); q = mez(sucio, col, np.clip(.35 + .7 * g + .25 * (f - .5) - .5 * c['rincon'] + .35 * c['filo'], 0, 1)); return q * (1 + .18 * c['N'][:, 1:2])
    return m
def goma(c):
    P = c['P']; g = ruido(P, .12, 4, 1); f = ruido(P, .012, 3, 2); q = np.array([48., 45, 41]) * (.8 + .32 * g + .2 * (f - .5))[:, None]; return mez(q, (118, 104, 82), paso(ruido(P, .09, 4, 4) + .3 * c['filo'], .62, .98) * .42)
def soga(col=(176, 152, 110)):
    def m(c): a, b = c['T'].T; w = c['L'][1]; h = np.abs(((a / (w * .85) + b / w * 3) % 1) - .5) * 2; f = ruido(np.c_[a * 6 + b * 9, b * 60, np.full(len(a), c['s'])], .1, 3); return np.asarray(col, float) * (.42 + .7 * np.sqrt(np.maximum(1 - h ** 3, 0)) + .3 * (f - .5))[:, None] * (.85 + .25 * ruido(c['P'], .15, 2))[:, None]
    return m
def liso(col, var=.18, e=.06):
    def m(c): return np.asarray(col, float) * (1 + var * (ruido(c['P'], e, 4, 1) - .5) * 2)[:, None]
    return m
def imagen(im, base=None):
    """cartel: la imagen cubre la hoja; donde es transparente se ve el material base"""
    im = np.asarray(im.convert('RGBA'), 'f4')
    def m(c):
        v = 1 - c['T'][:, 0] / c['L'][0]; u = c['T'][:, 1] / c['L'][1]; h, w = im.shape[:2]; k = [np.clip(v, 0, 1) * (h - 1), np.clip(u, 0, 1) * (w - 1)]; q = np.stack([map_coordinates(im[..., i], k, order=1, mode='nearest') for i in range(4)], 1); a = q[:, 3] / 255; r = q[:, :3] * (.9 + .16 * ruido(c['P'], .08, 4, 1))[:, None]; return r if base is None else mez(base(c), 0, a) + r * a[:, None]
    return m

def hornea(hojas, nube, dpm, vecino=None, n=72):
    """hojas de una pieza (sin repetir id) -> {id: (imagen, máscara)}. nube: puntos de la pieza entera para la sombra"""
    V = np.concatenate([h.V for h in hojas]); w = suelda(V); o = 0; W = {}; nh = len(hojas); G = []
    for h in hojas: G.append(w[o:o + len(h.V)][h.F]); o += len(h.V)
    # aristas: ángulo entre caras y si es filo o rincón
    F = np.concatenate(G); q = np.zeros((w.max() + 1, 3)); q[w] = V; t = q[F]; fn = nor(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])); ce = t.mean(1); E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); ca = np.tile(np.arange(len(F)), 3); K = np.minimum(E[:, 0], E[:, 1]) * (w.max() + 1) + np.maximum(E[:, 0], E[:, 1]); od = np.argsort(K, kind='stable'); k2 = K[od]; ig = np.where(k2[1:] == k2[:-1])[0]; a, b = ca[od[ig]], ca[od[ig + 1]]; an = np.einsum('ij,ij->i', fn[a], fn[b]); cx = np.einsum('ij,ij->i', fn[a], ce[b] - ce[a]); viva = an < np.cos(np.radians(24)); tipo = {}
    for i in np.where(viva)[0]: tipo[k2[ig[i]]] = 1 if cx[i] < 0 else -1
    R = []; ini = 0; Vo = 0
    for h, g in zip(hojas, G):
        d = dpm * h.dens; T = h.T * d; wh = np.ceil(T.max(0)).astype(int) + 1; no = normales(h.V, h.F, h.ang); A = np.concatenate([h.V[h.F], no, h.T[h.F]], 2); x, y, Z, k = trama(T[h.F][..., ::-1], A, 1.); m = (x >= 0) & (y >= 0) & (x < wh[1]) & (y < wh[0]); x, y, Z = x[m], y[m], Z[m]; mk = {1: np.ones(wh, bool), -1: np.ones(wh, bool)}
        for j in range(3):
            e0, e1 = g[:, j], g[:, (j + 1) % 3]; ks = np.minimum(e0, e1) * (w.max() + 1) + np.maximum(e0, e1)
            for f in np.where(np.isin(ks, list(tipo)))[0] if tipo else []: p, r = T[h.F[f, j]], T[h.F[f, (j + 1) % 3]]; s = np.linspace(0, 1, int(np.linalg.norm(r - p)) + 2)[:, None]; l = np.round(p + (r - p) * s).astype(int); mk[tipo[ks[f]]][np.clip(l[:, 0], 0, wh[0] - 1), np.clip(l[:, 1], 0, wh[1] - 1)] = False
        ds = {s: distance_transform_edt(mk[s])[y, x] / d if not mk[s].all() else np.full(len(x), 9.) for s in mk}; c = dict(P=Z[:, :3], N=nor(Z[:, 3:6]), T=Z[:, 6:8], L=np.maximum(h.T.max(0), 1e-6), s=h.id * .618 % 7, filo=np.exp(-ds[1] / .006), rincon=np.exp(-ds[-1] / .014)); R.append((h, x, y, wh, c, d))
    P = np.concatenate([r[4]['P'] for r in R]); N = np.concatenate([r[4]['N'] for r in R]); ao = sombra(P, N, nube, n); S = {}; o = 0
    for h, x, y, wh, c, d in R:
        c['ao'] = ao[o:o + len(x)]; o += len(x); cl = isinstance(h.mat, tuple); q = vecino(h.mat[1](c['P']), c['P']) if cl else h.mat(c); s = (.8 + .25 * c['ao']) if cl else 1. if getattr(h.mat, 'plano', 0) else (.42 + .66 * c['ao'] ** .85) * (.95 + .09 * c['N'][:, 1]) * (1 - .22 * c['rincon']); q = np.clip(q * np.reshape(s, (-1, 1)), 0, 255); im = np.zeros((*wh, 3), 'f4'); ma = np.zeros(wh, bool); im[y, x] = q; ma[y, x] = True; S[h.id] = (im, ma, d)
    return S

def acomoda(masc, lado, celda=8, alto=None):
    """ubica máscaras de texeles sin pisarse (primero las grandes, lo más arriba posible). masc: lista de matrices bool; devuelve [(y, x)]"""
    from numpy.fft import rfft2, irfft2
    n = lado // celda; oc = np.zeros((n, n), bool); L = []
    for m in masc: h, w = (-(-s // celda) for s in m.shape); q = np.zeros((h * celda, w * celda), bool); q[:m.shape[0], :m.shape[1]] = m; L.append(q.reshape(h, celda, w, celda).any((1, 3)))
    R = [None] * len(L); fo = None; pes = np.add.outer(np.arange(n) * 1., np.arange(n) * .35)
    for i in sorted(range(len(L)), key=lambda i: (-max(L[i].shape) * min(L[i].shape))):
        q = L[i]; h, w = q.shape
        if h > n or w > n: raise ValueError('hoja más grande que la textura %s' % (masc[i].shape,))
        if q.size <= 16:   # chicas: se prueban directo
            s = np.zeros((n - h + 1, n - w + 1), bool)
            for a, b in zip(*np.where(q)): s |= oc[a:a + n - h + 1, b:b + n - w + 1]
        else: s = irfft2(rfft2(oc.astype('f4')) * np.conj(rfft2(q.astype('f4'), (n, n))), (n, n))[:n - h + 1, :n - w + 1] > .5
        if s.all(): raise ValueError('no entra: faltan %d hojas, ocupado %.2f' % (sum(r is None for r in R), oc.mean()))
        c = np.where(s, 1e9, pes[:s.shape[0], :s.shape[1]]); a, b = np.unravel_index(c.argmin(), c.shape); oc[a:a + h, b:b + w] |= q; R[i] = (a * celda, b * celda)
    print('  textura ocupada %.1f %%' % (oc.mean() * 100)); return R
def extiende(im, lleno, n=24):
    """los bordes de cada isla se estiran para que no asome el fondo de lejos"""
    i = distance_transform_edt(~lleno, return_distances=False, return_indices=True); return im[i[0], i[1]]
