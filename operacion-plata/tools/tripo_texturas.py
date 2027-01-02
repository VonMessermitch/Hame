"""Muestras de material pintadas por programa para las piezas que tools/tripo_piezas.py hace de cero. No usan ninguna foto.
   M[nombre] = (ancho, alto, píxeles por metro, función). La veta de la madera corre a lo ancho de la muestra."""
import numpy as np
from scipy import ndimage as nd
H = lambda c: np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], float) / 255
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def ru(w, h, sx, sy, s):
    """ruido suave sin costura: sx, sy = tamaño de la mancha en píxeles; media 0, desvío 1"""
    fx = np.fft.fftfreq(w)[None] * sx; fy = np.fft.fftfreq(h)[:, None] * sy; a = np.fft.ifft2(np.fft.fft2(np.random.default_rng(s).normal(size=(h, w))) * np.exp(-9 * (fx ** 2 + fy ** 2))).real; return (a - a.mean()) / (a.std() + 1e-9)
mez = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]
def madera(w, h, cs, s, gris=.35, nudos=3, grieta=.5):
    """tabla: vetas que esquivan los nudos, fibra fina, poros y rajas. cs: claro, medio, oscuro, gris de intemperie"""
    r = np.random.default_rng(s); y, x = np.mgrid[0:h, 0:w].astype(float); d = np.zeros((h, w)); K = np.zeros((h, w)); A = np.zeros((h, w))
    for _ in range(nudos):
        a, b, q = r.uniform(.06, .94) * w, r.uniform(.15, .85) * h, r.uniform(4, 8); dx, dy = (x - a) / (q * 4.5), (y - b) / (q * 1.7); e = np.exp(-dx ** 2 - dy ** 2); d += np.sign(y - b + .01) * e * q * 1.6; t = np.hypot((x - a) / 1.5, y - b) / q; K = np.maximum(K, ss(1.05, .7, t)); A = np.maximum(A, ss(1.7, 1., t))
    v = y - d + ru(w, h, 420, 40, s + 1) * 5; c = np.sin(v * .33 + ru(w, h, 700, 60, s + 2) * 3.2); an = ss(-.2, 1, c) * .55 + .45 * ss(-1, 1.4, ru(w, h, 500, 9, s + 3)); fi = ru(w, h, 90, 1.6, s + 4); po = ss(1.5, 2.4, ru(w, h, 34, 1.5, s + 5)); ra = ss(2.7 - grieta, 3.3 - grieta, ru(w, h, 240, 3, s + 6)); g = ss(-.9, 1.3, ru(w, h, 260, 46, s + 8)) * gris
    C = mez(mez(np.broadcast_to(cs[0], (h, w, 3)), cs[1], an), cs[2], np.clip(A * .6 + K * .55, 0, 1)); C = mez(C, cs[3], g); C = C * .74 + C.mean(-1, keepdims=True) * .26; return np.clip(C * (1 + fi * .055 - po * .22 - ra * .55)[..., None], 0, 1)
def azuela(C): h, w = C.shape[:2]; a = ru(w, h, 34, 20, 52); b = ss(.22, 0, np.abs(a)); return np.clip(C * (1 - b * .13 + a * .035)[..., None], 0, 1)   # marcas del tallado
def corte(w, h, s):
    y, x = np.mgrid[0:h, 0:w].astype(float); q = np.hypot(x - w * .47, y - h * .52) + ru(w, h, 60, 60, s) * 2.5; c = .5 + .5 * np.sin(q * .75); a = np.arctan2(y - h * .52, x - w * .47); ra = ss(.05, 0, np.abs(np.sin(a * 2.5 + .6 + ru(w, h, 60, 60, s + 1) * .12))) * ss(w * .5, 4, q); C = mez(np.broadcast_to(H('9c8360'), (h, w, 3)), H('78603f'), c * .6 + .2); return np.clip((C * .8 + C.mean(-1, keepdims=True) * .2) * (1 - ra * .5 - .28 * ss(w * .36, w * .5, q) + ru(w, h, 2, 2, s + 2) * .04)[..., None], 0, 1)
def corteza(w, h, s):
    a = ru(w, h, 46, 12, s); b = ru(w, h, 120, 26, s + 1); g = ss(.25, 0, np.abs(a + b * .4)); C = mez(np.broadcast_to(H('6b5845'), (h, w, 3)), H('857663'), ss(-.5, 1.4, b)); return np.clip(C * (1 - g * .5 + ru(w, h, 5, 2, s + 2) * .07)[..., None], 0, 1)
def pulido(w, h, s): return madera(w, h, [H('a98a62'), H('8f6f49'), H('6a4e33'), H('8d8474')], s, .35, 2, .3)   # palo descortezado
def metal(w, h, base, ox, s, gasto=.5, chorro=0., brillo=.05):
    """chapa pintada: saltaduras con óxido, mugre y, si se pide, chorreaduras hacia abajo"""
    a = ru(w, h, 60, 60, s) * .55 + ru(w, h, 6, 6, s + 1) * .5 + ru(w, h, 2.2, 2.2, s + 2) * .35; t = 1.75 - gasto; k = ss(t, t + .5, a) * .85; bo = ss(t - .22, t, a) * (1 - k); C = np.broadcast_to(base, (h, w, 3)) * (1 + ru(w, h, 90, 90, s + 3) * .06 + ru(w, h, 2, 2, s + 4) * .018)[..., None]; C = C * (1 + bo * .16)[..., None]; O = mez(np.broadcast_to(ox, (h, w, 3)), ox * .55, ss(-.6, 1.3, ru(w, h, 7, 7, s + 5))); C = mez(C, O, k); mu = ss(.4, 2, ru(w, h, 60, 110, s + 6)); C = C * (1 - mu * .2)[..., None]
    if chorro: C = mez(C, ox * .8, ss(.9, 2.6, ru(w, h, 5, 160, s + 7)) * chorro * .55)
    ry = ss(2.3, 3.2, ru(w, h, 70, 1.2, s + 8)) + ss(2.5, 3.3, ru(w, h, 1.2, 60, s + 9)); return np.clip(C * (1 + ry * brillo * 3)[..., None], 0, 1)
def lona(w, h, base, s, barro=0., manchas=.5):
    """un paño: trama, costura doble a la izquierda, arrugas, humedad y barro abajo"""
    y, x = np.mgrid[0:h, 0:w].astype(float); tr = np.sin(x * np.pi / 1.5) * .022 + np.sin(y * np.pi / 1.5) * .022; hi = ru(w, h, 1.4, 40, s) * .009 + ru(w, h, 40, 1.4, s + 1) * .009; m = ru(w, h, 150, 190, s + 2) * .022 * manchas * 2 + ru(w, h, 34, 50, s + 3) * .016; ar = ru(w, h, 90, 22, s + 4) * .014 + ru(w, h, 20, 120, s + 5) * .014; C = np.broadcast_to(base, (h, w, 3)) * (1 + tr + hi + m + ar)[..., None]
    for c, a in ((10, .30), (0, .2), (w, .2)): C = C * (1 - a * np.exp(-((x - c) / 2.2) ** 2))[..., None]
    C = C * (1 + .07 * ((x > 1) & (x < 10)))[..., None]; pu = ((np.abs(x - 4) < 1) | (np.abs(x - 7.5) < .8)) & (y % 7 < 4); C = np.where(pu[..., None], C * 1.16, C); w2 = ss(1.1, 2.1, ru(w, h, 120, 120, s + 6)) * manchas; C = mez(C, C * np.array([.93, .91, .85]), w2)
    if barro: q = ss(h * (1 - .2 * barro), h, y + ru(w, h, 40, 40, s + 7) * 22); C = mez(C, H('6e5a40') * (1 + ru(w, h, 4, 4, s + 8) * .08)[..., None], q * .75)
    return np.clip(C, 0, 1)
def soga(w, h, c, s, paso=14):
    y, x = np.mgrid[0:h, 0:w].astype(float); f = ((x + y * paso * 3 / h) % paso) / paso; return np.clip(c * (.58 + .52 * np.sin(f * np.pi) ** .7 + ru(w, h, 3, 2, s) * .07)[..., None], 0, 1)
def liso(w, h, c, s, k=.03): return np.clip(c * (1 + ru(w, h, 14, 14, s) * k + ru(w, h, 2, 2, s + 1) * k * .5)[..., None], 0, 1)
def espejo(w, h, s):
    """cielo arriba, monte y campo abajo, con el azogue gastado en los bordes"""
    y, x = np.mgrid[0:h, 0:w].astype(float); t = y / h; C = mez(np.broadcast_to(H('c3d2dc'), (h, w, 3)), H('8fa9ba'), 1 - t); C = mez(C, H('5d6a4c'), ss(.6, .64, t + ru(w, h, 18, 60, s) * .018)); C = mez(C, H('8b8358'), ss(.7, .8, t)); b = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)); return np.clip(mez(C, H('4c4a42'), ss(7, 1, b + ru(w, h, 9, 9, s + 1) * 1.6) * .8), 0, 1)
def alambre(w, h, s):
    """vueltas de alambre apretadas: la dirección del alambre es el ancho"""
    y, x = np.mgrid[0:h, 0:w].astype(float); p = 9.; f = ((y + ru(w, h, 90, 20, s) * 2.4) % p) / p; l = np.sin(f * np.pi); tw = .5 + .5 * np.sin(x * .8 + y * 1.3); C = mez(np.broadcast_to(H('17171a'), (h, w, 3)), H('7d7a74'), ss(.35, 1, l) * (.55 + .45 * tw)); return np.clip(mez(C, H('6b4328') * (.5 + .6 * l)[..., None], ss(.4, 2.4, ru(w, h, 12, 7, s + 1)) * .45), 0, 1)
def brasas(w, h, s):
    a = ru(w, h, 16, 16, s); g = ss(.16, 0, np.abs(a)); C = mez(np.broadcast_to(H('28262a'), (h, w, 3)), H('8c8880'), ss(.2, 1.8, ru(w, h, 24, 24, s + 1)) * .8); return np.clip(C * (1 - g * .5 + ru(w, h, 3, 3, s + 2) * .1)[..., None], 0, 1)
def letras(w, h, base, s):
    """frente de una lata de nafta: letras de plantilla, sin marca"""
    from PIL import Image, ImageDraw, ImageFont; C = metal(w, h, base, H('7a4526'), s, .35, .5); im = Image.new('L', (w, h)); d = ImageDraw.Draw(im)
    try: f = ImageFont.truetype('DejaVuSans-Bold.ttf', int(w * .2))
    except OSError: f = ImageFont.load_default(int(w * .2))
    for t, y in (('NAFTA', .33), ('20 L', .55)): b = d.textbbox((0, 0), t, font=f); d.text(((w - b[2] + b[0]) / 2 - b[0], y * h), t, 255, f)
    a = nd.gaussian_filter(np.asarray(im, float) / 255, .7) * (1 - ss(.7, 1.5, ru(w, h, 8, 8, s + 9))); return mez(C, H('c9c2ac'), a * .8)
TABLA = [H('94795a'), H('78604a'), H('4a3929'), H('8b857a')]; VIEJA = [H('75604a'), H('5d4936'), H('382a1e'), H('7b756b')]; CANOA = [H('6b5844'), H('5c4936'), H('3a2c20'), H('736b5f')]; CAJON = [H('a88c62'), H('8d6f4a'), H('5c4630'), H('938b7b')]
M = {
 'tabla': (1024, 256, 450, lambda w, h: madera(w, h, TABLA, 11, .5, 4, .6)), 'vieja': (1024, 224, 450, lambda w, h: madera(w, h, VIEJA, 31, .35, 4, .7)), 'canoa': (1024, 320, 330, lambda w, h: azuela(madera(w, h, CANOA, 51, .6, 5, .9))), 'cajon': (768, 192, 560, lambda w, h: madera(w, h, CAJON, 71, .3, 3, .4)),
 'corte': (128, 128, 700, lambda w, h: corte(w, h, 5)), 'corteza': (768, 160, 420, lambda w, h: corteza(w, h, 9)), 'palo': (1024, 128, 450, lambda w, h: pulido(w, h, 15)),
 'hierro': (384, 384, 420, lambda w, h: metal(w, h, H('3b3a3a'), H('5e3a25'), 21, .75, 0, .1)), 'verde': (512, 512, 420, lambda w, h: metal(w, h, H('4a4d38'), H('6a4127'), 23, .36, .45)), 'verde2': (256, 256, 420, lambda w, h: metal(w, h, H('34372b'), H('5a3a26'), 27, .4, .3)), 'zinc': (320, 320, 620, lambda w, h: metal(w, h, H('767a79'), H('74553c'), 29, .2, .35, .07)), 'lata': (320, 512, 1100, lambda w, h: letras(w, h, H('6d3a2c'), 33)), 'hojalata': (320, 448, 1100, lambda w, h: metal(w, h, H('989386'), H('75492b'), 35, .5, .35)),
 'hollin': (192, 192, 420, lambda w, h: metal(w, h, H('232222'), H('4a3226'), 37, .5)), 'laton': (192, 192, 900, lambda w, h: liso(w, h, H('97825a'), 39, .02)), 'acero': (128, 128, 500, lambda w, h: liso(w, h, H('7c7e7e'), 41, .07)), 'esmalte': (192, 192, 900, lambda w, h: metal(w, h, H('adaea6'), H('2c2c33'), 43, .12)), 'papel': (128, 64, 600, lambda w, h: liso(w, h, H('d9cfb4'), 45, .03)), 'vidrio': (64, 96, 500, lambda w, h: liso(w, h, H('7d9188'), 47, .02)), 'negro': (64, 64, 500, lambda w, h: liso(w, h, H('1d1b1a'), 49, .1)), 'blanco': (64, 64, 500, lambda w, h: liso(w, h, H('cfcabb'), 50, .05)),
 'lona': (480, 960, 600, lambda w, h: lona(w, h, H('938a6c'), 61, 1, .55)), 'lonab': (480, 960, 400, lambda w, h: lona(w, h, H('c4bba4'), 63, .8, .5)), 'sombra': (192, 192, 150, lambda w, h: lona(w, h, H('4c432c'), 65)), 'sombrab': (192, 192, 150, lambda w, h: lona(w, h, H('6d644e'), 67)),
 'soga': (256, 32, 2600, lambda w, h: soga(w, h, H('a58a5c'), 81)), 'espejo': (128, 160, 1000, lambda w, h: espejo(w, h, 83)), 'alambre': (512, 192, 620, lambda w, h: alambre(w, h, 85)), 'brasas': (192, 192, 420, lambda w, h: brasas(w, h, 87)), 'ceniza': (192, 192, 300, lambda w, h: liso(w, h, H('77716a'), 89, .05))}
def red(n=512):
    """plancha aparte con transparencia para la red: malla arriba, palo, soga y corcho abajo"""
    h0 = 384; y, x = np.mgrid[0:n, 0:n].astype(float); p = 32.; u, v = (x + y) / 2 ** .5, (x - y) / 2 ** .5; q = p / 2 ** .5; u = (x + y) % p; v = (x - y) % p; d = np.minimum(np.minimum(u, p - u), np.minimum(v, p - v)) / 2 ** .5; nu = np.minimum(np.hypot((x % p) - 0, (y % p) - 0), np.minimum(np.hypot((x % p) - p, (y % p)), np.minimum(np.hypot(x % p, (y % p) - p), np.hypot((x % p) - p, (y % p) - p)))); nu = np.minimum(nu, np.hypot((x % p) - p / 2, (y % p) - p / 2)); a = np.maximum(ss(2.1, .9, d), ss(3.9, 2.6, nu)); C = H('b09a70') * (1 + ru(n, n, 40, 40, 3) * .14 + ru(n, n, 2, 2, 4) * .07 - .25 * ss(0, 2, d))[..., None]
    for y0, k in ((h0, pulido(n, 80, 15)), (h0 + 80, soga(n, 24, H('a58a5c'), 81)), (h0 + 104, liso(n, 24, H('866c50'), 7, .12))): C[y0:y0 + len(k)] = k; a[y0:y0 + len(k)] = 1
    return (np.dstack([np.clip(C, 0, 1), a]) * 255 + .5).astype('u1')
def pinta(n): w, h, _, f = M[n]; return (np.clip(f(w, h), 0, 1) * 255 + .5).astype('u1')
