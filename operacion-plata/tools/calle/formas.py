"""Piezas nuevas de la calle de 1938: revoluciones, tubos, barras y chapas, cada una con su desplegado en metros. FINO baja los lados y saca los detalles en la copia liviana"""
import itertools, numpy as np
from .malla import nor, suelda
Q = {'fino': True, 'tol': 1.}; _id = itertools.count(1)
def lados(n): return n if Q['fino'] else max(4, int(round(n * .42)))

def _ralea(p, tol):
    """Douglas-Peucker: índices de los puntos que hacen falta para no apartarse más de tol"""
    p = np.asarray(p, float); k = {0, len(p) - 1}; pila = [(0, len(p) - 1)]
    while pila:
        a, b = pila.pop()
        if b - a < 2: continue
        d = p[b] - p[a]; q = p[a + 1:b] - p[a]; l = d @ d; t = np.clip(q @ d / l, 0, 1) if l > 1e-12 else np.zeros(len(q)); e = np.linalg.norm(q - t[:, None] * d, axis=1); i = int(e.argmax())
        if e[i] > tol: c = a + 1 + i; k.add(c); pila += [(a, c), (c, b)]
    return sorted(k)
def _vuelta(r, tol, n, m): return min(lados(n), max(m, int(np.ceil(np.pi / np.arccos(1 - min(tol / max(r, 1e-6), .6))))))   # lados que alcanzan para un radio

class Hoja:
    ang = 42; tapa = False
    """una superficie con su recorte de textura. T: coordenadas en metros sobre la hoja; id: las copias con el mismo id comparten textura"""
    def __init__(s, V, T, F, mat, id=None, dens=1.): s.V, s.T, s.F, s.mat, s.id, s.dens = np.asarray(V, float), np.asarray(T, float), np.asarray(F, int), mat, id or next(_id), dens
    def mueve(s, f):
        return s._copia(f(s.V.copy()), s.F)
    def espejo(s, k): V = s.V.copy(); V[:, k] *= -1; return s._copia(V, s.F[:, ::-1])
    def _copia(s, V, F, id=0): h = Hoja(V, s.T, F, s.mat, s.id if id == 0 else id, s.dens); h.ang, h.tapa = s.ang, s.tapa; return h
def mueve(L, d=(0, 0, 0), eje=None, g=0, f=None):
    from .malla import gira
    return [h.mueve(lambda p: (gira(f(p) if f else p, eje, g) if eje else (f(p) if f else p)) + np.asarray(d, float)) for h in L]
def espejo(L, k=0): return [h.espejo(k) for h in L]
def propia(L):   # misma forma con textura propia
    return [h._copia(h.V, h.F, None) for h in L]

def reja(P, mat, al_reves=False, dens=1.):
    """malla de m x n puntos. T: largo por el recorrido de las filas y ancho por el de las columnas"""
    P = np.asarray(P, float); m, n = P.shape[:2]; a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).max(1))]; b = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2).max(0))]; T = np.stack(np.meshgrid(a, b, indexing='ij'), -1).reshape(-1, 2); k = np.arange(m * n).reshape(m, n); q = [k[:-1, :-1], k[1:, :-1], k[1:, 1:], k[:-1, 1:]]; q = [x.ravel() for x in q]
    F = np.r_[np.stack([q[0], q[1], q[2]], 1), np.stack([q[0], q[2], q[3]], 1)]; V = P.reshape(-1, 3); t = V[F]; F = F[np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) > 1e-10]; return Hoja(V, T, F[:, ::-1] if al_reves else F, mat, None, dens)
def torno(perfil, mat, n=32, eje='y', c=(0, 0, 0), dens=1., arco=(0, 360)):
    """perfil [(radio, altura)] de abajo hacia arriba por afuera"""
    p = np.asarray(perfil, float); m = lados(n)
    if not Q['fino']: p = p[_ralea(p, min(.0045 * Q['tol'], .22 * float(max(p[:, 0].max(), np.ptp(p[:, 1])))))]; m = _vuelta(p[:, 0].max() * abs(arco[1] - arco[0]) / 360, .0055 * Q['tol'], n, 5)
    t = np.radians(np.linspace(*arco, m + 1)); r, y = p[:, :1], p[:, 1:2]; X, Y, Z = r * np.cos(t), np.repeat(y, len(t), 1), r * np.sin(t); P = {'y': (X, Y, Z), 'x': (Y, Z, X), 'z': (Z, X, Y)}[eje]; return [reja(np.stack(P, -1) + np.asarray(c, float), mat, dens=dens)]
def curva(p, n=12):
    """Catmull-Rom por los puntos"""
    p = np.asarray(p, float); n = n if Q['fino'] else max(2, int(round(n * .45))); q = np.r_[2 * p[:1] - p[1:2], p, 2 * p[-1:] - p[-2:-1]]; R = []
    for i in range(1, len(q) - 2):
        t = np.linspace(0, 1, n, endpoint=False)[:, None]; a, b, c, d = q[i - 1:i + 3]; R.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.r_[np.concatenate(R), p[-1:]]
def _marco(p, arriba, cerrado=False):
    t = nor(np.gradient(p, axis=0)); 
    if cerrado: t[0] = t[-1] = nor(p[1] - p[-2])
    u = np.zeros_like(p); a = np.asarray(arriba, float); u[0] = nor(a - t[0] * (a @ t[0]))
    for i in range(1, len(p)): v = u[i - 1] - t[i] * (u[i - 1] @ t[i]); u[i] = nor(v)
    return u, np.cross(t, u), t
def tubo(p, r, mat, n=10, punta='redonda', arriba=(0, 1, .013), sec=None, dens=1., cerrado=False):
    """tubo por el camino p. r: radio o lista de radios; sec: contorno [(u, v)] en vez del círculo; punta: redonda, plana o None"""
    p = np.asarray(p, float); r = np.broadcast_to(np.asarray(r, float), (len(p),)).copy()
    if not Q['fino'] and len(p) > 2 and not cerrado: g = 1 if sec is None else float(np.abs(np.asarray(sec)).max()); k = _ralea(np.c_[p, r * g], (.006 if r.max() * g < .03 else .008) * Q['tol']); p, r = p[k], r[k]
    u, v, t = _marco(p, arriba, cerrado)
    if sec is None: a = np.linspace(0, 2 * np.pi, (lados(n) if Q['fino'] else 3 if r.max() < .0085 else 4 if r.max() < .017 else _vuelta(r.max(), .005 * Q['tol'], n, 5)) + 1); s = np.stack([np.cos(a), np.sin(a)], 1)
    else: s = np.asarray(sec, float); s = np.r_[s, s[:1]]
    C, E, UU, VV = list(p), list(r), list(u), list(v)
    if punta and not cerrado:
        m = [(.42, .82), (.72, .42), (.8, 0)] if Q['fino'] else [(.5, 0)]
        for o, sg in ((0, -1), (-1, 1)):
            ex = float(np.abs(s).max() * r[o]); X = []
            for (h, k) in m: X.append((p[o] + t[o] * sg * ex * h, r[o] * k))
            if punta == 'plana': X = [(p[o] + t[o] * sg * min(.004, ex * .12), r[o] * .93), (p[o] + t[o] * sg * min(.0045, ex * .13), 0)][0 if Q['fino'] else 1:]
            for q_, k in X:
                if o == 0: C.insert(0, q_); E.insert(0, k); UU.insert(0, u[0]); VV.insert(0, v[0])
                else: C.append(q_); E.append(k); UU.append(u[-1]); VV.append(v[-1])
    C, E, UU, VV = map(np.asarray, (C, E, UU, VV)); P = C[:, None] + E[:, None, None] * (UU[:, None] * s[None, :, :1] + VV[:, None] * s[None, :, 1:]); return [reja(P, mat, True, dens)]
def marco_sec(w, h, c):
    """contorno rectangular con chaflán c"""
    a, b = w / 2, h / 2; return [(a, -b + c), (a, b - c), (a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c), (-a + c, -b), (a - c, -b)]
def barra(p0, p1, w, h, mat, c=None, n=1, arriba=(0, 1, 0), fino=1., dens=1., panza=0.):
    """listón de w (al costado) por h (hacia arriba), con cantos matados. fino: cuánto afina hacia p1; panza: arco hacia arriba"""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float); n = n if Q['fino'] else 1 if not panza else max(2, n // 2); t = np.linspace(0, 1, n + 1)[:, None]; p = p0 + (p1 - p0) * t + np.asarray(arriba, float) * panza * np.sin(np.pi * t); c = min(w, h) * .12 if c is None else c
    s = [(b, a) for a, b in marco_sec(w, h, c)][::-1] if Q['fino'] else [(h / 2, -w / 2), (h / 2, w / 2), (-h / 2, w / 2), (-h / 2, -w / 2)][::1]
    return tubo(p, np.linspace(1, fino, n + 1), mat, punta='plana', arriba=arriba, sec=_antihorario(s), dens=dens)
def _antihorario(s):
    s = np.asarray(s, float); a = np.roll(s, -1, 0); return s if (s[:, 0] * a[:, 1] - a[:, 0] * s[:, 1]).sum() > 0 else s[::-1]
def losa(cont, e, mat, huecos=(), f=None, c=.0, canto=None, dens=1., fondo=True):
    """chapa recortada: contorno (x, y) en metros, espesor e hacia +z, con huecos. f lleva los puntos a su lugar; c: chaflán del frente"""
    from shapely.geometry import Polygon
    from shapely import constrained_delaunay_triangles as cdt
    if not Q['fino']: c = 0
    f = f or (lambda p: p); H = []; an = [_antihorario(cont)] + [_antihorario(h)[::-1] for h in huecos]
    def cara(pol, z, rev):
        V, F = [], []
        for t in cdt(pol).geoms: q = np.array(t.exterior.coords)[:3]; q = _antihorario(q); F.append([len(V) + i for i in range(3)]); V += list(q)
        V = np.array(V); F = np.array(F); v, i = np.unique(np.round(V, 7), axis=0, return_inverse=True); F = i.ravel()[F]; return Hoja(f(np.c_[v, np.full(len(v), z)]), v - v.min(0), F[:, ::-1] if rev else F, mat, None, dens)
    P = Polygon(an[0], an[1:]); P2 = P.buffer(-c, join_style=2) if c else P; H.append(cara(P2, e, False)); fondo and H.append(cara(P, 0, True))
    for i, a in enumerate(an):
        r = np.r_[a, a[:1]]; fi = [np.c_[r, np.full(len(r), z)] for z in (0, e - c)]
        if c: q = np.array((P2.exterior if i == 0 else P2.interiors[i - 1]).coords)[:-1]; q = q if (q[:, 0] * np.roll(q, -1, 0)[:, 1] - np.roll(q, -1, 0)[:, 0] * q[:, 1]).sum() * (1 if i == 0 else -1) > 0 else q[::-1]; q = q[[np.argmin(np.linalg.norm(q - x, axis=1)) for x in a]]; fi.append(np.c_[np.r_[q, q[:1]], np.full(len(r), e)])
        R = reja(np.array(fi), canto or mat, True, dens); R.V = f(R.V); H.append(R)
    return H
def disco(r, mat, c, eje='y', n=32, r0=0., sg=1, dens=1.):
    """cara plana redonda con desplegado plano"""
    t = np.linspace(0, 2 * np.pi, lados(n) + 1)[:-1]; m = len(t); x, y = np.cos(t), np.sin(t); T = np.r_[np.c_[x, y] * r, np.c_[x, y] * r0] if r0 else np.r_[np.c_[x, y] * r, [[0, 0]]]; i = np.arange(m); j = (i + 1) % m; F = np.r_[np.c_[i, j, j + m], np.c_[i, j + m, i + m]] if r0 else np.c_[i, j, np.full(m, m)]; h = np.zeros(len(T)); a, b = T.T; V = {'y': (b, h, a), 'x': (h, a, b), 'z': (a, b, h)}[eje]; return [Hoja(np.stack(V, 1) + np.asarray(c, float), T - T.min(0), F if sg > 0 else F[:, ::-1], mat, None, dens)]
def bulon(c, eje, sg, r, mat, h=None, tuerca=True):
    """cabeza de bulón con arandela; en la copia liviana no va"""
    if not Q['fino']: return []
    h = h or r * .8; L = torno([(r * 1.6, 0), (r * 1.6, h * .22), (r * 1.02, h * .22)], mat, 14, dens=.7) + torno([(r, h * .2), (r, h * .9), (r * .8, h), (0, h * 1.04)] if tuerca else [(r, h * .2), (r * .86, h * .75), (r * .5, h * 1.02), (0, h * 1.1)], mat, 6 if tuerca else 10, dens=.7)
    g = {('y', 1): lambda p: p, ('y', -1): lambda p: p * [1, -1, -1], ('x', 1): lambda p: p[:, [1, 2, 0]], ('x', -1): lambda p: p[:, [1, 2, 0]] * [-1, -1, 1], ('z', 1): lambda p: p[:, [2, 0, 1]], ('z', -1): lambda p: p[:, [2, 0, 1]] * [-1, 1, -1]}[(eje, sg)]; return mueve(L, c, f=g)
def une(*L): return [h for l in L for h in l]

def normales(V, F, grados=42):
    """normal por esquina con arista viva; devuelve (F, 3, 3)"""
    w = suelda(V); t = V[F]; f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); u = nor(f); G = w[F].ravel(); ca = np.repeat(np.arange(len(F)), 3); o = np.argsort(G, kind='stable'); g = G[o]; ini = np.searchsorted(g, G); fin = np.searchsorted(g, G, 'right'); k = fin - ini; e = np.repeat(np.arange(len(G)), k); q = np.repeat(ini, k) + np.arange(k.sum()) - np.repeat(np.r_[0, np.cumsum(k)[:-1]], k); c2 = ca[o[q]]; m = np.einsum('ij,ij->i', u[ca[e]], u[c2]) > np.cos(np.radians(np.broadcast_to(grados, (len(F),))[ca[e]])) - 1e-9; N = np.zeros((len(G), 3)); np.add.at(N, e[m], f[c2[m]]); return nor(N).reshape(-1, 3, 3)

def clona(dx=0, dy=0, dz=0, f=None):
    """color copiado de la malla original, corrido esa distancia"""
    return ('clona', f or (lambda p: p + np.array([dx, dy, dz], float)))
def tapas(m, mat=None):
    """cierra los agujeros que dejaron los cortes: cada contorno se aplana en su plano, se triangula y se devuelve a sus puntos"""
    from shapely.geometry import Polygon
    from shapely import constrained_delaunay_triangles as cdt
    L = []
    for r in m.bordes():
        c = r.mean(0); u, s, vt = np.linalg.svd(r - c); n = np.cross(r, np.roll(r, -1, 0)).sum(0); n = nor(n if np.linalg.norm(n) > 1e-12 else vt[2]); 
        if s[0] < 1e-3: continue
        x = nor(vt[0] - n * (vt[0] @ n)); y = np.cross(n, x); q = np.stack([(r - c) @ x, (r - c) @ y], 1); P = Polygon(q)
        if not P.is_valid: P = P.buffer(0)
        for g in getattr(P, 'geoms', [P]):
            if g.is_empty or g.area < 1e-7: continue
            V, F = [], []
            for t in cdt(g).geoms: k = np.array(t.exterior.coords)[:3]; k = _antihorario(k); F.append([len(V), len(V) + 1, len(V) + 2]); V += list(k)
            V = np.array(V); d = np.linalg.norm(V[:, None] - q[None], axis=2); j = d.argmin(1); W = np.where(d.min(1)[:, None] < 1e-6, r[j], c + V[:, :1] * x + V[:, 1:] * y); L.append(Hoja(W, V - V.min(0), np.array(F)[:, ::-1], mat or clona())); L[-1].tapa = True
    return L
def bisel(L, d, h):
    """cortes a lo largo de un lado de largo L para un relieve cuyo perfil cambia a las distancias d del borde"""
    a = np.asarray(d, float); m = np.linspace(a[-1], L - a[-1], (9 if Q['fino'] else 4))[1:-1]; return np.unique(np.r_[a, m, L - a])
def chapa_curva(R, a0, a1, y0, y1, d, h, mat, c=(0, 0), dens=1., eje=None):
    """chapa apoyada en un cilindro vertical de radio R(y), de frente a +z, entre los ángulos a0 y a1 (grados). El relieve sale h[i] a la distancia d[i] del borde"""
    R = R if callable(R) else (lambda y, r=R: np.full_like(y, r)); r0 = float(R(np.array([(y0 + y1) / 2]))[0]); W = np.radians(a1 - a0) * r0; u, v = bisel(W, d, h), bisel(y1 - y0, d, h); U, Y = np.meshgrid(u, v); k = np.interp(np.minimum(np.minimum(U, W - U), np.minimum(Y, y1 - y0 - Y)), d, h); t = np.radians(a0) + U / r0; r = R(y0 + Y) + k; return [reja(np.stack([c[0] + r * np.sin(t), y0 + Y, c[1] + r * np.cos(t)], -1), mat, True, dens)]
