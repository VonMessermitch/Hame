#!/usr/bin/env python3
"""Aviador argentino articulado: cabeza, manos y esqueleto del soldado de Comunicaciones + equipo de la plancha de aviador.
   MESHOPT=<carpeta de meshoptimizer> python3 tools/piloto_breguet.py [PILOTO.glb [AVION_TRIPULADO.glb]]
   Se trabaja en el espacio en que la malla está pegada a los huesos (1 unidad = 0,9 m). El traje se lleva del esqueleto de la plancha al del soldado hueso por hueso;
   arnés y antiparras se ajustan a la superficie de abajo; los pesos del traje salen del cuerpo original."""
import io, json, os, struct, sys
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, maximum_filter, distance_transform_edt
from scipy.spatial.transform import Rotation as Rt
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from breguet_xix_armas import corta
A = os.path.dirname(os.path.abspath(__file__)); V = lambda *a: np.array(a, float); uni = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Glb:
    def __init__(s, f): b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.J = json.loads(b[20:20 + n]); s.B = b[28 + n:]
    def acc(s, i):
        a = s.J['accessors'][i]; v = s.J['bufferViews'][a['bufferView']]; t = np.dtype({5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}[a['componentType']]); n = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); r = np.ndarray((a['count'], n), t, s.B, o, (v.get('byteStride') or t.itemsize * n, t.itemsize)).copy(); return r / np.iinfo(t).max if a.get('normalized') else r
    def img(s, i): v = s.J['bufferViews'][s.J['images'][i]['bufferView']]; return Image.open(io.BytesIO(s.B[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB')
def normales(P, F):
    g = np.unique(P.round(6), axis=0, return_inverse=True)[1].ravel(); n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); R = np.zeros((g.max() + 1, 3))
    for j in range(3): np.add.at(R, g[F[:, j]], n)
    return uni(R)[g]
def sana(N, P, F): n = normales(P, F); k = (N * n).sum(1) < .15; return np.where(k[:, None], n, N)     # ninguna normal mira para adentro
def lleva(N0, P0, P1, F): return uni(N0 + normales(P1, F) - normales(P0, F))     # conserva el detalle de las normales originales al deformar
def gir(a, b):     # giro mínimo de a hacia b
    a, b = uni(V(*a)), uni(V(*b)); c = np.cross(a, b); d = a @ b; K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); return np.eye(3) + K + K @ K / (1 + d)
# ───────────── soldado
class Soldado:
    def __init__(s):
        s.g = g = Glb(A + '/../recursos/soldado_comunicaciones/soldado_comunicaciones.glb'); p = g.J['meshes'][0]['primitives'][0]; a = p['attributes']; s.P, s.N, s.U, s.W = [g.acc(a[k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'WEIGHTS_0')]; s.Jo = g.acc(a['JOINTS_0']).astype(int); s.F = g.acc(p['indices']).reshape(-1, 3).astype(int)
        sk = g.J['skins'][0]; s.nod = sk['joints']; s.nom = [g.J['nodes'][j]['name'] for j in s.nod]; s.I = g.acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); s.B = np.linalg.inv(s.I); s.j = {n: i for i, n in enumerate(s.nom)}; s.o = {n: s.B[i, :3, 3] for n, i in s.j.items()}
        D = np.zeros((len(s.P), len(s.nom))); np.add.at(D, (np.arange(len(s.P))[:, None], s.Jo), s.W)
        for k in s.nom:
            if k.startswith('faldon'): D[:, s.j['gluteo_' + k[-1]]] += D[:, s.j[k]] * .5; D[:, s.j['cadera']] += D[:, s.j[k]] * .5; D[:, s.j[k]] = 0
        s.D = D; u = s.U[s.F]; s.ca = (u.min(1)[:, 0] > .52) & (u.max(1)[:, 1] < .236); s.ma = u.max(1)[:, 1] < .1; s.ma &= u.max(1)[:, 0] <= .51; s.ro = (u.max(1)[:, 0] < .5) & (u.min(1)[:, 1] > .1) & (u.max(1)[:, 1] < .5); s.to = (u.max(1)[:, 0] < .5) & (u.min(1)[:, 1] > .495); s.pa = (u.min(1)[:, 0] > .475) & (u.min(1)[:, 1] > .67)
S = Soldado(); O = S.o; E = Glb(A + '/../../recursos/equipo_aviador_1927/equipo_aviador_1927.glb')
def pieza(k, tri):
    p = next(m for m in E.J['meshes'] if m['name'] == k)['primitives'][0]; a = p['attributes']; return [x.astype(float) if i < 3 else x for i, x in enumerate(corta(*[E.acc(a[q]).astype(float) for q in ('POSITION', 'NORMAL', 'TEXCOORD_0')], E.acc(p['indices']).reshape(-1, 3).astype(int), tri))]
def junta(L):     # une piezas (P, N, U, F, D)
    o = np.cumsum([0] + [len(l[0]) for l in L]); return [np.concatenate([l[i] for l in L]) for i in range(3)] + [np.concatenate([l[3] + o[i] for i, l in enumerate(L)]), np.concatenate([l[4] for l in L])]
def alisa(X, P, F, n, k=.5):     # promedia X con los vecinos de la malla (uniendo costuras)
    g = np.unique(P.round(5), axis=0, return_inverse=True)[1].ravel(); m = g.max() + 1; Z = np.zeros((m, X.shape[1])); Z[g] = X; E_ = np.unique(np.sort(np.concatenate([g[F[:, [0, 1]]], g[F[:, [1, 2]]], g[F[:, [2, 0]]]]), 1), axis=0); E_ = E_[E_[:, 0] != E_[:, 1]]; c = np.maximum(np.bincount(E_.ravel(), minlength=m), 1)[:, None]
    for _ in range(n): Y = np.zeros_like(Z); np.add.at(Y, E_[:, 0], Z[E_[:, 1]]); np.add.at(Y, E_[:, 1], Z[E_[:, 0]]); Z = (1 - k) * Z + k * np.where(c > 0, Y / c, Z)
    return Z[g]
def parte(P, N, U, F, largo, veces=4):     # corta por la mitad las aristas largas, igual a los dos lados de cada costura
    for _ in range(veces):
        g = np.unique(P.round(5), axis=0, return_inverse=True)[1].ravel(); e = np.stack([F, np.roll(F, -1, 1)], 2); k = np.linalg.norm(P[e[..., 0]] - P[e[..., 1]], axis=2) > largo
        if not k.any(): break
        q = np.sort(e[k], 1); q, i = np.unique(q, axis=0, return_inverse=True); M = np.full(F.shape, -1); M[k] = len(P) + i.ravel(); P = np.r_[P, P[q].mean(1)]; N = np.r_[N, uni(N[q].mean(1))]; U = np.r_[U, U[q].mean(1)]; R = []
        for t, m in zip(F.tolist(), M.tolist()):
            n = sum(x >= 0 for x in m)
            if n == 0: R.append(t); continue
            while (n == 1 and m[0] < 0) or (n == 2 and m[2] >= 0): t, m = t[1:] + t[:1], m[1:] + m[:1]
            (a, b, c), (x, y, z) = t, m; R += [[a, x, c], [x, b, c]] if n == 1 else [[x, b, y], [a, x, y], [a, y, c]] if n == 2 else [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]
        F = np.array(R)
    return P, N, U, F
def cinta(T, ce, u, v, a0, a1, ancho, uv, alto=.009, lado=0, lat=None):     # correa apoyada en el traje: rayos desde ce en el plano u,v
    tri = T[0][T[3]]; tri = tri[tri[..., 0].mean(1) * lado > -.004] if lado else tri; nz = np.cross(u, v); n = 44; X, Nn, UU = [], [], []
    AG = np.linspace(a0, a1, n); LA = nz * (np.zeros(n) if lat is None else lat(AG))[:, None]
    for a, la in zip(AG, LA):
        d = u * np.cos(a) + v * np.sin(a); h = []
        for o in (-.5, 0, .5):
            q = ce + la + nz * o * ancho * .9; e1, e2 = tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]; p = np.cross(d, e2); det = (e1 * p).sum(1); det = np.where(np.abs(det) < 1e-12, 1e-12, det); t = q - tri[:, 0]; b = (t * p).sum(1) / det; w = np.cross(t, e1); g = (w @ d) / det; r = (e2 * w).sum(1) / det; k = (b >= 0) & (g >= 0) & (b + g <= 1) & (r > 0) & (r < .24); h.append(r[k].max() if k.any() else np.nan)
        X.append(np.nanmax(h) if np.isfinite(h).any() else np.nan); Nn.append(d)
    X = np.array(X); i = np.arange(n); k = np.isfinite(X); X = np.interp(i, i[k], X[k]); X = gaussian_filter(maximum_filter(X, 3), 1.3, mode='nearest') + alto; d = np.array(Nn); c = ce + LA + d * X[:, None]; tg = uni(np.gradient(c, axis=0)); up = uni(np.cross(nz, tg)); up *= np.sign((up * d).sum(1, keepdims=True)); P, N, U, F = [], [], [], []; pf = [(-.5, 0), (-.5, 1), (.5, 1), (.5, 0)]; nn = [(-1, 0), (0, 1), (1, 0), (0, -1)]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]
    for j in range(4):
        b0 = len(P) * 2 * n; A_, B_ = pf[j], pf[(j + 1) % 4]; q = np.stack([c + nz * A_[0] * ancho + up * (A_[1] - .5) * .006, c + nz * B_[0] * ancho + up * (B_[1] - .5) * .006], 1).reshape(-1, 3); P.append(q); N.append(np.repeat(nz * nn[j][0] + up * nn[j][1], 2, 0)); w = np.abs((L * 1.4) % 2 - 1); U.append(np.stack([np.c_[np.full(n, uv[0]), uv[1] + (uv[3] - uv[1]) * w], np.c_[np.full(n, uv[2]), uv[1] + (uv[3] - uv[1]) * w]], 1).reshape(-1, 2)); i = np.arange(n - 1) * 2 + b0; F.append(np.r_[np.c_[i, i + 1, i + 2], np.c_[i + 1, i + 3, i + 2]])
    P, N, U, F = map(np.concatenate, (P, N, U, F)); m = ((np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])) * N[F[:, 0]]).sum(1) < 0; F[m] = F[m][:, ::-1]; return [P, N, U, F]
def peso(n, q): D = np.zeros((n, len(S.nom))); [D.__setitem__((slice(None), S.j[k]), v) for k, v in q.items()]; return D
def islas(P, F):     # número de pieza conexa de cada triángulo, uniendo costuras
    h = np.unique(P.round(5), axis=0, return_inverse=True)[1].ravel()[F]; n = h.max() + 1; e = np.r_[h[:, :2], h[:, 1:]]; return connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1][h[:, 0]]
def sin_forro(P, F, lado, brazo):     # el traje de la plancha tiene doble pared: se saca la de adentro, salvo en el cuello y los puños
    c = P[F].mean(1); lf = np.sign(lado[F].sum(1)); bf = brazo[F].mean(1) > .5; n = uni(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])); ax = np.c_[np.where(c[:, 1] < .9, lf * np.interp(c[:, 1], [.4, .72, .9], [.17, .11, 0]), 0), c[:, 1], np.zeros(len(c))]; fin = (c[:, 1] > 1.42) & (np.abs(c[:, 0]) < .19)
    for l, x in (('D', -1), ('I', 1)):
        h, a, b = O['brazo_' + l], O['antebrazo_' + l], O['mano_' + l]; z = (c[:, 0] * x > 0) & (bf | (np.abs(c[:, 0]) > .25) & (c[:, 1] > .8)); p = lambda u, v: u + np.clip((c - u) @ (v - u) / ((v - u) @ (v - u)), 0, 1.3)[:, None] * (v - u); q1, q2 = p(h, a), p(a, b); ax = np.where(z[:, None], np.where((np.linalg.norm(c - q1, axis=1) < np.linalg.norm(c - q2, axis=1))[:, None], q1, q2), ax); fin |= z & ((c - a) @ (b - a) / ((b - a) @ (b - a)) > .55)
    d = uni(c - ax); K = cKDTree(c); s = (n * d).sum(1); i = K.query(c, k=24)[1]; par = (n[i] * n[:, None]).sum(2) > .5; s = (s[i] * par).sum(1) / par.sum(1); tri = P[F]; pared = np.zeros(len(F), bool)     # pared de afuera a menos de 4 cm detrás
    j = K.query(c, k=60, distance_upper_bound=.06)[1]
    for k in range(60):
        m = j[:, k] < len(c); w = np.where(m, j[:, k], 0); v = c[w] - c; pr = (v * n).sum(1); pared |= m & (pr < -.006) & (np.linalg.norm(v - pr[:, None] * n, axis=1) < .02) & ((n[w] * n).sum(1) < -.5) & (bf[w] == bf) & ((lf[w] == lf) | (c[:, 1] > .73))
    fin |= (c[:, 1] > .68) & (c[:, 1] < .79) & (np.abs(c[:, 0]) < .06) | (c[:, 1] > 1.18) & (c[:, 1] < 1.45) & (np.abs(c[:, 0]) > .15) & (np.abs(c[:, 0]) < .31)     # entrepierna y axilas: ahí se ve el revés
    F = F[~((s < -.15) & pared & ~fin)]; k = islas(P, F); return F[np.bincount(k)[k] > 20]
def traje():
    P, N, U, F = parte(*pieza('traje', 16000), .06); P0 = P; seg = []
    def s(a, b, c, d, r, k): a, b, c, d = map(lambda q: np.array(q, float), (a, b, c, d)); e = uni(b - a); R = gir(b - a, d - c); M = R @ (k * np.eye(3) + (np.linalg.norm(d - c) / np.linalg.norm(b - a) - k) * np.outer(e, e)); seg.append((a, b, M, c, r))
    s((0, .84, 0), (0, 1.25, -.02), (0, .93, 0), (0, 1.455, -.005), .17, 1.10); s((0, 1.25, -.02), (0, 1.5, -.03), (0, 1.455, -.005), (0, 1.69, -.015), .12, 1.12)
    for l, x in (('D', -1), ('I', 1)):
        h, c, m = O['brazo_' + l], O['antebrazo_' + l], O['mano_' + l]; s((x * .19, 1.255, -.04), (x * .285, 1.05, -.025), h, c, .075, 1.2); s((x * .285, 1.05, -.025), (x * .35, .865, .08), c, m + (m - c) * .15, .065, 1.15); h, c, m = O['muslo_' + l], O['pierna_' + l], O['pie_' + l]; s((x * .105, .84, 0), (x * .17, .45, -.01), h - [0, .04, 0], c, .11, 1.02); s((x * .17, .45, -.01), (x * .20, .03, -.02), c, m, .10, .95)
    w, Q = [], []
    for a, b, M, c, r in seg: d = b - a; t = np.clip((P - a) @ d / (d @ d), 0, 1); w.append(np.exp(-4.5 * (np.linalg.norm(P - a - t[:, None] * d, axis=1) / r) ** 2)); Q.append((P - a) @ M.T + c)
    w = np.array(w); w[:, :] += 1e-9; br = np.abs(P[:, 0]) - np.interp(P[:, 1], [.85, 1.0, 1.15, 1.22, 1.3], [.235, .205, .19, .175, .30])     # a un lado brazos, al otro tronco: no se mezclan bajo la axila
    k = ss(-.012, .012, br) * (P[:, 1] > .82); w[[2, 3, 6, 7]] *= k + 1e-6 ; w[[0, 1, 4, 5, 8, 9]] *= np.where(P[:, 1] < 1.2, 1 - k, 1) + 1e-6; iz = P[:, 0] > 0; w[[2, 3]] *= ~iz; w[[6, 7]] *= iz; m = ss(-.02, .02, P[:, 0]); w[[4, 5]] *= 1 - m; w[[8, 9]] *= m; w /= w.sum(0); P = (w[..., None] * np.array(Q)).sum(0); P = P0 + alisa(P - P0, P0, F, 22)
    for l, x in (('D', -1), ('I', 1)):     # el antebrazo de la manga, centrado en el hueso
        a, b = O['antebrazo_' + l], O['mano_' + l]; d = b - a; L = np.linalg.norm(d); d = d / L; t = (P - a) @ d / L; q = (P[:, 0] * x > .27) & (P0[:, 1] > .8) & (t > -.6); pe = P - a - np.outer(t * L, d); T_ = np.linspace(0, 1, 8); ce = np.array([(pe[q & (np.abs(t - k) < .12)].min(0) + pe[q & (np.abs(t - k) < .12)].max(0)) / 2 for k in T_]); ce = gaussian_filter(ce, (1.2, 0), mode='nearest'); dz = np.stack([np.interp(t, T_, ce[:, j]) for j in range(3)], 1); P = P - dz * (ss(-.5, .5, t) * q)[:, None]; pe = P - a - np.outer(t * L, d); rr = np.linalg.norm(pe, axis=1); k = q & (t > .3); tope = np.interp(t, [.3, .75, 1.1], [.075, .058, .044]); nr = np.where(rr > tope * .8, tope * .8 + (rr - tope * .8) * .35, rr); P[k] += (pe * (nr / np.maximum(rr, 1e-6) - 1)[:, None])[k]; P = P + S.B[S.j['mano_' + l]][:3, :3] @ (V(.027 * -x, .006, .019)) * (ss(.15, .85, t) * q)[:, None]     # el hueso de la muñeca va por el dorso: el puño se centra en la boca del guante
    for l, x in (('D', -1), ('I', 1)):     # la botamanga entra en la bota
        c = O['pierna_' + l]; m = O['pie_' + l]; q = (P[:, 0] * x > .0) & (P[:, 1] < .56); t = np.clip((c[1] - P[q, 1]) / (c[1] - m[1]), 0, 1)[:, None]; e = c + (m - c) * t + [0, 0, .012]; d = (P[q] - e) * [1, 0, 1]; r = np.linalg.norm(d, axis=1, keepdims=True); f = ss(.56, .47, P[q, 1:2]); P[q] = P[q] + d * ((np.minimum(r, .050 + .012 * (r > .05)) / np.maximum(r, 1e-6)) - 1) * f
    F = F[P[F][..., 1].max(1) > .36]; N = lleva(N, P0, P, F)
    f = F[P[F][..., 1].max(1) < .69]; k = islas(P, f); lado = np.sign(P[:, 0] + .009) * (P[:, 1] < .8); [lado.__setitem__(f[k == n].ravel(), np.sign(P[f[k == n]][..., 0].mean())) for n in np.unique(k)]     # a qué pierna pertenece cada punto
    F = sin_forro(P, F, lado, (br > -.01) & (P0[:, 1] > .82) & (P0[:, 1] < 1.30) | (np.abs(P[:, 0]) > .29)); lado_ = lado; v, i = np.unique(F, return_inverse=True); F = i.reshape(-1, 3); P, N, U, P0, br = P[v], N[v], U[v], P0[v], br[v]; lado = lado_[v]
    # pesos: del cuerpo original, promedio de los puntos cercanos
    nb = uni(S.N); D = np.zeros((len(P), len(S.nom)))
    br = (br > -.01) & (P0[:, 1] > .82) & (P0[:, 1] < 1.30) | (np.abs(P[:, 0]) > .29)
    for sel, z in ((S.ro, br), (S.to, ~br & (P[:, 1] >= .99)), (S.pa, ~br & (P[:, 1] < .99))):
        sel = np.unique(S.F[sel]); d, i = cKDTree(np.c_[S.P[sel], nb[sel] * .05]).query(np.c_[P[z], N[z] * .05], k=12); q = 1 / (d ** 2 + 2e-4); D[z] = (S.D[sel][i] * (q / q.sum(1, keepdims=True))[..., None]).sum(1)
    for l in 'DI': D[:, S.j['giro_antebrazo_' + l]] += D[:, [S.j[n] for n in S.nom if n.endswith('_' + l) and any(n.startswith(q) for q in ('dedos', 'indice', 'pulgar'))]].sum(1)
    D[:, [S.j[n] for n in S.nom if any(n.startswith(q) for q in ('dedos', 'indice', 'pulgar'))]] = 0
    co = ss(1.53, 1.60, P[:, 1]) * (np.abs(P[:, 0]) < .2); D *= (1 - co)[:, None]; D[:, S.j['pecho']] += co * .8; D[:, S.j['cuello']] += co * .2
    for l, o, x in (('D', 'I', -1), ('I', 'D', 1)):     # ninguna pierna tira de la otra por debajo de la entrepierna
        q = lado * x > 0; k = ss(.80, .70, P[q, 1]); X = D[q]
        for n in S.nom:
            m = n[:-1] + l if n.endswith('_' + o) else {'I': 'u1', 'D': 'u2'}[o] if n == {'I': 'u2', 'D': 'u1'}[o] else None
            if m: X[:, S.j[m]] += X[:, S.j[n]] * k; X[:, S.j[n]] *= 1 - k
        D[q] = X
    D = alisa(D, P, F, 12, .6)
    for l, x in (('D', -1), ('I', 1)):     # el antebrazo es rígido hasta el puño: no se aplasta con la muñeca
        a, b = O['antebrazo_' + l], O['mano_' + l]; t = (P - a) @ (b - a) / ((b - a) @ (b - a)); k = (ss(.05, .35, t) * br * (P[:, 0] * x > .25))[:, None]; E2 = np.zeros_like(D); g = .6 * ss(.2, 1, t); E2[:, S.j['giro_antebrazo_' + l]] = g; E2[:, S.j['antebrazo_' + l]] = 1 - g; D = D * (1 - k) + E2 * k
    for l, x in (('D', -1), ('I', 1)):     # rodilla de bisagra: la botamanga va entera con la pierna y no se sale de la bota al sentarse
        c = O['pierna_' + l][1]; q = (lado * x > 0) & (P[:, 1] < .66) & ~br; y = P[q, 1]; t = ss(c + .075, c - .035, y); k = ss(.66, .58, y)[:, None]; E2 = peso(q.sum(), {}); m = 2 * t * (1 - t); E2[:, S.j['rodilla_' + l]] = m; E2[:, S.j['muslo_' + l]] = 1 - t - m / 2; E2[:, S.j['pierna_' + l]] = t - m / 2; D[q] = D[q] * (1 - k) + E2 * k
    return [P, N, U, F, D]
def botas():
    P, N, U, F = pieza('botas', 6500); P0 = P.copy(); D = np.zeros((len(P), len(S.nom)))
    for l, x in (('D', -1), ('I', 1)):
        q = P[:, 0] * x > 0; c, t, r = O['pie_' + l], O['punta_' + l], O['pierna_' + l]; X = P[q]; b = (X[X[:, 1] > .25].min(0) + X[X[:, 1] > .25].max(0)) / 2; y = X[:, 1] * 1.08; e = c + (r - c) * np.clip((y - .1) / (r[1] - .1), 0, 1)[:, None]; Y = np.c_[(X[:, 0] - b[0]) * 1.1, y, (X[:, 2] - b[2]) * 1.08]; Y[:, 0] += e[:, 0]; Y[:, 2] += e[:, 2] + .01; P[q] = Y
        k = ss(.07, .17, y - .12 * (Y[:, 2] - c[2])); p = ss(t[2] - .03, t[2] + .03, Y[:, 2]) * (1 - k); i = np.flatnonzero(q); D[i, S.j['pierna_' + l]] = k; D[i, S.j['punta_' + l]] = p; D[i, S.j['pie_' + l]] = 1 - k - p
    return [P, lleva(N, P0, P, F), U, F, D]
def casco():
    P, N, U, F = pieza('casco', 7000); P0 = P.copy(); y = P[:, 1]; Y = np.where(y > .19, 1.915 + (y - .348) * 1.10, 1.915 - .158 * 1.10 + (y - .19) * .68); P = np.c_[P[:, 0] * 1.10 - .006, Y, P[:, 2] * 1.10 - .012]; k = ss(1.70, 1.60, Y); P[:, 2] += k * .022; return [P, lleva(N, P0, P, F), U, F, peso(len(P), dict(cabeza=1))]
def antiparras(C):
    P, N, U, F = pieza('antiparras', 5000); P0 = P.copy(); ce = V(-.006, 0, -.012); nt, ny = 90, 50; y0, y1 = 1.70, 1.92; q = C[0] - ce; th = lambda X: np.arctan2(X[:, 0], X[:, 2]); R = np.zeros((nt, ny)); it = lambda t: np.round((t + np.pi) / 2 / np.pi * nt).astype(int) % nt; iy = np.clip(((q[:, 1] - y0) / (y1 - y0) * ny).astype(int), 0, ny - 1); np.maximum.at(R, (it(th(q)), iy), np.hypot(q[:, 0], q[:, 2])); i = distance_transform_edt(R == 0, return_distances=False, return_indices=True); R = gaussian_filter(maximum_filter(R[i[0], i[1]], (5, 5), mode=('wrap', 'nearest')), (1.5, 1.5), mode=('wrap', 'nearest'))
    r = np.hypot(P[:, 0], P[:, 2]); t = th(P); m = np.full(nt, 9.); np.minimum.at(m, it(t), r); i = distance_transform_edt(m > 8, return_distances=False, return_indices=True)[0]; m = gaussian_filter(m[i], 2, mode='wrap'); a = np.abs(t); t2 = np.sign(t) * np.interp(a, [0, 1.1, np.pi], [0, .86, np.pi]); yc = np.interp(a, [0, .9, np.pi], [1.845, 1.825, 1.775]); Y = yc + (P[:, 1] - .055) * np.interp(a, [0, .9, 1.3, 3.2], [1.05, 1.05, .9, .9]); rh = R[it(t2), np.clip(((Y - y0) / (y1 - y0) * ny).astype(int), 0, ny - 1)]; rc = R[it(t2), np.clip(((yc - y0) / (y1 - y0) * ny).astype(int), 0, ny - 1)]; fr = ss(1.3, .9, a); r2 = (rh * (1 - fr) + np.maximum(rc, 0) * fr) + (r - m[it(t)]) * 1.05 + .002
    P = np.c_[np.sin(t2) * r2, Y, np.cos(t2) * r2] + ce; z = fr * .55; P[:, 2] -= (Y - yc) * z ; return [P, lleva(N, P0, P, F), U, F, peso(len(P), dict(cabeza=1))]
def arnes(T):
    P, N, U, F = pieza('arnes', 8000); P0 = P.copy(); P = P * [1.03, .86, .98] + [0, .80, -.005]; Tn = T[1]; TF = T[3]; c = T[0][TF].mean(1); cn = uni(T[1][TF].mean(1)); tr = (np.abs(c[:, 0]) < np.interp(c[:, 1], [.9, 1.2, 1.4, 1.5], [.9, .21, .20, .24])) & (c[:, 1] < 1.57) & (c[:, 1] > .5); ax = np.c_[c[:, 0], np.maximum(c[:, 1] - 1.38, 0) * 1.5, c[:, 2] + .01]; tr &= (cn * uni(ax)).sum(1) > .15; c, cn = c[tr], cn[tr]; K = cKDTree(c)     # sólo la cara de afuera: el traje tiene forro
    fu = V(0, 1, 0); 
    for it in range(5):     # se corrige solo la separación suave: el relieve de hebillas y costuras queda
        d, i = K.query(P, k=10); w = 1 / (d ** 2 + 1e-4); w /= w.sum(1, keepdims=True); q = (c[i] * w[..., None]).sum(1); n = uni((cn[i] * w[..., None]).sum(1)); h = ((P - q) * n).sum(1); j = cKDTree(P).query(P, k=60)[1]; hs = h[j].mean(1); ns = uni(n[j].mean(1)); P = P - ns * (hs - .011)[:, None] * .7
    d, i = K.query(P, k=10); n = uni(cn[i].mean(1)); q = c[i].mean(1); h = ((P - q) * n).sum(1); h -= np.maximum((((c[i] - q[:, None]) * n[:, None]).sum(2)).max(1), 0); j = cKDTree(P).query(P, k=14)[1]; P = P + n * np.maximum(.0035 - h, 0)[j].mean(1)[:, None]; d, i = cKDTree(T[0]).query(P, k=8); j = cKDTree(P).query(P, k=24)[1]; D = T[4][i].mean(1)[j].mean(1); N = lleva(N, P0, P, F); y = P[F][..., 1]; F = F[(y.max(1) < np.where(P[F][..., 2].mean(1) < 0, 1.405, 1.505)) & (y.max(1) > .80)]; uf = U[F]; ar = np.abs((uf[:, 1, 0] - uf[:, 0, 0]) * (uf[:, 2, 1] - uf[:, 0, 1]) - (uf[:, 1, 1] - uf[:, 0, 1]) * (uf[:, 2, 0] - uf[:, 0, 0])); im = np.asarray(E.img(0).convert('L'), float); ca = uf[np.argsort(-ar)[:900]].mean(1); ca = ca[np.linspace(0, len(ca) - 1, 300).astype(int)]; md = np.average(im[(uf.mean(1)[:, 1] * im.shape[0]).astype(int), (uf.mean(1)[:, 0] * im.shape[1]).astype(int)], weights=ar) + 14; no = [(lambda w: -abs(w.mean() - md) - 4 * w.std())(im[int(q[1] * im.shape[0]) - 7:int(q[1] * im.shape[0]) + 8, int(q[0] * im.shape[1]) - 7:int(q[0] * im.shape[1]) + 8]) for q in ca]; uc = ca[int(np.argmax(no))]; uv = (uc[0] - .0035, uc[1] - .0035, uc[0] + .0035, uc[1] + .0035); R = [[P, N, U, F, D]]
    for x in (-1, 1):
        f = P[(P[:, 0] * x > 0) & (np.abs(P[:, 1] - 1.43) < .015) & (P[:, 2] > 0)].mean(0); b = P[(P[:, 0] * x > .02) & (np.abs(P[:, 1] - 1.36) < .01) & (P[:, 2] < 0)].mean(0); xs = lambda a: -(np.interp(a, [.22, 1.2, 2.2, np.pi + .36], [f[0], x * .15, x * .145, b[0] * .96])); q = cinta(T, V(0, 1.40, -.01), V(0, 0, 1), V(0, 1, 0), .22, np.pi + .36, .047, uv, .008, 0, xs); m = V(x * .125, .80, -.01); u2, v2 = uni(V(0, .05, 1)), uni(V(x, .5, 0)); w = cinta(T, m, u2, v2, 0, 2 * np.pi, .044, uv, .008, x)
        for g in (q, w):
            d, i = cKDTree(T[0]).query(g[0], k=10 if g is w else 24); D2 = T[4][i].mean(1)
            if g is w:     # el lazo del muslo sigue a su pierna: el lado de la ingle no se reparte con la otra
                for n in S.nom:
                    if n.endswith('_I' if x < 0 else '_D'): o = n[:-1] + ('D' if x < 0 else 'I'); D2[:, S.j[o]] += D2[:, S.j[n]]; D2[:, S.j[n]] = 0
                for o, n in (('u1', 'u2'), ('u2', 'u1'))[int(x > 0):][:1]: D2[:, S.j[o]] += D2[:, S.j[n]]; D2[:, S.j[n]] = 0
            R.append(g + [D2])
    return junta(R)
def paquete():
    P, N, U, F = pieza('paracaidas', 4500); P = np.c_[-P[:, 0], (P[:, 1] - .19), -P[:, 2]] * [1.05, 1.05, .8]; N = uni(N * [-1, 1, -1] / [1, 1, .8]); return [P + [0, .80, -.238], N, U, F, peso(len(P), {})]
def caño(pts, r, n, uv):     # tubo procedural con la tela de la plancha
    p = np.array(pts, float); t = np.linspace(0, 1, 40); from_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; from_ /= from_[-1]; from scipy.interpolate import PchipInterpolator as I; p = I(from_, p)(t); d = uni(np.gradient(p, axis=0)); a = uni(np.cross(d, V(.3, .2, 1))); b = np.cross(d, a); g = np.linspace(0, 2 * np.pi, n + 1); rr = np.broadcast_to(np.asarray(r, float), (40,)) if np.ndim(r) < 1 or len(r) != 40 else r; nn = np.cos(g)[None, :, None] * a[:, None] + np.sin(g)[None, :, None] * b[:, None]; X = (p[:, None] + nn * np.asarray(rr)[:, None, None]).reshape(-1, 3); u = np.stack(np.broadcast_arrays(uv[0] + (uv[2] - uv[0]) * np.linspace(0, 1, n + 1)[None], uv[1] + (uv[3] - uv[1]) * t[:, None]), -1).reshape(-1, 2); i = np.arange(39)[:, None] * (n + 1) + np.arange(n); i = i.ravel(); return [X, nn.reshape(-1, 3), u, np.r_[np.c_[i, i + 1, i + n + 1], np.c_[i + 1, i + n + 2, i + n + 1]]]
def acustico(T):
    def sup(x, y, h=.02): c = T[0]; f = (np.abs(c[:, 0] - x) < .03) & (np.abs(c[:, 1] - y) < .03) & (np.abs(c[:, 0]) < .2); return V(x, y, c[f, 2].max() + h)
    p = next(m for m in E.J['meshes'] if m['name'] == 'tubo_acustico')['primitives'][0]; a = p['attributes']; q = E.acc(a['POSITION']); u = E.acc(a['TEXCOORD_0']); f = E.acc(p['indices']).reshape(-1, 3).astype(int); c = q[f].mean(1); ob = (c[:, 1] > .12) & (c[:, 1] < .33); uu = u[f[ob]].mean(1); z = u[f[ob]]; k = np.argmax(np.abs((z[:, 1, 0] - z[:, 0, 0]) * (z[:, 2, 1] - z[:, 0, 1]) - (z[:, 1, 1] - z[:, 0, 1]) * (z[:, 2, 0] - z[:, 0, 0]))); m = uu[k]; uv = (m[0] - .003, m[1] - .003, m[0] + .003, m[1] + .003); L = []; y = V(-.006, 1.545, .165); s1, s2, s3 = sup(.015, 1.47), sup(.03, 1.36, .024), sup(.05, 1.22, .024)
    for x in (-1, 1): L.append(caño([(x * .128 - .006, 1.735, .005), (x * .135 - .006, 1.69, .045), (x * .095 - .006, 1.60, .125), y], .0055, 8, uv)); L.append(caño([(x * .118 - .006, 1.745, -.004), (x * .136 - .006, 1.735, .006)], .010, 10, uv))
    L.append(caño([y + [0, .006, 0], s1, s2, s3], .0095, 10, uv)); R = []
    for l in L: k = ss(1.50, 1.63, l[0][:, 1]); D = peso(len(l[0]), {}); D[:, S.j['cabeza']] = k; D[:, S.j['pecho']] = 1 - k; R.append(l + [D])
    return junta(R)
def piel():     # cabeza y manos, con su parte de la lámina
    f = S.F[S.ca | S.ma]; v, i = np.unique(f, return_inverse=True); f = i.reshape(-1, 3); P, N, U, D = S.P[v].copy(), S.N[v], S.U[v].copy(), S.D[v]; c = U[:, 0] > .52; c &= P[:, 1] > 1.5; q = P - [-.006, 0, 0]; x = np.abs(q[:, 0]); o = c & (x > .084) & (P[:, 1] > 1.64); P[o, 0] = -.006 + np.sign(q[o, 0]) * (.084 + (x[o] - .084) * .25)     # orejas aplastadas por el casco
    o = c & (P[:, 1] > 1.77); k = ss(1.77, 1.82, P[o, 1]) * .09; P[o] += (V(-.006, 1.74, -.01) - P[o]) * k[:, None]     # el pelo queda adentro del casco
    U[:, 1] *= 4; g = np.unique(P.round(5), axis=0, return_inverse=True)[1].ravel(); h = g[f]; e = np.r_[h[:, :2], h[:, 1:]]; k = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (g.max() + 1,) * 2), False)[1][h[:, 0]]; f = f[(np.bincount(k)[k] > 60) | (P[f][..., 1].min(1) > 1.2)]; h = g[f]     # fuera los retazos sueltos del puño viejo
    m = P[:, 1] < 1.2; D[m] = alisa(D, P, f, 3, .5)[m]; e = np.concatenate([h[:, [0, 1]], h[:, [1, 2]], h[:, [2, 0]]]); q = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); _, i, c = np.unique(np.sort(e, 1), axis=0, return_inverse=True, return_counts=True); b = (c[i.ravel()] == 1) & (P[q[:, 0], 1] < 1.2); R = [[P, N, U, f, D]]
    for l, x in (('D', -1), ('I', 1)):     # caña del guante: la boca se prolonga dentro de la manga, con el antebrazo
        z = q[b & (P[q[:, 0], 0] * x > 0)]; d = uni(O['antebrazo_' + l] - O['mano_' + l]); A_ = z.ravel(); n = len(A_); D2 = D[A_]; D3 = np.zeros_like(D2); D3[:, S.j['antebrazo_' + l]] = .4; D3[:, S.j['giro_antebrazo_' + l]] = .6; ce = P[A_].mean(0); X = [P[A_], P[A_] + d * .022 + (P[A_] - ce) * .12, P[A_] + d * .065 + (P[A_] - ce) * .4]; i = np.arange(0, n, 2); W = [D2, D2 * .5 + D3 * .5, D3]; F = np.concatenate([np.r_[np.c_[i + 1 + o, i + o, i + o + n], np.c_[i + 1 + o, i + o + n, i + 1 + o + n]] for o in (0, n)]); nn = P[A_] - ce; nn = uni(nn - np.outer(nn @ d, d)); R.append([np.concatenate(X), np.tile(nn, (3, 1)), np.tile(U[A_], (3, 1)), F, np.concatenate(W)])
    P, N, U, F, D = junta(R); z = F[(P[F][..., 1].max(1) < 1.3) & (P[F][..., 0].mean(1) < 0)]; v, i = np.unique(z, return_inverse=True); M = S.B[S.j['mano_I']][:3, :3] @ np.diag([-1., 1, 1]) @ S.B[S.j['mano_D']][:3, :3].T; otro = [S.j[{'xR': 'xL'}.get(n, n[:-1] + 'I' if n.endswith('_D') else n)] for n in S.nom]; D2 = np.zeros((len(v), len(S.nom))); np.add.at(D2.T, otro, D[v].T)     # la izquierda es el espejo de la derecha: así las dos agarran igual
    F = F[(P[F][..., 1].max(1) > 1.3) | (P[F][..., 0].mean(1) < 0)]; k, j = np.unique(F, return_inverse=True); return junta([[P[k], N[k], U[k], j.reshape(-1, 3), D[k]], [(P[v] - O['mano_D']) @ M.T + O['mano_I'], N[v] @ M.T, U[v], i.reshape(-1, 3)[:, ::-1], D2]])
T = traje(); C = casco(); EQ = dict(traje=T, botas=botas(), casco=C, antiparras=antiparras(C), arnes=arnes(T), tubo=acustico(T), paquete=paquete()); PI = piel()
for v in [*EQ.values(), PI]: v[1] = sana(v[1], v[0], v[3])
# ───────────── poses: giro de cada hueso en el mundo; los huesos auxiliares van a mitad de camino
PAD = {}; 
for i, n in enumerate(S.g.J['nodes']):
    for c in n.get('children', []): PAD[S.g.J['nodes'][c].get('name')] = n['name']
AUX = dict(hombro_D=('clavicula_D', 'brazo_D', .5), hombro_I=('clavicula_I', 'brazo_I', .5), codo_D=('brazo_D', 'antebrazo_D', .5), codo_I=('brazo_I', 'antebrazo_I', .5), gluteo_D=('cadera', 'muslo_D', .5), gluteo_I=('cadera', 'muslo_I', .5), rodilla_D=('muslo_D', 'pierna_D', .5), rodilla_I=('muslo_I', 'pierna_I', .5), bR=('clavicula_D', 'brazo_D', 1), bL=('clavicula_I', 'brazo_I', 1), xR=('antebrazo_D', 'mano_D', .5), xL=('antebrazo_I', 'mano_I', .5), u1=('cadera', 'muslo_D', 1), u2=('cadera', 'muslo_I', 1), y1=('cadera', 'cintura', .5), y2=('cintura', 'pecho', .5))
class Pose:
    def __init__(s, cadera=(0, 0, 0), pelvis=np.eye(3)): s.R = {'cadera': pelvis}; s.p = {'cadera': V(*cadera)}; s.orden = ['cadera']
    def pos(s, n): pa = s.padre(n); return s.p[pa] + s.R[pa] @ (O[n] - O[pa])
    def padre(s, n):
        q = PAD[n]
        while q not in O:
            if q not in PAD: return 'cadera'     # muslos y faldones cuelgan de la pelvis, que está en el mismo punto
            q = PAD[q]
        return q
    def pon(s, n, R=None):
        pa = s.padre(n)
        if pa not in s.R: s.pon(pa)
        s.p[n] = s.pos(n); s.R[n] = s.R[pa] if R is None else R
    def gira(s, n, eje, g): pa = s.padre(n); pa in s.R or s.pon(pa); s.pon(n, Rt.from_rotvec(np.radians(g) * uni(V(*eje))).as_matrix() @ s.R[pa])
    def local(s, n, eje, g): pa = s.padre(n); pa in s.R or s.pon(pa); B = S.B[S.j[n], :3, :3]; s.pon(n, s.R[pa] @ B @ Rt.from_rotvec(np.radians(g) * uni(V(*eje))).as_matrix() @ B.T)
    def miembro(s, a, b, c, meta, codo):     # dos huesos hacia una meta, con el codo o la rodilla hacia «codo»
        pa = s.padre(a); pa in s.R or s.pon(pa); h = s.pos(a); m = V(*meta); l1, l2 = np.linalg.norm(O[b] - O[a]), np.linalg.norm(O[c] - O[b]); d = m - h; L = min(np.linalg.norm(d), (l1 + l2) * .998); d = uni(d); x = (l1 * l1 - l2 * l2 + L * L) / 2 / L; e = V(*codo); e = uni(e - d * (e @ d)); k = h + d * x + e * np.sqrt(max(l1 * l1 - x * x, 0)); f = h + d * L; q = lambda u, n: (lambda u, n: np.stack([u, n, np.cross(u, n)], 1))(uni(u), uni(n))
        if a.startswith('brazo'): u, v = O[b] - O[a], O[c] - O[b]; n0, n1 = np.cross(u, v), np.cross(d, e) * -1.; R1, R2 = q(k - h, n1) @ q(u, n0).T, q(f - k, n1) @ q(v, n0).T     # el codo es una bisagra: el brazo rueda para que doble en su plano y la muñeca no cargue con ese giro
        else: R1 = gir(s.R[pa] @ (O[b] - O[a]), k - h) @ s.R[pa]; R2 = gir(R1 @ (O[c] - O[b]), f - k) @ R1
        s.pon(a, R1); s.pon(b, R2); return s
    def fin(s):
        mez = lambda A_, B_, t: A_ @ Rt.from_rotvec(Rt.from_matrix(A_.T @ B_).as_rotvec() * t).as_matrix()
        for n in S.nom:
            if n not in s.R and n not in AUX and n != 'ig': s.pon(n)
        for n, (a, b, t) in AUX.items(): s.pon(n, mez(s.R[a], s.R[b], t))
        for l in 'DI': s.pon('giro_antebrazo_' + l, s.R['antebrazo_' + l] @ Rt.from_rotvec(eje_ante(l) * torsion(s, l) * .5).as_matrix())     # sólo torsión, como en los movimientos del soldado: el puño no se dobla con la muñeca
        q = mez(s.R['muslo_D'], s.R['muslo_I'], .5); s.pon('ig', mez(s.R['cadera'], q, .5)); return s
    def mat(s): return np.array([np.r_[np.c_[s.R[n], s.p[n] - s.R[n] @ O[n]], [[0, 0, 0, 1]]] for n in S.nom])
def viste(M, paq=None):     # mallas en una pose
    def f(P, N, U, F, D): D = D / D.sum(1, keepdims=True); X = np.einsum('ij,jkl->ikl', D, M); g = lambda v: uni(np.einsum('ikl,il->ik', X[:, :3, :3], v)); P1 = np.einsum('ikl,il->ik', X[:, :3, :3], P) + X[:, :3, 3]; return [P1, sana(uni(g(N) + normales(P1, F) - g(normales(P, F))), P1, F), U, F]
    q = {k: f(*v) for k, v in EQ.items() if k != 'paquete'}; P, N, U, F, _ = EQ['paquete']; X = M[S.j['cadera']] if paq is None else paq; q['paquete'] = [P @ X[:3, :3].T + X[:3, 3], N @ X[:3, :3].T, U, F]; return q, f(*PI)
def base_pulgar(l): q = (PI[4][:, S.j['pulgar_' + l]] > .3) & (PI[4][:, S.j['pulgar_' + l]] < .7); return PI[0][q].mean(0)
PUL = {l: base_pulgar(l) for l in 'DI'}
FLOJA = (18, 20, 14, 16, 4, 0, 8)
def mano(p, l, g=FLOJA):     # grados: dedos, sus puntas, índice, su punta y giro del pulgar en x, y, z. El guante ya viene medio curvado: más de 50° por articulación lo aplasta
    z = 1 if l == 'D' else -1
    for n, a in zip(('dedos_', 'dedos_punta_', 'indice_', 'indice_punta_'), g): p.local(n + l, (0, 0, z), a)
    n = 'pulgar_' + l; w = V(g[4], -z * g[5], z * g[6]); p.local(n, w + 1e-9, np.linalg.norm(w)); c = PUL[l] - O[n]; p.p[n] = p.p[n] + p.R['mano_' + l] @ c - p.R[n] @ c     # el hueso del pulgar está en el dorso: se gira desde su base de verdad
def parado():
    p = Pose(O['cadera'])
    for l, x in (('D', -1), ('I', 1)): p.miembro('brazo_' + l, 'antebrazo_' + l, 'mano_' + l, (x * .375, .955, .04), (x * .5, 0, -1)); p.miembro('muslo_' + l, 'pierna_' + l, 'pie_' + l, (x * .15, .1, -.05), (x * .2, 0, 1)); p.pon('pie_' + l, np.eye(3)); mano(p, l)
    return p.fin()
# ───────────── láminas y archivo
def laminas():
    R = []; h = 512
    for m in ('uniforme', 'uniforme_cara_2', 'uniforme_cara_3'): mt = next(q for q in S.g.J['materials'] if q['name'] == m); R.append(S.g.img(S.g.J['textures'][mt['pbrMetallicRoughness']['baseColorTexture']['index']]['source']).crop((0, 0, 2048, h)))
    mt = S.g.J['materials'][0]; return R, S.g.img(S.g.J['textures'][mt['normalTexture']['index']]['source']).crop((0, 0, 2048, h)), E.img(0)
class Arch:
    def __init__(s): s.B = bytearray(); s.BV, s.AC, s.IM = [], [], []
    def mete(s, b, t=None): s.BV.append(dict(buffer=0, byteOffset=len(s.B), byteLength=len(b), **({'target': t} if t else {}))); s.B.extend(b + b'\0' * (-len(b) % 4)); return len(s.BV) - 1
    def acc(s, a, ty, t=None, mm=False, norm=False): a = np.ascontiguousarray(a); ct = {'<f4': 5126, '<u2': 5123, '<u4': 5125, '|u1': 5121}[a.dtype.str]; s.AC.append(dict(bufferView=s.mete(a.tobytes(), t), componentType=ct, count=len(a), type=ty, **(dict(min=np.atleast_1d(a.min(0)).tolist(), max=np.atleast_1d(a.max(0)).tolist()) if mm else {}), **(dict(normalized=True) if norm else {}))); return len(s.AC) - 1
    def jpg(s, im, q=91): b = io.BytesIO(); im.save(b, 'JPEG', quality=q, subsampling=0); s.IM.append(dict(mimeType='image/jpeg', bufferView=s.mete(b.getvalue()))); return len(s.IM) - 1
    def prim(s, P, N, U, F, mat, D=None):
        n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); ok = np.linalg.norm(n, axis=1) > 1e-10; F, n = F[ok], uni(n[ok]); N = uni(N); m = ((N[F] * n[:, None]).sum(2) < 0).any(1) & ((n * uni(N[F].sum(1))).sum(1) < .1); v = F[m].ravel(); F = F.copy(); F[m] = len(P) + np.arange(len(v)).reshape(-1, 3); P, U, N = np.r_[P, P[v]], np.r_[U, U[v]], np.r_[N, np.repeat(n[m], 3, 0)]; D = D if D is None else np.r_[D, D[v]]     # pliegues cerrados: esas caras llevan su propia normal
        k, i = np.unique(F, return_inverse=True); F = i.reshape(-1, 3); P, N, U = P[k], N[k], U[k]; D = D if D is None else D[k]; N = np.where(np.linalg.norm(N, axis=1, keepdims=True) < .5, normales(P, F), N); c = np.zeros_like(N); c[F] = uni(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]))[:, None]; N = np.where(np.linalg.norm(N, axis=1, keepdims=True) < .5, c, N)
        at = dict(POSITION=s.acc(P.astype('<f4'), 'VEC3', 34962, True), NORMAL=s.acc(uni(N).astype('<f4'), 'VEC3', 34962), TEXCOORD_0=s.acc(U.astype('<f4'), 'VEC2', 34962))
        if D is not None: i = np.argsort(-D, 1)[:, :4]; w = np.take_along_axis(D, i, 1); w /= w.sum(1, keepdims=True); i = np.where(w > 0, i, 0); at.update(JOINTS_0=s.acc(i.astype('u1'), 'VEC4', 34962), WEIGHTS_0=s.acc(w.astype('<f4'), 'VEC4', 34962))
        return dict(attributes=at, indices=s.acc(F.astype('<u2' if len(P) < 65536 else '<u4').ravel(), 'SCALAR', 34963), material=mat)
# ───────────── tripulación en el avión. El avión mira a −z y la figura a +z; 1 unidad de la figura = ESC metros
ESC = .9
eje_ante = lambda l: uni(O['mano_' + l] - O['antebrazo_' + l])
def torsion(p, l): e = eje_ante(l); q = Rt.from_matrix(p.R['antebrazo_' + l].T @ p.R['mano_' + l]).as_quat(); return (lambda a: (a + np.pi) % (2 * np.pi) - np.pi)(2 * np.arctan2(q[:3] @ e, q[3]))
# puños ajustados contra un cilindro del radio real (unidades de la figura): ángulos de mano(), centro de la empuñadura en la mano y su inclinación
PUNO = dict(lewis=((34.7, 23.9, 35.2, 28.3, 53, -46, 52.5), (.062, -.082, .045), (10.1, 12.4)), palanca=((33, 25, 37.4, 27.1, 28.8, -26.4, 54.9), (.059, -.087, .045), (12.7, 20)), gases=((46, 29, 46, 30, 52, -48, 49), (.056, -.076, .045), (10, 12)))
def agarra(p, l, punto, eje, cual, codo, sube=(0,)):     # la empuñadura (punto y eje, hacia el pulgar) manda; se busca el giro alrededor de ella y la altura del codo que menos doblan la muñeca
    g, c, (ax, ay) = PUNO[cual]; x = np.array([1. if l == 'D' else -1, 1, 1]); B = S.B[S.j['mano_' + l]][:3, :3]; c = B @ (V(*c) * x); a = B @ uni(V(np.tan(np.radians(ax)), np.tan(np.radians(ay)), 1) * x); f = B @ V(0, -1, 0); f = uni(f - a * (f @ a)); p.padre('brazo_' + l) in p.R or p.pon(p.padre('brazo_' + l)); h = p.pos('brazo_' + l); E_ = uni(V(*eje)); k = V(*codo); mejor = None; n0 = uni(V(*punto) - h); f0 = uni(n0 - E_ * (n0 @ E_)); M0 = np.stack([a, f, np.cross(a, f)], 1).T
    for s in sube:
        for y in np.radians(np.arange(-90, 91, 6)):
            F = f0 * np.cos(y) + np.cross(E_, f0) * np.sin(y); R = np.stack([E_, F, np.cross(E_, F)], 1) @ M0; m = V(*punto) + E_ * s - R @ c; d = uni(m - h); k0 = uni(k - d * (k @ d))
            for w in np.radians(np.arange(-50, 51, 10)):
                kw = k0 * np.cos(w) + np.cross(d, k0) * np.sin(w); p.miembro('brazo_' + l, 'antebrazo_' + l, 'mano_' + l, m, kw); p.p['mano_' + l] = p.pos('mano_' + l); p.R['mano_' + l] = R; tw = np.degrees(torsion(p, l)); tot = np.degrees(Rt.from_matrix(p.R['antebrazo_' + l].T @ R).magnitude()); fl = np.sqrt(max(tot ** 2 - tw ** 2, 0)); er = np.linalg.norm(p.p['mano_' + l] - m); q = fl ** 2 + .7 * tw ** 2 + (np.degrees(w) * .35) ** 2 + (er * 9e3) ** 2
                if mejor is None or q < mejor[0]: mejor = (q, m, kw, R, fl, tw, er)
    _, m, kw, R, *v = mejor; p.miembro('brazo_' + l, 'antebrazo_' + l, 'mano_' + l, m, kw); p.pon('mano_' + l, R); mano(p, l, g); p.info = getattr(p, 'info', {}) | {l: [round(float(q), 3) for q in v]}
rx = lambda g: Rt.from_euler('x', g, degrees=True).as_matrix(); ry = lambda g: Rt.from_euler('y', g, degrees=True).as_matrix()
def piloto():
    t = V(0, .195, -.895); M = np.diag([-1., 1, -1]); a = lambda *w: (V(*w) - t) @ M / ESC + O['cadera']     # del avión a la figura
    p = Pose(O['cadera'], rx(-10)); p.pon('cintura', rx(-2)); p.pon('pecho', rx(10)); p.pon('cuello', rx(6)); p.pon('cabeza', ry(-9) @ rx(3))
    for l, g in (('D', 1), ('I', -1)): p.gira('clavicula_' + l, (0, .5 * g, 1 * g), 7)     # hombros recogidos: el borde de la cabina es angosto
    agarra(p, 'D', a(0, .262, -1.16), (0, 1, -.125), 'palanca', (-.5, -1, -.5)); agarra(p, 'I', a(-.335, .428, -1.184), (0, 1, .3), 'gases', (.35, -1, -.5))
    for l, x in (('D', .215), ('I', -.215)): p.miembro('muslo_' + l, 'pierna_' + l, 'pie_' + l, a(x, -.188, -1.315), (-x * 2.2, 1, .3)); p.pon('pie_' + l, rx(-38)); p.pon('punta_' + l, rx(-34))
    q = np.eye(4); q[:3, :3] = rx(-90) @ np.diag([1, 1, .84]); pk = a(0, .002, -.91); q[:3, 3] = pk - q[:3, :3] @ V(0, .80, -.238); W = np.eye(4); W[:3, :3] = M * ESC; W[:3, 3] = t - M @ O['cadera'] * ESC; return p.fin(), q, W
def observador():     # parado en el anillo, detrás de las dos Lewis, mirando a popa
    t = V(0, .645, .03); a = lambda *w: (V(*w) - t) / ESC + O['cadera']; p = Pose(O['cadera'], rx(4)); p.pon('cintura', rx(-2)); p.pon('pecho', rx(-10)); p.pon('cuello', rx(-1)); p.pon('cabeza', rx(10) @ ry(-7))
    for l, x in (('D', -1), ('I', 1)): agarra(p, l, a(x * AG[0], AG[1], AG[2]), (0, 1, 0), 'lewis', (x, 0, 0), (.02, .035)); p.miembro('muslo_' + l, 'pierna_' + l, 'pie_' + l, a(x * .14, -.105, .05 + (.05 if x > 0 else -.03)), (x * .25, 0, 1)); p.pon('pie_' + l, ry(x * 12))
    W = np.eye(4); W[:3, :3] *= ESC; W[:3, 3] = t - O['cadera'] * ESC; return p.fin(), None, W
AG = (.125, 1.115, .302)
def al_avion(pose, paq, W):
    q, pi = viste(pose.mat(), paq); f = lambda P, N, U, F: [P @ W[:3, :3].T + W[:3, 3], uni(N @ W[:3, :3].T), U, F]; return junta([f(*v) + [np.zeros((len(v[0]), 1))] for v in q.values()])[:4], f(*pi)
CRED = 'Cabeza, manos y esqueleto: Blush Bunny Girl, «Character models from FPS Creator Classic», CC BY 4.0, modificado. Equipo generado con Tripo y corregido. Movimientos: 100STYLE (Mason, Starke y Komura, 2022), CC BY 4.0, adaptado; Universal Animation Library de Quaternius, CC0.'
def materiales(a, caras):
    col, nor, eq = laminas(); I = [a.jpg(col[c]) for c in caras] + [a.jpg(nor), a.jpg(eq)]; return [dict(name='piel_%d' % (c + 1), pbrMetallicRoughness=dict(baseColorTexture=dict(index=i), metallicFactor=0, roughnessFactor=.72), normalTexture=dict(index=len(caras))) for i, c in enumerate(caras)] + [dict(name='equipo', pbrMetallicRoughness=dict(baseColorTexture=dict(index=len(caras) + 1), metallicFactor=0, roughnessFactor=.72))], [dict(source=i) for i in range(len(I))]
def guarda(J, B, sal): J['buffers'] = [dict(byteLength=len(B))]; j = json.dumps(J, ensure_ascii=False, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(sal, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); print(os.path.basename(sal), (28 + len(j) + len(B)) >> 10, 'KB')
def tripula(avion, sal):     # avión de recursos + dos figuras en su puesto, cada una en su nodo
    G = Glb(avion); J = G.J; a = Arch(); a.B = bytearray(G.B[:J['buffers'][0]['byteLength']]); a.B += b'\0' * (-len(a.B) % 4); a.BV, a.AC, a.IM = J['bufferViews'], J['accessors'], J.setdefault('images', []); n0 = len(J['textures']); i0 = len(a.IM); MT, TX = materiales(a, [0, 1]); m0 = len(J['materials'])
    for m in MT:
        m['pbrMetallicRoughness']['baseColorTexture']['index'] += n0
        if 'normalTexture' in m: m['normalTexture']['index'] += n0
    J['textures'] += [dict(source=t['source'] if t['source'] >= i0 else t['source'] + i0, sampler=0) if 'samplers' in J else t for t in [dict(source=t['source']) for t in TX]]; J['materials'] += MT; ix = {n.get('name'): i for i, n in enumerate(J['nodes'])}
    for nom, (P_, k), padre, des in (('piloto', (piloto(), 0), 'fuselaje', V(0, 0, 0)), ('observador', (observador(), 1), 'torreta', V(0, .895, .25))):
        ro, pi = al_avion(*P_); J['meshes'].append(dict(name=nom, primitives=[a.prim(*ro, m0 + 2), a.prim(*pi, m0 + k)])); J['nodes'].append(dict(name=nom, mesh=len(J['meshes']) - 1, translation=(-des).tolist())); J['nodes'][ix[padre]].setdefault('children', []).append(len(J['nodes']) - 1); print(nom, sum(a.AC[q['indices']]['count'] for q in J['meshes'][-1]['primitives']) // 3)
    J['asset']['copyright'] = J['asset'].get('copyright', '') + ' Tripulación: ' + CRED.split(' Movimientos')[0]; guarda(J, a.B, sal)
# ───────────── piloto articulado suelto
NB = len(S.nom); NOM = {n['name']: i for i, n in enumerate(S.g.J['nodes']) if 'name' in n}; BRAZOS = [n for n in S.nom if n[:-2] in ('clavicula', 'brazo', 'antebrazo', 'mano', 'dedos', 'dedos_punta', 'indice', 'indice_punta', 'pulgar', 'giro_antebrazo', 'hombro', 'codo') or n in ('xR', 'xL', 'bR', 'bL')]
def trs(M): e = np.linalg.norm(M[:3, :3], axis=0); return M[:3, 3], Rt.from_matrix(M[:3, :3] / e).as_quat(), e
def mt(T_, R, E_=(1, 1, 1)): m = np.eye(4); m[:3, :3] = Rt.from_quat(R).as_matrix() * np.array(E_, float); m[:3, 3] = T_; return m
def muestra(an):     # cada cuadro del movimiento, sin la escala de la raíz: tiempos, matriz de la pelvis y giro de piel de cada hueso
    nn = S.g.J['nodes']; ba = [[np.array(n.get(k, d), float) for k, d in (('translation', [0, 0, 0]), ('rotation', [0, 0, 0, 1]), ('scale', [1, 1, 1]))] for n in nn]; C = [(c['target']['node'], ('translation', 'rotation', 'scale').index(c['target']['path']), S.g.acc(an['samplers'][c['sampler']]['input'])[:, 0], S.g.acc(an['samplers'][c['sampler']]['output']).astype(float)) for c in an['channels']]; ti = max((c[2] for c in C), key=len); R = []
    for t in ti:
        L = [list(b) for b in ba]
        for n, k, x, v in C: q = np.array([np.interp(t, x, v[:, j]) for j in range(v.shape[1])]) if k != 1 else v[int(np.argmin(np.abs(x - t)))]; L[n][k] = q
        W = {NOM['pelvis']: mt(*L[NOM['pelvis']])}
        def baja(i):
            for c in nn[i].get('children', []): W[c] = W[i] @ mt(*L[c]); baja(c)
        baja(NOM['pelvis']); R.append((W[NOM['pelvis']], np.array([W[j] @ S.I[k] for k, j in enumerate(S.nod)])))
    return ti, R
def locales(M, pel, huesos):     # de giros de piel a posición, giro y escala de cada nodo respecto de su padre
    W = {n: M[S.j[n]] @ S.B[S.j[n]] for n in S.nom}; W['pelvis'] = pel; return {n: trs(np.linalg.inv(W[PAD[n]]) @ W[n]) for n in huesos}
def brazos_sueltos(M, paso, medio, k, codo):     # brazos que acompañan el paso, sin fusil: cada uno va al revés que su pierna
    p = Pose(); p.R = {n: trs(M[S.j[n]])[0:2][1] for n in S.nom if n not in BRAZOS}; p.R = {n: Rt.from_quat(q).as_matrix() for n, q in p.R.items()}; p.p = {n: (M[S.j[n]] @ np.r_[O[n], 1])[:3] for n in p.R}; z = p.R['pecho'] @ V(0, 0, 1); ch = ry(np.degrees(np.arctan2(z[0], z[2])))     # cuelgan a plomo aunque el tronco se incline
    for l, x in (('D', -1), ('I', 1)):
        p.pon('clavicula_' + l); g = np.clip(-k * (paso[l] - medio), -38, 34) + (4 if codo < 40 else -14); f = codo + max(g, -10) * .5; u = lambda a, s: uni(V(x * s, -np.cos(np.radians(a)), np.sin(np.radians(a)))); u1, u2 = ch @ u(g, .24), ch @ u(g + f, .05 - codo / 600); h = p.pos('brazo_' + l); a, b = np.linalg.norm(O['antebrazo_' + l] - O['brazo_' + l]), np.linalg.norm(O['mano_' + l] - O['antebrazo_' + l]); p.miembro('brazo_' + l, 'antebrazo_' + l, 'mano_' + l, h + u1 * a + u2 * b, u1 - u2); p.pon('mano_' + l); mano(p, l, FLOJA if codo < 40 else (32, 32, 32, 30, 14, -10, 24))
    return p.fin().mat()
def exporta(sal):
    g = S.g; a = Arch(); J0 = g.J; ND = json.loads(json.dumps(J0['nodes'][:NOM['arma']])); ND[0]['name'] = 'piloto_breguet'; assert all('mesh' not in n or n['name'] == 'uniforme' for n in ND)
    for n in ND:
        if 'children' in n: n['children'] = [c for c in n['children'] if c < len(ND)]
    u = next(n for n in ND if n.get('name') == 'uniforme'); u['name'] = 'aviador'; EQ['paquete'][4][:, S.j['cadera']] = 1; P, N, U, F, D = junta(list(EQ.values())); MT, TX = materiales(a, [0, 1, 2]); [t.update(sampler=0) for t in TX]; PR = [a.prim(P, N, U, F, 3, D), a.prim(*PI[:4], 0, PI[4])]; PR[1]['extensions'] = dict(KHR_materials_variants=dict(mappings=[dict(material=i, variants=[i]) for i in range(3)])); ib = a.acc(S.I.transpose(0, 2, 1).reshape(-1, 16).astype('<f4'), 'MAT4'); AN = []; ba = {n: [np.array(ND[NOM[n]].get(k, d), float) for k, d in (('translation', [0, 0, 0]), ('rotation', [0, 0, 0, 1]), ('scale', [1, 1, 1]))] for n in S.nom}
    def clip(nom, ti, L, resto=()):     # L: un diccionario de locales por cuadro; resto: canales que se copian del soldado
        sa, ch, en = [], [], {}
        def canal(nodo, via, t, v):
            t = np.asarray(t, '<f4').reshape(-1, 1); k = t.tobytes(); en[k] = en[k] if k in en else a.acc(t, 'SCALAR', None, True); sa.append(dict(input=en[k], output=a.acc(np.asarray(v, '<f4'), 'VEC4' if via == 'rotation' else 'VEC3'), interpolation='LINEAR')); ch.append(dict(sampler=len(sa) - 1, target=dict(node=nodo, path=via)))
        for c, s in resto: canal(c['target']['node'], c['target']['path'], g.acc(s['input']), g.acc(s['output']))
        for n in L[0]:
            for k, via in enumerate(('translation', 'rotation', 'scale')):
                v = np.array([l[n][k] for l in L])
                if k == 1:
                    for i in range(1, len(v)): v[i] *= 1 if v[i] @ v[i - 1] >= 0 else -1
                if np.ptp(v, 0).max() < 1e-5: v, t = v[:1], ti[:1]
                else: t = ti
                if k == 1 or np.abs(v - ba[n][k]).max() > 2e-4: canal(NOM[n], via, t, v)
        AN.append(dict(name=nom, samplers=sa, channels=ch))
    for an in J0['animations']:
        if an['name'] not in CLIPS: continue
        q = CLIPS[an['name']]; fuera = {NOM[n] for n in BRAZOS} if q else set(); resto = [(c, an['samplers'][c['sampler']]) for c in an['channels'] if c['target']['node'] < len(ND) and c['target']['node'] not in fuera]
        ti, R = muestra(an)
        if an['name'].startswith('muerte'):     # el traje es más grueso que el uniforme: se levanta lo justo para que no atraviese el suelo
            k = next(i for i, (c, _) in enumerate(resto) if c['target'] == dict(node=NOM['cuerpo_pivote'], path='translation')); rot = next((c, s) for c, s in resto if c['target'] == dict(node=NOM['cuerpo_pivote'], path='rotation')); tr, ro = [np.array([np.interp(ti, g.acc(s['input'])[:, 0], v) for v in g.acc(s['output']).T.astype(float)]).T for _, s in (resto[k], rot)]; W = [mt(a_, b_, ND[NOM['cuerpo_pivote']]['scale']) for a_, b_ in zip(tr, ro)]; y = np.array([min(v[0][:, 1].min() for v in viste(np.array([w @ m for m in M]))[0].values()) for w, (_, M) in zip(W, R)]); tr[:, 1] += gaussian_filter(maximum_filter(np.maximum(-y - .01, 0), 5), 1.5, mode='nearest') * ss(0, .15, ti); resto.pop(k); clip(an['name'], ti, [{}], resto)
            t = a.acc(np.asarray(ti, '<f4').reshape(-1, 1), 'SCALAR', None, True); AN[-1]['samplers'].append(dict(input=t, output=a.acc(tr.astype('<f4'), 'VEC3'), interpolation='LINEAR')); AN[-1]['channels'].append(dict(sampler=len(AN[-1]['samplers']) - 1, target=dict(node=NOM['cuerpo_pivote'], path='translation'))); continue
        if not q: clip(an['name'], [0], [{}], resto); continue
        pa = []
        for pel, M in R: Rc = M[S.j['cadera']][:3, :3]; w = {l: Rc.T @ (M[S.j['pierna_' + l]] @ np.r_[O['pierna_' + l], 1] - M[S.j['muslo_' + l]] @ np.r_[O['muslo_' + l], 1])[:3] for l in 'DI'}; pa.append({l: np.degrees(np.arctan2(v[2], -v[1])) for l, v in w.items()})
        medio = np.mean([list(x.values()) for x in pa]); clip(an['name'], ti, [locales(brazos_sueltos(M, x, medio, *q), pel, BRAZOS) for (pel, M), x in zip(R, pa)], resto)
    for nom, (p, *_) in (('sentado_piloto', piloto()), ('artillero', observador())):     # poses quietas, con la suela en el suelo
        M = p.mat(); pel = np.eye(4); pel[:3, 3] = ND[NOM['pelvis']]['translation']; y = viste(M)[0]['botas'][0][:, 1].min(); M[:, 1, 3] -= y; clip(nom, [0], [locales(M, pel, S.nom)])
    J = dict(asset=dict(version='2.0', generator='Operación Plata, piloto_breguet.py', copyright=CRED), extensionsUsed=['KHR_materials_variants'], extensions=J0['extensions'], scene=0, scenes=[dict(nodes=[0])], nodes=ND, meshes=[dict(name='aviador', primitives=PR)], skins=[dict(joints=S.nod, inverseBindMatrices=ib)], materials=MT, textures=TX, samplers=J0['samplers'], images=a.IM, accessors=a.AC, bufferViews=a.BV, animations=AN); os.makedirs(os.path.dirname(os.path.abspath(sal)), exist_ok=True); guarda(J, a.B, sal); print('piloto suelto', sum(a.AC[q['indices']]['count'] for q in PR) // 3, 'triángulos;', *[x['name'] for x in AN])
# movimientos del soldado que sirven sin fusil (las muertes de espaldas hunden el paracaídas en el suelo y quedan afuera); con números (cuánto acompaña el brazo, codo) se rehacen los brazos
CLIPS = dict(quieto=(0, 16), caminar=(.75, 20), caminar_relajado=(.55, 14), agachado=(.3, 48), correr=(.75, 82), golpe_pecho=(0, 22), golpe_cabeza=(0, 22), muerte_boca_abajo=None, reposo=None)
if __name__ == '__main__':
    R_ = A + '/../recursos/'; print({k: len(v[3]) for k, v in EQ.items()}, 'piel', len(PI[3])); exporta(sys.argv[1] if len(sys.argv) > 1 else R_ + 'piloto_breguet/piloto_breguet.glb'); tripula(R_ + 'breguet_xix/breguet_xix_arg.glb', sys.argv[2] if len(sys.argv) > 2 else R_ + 'breguet_xix/breguet_xix_tripulado.glb')
