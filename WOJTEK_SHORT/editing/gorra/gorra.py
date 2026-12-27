#!/usr/bin/env python3
"""GORRA DE CAMPAÑA POLACA CON VISERA · malla, hojas y .glb. Modelada mirando dos fotos (frente y costado) de una gorra real; ningún píxel sale de las fotos: tela, costuras y águilas son dibujo propio.
   python3 gorra.py [puma] [caqui]      -> gorra_puma.glb y gorra_caqui.glb al lado de este archivo
Encaje: se mide la cabeza de ../modelos/mod/pol/pol.glb. El .glb queda en metros, en coordenadas del hueso 4 (cabeza) y ya girado: basta con soldado.b[4].add(gorra).
Se modela con la cara mirando a +z (y arriba, +x = izquierda del que la lleva) y recién al guardar se gira -18 grados, que es como está puesta la cabeza en esa malla.
Piezas: copa (dos caras, triángulo de atrás), forro, tafilete, vuelta doblada con orejas, visera, escudo del frente, tira, hebilla, cuatro ojales y águila.
Hojas de 2048: A = vuelta, visera, escudo y tira · B = copa, forro, tafilete, metales y águila. La tela va siempre a PX puntos por milímetro."""
import os, sys, io, json, struct, numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
AQ = os.path.dirname(os.path.abspath(__file__)); W = 2048; PX = 5.0; mm = .001
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
G = lambda a, s, m='nearest': nd.gaussian_filter(a, s, mode=m)
def gira(P, g): c, s = np.cos(np.radians(g)), np.sin(np.radians(g)); return np.stack([c * P[..., 0] + s * P[..., 2], P[..., 1], -s * P[..., 0] + c * P[..., 2]], -1)
def ruido(w, h, s, semilla, an=1.):   # manchas de azar suavizadas; las grandes se hacen en chico y se agrandan
    k = max(1, int(s / 3)); a, b = h // k + 3, w // k + 3; q = nd.gaussian_filter(np.random.RandomState(semilla).randn(a, b), (s / k, s * an / k), mode='wrap', truncate=3); q /= q.std()
    return q[:h, :w] if k == 1 else nd.map_coordinates(q, np.meshgrid(np.arange(h) / k, np.arange(w) / k, indexing='ij'), order=1).reshape(h, w)
# ================================================================= cabeza
HUESO = np.array([-.005, 1.6, -.03]); GIRO = -18.
def cabeza():
    f = open(AQ + '/../modelos/mod/pol/pol.glb', 'rb').read(); n = struct.unpack('<I', f[12:16])[0]; J = json.loads(f[20:20 + n]); B = f[28 + n:]
    def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC3': 3}[a['type']]; d = np.dtype({5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]); return np.ndarray((a['count'], c), d, B, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride', 0) or c * d.itemsize, d.itemsize)).astype(float)
    def mat(n):
        if 'matrix' in n: return np.array(n['matrix']).reshape(4, 4).T
        M = np.eye(4); x, y, z, w = n.get('rotation', [0, 0, 0, 1]); M[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(n.get('scale', [1, 1, 1])); M[:3, 3] = n.get('translation', [0, 0, 0]); return M
    def busca(i, M):
        n = J['nodes'][i]; M = M @ mat(n)
        if n.get('name') == 'Object_11': p = J['meshes'][n['mesh']]['primitives'][0]; return acc(p['attributes']['POSITION']) @ M[:3, :3].T + M[:3, 3], acc(p['indices']).astype(int).reshape(-1, 3)
        for c in n.get('children', []):
            q = busca(c, M)
            if q: return q
    P, I = next(q for q in (busca(r, np.eye(4)) for r in J['scenes'][0]['nodes']) if q); return gira(P - HUESO, -GIRO), I
CP, CI = cabeza(); CX, CZ = -.0068, .0165     # eje de la gorra
def radio(y, A):   # contorno de la cabeza a la altura y, visto desde el eje
    T = CP[CI]; d = T[..., 1] - y; S = []
    for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):   # el vértice c queda solo de un lado
        m = (d[:, a] * d[:, b] > 0) & (d[:, a] * d[:, c] <= 0); t = T[m]; e = d[m]; q = lambda i: t[:, i] + (t[:, c] - t[:, i]) * (e[:, i] / (e[:, i] - e[:, c]))[:, None]; S.append(np.stack([q(a), q(b)], 1))
    S = np.concatenate(S)[..., [0, 2]] - (CX, CZ); D = np.stack([np.sin(A), np.cos(A)], -1); r = np.zeros(len(A)); e = S[:, 1] - S[:, 0]
    for i, u in enumerate(D):
        den = u[0] * e[:, 1] - u[1] * e[:, 0]; den = np.where(abs(den) < 1e-12, 1e-12, den); t = (S[:, 0, 0] * e[:, 1] - S[:, 0, 1] * e[:, 0]) / den; k = (S[:, 0, 0] * u[1] - S[:, 0, 1] * u[0]) / den; ok = (t > 0) & (k > -.01) & (k < 1.01); r[i] = t[ok].max() if ok.any() else 0
    return r
# ================================================================= medidas (metros sobre el hueso; ángulo en grados desde el frente)
cur = lambda T: (lambda x, y: (lambda a: np.interp(abs((np.degrees(a) + 180) % 360 - 180), x, y)))(*map(np.array, zip(*T)))
BAJO = cur([(0, .1140), (12, .1137), (30, .1095), (50, .1015), (70, .0940), (88, .0885), (100, .0868), (118, .0855), (130, .0815), (145, .0735), (158, .0680), (180, .0665)])   # borde de abajo de la vuelta
ALTO = cur([(0, .1515), (10, .1520), (25, .1580), (45, .1715), (66, .1846), (69, .1848), (90, .1742), (113, .1610), (126, .1568), (150, .1540), (168, .1465), (180, .1435)])   # borde de arriba, con la punta de la oreja a 67 grados
TOPE = lambda z: np.interp(z, [-.075, -.05, -.01, .04, .08, .115], [.2130, .2122, .2105, .2112, .2150, .2190])       # filo de la copa
PERF = np.array([(0, 0), (.0004, .0060), (.0018, .0112), (.0045, .0168), (.0085, .0236), (.0132, .0312), (.0180, .0389), (.0230, .0467), (.0280, .0543), (.0332, .0616), (.0385, .0676), (.0440, .0716), (.0500, .0738), (.0560, .0748)])   # copa: cuánto baja del filo, medio ancho
sua1 = lambda f, a, g: np.mean([f(a + np.radians(g) * q) * p for q, p in zip(np.linspace(-1, 1, 9), (.3, .6, 1, 1.35, 1.5, 1.35, 1, .6, .3))], 0) * 9 / 8.0
N = 200; NG = 1440; AG = np.arange(NG) / NG * 2 * np.pi
_y = np.arange(.066, .150, .004); _r = np.stack([radio(y, AG[::8]) for y in _y]); _m = np.stack([(_y >= b - .001) & (_y <= b + .045) for b in BAJO(AG[::8])], 1); _r = np.where(_m, _r, 0).max(0); _r = np.maximum(_r, np.roll(_r[::-1], 1)); _s = nd.gaussian_filter1d(_r, 4, mode='wrap'); _s = _s + nd.gaussian_filter1d(np.maximum(_r - _s, 0), 4, mode='wrap') * 1.6; _s = np.maximum(_s, _r); _s = nd.gaussian_filter1d(_s, 1.2, mode='wrap')
RI = lambda a: np.interp(np.asarray(a) % (2 * np.pi), np.r_[AG[::8], 2 * np.pi], np.r_[_s, _s[0]]) + .0010        # contorno de adentro, apoyado en la cabeza
_b = np.stack([radio(y, AG[::8]) for y in np.arange(.060, .124, .002)]); _k = np.arange(.060, .124, .002); _q = np.stack([(_k >= b - .003) & (_k <= b + .005) for b in BAJO(AG[::8])], 1); _b = np.where(_q, _b, 0).max(0); _b = np.maximum(_b, np.roll(_b[::-1], 1)); _d = nd.gaussian_filter1d(np.clip(_s - _b - .0002, 0, .012), 3, mode='wrap'); _d = np.minimum(_d, np.clip(_s - _b, 0, 1) + .0004)
CIE = lambda a, dy: np.interp(np.asarray(a) % (2 * np.pi), np.r_[AG[::8], 2 * np.pi], np.r_[_d, _d[0]]) * (1 - sm(-.001, .020, dy))   # cuánto cierra el canto de abajo para tocar la cabeza donde el cráneo se mete (nuca)
pol = lambda a, r, y: np.stack([CX + r * np.sin(a), np.broadcast_to(y, np.shape(a)), CZ + r * np.cos(a)], -1)
_l = np.r_[0, np.cumsum(np.hypot(*np.diff(np.stack([(RI(AG) + .004) * np.sin(AG), (RI(AG) + .004) * np.cos(AG)]), axis=1, append=np.array([[0], [RI(0.) + .004]]))))]; A = np.interp(np.arange(N) / N * _l[-1], _l, np.r_[AG, 2 * np.pi]); PER = _l[-1]   # N columnas parejas en el contorno
A = (A - np.roll(A[::-1], 1) + 2 * np.pi * (np.arange(N) > 0)) / 2; H = N // 2   # simétricas: A[H] es la nuca
# ================================================================= malla: pedazos con su hoja, uv, luz horneada y canto
class Malla:
    def __init__(s): s.L = []
    def mas(s, hoja, nom, P, U, F, ao=1., canto=180, fuera=None):
        P = np.asarray(P, float).reshape(-1, 3); F = np.asarray(F); U = np.asarray(U, float).reshape(-1, 2)
        if fuera is not None: f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); c = P[F].mean(1); d = c - np.asarray(fuera, float) if np.ndim(fuera) == 1 and len(fuera) == 3 else fuera(c); F = F if (f * d).sum() > 0 else F[:, ::-1]
        s.L.append((hoja, nom, P, U, F, np.broadcast_to(np.asarray(ao, float).ravel() if np.ndim(ao) else ao, len(P)), canto))
    def fin(s):   # normales suaves soldando por posición; se parte el vértice donde el canto supera el ángulo
        R = {}
        for hoja, nom, P, U, F, ao, canto in s.L:
            f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); l = np.linalg.norm(f, axis=1); F, f = F[l > 1e-13], f[l > 1e-13]; fn = f / np.linalg.norm(f, axis=1)[:, None]; h = np.unique((P * 2e5).round().astype(int), axis=0, return_inverse=True)[1].ravel()
            if canto >= 180: n = np.zeros((h.max() + 1, 3)); [np.add.at(n, h[F[:, k]], f) for k in range(3)]; n /= np.maximum(np.linalg.norm(n, axis=1), 1e-20)[:, None]; q = (P, U, n[h], ao, F)
            else:
                c0 = np.cos(np.radians(canto)); ady = {}; [ady.setdefault(h[v], []).append(i) for i, t in enumerate(F) for v in t]; M = {}; o = []; FF = []
                for i, t in enumerate(F):
                    for v in t:
                        J = [j for j in ady[h[v]] if fn[j] @ fn[i] > c0]; nn = f[J].sum(0); nn /= np.linalg.norm(nn); k = (v, *(nn * 40).round().astype(int))
                        if k not in M: M[k] = len(o); o.append((v, nn))
                        FF.append(M[k])
                v = np.array([a for a, _ in o]); q = (P[v], U[v], np.array([b for _, b in o]), ao[v], np.array(FF).reshape(-1, 3))
            R.setdefault(hoja, []).append((nom,) + q)
        return R
def red(m, n, cierra=False):
    i, j = np.meshgrid(np.arange(m - 1), np.arange(n if cierra else n - 1), indexing='ij'); a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + j, (i + 1) * n + (j + 1) % n; k = ((i + j) % 2 == 0)[..., None]
    return np.where(np.concatenate([k] * 6, -1), np.stack([a, b, d, a, d, c], -1), np.stack([a, b, c, b, d, c], -1)).reshape(-1, 3)
# ================================================================= tela: resortes por distancia sobre una red (sirve para asentar la copa y para desplegarla en plano)
def lazos(m, n, cierra, saltos):   # pares de la red, separados en grupos sin vértices repetidos
    id_ = np.arange(m * n).reshape(m, n); O = []
    for di, dj, k in saltos:
        i, j = np.meshgrid(np.arange(m), np.arange(n), indexing='ij'); ok = (i + di < m) & (i + di >= 0) & ((j + dj < n) if not cierra else True); a, b = id_[i[ok], j[ok]], id_[(i + di)[ok], (j + dj)[ok] % n]; g = ((i[ok] // max(abs(di), 1)) % 2 if di else (j[ok] // abs(dj)) % 2)
        for q in (0, 1): O.append((a[g == q], b[g == q], k))
    return O
def asienta(P, inv, L, largos, vueltas, meta=None, km=0., g=0., amort=.90, extra=None):
    P = P.copy(); V = np.zeros_like(P); 
    for v in range(vueltas):
        P0 = P.copy(); V *= amort; V[:, 1] -= g; P = P + V * (inv[:, None] > 0)
        for (a, b, k), l in zip(L, largos):
            d = P[b] - P[a]; q = np.linalg.norm(d, axis=1); w = inv[a] + inv[b]; c = (k * (q - l) / np.maximum(q * np.maximum(w, 1e-9), 1e-12))[:, None] * d; P[a] += c * inv[a][:, None]; P[b] -= c * inv[b][:, None]
        if meta is not None: P += (meta - P) * (km * inv)[:, None]
        if extra: P = extra(P)
        V = P - P0
    return P
# ================================================================= copa
def copa_base():
    r0 = RI(AG) + .0026; o = np.stack([r0 * np.sin(AG), r0 * np.cos(AG)], 1); w0 = o[:, 0].max(); zc = o[o[:, 0].argmax(), 1]; zf, zb = o[:, 1].max() - zc, zc - o[:, 1].min(); q = np.clip(abs(o[:, 0]) / w0, 0, 1); ade = o[:, 1] >= zc
    filas = []; bajas = 11
    base = np.maximum(BAJO(A) + .010, sua1(ALTO, A, 6) - .040)
    def anillo(w, D):   # contorno en planta de una fila: medio ancho w, a D por debajo del filo
        k = sm(.070, .012, w); nf, nb = 2.15 + 2.2 * k, 2.1 + .5 * k; f = lambda n, L: L * np.clip(1 - q ** n, 0, 1) ** (1 / n); frente = zf + .0006 - .0040 * sm(.004, 0, D) + .0010 * sm(.03, .005, D); atras = np.interp(D, [0, .004, .02, .045, .065, .09], [-.0135, -.0095, -.0045, .0035, .0045, 0]) + zb
        z = np.where(ade, f(nf, frente), -f(nb, atras)); z = z * k + (1 - k) * np.where(ade, o[:, 1] - zc, (o[:, 1] - zc) * atras / zb); c = np.stack([np.sign(o[:, 0]) * q * w, z + zc], 1)
        l = np.r_[0, np.cumsum(np.hypot(*np.diff(np.r_[c, c[:1]], axis=0).T))]; lh = l[NG // 2]; s = np.arange(H + 1) / H; m = np.stack([np.interp(s * lh, l[:NG // 2 + 1], np.r_[c[:NG // 2 + 1, i]]) for i in (0, 1)], 1); e = m[1:-1][::-1] * (-1, 1); c = np.r_[m, e]; return c   # parejo por media vuelta y espejado
    alto = lambda z: TOPE(z + CZ); D1 = PERF[-1, 0]
    c0 = anillo(PERF[-1, 1] * w0 / .0755, D1); hom = alto(c0[:, 1]) - D1
    for i in range(bajas): t = i / bajas; c = anillo(w0, .09 - .03 * t) * (1 - t ** 2) + c0 * t ** 2; filas.append(np.stack([c[:, 0], base * (1 - t) + hom * t, c[:, 1]], 1))
    P2 = np.stack([np.interp(np.linspace(0, 1, 27), np.linspace(0, 1, len(PERF)), PERF[::-1, k]) for k in (0, 1)], 1); P2[1:-1] = nd.gaussian_filter1d(P2, .8, axis=0, mode='nearest')[1:-1]
    for D, w in P2: c = anillo(max(w, 1e-5) * w0 / .0755, D); filas.append(np.stack([c[:, 0], alto(c[:, 1]) - D, c[:, 1]], 1))
    P = np.array(filas); P[..., 0] += CX; P[..., 2] += CZ; return P, bajas
def copa():
    P, bajas = copa_base(); m = len(P); X = P.reshape(-1, 3); rn = np.random.RandomState(7)
    L = lazos(m, N, True, [(0, 1, 1.), (1, 0, 1.), (1, 1, .35), (1, -1, .35), (0, 2, .10), (2, 0, .10), (0, 4, .05), (4, 0, .05)]); i = np.repeat(np.arange(m), N)
    exc = nd.gaussian_filter(rn.randn(m, N), (3, 7), mode=('nearest', 'wrap')); exc = 1.016 + .024 * exc / exc.std(); exc = np.clip(exc, .995, 1.075).ravel()   # la tela sobra un poco, distinto en cada parte: de ahí salen las arrugas
    ang = np.tile(np.arange(N), m); punta = np.exp(-(np.minimum(ang, N - ang) / 9.) ** 2) + np.exp(-(abs(ang - H) / 7.) ** 2)
    exc = 1 + (exc - 1) * (1 - .8 * np.clip(punta, 0, 1)); lar = [np.linalg.norm(X[b] - X[a], axis=1) * (exc[a] + exc[b]) / 2 for a, b, k in L]
    inv = sm(1, 9, i); ini = X + (rn.randn(len(X), 3) * .0004 + nd.gaussian_filter(rn.randn(m, N, 3), (2.5, 5, 0), mode='nearest').reshape(-1, 3) * .010) * inv[:, None]
    # hundido blando de la copa: baja el medio y marca una vaguada a cada lado del filo
    dz = X[:, 2]; dx = X[:, 0] - CX; hun = np.exp(-((dz - .012) / .045) ** 2) * sm(.150, .19, X[:, 1]); meta = X.copy(); meta[:, 1] -= .0040 * hun * np.exp(-((abs(dx) - .020) / .017) ** 2) ; kmet = .012 + .10 * np.clip(punta, 0, 1) + .05 * (i >= m - 3)
    esp = (-np.arange(N)) % N; fil = (m - 1) * N + np.arange(N)
    def extra(Q): Q[fil, 0] = CX; Q[fil, 1:] = (Q[fil, 1:] + Q[fil[esp], 1:]) / 2; return Q
    Q = asienta(ini, inv, L, lar, 420, meta, 0, 0.000006, .92, lambda q: extra(q + (meta - q) * (kmet * inv)[:, None])); return Q.reshape(m, N, 3), bajas
def despliega(P):   # red de media copa a plano, lo más rígido posible: cada triángulo busca su giro y después se acomodan todos juntos. La primera columna queda recta en x = 0
    from scipy.sparse import coo_matrix; from scipy.sparse.linalg import splu
    m, n = P.shape[:2]; dh = np.linalg.norm(np.diff(P, axis=1), axis=2); dv = np.linalg.norm(np.diff(P, axis=0), axis=2); X = np.zeros((m, n, 2)); X[:, 1:, 0] = np.cumsum(dh.mean(0))[None]; X[1:, :, 1] = np.cumsum(dv, 0); X = X.reshape(-1, 2); F = red(m, n); V = P.reshape(-1, 3); N_ = m * n
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; e = np.linalg.norm(b - a, axis=1); ux = (b - a) / np.maximum(e, 1e-9)[:, None]; w = c - a; cx = (w * ux).sum(1); cy = np.maximum(np.linalg.norm(w - cx[:, None] * ux, axis=1), 2e-5); T = np.zeros((len(F), 3, 2)); T[:, 1, 0] = np.maximum(e, 2e-5); T[:, 2, 0] = cx; T[:, 2, 1] = cy
    f0 = X[F]; giro = (f0[:, 1, 0] - f0[:, 0, 0]) * (f0[:, 2, 1] - f0[:, 0, 1]) - (f0[:, 1, 1] - f0[:, 0, 1]) * (f0[:, 2, 0] - f0[:, 0, 0]); T[giro < 0, :, 1] *= -1; ar = [(0, 1, 2), (1, 2, 0), (2, 0, 1)]; ct = []
    for i, j, k in ar: p, q = T[:, i] - T[:, k], T[:, j] - T[:, k]; ct.append(np.clip((p * q).sum(1) / np.maximum(abs(p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]), 1e-12), .05, 8) / 2)
    I = np.concatenate([F[:, i] for i, j, k in ar]); J = np.concatenate([F[:, j] for i, j, k in ar]); C = np.concatenate(ct); L = coo_matrix((np.r_[C, C, -C, -C], (np.r_[I, J, I, J], np.r_[I, J, J, I])), (N_, N_)).tocsc(); c0 = np.arange(m) * n; peso = lambda ii: coo_matrix((np.full(len(ii), 1e5), (ii, ii)), (N_, N_)).tocsc(); Sx, Sy = splu(L + peso(c0)), splu(L + peso(np.array([(m // 2) * n])))
    for _ in range(120):
        M = sum(ct[q][:, None, None] * ((X[F[:, i]] - X[F[:, j]])[:, :, None] * (T[:, i] - T[:, j])[:, None, :]) for q, (i, j, k) in enumerate(ar)); g = np.arctan2(M[:, 1, 0] - M[:, 0, 1], M[:, 0, 0] + M[:, 1, 1]); co, se = np.cos(g), np.sin(g); B = np.zeros((N_, 2))
        for q, (i, j, k) in enumerate(ar): d = T[:, i] - T[:, j]; r = ct[q][:, None] * np.stack([co * d[:, 0] - se * d[:, 1], se * d[:, 0] + co * d[:, 1]], 1); np.add.at(B, F[:, i], r); np.add.at(B, F[:, j], -r)
        X = np.stack([Sx.solve(B[:, 0]), Sy.solve(B[:, 1])], 1)
    return X.reshape(m, n, 2)
# ================================================================= vuelta doblada (la solapa con orejas): lámina cerrada con espesor, ruedo arriba y canto abajo
_on = [np.random.RandomState(31).randn(400), np.random.RandomState(32).randn(400)]; onda = [nd.gaussian_filter1d(q, s, mode='wrap') for q, s in zip(_on, (11, 26))]; onda = [q / q.std() for q in onda]; ond = lambda k, a: np.interp(np.asarray(a) % (2 * np.pi) / (2 * np.pi) * 400, np.arange(401), np.r_[onda[k], onda[k][0]])
grados = lambda a: abs((np.degrees(a) + 180) % 360 - 180)
yb = lambda a: sua1(BAJO, a, 5)
yt = lambda a: sua1(ALTO, a, 3.2) + .0007 * ond(0, a) * sm(8, 30, grados(a))
def vuelta_r(a, t):   # radio de la cara de adentro de la vuelta, t: 0 abajo, 1 arriba
    g = grados(a); return RI(a) + .0036 + .0014 * t + .0014 * np.sin(np.pi * np.clip(t, 0, 1)) - .0030 * np.clip(t, 0, 1) ** 2.2 * np.exp(-((g - 67) / 24.) ** 2) + (.0011 * ond(1, a) * np.sin(np.pi * np.clip(t, 0, 1)) + .0007 * ond(0, a + 1) * np.clip(t, 0, 1) ** 1.5) * sm(16, 40, g) + .0022 * np.sin(np.pi * np.clip(t * 1.05, 0, 1)) * sm(105, 160, g)
ESPV = .0024
def vuelta_sec(a):   # filas de la sección, de adentro abajo hacia afuera y arriba, y otra vez adentro
    y0, y1 = yb(a), yt(a); h = y1 - y0; O = []
    for dy, e in ((.0050, -.0033), (.0012, -.0034), (.0001, -.0024), (-.0003, -.0004), (.0003, .0012), (.0016, .0021), (.0042, .0025)): O.append((y0 + dy, vuelta_r(a, dy / h) + e - CIE(a, dy), 0))
    for t in np.linspace(.14, .86, 9): dy = .0042 + (h - .0100) * (t - .14) / .72 + (0 if t > .14 else .0008); O.append((y0 + dy, vuelta_r(a, t) + ESPV - CIE(a, dy), 1))
    for dy, e in ((.0050, .0027), (.0022, .0029), (.0008, .0026), (.0001, .0017), (.0001, .0009), (.0009, .0001), (.0030, -.0002), (.0060, 0)): O.append((y1 - dy, vuelta_r(a, 1 - dy / h) + e, 1))
    for t in (.72, .52): O.append((y0 + h * t, vuelta_r(a, t), 1))
    return O
def vuelta():
    S = vuelta_sec(A); return np.stack([pol(A, r, y) for y, r, _ in S])
def fuera_vuelta(x, y, e=0.):   # punto de la cara de afuera, por x (adelante) y altura
    x = np.asarray(x, float); a = np.arcsin(np.clip((x - CX) / .1, -1, 1))
    for _ in range(12): r = vuelta_r(a, np.clip((y - yb(a)) / (yt(a) - yb(a)), 0, 1)) + ESPV + e; a = np.arcsin(np.clip((x - CX) / r, -1, 1))
    return pol(a, r, y)
# ================================================================= visera
VA = np.radians(74)
def visera(nv=68, nw=15):
    v = np.linspace(-1, 1, nv + 1); v = np.sign(v) * abs(v) ** .94; a = v * VA; n = 2.35; f = v * np.pi / 2; pw = lambda q: np.sign(q) * abs(q) ** (2 / n)
    A0 = pol(a, RI(a) + .0022 - CIE(a, .003), yb(a) + .0030); E = np.stack([CX + .0835 * pw(np.sin(f)), .0850 + .0070 * abs(v) ** 2.0, .042 + .1315 * abs(np.cos(f)) ** (2 / n)], -1)
    rad = np.stack([np.sin(a), 0 * a, np.cos(a)], -1); k = .96 * sm(.80, .99, abs(v))[:, None]; E = E * (1 - k) + (A0 + rad * .0016 - (0, .0004, 0)) * k   # las puntas se meten debajo de la vuelta
    C = A0 + rad * (.024 * np.cos(f)[:, None] + .003) + (np.array([0, -.0105, 0]) * np.cos(f)[:, None] + np.array([0, -.0015, 0])); w = np.linspace(0, 1, nw)[:, None, None]; S = (1 - w) ** 2 * A0 + 2 * w * (1 - w) * C + w ** 2 * E
    S[..., 1] += .0005 * np.sin(v * 7 + 1)[None] * w[..., 0] * (1 - abs(v)[None] ** 4) + .0010 * np.exp(-((v[None] - .32) / .10) ** 2) * w[..., 0] ** 2 - .0008 * np.exp(-((v[None] + .45) / .12) ** 2) * w[..., 0] ** 2   # apenas marchita, como tela
    return S
def normales(S, cierra=False):   # de una red
    dj = (np.roll(S, -1, 1) - np.roll(S, 1, 1)) if cierra else np.gradient(S, axis=1); di = np.gradient(S, axis=0); n = np.cross(dj, di); return n / np.maximum(np.linalg.norm(n, axis=2), 1e-12)[..., None]
# ================================================================= hojas
class Hoja:
    def __init__(s): s.C = np.full((W, W, 3), .25); s.A = np.zeros((W, W)); s.R = np.full((W, W), .95); s.M = np.zeros((W, W)); s.Z = {}
    def zona(s, nom, x, y, w, h, x0, y1, esc=PX): s.Z[nom] = (x, y, w, h, x0, y1, esc)   # esquina, tamaño y a qué milímetro corresponde el borde izquierdo y el de arriba
    def uv(s, nom, P): x, y, w, h, x0, y1, e = s.Z[nom]; P = np.asarray(P, float) / mm; q = np.stack([x + (P[..., 0] - x0) * e, y + (y1 - P[..., 1]) * e], -1); return q / W
    def red(s, nom): x, y, w, h, x0, y1, e = s.Z[nom]; X, Y = np.meshgrid(x0 + (np.arange(w) + .5) / e, y1 - (np.arange(h) + .5) / e); return X, Y
    def corte(s, nom): x, y, w, h = s.Z[nom][:4]; return np.s_[y:y + h, x:x + w]
    def cerca_de(s, X, Y, P, alc):   # casillas de 8 mm por donde pasa el trazo, más un margen: evita medir la hoja entera
        c = 8.; x0, y0 = X.min() - 40, Y.min() - 40; n, m = int((X.max() - x0 + 40) / c) + 1, int((Y.max() - y0 + 40) / c) + 1; g = np.zeros((m, n), bool); g[np.clip(((P[:, 1] - y0) / c).astype(int), 0, m - 1), np.clip(((P[:, 0] - x0) / c).astype(int), 0, n - 1)] = 1; g = nd.binary_dilation(g, np.ones((3, 3)), iterations=int(np.ceil(alc / c))); return g[((Y - y0) / c).astype(int), ((X - x0) / c).astype(int)].ravel()
    def linea(s, nom, L, alc=9.):   # distancia (mm) con signo a un trazo y largo recorrido
        X, Y = s.red(nom); L = np.asarray(L, float); d = np.r_[0, np.cumsum(np.hypot(*np.diff(L, axis=0).T))]; q = np.arange(0, d[-1], .12); P = np.stack([np.interp(q, d, L[:, k]) for k in (0, 1)], 1); T = np.gradient(P, axis=0); q2 = np.stack([X, Y], -1).reshape(-1, 2); e, i = np.full(len(q2), np.inf), np.zeros(len(q2), int); ce = s.cerca_de(X, Y, P, alc); e[ce], i[ce] = cKDTree(P).query(q2[ce], distance_upper_bound=alc); ok = np.isfinite(e); i = np.where(ok, i, 0); r = np.stack([X.ravel(), Y.ravel()], 1) - P[i]; sg = np.sign(T[i, 0] * r[:, 1] - T[i, 1] * r[:, 0]); e = np.where(ok, e, 99.); return (e * np.where(ok, sg, 1)).reshape(X.shape), np.where(ok, q[i], 0).reshape(X.shape), abs(e).reshape(X.shape)
    def cose(s, nom, L, hilo, puntada=2.6, hondo=.20, frunce=.10, grueso=.34):   # pespunte: surco, puntadas en relieve y tela fruncida a los lados
        d, l, e = s.linea(nom, L); k = s.corte(nom); f = (l / puntada) % 1; pu = sm(.0, .10, f) * sm(.86, .74, f) * np.exp(-(e / grueso) ** 4); s.A[k] += -hondo * np.exp(-(e / .75) ** 2) + .24 * pu + frunce * np.sin(l / puntada * 2 * np.pi / 1.9 + 1.7 * np.sin(l / 23)) * np.exp(-((e - 1.6) / 1.5) ** 2) * sm(.2, 1., e)
        s.C[k] *= (1 - .30 * np.exp(-(e / .55) ** 2) + .05 * np.exp(-((e - 1.7) / .8) ** 2))[..., None]; s.C[k] = s.C[k] * (1 - .85 * pu[..., None]) + np.array(hilo) * (.92 + .16 * np.sin(l * 6))[..., None] * .85 * pu[..., None]
    def union(s, nom, L, alto=.35, lado=1):   # dos paños cosidos: uno queda más alto
        d, l, e = s.linea(nom, L); k = s.corte(nom); s.A[k] += alto * sm(-.35, .35, d * lado) * sm(8.5, 2.5, e) - .45 * np.exp(-(e / .38) ** 2) + .07 * np.sin(l * 1.25) * np.exp(-((e - 1.4) / 1.3) ** 2); s.C[k] *= (1 - .52 * np.exp(-(e / .42) ** 2))[..., None]
    def sombra(s, nom, bx, by, k, an): X, Y = s.red(nom); d = np.maximum(np.maximum(bx[0] - X, X - bx[1]), np.maximum(by[0] - Y, Y - by[1])); s.C[s.corte(nom)] *= (1 - k * np.exp(-(np.maximum(d, 0) / an) ** 1.3))[..., None]   # junto a una pieza cosida encima
    def borde(s, nom, L, ancho=5.5, luz=.05):   # ruedo gastado: el canto se aclara y adentro del doblez queda un escalón
        d, l, e = s.linea(nom, L, 12); k = s.corte(nom); n = ruido(e.shape[1], e.shape[0], 7, 5); s.C[k] *= (1 + (luz * 1.6 + .05 * n) * np.exp(-(e / 1.1) ** 2) - .07 * np.exp(-((e - ancho) / .7) ** 2))[..., None]; s.A[k] += .22 * sm(ancho + .6, ancho - .5, e)
    def guarda(s, relieve=1.):
        gy, gx = np.gradient(s.A); k = s.E * relieve; z = 1 / np.sqrt(1 + (gx * k) ** 2 + (gy * k) ** 2); nn = np.stack([-gx * k * z, gy * k * z, z], -1) * .5 + .5; O = []
        for a, q in ((s.C, 93), (nn, 95), (np.stack([np.ones((W, W)), np.clip(s.R, .05, 1), np.clip(s.M, 0, 1)], -1), 90)): b = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')).save(b, 'JPEG', quality=q, subsampling=0, optimize=True); O.append(b.getvalue())
        return O
C8 = lambda r, g, b: np.array([r, g, b]) / 255
def manchas(X, Y, semilla, esc):   # camuflaje «puma»: manchas oscuras redondeadas, apretadas, con caminos claros entre medio. esc(x, y): tamaño medio en mm
    rn = np.random.RandomState(semilla); x0, x1, y0, y1 = X.min() - 25, X.max() + 25, Y.min() - 25, Y.max() + 25; c = np.stack([rn.uniform(x0, x1, 26000), rn.uniform(y0, y1, 26000)], 1); r = esc(c[:, 0], c[:, 1]) * rn.choice([.55, .8, 1., 1.25], 26000, p=[.2, .3, .3, .2])
    lad = 20.; caj = {}
    for q, a in zip(c, r):   # dardos: entra la mancha que no pisa a las vecinas
        g = (int(q[0] // lad), int(q[1] // lad)); vec = [p for i in (-1, 0, 1) for j in (-1, 0, 1) for p in caj.get((g[0] + i, g[1] + j), ())]
        if all(((x - q[0]) ** 2 + ((y - q[1]) * 1.18) ** 2) > ((b + a) * .5) ** 2 for x, y, b in vec): caj.setdefault(g, []).append((q[0], q[1], a))
    T_ = np.array([p for v in caj.values() for p in v]); S, Rr = T_[:, :2], T_[:, 2]
    h, w = X.shape; s = X[0, 1] - X[0, 0]; f = 1 / s; wx, wy = [ruido(w, h, 3.2 * f, semilla + k) * .62 + ruido(w, h, 1.1 * f, semilla + 5 + k) * .20 for k in (1, 2)]; Q = np.stack([(X + wx).ravel(), ((Y + wy) * 1.18).ravel()], 1); t = cKDTree(S * (1, 1.18)); d, i = t.query(Q, k=3); pw = d - Rr[i] * .42; o = pw.argsort(1); pw = np.take_along_axis(pw, o, 1); i = np.take_along_axis(i, o, 1)
    e = ((pw[:, 1] - pw[:, 0]) * .5).reshape(h, w); i0 = i[:, 0].reshape(h, w); lejos = pw[:, 0].reshape(h, w); gap = .69 + .22 * ruido(w, h, 6 * f, semilla + 9) + .10 * ruido(w, h, 1.5 * f, semilla + 11); m = (e > gap) & (lejos < Rr[i0] * .34 + .5); m = G(m.astype(float), .95 * f); m = sm(.36, .66, m + .05 * ruido(w, h, .5 * f, semilla + 12)); t = rn.uniform(-1, 1, len(S))[i0]; return m, t
def tejido(X, Y, paso, angulo=58.):   # sarga: cordoncillo en diagonal y trama
    c, s = np.cos(np.radians(angulo)), np.sin(np.radians(angulo)); q = X * c + Y * s; return .62 * np.sin(q / paso * 2 * np.pi) + .38 * np.sin((X * s - Y * c) / (paso * 1.22) * 2 * np.pi)
def pliegues(w, h, semilla, s):   # arrugas finas de tela usada, en mm
    a = ruido(w, h, 5 * s, semilla, 2.2) ; b = ruido(w, h, 2.2 * s, semilla + 1, 1.6); c = ruido(w, h, 11 * s, semilla + 2); g = ruido(w, h, 6.5 * s, semilla + 3, .45) + .5 * ruido(w, h, 5 * s, semilla + 4, 2.6); return .17 * (1 - np.abs(a)) + .06 * (1 - np.abs(b)) * sm(-.4, 1.2, c) + .16 * c + .24 * np.sqrt(g * g + .05) * sm(-.3, 1.3, ruido(w, h, 14 * s, semilla + 5))
def tela(h_, nom, tipo, semilla, esc, sube=(0, 0)):
    X, Y = h_.red(nom); h, w = X.shape; k = h_.corte(nom); s = h_.Z[nom][6]; X = X + sube[0]; Y = Y + sube[1]; pl = 1.7 * pliegues(w, h, semilla + 40, s); mu = ruido(w, h, 26 * s / 2, semilla + 50); fi = ruido(w, h, .55, semilla + 60)
    if tipo == 'puma': m, t = manchas(X, Y, semilla, esc); te = tejido(X, Y, .78); cl, os_ = C8(76, 81, 52), C8(48, 53, 37); c = cl * (1 - m[..., None]) + os_ * (1 + .09 * t)[..., None] * m[..., None]; c = c * (1 + .045 * te + .045 * fi + .045 * mu + .12 * (pl - pl.mean()))[..., None]; r = .93 - .03 * m + .02 * mu; am = .030
    else: te = tejido(X, Y, .92, 50); pelo = ruido(w, h, .9, semilla + 61, 3.); hi = ruido(w, h, .6, semilla + 62, 5.); c = C8(84, 80, 56) * (1 + .070 * te + .055 * fi + .05 * pelo + .030 * mu + .11 * (pl - pl.mean()))[..., None] + np.array([.016, .010, -.004]) * hi[..., None] + np.array([.004, .0, -.003]) * ruido(w, h, 8 * s, semilla + 63)[..., None]; r = .97 + .02 * mu; am = .045
    h_.C[k] = c; h_.A[k] = pl + am * te + .012 * fi; h_.R[k] = r
# ================================================================= águila: relieve en milímetros, dibujo propio. Las dos comparten cuerpo y alas; la de guerra lleva corona y escudo liso
EA = 13.  # puntos por milímetro
def aguila(corona):
    X, Y = np.meshgrid(np.arange(-20.5, 20.5, 1 / EA), np.arange(30.5 if corona else 26.5, -26.5, -1 / EA)); Z = np.full(X.shape, -1.)
    def pon(m, z): Z[m] = z[m]
    def eje(P):   # distancia y avance (0 a 1) sobre una curva por puntos
        P = np.array(P, float); t = np.linspace(0, 1, 90)[:, None]; C = (1 - t) ** 2 * P[0] + 2 * t * (1 - t) * P[1] + t * t * P[2] if len(P) == 3 else P[0] + (P[1] - P[0]) * t; d, i = cKDTree(C).query(np.stack([X, Y], -1).reshape(-1, 2)); T = np.gradient(C, axis=0); q = np.stack([X.ravel(), Y.ravel()], 1) - C[i]; sg = np.sign(T[i, 0] * q[:, 1] - T[i, 1] * q[:, 0]); return d.reshape(X.shape), (i / 89.).reshape(X.shape), sg.reshape(X.shape), np.linalg.norm(np.diff(C, axis=0), axis=1).sum()
    def pluma(P, an, z0, alto=.42, barbas=True):
        d, t, sg, L = eje(P); wd = an * np.minimum(.55 + 1.1 * t, 1) * np.sqrt(np.clip(1 - np.clip((t - .52) / .48, 0, 1) ** 1.9, 0, 1)); m = (d < wd) & (wd > .02); q = d / np.maximum(wd, .02); z = z0 + alto * np.sqrt(np.clip(1 - q ** 2.4, 0, 1)) - .16 * np.exp(-(d / .13) ** 2) * (t < .93)
        if barbas: z = z + .045 * np.sin((t * L * .8 - d * 1.5) * 2 * np.pi / .62) * (q < .86)
        pon(m, z)
    def disco(x, y, r, z0, alto, pot=2.): e = np.hypot(X - x, Y - y); pon(e < r, z0 + alto * np.clip(1 - (e / r) ** pot, 0, 1) ** .5)
    def poli(L, z0, alto, an):   # figura cerrada con canto redondeado
        from PIL import ImageDraw; im = Image.new('L', (X.shape[1] * 2, X.shape[0] * 2)); ImageDraw.Draw(im).polygon([((x - X[0, 0]) * EA * 2, (Y[0, 0] - y) * EA * 2) for x, y in L], fill=255); m = np.asarray(im.resize((X.shape[1], X.shape[0]), Image.BOX)) > 127; e = nd.distance_transform_edt(m) / EA; pon(m, z0 + alto * np.sqrt(np.clip(1 - (1 - np.clip(e / an, 0, 1)) ** 2, 0, 1)))
    # escudo de las amazonas: media luna con botones en las puntas
    e = np.hypot(X / 17., (Y + 11.6) / 13.6); arr = Y < -11.2; pon((e < 1) & arr, .30 + .30 * np.sqrt(np.clip(1 - abs((e - .84) / .17) ** 3, 0, 1)) * (e > .67) + .10 * (e < .64)); en = (e < .64) & arr; Z[en] += (.30 * np.clip(1 - e / .64, 0, 1) ** .6)[en]
    for r in (.665, .985): k = arr & (e < 1); Z[k] += (.20 * np.exp(-((e - r) / .012) ** 2))[k]
    if not corona: [disco(15.0 * .83 * np.cos(g) * 1.12, -11.6 - 13.6 * .83 * np.sin(g), .62, .62, .30) for g in np.radians((28, 42, 56, 72, 108, 124, 138, 152))]
    pon((abs(X) < 14.5) & (abs(Y + 11.7) < .85), .75 + .28 * np.sqrt(np.clip(1 - ((Y + 11.7) / .85) ** 2, 0, 1)))
    for s in (-1, 1):   # alas abiertas y levantadas: cobertoras largas, medias y el brazo
        R_ = [((-3.4, 4.6), (-6.6, 1.2), (-8.3, -3.6)), ((-4.0, 6.2), (-9.2, 2.2), (-12.6, -4.6)), ((-4.8, 8.0), (-11.6, 4.6), (-16.9, -1.8)), ((-5.6, 10.0), (-13., 8.2), (-19.2, 4.0)), ((-6.4, 12.4), (-13.4, 12.2), (-20.0, 9.8)), ((-7.0, 14.8), (-13.6, 16.2), (-20.1, 15.4)), ((-7.4, 17.2), (-13., 19.6), (-19.6, 20.4)), ((-7.4, 19.2), (-12., 22.8), (-18.6, 24.4))]
        for k, P in enumerate(R_): pluma([(x * -s, y) for x, y in P], 1.95 - .03 * k, .30 + .035 * k)
        for k, P in enumerate(R_): p = np.array(P); q = p[0] + (p[2] - p[0]) * (.50 + .02 * k); pluma([(x * -s, y) for x, y in (p[0], (p[0] + q) / 2 + (0, .5), q)], 1.50, .62 + .03 * k, .36)
        for k in range(9): t = k / 8; b = np.array([-3.0 - 5.2 * t ** .7, 5.2 + 15.6 * t]); q = b + np.array([-3.5 + .6 * t, -1.9 + 3.6 * t]); pluma([(b[0] * -s, b[1]), (q[0] * -s, q[1])], .95, .98 + .02 * k, .30, False)
        d, t, _, L = eje([(-2.6 * -s, 4.6), (-7.2 * -s, 9.), (-6.9 * -s, 21.4)]); wd = 1.55 - .75 * t; pon(d < wd, 1.12 + .42 * np.sqrt(np.clip(1 - (d / wd) ** 2, 0, 1)))
        # muslo con pluma, pata y garras sobre el escudo
        d, t, _, L = eje([(-1.6 * -s, .6), (-4.6 * -s, -2.8), (-8.6 * -s, -5.4)]); wd = 2.1 - .9 * t; pon(d < wd, .95 + .55 * np.sqrt(np.clip(1 - (d / wd) ** 2, 0, 1)) + .07 * np.sin(t * L * 5 + d * 3))
        d, t, _, L = eje([(-8.2 * -s, -5.2), (-14.6 * -s, -8.2)]); pon(d < .85, .92 + .42 * np.sqrt(np.clip(1 - (d / .85) ** 2, 0, 1)) + .07 * np.sin(t * L * 7))
        for a, b, c in (((-13.6, -7.9), (-17.2, -6.9), (-17.6, -9.0)), ((-13.8, -8.2), (-16.6, -9.0), (-16.2, -10.9)), ((-13.2, -8.2), (-13.8, -10.2), (-12.6, -11.4)), ((-12.6, -7.5), (-13.4, -5.6), (-15.4, -5.4))): d, t, _, L = eje([(q[0] * -s, q[1]) for q in (a, b, c)]); wd = .66 * (1 - .75 * t); pon(d < wd, 1.0 + .38 * np.sqrt(np.clip(1 - (d / wd) ** 2, 0, 1)))
        disco(14.4 * s, -12.6, 4.05, .85, .16, 8); e = np.hypot(X - 14.4 * s, Y + 12.6); k = e < 4.05; Z[k] += (.34 * np.exp(-((e - 3.45) / .42) ** 2) - .12 * np.exp(-((e - 2.6) / .3) ** 2))[k]
        if corona: disco(14.4 * s, -12.6, 1.75, 1.0, .45)
        else: poli([(14.4 * s + r * np.sin(g), -12.6 + r * np.cos(g)) for g, r in zip(np.arange(10) * np.pi / 5, [2.35, .95] * 5)], 1.0, .42, .8)
    # cola
    for P, an, z in (((( -1.2, -6.), (-4.8, -8.4), (-5.6, -12.6)), 1.05, .95), (((1.2, -6.), (4.8, -8.4), (5.6, -12.6)), 1.05, .95), (((-.8, -6.), (-3.2, -9.), (-3.4, -14.4)), 1.15, 1.08), (((.8, -6.), (3.2, -9.), (3.4, -14.4)), 1.15, 1.08), (((0, -5.5), (0, -11.), (0, -17.2)), 1.5, 1.2)): pluma(P, an, z, .40)
    # cuerpo con escamas y cabeza mirando a la derecha del que la lleva
    yy = np.array([-7.6, -5, -2, 2, 6, 10, 14, 18, 21, 22.6]); an = np.interp(Y, yy, [1.2, 1.9, 3.0, 4.0, 4.5, 4.3, 3.5, 2.6, 2.15, 1.7]); cx = np.interp(Y, yy, [0, 0, 0, 0, 0, 0, -.1, -.4, -.8, -1.1]); q = (X - cx) / an; m = (abs(q) < 1) & (Y > -7.6) & (Y < 22.6); esc = np.maximum(np.cos((X * 1.05 + Y * .62) * np.pi / 1.15), np.cos((X * 1.05 - Y * .62) * np.pi / 1.15)); pon(m, 1.15 + 1.05 * np.sqrt(np.clip(1 - q ** 2, 0, 1)) - .15 * sm(.80, .98, esc))
    poli([(-1.2, 24.9), (-3.0, 24.7), (-5.2, 24.0), (-6.6, 22.7), (-6.7, 21.2), (-5.9, 21.9), (-4.6, 22.2), (-4.0, 21.7), (-2.4, 21.0), (.9, 20.4), (1.1, 22.8), (.4, 24.3)], 1.55, .75, 1.3); disco(-2.5, 23.4, .50, 2.05, .35); d, t, _, L = eje([(-6.0, 22.4), (-3.9, 22.6)]); Z[d < .2] -= .3
    if corona:   # corona abierta de tres florones y diadema
        poli([(-3.5, 25.0), (-4.5, 28.0), (-3.0, 26.9), (-2.5, 28.9), (-1.35, 27.1), (-.2, 28.9), (.35, 26.9), (1.8, 28.0), (.9, 25.0)], 1.6, .5, .7); [disco(x, y, .52, 1.75, .5) for x, y in ((-4.5, 28.2), (-2.55, 29.1), (-.15, 29.1), (1.85, 28.2))]; pon((abs(X + 1.3) < 2.55) & (abs(Y - 25.1) < .55), 1.85 + .35 * np.sqrt(np.clip(1 - ((Y - 25.1) / .55) ** 2, 0, 1)))
    # fondo entre plumas: chapa que las une, sin huecos sueltos de menos de medio milímetro
    m = nd.binary_closing(Z > -.5, iterations=int(.35 * EA)); m = nd.binary_opening(m, iterations=2); Z = np.where(m, np.maximum(Z, .22), 0.); return X, Y, G(Z, .6), m
def malla_aguila(X, Y, Z, m, paso=.80):   # red recortada: los puntos cercanos al contorno se corren hasta el contorno
    D = (nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)) / EA; D = G(D, 1.2); lee = lambda C, x, y, o=1: nd.map_coordinates(C, [(Y[0, 0] - y) * EA, (x - X[0, 0]) * EA], order=o, mode='nearest'); gy, gx = np.gradient(D); gx, gy = gx * EA, -gy * EA
    x, y = [q.ravel().copy() for q in np.meshgrid(np.arange(X.min(), X.max(), paso), np.arange(Y.min(), Y.max(), paso))]; n = len(np.arange(X.min(), X.max(), paso)); F = red(len(x) // n, n)
    def corre(x, y, cu, v=4):
        for _ in range(v): d, a, b = lee(D, x, y), lee(gx, x, y), lee(gy, x, y); l = np.maximum(a * a + b * b, .25); x, y = x - np.where(cu, np.clip(d * a / l, -.1, .1), 0), y - np.where(cu, np.clip(d * b / l, -.1, .1), 0)
        return x, y
    d = lee(D, x, y); bo = abs(d) < paso * .28; x, y = corre(x, y, bo, 6); d = np.where(bo, 0., d); P = [np.stack([x, y], 1)]; o = len(x); cor = {}; ex = []; T_ = []
    def corta(i, j):   # punto del contorno sobre la arista
        k = (min(i, j), max(i, j))
        if k not in cor: t = d[i] / (d[i] - d[j]); cor[k] = o + len(ex); ex.append((x[i] + (x[j] - x[i]) * t, y[i] + (y[j] - y[i]) * t))
        return cor[k]
    for t in F[(d[F] > 0).any(1)]:
        s_ = np.sign(d[t]).astype(int); k = (s_ < 0).sum()
        if k == 0: T_.append(tuple(t)); continue
        L = []
        for a, b in ((0, 1), (1, 2), (2, 0)):
            if s_[a] >= 0: L.append(t[a])
            if s_[a] * s_[b] < 0: L.append(corta(t[a], t[b]))
        T_ += [(L[0], L[i], L[i + 1]) for i in range(1, len(L) - 1)]
    ex = np.array(ex); ex = np.stack(corre(ex[:, 0], ex[:, 1], np.ones(len(ex), bool), 3), 1); P = np.r_[P[0], ex]; cb = np.r_[bo, np.ones(len(ex), bool)]; F = np.array(T_); u, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); P, cb = P[u], cb[u]
    a, b = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; f = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]; F = np.where((f < 0)[:, None], F[:, ::-1], F)[abs(f) > 1e-5]; z = lee(G(Z, 2.0), *P.T); z = np.where(cb, np.maximum(z * .55, .25), z)
    E = {}; [E.setdefault((min(a, b), max(a, b)), []).append((a, b)) for t in F for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))]; B = np.array([v[0] for v in E.values() if len(v) == 1]); return P, z, F, B
# ================================================================= armado
def arma(tipo):
    M = Malla(); hA, hB = Hoja(), Hoja(); hA.E = hB.E = PX; puma = tipo == 'puma'; hilo = C8(92, 98, 61) if puma else C8(112, 104, 74); claro = C8(138, 141, 96) if puma else C8(124, 115, 82); CEN = np.array([CX, .14, CZ])
    # ---- copa y su despliegue
    Q, bajas = copa(); m = len(Q); esp = (-np.arange(N)) % N; col = np.arange(N); dist = lambda k: abs(np.minimum(col, N - col)[None] - k[:, None]); fil = np.arange(m)
    cos_ = np.interp(fil, [bajas - 5, m - 3], [H - 15, H - .5]); nor = normales(Q, True); nor *= np.sign((nor * (Q - CEN)).sum()); Q = Q - nor * (.0010 * np.exp(-(dist(cos_) / 1.1) ** 2) * (fil >= bajas - 6)[:, None])[..., None]; Q[-1] = (Q[-1] + Q[-1][esp]) / 2
    UD = despliega(Q[:, :H + 1]); UI = despliega(Q[:, np.r_[0, np.arange(N - 1, H - 1, -1)]]); YB = min(UD[..., 1].min(), UI[..., 1].min()) / mm - 2; YA = max(UD[..., 1].max(), UI[..., 1].max()) / mm + 2; XM = max(UD[..., 0].max(), UI[..., 0].max()) / mm + 2; w, h = int((XM + 2) * PX), int((YA - YB) * PX); hB.zona('copaD', 0, 0, w, h, -2, YA); hB.zona('copaI', 0, h + 6, w, h, -XM, YA); UI = UI * (-1, 1); y0B = 2 * h + 14; xB = w + 8
    # ---- vuelta
    V = vuelta(); SX = np.arange(H + 1) / N * PER; yv = V[..., 1]; YV0, YV1 = yv.min() / mm - 2, yv.max() / mm + 2; w, h = int((PER / 2 / mm + 4) * PX), int((YV1 - YV0) * PX); hA.zona('vueltaD', 0, 0, w, h, -2, YV1); hA.zona('vueltaI', 0, h + 6, w, h, -PER / 2 / mm - 2, YV1); y0A = 2 * h + 12; xA = w + 8
    # ---- visera
    S = visera(); nw, nv = S.shape[:2]; US = np.stack([S[..., 0] * 1.02, S[..., 2] * 1.13 - S[..., 1] * .25], -1); US[..., 0] -= US[:, nv // 2, 0].mean(); US[..., 1] *= -1; x0, x1, yy0, yy1 = [f / mm for f in (US[..., 0].min(), US[..., 0].max(), US[..., 1].min(), US[..., 1].max())]; w, h = int((x1 - x0 + 4) * PX), int((yy1 - yy0 + 4) * PX); hA.zona('visera', 0, y0A, w, h, x0 - 2, yy1 + 2); assert y0A + h <= W, (y0A, h)
    hA.zona('escudo', xA, 0, int(58 * PX), int(84 * PX), -29, 82); hA.zona('tira', xA, int(84 * PX) + 6, int(76 * PX), int(38 * PX), -58, 36); assert xA + 76 * PX <= W
    # ---- tela de cada paño
    def par(hj, I, D, sem, esc):   # los dos lados se pintan juntos para que la mancha siga de largo por el frente
        ix, iy, iw, ih, ix0, y1, e = hj.Z[I]; dx, dy, dw, dh, dx0, _, _ = hj.Z[D]; t = Hoja.__new__(Hoja); tw = int((dx0 - ix0) * e) + dw; t.C, t.A, t.R = np.zeros((ih, tw, 3)), np.zeros((ih, tw)), np.zeros((ih, tw)); t.Z = {'p': (0, 0, tw, ih, ix0, y1, e)}; tela(t, 'p', tipo, sem, esc); o = int((dx0 - ix0) * e)
        for n_ in 'CAR': getattr(hj, n_)[iy:iy + ih, ix:ix + iw] = getattr(t, n_)[:, :iw]; getattr(hj, n_)[dy:dy + dh, dx:dx + dw] = getattr(t, n_)[:, o:o + dw]
    par(hB, 'copaI', 'copaD', 11, lambda x, y: 8.5 + 4.5 * sm(20, 130, abs(x))); par(hA, 'vueltaI', 'vueltaD', 23, lambda x, y: 8 + 9 * sm(35, 95, abs(x)) - 4 * sm(100, 80, y)); tela(hA, 'visera', tipo, 37, lambda x, y: 7.5 + 2.2 * np.sin(x / 19.)); tela(hA, 'escudo', tipo, 41, lambda x, y: 0 * x + 12, (300, 0)); tela(hA, 'tira', tipo, 43, lambda x, y: 0 * x + 9, (0, 400)); hA.C[hA.corte('escudo')] *= .80 if puma else .95
    # ---- costuras de la copa
    for s, U, z in ((1, UD, 'copaD'), (-1, UI, 'copaI')):
        U_ = U / mm; it = lambda f, c: np.stack([nd.map_coordinates(U_[..., k], [f, c], order=1, mode='nearest') for k in (0, 1)], 1); L = it(np.arange(bajas - 9, m - 2.), np.interp(np.arange(bajas - 9, m - 2.), [bajas - 5, m - 3], [H - 15, H - .5])); hB.union(z, L, .40, s); hB.cose(z, L + np.array([-3.2 * s, .6]), hilo); F_ = it(np.full(200, m - 1.), np.linspace(0, H, 200)); hB.union(z, F_, .3, s); hB.cose(z, it(np.full(200, m - 3.6), np.linspace(6, H - 3, 200)), hilo, 2.8); N_ = it(np.arange(0., m - 3), np.full(m - 3, float(H))); hB.union(z, N_, .2, s)
    # ---- costuras de la vuelta: ruedo de arriba, canto de abajo y unión de la nuca
    for s, z in ((1, 'vueltaD'), (-1, 'vueltaI')):
        a = A[:H + 1] if s > 0 else A[np.r_[0, np.arange(N - 1, H - 1, -1)]]; x = SX * s / mm; T_ = np.stack([x, yt(a) / mm], 1); B_ = np.stack([x, yb(a) / mm], 1); hA.borde(z, T_, 6.); hA.borde(z, B_, 5., .05); hA.cose(z, T_ - (0, 5.4), hilo, 2.8, .14, .09); hA.cose(z, B_ + (0, 4.4), hilo, 2.8, .16, .10); hA.union(z, [(PER / 2 / mm * s, 40), (PER / 2 / mm * s, 200)], .3, s)
    for s, z in ((1, 'vueltaD'), (-1, 'vueltaI')): hA.sombra(z, (-54.2, 12.6), (113., 146.8), .32, 2.0)
    YF = lambda y: np.interp(y, Q[:, 0, 1], UD[:, 0, 1]) / mm
    for z in ('copaD', 'copaI'): hB.sombra(z, (-24.5, 24.5), (YF(.140), YF(.2090)), .45, 1.8)
    # ---- visera: canto y filas concéntricas
    lar = np.r_[np.zeros((1, nv)), np.cumsum(np.linalg.norm(np.diff(US, axis=0), axis=2), 0)] / mm; tot = lar[-1]; hA.borde('visera', US[-1] / mm, 3.6, .09)
    for d in (3.0, 11.5, 20., 28.5, 37., 45.5):
        k = np.where(tot - d > 6)[0] if d > 4 else np.where(tot > 7)[0]
        if len(k) > 4: hA.cose('visera', np.array([[np.interp(tot[j] - d, lar[:, j], US[:, j, q]) / mm for q in (0, 1)] for j in k]), hilo, 3.0, .26, .10)
    # ---- triángulos de la copa, el forro y la vuelta
    ao_c = lambda P: (lambda d: np.where(d < 0, .50 + .1 * sm(-.012, 0, d), 1 - .40 * np.exp(-np.maximum(d, 0) / .0065)))(P[..., 1] - yt(np.arctan2(P[..., 0] - CX, P[..., 2] - CZ)))
    for U, c, z in ((UD, np.arange(H + 1), 'copaD'), (UI, np.r_[0, np.arange(N - 1, H - 1, -1)], 'copaI')): M.mas('B', z, Q[:, c], hB.uv(z, U), red(m, H + 1), ao_c(Q[:, c]), 180, CEN)
    fo = np.r_[np.arange(0, m - 1, 3), m - 1]; co = np.arange(0, N, 4); D_ = (Q - nor * .0024)[fo][:, co]; D_[-1] = Q[-1][co] - (0, .0016, 0); D_[0] = pol(A[co], RI(A[co]) + .0008, Q[0][co, 1]); hB.zona('forro', xB, 1010, 576, 200, 0, 100, 1.); assert xB + 576 <= W and y0B <= W + 8, (xB, y0B); D_ = np.concatenate([D_, D_[:, :1]], 1); n_ = D_.shape[1]; uu = np.stack(np.meshgrid(np.linspace(4, 572, n_), np.linspace(4, 196, len(fo))), -1) * mm; q = hB.Z['forro']; M.mas('B', 'forro', D_, (np.stack([uu[..., 0] / mm + q[0], uu[..., 1] / mm + q[1]], -1)) / W, red(len(fo), n_), .52, 180, lambda c: CEN - c)
    Vc = np.concatenate([V, V[:, :1]], 1); fv = len(V);
    for c, X_, z in ((np.arange(H + 1), SX, 'vueltaD'), (np.r_[0, np.arange(N - 1, H - 1, -1)], -SX, 'vueltaI')):
        P = V[:, c]; ao = np.ones(P.shape[:2]); ao[:4] = np.array([.5, .55, .62, .75])[:, None]; ao[-7:] = np.array([1, .95, .9, .8, .7, .52, .42])[:, None]; f = lambda c, P=P: c - np.stack([np.full(len(c), CX), c[:, 1], np.full(len(c), CZ)], 1); F = red(fv, H + 1); f_ = np.cross(P.reshape(-1, 3)[F[:, 1]] - P.reshape(-1, 3)[F[:, 0]], P.reshape(-1, 3)[F[:, 2]] - P.reshape(-1, 3)[F[:, 0]]); k = (F // (H + 1)).mean(1); k = (k > 8) & (k < 14); F = F if (f_[k] * f(P.reshape(-1, 3)[F[k]].mean(1))).sum() > 0 else F[:, ::-1]; M.mas('A', z, P, hA.uv(z, np.stack([np.broadcast_to(X_, P.shape[:2]), P[..., 1]], -1)), F, ao)
    # tafilete de cuero: toca la cabeza
    ca = np.r_[np.arange(0, N, 2), 0]; a = A[ca]; tf = np.stack([pol(a, RI(a) + e - CIE(a, d), yb(a) + d) for d, e in ((.0050, .0004), (.0028, .0001), (.0032, -.0006), (.0060, -.0007), (.0180, -.0007), (.0310, -.0004), (.0325, .0002), (.0318, .0010))]); hB.zona('cuero', xB, 1220, 576, 110, 0, 100, 1.); q = hB.Z['cuero']; M.mas('B', 'tafilete', tf, np.stack([np.broadcast_to(q[0] + 4 + np.linspace(0, 1, len(ca)) * 568, tf.shape[:2]), np.broadcast_to((q[1] + 4 + np.array([0, .05, .1, .2, .6, .93, .97, 1]) * 102)[:, None], tf.shape[:2])], -1) / W, red(8, len(ca)), .6, 180, lambda c: CEN - c)
    # visera: dos caras y canto redondo, un solo despliegue
    nS = normales(S); nS *= np.sign(nS[..., 1].sum()); es = .0015 * np.ones(nw); es[0] = .0010; es[-1] = .0013; es = es[:, None] * (1 - .6 * sm(.90, 1., abs(np.linspace(-1, 1, nv)))); fz = (es[-1] / .0013)[:, None]; es = es[..., None]; L = [S[i] + nS[i] * es[i] for i in range(nw)]; T_ = S[-1] - S[-2]; T_ /= np.maximum(np.linalg.norm(T_, axis=1), 1e-9)[:, None]; L += [S[-1] + (T_ * .0008 + nS[-1] * .0008) * fz, S[-1] + T_ * .0011 * fz, S[-1] + (T_ * .0008 - nS[-1] * .0008) * fz]; ab = np.r_[np.arange(nw - 1, -1, -2)]; L += [S[i] - nS[i] * es[i] for i in ab]; ui = np.r_[np.arange(nw), [nw - 1] * 3, ab]; lw = lar[ui]; ao = 1 - .55 * np.exp(-lw / 7.); ao[nw + 3:] = .55; P = np.array(L); F = red(len(L), nv); PP = P.reshape(-1, 3); f_ = np.cross(PP[F[:, 1]] - PP[F[:, 0]], PP[F[:, 2]] - PP[F[:, 0]])[:, 1]; k = (F // nv).max(1) < nw; F = F if f_[k].sum() > 0 else F[:, ::-1]; uc = US[ui].copy(); du = US[-1] - US[-2]; du /= np.maximum(np.linalg.norm(du, axis=1), 1e-9)[:, None]; uc[nw:nw + 3] += du * (np.array([.0009, .0017, .0009])[:, None, None] * fz); M.mas('A', 'visera', P, hA.uv('visera', uc), F, ao)   # el canto usa la tela que sigue, sin estirarla
    # ---- escudo del frente, apoyado sobre la copa ya asentada: coordenadas de paño (x, alto) -> punto
    from scipy.interpolate import LinearNDInterpolator; alto0 = Q[0, 0, 1]; pp = np.r_[UD.reshape(-1, 2), (UI[:, 1:]).reshape(-1, 2)]; qq = np.r_[Q[:, :H + 1].reshape(-1, 3), Q[:, np.r_[np.arange(N - 1, H - 1, -1)]].reshape(-1, 3)]; k = abs(pp[:, 0]) < .06; LI = LinearNDInterpolator(pp[k], qq[k]); ys_ = np.interp([.1475, .2085], Q[:, 0, 1], UD[:, 0, 1]); a0, a1 = ys_
    def apoya(x, y, e): p = LI(np.stack([x, y], -1)); d = .0012; tx = LI(np.stack([x + d, y], -1)) - LI(np.stack([x - d, y], -1)); ty = LI(np.stack([x, y + d], -1)) - LI(np.stack([x, y - d], -1)); n = np.cross(tx, ty); n /= np.linalg.norm(n, axis=-1)[..., None]; return p + n * np.asarray(e)[..., None], n
    ne, me = 23, 17; r_ = .011; y = np.r_[np.linspace(a0, a1 - r_, ne - 9), a1 - r_ + r_ * np.sin(np.linspace(0, np.pi / 2, 10))[1:]]; hw = np.interp(y, [a0, a1], [.0262, .0212]) - r_ + r_ * np.sqrt(np.clip(1 - np.clip((y - (a1 - r_)) / r_, 0, 1) ** 2, 0, 1)); u = np.sin(np.linspace(-1, 1, me) * np.pi / 2 * .93) / np.sin(np.pi / 2 * .93); X_, Y_ = hw[:, None] * u, np.repeat(y[:, None], me, 1); de = np.minimum(np.minimum(hw[:, None] - abs(X_), a1 - Y_), .004); e = -.0004 + .0019 * np.sqrt(np.clip(de / .0010, 0, 1)); P, _ = apoya(X_, Y_, e); us = np.stack([X_, Y_ - a0], -1); M.mas('A', 'escudo', P, hA.uv('escudo', us), red(ne, me), np.clip(ao_c(P), .6, 1), 180, CEN); OL = np.r_[us[:, 0], us[-1], us[::-1, -1]] / mm; hA.borde('escudo', OL, 3.2, .12); q_ = np.r_[0, np.cumsum(np.hypot(*np.diff(OL, axis=0).T))]; ii = np.stack([np.interp(np.arange(0, q_[-1], .5), q_, OL[:, k]) for k in (0, 1)], 1); t_ = nd.gaussian_filter1d(np.gradient(ii, axis=0), 3, axis=0); t_ /= np.linalg.norm(t_, axis=1)[:, None]; jj = ii + np.stack([t_[:, 1], -t_[:, 0]], 1) * 2.7; ii = jj[cKDTree(ii).query(jj)[0] > 2.55]; hA.cose('escudo', ii, claro, 2.4, .2, .14, .40)
    # ---- tira con la punta cosida, por encima de la vuelta y a través de la hebilla
    nx, ny = 33, 9; x = np.linspace(-.0535, .0118, nx); v = np.linspace(0, 1, ny); X_ = np.repeat(x[:, None], ny, 1); dentro = sm(.0100, .0070, abs(x - 0)); y0 = np.interp(x, [-.0535, -.014, 0, .012], [.1140, .1162, .1180, .1172]); y1 = np.interp(x, [-.0535, -.014, 0, .012], [.1452, .1482, .1492, .1482]); Y_ = y0[:, None] + (y1 - y0)[:, None] * v; bo = np.minimum(np.minimum(v, 1 - v)[None] * .031, (X_ + .0535)); e = .0003 + .0019 * np.sqrt(np.clip(bo / .0009, 0, 1)) + .0021 * dentro[:, None] * np.sin(np.pi * v) ** .6 * (1 - .55 * np.exp(-((v - .47) / .07) ** 2)) - .0014 * np.exp(-((abs(x) - .0112) / .002) ** 2)[:, None] * (x > -.02)[:, None] + .0009 * sm(-.030, -.046, X_) * np.sin(np.pi * v); P = fuera_vuelta(X_, Y_, e); us = np.stack([X_, Y_ - .1140], -1); M.mas('A', 'tira', P, hA.uv('tira', us), red(nx, ny), 1 - .35 * np.exp(-((abs(X_) - .0100) / .0022) ** 2), 180, CEN)
    k = us / mm; OL = np.r_[k[::-1, -1], k[0, ::-1], k[:, 0]]; hA.borde('tira', OL, 3., .16); hA.cose('tira', [(-47.3, 1.6), (-47.3, 30.2)], claro, 2.4, .25, .1, .40); hA.cose('tira', [(-52., 2.), (-52., 30.)], claro, 2.4, .2, .1, .38); hA.cose('tira', np.r_[k[:, -1] - (0, 2.4)], hilo, 2.6, .16, .08); hA.cose('tira', np.r_[k[:, 0] + (0, 2.4)], hilo, 2.6, .16, .08)
    X_, Y_ = hA.red('tira'); q = hA.corte('tira'); hA.C[q] *= np.where((X_ < -47.3) & puma, .82, 1.)[..., None]; hA.A[q] += .5 * sm(9, 6.5, abs(X_)) * (-np.exp(-((Y_ - 17.2) / 1.4) ** 2) + .5 * np.sin(Y_ * .9 + X_ * .25) * .5)
    # ---- metales: hebilla, ojales y águila
    hB.zona('metal', xB, 760, 240, 240, 0, 0, 1.); hB.zona('acero', xB + 330, 760, 200, 200, 0, 0, 1.); hB.zona('hueco', xB + 250, 760, 60, 60, 0, 0, 1.); mu = lambda nom, U: (np.asarray(hB.Z[nom][:2]) + 6 + np.asarray(U) * (np.array(hB.Z[nom][2:4]) - 12)) / W
    P0 = fuera_vuelta(np.array([-.0135, 0., .0135]), .1343); c = P0[1]; cn = np.array([0, 0, 1.]); incl = -np.arctan2(fuera_vuelta(0., .148)[2] - fuera_vuelta(0., .118)[2], .030); R1 = lambda q: np.stack([q[:, 0], q[:, 1] * np.cos(incl), -q[:, 1] * np.sin(incl)], 1) + np.outer(q[:, 2], [0, np.sin(incl), np.cos(incl)])
    def marco(w_, h_, r, z): o = []; [o.append(((w_ - r) * sx + r * np.cos(g), (h_ - r) * sy + r * np.sin(g), z)) for sx, sy, g0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for g in np.radians(np.linspace(g0, g0 + 90, 5))]; return np.array(o)
    wo, ho, wi, hi_ = .0136, .0182, .0078, .0156; bi = .0005; A_ = [marco(wo, ho, .0016, 0), marco(wo, ho, .0016, .0017), marco(wo - bi, ho - bi, .0012, .0022), marco(wi + bi, hi_ + bi, .0010, .0022), marco(wi, hi_, .0006, .0017), marco(wi, hi_, .0006, 0), marco(wo, ho, .0016, 0)]; P = np.array([R1(q) for q in A_]) + c + (0, 0, .0010); P = np.concatenate([P, P[:, :1]], 1); Pk = np.array(A_); Pk = np.concatenate([Pk, Pk[:, :1]], 1); F = red(7, 21); f_ = np.cross(P.reshape(-1, 3)[F[:, 1]] - P.reshape(-1, 3)[F[:, 0]], P.reshape(-1, 3)[F[:, 2]] - P.reshape(-1, 3)[F[:, 0]]); k = (F // 21).min(1) == 2; F = F if f_[k][:, 2].sum() > 0 else F[:, ::-1]; M.mas('B', 'hebilla', P, mu('metal', np.stack([.5 + Pk[..., 0] / .030 + Pk[..., 2] * 9, .5 + Pk[..., 1] / .042 + Pk[..., 2] * 9], -1)), F, 1., 40)
    nor = normales(Q, True); nor *= np.sign((nor * (Q - CEN)).sum()); OJ = []
    for s, c_ in ((1, np.arange(6, H - 6)), (-1, np.arange(H + 6, N - 6))):
        for z_, y_ in ((.017, .1985), (-.024, .1935)):
            q = Q[:, c_]; d = abs(q[..., 2] - z_) ** 2 + (q[..., 1] - y_) ** 2 + 9 * (q[..., 1] < .17); i, j = np.unravel_index(d.argmin(), d.shape); j = c_[j]; n = nor[i, j]; p = Q[i, j]; t = np.cross([0, 1., 0], n); t /= np.linalg.norm(t); b = np.cross(n, t); an = np.linspace(0, 2 * np.pi, 19); PF = [(.0054, -.0008), (.0053, .0004), (.0047, .0011), (.0040, .0013), (.0033, .0010), (.0029, .0002), (.0028, -.0010)]; P = np.array([p + n * h_ + r * (np.cos(an)[:, None] * t + np.sin(an)[:, None] * b) for r, h_ in PF]); M.mas('B', 'ojal', P, mu('acero', np.stack([np.stack([.5 + .4 * r / .0054 * np.cos(an + h_ * 300), .5 + .4 * r / .0054 * np.sin(an + h_ * 300)], -1) for r, h_ in PF])), red(7, 19), 1., 180, lambda c, p=p, n=n: np.broadcast_to(n, c.shape)); P = np.r_[[p + n * .00035], p + n * .00035 + .0031 * (np.cos(an)[:, None] * t + np.sin(an)[:, None] * b)]; M.mas('B', 'hueco', P, mu('hueco', np.full((20, 2), .5)), np.array([(0, k, k + 1) for k in range(1, 19)]), .3, 180, lambda c, n=n: np.broadcast_to(n, c.shape))
            U = (UD if s > 0 else UI)[i, j if s > 0 else N - j] / mm; z = 'copaD' if s > 0 else 'copaI'; X_, Y_ = hB.red(z); e = np.hypot(X_ - U[0], Y_ - U[1]); k = hB.corte(z); g = np.arctan2(Y_ - U[1], X_ - U[0]); hB.C[k] *= (1 - .45 * np.exp(-(np.maximum(e - 5.2, 0) / 1.2) ** 2))[..., None]; hB.A[k] += (-.35 * np.exp(-((e - 5.6) / 1.2) ** 2) + .16 * np.cos(g * 7 + 1) * np.exp(-((e - 7.5) / 2.4) ** 2))
    X_, Y_, Z_, mk = aguila(not puma); Pq, z, F, B = malla_aguila(X_, Y_, Z_, mk); hh, ww = X_.shape; hB.zona('aguila', xB, 0, ww, hh, X_[0, 0], Y_[0, 0], EA); ESC = 1. if puma else .93; assert xB + ww <= W and hh < 750
    yc = np.interp(.1505, Q[:, 0, 1], UD[:, 0, 1]) + (25.2 * ESC) * mm; gx, gy = np.meshgrid(np.linspace(-.019, .019, 15), np.linspace(-.024, .024, 15)); s0, _ = apoya(gx, yc + gy, np.full(gx.shape, .0016)); bs = lambda x, y: np.stack([np.ones_like(x), x, y, x * x, x * y, y * y], -1); co_ = np.linalg.lstsq(bs(gx.ravel(), gy.ravel()), s0.reshape(-1, 3), rcond=None)[0]; tope = max(0, ((s0.reshape(-1, 3) - bs(gx.ravel(), gy.ravel()) @ co_)[:, 2]).max() - .0004)
    def placa(P, z): x, y = P[:, 0] * mm * ESC, P[:, 1] * mm * ESC; p = bs(x, y) @ co_; d = 1e-4; n = np.cross(bs(x + d, y) @ co_ - p, bs(x, y + d) @ co_ - p); n /= np.linalg.norm(n, axis=1)[:, None]; return p + n * (np.asarray(z)[:, None] * mm + tope)
    P = placa(Pq, z); M.mas('B', 'aguila', P, hB.uv('aguila', Pq * mm), F, 1., 180); a, b = B[:, 0], B[:, 1]; nb = len(B); P2 = placa(Pq, z * 0 - 1.0); PP = np.r_[P[a], P[b], P2[a], P2[b]]; UU = np.r_[Pq[a], Pq[b], Pq[a], Pq[b]] * mm; k = np.arange(nb); M.mas('B', 'canto', PP, hB.uv('aguila', UU), np.r_[np.stack([k, k + 2 * nb, k + nb], 1), np.stack([k + nb, k + 2 * nb, k + 3 * nb], 1)], np.r_[np.full(2 * nb, .55), np.full(2 * nb, .12)], 180)
    # ---- pintura de forro, cuero y metales
    k = hB.corte('forro'); h, w = hB.A[k].shape; X_, Y_ = np.meshgrid(np.arange(w), np.arange(h)); hB.C[k] = C8(92, 88, 66) * (1 + .05 * np.sin(X_ * 1.6) * np.sin(Y_ * 1.6) + .05 * ruido(w, h, 14, 3) + .03 * ruido(w, h, .8, 4))[..., None]; hB.A[k] = .03 * np.sin(X_ * 1.6) * np.sin(Y_ * 1.6) + .12 * ruido(w, h, 9, 5)
    k = hB.corte('cuero'); h, w = hB.A[k].shape; X_, Y_ = np.meshgrid(np.arange(w), np.arange(h)); g = ruido(w, h, 1.6, 6); hB.C[k] = C8(84, 58, 37) * (1 + .06 * g + .10 * ruido(w, h, 22, 7) - .25 * sm(98, 108, Y_))[..., None]; hB.A[k] = .05 * g; hB.R[k] = .90 + .04 * g
    k = hB.corte('metal'); h, w = hB.A[k].shape; g = ruido(w, h, 3.5, 8); ra = ruido(w, h, .8, 9, 2.5); des = .7 * sm(1.5, 2.4, g + .5 * ra); hB.C[k] = (C8(62, 62, 50) if puma else C8(70, 62, 46)) * (1 + .10 * ruido(w, h, 12, 10) + .06 * ra)[..., None] * (1 - des[..., None]) + C8(120, 116, 104) * des[..., None]; hB.A[k] = .02 * ra - .03 * des; hB.R[k] = .52 - .10 * des + .05 * g; hB.M[k] = .75
    k = hB.corte('acero'); h, w = hB.A[k].shape; g = ruido(w, h, 9, 18); hB.C[k] = C8(84, 87, 80) * (1 + .10 * g + .05 * ruido(w, h, 1.2, 19))[..., None]; hB.R[k] = .46 + .08 * g; hB.M[k] = .85
    k = hB.corte('hueco'); hB.C[k] = .012; hB.R[k] = 1.
    k = hB.corte('aguila'); cav = np.clip((G(Z_, 4) - Z_) / .17, -1, 1); fo = np.clip((G(Z_, 14) - Z_) / .7, 0, 1); n1 = ruido(ww, hh, 16, 12); n2 = ruido(ww, hh, 1.2, 13); base = C8(190, 178, 141) if puma else C8(172, 170, 162); osc = C8(66, 58, 36) if puma else C8(46, 45, 42); o = np.clip(.95 * np.clip(cav, 0, 1) + .75 * fo + (.06 if puma else .13) * n1 + .04 * n2 + (.18 if puma else .27), 0, .95); o = np.where(mk, o, .75); hB.C[k] = base * (1 - o[..., None]) + osc * o[..., None]; hB.R[k] = np.clip(.36 + .34 * o + .03 * n2, .2, .95); hB.M[k] = 1.; hB.A[k] = Z_ * .5 + .002 * n2
    # el águila está pintada a otra escala: su relieve se corrige para que la pendiente sea la real
    hB.A[k] *= EA / PX; hB.A[k] *= .8
    return M, hA, hB, Q
def guarda_glb(sal, tipo):
    M, hA, hB, Q = arma(tipo); R = M.fin(); B = b''; V_, Ac, Ma, Im, Pr = [], [], [], [], []; tot = 0; det = {}
    def mete(b, **k): nonlocal B; V_.append(dict(buffer=0, byteOffset=len(B), byteLength=len(b), **k)); B += b + b'\0' * (-len(b) % 4); return len(V_) - 1
    for i, (nom, hj) in enumerate((('A', hA), ('B', hB))):
        P, U, Nn, ao, F = [], [], [], [], []; o = 0
        for n_, p, u, n, a, f in R[nom]: P.append(p); U.append(u); Nn.append(n); ao.append(a); F.append(f + o); o += len(p); det[n_] = det.get(n_, 0) + len(f)
        P = gira(np.concatenate(P), GIRO).astype('<f4'); Nn = gira(np.concatenate(Nn), GIRO); Nn = (Nn / np.maximum(np.linalg.norm(Nn, axis=1), 1e-9)[:, None]).astype('<f4'); U = np.concatenate(U).astype('<f4'); c = np.concatenate(ao)[:, None]; c = (np.clip(np.c_[c, c, c, c * 0 + 1], 0, 1) * 255 + .5).astype('u1'); F = np.concatenate(F).astype('<u4').ravel(); assert np.isfinite(P).all() and U.min() >= 0 and U.max() <= 1, (nom, U.min(), U.max()); tot += len(F) // 3; q = {}
        for k, a, t, ct in (('POSITION', P, 'VEC3', 5126), ('NORMAL', Nn, 'VEC3', 5126), ('TEXCOORD_0', U, 'VEC2', 5126), ('COLOR_0', c, 'VEC4', 5121)): d = dict(bufferView=mete(a.tobytes(), target=34962), componentType=ct, count=len(a), type=t); d.update({'min': [float(x) for x in a.min(0)], 'max': [float(x) for x in a.max(0)]} if k == 'POSITION' else {}); d.update(dict(normalized=True) if k == 'COLOR_0' else {}); Ac.append(d); q[k] = len(Ac) - 1
        Ac.append(dict(bufferView=mete(F.tobytes(), target=34963), componentType=5125, count=len(F), type='SCALAR')); im = [mete(b) for b in hj.guarda()]; [Im.append(dict(bufferView=v, mimeType='image/jpeg', name='%s_%s_%s' % (tipo, nom, n_))) for v, n_ in zip(im, ('color', 'relieve', 'rugosidad'))]; t = 3 * i; Ma.append(dict(name='gorra_' + ('tela' if nom == 'A' else 'copa_y_metales'), doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=t), metallicRoughnessTexture=dict(index=t + 2), metallicFactor=1, roughnessFactor=1), normalTexture=dict(index=t + 1))); Pr.append(dict(attributes=q, indices=len(Ac) - 1, material=i))
    J = dict(asset=dict(version='2.0', generator='gorra.py'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(name='gorra_' + tipo, children=[1, 2]), dict(name='vuelta_visera', mesh=0), dict(name='copa_metales', mesh=1)], meshes=[dict(name=n_, primitives=[p]) for n_, p in zip(('vuelta_visera', 'copa_metales'), Pr)], materials=Ma, textures=[dict(source=i, sampler=0) for i in range(6)], images=Im, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)], accessors=Ac, bufferViews=V_, buffers=[dict(byteLength=len(B))])
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(sal, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + B); print(os.path.basename(sal), tot, 'triángulos', round(os.path.getsize(sal) / 1e6, 2), 'MB', det)
if __name__ == '__main__':
    for t in sys.argv[1:] or ('puma', 'caqui'): guarda_glb(AQ + '/gorra_%s.glb' % t, t)
