#!/usr/bin/env python3
"""Los cuatro soldados chilenos (Tripo, una sola generación: recursos/equipo_chileno/) -> cuerpos para el esqueleto de 47 huesos, assets/chile/.
   1) node tools/plancha_leer.cjs plancha.glb DIR   2) python3 -I tools/soldados_chile.py DIR   3) lo mismo con «completo» al final: malla y textura enteras a modelos/ (src/23_cercania.js)
   Separa, pone de frente a +z con 1,94 de alto, mide brazos y piernas, marca mochila y equipo rígido, corrige insignias y hornea cinco cuerpos (el quinto es el
   enfermero sin brazal, con otra cara, para la infantería sin mochila)."""
import os, sys, numpy as np
from PIL import Image
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ)
from horno import Horno, muestras, reduce
from scipy.spatial import cKDTree
D = sys.argv[1]; COMP = 'completo' in sys.argv; SAL = {}; P = np.fromfile(D + '/pos.f32', 'f4').reshape(-1, 3).astype(float); UV = np.fromfile(D + '/uv.f32', 'f4').reshape(-1, 2); I = np.fromfile(D + '/idx.u32', 'u4').reshape(-1, 3); im = np.asarray(Image.open(D + '/tex.png').convert('RGB')).astype(np.float32); cz = P[I].mean(1)[:, 2]
#          franja z     escala  centro  cuello  boca (x, y)      triángulos
B = {'s_ChileA': (.262, .5, 4.151, -1.5627, 1.62, (-.023, 1.697), 2700), 's_ChileB': (.006, .255, 4.0918, -.5151, 1.605, (-.02, 1.675), 2500), 's_ChileC': (-.252, -.006, 4.1472, .5166, 1.62, (.017, 1.693), 2900), 's_ChileD': (-.5, -.262, 4.1519, 1.5595, 1.62, (.015, 1.693), 2700), 's_ChileE': (-.5, -.262, 4.1519, 1.5595, 1.62, (.015, 1.693), 2700)}
GIRO = {'s_ChileA': 10.3, 's_ChileB': 11.8, 's_ChileC': -8.4, 's_ChileD': -12.1, 's_ChileE': -12.1}   # venían algo girados de cintura
ZC = -.045; ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); H = Horno(os.path.join(os.path.dirname(AQ), 'assets', 'chile'), 68); INF = {}
def seg(p, a, b): d = b - a; L = np.linalg.norm(d); t = (p - a) @ d / L; return t, np.linalg.norm(p - a - np.clip(t, 0, L)[:, None] * d / L, axis=1), L
for k, (z0, z1, esc, cx, cue, boca, tri) in B.items():
    F = I[(cz > z0) & (cz < z1)]; Q = np.stack([-P[:, 2] * esc - cx, P[:, 1] * esc, P[:, 0] * esc + ZC], 1); Q[:, 1] -= Q[np.unique(F), 1].min()
    g_ = np.radians(GIRO[k]); co_, si_ = np.cos(g_), np.sin(g_); Q = np.stack([Q[:, 0] * co_ + Q[:, 2] * si_, Q[:, 1], -Q[:, 0] * si_ + Q[:, 2] * co_], 1); boca = (boca[0] * co_ + .085 * si_, boca[1]); T = Q[F]; V = Q[np.unique(F)]
    J = {'neck': [0, cue], 'top': 1.96, 'cab': .32, 'headW': .2, 'headD': .24, 'headZ': .03}; sep = {}; S = {}
    for s, c in ((1, 'L'), (-1, 'R')):
        # hueco entre el brazo y el costado (o el equipo), altura por altura
        G = {}
        for y in np.arange(.86, 1.46, .02):
            x = np.sort(V[(abs(V[:, 1] - y) < .01) & (V[:, 0] * s > .13) & (V[:, 2] > -.17), 0] * s); x = x[x < .5]
            if len(x) > 9: g = np.diff(x); i = g.argmax(); G[round(y, 2)] = ((x[i] + x[i + 1]) / 2, g[i])
        ys = sorted(G); ax = max(y for y in ys if G[y][1] > .012); sx = np.array([G[y][0] for y in ys if y <= ax and G[y][1] > .012]); sy = np.array([y for y in ys if y <= ax and G[y][1] > .012])
        sep[c] = (sy, sx, ax); br = V[(V[:, 0] * s > np.interp(V[:, 1], sy, sx)) & (V[:, 1] < ax) & (V[:, 1] > .8) & ~((V[:, 2] < -.17) & (V[:, 0] * s < .3))]
        pt = br[br[:, 1] < br[:, 1].min() + .03].mean(0); so = np.array([s * .178, 1.497, ZC]); u = so - pt; u /= np.linalg.norm(u); t = (br - pt) @ u; cen = lambda a: br[abs(t - a) < .015].mean(0)
        mu = cen(.185); L = np.linalg.norm(so - pt); el = cen(.185 + (L - .185) * .47); J['sh' + c] = [round(float(so[0]), 4), 1.497]; S[c] = (so, el, mu, pt)
        for n, v in (('el', el), ('ha', mu)): J[n + c] = [round(float(v[0]), 4), round(float(v[1]), 4)]
        for n, v in (('co', el), ('mu', mu), ('de', pt - [0, .004, 0])): J[n + c] = [round(float(q), 4) for q in v]
        pi = lambda y: V[(abs(V[:, 1] - y) < .02) & (V[:, 0] * s > .015) & (V[:, 0] * s < .24)][:, 0]; m = lambda y: float((pi(y).min() + pi(y).max()) / 2); xa, xb = m(.68) if k != 's_ChileC' else s * .118, m(.16); f = (xa - xb) / .52
        for n, y in (('hp', .8), ('kn', .4), ('an', 0)): J[n + c] = [round(xb + f * (y - .16), 4), y]
    print(k, 'axila', sep['L'][2], sep['R'][2], {q: J[q] for q in ('coL', 'muL', 'deL', 'coR', 'muR', 'hpL', 'anL')}); INF[k] = (J, sep, S, boca)
    def esbrazo(p, c): sy, sx, ax = sep[c]; s = 1 if c == 'L' else -1; return (p[:, 0] * s > np.interp(p[:, 1], sy, sx)) & (p[:, 1] < ax)
    # más triángulos (y más textura) donde se mira: la cara y las manos
    def agr(p):
        r = p.copy(); e = np.ones(len(p)); m = (p[:, 1] > 1.6) & (p[:, 2] > -.17); w = ss(p[:, 1], 1.6, 1.66) * m * .75; c0 = np.array([0, 1.6, 0]); r = c0 + (p - c0) * (1 + w)[:, None] if m.any() else r; r[~m] = p[~m]; e = 1 + w
        for c in 'LR': b = esbrazo(p, c) & (p[:, 1] < 1.2); _, el, mu, pt = S[c]; t = (p - mu) @ ((pt - mu) / np.linalg.norm(pt - mu)); w = ss(t, -.02, .05) * b * 1.; r = np.where(b[:, None], mu + (p - mu) * (1 + w)[:, None], r); e = np.where(b, 1 + w, e)
        return r, e
    if not COMP: Ta, E = agr(T.reshape(-1, 3)); Vr, Fr = reduce(Ta.reshape(-1, 3, 3), tri, 2e-5); tr = cKDTree(Ta); d, i = tr.query(Vr, k=3); w = 1 / (d + 1e-6); w /= w.sum(1)[:, None]; To = T.reshape(-1, 3); Vo = sum(w[:, j:j + 1] * (To[i[:, j]] + (Vr - Ta[i[:, j]]) / E[i[:, j]][:, None]) for j in range(3))
    def color(t, b):
        u = np.einsum('ij,ijk->ik', b, UV[F][t]); c = im[np.clip((u[:, 1] % 1 * 2048).astype(int), 0, 2047), np.clip((u[:, 0] % 1 * 2048).astype(int), 0, 2047)].copy(); p = np.einsum('ij,ijk->ik', b, T[t]); x, y, z = p.T; tela = np.array([104., 99., 88.]); rg = np.random.default_rng(4); L = c.mean(1)
        sat = c.max(1) - c.min(1)
        if k in ('s_ChileA', 's_ChileB'):   # parche del brazo: bandera chilena, con la estrella hacia el frente
            so, el, _, _ = S['L']; ej = (so - el) / np.linalg.norm(so - el); lado = esbrazo(p, 'L') | (x > .235); q = p[lado & (sat > 60) & (y > 1.34) & (y < 1.5)]; ce = np.median(q, 0); print('  parche', len(q), ce.round(3))
            cer = lado & (np.linalg.norm(p - ce, axis=1) < .085) & (y > 1.3); m = cer & (sat > 26); c[m] = tela * (.93 + rg.random(m.sum()) * .14)[:, None]
            v = np.cross(ej, [1., 0, 0]); v /= np.linalg.norm(v); v *= np.sign(v[2]); a, h = (p - ce) @ v, (p - ce) @ ej; m = cer & (abs(a) < .036) & (abs(h) < .025); c[m] = np.where((h[m] > 0)[:, None], [205, 203, 196], [158, 34, 32]); az = m & (h > 0) & (a > .012); c[az] = [30, 52, 104]; an = np.arctan2(h - .0125, a - .024); r = np.hypot(h - .0125, a - .024); es = az & (r < .0095 * (.45 + .55 * abs(((an * 5 / (2 * np.pi)) + .25) % 1 * 2 - 1))); c[es] = [225, 224, 218]
        if k == 's_ChileB':   # escarapela de la gorra: estrella blanca sobre azul, con aro dorado
            q = p[(sat > 90) & (y > 1.83) & (y < 1.885) & (z > .02) & (c[:, 1] > 110)]; print('  escarapela', len(q), q.mean(0).round(3)); a, h = x - np.median(q[:, 0]), y - 1.86; r = np.hypot(a, h); f = z > 0; an = np.arctan2(a, h); c[f & (r < .034)] = [186, 142, 52]; c[f & (r < .026)] = [28, 44, 92]; c[f & (r < .023 * (.42 + .58 * abs((an * 5 / (2 * np.pi)) % 1 * 2 - 1)))] = [226, 224, 216]
        piel = (c[:, 0] > c[:, 1] * 1.13) & (c[:, 0] > c[:, 2] * 1.3) & (L > 45) & ((y > 1.6) & (y < 1.86) & (abs(x) < .12) & (z > -.13) | esbrazo(p, 'L') | esbrazo(p, 'R'))
        bz = lambda A, n, o, e: c.__setitem__(slice(None), np.where(((abs(x - boca[0]) < A) & (y > boca[1] + .009 - abs(x - boca[0]) * .18) & (y < boca[1] + .024 - abs(x - boca[0]) * .2) & (z > .04))[:, None], c * (1 - o) + np.array(n) * o * (.8 + rg.random(len(c)) * .4)[:, None], c))
        if k == 's_ChileE':   # sin brazal, piel más curtida y bigote
            m = esbrazo(p, 'L') & (y > 1.2) & (y < 1.44) & (L > 118) | (x > .27) & (y > 1.3) & (y < 1.46) & (L > 118) | esbrazo(p, 'L') & (y > 1.2) & (sat > 48); c[m] = tela * (.9 + rg.random(m.sum()) * .16)[:, None]; c[piel] *= [.86, .8, .74]; bz(.03, (38, 28, 22), .78, 0)
        if k == 's_ChileC': c[piel] *= [.95, .91, .86]
        if k == 's_ChileD': c[piel] *= [1.03, 1.02, 1.0]
        if k == 's_ChileB': bz(.026, (62, 46, 34), .6, 0)
        return np.clip(c * 1.06, 0, 255)
    if COMP:   # sin reducir ni volver a hornear: la textura de 2048 del modelo, con las mismas correcciones texel por texel
        SAL[k] = (Q, F); it = 1 if k == 's_ChileE' else 0; X, Y, TT, BB = [], [], [], []
        for q in range(len(F)):
            uv = UV[F[q]] * 2048 - .5; x0, y0 = np.floor(uv.min(0)).astype(int); x1, y1 = np.ceil(uv.max(0)).astype(int); d = (uv[1, 0] - uv[0, 0]) * (uv[2, 1] - uv[0, 1]) - (uv[2, 0] - uv[0, 0]) * (uv[1, 1] - uv[0, 1])
            if abs(d) < 1e-9 or x1 - x0 > 900: continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); b1 = ((gx - uv[0, 0]) * (uv[2, 1] - uv[0, 1]) - (uv[2, 0] - uv[0, 0]) * (gy - uv[0, 1])) / d; b2 = ((uv[1, 0] - uv[0, 0]) * (gy - uv[0, 1]) - (gx - uv[0, 0]) * (uv[1, 1] - uv[0, 1])) / d; e = .75 * max(np.ptp(uv[:, 0]), np.ptp(uv[:, 1]), 1) / abs(d); ok = (b1 >= -e) & (b2 >= -e) & (b1 + b2 <= 1 + e)
            X.append(gx[ok] % 2048); Y.append(gy[ok] % 2048); TT.append(np.full(ok.sum(), q)); BB.append(np.stack([1 - b1 - b2, b1, b2], -1)[ok])
        X, Y, TT, BB = map(np.concatenate, (X, Y, TT, BB)); BB = np.clip(BB, 0, 1); BB /= BB.sum(1)[:, None]
        TEXS = globals().setdefault('TEXS', {}); TEXS.setdefault(it, np.clip(im * 1.06, 0, 255)); TEXS[it][Y, X] = color(TT, BB); print(k, 'texeles', len(X)); continue
    sp, sn, c = muestras(T, color, 700000); Va, _ = agr(Vo); H.pon(k, Vo, Fr, sp, sn, c, 1, Va, .25)
def abajo(k, p, s):   # lo que cuelga más abajo del faldón: mango de la pala y portamapas
    x, y, z = p[:, 0] * s, p[:, 1], p[:, 2]; b = (y <= .86) & (s > 0)
    return b & {'s_ChileA': (y > .56) & (x > .16) & (z < -.13), 's_ChileC': (y > .56) & (x > .22), 's_ChileB': (y > .78) & (z > .03)}.get(k, y > 9)
def extra(k, p, orden, r):
    J, sep, S, boca = INF[k]; n = len(p); JI = np.zeros((n, 4), 'u1'); W = np.zeros((n, 4)); bra = np.zeros(n)
    for c, (ia, ie, im_) in (('R', (3, 4, 5)), ('L', (6, 7, 8))):
        s = 1 if c == 'L' else -1; sy, sx, ax = sep[c]; so, el, mu, pt = S[c]; bajo = p[:, 1] < ax - .01; ab = p[:, 0] * s > np.interp(p[:, 1], sy, sx); t1, d1, L1 = seg(p, so, el); t2, d2, L2 = seg(p, el, mu); moch = (p[:, 2] < -.17) & (abs(p[:, 0]) < .3)
        hom = ss(t1, -.015, .1) * (p[:, 0] * s > .12) * ss(p[:, 0] * s, .13, .19); tot = np.where(bajo, ab * np.where(p[:, 1] > ax - .06, np.maximum(ss(t1, -.015, .1), .5), 1.), hom) * ~moch
        t3 = (p - mu) @ ((pt - mu) / np.linalg.norm(pt - mu)); wm = ss(t3, -.012, .022); we = ss(t2 / L2, -.16, .16) * (t1 > L1 * .5); m = tot > .004; w3 = np.stack([(1 - we), we * (1 - wm), wm], 1) * tot[:, None]; w3[:, 1] = tot - w3[:, 0] * (1 - wm) - tot * wm; w3[:, 0] *= 1 - wm; JI[m, :3] = [ia, ie, im_]; W[m, :3] = np.clip(w3[m], 0, 1); bra = np.maximum(bra, tot)
    # 9 mochila, 10 equipo que cuelga del cinturón: van rígidos
    W[:, 3] = 0; libre = bra < .02; JI[libre & (p[:, 2] < -.165) & (p[:, 1] > 1.12) & (abs(p[:, 0]) < .3), 3] = 9 if k in ('s_ChileA', 's_ChileC') else 0
    for s, c in ((1, 'L'), (-1, 'R')):
        ch, ca = J['hp' + c][0], J['an' + c][0]; xl = ca + (ch - ca) * p[:, 1] / .8; lej = np.hypot(p[:, 0] - xl, p[:, 2] - ZC) > .135; JI[libre & (p[:, 0] * s > .13) & (JI[:, 3] == 0) & ((p[:, 1] > .86) & (p[:, 1] < 1.2) & (p[:, 0] * s > .205) | abajo(k, p, s) & lej), 3] = 10
    r['J'] = H.mete(JI); r['W'] = H.mete(np.round(W * 255).astype('u1')); r['nv'] = 1; r['SG'] = r['I']; r['sg'] = r['k']
    ci = np.zeros((n, 3), 'u1'); ci[:, 0] = np.where((p[:, 1] < cue_(k)) & (p[:, 1] > .1) & (JI[:, 3] == 0), 255, 0); return ci
cue_ = lambda k: INF[k][0]['neck'][1] - .07
if COMP:   # -> modelos/soldados_chile.bin y sus dos texturas (la segunda, para el quinto cuerpo)
    import json
    class Bolsa:
        bin = b''
        def mete(s, a): o = len(s.bin); b = a.tobytes(); s.bin += b + b'\0' * (-len(b) % 4); return o
    H = Bolsa(); NO = np.fromfile(D + '/nor.f32', 'f4').reshape(-1, 3).astype(float); J_ = {}; M_ = os.path.join(os.path.dirname(AQ), 'modelos')
    for k, (Q, F) in SAL.items():
        u, inv = np.unique(F, return_inverse=True); p = Q[u]; g_ = np.radians(GIRO[k]); co_, si_ = np.cos(g_), np.sin(g_); n = np.stack([-NO[u, 2], NO[u, 1], NO[u, 0]], 1); n = np.stack([n[:, 0] * co_ + n[:, 2] * si_, n[:, 1], -n[:, 0] * si_ + n[:, 2] * co_], 1); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]; lo, es = p.min(0), np.ptp(p, 0); uv = UV[u] % 1
        r = {'n': len(u), 'k': F.size, 't': int(k == 's_ChileE'), 'lo': lo.round(6).tolist(), 'es': es.round(6).tolist(), 'P': H.mete(np.round((p - lo) / es * 65535).astype('<u2')), 'N': H.mete(np.round(n * 127).astype('i1')), 'U': H.mete(np.round(uv * 65535).astype('<u2')), 'I': H.mete(inv.reshape(-1).astype('<u4'))}; x = {'I': 0, 'k': 0}; r['C'] = H.mete(extra(k, p, None, x)); r['J'], r['W'] = x['J'], x['W']; J_[k] = r; print(k, len(u), 'vértices', F.shape[0], 'triángulos')
    for i, t in TEXS.items(): Image.fromarray(np.clip(t, 0, 255).astype('u1')).save(M_ + '/soldados_chile_%d.jpg' % i, quality=95, subsampling=0)
    def cab(o): c = {k: {**r, **{q: r[q] + o for q in 'PNUICJW'}} for k, r in J_.items()}; b = json.dumps({'tex': ['soldados_chile_0.jpg', 'soldados_chile_1.jpg'], 'c': c}, separators=(',', ':')).encode(); return b + b' ' * (-len(b) % 4)
    b = cab(10 ** 7); b = cab(4 + len(b)).ljust(len(b)); open(M_ + '/soldados_chile.bin', 'wb').write(len(b).to_bytes(4, 'little') + b + H.bin); sys.exit()
H.hornea(extra); H.M = {k: {'piel': M['p'][0]['m'][0], 'J': INF[k][0], 'tri': M['tri']} for k, M in H.M.items()}; H.guarda()
