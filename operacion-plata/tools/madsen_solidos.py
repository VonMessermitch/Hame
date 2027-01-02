"""Sólidos cerrados con canto matado y desplegado propio, para armas hechas por programa. Los usa tools/madsen_arg.py.
   Marco de trabajo en milímetros: x a la derecha, y arriba, s del talón de la culata a la boca; cada sólido guarda (x, y, -s), o sea boca a -z.
   Un sólido es una lista de láminas (P, U, F, d): puntos, desplegado en mm, triángulos y densidad relativa de textura. Todo cerrado: lo revisa Solido.abiertas()."""
import numpy as np
from scipy.spatial import cKDTree
def caja2(a0, a1, b0, b1): return [(a0, b0), (a1, b0), (a1, b1), (a0, b1)]
def circulo(c, r, n=24, r2=None, a0=0.): t = a0 + np.arange(n) / n * 2 * np.pi; return np.c_[c[0] + r * np.cos(t), c[1] + (r2 or r) * np.sin(t)]
def capsula(a, ra, b, rb, n=8):   # contorno tangente de dos círculos
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.hypot(*d); g = np.arctan2(d[1], d[0]); q = np.arccos(np.clip((ra - rb) / L, -1, 1)); t1 = np.linspace(g + q, g + 2 * np.pi - q, n + 1); t2 = np.linspace(g - q, g + q, n + 1)
    return np.r_[a + ra * np.c_[np.cos(t1), np.sin(t1)], b + rb * np.c_[np.cos(t2), np.sin(t2)]]
def area2(q): q = np.asarray(q, float); return .5 * np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1])
def redondea(pol, r=1., seg=2, minimo=25):   # r: un número o uno por esquina
    p = np.array(pol, float); n = len(p); r = np.broadcast_to(np.asarray(r, float), (n,)); O = []
    for i in range(n):
        a, b, c = p[i - 1], p[i], p[(i + 1) % n]; u, v = a - b, c - b; lu, lv = np.hypot(*u), np.hypot(*v); u, v = u / lu, v / lv; an = np.arccos(np.clip(u @ v, -1, 1))
        if r[i] <= 0 or np.pi - an < np.radians(minimo): O.append(b); continue
        t = min(r[i] / np.tan(an / 2), .46 * lu, .46 * lv); R = t * np.tan(an / 2); m = u + v; ce = b + m / np.linalg.norm(m) * R / np.sin(an / 2); q0, q1 = b + u * t - ce, b + v * t - ce; g0 = np.arctan2(q0[1], q0[0]); dg = (np.arctan2(q1[1], q1[0]) - g0 + np.pi) % (2 * np.pi) - np.pi
        O += [ce + R * np.array([np.cos(g0 + dg * k / seg), np.sin(g0 + dg * k / seg)]) for k in range(seg + 1)]
    return np.array(O)
def mete_borde(p, d):   # contorno corrido hacia adentro (sentido antihorario)
    e = np.roll(p, -1, 0) - p; e /= np.maximum(np.linalg.norm(e, axis=1), 1e-9)[:, None]; n = np.stack([-e[:, 1], e[:, 0]], 1); b = n + np.roll(n, 1, 0); b /= np.maximum((b * n).sum(1), .6)[:, None]; return p + b * d
def triangula(q, hs=()):   # orejas; los huecos se cosen con un puente. q antihorario, huecos horarios
    P = [np.asarray(q, float)] + [np.asarray(h, float) for h in hs]; T = np.concatenate(P); ini = np.cumsum([0] + [len(x) for x in P]); I = list(range(len(P[0]))); X = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    for h in sorted(range(1, len(P)), key=lambda h: -P[h][:, 0].max()):
        k = int(P[h][:, 0].argmax()); H = [int(ini[h] + (k + j) % len(P[h])) for j in range(len(P[h]))]; m = T[H[0]]; B = []
        seg = [(I[i], I[(i + 1) % len(I)]) for i in range(len(I))]
        for j in np.argsort([np.hypot(*(T[i] - m)) for i in I]):
            i = I[j]; v = T[i]
            if any(a not in (i,) and b not in (i,) and X(T[a], T[b], m) * X(T[a], T[b], v) < 0 and X(m, v, T[a]) * X(m, v, T[b]) < 0 for a, b in seg): continue
            a, c = T[I[j - 1]], T[I[(j + 1) % len(I)]]; conv = X(a, v, c) >= 0; de = (X(a, v, m) > 0 and X(v, c, m) > 0) if conv else (X(a, v, m) > 0 or X(v, c, m) > 0)
            if de: I = I[:j + 1] + H + [H[0]] + I[j:]; break
        else: raise ValueError('hueco sin puente')
    F = []
    while len(I) > 3:
        mejor = None
        for k in range(len(I)):
            a, b, c = I[k - 1], I[k], I[(k + 1) % len(I)]; ar = X(T[a], T[b], T[c])
            if ar <= 1e-10: continue
            J = np.array([p for p in I if p not in (a, b, c)]); A, B_, C = T[a], T[b], T[c]
            if len(J):
                Q = T[J]; f = lambda u, v: (v[0] - u[0]) * (Q[:, 1] - u[1]) - (v[1] - u[1]) * (Q[:, 0] - u[0])
                if ((f(A, B_) >= -1e-9) & (f(B_, C) >= -1e-9) & (f(C, A) >= -1e-9) & (np.abs(Q - A).sum(1) > 1e-7) & (np.abs(Q - B_).sum(1) > 1e-7) & (np.abs(Q - C).sum(1) > 1e-7)).any(): continue
            l = max(np.hypot(*(A - B_)), np.hypot(*(B_ - C)), np.hypot(*(C - A))); g = ar / l ** 2
            if mejor is None or g > mejor[0]: mejor = (g, k)
            if g > .5: break
        if mejor is None:   # quedó un resto alineado
            k = min(range(len(I)), key=lambda k: abs(X(T[I[k - 1]], T[I[k]], T[I[(k + 1) % len(I)]]))); F.append((I[k - 1], I[k], I[(k + 1) % len(I)])); I.pop(k); continue
        k = mejor[1]; F.append((I[k - 1], I[k], I[(k + 1) % len(I)])); I.pop(k)
    return np.array(F + [tuple(I)])
def suelda(P, tol=.0037): return np.unique(np.round(P / tol).astype(np.int64), axis=0, return_inverse=True)[1].ravel()
class Solido:
    def __init__(s, L, mat, den=1., filo=50., fx=None):   # fx(P, N) -> relieve en mm y tinte
        s.mat, s.filo, s.fx = mat, filo, fx; s.L = [(np.asarray(l[0], float), np.asarray(l[1], float), np.asarray(l[2], int).reshape(-1, 3), (l[3] if len(l) > 3 else 1.) * den) for l in L]; s.M = np.eye(4); s.madre = s; s.nombre = ''; s._orienta()
    def todo(s):
        n = 0; P = []; F = []; C = []
        for k, l in enumerate(s.L): P.append(l[0]); F.append(l[2] + n); C += [k] * len(l[2]); n += len(l[0])
        return np.concatenate(P), np.concatenate(F), np.array(C)
    def _orienta(s):   # vecinos coherentes y volumen hacia afuera; de paso descarta triángulos nulos
        P, F, _ = s.todo(); h = suelda(P)[F]; e = np.sort(np.concatenate([h[:, [0, 1]], h[:, [1, 2]], h[:, [2, 0]]]), 1); e = e[e[:, 0] != e[:, 1]]; s.ab = int((np.unique(e, axis=0, return_counts=True)[1] % 2).sum()); L = []
        for P, U, F, d in s.L:
            f = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1); L.append((P, U, F[f > 1e-7], d))
        s.L = [l for l in L if len(l[2])]; P, F, _ = s.todo(); h = suelda(P); E = {}
        for i, t in enumerate(h[F]):
            for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): E.setdefault((min(a, b), max(a, b)), []).append((i, a < b))
        ve = [[] for _ in F]
        for q in E.values():
            if len(q) == 2: (i, a), (j, b) = q; ve[i].append((j, a == b)); ve[j].append((i, a == b))
        st = np.zeros(len(F), int); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); vol = np.einsum('ij,ij->i', P[F[:, 0]] - P.mean(0), f)
        for r in range(len(F)):
            if st[r]: continue
            st[r] = 1; G = [r]; k = 0
            while k < len(G):
                for j, mal in ve[G[k]]:
                    if not st[j]: st[j] = -st[G[k]] if mal else st[G[k]]; G.append(j)
                k += 1
            if (vol[G] * st[G]).sum() < 0: st[G] *= -1
        k = 0
        for i, (P, U, F, d) in enumerate(s.L): q = st[k:k + len(F)] < 0; F = F.copy(); F[q] = F[q][:, ::-1]; k += len(F); s.L[i] = (P, U, F, d)
    def mueve(s, M):   # copia con otra posición: comparte el lugar en la lámina
        M = np.asarray(M, float); o = object.__new__(Solido); o.__dict__.update(s.__dict__); o.madre = s.madre; o.M = M @ s.M; g = np.linalg.det(M[:3, :3]) < 0; o.L = [(P @ M[:3, :3].T + M[:3, 3], U, F[:, ::-1] if g else F, d) for P, U, F, d in s.L]; return o
    def M_total(s): return s.M   # del lugar en que se hizo al lugar en que va
    def normales(s):   # por esquina; cada cara pesa lo que mide el paño plano al que pertenece: los planos quedan planos y el canto, redondo
        P, F, C = s.todo(); h = suelda(P); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); a = np.linalg.norm(f, axis=1); n = f / a[:, None]; k = np.unique(np.c_[np.round(n * 150), np.round(np.einsum('ij,ij->i', n, P[F[:, 0]]) * 20)].astype(int), axis=0, return_inverse=True)[1].ravel(); W = np.bincount(k, a)[k]; v = h[F].ravel(); o = np.argsort(v, kind='stable'); i0 = np.searchsorted(v[o], np.arange(h.max() + 2)); R = np.zeros((len(v), 3)); co = np.cos(np.radians(s.filo)); fi = o // 3; m = np.diff(i0)
        for c in np.unique(m[m > 0]):
            q = np.where(m == c)[0]; ix = i0[q][:, None] + np.arange(c); g = fi[ix]; nn = n[g]; w = (np.einsum('aik,ajk->aij', nn, nn) > co) * W[g][:, None, :]; r = np.einsum('aij,ajk->aik', w, nn); R[o[ix]] = r / np.maximum(np.linalg.norm(r, axis=2, keepdims=True), 1e-12)
        return R.reshape(-1, 3, 3)
    def cantos(s, paso=.6, minimo=22):   # puntos sobre las aristas salientes, para el desgaste
        P, F, _ = s.todo(); h = suelda(P); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); n = f / np.linalg.norm(f, axis=1)[:, None]; c = P[F].mean(1); E = {}
        for i, t in enumerate(F):
            for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): E.setdefault((min(h[a], h[b]), max(h[a], h[b])), []).append((i, a, b))
        O = []; co = np.cos(np.radians(minimo))
        for q in E.values():
            if len(q) != 2: continue
            (i, a, b), (j, _, _) = q
            if n[i] @ n[j] < co and (c[j] - c[i]) @ n[i] < -1e-6: k = max(2, int(np.linalg.norm(P[b] - P[a]) / paso) + 1); O.append(P[a] + (P[b] - P[a]) * np.linspace(0, 1, k)[:, None])
        return np.concatenate(O) if O else np.zeros((0, 3))
# ---------------------------------------------------- generadores
EJES = {'x': lambda a, b, t: np.stack([t, b, -a], -1), 'y': lambda a, b, t: np.stack([a, t, -b], -1), 's': lambda a, b, t: np.stack([a, b, -t], -1)}   # contorno: (s, y) a lo largo de x; (x, s) de y; (x, y) de s
def ext(pol, t0, t1, mat, eje='x', bis=.8, huecos=(), red=1., seg=2, den=1., caras=(1., 1.), **k):
    """Contorno con espesor de t0 a t1 por el eje pedido, esquinas redondeadas y canto matado en las dos caras."""
    X = EJES[eje]; q = redondea(pol, red, seg) if np.any(np.asarray(red) > 0) else np.array(pol, float); q = q if area2(q) > 0 else q[::-1]; hs = [np.array(h, float) for h in huecos]; hs = [h if area2(h) < 0 else h[::-1] for h in hs]; bis = min(bis, (t1 - t0) * .45); L = []
    R = [q] + hs; I = [mete_borde(r, bis) if bis else r for r in R]; T = triangula(I[0], I[1:]); V = np.concatenate(I)
    for t, d in ((t0, caras[0]), (t1, caras[1])): L.append((X(V[:, 0], V[:, 1], np.full(len(V), t)), V, T, d))
    for r, i in zip(R, I):
        n = len(r); J = np.r_[np.arange(n), 0]; l = np.r_[0, np.cumsum(np.linalg.norm(np.roll(r, -1, 0) - r, axis=1))]; filas = [(i, t0), (r, t0 + bis), (r, t1 - bis), (i, t1)] if bis else [(r, t0), (r, t1)]; w = [0, bis * 1.41, bis * 1.41 + t1 - t0 - 2 * bis, bis * 2.82 + t1 - t0 - 2 * bis] if bis else [0, t1 - t0]
        cor = [0]; [cor.append(j) for j in range(1, n) if l[j] - l[cor[-1]] > 260]; cor.append(n)
        for a, b in zip(cor, cor[1:]):
            m = b - a + 1; P = np.concatenate([X(p[J[a:b + 1], 0], p[J[a:b + 1], 1], np.full(m, t)) for p, t in filas]); U = np.concatenate([np.c_[l[a:b + 1], np.full(m, v)] for v in w]); L.append((P, U, malla(len(filas), m), 1.))
    return Solido(L, mat, den, **k)
def malla(f, c): i, j = np.mgrid[0:f - 1, 0:c - 1]; a = (i * c + j).ravel(); return np.concatenate([np.stack([a, a + 1, a + c + 1], 1), np.stack([a, a + c + 1, a + c], 1)])
def loft(S, mat, tapas=(1, 1), cortes=(0,), den=1., dens=None, **k):
    """Secciones cerradas (filas, puntos, 3) ya en (x, y, -s). cortes: columnas donde se parte el desplegado. tapas: 0 abierta, 1 plana."""
    S = np.asarray(S, float); m, n = S.shape[:2]; J = np.r_[np.arange(n), 0]; L = []; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(S, axis=0), axis=2).max(1))]; an = np.linalg.norm(S[:, J[1:]] - S[:, J[:-1]], axis=2); c = list(cortes) + [cortes[0] + n]
    for a, b in zip(c, c[1:]):
        ix = np.arange(a, b + 1) % n; w = np.c_[np.zeros(m), np.cumsum(an[:, np.arange(a, b) % n], 1)]; w = w - w[:, -1:] / 2; P = S[:, ix].reshape(-1, 3); L.append((P, np.stack([np.repeat(l, b - a + 1), w.ravel()], 1), malla(m, b - a + 1), 1.))
    for q, t in ((S[0], tapas[0]), (S[-1], tapas[1])):
        if t: ce = q.mean(0); u, _, v = np.linalg.svd(q - ce); U = (q - ce) @ v[:2].T; U = U if area2(U) > 0 else U * [1, -1]; L.append((q, U, triangula(U), dens or 1.))
    return Solido(L, mat, den, **k)
def rev(per, mat, c=(0., 0.), eje='s', n=32, cerrado=False, den=1., a0=0., **k):
    """Revolución de [(t, radio)] alrededor de un eje. c: los otros dos datos del centro, en el orden de ext. Punta o tapa con radio 0; cerrado: el perfil vuelve al principio."""
    X = EJES[eje]; per = [tuple(map(float, p)) for p in per]; per = per + [per[0]] if cerrado else per; t = a0 + np.linspace(0, 2 * np.pi, n + 1); co, si = np.cos(t), np.sin(t); co[-1], si[-1] = co[0], si[0]; L = []; gr = [[0]]; pl = lambda a, b: abs(b[1] - a[1]) > 1.6 * abs(b[0] - a[0])
    for i in range(1, len(per) - 1): gr[-1].append(i) if pl(per[i - 1], per[i]) == pl(per[i], per[i + 1]) and not pl(per[i], per[i + 1]) else gr.append([i])
    for g in gr:
        q = per[g[0]:g[-1] + 2]; P = np.concatenate([X(c[0] + r * co, c[1] + r * si, np.full(n + 1, z)) for z, r in q])
        if pl(q[0], q[1]): U = np.concatenate([np.c_[r * co, r * si] for _, r in q])
        else: rm = max(r for _, r in q); l = np.r_[0, np.cumsum([np.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(q, q[1:])])]; U = np.concatenate([np.c_[v + 0 * t, (t - a0) * rm] for v in l])
        L.append((P, U, malla(len(q), n + 1)))
    return Solido(L, mat, den, **k)
def barrido(C, sec, mat, lado=(0, 0, 1.), cierra=False, cortes=(0,), den=1., esc=None, tapas=(1, 1), **k):
    """Sección (a, b) corrida por el camino C en (x, y, s): a va por «lado» y b por la normal."""
    C = np.array(C, float) * [1, 1, -1]; m = len(C); lado = np.array(lado, float) * [1, 1, -1]; sec = np.array(sec, float); S = []
    for i in range(m):
        t = (C[(i + 1) % m] - C[i - 1]) if cierra else C[min(i + 1, m - 1)] - C[max(i - 1, 0)]; t /= np.linalg.norm(t); u = lado - t * (lado @ t); u /= np.linalg.norm(u); w = np.cross(t, u); e = 1. if esc is None else esc[i]; S.append(C[i] + e * (sec[:, :1] * u + sec[:, 1:] * w))
    if cierra: S.append(S[0]); tapas = (0, 0)
    return loft(S, mat, tapas, cortes, den, **k)
def camisa(R, r, s0, s1, mat, filas, ran, medio, bis=.5, na=8, lateral=3, a0=0., den=1., **k):
    """Tubo con ranuras de punta redonda, espesor y canto: ran = [(centro, media longitud)], medio = medio ancho en mm, filas alrededor."""
    gs = 2 * np.pi / filas; ph = np.linspace(-np.pi / 2, np.pi / 2, na + 1); L = []; ran = sorted(ran)
    def piel(Ra, me, d):   # una fila: columnas del ancho de la ranura y dos franjas a los costados
        P = []; U = []; F = []; n0 = 0; h = me / Ra; w = me * np.cos(ph); sec = [(s0, None)] + [x for c, l in ran for x in ((c - l + medio, -1), (c + l - medio, 1))] + [(s1, None)]
        def pon(A, Z):
            nonlocal n0
            A, Z = np.atleast_2d(A), np.atleast_2d(Z); f, c = A.shape
            for g in range(filas): a = A + a0 + g * gs; P.append(np.stack([Ra * np.cos(a), Ra * np.sin(a), -Z], -1).reshape(-1, 3)); U.append(np.stack([Z, (A + a0 + g * gs) * Ra], -1).reshape(-1, 2)); F.append(malla(f, c) + n0); n0 += f * c
        col = h * np.sin(ph); cur = np.full(na + 1, s0); zs = [s0]
        for c, l in ran: a, b = c - l + medio, c + l - medio; pon([col, col], [cur, a - w]); cur = b + w; zs += [a, b]
        pon([col, col], [cur, np.full(na + 1, s1)]); zs.append(s1); z = np.array(zs)
        for sg in (1, -1): b = np.linspace(h, gs / 2, lateral + 1) * sg; pon(np.tile(b, (len(z), 1)), np.tile(z[:, None], (1, lateral + 1)))
        return (np.concatenate(P), np.concatenate(U), np.concatenate(F), d)
    L.append(piel(R, medio + bis, 1.)); L.append(piel(r, medio, .3))
    for c, l in ran:   # pared de cada ranura, con el canto
        a, b = c - l + medio, c + l - medio; ang = np.r_[ph, ph + np.pi]; cz = np.r_[np.full(na + 1, b), np.full(na + 1, a)]; J = np.r_[np.arange(len(ang)), 0]; lar = np.r_[0, np.cumsum(np.hypot(np.diff(cz + medio * np.cos(ang)), np.diff(medio * np.sin(ang)))), 0]; lar[-1] = lar[-2] + 2 * (l - medio)
        for g in range(filas):
            fi = []
            for Ra, me in ((R, medio + bis), (R - bis, medio), (r, medio)): q = a0 + g * gs + me * np.sin(ang) / Ra; z = cz + me * np.cos(ang); fi.append(np.stack([Ra * np.cos(q), Ra * np.sin(q), -z], -1)[J])
            L.append((np.concatenate(fi), np.concatenate([np.c_[lar, np.full(len(lar), v)] for v in (0, .7, .7 + R - r)]), malla(3, len(J)), .5))
    A = lambda me, Ra: np.r_[me / Ra * np.sin(ph), np.linspace(me / Ra, gs - me / Ra, 2 * lateral + 1)[1:-1]]
    for z in (s0, s1):   # bocas del tubo
        o, i = [np.r_[np.concatenate([x + a0 + g * gs for g in range(filas)]), a0 + A(me, Ra)[0]] for me, Ra in ((medio + bis, R), (medio, r)) for x in [A(me, Ra)]]
        P = np.r_[np.c_[R * np.cos(o), R * np.sin(o), np.full(len(o), -z)], np.c_[r * np.cos(i), r * np.sin(i), np.full(len(i), -z)]]; L.append((P, P[:, :2], malla(2, len(o)), .5))
    return Solido(L, mat, den, **k)
def planchas(P, F, mat, **k):   # una malla ajena: se parte en paños según hacia dónde miran
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); ok = np.linalg.norm(f, axis=1) > 1e-7; F, f = F[ok], f[ok]; e = np.abs(f).argmax(1); sg = e * 2 + (f[np.arange(len(f)), e] > 0); h = suelda(P); A, B, E = [], [], {}
    for i, t in enumerate(h[F]):
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): E.setdefault((min(a, b), max(a, b)), []).append(i)
    for q in E.values():
        for j in q[1:]:
            if sg[j] == sg[q[0]]: A.append(q[0]); B.append(j)
    c = connected_components(coo_matrix((np.ones(len(A)), (A, B)), shape=(len(F),) * 2), directed=False)[1]; L = []
    for k_ in np.unique(c): G = F[c == k_]; v, i = np.unique(G, return_inverse=True); x = [q for q in (2, 0, 1) if q != e[c == k_][0]]; L.append((P[v], P[v][:, x], i.reshape(-1, 3)))
    return Solido(L, mat, **k)
def giro(eje, g, c=(0, 0, 0)):   # matriz de giro en (x, y, -s) alrededor de un punto dado en (x, y, s)
    a = np.radians(g); u = np.array(eje, float); u /= np.linalg.norm(u); K = np.array([[0, -u[2], u[1]], [u[2], 0, -u[0]], [-u[1], u[0], 0]]); R = np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K; c = np.array(c, float) * [1, 1, -1]; M = np.eye(4); M[:3, :3] = R; M[:3, 3] = c - R @ c; return M
def corre(x=0., y=0., s=0.): M = np.eye(4); M[:3, 3] = (x, y, -s); return M
def espeja(x=1, y=1, s=1, en=0.): M = np.diag([x, y, s, 1.]); M[1, 3] = en * (1 - y); return M
