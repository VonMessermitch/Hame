#!/usr/bin/env python3
"""SOLDADO DE COMUNICACIONES · infante argentino con casco de ala, guerrera verde oliva de cuatro bolsillos, hombreras azules, breeches, polainas de cuero y guantes. Diseño aportado por el dueño del proyecto.
   Base: el infante argentino del juego (s_Soldier14p) y su versión fina (modelos/arg_infante_1.glb), los dos sobre «Character models from FPS Creator Classic», de Blush Bunny Girl (CC BY 4.0).
   De la base quedan la cabeza, los ojos, la boca, las manos, el esqueleto y los pesos; la guerrera y el pantalón salen de su malla, y el resto es nuevo.
     node tools/forja/saca.cjs DIR arg s_Soldier14p          malla de base en reposo -> DIR/malla.json
     python3 tools/soldado_comunicaciones.py DIR [--vista DIR2] [--sin-laminas]
   Escribe assets/soldado_com/soldado_com.{bin,json} (m_com de cerca, m_com3 de lejos), modelos/skin_com_{1,2,3}.jpg (tres caras) y modelos/{relieve,brillo}_com.jpg.
   Medidas: sacadas de la imagen en partes de la estatura. Unidades de la malla en reposo; por 0,93 son metros."""
import sys, os, json, struct, argparse, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); A = os.path.dirname(AQ); sys.path.insert(0, AQ + '/forja')
from malla import *
W = 2048; un = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); ida = lambda x, a, b, c, d: sm(a, b, x) * (1 - sm(c, d, x)); mez = lambda a, b, t: a + (b - a) * t
CX = -.0095   # el eje del cuerpo de base no está en cero
# ================================================================= la base
def carga(dir_):
    global Q, HUE, IH, NH, J, B0, SACO, PANT, BOTA, SACO_ALTO
    Q = json.load(open(dir_ + '/malla.json'))['s_Soldier14p']; HUE = Q['HUE']; IH = {k: i for i, k in enumerate(HUE)}; NH = len(HUE); J = Q['J']; r_ = lambda k, n: np.array(Q[k], float).reshape(-1, n); n0 = len(Q['position']) // 3
    S = np.zeros((n0, NH)); np.add.at(S, (np.arange(n0)[:, None].repeat(4, 1), r_('skinIndex', 4).astype(int)), r_('skinWeight', 4)); S /= S.sum(1, keepdims=True); U = r_('uv', 2); C = r_('color', 3)
    B0 = dict(P=r_('position', 3), U=np.c_[U[:, 0] % 1, (-U[:, 1]) % 1] * W, S=S, C=C, N=r_('normal', 3), F=np.array(Q['idx']).reshape(-1, 3)); x, y = B0['U'][B0['F']].mean(1).T; g = B0['P'][B0['F']].mean(1); ro = {k: B0[k] for k in 'PUSF'}; ro = lambda q: toma({k: B0[k] for k in 'PUSF'}, q)
    man = (y < 1000) & (x < 1010) & (y > 218); tor = (y > 1030) & (x < 985); solapa = tor & ((y > np.interp(x, [0, 250, 372, 386, 588, 602, 740, 985], [1922, 1968, 1968, 1905, 1905, 1968, 1968, 1922]))); suelta = np.ptp(B0['U'][B0['F']], axis=1).max(1) > 900; SACO = ro((man | tor) & ~solapa & ~suelta); BOTA = ro((y > 1030) & (y < 1384) & (x > 975)); PANT = ro((y >= 1384) & (x > 975))
def fina():   # cabeza, ojos, boca y manos del infante de cerca (arg_infante_1.glb), con sus normales y sus zonas
    b = open(A + '/modelos/arg_infante_1.glb', 'rb').read(); h = struct.unpack('<I', b[12:16])[0]; G = json.loads(b[20:20 + h]); o = 28 + h; T = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    def acc(i): a = G['accessors'][i]; v = G['bufferViews'][a['bufferView']]; n = K[a['type']]; return np.frombuffer(b, T[a['componentType']], a['count'] * n, o + v['byteOffset'] + a.get('byteOffset', 0)).reshape(-1, n)
    p = G['meshes'][0]['primitives']; a = p[0]['attributes']; P = acc(a['POSITION']).astype(float); S = np.zeros((len(P), NH)); np.add.at(S, (np.arange(len(P))[:, None].repeat(4, 1), acc(a['JOINTS_0']).astype(int)), acc(a['WEIGHTS_0']) / 255.); U = acc(a['TEXCOORD_0']).astype(float)
    return piel(dict(P=P, U=np.c_[U[:, 0] % 1, U[:, 1] % 1] * W, S=S, C=acc(a['_ZONA'])[:, :3].astype(float), N=acc(a['NORMAL']).astype(float), F=np.concatenate([acc(q['indices']).reshape(-1, 3) for q in p]).astype(int)))
def piel(M):   # cabeza, orejas, párpados, boca y manos; el cráneo de arriba queda adentro del casco y no se dibuja
    f = M['F']; x, y = M['U'][f].mean(1).T; g = M['P'][f].mean(1); boca = (M['C'][f][..., 1] > 0).any(1); mano = (y < 200) & (x < 1045) & (np.abs(g[:, 0]) > .3) & (g[:, 1] > .7); cab = (g[:, 1] > 1.55) & ((x > 1055) & (y < 530)) & (g[:, 1] < 1.868) & (np.abs(g[:, 0]) < .2)
    return toma(M, boca | mano | cab)
# ================================================================= rayos y punto más cercano sobre una malla
class Sup:
    def __init__(s, *L): M = junta([{k: m[k] for k in 'PSUF'} for m in L]); s.M = M; s.a = M['P'][M['F'][:, 0]]; s.b = M['P'][M['F'][:, 1]] - s.a; s.c = M['P'][M['F'][:, 2]] - s.a; s.n = un(np.cross(s.b, s.c)); s.N = normales(M['P'], M['F'], None)
    def rayo(s, o, d, maxi=9.):   # último cruce, en unidades desde o (nan si no toca)
        o = np.atleast_2d(np.asarray(o, float)); d = un(np.atleast_2d(np.asarray(d, float))); o, d = np.broadcast_arrays(o, d); R = np.full(len(o), np.nan)
        for i in range(len(o)):
            p = np.cross(d[i], s.c); D = (s.b * p).sum(1); D = np.where(abs(D) < 1e-12, 1e-12, D); t = o[i] - s.a; u = (t * p).sum(1) / D; q = np.cross(t, s.b); v = (q @ d[i]) / D; r = (s.c * q).sum(1) / D; ok = (u > -.002) & (v > -.002) & (u + v < 1.002) & (r > .002) & (r < maxi); R[i] = r[ok].max() if ok.any() else np.nan
        return R
    def cerca(s, X, n=None):   # punto, normal, pesos y lugar en la lámina del punto más cercano
        X = np.asarray(X, float); O, NN, SS, UU = np.zeros_like(X), np.zeros_like(X), np.zeros((len(X), NH)), np.zeros((len(X), 2)); a, b, c = s.a, s.b, s.c; bb, bc, cc = (b * b).sum(1), (b * c).sum(1), (c * c).sum(1); de = np.maximum(bb * cc - bc * bc, 1e-18); h = c - b; hh = np.maximum((h * h).sum(1), 1e-18)
        for i, x in enumerate(X):
            e = x - a; d1, d2 = (e * b).sum(1), (e * c).sum(1); u = (cc * d1 - bc * d2) / de; v = (bb * d2 - bc * d1) / de; ins = (u >= 0) & (v >= 0) & (u + v <= 1); t1 = np.clip(d1 / np.maximum(bb, 1e-18), 0, 1); t2 = np.clip(d2 / np.maximum(cc, 1e-18), 0, 1); t3 = np.clip(((e - b) * h).sum(1) / hh, 0, 1); z = np.zeros_like(u)
            K = [(np.where(ins, u, 9), np.where(ins, v, 9)), (t1, z), (z, t2), (1 - t3, t3)]; dd = np.stack([((e - b * p[:, None] - c * q[:, None]) ** 2).sum(1) for p, q in K], 1); dd[~ins, 0] = 1e9
            if n is not None: dd = dd + (s.n @ n[i] < .1)[:, None] * 1.
            k = np.unravel_index(dd.argmin(), dd.shape); p, q = K[k[1]][0][k[0]], K[k[1]][1][k[0]]; w = np.array([1 - p - q, p, q]); f = s.M['F'][k[0]]; O[i] = a[k[0]] + b[k[0]] * p + c[k[0]] * q; NN[i] = w @ s.N[k[0]]; SS[i] = w @ s.M['S'][f]; UU[i] = w @ s.M['U'][f]
        return O, un(NN), SS, UU
# ================================================================= hoja: dónde va cada pieza nueva (x, y, ancho, alto)
HO = dict(casco=(1014, 532, 640, 292), cuello=(1014, 830, 640, 98), forro=(1320, 934, 90, 96), hombrera=(1418, 934, 236, 96), estuche=(1014, 934, 296, 96), boton=(1662, 532, 72, 72), hebilla=(1740, 532, 72, 72), cordon=(1818, 532, 60, 60), correa=(1662, 610, 382, 34), barbijo=(1662, 648, 382, 22), polaina=(1662, 676, 382, 354), bota=(1002, 1042, 640, 336), suela=(1650, 1042, 200, 336))
def uv(r, a, b, m=2.): x, y, w, h = HO[r]; return np.stack(np.broadcast_arrays(x + m + np.asarray(a, float) * (w - 2 * m), y + m + np.asarray(b, float) * (h - 2 * m)), -1).reshape(-1, 2)
def rejilla(n, m): i, j = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); k = i + 1; return np.stack([np.stack([i * m + j, k * m + j, i * m + j + 1], 1), np.stack([i * m + j + 1, k * m + j, k * m + j + 1], 1)], 1).reshape(-1, 3)
def afuera(P, F, ref): N = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); return F if (N * (P[F].mean(1) - ref)).sum() > 0 else F[:, ::-1]
def mira(P, F, d): N = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); return F if (N * d).sum() > 0 else F[:, ::-1]
def solo(h, n): S = np.zeros((n, NH)); S[:, IH[h]] = 1; return S
def parte(P, U, F, S, filo=60, tela='', q=None): P = np.asarray(P, float); return dict(P=P, U=np.asarray(U, float), F=np.asarray(F), S=np.asarray(S, float), filo=filo, tela=tela, Q=P if q is None else np.asarray(q, float))
def ang(n): return np.arange(n + 1) / n * 2 * np.pi
def reparte(S, P, F, n):   # reparte los pesos entre vecinos: la tela suelta no quiebra donde quiebra la articulación
    w, G_, _ = vecinos(P, F); g = np.maximum(np.asarray(G_.sum(1)).ravel(), 1); T_ = np.zeros((w.max() + 1, NH)); T_[w] = S
    for _ in range(n): T_ = (T_ + G_ @ T_ / g[:, None]) / 2
    return T_[w] / T_[w].sum(1, keepdims=True)
def domo(p, n, r, s, alto=.0042, k=10, tela='boton', arr=(0, 1., .01)):   # botón o remache abombado
    n = un(np.asarray(n, float)); t = un(np.cross(arr, n)); b = np.cross(n, t); a = np.arange(k) / k * 2 * np.pi; R = [(-.0015, 1.), (alto * .45, 1.), (alto * .85, .72)]; P = np.concatenate([p + n * h + (np.cos(a)[:, None] * t + np.sin(a)[:, None] * b) * r * q for h, q in R] + [[p + n * alto]]); F = []
    for j in range(2): F += [q for i in range(k) for q in ((j * k + i, j * k + (i + 1) % k, (j + 1) * k + i), (j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i))]
    F += [(2 * k + i, 2 * k + (i + 1) % k, 3 * k) for i in range(k)]; F = afuera(P, np.array(F), p - n * .004); d = P - p; return parte(P, uv('boton', .5 + (d @ t) / r * .46, .5 - (d @ b) / r * .46), F, np.tile(s, (len(P), 1)), 75, tela)
def cinta(C, N, an, gr, U0, U1, r, S, tela, cierra=False, v0=0., v1=1.):   # tira de cuero con espesor a lo largo de C, con cara hacia N
    C = np.asarray(C, float); N = un(np.asarray(N, float)); T_ = np.roll(C, -1, 0) - np.roll(C, 1, 0)
    if not cierra: T_[0], T_[-1] = C[1] - C[0], C[-1] - C[-2]
    B = un(np.cross(N, un(T_))); a = np.broadcast_to(np.asarray(an, float), len(C))[:, None] / 2; SE = [(-1, -.35), (-1, .75), (-.86, 1), (.86, 1), (1, .75), (1, -.35)]; P = np.stack([C + B * a * x + N * gr * y for x, y in SE], 1); m = len(SE); n = len(C); P = P.reshape(-1, 3); F = rejilla(n, m); F = mira(P, F, np.repeat(N, m, 0)[F[:, 0]]); u = np.repeat(np.linspace(U0, U1, n), m); v = np.tile([v0, v0 + .03, mez(v0, v1, .08), mez(v0, v1, .92), v1 - .03, v1], n); return parte(P, uv(r, u, v), F, np.repeat(S, m, 0), 45, tela)
def tubo(C, r, k=5, cierra=False, arr=(0, 0, 1.)):
    C = np.asarray(C, float); n = len(C); T_ = np.roll(C, -1, 0) - np.roll(C, 1, 0)
    if not cierra: T_[0], T_[-1] = C[1] - C[0], C[-1] - C[-2]
    if cierra: C = np.r_[C, C[:1]]; T_ = np.r_[T_, T_[:1]]; n += 1
    T_ = un(T_); u = un(np.cross(T_, np.broadcast_to(np.array(arr, float), C.shape))); w = np.cross(T_, u); a = np.arange(k + 1) / k * 2 * np.pi; P = (C[:, None] + r * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * w[:, None])).reshape(-1, 3); F = rejilla(n, k + 1); return P, afuera(P, F, np.repeat(C, k + 1, 0)[F].mean(1))
def hebilla(p, n, t, an, al, s, clavo=True):   # marco de alambre: p centro, n hacia afuera, t a lo largo de la correa
    n = un(np.asarray(n, float)); t = un(t - n * (np.asarray(t) @ n)); b = np.cross(n, t); C = [p + t * x * al / 2 + b * y * an / 2 + n * .003 for x, y in ((-1, -.8), (-.8, -1), (.8, -1), (1, -.8), (1, .8), (.8, 1), (-.8, 1), (-1, .8))]; L = [tubo(C, .0013, 5, True, n)]
    if clavo: L.append(tubo([p - t * al / 2 + n * .004, p + t * al * .55 + n * .0045], .0010, 4, False, n))
    return [parte(P, uv('hebilla', np.linspace(.1, .9, len(P)), .5), F, np.tile(s, (len(P), 1)), 60, 'hebilla') for P, F in L]
# ================================================================= guerrera: la malla del infante, alisada y con el talle de la imagen
def guerrera(ce):
    M = SACO; br = lambda x: np.abs(x[:, 0] - CX) > .24
    M = subdivide(M, (lambda x: np.where(br(x), np.where(x[:, 1] < 1.32, .034, .046), .052)) if ce else (lambda x: np.where(br(x), .11, .105)), 80, curva=.9); borde = lambda P: (P[:, 1] < .86) & (np.abs(P[:, 0] - CX) < .26)
    M = suaviza(M, 5 if ce else 1, .5, fijo=(M['P'][:, 1] > 1.57) * (np.abs(M['P'][:, 0] - CX) < .12) * .6)
    P = M['P'].copy(); bz = sum(M['S'][:, IH[h + k]] for h in 'aeqrbmx' for k in 'RL'); q = (np.abs(P[:, 0] - CX) < .26) * (1 - sm(.25, .6, bz)); y = P[:, 1]; a = np.arctan2(P[:, 0] - CX, P[:, 2] + .01); r = un(np.c_[P[:, 0] - CX, P[:, 2] + .01])
    bajo = q * (1 - sm(1.02, 1.12, y)); hem = .846 - .010 * np.cos(a) * (np.cos(a) > 0); ruedo = .815; yn = np.where(y < 1.12, 1.12 - (1.12 - y) * (1.12 - hem) / (1.12 - ruedo), y); P[:, 1] = y + (yn - y) * np.where(np.abs(P[:, 0] - CX) < .26, 1 - sm(.25, .6, bz), 0); y = P[:, 1]
    sale = .010 * ida(y, 1.12, 1.24, 1.42, 1.54) + .004 * ida(y, 1.08, 1.14, 1.20, 1.28) + (.012 + .012 * np.clip(np.cos(a), 0, 1)) * (1 - sm(.86, 1.08, y)) + .004 * bajo * (np.sin(a * 5 + 1.1) + .7 * np.sin(a * 9 + 2)) * (1 - sm(.86, 1.04, y)) + (.0022 * np.sin(y * 95 + 2.4 * np.sin(a * 2 + 1)) * ida(y, 1.12, 1.17, 1.24, 1.32) * (.4 + .6 * np.abs(np.sin(a))) if ce else 0); P[:, [0, 2]] += r * (sale * q)[:, None]
    for k, sg in (('R', -1), ('L', 1)):   # manga recta y ancha: se abre hacia el puño, con pliegues en el codo
        c, m = np.array(J['co' + k]), np.array(J['mu' + k]); d = un(m - c); u = (P - c) @ d; isla = ((M['U'][:, 1] < 1000) & (P[:, 0] * sg > .1)); la = np.linalg.norm(m - c); w_ = np.linspace(-.05, u[isla].max(), 9); C = np.array([(lambda z: (z.min(0) + z.max(0)) / 2)(P[isla][np.abs(u[isla] - t) < .03]) for t in w_]); C -= ((C - c) @ d - w_)[:, None] * d; o = np.stack([np.interp(u, w_, C[:, i]) for i in range(3)], 1) + d * (u - np.clip(u, w_[0], w_[-1]))[:, None]; v = P - o; R_ = np.linalg.norm(v, axis=1); b_ = np.arctan2(v @ np.cross(d, [0, 0, 1.]), v[:, 2]); x = sm(-.02, .10, u); pli = .0032 * np.sin(u * 105 + 2.2 * np.sin(b_ + sg)) * ida(u, -.10, -.03, .05, .14) if ce else 0
        P = np.where((isla & (u > -.05))[:, None], o + un(v) * np.maximum(R_ * (1 + .10 * x), .047 * x)[:, None] + un(v) * np.broadcast_to(pli, len(u))[:, None], P); FIN['L' if sg > 0 else 'R'] = (o, d)
    M = dict(M); M['P'] = P; S = M['S']; S2 = reparte(S, P, M['F'], 14 if ce else 3); f = (1 - sm(.95, 1.10, y)) * (np.abs(P[:, 0] - CX) < .27) * (M['U'][:, 1] > 1030); M['S'] = S + (S2 - S) * f[:, None]
    # el faldón va con el pantalón que tiene debajo: con los huesos del faldón solo, el muslo lo atravesaba al agacharse y al correr
    from scipy.spatial import cKDTree
    pa = pantalon(ce); d, i = cKDTree(pa['P']).query(P, k=6 if ce else 3); w = 1 / (d + .004); w /= w.sum(1, keepdims=True); S3 = reparte((pa['S'][i] * w[..., None]).sum(1), P, M['F'], 6 if ce else 1); f = (1 - sm(.94, 1.06, y)) * (np.abs(P[:, 0] - CX) < .27) * (M['U'][:, 1] > 1030); M['S'] = M['S'] + (S3 - M['S']) * f[:, None]
    if ce: M = grosor(M, .0045, .016, filtro=lambda x: (x[:, 1] < 1.0))
    return parte(M['P'], M['U'], M['F'], M['S'], 65, 'guerrera')
FIN = {}
def bocamanga(gu, ce):   # fondo oscuro de la manga: tapa el hueco entre el puño y el guante
    L = []; n = 16 if ce else 7; a = ang(n)
    for k, sg in (('R', -1), ('L', 1)):
        d = FIN[k][1]; P = gu['P'][(gu['P'][:, 0] * sg > .3) & (gu['U'][:, 1] < 1000)]; u = P @ d; q = P[u > u.max() - .012]; c = (q.min(0) + q.max(0)) / 2; c = c + d * (u.max() - c @ d); e1 = un(np.cross(d, [0, 0, 1.])); e2 = np.cross(d, e1); r1, r2 = np.abs((q - c) @ e1).max() * .93, np.abs((q - c) @ e2).max() * .93
        X = np.array([c + d * z + np.cos(a)[:, None] * e1 * (r1 * f) + np.sin(a)[:, None] * e2 * (r2 * f) for z, f in ((-.008, 1.), (-.020, .72), (-.034, .40))]).transpose(1, 0, 2); X[n] = X[0]; X = X.reshape(-1, 3); F = mira(X, rejilla(n + 1, 3), d); S = Sup(gu).cerca(X)[2]; L.append(parte(X, uv('forro', .5, .5).repeat(len(X), 0), F, S, 80, 'forro'))
    return L
class Frente:   # lugar sobre la guerrera a partir de lo que se ve de frente: x (o ángulo) y altura
    def __init__(s, gu): f = (gu['U'][gu['F']].mean(1)[:, 1] > 1030); s.sup = Sup(toma({k: gu[k] for k in 'PSUF'}, f)); s.t = {}
    def en(s, a, y, sale=0.): a, y = np.broadcast_arrays(np.asarray(a, float), np.asarray(y, float)); o = np.stack([np.full(a.shape, CX), y, np.full(a.shape, -.01)], -1); d = np.stack([np.sin(a), np.zeros(a.shape), np.cos(a)], -1); r = s.sup.rayo(o.reshape(-1, 3), d.reshape(-1, 3), .4).reshape(a.shape); return o + d * (r + sale)[..., None], d
    def x(s, x, y):   # ángulo desde el que se ve la abscisa x a la altura y
        x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); O = np.zeros(x.shape); A_ = np.linspace(-1.45, 1.45, 41)
        for i in np.ndindex(x.shape):
            k = round(float(y[i]), 3)
            if k not in s.t: s.t[k] = s.en(A_, np.full(41, k))[0][:, 0] - CX
            t = s.t[k]; b_ = np.isfinite(t); O[i] = np.interp(x[i], np.maximum.accumulate(t[b_]), A_[b_])
        return O
# bolsillos: sg lado, arriba, boca de la tapa, punta, fondo; lados en x (pecho) o en ángulo (faldón)
PEC = dict(x0=.054, x1=.166, y0=1.462, yb=1.424, yp=1.400, y1=1.296); FAL = dict(a0=.60, a1=1.52, a0b=.66, a1b=1.56, y0=1.118, yb=1.066, yp=1.046, y1=.902)
BOT_Y = [1.553, 1.475, 1.392, 1.306, 1.221, 1.134]
def bordeTapa(t, yb, yp): return yb + np.where(np.abs(t - .5) < .28, (yp - yb) * np.clip(1 - np.abs(t - .5) / .28, 0, 1) ** 1.15, 0)
def escondeCuello(gu, cu):   # la guerrera pasa por debajo del cuello sin asomar
    s = Sup(*[toma({k: m[k] for k in 'PSUF'}, (m['Q'][m['F']][..., 1].min(1) > .30) & (m['Q'][m['F']][..., 1].max(1) < .985)) for m in cu]); P = gu['P'] = gu['P'].copy()
    for _ in range(4): k = np.where((np.abs(P[:, 0] - CX) < .13) & (P[:, 1] > 1.52))[0]; q, n, _, _ = s.cerca(P[k]); e = P[k] - q; d = (e * n).sum(1); lat = np.linalg.norm(e - n * d[:, None], axis=1); m = (d > -.0045) & (d < .05) & (lat < np.where(np.abs(P[k, 0] - CX) > .026, .020, .004)); P[k[m]] -= n[m] * (d[m] + .0045)[:, None]
    gu['Q'] = P
def bolsillos(fr):
    L = []
    def placa(X, Y, alto, borde, pecho):   # X, Y: rejillas (nu x nv)
        nu, nv = X.shape; a = fr.x(X, Y) if pecho else X; i = np.minimum(np.arange(nu), nu - 1 - np.arange(nu))[:, None]; j = np.minimum(np.arange(nv), nv - 1 - np.arange(nv))[None]; e = np.minimum(i, j); h = np.where(e == 0, -.0025, np.where(e == 1, alto * .86, alto)); P, D = fr.en(a, Y); O_, N_, S, U = fr.sup.cerca(P.reshape(-1, 3)); P = O_ + N_ * h.reshape(-1, 1); F = mira(P, rejilla(nu, nv), D.reshape(-1, 3)[0]); L.append(parte(P, U, F, S, 50, 'bolsillo'))
    e = .0016
    for sg in (-1, 1):
        for D, pe in ((PEC, 1), (FAL, 0)):
            x0, x1 = (D['x0'], D['x1']) if pe else (D['a0'], D['a1']); x0b, x1b = (x0, x1) if pe else (D['a0b'], D['a1b']); f = e if pe else e / .17
            t = np.r_[0, f / (x1 - x0), np.linspace(.1, .9, 7), 1 - f / (x1 - x0), 1]; v = np.r_[0, e / (D['y0'] - D['y1']), np.linspace(.12, .88, 6), 1 - e / (D['y0'] - D['y1']), 1]; T_, V = np.meshgrid(t, v, indexing='ij'); placa(sg * (mez(x0, x0b, V) + T_ * mez(x1 - x0, x1b - x0b, V)), mez(D['y0'] - .008, D['y1'], V), .0040, e, pe)
            m = .004 if pe else .02; t = np.r_[0, f / (x1 - x0), np.linspace(.08, .92, 13), 1 - f / (x1 - x0), 1]; yb = bordeTapa(t, D['yb'], D['yp']); v = np.r_[0, .03, .35, .7, .965, 1]; T_, V = np.meshgrid(t, v, indexing='ij'); placa(sg * (x0 - m + T_ * (x1 - x0 + 2 * m)), mez(D['y0'], yb[:, None], V), .0085, e, pe)
            c = (x0 + x1) / 2 * sg; y = D['yp'] + .018; a = fr.x(c, y) if pe else np.array(c); P, d = fr.en(a, np.array(y)); O_, N_, S, _ = fr.sup.cerca(P[None]); L.append(domo(O_[0] + N_[0] * .0078, N_[0], .0072, S[0], .0036))
    return L
def botones(fr):
    L = []
    for y in BOT_Y: P, d = fr.en(np.array(.0), np.array(y)); O_, N_, S, _ = fr.sup.cerca(P[None]); L.append(domo(O_[0], un(N_[0] * (.15, 1, 1)), .0100, S[0], .0058, 12))
    return L
# ================================================================= cuello volcado
def cuello(ce, fr):
    n = 23 if ce else 8; s = np.linspace(0, 1, n); CO = [0, .16, .34, .62, .82, 1.]; ci = lambda V: np.stack([np.interp(s, CO, np.array(V)[:, i]) for i in range(3)], 1); al = lambda X, k: [X := np.r_[X[:1], (X[:-2] + 2 * X[1:-1] + X[2:]) / 4, (X[-1:] + X[-2:-1] * (0, 1, 1)) / 2 * (0, 1, 1)] for _ in range(k)][-1]
    do = al(ci([(.004, 1.600, .083), (.038, 1.617, .070), (.069, 1.640, .034), (.074, 1.664, -.040), (.052, 1.674, -.092), (0, 1.677, -.106)]), 12 if ce else 1)   # doblez de arriba
    af = al(ci([(.036, 1.540, .10), (.070, 1.562, .075), (.110, 1.583, .02), (.102, 1.606, -.055), (.064, 1.617, -.112), (0, 1.612, -.140)]), 10 if ce else 1); ba = do + np.c_[-do[:, 0] * .02, np.interp(s, [0, 1], [-.030, -.052]), np.interp(s, [0, .3, 1], [-.006, 0, .004])]
    af[0] = (.036, 1.540, .10); L = []
    for sg in (1, -1):
        e = np.array([sg, 1, 1]); D, AF, BA = do * e + (CX, 0, 0), af * e + (CX, 0, 0), ba * e + (CX, 0, 0); O_, N_, Sb, _ = fr.sup.cerca(AF); AF = O_ + N_ * (.0060 if ce else .009); Dn = un(np.c_[(D - (CX, 0, -.012))[:, 0], np.zeros(n), (D - (CX, 0, -.012))[:, 2]])
        T_ = [(-1, 0), (-.5, 0), (-.08, .001), (0, .0035), (.08, .0075), (.3, .0075), (.55, .0065), (.8, .004), (.97, .0012), (1., 0), (1.0, -.0045), (.75, -.004)] if ce else [(-1, 0), (0, .004), (.5, .010), (1, 0)]; P = []
        for t, h in T_:
            X = D + (BA - D) * -t if t < 0 else D + (AF - D) * t
            if .5 < t < 1: q, nq, _, _ = fr.sup.cerca(X); f = np.clip(.007 * t - ((X - q) * nq).sum(1), 0, .006); f = np.convolve(np.pad(f, 2, mode='edge'), [.1, .25, .3, .25, .1], 'valid'); X = X + nq * f[:, None]
            P.append(X + (Dn * h if t < .9 else N_ * h))
        P = np.array(P).transpose(1, 0, 2); m = len(T_); P = P.reshape(-1, 3); F = rejilla(n, m); k = 2 * (m // 2 + (n // 2) * (m - 1)); F = F if np.cross(P[F[k, 1]] - P[F[k, 0]], P[F[k, 2]] - P[F[k, 0]]) @ Dn[n // 2] > 0 else F[:, ::-1]
        tv = np.tile(np.clip([(t + .5) / 1.5 for t, _ in T_], .02, .98), n); u = np.repeat(s, m); S = np.zeros((len(P), NH)); hh = sm(1.60, 1.655, P[:, 1]) * .35; S[:, IH['cu']] = hh; S[:, IH['ch']] = 1 - hh; w = np.repeat(1 - sm(.0, .8, np.abs(1 - 0)), 1); Sb_ = np.repeat(Sb, m, 0); k_ = np.tile(np.clip([t for t, _ in T_], 0, 1), n)[:, None] * .85; S = S * (1 - k_) + Sb_ * k_
        L.append(parte(P, uv('cuello', u, tv), F, S, 60, 'cuello', np.c_[u, tv, P[:, 1]]))
    return L
def cogote(M):   # piel del borde de la cabeza hacia adentro de la guerrera: sin esto se ve hueco por la abertura del cuello
    w = une(M['P']); f = w[M['F']]; e = np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), 1); q, k = np.unique(e, axis=0, return_counts=True); ix = {}; [ix.setdefault(v, i) for i, v in enumerate(w)]; b = np.array([ix[v] for v in np.unique(q[k == 1])]); p = M['P'][b]; b = b[(p[:, 1] < 1.66) & (p[:, 2] < .045) & (np.abs(p[:, 0]) < .12)]; p = M['P'][b]; o = np.argsort(np.arctan2(p[:, 0] - CX, p[:, 2] + .03)); b = np.r_[b[o], b[o[:1]]]; p = M['P'][b]; g = np.array([CX, 0, -.03]); r = (p - g) * (1, 0, 1); ad = np.clip(un(r)[:, 2], 0, 1)[:, None]
    X = np.stack([p + (0, .004, 0) - un(r) * .001, g + r * 1.02 + un(r) * .012 * ad + np.c_[0 * p[:, 0], mez(p[:, 1], 1.565, .5), 0 * p[:, 0]], g + r * 1.04 + un(r) * .030 * ad + (0, 1.545, 0)], 1); n = len(b); U = np.stack([M['U'][b], M['U'][b] + (0, 3), M['U'][b] + (0, 6)], 1); U[..., 1] = np.maximum(U[..., 1], 14); S = np.zeros((n, 3, NH)); S[:, 0] = M['S'][b]; S[:, 1, IH['cu']] = .7; S[:, 1, IH['ch']] = .3; S[:, 2, IH['ch']] = 1; X = X.reshape(-1, 3); F = mira(X, rejilla(n, 3), 0) if 0 else rejilla(n, 3); F = afuera(X, F, np.array([CX, 1.6, -.03])); return [parte(X, U.reshape(-1, 2), F, S.reshape(-1, NH), None, 'piel')]
# ================================================================= hombreras azules
def hombreras(ce, gu):
    s = Sup(gu); L = []; nu, nv = (13, 7) if ce else (6, 3)
    for sg in (-1, 1):
        o = np.array([CX + sg * .098, 1.3, -.030]); f = np.array([CX + sg * .216, 1.3, -.026]); t = np.linspace(0, 1, nu); v = np.linspace(-1, 1, nv); d = un(f - o); la = np.array([0, 0, 1.]); P, U = [], []; bo = 1 - t; an = np.where(t < .16, .021 * np.sqrt(np.clip(1 - ((.16 - t) / .16) ** 2, .05, 1)), mez(.021, .026, t))
        X = o + (f - o) * t[:, None, None] + la * an[:, None, None] * v[None, :, None]; r = s.rayo(X.reshape(-1, 3), np.array([0, 1., 0]), .5).reshape(nu, nv); r = np.where(np.isfinite(r), r, np.nanmedian(r)); 
        for _ in range(4): q = np.pad(r, 1, mode='edge'); r = np.maximum(r, (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:] + 2 * r) / 6)
        e = np.minimum(np.minimum(np.arange(nu), nu - 1 - np.arange(nu))[:, None], np.minimum(np.arange(nv), nv - 1 - np.arange(nv))[None]); h = np.where(e == 0, .0005, .0065) if ce else np.full((nu, nv), .007); X[..., 1] += r + h
        if ce:   # canto: un reborde que baja a la tela
            X[0] -= d * .0015; X[-1] += d * .0015; X[:, 0, 2] -= .0015; X[:, -1, 2] += .0015
        P = X.reshape(-1, 3); F = mira(P, rejilla(nu, nv), np.array([0, 1., 0])); S = s.cerca(P)[2]; S = reparte(S, P, F, 2); L.append(parte(P, uv('hombrera', np.repeat(t, nv), np.tile((v + 1) / 2, nu)), F, S, 50, 'hombrera'))
        if ce: i = 2 * nv + nv // 2; N = np.cross(P[i + nv] - P[i], P[i + 1] - P[i]); N = un(N) * np.sign(N[1]); L.append(domo(P[i] + N * .0002, N, .0078, S[i], .0042, arr=(0, 0, 1.)))
    return L
# ================================================================= breeches: anchos en el muslo, recogidos bajo la rodilla
def ejePierna(sg): k = 'RL'[sg > 0]; h, r, t = J['HP' + k], J['RO' + k], J['TO' + k]; return lambda y: (np.interp(y, [t[1], r[1], h[1]], [t[0], r[0], h[0]]), np.interp(y, [.1, .25, .40, .535, .75, .975], [-.066, -.076, -.060, -.022, -.012, -.010]))
def pantalon(ce):
    M = subdivide(PANT, (lambda x: np.where(x[:, 1] < .485, .022, np.where(x[:, 1] < .72, .044, .066))) if ce else .13, 80, curva=.9); M = suaviza(M, 10 if ce else 1, .5, fijo=sm(.70, .86, M['P'][:, 1]) * .9); P = M['P']; P[:, 1] += .150 * np.clip(1 - np.abs(P[:, 0] - CX) / .085, 0, 1) ** .6 * sm(.46, .60, P[:, 1]) * (1 - sm(.66, .98, P[:, 1])); y = P[:, 1]   # el tiro sube: la base lo trae muy bajo
    for sg in (-1, 1):
        q = P[:, 0] * sg > .0; cx, cz = ejePierna(sg)(y); fu = np.interp(y, [.40, .47, .56, .68, .78, .90], [0, .003, .010, .020, .012, 0]) * sg; cx = cx + fu; r = np.c_[P[:, 0] - cx, P[:, 2] - cz]; R_ = np.linalg.norm(r, axis=1); a = np.arctan2(r[:, 0] * sg, r[:, 1])   # a = +90° es el lado de afuera
        rx = np.interp(y, [.39, .428, .442, .50, .56, .62, .69, .77, .86], [.056, .064, .083, .091, .092, .099, .108, .104, .095]); rz = np.interp(y, [.39, .428, .442, .50, .56, .62, .69, .77, .86], [.064, .070, .091, .099, .100, .104, .110, .112, .110]); ob = 1 / np.sqrt((np.sin(a) / rx) ** 2 + (np.cos(a) / rz) ** 2); k = 1 - sm(.74, .88, y); f = R_ + (ob - R_) * k
        if ce: f = f + (.0065 * np.sin(y * 88 + 2.4 * np.sin(a * 1.5 + .6) + sg) * ida(y, .44, .47, .54, .62) + .0035 * np.sin(y * 45 + a * 2) * ida(y, .52, .58, .66, .76) + .003 * np.sin(a * 7 + y * 9) * ida(y, .42, .45, .52, .66)) * k
        X = np.c_[cx + np.sin(np.arctan2(r[:, 0], r[:, 1])) * f, y - .010 * np.cos(a * 2 + 1) * ida(y, .42, .45, .47, .52), cz + np.cos(a) * f]; X[:, 0] = np.where(X[:, 0] * sg < .006, .006 * sg, X[:, 0]); P = np.where((q & (y < .90))[:, None], X, P)
    M = dict(M); M['P'] = P; g = P[M['F']]; M['F'] = M['F'][(g[..., 1].max(1) < 1.0) & (g[..., 1].min(1) > .375)]; S = M['S']; k = (1 - sm(.05, .13, np.abs(P[:, 0] - CX))) * sm(.58, .70, P[:, 1]); M['S'] = S + (reparte(S, P, M['F'], 24 if ce else 4) - S) * k[:, None]; return parte(M['P'], M['U'], M['F'], M['S'], 70, 'pantalon')
# ================================================================= polainas de cuero con correas en espiral
PO = [(.452, .0705, .079, .000), (.449, .0740, .083, 0), (.438, .0735, .0825, 0), (.405, .0725, .0825, -.003), (.360, .0705, .0815, -.005), (.310, .0665, .0770, -.005), (.262, .0610, .0700, -.003), (.222, .0570, .0650, .001), (.192, .0580, .0670, .004), (.170, .0610, .0720, .006), (.166, .0580, .0690, .006), (.190, .0520, .0600, .004)]
def radioPol(a, y): Y_ = [q[0] for q in PO[1:10]][::-1]; g = lambda i: np.interp(y, Y_, [q[i] for q in PO[1:10]][::-1]); rx, rz = g(1), g(2); ar = 0 * a * y; return rx + ar, rz + ar, g(3)
def enPol(sg, a, y, sale=0.):   # a: 0 adelante, +90° afuera
    cx, cz = ejePierna(sg)(y); rx, rz, dz = radioPol(a, y); n = un(np.stack(np.broadcast_arrays(np.sin(a) * sg / rx, 0 * y, np.cos(a) / rz), -1)); return np.stack(np.broadcast_arrays(cx + np.sin(a) * sg * rx, y, cz + dz + np.cos(a) * rz), -1) + n * np.asarray(sale)[..., None], n
def pesoPol(sg, y): S = np.zeros((len(y), NH)); z = 'RL'[sg > 0] and ('2' if sg > 0 else '1'); pie = .30 * (1 - sm(.165, .215, y)); S[:, IH['p' + z]] = pie; S[:, IH['k' + z]] = 1 - pie; return S
def polainas(ce):
    L = []; FI = PO if ce else [PO[i] for i in (1, 4, 6, 8, 9)]; n = 28 if ce else 9; a = ang(n) - np.pi; m = len(FI); g = np.radians
    for sg in (-1, 1):
        P = []
        for i, (y, rx, rz, dz) in enumerate(FI):
            cx, cz = ejePierna(sg)(y); ar = 0; yy = y + .006 * np.cos(a) * (y > .4) - .004 * np.cos(a) * (y < .2); P.append(np.c_[cx + np.sin(a) * sg * (rx + ar), yy, cz + dz + np.cos(a) * (rz + ar)])
        P = np.array(P).transpose(1, 0, 2); P[n] = P[0]; P = P.reshape(-1, 3); F = rejilla(n + 1, m); cx, cz = ejePierna(sg)(P[:, 1]); F = F if (lambda f: np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]) @ (P[f].mean(0) - np.array([cx[f[0]], P[f].mean(0)[1], cz[f[0]]])))(F[2 * 3]) > 0 else F[:, ::-1]
        u = np.repeat(a / (2 * np.pi) + .5, m); v = np.interp(P[:, 1], [.166, .452], [.985, .015]); L.append(parte(P, uv('polaina', u, v), F, pesoPol(sg, P[:, 1]), 55, 'polaina', np.c_[(u - .5) * 2 * np.pi, P[:, 1], 0 * u]))
        if not ce: continue
        def correa(A_, Y_, an=.0135, sal=.0018, u0=0., u1=1.):
            a_, y_ = np.array(A_, float), np.array(Y_, float); C, N = enPol(sg, a_, y_, np.full(len(a_), sal)); L.append(cinta(C, N, an, .0030, u0, u1, 'correa', pesoPol(sg, y_), 'correa')); return C, N, y_
        def heb(ad, y, an=.0135): p, nn = enPol(sg, np.array([ad]), np.array([y]), np.array([.0040])); q, _ = enPol(sg, np.array([ad + .1]), np.array([y]), np.array([.004])); L.extend(hebilla(p[0], nn[0], q[0] - p[0], an + .010, .019, pesoPol(sg, np.array([y]))[0]))
        lin = lambda a0, a1, y0, y1, k: (np.linspace(g(a0), g(a1), k), np.linspace(y0, y1, k))
        correa(*lin(-60, 118, .424, .424, 14), u1=.5); heb(g(92), .424); correa(*lin(28, 60, .4235, .4235, 4), .016, .0040, .9, 1.)
        correa(np.radians(np.linspace(172, -262, 44)), np.interp(np.linspace(172, -262, 44), [-262, -80, 95, 172], [.222, .266, .358, .418])); heb(g(97), .224); correa(*lin(98, 38, .2225, .2215, 6), .0135, .0036, .8, 1.)
    return L
# ================================================================= botines
def ejePie(sg): q = BOTA['P'][(BOTA['P'][:, 0] * sg > 0) & (BOTA['P'][:, 1] < .05)][:, [0, 2]]; c = (q.min(0) + q.max(0)) / 2; e = np.linalg.svd(q - q.mean(0))[2][0]; e = e * np.sign(e[1]); return c, e
NIV = [(.022, -.146, .143, .0500), (.030, -.149, .150, .0525), (.044, -.150, .154, .0535), (.058, -.150, .151, .0520), (.070, -.149, .141, .0500), (.080, -.147, .124, .0480), (.090, -.145, .102, .0465), (.101, -.143, .078, .0455), (.114, -.141, .056, .0450), (.130, -.136, .034, .0450), (.150, -.130, .012, .0445), (.172, -.124, -.004, .0450), (.205, -.120, -.006, .0450)]   # alto, talón, punta y medio ancho de cada aro del botín
def botines(ce):
    L = []; NI = NIV if ce else [NIV[i] for i in (0, 2, 5, 8, 11)]; n = 36 if ce else 12; a = ang(n) - np.pi; X, Z = np.sin(a), np.cos(a)
    for sg in (-1, 1):
        c, e = ejePie(sg); lat = np.array([e[1], -e[0]]) * sg; base = Sup(toma({k: BOTA[k] for k in 'PSUF'}, BOTA['P'][BOTA['F']][..., 0].mean(1) * sg > 0)); mundo = lambda x, y, z: np.stack(np.broadcast_arrays(c[0] + x * lat[0] + z * e[0], y, c[1] + x * lat[1] + z * e[1]), -1); P, Qq, V = [], [], []; l = 0; ant = None
        def aro(y, zb, zf, w, d=0.):   # contorno del pie: talón angosto, puntera ancha y algo volcada hacia adentro
            zc, h = (zb + zf) / 2, (zf - zb) / 2 + d; p = sm(.10, .02, y) if 0 else 1 - sm(.06, .13, y); ex = 2 / mez(2.0, 2.5, p); xx, zz = np.sign(X) * np.abs(X) ** ex, np.sign(Z) * np.abs(Z) ** ex; t = zz * p; an = (w + d) * (1 + .06 * t - .24 * np.clip(-t, 0, 1) ** 1.5 * 1 - .10 * np.exp(-((t + .25) / .3) ** 2) * p); cen = -.007 * p * sm(0, 1, zz); return np.stack([xx * an + cen, np.full(n + 1, y), zc + zz * h], 1)
        for y, zb, zf, w in NI: q = aro(y, zb, zf, w); cx, cz = ejePierna(sg)(y); o = np.array([cx, cz]) - c; t = sm(.10, .165, y); m_ = np.array([0, q[:, 2].min() / 2 + q[:, 2].max() / 2]); q[:, 0] += (o @ lat) * t; q[:, 2] += (o @ e + .004 - m_[1]) * t; l += 0 if ant is None else np.linalg.norm(q - ant, axis=1).mean(); ant = q; Qq.append(q); V.append(l)
        Qq = np.array(Qq).transpose(1, 0, 2); Qq[n] = Qq[0]; m = len(NI); Qq = Qq.reshape(-1, 3); P = mundo(Qq[:, 0], Qq[:, 1], Qq[:, 2]); F = rejilla(n + 1, m); F = afuera(P, F, mundo(0, .07, 0.)); S = base.cerca(P)[2]; S = reparte(S, P, F, 2); u = np.repeat(a / (2 * np.pi) + .5, m); L.append(parte(P, uv('bota', u, np.tile(1 - np.array(V) / V[-1], n + 1)), F, S, 60, 'bota', Qq)); s = Sup(L[-1])
        # suela: canto y piso, con el taco marcado
        y, zb, zf, w = NIV[1]; an_ = [aro(.0, zb, zf, w, d) + (0, yy, 0) for d, yy in (((-.004, .0), (.0005, .0008), (.0022, .012), (.0022, .021), (-.0050, .0245)) if ce else ((0, 0), (0, .023)))]; R_ = np.array(an_).transpose(1, 0, 2); R_[n] = R_[0]; k = len(an_); R_ = R_.reshape(-1, 3); PP = mundo(R_[:, 0], R_[:, 1], R_[:, 2]); F = afuera(PP, rejilla(n + 1, k), mundo(0, .012, 0.)); L.append(parte(PP, uv('suela', np.repeat(a / (2 * np.pi) + .5, k), np.tile(np.linspace(.02, .16, k), n + 1)), F, base.cerca(PP)[2], 45, 'suela'))
        o = np.r_[R_[::k][:n], [[0, 0, 0]]]; PP = mundo(o[:, 0], o[:, 1], o[:, 2]); F = mira(PP, np.array([(i, (i + 1) % n, n) for i in range(n)]), np.array([0, -1., 0])); L.append(parte(PP, uv('suela', .5 + o[:, 0] / .13, .6 - o[:, 2] / .42), F, base.cerca(PP)[2], 45, 'suela'))
        if not ce: continue
        # correa del empeine con hebilla afuera, y cordones
        a_ = ang(26); C, N = [], []; ox, oz_ = ejePierna(sg)(.14)
        for q_ in a_: d = np.array([np.sin(q_) * sg, 0, np.cos(q_)]); o_ = np.array([ox, mez(.122, .150, .5 + .5 * np.cos(q_)), oz_ + .004]); r = s.rayo(o_[None], d[None], .2)[0]; C.append(o_ + d * ((r if np.isfinite(r) else .05) + .0015)); N.append(d)
        C = np.array(C); N = np.array(N); C[-1] = C[0]; C[:-1] = (np.roll(C[:-1], 1, 0) + 2 * C[:-1] + np.roll(C[:-1], -1, 0)) / 4; C[-1] = C[0]; S_ = s.cerca(C)[2]; L.append(cinta(C, N + (0, .25, 0), .0150, .0030, 0, 1, 'correa', S_, 'correa')); i = 26 * 58 // 360; L += hebilla(C[i] + N[i] * .003, N[i], C[i + 1] - C[i], .025, .022, S_[i])
        pt = lambda x, z: (lambda o: o + np.array([0, s.rayo(o[None], np.array([[0, 1., 0]]), .3)[0] + .0012, 0]))(mundo(x, .03, z))
        for z0 in (.050, .064, .078):
            for x0 in (-1, 1): C = np.array([pt(x0 * mez(.016, -.016, t), z0 + .012 * t) + (0, .0014 * np.sin(np.pi * t) * (x0 > 0), 0) for t in np.linspace(0, 1, 6)]); X_, FF = tubo(C, .0014, 4, False, (0, 1., 0)); L.append(parte(X_, uv('cordon', np.linspace(.1, .9, len(X_)), .5), FF, s.cerca(X_)[2], 80, 'cordon'))
    return L
# ================================================================= casco de acero con ala y barbijo
HX, HZ, HT = CX, .004, 1.934
def casco(ce, cab):
    n = 60 if ce else 18; a = ang(n) - np.pi; g = np.degrees(np.abs(a)); s, c = np.sin(a), np.cos(a); ex = 2 / 2.08; X, Z = np.sign(s) * np.abs(s) ** ex, np.sign(c) * np.abs(c) ** ex; rx, rz = .1115, .1375; lado = sm(12, 80, g); atras = sm(96, 165, g); yr = 1.7915 - .0735 * lado - .004 * atras; yw = np.full(n + 1, 1.812); fx = rx + .0045 + .0320 * lado; fz = rz + .0045 + .012 * lado + .018 * atras; L = []
    PH = np.radians([2, 16, 30, 44, 57, 69, 80, 90]) if ce else np.radians([3, 32, 62, 90]); FI = [np.c_[HX + X * rx * np.sin(f) ** .94, yw + (HT - yw) * np.cos(f) ** 1.02, HZ + Z * rz * np.sin(f) ** .94] for f in PH]; TT = np.linspace(0, 1, 7)[1:] if ce else [.55, 1.]
    al = lambda t, d=0.: np.c_[HX + X * (rx + (fx - rx) * t ** 1.75 + .0015 * t + d), yw + (yr - yw) * t, HZ + Z * (rz + (fz - rz) * t ** 1.75 + .0015 * t + d)]
    FI += [al(t) for t in TT]; me = len(FI)
    if ce: FI += [al(1, .0016) - (0, .0018, 0), al(1, -.0005) - (0, .0030, 0), al(1, -.0030) - (0, .0012, 0)]
    P = np.array(FI).transpose(1, 0, 2); P[n] = P[0]; m = len(FI); P = P.reshape(-1, 3); F = rejilla(n + 1, m); F = afuera(P[:], F[(F % m < me).all(1)], np.array([HX, 1.80, HZ])) if 0 else F; k = 2 * 3; F = F if np.cross(P[F[k, 1]] - P[F[k, 0]], P[F[k, 2]] - P[F[k, 0]])[1] > 0 else F[:, ::-1]
    v = np.r_[np.linspace(.01, .60, len(PH)), .60 + np.asarray(TT) * .37, [.98, .985, .99][:m - me]]; U = uv('casco', np.repeat(a / (2 * np.pi) + .5, m), np.tile(v, n + 1)); L.append(parte(P, U, F, solo('hd', len(P)), 48, 'casco'))
    # adentro: forro oscuro, para que desde abajo no se vea hueco
    FT = ([al(1, -.0030) - (0, .0012, 0), al(.6, -.0045), al(.15, -.005), np.c_[HX + X * .099, np.full(n + 1, 1.842), HZ + Z * .124]] if ce else [al(1), np.c_[HX + X * .098, np.full(n + 1, 1.83), HZ + Z * .122]]); P2 = np.array(FT).transpose(1, 0, 2); P2[n] = P2[0]; m2 = len(FT); P2 = P2.reshape(-1, 3); F2 = rejilla(n + 1, m2); k = 2 * 2; N = np.cross(P2[F2[0, 1]] - P2[F2[0, 0]], P2[F2[0, 2]] - P2[F2[0, 0]]); F2 = mira(P2, F2, (np.array([HX, 1.80, HZ]) - P2[F2].mean(1)) * (1, 0, 1) - (0, .2, 0)); L.append(parte(P2, uv('forro', np.repeat(a / (2 * np.pi) + .5, m2), np.tile(np.linspace(0, 1, m2), n + 1)), F2, solo('hd', len(P2)), 80, 'forro'))
    s_ = Sup(L[0])
    if ce:
        for gr in (36, -36, 118, -118, 180): d = un(np.array([np.sin(np.radians(gr)), .0, np.cos(np.radians(gr))])); o = np.array([HX, 1.828, HZ]); r = s_.rayo(o[None], d[None], .3)[0]; L.append(domo(o + d * r, un(d + (0, .12, 0)), .0042, solo('hd', 1)[0], .0022, 8, 'remache')); L[-1]['U'] = uv('casco', .30 + L[-1]['P'][:, 1] * .1, .40)
    # barbijo: baja por delante de la oreja y pasa por debajo del mentón
    hs = Sup(cab); C = np.array([(.098, 1.748, .036), (.092, 1.724, .040), (.082, 1.697, .046), (.068, 1.668, .056), (.050, 1.645, .070), (.026, 1.629, .084), (0, 1.622, .089)]); C = np.r_[C, (C * (-1, 1, 1))[::-1][1:]] + (CX, 0, 0); t = np.linspace(0, 12, 33 if ce else 9); C = np.stack([np.interp(t, np.arange(13), C[:, i]) for i in range(3)], 1)
    for _ in range(3): C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
    O_, N_, S, _ = hs.cerca(C); 
    for _ in range(3): N_[1:-1] = un(N_[:-2] + N_[1:-1] + N_[2:])
    C = O_ + N_ * .0030; f = 1 - sm(0, .10, np.minimum(t, 12 - t) / 12); C[:, 0] += np.sign(C[:, 0] - CX) * .006 * f; [C.__setitem__(slice(1, -1), (C[:-2] + 2 * C[1:-1] + C[2:]) / 4) for _ in range(2)]; q = 1 - sm(1.70, 1.74, C[:, 1]); S = S * q[:, None] + solo('hd', len(S)) * (1 - q)[:, None]; L.append(cinta(C, N_, .0095, .0022, 0, 1, 'barbijo', S, 'barbijo'))
    if ce: i = 7; L += hebilla(C[i] + N_[i] * .002, N_[i], C[i + 1] - C[i], .015, .013, S[i])
    return L
# ================================================================= equipo suelto: teléfono de campaña en su estuche y carretel de cable a la espalda. No está en la imagen; se prende aparte
def equipo(ce, gu, fr):
    L = []; s = Sup(gu); g = np.radians; todo = Frente.__new__(Frente); todo.sup, todo.t = s, {}
    # estuche en la cadera izquierda, algo atrás
    a0 = g(112); p, d = fr.en(np.array(a0), np.array(1.02)); q1, _ = fr.en(np.array(a0), np.array(.90)); fondo = max((p - (CX, 0, -.01)) @ d, (q1 - (CX, 0, -.01)) @ d); t = np.array([d[2], 0, -d[0]]); c0 = np.array([CX, .985, -.01]) + d * (fondo + .048); n = 20 if ce else 8; a = ang(n); X, Z = np.sin(a), np.cos(a); ex = 2 / 5.; xx, zz = np.sign(X) * np.abs(X) ** ex, np.sign(Z) * np.abs(Z) ** ex
    NI = [(-.118, .70), (-.122, .90), (-.112, 1.), (.045, 1.), (.046, 1.06), (.112, 1.06), (.124, .97), (.127, .75)] if ce else [(-.12, .95), (.045, 1.02), (.125, 1.)]; P = np.array([c0 + t * (xx * .098 * k)[:, None] + d * (zz * .043 * k)[:, None] + np.array([0, y, 0]) for y, k in NI]).transpose(1, 0, 2); P[n] = P[0]; m = len(NI); P = P.reshape(-1, 3); F = afuera(P, rejilla(n + 1, m), c0); v = np.interp([y for y, _ in NI], [-.122, .127], [.97, .03]); S = np.zeros((len(P), NH)); S[:, IH['b']] = .75; S[:, IH['es']] = .25; L.append(parte(P, uv('estuche', np.repeat(np.linspace(0, 1, n + 1), m), np.tile(v, n + 1)), F, S, 45, 'estuche'))
    for y, k in ((NI[0][0], -1), (NI[-1][0], 1)): b = c0 + t * (xx[:n] * .070)[:, None] + d * (zz[:n] * .031)[:, None] + np.array([0, y, 0]); P = np.r_[b, [b.mean(0) + (0, .002 * k, 0)]]; F = mira(P, np.array([(i, (i + 1) % n, n) for i in range(n)]), np.array([0, k, 0])); L.append(parte(P, uv('estuche', np.r_[np.linspace(.3, .5, n), .4], np.r_[.5 + .1 * Z[:n], .5]), F, S[:n + 1] if len(S) > n else S, 45, 'estuche'))
    if ce: L.append(cinta([c0 + d * (.0465 + .002) + np.array([0, y, 0]) for y in (.10, .05, 0., -.03)], np.tile(d, (4, 1)), .022, .003, .2, .4, 'correa', S[:4], 'correa')); L += hebilla(c0 + d * .051 + np.array([0, .010, 0]), d, np.array([0, 1., 0]), .030, .022, S[0])
    # bandolera: del estuche, por el pecho, al hombro derecho y de vuelta por la espalda
    ar = lambda x, z: np.array([CX + x, 1.3 + np.nan_to_num(s.rayo(np.array([[CX + x, 1.3, z]]), np.array([[0, 1., 0]]), .5)[0], nan=.28), z]); fe = lambda a_, y: todo.en(np.array(g(a_)), np.array(y))[0]; K = [c0 + t * -.100 + np.array([0, .085, 0]) if (t * -1)[2] > 0 else c0 + t * .100 + np.array([0, .085, 0]), fe(72, 1.16), fe(48, 1.25), fe(22, 1.345), fe(-8, 1.435), fe(-34, 1.515), ar(-.100, .035), ar(-.104, -.03), ar(-.098, -.09), fe(-152, 1.50), fe(-178, 1.41), fe(156, 1.31), fe(134, 1.21), c0 + t * (.100 if (t * -1)[2] > 0 else -.100) + np.array([0, .085, 0])]
    K = np.array(K); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(K, axis=0), axis=1))]; w = np.linspace(0, l[-1], 54 if ce else 20); C = np.stack([np.interp(w, l, K[:, i]) for i in range(3)], 1)
    for _ in range(3):
        C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4; q, nq, Sq, _ = s.cerca(C); e = ((C - q) * nq).sum(1); al = .0115; C[1:-1] += (nq * np.maximum(0, al - e)[:, None])[1:-1]
    N = nq.copy(); N[:3] = N[-3:] = d
    for _ in range(4): N[1:-1] = un(N[:-2] + N[1:-1] + N[2:])
    f = 1 - sm(0, .16, np.minimum(w, l[-1] - w)); Sq = Sq * (1 - f)[:, None] + S[0] * f[:, None]; L.append(cinta(C, N, .024, .0025, 0, 1, 'correa', Sq, 'correa'))
    # carretel: tambor de chapa con el cable arrollado, en un armazón con dos tirantes
    zb = min(fe(180, y)[2] for y in (1.24, 1.32, 1.40, 1.48)); co = np.array([CX, 1.335, zb - .118]); mo = solo('mo', 1)[0]; k = 26 if ce else 10; a = ang(k); aro = lambda r, x: co + np.stack([np.full(k + 1, x), np.cos(a) * r, np.sin(a) * r], 1)
    def giro(NI_, r, us, tela, filo): P = np.array([aro(r_, x) for r_, x in NI_]).transpose(1, 0, 2); P[k] = P[0]; m = len(NI_); P = P.reshape(-1, 3); F = rejilla(k + 1, m); F = afuera(P, F, co + np.array([np.mean([x for _, x in NI_]), 0, 0])); L.append(parte(P, uv(r, *us(m)), F, np.tile(mo, (len(P), 1)), filo, tela))
    for sg in (-1, 1): giro([(.004, sg * .083), (.030, sg * .083), (.034, sg * .079), (.106, sg * .079), (.110, sg * .082), (.113, sg * .080), (.110, sg * .074), (.080, sg * .072)] if ce else [(.004, sg * .080), (.111, sg * .080), (.08, sg * .073)], 'casco', lambda m: (np.repeat(np.linspace(.05, .45, k + 1), m), np.tile(np.linspace(.15, .5, m), k + 1)), 'chapa', 40)
    nv = 13 if ce else 3; giro([(.088 + (.004 if i % 2 else 0), x) for i, x in enumerate(np.linspace(-.073, .073, nv))], 'cordon', lambda m: (np.repeat(np.linspace(.1, .9, k + 1), m), np.tile(np.linspace(.1, .9, m), k + 1)), 'cable', 70)
    if ce:
        for sg in (-1, 1):
            for K in ([(sg * .096, .150, .108), (sg * .096, -.150, .108)], [(sg * .096, .02, .108), (sg * .096, .004, 0)], [(sg * .096, -.09, .108), (sg * .096, -.004, 0)]): P, F = tubo([co + q for q in K], .0058, 6, False, (1., 0, 0)); L.append(parte(P, uv('casco', np.linspace(.1, .3, len(P)), .4), F, np.tile(mo, (len(P), 1)), 60, 'chapa'))
        for y in (.150, -.150): P, F = tubo([co + (-.096, y, .108), co + (.096, y, .108)], .0058, 6); L.append(parte(P, uv('casco', np.linspace(.1, .3, len(P)), .4), F, np.tile(mo, (len(P), 1)), 60, 'chapa'))
        P, F = tubo([co + (.083, 0, 0), co + (.108, 0, 0), co + (.112, -.055, 0), co + (.145, -.055, 0)], .0052, 6, False, (0, 0, 1.)); L.append(parte(P, uv('casco', np.linspace(.1, .3, len(P)), .4), F, np.tile(mo, (len(P), 1)), 60, 'chapa'))
    for sg in (-1, 1):
        K = np.array([co + (sg * .096, .150, .108), ar(sg * .108, -.085), ar(sg * .112, -.03), ar(sg * .112, .025), fe(sg * 44, 1.50), fe(sg * 58, 1.40), fe(sg * 76, 1.31), fe(sg * 100, 1.245), fe(sg * 128, 1.205), fe(sg * 150, 1.19), co + (sg * .096, -.150, .108)]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(K, axis=0), axis=1))]; w = np.linspace(0, l[-1], 36 if ce else 14); C = np.stack([np.interp(w, l, K[:, i]) for i in range(3)], 1)
        for _ in range(3): C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4; q, nq, Sq, _ = s.cerca(C); e = ((C - q) * nq).sum(1); C[1:-1] += (nq * np.maximum(0, .0100 - e)[:, None])[1:-1]
        N = nq.copy()
        for _ in range(4): N[1:-1] = un(N[:-2] + N[1:-1] + N[2:])
        f = 1 - sm(0, .08, np.minimum(w, l[-1] - w)); Sq = Sq * (1 - f)[:, None] + mo * f[:, None]; L.append(cinta(C, N, .030, .0025, 0, 1, 'correa', Sq, 'correa'))
    return L
# ================================================================= armado
def cuerpoLigero(): return piel(B0)
def arma(ce):
    gu = guerrera(ce); fr = Frente(gu); pi_ = fina() if ce else cuerpoLigero(); x, y = pi_['U'][pi_['F']].mean(1).T; cab = toma(pi_, (x > 1210) & (y < 530) & (pi_['C'][pi_['F']][..., 1].max(1) == 0) & (pi_['P'][pi_['F']].mean(1)[:, 1] > 1.55)); cu = cuello(ce, fr); escondeCuello(gu, cu); ho = hombreras(ce, gu); L = [gu, *bocamanga(gu, ce), *cu, *cogote(cab), *ho, pantalon(ce), *polainas(ce), *botines(ce), *casco(ce, cab)]
    if ce: L += [*bolsillos(fr), *botones(fr)]
    EQ[ce] = equipo(ce, junta([{k: m[k] for k in 'PSUF'} for m in L if m['tela'] in ('guerrera', 'hombrera')] + ([{k: m[k] for k in 'PSUF'} for m in L if m['tela'] == 'bolsillo'] if ce else [])), fr); return L, pi_
EQ = {}
def cose(L):   # normales por esquina y vértices repetidos donde hay filo o cambia el desplegado
    O = dict(P=[], N=[], U=[], S=[], C=[], F=[]); k = 0; cuenta = {}
    for m in L:
        F = m['F']; a = np.linalg.norm(np.cross(m['P'][F[:, 1]] - m['P'][F[:, 0]], m['P'][F[:, 2]] - m['P'][F[:, 0]]), axis=1) > 1e-10; F = F[a]; N = normales(m['P'], F, m['filo']).reshape(-1, 3); v = F.ravel(); N = np.nan_to_num(un(N)); key = np.c_[v, np.round(N * 40).astype(int)]; _, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); O['P'].append(m['P'][v[i]]); O['N'].append(N[i]); O['U'].append(m['U'][v[i]]); O['S'].append(m['S'][v[i]]); O['C'].append(np.tile([255. if m['tela'] in ('guerrera', 'bolsillo', 'pantalon', 'cuello') else 0., 0, 0], (len(i), 1))); O['F'].append(inv.reshape(-1, 3) + k); k += len(i); cuenta[m['tela']] = cuenta.get(m['tela'], 0) + len(F)
    return {q: np.concatenate(O[q]) for q in O}, cuenta
def pega(M, p): n = len(M['P']); return dict({k: np.concatenate([M[k], p[k]]) for k in 'PNUSC'}, F=np.concatenate([M['F'], p['F'] + n]))
def cuatro(S):   # los cuatro huesos que más pesan, en bytes que suman 255
    o = np.argsort(-S, 1)[:, :4]; w = np.take_along_axis(S, o, 1); w = np.where(w < .012, 0, w); w /= w.sum(1, keepdims=True); b = np.floor(w * 255).astype(int); b[:, 0] += 255 - b.sum(1); return np.where(b > 0, o, 0).astype('u1'), b.astype('u1')
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('dir'); ap.add_argument('--vista', help='carpeta para mallas sueltas de control'); ap.add_argument('--sin-laminas', action='store_true'); AR = ap.parse_args(); carga(AR.dir); B, C = b'', {}
    def mete(a): global B; q = len(B); b = a.tobytes(); B += b + b'\0' * (-len(b) % 4); return q
    MA = {}
    for nom, ce, eq in (('m_com', True, 0), ('m_com3', False, 0), ('m_comeq', True, 1), ('m_comeq3', False, 1)):
        if eq: L, p = EQ[ce], dict(F=[]); M, cu = cose(L)
        else: L, p = arma(ce); M, cu = cose(L); M = pega(M, p)
        MA[nom] = (L, p); P, N, U, S, F = (M[k] for k in 'PNUSF'); lo = P.min(0); es = np.ptp(P, 0); jj, ww = cuatro(S); uu = np.c_[U[:, 0] / W, 1 - U[:, 1] / W]; print(nom, len(F), 'triángulos', len(P), 'vértices, piel', len(p['F']), cu)
        C[nom] = dict(p=[dict(n='raiz', pa=None, t=[0, 0, 0], q=[0, 0, 0, 1], m=[dict(m='c', n=len(P), k=len(F) * 3, lo=[round(float(x), 5) for x in lo], es=[round(float(x), 6) for x in es], P=mete(np.round((P - lo) / es * 65535).astype('<u2')), N=mete(np.round(N * 127).astype('i1')), C=mete(np.clip(M['C'], 0, 255).astype('u1')), I=mete(F.astype('<u2')), U=mete(np.round(uu * 32767).astype('<i2')), um=1, J=mete(jj), W=mete(ww))])], tri=len(F))
        if AR.vista: os.makedirs(AR.vista, exist_ok=True); json.dump(dict(P=P.round(5).tolist(), N=N.round(3).tolist(), U=uu.round(5).tolist(), F=F.tolist(), S=[[[int(a), int(b)] for a, b in zip(x, y) if b] for x, y in zip(jj, ww)] if 0 else 0), open(AR.vista + '/%s.json' % nom, 'w'))
    os.makedirs(A + '/assets/soldado_com', exist_ok=True); open(A + '/assets/soldado_com/soldado_com.bin', 'wb').write(B); json.dump(C, open(A + '/assets/soldado_com/soldado_com.json', 'w'), separators=(',', ':')); print(len(B), 'bytes')
    if not AR.sin_laminas: import soldado_comunicaciones_lamina as LA; LA.pinta(sys.modules['__main__'], *MA['m_com'])
