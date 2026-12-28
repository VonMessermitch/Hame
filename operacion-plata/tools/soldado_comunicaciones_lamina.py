"""SOLDADO DE COMUNICACIONES · lámina de 2048, relieve y brillo. Lo llama tools/soldado_comunicaciones.py; no se corre suelto.
   Las tres caras salen de las skins del infante argentino (skin_arg_1, skin_arg_cabo, skin_arg_2: mismo desplegado). El guante conserva el dibujo de la mano, llevado a cuero.
   La tela, el cuero y el acero se pintan acá según el lugar de cada punto sobre el cuerpo."""
import io, json, struct, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G_, distance_transform_edt as DT
from scipy.spatial import cKDTree
from relieve import normal
W = 2048
def deGlb(f, n):   # imagen guardada adentro de un .glb
    b = open(f, 'rb').read(); h = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + h]); v = J['bufferViews'][next(i for i in J['images'] if i['name'] == n)['bufferView']]; o = 28 + h + v['byteOffset']; return np.asarray(Image.open(io.BytesIO(b[o:o + v['byteLength']])).convert('RGB')).astype(np.float32)
def pinta(g, L, piel):
    A = g.A; rng = np.random.default_rng(1939); sm, ida, HO, CX = g.sm, g.ida, g.HO, g.CX; abre = lambda n: np.asarray(Image.open(A + '/modelos/%s.jpg' % n).convert('RGB')).astype(np.float32); LU = np.array([.3, .59, .11], np.float32); v3 = lambda *c: np.array(c, np.float32)
    # ---- qué punto de la prenda toca cada punto de la lámina
    TE = ['', 'guerrera', 'pantalon', 'cuello', 'hombrera', 'polaina', 'correa', 'barbijo', 'bota', 'suela', 'casco', 'forro']; T = np.zeros((W, W), 'u1'); P = np.zeros((W, W, 3), np.float32); X3 = np.zeros((W, W, 3), np.float32)
    for m in L:
        if m['tela'] not in TE: continue
        t = TE.index(m['tela']); q = m['Q']
        for f in m['F']:
            a, b, c = m['U'][f] - .5; de = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if abs(de) < 1e-9: continue
            lo = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1, 0); hi = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 2, W); y, x = np.mgrid[lo[1]:hi[1], lo[0]:hi[0]]; u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / de; v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / de; k = (u >= -.02) & (v >= -.02) & (u + v <= 1.02)
            if k.any():
                T[y[k], x[k]] = t
                for D, S in ((P, q), (X3, m['P'])): D[y[k], x[k]] = S[f[0]] + u[k, None] * (S[f[1]] - S[f[0]]) + v[k, None] * (S[f[2]] - S[f[0]])
    d_, ix = DT(T == 0, return_indices=True); T = np.where(d_ < 24, T[ix[0], ix[1]], 0).astype('u1'); P = P[ix[0], ix[1]]; X3 = X3[ix[0], ix[1]]; es = lambda n: T == TE.index(n); X, Y, Z = P[..., 0], P[..., 1], P[..., 2]; yy, xx = np.mgrid[:W, :W].astype(np.float32)
    ru = lambda s, e=1: (lambda q: q / max(q.std(), 1e-6))(G_(rng.standard_normal((W, W)).astype(np.float32), (s * e, s), mode='wrap')); r1, r2, r4, r14, r50, r120 = (ru(s) for s in (.7, 1.8, 4, 14, 50, 120)); caja = lambda n: (lambda b: (slice(b[1], b[1] + b[3]), slice(b[0], b[0] + b[2])))(HO[n]); loc = lambda n: ((xx[caja(n)] - HO[n][0] - 2) / (HO[n][2] - 4), (yy[caja(n)] - HO[n][1] - 2) / (HO[n][3] - 4))
    OL = v3(94, 94, 75); C = np.zeros((W, W, 3), np.float32) + OL * .8; H = np.zeros((W, W), np.float32); B = np.full((W, W), 18., np.float32); lz = abre('skin_arg_1') @ LU; det = G_(np.clip(lz / (G_(lz, 40) + 6), .45, 1.7), .8) - 1
    gu, pa, cu = es('guerrera'), es('pantalon'), es('cuello'); tor = gu & (yy > 1030); man = gu & ~tor; tela = gu | pa | cu
    x = X - CX; a = np.arctan2(x, Z + .01); s = a * .17; fr = tor & (Z > -.03) & (np.abs(a) < 1.75)
    # ---- pliegues: lomos y valles alargados. (x0, y0, x1, y1, ancho, alto), con x como largo sobre el contorno
    pl = np.zeros((W, W), np.float32)
    def pliegue(m, x0, y0, x1, y1, w, h, S=s):
        dx, dy = x1 - x0, y1 - y0; l2 = dx * dx + dy * dy; t = ((S - x0) * dx + (Y - y0) * dy) / l2; tc = np.clip(t, 0, 1); d = np.hypot(S - x0 - dx * tc, Y - y0 - dy * tc); sg = ((S - x0) * dy - (Y - y0) * dx) / np.sqrt(l2); f = np.sin(np.pi * np.clip(t, 0, 1)) ** .6; pl[:] += m * h * f * (np.exp(-(sg / w) ** 2) - .75 * np.exp(-((sg - 1.6 * w) / w) ** 2)) * (d < 5 * w)
    r_ = np.random.default_rng(22)
    for sg in (-1, 1):
        for (x0, y0, x1, y1, w, h) in ((.02, 1.14, .12, 1.21, .006, 1.1), (.02, 1.13, .14, 1.165, .006, 1.), (.015, 1.12, .09, 1.02, .008, .9), (.03, 1.13, .15, 1.13, .005, .7), (.02, 1.225, .10, 1.26, .007, .7), (.19, 1.25, .24, 1.12, .008, .9), (.17, 1.44, .10, 1.52, .009, .8), (.20, 1.40, .15, 1.30, .008, .6), (.05, 1.02, .10, .90, .010, .6), (.02, 1.09, .03, .92, .009, .7), (.015, 1.31, .05, 1.27, .006, .6)):
            e = r_.normal(0, .006, 4); pliegue(tor * 1., sg * (x0 + e[0]), y0 + e[1], sg * (x1 + e[2]), y1 + e[3], w, h * r_.uniform(.7, 1.2))
        for i in range(9): x0 = r_.uniform(.30, .52); y0 = r_.uniform(1.02, 1.5); e = r_.normal(0, 1, 3); pliegue(tor * 1., sg * x0, y0, sg * (x0 - .07 + .02 * e[0]), y0 - .05 + .05 * e[1], .008, .6 + .15 * e[2])
    pl += tor * .55 * np.sin(np.abs(s) * 95 + 2 * r120) * (1 - sm(.86, 1.05, Y)) * (np.abs(s) > .03) + tor * .08 * r14
    # mangas y pantalón: lo pintado en la skin de base, sin sus bolsillos
    bol = np.zeros((W, W), np.float32); bol[1590:1830, 1110:1240] = 1; bol[1590:1830, 1790:1920] = 1; bol = np.clip(G_(bol, 14) * 1.5, 0, 1); D = det * (man * .75 + pa * .8 * (1 - bol)); D *= 1 - pa * (1 - sm(.44, .50, Y)) * .3; pl += man * .5 * np.sin(yy * .035 + 1.8 * r50) + pa * (.12 * r14 + .45 * np.sin(Y * 120 + 2.5 * r50) * ida(Y, .43, .46, .55, .66))
    sarga = .5 * np.sin((xx + yy) * 1.35) + r1; luzT = (1 + .16 * pl) * (1 + .62 * D) * (1 + .035 * r120 + .025 * r50 + .012 * r14 + .02 * r4 + .032 * sarga); C[tela] = (OL * np.clip(luzT, .35, 1.7)[..., None])[tela]; H += np.where(tela, pl * 1.15 + G_(D, 1.2) * 3.2 + sarga * .045 + r4 * .05, 0)
    verde = np.clip(.15 * r120 + .08 * r50, -1, 1); C[tela] *= np.stack([1 + .03 * verde, 1 - .008 * verde, 1 - .06 * verde], -1)[tela]
    def costura(m, d, paso, t, prof=.45):   # surco y pespunte; d y t en milímetros
        r = np.exp(-(d / 1.0) ** 2) * m; h = r * (np.mod(t, paso) < paso * .6); C[:] = C * (1 - .30 * np.exp(-(d / 2.) ** 2) * m)[..., None]; C[:] += (C * .38 + 6) * (h * .8)[..., None]; H[:] += -np.exp(-(d / 2.2) ** 2) * m * prof + h * .15
    def raya(m, d, w, os, prof=0.): q = np.exp(-(d / w) ** 2) * m; C[:] *= (1 - os * q)[..., None]; H[:] -= q * prof
    def canto(m, d, cl, w=1.6): q = np.exp(-(d / w) ** 2) * m; C[:] *= (1 + cl * q)[..., None]; H[:] += q * .5
    mm = lambda q: q * 1000 * .93; ft = fr & (Z > 0)
    # abotonadura: la hoja de la izquierda del hombre monta sobre la otra
    xb = x + .016; ab = ft & (Y < 1.60); raya(ab * 1., mm(xb), 1.7, .62, .9); canto(ab & (xb > 0), mm(xb - .0032), .16); costura(ab & (xb > 0), mm(np.abs(xb - .0075)), 6, mm(Y)); q = ab * (1 - sm(-.012, .0, xb)) * sm(-.035, 0, xb); C *= (1 - .20 * q)[..., None]; q = ft * (Y < 1.12) * np.exp(-((xb + .004) / .006) ** 2) * (1 - sm(.93, 1.10, Y)); C *= (1 - .55 * q)[..., None]
    for y0 in g.BOT_Y:   # ojales
        m = ft & (np.abs(Y - y0) < .02) & (np.abs(x) < .05); d = mm(np.hypot(np.maximum(np.abs(x - .015) - .010, 0), Y - y0)); raya(m * 1., d, .9, .7, .7); q = np.exp(-((d - 2.2) / 1.1) ** 2) * m; C *= (1 - .18 * q)[..., None]; H += q * .4; q = np.exp(-(np.hypot(x, Y - y0 + .003) / .0125) ** 4) * m; C *= (1 - .40 * q)[..., None]
    # bolsillos: contorno, pespunte, tabla y tapa
    for sg in (-1, 1):
        for D_, pe in ((g.PEC, 1), (g.FAL, 0)):
            y0, y1 = D_['y0'], D_['y1']; v = (y0 - Y) / (y0 - y1); e = sg * (x if pe else a); x0, x1 = (D_['x0'], D_['x1']) if pe else (g.mez(D_['a0'], D_['a0b'], v), g.mez(D_['a1'], D_['a1b'], v)); K = .93 * 1000 * (1 if pe else .165); u = (e - x0) / (x1 - x0); m = fr & (Y < y0 + .03) & (Y > y1 - .03) & (e * K > (x0 * K if pe else x0 * K) - 25) & (e * K < x1 * K + 25)
            es_ = 9.; qx, qy = np.abs((e - (x0 + x1) / 2) * K) - (x1 - x0) / 2 * K, np.abs(Y - (y0 + y1) / 2) * 930 - (y0 - y1) / 2 * 930; c1, c2 = np.maximum(qx + es_, 0), np.maximum(qy + es_, 0); d = np.where((qx > -es_) & (qy > -es_) & (Y < (y0 + y1) / 2), np.hypot(c1, c2) - es_, np.maximum(qx, qy)); yb = np.interp(np.clip(u, 0, 1), np.linspace(0, 1, 81), g.bordeTapa(np.linspace(0, 1, 81), D_['yb'], D_['yp'])); cu_ = Y < yb
            raya((m & cu_) * 1., d, 1.6, .60, .8); C *= (1 - .22 * (m & cu_) * np.exp(-np.clip(d, 0, 99) / 5) * (d > 0))[..., None]; canto(m & cu_ & (d < 0), d + 3, .10); costura(m & cu_ & (d < 1), np.abs(d + 5.5), 6, mm(Y) + e * K); q = (m & (d < 0)) * 1.; H += q * .5; C *= (1 + .035 * q)[..., None]
            if pe:
                for o in (-13, 13): raya((m & cu_ & (d < -2)) * 1., (e - (x0 + x1) / 2) * K - o, 1.5, .52, .9); canto(m & cu_ & (d < -2), (e - (x0 + x1) / 2) * K - o * .78, .10, 2.2)
            dt = (Y - yb) * 930; ex = np.abs((e - (x0 + x1) / 2) * K) - (x1 - x0) / 2 * K - (4 if pe else 3.2); ta = m & (ex < 0); raya(ta * 1., dt, 1.5, .55, .6); C *= (1 - .42 * ta * np.exp(-np.clip(-dt, 0, 99) / 6.5) * (dt < 0))[..., None]; te = ta & (dt > 0) & (Y < y0); canto(te, dt - 2.4, .16); costura(te, np.abs(dt - 6.), 6, e * K); costura(te, np.abs(ex + 4), 6, mm(Y)); raya((m & (ex < 1) & (np.abs(Y - y0) < .012)) * 1., (Y - y0) * 930, 1.4, .50, .7); costura(te, np.abs((y0 - Y) * 930 - 4), 6, e * K); raya((m & (dt > -3) & (Y < y0)) * 1., ex, 1.4, .45, .5)
            yc = D_['yp'] + .018; q = m * np.exp(-(((e - (x0 + x1) / 2) * K / 1.) ** 2)) * ((Y - yc) * 930 > 4) * ((Y - yc) * 930 < 15); C *= (1 - .6 * q)[..., None]; H -= q * .6; q = m * np.exp(-(np.hypot((e - (x0 + x1) / 2) * K, (Y - yc) * 930) / 9.) ** 4); C *= (1 - .35 * q)[..., None]
        costura(ft & (Y < g.PEC['y1']) & (Y > g.FAL['y0']) & (sg * x > 0), np.abs(mm(sg * x - g.mez(.106, .122, (g.PEC['y1'] - Y) / .18))), 99, mm(Y), .7)
        costura(tor & (sg * x > .12) & (Y < 1.37), np.abs(a * sg - 1.80) * 160, 6, mm(Y))
    # sisa, espalda, ruedo y bocamanga
    bz = np.abs(np.abs(x) - np.interp(Y, [1.36, 1.42, 1.50, 1.58], [.205, .200, .203, .208])); costura(gu & (Y > 1.35), mm(bz), 6, mm(Y), .8); costura(tor & (Z < 0) & (Y < 1.56), np.abs(mm(x)), 6, mm(Y), .6); costura(tor & (Z < -.02) & (np.abs(x) < .2), np.abs(mm(Y - 1.475 + .3 * x * x)), 6, mm(x), .5)
    hem = .846 - .010 * np.cos(a) * (np.cos(a) > 0); costura(tor, np.abs(mm(Y - hem - .014)), 6, s * 930); canto(tor, mm(Y - hem - .002), .14, 2.)
    for k, sg in (('R', -1), ('L', 1)):
        c0, m0 = np.array(g.J['co' + k]), np.array(g.J['mu' + k]); d = g.un(m0 - c0); u = (P - c0.astype(np.float32)) @ d.astype(np.float32); isla = man & (np.sign(x) == sg); fin = np.percentile(u[isla & (d_ == 0)], 99.7); costura(isla, np.abs(mm(u - fin + .088)), 6, xx, .9); q = isla * np.exp(-np.clip(mm(fin - .088 - u), 0, 99) / 7) * (u < fin - .088); C *= (1 - .22 * q)[..., None]; H += isla * (u > fin - .088) * .6; costura(isla, np.abs(mm(u - fin + .008)), 6, xx, .3); q = isla * ida(u, -.09, -.02, .03, .10) * np.clip(.35 + .3 * r14 + .2 * r4, 0, 1) * (Z < -.03); C += (v3(104, 92, 70) - C) * (q * .30)[..., None]
    b_ = np.arctan2(X - np.sign(X) * .17, Z + .03) * np.sign(X); costura(pa, np.abs(np.abs(b_) - 1.57) * 92, 6, mm(Y), .6)
    # cuello: pespunte paralelo al borde
    u, v = P[..., 0], P[..., 1]; costura(cu & (v > .36), np.abs((1 - v) * 62 - 5.5), 6, u * 260); costura(cu & (v > .36), np.abs(u * 200 - 5.5), 6, v * 80); canto(cu & (v > .36), (1 - v) * 62 - 1, .16); canto(cu & (v > .36), u * 200 - 1, .16)
    # barro y desgaste
    bar = tor * (1 - sm(.87, 1.12, Y)) * .75 + tor * .12 * sm(.4, 1.4, r50) + pa * (1 - sm(.44, .70, Y)) * .85 + pa * .12 + man * .12 + tor * ft * .20 * np.exp(-((Y - 1.2) / .10) ** 2); bar = bar * np.clip(.55 + .26 * r50 + .09 * r14 + .13 * r4, 0, 1.15); C += (v3(86, 67, 43) - C) * np.clip(bar, 0, .85)[..., None] * .55; C *= (1 - .10 * np.clip(bar, 0, 1))[..., None]; B -= 6 * np.clip(bar, 0, 1)
    lomo = np.clip(pl * .5 + D * 1.8, 0, 1) * np.clip(.6 + .2 * r14, 0, 1) * tela; C += (v3(134, 132, 108) - C) * (lomo * .20)[..., None]
    # ---- hombreras azules
    hb = es('hombrera'); c = caja('hombrera'); u, v = loc('hombrera'); C[c] = v3(30, 34, 62) * (1 + .05 * r14[c] + .05 * r4[c] + .07 * r1[c] + .04 * np.sin((xx[c] - yy[c]) * 1.6))[..., None]; H[c] = r1[c] * .05; me = np.zeros((W, W), bool); me[c] = 1; dv = np.full((W, W), 99., np.float32); dv[c] = np.minimum(np.minimum(v, 1 - v) * 48, np.minimum(u, 1 - u) * 112); canto(me, dv - 1.2, .28); costura(me, np.abs(dv - 5.), 6, xx + yy, .5); q = np.exp(-(np.hypot((u - .167) * 112, (v - .5) * 48) / 9.5) ** 4); C[c] *= (1 - .4 * q)[..., None]
    # ---- cuero: polainas, correas, barbijo, botines
    def cuero(m, base, gr=1., br=74): q = (1 + .10 * r50 + .05 * r14 + .05 * r4 + .05 * r2) * (1 + .04 * r1); C[m] = (base * np.clip(q, .5, 1.6)[..., None])[m]; H[m] = (r2 * .10 * gr + r4 * .10)[m]; B[m] = (br + 10 * r14 - 8 * np.clip(r4, 0, 9))[m]
    def gasta(m, k, col=v3(122, 84, 58)): k = np.clip(k, 0, 1) * m; C[:] += (col - C) * k[..., None]; B[:] += k * 12
    po = es('polaina'); cuero(po, v3(62, 50, 42)); t, y = P[..., 0], P[..., 1]; arr = np.sin(y * 190 + 2.4 * np.sin(t * 2) + r50) * ida(y, .17, .20, .25, .32) + .5 * np.sin(y * 90 + t * 3 + r120) * ida(y, .22, .30, .40, .44); C[po] *= (1 + .10 * arr)[po][..., None]; H += po * arr * 1.1
    for t0 in (np.radians(24), np.radians(150)): d = (t - t0) * 66; raya(po * 1., d, 1.6, .6, 1.); costura(po, np.abs(d + 5), 6, mm(y), .4); gasta(po, .45 * np.exp(-((d + 2.2) / 1.3) ** 2) * (.6 + .3 * r4))
    for y0 in (.449, .171): d = mm(np.abs(y - y0)); gasta(po, .6 * np.exp(-(d / 2.2) ** 2) * (.6 + .4 * r4)); costura(po, np.abs(d - 7), 6, t * 66, .4)
    gasta(po, .10 * np.clip(r4 * .6 + r2 * .5 - .5, 0, 1) + .16 * np.clip(arr, 0, 1)); q = po * (1 - sm(.18, .30, y)) * np.clip(.5 + .15 * r50 + .15 * r4, 0, 1); C += (v3(88, 72, 52) - C) * (q * .30)[..., None]
    for n, col in (('correa', v3(58, 42, 33)), ('barbijo', v3(104, 76, 50))):
        m = np.zeros((W, W), bool); m[caja(n)] = 1; cuero(m, col, .6, 80); u, v = loc(n); d = np.full((W, W), 99., np.float32); d[caja(n)] = np.minimum(v, 1 - v) * HO[n][3] * .5; gasta(m, .65 * np.exp(-((d - 1.2) / 1.2) ** 2) * (.7 + .3 * r4)); costura(m, np.abs(d - 4.), 6, xx, .3)
    bo = es('bota'); cuero(bo, v3(76, 57, 46), 1.2, 78); lx, ly, zz = P[..., 0], P[..., 1], P[..., 2]; art = np.zeros((W, W), np.float32)
    fl = sum(np.exp(-((zz - .078 - .10 * np.abs(lx) - q - .003 * r50) / .0022) ** 2) * h for q, h in ((0, 1.), (.008, .8), (.017, .7), (-.02, .5))); C *= (1 - .30 * np.clip(fl, 0, 1) * bo)[..., None]; H -= fl * bo * 1.
    qx = np.abs(lx) - .017 - .10 * np.clip(.095 - zz, 0, 1); emp = bo & (zz > -.04) & (zz < .098) & (ly > .06); raya(emp * 1., mm(qx), 1.6, .62, 1.1); costura(emp & (qx > 0), np.abs(mm(qx - .005)), 5, mm(zz) + mm(ly), .4); gasta(emp & (qx > 0), .5 * np.exp(-((mm(qx) - 2.4) / 1.2) ** 2)); C *= (1 - .30 * (emp & (qx < 0)))[..., None]; raya((bo & (np.abs(lx) < .05) & (ly > .05)) * 1., mm(zz - .098 + 5 * lx * lx), 1.5, .55, .9)
    for z0 in (.050, .064, .078, .090): d = mm(np.hypot(qx - .010, (zz - z0 + .002))); raya(emp * 1., d, 2.0, .85, .8); q = np.exp(-((d - 3) / .9) ** 2) * emp; C += (v3(120, 108, 88) - C) * (q * .8)[..., None]
    la = bo & (np.abs(lx) > .028); raya(la * 1., mm(zz - .02 - .55 * (ly - .02)), 1.5, .5, .8); costura(la, np.abs(mm(zz - .026 - .55 * (ly - .02))), 5, mm(ly), .3); raya(bo * 1., mm(zz + .085 - .15 * (ly - .02)), 1.5, .45, .7)
    gasta(bo, sm(.10, .14, zz) * (.30 + .05 * r14 + .07 * r4) + .10 * np.clip(r4 * .6 + r2 * .5 - .35, 0, 1), v3(132, 98, 76)); q = bo * (1 - sm(.024, .075, ly)) * np.clip(.65 + .12 * r14 + .18 * r4, 0, 1.1); C += (v3(92, 75, 54) - C) * np.clip(q * .6, 0, .85)[..., None]; B -= q * 40
    c = caja('suela'); su = np.zeros((W, W), bool); su[c] = 1; cuero(su, v3(46, 38, 32), 1., 26); u, v = loc('suela'); C[c] += (v3(92, 76, 56) - C[c]) * (np.clip(.35 + .3 * r14[c] + .2 * r4[c], 0, 1) * .5)[..., None]; q = (v < .17) * np.exp(-((v - .125) / .008) ** 2); C[c] *= (1 - .5 * q)[..., None]
    # ---- acero del casco: gris gastado, con óxido fino en la copa, picaduras y el filo pelado
    ca = es('casco'); q = 1 + .06 * r120 + .05 * r50 + .04 * r14 + .03 * r4 + .03 * r1; C[ca] = (v3(80, 80, 79) * q[..., None])[ca]; B[ca] = (118 + 12 * r14 - 10 * r4)[ca]; H[ca] = (r14 * .16 + r4 * .05)[ca]
    ve = np.exp(-((ru(7) + .5 * ru(3)) / .075) ** 2) * np.clip(.35 + .7 * r50 + .5 * sm(1.80, 1.90, Y), 0, 1); q = ca * np.clip(ve, 0, 1); C += (v3(98, 66, 46) - C) * (q * .50)[..., None]; H -= q * .25; B -= q * 40
    pi = ca * sm(1.9, 2.4, ru(3.2) + .5 * r50); C += (v3(52, 42, 36) - C) * (pi * .8)[..., None]; H -= pi * .5; ray = ca * np.exp(-(ru(1.2, 14) / .05) ** 2) * np.clip(r50 - .4, 0, 1); C += (v3(142, 142, 140) - C) * (ray * .35)[..., None]
    u, v = loc('casco'); c = caja('casco'); q = np.exp(-((v - .965) / .016) ** 2) * np.clip(.6 + .3 * r4[c] + .2 * r14[c], 0, 1); C[c] += (v3(146, 143, 138) - C[c]) * (q * .6)[..., None]; B[c] += q * 20; q = np.exp(-((v - .90) / .05) ** 2) * np.clip(.2 + .4 * r14[c], 0, 1); C[c] += (v3(86, 66, 50) - C[c]) * (q * .4)[..., None]
    for gr in (222, 293.3, 360, 66.7, 138): d = np.hypot((u - gr / 360) * 1.0 * 720, (v - .537) * 300); q = np.exp(-((d - 5) / 2.) ** 2); C[c] *= (1 - .35 * q)[..., None]; q = np.exp(-((u - gr / 360) * 260) ** 2) * (v > .57) * (v < .75) * np.exp(-(v - .57) * 14); C[c] += (v3(96, 62, 42) - C[c]) * (q * .45)[..., None]
    c = caja('forro'); C[c] = v3(38, 34, 30) * (1 + .1 * r4[c])[..., None]; H[c] = 0; B[c] = 20
    m = np.zeros((W, W), bool); m[caja('estuche')] = 1; cuero(m, v3(88, 60, 41), .8, 82); u, v = loc('estuche'); d = np.full((W, W), 99., np.float32)   # estuche del teléfono
    for q in (.03, .30, .345, .965): d[caja('estuche')] = np.minimum(d[caja('estuche')], np.abs(v - q) * 92)
    costura(m, d, 5, xx, .4); q = np.zeros((W, W), np.float32); q[caja('estuche')] = np.exp(-((v - .325) * 92 / 1.6) ** 2); raya(m * 1., (1 - q) * 9, 3., .6, .8); gasta(m, .10 * np.clip(r14 + r4 * .6, 0, 1) + .35 * np.exp(-(d / 1.5) ** 2) * .5)
    # ---- botones, hebillas y cordones
    u, v = loc('boton'); c = caja('boton'); R = np.hypot(u - .5, v - .5) * 2; an = np.arctan2(v - .5, u - .5); C[c] = v3(112, 98, 76) * (1.04 - .45 * (v - .5) + .06 * r4[c])[..., None]; q = np.exp(-((R - .80) / .06) ** 2); C[c] *= (1 - .45 * q)[..., None]; q = np.clip(np.cos(an * 8), 0, 1) * ida(R, .22, .30, .52, .62) + (R < .24); C[c] *= (.82 + .38 * q)[..., None]; H[c] = q * .7; B[c] = 135; C[c] *= (1 - .3 * sm(.88, 1., R))[..., None]
    c = caja('hebilla'); C[c] = v3(118, 104, 84) * (1 + .10 * r4[c])[..., None]; B[c] = 140; H[c] = 0; c = caja('cordon'); C[c] = v3(46, 36, 30) * (1 + .15 * np.sin((xx[c] + yy[c]) * 1.2))[..., None]; B[c] = 30; H[c] = 0
    # ---- sombra de contacto: cada prenda oscurece a la de abajo
    nube = lambda *n: cKDTree(np.concatenate([p for m in L if m['tela'] in n for p in (m['P'], m['P'][m['F']].mean(1), (m['P'][m['F'][:, 0]] + m['P'][m['F'][:, 1]]) / 2)]))
    for bajo, arriba, al, f in (('guerrera', ('cuello', 'hombrera'), .022, .50), ('pantalon', ('guerrera',), .035, .50), ('pantalon', ('polaina',), .030, .45), ('polaina', ('pantalon',), .026, .50), ('polaina', ('correa',), .009, .50), ('bota', ('polaina', 'correa'), .016, .45), ('bota', ('cordon',), .005, .40)):
        k = es(bajo) & (d_ < 6); d = nube(*arriba).query(X3[k], workers=-1)[0]; q = np.ones((W, W), np.float32); q[k] = 1 - f * (1 - sm(.002, al, d)) ** 1.3; C *= q[..., None]
    q = pa * np.exp(-((X - CX) / .035) ** 2) * sm(.6, .72, Y); C *= (1 - .45 * q)[..., None]
    # ---- piel: cabeza y orejas del infante; la mano pasa a guante
    cab = np.zeros((W, W), bool); cab[0:528, 1055:] = 1; mano = np.zeros((W, W), bool); mano[0:206, 0:1040] = 1; f_ = lambda q: G_(q.astype(np.float32), 1); fino = A + '/modelos/arg_infante_1.glb'; carp = A + '/modelos/'; a1 = abre('skin_arg_1'); lm = a1 @ LU; fon = (a1[..., 0] < a1[..., 2] * 1.25) | (lm < 45); ii = DT(fon[0:206, 0:1040], return_distances=False, return_indices=True); lm2 = lm[0:206, 0:1040][ii[0], ii[1]]; dg = np.clip(lm2 / (G_(lm2, 16) + 4), .55, 1.22); c = (slice(0, 206), slice(0, 1040)); dg = np.clip(G_(dg, 1.4), .72, 1.06)
    C[c] = v3(90, 67, 52) * (dg * (1 + .04 * r14[c] + .05 * r4[c] + .05 * r2[c] + .04 * r1[c]))[..., None]; q = np.clip(r4[c] * .5 + r14[c] * .5 - .5, 0, 1); C[c] += (v3(134, 100, 76) - C[c]) * (q * .25)[..., None]; H[c] = G_(dg - 1, 1) * 2.5 + r2[c] * .08; B[c] = 62 + 8 * r14[c]
    C = np.where((tela | (T == 0))[..., None] & ~(cab | mano)[..., None], C * v3(.83, .795, .75), C); q = es('polaina') | es('bota'); C[q] *= v3(.86, .82, .80)   # el juego aclara: verde y cuero al tono de la imagen
    for i, sk in enumerate(('skin_arg_1', 'skin_arg_cabo', 'skin_arg_2'), 1):
        q = abre(sk); O = np.where(cab[..., None], q, C)
        if i == 1: l = q @ LU; k = (1 - sm(62, 112, l)) * cab; O *= (1 - .50 * k)[..., None]   # pelo y cejas negros
        if i == 2: l = q @ LU; pi_ = cab & (l > 60); O += (np.clip(q * v3(1.08, 1.03, 1.0) + 5, 0, 255) - O) * (pi_ * .8)[..., None]
        Image.fromarray(np.clip(O + .5, 0, 255).astype('u1')).save(carp + 'skin_com_%d.jpg' % i, quality=90, subsampling=1)
    N = np.asarray(normal(H, 1., 1.)).astype(np.float32); N0 = deGlb(fino, 'relieve'); N = np.where(cab[..., None], N0, N); Image.fromarray(np.clip(N + .5, 0, 255).astype('u1')).save(carp + 'relieve_com.jpg', quality=88, subsampling=0)
    R = np.clip(255 - .78 * B, 0, 255); R = np.where(cab, deGlb(fino, 'brillo')[..., 1], R); Image.fromarray(np.clip(R, 0, 255).astype('u1')).resize((1024, 1024), Image.LANCZOS).save(carp + 'brillo_com.jpg', quality=86); print('láminas listas')
