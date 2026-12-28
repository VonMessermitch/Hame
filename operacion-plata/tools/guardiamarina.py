#!/usr/bin/env python3
"""GUARDIAMARINA · conscripto de Prefectura con gorra de marinero, cuello con tres vivos, pañuelo, cinturón y polainas blancas. Diseño aportado por el dueño del proyecto.
   Base: el cuerpo «Soldier3» de «Character models from FPS Creator Classic», de Blush Bunny Girl (CC BY 4.0), tal como lo proporciona el juego (s_Soldier3p). Esqueleto y pesos no cambian.
     node tools/forja/saca.cjs DIR uru_of s_Soldier3p          malla de base en reposo -> DIR/malla.json
     python3 tools/guardiamarina.py DIR [--texto "PREFECTURA NAVAL"] [--vista DIR2]
   Escribe assets/guardiamarina/guardiamarina.{bin,json} (ropa de cerca y de lejos, sin cabeza ni manos: esas son las del juego), modelos/skin_gmar_{1,2,3}.jpg (tres caras) y modelos/{relieve,brillo}_gmar.jpg.
   Medidas: sacadas del dibujo en partes de la estatura (cinturón 61 %, ruedo de la blusa 52 %, boca de la polaina 20 %). Unidades de la malla en reposo; por 0,93 son metros."""
import sys, os, json, argparse, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); A = os.path.dirname(AQ); sys.path.insert(0, AQ + '/forja')
from malla import *
ap = argparse.ArgumentParser(); ap.add_argument('dir'); ap.add_argument('--texto', default='PREFECTURA NAVAL', help='leyenda de la banda de la gorra'); ap.add_argument('--vista', help='carpeta para mallas sueltas de control'); ap.add_argument('--sin-laminas', action='store_true'); AR = ap.parse_args()
W = 2048; rng = np.random.default_rng(1939); un = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); ida = lambda x, a, b, c, d: sm(a, b, x) * (1 - sm(c, d, x)); mez = lambda a, b, t: a + (b - a) * t
# ================================================================= la base
Q = json.load(open(AR.dir + '/malla.json'))['s_Soldier3p']; HUE = Q['HUE']; IH = {k: i for i, k in enumerate(HUE)}; NH = len(HUE); J = Q['J']; r_ = lambda k, n: np.array(Q[k], float).reshape(-1, n); n0 = len(Q['position']) // 3
S0 = np.zeros((n0, NH)); np.add.at(S0, (np.arange(n0)[:, None].repeat(4, 1), r_('skinIndex', 4).astype(int)), r_('skinWeight', 4)); S0 /= S0.sum(1, keepdims=True)
U0 = r_('uv', 2); U0 = np.c_[U0[:, 0] % 1, (-U0[:, 1]) % 1] * W   # en puntos de la lámina, y para abajo
B0 = dict(P=r_('position', 3), U=U0, S=S0, F=np.array(Q['idx']).reshape(-1, 3)); PZ = partes(B0); CUE = PZ[0]; CAB = [m for m in PZ if len(m['F']) == 288 and m['P'][:, 1].max() > 1.8][0]
gc = CUE['U'][CUE['F']].mean(1); gp = CUE['P'][CUE['F']].mean(1); X_, Y_ = gc.T
cuello = (X_ < 1080) & (X_ > 740) & (Y_ > 540) & (Y_ < 960) | (np.abs(gp[:, 0] - .008) < .125) & (gp[:, 1] > 1.602) & (Y_ > 940)
bota = (Y_ < 440) & (X_ < 1200) | (X_ > 740) & (X_ < 1080) & (Y_ > 540) & (Y_ < 960) & (gp[:, 1] < .3); botin = (X_ > 1060) & (X_ < 1470) & (Y_ > 1890) & (gp[:, 1] < .4); saco = (X_ < 1470) & (Y_ > 940) & ~botin & ~cuello & ~bota; pant = (X_ > 1440) & (Y_ > 550) & ~botin
cuello &= ~bota
SACO, PANT, BOTA, BOTIN = [toma(CUE, k) for k in (saco, pant, bota, botin)]
# ================================================================= rayos y punto más cercano sobre una malla
class Sup:
    def __init__(s, *L): M = junta([dict(P=m['P'], S=m['S'], F=m['F']) for m in L]); s.M = M; s.a = M['P'][M['F'][:, 0]]; s.b = M['P'][M['F'][:, 1]] - s.a; s.c = M['P'][M['F'][:, 2]] - s.a; s.n = un(np.cross(s.b, s.c)); s.w = une(M['P']); s.N = normales(M['P'], M['F'], None, s.w)
    def rayo(s, o, d, maxi=9.):   # último cruce, en metros desde o (nan si no toca)
        o = np.atleast_2d(np.asarray(o, float)); d = un(np.atleast_2d(np.asarray(d, float))); o, d = np.broadcast_arrays(o, d); R = np.full(len(o), np.nan)
        for i in range(len(o)):
            p = np.cross(d[i], s.c); D = (s.b * p).sum(1); D = np.where(abs(D) < 1e-12, 1e-12, D); t = o[i] - s.a; u = (t * p).sum(1) / D; q = np.cross(t, s.b); v = (q @ d[i]) / D; r = (s.c * q).sum(1) / D; ok = (u > -.002) & (v > -.002) & (u + v < 1.002) & (r > .002) & (r < maxi); R[i] = r[ok].max() if ok.any() else np.nan
        return R
    def cerca(s, X, n=None):   # punto, normal y pesos del lugar más cercano; con n, no salta a la tela que mira para el otro lado
        X = np.asarray(X, float); O, NN, SS = np.zeros_like(X), np.zeros_like(X), np.zeros((len(X), NH)); a, b, c = s.a, s.b, s.c; bb, bc, cc = (b * b).sum(1), (b * c).sum(1), (c * c).sum(1); de = np.maximum(bb * cc - bc * bc, 1e-18)
        for i, x in enumerate(X):
            e = x - a; d1, d2 = (e * b).sum(1), (e * c).sum(1); u = (cc * d1 - bc * d2) / de; v = (bb * d2 - bc * d1) / de; ins = (u >= 0) & (v >= 0) & (u + v <= 1)
            t1 = np.clip(d1 / np.maximum(bb, 1e-18), 0, 1); t2 = np.clip(d2 / np.maximum(cc, 1e-18), 0, 1); h = c - b; t3 = np.clip(((e - b) * h).sum(1) / np.maximum((h * h).sum(1), 1e-18), 0, 1); z = np.zeros_like(u)
            K = [(np.where(ins, u, 9), np.where(ins, v, 9)), (t1, z), (z, t2), (1 - t3, t3)]; dd = np.stack([((e - b * uu[:, None] - c * vv[:, None]) ** 2).sum(1) for uu, vv in K], 1); dd[~ins, 0] = 1e9
            if n is not None: dd = dd + (s.n @ n[i] < .1)[:, None] * 1.
            k = np.unravel_index(dd.argmin(), dd.shape); uu, vv = K[k[1]][0][k[0]], K[k[1]][1][k[0]]; w = np.array([1 - uu - vv, uu, vv]); f = s.M['F'][k[0]]; O[i] = a[k[0]] + b[k[0]] * uu + c[k[0]] * vv; NN[i] = w @ s.N[k[0]]; SS[i] = w @ s.M['S'][f]
        return O, un(NN), SS
CX = .008   # el eje del cuerpo de base no está en cero
def columna(cx, cz, rx, rz, y0, y1, n=20):   # cuello de apoyo para tender las prendas
    a = np.arange(n) / n * 2 * np.pi; P = np.r_[np.c_[cx + np.sin(a) * rx * 1.12, np.full(n, y0), cz + np.cos(a) * rz * 1.12], np.c_[cx + np.sin(a) * rx, np.full(n, y1), cz + np.cos(a) * rz]]; F = np.array([t for i in range(n) for t in ((i, (i + 1) % n, n + i), ((i + 1) % n, n + (i + 1) % n, n + i))]); S = np.zeros((2 * n, NH)); S[:, IH['cu']] = 1; S[:n] = 0; S[:n, IH['ch']] = .6; S[:n, IH['cu']] = .4; return dict(P=P, S=S, F=F)
def pone(M, X): M = dict(M); M['P'] = X; return M
# ================================================================= hoja: dónde va cada pieza nueva (x, y, ancho, alto)
HO = dict(tapa=(4, 4, 300, 300), panuelo=(312, 4, 150, 300), nudo=(470, 4, 80, 80), ancla=(1080, 1892, 150, 152), parche=(1240, 1892, 160, 152), pared=(4, 312, 636, 104), banda=(4, 424, 636, 78), bandab=(4, 510, 300, 60), forro=(312, 510, 60, 60), laton=(380, 510, 60, 60), cintag=(448, 510, 192, 60), cuello=(4, 578, 636, 128), cinto=(4, 714, 636, 100), faldon=(4, 822, 636, 132), polaina=(1084, 562, 356, 330), camiseta=(1084, 900, 200, 110), puno=(1292, 900, 148, 60))
def uv(r, a, b, m=2.): x, y, w, h = HO[r]; return np.stack(np.broadcast_arrays(x + m + np.asarray(a, float) * (w - 2 * m), y + m + np.asarray(b, float) * (h - 2 * m)), -1).reshape(-1, 2)
def rejilla(n, m, cierra=False): i, j = np.meshgrid(np.arange(n if cierra else n - 1), np.arange(m - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); k = (i + 1) % n; return np.stack([np.stack([i * m + j, k * m + j, i * m + j + 1], 1), np.stack([i * m + j + 1, k * m + j, k * m + j + 1], 1)], 1).reshape(-1, 3)
def afuera(P, F, ref):   # da vuelta la malla si mira para adentro de ref (punto o puntos)
    N = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); return F if (N * (P[F].mean(1) - ref)).sum() > 0 else F[:, ::-1]
def solo(h, n): S = np.zeros((n, NH)); S[:, IH[h]] = 1; return S
def parte(P, U, F, S, filo=60, **k): return dict(P=np.asarray(P, float), U=np.asarray(U, float), F=np.asarray(F), S=np.asarray(S, float), filo=filo, **k)
def revista(P, U, F, S, g, r='forro', **k):   # cara de atrás de una tela delgada
    N = np.zeros_like(P); w = une(P); nn = normales(P, F, None, w); N[F.ravel()] = nn.reshape(-1, 3); x, y, a, b = HO[r]; return parte(P - N * g, np.tile([[x + a / 2, y + b / 2]], (len(P), 1)) if r else U, F[:, ::-1], S, **k)
LP = .054   # largo del puño
def muneca(k):   # centro de la muñeca y dirección del antebrazo, medidos en la malla
    sg = 1 if k == 'L' else -1; c, m = ejeBrazo(k); d = un(m - c); ma = [q for q in PZ if len(q['F']) == 468 and q['P'][:, 0].mean() * sg > 0][0]; b_ = SACO['P'][((SACO['U'][:, 0] < 484) | (SACO['U'][:, 0] > 1008)) & (SACO['P'][:, 0] * sg > .1)]; u = (b_ - c) @ d; um = (ma['P'] - c) @ d; med = lambda P: (P.min(0) + P.max(0)) / 2; w_ = ma['P'][um < um.min() + .030]; W_ = med(w_); E_ = med(b_[np.abs(u - .10) < .05]); M_ = med(ma['P'][np.abs(um - um.min() - .10) < .03]); return ma, c, d, u.max(), W_, un(un(W_ - E_) + 1.3 * un(M_ - W_)), w_
def punos(ce):
    L = []
    for k, sg in (('R', -1), ('L', 1)):
        ma, c, d, _, o, d2, w_ = muneca(k); d = d2; fin = .021; e1 = un(np.cross(d, [0, 0, 1.])); e2 = np.cross(d, e1); r1, r2 = np.abs((w_ - o) @ e1).max() + .0100, np.abs((w_ - o) @ e2).max() + .0100
        u0 = fin - LP; Z = [(u0 - .001, -.004), (u0 + .0005, .0022), (u0 + .003, .0032), (fin - .004, .0026), (fin - .001, .0018), (fin, 0), (fin - .001, -.0024), (fin - .016, -.0045)] if ce else [(u0, .002), (fin, .002), (fin - .010, -.004)]; n = 18 if ce else 7; a = ang(n); P = np.array([o + d * z + np.cos(a)[:, None] * e1 * (r1 + g_) + np.sin(a)[:, None] * e2 * (r2 + g_) for z, g_ in Z]).transpose(1, 0, 2); P[n] = P[0]; me = len(Z); P = P.reshape(-1, 3); F = rejilla(n + 1, me); i_ = 2 if ce else 0; N = np.cross(P[F[i_, 1]] - P[F[i_, 0]], P[F[i_, 2]] - P[F[i_, 0]]); q = P[F[i_]].mean(0) - o; F = F if N @ (q - d * (q @ d)) > 0 else F[:, ::-1]
        u = a / (2 * np.pi); S = pesosDe(P, Sup(toma(SACO, ((SACO['P'][SACO['F']].mean(1)[:, 0]) * sg > .3)), ma), None, 3, F); L.append(parte(P, uv('puno', np.repeat(u, me), np.tile(np.interp([z for z, _ in Z], [u0, fin], [0, 1]), n + 1)), F, S, 50, tela='puno'))
        if ce:
            for z in (.33, .70): L.append(boton(o + d * (u0 + LP * z) + e2 * -sg * 0 + un(np.array([sg, 0, -.55]) - d * (np.array([sg, 0, -.55]) @ d)) * (min(r1, r2) + .0052 + abs(r1 - r2) * .35), un(np.array([sg, 0, -.55])), .0052, S.reshape(n + 1, me, NH)[0, 2])); L[-1]['tela'] = 'puno'; L[-1]['U'] = uv('forro', .3, .3).repeat(len(L[-1]['P']), 0)
    return L
# ================================================================= deformaciones de la ropa de base
def ejeBrazo(k):   # centro de la manga en cada altura, del codo a la muñeca
    c, m = np.array(J['co' + k]), np.array(J['mu' + k]); return c, m
def mangas(M, ce):
    P = M['P'].copy()
    for k, sg in (('R', -1), ('L', 1)):
        c, m = ejeBrazo(k); d = m - c; l = np.linalg.norm(d); d = d / l; u = (P - c) @ d; isla = lambda M_: ((M_['U'][:, 0] < 484) | (M_['U'][:, 0] > 1008)) & (M_['P'][:, 0] * sg > .1); q = isla(M) & (u > .0); base = SACO['P'][isla(SACO)]; ub = (base - c) @ d
        # fin de la manga y línea media: promedio del contorno por tramos
        fin = ub.max(); C = [];
        for t in np.linspace(.06, fin, 7): w = np.exp(-((ub - t) / .035) ** 2); lo, hi = base[w > .3].min(0), base[w > .3].max(0); C.append((lo + hi) / 2)
        ts = np.linspace(.06, fin, 7); C = np.array(C); C = C - ((C - c) @ d - ts)[:, None] * d
        o = np.stack([np.interp(u, ts, C[:, i]) for i in range(3)], 1) + d * (u - np.clip(u, .06, fin))[:, None]; r = P - o; R = np.linalg.norm(r, axis=1); _, _, _, _, W_, D2, _ = muneca(k); u0 = (W_ - c) @ d + .021 - LP; t_ = sm(u0 - .10, u0 - .012, u); eje = W_ + D2 * ((u - (W_ - c) @ d) / (D2 @ d))[:, None]; o = mez(o, eje, t_[:, None]); r = P - o; r = r - d * (r @ d)[:, None]; R = np.linalg.norm(r, axis=1)
        bul = 1 + .15 * ida(u, u0 - .15, u0 - .055, u0 - .040, u0 + .004); fr = sm(u0 - .022, u0 + .006, u); f = R * bul * (1 - fr) + .033 * fr; ex = np.minimum(u, u0 + .008)   # la manga se frunce y se mete en el puño
        o = np.stack([np.interp(ex, ts, C[:, i]) for i in range(3)], 1) + d * (ex - np.clip(ex, .06, fin))[:, None]; o = mez(o, W_ + D2 * ((ex - (W_ - c) @ d) / (D2 @ d))[:, None], t_[:, None]); P[q] = (o + un(r) * f[:, None])[q]
        fuera = ((P[M['F']] - W_) @ D2 > .021 - LP + .022); fuera = (fuera.any(1) if ce else fuera.all(1)) & ((P[M['F']][..., 0] * sg).min(1) > .27); M = dict(M); M['F'] = M['F'][~fuera]
    M['P'] = P; return M
def blusa(ce):
    cs = SACO['P'][SACO['F']].mean(1); M = toma(SACO, (cs[:, 1] > 1.085) | (np.abs(cs[:, 0] - CX) > .27)); br = lambda x: np.abs(x[:, 0] - CX) > .27
    if ce: M = subdivide(M, lambda x: np.where(br(x) & (x[:, 1] < 1.13), .019, np.where(br(x), .034, .046)), 80, curva=.9); M = suaviza(M, 3, .45, fijo=(np.abs(M['P'][:, 0]) > .3) * (M['P'][:, 1] < 1.08) * .8)
    else: M = subdivide(M, lambda x: np.where(br(x) & (x[:, 1] < 1.13), .045, np.where((np.abs(x[:, 0] - CX) < .2) & (x[:, 2] < 0) & (x[:, 1] > 1.2) & (x[:, 1] < 1.4), .085, .2)), 80, curva=.8)
    M = mangas(M, ce); P = M['P']; t = np.abs(P[:, 0] - CX) < .235; e = np.array([CX, 0, -.005]); y = P[:, 1]; bz = sum(M['S'][:, IH[h + k]] for h in 'aeqrb' for k in 'RL'); q = t * (1 - sm(.2, .6, bz))
    a = np.arctan2(P[:, 0] - e[0], P[:, 2] - e[2]); sale = .020 * ida(y, 1.172, 1.205, 1.225, 1.36) * (1 + .22 * np.sin(a * 5 + 1) + .15 * np.sin(a * 9)) + .006 * ida(y, 1.2, 1.3, 1.42, 1.5) - .004 * (1 - sm(1.15, 1.18, y)); P[:, [0, 2]] += (un(np.c_[P[:, 0] - e[0], P[:, 2] - e[2]]) * (sale * q)[:, None]); P[:, 1] -= .010 * ida(y, 1.172, 1.2, 1.23, 1.32) * q
    return parte(P=M['P'], U=M['U'], F=M['F'], S=M['S'], filo=70, tela='blusa')
def esconde(bl, L, ce):   # la blusa debajo del cuello marinero y de la camiseta: lo tapado del todo no se dibuja y lo que asoma se mete para adentro
    s = Sup(*[m for m in L if m['tela'] in ('cuello', 'camiseta')]); P = bl['P'] = bl['P'].copy(); k = np.where((np.abs(P[:, 0] - CX) < .20) & (P[:, 1] > 1.24))[0]; o = np.c_[P[k, 0], np.full(len(k), YH), np.full(len(k), ZH)]; d = P[k] - o; l = np.linalg.norm(d, axis=1); h = s.rayo(o, d, .4); t = np.isfinite(h); g_ = .011 if ce else .016; q = t & (l > h - g_); P[k[q]] = (o + un(d) * (h - g_)[:, None])[q]; c = np.zeros(len(P), bool); c[k[t]] = True; F = bl['F']; m = P[F]; frente = (np.abs(m[..., 0] - CX).max(1) < .088) & (m[..., 1].min(1) > 1.50) & (m[..., 2].min(1) > .0); w = une(P); b = np.zeros(w.max() + 1, bool); b[w[F[~c[F].all(1)]].ravel()] = True; bl['F'] = F[~((c[F].all(1) & (~b[w[F]].any(1) | (not ce))) | frente)]; return L   # se deja un anillo tapado, así no queda rendija
YP = ([.0, .235, .262, .30, .345, .40, .47, .56, 2.], [.15, .385, .398, .424, .452, .482, .52, .56, 2.])   # la bombacha sube: antes caía sobre el botín y ahora sobre la polaina
def pantalon(ce):
    g = PANT['P'][PANT['F']].mean(1)[:, 1]; M = toma(PANT, g < 1.03); y0 = M['P'][:, 1].copy(); corr = np.interp(y0, *YP) - y0
    M['P'][:, 1] += corr; q = np.abs(corr) > .004
    if q.any(): _, _, s = Sup(PANT, BOTIN).cerca(M['P'][q]); M['S'][q] = s
    M = subdivide(M, .046 if ce else .2, 80, curva=.9)
    if ce: M = suaviza(M, 14, .5, fijo=sm(.62, .80, M['P'][:, 1]) * .9 + (M['P'][:, 1] < .41) * .5)
    P = M['P']; y = P[:, 1]
    for sg in (-1, 1):   # la caña más llena, con un fuelle que cae sobre la boca de la polaina
        q = (P[:, 0] * sg > 0) & (y < .9); c = np.c_[np.interp(y, [.1, .535, .975], [J['TO' + 'RL'[sg > 0]][0], J['RO' + 'RL'[sg > 0]][0], J['HP' + 'RL'[sg > 0]][0]]), np.interp(y, [.1, .3, .535, .975], [-.07, -.075, -.03, -.005])]; r = P[:, [0, 2]] - c; R = np.linalg.norm(r, axis=1); a = np.arctan2(r[:, 0], r[:, 1])
        k = 1 - .05 * ida(y, .58, .68, .80, .92) + .07 * ida(y, .49, .53, .54, .60) * .4 + (-.14 + .03 * np.sin(a * 4 + sg)) * ida(y, .385, .41, .44, .56) + .03 * np.sin(y * 60 + 1.8 * np.sin(a * 2)) * ida(y, .42, .45, .56, .62) * ce; X = c + r * k[:, None]; X[:, 0] = np.where(X[:, 0] * sg < .004, .004 * sg, X[:, 0]); P[q] = np.c_[X[:, 0], y - .006 * np.sin(a * 5 + sg) * ida(y, .38, .40, .42, .47), X[:, 1]][q]
    return parte(P=P, U=M['U'], F=M['F'], S=M['S'], filo=75, tela='pantalon')
def botines(ce): M = subdivide(BOTA, .034 if ce else .3, 48, curva=1.); P = M['P']; k = .20 * sm(.085, .15, P[:, 1]); ce_ = np.array([(J['TO' + 'RL'[int(x > 0)]][0]) for x in P[:, 0]]); P[:, 0] += (ce_ - P[:, 0]) * k; P[:, 2] += (-.052 - P[:, 2]) * k; M['F'] = M['F'][P[M['F']][..., 1].min(1) < .150]; return parte(P=M['P'], U=M['U'], F=M['F'], S=M['S'], filo=50, tela='bota')
# ================================================================= faldón de la blusa: aros medidos sobre la cadera
def casco(Pt, n):   # contorno tenso (envolvente convexa) de unos puntos en planta, muestreado por ángulo desde el centro
    from scipy.spatial import ConvexHull; H = Pt[ConvexHull(Pt).vertices]; o = np.array([CX, -.004]); a = np.arange(n) / n * 2 * np.pi; D = np.c_[np.sin(a), np.cos(a)]; A1 = H - o; B1 = np.roll(H, -1, 0) - H; R = np.zeros(n)
    for i, d in enumerate(D): k = d[0] * B1[:, 1] - d[1] * B1[:, 0]; k = np.where(abs(k) < 1e-12, 1e-12, k); t = (A1[:, 0] * B1[:, 1] - A1[:, 1] * B1[:, 0]) / k; s = (A1[:, 0] * d[1] - A1[:, 1] * d[0]) / k; R[i] = t[(s > -1e-6) & (s < 1 + 1e-6) & (t > 0)].max()
    return R
def corte(M, y0, y1): P = M['P'][(M['P'][:, 1] > y0) & (M['P'][:, 1] < y1) & (np.abs(M['P'][:, 0] - CX) < .235)]; return P[:, [0, 2]]
def redondo(R, v): 
    for _ in range(v): R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4
    return R
def pesosDe(P, sup, n=None, veces=2, F=None):
    S = sup.cerca(P, n)[2]
    if F is not None and veces: w, G_, _ = vecinos(P, F); g = np.maximum(np.asarray(G_.sum(1)).ravel(), 1); T_ = np.zeros((w.max() + 1, NH)); T_[w] = S; [T_ := (T_ + G_ @ T_ / g[:, None]) / 2 for _ in range(veces)]; S = T_[w]
    return S / S.sum(1, keepdims=True)
TRO = dict(torso=('b', 'es', 'ch', 'y1', 'y2'), falda=('b', 'es', 'y1', 'y2', 'l1', 'l2', 'n1', 'n2', 'u1', 'u2', 'vR', 'vL', 'wR', 'wL', 'ig'))
def solo_en(S, L):   # descarta los huesos que no van (un puño cerca de la cadera no arrastra la blusa)
    q = np.zeros(NH); q[[IH[h] for h in L]] = 1; S = S * q; S[:, IH[L[0]]] += 1e-6; return S / S.sum(1, keepdims=True)
def suelto(S, P, F, n):   # reparte los pesos entre vecinos: la tela suelta no quiebra donde quiebra la articulación
    w, G_, _ = vecinos(P, F); g = np.maximum(np.asarray(G_.sum(1)).ravel(), 1); T_ = np.zeros((w.max() + 1, NH)); T_[w] = S
    for _ in range(n): T_ = (T_ + G_ @ T_ / g[:, None]) / 2
    return T_[w]
CUR = toma(SACO, (np.abs(SACO['P'][SACO['F']].mean(1)[:, 0] - CX) < .235))   # el tronco sin las mangas
def ang(n): return np.arange(n + 1) / n * 2 * np.pi
YC, HC = 1.142, .076   # centro y alto del cinturón
def cintura(n): d = 120; R = redondo(casco(np.r_[corte(SACO, 1.10, 1.185), corte(PANT, 1.0, 1.05)], d), 3); a = np.arange(d) / d * 2 * np.pi; return lambda t: np.interp(np.mod(t, 2 * np.pi), np.r_[a, 2 * np.pi], np.r_[R, R[0]])
CIN = cintura(120); O2 = np.array([CX, -.004]); pol = lambda a, r, y: np.stack(np.broadcast_arrays(O2[0] + np.sin(a) * r, y, O2[1] + np.cos(a) * r), -1)
def faldon(ce):
    n = 44 if ce else 16; a = ang(n); d = 120; pa = pantalon(1); RC = redondo(np.max([casco(corte(pa, y, y + .05), d) for y in (.93, .95, .97, 1.0)], 0), 4); ad = np.arange(d) / d * 2 * np.pi; rc = np.interp(a, np.r_[ad, 2 * np.pi], np.r_[RC, RC[0]]); ri = CIN(a)
    FI = [(1.125, 0, 0), (1.098, .10, 0), (1.075, .36, .3), (1.045, .66, .7), (1.012, .90, 1), (.982, 1.06, 1), (.966, 1.12, 1), (.964, 1.10, 1), (.972, 1.06, 1), (1.0, .95, .6)] if ce else [(1.125, 0, 0), (1.075, .36, .3), (.965, 1.12, 1), (.985, 1.03, 1)]
    P, U = [], []; ex = np.maximum(rc + .010, ri + .008) - ri
    for y, k, p in FI: on = p * (.0045 * np.sin(a * 7 + 1.2) + .0035 * np.sin(a * 11 + y * 14) + .003 * np.sin(a * 4)) * (ce or .5); P.append(pol(a, ri - .001 + ex * k + on * min(1, k), y + .004 * p * np.sin(a * 3 + .6)))
    P = np.array(P).transpose(1, 0, 2); m = len(FI); ha = a / np.pi; ha = np.where(ha > 1, 2 - ha, ha); P[n] = P[0]; v = np.interp([f[0] for f in FI], [.964, 1.125], [1, 0]); v[-2 if ce else -1:] = .97
    P = P.reshape(-1, 3); U = uv('faldon', np.repeat(ha, m), np.tile(v, n + 1)); F = rejilla(n + 1, m); F = afuera(P, F, np.array([CX, 1.04, 0])) if 0 else F; k = F[:2 * n * 3]; C = np.array([CX, 0, 0]); N = np.cross(P[F[0, 1]] - P[F[0, 0]], P[F[0, 2]] - P[F[0, 0]]); F = F if N @ (P[F[0]].mean(0) * (1, 0, 1) - C) > 0 else F[:, ::-1]
    S = suelto(solo_en(pesosDe(P, Sup(CUR, PANT), None, 0), TRO['falda']), P, F, 40 if ce else 6); return parte(P, U, F, S, 60, tela='faldon')
def cinturon(ce):
    n = 48 if ce else 18; a = ang(n); r = CIN(a) + .0075; g = .0032; h = HC / 2; SE = [(-h, -.004), (-h, 0), (-h + .003, g), (h - .003, g), (h, 0), (h, -.004)] if ce else [(-h, 0), (h, 0)]; m = len(SE); P = np.array([pol(a, r + z + (0 if ce else .003), YC + y) for y, z in SE]).transpose(1, 0, 2); P[n] = P[0]; P = P.reshape(-1, 3); ha = a / np.pi; ha = np.where(ha > 1, 2 - ha, ha); v = np.interp([q[0] for q in SE], [-h, h], [1, 0]); F = rejilla(n + 1, m); N = np.cross(P[F[2, 1]] - P[F[2, 0]], P[F[2, 2]] - P[F[2, 0]]); F = F if N[2] > 0 else F[:, ::-1]
    s = Sup(CUR); Pm = np.repeat(pol(a, r - .008, YC), m, 0); S = suelto(solo_en(s.cerca(Pm)[2], TRO['torso']), P, F, 60 if ce else 12)   # rígido de alto: toda la sección con el mismo peso
    global PCI; PCI = Sup(dict(P=P, F=F, S=S)); G = [parte(P, uv('cinto', np.repeat(ha, m), np.tile(v, n + 1)), F, S, 50, tela='cinto')]; return G + (hebilla(ce, r[0], s))
def tuboL(C, r, k=5, cierra=False, arr=(0, 0, 1.)):
    C = np.asarray(C, float); n = len(C); T_ = np.roll(C, -1, 0) - np.roll(C, 1, 0)
    if not cierra: T_[0], T_[-1] = C[1] - C[0], C[-1] - C[-2]
    T_ = un(T_); u = un(np.cross(T_, np.broadcast_to(np.array(arr, float), C.shape))); w = np.cross(T_, u); a = np.arange(k + 1) / k * 2 * np.pi; P = (C[:, None] + r * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * w[:, None])); F = rejilla(n, k + 1, cierra); P = P.reshape(-1, 3); F = afuera(P, F, np.repeat(C, k + 1, 0)[F].mean(1)); return P, F
def hebilla(ce, r0, s):   # dos lazos de latón enganchados al medio, con sus trabas
    zf = O2[1] + r0 + .0045; L = []; en = lambda x, y, z: (CX + x, YC + y, zf + z - (x / .19) ** 2 * .035)
    def mas(P, F, esc=1.): P = np.asarray(P, float); U = uv('laton', .5 + (P[:, 0] - CX) * 6, .5 - (P[:, 1] - YC) * 6); L.append(parte(P, U, F, S_[:1].repeat(len(P), 0), 60, tela='laton'))
    S_ = PCI.cerca(np.array([[CX, YC, zf - .004]]))[2]
    if not ce:
        for x0, x1 in ((-.024, .024),): P = [en(x0, -.036, .004), en(x1, -.036, .004), en(x1, .036, .004), en(x0, .036, .004)]; mas(P, [[0, 1, 2], [0, 2, 3]])
        return L
    for sg in (-1, 1):
        y = .034; X = [(.004, 0), (.004, .016), (.007, .024), (.012, .030), (.016, .0355), (.022, y + .003), (.0285, .0345), (.031, .028), (.031, 0)]; C = [en(sg * x, q, .0015) for x, q in X] + [en(sg * x, -q, .0015) for x, q in X[::-1][1:-1]]; P, F = tuboL(C, .0030, 5, True); mas(P, F)
        x0, x1 = sg * .050, sg * .062; hh = HC / 2 + .0015; V = [en(x0, -hh, -.002), en(x0, -hh, .0035), en(x0, hh, .0035), en(x0, hh, -.002), en(x1, -hh, -.002), en(x1, -hh, .0035), en(x1, hh, .0035), en(x1, hh, -.002)]; F = np.array([[1, 5, 6], [1, 6, 2], [0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6], [0, 4, 5], [0, 5, 1], [2, 6, 7], [2, 7, 3]]); V = np.array(V); F = np.array([f if np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]) @ (V[f].mean(0) - V.mean(0)) > 0 else f[::-1] for f in F]); mas(V, F)
    P, F = tuboL([en(0, -.013, .004), en(0, .013, .004)], .0075, 8); mas(P, F); return L
# ================================================================= polainas
def pierna(sg): k = 'RL'[sg > 0]; to, ro = J['TO' + k], J['RO' + k]; return lambda y: np.array([mez(to[0], ro[0], (y - .1) / .435), y, np.interp(y, [.1, .2, .3, .4, .535], [-.066, -.075, -.078, -.066, -.02])])
def polainas(ce):
    L = []; FI = [(.420, .058, .064, -.002), (.392, .0655, .074, 0), (.386, .0672, .0762, 0), (.378, .0655, .0745, 0), (.350, .0640, .0745, -.002), (.310, .0605, .0715, -.004), (.265, .0570, .0665, -.004), (.225, .0555, .0630, -.001), (.190, .0580, .0665, .004), (.158, .0640, .0790, .010), (.133, .0690, .0890, .015), (.117, .0712, .0935, .018), (.118, .0675, .0890, .017), (.145, .0580, .072, .011)]
    if not ce: FI = [FI[i] for i in (0, 2, 5, 7, 9, 11)]
    n = 24 if ce else 9; m = len(FI); a = ang(n)
    for sg in (-1, 1):
        ej = pierna(sg); P = []
        for y, rx, rz, dz in FI:
            c = ej(y); ar = ida(y, .13, .15, .20, .27) * .0024 * np.sin(y * 230 + 2 * np.sin(a)) + ida(y, .23, .27, .36, .39) * .0012 * np.sin(a * 5 + y * 40); yy = y + .011 * np.cos(a) * (.2 - min(y, .2)) / .08; P.append(np.c_[c[0] + np.sin(a) * (rx + ar), np.broadcast_to(yy, n + 1), c[2] + dz + np.cos(a) * (rz + ar)])
        P = np.array(P).transpose(1, 0, 2); P[n] = P[0]; P = P.reshape(-1, 3); F = rejilla(n + 1, m); c = np.array([ej(.3)[0], .3, ej(.3)[2]]); N = np.cross(P[F[2, 1]] - P[F[2, 0]], P[F[2, 2]] - P[F[2, 0]]); F = F if N @ ((P[F[2]].mean(0) - c) * (1, 0, 1)) > 0 else F[:, ::-1]
        u = np.mod(sg * a / (2 * np.pi) + .5, 1.0001) if 0 else (a / (2 * np.pi) if sg > 0 else 1 - a / (2 * np.pi)); v = np.interp([f[0] for f in FI], [.117, .392], [.97, .03]); U = uv('polaina', np.repeat(u, m), np.tile(v, n + 1)); S = np.zeros((len(P), NH)); z = 'RL'[sg > 0] and ('2' if sg > 0 else '1'); pie = .62 * (1 - sm(.105, .185, P[:, 1])); S[:, IH['p' + z]] = pie; S[:, IH['k' + z]] = 1 - pie; L.append(parte(P, U, F, S, 55, tela='polaina'))   # lona dura: va con la caña; solo la lengüeta de abajo acompaña al pie
        if ce:   # botones de latón por fuera
            i0 = int(round(n * (.25 if sg > 0 else .75))); 
            for y in (.366, .322, .279, .238, .199, .160):
                j = np.interp(y, [f[0] for f in FI[1:12]][::-1], np.arange(1, 12)[::-1]); q = P.reshape(n + 1, m, 3); f0 = int(j); fr = lambda i: q[i, f0] * (1 - j + f0) + q[i, min(m - 1, f0 + 1)] * (j - f0); p = fr(i0); nn = un(np.array([sg, 0, .0])); sb = S.reshape(n + 1, m, NH)[i0]; L.append(boton(p, nn, .0062, sb[f0] * (1 - j + f0) + sb[min(m - 1, f0 + 1)] * (j - f0)))
    return L
def boton(p, n, r, s, k=7):
    t = un(np.cross(n, [0, 1, .01])); b = np.cross(n, t); a = np.arange(k) / k * 2 * np.pi; P = np.concatenate([p + n * h + (np.cos(a)[:, None] * t + np.sin(a)[:, None] * b) * r * q for h, q in ((-.001, 1), (.0022, .92))] + [[p + n * .0042]]); F = np.array([t_ for i in range(k) for t_ in ((i, (i + 1) % k, k + i), ((i + 1) % k, k + (i + 1) % k, k + i), (k + i, k + (i + 1) % k, 2 * k))]); F = afuera(P, F, p - n * .004); d = (P - p); return parte(P, uv('laton', .5 + (d @ t) / r * .4, .5 + (d @ b) / r * .4), F, np.tile(s, (len(P), 1)), 80, tela='laton')
# ================================================================= cuello marinero, camiseta y pañuelo: se tienden sobre la blusa ya formada
YH, ZH = 1.42, -.012   # centro desde donde se mira la tela
def tensa(bl):   # envolvente convexa de hombros, pecho y espalda más el cogote: una tela pesada se apoya en los puntos salientes y no entra en los pozos
    from scipy.spatial import ConvexHull; P = bl['P']; c = columna(.008, -.004, .058, .062, 1.60, 1.655)['P'][20:]; X = np.r_[P[(np.abs(P[:, 0] - CX) < .190) & (P[:, 1] > 1.255)], c]; H = ConvexHull(X); F = H.simplices.copy(); n = np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]); F[(n * H.equations[:, :3]).sum(1) < 0] = F[(n * H.equations[:, :3]).sum(1) < 0][:, ::-1]; return Sup(dict(P=X, F=F, S=np.zeros((len(X), NH))))
class Tendido:
    def __init__(s, bl): s.form = Sup(bl, columna(.008, .012, .058, .070, 1.50, 1.668)); s.tensa = tensa(bl); s.alisa(); s.pe = Sup(toma(CUE, saco & (gp[:, 1] > 1.0)), columna(.008, .012, .058, .070, 1.50, 1.668))
    def alisa(s):   # la envolvente sin aristas, en una tabla de ancho por ángulo
        from scipy.ndimage import gaussian_filter as gf; s.gx = np.linspace(-.18, .18, 49); s.ga = np.radians(np.arange(-30, 251, 4.)); x, a = np.meshgrid(s.gx, s.ga, indexing='ij'); R = s.punto(x, a, s.tensa)[2]; R = np.where(np.isfinite(R), R, .1); R = np.maximum(R, R[::-1]); b = R.copy()
        for _ in range(3): b = np.maximum(gf(b, (2., 2.4), mode='nearest'), R)
        s.R = gf(b, (1.4, 1.6), mode='nearest')
    def radio(s, x, al): from scipy.ndimage import map_coordinates as mc; x, al = np.broadcast_arrays(x, al); return mc(s.R, [np.interp(x, s.gx, np.arange(len(s.gx))), np.interp(al, s.ga, np.arange(len(s.ga)))], order=1)
    def punto(s, x, al, form=None): x, al = np.broadcast_arrays(np.asarray(x, float), np.asarray(al, float)); o = np.stack([CX + (x - 0) * .97, np.full(x.shape, YH), np.full(x.shape, ZH)], -1); d = np.stack([np.sign(x) * .02, np.sin(al), np.cos(al)], -1); r = (form or s.form).rayo(o.reshape(-1, 3), d.reshape(-1, 3), .34).reshape(x.shape); return o, un(d), r
RL = .155   # radio medio del torso: pasa de ángulo a largo de tela
def linea(P, n, cor=()):   # n puntos parejos sobre una quebrada, pasando por las esquinas
    P = np.array(P, float); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, l[-1], n)
    for c in cor: i = 1 + np.argmin(abs(t[1:-1] - l[c])); t[i] = l[c]
    return np.stack([np.interp(t, l, P[:, i]) for i in range(2)], 1), t
def cuelloMar(ce, te):   # borde de afuera tendido sobre la blusa, borde de adentro alrededor del cogote, y la tela empujada hacia afuera donde el cuerpo asoma
    g = np.radians; n = 41 if ce else 19; AF = [(.012, g(3) * RL), (.166, g(70) * RL), (.176, g(88) * RL), (.178, g(108) * RL), (.172, g(140) * RL), (.166, g(221) * RL), (0, g(221) * RL)]
    O_, t = linea(AF, n, (4, 5)); lo = t / t[-1]; esq = 1 + np.argmin(np.linalg.norm(O_[1:-1] - AF[5], axis=1)); o, D, r = te.punto(np.maximum(O_[:, 0], .0015), O_[:, 1] / RL, te.tensa); r = te.radio(O_[:, 0], O_[:, 1] / RL)
    for _ in range(6 if ce else 1): q = r.copy(); q[1:-1] = (r[:-2] + 2 * r[1:-1] + r[2:]) / 4; r = np.maximum(q, r - .002)
    O3 = o + D * (r + (.0062 if ce else .0170))[:, None]; O3[-1, 0] = CX
    zf = lambda x_, y_: te.tensa.rayo(np.array([[CX + x_, y_, ZH]]), np.array([[0, 0, 1.]]), .3)[0] + ZH + .009
    PI_ = np.array([(.002, 1.452, zf(.002, 1.452)), (.022, 1.50, zf(.022, 1.50)), (.046, 1.56, zf(.046, 1.56)), (.0655, 1.612, .062), (.0755, 1.645, .018), (.0735, 1.660, -.022), (.050, 1.664, -.058), (0, 1.664, -.074)]); lp = np.r_[0, np.cumsum(np.linalg.norm(np.diff(PI_, axis=0), axis=1))]; lp /= lp[-1]; kk = np.interp(lo, [0, .30, .40, .80, 1], [0, .52, .68, .90, 1]); Pi = np.stack([np.interp(kk, lp, PI_[:, i]) for i in range(3)], 1)
    for _ in range(3): Pi[1:-1] = (Pi[:-2] + 2 * Pi[1:-1] + Pi[2:]) / 4
    Pi += (CX, 0, 0); la = np.linalg.norm(Pi - O3, axis=1); D3 = un(Pi - O3); ta = un(np.diff(O3, axis=0)); sen = lambda d_, t_: np.linalg.norm(d_ - t_ * (d_ * t_).sum(-1, keepdims=True), axis=-1); s1 = np.r_[sen(D3[:-1], ta), 1]; s0 = np.r_[1, sen(D3[1:], ta)]; se = np.minimum(s1, s0); se[-1] = s0[-1]; se = np.clip(se, .3, 1)
    d = [0, .0, .010, .046, .16, .30, .43, .55, .66, .76, .85, .93, 1.] if ce else [0, .046, .35, .62, .84, 1.]; m = len(d); j46 = d.index(.046); tt = np.zeros((n, m))
    for j, q in enumerate(d): b46 = np.minimum(.046 / se / la, .80); tt[:, j] = np.minimum(q / se / la, .80 * q / .046) if j <= j46 else b46 + (1 - b46) * q
    X = O3[:, None] + (Pi - O3)[:, None] * tt[..., None]; og = np.stack([X[..., 0], np.full((n, m), YH), np.full((n, m), ZH)], -1); D_ = X - og; l_ = np.linalg.norm(D_, axis=-1); h = te.radio(X[..., 0] - CX, np.mod(np.arctan2(D_[..., 1], D_[..., 2]) + .6, 2 * np.pi) - .6); fl = np.full(m, .0085 if ce else .0170); fl[:2 if ce else 1] = .0062 if ce else .0095; e = np.maximum(0, h + fl - l_); e[:, -1] = 0
    for _ in range(3 if ce else 1):   # el empuje se reparte: la tela no marca los pozos ni los cortes de abajo
        q = np.pad(e, 1, mode='edge'); q = (q[:-2, 1:-1] + q[2:, 1:-1] + 4 * q[1:-1, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 8; q[:, -1] = 0; e = np.maximum(q, np.maximum(0, h + fl * .55 - l_)); e[:, -1] = 0
    P = og + un(D_) * (l_ + e)[..., None]
    if ce: P[:, 0] = P[:, 1] - un(D_)[:, 1] * .0055
    P[-1, :, 0] = CX; q = np.array(([-.012, 0] if ce else [0]) + [x if x <= .046 else .046 + (x) * .119 for x in d[2 if ce else 1:]]); vv = np.interp(q, [-.012, .05, .165], [0, .80, 1]); U = uv('cuello', np.repeat(lo, m), np.tile(vv, n)); L = []
    # donde el cuello es angosto (la punta de la V) la franja de los vivos se comprime con él
    for sg in (1, -1):
        X = P.copy(); X[..., 0] = CX + sg * np.maximum(0, X[..., 0] - CX); X = X.reshape(-1, 3); F = rejilla(n, m); F = afuera(X, F, np.array([CX, 1.42, 0])); S = pesosDe(X, te.pe, None, 3, F); L.append((X, F, S))
    X = np.r_[L[0][0], L[1][0]]; F = np.r_[L[0][1], L[1][1] + n * m]; S = np.r_[L[0][2], L[1][2]]; return [parte(X, np.r_[U, U], F, S, 75, tela='cuello')]
def camiseta(ce, te):
    nu, nv = (13, 11) if ce else (5, 4); L = []; P, U = [], []
    for j in range(nv):
        v = j / (nv - 1); 
        for i in range(nu):
            u = i / (nu - 1) * 2 - 1; an = np.radians(mez(55 + 11 * u * u, 8, v)); x = u * mez(.084, .012, v ** .9); o, d, r = te.punto(x, an); r = r if np.isfinite(r) else .15; P.append(o + d * (r + .0035)); U.append((i / (nu - 1), v))
    P = np.array(P); U = np.array(U); F = rejilla(nv, nu); F = afuera(P, F, np.array([CX, 1.42, 0])); L.append(parte(P, uv('camiseta', U[:, 0], U[:, 1]), F, pesosDe(P, te.pe, None, 2, F), 80, tela='camiseta'))
    # cogote: del borde de la cabeza para abajo, adentro de la camiseta
    H = CAB; w = une(H['P']); f = w[H['F']]; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); s = np.sort(e, 1); k, c = np.unique(s, axis=0, return_counts=True); bo = k[c == 1]; ix = {}; [ix.setdefault(a, i) for i, a in enumerate(w)]; PW = {a: H['P'][i] for a, i in ix.items()}; arriba = [b for b in bo if min(PW[b[0]][1], PW[b[1]][1]) > 1.785 and max(PW[b[0]][1], PW[b[1]][1]) < 1.9]; bo = [b for b in bo if max(PW[b[0]][1], PW[b[1]][1]) < 1.72]
    P, U, F, S = [], [], [], []; cz = .02
    for a, b in bo:
        q = [ix[a], ix[b]]; k = len(P); atr = (H['P'][q][:, 2].mean() < .0)   # la nuca toma piel limpia: en su borde la hoja está estirada
        for y in (0, 1, 2):
            for i in q: p = H['P'][i]; h = np.array([p[0], p[1], p[2]]); g_ = np.array([CX, 0, cz]); t = y / 2; r = (h - g_) * (1, 0, 1); X = g_ * (1, 0, 1) + r * (1 + .10 * t) + np.array([0, p[1] * (1 - t) + (1.545) * t, 0]); P.append(X); U.append(np.array([1292. + (p[0] - CX) * 750, 206. + 34 * t]) if atr else H['U'][i] + (np.array([1590., 285.]) - H['U'][i]) * (.03 + .22 * t)); s_ = H['S'][i] * (1 - t); s_ = s_ + 0; s_[IH['cu']] += t * .5; s_[IH['ch']] += t * .5; S.append(s_)
        F += [[k, k + 1, k + 2], [k + 1, k + 3, k + 2], [k + 2, k + 3, k + 4], [k + 3, k + 5, k + 4]]
    for a, b in arriba:   # pelo: sube del borde de la cabeza hasta adentro de la gorra
        q = [ix[a], ix[b]]; k = len(P)
        for y in (0, 1):
            for i in q: p = H['P'][i]; P.append(p + ((np.array([CX, 0, .047]) - p) * (.05, 0, .05) + (0, 1.875 - p[1], 0)) * y); U.append(H['U'][i]); S.append(H['S'][i])
        F += [[k, k + 1, k + 2], [k + 1, k + 3, k + 2]]
    P = np.array(P); F = np.array([f if np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]) @ ((P[f].mean(0) - (CX, 0, cz)) * (1, 0, 1)) > 0 else f[::-1] for f in F]); L.append(parte(P, U, F, S, None, tela='piel')); return L
def panuelo(ce, te):
    L = []; m = 7 if ce else 3; g = np.radians; zk = None
    def banda(C, A_, h, u0, u1, r, nm='panuelo', al=.0035):   # C: línea media en (x, ángulo), A_: medio ancho, h: despegue
        n = len(C); C = np.array(C, float); T_ = un(np.gradient(C, axis=0)); N_ = np.c_[-T_[:, 1], T_[:, 0]]; P = []
        for i in range(n):
            for j in range(m): t = j / (m - 1) * 2 - 1; q = C[i] + N_[i] * t * A_[i]; o, d, rr = te.punto(q[0], q[1] / RL); rr = rr if np.isfinite(rr) else .15; pl = al * (1 - t * t) + (.0016 * np.sin(t * 7 + i * .5) if ce else 0); P.append(o + d * (rr + h[i] + pl))
        P = np.array(P); F = rejilla(n, m); F = afuera(P, F, np.array([CX, 1.42, 0])); U = uv(r, np.tile(np.linspace(0, 1, m), n), np.repeat(np.linspace(u0, u1, n), m)); S = pesosDe(P, te.pe, None, 2, F); L.append(parte(P, U, F, S, 80, tela=nm)); return P, U, F, S
    n = 9 if ce else 4; KA = g(5.5)
    for sg in (-1, 1):   # tiras que salen de abajo del cuello
        t = np.linspace(0, 1, n); x = mez(.150, .010, t); a = np.interp(x, [.010, .05, .10, .150], [5.5, 22.5, 44, 68]); banda(np.c_[sg * x, g(a) * RL], mez(.021, .012, sm(.4, 1, t)), mez(.0005, .0075, sm(.2, 1, t)), 0, .36, 'panuelo')
        n2 = 8 if ce else 4; t = np.linspace(0, 1, n2); x = .006 + .034 * t ** .8 + .004 * np.sin(t * 3); y = mez(3.0, -47, t); P, U, F, S = banda(np.c_[sg * x, g(y) * RL], mez(.009, .0225, sm(0, .8, t)), mez(.012, .008, t), .38, 1, 'panuelo', al=.006)
        X = P.reshape(n2, m, 3); q = np.linspace(-1, 1, m) * sg; X[-1, :, 1] += .016 * q - .006; X[-2, :, 1] += .006 * q; L[-1]['P'] = X.reshape(-1, 3); L[-1]['P'][:, 2] += .0015 * sg; L.append(revista(L[-1]['P'], U, F, S, .0022, 'nudo', filo=80, tela='panuelo'))
    o, d, r = te.punto(.0, KA); c = o + d * (r + .014); k, l = (10, 7) if ce else (6, 4); P, U = [], []
    for i in range(l + 1):
        f = np.pi * i / l
        for j in range(k + 1): a = 2 * np.pi * j / k; q = 1 + (.05 * np.sin(a * 3 + f * 2) if ce else 0); P.append(c + np.array([np.sin(f) * np.cos(a) * .0190 * q, np.cos(f) * .0205, np.sin(f) * np.sin(a) * .0150 * q])); U.append((j / k, i / l))
    P = np.array(P); U = np.array(U); F = rejilla(l + 1, k + 1); F = afuera(P, F, c); L.append(parte(P, uv('nudo', U[:, 0], U[:, 1]), F, np.tile(te.pe.cerca(c[None] - [0, 0, .014])[2], (len(P), 1)), 90, tela='panuelo')); return L
# ================================================================= parche de la manga izquierda
def parche(ce, bl):
    if not ce: return []   # de lejos va pintado
    s = Sup(bl); h, c = np.array([J['shL'][0], J['shL'][1], -.02]), np.array(J['coL']); d = un(c - h); q = h + d * .125; af = un(np.cross(d, [0, 0, -1.])); af = af if af[0] > 0 else -af; af = un(af + np.array([0, 0, .42])); la = un(np.cross(d, af)); la = la if la[2] > 0 else -la; n = 9; a_, b_ = .037, .044; P, U = [], []
    for j in range(n):
        for i in range(n): u, v = i / (n - 1), j / (n - 1); p = q + la * (1 - 2 * u) * a_ * 1 + d * (v * 2 - 1) * b_ - af * .10; r = s.rayo(p[None], af[None], .3)[0]; P.append(p + af * ((r if np.isfinite(r) else .15) + .0022)); U.append((u, v))
    P = np.array(P); U = np.array(U); F = rejilla(n, n); F = F if np.cross(P[F[0, 1]] - P[F[0, 0]], P[F[0, 2]] - P[F[0, 0]]) @ af > 0 else F[:, ::-1]
    # recorte: pentágono con la punta para abajo
    u, v = U[F].mean(1).T; F = F; return [parte(P, uv('parche', U[:, 0], U[:, 1]), F, pesosDe(P, s, None, 0), 80, tela='parche')]
# ================================================================= gorra
GY, GZ, GI = 1.826, .047, np.radians(7.5)   # borde de abajo de la banda, centro y cuánto levanta adelante
def cabezaR(n=72):   # contorno de la cabeza donde calza la banda, sin orejas
    P = CAB['P']; sup = Sup(CAB); a = np.arange(n) / n * 2 * np.pi; R = []
    for t in a:
        d = np.array([np.sin(t), 0, np.cos(t)]); v = [sup.rayo(np.array([CX, y + (np.cos(t)) * .02, GZ])[None], d[None], .16)[0] for y in (1.80, 1.812, 1.825, 1.835)]; v = [q for q in v if np.isfinite(q)]; R.append(max(v) if v else np.nan)
    R = np.array(R); g = np.degrees(a); g = np.where(g > 180, 360 - g, g); R[(g > 78) & (g < 128)] = np.nan; ok = np.isfinite(R); R = np.interp(np.arange(n), np.where(ok)[0], R[ok], period=n); return a, R
aR, RR = cabezaR(); H_ = np.c_[CX + np.sin(aR) * RR, GZ + np.cos(aR) * RR]; O2g = np.array([CX, GZ])
from scipy.spatial import ConvexHull as _CH; _h = H_[_CH(H_).vertices]; lo, hi = _h.min(0), _h.max(0); GX0, GZ0 = (hi + lo) / 2; GA, GB = (hi - lo) / 2 + .0055   # elipse que envuelve
def gorra(ce, texto=None):
    n = 48 if ce else 18; a = ang(n); c, s = np.cos(a), np.sin(a); e = 2 / 2.15; ex, ez = np.sign(s) * abs(s) ** e, np.sign(c) * abs(c) ** e; L = []
    def aro(sale, y, f=1.): return np.c_[GX0 + ex * (GA * f + sale), np.broadcast_to(y, n + 1), GZ0 + ez * (GB * f + sale)]
    def pone_(P): P = np.array(P, float); z = P[..., 2] - GZ0; y = P[..., 1]; o = P.copy(); o[..., 1] = GY + y * np.cos(GI) + z * np.sin(GI); o[..., 2] = GZ0 + z * np.cos(GI) - y * np.sin(GI); return o
    def pieza(FI, U, F_, tela, filo=60): P = pone_(np.array(FI).transpose(1, 0, 2)); P[n] = P[0]; m = len(FI); P = P.reshape(-1, 3); F = rejilla(n + 1, m); F = afuera(P, F, np.array([GX0, GY - .05, GZ0])); L.append(parte(P, U, F, solo('hd', len(P)), filo, tela=tela)); return P
    HB = .062; ha = a / (2 * np.pi)   # 0 adelante; crece hacia la izquierda del hombre
    # banda: media vuelta de adelante con letras y media de atrás lisa. La hoja de adelante va de derecha a izquierda del hombre, que es como la lee quien lo mira
    FI = [aro(-.019, .004), aro(-.0005, 0), aro(.0015, .0025), aro(.0022, HB * .5), aro(.0015, HB)] if ce else [aro(-.008, .002), aro(.001, 0), aro(.001, HB)]; y = [.0, 0, .04, .5, 1] if ce else [0, 0, 1]; m = len(FI); P = pone_(np.array(FI).transpose(1, 0, 2)); P[n] = P[0]
    q = n // 4; lados = [(np.r_[np.arange(n - q, n), np.arange(0, q + 1)], 'banda'), (np.arange(q, n - q + 1), 'bandab')]
    for ix, r in lados: X = P[ix].reshape(-1, 3); k = len(ix); u = np.repeat(np.linspace(0, 1, k), m); F = afuera(X, rejilla(k, m), np.array([GX0, GY - .05, GZ0])); L.append(parte(X, uv(r, u, 1 - np.tile(y, k)), F, solo('hd', len(X)), 60, tela='banda'))
    # plato: sale en voladizo apenas arriba de la banda y cierra en una bóveda blanda, caída atrás y a la derecha
    PE = [(.001, HB - .001), (.0045, HB + .004), (.0130, HB + .015), (.0225, HB + .0275), (.0310, HB + .0385), (.0345, HB + .0460), (.0325, HB + .0535), (.0240, HB + .0610), (.0090, HB + .0665)] if ce else [(.001, HB), (.018, HB + .021), (.0345, HB + .045), (.024, HB + .061), (.007, HB + .067)]
    TA = [.86, .62, .36, .12, .002] if ce else [.55, .01]; cae = lambda f, h: -h * (.0085 * np.sin(a) * -1 * .5 + .0085 * (1 - c) * .5 + .0030 * np.sin(a * 3 + 1) * f + (.0024 * np.sin(a * 8 + 2) * f if ce else 0)); FI = []; hs = []
    for sa, y_ in PE: h = max(0, (y_ - HB) / .067); FI.append(aro(sa + (.0010 * np.sin(a * 9 + 1) if ce else 0) * h, y_ + cae(1, h))); hs.append(y_)
    np_ = len(FI); nc = 6 if ce else 3   # el plato se parte: pared (con el emblema) y tapa
    UA = np.array([0] + list(np.cumsum(np.hypot(*np.diff(np.array(PE), axis=0).T)))); UA /= UA[-1]
    pieza(FI, uv('pared', np.repeat((a / (2 * np.pi)), np_), np.tile(1 - UA, n + 1)), None, 'pared', 80)
    FT = [FI[-1]] + [aro(.006 * f, HB + .0665 + .0045 * (1 - f * f) - .0030 * np.exp(-(f / .3) ** 2) + cae(f, 1.0) * (.35 + .65 * f), f) for f in TA]; k = [1.0] + TA; pieza(FT, uv('tapa', .5 + np.outer(s, k).ravel() * .49, .5 - np.outer(c, k).ravel() * .49), None, 'tapa', 80)
    # emblema bordado, aplicado sobre el frente del plato
    if ce:
        nu, nv = 7, 7; aa = np.radians(np.linspace(-14.5, 14.5, nu)); hh = np.linspace(4.75, 1.05, nv); P = []
        FIa = np.array(FI); 
        for h in hh:
            for t in aa: j = int(np.floor(min(h, np_ - 1.001))); f = h - j; i = (t / (2 * np.pi) % 1) * n; i0 = int(i); fi = i - i0; g_ = lambda jj: FIa[jj, i0] * (1 - fi) + FIa[jj, (i0 + 1) % n] * fi; P.append(g_(j) * (1 - f) + g_(j + 1) * f)
        P = pone_(np.array(P)); F = rejilla(nv, nu); F = afuera(P, F, np.array([GX0, GY - .02, GZ0])); N = np.zeros_like(P); N[F.ravel()] = normales(P, F).reshape(-1, 3); P = P + N * .0013; UV = np.array([(i / (nu - 1), j / (nv - 1)) for j in range(nv) for i in range(nu)]); L.append(parte(P, uv('ancla', UV[:, 0], UV[:, 1]), F, solo('hd', len(P)), 80, tela='ancla'))
    # cinta: lazo chato y dos puntas en cola de golondrina, detrás de la oreja izquierda
    t0 = np.radians(112); b = pone_(np.array([[GX0 + np.sin(t0) * (GA + .004), HB * .45, GZ0 + np.cos(t0) * (GB + .004)]]))[0]; nl = 7 if ce else 3
    for q, (dir_, la, an, ba) in enumerate((((.90, -.22, -.38), .098, .0135, .010), ((.62, -.66, -.42), .105, .0135, -.006))):
        d = un(np.array(dir_)); up = un(np.cross(np.cross(d, [0, 1., 0]), d)); no = un(np.cross(d, up)); P, U = [], []; tt = np.linspace(0, 1, nl)
        for t in tt:
            for j, w in enumerate((-1, 0, 1)): ex_ = la * t - (0 if w else .020 * sm(.75, 1, t)) + (.006 * w if t == 1 else 0); P.append(b + d * ex_ + up * (w * an * (.75 + .35 * t) + ba * t) + no * (.007 * np.sin(t * 5 + q) * t + .0025 * (1 - w * w)) + np.array([0, -.020 * t * t, 0])); U.append((t, (w + 1) / 2))
        P = np.array(P); U = np.array(U); F = rejilla(nl, 3); F = F if np.cross(P[F[0, 1]] - P[F[0, 0]], P[F[0, 2]] - P[F[0, 0]]) @ np.array([0, 0, 1.]) > 0 else F[:, ::-1]; P2 = parte(P, uv('cintag', U[:, 0], U[:, 1]), F, solo('hd', len(P)), 80, tela='cintag'); L.append(P2); L.append(parte(P - no * np.sign(no[2] or 1) * .0012, P2['U'], F[:, ::-1], P2['S'], 80, tela='cintag'))
    if ce: L.append(boton(b + np.array([.0005, 0, 0]), un(np.array([np.sin(t0), 0, np.cos(t0)])), .010, solo('hd', 1)[0], 8)); L[-1]['tela'] = 'cintag'; L[-1]['U'] = uv('cintag', np.linspace(0, .2, len(L[-1]['P'])), .5)
    return L
# ================================================================= armado
def arma(ce):
    bl = blusa(ce); te = Tendido(bl); L = [bl, *punos(ce), pantalon(ce), botines(ce), faldon(ce), *cinturon(ce), *polainas(ce), *cuelloMar(ce, te), *camiseta(ce, te), *panuelo(ce, te), *parche(ce, bl), *gorra(ce)]
    for m in L:   # lo que toca el cinturón se mueve con él
        if m['tela'] in ('blusa', 'faldon'): k = (np.abs(m['P'][:, 0] - CX) < .235) & (np.abs(m['P'][:, 1] - YC) < .11); q = 1 - sm(.045, .11, np.abs(m['P'][k, 1] - YC)); m['S'] = m['S'].copy(); m['S'][k] += (PCI.cerca(m['P'][k])[2] - m['S'][k]) * q[:, None]
    return esconde(bl, L, ce)
def cose(L):   # normales por esquina y vértices repetidos donde hay filo o cambia el desplegado
    O = dict(P=[], N=[], U=[], S=[], F=[]); k = 0; cuenta = {}
    for m in L:
        F = m['F']; a = np.linalg.norm(np.cross(m['P'][F[:, 1]] - m['P'][F[:, 0]], m['P'][F[:, 2]] - m['P'][F[:, 0]]), axis=1) > 1e-10; F = F[a]; N = normales(m['P'], F, m['filo']).reshape(-1, 3); v = F.ravel(); N = un((m['P'][v] - (CX, 0, .02)) * (1, 0, 1)) if m['tela'] == 'piel' else N; N = np.nan_to_num(un(N)); key = np.c_[v, np.round(N * 40).astype(int)]; _, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); O['P'].append(m['P'][v[i]]); O['N'].append(N[i]); O['U'].append(m['U'][v[i]]); O['S'].append(m['S'][v[i]]); O['F'].append(inv.reshape(-1, 3) + k); k += len(i); cuenta[m['tela']] = cuenta.get(m['tela'], 0) + len(F)
    return {q: np.concatenate(O[q]) for q in O}, cuenta
def cuatro(S):   # los cuatro huesos que más pesan, en bytes que suman 255
    o = np.argsort(-S, 1)[:, :4]; w = np.take_along_axis(S, o, 1); w = np.where(w < .012, 0, w); w /= w.sum(1, keepdims=True); b = np.floor(w * 255).astype(int); b[:, 0] += 255 - b.sum(1); return np.where(b > 0, o, 0).astype('u1'), b.astype('u1')
if __name__ == '__main__':
    B, C = b'', {}
    def mete(a): global B; q = len(B); b = a.tobytes(); B += b + b'\0' * (-len(b) % 4); return q
    MA = {}
    for nom, ce in (('m_gmar', True), ('m_gmar3', False)):
        L = arma(ce); L = [m for m in L if m['tela'] in os.environ['SOLO'].split(',')] if 'SOLO' in os.environ else L; M, cu = cose(L); MA[nom] = (L, M); P, N, U, S, F = (M[k] for k in 'PNUSF'); lo = P.min(0); es = np.ptp(P, 0); jj, ww = cuatro(S); uu = np.c_[U[:, 0] / W, 1 - U[:, 1] / W]; print(nom, len(F), 'triángulos', len(P), 'vértices', cu)
        C[nom] = dict(p=[dict(n='raiz', pa=None, t=[0, 0, 0], q=[0, 0, 0, 1], m=[dict(m='c', n=len(P), k=len(F) * 3, lo=[round(float(x), 5) for x in lo], es=[round(float(x), 6) for x in es], P=mete(np.round((P - lo) / es * 65535).astype('<u2')), N=mete(np.round(N * 127).astype('i1')), C=mete(np.tile(np.array([255, 0, 0], 'u1'), (len(P), 1))), I=mete(F.astype('<u2')), U=mete(np.round(uu * 32767).astype('<i2')), um=1, J=mete(jj), W=mete(ww))])], tri=len(F))
        if AR.vista: os.makedirs(AR.vista, exist_ok=True); H = dict(CAB); mn = [m for m in PZ if len(m['F']) == 468]; XP, XU, XF, XN = [P], [U], [F], [N]; k = len(P)
        if AR.vista:
            for h in [CAB] + mn: XP.append(h['P']); XU.append(h['U']); XF.append(h['F'] + k); k += len(h['P']); nn = np.zeros_like(h['P']); nn[h['F'].ravel()] = normales(h['P'], h['F']).reshape(-1, 3); XN.append(nn)
            XU = np.concatenate(XU); json.dump(dict(P=np.concatenate(XP).tolist(), N=np.concatenate(XN).tolist(), U=np.c_[XU[:, 0] / W, 1 - XU[:, 1] / W].tolist(), F=np.concatenate(XF).tolist()), open(AR.vista + '/%s.json' % nom, 'w'))
    os.makedirs(A + '/assets/guardiamarina', exist_ok=True); open(A + '/assets/guardiamarina/guardiamarina.bin', 'wb').write(B); json.dump(C, open(A + '/assets/guardiamarina/guardiamarina.json', 'w'), separators=(',', ':')); print(len(B), 'bytes')
    if not AR.sin_laminas: import guardiamarina_lamina as LA; LA.pinta(sys.modules['__main__'], MA['m_gmar'][0], AR.texto)
