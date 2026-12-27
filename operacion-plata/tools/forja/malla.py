"""FORJA · operaciones de malla para llevar un cuerpo de pocos triángulos a uno esculpido, sin perder esqueleto, pesos ni desplegado.
   Una malla es un dict: P posiciones, U uv, S pesos densos (n x huesos), C color (n x 3), F triángulos. Todo numpy."""
import numpy as np
def une(P, tol=1e4):   # número de punto soldado: los dos lados de una costura comparten número
    _, w = np.unique(np.round(P * tol).astype(np.int64), axis=0, return_inverse=True); return w.ravel()
def toma(M, f):   # submalla con esos triángulos
    v, i = np.unique(M['F'][f], return_inverse=True); return dict({k: M[k][v] for k in M if k != 'F'}, F=i.reshape(-1, 3))
def junta(L):
    n = 0; F = []
    for m in L: F.append(m['F'] + n); n += len(m['P'])
    return dict({k: np.concatenate([m[k] for m in L]) for k in L[0] if k != 'F'}, F=np.concatenate(F))
def partes(M):   # trozos sueltos, contando soldadas las costuras
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    w = une(M['P']); f = w[M['F']]; a = np.concatenate([f[:, 0], f[:, 1]]); b = np.concatenate([f[:, 1], f[:, 2]]); _, c = connected_components(coo_matrix((np.ones(len(a)), (a, b)), shape=(w.max() + 1,) * 2), directed=False)
    return [toma(M, c[f[:, 0]] == k) for k in np.unique(c[f[:, 0]])]
def normales(P, F, filo=None, w=None):   # normal por esquina (nf x 3 x 3); con filo (grados), una arista más cerrada que eso queda viva
    w = une(P) if w is None else w; f = w[F]; A = P[F]; N = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); L = np.linalg.norm(N, axis=1, keepdims=True); n = N / np.maximum(L, 1e-12)
    ang = np.stack([np.arccos(np.clip(np.einsum('ij,ij->i', *[(lambda d: d / np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-12))(A[:, (j + s) % 3] - A[:, j]) for s in (1, 2)]), -1, 1)) for j in range(3)], 1)
    if filo is None:
        S = np.zeros((w.max() + 1, 3)); [np.add.at(S, f[:, j], n * ang[:, j:j + 1]) for j in range(3)]; S /= np.maximum(np.linalg.norm(S, axis=1, keepdims=True), 1e-12); return S[f]
    co = np.cos(np.radians(filo)); v = f.ravel(); o = np.argsort(v, kind='stable'); c0 = np.searchsorted(v[o], np.arange(w.max() + 2)); R = np.zeros((len(v), 3)); fi = o // 3; an = ang.ravel()[o]
    m = np.diff(c0); 
    for k in np.unique(m[m > 0]):   # vértices con la misma cantidad de caras, todos juntos
        q = np.where(m == k)[0]; ix = c0[q][:, None] + np.arange(k); nn = n[fi[ix]]; pe = (np.einsum('aik,ajk->aij', nn, nn) > co) * an[ix][:, None, :]; r = np.einsum('aij,ajk->aik', pe, nn); R[o[ix]] = r / np.maximum(np.linalg.norm(r, axis=2, keepdims=True), 1e-12)
    return R.reshape(-1, 3, 3)
def subdivide(M, largo, filo=55, vueltas=8, curva=1.):
    """Parte las aristas más largas que «largo» (número o función de los puntos) y curva el punto medio con las normales de las puntas (triángulos PN). No abre costuras."""
    M = dict(M)
    for _ in range(vueltas):
        P, F = M['P'], M['F']; w = une(P); N = normales(P, F, filo, w); f = w[F]; E = []; D = []; X = []
        for j in range(3): a, b = F[:, j], F[:, (j + 1) % 3]; na, nb = N[:, j], N[:, (j + 1) % 3]; d = P[b] - P[a]; X.append(-((d * na).sum(1)[:, None] * na - (d * nb).sum(1)[:, None] * nb) / 8 * curva); D.append(np.linalg.norm(d, axis=1)); E.append(np.sort(np.stack([f[:, j], f[:, (j + 1) % 3]], 1), 1))
        E = np.concatenate(E); D = np.concatenate(D); X = np.concatenate(X); k, e = np.unique(E[:, 0] * (w.max() + 1) + E[:, 1], return_inverse=True); me = np.zeros((len(k), 3)); np.add.at(me, e, X); me /= np.bincount(e)[:, None]
        a = np.concatenate([F[:, j] for j in range(3)]); b = np.concatenate([F[:, (j + 1) % 3] for j in range(3)]); li = largo((P[a] + P[b]) / 2) if callable(largo) else largo; pa = np.zeros(len(k), bool); np.logical_or.at(pa, e, D > li)
        if not pa.any(): break
        u, iu = np.unique(np.sort(np.stack([a, b], 1), 1), axis=0, return_inverse=True); iu = iu.ravel(); eu = np.zeros(len(u), int); eu[iu] = e; si = pa[eu]; nu = np.full(len(u), -1); nu[si] = len(P) + np.arange(si.sum()); q = u[si]
        for c in M:
            if c != 'F': v = (M[c][q[:, 0]] + M[c][q[:, 1]]) / 2; M[c] = np.concatenate([M[c], v + me[eu[si]] if c == 'P' else v])
        m = nu[iu].reshape(3, -1).T; O = []; h = m >= 0; t = h.sum(1); O.append(F[t == 0]); G = F[t == 3]; z = m[t == 3]; O += [np.stack(s, 1) for s in ((G[:, 0], z[:, 0], z[:, 2]), (z[:, 0], G[:, 1], z[:, 1]), (z[:, 2], z[:, 1], G[:, 2]), (z[:, 0], z[:, 1], z[:, 2]))]
        for j in range(3):
            r = [j, (j + 1) % 3, (j + 2) % 3]; s = (t == 1) & h[:, j]; A, B, K = (F[s][:, i] for i in r); x = m[s][:, j]; O += [np.stack([A, x, K], 1), np.stack([x, B, K], 1)]
            s = (t == 2) & ~h[:, r[2]]; A, B, K = (F[s][:, i] for i in r); x, y = m[s][:, r[0]], m[s][:, r[1]]; O += [np.stack([x, B, y], 1), np.stack([A, x, y], 1), np.stack([A, y, K], 1)]
        M['F'] = np.concatenate(O)
    return M
def vecinos(P, F, w=None):
    from scipy.sparse import coo_matrix; w = une(P) if w is None else w; f = w[F]; n = w.max() + 1; a = np.concatenate([f[:, i] for i in (0, 1, 2, 1, 2, 0)]); b = np.concatenate([f[:, i] for i in (1, 2, 0, 0, 1, 2)]); m = a != b; G = coo_matrix((np.ones(m.sum()), (a[m], b[m])), shape=(n, n)).tocsr(); B = G.copy(); bo = np.zeros(n, bool); B = B.tocoo(); bo[B.row[B.data == 1]] = 1; G.data[:] = 1; return w, G, bo
def G_all(F, w, n):
    from scipy.sparse import coo_matrix
    f = w[F]; a = np.concatenate([f[:, 0], f[:, 1], f[:, 2]]); b = np.concatenate([f[:, 1], f[:, 2], f[:, 0]]); G = coo_matrix((np.ones(len(a) * 2), (np.r_[a, b], np.r_[b, a])), shape=(n, n)).tocsr(); G.data[:] = 1; return G, np.asarray(G.sum(1)).ravel()
def suaviza(M, veces, fuerza=.5, fijo=None, achica=0.53):   # Taubin: alisa sin encoger. fijo: 0..1 por vértice
    P = M['P']; w, G, bo = vecinos(P, M['F']); n = w.max() + 1; W = np.zeros((n, 3)); W[w] = P; q = np.ones(n) * fuerza; q[bo] = 0
    if fijo is not None: r = np.zeros(n); np.maximum.at(r, w, fijo); q *= 1 - r
    g = np.maximum(np.asarray(G.sum(1)).ravel(), 1)
    if bo.any():   # el borde se alisa sólo a lo largo de sí mismo: puños y ruedos quedan redondos
        f = w[M['F']]; e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); u = u[c == 1]; from scipy.sparse import coo_matrix
        Gb = coo_matrix((np.ones(len(u) * 2), (np.r_[u[:, 0], u[:, 1]], np.r_[u[:, 1], u[:, 0]])), shape=(n, n)).tocsr(); gb = np.asarray(Gb.sum(1)).ravel(); b2 = (gb == 2) * (1. if fijo is None else 1 - r)
        from scipy.sparse.csgraph import connected_components; W0 = W.copy(); co = connected_components(Gb)[1]
        for i in range(veces * 4): W = W + (Gb @ W / np.maximum(gb, 1)[:, None] - W) * (b2 * .5)[:, None]
        for c in np.unique(co[b2 > 0]):   # cada aro conserva su tamaño
            ar = (co == c) & (gb == 2); m0, m1 = W0[ar].mean(0), W[ar].mean(0); W[ar] = m1 + (W[ar] - m1) * (np.linalg.norm(W0[ar] - m0, axis=1).mean() / np.linalg.norm(W[ar] - m1, axis=1).mean())
        dl = W - W0; ab_ = gb > 0; Gt, gt = G_all(M['F'], w, n); fr = dl.copy()
        for i in range(14): fr = np.where(ab_[:, None], dl, .93 * (Gt @ fr) / np.maximum(gt, 1)[:, None])   # y la tela de al lado lo acompaña
        W = W0 + fr
    for i in range(veces * 2): W = W + (G @ W / g[:, None] - W) * (q if i % 2 == 0 else -q * (achica / .5))[:, None]
    M['P'] = W[w]; return M
def grosor(M, largo=.004, adentro=.012, filtro=None):   # dobla el borde de la tela hacia adentro: ruedos, puños y cuello dejan de ser una hoja sin espesor
    P, F = M['P'], M['F']; w = une(P); N = normales(P, F, 80, w); f = w[F]; nv = np.zeros((len(P), 3)); np.add.at(nv, F.ravel(), N.reshape(-1, 3)); nv /= np.maximum(np.linalg.norm(nv, axis=1, keepdims=True), 1e-9)
    e = np.concatenate([np.stack([F[:, j], F[:, (j + 1) % 3]], 1) for j in range(3)]); s = np.sort(w[e], 1); k, i, c = np.unique(s[:, 0] * (w.max() + 1) + s[:, 1], return_inverse=True, return_counts=True); b = e[c[i.ravel()] == 1]
    if filtro is not None: b = b[filtro((P[b[:, 0]] + P[b[:, 1]]) / 2)]
    if not len(b): return M
    v, j = np.unique(b, return_inverse=True); j = j.reshape(-1, 2); t = np.zeros((len(P), 3)); cc = P[F].mean(1); fe = np.tile(np.arange(len(F)), 3)[c[i.ravel()] == 1]
    if filtro is not None: fe = fe[filtro((P[e[c[i.ravel()] == 1]].mean(1)))]
    np.add.at(t, b.ravel(), np.repeat(cc[fe] - P[b].mean(1), 2, 0)); W = np.zeros((w.max() + 1, 3)); np.add.at(W, w, t); NW = np.zeros_like(W); np.add.at(NW, w, nv); t = W[w[v]]; n = NW[w[v]]; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); t -= (t * n).sum(1, keepdims=True) * n; t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9)
    n0 = len(P); m = len(v); an = [P[v] - n * largo * .55 - t * largo * .45, P[v] - n * largo * 1.1, P[v] - n * largo * 1.1 + t * adentro]; R = dict(M); A = [M['F']]; ant = v
    for r, p in enumerate(an):
        nue = n0 + r * m + np.arange(m); A += [np.stack([ant[j[:, 1]], ant[j[:, 0]], nue[j[:, 0]]], 1), np.stack([ant[j[:, 1]], nue[j[:, 0]], nue[j[:, 1]]], 1)]; ant = nue
    for q in M:
        if q != 'F': R[q] = np.concatenate([M[q], np.concatenate(an) if q == 'P' else np.tile(M[q][v], (3, 1))])
    R['F'] = np.concatenate(A); return R
def muestrea(H, U, tam=None):   # imagen en uv del motor (v crece hacia arriba y se repite)
    from scipy.ndimage import map_coordinates; h, a = H.shape[:2]; return map_coordinates(H, [((-U[:, 1]) % 1) * h - .5, (U[:, 0] % 1) * a - .5], order=1, mode='wrap')
def desplaza(M, H, factor=.001, filo=70):   # mueve por la normal lo que dice H (mm); las costuras se promedian para que no se abran
    P, F = M['P'], M['F']; w = une(P); N = normales(P, F, None, w); nw = np.zeros((w.max() + 1, 3)); nw[w[F].ravel()] = N.reshape(-1, 3); h = muestrea(H, M['U']); s = np.bincount(w, h) / np.maximum(np.bincount(w), 1); _, G, bo = vecinos(P, F); g = np.maximum(np.asarray(G.sum(1)).ravel(), 1); k = np.ones(len(s)); k[bo] = 0; k = np.where(k == 0, 0, G @ k / g); k = np.where(k == 0, 0, G @ k / g); s = s * k   # el ruedo no se mueve: ahí la lámina termina y el relieve no vale
    M['P'] = P + nw[w] * (s[w] * factor)[:, None]; return M
