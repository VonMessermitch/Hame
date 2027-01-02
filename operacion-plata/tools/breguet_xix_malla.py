"""Sólidos por programa para el Breguet XIX (tools/breguet_xix.py): lofts, tornos, tubos, placas con agujeros y cajas de canto matado.
   Marco: metros, x a la derecha del piloto, y arriba, morro a -z, avión en línea de vuelo.
   Cada pieza lleva un paño de desplegado en metros; las copias y los espejos comparten paño."""
import numpy as np
from scipy.spatial import Delaunay
from scipy.sparse import coo_matrix
V = lambda *a: np.array(a, float)
uni = lambda v: np.asarray(v, float) / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)

class Pieza:
    """P puntos, U desplegado en m, F triángulos, tipo de acabado, den densidad de textura, grupo de suavizado, quiebre en grados."""
    def __init__(s, P, U, F, tipo, den=1., grupo=None, quiebre=38., panio=None):
        s.P, s.U, s.F, s.tipo, s.den, s.quiebre = np.asarray(P, float), np.asarray(U, float), np.asarray(F, int), tipo, den, quiebre
        s.grupo = grupo or id(s); s.panio = panio or s      # panio: la pieza dueña del lugar en la lámina
        a = s.P[s.F]; k = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1) > 1e-10; s.F = s.F[k]
    def mueve(s, M=None, t=(0, 0, 0)):      # copia transformada, mismo paño
        M = np.eye(3) if M is None else np.asarray(M, float); return Pieza(s.P @ M.T + np.asarray(t, float), s.U, s.F if np.linalg.det(M) > 0 else s.F[:, ::-1], s.tipo, s.den, None, s.quiebre, s.panio)
    def espejo(s): q = s.mueve(np.diag([-1., 1, 1])); q.grupo = s.grupo; return q
def copia(L, M=None, t=(0, 0, 0)): return [p.mueve(M, t) for p in L]
def espejo(L): return [p.espejo() for p in L]
def ambos(L): return L + espejo(L)
def giro(eje, g):
    e, a = uni(eje), np.radians(g); K = np.array([[0, -e[2], e[1]], [e[2], 0, -e[0]], [-e[1], e[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def base_de(d):     # matriz con z local = d
    d = uni(d); u = uni(np.cross([0, 1, 0] if abs(d[1]) < .95 else [1, 0, 0], d)); return np.stack([u, np.cross(d, u), d], 1)

def rejilla(P, tipo, inv=False, den=1., grupo=None, quiebre=38.):    # P[m, n, 3]: m secciones de n puntos
    P = np.asarray(P, float); m, n = P.shape[:2]
    a = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).max(1))]; c = np.linalg.norm(np.diff(P, axis=1), axis=2); b = np.r_[0, np.cumsum(c[c.sum(1).argmax()])]
    U = np.stack(np.broadcast_arrays(a[:, None], b[None]), -1).reshape(-1, 2); i = (np.arange(m - 1)[:, None] * n + np.arange(n - 1)).ravel()
    F = np.r_[np.c_[i, i + 1, i + n + 1], np.c_[i, i + n + 1, i + n]]
    return Pieza(P.reshape(-1, 3), U, F[:, ::-1] if inv else F, tipo, den, grupo, quiebre)
def torno(perf, o, eje, n, tipo, den=1., a0=0., a1=360., quiebre=38.):   # perf: (radio, avance a lo largo del eje), creciente = cara hacia afuera
    B = base_de(eje); t = np.radians(np.linspace(a0, a1, n + 1)); q = np.asarray(perf, float)
    P = np.asarray(o, float) + (q[:, 0, None, None] * (np.cos(t)[:, None] * B[:, 0] + np.sin(t)[:, None] * B[:, 1])[None]) + q[:, 1, None, None] * B[:, 2]
    return rejilla(P, tipo, False, den, None, quiebre)
def disco(o, eje, r, n, tipo, den=1., r0=0.): return torno([(r, 0), (r0, 0)], o, eje, n, tipo, den)
def tubo(pts, r, n, tipo, den=1., tapas=True, fac=None, arriba=None, quiebre=38.):    # fac: aplasta la sección (perfil fuselado)
    p = np.asarray(pts, float); r = np.broadcast_to(np.asarray(r, float), (len(p),)); T = uni(np.gradient(p, axis=0)) if len(p) > 2 else uni(np.repeat((p[1] - p[0])[None], 2, 0))
    u = uni(np.cross(arriba, T[0])) if arriba is not None else base_de(T[0])[:, 0]; X = []; t = np.linspace(0, 2 * np.pi, n + 1); f1, f2 = fac or (1, 1)
    for i in range(len(p)):
        u = uni(u - T[i] * (u @ T[i])); w = np.cross(T[i], u); X.append(p[i] + r[i] * (f1 * np.cos(t)[:, None] * u + f2 * np.sin(t)[:, None] * w))
    if len(p) > 3 and np.allclose(p[0], p[-1]): X[-1] = X[0]
    L = [rejilla(np.array(X), tipo, False, den, None, quiebre)]
    if tapas:
        for X0, iv in ((X[0], 1), (X[-1], 0)):
            c = X0.mean(0); Q = np.r_[X0[:-1], c[None]]; B = base_de(T[0] if iv else T[-1]); F = np.c_[np.arange(n), np.roll(np.arange(n), -1), np.full(n, n)]
            L.append(Pieza(Q, (Q - c) @ B[:, :2], F[:, ::-1] if iv else F, tipo, den))
    return L
def varilla(a, b, r, n=4, tipo='acero', den=.35): return [tubo([a, b], r, n, tipo, den, False)[0]] if r < .0085 else tubo([a, b], r, n, tipo, den)
def caja(c, d, tipo, bis=0., M=None, den=1.):
    d = np.asarray(d, float) / 2; M = np.eye(3) if M is None else M; b = max(0., min(bis, *(d * .8))); P, U, F, V3 = [], [], [], {}; ox = 0; Q4 = ((-1, -1), (1, -1), (1, 1), (-1, 1))
    for e in range(3):
        for s in (-1, 1):
            u, w = (e + 1) % 3, (e + 2) % 3; k = len(P)
            for j, (a, g) in enumerate(Q4):
                q = np.zeros(3); q[e] = s * d[e]; q[u] = a * (d[u] - b); q[w] = g * (d[w] - b); P.append(q); U.append((ox + (a + 1) * d[u], (g + 1) * d[w])); S = [0, 0, 0]; S[e], S[u], S[w] = s, a, g; V3[(e, *S)] = k + j
            F += [(k, k + 1, k + 2), (k, k + 2, k + 3)] if s > 0 else [(k, k + 2, k + 1), (k, k + 3, k + 2)]; ox += 2 * d[u] + .004
    def tri(*t):
        q = np.array([P[i] for i in t]); n = np.cross(q[1] - q[0], q[2] - q[0]); t = t if n @ q.sum(0) > 0 else t[::-1]; m = len(P); P.extend(P[i] for i in t); U.extend([U[t[0]]] * 3); F.append((m, m + 1, m + 2))    # el bisel toma el color del borde
    if b:
        for e in range(3):
            u, w = (e + 1) % 3, (e + 2) % 3
            for a in (-1, 1):
                for g in (-1, 1):
                    S0, S1 = [0] * 3, [0] * 3; S0[u] = S1[u] = a; S0[w] = S1[w] = g; S0[e], S1[e] = -1, 1; A, B, C, D = V3[(u, *S0)], V3[(u, *S1)], V3[(w, *S1)], V3[(w, *S0)]; tri(A, B, C); tri(A, C, D)
        for a in (-1, 1):
            for g in (-1, 1):
                for h in (-1, 1): tri(V3[(0, a, g, h)], V3[(1, a, g, h)], V3[(2, a, g, h)])
    return [Pieza(np.array(P) @ np.asarray(M).T + np.asarray(c, float), U, F, tipo, den, None, 20)]
def dentro(Q, pol):
    x, y = Q[:, 0], Q[:, 1]; r = np.zeros(len(Q), bool)
    for (x0, y0), (x1, y1) in zip(pol, np.roll(pol, -1, 0)): r ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0 + 1e-15) + x0)
    return r
def denso(pol, paso):
    pol = np.asarray(pol, float); O = []
    for a, b in zip(pol, np.roll(pol, -1, 0)): n = max(1, int(np.ceil(np.linalg.norm(b - a) / paso - 1e-6))); O += [a + (b - a) * k / n for k in range(n)]
    return np.array(O)
def triangula(cont, huecos=(), extra=None):    # contornos densos, sin cruces
    Q = np.concatenate([cont, *huecos] + ([extra] if extra is not None and len(extra) else [])); D = Delaunay(Q).simplices; c = Q[D].mean(1); k = dentro(c, cont)
    for h in huecos: k &= ~dentro(c, h)
    D = D[k]; a = Q[D]; u, v = a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]; s = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]; k = abs(s) > 1e-9; D, s = D[k], s[k]; D[s < 0] = D[s < 0][:, ::-1]; return Q, D
def placa(cont, huecos, f, esp, tipo, paso=.06, den=1.):     # chapa con agujeros: f(Q) lleva el plano a 3D y devuelve (punto, normal)
    cs = [denso(cont, paso)] + [np.asarray(h, float) for h in huecos]; Q, D = triangula(cs[0], cs[1:]); P, N = f(Q); a = P[D]; n = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]).sum(0); iv = n @ N.mean(0) < 0
    L = [Pieza(P + N * esp / 2, Q, D[:, ::-1] if iv else D, tipo, den), Pieza(P - N * esp / 2, Q, D if iv else D[:, ::-1], tipo, den)]
    for j, q in enumerate(cs):
        s = np.sign(np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1])) * (1 if j == 0 else -1); q = np.r_[q, q[:1]]; p, m = f(q); g = rejilla(np.stack([p - m * esp / 2, p + m * esp / 2], 1), tipo, False, den, None, 50)
        e = q[1] - q[0]; p1, _ = f(q[:1] + uni(V(e[1], -e[0]))[None] * s * 1e-3); t = g.P[g.F[0]]
        if np.cross(t[1] - t[0], t[2] - t[0]) @ (p1 - p[:1])[0] < 0: g.F = g.F[:, ::-1]
        L.append(g)
    return L
def ovalo(c, a, b, n=20, e=2.4): t = np.linspace(0, 2 * np.pi, n, endpoint=False); return np.c_[c[0] + a * np.sign(np.cos(t)) * abs(np.cos(t)) ** (2 / e), c[1] + b * np.sign(np.sin(t)) * abs(np.sin(t)) ** (2 / e)]

def normales(L):    # por esquina, con quiebre; suaviza entre piezas del mismo grupo
    P = np.concatenate([p.P[p.F] for p in L]); G = np.concatenate([np.full(len(p.F), i) for i, p in enumerate(L)]); gid = {}; g = np.array([gid.setdefault(p.grupo, len(gid)) for p in L])[G]; q = np.cos(np.radians(np.array([p.quiebre for p in L])[G]))
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); un = uni(n); K = np.c_[np.round(P.reshape(-1, 3) / 2e-5).astype(np.int64), np.repeat(g, 3)]; _, ix = np.unique(K, axis=0, return_inverse=True); ix = ix.ravel(); nf = len(P)
    A = coo_matrix((np.ones(nf * 3), (np.arange(nf * 3), ix))).tocsr(); B = coo_matrix((np.ones(nf * 3), (ix, np.repeat(np.arange(nf), 3)))).tocsr(); M = (A @ B).tocoo(); fc = M.row // 3; ok = (un[fc] * un[M.col]).sum(1) >= q[fc] - 1e-6
    O = np.stack([np.bincount(M.row[ok], n[M.col[ok], k], nf * 3) for k in range(3)], 1); z = np.linalg.norm(O, axis=1) < 1e-14; O[z] = np.repeat(un, 3, 0)[z]; return uni(O), P
