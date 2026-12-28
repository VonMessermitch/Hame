#!/usr/bin/env python3
"""La mula de carga: modelos/caballo.glb (Ayan, CC BY 4.0) -> modelos/mula.glb.
   Uso: python3 tools/mula.py [--malla SOLO_MALLA.npz]      Necesita numpy, scipy, pillow, xatlas y fast-simplification. Determinista.
   1. deforma el caballo en reposo con un campo suave único (piel y articulaciones con el mismo campo: no se abre nada)
   2. lo pasa a un volumen, donde se suman orejas, cola, párpados, y se alisan las arrugas de la malla de origen
   3. vuelve a sacar una malla limpia, con los pesos del original, y pinta pelo y relieve desde la posición en el cuerpo
   4. escribe los mismos 65 huesos y el galope del autor
   Medidas en metros: x hacia la cola (la mula mira a -x), y hacia arriba, z a su izquierda. Suelo en y = 0."""
import io, json, os, struct, sys, time, numpy as np
from scipy.spatial import cKDTree
from scipy import ndimage as ni
from scipy.sparse import coo_matrix
AQ = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQ); t0 = time.time()
def dice(*a): print('%5.0fs' % (time.time() - t0), *a, flush=True)
def st(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def uni(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)

# ---------- 1. origen ----------
CT = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
_b = open(RAIZ + '/modelos/caballo.glb', 'rb').read(); _n, = struct.unpack('<I', _b[12:16]); G0 = json.loads(_b[20:20 + _n]); _B = _b[28 + _n:]
def acc(i):
    a = G0['accessors'][i]; v = G0['bufferViews'][a['bufferView']]; d = np.dtype(CT[a['componentType']]); c = NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride') or d.itemsize * c
    return np.lib.stride_tricks.as_strided(np.frombuffer(_B, 'u1', (a['count'] - 1) * s + d.itemsize * c, o), (a['count'], d.itemsize * c), (s, 1)).copy().view(d).reshape(-1, c)
def rot(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def local(n):
    if 'matrix' in n: return np.array(n['matrix'], float).reshape(4, 4).T
    M = np.eye(4); M[:3, :3] = rot(n.get('rotation', [0, 0, 0, 1])) * np.array(n.get('scale', [1, 1, 1])); M[:3, 3] = n.get('translation', [0, 0, 0]); return M
PADRE = {c: i for i, n in enumerate(G0['nodes']) for c in n.get('children', [])}; MU0 = {}
def mundo(i):
    if i not in MU0: MU0[i] = (mundo(PADRE[i]) if i in PADRE else np.eye(4)) @ local(G0['nodes'][i])
    return MU0[i]
SK = G0['skins'][0]; JN = SK['joints']; HU = [G0['nodes'][i]['name'].rsplit('_', 1)[0] for i in JN]; ID = {n: k for k, n in enumerate(HU)}
E0 = .4337847640160838 * 1.45 / 1.61   # del archivo del caballo a metros, con la cruz a 1,45
Y0 = [0.]
def fuente():
    p = G0['meshes'][2]['primitives'][0]; a = p['attributes']; P = acc(a['POSITION']).astype(float); J = acc(a['JOINTS_0']).astype(int); W = acc(a['WEIGHTS_0']).astype(float); W /= W.sum(1, keepdims=True)
    IB = acc(SK['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); S = np.stack([mundo(n) @ IB[k] for k, n in enumerate(JN)]); P = np.einsum('ij,ijkl,il->ik', W, S[J], np.c_[P, np.ones(len(P))])[:, :3] * E0
    D = np.zeros((len(P), len(JN))); np.add.at(D, (np.arange(len(P))[:, None], J), W); y0 = P[:, 1].min(); P[:, 1] -= y0; Y0[0] = y0; F = acc(p['indices']).astype(int).reshape(-1, 3)
    _, w, inv = np.unique(np.round(P, 4), axis=0, return_index=True, return_inverse=True); F = inv.ravel()[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    return P[w], F, D[w], np.array([mundo(n)[:3, 3] * E0 - [0, y0, 0] for n in JN])

# ---------- 2. del caballo a la mula: campo de placa delgada en el plano de costado + ancho según el largo ----------
CS, CT_ = np.array([-.85, 1.86]), np.array([-.955, 1.715]); _a = np.radians(5); ESC_CAB = 1.2
def cab(x, y): v = (np.array([x, y]) - CS) * ESC_CAB; return CT_ + [v[0] * np.cos(_a) - v[1] * np.sin(_a), v[0] * np.sin(_a) + v[1] * np.cos(_a)]
MARCAS = [  # (caballo) -> (mula): lomo recto y cruz baja, grupa corta y caída, pecho y cuello bajos, casco alto
    (-.22, 1.455, -.34, 1.45), (-.1, 1.43, -.20, 1.42), (-.02, 1.375, -.07, 1.413), (.08, 1.36, .04, 1.41), (.3, 1.39, .26, 1.42), (.53, 1.43, .52, 1.447), (.68, 1.40, .69, 1.41), (.78, 1.345, .80, 1.335), (.825, 1.15, .855, 1.13), (.80, 1.0, .835, .98),
    (-.61, 1.15, -.67, 1.09), (-.595, 1.0, -.65, .96), (-.50, .90, -.55, .865), (-.1, .82, -.09, .785), (.1, .845, .11, .795), (.3, .92, .32, .865), (.42, .92, .46, .91),
    (-.38, .80, -.40, .77), (-.375, .48, -.41, .455), (-.385, .30, -.415, .285), (-.39, .16, -.42, .16), (-.46, .085, -.468, .098), (-.40, .07, -.41, .083), (-.46, 0, -.46, 0), (-.40, 0, -.408, 0),
    (.60, .75, .63, .75), (.80, .52, .84, .525), (.72, .50, .765, .51), (.75, .3, .79, .30), (.73, .16, .77, .16), (.66, .085, .698, .098), (.60, 0, .645, 0), (.74, 0, .775, 0),
    (-.33, 1.53, -.47, 1.487), (-.50, 1.69, -.655, 1.565), (-.64, 1.80, -.80, 1.65), (-.71, 1.45, -.795, 1.235), (-.64, 1.3, -.73, 1.14), (-.80, 1.575, -.885, 1.345)] + [(x, y, *cab(x, y)) for x, y in ((-.80, 1.87), (-.88, 1.86), (-.95, 1.77), (-1.06, 1.66), (-1.145, 1.54), (-1.08, 1.46), (-.95, 1.54), (-.86, 1.70))]
MARCAS = np.array(MARCAS, float)
def _u(r2): return np.where(r2 > 0, r2 * np.log(np.maximum(r2, 1e-18)), 0)
def _tps():
    S, T = MARCAS[:, :2], MARCAS[:, 2:]; n = len(S); K = _u(((S[:, None] - S[None]) ** 2).sum(-1)) + np.eye(n) * 2e-4; Q = np.c_[np.ones(n), S]; A = np.block([[K, Q], [Q.T, np.zeros((3, 3))]]); return np.linalg.solve(A, np.r_[T, np.zeros((3, 2))])
TPS = _tps()
ANCHO = np.array([(-1.4, 1.10), (-1.12, 1.10), (-.95, 1.12), (-.80, 1.06), (-.62, .90), (-.40, .84), (0, .86), (.3, .86), (.55, .82), (.8, .80), (1.2, .80)])
def deforma(P):
    P = np.asarray(P, float); X = P[:, :2]; n = len(MARCAS); Q = _u(((X[:, None] - MARCAS[None, :, :2]) ** 2).sum(-1)) @ TPS[:n] + np.c_[np.ones(len(X)), X] @ TPS[n:]
    x = np.linspace(-1.5, 1.3, 400); w = ni.gaussian_filter1d(np.interp(x, *ANCHO.T), 12); return np.c_[Q, P[:, 2] * np.interp(Q[:, 0], x, w)]

# ---------- orejas y cola: ejes ----------
OREJA = dict(base=np.array([-.936, 1.665, .044]), punta=np.array([-1.035, 1.995, .105]), abre=np.array([-.62, -.10, .78]))
def eje_oreja(z): b, p, a = (OREJA[k] * [1, 1, z] for k in ('base', 'punta', 'abre')); L = np.linalg.norm(p - b); u = (p - b) / L; o = uni(a - u * (a @ u)); return b, u, o, np.cross(u, o), L
COLA = np.array([(.76, 1.325, .030), (.815, 1.300, .036), (.852, 1.245, .034), (.876, 1.16, .029), (.889, 1.04, .025), (.892, .91, .023), (.893, .80, .025), (.894, .70, .034), (.896, .60, .035), (.899, .52, .024), (.901, .46, .010)])

# ---------- 3. volumen ----------
H = .0035; LO = np.array([-1.40, -.03, -.30]); DIM = np.array([676, 600, 172])
def capsulas(X, C):   # cadena de conos redondeados en z = 0; devuelve distancia
    d = np.full(len(X), 9.)
    for a, b in zip(C[:-1], C[1:]):
        v = np.array([b[0] - a[0], b[1] - a[1], 0]); q = X - [a[0], a[1], 0]; t = np.clip(q @ v / (v @ v), 0, 1); d = np.minimum(d, np.linalg.norm(q - t[:, None] * v, axis=1) - (a[2] + (b[2] - a[2]) * t))
    return d
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def oreja(X, z):
    b, u, o, s, L = eje_oreja(z); q = X - b; t = q @ u / L; tc = np.clip(t, 0, 1); q = q - np.outer(np.sin(tc * np.pi) * .012, -np.array([1., 0, 0]))   # se arquea apenas hacia atrás
    K = [0, .12, .3, .5, .7, .86, .95, 1.]; w = np.interp(tc, K, [.030, .036, .047, .050, .041, .027, .014, .003]); e = np.interp(tc, K, [.030, .030, .030, .027, .021, .014, .008, .003]); a, c = q @ s, q @ o
    fuera = (np.sqrt((a / w) ** 2 + (c / e) ** 2 + 1e-9) - 1) * np.minimum(w, e); fuera = np.maximum(fuera, (np.abs(t - .5) - .5) * L)
    wi, ei = np.maximum(w - .0075, .001), np.maximum(e * 1.35, .002); dentro = (np.sqrt((a / wi) ** 2 + ((c - e * .72) / ei) ** 2 + 1e-9) - 1) * np.minimum(wi, ei); dentro = np.maximum(dentro, (.10 - t) * L * .6)
    return -smin(-fuera, dentro, .004)
def tubo(X, a, b, r): v = b - a; t = np.clip((X - a) @ v / (v @ v), 0, 1); return np.linalg.norm(X - a - t[:, None] * v, axis=1) - r
def volumen(P, F):
    """puntos densos de la piel -> distancia con signo; sólo cerca de la superficie es exacta"""
    N = np.zeros_like(P); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    for k in range(3): np.add.at(N, F[:, k], fn)
    N = uni(N); ar = np.linalg.norm(fn, axis=1) / 2; r = np.random.default_rng(7); nn = np.maximum(1, np.ceil(ar / 7e-6)).astype(int); t = np.repeat(np.arange(len(F)), nn); u = r.random((len(t), 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; b = np.c_[1 - u.sum(1), u]
    V = P[F[t]]; M = N[F[t]]; q = np.einsum('ij,ijk->ik', b, V); pr = V * 0
    for k in range(3): pr[:, k] = q - ((q - V[:, k]) * M[:, k]).sum(1)[:, None] * M[:, k]
    q = q + .6 * (np.einsum('ij,ijk->ik', b, pr) - q); n = uni(np.einsum('ij,ijk->ik', b, M)); dice('puntos', len(q))
    g = np.round((q - LO) / H).astype(int); cerca = np.zeros(DIM, bool); cerca[tuple(g.T)] = True; cerca = ni.binary_dilation(cerca, iterations=3); lib, _ = ni.label(~cerca); fu = lib == lib[0, -1, 0]
    I = np.argwhere(cerca); X = I * H + LO; d, i = cKDTree(q).query(X, k=8, workers=-1); m = np.einsum('ijk,ik->ij', n[i], n[i[:, 0]]) > .2; w = m * np.exp(-(d / (d[:, :1] + .004)) ** 2); s = ((X[:, None] - q[i]) * n[i]).sum(-1); s = (s * w).sum(1) / w.sum(1)
    D = np.empty(DIM, np.float32); de = ni.distance_transform_edt(~cerca).astype(np.float32) * H + 3 * H; D[:] = np.where(fu, de, -de); D[cerca] = s; return D, q, t, b
def en(D, X, orden=1): return ni.map_coordinates(D, ((X - LO) / H).T, order=orden, mode='nearest')
def zona(D, lo, hi, f):   # aplica f(distancia, X) a un bloque
    a = np.maximum(np.floor((np.array(lo) - LO) / H).astype(int), 0); b = np.minimum(np.ceil((np.array(hi) - LO) / H).astype(int), DIM); s = tuple(slice(*q) for q in zip(a, b)); X = np.stack(np.meshgrid(*[np.arange(*q) for q in zip(a, b)], indexing='ij'), -1).reshape(-1, 3) * H + LO
    D[s] = f(D[s].ravel(), X).reshape(D[s].shape)
def malla_de(D):   # redes de superficie: un vértice por celda cruzada
    S = D < 0; c = np.zeros(DIM - 1, np.int8); d8 = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; sl = lambda o: tuple(slice(o[a], DIM[a] - 1 + o[a]) for a in range(3))
    for o in d8: c += S[sl(o)]
    C = np.argwhere((c > 0) & (c < 8)); idx = np.full(DIM - 1, -1, np.int32); idx[tuple(C.T)] = np.arange(len(C)); A = np.zeros((len(C), 3)); cn = np.zeros(len(C)); v = {o: D[tuple((C + o).T)] for o in d8}
    for o in d8:
        for e in range(3):
            if o[e]: continue
            p = list(o); p[e] = 1; p = tuple(p); a, b = v[o], v[p]; m = (a < 0) != (b < 0); t = a[m] / (a[m] - b[m]); q = np.repeat(np.array([o], float), m.sum(), 0); q[:, e] = t; A[m] += q; cn[m] += 1
    V = (C + A / cn[:, None]) * H + LO; T = []
    for e in range(3):
        u, w = (e + 1) % 3, (e + 2) % 3; s0 = [slice(1, DIM[a] - 1) for a in range(3)]; s1 = list(s0); s0[e] = slice(0, DIM[e] - 1); s1[e] = slice(1, DIM[e]); a, b = S[tuple(s0)], S[tuple(s1)]
        for sg, m in ((1, a & ~b), (-1, ~a & b)):
            Q = np.argwhere(m); Q[:, u] += 1; Q[:, w] += 1; du = np.eye(3, dtype=int)[u]; dw = np.eye(3, dtype=int)[w]; q = np.stack([idx[tuple(x.T)] for x in (Q - du - dw, Q - dw, Q, Q - du)], 1); q = q if sg > 0 else q[:, ::-1]; T += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    return V, np.concatenate(T)
def gradiente(D, X): e = H * .8; return uni(np.stack([en(D, X + np.eye(3)[k] * e) - en(D, X - np.eye(3)[k] * e) for k in range(3)], 1))

# bultos suaves: centro, radios, giro en el plano de costado (grados), alto en mm. Van en espejo a los dos lados; x de las patas traseras aparte, porque una está más atrás
BULTOS = [((-.42, 1.18, .17), (.055, .20, .10), 24, 7), ((-.31, 1.08, .19), (.09, .12, .10), 40, 7), ((-.56, 1.02, .13), (.07, .08, .10), 0, 7), ((-.30, .90, .2), (.05, .07, .08), 0, 5), ((-.36, 1.05, .2), (.018, .16, .10), 38, -5),
    ((.45, 1.33, .19), (.05, .035, .08), 0, 9), ((.46, 1.17, .22), (.05, .12, .09), 20, -6), ((.66, 1.14, .22), (.12, .13, .10), 0, 7), ((.79, 1.13, .12), (.05, .09, .08), 0, 8), ((.52, .95, .2), (.06, .06, .10), 0, 8), ((.735, 1.05, .2), (.016, .16, .09), -14, -5), ((.40, 1.10, .2), (.05, .13, .10), 0, -5), ((.62, 1.27, .15), (.11, .06, .10), 0, 6),
    ((-.60, 1.33, .09), (.20, .04, .09), -35, 5), ((-.68, 1.19, .06), (.15, .022, .06), -52, -5), ((-.27, 1.36, .10), (.06, .06, .09), 0, 5), ((.10, 1.00, .22), (.22, .13, .08), 0, 7), ((.12, 1.39, .07), (.30, .03, .05), 0, 6),
    ((-.96, 1.49, .10), (.075, .075, .05), 0, 8), ((-1.10, 1.475, .09), (.09, .010, .05), 52, 5), ((-1.135, 1.52, .07), (.07, .022, .05), 54, -4), ((-1.00, 1.625, .09), (.028, .022, .05), 0, -5), ((-1.075, 1.638, .08), (.035, .012, .04), 25, 5),
    ((-.415, .46, .16), (.04, .045, .06), 0, 3.5), ((-.375, .28, .16), (.012, .13, .06), 0, 2), ((-.395, .165, .16), (.03, .028, .06), 0, 3)]
def musculos(D):
    for c, r, a, mm in BULTOS:
        a = np.radians(a); ca, sa = np.cos(a), np.sin(a); R = 2.6 * max(r[0], r[1]); L = [abs(R), abs(R), 2.6 * r[2]]
        for z in (1, -1):
            o = np.array(c) * [1, 1, z]
            def f(d, X):
                q = X - o; u, v = q[:, 0] * ca + q[:, 1] * sa, -q[:, 0] * sa + q[:, 1] * ca; return d - mm * 1e-3 * np.exp(-1.6 * ((u / r[0]) ** 2 + (v / r[1]) ** 2 + (q[:, 2] / r[2]) ** 2))
            zona(D, o - L, o + L, f)
def elip(X, c, r, a): a = np.radians(a); q = X - c; u, v = q[:, 0] * np.cos(a) + q[:, 1] * np.sin(a), -q[:, 0] * np.sin(a) + q[:, 1] * np.cos(a); k = np.sqrt((u / r[0]) ** 2 + (v / r[1]) ** 2 + (q[:, 2] / r[2]) ** 2 + 1e-9); return (k - 1) * min(r)
def cara(D):
    global OJO
    zona(D, (-1.40, 1.18, -.12), (-1.12, 1.46, .12), lambda d, X: smin(smin(d, elip(X, np.array([-1.255, 1.318, 0]), (.072, .056, .060), 54), .03), elip(X, np.array([-1.205, 1.268, 0]), (.052, .032, .043), 38), .014))
    for z in (1, -1):
        dz = uni(np.array([-.34, .16, .92 * z])); c = OJO * [1, 1, z]; h = np.linspace(-.05, .06, 200); v = en(D, c + h[:, None] * dz); c = c + dz * (h[np.argmax(v > 0)] - .0165); fr = uni(np.cross([0, 1., 0], dz) * -z); fr = uni(fr + np.array([0, -.30, 0])); ar = np.cross(fr, dz); ar = ar * np.sign(ar[1])
        if z > 0: OJO = c
        def f(d, X):
            q = X - c; l = np.linalg.norm(q, axis=1); a, b = q @ fr, q @ ar; d = smin(d, l - ROJO - .004, .016); ab = np.abs(b - .001) - .0125 * np.sqrt(np.clip(1 - (a / .0235) ** 2, 0, 1)) + .004 * (np.abs(a) > .0235); return np.maximum(d, -np.maximum(np.maximum(l - ROJO - .006, ab), -(q @ dz)))
        zona(D, c - .06, c + .06, f)
        n = np.array([-1.298, 1.335, .036 * z]); zona(D, n - .05, n + .05, lambda d, X: np.maximum(smin(d, elip(X, n + [.012, .004, 0], (.030, .017, .022), 62), .012), -elip(X, n + np.array([-.006, 0, .010 * z]), (.022, .009, .017), 74)))
        b0, b1 = np.array([-1.262, 1.258, .03 * z]), np.array([-1.172, 1.300, .062 * z]); zona(D, np.minimum(b0, b1) - .04, np.maximum(b0, b1) + .04, lambda d, X: d + .006 * np.exp(-(np.maximum(tubo(X * [1, 1, .4], b0 * [1, 1, .4], b1 * [1, 1, .4], 0), 0) / .0055) ** 2))
OJO = np.zeros(3); ROJO = .0225
def esculpe():
    global OJO
    P, F, W, J = fuente(); et = {n: W[:, ID[n]] for n in HU}; oj = [deforma(np.array([[-.945, 1.772, .078]]))[0]]
    # la oreja del caballo se recoge en el cráneo y su cola se afina: el lugar queda para las nuevas
    P2 = P.copy(); y = P2[:, 1]; m = (y > 1.845) & (P[:, 0] < -.80); P2[m, 1] = 1.845 + (y[m] - 1.845) * .06; P2[m, 0] = -.835 + (P2[m, 0] + .835) * .7
    wc = np.clip(sum(et[k] for k in ('spine.004', 'spine.003', 'spine.002', 'spine.001', 'spine')), 0, 1) * (P[:, 0] > .80); bx = np.interp(P[:, 1], [.3, .63, .9, 1.1, 1.21, 1.34], [.983, .957, .94, .923, .90, .84]); k = 1 - .75 * wc; off = P2[:, 0] - bx; P2[:, 0] = bx + (P2[:, 0] - bx) * np.where(wc > 0, k, 1); P2[:, 2] *= k
    m = wc > 0; P2[m, 1] = np.where(P2[m, 1] < 1.1, 1.1 + (P2[m, 1] - 1.1) * .42, P2[m, 1])
    M = deforma(P2); K = COLA; m = wc > .5; f = st(1.34, 1.24, M[m, 1]); M[m, 0] += f * (np.interp(M[m, 1], K[::-1, 1], K[::-1, 0]) + off[m] * .2 - M[m, 0]); M[:, 1] -= M[:, 1].min()
    for de in (True, False):   # los cuatro cascos pisan a la misma altura
        for z in (1, -1): m = ((M[:, 0] < .2) == de) & (M[:, 2] * z > .02) & (M[:, 1] < .35); M[m, 1] -= M[m, 1].min() * st(.30, .06, M[m, 1])
    D, q, t, b = volumen(M, F); dice('volumen')
    # alisado: fuerte en el tronco, poco en patas y cabeza
    g1, g2 = ni.gaussian_filter(D, .016 / H), ni.gaussian_filter(D, .0045 / H); ax = [np.arange(DIM[k]) * H + LO[k] for k in range(3)]; x, y = np.meshgrid(ax[0], ax[1], indexing='ij')
    tr = st(.72, .92, y) * st(-.92, -.76, x); me = 1 - .75 * st(-.98, -1.12, x); tr, me = tr[..., None].astype(np.float32), me[..., None].astype(np.float32); D[:] = (D * (1 - me) + g2 * me) * (1 - tr) + g1 * tr; del g1, g2
    # cola: el maslo y el volumen de adentro del mechón
    zona(D, (.68, .38, -.09), (.97, 1.42, .09), lambda d, X: np.where(X[:, 1] > 1.17, smin(d, capsulas(X, COLA), .003 + .022 * st(1.17, 1.28, X[:, 1])), np.minimum(d, capsulas(X, COLA)))); OJO = oj[0]
    g = ni.gaussian_filter(D[:320], .009 / H); X_ = np.stack(np.meshgrid(*[np.arange(n) * H + LO[k] for k, n in enumerate((320, DIM[1], DIM[2]))], indexing='ij'), -1); m = np.maximum(st(1.655, 1.69, X_[..., 1]) * st(-.86, -.90, X_[..., 0]), st(.055, .03, np.linalg.norm((X_ * [1, 1, 0] - OJO * [1, 1, 0]), axis=-1)) * .9); D[:320] += (m * (g - D[:320])).astype(np.float32); del g, X_, m   # base de las orejas y órbita, lisas
    for z in (1, -1):
        c = OJO * [1, 1, z]; b_, u, o, s, L = eje_oreja(z)
        zona(D, np.minimum(b_, b_ + u * L) - .07, np.maximum(b_, b_ + u * L) + .07, lambda d, X: smin(smin(d, np.linalg.norm(X - b_ - u * .012, axis=1) - .034, .03), oreja(X, z), .016))
    musculos(D); cara(D); D[:, :int((0 - LO[1]) / H) + 1] = np.maximum(D[:, :int((0 - LO[1]) / H) + 1], .001)   # planta de los cascos, plana
    return dict(P0=P, P=M, F=F, W=W, J=J, D=D, pt=q, tri=t, bar=b)

# ---------- 4. malla de juego, articulaciones y pesos ----------
TRI = 15600
def cuerpo(R):
    import fast_simplification as fs
    V, T = malla_de(R['D']); e = np.r_[T[:, [0, 1]], T[:, [1, 2]]]; from scipy.sparse.csgraph import connected_components as cc; c = cc(coo_matrix((np.ones(len(e)), e.T), (len(V),) * 2), False)[1]; T = T[c[T[:, 0]] == np.bincount(c).argmax()]; dice('malla fina', len(V), len(T))
    C0 = np.array([-.86, 1.5, 0]); k = 1 + .75 * st(-.86, -1.02, V[:, 0]) * st(1.05, 1.2, V[:, 1]); k *= 1 - .22 * st(.55, .9, V[:, 1]) * st(-.86, -.70, V[:, 0]); Vw = C0 + (V - C0) * k[:, None]   # la cabeza pesa más al simplificar; los párpados, todavía más
    ke = np.ones(len(V))
    for z in (1, -1): o = OJO * [1, 1, z]; ow = C0 + (o - C0) * (1 + .75 * st(-.86, -1.02, o[0])); d = np.linalg.norm(V - o, axis=1); e = 1.5 * st(.075, .028, d); Vw += (Vw - ow) * e[:, None]; ke += e
    k = k * ke
    v, f = fs.simplify(Vw.astype('f4'), T.astype('i4'), target_count=TRI, agg=3); i = cKDTree(Vw).query(v)[1]; v = V[i] + (v - Vw[i]) / k[i][:, None]; u, inv = np.unique(f, return_inverse=True); f = inv.reshape(f.shape); v = v[u]
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); f = f[np.linalg.norm(n, axis=1) > 1e-10]; G = gradiente(R['D'], V); g = gradiente(R['D'], v); print('  frente al volumen: error medio %.2f mm, máximo %.1f mm' % (1e3 * np.abs(en(R['D'], v)).mean(), 1e3 * np.abs(en(R['D'], v)).max())); return v, f, g
def articula(R, v):
    J = deforma(R['J']); J[:, 1] -= deforma(R['P0'])[:, 1].min(); J = {n: J[k].copy() for n, k in ID.items()}
    for n in ('spine.015', 'spine.016', 'spine.014', 'spine.012', 'spine.011'): J[n][2] = 0
    for l, z in (('L', 1), ('R', -1)):
        def eje(y, x0, x1, dy=.012): m = (np.abs(v[:, 1] - y) < dy) & (v[:, 0] > x0) & (v[:, 0] < x1) & (v[:, 2] * z > .02); a, b = v[m].min(0), v[m].max(0); return np.array([(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2])
        J['forearm.' + l], J['hand.' + l], J['f_toe.' + l] = eje(.455, -.6, -.2), eje(.165, -.6, -.2), eje(.115, -.6, -.2); J['upper_arm.' + l][2] = J['forearm.' + l][2]
        J['foot.' + l] = eje(.525, .55, .875) + [.008, 0, 0]; J['r_toe.' + l] = eje(.115, .5, .875); b, u, o, s, L = eje_oreja(z); J['ear.' + l] = b + u * .03; J['ear.%s.001' % l] = b + u * L * .42; J['eye.' + l] = OJO * [1, 1, z]
    for n, y in zip(('spine.004', 'spine.003', 'spine.002', 'spine.001', 'spine'), (1.285, 1.17, 1.0, .84, .69)): J[n] = np.array([np.interp(y, COLA[::-1, 1], COLA[::-1, 0]), y, 0])
    return J
def pesos(R, v, f, J):
    n = len(v); d, i = cKDTree(R['pt']).query(v, k=16, workers=-1); w = 1 / (d + .004) ** 2; w /= w.sum(1, keepdims=True); S = np.einsum('ij,ijk->ijk', R['bar'], np.ones((len(R['bar']), 3, 1)))[..., 0]; W = np.zeros((n, len(HU)))
    for k in range(16):
        t, b = R['tri'][i[:, k]], S[i[:, k]]
        for q in range(3): W += R['W'][R['F'][t, q]] * (w[:, k] * b[:, q])[:, None]
    pasa = lambda a, b: (W.__setitem__((slice(None), ID[b]), W[:, ID[b]] + W[:, ID[a]]), W.__setitem__((slice(None), ID[a]), 0))
    for a in HU:   # la carne del cuello va con el cuello, no con los huesos de la crin; los párpados con el cráneo
        if a.startswith('hair'): pasa(a, HU[JN.index(PADRE[JN[ID[a]]])] if a.startswith('hair_base') else a.replace('top', 'base').replace('hair_top', 'hair_base'))
    for a in HU:
        if a.startswith('hair_base'): pasa(a, HU[JN.index(PADRE[JN[ID[a]]])])
    for a in ('eye.L', 'eye.R', 'ear.L', 'ear.L.001', 'ear.R', 'ear.R.001', 'spine.015', 'GLTF_created_0'): pasa(a, 'skull')
    x, y, z = v.T; ca = st(.0, .012, capsulas(v, COLA)); m = (1 - ca) * st(1.33, 1.25, y); sp = ['spine.004', 'spine.003', 'spine.002', 'spine.001', 'spine']
    for a in sp: pasa(a, 'spine.005')
    # el resto de la grupa sigue a la grupa; el maslo, a su cadena
    W[:, ID['spine.006']] += W[:, ID['spine.005']] * .7; W[:, ID['spine.005']] *= .3; W *= (1 - m)[:, None]; q = np.stack([np.ones(n)] + [st(J[a][1] + .045, J[a][1] - .045, y) for a in sp[1:]] + [np.zeros(n)], 1)
    for k, a in enumerate(sp): W[:, ID[a]] += m * (q[:, k] - q[:, k + 1])
    e = np.r_[f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]; e = np.r_[e, e[:, ::-1]]; A = coo_matrix((np.ones(len(e)), e.T), (n, n)).tocsr(); A.data[:] = 1; A = coo_matrix((1 / np.asarray(A.sum(1)).ravel(), (range(n), range(n)))).tocsr() @ A
    for _ in range(9): W = .45 * W + .55 * (A @ W)
    # patas: cada articulación dobla en su lugar; se reparte lo que ya era de la pata, así no hay salto con el tronco
    def reparte(m, L): T_ = W[:, [ID[a] for a, _ in L]].sum(1); [W.__setitem__((m, ID[a]), (T_ * p)[m]) for a, p in L]
    for l, s in (('L', 1), ('R', -1)):
        lado = z * s > 0; m = lado & (x < 0) & (y < 1.0); a = st(J['forearm.' + l][1] + .05, J['forearm.' + l][1] - .05, y); b = st(.195, .14, y); c = st(.135, .095, y); reparte(m, (('upper_arm.' + l, 1 - a), ('forearm.' + l, a - b), ('hand.' + l, b - c), ('f_toe.' + l, c)))
        h = J['foot.' + l]; m = lado & (x > .40) & (y < 1.0) & (capsulas(v, COLA) > .006); a = st(.055, -.055, (y - h[1]) - .7 * (x - h[0])); c = st(.155, .09, y); reparte(m, (('shin.' + l, 1 - a), ('foot.' + l, a - c * a), ('r_toe.' + l, c * a)))
        b, u, o, s_, L = eje_oreja(s); t = (v - b) @ u / L; r = np.linalg.norm(v - b - np.outer(np.clip(t, 0, 1), u * L), axis=1); m = st(.10, .20, t) * (r < .075) * lado; p = m * st(.34, .62, t); W *= (1 - m)[:, None]; W[:, ID['ear.' + l]] += m - p; W[:, ID['ear.%s.001' % l]] += p
    return W
def cuatro(W): i = np.argsort(-W, 1, kind='stable')[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True); w[w < .004] = 0; return i, w / w.sum(1, keepdims=True)

# ---------- piezas sueltas: crin, mechón, ojos, cabezada ----------
def peso1(n, **k): W = np.zeros((n, len(HU))); [W.__setitem__((slice(None), ID[a.replace('_', '.')]), b) for a, b in k.items()]; return W
def hojas(R_, base, dirc, largo, ancho, cae, W, normal, seg):
    """mechones de pelo de punta fina: tiras que se doblan; devuelve P, N, uv en la muestra de pelo, F, W"""
    n = len(base); s = np.linspace(0, 1, seg + 1); lat = uni(np.cross(dirc, R_.normal(size=(n, 3)))); P, N, U, F, WW = [], [], [], [], []; u0 = R_.random(n) * .94
    for j, t in enumerate(s):
        c = base + dirc * (largo * t)[:, None] + cae * (largo * t * t)[:, None]; k = (1 - t ** 2.2) * ancho / 2 + .0004
        for e in (-1, 1): P.append(c + lat * (e * k)[:, None]); N.append(uni(normal + lat * e * .35)); U.append(np.c_[u0 + (e + 1) * .03, np.full(n, t)]); WW.append(W)
    I = np.arange(n)
    for j in range(seg):
        a, b, c, d = (I + (2 * j + q) * n for q in range(4)); F += [np.c_[a, b, d], np.c_[a, d, c]]
    return tuple(map(np.concatenate, (P, N, U, F, WW)))
def crin(R, v, W):
    r = np.random.default_rng(11); D = R['D']; n = 300; x = np.sort(r.uniform(-.955, -.40, n)); h = np.linspace(1.35, 1.80, 451); ys = []
    for a in x: q = en(D, np.c_[np.full(451, a), h, np.zeros(451)]); ys.append(h[np.nonzero(q < 0)[0].max()])
    ys = ni.gaussian_filter1d(np.array(ys), 3); z = r.normal(size=n) * .006; b = np.c_[x, ys - .008, z]; t = np.arctan2(np.gradient(ys), np.gradient(x)); up = np.c_[-np.sin(t), np.cos(t), np.zeros(n)]; along = np.c_[np.cos(t), np.sin(t), np.zeros(n)]
    k = st(-.40, -.62, x) * .6 + .4 * st(-.38, -.45, x); L = (.030 + .034 * k) * r.uniform(.65, 1.25, n); di = uni(up + along * r.normal(.22, .22, n)[:, None] + np.c_[z * 0, z * 0, r.normal(size=n) * .20]); cae = np.c_[r.normal(.12, .1, n), r.normal(-.12, .05, n), r.normal(size=n) * .15]
    m = 26; bf = np.c_[r.uniform(-.985, -.955, m), np.zeros(m), np.clip(r.normal(size=m) * .011, -.018, .018)]; bf[:, 1] = [h[np.nonzero(en(D, np.c_[np.full(451, a), h, np.full(451, c)]) < 0)[0].max()] - .006 for a, _, c in bf]; b = np.r_[b, bf]; di = np.r_[di, uni(np.c_[r.normal(-.45, .15, m), np.full(m, .8), r.normal(size=m) * .13])]; L = np.r_[L, r.uniform(.05, .085, m)]; cae = np.r_[cae, np.c_[np.full(m, -.45), np.full(m, -.55), r.normal(size=m) * .08]]
    i = cKDTree(v).query(b)[1]; Wb = W[i].copy(); 
    for a in HU:
        if a.startswith('ear'): Wb[:, ID['skull']] += Wb[:, ID[a]]; Wb[:, ID[a]] = 0
    return hojas(r, b, di, L, r.uniform(.011, .019, len(b)), cae, Wb, uni(np.c_[np.zeros(len(b)), np.ones(len(b)) * .75, np.sign(b[:, 2]) * .5]), 2)
def mechon(R, v, W):
    r = np.random.default_rng(5); n = 190; y = .52 + .36 * r.random(n) ** .85; a = r.uniform(0, 2 * np.pi, n); x = np.interp(y, COLA[::-1, 1], COLA[::-1, 0]); q = np.interp(y, COLA[::-1, 1], COLA[::-1, 2]); o = np.c_[np.cos(a), np.zeros(n), np.sin(a)]; b = np.c_[x, y, x * 0] + o * (q - .004)[:, None]; di = uni(np.c_[np.zeros(n), -np.ones(n), np.zeros(n)] + o * r.uniform(.05, .22, n)[:, None]); L = np.minimum(r.uniform(.11, .20, n), y - .395 + r.uniform(0, .03, n)); cae = -o * .10
    J = pesos_cola(b - [0, .05, 0]); return hojas(r, b, di, L, r.uniform(.012, .02, n), cae, J, uni(o + [0, .15, 0]), 3)
def pesos_cola(p): sp = ['spine.004', 'spine.003', 'spine.002', 'spine.001', 'spine']; Y = (1.17, 1.0, .84, .69); q = np.stack([np.ones(len(p))] + [st(a + .045, a - .045, p[:, 1]) for a in Y] + [np.zeros(len(p))], 1); W = np.zeros((len(p), len(HU))); [W.__setitem__((slice(None), ID[a]), q[:, k] - q[:, k + 1]) for k, a in enumerate(sp)]; return W
def ojos():
    P, F = [], []; na, nr = 16, 6; d = uni(np.array([-.34, .16, .92])); e1 = uni(np.cross([0, 1., 0], d)); e2 = np.cross(d, e1)
    for s in (1, -1):
        k0 = sum(map(len, P)); p = [d]; f = []
        for i in range(1, nr + 1):
            t = i / nr * 1.35
            for j in range(na): a = j / na * 2 * np.pi; p.append(d * np.cos(t) + (e1 * np.cos(a) + e2 * np.sin(a)) * np.sin(t))
        for j in range(na): f.append((0, 1 + j, 1 + (j + 1) % na))
        for i in range(nr - 1):
            for j in range(na): a, b = 1 + i * na + j, 1 + i * na + (j + 1) % na; f += [(a, a + na, b), (b, a + na, b + na)]
        p, f = np.array(p) * [1, 1, s], np.array(f); f = f if s > 0 else f[:, ::-1]; P.append(p); F.append(f + k0)
    N = np.concatenate(P); s = np.repeat([1, -1], len(P[0])); return OJO * np.c_[s * 0 + 1, s * 0 + 1, s] + N * (ROJO - .0006), N, np.concatenate(F), peso1(len(N), skull=1.)
def cinta(c, t, n, an, es, cerrada):   # tira de cuero: eje c, tangente t, normal n
    l = uni(np.cross(t, n)); m = len(c); Q = [(-1, 0), (-.86, 1), (.86, 1), (1, 0)]; P = np.concatenate([c + l * (a * an / 2) + n * (b * es) for a, b in Q]); N = np.concatenate([uni(n * k + l * a * q) for (a, b), k, q in zip(Q, (.3, 1, 1, .3), (1, .3, .3, 1))]); F = []
    for q in range(3):
        for i in range(m if cerrada else m - 1): a, b, c_, d = q * m + i, q * m + (i + 1) % m, (q + 1) * m + i, (q + 1) * m + (i + 1) % m; F += [(a, b, c_), (b, d, c_)]
    F = np.array(F); g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); return P, N, F if (g * N[F[:, 0]]).sum() > 0 else F[:, ::-1]
def aro(c, eje, R, r, a=14, b=6):
    e1 = uni(np.cross(eje, [.3, 1, .2])); e2 = np.cross(eje, e1); P, N, F = [], [], []
    for i in range(a):
        t = i / a * 2 * np.pi; o = e1 * np.cos(t) + e2 * np.sin(t)
        for j in range(b): u = j / b * 2 * np.pi; n = o * np.cos(u) + eje * np.sin(u); P.append(c + o * R + n * r); N.append(n); p, q, s, w = i * b + j, ((i + 1) % a) * b + j, i * b + (j + 1) % b, ((i + 1) % a) * b + (j + 1) % b; F += [(p, q, s), (q, w, s)]
    P, N, F = map(np.array, (P, N, F)); g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); return P, N, F if (g * N[F[:, 0]]).sum() > 0 else F[:, ::-1]
MUERDO = np.zeros(3)
def cabezada(R):
    global MUERDO
    D = R['D']
    def lazo(c, d, m):   # corte de la cabeza por el plano que contiene a z y a d
        d = uni(np.array([*d, 0.])); a = np.linspace(0, 2 * np.pi, m, endpoint=False); o = np.outer(np.cos(a), d) + np.outer(np.sin(a), [0, 0, 1.]); h = np.linspace(.015, .28, 266); r = []
        for q in o: k = en(D, np.array([*c, 0]) + h[:, None] * q); j = np.nonzero(k > 0)[0]; r.append(h[j.min()] if len(j) else .1)
        r = ni.gaussian_filter1d(np.array(r), 1.2, mode='wrap') + .0050; p = np.array([*c, 0]) + o * r[:, None]; t = uni(np.roll(p, -1, 0) - np.roll(p, 1, 0)); n = uni(np.cross(np.cross(d, [0, 0, 1.]), t)); n *= np.sign((n * o).sum(1))[:, None]; return p, t, n
    def por(a, b, m):   # de a hasta b apoyada en la piel
        p = a + np.linspace(0, 1, m)[:, None] * (b - a)
        for _ in range(8): p = p - gradiente(D, p) * (en(D, p) - .0070)[:, None] * [0, 0, 1]
        return p, uni(np.gradient(p, axis=0)), gradiente(D, p) * 1.
    X = []; pn, tn, nn = lazo((-1.150, 1.425), (-.80, .60), 40); pc, tc, nc = lazo((-.945, 1.545), (.33, .94), 44); X += [(*cinta(pn, tn, nn, .024, .0035, 1), 0), (*cinta(pc, tc, nc, .022, .0035, 1), 0)]
    for s in (1, -1):
        lat = pn[np.argmin(np.abs(pn @ uni(np.array([-.80, .60, 0])) - np.array([-1.150, 1.425, 0]) @ uni(np.array([-.80, .60, 0])) + .012) + (pn[:, 2] * s < 0) * 9)]; arr = pc[np.argmin(np.abs(pc[:, 1] - 1.615) + (pc[:, 2] * s < 0) * 9)]; X.append((*cinta(*por(lat, arr, 12), .020, .0035, 0), 0)); X.append((*aro(lat + [0, 0, .003 * s], uni(np.array([-.2, 0, s])), .017, .0032), 1))
    baj = pn[np.argmin(pn @ uni(np.array([-.80, .60, 0])))]; o = uni(baj - np.array([-1.150, 1.425, 0])); MUERDO = baj + o * .022; X.append((*aro(MUERDO, np.array([0, 0, 1.]), .018, .0034), 1)); out = []
    for me in (0, 1):
        L = [q for q in X if q[3] == me]; k = np.cumsum([0] + [len(q[0]) for q in L]); P = np.concatenate([q[0] for q in L]); out.append((P, np.concatenate([q[1] for q in L]), np.concatenate([q[2] + a for q, a in zip(L, k)]), peso1(len(P), skull=1.)))
    return out

if __name__ == '__main__' and '--malla' in sys.argv:
    R = esculpe(); v, f, n = cuerpo(R); np.savez(sys.argv[sys.argv.index('--malla') + 1], v=v, f=f); dice('listo', len(f), v.min(0), v.max(0), OJO); J = articula(R, v); W = pesos(R, v, f, J); print({k: q.round(3).tolist() for k, q in J.items() if k[:4] in ('thig', 'shin', 'foot', 'r_to', 'uppe', 'fore', 'hand', 'f_to', 'spin')}); P = [crin(R, v, W), mechon(R, v, W)]; o = ojos(); c = cabezada(R); print([len(q[3]) for q in P], len(o[2]), [len(q[2]) for q in c], MUERDO)
    L = [(v, f)] + [(q[0], q[3]) for q in P] + [(o[0], o[2])] + [(q[0], q[2]) for q in c]; k = np.cumsum([0] + [len(q[0]) for q in L]); np.savez(sys.argv[sys.argv.index('--malla') + 1], v=np.concatenate([q[0] for q in L]), f=np.concatenate([q[1] + a for q, a in zip(L, k)]))

# ---------- 5. pintura ----------
LADO = 2048
def azar(I, s): h = (I[:, 0].astype(np.uint32) * np.uint32(374761393)) ^ (I[:, 1].astype(np.uint32) * np.uint32(668265263)) ^ (I[:, 2].astype(np.uint32) * np.uint32(2147483647 - 58)) ^ np.uint32(s * 7919); h = (h ^ (h >> np.uint32(13))) * np.uint32(1274126177); return ((h ^ (h >> np.uint32(16))) & np.uint32(0xffffff)).astype(np.float32) / 0xffffff
def ruido(X, paso, s=0):   # de 0 a 1, continuo
    q = X / paso; i = np.floor(q); f = (q - i).astype(np.float32); f = f * f * (3 - 2 * f); i = (i + 5000).astype(np.int64); r = np.zeros(len(X), np.float32)
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r += azar(i + [a, b, c], s) * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    return r
def nube(X, paso, s=0): return (ruido(X, paso, s) * .5 + ruido(X, paso * .5, s + 1) * .3 + ruido(X, paso * .25, s + 2) * .2) * 2 - 1
def capilar(X, fl, fino, largo, s, n=11):   # azar arrastrado en el sentido del pelo
    r = 0
    for k in np.linspace(-.5, .5, n): r = r + ruido(X + fl * (k * largo), fino, s)
    r = r / n; return (r - r.mean()) / r.std()
EJE_CAB = uni(np.array([-1.255 + 1.054, 1.318 - 1.5975, 0]))
def flujo(X, N):   # hacia dónde se acuesta el pelo
    x, y, z = X.T; f = np.c_[np.ones(len(X)), np.full(len(X), -.35), np.zeros(len(X))]; mz = lambda f, w, v: f * (1 - w)[:, None] + np.asarray(v) * w[:, None]
    f = mz(f, st(-.45, -.62, x), [.70, -.72, 0]); f = mz(f, st(.45, .70, x) * st(1.2, .9, y), [.25, -1, 0]); pa = st(.90, .70, y); f = mz(f, pa, [.05, -1, 0]); f = mz(f, st(-.88, -.98, x) * st(1.15, 1.2, y), EJE_CAB); f = mz(f, st(.012, .004, capsulas(X, COLA)) * st(1.32, 1.24, y), [0, -1, 0])
    for s in (1, -1): b, u, o, _, L = eje_oreja(s); t = (X - b) @ u / L; f = mz(f, st(.08, .2, t) * (np.linalg.norm(X - b - np.outer(np.clip(t, 0, 1), u * L), axis=1) < .075), u)
    return uni(f - N * (f * N).sum(1)[:, None])
def pelaje(R, X, N, NH):
    """color (0 a 255) y alto del pelo (mm) en cada punto de la piel"""
    x, y, z = X.T; fl = flujo(X, NH); D = R['D']; p1 = capilar(X, fl, .0021, .026, 1); p2 = capilar(X, fl, .0065, .060, 40, 9); n1 = nube(X, .16, 60); n2 = nube(X, .045, 70); pelo = .62 * p1 + .38 * p2; bo = n2 * .9 + pelo * .55   # bo: borde desparejo
    C = np.zeros((len(X), 3)) + [74, 45, 31]; mz = lambda w, c: C.__setitem__(slice(None), C * (1 - np.clip(w, 0, 1))[:, None] + np.asarray(c, float) * np.clip(w, 0, 1)[:, None])
    mz(.75 * np.exp(-((x - .60) / .22) ** 2 - ((y - 1.12) / .22) ** 2) + .28 * n1, [108, 62, 36]); mz(.55 * st(1.22, 1.38, y) * st(-.5, -.25, x) * (.7 + .5 * n1), [99, 55, 34]); mz(.55 * np.exp(-((x + .33) / .10) ** 2 - ((y - .93) / .12) ** 2), [112, 64, 38])   # castaño rojizo en grupa, lomo y codo
    mz(.55 * st(.05, -.35, np.abs(x - .02) - .30) * st(1.28, 1.05, y) * (.8 + .5 * n1), [66, 38, 28]); mz(.80 * st(-.38, -.66, x + n1 * .06), [53, 34, 27])   # costillas, cuello y cabeza, más oscuros
    arriba = np.abs(z) + (.5 - .5 * NH[:, 1]) * .05; mz(.75 * st(.020, .006, arriba + bo * .004) * st(1.25, 1.32, y) * st(-.98, -.90, x), [34, 24, 21])   # raya del lomo y nacimiento de la crin
    # patas y cabos casi negros
    corte = np.where(x < .1, .60, .555); ne = st(corte + .16, corte - .07, y + bo * .025 + .03 * n1); mz(ne * .93, [36, 29, 27]); mz(.4 * ne * st(.30, .18, y), [26, 22, 21])
    # vientre crema de borde neto, axilas y cara interna de los muslos
    q = np.array([(-.62, .915), (-.55, .885), (-.45, .86), (-.2, .853), (-.05, .85), (.1, .858), (.25, .885), (.36, .925), (.45, .955), (.55, .95), (.8, .95)]); li = np.interp(x, *q.T) + .012 * np.sin(x * 23); cr = st(.010, -.010, y - li + bo * .0045) * st(.70, .76, y + (.5 - np.abs(NH[:, 2])) * .02) * st(-.70, -.63, x); dentro = st(.25, .55, -NH[:, 2] * np.sign(z)); fuera_pata = st(.105, .135, np.abs(z)) * st(.0, .35, NH[:, 2] * np.sign(z)) * ((x < -.24) & (x > -.6) | (x > .40)); cr *= 1 - fuera_pata
    ax = dentro * st(-.60, -.50, x) * st(-.24, -.30, x) * st(.68, .85, y + bo * .03 + n1 * .05) * st(.99, .95, y); mu = dentro * st(.40, .48, x) * st(.76, .68, x) * st(.69, .87, y + bo * .03 + n1 * .05 + (x - .55) * .25) * st(1.08, 1.0, y); cre = np.maximum(np.maximum(cr, ax), mu) * st(.002, .012, capsulas(X, COLA)); mz(cre, [204, 188, 164]); mz(cre * .30 * st(-.2, .8, n2), [186, 160, 130])
    # cabeza
    ca = st(-.88, -.96, x) * st(1.1, 1.16, y); q = X * [1, 1, 0] - OJO * [1, 1, 0]; s = q @ EJE_CAB; h = q @ np.array([-EJE_CAB[1], EJE_CAB[0], 0]); h = h * np.sign(1.); mz(ca * .45 * st(.02, .14, s) * st(.9, -.2, n1), [88, 55, 38])
    oj = np.linalg.norm((X - OJO * np.c_[z * 0 + 1, z * 0 + 1, np.sign(z)]) * [1, 1, .8], axis=1); a = q @ uni(np.array([-.55, -.83, 0])); c_ = q @ np.array([-.83, .55, 0]); oe = np.sqrt(((a - .006) / 1.22) ** 2 + (c_ * 1.12) ** 2 + np.maximum(oj ** 2 - (q ** 2).sum(1), 0)); an = st(.052, .024, oe + bo * .0035 + n1 * .003) * ca; mz(an * .80, [176, 146, 116]); mz(an * .5 * st(.040, .028, oe), [206, 188, 164]); mz(ca * st(ROJO + .0105, ROJO + .0055, oj + bo * .0008 + .0004 - .003 * st(.012, .024, np.abs(a - .3 * c_))), [38, 30, 28])
    ho = st(.155, .188, s + bo * .006 + .10 * np.abs(h) * (h > 0)); mz(ca * ho, [204, 198, 189]); mz(ca * ho * .45 * st(.225, .275, s) * st(-.3, .7, n2 + .4), [150, 142, 138]); mz(ca * .55 * ho * st(.205, .165, s), [168, 128, 96])
    for sg in (1, -1): q2 = X - [-1.299, 1.338, .043 * sg]; g_ = np.radians(74); a2, b2 = q2[:, 0] * np.cos(g_) + q2[:, 1] * np.sin(g_), -q2[:, 0] * np.sin(g_) + q2[:, 1] * np.cos(g_); d = np.sqrt((a2 / 1.45) ** 2 + (b2 * 1.25 - .10 * a2) ** 2 + (q2[:, 2] * .8) ** 2); mz(ca * .55 * st(.034, .015, d), [104, 90, 86]); mz(ca * st(.0165, .010, d), [44, 36, 36])
    bo_ = np.maximum(tubo(X * [1, 1, .4], np.array([-1.268, 1.256, 0]), np.array([-1.172, 1.300, .062 * .4]), 0), 0); b2 = np.maximum(tubo(X * [1, 1, .4], np.array([-1.268, 1.256, 0]), np.array([-1.172, 1.300, -.062 * .4]), 0), 0); mz(ca * .45 * st(.022, .006, np.minimum(bo_, b2)), [120, 108, 103]); mz(ca * .9 * st(.0065, .0025, np.minimum(bo_, b2)), [52, 43, 42])
    # orejas: borde y punta oscuros, adentro claro
    for sg in (1, -1):
        b, u, o, l, L = eje_oreja(sg); q = X - b; t = q @ u / L; m = st(.13, .20, t) * (np.linalg.norm(q - np.outer(np.clip(t, 0, 1), u * L), axis=1) < .075); w = np.interp(t, [0, .12, .3, .5, .7, .86, .95, 1.], [.030, .036, .047, .050, .041, .027, .014, .003]); la = np.abs(q @ l) / np.maximum(w, .004); de = st(.05, .45, NH @ o) * st(.98, .80, la + bo * .05); mz(m, [62, 39, 30]); mz(m * de, [176, 142, 112]); mz(m * de * .55 * st(.55, .1, la) * st(.75, .3, t), [128, 92, 76]); mz(m * np.maximum(st(.80, .93, la + bo * .04), st(.80, .95, t + bo * .02)), [26, 20, 19])
    co = st(.010, .003, capsulas(X, COLA)) * st(1.31, 1.20, y); mz(co * .75, [46, 31, 26]); mz(co * st(.86, .74, y + bo * .02), [27, 22, 21])
    # pelo: cada mechón con su tono; menos en lo claro para que no quede sucio
    cl = C.mean(1) / 255; C *= (1 + pelo * (.155 - .09 * cl) + n2 * .05 + n1 * .045)[:, None]
    # cascos
    yc = .097 - .25 * (x - np.where(x < .1, np.where(z > 0, -.468, -.442), np.where(z > 0, .690, .628))); cas = st(.004, -.002, y - yc + pelo * .0012) * (y < .13); e = capilar(X, np.array([[0, 1., 0]]), .003, .03, 90, 7); v = np.sin(y * 640 + n2) * .5 + np.sin(y * 260) * .5; K = np.array([74, 64, 54]) * (1 + .13 * e + .06 * v + .14 * n2)[:, None]; K *= (1 - .32 * st(.022, .0, y))[:, None]; C[:] = C * (1 - cas)[:, None] + K * cas[:, None]; mz(.75 * st(.010, .002, np.abs(y - yc - .006)) * (y < .13), [24, 20, 19])
    oc = sum(np.maximum(0, h_ - en(D, X + NH * h_)) / h_ * k for h_, k in ((.012, .22), (.03, .26), (.07, .22), (.14, .16))); C *= (1 - .75 * np.clip(oc, 0, .85))[:, None]
    C = 255 * np.clip(C / 255, 0, 1) ** .88   # el motor suma la luz sin pasar a lineal: sin esto queda oscura
    lar = 1 + .5 * cre + .5 * co; return np.clip(C, 0, 255), np.where(cas > .5, .10 * e + .10 * v, pelo * .17 * lar * (1 - .6 * ca * ho)), fl
def pinta(R, piezas):
    """piezas: (nombre, P, N, F). Despliega todo en una sola hoja y devuelve uv, color y relieve"""
    import xatlas; from PIL import Image; L = LADO; at = xatlas.Atlas()
    for n, P, N, F, k in piezas: at.add_mesh((P * k).astype('f4'), F.astype('u4'), N.astype('f4'))
    po = xatlas.PackOptions(); po.resolution = L; po.padding = 4; po.bilinear = True; co = xatlas.ChartOptions(); co.max_cost = 9.; co.normal_deviation_weight = 1.; co.max_iterations = 3; at.generate(chart_options=co, pack_options=po); 
    esc = max(at.width, at.height); dice('desplegado', at.width, at.height, at.atlas_count, 'islas', at.chart_count, 'uso %.2f' % np.mean(at.utilization)); assert at.atlas_count == 1
    col = np.zeros((L, L, 3), np.float32); nor = np.zeros((L, L, 3), np.float32); nor[..., 2] = 1; lleno = np.zeros((L, L), bool); alt = np.zeros((L, L), np.float32); SAL = []; TEX = []
    for m, (nom, P, N, F, k) in enumerate(piezas):
        vm, fi, uv = at[m]; uv = np.asarray(uv, float); uv = uv * (np.array([at.width, at.height]) / esc if uv.max() <= 1.01 else 1 / esc); vm = np.asarray(vm); fi = np.asarray(fi).astype(int); tr, tn, tu = P[vm][fi], N[vm][fi], uv[fi] * L - .5; SAL.append((vm, fi, uv)); G = [[], [], [], []]
        for q in range(len(fi)):
            T = tu[q]; x0, y0 = np.maximum(np.floor(T.min(0)).astype(int) - 2, 0); x1, y1 = np.minimum(np.ceil(T.max(0)).astype(int) + 2, L - 1); d = (T[1, 0] - T[0, 0]) * (T[2, 1] - T[0, 1]) - (T[2, 0] - T[0, 0]) * (T[1, 1] - T[0, 1])
            if abs(d) < 1e-9: continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); b1 = ((gx - T[0, 0]) * (T[2, 1] - T[0, 1]) - (T[2, 0] - T[0, 0]) * (gy - T[0, 1])) / d; b2 = ((T[1, 0] - T[0, 0]) * (gy - T[0, 1]) - (gx - T[0, 0]) * (T[1, 1] - T[0, 1])) / d; b0 = 1 - b1 - b2; e = 1.5 * np.sqrt(np.array([((T[(i + 1) % 3] - T[(i + 2) % 3]) ** 2).sum() for i in range(3)])) / abs(d)
            ok = (b0 >= -e[0]) & (b1 >= -e[1]) & (b2 >= -e[2]); B = np.stack([b0, b1, b2], -1)[ok]; G[0].append(gx[ok]); G[1].append(gy[ok]); G[2].append(B); G[3].append(np.full(len(B), q))
        gx, gy, B, q = map(np.concatenate, G); den = (B >= -1e-6).all(1); o = np.r_[np.nonzero(~den)[0], np.nonzero(den)[0]]; ig = gy[o] * L + gx[o]; _, u = np.unique(ig[::-1], return_index=True); u = o[::-1][u]; gx, gy, B, q = gx[u], gy[u], B[u], q[u]; lib = ~lleno[gy, gx]; gx, gy, B, q = gx[lib], gy[lib], B[lib], q[lib]   # lo de adentro manda sobre el margen
        X = np.einsum('ij,ijk->ik', B, tr[q]); Bc = np.clip(B, 0, 1); Bc /= Bc.sum(1)[:, None]; Ng = uni(np.einsum('ij,ijk->ik', Bc, tn[q])); e1, e2 = tr[q, 1] - tr[q, 0], tr[q, 2] - tr[q, 0]; d1, d2 = (tu[q, 1] - tu[q, 0]), (tu[q, 2] - tu[q, 0]); de = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; Tu = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / de[:, None]; Tv = (e2 * d1[:, :1] - e1 * d2[:, :1]) / de[:, None]   # metros por téxel
        if nom == 'cuerpo':
            for _ in range(2): X = X - gradiente(R['D'], X) * en(R['D'], X)[:, None]
            NH = gradiente(ni.gaussian_filter(R['D'], .7), X); m_ = (NH * Ng).sum(1) < .3; NH[m_] = Ng[m_]; C, h, fl = pelaje(R, X, Ng, NH); dice('pelaje', len(X))
        else:
            NH = Ng; h = np.zeros(len(X)); 
            if nom == 'pelo': a = capilar(X, np.array([[0, 1., 0]]), .0022, .05, 21, 9); C = np.array([31, 25, 23]) * (1 + .34 * a + .35 * X[:, 1] / .12)[:, None]; h = a * .12
            elif nom == 'ojo':
                q_ = X - OJO * np.c_[X[:, :2] * 0 + 1, np.sign(X[:, 2])]; s = np.sign(X[:, 2]); q_ = q_ * np.c_[s * 0 + 1, s * 0 + 1, s]; d = uni(np.array([-.34, .16, .92])); f = uni(np.cross([0, 1., 0], d)); a, b = q_ @ f, q_ @ np.cross(d, f); r = np.hypot(a, b) / ROJO; C = np.array([54, 31, 20]) * (1.25 - .55 * r + .25 * ruido(np.c_[np.arctan2(b, a) * .02, r * .004, r * 0], .0016, 3))[:, None]; pu = st(1.12, .88, np.sqrt((a / (ROJO * .44)) ** 2 + (b / (ROJO * .24)) ** 2)); bl = st(.80, .92, r); C = C * (1 - bl)[:, None] + np.array([44, 30, 27]) * bl[:, None]; C = C * (1 - pu)[:, None] + np.array([9, 9, 12]) * pu[:, None]
            elif nom == 'cuero': a = nube(X, .02, 31); g = ruido(X, .0016, 33); C = np.array([88, 54, 32]) * (.92 + .22 * a + .16 * g)[:, None]; h = g * .16
            else: a = nube(X, .008, 35); C = np.array([116, 110, 100]) * (.9 + .25 * a)[:, None]
        C = np.clip(C, 0, 255); col[gy, gx] = C; TEX.append((gx, gy, Tu, Tv, Ng, NH)); alt[gy, gx] = h; lleno[gy, gx] = True
    for _ in range(3):   # el margen toma el alto de al lado antes de derivar, así el borde de cada isla no queda como un surco
        m = ni.uniform_filter(lleno.astype(np.float32), 3); s = ni.uniform_filter(np.where(lleno, alt, 0), 3); nu = ~lleno & (m > 0); alt[nu] = s[nu] / m[nu]; c = np.stack([ni.uniform_filter(np.where(lleno, col[..., k], 0), 3) for k in range(3)], -1); col[nu] = c[nu] / m[nu][:, None]; lleno |= nu
    gu = (np.roll(alt, -1, 1) - np.roll(alt, 1, 1)) / 2e3; gv = (np.roll(alt, -1, 0) - np.roll(alt, 1, 0)) / 2e3
    for gx, gy, Tu, Tv, Ng, NH in TEX:
        lu, lv = np.linalg.norm(Tu, axis=1), np.linalg.norm(Tv, axis=1); Nh = uni(NH - Tu / lu[:, None] * np.clip(gu[gy, gx] / lu, -.6, .6)[:, None] - Tv / lv[:, None] * np.clip(gv[gy, gx] / lv, -.6, .6)[:, None]); T = uni(Tu - Ng * (Tu * Ng).sum(1)[:, None]); B = np.cross(Ng, T); B *= np.sign(-(B * Tv).sum(1))[:, None]; q = np.c_[(Nh * T).sum(1), (Nh * B).sum(1), np.maximum((Nh * Ng).sum(1), .2)]; nor[gy, gx] = uni(q)
    i = ni.distance_transform_edt(~lleno, return_distances=False, return_indices=True); col = col[i[0], i[1]]; nor[~lleno] = (0, 0, 1); dice('hoja lista, ocupada %.2f' % lleno.mean())
    J = lambda a, q: (lambda b: (Image.fromarray(np.clip(np.round(a), 0, 255).astype('u1')).save(b, 'JPEG', quality=q, subsampling=0, optimize=True), b.getvalue())[1])(io.BytesIO()); return SAL, J(col, 88), J(nor * 127.5 + 127.5, 86)

# ---------- 6. archivo ----------
def escribe(sal, J, partes, col, nor):
    b = bytearray(); ac, bv = [], []
    def vista(d, t=None): b.extend(b'\0' * (-len(b) % 4)); bv.append({'buffer': 0, 'byteOffset': len(b), 'byteLength': len(d), **({'target': t} if t else {})}); b.extend(d); return len(bv) - 1
    def mete(a, tipo, ct, t=None, lim=False, norm=False): a = np.asarray(a); ac.append({'bufferView': vista(a.tobytes(), t), 'componentType': ct, 'count': len(a), 'type': tipo, **({'normalized': True} if norm else {}), **({'min': np.atleast_1d(a.min(0)).tolist(), 'max': np.atleast_1d(a.max(0)).tolist()} if lim else {})}); return len(ac) - 1
    nod = json.loads(json.dumps(G0['nodes'])); mal = {i for i, n in enumerate(nod) if 'mesh' in n or (i not in JN and i > 4)}; viva = [i for i in range(len(nod)) if i not in mal]; nu = {a: k for k, a in enumerate(viva)}
    # el nudo del autor que llevaba todo a su escala pasa a metros, con el suelo en 0
    y0 = J['_y0']; M = mundo(3).copy(); M[:3] *= E0; M[1, 3] -= y0; nod[3]['matrix'] = (np.linalg.inv(mundo(2)) @ M).T.ravel().tolist(); MU = {}; dt = {}
    def baja(i, W):
        n = nod[i]
        if i in JN and HU[JN.index(i)] in J and i != 4:
            q = np.linalg.solve(W, [*J[HU[JN.index(i)]], 1])[:3]; dt[i] = q - np.array(n.get('translation', [0, 0, 0])); n['translation'] = q.tolist()
        W = W @ local(n); MU[i] = W; [baja(c, W) for c in n.get('children', []) if c not in mal]
    baja(0, np.eye(4)); IB = np.stack([np.linalg.inv(MU[i]).T for i in JN]).astype('<f4'); IB[:, :3, 3] = 0; IB[:, 3, 3] = 1; ib = mete(IB.reshape(-1, 16), 'MAT4', 5126)
    mats = [dict(name='Material.001', r=.80, m=0., nor=1), dict(name='casco', r=.52, m=0., nor=1), dict(name='ojo', r=.08, m=0.), dict(name='cuero', r=.62, m=0., nor=1), dict(name='hebilla', r=.42, m=.6), dict(name='crin', r=.72, m=0., nor=1, dos=1)]; MA = [{'name': m['name'], 'doubleSided': bool(m.get('dos')), 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': m['m'], 'roughnessFactor': m['r']}, **({'normalTexture': {'index': 1}} if m.get('nor') else {})} for m in mats]; me, nuevos = [], []
    for nom, ma, P, N, U, F, W in partes:
        u, inv = np.unique(F, return_inverse=True); F = inv.reshape(-1, 3); P, N, U, W = P[u], uni(N[u]), U[u], W[u]; i, w = cuatro(W); q = np.round(w * 65535); q[:, 0] += 65535 - q.sum(1); a = {'POSITION': mete(P.astype('<f4'), 'VEC3', 5126, 34962, True), 'NORMAL': mete(N.astype('<f4'), 'VEC3', 5126, 34962), 'TEXCOORD_0': mete(U.astype('<f4'), 'VEC2', 5126, 34962), 'JOINTS_0': mete(i.astype('u1'), 'VEC4', 5121, 34962), 'WEIGHTS_0': mete(q.astype('<u2'), 'VEC4', 5123, 34962, norm=True)}
        me.append({'name': nom, 'primitives': [{'attributes': a, 'indices': mete(F.astype('<u2').ravel(), 'SCALAR', 5123, 34963), 'material': ma, 'mode': 4}]}); nuevos.append({'name': nom, 'mesh': len(me) - 1, 'skin': 0}); print('  ', nom, len(P), 'vértices', len(F), 'triángulos')
    S = [nod[i] for i in viva]
    for n in S:
        if 'children' in n: n['children'] = [nu[c] for c in n['children'] if c in nu]
    pa = S[nu[4]]; pa.setdefault('children', []); pa['children'] += list(range(len(S), len(S) + len(nuevos))); S += nuevos; an = G0['animations'][0]; sm, ch, mem = [], [], {}
    for c in an['channels']:
        i, p = c['target']['node'], c['target']['path']; s = an['samplers'][c['sampler']]; v = acc(s['output']).astype('<f4')
        if p == 'translation': v = (v + dt.get(i, 0)).astype('<f4')
        if s['input'] not in mem: mem[s['input']] = mete(acc(s['input']).astype('<f4').ravel(), 'SCALAR', 5126, lim=True)
        sm.append({'input': mem[s['input']], 'output': mete(v, 'VEC4' if p == 'rotation' else 'VEC3', 5126), 'interpolation': 'LINEAR'}); ch.append({'sampler': len(sm) - 1, 'target': {'node': nu[i], 'path': p}})
    im = [{'name': n, 'mimeType': 'image/jpeg', 'bufferView': vista(d)} for n, d in (('mula_color', col), ('mula_relieve', nor))]; b.extend(b'\0' * (-len(b) % 4))
    j = {'asset': {'version': '2.0', 'generator': 'tools/mula.py', 'extras': {'title': 'Mula de carga', 'license': 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)', 'basado_en': G0['asset']['extras']}}, 'scene': 0, 'scenes': [{'nodes': [nu[0]]}], 'nodes': S, 'meshes': me, 'materials': MA, 'textures': [{'sampler': 0, 'source': 0}, {'sampler': 0, 'source': 1}], 'images': im, 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
         'skins': [{'inverseBindMatrices': ib, 'joints': [nu[i] for i in JN], 'skeleton': nu[SK['skeleton']]}], 'animations': [{'name': an['name'], 'samplers': sm, 'channels': ch}], 'accessors': ac, 'bufferViews': bv, 'buffers': [{'byteLength': len(b)}]}
    q = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); q += b' ' * (-len(q) % 4); open(sal, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(q) + len(b)) + struct.pack('<I4s', len(q), b'JSON') + q + struct.pack('<I4s', len(b), b'BIN\0') + b); dice(sal, os.path.getsize(sal), 'bytes', sum(len(p[5]) for p in partes), 'triángulos')
def todo():
    R = esculpe(); v, f, n = cuerpo(R); J = articula(R, v); W = pesos(R, v, f, J); cr, me, oj, (cu, he) = crin(R, v, W), mechon(R, v, W), ojos(), cabezada(R)
    Q = np.array([[0, 0, 0], [.30, 0, 0], [.30, .12, 0], [0, .12, 0]], float); TI = (Q, Q * 0 + [0, 0, 1], np.array([[0, 1, 2], [0, 2, 3]]))   # muestra de pelo que comparten crin y mechón
    SAL, col, nor = pinta(R, [('cuerpo', v, n, f, 1.), ('pelo', *TI, 1.), ('ojo', oj[0], oj[1], oj[2], 1.7), ('cuero', *cu[:3], .8), ('hebilla', *he[:3], .6)]); partes = []; A = []
    for (vm, fi, uv), (P, N, w) in zip(SAL, ((v, n, W), (*TI[:2], None), (oj[0], oj[1], oj[3]), (cu[0], cu[1], cu[3]), (he[0], he[1], he[3]))): A.append((P[vm], N[vm], uv, fi, None if w is None else w[vm]))
    P, N, U, F, w = A[0]; c = P[F].mean(1); yc = .097 - .25 * (c[:, 0] - np.where(c[:, 0] < .1, np.where(c[:, 2] > 0, -.468, -.442), np.where(c[:, 2] > 0, .690, .628))); k = (P[F][:, :, 1].max(1) < yc + .003) & (c[:, 1] < .12); partes += [('mula_pelo', 0, P, N, U, F[~k], w), ('mula_cascos', 1, P, N, U, F[k], w)]
    tu = np.empty((4, 2)); tu[A[1][3].ravel()] = A[1][2][A[1][3].ravel()]; o = [np.argmin(np.abs(A[1][0] - q).sum(1)) for q in Q]; tu = A[1][2][o]
    for nom, h in (('mula_crin', cr), ('mula_mechon', me)): s, t = np.clip(h[2][:, :1], .02, .98), np.clip(h[2][:, 1:], .03, .97); partes.append((nom, 5, h[0], h[1], (tu[0] * (1 - s) + tu[1] * s) * (1 - t) + (tu[3] * (1 - s) + tu[2] * s) * t, h[3], h[4]))
    for nom, ma, a in (('mula_ojos', 2, A[2]), ('cabezada', 3, A[3]), ('cabezada_aros', 4, A[4])): partes.append((nom, ma, *a))
    J['_y0'] = Y0[0]; escribe(RAIZ + '/modelos/mula.glb', J, partes, col, nor); print('muerdo', MUERDO.round(3), 'ojo', OJO.round(3)); D = R['D']
    for x in (-.34, -.2, -.05, .1, .25): h = np.linspace(.7, 1.6, 901); q = h[en(D, np.c_[h * 0 + x, h, h * 0]) < 0]; a = np.linspace(0, .3, 601); print('x %.2f: lomo %.3f, vientre %.3f, medio ancho a 1,30/1,15/1,00: %s' % (x, q.max(), q.min(), [round(float(a[en(D, np.c_[a * 0 + x, a * 0 + y, a]) < 0].max()), 3) for y in (1.3, 1.15, 1.0)]))
if __name__ == '__main__' and '--malla' not in sys.argv: todo()
