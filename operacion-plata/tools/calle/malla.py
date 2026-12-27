"""Malla original de Tripo: separar, cortar con planos, tapar y enderezar. La usa tools/corrige_ciudad.py"""
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

# pieza: centro (y, z) en la plancha, escala, giro en grados y corrimiento. Es la misma cuenta de tools/plancha.py, ya resuelta
PLANCHA = {'k_horno': ((.358, .334), 5.1, 6, (-1.06295, -1.118816, -1.575055)), 'k_pozo': ((.337, -.015), 7.7, 14.5, (.497807, -1.378777, .001795)), 'k_buzon': ((.328, -.267), 4.86, 9, (1.247875, -.823409, 1.11634)),
           'k_surtidor': ((-.003, .272), 7.22, 6, (-2.282502, 1.321219, -1.718447)), 'k_sulky': ((-.031, .018), 6.36, 81.5, (-.026484, .83838, .107929)), 'k_moto': ((-.058, -.273), 4.6, 75, (1.482094, .754481, -.667464)),
           'k_zorra': ((-.392, .314), 5.5, 0, (-1.200942, 2.736578, -1.724921)), 'k_carrete': ((-.361, -.028), 3.27, 1, (-.11025, 1.623028, .095004)), 'k_armon': ((-.37, -.31), 5.5, 11, (1.098597, 2.708541, 1.406914))}

def nor(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def suelda(V, e=2e-5): return np.unique(np.round(V / e).astype(np.int64), axis=0, return_inverse=True)[1].ravel()

class Malla:
    """V posiciones, U textura (0 a 1 en la plancha original), F triángulos"""
    def __init__(s, V, U, F): s.V, s.U, s.F = np.asarray(V, float), np.asarray(U, float), np.asarray(F, int)
    def copia(s): return Malla(s.V.copy(), s.U.copy(), s.F.copy())
    def limpia(s):
        v, i = np.unique(s.F, return_inverse=True); return Malla(s.V[v], s.U[v], i.reshape(-1, 3))
    def cen(s): return s.V[s.F].mean(1)
    def deja(s, m): return Malla(s.V, s.U, s.F[m]).limpia()
    def quita(s, m): return s.deja(~m)
    def deforma(s, f): return Malla(f(s.V.copy()), s.U, s.F)
    def sueltas(s):
        """número de parte suelta de cada triángulo, de mayor a menor"""
        w = suelda(s.V); G = w[s.F]; n = w.max() + 1; _, l = connected_components(coo_matrix((np.ones(len(G) * 2), (np.r_[G[:, 0], G[:, 1]], np.r_[G[:, 1], G[:, 2]])), (n, n)), False); l = l[G[:, 0]]; c = np.bincount(l); o = np.empty(len(c), int); o[np.argsort(-c)] = np.arange(len(c)); return o[l]
    def corta(s, n, d):
        """queda lo que cumple n·p >= d; los triángulos cruzados se parten justo en el plano"""
        n = nor(np.asarray(n, float)); h = s.V @ n - d; h[np.abs(h) < 1e-6] = 0; T = s.F; p = h[T] >= 0; k = p.sum(1); V, U, F = [s.V], [s.U], [T[k == 3]]; b = len(s.V)
        for c in (1, 2):
            t, q = T[k == c], p[k == c]
            if not len(t): continue
            i = np.argmax(q == (c == 1), 1); t = np.stack([t[np.arange(len(t)), (i + j) % 3] for j in range(3)], 1)   # t0 queda solo de su lado
            P = []
            for j in (1, 2): a, e = t[:, 0], t[:, j]; w = (h[a] / (h[a] - h[e]))[:, None]; V.append(s.V[a] * (1 - w) + s.V[e] * w); U.append(s.U[a] * (1 - w) + s.U[e] * w); P.append(b + np.arange(len(t))); b += len(t)
            F += [np.stack([t[:, 0], P[0], P[1]], 1)] if c == 1 else [np.stack([P[0], t[:, 1], t[:, 2]], 1), np.stack([P[0], t[:, 2], P[1]], 1)]
        r = Malla(np.concatenate(V), np.concatenate(U), np.concatenate(F)); a = r.V[r.F]; return r.deja(np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1) > 1e-12)
    def bordes(s, mn=3):
        """contornos abiertos: lista de anillos de puntos"""
        w = suelda(s.V); q = np.zeros((w.max() + 1, 3)); q[w] = s.V; G = w[s.F]; E = np.concatenate([G[:, [0, 1]], G[:, [1, 2]], G[:, [2, 0]]]); K = E[:, 0] * (w.max() + 1) + E[:, 1]; R = E[:, 1] * (w.max() + 1) + E[:, 0]; E = E[~np.isin(K, R) & (E[:, 0] != E[:, 1])]; sig = {}
        for a, b in E: sig.setdefault(a, []).append(b)
        L = []
        while sig:
            a = next(iter(sig)); c = [a]
            while c[-1] in sig:
                l = sig[c[-1]]; b = l.pop()
                if not l: del sig[c[-1]]
                if b in c: k = c.index(b); L.append(q[c[k:]]); c = c[:k + 1]
                else: c.append(b)
        return [l for l in L if len(l) >= mn]
    def normales(s):
        w = suelda(s.V); t = s.V[s.F]; f = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); N = np.zeros((w.max() + 1, 3))
        for j in range(3): np.add.at(N, w[s.F[:, j]], f)
        return nor(N)[w]

def lee(D):
    """las nueve piezas de la plancha decodificada (tools/plancha_leer.cjs), en metros"""
    P = np.fromfile(D + '/pos.f32', 'f4').reshape(-1, 3).astype(float); U = np.fromfile(D + '/uv.f32', 'f4').reshape(-1, 2).astype(float); I = np.fromfile(D + '/idx.u32', 'u4').reshape(-1, 3).astype(int); M = Malla(P, U, I); l = M.sueltas(); R = {}; C = {}
    for c in range(l.max() + 1): q = P[I[l == c]].reshape(-1, 3); C[c] = (q.min(0) + q.max(0)) / 2
    for k, (e, s, g, t) in PLANCHA.items():
        c = min(C, key=lambda c: np.hypot(C[c][1] - e[0], C[c][2] - e[1])); m = M.deja(l == c); a = np.radians(g); co, si = np.cos(a), np.sin(a); V = m.V; m.V = np.stack([V[:, 0] * co + V[:, 2] * si, V[:, 1], -V[:, 0] * si + V[:, 2] * co], 1) * s + np.array(t); R[k] = m
    return R

def lleva(A, B, grado=3):
    """deformación suave que manda los puntos A a los B. 1: pareja (afín); 2 y 3: también cruces, para enderezar un cajón torcido por sus ocho esquinas"""
    A, B = np.asarray(A, float), np.asarray(B, float); c, e = A.mean(0), A.std(0).max()
    def b(p): x, y, z = ((p - c) / e).T; o = np.ones(len(p)); return np.stack([o, x, y, z] + ([x * y, y * z, x * z] if grado > 1 else []) + ([x * y * z] if grado > 2 else []), 1)
    M = np.linalg.lstsq(b(A), B, rcond=None)[0]; return lambda p: b(p) @ M
def gira(p, eje, g):
    a = np.radians(g); c, s = np.cos(a), np.sin(a); i, j = {'x': (1, 2), 'y': (2, 0), 'z': (0, 1)}[eje]; q = np.array(p, float); q[..., i], q[..., j] = p[..., i] * c - p[..., j] * s, p[..., i] * s + p[..., j] * c; return q
