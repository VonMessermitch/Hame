"""Herramientas de malla para tools/tripo_civiles.py: malla soldada (V, F) con textura y normal por esquina, que no abre costuras al partir ni al simplificar."""
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def lee(D):
    """DIR de tools/plancha_leer.cjs -> lista de personas sueltas (V, F, U por esquina, N por esquina), en los ejes de la plancha"""
    P = np.fromfile(D + '/pos.f32', 'f4').reshape(-1, 3).astype(float); N = np.fromfile(D + '/nor.f32', 'f4').reshape(-1, 3).astype(float); U = np.fromfile(D + '/uv.f32', 'f4').reshape(-1, 2).astype(float); I = np.fromfile(D + '/idx.u32', 'u4').reshape(-1, 3)
    _, w, inv = np.unique(np.round(P * 20000).astype(int), axis=0, return_index=True, return_inverse=True); J = inv.ravel()[I]; c = trozos(J, len(w))[J[:, 0]]; L = []
    for k in np.unique(c): v, f = np.unique(J[c == k], return_inverse=True); L.append((P[w[v]], f.reshape(-1, 3), U[I[c == k]], N[I[c == k]]))
    return L
def trozos(F, n): return connected_components(coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (n, n)), False)[1]
def cara_n(V, F): return np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
def normales(V, F):
    """una normal por punto, pesada por el ángulo de cada esquina"""
    n = unit(cara_n(V, F)); R = np.zeros_like(V)
    for j in range(3): a = unit(V[F[:, (j + 1) % 3]] - V[F[:, j]]); b = unit(V[F[:, (j + 2) % 3]] - V[F[:, j]]); np.add.at(R, F[:, j], n * np.arccos(np.clip((a * b).sum(1), -1, 1))[:, None])
    return unit(R)
def normales_filo(V, F, grados=55):
    """normal por esquina (nf, 3, 3): una arista más cerrada que «grados» queda viva"""
    g = unit(cara_n(V, F)); a = np.stack([np.arccos(np.clip((unit(V[F[:, (j + 1) % 3]] - V[F[:, j]]) * unit(V[F[:, (j + 2) % 3]] - V[F[:, j]])).sum(1), -1, 1)) for j in range(3)], 1).ravel(); v = F.ravel(); c = np.arange(len(v)); G = coo_matrix((np.ones(len(v)), (v, c)), (len(V), len(v))).tocsr(); X = (G.T @ G).tocoo(); i, j = X.row, X.col
    ok = (g[i // 3] * g[j // 3]).sum(1) > np.cos(np.radians(grados)); i, j = i[ok], j[ok]; R = np.zeros((len(v), 3)); np.add.at(R, i, g[j // 3] * a[j, None]); return unit(R).reshape(-1, 3, 3)
def vecinos(F, n):
    a = np.r_[F[:, 0], F[:, 1], F[:, 2]]; b = np.r_[F[:, 1], F[:, 2], F[:, 0]]; G = coo_matrix((np.ones(len(a) * 2), (np.r_[a, b], np.r_[b, a])), (n, n)).tocsr(); G.data[:] = 1; return G
def alisa(V, F, peso, veces=2, f=.5, m=-.53):
    """Taubin: saca facetas sin encoger. peso 0..1 por punto"""
    G = vecinos(F, len(V)); g = np.maximum(np.asarray(G.sum(1)).ravel(), 1)[:, None]; V = V.copy()
    for _ in range(veces):
        for q in (f, m): V += (G @ V / g - V) * q * peso[:, None]
    return V
def parte(V, F, A, marca, curva=1., donde=None):
    """parte en dos las aristas marcadas (marca: función de los índices de las puntas) y curva el punto nuevo con las normales (triángulos PN). A: atributos por esquina (nf, 3, k). donde(a, b): en qué lugar de la arista, 0..1; si no, al medio"""
    n = len(V); e = np.sort(np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2), 1); k, i = np.unique(e, axis=0, return_inverse=True); i = i.reshape(-1, 3); on = marca(k[:, 0], k[:, 1]); id_ = np.full(len(k), -1); id_[on] = n + np.arange(on.sum())
    N = normales(V, F); a, b = V[k[on, 0]], V[k[on, 1]]; na, nb = N[k[on, 0]], N[k[on, 1]]; d = b - a; m = (a + b) / 2 + curva * ((nb * (d * nb).sum(1)[:, None]) - (na * (d * na).sum(1)[:, None])) / 8
    r = np.full(len(k), .5)
    if donde is not None: r[on] = donde(k[on, 0], k[on, 1]); m = a + d * r[on, None]
    X, Y = [], []; M = id_[i]; q = np.where(F < np.roll(F, -1, 1), r[i], 1 - r[i])[..., None]; Am = A * (1 - q) + np.roll(A, -1, 1) * q
    for t in range(len(F)):
        f, h, q, r = F[t], M[t], A[t], Am[t]; c = [j for j in range(3) if h[j] >= 0]
        if not c: X.append(f); Y.append(q); continue
        if len(c) == 3: X += [(f[0], h[0], h[2]), (h[0], f[1], h[1]), (h[2], h[1], f[2]), (h[0], h[1], h[2])]; Y += [(q[0], r[0], r[2]), (r[0], q[1], r[1]), (r[2], r[1], q[2]), (r[0], r[1], r[2])]; continue
        if len(c) == 1: j = c[0]; u, v, w = j, (j + 1) % 3, (j + 2) % 3; X += [(f[u], h[u], f[w]), (h[u], f[v], f[w])]; Y += [(q[u], r[u], q[w]), (r[u], q[v], q[w])]; continue
        j = [j for j in range(3) if h[j] < 0][0]; u, v, w = j, (j + 1) % 3, (j + 2) % 3   # u-v entera; v-w y w-u partidas
        X += [(h[v], f[w], h[w]), (f[u], f[v], h[v]), (f[u], h[v], h[w])]; Y += [(r[v], q[w], r[w]), (q[u], q[v], r[v]), (q[u], r[v], r[w])]
    return np.r_[V, m], np.array(X), np.array(Y)
def quita(V, F, A, saca):
    """borra los puntos «saca» y tapa cada agujero con un abanico; el tapón usa la textura del borde"""
    mal = saca[F].any(1); G, B = F[~mal], A[~mal]; bo = {}
    for t in np.where(mal)[0]:
        for j in range(3):
            a, b = F[t, j], F[t, (j + 1) % 3]
            if not saca[a] and not saca[b]: bo[(a, b)] = (A[t, j], A[t, (j + 1) % 3])
    vivos = set(map(tuple, np.stack([F[mal], np.roll(F[mal], -1, 1)], 2).reshape(-1, 2))); bo = {e: x for e, x in bo.items() if (e[1], e[0]) not in vivos}; sig = {}   # aristas del borde del agujero
    for a, b in bo: sig.setdefault(a, []).append(b)
    X, Y, N = [], [], []
    while sig:
        a = next(iter(sig)); L = [a]
        while True:
            b = sig[L[-1]].pop(); 
            if not sig[L[-1]]: del sig[L[-1]]
            if b == a: break
            L.append(b)
        c = len(V) + len(N); N.append(V[L].mean(0)); u0 = bo[(L[0], L[1])][0]
        for i, p in enumerate(L): q = L[(i + 1) % len(L)]; x, y = bo[(p, q)]; X.append((p, q, c)); Y.append((x, y, (x + y) / 2))
    V = np.r_[V, np.array(N).reshape(-1, 3)]; F = np.r_[G, np.array(X, int).reshape(-1, 3)]; A = np.r_[B, np.array(Y).reshape(-1, 3, A.shape[2])]; v, f = np.unique(F, return_inverse=True); return V[v], f.reshape(-1, 3), A, len(N)
def raster(X, ats, w, h, Z=None):
    """dibuja triángulos (nt, 3, 2) en píxeles interpolando ats (nt, 3, k). Con Z (nt, 3) gana el más alto. Devuelve imagen y máscara"""
    k = ats.shape[2]; O = np.zeros((h, w, k), 'f4'); M = np.zeros((h, w), bool); ZB = np.full((h, w), -1e9, 'f4')
    lo = np.floor(X.min(1) - 1).astype(int); hi = np.ceil(X.max(1) + 1).astype(int)
    for t in range(len(X)):
        x0, y0 = max(lo[t, 0], 0), max(lo[t, 1], 0); x1, y1 = min(hi[t, 0], w - 1), min(hi[t, 1], h - 1)
        if x1 < x0 or y1 < y0: continue
        a, b, c = X[t]; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        px = np.arange(x0, x1 + 1) + .5; py = (np.arange(y0, y1 + 1) + .5)[:, None]; v = ((px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])) / d; q = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / d; u = 1 - v - q; ins = (u >= -1e-6) & (v >= -1e-6) & (q >= -1e-6)
        if not ins.any(): continue
        s = np.s_[y0:y1 + 1, x0:x1 + 1]
        if Z is not None: z = u * Z[t, 0] + v * Z[t, 1] + q * Z[t, 2]; ins &= z > ZB[s]; ZB[s][ins] = z[ins]
        O[s][ins] = u[ins][:, None] * ats[t, 0] + v[ins][:, None] * ats[t, 1] + q[ins][:, None] * ats[t, 2]; M[s] |= ins
    return O, M
def toma(T, u, v):
    """textura (h, w, c) en 0..1, bilineal; u, v con origen arriba a la izquierda"""
    h, w = T.shape[:2]; x = np.clip(u * w - .5, 0, w - 1.001); y = np.clip(v * h - .5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); a, b = (x - i)[..., None], (y - j)[..., None]; i1, j1 = np.minimum(i + 1, w - 1), np.minimum(j + 1, h - 1)
    return (T[j, i] * (1 - a) + T[j, i1] * a) * (1 - b) + (T[j1, i] * (1 - a) + T[j1, i1] * a) * b
def vertices(V, F, U, N):
    """de esquinas a puntos con textura propia, para el GLB"""
    c = np.c_[F.ravel(), np.round(U.reshape(-1, 2) * 1e6), np.round(N.reshape(-1, 3) * 50)]; _, i, inv = np.unique(c, axis=0, return_index=True, return_inverse=True); return V[F.ravel()[i]], N.reshape(-1, 3)[i], U.reshape(-1, 2)[i], inv.reshape(-1, 3)
