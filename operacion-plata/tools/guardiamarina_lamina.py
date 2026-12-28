"""GUARDIAMARINA · lámina de 2048, relieve y brillo. Lo llama tools/guardiamarina.py; no se corre suelto.
   Cara, orejas y manos salen de las skins del juego (skin_mar_1, skin_arg_1, skin_arg_cabo: mismo desplegado de cabeza, corrido de lugar). La tela se pinta acá: pliegues, costuras y desgaste según la posición de cada punto sobre el cuerpo."""
import os, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter as G_, distance_transform_edt as DT, map_coordinates as MC
from scipy.spatial import cKDTree
from relieve import normal
W = 2048
def sinfondo(a):   # el verde de relleno alrededor de la piel se cambia por la piel más cercana
    from scipy.ndimage import binary_dilation as bd, label; b = np.stack([G_(a[..., k], 1.2) for k in range(3)], -1); f = (b[..., 1] >= b[..., 0] - 1) & (b[..., 1] - b[..., 2] > 5) & (np.abs(b[..., 1] - 58) < 26); q, n = label(f); t = np.bincount(q.ravel()); t[0] = 0; f = bd(t[q] > 1500, iterations=6); i = DT(f, return_distances=False, return_indices=True); return a[i[0], i[1]], f
def pinta(g, L, texto):
    A = g.A; rng = np.random.default_rng(1939); sm, un = g.sm, g.un; HO = g.HO; abre = lambda n: np.asarray(Image.open(A + '/modelos/%s.jpg' % n).convert('RGB')).astype(np.float32)
    # ---- qué punto del cuerpo toca cada punto de la lámina
    TE = ['', 'blusa', 'puno', 'pantalon', 'bota', 'faldon', 'cinto', 'laton', 'polaina', 'cuello', 'camiseta', 'piel', 'panuelo', 'parche', 'banda', 'pared', 'tapa', 'ancla', 'cintag']; T = np.zeros((W, W), 'u1'); P = np.zeros((W, W, 3), np.float32)
    for m in L:
        if m['tela'] in ('piel', 'laton'): continue
        t = TE.index(m['tela'])
        for f in m['F']:
            a, b, c = m['U'][f] - .5; de = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if abs(de) < 1e-9: continue
            lo = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1, 0); hi = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 2, W); y, x = np.mgrid[lo[1]:hi[1], lo[0]:hi[0]]; u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / de; v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / de; k = (u >= -.02) & (v >= -.02) & (u + v <= 1.02)
            if k.any(): T[y[k], x[k]] = t; P[y[k], x[k]] = m['P'][f[0]] + u[k, None] * (m['P'][f[1]] - m['P'][f[0]]) + v[k, None] * (m['P'][f[2]] - m['P'][f[0]])
    vacio = T == 0; d_, ix = DT(vacio, return_indices=True); cerca = d_ < 24; T0 = T.copy(); T = np.where(cerca, T[ix[0], ix[1]], 0).astype('u1'); P = P[ix[0], ix[1]]; es = lambda n: T == TE.index(n); X, Y, Z = P[..., 0], P[..., 1], P[..., 2]; yy, xx = np.mgrid[:W, :W].astype(np.float32)
    ru = lambda s, e=1: (lambda q: q / max(q.std(), 1e-6))(G_(rng.standard_normal((W, W)).astype(np.float32), (s * e, s), mode='wrap')); r1, r4, r14, r50, r120 = (ru(s) for s in (.7, 4, 14, 50, 120)); caja = lambda n: (lambda b: (slice(b[1], b[1] + b[3]), slice(b[0], b[0] + b[2])))(HO[n]); loc = lambda n: ((xx[caja(n)] - HO[n][0] - 2) / (HO[n][2] - 4), (yy[caja(n)] - HO[n][1] - 2) / (HO[n][3] - 4))
    C = np.zeros((W, W, 3), np.float32) + (30, 34, 50); H = np.zeros((W, W), np.float32); B = np.full((W, W), 26., np.float32); mar = abre('skin_mar_1'); lz = mar @ np.array([.3, .59, .11], np.float32); det = np.clip(lz / (G_(lz, 34) + 6), .35, 1.9); det = G_(det, .6)
    AZ = np.array([30, 32, 43], np.float32); LO = np.array([206, 203, 192], np.float32); OR = np.array([190, 146, 62], np.float32)
    # ---- paño azul: blusa, puños, faldón, pantalón y cuello
    ang = np.arctan2(X - g.CX, Z + .004); pl = np.zeros((W, W), np.float32); bl, pa = es('blusa'), es('pantalon'); br = np.abs(X - g.CX) > .235
    tor = bl & ~br; pl += np.where(tor, 1.5 * g.ida(Y, 1.165, 1.18, 1.21, 1.33) * (np.sin(ang * 17 + 2 * np.sin(ang * 3)) * .6 + np.sin(ang * 29 + 1) * .4) + 1.1 * g.ida(Y, 1.2, 1.3, 1.40, 1.52) * np.sin((np.abs(X - g.CX) * 34 + Y * 30) + r120 * 1.2) * sm(.05, .16, np.abs(X - g.CX)), 0)
    # mangas: lo pintado cerca del puño viejo (galón y botones) se reemplaza por frunces
    man = bl & br; ok = man & (yy > 1235); mm_ = G_(ok.astype(np.float32), 16) * man; pl += np.where(man, (1 - mm_) * .8 * np.sin(xx * .16 + 1.5 * r50) , 0); dm = 1 + (det - 1) * mm_ * .9; bol = np.zeros((W, W), np.float32); bol[880:1145, 1525:1765] = 1; bol[1780:1960, 1700:1850] = 1; bol = np.clip(G_(bol, 12) * 1.6, 0, 1); dp = 1 + (det - 1) * (1 - bol); pl += np.where(pa, bol * .7 * r14, 0); D = np.where(man, dm, np.where(pa, dp, 1)); H += pl * .55 + np.where(man | pa, G_(D - 1, 1.2) * 2.6, 0)
    azul = bl | pa | es('puno') | es('faldon') | es('cuello') | es('parche') | es('cintag') | es('banda'); fa = es('faldon'); luzT = (1 + .085 * pl) * (1 + .75 * (D - 1)) * (1 + .035 * r120 + .025 * r50 + .022 * r14 + .03 * r4 + .06 * r1); C[azul] = (AZ * luzT[..., None])[azul]
    gas = np.clip(.5 + .5 * r14 + .45 * r4 - .25, 0, 1) * np.clip((pl * .5 + (D - 1) * 2.2), 0, 1); C[azul] += ((np.array([82, 88, 108]) - C) * (gas * .22)[..., None])[azul]   # lomos gastados
    polvo = np.where(pa, sm(.62, .40, Y) if 0 else 1 - sm(.40, .66, Y), 0) * .55 + np.where(fa, 1 - sm(.96, 1.06, Y), 0) * .42 + np.where(man, 0, 0); polvo = polvo * np.clip(.6 + .16 * r14 + .16 * r4 + .1 * r50, 0, 1.2); C += (np.array([84, 78, 62]) - C) * np.clip(polvo, 0, .8)[..., None] * .5
    H += np.where(azul, r1 * .035 + r4 * .05, 0); B[azul] = 20
    def costura(m, d, paso, s, prof=.35, claro=1.35):   # pespunte: surco e hilo
        r = np.exp(-(d / 1.1) ** 2) * m; h = r * ((np.mod(s, paso) < paso * .62)); C[:] = C * (1 - .28 * np.exp(-(d / 2.2) ** 2) * m)[..., None]; C[:] = C + (C * claro + 9 - C) * (h * .75)[..., None]; H[:] = H - np.exp(-(d / 2.4) ** 2) * m * prof + h * .12
    PX = 2048 / 1.9   # tamaño aproximado: 1 punto ≈ 1 mm
    # torso: costura de hombro, costados y bolsillo de ojal
    costura(tor, (np.abs(np.abs(X - g.CX) - .222)) * 700, 6, Y * 1000); costura(tor & (Z < .2), np.abs(np.abs(ang) - 1.62) * 110, 6, Y * 1000)
    tf = tor & (Z > 0); bx, by = (X - (g.CX + .118)) * 1000, (Y - 1.452) * 1000; dentro = tf & (np.abs(bx) < 41) & (np.abs(by) < 8.5); bor = np.maximum(np.abs(bx) - 40, np.abs(by) - 7.5); C[dentro] *= 1.13; H[dentro] += .8; costura(tf, np.abs(bor) * 1.1, 5, bx + by, .5); r = np.exp(-(((by - 7) / 1.6) ** 2)) * (np.abs(bx) < 38) * tf; C *= (1 - .55 * r)[..., None]
    pes = tf & (np.abs(X - g.CX) < .013) & (np.abs(Y - 1.378) < .018); costura(tf & (np.abs(X - g.CX) < .016) & (np.abs(Y - 1.378) < .020), np.abs(np.maximum(np.abs(X - g.CX) * 1000 - 12, np.abs(Y - 1.378) * 1000 - 17)), 5, xx + yy, .3)
    costura(pa, np.abs(np.abs(np.arctan2(X - np.sign(X) * np.interp(Y, [.1, .535, .975], [.225, .168, .112]), Z + .03)) - 1.57) * 95, 6, Y * 1000, .4)
    # faldón: dobladillo con doble pespunte
    u, v = loc('faldon'); c = caja('faldon'); me = np.zeros((W, W), np.float32); me[c] = 1; dv = np.full((W, W), 99., np.float32)
    for q in (.875, .905): dv[c] = np.abs(v - q) * 128; costura(me, dv, 6, xx, .3)
    C[c] *= (1 - .10 * np.clip(np.sin(u * 40 + 3 * v) * np.sin(u * 23), 0, 1) * sm(0, .4, v))[..., None]; H[c] += (.8 * np.sin(u * 40 + 3 * v) * (1 - sm(.2, .9, v)))
    # puño
    u, v = loc('puno'); c = caja('puno'); me[:] = 0; me[c] = 1; dv[:] = 99; dv[c] = np.minimum(np.abs(v - .12), np.abs(v - .88)) * 56; costura(me, dv, 6, xx, .3)
    # cuello marinero: tres vivos blancos
    u, v = loc('cuello'); c = caja('cuello'); q = -.012 + np.clip(v, 0, .8) / .8 * .062 + np.clip(v - .8, 0, 1) / .2 * .115; w = sum(np.clip((.0028 - np.abs(q - z)) / .0007 + .5, 0, 1) for z in (.0125, .0235, .0345)); C[c] += (np.array([226, 226, 220]) * (1 + .03 * r4[c] + .05 * r1[c])[..., None] - C[c]) * (w * .96)[..., None]; H[c] += w * .55; dv[:] = 99; me[:] = 0; me[c] = 1; dv[c] = np.abs(q - .0045) * 1500; costura(me, dv, 6, xx, .2)
    # camiseta blanca
    u, v = loc('camiseta'); c = caja('camiseta'); C[c] = np.array([216, 214, 206]) * (1 + .03 * r14[c] + .03 * r4[c] + .02 * np.sin(u * 300))[..., None]; k = v < .12; C[c] *= np.where(k, .95 + .06 * np.sin(u * 420), 1)[..., None]; C[c] *= (1 - .35 * np.exp(-((v - .13) * 45) ** 2))[..., None]; pg = np.sin((u - .5) * 26 * (1.2 - v) + 2 * v) * sm(.2, .8, v); C[c] *= (1 + .05 * pg)[..., None]; H[c] += pg * .5 + k * .5
    # pañuelo de seda negra
    for n in ('panuelo', 'nudo'): u, v = loc(n); c = caja(n); pg = np.sin(u * 19 + 1.6 * np.sin(v * 9)) * .6 + np.sin(u * 37 + v * 6) * .4; C[c] = np.array([25, 25, 27]) * (1 + .38 * pg + .08 * r4[c] + .06 * r1[c])[..., None]; H[c] = pg * .9; B[c] = 58
    # ---- lona blanca: cinturón, polainas, gorra
    def lona(n, base=LO): c = caja(n); C[c] = base * (1 + .022 * r50[c] + .03 * r14[c] + .025 * r4[c] + .028 * r1[c])[..., None]; H[c] = r1[c] * .04 + r4[c] * .05; B[c] = 16; return loc(n) + (c,)
    def mancha(c, m, col=(120, 108, 84)): C[c] += (np.array(col, np.float32) - C[c]) * np.clip(m, 0, .9)[..., None]
    u, v, c = lona('cinto', LO * .97); on = np.sin(v * 2 * np.pi * 15); es_ = np.sin(xx[c] * 2.1 + (np.floor(v * 15) % 2) * 3.14); C[c] *= (1 + .07 * on + .045 * es_)[..., None]; H[c] += on * .35 + es_ * .12; mancha(c, .22 * np.clip(r14[c] * .5 + .1, 0, 1) + .20 * (sm(.90, 1, v) + sm(.10, 0, v) if 0 else sm(.90, 1, v) + 1 - sm(0, .1, v)))
    mmx, mmy = u * 520, (v - .5) * 76
    for x0 in (104, 146, 166, 230, 250, 314, 334, 398, 418, 482):
        for y0 in (-21, 0, 21): d = np.hypot(mmx - x0, mmy - y0); C[c] *= (1 - .55 * np.exp(-((d - 4.6) / 1.5) ** 2))[..., None]; k = np.clip(4.4 - d, 0, 1); C[c] += (np.array([150, 112, 52]) * (1 + .3 * np.clip((y0 - mmy) / 4, -1, 1))[..., None] - C[c]) * k[..., None]; hu = np.clip(1.9 - d, 0, 1); C[c] *= (1 - .75 * hu)[..., None]; H[c] += k * .8 - hu; B[c] += (120 - B[c]) * k
    u, v, c = lona('polaina', LO * .98); yq = g.mez(.392, .117, (v - .03) / .94); ar = np.sin(yq * 260 + 2.2 * np.sin(u * 12.6) + r50[c]) * g.ida(yq, .12, .15, .21, .29) + .5 * np.sin(yq * 150 + u * 25) * g.ida(yq, .2, .25, .36, .39); C[c] *= (1 + .075 * ar)[..., None]; H[c] += ar * .9; mancha(c, (1 - sm(.12, .23, yq)) * np.clip(.42 + .3 * r14[c] + .2 * r4[c], 0, 1) * .75 + .16 * np.clip(r50[c] * .5, 0, 1))
    def raya(c, d, prof=.5, os=.35): H[c] -= np.exp(-(d / 2) ** 2) * prof; C[c] *= (1 - os * np.exp(-(d / 1.5) ** 2))[..., None]
    for u0 in (0, 1, .5): raya(c, np.abs(u - u0) * 352 - (4 if u0 == .5 else 3), .4, .22); C[c] *= (1 + .05 * np.exp(-((u - u0) * 352 / 2.) ** 2))[..., None]
    raya(c, np.abs(u - .285) * 352, .9, .45); raya(c, np.abs(u - .300) * 352, .3, .15); raya(c, np.abs(v - .065) * 326, .3, .2); raya(c, np.abs(v - .94) * 326, .3, .2)
    for yb in (.366, .322, .279, .238, .199, .160): d = np.hypot(np.clip(np.abs((u - .262) * 352) - 7, 0, 99), (yq - yb) * 1180); C[c] *= (1 - .5 * np.exp(-(d / 1.5) ** 2))[..., None]
    BL = np.array([228, 227, 220], np.float32); u, v, c = lona('tapa', BL); R = np.hypot(u - .5, v - .5) * 2; a_ = np.arctan2(u - .5, v - .5); raya(c, np.abs(R - .93) * 148, .4, .22); C[c] *= (1 + .035 * np.sin(a_ * 7 + R * 4) * sm(.1, .5, R))[..., None]; H[c] += .6 * np.sin(a_ * 7 + R * 4) * sm(.1, .5, R)
    u, v, c = lona('pared', BL); pg = np.sin(u * 2 * np.pi * 21 + 2 * np.sin(u * 19)) * sm(.45, 1, v); C[c] *= (1 + .04 * pg)[..., None]; H[c] += pg * .6; C[c] *= (1 - .32 * sm(.86, 1, v))[..., None]; raya(c, np.abs(v - .14) * 100, .3, .2); C[c][:] = C[c]
    for n in ('laton',): u, v = loc(n); c = caja(n); C[c] = np.array([150, 118, 64]) * (1.12 - .35 * v + .05 * r4[c] + .05 * r1[c])[..., None]; H[c] = 0; B[c] = 150
    c = caja('forro'); C[c] = AZ * .7
    # ---- oro bordado: ancla, galón y letras, dibujados grandes y achicados
    E_ = 8
    def ancla(d, cx, cy, h, gi, col):   # ancla de pie girada gi radianes
        co, si = np.cos(gi), np.sin(gi); t = lambda x, y: (cx + (x * co - y * si) * h, cy + (x * si + y * co) * h); w = max(1, int(h * .075)); li = lambda ps, e=1.: d.line([t(*p) for p in ps], fill=col, width=int(w * e), joint='curve')
        li([(0, -.36), (0, .46)], 1.15); li([(-.17, -.24), (.17, -.24)]); r_ = [(.085 * np.cos(a), -.44 + .085 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 20)]; li(r_, .8); ar = [(.21 * np.sin(a), .25 + .21 * np.cos(a)) for a in np.linspace(-1.25, 1.25, 22)]; li(ar, 1.1)
        for s in (-1, 1): e = (s * .21 * np.sin(1.25), .25 + .21 * np.cos(1.25)); d.polygon([t(e[0] + s * .07, e[1] - .15), t(e[0] - s * .13, e[1] + .02), t(e[0] + s * .10, e[1] + .06)], fill=col); q = t(s * .17, -.24); d.ellipse([q[0] - w * .7, q[1] - w * .7, q[0] + w * .7, q[1] + w * .7], fill=col)
        q = t(0, .47); d.ellipse([q[0] - w * .8, q[1] - w * .8, q[0] + w * .8, q[1] + w * .8], fill=col)
    def borda(c, m):   # m: máscara 0..1 del bordado
        m = m.astype(np.float32); C[c] *= (1 - .55 * np.clip(G_(m, 1.6) - m, 0, 1))[..., None]; h = G_(m, .9); lu = np.clip(1 + (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * -.9, .6, 1.5); hilo = 1 + .13 * np.sin((xx[c] + yy[c]) * 1.9); C[c] += (OR * (lu * hilo)[..., None] - C[c]) * m[..., None]; H[c] += h * 1.1; B[c] += (95 - B[c]) * m
    def lienzo(w, h, f): I = Image.new('L', (w * E_, h * E_)); f(ImageDraw.Draw(I), w * E_, h * E_); return np.asarray(I.resize((w, h), Image.LANCZOS)) / 255
    cruz = lambda d, cx, cy, h: [ancla(d, cx, cy, h, s * .74, 255) for s in (1, -1)]
    lona('ancla', BL); b = HO['ancla']; borda(caja('ancla'), lienzo(b[2], b[3], lambda d, w, h: cruz(d, w * .5, h * .50, h * .98)))
    b = HO['pared']; em = np.roll(lienzo(b[2], b[3], lambda d, w, h: cruz(d, w * .5, h * .50, h * .62)), b[2] // 2, 1); borda(caja('pared'), em)
    c = caja('parche'); u, v = loc('parche'); C[c] = AZ * .84 * (1 + .04 * r4[c] + .06 * r1[c])[..., None]; b = HO['parche']
    def par(d, w, h): cruz(d, w * .5, h * .36, h * .62); d.line([(w * .24, h * .68), (w * .5, h * .83), (w * .76, h * .68)], fill=255, width=int(h * .085), joint='curve')
    borda(c, lienzo(b[2], b[3], par)); lados = np.minimum(np.minimum(u, 1 - u) * b[2] - 9, np.minimum(v * b[3] - 9, (.985 - v - .20 * np.abs(u - .5) * 2) * b[3] - 5)); raya(c, np.abs(lados), .5, .4); fu = lados < 0; C[c] = np.where(fu[..., None], AZ * (1 + .05 * r4[c])[..., None], C[c])
    for n in ('banda', 'bandab', 'cintag'): c = caja(n); u, v = loc(n); C[c] = np.array([25, 28, 44]) * (1 + .05 * r4[c] + .05 * r1[c] + .05 * np.sin(yy[c] * 2.2))[..., None]; B[c] = 42; H[c] = np.sin(yy[c] * 2.2) * .1; k = np.minimum(v, 1 - v); C[c] *= (1 + .45 * np.exp(-((k - .07) * 40) ** 2))[..., None]
    fu = next((f for f in ('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') if os.path.exists(f)), None); fo = ImageFont.truetype(fu, 300); bb = fo.getbbox(texto, stroke_width=0); I = Image.new('L', (bb[2] - bb[0] + 20, bb[3] - bb[1] + 20)); ImageDraw.Draw(I).text((10 - bb[0], 10 - bb[1]), texto, font=fo, fill=255); b = HO['banda']; an = min(440, int(I.width / I.height * 38 * 1.15)); m = np.zeros((b[3], b[2]), np.float32); q = np.asarray(I.resize((an, 38), Image.LANCZOS)) / 255.; m[(b[3] - 38) // 2:(b[3] - 38) // 2 + 38, (b[2] - an) // 2:(b[2] - an) // 2 + an] = q; borda(caja('banda'), m)
    # ---- botines negros, sobre los pintados del juego
    bo = es('bota'); C[bo] = (np.array([33, 32, 32]) * np.clip(lz / 52, .25, 3.2)[..., None] ** .8)[bo]; H[bo] = (G_(det - 1, 1) * 1.6)[bo]; B[bo] = 70; mb = bo * np.clip(1 - sm(.03, .09, Y), 0, 1) * np.clip(.4 + .3 * r14, 0, 1) * .5; C += (np.array([74, 66, 52]) - C) * mb[..., None]
    # ---- sombra de contacto: cada prenda oscurece a la de abajo
    nube = lambda *n: cKDTree(np.concatenate([p for m in L if m['tela'] in n for p in (m['P'], m['P'][m['F']].mean(1), (m['P'][m['F'][:, 0]] + m['P'][m['F'][:, 1]]) / 2)]))
    for bajo, arriba, al, f in (('blusa', ('cuello', 'panuelo', 'cinto'), .034, .50), ('faldon', ('cinto',), .024, .45), ('pantalon', ('faldon', 'polaina'), .045, .45), ('polaina', ('pantalon',), .030, .40), ('bota', ('polaina',), .025, .55), ('camiseta', ('cuello', 'panuelo'), .024, .30), ('cuello', ('panuelo',), .014, .30)):
        k = es(bajo) & (d_ < 6); d = nube(*arriba).query(P[k], workers=-1)[0]; q = np.ones((W, W), np.float32); q[k] = 1 - f * (1 - sm(.004, al, d)) ** 1.3; C *= q[..., None]
    if True: y = Y; k = pa; C[k] *= (1 - .35 * g.ida(Y, .74, .84, .90, .98) * np.exp(-((X - g.CX) / .035) ** 2))[k][..., None]   # entrepierna
    # ---- piel: cabeza, orejas y manos del juego
    cab = np.zeros((W, W), bool); cab[0:566, 1125:] = 1; cab[1770:2048, 0:440] = 1; cab &= (T0 == 0); piel = lambda a: a[(a[..., 0] > 110) & (a[..., 0] > a[..., 2] * 1.25)].mean(0)
    H[cab] = 0; B[cab] = 34; carp = A + '/modelos/'; tono0 = piel(mar[60:260, 1450:1750])
    for i, (sk, br_) in enumerate((('skin_arg_1', 0), ('skin_mar_1', 0), ('skin_arg_cabo', 0)), 1):
        q = mar.copy(); q[0:566, 1125:], fo_ = sinfondo(q[0:566, 1125:]); q[1770:, :440] = sinfondo(q[1770:, :440])[0]
        if sk != 'skin_mar_1':
            s = abre(sk); s[0:530, 1130:] = sinfondo(s[0:530, 1130:])[0]; x0, y0 = xx[0:566, 1130:] - 1130, yy[0:566, 1130:]; sx, sy = (x0 - 475) / 1.06 + 500, (y0 - 317) / 1.325 + 170; n_ = np.stack([MC(s[..., k], [sy, np.clip(sx, 104, 908) + 1130], order=1, mode='nearest') for k in range(3)], -1); t = piel(s[80:220, 1480:1760]) / tono0; tonos = np.clip(q * t, 0, 255); q[1770:2048, 0:440] = tonos[1770:2048, 0:440]
            dentro = (sm(4, 40, sy) * (sy < 512)).astype(np.float32); q[0:566, 1130:] = n_ * dentro[..., None] + tonos[0:566, 1130:] * (1 - dentro)[..., None]
            ore = np.zeros((566, W - 1125), np.float32); ore[0:196, 1838 - 1125:1962 - 1125] = 1; ore = G_(ore * ~fo_, 1.5)[..., None]; q[0:566, 1125:] += (tonos[0:566, 1125:] - q[0:566, 1125:]) * ore   # la oreja suelta es la del cuerpo de base, con el tono de esta cara
        O = np.where(cab[..., None], q, C); Image.fromarray(np.clip(O + .5, 0, 255).astype('u1')).save(carp + 'skin_gmar_%d.jpg' % i, quality=88, subsampling=1)
    normal(H, 1., 1.).save(carp + 'relieve_gmar.jpg', quality=84); Image.fromarray(np.clip(255 - .78 * B, 0, 255).astype('u1')).resize((1024, 1024), Image.LANCZOS).save(carp + 'brillo_gmar.jpg', quality=82)
    print('láminas listas')
