#!/usr/bin/env python3
"""CHICHONERA · casco blando de salto, modelado sobre las tres fotos que aportó el dueño del proyecto (recursos/paracaidista/chichonera_{lateral,frente,arriba}.jpg).
   python3 tools/chichonera.py CABEZAS.json [vista]   -> assets/chichonera/{chichonera.bin,json,t330.jpg,t331.jpg}
   CABEZAS.json: {cuerpo: {p, i, u}} con las mallas en reposo de los cuerpos liviano y fino (la carrillera y el barbijo se apoyan en la envolvente de todas las caras).
Medidas (metros reales; «(e)» es estimado: las fotos no traen regla y la escala sale de la cara del maniquí, con 62 mm (e) de entrecejo a boca):
   rodete 256 de ancho (e), 290 de largo (e) y 104 de alto (e); alto/largo 0,36 y alto/ancho 0,38 a 0,42 medidos en las fotos 1, 2 y 5; relleno de 34 adelante, 50 a los costados y 49 atrás (e, foto 3)
   copa: 160 de ancho de boca (0,62 del rodete, foto 3) y asoma unos 28 por encima del rodete (foto 1) · carrillera: 92 de boca y 45 de punta · barbijo: 17 en la correa y 52 en el mentón (e) · hebilla de 25 (e)
Hoja t330 (color) y t331 (relieve): 1024 x 1024. La lona, los pliegues, la copa y la carrillera salen de esas fotos con la luz emparejada; hebilla, forro y cinta blanca del arnés son dibujo propio."""
import os, sys, json, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ); A = os.path.dirname(AQ)
from malla_juego import orienta_malla
from PIL import Image, ImageDraw
from scipy import ndimage as nd
S = A + '/assets/chichonera/'; R = A + '/recursos/paracaidista/'; os.makedirs(S, exist_ok=True); rng = np.random.RandomState(1944); W = 1024; K = .93   # K: escala del cuerpo en el juego (KS)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); G = lambda a, s: nd.gaussian_filter(a, s if a.ndim == 2 else (s, s, 0), mode='nearest')
lee = lambda f: np.asarray(Image.open(R + f).convert('RGB')).astype(float) / 255
toma = lambda I, x, y: np.stack([nd.map_coordinates(I[..., c], [y, x], order=1, mode='nearest') for c in range(3)], -1)
LU = np.array([.3, .59, .11]); rej = lambda w, h: np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h)
# recuadros de la hoja: x, y, ancho, alto
HO = dict(banda=(0, 0, 1024, 416), pliegue=(0, 416, 1024, 128), copa=(0, 544, 384, 384), carri=(384, 544, 288, 352), correa=(672, 544, 352, 160), hebilla=(800, 704, 64, 64), acero=(864, 704, 64, 64), forro=(928, 704, 96, 96), presilla=(672, 704, 128, 64), vivo=(672, 800, 352, 32), costura=(672, 832, 128, 64), union=(384, 896, 416, 32), blanco=(800, 832, 32, 32), cinta=(0, 928, 1024, 64))
def uv(r, a, b, m=1.5): x, y, w, h = HO[r]; return np.stack([(x + m + np.asarray(a) * (w - 2 * m)) / W, (y + m + np.asarray(b) * (h - 2 * m)) / W], -1)
# ================================================================= hoja
def hoja():
    T, H = np.full((W, W, 3), .4), np.zeros((W, W)); F1, F2, F3 = lee('chichonera_lateral.jpg'), lee('chichonera_frente.jpg'), lee('chichonera_arriba.jpg')
    def pon(r, c, h): x, y, w, a = HO[r]; T[y:y + a, x:x + w] = c; H[y:y + a, x:x + w] = h
    pareja = lambda I, s, k=.85: I * ((I @ LU).mean() / np.maximum(G(I @ LU, s), .03))[..., None] ** k   # saca la luz grande de la foto y deja trama y manchas
    LONA = np.array([140., 114, 85]) / 255   # mediana de la lona de las fotos 1 y 2, llevada a luz pareja
    tono = lambda I, c=LONA, k=.75: (lambda q: q * (1 - k) * c.mean() / q.mean() + (I @ LU)[..., None] / (I @ LU).mean() * c * k)(I)
    # --- banda: media vuelta (0 adelante, 1 atrás) sacada de la foto 1. La foto está girada 15 grados y muestra casi toda la media vuelta de costado
    SUP = [(60, 455), (130, 402), (320, 322), (640, 217), (1000, 117), (1200, 86), (1390, 82), (1440, 110)]; INF = [(110, 890), (200, 938), (430, 925), (700, 857), (1000, 772), (1230, 692), (1400, 632), (1525, 560)]
    w, h = HO['banda'][2:]; a, b = rej(w, h); s = np.cos(np.pi * a) * .5 + .5; s = .055 + .9 * s   # 1 adelante
    xs = 60 + s * 1380; ys = np.interp(xs, *zip(*SUP)); xi = 110 + s * 1415; yi = np.interp(xi, *zip(*INF)); m = .035 + b * .93; x, y = xs + (xi - xs) * m, ys + (yi - ys) * m; c = toma(F1, x, y)
    borde = np.minimum(a, 1 - a); pa = borde * 1740; q = toma(F1, 700 + pa * .966 + b * 416 * .258, 330 - pa * .258 + b * 416 * .966); k = sm(.05, .15, borde)[..., None]; c = pareja(c, 46) * k + pareja(q, 46) * (1 - k); c = tono(c)
    d = c @ LU; hb = (d - G(d, 3)) * 5; suc = (.90 + .1 * sm(0, .22, np.minimum(b, 1 - b)))[..., None]; pon('banda', c * suc, hb); w2, h2 = HO['union'][2:]; a, b = rej(w2, h2); c = toma(c, 500 + b * 26, a * 415); d = c @ LU; pu = np.exp(-((b - .42) / .05) ** 2) * (np.sin(a * w2 * .75) > -.35); pon('union', c * (1 - .5 * pu - .22 * np.exp(-((b - .54) / .05) ** 2))[..., None], (d - G(d, 2)) * 5 + 1.6 * sm(.60, .48, b) - 1.2 * pu)
    # --- pliegues: la foto 3 desenrollada; a = vuelta (0 adelante), b = 0 en el canto de afuera y 1 contra la copa
    w, h = HO['pliegue'][2:]; a, b = rej(w, h); t = 2 * np.pi * a - np.pi / 2; ex, ey = 215 + 203 * np.cos(t), 205 + 180 * np.sin(t); ix, iy = 214 + 131 * np.cos(t), 189 + 128 * np.sin(t); f = .14 + b * .74; c = toma(F3, ex + (ix - ex) * f, ey + (iy - ey) * f)
    v = np.concatenate([c, c, c], 1); c = pareja(v, 34, .9)[:, w:2 * w]; c = tono(c, LONA * .97); d = np.concatenate([c @ LU] * 3, 1); pl = (nd.gaussian_filter1d(G(d, 1.5), 3, axis=0) - nd.gaussian_filter1d(G(d, 1.5), 16, axis=1))[:, w:2 * w]; pl /= pl.std(); fu = sm(.02, .5, b)
    fino = np.interp(np.arange(w * 3) % w, np.arange(w), rng.randn(w)); fino = nd.gaussian_filter1d(fino, 3.2); fino = (fino / fino.std())[w:2 * w]; pl = np.clip(pl, -2.2, 1.6) + .55 * fino[None] * sm(.25, .8, b); tr = toma(F1, 330 + (a * 3 % 1) * 1000, 420 - (a * 3 % 1) * 258 + b * 256) @ LU; tr = tr - G(tr, 3)
    c = c * (1 + .10 * np.clip(pl, -2.5, 1) * fu)[..., None] + tr[..., None] * .6; pon('pliegue', c * (1 - .28 * sm(.72, 1, b))[..., None], pl * fu * 1.9 + tr * 3); PLI = pl * fu
    # --- copa: de arriba, foto 3 (adelante para abajo en la hoja no importa: es casi simétrica). Trama de la foto 1
    w, h = HO['copa'][2:]; a, b = rej(w, h); an = np.radians(8.5); u_, v_ = (a - .5) * 214, (b - .5) * 214; c = G(toma(F3, 218 + u_ * np.cos(an) - v_ * np.sin(an), 192 + u_ * np.sin(an) + v_ * np.cos(an)), 7); c = tono(pareja(c, 26, .95), np.array([160., 132, 94]) / 255, .6); tr = toma(F1, 420 + a * 560, 420 - a * 145 + b * 300) @ LU; tr = G(tr - G(tr, 3), .6) * .4; X = (a - .5) * 2; Z = (b - .5) * 2; hc = tr * 3; r = np.hypot(X, Z)
    for x0 in (0., -.76, .76): dl = X - x0 * (1 - .18 * Z * Z); hc += 1.6 * np.exp(-(dl / .022) ** 2) - .9 * np.exp(-((abs(dl) - .045) / .014) ** 2) * (np.sin(b * h * 1.05) > -.3); c = c * (1 - .20 * np.exp(-((abs(dl) - .03) / .016) ** 2) + .05 * np.exp(-(dl / .02) ** 2))[..., None]
    pon('copa', (c + tr[..., None] * .9) * np.array([.86, .85, .84]) * (1 - .22 * sm(.8, 1.05, r))[..., None], hc)
    # --- carrillera: foto 1 enderezada; a = de atrás para adelante, b = de arriba (tapado por el rodete) para abajo. La presilla y la hebilla pintadas se tapan con paño de al lado: van modeladas
    w, h = HO['carri'][2:]; a, b = rej(w, h); P0, P1, P2, P3 = [np.array(q, float) for q in ((405, 905), (985, 760), (868, 1306), (1040, 1232))]; ab = P0 * 1.; x = (P0[0] * (1 - a) + P1[0] * a) * (1 - b) + (P2[0] * (1 - a) + P3[0] * a) * b; y = (P0[1] * (1 - a) + P1[1] * a) * (1 - b) + (P2[1] * (1 - a) + P3[1] * a) * b
    c = toma(F1, x, y); tap = np.maximum(sm(.19, .12, np.hypot((x - 850) / 1000, (y - 1110) / 1000) * 1.0), sm(.115, .09, np.hypot(x - 930, y - 1205) / 1000)); ve = toma(F1, 560 + a * 260, 905 + b * 120); c = pareja(c, 40) ; ve = tono(pareja(ve, 40)); c = tono(c, LONA * .93); c = c * (1 - tap[..., None]) + ve * .93 * tap[..., None]
    bo = np.minimum(np.minimum(a, 1 - a), 1 - b); pu = np.exp(-((bo - .085) / .007) ** 2) * (np.sin((a * w + b * h) * .8) > -.2); c = c * (1 - .35 * pu - .10 * sm(.06, .02, bo))[..., None]; d = c @ LU; pon('carri', c, (d - G(d, 3)) * 5 - 1.1 * pu + .8 * sm(.085, .05, bo))
    # --- correa y barbijo: a = de la hebilla (0) al centro del mentón (1), b = de arriba abajo. Dos ojales cerca de la hebilla y la costura del medio
    w, h = HO['correa'][2:]; a, b = rej(w, h); c = tono(pareja(toma(F1, 560 + a * 520, 500 + b * 200), 40), LONA * 1.0); d = c @ LU; hc = (d - G(d, 3)) * 5; bo = np.minimum(b, 1 - b); pu = np.exp(-((bo - .09) / .012) ** 2) * (np.sin(a * w * .8) > -.2); c *= (1 - .3 * pu - .12 * sm(.05, .0, bo))[..., None]; hc += -1. * pu + .8 * sm(.07, .03, bo)
    for x0 in (.235, .325): e = np.hypot((a - x0) * w, (b - .5) * h * .5) ; c = c * (1 - .75 * sm(8.5, 6, e))[..., None] * (1 - .25 * sm(13, 9, e))[..., None]; hc += 1.2 * np.exp(-((e - 10.5) / 2) ** 2) - 2 * sm(8, 6, e)
    cs = sm(.988, .995, a); c *= (1 - .4 * cs * (np.sin(b * h * .8) > -.2) - .12 * sm(.96, 1, a))[..., None]; pon('correa', c, hc - 1.2 * cs)
    w, h = HO['presilla'][2:]; a, b = rej(w, h); c = tono(pareja(toma(F1, 745 + a * 130 + b * 62, 1078 + a * 62 - b * 40), 30, .5), LONA * .97); bo = np.minimum(np.minimum(a, 1 - a) * 2, np.minimum(b, 1 - b)); pu = np.exp(-((bo - .16) / .03) ** 2); c *= (1 - .3 * pu)[..., None]; pon('presilla', c, .8 * sm(0, .1, bo) - pu)
    # --- metal pintado de marrón y gastado (la hebilla de la foto), acero del arnés, forro y vivo
    n = lambda s, w, h: (lambda q: q / q.std())(nd.gaussian_filter(rng.randn(h, w), s, mode='wrap')); w = h = 64; g = np.clip(.5 + n(2.2, w, h) * .9, 0, 1)[..., None]; pon('hebilla', np.array([.17, .125, .10]) * (1 - g) + np.array([.47, .45, .43]) * g, g[..., 0] * -.5); ac = n(1.2, w, h) * .03 + n(9, w, h) * .04; pon('acero', np.array([.52, .53, .535]) * (1 + ac)[..., None], ac * 4)
    w, h = HO['forro'][2:]; pon('forro', np.array([.155, .118, .098]) * (1 + n(1, w, h) * .10)[..., None], n(1, w, h) * .3); w, h = HO['vivo'][2:]; a, b = rej(w, h); pon('vivo', LONA * .80 * (1 + .09 * np.sin(a * w * 1.1 + b * 6) + .06 * n(6, w, h))[..., None], .6 * np.sin(a * w * 1.1 + b * 6)); T[832:864, 800:832] = 1
    # --- cinta blanca del arnés: tejido espigado, orillos y mugre leve; y la costura en cruz de las uniones
    CI = np.array([.80, .775, .70]); w, h = HO['cinta'][2:]; a, b = rej(w, h); y, x = b * h, a * w; esp = np.sin((x + np.abs((y % 16) - 8) * 1.6) * 1.35); ori = sm(5, 3, np.minimum(y, h - y)); mu = n(26, w, h) * .035 + n(6, w, h) * .02; su = np.clip(n(18, w, h) - 1.1, 0, 2) * .10
    pon('cinta', CI * (1 + esp * .045 + mu - .09 * ori - su)[..., None] * (1 - su[..., None] * np.array([0, .12, .4])), esp * .9 + 1.0 * ori); w, h = HO['costura'][2:]; a, b = rej(w, h); y, x = b * h, a * w; esp = np.sin((x + np.abs((y % 16) - 8) * 1.6) * 1.35); cx = np.minimum(np.minimum(abs(a - .1), abs(a - .9)) * w, np.minimum(abs(b - .14), abs(b - .86)) * h); cx = np.minimum(cx, np.minimum(abs(a - b), abs(a + b - 1)) * h * .8); den = (a > .08) & (a < .92) & (b > .1) & (b < .9); pu = np.exp(-(cx / 1.3) ** 2) * den * (np.sin((x + y) * 1.2) > -.4); pon('costura', CI * .97 * (1 + esp * .045 - .42 * pu)[..., None], esp * .9 - 1.4 * pu)
    gy, gx = np.gradient(G(H, .7)); z = 1 / np.sqrt(1 + (gx * .85) ** 2 + (gy * .85) ** 2); N = np.stack([-gx * .85 * z, gy * .85 * z, z], -1) * .5 + .5   # y para arriba (la hoja se sube dada vuelta)
    for n_, a_, q in ((330, T, 92), (331, N, 90)): f = S + 't%d.jpg' % n_; Image.fromarray((np.clip(a_, 0, 1) * 255 + .5).astype('u1')).save(f, quality=q, optimize=True, subsampling=0); print(n_, os.path.getsize(f) // 1024, 'KB')
    return PLI
PLI = hoja()
# ================================================================= las caras: envolvente de todos los cuerpos
import gzip; CAR = json.load(open(sys.argv[1]) if len(sys.argv) > 1 else gzip.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'chichonera_cabezas.json.gz'), 'rt'))   # cabezas del juego en reposo, para apoyar carrilleras y barbijo
TR = []; CX = -.010   # eje de la cabeza en la malla de reposo
for n, q in CAR.items():
    P = np.array(q['p']).reshape(-1, 3); I = np.array(q['i']).reshape(-1, 3); u = np.array(q['u']).reshape(-1, 2); m = (u[I, 0] > .53).all(1) & ((u[I, 1] % 1) > .74).all(1) & (P[I, 1] > 1.56).all(1); P = P - ((0, .016, 0) if 'Cabo' in n else 0); TR.append(P[I[m]])
TR = np.concatenate(TR)
def rayo(o, d):   # distancia al último cruce (NaN si no toca)
    d = np.asarray(d, float); d = d / np.linalg.norm(d); a, e1, e2 = TR[:, 0], TR[:, 1] - TR[:, 0], TR[:, 2] - TR[:, 0]; p = np.cross(d, e2); D = (e1 * p).sum(1); ok = abs(D) > 1e-12; D = np.where(ok, D, 1); t = np.asarray(o) - a; u = (t * p).sum(1) / D; q = np.cross(t, e1); v = (d * q).sum(1) / D; r = (e2 * q).sum(1) / D; ok &= (u > -.002) & (v > -.002) & (u + v < 1.002) & (r > .004); return r[ok].max() if ok.any() else np.nan
# ================================================================= pedazos: vértices, uv, triángulos, luz horneada (0 a 1) y peso de la mandíbula
class Mal:
    def __init__(s): s.L = []
    def mas(s, P, U, F, ao=1., mn=0., canto=60, orienta=True): P = np.asarray(P, float); F = np.asarray(F); F = orienta_malla(P, F) if orienta else F; s.L.append((P, np.asarray(U, float), F, np.broadcast_to(np.asarray(ao, float), len(P)), np.broadcast_to(np.asarray(mn, float), len(P)), canto))
    def fin(s):
        O = [[], [], [], [], []]; FF = []; k = 0
        for V, U, F, ao, mn, canto in s.L:
            c0 = np.cos(np.radians(canto)); f = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); ok = np.linalg.norm(f, axis=1) > 1e-12; F, f = F[ok], f[ok]; fn = f / np.linalg.norm(f, axis=1)[:, None]; h = np.unique((V * 5e4).round().astype(int), axis=0, return_inverse=True)[1].ravel(); ady = {}
            for i, t in enumerate(F):
                for v in t: ady.setdefault(h[v], []).append(i)
            M = {}
            for i, t in enumerate(F):
                for v in t:
                    J = [j for j in ady[h[v]] if fn[j] @ fn[i] > c0]; nn = f[J].sum(0); nn /= np.linalg.norm(nn) or 1; key = (v, tuple((nn * 24).round().astype(int)))
                    if key not in M: M[key] = k; k += 1; [a.append(b) for a, b in zip(O, (V[v], U[v], nn, ao[v], mn[v]))]
                    FF.append(M[key])
        return [np.array(a) for a in O] + [np.array(FF)]
def rejilla(n, m, cierra=False): q = []; [q.extend(((i * m + j, ((i + 1) % n) * m + j, i * m + j + 1), (i * m + j + 1, ((i + 1) % n) * m + j, ((i + 1) % n) * m + j + 1))) for i in range(n if cierra else n - 1) for j in range(m - 1)]; return np.array(q)
def tubo(C, r, k=5, cierra=False, rr='vivo', arr=None):   # sección redonda a lo largo de una línea
    C = np.asarray(C, float); n = len(C); T = np.roll(C, -1, 0) - np.roll(C, 1, 0); 
    if not cierra: T[0], T[-1] = C[1] - C[0], C[-1] - C[-2]
    T /= np.linalg.norm(T, axis=1)[:, None]; ar = np.broadcast_to(np.array([0, 1, .01]) if arr is None else arr, C.shape); u = np.cross(T, ar); u /= np.linalg.norm(u, axis=1)[:, None]; w = np.cross(T, u); a = np.arange(k + 1) / k * 2 * np.pi; P = (C[:, None] + r * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * w[:, None])).reshape(-1, 3); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; l /= max(l[-1], 1e-9); U = uv(rr, np.repeat(l, k + 1) * .98, np.tile(np.arange(k + 1) / k, n)); return P, U, rejilla(n, k + 1, cierra)
# --- rodete: medio plano, inclinación (el borde de adelante sube) y sección. rho: cuánto entra desde afuera, en partes del relleno
AX, AZ, AL, Y0, INC = .256 / 2 / K, .290 / 2 / K, .104 / K, 1.7715, np.radians(3.4); Z0 = .004
EST = [(1.12, .30), (1.10, .10), (.92, .015), (.62, .0), (.38, .005), (.20, .035), (.07, .105), (.0, .22), (-.055, .5), (.0, .80), (.06, .90), (.19, .97), (.38, 1.0), (.62, .992), (.86, .955), (1.02, .86), (1.10, .74)]
grueso = lambda c, s: np.where(c > 0, .034 * c * c, .049 * c * c) / K + .050 * s * s / K   # c, s: coseno y seno desde adelante
def inclina(P): P = np.array(P, float); z, y = P[..., 2] - Z0, P[..., 1] - Y0; P[..., 1], P[..., 2] = Y0 + y * np.cos(INC) + z * np.sin(INC), Z0 + z * np.cos(INC) - y * np.sin(INC); return P
BAN = lambda rh: rh < .21
def rodete(M, n, est, pli):
    a = np.arange(n + 1) / n * 2 * np.pi; m = len(est); P, U, ao = np.zeros((n + 1, m, 3)), np.zeros((n + 1, m, 2)), np.zeros((n + 1, m)); c, s = np.cos(a), np.sin(a); g = grueso(c, s); l = np.r_[0, np.cumsum(np.hypot(np.diff([e[0] * .05 for e in est]), np.diff([e[1] * .112 for e in est])))]
    hh = nd.uniform_filter1d(np.concatenate([PLI] * 3, 1), max(1, PLI.shape[1] // n), axis=1)[:, PLI.shape[1]:2 * PLI.shape[1]]
    q = [j for j in range(m) if BAN(est[j][0])]; l0, l1 = l[q[0]], l[q[-1]]
    for j, (rh, h) in enumerate(est):
        k = 1.02 - .04 * h; ex, ez = AX * k - rh * g, AZ * k - rh * g; q = 2 / 2.12; x = np.sign(s) * abs(s) ** q * ex; z = np.sign(c) * abs(c) ** q * ez; tapa = rh > .1; y = h * AL
        if pli and tapa and rh < 1.09: f = hh[int(np.clip(rh, .02, .98) * 127), (a / (2 * np.pi) * (PLI.shape[1] - 1)).astype(int)] * sm(.12, .6, rh); y = y + np.clip(f, -2, 1.5) * .0021 * (1 if h > .5 else -1)
        P[:, j] = np.c_[CX + x, np.broadcast_to(Y0 + y, n + 1), Z0 + z]
        if BAN(rh): v = np.interp(l[j], [l0, l1], [1, 0]); ha = a / np.pi; U[:, j] = uv('banda', np.where(ha > 1, 2 - ha, ha), np.full(n + 1, v))
        else: U[:, j] = uv('pliegue', a / (2 * np.pi), np.full(n + 1, np.clip((rh - .19) / .9, 0, 1)))
        ao[:, j] = 1 - .45 * sm(.62, 1.1, rh) - (.16 if h < .06 else 0) - .10 * sm(.25, 0, h)
    P = inclina(P); P[n], ao[n] = P[0], ao[0]; fi = rejilla(n + 1, m); lim = [j for j in range(m - 1) if BAN(est[j][0]) != BAN(est[j + 1][0])]
    # en los dos cantos cambia de recuadro: la fila se repite con el otro desplegado
    Pq, Uq, aq = P.reshape(-1, 3), U.reshape(-1, 2), ao.ravel(); ex = []; mp = {}
    for j in lim:   # la fila de la banda se duplica con uv de pliegue
        jb = j if BAN(est[j][0]) else j + 1; o = j + 1 if jb == j else j
        for i in range(n + 1): mp[(i * m + jb, j)] = len(Pq) + len(ex); ex.append((i, jb))
    F = []
    for t in fi:
        js = t % m; j = js.min(); F.append([mp.get((v, j), v) if j in lim else v for v in t])
    Pq = np.r_[Pq, [P[i, j] for i, j in ex]]; aq = np.r_[aq, [ao[i, j] for i, j in ex]]; Uq = np.r_[Uq, uv('pliegue', np.array([i / n for i, j in ex]), np.zeros(len(ex)))]; M.mas(Pq, Uq, np.array(F), aq, 0, 180)
def union(M):   # costura del paño, atrás a la derecha (152 grados, foto 1)
    L = [e for e in EST if BAN(e[0])]; t = -np.radians(152); P = []
    for d in (-.0045, .0055):
        for rh, h in L: a = t + d / .15; c, s = np.cos(a), np.sin(a); g = grueso(c, s); k = 1.02 - .04 * h; q = 2 / 2.12; P.append((CX + np.sign(s) * abs(s) ** q * (AX * k - rh * g + .0011), Y0 + h * AL + (.0008 if h > .9 else -.0008 if h < .1 else 0), Z0 + np.sign(c) * abs(c) ** q * (AZ * k - rh * g + .0011)))
    n = len(L); F = rejilla(2, n); P = inclina(P); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]).sum(0); F = F if f @ (P.mean(0) - (CX, P[:, 1].mean(), Z0)) > 0 else F[:, ::-1]; M.mas(P, uv('union', np.tile(np.linspace(0, 1, n), 2), np.repeat([0, 1], n)), F, 1, 0, 180, False)
# --- copa de gajos: boca pegada al rodete y bóveda blanda
CUP = .064
def copa_y(x, z, r): return (.866 * AL) + CUP * np.clip(1 - r ** 2.7, 0, 1) ** .55
def copa(M, n, anillos, cord):
    P, U, ao = [], [], []
    for r in anillos:
        for i in range(n + 1): t = i / n * 2 * np.pi; c, s = np.cos(t), np.sin(t); g = grueso(c, s) * 1.0; x = s * (AX * .985 - g) * r; z = c * (AZ * .985 - g) * r; X = x / (AX * .6); fr = 1 - .0035 * sum(np.exp(-((X - q) / .10) ** 2) for q in (0, -.76, .76)) / CUP; P.append((CX + x, Y0 + copa_y(x, z, r) * 1 - (CUP * (1 - fr) * (r < 1)), Z0 + z)); U.append(uv('copa', .5 + s * r * .485, .5 - c * r * .485)); ao.append(1 - .38 * sm(.80, 1.02, r))
    m = n + 1; k = len(anillos); F = [t for i in range(k - 1) for j in range(n) for t in ((i * m + j, i * m + j + 1, (i + 1) * m + j), (i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j))]; M.mas(inclina(P), U, F, ao, 0, 180)
    if cord:
        for x0 in (0, -.76, .76):
            L = []
            for t in np.linspace(-1, 1, 13):
                z = t * .97; x = x0 * (1 - .18 * z * z); lim = np.hypot(x, z); f = min(1, .985 / max(lim, 1e-6)); x *= f; z *= f; r = np.hypot(x, z); c, s = z / max(r, 1e-6), x / max(r, 1e-6); g = grueso(c, s); L.append((CX + s * r * (AX * .985 - g), Y0 + copa_y(0, 0, r) - .0010, Z0 + c * r * (AZ * .985 - g)))
            P_, U_, F_ = tubo(inclina(L), .0020, 4); y = np.linspace(0, 1, 13); M.mas(P_, uv('copa', .5 + np.full(len(P_), x0 * .485), np.repeat(.02 + .96 * (1 - y), 5)), F_, 1.0 - .3 * sm(.8, 1, abs(np.repeat(np.linspace(-1, 1, 13), 5))), 0, 180)
# --- carrillera: paño tenso sobre oreja y maxilar. a atrás→adelante, b arriba→abajo (el borde de arriba queda dentro del rodete)
ARR, ABA = 1.800, 1.6600
def carri_zy(a, b): y = ARR + (ABA - ARR) * b + .010 * (a - .5) * b; za = np.interp(b, [0, .25, .62, 1], [-.088, -.081, -.047, -.010]); zd = np.interp(b, [0, .3, .62, .85, 1], [.034, .026, .021, .027, .037]); return za + (zd - za) * a, y
def costado(z, y, sg): d = rayo((CX, y, z), (sg, 0, 0)); return .055 if np.isnan(d) else d
NA, NB = 13, 13; REL = {}
for sg in (-1, 1):   # medida sobre todas las caras y tensado: primero la envolvente, después se suaviza sin bajar de ella
    g = np.array([[costado(*carri_zy(i / (NA - 1), j / (NB - 1)), sg) for j in range(NB)] for i in range(NA)]); q = g.copy()
    for i in range(NA):
        for j in range(NB):
            for e in ((1, 0), (0, 1), (1, 1), (1, -1)):
                for k1 in range(1, 7):
                    for k2 in range(1, 7):
                        i1, j1, i2, j2 = i - e[0] * k1, j - e[1] * k1, i + e[0] * k2, j + e[1] * k2
                        if min(i1, j1, i2, j2) < 0 or max(i1, i2) >= NA or max(j1, j2) >= NB: continue
                        q[i, j] = max(q[i, j], min(g[i, j] + .016, (g[i1, j1] * k2 + g[i2, j2] * k1) / (k1 + k2)))
    for _ in range(3): q = np.maximum(nd.gaussian_filter(q, .8, mode='nearest'), g)
    REL[sg] = q + .0035
def enCarri(a, b, sg, h=0.): z, y = carri_zy(a, b); return np.stack([CX + sg * (nd.map_coordinates(REL[sg], [np.atleast_1d(a) * (NA - 1), np.atleast_1d(b) * (NB - 1)], order=1, mode='nearest').reshape(np.shape(a)) + h), y, z], -1)
def carrillera(M, n, m, sg, cerca):
    a, b = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing='ij'); a, b = a.ravel(), b.ravel(); F = rejilla(n, m); g = .0030; som = 1 - .42 * sm(.42, .10, b); P = enCarri(a, b, sg, g); U = uv('carri', a, b); F1 = F if sg < 0 else F[:, ::-1]
    f = np.cross(P[F1[0, 1]] - P[F1[0, 0]], P[F1[0, 2]] - P[F1[0, 0]]); F1 = F1 if f[0] * sg > 0 else F1[:, ::-1]; M.mas(P, U, F1, som, 0, 80, False); M.mas(enCarri(a, b, sg, 0.), uv('forro', a, b), F1[:, ::-1], .9 * som, 0, 80, False)
    if not cerca: return
    C = [(0, t) for t in np.linspace(.12, .94, 9)] + [(.03, .985)] + [(t, 1) for t in np.linspace(.14, .86, 5)] + [(.97, .985)] + [(1, t) for t in np.linspace(.94, .12, 9)]; C = np.array(C); L = enCarri(C[:, 0], C[:, 1], sg, g * .5); P_, U_, F_ = tubo(L, .0031, 5, arr=np.array([sg, 0, .02])); M.mas(P_, U_, F_, 1 - .4 * sm(.4, .1, np.repeat(C[:, 1], 6)), 0, 180)
# --- barbijo: media cinta desde la carrillera; s = 0 en la hebilla, 1 en el medio del mentón
def eje(s): an = np.interp(s, [0, .18, .42, .62, .8, 1], [.0085, .0100, .0165, .0245, .0280, .0290]); return np.interp(s, [0, .18, .42, .7, 1], [1.6960, 1.6895, 1.6770, 1.6680, 1.6640]) - an, an   # alto del medio y medio ancho
FO = (CX, .012)   # desde dónde se mira la cara para rodearla
def barb_ang(s): return np.interp(s, [0, .2, .45, .7, 1], [-4, 14, 40, 66, 90]) * np.pi / 180   # 0 de costado, 90 adelante
NS, NW = 17, 5; BR = {}
for sg in (-1, 1):
    g = np.zeros((NS, NW))
    for i in range(NS):
        s = i / (NS - 1); y0, an = eje(s); t = barb_ang(s); d = (sg * np.cos(t), 0, np.sin(t))
        for j in range(NW): y = max(y0 + an * (1 - 2 * j / (NW - 1)), 1.611); g[i, j] = rayo((FO[0], y, FO[1]), d)
    g = np.where(np.isnan(g), np.nanmax(g, axis=1)[:, None], g); q = np.maximum(g, .5 * g + .5 * g.max(1)[:, None]); 
    q[:, -1] = np.maximum(q[:, -1], q[:, -2] - .006)
    for i in range(NS):   # tensa a lo largo
        for k1 in range(1, 6):
            for k2 in range(1, 6):
                if i - k1 < 0 or i + k2 >= NS: continue
                p1, p2 = [np.stack([np.cos(barb_ang(t / (NS - 1))) * q[t], np.sin(barb_ang(t / (NS - 1))) * q[t]]) for t in (i - k1, i + k2)]; t = barb_ang(i / (NS - 1)); dn = np.array([np.cos(t), np.sin(t)]); D = p2 - p1; den = dn[0] * D[1] - dn[1] * D[0]; r = (p1[0] * D[1] - p1[1] * D[0]) / np.where(abs(den) < 1e-6, 1, den); q[i] = np.maximum(q[i], np.minimum(g[i] + .010, np.where(abs(den) < 1e-6, 0, r)))
    for _ in range(2): q = np.maximum(nd.gaussian_filter1d(q, .8, axis=0, mode='nearest'), g)
    s = np.arange(NS) / (NS - 1); BR[sg] = q + .0030 + .0065 * sm(.16, .0, s)[:, None]
def enBarb(s, w, sg, h=0.):   # w: 0 borde de arriba, 1 el de abajo
    s, w = np.broadcast_arrays(np.atleast_1d(s), np.atleast_1d(w)); y0, an = eje(s); t = barb_ang(s); r = nd.map_coordinates(BR[sg], [s * (NS - 1), w * (NW - 1)], order=1, mode='nearest') + h; return np.stack([FO[0] + sg * np.cos(t) * r, y0 + an * (1 - 2 * w), FO[1] + np.sin(t) * r], -1)
mand = lambda P: .92 * sm(.082, .035, abs(P[:, 0] - CX)) * sm(.045, .085, P[:, 2]) * sm(1.69, 1.66, P[:, 1])   # cuánto acompaña a la mandíbula cuando habla
def barbijo(M, n, m, cerca):
    s = np.r_[np.linspace(0, 1, n), np.linspace(1, 0, n)[1:]]; L = len(s); sg = np.r_[np.full(n, -1), np.full(n - 1, 1)]; w = np.linspace(0, 1, m); Q = lambda h: np.concatenate([np.where(sg_ == 0, 0, enBarb(np.full(m, s_), w, sg_, h)) if s_ < 1 else (enBarb(np.full(m, 1.), w, -1, h) + enBarb(np.full(m, 1.), w, 1, h)) / 2 for s_, sg_ in zip(s, sg)])
    U = uv('correa', np.repeat(np.where(sg < 0, s, np.maximum(s, .40 + .6 * s)), m), np.tile(w, L)); F = rejilla(L, m); P = Q(.0026); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F if (f * (P[F].mean(1) - (CX, 1.65, 0))).sum() > 0 else F[:, ::-1]; M.mas(P, U, F, 1 - .10 * np.tile(w, L), mand(P), 80, False); P2 = Q(0.); M.mas(P2, uv('forro', np.repeat(s, m), np.tile(w, L)) if not cerca else uv('correa', np.repeat(s, m) * .9, np.tile(w, L)), F[:, ::-1], .55, mand(P2), 80, False)
    if cerca:
        for j in (0, m - 1): k = np.arange(L) * m + j; a, b = P[k], P2[k]; Pc = np.r_[a, b]; Fc = [t for i in range(L - 1) for t in ((i, i + 1, L + i), (i + 1, L + i + 1, L + i))]; Fc = np.array(Fc); f = np.cross(Pc[Fc[0, 1]] - Pc[Fc[0, 0]], Pc[Fc[0, 2]] - Pc[Fc[0, 0]]); Fc = Fc if f[1] * (1 if j == 0 else -1) > 0 else Fc[:, ::-1]; M.mas(Pc, uv('vivo', np.tile(np.linspace(0, 1, L), 2), np.repeat([.1, .8], L)), Fc, .9, mand(Pc), 80, False)
# --- herrajes: solo a la derecha hebilla de hierro pintado con la punta que sobra; a la izquierda la correa va cosida a la carrillera (foto 2)
def herrajes(M):
    sg = -1; B = lambda s, w, h: enBarb(s, w, sg, h); c = B(0.02, .5, .0055)[0]; t = B(.12, .5, .0055)[0] - B(0., .5, .0055)[0]; t /= np.linalg.norm(t); up = np.array([0, 1, 0.]); n = np.cross(t, up); n *= np.sign(n[0] * sg) / np.linalg.norm(n); u = np.cross(n, t); u *= np.sign(u[1]); e = .0136
    L = [];
    for x, y, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)): L += [c + t * (x * (e - .003) + .003 * np.cos(np.radians(a0 + q))) + u * (y * (e - .003) + .003 * np.sin(np.radians(a0 + q))) + n * .001 for q in (0, 45, 90)]
    P, U, F = tubo(L, .0021, 5, True, 'hebilla', arr=n); M.mas(P, U, F, 1, 0, 80); P, U, F = tubo([c - t * e + n * .002, c - t * .004 + n * .0045, c + t * .006 + n * .0045, c + t * (e + .001) + n * .0032], .0015, 5, False, 'hebilla', arr=u); M.mas(P, U, F, 1, 0, 80)   # hebijón
    def cinta(L, an, r, ao=1., cen=u): L = np.array(L); P = np.concatenate([[q + cen * an, q - cen * an] for q in L]); l = np.linspace(0, 1, len(L)); U = uv(r, np.repeat(l, 2), np.tile([0, 1], len(L))); F = rejilla(len(L), 2); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]).sum(0); F = F if f @ n > 0 else F[:, ::-1]; M.mas(P, U, F, ao, 0, 60, False); M.mas(P - n * .0016, U, F[:, ::-1], ao * .8, 0, 60, False)
    # la punta de la correa pasa por la hebilla y se dobla sobre sí misma
    cinta([c + t * .024 - n * .0010, c + t * .010 + n * .0005, c + t * .001 + n * .0034, c - t * .007 + n * .0040, c - t * .0125 + n * .0022, c - t * .0165 - n * .0005], .0080, 'presilla'); cinta([c - t * .003 + n * .0046, c + t * .004 + n * .0066, c + t * .0105 + n * .0066, c + t * .014 + n * .0042], .0068, 'presilla', .92)
    # presilla cosida: baja en diagonal por la carrillera hasta la hebilla
    A0 = np.array([(.36, .50), (.44, .57), (.53, .645), (.60, .71)]); Q = enCarri(A0[:, 0], A0[:, 1], sg, .0052); d = Q[-1] - Q[0]; d /= np.linalg.norm(d); l = np.cross(d, n); cinta(np.r_[Q, [c - t * .013 + n * .0004]], .0098, 'presilla', .95, l)
    sg = 1; Q = enBarb(np.linspace(0, .10, 4), .5, sg, .0044); l = np.array([0, 1., 0]); Pq = np.concatenate([[q + l * .0112, q - l * .0112] for q in Q]); F = rejilla(4, 2); f = np.cross(Pq[F[0, 1]] - Pq[F[0, 0]], Pq[F[0, 2]] - Pq[F[0, 0]]); F = F if f[0] > 0 else F[:, ::-1]; M.mas(Pq, uv('presilla', np.repeat(np.linspace(0, 1, 4), 2), np.tile([0, 1], 4)), F, .95, 0, 60, False)
def arma(cerca):
    M = Mal(); 
    if cerca: rodete(M, 88, EST, True); union(M); copa(M, 36, [.001, .10, .25, .42, .60, .76, .89, .98, 1.05], True); [carrillera(M, 11, 11, s, True) for s in (-1, 1)]; barbijo(M, 17, 5, True); herrajes(M)
    else: rodete(M, 20, [EST[i] for i in (1, 3, 6, 10, 13, 15)], False); copa(M, 12, [.001, .66, 1.05], False); [carrillera(M, 4, 4, s, False) for s in (-1, 1)]; barbijo(M, 5, 2, False)
    return M.fin()
# ================================================================= bultos del salto: reserva al vientre y paquete dorsal (fotos de época que vio el dueño; de ahí solo salen forma y proporción)
#   reserva 360 x 235 x 165 y paquete 360 x 430 x 150 mm, todo (e), tomado contra el ancho de la chichonera en la misma foto. Hoja t332 (color) y t333 (relieve)
HP2 = dict(reserva=(0, 0, 1024, 448), dorsal=(0, 448, 1024, 448), cinta=(0, 896, 1024, 64), acero=(0, 960, 64, 64), bronce=(64, 960, 64, 64))
def hoja_paq():
    F1 = lee('chichonera_lateral.jpg'); T, H = np.full((W, W, 3), .3), np.zeros((W, W)); n = lambda s, w, h: (lambda q: q / q.std())(nd.gaussian_filter(np.random.RandomState(int(s * 10) + w).randn(h, w), s, mode='wrap'))
    w, h = 1024, 448; a, b = rej(w, h); q = 1 - abs(2 * a - 1); x, y = 420 + q * 820, 430 - q * 215 + b * 230; tr = toma(F1, x, y) @ LU; tr = tr - G(tr, 6); LO = np.array([.640, .612, .500])
    for k in ('reserva', 'dorsal'):
        c = LO * (1 + tr[..., None] * 1.3 + .06 * n(34, w, h)[..., None] + .035 * n(9, w, h)[..., None]); hh = tr * 4 + G(rng.randn(h, w), (5, 26)) * 16 * 1.2; X, Y = a - .5, (b - .5) * 2 * np.pi   # Y: vuelta, 0 adelante, + arriba al revés (b crece para abajo)
        def costura(d, on=1., an=.0022): nonlocal c, hh; g = np.exp(-(d / an) ** 2) * on; p = np.exp(-((d - an * 3.2) / (an * .6)) ** 2) * on * (np.sin((a * w + b * h) * .55) > -.3); c = c * (1 - .5 * g - .38 * p)[..., None]; hh = hh - 2.6 * g - 1.2 * p
        def solapa(x0, x1, y0, y1):   # tapa cosida: sombra afuera del canto y doble pespunte adentro
            nonlocal c, hh; d = np.maximum(np.maximum(x0 - a, a - x1) * w, np.maximum(y0 - b, b - y1) * h); c = c * (1 - .55 * np.exp(-(np.clip(d, 0, 99) / 7) ** 2) * (d > 0) + .06 * (d <= 0))[..., None]; hh = hh + 5 * sm(3, -2, d); p = np.exp(-((d + 9) / 1.3) ** 2) * (np.sin((a * w + b * h) * .6) > -.3); c = c * (1 - .36 * p)[..., None]; hh = hh - 1.4 * p
        def broche(x0, y0):
            nonlocal c, hh; e = np.hypot((a - x0) * w * 1.0, (b - y0) * h * 1.35); d = sm(10.5, 9, e); lu = .62 + .30 * sm(9, 0, np.hypot((a - x0) * w + 3, (b - y0) * h * 1.35 + 4)); c = c * (1 - .45 * sm(17, 9, e))[..., None] * (1 - d[..., None]) + np.array([.60, .55, .42]) * lu[..., None] * d[..., None]; hh = hh * (1 - d) + d * 6 * np.sqrt(np.clip(1 - (e / 12) ** 2, 0, 1))
        for x0 in (.055, .945): costura(abs(a - x0))
        if k == 'reserva':
            solapa(.16, .84, .30, .46); solapa(.33, .67, .44, .64); [broche(q, .605) for q in (.39, .50, .61)]; [broche(q, .435) for q in (.22, .78)]
            for x0 in (.445, .555): d = abs(a - x0 - .004 * np.sin(b * 40)) * w; m = (b > .22) & (b < .47); c = c * (1 - .5 * np.exp(-((d - 2.5) / 2.5) ** 2) * m)[..., None]; c = np.where(((d < 1.8) & m)[..., None], np.array([.72, .69, .58]), c); hh += 3 * np.exp(-(d / 1.8) ** 2) * m
        else:
            solapa(.30, .70, .33, .68); solapa(.12, .31, .37, .64); solapa(.69, .88, .37, .64); [broche(q, z) for q in (.285, .715) for z in (.42, .50, .58)]
            for j in range(7):   # cuerda de apertura en vueltas chatas, tomada con elásticos
                y0 = .385 + j * .040; d = abs(b - y0 - .004 * np.sin(a * 60 + j)) * h; m = (a > .345) & (a < .655); g = np.exp(-(d / 5.2) ** 6) * m; c = c * (1 - .45 * np.exp(-((d - 6) / 3) ** 2) * m)[..., None]; c = c * (1 - g[..., None]) + np.array([.70, .665, .55]) * (.92 + .08 * np.sin(a * w * 1.1 + b * h))[..., None] * g[..., None]; hh += 4 * g
            for x0 in (.40, .60): d = abs(a - x0) * w; m = (b > .365) & (b < .645); g = sm(7, 5, d) * m; c = c * (1 - g[..., None]) + LO * .62 * g[..., None]; hh = hh * (1 - g) + 7 * g
        c = c * (1 - .16 * sm(.10, .02, np.minimum(a, 1 - a)) - .10 * np.clip(n(30, w, h) - .8, 0, 2))[..., None]; X0, Y0_, _, _ = HP2[k]; T[Y0_:Y0_ + h, X0:X0 + w] = c; H[Y0_:Y0_ + h, X0:X0 + w] = hh
    Q = np.asarray(Image.open(S + 't330.jpg')).astype(float) / 255; T[896:960] = Q[928:992]; T[960:1024, :64] = Q[704:768, 864:928]; T[960:1024, 64:128] = np.array([.56, .47, .30]); gy, gx = np.gradient(G(H, .8)); k = .45; z = 1 / np.sqrt(1 + (gx * k) ** 2 + (gy * k) ** 2); N = np.stack([-gx * k * z, gy * k * z, z], -1) * .5 + .5
    for n_, a_, q, t in ((332, T, 88, 1024), (333, N, 86, 512)): f = S + 't%d.jpg' % n_; Image.fromarray((np.clip(a_, 0, 1) * 255 + .5).astype('u1')).resize((t, t), Image.LANCZOS).save(f, quality=q, optimize=True, subsampling=0); print(n_, os.path.getsize(f) // 1024, 'KB')
def uvp(r, a, b): x, y, w, h = HP2[r]; return np.stack([(x + 2 + np.asarray(a) * (w - 4)) / W, (y + 2 + np.asarray(b) * (h - 4)) / W], -1)
def bulto(M, r, A_, B_, C_, nx, nt, e1, e2, extra, g):   # lona rellena: vueltas alrededor del eje x. g: a qué hueso va (0 cintura, 1 mochila)
    sp = lambda v, e: np.sign(v) * abs(v) ** e; P, U = [], []; td = np.linspace(-np.pi, np.pi, 4001); qd = np.stack([B_ * sp(np.sin(td), e2), C_ * sp(np.cos(td), e2)], 1); sd = np.r_[0, np.cumsum(np.hypot(*np.diff(qd, axis=0).T))]; T_ = np.interp(np.linspace(0, sd[-1], nt + 1), sd, td)   # vueltas parejas en el contorno: la hoja no se estira
    for i in range(nx + 1):
        f = np.pi * (i / nx - .5) * .999; x = A_ * sp(np.sin(f), e1); rr = sp(np.cos(f), e1)
        for j in range(nt + 1): t = T_[j]; u = .5 - .5 * (.80 * x / A_ + .20 * np.sin(f)); v = 1 - j / nt; d = extra(u, v) * min(1, rr * 1.5); P.append((x, (B_ * rr + d * .5) * sp(np.sin(t), e2), (C_ * rr + d) * sp(np.cos(t), e2))); U.append(uvp(r, u, v))
    P = np.array(P); F = rejilla(nx + 1, nt + 1); f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F if (f * P[F].mean(1)).sum() > 0 else F[:, ::-1]; return P, np.array(U), F
def paquete():
    M = Mal(); caja = lambda u, v, x0, x1, y0, y1, h: h * float(sm(0, .012, min(u - x0, x1 - u))) * float(sm(0, .012, min(v - y0, y1 - v)))
    arr = lambda u, v: .0022 * np.sin(u * 23 + 3 * np.sin(v * 9)) + .0016 * np.sin(v * 31 + u * 7)
    # reserva: el origen es el medio de su cara de atrás, contra el vientre
    a, b, c = .180 / K, .1175 / K, .0825 / K; P, U, F = bulto(M, 'reserva', a, b, c, 22, 24, .42, .62, lambda u, v: caja(u, v, .16, .84, .30, .46, .004) + caja(u, v, .33, .67, .44, .64, .006) + arr(u, v), 0); P[:, 2] = np.where(P[:, 2] < 0, P[:, 2] * .55, P[:, 2]) + c * .5; M.mas(P, U, F, .72 + .28 * sm(-b, b * .5, P[:, 1]), 0, 180, False)
    def cinta(L, an, lat, lado): L = np.array(L); Q = np.concatenate([[q + np.array(lat) * an, q - np.array(lat) * an] for q in L]); n = len(L); l = np.linspace(0, .1 * n, n) % 1.0; UU = uvp('cinta', np.repeat(np.linspace(0, .06 * n, n), 2), np.tile([0, 1], n)); FF = rejilla(n, 2); f = np.cross(Q[FF[:, 1]] - Q[FF[:, 0]], Q[FF[:, 2]] - Q[FF[:, 0]]).sum(0); FF = FF if f @ np.array(lado) > 0 else FF[:, ::-1]; M.mas(Q, UU, FF, 1, 0, 60, False); M.mas(Q, UU, FF[:, ::-1], .7, 0, 60, False)
    z = c * 1.5; cinta([(-.052, b * .80, z * .80), (-.045, b * 1.02, z * .72), (-.02, b * 1.20, z * .70), (.02, b * 1.20, z * .70), (.045, b * 1.02, z * .72), (.052, b * .80, z * .80)], .013, (0, .35, .94), (0, 1, .4))   # manija de transporte
    for s in (-1, 1): cinta([(s * a * .78, b * .55, z * .72), (s * a * .90, b * .84, z * .42), (s * a * .93, b * 1.05, z * .15), (s * a * .84, b * 1.45, -.004)], .016, (.94, .2 * -s, .2), (s, .5, .5))   # enganches al arnés
    P0, U0, N0, a0, _, F0 = M.fin(); M = Mal(); a, b, c = .180 / K, .215 / K, .075 / K
    P, U, F = bulto(M, 'dorsal', a, b, c, 20, 24, .40, .50, lambda u, v: caja(u, v, .30, .70, .33, .68, .006) + caja(u, v, .12, .31, .37, .64, .004) + caja(u, v, .69, .88, .37, .64, .004) + arr(u, v), 1); P[:, 2] = np.where(P[:, 2] < 0, P[:, 2] * .5, P[:, 2]) + c * .45; P = P * (-1, 1, -1); M.mas(P, U, F, .74 + .26 * sm(-b, b * .5, P[:, 1]), 0, 180, False)
    P1, U1, N1, a1, _, F1 = M.fin(); return np.r_[P0, P1], np.r_[U0, U1], np.r_[N0, N1], np.r_[a0, a1], np.r_[np.zeros(len(P0)), np.ones(len(P1))], np.r_[F0, F1 + len(P0)]
hoja_paq()
B, C = b'', {}
def mete(a): global B; q = len(B); b = a.tobytes(); B += b + b'\0' * (-len(b) % 4); return q
def emite(nom, q, tx='t330'):   # formato del juego; color = luz horneada (r), libre (g), peso de la mandíbula (b)
    P, U, N, ao, mn, F = q; lo = P.min(0); es = np.ptp(P, 0); U = U.copy(); U[:, 1] = 1 - U[:, 1]; col = np.clip(np.c_[ao, ao * 0, mn], 0, 1); C[nom] = {'p': [{'n': 'raiz', 'pa': None, 't': [0, 0, 0], 'q': [0, 0, 0, 1], 'm': [{'m': tx, 'n': len(P), 'k': len(F), 'lo': [round(float(x), 5) for x in lo], 'es': [round(float(x), 6) for x in es], 'P': mete(np.round((P - lo) / es * 65535).astype('<u2')), 'N': mete(np.round(N * 127).astype('i1')), 'C': mete(np.round(col * 255).astype('u1')), 'I': mete(F.astype('<u2')), 'U': mete(np.round(U * 32767).astype('<i2')), 'um': 1}]}], 'tri': len(F) // 3}; print(nom, len(F) // 3, 'tri', len(P), 'vert', lo.round(3), (lo + es).round(3))
if __name__ == '__main__':
    emite('m_chichonera', arma(True)); emite('m_chichonera3', arma(False)); emite('m_saltobultos', paquete(), 't332'); open(S + 'chichonera.bin', 'wb').write(B); json.dump(C, open(S + 'chichonera.json', 'w'), separators=(',', ':')); print(len(B), 'bytes')
