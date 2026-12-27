#!/usr/bin/env python3
"""FORJA · cuerpo liviano del motor -> cuerpo esculpido (primera etapa: malla densa, relieve y brillo).
   1) node tools/forja/saca.cjs DIR                       malla, pesos y esqueleto tal como los usa el juego -> DIR/malla.json
   2) python3 -I tools/forja_soldado.py DIR CUERPO SKIN   -> DIR/CUERPO.bin/.json, _normal.png, _brillo.png
   3) node tools/forja/glb.mjs DIR CUERPO SALIDA.glb [triángulos]"""
import sys, os, json, numpy as np
A = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, A + '/forja')
from malla import *; from relieve import *
from scipy.spatial import cKDTree
D, CU, SK = sys.argv[1:4]; Q = json.load(open(D + '/malla.json')); q = Q[CU]; HUE = q['HUE']; IH = {k: i for i, k in enumerate(HUE)}; ar = lambda k, c: np.array(q[k], float).reshape(-1, c); n = len(q['position']) // 3
S = np.zeros((n, len(HUE))); np.add.at(S, (np.arange(n)[:, None].repeat(4, 1), ar('skinIndex', 4).astype(int)), ar('skinWeight', 4)); M = dict(P=ar('position', 3), U=ar('uv', 2), S=S, C=ar('color', 3) / 255, F=np.array(q['idx']).reshape(-1, 3)); M['U'][:, 1] %= 1.0000001
J = q['J']; CUE = J['neck'][1]
# ------------------------------------------------------------------ relieve, en mm, sobre la textura pintada (2048; un punto mide ~1,1 mm)
im = Image.open(SK); T = im.size[0]; E = T / 1600; L, RGB = luz(im)
# lo que queda fuera del desplegado toma el color del borde más cercano: el fondo de la lámina no tiene que marcar un escalón en el relieve
from scipy.ndimage import distance_transform_edt; ma = Image.new('L', (T, T)); dr = ImageDraw.Draw(ma)
for t in M['F'][M['C'][M['F']][:, :, 1].max(1) < .5]:
    if np.ptp(M['U'][t], 0).max() < .6: dr.polygon([(u * T, (1 - v) * T) for u, v in M['U'][t]], fill=255)
ii = distance_transform_edt(np.asarray(ma) == 0, return_indices=True)[1]; L = L[ii[0], ii[1]]
yy, xx = np.mgrid[0:T, 0:T] / E   # coordenadas de lámina de 1600
re = lambda x0, y0, x1, y1: (xx >= x0) & (xx < x1) & (yy >= y0) & (yy < y1)
piel = re(0, 0, 815, 112) | re(0, 112, 815, 150) & (RGB[..., 0] > RGB[..., 1] * 1.12) | re(835, 0, 952, 270) | re(947, 0, 1600, 412); casco = re(940, 395, 1600, 812); bota = re(760, 808, 1600, 1075); tela = ~(piel | casco | bota)
fino, medio, ancho = L - G(L, 1.6), banda(L, 1.8, 8), banda(L, 6, 30); r2 = np.random.default_rng(7); ruido = r2.normal(0, 1, (T, T)).astype(np.float32); sarga = np.sin((np.arange(T)[None] + np.arange(T)[:, None]) * np.pi / 2.) * .5 + G(ruido, .7) * .9
Htela = np.clip(ancho * 19, -3.2, 3.2) + np.clip(medio * 7, -1.4, 1.4) + np.clip(fino * 2.2, -.5, .5) + sarga * .055
Hbota = np.clip(ancho * 8, -1.2, 1.2) + np.clip(medio * 5, -1, 1) + np.clip(fino * 2.4, -.5, .5) + G(ruido, 1.1) * .05
Hpiel = np.clip(ancho * 1.6, -.5, .5) + np.clip(medio * 2.6, -.5, .5) + np.clip(fino * 1.6, -.25, .25) + G(ruido, .8) * .035
Hcasco = np.clip(medio * 2, -.3, .3) + G(ruido, 1.3) * .05 + G(ruido, 5) * .22
F_ = np.zeros((T, T), np.float32); p = lambda pol, alto, b=1.6: forma(T, [(x * E, y * E) for x, y in pol], alto, b)
for x0, x1, s in ((262, 362, 1), (398, 502, -1)):   # bolsillos de abajo y de arriba con su cartera
    F_ += p([(x0, 848), (x1, 848), (x1, 966), (x0 - 2, 966)], 3.2, 2.2); F_ += p([(x0 - 14, 1022), (x0 - 4, 966), ((x0 + x1) / 2 - 8 * s, 956), (x1, 972), (x1, 1022)], 4.2); F_ += p([(x0 + 4, 1168), (x1 - 2, 1168), (x1, 1296), (x0 + 2, 1296)], 2.6, 2.2); F_ += p([(x0, 1348), (x0 + 2, 1296), ((x0 + x1) / 2, 1286), (x1, 1300), (x1, 1348)], 3.6)
F_ += p([(371, 812), (403, 812), (403, 1430), (371, 1430)], 2.4)
for s in (0, 1):   # bolsillo del pantalón
    x = (lambda v: v if not s else 2360 - v); F_ += p([(x(886), 1258), (x(958), 1258), (x(958), 1366), (x(886), 1366)], 5, 2.4); F_ += p([(x(880), 1364), (x(956), 1364), (x(956), 1404), (x(880), 1404)], 6.5)
for x, y in ((306, 982), (459, 982), (387, 964), (387, 1106), (386, 1250), (388, 1418), (313, 1311), (450, 1311), (277, 1556), (483, 1556)): F_ += np.maximum(0, 1 - ((xx - x) ** 2 + (yy - y) ** 2) / 100.) ** .5 * 2.6
Htela = Htela + F_; H = np.where(piel, Hpiel, np.where(casco, Hcasco, np.where(bota, Hbota, Htela))).astype(np.float32)
normal(H, 1.05).save(D + '/%s_normal.png' % CU)
# brillo (0 mate, 1 espejo) y dureza del reflejo, por materia
sa = RGB.max(2) - RGB.min(2); boton = np.zeros((T, T), bool)
for x, y in ((306, 982), (459, 982), (387, 964), (387, 1106), (386, 1250), (388, 1418), (313, 1311), (450, 1311), (277, 1556), (483, 1556)): boton |= (xx - x) ** 2 + (yy - y) ** 2 < 90
oro = (RGB[..., 0] > .45) & (RGB[..., 0] - RGB[..., 2] > .2) & tela & re(280, 1340, 520, 1570)
br = np.where(tela, .055 + .05 * np.clip(L * 2, 0, 1), 0); br = np.where(bota, .16 + .36 * np.clip(L * 1.6, 0, 1), br); br = np.where(casco, .24 + .25 * np.clip((L - .2) * 3, 0, 1), br)
ojo = re(1205, 205, 1255, 240) | re(1300, 205, 1350, 240); labio = re(1235, 112, 1318, 145) & (RGB[..., 0] - RGB[..., 1] > .16); br = np.where(piel, .13 + .08 * np.clip((L - .45) * 2, 0, 1), br); br = np.where(piel & (L < .2), .1, br); br = np.where(labio, .2, br); br = np.where(boton | oro, .85, br); br = G(br, .8)
Image.fromarray((np.clip(br, 0, 1) * 255).astype(np.uint8)).save(D + '/%s_brillo.png' % CU)
# ------------------------------------------------------------------ malla
HG = G(H, 3.2); SAL = []; caja = lambda m: (m['P'].min(0), m['P'].max(0)); extra = []; cab0 = cab1 = None
for m in partes(M):
    k = len(m['F']); a, b = caja(m)
    if m['C'][:, 1].max() > .5 or m['C'][:, 2].max() > .3: extra.append(m); continue
    if k < 6: continue   # retazo suelto de la malla vieja
    if a[1] > 1.65 and k < 200: nom = 'casco'; d = subdivide(m, .02, 50); d = suaviza(d, 6, .5, fijo=(d['P'][:, 1] < a[1] + .03) * .8)
    elif b[1] < 1. and k > 400: nom = 'mano'; d = desplaza(suaviza(subdivide(m, .006, 75), 2, .3), HG * .35)   # la mano original, que ya trae los dedos y el agarre: solo se afina
    elif a[1] > 1.5: nom = 'cabeza'; cab0 = m; d = cab1 = subdivide(m, lambda x: np.where((x[:, 2] > .02) & (x[:, 1] > CUE + .03), .009, .016), 60)
    else:
        nom = 'ropa'; d = subdivide(m, .016, 62); y = d['P'][:, 1]; d = suaviza(d, 4, .5, fijo=np.maximum(np.clip((.12 - y) * 12, 0, .7), (np.abs(y - 1.0) < .09) & (np.abs(d['P'][:, 0]) < .26))); d = desplaza(d, HG); pan = (d['U'][:, 0] > .488) & (d['U'][:, 1] < .33) & (np.abs(d['P'][:, 1] - .9) < .16); w = une(d['P']); nv = np.zeros_like(d['P']); np.add.at(nv, d['F'].ravel(), normales(d['P'], d['F'], None, w).reshape(-1, 3)); nv /= np.maximum(np.linalg.norm(nv, axis=1, keepdims=True), 1e-9)
        ho = np.ones(w.max() + 1); np.minimum.at(ho, w, pan * np.clip((d['P'][:, 1] - .8) / .05, 0, 1) * .016); d['P'] = d['P'] - nv * ho[w][:, None]; pt = (d['U'][:, 0] > .488) & (d['U'][:, 1] < .33); d['F'] = d['F'][~(pt[d['F']].all(1) & (d['P'][d['F']][:, :, 1].min(1) > .92) & (d['P'][d['F']][:, :, 1].max(1) < 1.2) & (np.abs(d['P'][d['F']][:, :, 0]).max(1) < .26))]   # el pantalón, bajo la chaquetilla, se mete para no asomar, y lo que nunca se ve no se dibuja
        d = grosor(d, .005, .014, lambda c: ~((np.abs(c[:, 1] - 1.0) < .09) & (np.abs(c[:, 0]) < .26)))
    d['N'] = np.zeros_like(d['P']); N = normales(d['P'], d['F'], 60 if nom != 'cabeza' else 75)   # normales lisas: el relieve ya lo pone la textura
    if nom == 'ropa': l = dict(d); l['P'] = d['P'].copy(); l = suaviza(l, 8, .5); N = normales(l['P'], l['F'], 62)
    f = d['F'].ravel(); cl = np.round(N.reshape(-1, 3) * 40).astype(int); u, ix, iv = np.unique(np.concatenate([f[:, None], cl], 1), axis=0, return_index=True, return_inverse=True); nn = np.zeros((len(u), 3)); np.add.at(nn, iv.ravel(), N.reshape(-1, 3)); nn /= np.linalg.norm(nn, axis=1, keepdims=True); z = {c: d[c][u[:, 0]] for c in d if c not in 'FN'}; z['N'] = nn; z['F'] = iv.reshape(-1, 3); z['G'] = nom; SAL.append(z); print(nom, k, '->', len(z['F']), len(z['P']))
# boca y párpados: iguales, corridos lo que se movió la cara debajo
ta = cKDTree(cab0['P'][:, :2][cab0['P'][:, 2] > .02]); dn = subdivide(cab0, .006, 60, curva=0); z0 = dn['P'][dn['P'][:, 2] > .03]; z1 = cab1['P'][cab1['P'][:, 2] > .03]; t0, t1 = cKDTree(z0[:, :2]), cKDTree(z1[:, :2])
def alto(t, z, p): d_, i = t.query(p[:, :2], k=6); return np.partition(z[i][..., 2], 3, axis=1)[:, 3:].mean(1)
for m in extra:
    dz = alto(t1, z1, m['P']) - alto(t0, z0, m['P']); m['P'][:, 2] += np.clip(np.median(dz), -.004, .006); m['N'] = np.zeros_like(m['P']); m['N'][:, 2] = 1; m['G'] = 'fija'; SAL.append(m); print('fija', len(m['F']), 'corrida mm', round(np.median(dz) * 1000, 2))
SAL.sort(key=lambda z: z['G'] == 'fija'); bufs = []; inf = []; of = 0
for z in SAL:
    ix = np.argsort(-z['S'], 1)[:, :4]; w = np.take_along_axis(z['S'], ix, 1); w /= w.sum(1, keepdims=True); o = {'n': len(z['P']), 'k': z['F'].size, 'g': z['G']}
    for c, v in (('P', z['P'].astype('<f4')), ('N', z['N'].astype('<f4')), ('U', z['U'].astype('<f4')), ('C', z['C'].astype('<f4')), ('J', ix.astype('<f4')), ('W', w.astype('<f4')), ('F', z['F'].astype('<u4'))): b = v.tobytes(); o[c] = of; of += len(b); bufs.append(b)
    inf.append(o)
open(D + '/%s.bin' % CU, 'wb').write(b''.join(bufs)); json.dump(dict(partes=inf, HUE=HUE, inv=q['inv'], padres=q.get('padres')), open(D + '/%s.json' % CU, 'w')); print('total', sum(o['k'] for o in inf) // 3)
