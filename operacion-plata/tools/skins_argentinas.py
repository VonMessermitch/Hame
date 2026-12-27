#!/usr/bin/env python3
"""Variantes de la skin argentina: envuelve la chaqueta (frente y espalda) y el casco de recursos/skins_fuente/ sobre el desplegado del cuerpo.
   1) node tools/forja/saca.cjs DIR            2) lo mismo con «arg_cabo s_Cabop» en otra carpeta DIR2 (para el cabo)
   3) python3 tools/skins_argentinas.py DIR DIR2 [lado] [3 4 5 6 cabo2]      -> modelos/skin_arg_3..6.jpg, skin_arg_cabo2.jpg y relieve_/brillo_ de las que llevan cuerpo fino
   Cara, manos, orejas y botas salen intactas de la skin de base. Mangas y pantalón conservan sus pliegues y toman el paño de la chaqueta nueva."""
import sys, os, json, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, map_coordinates, distance_transform_edt, label, binary_dilation
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, A + '/tools/forja'); from relieve import normal
D1, D2 = sys.argv[1:3]; W = int(sys.argv[3]) if len(sys.argv) > 3 else 2048; E = W / 1024; LU = np.array([.3, .59, .11], np.float32)
abre = lambda f: np.asarray(Image.open(A + '/' + f).convert('RGB')).astype(np.float32) / 255
def toma(I, x, y): return np.stack([map_coordinates(I[..., c], [y, x], order=1, mode='nearest') for c in range(3)], -1) if I.ndim == 3 else map_coordinates(I, [y, x], order=1, mode='nearest')
def mapa(q):   # posición del cuerpo en cada punto de la lámina
    P, U, C = (np.array(q[k], float).reshape(-1, n) for k, n in (('position', 3), ('uv', 2), ('color', 3))); F = np.array(q['idx']).reshape(-1, 3); R = np.full((W, W, 3), np.nan, np.float32)
    for f in F:
        if C[f][:, 1].max() > .5 or C[f][:, 2].max() > .3 or np.ptp(U[f], axis=0).max() > .45: continue
        u = U[f, 0] * W - .5; v = -U[f, 1] * W - .5; u -= np.floor(u.mean() / W) * W; v -= np.floor(v.mean() / W) * W; a, b, c, d = int(max(0, u.min())), int(min(W - 1, np.ceil(u.max()))), int(max(0, v.min())), int(min(W - 1, np.ceil(v.max()))); K = (v[1] - v[2]) * (u[0] - u[2]) + (u[2] - u[1]) * (v[0] - v[2])
        if b < a or d < c or abs(K) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(a, b + 1), np.arange(c, d + 1)); l0 = ((v[1] - v[2]) * (gx - u[2]) + (u[2] - u[1]) * (gy - v[2])) / K; l1 = ((v[2] - v[0]) * (gx - u[2]) + (u[0] - u[2]) * (gy - v[2])) / K; l2 = 1 - l0 - l1; k = (l0 > -.01) & (l1 > -.01) & (l2 > -.01)
        R[gy[k], gx[k]] = (l0[..., None] * P[f[0]] + l1[..., None] * P[f[1]] + l2[..., None] * P[f[2]])[k]
    h = np.isnan(R[..., 0]); d, i = distance_transform_edt(h, return_indices=True); return R[i[0], i[1]], ~h, d
yy, xx = np.mgrid[0:W, 0:W] / E; re = lambda x0, y0, x1, y1: (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)   # coordenadas de lámina de 1024
# ---------------------------------------------------------------- la chaqueta de la foto, limpia de lo que va aparte (cuello y charreteras)
F0 = abre('recursos/skins_fuente/chaqueta_arg.jpg'); fy, fx = np.mgrid[0:1024, 0:1024].astype(np.float32)
_l, _n = label((F0.max(-1) - F0.min(-1) < .075) & ((F0 @ LU) > .3)); _f = binary_dilation(np.isin(_l, [i for i in range(1, _n + 1) if (_l == i).sum() > 4000]) if _n < 400 else _l == np.bincount(_l.ravel())[1:].argmax() + 1, iterations=4); _i = distance_transform_edt(_f, return_indices=True)[1]; F0 = F0[_i[0], _i[1]]   # el fondo gris de la foto toma el color del borde: no puede asomar en las costuras
arriba = np.where(fy < 455, 455 + np.abs((455 - fy + 70) % 140 - 70), fy); lim = toma(F0, fx, arriba); k = np.clip((np.abs(fx - 297) - 26) / 8, 0, 1)[..., None] * (fy < 640)[..., None] * (fx < 540)[..., None]; FR = F0 * (1 - k) + lim * k
B0 = F0.copy(); k = ((fx > 578) & (fx < 657) & (fy > 92) & (fy < 465)); m = G(k.astype(np.float32), 6)[..., None]; m = np.clip(m * 1.25, 0, 1)   # espalda sin bayoneta: el mismo paño y el mismo cinto, de al lado
BS = F0 * (1 - m) + toma(F0, 1494 - fx, fy + np.where(np.abs(fy - 284) < 44, 3, 0)) * m
pano = F0[600:680, 340:480].reshape(-1, 3).mean(0); fino = (F0 @ LU); fino = (fino - G(fino, 5))[340:470, 665:920]; t = np.hstack([fino, fino[:, ::-1]]); t = np.vstack([t, t[::-1]]); TR = t[np.arange(W)[:, None] % t.shape[0], np.arange(W)[None] % t.shape[1]]
def afin(I, src, dst, r=1.):   # pega un recorte de la foto: src y dst, tres esquinas; devuelve color y máscara
    s, d = np.array(src, float), np.array(dst, float); M = np.linalg.solve(np.stack([d[1] - d[0], d[2] - d[0]], 1), np.stack([xx.ravel() - d[0, 0], yy.ravel() - d[0, 1]])); a, b = M; p = s[0][:, None] + (s[1] - s[0])[:, None] * a + (s[2] - s[0])[:, None] * b; a, b = a.reshape(W, W), b.reshape(W, W)
    return toma(I, p[0].reshape(W, W), p[1].reshape(W, W)), G(((a > 0) & (a < 1) & (b > 0) & (b < 1)).astype(np.float32), .8 * r)
def tela(im, m, fuerza=.8):   # el paño nuevo con los pliegues que ya estaban
    L = im @ LU; o = G(m.astype(np.float32), 26 * E) + 1e-4; ba = G(L * m, 26 * E) / o; r = np.clip(L / np.maximum(ba, .03), .5, 1.6) ** fuerza; return np.clip(pano[None, None] * r[..., None] * 1.02 + TR[..., None] * .8, 0, 1)
def lamina(base, q, chaq=1, bayo=0, casco=1, gorra=0):
    im = abre('modelos/' + base + '.jpg'); im = im if len(im) == W else np.asarray(Image.fromarray((im * 255).astype(np.uint8)).resize((W, W), 1)).astype(np.float32) / 255; R, den, d = mapa(q); X, Y, Z = R[..., 0], R[..., 1], R[..., 2]; o = im.copy(); H = np.zeros((W, W), np.float32); br = None
    tor = re(0, 512, 487, 1024)
    if chaq:
        ts = tela(im, re(0, 100, 256, 505) | re(256, 100, 503, 505)); mg = re(0, 96, 503, 505); o[mg] = ts[mg]; pa = re(487, 690, 1024, 1024); tp = tela(im, pa); o[pa] = tp[pa]
        g = re(487, 512, 1024, 660) & (im[..., 1] > im[..., 0] * .96) & (yy > 575); g = G(g.astype(np.float32), 2.5)[..., None]; g = np.clip(g * 1.6 - .3, 0, 1) * re(487, 575, 1024, 660)[..., None]; o = o * (1 - g) + tela(im, re(487, 575, 1024, 660)) * g   # polaina
        # torso: columnas -> contorno, filas -> altura (la lámina está cabeza abajo)
        ce = 243.5; dx = xx - ce; fr = np.abs(dx) < 115; s = np.clip(np.abs(dx) / 115, 0, 1); fyo = np.interp(yy, [512, 679, 845, 896, 1000], [972, 728, 487, 385, 260]); hw = np.interp(fyo, [400, 490, 700, 760, 990], [232, 232, 236, 238, 256]); cf = toma(FR, 297 - np.sign(dx) * s * hw * .97, fyo)
        sb = np.clip((np.abs(dx) - 115) / 123.5, 0, 1); byo = np.interp(yy, [512, 672, 845, 960, 1000], [56, 284, 440, 580, 622]); hb = np.interp(byo, [30, 285, 340, 420, 520, 585, 622], [236, 222, 186, 164, 164, 168, 150]); B = F0 if bayo else BS; ba = toma(B, 747 - np.sign(dx) * (1 - sb) * hb * (-1 if bayo else 1), byo)   # la bayoneta de la foto pasa a la cadera izquierda, donde la lleva el equipo
        w = np.clip((115 - np.abs(dx)) / 3 + .5, 0, 1)[..., None]; c = cf * w + ba * (1 - w); L = c @ LU; mm = (L > 0).astype(np.float32); c = c * np.clip((G(L, 60 * E) + .12) ** -1 * (L.mean() + .12), .75, 1.3)[..., None]; c *= (1 - .35 * np.exp(-((np.abs(dx) - 115) / 1.1) ** 2))[..., None]; o[tor] = c[tor]
        cinto = tor & (np.abs(yy - np.where(fr, 679, 672)) < np.where(fr, 23, 21)); H += G(cinto.astype(np.float32), 2) * 3
        # cuello: banda entre la costura y el borde
        px = np.abs(dx); cos = np.interp(px, [0, 28, 58, 75, 143, 244], [905, 919, 978, 988, 994, 966]); cu = tor & (yy > cos); tc = np.clip(pano * 1.05 + TR[..., None] * .8, 0, 1) * (.86 + .14 * np.clip((yy - cos) / 14, 0, 1))[..., None]; o[cu] = tc[cu]; H += G(cu.astype(np.float32), 1.5) * 2.4; o *= (1 - .55 * tor * np.exp(-((yy - cos) / 1.3) ** 2))[..., None]; o *= (1 + .25 * cu * np.exp(-((yy - cos - 3.4) / .8) ** 2) * (np.sin((xx + yy) * 2.2) > -.2))[..., None]
        for sg in (1, -1):   # sg 1: izquierda del que lo lleva (derecha de la foto)
            mi = lambda P: [(ce - sg * a, b) for a, b in P]; ph = lambda P: [(80 + a / 2, 270 + b / 2) for a, b in P]
            pr = ph([(463, 140), (557, 74), (479, 202)]) if sg > 0 else ph([(398, 141), (302, 80), (381, 204)]); cc, m = afin(F0, pr, mi([(13, 951), (42, 1000), (30, 937)])); o = o * (1 - m[..., None]) + cc * m[..., None]; H += m * 1.6
            pr = ph([(822, 160), (650, 95), (790, 252)]) if sg > 0 else ph([(30, 195), (208, 112), (62, 268)]); cc, m = afin(F0, pr, mi([(131, 958), (131, 996), (103, 958)])); q5 = np.abs(cc - pano).max(-1); o = o * (1 - m[..., None]) + cc * m[..., None]; H += m * 2.2
    if casco:
        ci = re(503, 340, 1024, 520); C0 = abre('recursos/skins_fuente/casco_arg.jpg'); L = C0 @ LU; dentro = ((fx - 535) / 398) ** 2 + ((fy - 530) / 485) ** 2 < .97; w0 = dentro.astype(np.float32); ba = G(L * w0, 55) / (G(w0, 55) + 1e-3); azul = np.clip(G((((fx - 293) / 56) ** 2 + ((fy - 489) / 70) ** 2 < 1).astype(np.float32), 4), 0, 1); ga = np.clip(.27 / np.maximum(ba, .08), .6, 1.4) ** .85; C1 = np.clip(C0 * (ga * (1 - azul) + 1.05 * azul)[..., None] * (np.array([1.02, 1., .84]) * (1 - azul[..., None]) + azul[..., None]), 0, 1)
        h = np.hypot(X, Z * .92) + 1e-6; r = np.clip(np.arctan2(h, Y - 1.765) / np.radians(106), 0, .97); hc = toma(C1, 535 + X / h * r * 398, 530 + Z * .92 / h * r * 485); o[ci] = hc[ci]; cp = re(640, 255, 830, 340) | re(640, 340, 830, 390) & (Y < 1.8) & (np.hypot(xx - 749, yy - 321) < 66); o[cp] = (np.array([.17, .17, .13]) * (.6 + 1.2 * (im @ LU)[..., None]))[cp]
    if gorra:
        go = re(520, 255, 665, 390) & (np.hypot(xx - 589, yy - 321) < 74); cx, cy = 230 + (xx - 589) / 72 * 122, 135 + (yy - 321) / 64 * 112; gc = toma(F0, cx, cy); o[go] = gc[go]; bd = re(503, 380, 1024, 505); sat = im.max(-1) - im.min(-1); paño = G((bd & (sat < .13) & ((im @ LU) < .34)).astype(np.float32), 1.6)[..., None]; o = o * (1 - paño) + tela(im, bd) * paño
    if chaq: o = np.where((re(0, 0, 512, 97) | re(503, 0, 1024, 254))[..., None], im, o)
    return np.clip(o, 0, 1), H, im
def guarda(a, n, q=95): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(A + '/modelos/' + n + '.jpg', quality=q, subsampling=0); print(n, os.path.getsize(A + '/modelos/' + n + '.jpg') // 1024, 'KB')
def relieve(o, H, n):   # normales y brillo de la lámina nueva, con los mismos criterios de forja_soldado.py
    L = o @ LU; e = W / 1600; an, me, fi = G(L, 6 * e) - G(L, 30 * e), G(L, 1.8 * e) - G(L, 8 * e), L - G(L, 1.6 * e); r = np.random.default_rng(7).normal(0, 1, (W, W)).astype(np.float32); sa = o.max(-1) - o.min(-1); piel = re(0, 0, 512, 75) | re(503, 0, 1024, 254); ca = re(503, 255, 1024, 520); bo = re(487, 512, 1024, 690)
    ht = np.clip(an * 19, -3.2, 3.2) + np.clip(me * 7, -1.4, 1.4) + np.clip(fi * 2.2, -.5, .5) + G(r, .7) * .05 + H; hc = np.clip(me * 3, -.5, .5) + np.clip(fi * 2, -.3, .3) + G(r, 5) * .22; hp = np.clip(an * 1.6, -.5, .5) + np.clip(me * 2.6, -.5, .5) + np.clip(fi * 1.6, -.25, .25) + G(r, .8) * .035; hb = np.clip(an * 8, -1.2, 1.2) + np.clip(me * 5, -1, 1) + np.clip(fi * 2.4, -.5, .5)
    normal(np.where(piel, hp, np.where(ca, hc, np.where(bo, hb, ht))).astype(np.float32), 1.05).save(A + '/modelos/relieve_%s.jpg' % n, quality=92, subsampling=0)
    b = .055 + .05 * np.clip(L * 2, 0, 1); cue = (o[..., 0] > o[..., 1] * 1.25) & (o[..., 0] > .13); oro = cue & (L > .38) & (sa > .2); b = np.where(cue, .22 + .5 * np.clip(L, 0, 1), b); b = np.where(oro, .85, b); b = np.where(bo, .16 + .36 * np.clip(L * 1.6, 0, 1), b); b = np.where(ca, .24 + .3 * np.clip((L - .2) * 3, 0, 1), b); b = np.where(piel, np.where(L < .2, .1, .13 + .08 * np.clip((L - .45) * 2, 0, 1)), b)
    Image.fromarray((np.clip(1 - .78 * G(b, .8), 0, 1) * 255).astype(np.uint8)).save(A + '/modelos/brillo_%s.jpg' % n, quality=90); print('relieve', n)
if __name__ == '__main__':
    Q = json.load(open(D1 + '/malla.json')); c14, c16 = Q['s_Soldier14p'], Q['s_Soldier16p']; c10 = json.load(open(D2 + '/malla.json'))['s_Cabop']
    for n, b, q, op, rl in (('3', 'skin_arg_1', c14, {}, 'arg_3'), ('4', 'skin_arg_2', c16, dict(bayo=1), 'arg_4'), ('5', 'skin_arg_1', c14, dict(chaq=0), 0), ('6', 'skin_arg_2', c16, dict(casco=0), 'arg_6'), ('cabo2', 'skin_arg_cabo', c10, dict(casco=0, gorra=1), 0)):
        if len(sys.argv) > 4 and n not in sys.argv[4:]: continue
        o, H, im = lamina(b, q, **op); guarda(o, 'skin_arg_' + n)
        if rl: relieve(o, H, rl)
