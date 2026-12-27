"""Medidas y pintura de las cuatro caras de tools/tripo_civiles.py. Todo en metros sobre la persona parada (x, y del frente; x crece hacia la derecha de la imagen).
   La piel de base sale de la textura original, emparejada; ojos, cejas, labios y bigote se pintan sobre un plano de frente a 0,1 mm y de ahí pasan a la textura."""
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter as gf, distance_transform_edt as edt
from scipy.spatial import cKDTree
from tripo_malla import ss, toma
mm = .001
# eje: x y z del eje vertical de la cabeza · alto: y de abajo del mentón y de la frente · menton: hasta dónde baja la cara · giro: cuánto más abajo gira la cabeza (.019; el chal de la señora sube más) · piel: tono de referencia · tapa: manchas de la textura original (esfera x, y, z, radio en cm)
CARA = {
 'tr_joven': dict(tapa=[(-5.6, 138.9, -6.2, .9)], raya=[(-3.8, 149.9), (-2.8, 150.1), (-1.0, 150.9), (.4, 151.8), (1.2, 152.9), (2.0, 154.2)], eje=(.004, -.02), alto=(1.405, 1.592), menton=1.408, piel=(.86, .625, .49), liso=.35,
    ojos=dict(x=(-.0315, .0372), y=1.5165, a=14.2, hu=4.8, hl=3.5, iris=(.37, .345, .28), r=5.7, sube=.9, pest=1.0),
    cejas=dict(color=(.23, .145, .095), n=150, pts=[(8.5, 13.2), (17, 16.6), (26, 17.2), (37.5, 13.2)], g=(3.1, 3.4, 2.5, .9), a=.52),
    boca=dict(x=.0062, y=1.4530, w=22.5, hu=5.2, hl=6.8, color=(.66, .345, .295), a=.72, linea=.62), nariz=dict(x=.0085, y=1.4765, d=8.2, a=.45), rubor=.05, borra=[(-.0235, 1.4500, 9, 6)]),
 'tr_senora': dict(eje=(.005, -.01), alto=(1.332, 1.515), menton=1.335, giro=.011, piel=(.80, .555, .435), cuello=0,
    ojos=dict(x=(-.0272, .0345), y=1.4405, a=13.6, hu=3.8, hl=3.1, iris=(.30, .20, .13), r=5.5, sube=.4, pest=.55, vieja=1), rubor=0),
 'tr_nene': dict(eje=(.0015, -.01), alto=(1.10, 1.29), menton=1.10, piel=(.87, .64, .49), pelirrojo=1.52, tapa=[(5, 111.9, -6.2, 1.5, 111.15, -6.2, .4), (4.4, 112.6, -7.8, 1.5, 111.15, -6.2, .4)], alisa=1, vueltas=6, plancha=[(3.6, 112.4, 6.5, 2.8, 25), (2.6, 116.6, 7.6, 1.5, 12)], liso=.35,
    ojos=dict(x=(-.0392, .0418), y=1.2085, a=14.6, hu=6.1, hl=4.6, iris=(.33, .205, .115), r=6.5, sube=.3, pest=.75),
    cejas=dict(color=(.42, .235, .125), n=120, pts=[(9.5, 15.2), (18, 17.8), (27, 18.3), (38.5, 14.8)], g=(2.9, 3.2, 2.4, .9), a=.42),
    boca=dict(x=.0035, y=1.1395, w=20.5, hu=4.6, hl=6.2, color=(.70, .39, .33), a=.62, linea=.55), nariz=dict(x=.0035, y=1.1655, d=7.4, a=.42), rubor=.05, pecas=70, borra=[(-.0580, 1.1385, 4, 4)]),
 'tr_obrero': dict(eje=(-.007, -.01), alto=(1.500, 1.668), menton=1.503, piel=(.78, .545, .42), frente=.04, tono=.8, liso=.65, mancha=1.52, tapa=[(5.3, 151.5, -3.5, 2.1), (4.6, 154, -1.4, .7)], borra=[(.0095, 1.632, 7, 15)],
    ojos=dict(x=(-.0425, .0290), y=1.6275, a=14.0, hu=4.1, hl=3.1, iris=(.33, .29, .22), r=5.7, sube=.7, pest=.7, vieja=.35),
    cejas=dict(color=(.20, .125, .08), n=190, pts=[(8.5, 9.8), (17, 13.4), (27, 14.8), (38.5, 10.8)], g=(3.4, 3.7, 2.8, 1.0), a=.5),
    bigote=dict(x=-.0085, y=1.5665, w=39, color=(.24, .155, .095)), boca=dict(x=-.0085, y=1.5565, w=22, hu=2.2, hl=5.6, color=(.62, .345, .285), a=.55, linea=.5), nariz=dict(x=-.0060, y=1.5870, d=8.6, a=.45), rubor=0)}
def nucleo(k, P):
    """triángulos que van sí o sí en la cara aunque sean oscuros: ojos, cejas, bigote y frente"""
    c = CARA[k]; x = np.abs(P[:, 0] - c['eje'][0]); o = c['ojos']; f = P[:, 2] > c['eje'][1] + .03; return f & (P[:, 1] > c['alto'][0] + .012) & (x < .058) & (P[:, 1] < o['y'] + c.get('frente', .017))
LUMA = np.array([.35, .5, .15])
class Lienzo:
    """plano de frente a 0,1 mm por píxel; arriba = y máximo"""
    P = 1e-4
    def __init__(s, x0, x1, y0, y1):
        s.x0, s.y1 = x0, y1; s.w, s.h = int((x1 - x0) / s.P), int((y1 - y0) / s.P); s.X = x0 + (np.arange(s.w) + .5) * s.P; s.Y = (y1 - (np.arange(s.h) + .5) * s.P)[:, None]
        s.C = np.zeros((s.h, s.w, 3), 'f4'); s.A = np.zeros((s.h, s.w), 'f4'); s.M = np.ones((s.h, s.w, 3), 'f4')
    def sobre(s, a, c): a = np.clip(a, 0, 1)[..., None]; s.C = s.C * (1 - a) + a * np.asarray(c, 'f4'); s.A = s.A * (1 - a[..., 0]) + a[..., 0]
    def oscurece(s, a, tinte=(.75, 1, 1.1)): s.M *= 1 - np.clip(a, 0, 1)[..., None] * np.array(tinte, 'f4')
    def pelos(s, L, blur=1.2):
        """L: trazos [(puntos en metros, grosor mm, fuerza)] -> máscara"""
        im = Image.new('L', (s.w, s.h)); d = ImageDraw.Draw(im); o = np.zeros((s.h, s.w), 'f4')
        for i, (p, g, f) in enumerate(L): d.line([((x - s.x0) / s.P, (s.y1 - y) / s.P) for x, y in p], fill=int(255 * f), width=max(1, round(g * 10)))
        return gf(np.asarray(im, 'f4') / 255, blur)
def ojo(L, x0, y0, l, q):
    """l = -1 el de la izquierda de la imagen, +1 el de la derecha; u crece hacia la sien"""
    a = q['a'] * mm; vieja = q.get('vieja', 0); X = np.broadcast_to(L.X, L.A.shape) - x0; u = X * l; v = L.Y - y0; s = u / a; k = np.clip(np.abs(s), 0, 1); inc = .7 * mm * s
    up = q['hu'] * mm * (1 - k ** 2.3) ** .75 * (1 - .10 * s) + inc - vieja * .7 * mm * np.clip(s, 0, 1) ** 2; lo = -q['hl'] * mm * (1 - k ** 2.2) ** .85 * (1 + .12 * s) + inc
    e = .22 * mm; den = ss(-e, e, up - v) * ss(-e, e, v - lo) * (np.abs(s) < 1); cerca = np.exp(-((u / (a * 1.25)) ** 4 + (v / (11 * mm)) ** 4)); fuera = ss(1.35, .95, np.abs(s))
    # párpado: sombra bajo la ceja, pliegue y ojera
    L.oscurece(.20 * np.exp(-((u + .85 * a) / (7 * mm)) ** 2 - ((v - 3 * mm) / (7 * mm)) ** 2) + .10 * np.exp(-(s / 1.1) ** 4 - ((v - 6.5 * mm) / (5 * mm)) ** 2))
    pl = up + (2.6 - .4 * vieja) * mm * (1 - .55 * k ** 2) + .5 * mm; L.oscurece((.40 + .12 * vieja) * np.exp(-((v - pl) / (.75 * mm)) ** 2) * ss(1.18, .8, np.abs(s)) + .13 * ss(0, .4 * mm, v - up) * ss(.6 * mm, 0, v - pl) * fuera)
    L.oscurece((.13 + .1 * vieja) * np.exp(-((v - lo + 3.6 * mm) / (1.3 * mm)) ** 2) * ss(1.1, .5, np.abs(s + .15)))
    # globo
    som = .50 * np.exp(-np.clip(up - v, 0, 1) / (1.25 * mm)) + .16 * k ** 3; bl = np.array([.69, .645, .605]) * (1 - som)[..., None]; car = np.exp(-((u + .93 * a) / (1.7 * mm)) ** 2)[..., None]; bl = bl * (1 - .75 * car) + np.array([.62, .36, .31]) * .75 * car
    iy = q['sube'] * mm; r = np.hypot(X, v - iy) / (q['r'] * mm); ir = np.array(q['iris']); th = np.arctan2(v - iy, X); est = 1 + .10 * np.sin(th * 23 + 1.3) * np.sin(th * 9)
    c = ir * (.72 + .55 * ss(.95, .45, r) * ss(-.6, .5, -(v - iy) / (q['r'] * mm)))[..., None] * est[..., None]; c = c * (1 - .62 * ss(.74, 1.0, r))[..., None]; c = c * (1 - .93 * ss(.46, .36, r))[..., None]; c = c * (1 - .75 * som)[..., None]
    m = ss(1.05, .96, r)[..., None]; bl = bl * (1 - m) + c * m; br = np.exp(-(((X + 1.7 * mm) / (.62 * mm)) ** 2 + ((v - iy - 1.7 * mm) / (.70 * mm)) ** 2) ** 1.5) * .72; bl = bl * (1 - br[..., None]) + .90 * br[..., None]
    L.sobre(den, bl)
    # borde del párpado de abajo y pestañas
    L.sobre(.40 * np.exp(-((v - lo + .35 * mm) / (.42 * mm)) ** 2) * ss(1.02, .7, np.abs(s)), (.70, .43, .36)); L.sobre(.30 * q['pest'] * np.exp(-((v - lo + .85 * mm) / (.4 * mm)) ** 2) * ss(1.05, .7, np.abs(s)) * ss(-.7, .5, s), (.24, .15, .11))
    g = (.45 + .45 * q['pest'] * ss(-1, .7, s)) * mm; s2 = np.clip(np.abs(s), 0, 1.12); L.sobre((.60 + .3 * q['pest']) * np.exp(-((v - up - g * .35) / g) ** 4) * ss(1.10, .92, s) * ss(-1.04, -.9, s), (.115, .072, .055))
def ceja(L, x0, y0, l, q, rng):
    p = np.array(q['pts'], float) * mm; t = np.linspace(0, 1, len(p)); f = lambda k: np.stack([np.interp(k, t, p[:, 0]), np.interp(k, t, p[:, 1])], -1); w = lambda k: np.interp(k, t, q['g']) * mm; K = np.linspace(0, 1, 60)
    B = gf(np.array([f(k) for k in K]), (4, 0)); at = lambda k: np.stack([np.interp(k, K, B[:, 0]), np.interp(k, K, B[:, 1])], -1); suave = np.zeros(L.A.shape, 'f4')
    for k in K: c = at(k); u = (L.X - x0) * l - c[0]; suave = np.maximum(suave, np.exp(-((u ** 2 + (L.Y - y0 - c[1]) ** 2) / (w(k) * 1.05) ** 2) ** 1.6) * (.55 + .45 * ss(0, .25, k)))
    T = []
    for _ in range(q['n']):
        k = rng.uniform(0, 1) ** .9; o = np.clip(rng.normal(0, .42), -.95, .95); c = at(k) + [0, o * w(k)]; an = np.interp(k, [0, .25, .6, 1], [1.25, .62, .12, -.32]) - .30 * o + rng.normal(0, .12); lar = np.interp(k, [0, .3, 1], [4.2, 5.8, 4.6]) * mm * rng.uniform(.7, 1.15); d = np.array([np.cos(an), np.sin(an)]) * lar
        a, b = c - d * .4, c + d * .6; m = (a + b) / 2 + [0, .25 * mm]; T.append(([(x0 + l * z[0], y0 + z[1]) for z in (a, m, b)], rng.uniform(.2, .4), rng.uniform(.45, .95)))
    L.sobre(gf(suave, 5) * q['a'], q['color']); L.sobre(L.pelos(T) * .68 * np.clip(suave * 1.6, 0, 1), np.array(q['color']) * .82)
def boca(L, q):
    w = q['w'] * mm; X = np.broadcast_to(L.X, L.A.shape) - q['x']; s = X / w; k = np.clip(np.abs(s), 0, 1); kk = np.abs(s); y0 = q['y']; lin = y0 + mm * (.55 * np.exp(-(s / .16) ** 2) * -1 + .4 * np.exp(-((k - .38) / .2) ** 2) - .15 * k ** 3); v = L.Y - lin
    hu = q['hu'] * mm * (1 - k ** 1.75) * (1 - .20 * np.exp(-(s / .11) ** 2) + .07 * np.exp(-((k - .24) / .13) ** 2)); hl = q['hl'] * mm * (1 - k ** 2.6) ** 1.1; c = np.array(q['color']); e = .9 * mm
    u = ss(-e * .4, e, hu - v) * ss(-.1 * mm, .3 * mm, v) * ss(1.0, .84, kk); d = ss(-e * .4, e * 1.3, hl + v) * ss(-.1 * mm, .3 * mm, -v) * ss(1.0, .84, kk)
    L.oscurece(.20 * np.exp(-((L.Y - y0 + q['hl'] * mm + 2.6 * mm) / (2.2 * mm)) ** 2 - (s / .62) ** 4) + .10 * np.exp(-(X / (2.2 * mm)) ** 2 - ((L.Y - y0 - q['hu'] * mm - 4.5 * mm) / (3.5 * mm)) ** 2))
    L.sobre(gf(u, 3) * q['a'], c * .90); luz = np.exp(-(s / .42) ** 2 - ((v + .45 * q['hl'] * mm) / (1.5 * mm)) ** 2)[..., None]; est = (1 + .035 * np.sin(X / mm * 5.1 + np.sin(X / mm * 1.7)))[..., None]; L.sobre(gf(d, 3) * q['a'], np.clip(c * (1.03 + .16 * luz) * est, 0, 1))
    L.sobre(q['linea'] * np.exp(-(v / ((.62 - .25 * k) * mm)) ** 2) * ss(1.05, .75, kk), (.30, .125, .10)); L.sobre(.25 * np.exp(-((np.abs(X) - w) / (1.6 * mm)) ** 2 - ((L.Y - y0 + .4 * mm) / (1.3 * mm)) ** 2), (.42, .22, .17))
def bigote(L, q, rng):
    T = []; X = np.broadcast_to(L.X, L.A.shape) - q['x']; w = q['w'] * mm; k = np.clip(np.abs(X) / w, 0, 1); arr = q['y'] + mm * (5.4 - 1.6 * np.exp(-(X / (3 * mm)) ** 2) - 9.5 * k ** 2.2); aba = q['y'] + mm * (-7.2 + 1.6 * np.exp(-(X / (4 * mm)) ** 2) - 4.3 * k ** 1.5)
    f = ss(-1.2 * mm, 1.6 * mm, arr - L.Y) * ss(-1.0 * mm, 1.2 * mm, L.Y - aba) * ss(1.0, .86, k)
    for _ in range(620):
        l = rng.choice([-1, 1]); t = rng.uniform(0, 1) ** .85; x = t * w * .94; o = rng.uniform(0, 1); top = 5.4 - 9.5 * t ** 2.2; bot = -7.2 - 4.3 * t ** 1.5; y = (bot + (top - bot) * o) * mm; an = -np.interp(t, [0, .3, 1], [1.25, .85, .42]) + rng.normal(0, .13); g = rng.uniform(4.5, 8) * mm; d = np.array([np.cos(an), np.sin(an)]) * g
        a, b = np.array([x, y]) - d * .45, np.array([x, y]) + d * .55; m = (a + b) / 2 - [.3 * mm, .3 * mm]; T.append(([(q['x'] + l * z[0], q['y'] + z[1]) for z in (a, m, b)], rng.uniform(.25, .45), rng.uniform(.4, 1)))
    c = np.array(q['color']); L.sobre(gf(f, 7) * .80, c); h = L.pelos(T); L.sobre(h * f * .55, c * .55); T2 = [T[i] for i in rng.choice(len(T), 170, False)]; L.sobre(L.pelos(T2, 1.5) * f * .30, c * 1.75)
def pinta(k, col, X, Y, m, rng, piel_de):
    """col (h, w, 3), X e Y del frente por texel, m máscara de la isla; el centro de la imagen es el eje de la cara. Devuelve el color nuevo y la ganancia de piel aplicada (para seguirla en orejas y cuello)"""
    q = CARA[k]; x0 = q['eje'][0]; yb, yt = q['alto']; o = q['ojos']; col = col.copy(); piel = np.array(q['piel'])
    lej = lambda x, y, rx, ry: ((X - x) / rx) ** 2 + ((Y - y) / ry) ** 2
    vieja = k == 'tr_senora'; ho = np.minimum(*[lej(x, o['y'] + (.5 * mm if vieja else 3 * mm), (o['a'] + (2.2 if vieja else 8)) * mm, (6.6 if vieja else 14.5) * mm) for x in o['x']])
    if 'cejas' in q: ho = np.minimum(ho, np.minimum(*[lej(x + l * 2 * mm, o['y'] + q['cejas']['pts'][1][1] * mm, 23 * mm, 7.5 * mm) for x, l in zip(o['x'], (-1, 1))]))
    hb = np.full(X.shape, 9.)
    if 'boca' in q: b = q['boca']; hb = lej(b['x'], b['y'] - 1 * mm, (b['w'] + 7) * mm, 12.5 * mm)
    if 'bigote' in q: b = q['bigote']; hb = np.minimum(hb, lej(b['x'], b['y'] - 5 * mm, 53 * mm, 19 * mm))
    for x, y, rx, ry in q.get('borra', []): hb = np.minimum(hb, lej(x, y, rx * mm, ry * mm))
    hn = lej(q['nariz']['x'], q['nariz']['y'], 15 * mm, 5 * mm) if 'nariz' in q else np.full(X.shape, 9.)
    hay = ss(.8, 1.25, np.minimum(np.minimum(ho, hb), hn)); lum = col @ LUMA; ref = np.median(lum[m]); hay = hay * ss(.55, .72, lum / ref); W = hay * m   # piel limpia
    # rellena donde van los rasgos con la piel de alrededor, de cerca a lejos
    F = np.zeros_like(col); G = np.zeros(X.shape)
    for s in (3, 6, 12, 24, 60): g = gf(W, s); f = np.stack([gf(col[..., i] * W, s) for i in range(3)], 2) / np.maximum(g, 1e-6)[..., None]; a = np.clip(g / .25, 0, 1) * (1 - G); F += f * a[..., None]; G += a
    F /= np.maximum(G, 1e-6)[..., None]; r = ss(.75, 1.2, np.minimum(np.minimum(ho, hb), hn))[..., None]; base = col * r + F * (1 - r)
    l = q.get('liso', 0) * m * r[..., 0]; g = np.maximum(gf(W, 5), 1e-3); s = np.stack([gf(base[..., i] * W, 5) for i in range(3)], 2) / g[..., None]; l = (l * ss(.3, .7, gf(W, 5)) * ss(.75, .85, W))[..., None]; base = base * (1 - l) + s * l
    lb = base @ LUMA; cr = base / np.maximum(lb, .02)[..., None]; rr = piel / (piel @ LUMA); f = (q.get('tono', .55) * piel_de(base, sombra=True))[..., None]; b2 = cr ** (1 - f) * rr ** f; base = b2 * (lb / np.maximum(b2 @ LUMA, .02))[..., None]
    # empareja manchas anchas de luz y color: compara con el espejo y con el tono de la persona
    W2 = m * ss(.6, .78, (base @ LUMA) / ref); s = 20; g = np.maximum(gf(W2.astype(float), s), 1e-4); B = np.stack([gf(base[..., i] * W2, s) for i in range(3)], 2) / g[..., None]; B = np.where((g > .02)[..., None], B, piel); E = np.sqrt(np.maximum(B * B[:, ::-1], 1e-4)); med = np.median(B[m & (W2 > .5)], 0); f = q.get('parejo', .72 if k != 'tr_senora' else .5)
    y = np.clip((Y - yb) / (yt - yb), 0, 1); meta = E ** .35 * piel ** .65; gan = (meta / np.maximum(B, .02)) ** f; col = np.where(m[..., None], base * gan, base)
    ru = q.get('rubor', 0)
    if ru:
        for x, l in zip(o['x'], (-1, 1)): c = np.exp(-lej(x + l * 7 * mm, o['y'] - (o['y'] - (q['boca']['y'] + 13 * mm)) * .62, 17 * mm, 13 * mm))[..., None] * ru; col = col * (1 - c * np.array([-.15, 1.0, .9]))
        c = np.exp(-lej(q['nariz']['x'], q['nariz']['y'] + 9 * mm, 9 * mm, 8 * mm))[..., None] * ru * .5; col = col * (1 - c * np.array([0, 1., 1.]))
    n = gf(rng.normal(0, 1, X.shape), .8) * 2 + gf(rng.normal(0, 1, X.shape), 3) * 5; col = col * (1 + .011 * np.where(m, n, 0))[..., None]
    L = Lienzo(x0 - .075, x0 + .075, yb - .01, yt + .005)
    for i in range(q.get('pecas', 0)):
        l = rng.choice([-1, 1]); px, py = x0 + l * abs(rng.normal(.022, .013)), o['y'] - .021 + rng.normal(0, .0065); rr = rng.uniform(.35, .75) * mm; L.oscurece(rng.uniform(.10, .24) * np.exp(-((L.X - px) ** 2 + (L.Y - py) ** 2) / rr ** 2), (.35, .62, .75))
    if 'nariz' in q:
        z = q['nariz']; 
        for l in (-1, 1): L.sobre(z['a'] * np.exp(-(((L.X - z['x'] - l * z['d'] * mm) / (3.4 * mm)) ** 2 + ((L.Y - z['y'] - l * (L.X - z['x'] - l * z['d'] * mm) * -.25) / (1.5 * mm)) ** 2) ** 1.3), (.30, .145, .11))
        L.oscurece(.15 * np.exp(-((L.X - z['x']) / (8.5 * mm)) ** 2 - ((L.Y - z['y'] + .4 * mm) / (2.4 * mm)) ** 2))
        for l in (-1, 1): L.oscurece(.12 * np.exp(-((L.X - z['x'] - l * (z['d'] + 6.2) * mm) / (1.5 * mm)) ** 2 - ((L.Y - z['y'] - 4 * mm) / (4 * mm)) ** 2))
    if 'boca' in q: boca(L, q['boca'])
    if 'bigote' in q: bigote(L, q['bigote'], rng)
    for x, l in zip(o['x'], (-1, 1)):
        if 'cejas' in q: ceja(L, x - l * 23 * mm + l * 0 * mm, o['y'], l, dict(q['cejas'], pts=[(a, b) for a, b in q['cejas']['pts']]), rng)
        ojo(L, x, o['y'], l, o)
    C = np.dstack([gf(np.dstack([L.C, L.A, L.M])[..., i], 1.6) for i in range(7)]); S = toma(C, (X - L.x0) / (L.w * L.P), (L.y1 - Y) / (L.h * L.P)); dentro = m & (np.abs(X - x0) < .074) & (Y > yb - .009) & (Y < yt + .004); S = np.where(dentro[..., None], S, np.array([0, 0, 0, 0, 1, 1, 1.]))
    col = col * S[..., 4:7] * (1 - S[..., 3:4]) + S[..., :3]; return np.clip(col, 0, 1), np.where(m[..., None], gan, 1)
def piel(k, T, mio, PO, mano, nx, MU, q, x0, y0, lado, rng, piel_de, surco):
    """empareja la piel de toda la persona, tapa manchas y pinta la cara. T textura entera; mio: texeles de esta persona; PO: dónde queda cada uno"""
    T = T.copy(); c = CARA[k]; ref = np.array(c['piel']); al = q['al']; cu = q['cu'][0]; P = PO[mio]; C = T[mio].astype(float); y = P[:, 1]
    for x, yy, z, r, *o in c.get('tapa', []):   # manchas: promedio de la piel limpia más cercana. Con o = (y0, z0, pendiente): sólo lo que no es piel por encima de esa línea del cuello de la camisa
        d = np.linalg.norm(P - np.array([x, yy, z]) / 100, axis=1) * 100; mal = (d < r) & ((piel_de(C) < .7) & (y * 100 > o[0] - o[2] * (P[:, 2] * 100 - o[1])) if o else C[:, 0] - C[:, 2] > .1); bien = (d < r + 2.5) & (d > r) & (piel_de(C) > .6); tr = cKDTree(P[bien]); dd, i = tr.query(P[mal], min(40, bien.sum())); w = 1 / (dd + .002) ** 2; C[mal] = (np.median(C[(d < r + 2.5) & (piel_de(C) > .9) & (C @ LUMA > .72 * (ref @ LUMA))], 0) if o else (C[bien][i] * w[..., None]).sum(1) / w.sum(1)[:, None]) * ss(r, r * .8, d[mal])[:, None] + C[mal] * (1 - ss(r, r * .8, d[mal]))[:, None]
    # manchas rojas u oscuras donde el cuello se junta con la ropa: toman el color de la piel limpia de al lado
    if k == 'tr_joven':   # retazos de piel y de marrón escondidos en los pliegues de la pollera: al simplificar asomaban
        f = (y > .44) & (y < .86) & (mano[mio] < .3); mal = f & (C[:, 0] > C[:, 2] - .015); bien = f & (C[:, 0] < C[:, 2] - .04); dd, i = cKDTree(P[bien]).query(P[mal], 12); C[mal] = C[bien][i].mean(1); print('   tr_joven pollera', mal.sum(), 'texeles')
    ex, ez = c['eje']; nuca = P[:, 2] < ez - .03; bor = ss(cu - .135, cu - .11, y) * np.maximum(ss(.085, .07, np.abs(P[:, 0] - ex)), y > cu); z = (bor > 0) & (y < np.where(nuca, cu - .02, cu + .03)); lr = ref @ LUMA; Lz = C @ LUMA; r, g, bb = C.T; rg = r / np.maximum(g, .01); n = PO.shape; tib = ss(.03, .08, r - bb) * ss(1.1, 1.25, rg) * z * bor
    mal = np.zeros(n[:2]); mal[mio] = tib * np.maximum(ss(c.get('mancha', 1.72), c.get('mancha', 1.72) + .22, rg), ss(.54, .42, Lz / lr) * ss(1.3, 1.45, rg)); mal = np.maximum(mal, np.clip(gf(mal, 2.2) * 2.2, 0, 1))[mio] * (tib > .05)
    if c.get('cuello', 1): bien = z & (mal < .02) & (Lz > .7 * lr) & (piel_de(C) > .8); h = mal > .02; tr = cKDTree(P[bien]); dd, i = tr.query(P[h], 80); w = 1 / (dd + .004) ** 2; C[h] = C[h] * (1 - mal[h, None]) + mal[h, None] * (C[bien][i] * w[..., None]).sum(1) / w.sum(1)[:, None] * np.clip(Lz[h] / lr, .82, 1)[:, None]; print('  ', k, 'manchas del cuello', h.sum(), 'texeles')
    # tono: lo colorado de más vuelve hacia la piel de la persona, sin tocar la luz
    s = np.where((y < cu) | (k == 'tr_obrero'), piel_de(C, sombra=True), piel_de(C)) * np.maximum(bor, mano[mio]); s = np.where((y > MU) & (y < al * .64) & (np.abs(P[:, 0]) > .17), piel_de(C), s)
    if k == 'tr_nene': s = np.maximum(s, piel_de(C, sombra=True, tope=9.) * mano[mio]); s = np.where((np.abs(P[:, 0]) > .086) & (y > 1.15) & (y < 1.232) & (P[:, 2] < .03), piel_de(C, sombra=True, tope=9.), s)
    L = C @ LUMA; cr = C / np.maximum(L, .02)[:, None]; rr = ref / (ref @ LUMA); f = c.get('tono', .55) * s; C2 = cr ** (1 - f)[:, None] * rr ** f[:, None]; C2 *= (L / np.maximum(C2 @ LUMA, .02))[:, None]; C = C * (1 - s[:, None]) + C2 * s[:, None]
    if 'raya' in c:   # nacimiento del pelo en la sien izquierda: por encima de la línea va pelo, por debajo piel
        h = np.array(c['raya']) / 100; d = y - np.interp(P[:, 2], h[:, 0], h[:, 1]); b_ = (P[:, 0] < -.045) & (P[:, 2] > h[0, 0]) & (P[:, 2] < h[-1, 0]) & (np.abs(d) < .017); Lz = C @ LUMA; d = d + .0006 * np.sin(P[:, 2] * 1730 + 2 * np.sin(P[:, 2] * 900))
        cerca = (P[:, 0] < -.045) & (P[:, 2] > h[0, 0] - .02) & (P[:, 2] < h[-1, 0] + .02) & (np.abs(d) < .035)
        mal = b_ & (d > -.0015) & (Lz > .14); bien = cerca & (d > .001) & (Lz < .13); dd, i = cKDTree(P[bien]).query(P[mal], 50); w = 1 / (dd + .002) ** 2; f = ss(-.0014, .0014, d[mal])[:, None]; C[mal] = C[mal] * (1 - f) + f * (C[bien][i] * w[..., None]).sum(1) / w.sum(1)[:, None]
    if k == 'tr_nene':
        d, m = surco(P); m = m * mano[mio] * ss(.574, .540, y) ** .7; C *= (1 - m * (.36 * np.exp(-(d / .0015) ** 2) + .14 * np.exp(-(d / .003) ** 2)))[:, None] ** np.array([.8, 1., 1.05])
    T[mio] = C; b = np.s_[y0:y0 + lado, x0:x0 + lado]; m = mio[b]; T[b], g = pinta(k, T[b], PO[b][..., 0], PO[b][..., 1], m, rng, piel_de)
    # orejas, sienes y cuello siguen la corrección de la cara y la van soltando
    fu = mio.copy(); fu[b] = 0; fu &= PO[..., 1] > cu - .135; P = PO[fu]; C = T[fu].astype(float); s = piel_de(C, sombra=True); i = rng.choice(m.sum(), min(6000, m.sum()), False); tr = cKDTree(PO[b][m][i]); dd, j = tr.query(P, 12); w = np.exp(-(dd / (dd[:, :1] + .004)) ** 2); gg = (np.log(g[m][i])[j] * w[..., None]).sum(1) / w.sum(1)[:, None]; T[fu] = np.clip(C * np.exp(gg * (s * ss(.10, .0, dd[:, 0]) * ss(cu - .13, cu - .05, P[:, 1]))[:, None]), 0, 1)
    if k == 'tr_nene':   # la punta del mechón venía desteñida, mitad pelo y mitad frente: se completa con el pelo de más arriba, en espejo
        P = PO[mio]; C = T[mio].astype(float); x, y, z = P.T; lo = ss(0, .0012, z - (np.where(y > 1.243, .0860, .0876) - 6 * np.minimum(x, 0) ** 2)) * ss(-.057, -.046, x) * ((x < .002) | (x < .012) & (z > .0905)) * ss(1.2305, 1.2325, y) * (y < 1.30); lo = np.maximum(lo, (nx[mio] > .5) * (x > -.02) * (x < .006) * (y > 1.238) * (y < 1.28) * (z > .082)); h = lo > 0; bien = (y > 1.268) & (y < 1.305) & (x > -.055) & (x < .008) & (z > .085) & ~piel_de(C).astype(bool); tr = cKDTree(P[bien][:, :2]); o = np.stack([x[h], np.maximum(1.272 + np.abs(1.272 - y[h]) * .6, y[h])], 1); a = ss(1.276, 1.264, y[h])[:, None] * lo[h, None]; dd, i = tr.query(o, 6); C[h] = C[h] * (1 - a) + a * C[bien][i].mean(1) * (1.06 - .22 * ss(1.25, 1.232, y[h]))[:, None]; T[mio] = C
    return T
