#!/usr/bin/env python3
"""Pintura del Ju 52 argentino en dos láminas de 2048×2048, para poder retocarla a mano.
   python3 tools/junkers_piel.py pinta     dibuja recursos/avion/ju52_alas.png y ju52_fuselaje.png (chapa acanalada gastada, escarapelas, timón celeste y blanco con el sol)
   python3 tools/junkers_piel.py poner     mete esas láminas (tal como estén) en modelos/junkers52.glb
Alas: arriba la cara superior, abajo la inferior; morro hacia abajo, cola hacia arriba. Fuselaje: costado izquierdo, costado derecho (espejado: el morro siempre a la izquierda), lomo, panza y, en la última franja, capós y góndolas.
Las marcas son una aproximación: no reproducen la matrícula ni el número de ningún avión real."""
import io, json, os, struct, sys, numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw, ImageFont
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = A + '/recursos/avion/'; G = A + '/modelos/junkers52.glb'
# lámina: material(es) -> (lámina, x, y, ancho, alto, girado)
Z = {'wing_paint_top': (0, 0, 0, 2048, 1024, 0), 'wing_paint_bottom': (0, 0, 1024, 2048, 1024, 0), 'fus_p_paint_side': (1, 0, 0, 2048, 512, 0), 'fus_s_paint_side': (1, 0, 512, 2048, 512, 0), 'fus_x_paint_top': (1, 0, 1024, 2048, 256, 1), 'fus_x_paint_bottom': (1, 0, 1280, 2048, 256, 1),
     'cowl_paint_side': (1, 0, 1536, 512, 512, 0), 'nac_paint_side': (1, 512, 1536, 512, 512, 0), 'cowl_paint_top': (1, 1024, 1536, 512, 256, 0), 'cowl_paint_bottom': (1, 1024, 1792, 512, 256, 0), 'nac_paint_top': (1, 1536, 1536, 512, 256, 0), 'nac_paint_bottom': (1, 1536, 1792, 512, 256, 0)}
def ruido(s, h, w, ey, ex):
    f = np.fft.fft2(np.random.default_rng(s).normal(size=(h, w))); r = (np.fft.fftfreq(h)[:, None] * ey) ** 2 + (np.fft.fftfreq(w)[None] * ex) ** 2; o = np.fft.ifft2(f * np.exp(-r * 2)).real; return (o - o.mean()) / o.std()
def fbm(s, h, w, ey, ex=None, n=5): ex = ex or ey; return sum(ruido(s + i, h, w, ey / 2 ** i, ex / 2 ** i) * .6 ** i for i in range(n)) / 1.6
def suave(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
CEL, BLA, SOL = (104, 158, 194), (222, 220, 208), (206, 152, 44)
class Piel:
    """c: color; h: relieve pintado. mx, my: metros por píxel"""
    def __init__(p, w, h, mx, my, s, corr, tono=(148, 151, 150)):
        p.w, p.h, p.mx, p.my, p.s = w, h, mx, my, s; p.Y, p.X = np.mgrid[0:h, 0:w].astype(float); t = fbm(s, h, w, 90) ; r = np.random.default_rng(s); p.c = np.array(tono, float) * (1 + .05 * t + .03 * fbm(s + 7, h, w, 12))[..., None]; p.c *= 1 + np.array([.012, 0, -.02]) * fbm(s + 9, h, w, 160)[..., None]
        if corr: u = (p.X if corr == 'x' else p.Y) / 6 * 2 * np.pi; p.c *= (1 + .085 * np.sin(u) + .03 * np.sin(u + 1.2))[..., None]   # chapa acanalada: 6 px por onda
    def mez(p, m, col, k=1.): p.c = p.c * (1 - (m * k)[..., None]) + np.array(col, float) * (m * k)[..., None]
    def linea(p, x0, y0, x1, y1, rem=1):
        L = np.hypot(x1 - x0, y1 - y0); dx, dy = (x1 - x0) / L, (y1 - y0) / L; t = (p.X - x0) * dx + (p.Y - y0) * dy; d = (p.X - x0) * -dy + (p.Y - y0) * dx; on = (t > 0) & (t < L); p.c *= (1 - .42 * on * np.exp(-(d / .9) ** 2))[..., None]; p.c *= (1 + .16 * on * np.exp(-((d - 2) / .9) ** 2))[..., None]
        if rem:
            for o in (-6, 6): q = np.exp(-(((t % 9) - 4.5) ** 2 + (d - o) ** 2) / 1.6); p.c *= (1 - .3 * on * q)[..., None]; q = np.exp(-(((t % 9) - 3.7) ** 2 + (d - o + .8) ** 2) / 1.1); p.c *= (1 + .14 * on * q)[..., None]
    def paños(p, s, xs, ys):
        r = np.random.default_rng(s); i = np.digitize(p.X, xs); j = np.digitize(p.Y, ys); K = r.normal(1, .035, (len(xs) + 2, len(ys) + 2)); p.c *= K[i, j][..., None]
        for x in xs: p.linea(x, 0, x, p.h)
        for y in ys: p.linea(0, y, p.w, y)
    def disco(p, x, y, R):
        d = np.hypot((p.X - x) * p.mx, (p.Y - y) * p.my); b = p.mx * 1.5; g = np.clip(1.02 - .5 * suave(.7, 1.9, fbm(p.s + 40, p.h, p.w, 16)), .3, 1); lu = p.c.mean(2, keepdims=True) / 148
        for r, c in ((R, CEL), (R * .667, BLA), (R * .333, CEL)): m = suave(r + b, r - b, d) * g; p.c = p.c * (1 - m[..., None]) + np.array(c) * lu * m[..., None]
    def humo(p, x, y0, y1, w, k, s, vert=1):
        """aceite y hollín que se estiran con el viento"""
        a, b = (p.X, p.Y) if vert else (p.Y, p.X); t = np.clip((b - y0) / (y1 - y0), 0, 1); on = (b - y0) * np.sign(y1 - y0) > 0; an = w * (.35 + t); n = fbm(s, p.h, p.w, 90 if vert else 7, 7 if vert else 90); m = np.exp(-((a - x) / an) ** 2 * 1.4) * on * suave(1.0, .1, t) * np.clip(.75 + .4 * n, 0, 1.3); p.mez(np.clip(m * k, 0, .92), (44, 38, 33))
    def gasta(p, s, k=1.): p.mez(suave(1.15, 2.3, fbm(s, p.h, p.w, 34)) * .35 * k, (112, 100, 84)); p.mez(suave(1.7, 2.5, fbm(s + 5, p.h, p.w, 9)) * .5 * k, (188, 190, 188)); p.c *= (1 + .03 * np.random.default_rng(s).normal(size=(p.h, p.w)))[..., None]
def alas(cara):
    w, h = 2048, 1024; p = Piel(w, h, 30 / w, 15.6 / h, 100 + cara * 50, 'x', (150, 153, 152) if not cara else (132, 136, 137)); px = lambda x: (x + 15) / 30 * w; pz = lambda z: (z + 8.9) / 15.6 * h
    p.paños(110 + cara, [px(x) for x in (-12.4, -10, -7.6, -5.4, -1.75, 1.75, 5.4, 7.6, 10, 12.4)], [pz(-5.9), pz(1.9), pz(4.3)])
    for s in (-1, 1): p.linea(px(s * 1.75), pz(.3), px(s * 14.3), pz(2.4)); p.disco(px(s * 10.4), pz(3.45), 1.02)   # corte del alerón; escarapela
    for i, x in enumerate((-4.02, 4.02)): p.humo(px(x + .55), pz(5.2), pz(.6), 34, .8 if cara else .62, 130 + i + cara * 9); p.humo(px(x - .5), pz(5.0), pz(1.4), 20, .55, 140 + i + cara * 9)
    if not cara:   # lugar donde pisa el mecánico: pintura antideslizante gastada junto al fuselaje
        for s in (-1, 1): a, b = sorted((px(s * 1.0), px(s * 1.6))); p.mez(((p.X > a) & (p.X < b) & (p.Y > pz(.6)) & (p.Y < pz(4.6))) * np.clip(.72 - .25 * fbm(150, h, w, 14), .2, .85), (58, 58, 56))
    else: p.mez(suave(1.2, .2, np.abs(p.X - px(0)) / px(-12)) * suave(.2, 1.4, fbm(155, h, w, 60, 20)) * .5, (78, 66, 48))
    p.gasta(160 + cara * 7); return p.c
def costado(lado):
    w, h = 2048, 512; p = Piel(w, h, 17.9 / w, 5.5 / h, 300 + lado * 40, 'y'); px = lambda z: (7.8 - z) / 17.9 * w; py = lambda y: (4.75 - y) / 5.5 * h + 12
    p.paños(310 + lado, [px(z) for z in (6.4, 4.6, 2.6, .4, -1.8, -4, -6.2)], [py(3.35), py(1.7)])
    for k in range(6): pass
    p.linea(px(-.6), (.62 * h), px(-.6), (.84 * h)); p.linea(px(-1.6), (.62 * h), px(-1.6), (.84 * h)); p.linea(px(-.6), (.62 * h), px(-1.6), (.62 * h))   # puerta
    if lado == 0:   # la deriva solo está en este costado: sirve para las dos caras
        x0 = px(-8.42); y0, y1 = 6, 150; m = (p.X > x0) & (p.Y < y1); lu = p.c.mean(2) / 148
        for i, c in enumerate((CEL, BLA, CEL)): q = m & (p.Y >= y0 + (y1 - y0) * i / 3 - (99 if i == 0 else 0)) & (p.Y < y0 + (y1 - y0) * (i + 1) / 3 + (99 if i == 2 else 0)); p.c[q] = (np.array(c) * lu[..., None])[q]
        cx, cy = (x0 + 2010) / 2, (y0 + y1) / 2; d = np.hypot(p.X - cx, (p.Y - cy) * .82); an = np.arctan2(p.Y - cy, p.X - cx); p.mez(suave(1, -1, d - (10 + 5 * (np.cos(an * 16) > 0))), SOL, .95); p.linea(x0, 0, x0, y1, 0)
    p.disco(.735 * w, .565 * h, .5); im = Image.new('L', (w, h)); d = ImageDraw.Draw(im); f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 92); t = Image.new('L', (90, 110)); ImageDraw.Draw(t).text((8, 0), '7', 255, f); t = t if lado == 0 else t.transpose(0); im.paste(t, (int(.675 * w) - 45, int(.59 * h) - 56)); p.mez(np.asarray(im) / 255. * np.clip(.95 - .4 * suave(.6, 1.6, fbm(330, h, w, 12)), .3, 1), (34, 36, 38))
    panza = np.interp(p.X / w, (0, .02, .14, .37, .86, 1), (.8, .8, .92, .92, .62, .6)) * h; p.humo(.74 * h, .1 * w, .5 * w, 40, .55, 340 + lado, 0); p.mez(suave(panza - 95, panza, p.Y) * suave(-.2, 1.6, fbm(350 + lado, h, w, 14, 40)) * .6, (82, 70, 50)); p.mez(suave(.2, 1.5, ruido(355 + lado, h, w, 70, 6)) * suave(py(3.4), py(1.4), p.Y) * .22, (60, 56, 50)); p.gasta(360 + lado * 9); return p.c
def lomo(panza):
    w, h = 2048, 256; p = Piel(w, h, 18.1 / w, 2. / h, 400 + panza * 30, 'y', (150, 153, 152) if not panza else (126, 128, 127)); px = lambda z: (8.5 - z) / 18.1 * w; p.paños(410 + panza, [px(z) for z in (6.4, 4.6, 2.6, .4, -1.8, -4, -6.2)], [128])
    if panza: p.mez(suave(-.2, 1.7, fbm(420, h, w, 14, 70)) * .6, (74, 62, 44)); p.humo(128, px(7), px(-6), 60, .6, 425, 0)
    else: p.humo(128, px(6.9), px(2), 34, .5, 426, 0)
    p.gasta(430 + panza); return p.c
def capo(w, h, s, vert, k):
    p = Piel(w, h, 1, 1, s, 0, (120, 123, 123)); p.mez(suave(.2, 1.5, fbm(s + 3, h, w, *((60, 10) if vert else (10, 60)))) * k, (46, 40, 34)); p.mez(suave(.9, 1.9, fbm(s + 5, h, w, 24)) * .5, (104, 78, 56))
    for i in range(1, 8): p.linea(*((w * i / 8, 0, w * i / 8, h) if vert else (0, h * i / 8, w, h * i / 8)))
    p.gasta(s + 9); return p.c
def pinta():
    os.makedirs(D, exist_ok=True); L = [np.zeros((2048, 2048, 3)) for _ in range(2)]; F = {'wing_paint_top': lambda: alas(0), 'wing_paint_bottom': lambda: alas(1), 'fus_p_paint_side': lambda: costado(0), 'fus_s_paint_side': lambda: costado(1), 'fus_x_paint_top': lambda: lomo(0), 'fus_x_paint_bottom': lambda: lomo(1),
        'cowl_paint_side': lambda: capo(512, 512, 500, 0, .5), 'nac_paint_side': lambda: capo(512, 512, 520, 0, .75), 'cowl_paint_top': lambda: capo(512, 256, 540, 1, .4), 'cowl_paint_bottom': lambda: capo(512, 256, 560, 1, .8), 'nac_paint_top': lambda: capo(512, 256, 580, 1, .6), 'nac_paint_bottom': lambda: capo(512, 256, 600, 1, .85)}
    for k, (l, x, y, w, h, _) in Z.items(): L[l][y:y + h, x:x + w] = F[k]()
    for a, n in zip(L, ('alas', 'fuselaje')): Image.fromarray(np.clip(a, 0, 255).astype('u1')).save(D + 'ju52_%s.png' % n)
def poner():
    b = open(G, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; H = [Image.open(D + 'ju52_%s.png' % q).convert('RGB').resize((2048, 2048), 3) for q in ('alas', 'fuselaje')]; nv = {}
    for m in j['materials']:
        k = m['name'].replace('ju52_', '')
        if k.startswith('fus_') and 'side' not in k: k = 'fus_x' + k[5:]
        if k not in Z: continue
        if k not in nv:
            l, x, y, w, h, g = Z[k]; im = H[l].crop((x, y, x + w, y + h))
            if g: im = im.transpose(Image.ROTATE_270).transpose(Image.FLIP_TOP_BOTTOM).transpose(Image.FLIP_LEFT_RIGHT).transpose(Image.FLIP_LEFT_RIGHT) if 0 else Image.fromarray(np.asarray(im).transpose(1, 0, 2)[::-1])   # columna = u, fila = v (cola arriba)
            s = io.BytesIO(); im.save(s, 'JPEG', quality=93, subsampling=0); nv[k] = s.getvalue()
        i = j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']; j['images'][i]['_n'] = nv[k]
    N = b''; de = {j['images'][i]['bufferView']: i for i in range(len(j['images']))}
    for k, v in enumerate(j['bufferViews']):
        q = B[v.get('byteOffset', 0):][:v['byteLength']]; i = de.get(k)
        if i is not None and '_n' in j['images'][i]: q = j['images'][i].pop('_n'); j['images'][i]['mimeType'] = 'image/jpeg'
        N += b'\0' * (-len(N) % 4); v['byteOffset'] = len(N); v['byteLength'] = len(q); N += q
    N += b'\0' * (-len(N) % 4); j['buffers'] = [{'byteLength': len(N)}]; q = json.dumps(j, separators=(',', ':')).encode(); q += b' ' * (-len(q) % 4); open(G, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(q) + len(N)) + struct.pack('<I4s', len(q), b'JSON') + q + struct.pack('<I4s', len(N), b'BIN\0') + N); print('listo', len(N) // 1024, 'KB')
{'pinta': pinta, 'poner': poner}[sys.argv[1]]()
