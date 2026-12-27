#!/usr/bin/env python3
"""Uniforme de los paracaidistas de Colonia, a partir de la foto recursos/paracaidista/uniforme.jpg: camisa caqui arena con dos bolsillos de tapa y botones marrones, camiseta verde al cuello,
   cinto de cuero con hebilla de bronce, pantalón del mismo paño y botas marrones de caña alta con cordones. Cara y manos salen intactas de la skin de base.
   Las mallas se sacan igual que para tools/skins_argentinas.py:  python3 tools/skins_paraca.py DIR DIR2 [lado]   -> modelos/skin_para_{1,2,cabo}.jpg, relieve_/brillo_para_{1,2}.jpg"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import skins_argentinas as K; from skins_argentinas import *
SM = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
_f = Image.open(A + '/recursos/paracaidista/uniforme.jpg').convert('RGB'); F1 = np.asarray(_f.resize((927, 1920), Image.LANCZOS)).astype(np.float32)[250:] / 255   # coordenadas de la foto: 927 x 1670
def niv(I, s=70):   # quita las sombras grandes de la foto: las pone la luz del juego
    L = I @ LU; m = ((I[..., 0] - I[..., 2]) > .1).astype(np.float32); b = G(L * m, s) / (G(m, s) + 1e-3); return np.clip(I * (.56 / np.clip(b, .2, .8))[..., None] ** .8, 0, 1)
PA = np.array([.575, .522, .415], np.float32); FN = niv(F1); cl_ = (F1 @ LU)[330:440, 500:585]; cl_ = cl_ - G(cl_, 6); t = np.hstack([cl_, cl_[:, ::-1]]); t = np.vstack([t, t[::-1]]); TR = t[np.arange(W)[:, None] % t.shape[0], np.arange(W)[None] % t.shape[1]]
sarga = (np.sin((xx * 2.0 + yy * 2.0) * 1.9) * .5 + np.random.default_rng(3).normal(0, 1, (W, W)) * .35).astype(np.float32) * .013
def pliega(im, m, f=.2):   # paño caqui con los pliegues del cuerpo: los negros pintados de la lámina vieja se ablandan
    L = np.log(im @ LU + .10); o = G(m.astype(np.float32), 13 * E) + 1e-4; r = np.exp(np.tanh((L - G(L * m, 13 * E) / o) * 1.5) * f); return np.clip(PA * (r + TR * 1.1 + sarga + .02 * G(np.random.default_rng(9).normal(0, 1, (W, W)), 22 * E) * 22 * E)[..., None], 0, 1)
def lamina_p(base, q, gorra=0):
    im = abre('modelos/' + base + '.jpg'); im = im if len(im) == W else np.asarray(Image.fromarray((im * 255).astype(np.uint8)).resize((W, W), 1)).astype(np.float32) / 255; R, den, d = mapa(q); X, Y, Z = R[..., 0], R[..., 1], R[..., 2]; o = im.copy(); H = np.zeros((W, W), np.float32)
    mg = re(0, 96, 503, 505); o[mg] = pliega(im, mg)[mg]; pa = re(487, 690, 1024, 1024); tp = pliega(im, pa); o[pa] = tp[pa]
    # botas: las de cuero de la lámina, llevadas al marrón oscuro de la foto
    bo = re(487, 512, 1024, 690); Lb = (im @ LU)[..., None]; o[bo] = np.clip((im * .35 + Lb * np.array([1.22, .92, .74]) * .65) * .74, 0, 1)[bo]
    # ---- torso: el frente de la foto sobre el frente de la lámina (cabeza abajo)
    tor = re(0, 512, 487, 1024); ce = 243.5; dx = xx - ce; fr = np.abs(dx) < 115; s = dx / 115
    fy = np.interp(yy, [512, 700, 719, 738, 850, 896, 960, 1010], [790, 632, 592, 552, 318, 235, 118, 60]); cx = np.interp(fy, [20, 90, 230, 440, 592, 760], [474, 478, 480, 492, 518, 520]); hw = np.interp(fy, [20, 110, 230, 330, 440, 560, 600, 760], [100, 165, 205, 208, 178, 158, 160, 172])
    cf = toma(FN, cx - s * hw * .985, fy)   # columnas al revés: la derecha de la foto es la izquierda del que lo lleva
    ba = pliega(im, tor)
    # espalda: canesú, tabla central y el cinto que da la vuelta
    can = tor & ~fr & (np.abs(yy - 925) < .8); tab = tor & ~fr & (np.abs(np.abs(np.abs(dx) - 243.5) - 11) < .9) & (yy > 690) & (yy < 925); ba = np.where((can | tab)[..., None], ba * .8, ba); ba = np.where((tor & ~fr & (np.abs(yy - 928.5) < .5))[..., None], ba * 1.12, ba); H += G((tor & ~fr & (yy < 925)).astype(np.float32), 1) * .9
    cc = np.array([.20, .125, .088]) * (1 + .10 * G(np.random.default_rng(2).normal(0, 1, (W, W)), 1.5)[..., None] * 1.5); yc = np.where(fr, 719, 716); ci = tor & ~fr & (np.abs(yy - yc) < 17.5); ba = np.where(ci[..., None], cc * (.8 + .35 * np.clip(1 - np.abs(yy - yc) / 17.5, 0, 1))[..., None], ba); ba = np.where((ci & (np.abs(np.abs(yy - yc) - 14.5) < .7))[..., None], ba * 1.5, ba)
    # el frente entra hasta donde la foto tiene género; a los costados, el paño
    w = SM(1.0, .86, np.abs(s)) * fr; ver = (cf[..., 0] - cf[..., 2]) ; sirve = np.clip((ver - .02) / .05, 0, 1); cu = (yy > 905); blanco = np.clip((cf @ LU - .5) / .1, 0, 1) * np.clip((.13 - ver) / .05, 0, 1); w = w * np.where(cu, 1 - blanco, sirve); cin = fr & (np.abs(yy - yc) < 17.5) & (np.abs(s) > .8); cf2 = cf * (PA / np.median(FN[300:500, 330:660].reshape(-1, 3), 0)); c = cf2 * w[..., None] + ba * (1 - w[..., None]); c = np.where((cin & (w < .5))[..., None], cc, c)
    c = np.where((yy > np.interp(np.abs(dx), [0, 40, 75, 115], [2000, 2000, 1000, 985]))[..., None], ba, c)   # hombros: paño
    o[tor] = c[tor]; Lt = o @ LU; H += G((tor & (np.abs(yy - yc) < 17.5)).astype(np.float32), 1.5) * 2.6
    # ---- casco viejo: queda tapado; se lo pinta de cuero oscuro por si asoma. Pelo intacto
    keep = re(0, 0, 512, 97) | re(503, 0, 1024, 254)
    if gorra: keep |= re(503, 254, 1024, 512)
    o = np.where(keep[..., None], im, o); return np.clip(o, 0, 1), H, im
if __name__ == '__main__':
    Q = json.load(open(D1 + '/malla.json')); c10 = json.load(open(D2 + '/malla.json'))['s_Cabop']
    for n, b, q, r in (('1', 'skin_arg_1', Q['s_Soldier14p'], 1), ('2', 'skin_arg_2', Q['s_Soldier16p'], 1), ('cabo', 'skin_arg_cabo', c10, 0)):
        o, H, im = lamina_p(b, q, not r); guarda(o, 'skin_para_' + n)
        if r: relieve(o, H, 'para_' + n)
