# -*- coding: utf-8 -*-
"""RIG_TPOSE · pone esqueleto y pesos a un personaje GLB de una sola malla en pose T (por ejemplo, exportado de Tripo).

Se usa como módulo: procesar(entrada, salida, opciones). La receta de cada personaje está en armar_koruna.py.
  entrada: GLB sin comprimir (si trae EXT_meshopt_compression, pasarlo antes por «gltf-transform dequantize»).
  capote:   faldones largos; siguen sobre todo al muslo y no a la canilla.
  color:    (h0,h1,h,s,v) recolorea los tonos entre h0 y h1 (grados): tono h, saturación y brillo por s y v.
  tapar:    (x0,x1) borra parches amarillos de la manga.
  hitos:    [(altura del modelo, altura canónica)...] para cuerpos con otras proporciones.
  correas:  función(Cuerpo) que agrega cintas; anclas: función(Cuerpo) con nodos «eq_<pieza>» donde el juego cuelga el equipo.
Huesos auxiliares: «X_medio» (hombro, codo, cadera y rodilla: medio giro, para que la articulación no se hunda) y
«ForeArm_twist» (reparte el giro de la muñeca). Los mueve PRAGA_MODELOS.adaptar, que además hace acompañar la clavícula.
Sale con frente +z, 1,80 m de alto, pies en y=0 y nombres de Mixamo (los reconoce PRAGA_MODELOS.adaptar), con índice,
resto de los dedos y pulgar en dos falanges. Solo numpy y PIL."""
import sys, os, io, json
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'armas'))
from glb_lib import leer_glb, mallas_mundo, imagen_bytes, escribir_glb
from PIL import Image, ImageDraw, ImageFilter

def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def recolor(raw, spec):
    h0, h1, h, s, v = spec; im = Image.open(io.BytesIO(raw)).convert('HSV'); A = np.asarray(im).astype(float)
    H = A[..., 0] * 360 / 255; S = A[..., 1] / 255; m = ss(h0 - 8, h0 + 4, H) * (1 - ss(h1 - 4, h1 + 8, H)) * ss(.08, .2, S)
    B = A.copy(); B[..., 0] = h * 255 / 360; B[..., 1] *= s; B[..., 2] *= v
    rgb = lambda X: np.asarray(Image.fromarray(np.clip(X, 0, 255).astype(np.uint8), 'HSV').convert('RGB')).astype(float)
    out = rgb(A) * (1 - m[..., None]) + rgb(B) * m[..., None]; f = io.BytesIO(); Image.fromarray(out.astype(np.uint8)).save(f, 'JPEG', quality=90); return f.getvalue()

def tapar(raw, P, uv, tri, x0, x1):
    """Borra parches amarillos de la manga (x0<|x|<x1): les deja el tono de la tela de alrededor."""
    im = Image.open(io.BytesIO(raw)).convert('RGB'); A = np.asarray(im).astype(float); h, w = A.shape[:2]; M = Image.new('L', (w, h)); d = ImageDraw.Draw(M)
    c = np.abs(P[tri].mean(1)); t = tri[(c[:, 0] > x0) & (c[:, 0] < x1) & (c[:, 1] > 1.18)]
    for q in uv[t]: d.polygon([(a * w, b * h) for a, b in q], fill=255, outline=255)
    m = np.asarray(M) > 0; claro = (A[..., 0] - A[..., 2] > 22) & m; tela = np.median(A[m & ~claro], axis=0)
    cl = np.asarray(Image.fromarray((claro * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(2))).astype(float) / 255 * m
    l = A.mean(2); g = np.clip(1 + (l - np.median(l[claro])) / 255 * .6, .75, 1.25); B = tela * g[..., None]
    A = A * (1 - cl[..., None]) + B * cl[..., None]; f = io.BytesIO(); Image.fromarray(np.clip(A, 0, 255).astype(np.uint8)).save(f, 'JPEG', quality=92); return f.getvalue()

class Cuerpo:
    """Malla en reposo (1,80 m, frente +z) con sus articulaciones; mide superficies para apoyar equipo y correas."""
    def __init__(c, P, N, uv, tri, o):
        c.P, c.N, c.uv, c.tri, c.o = P, N, uv, tri, o; h = o.get('hitos') or [(0, 0), (1.8, 1.8)]; c.hm, c.hc = [a for a, _ in h], [b for _, b in h]
        c.can = lambda y: np.interp(y, c.hm, c.hc); c.mod = lambda y: float(np.interp(y, c.hc, c.hm)); c.cintas = []; c.nodos = []
        c.J = c.articulaciones()
    def articulaciones(c):
        P, o = c.P, c.o; J = {}; ax = np.abs(P[:, 0]); ho = o.get('hombro', .17)
        for s, L in ((-1, 'Right'), (1, 'Left')):
            q = P[P[:, 0] * s > 0]; x = q[:, 0] * s; br = q[c.can(q[:, 1]) > 1.18]; bx = br[:, 0] * s   # br: solo el brazo (sin cartucheras)
            def corte(k, w=.018):
                r = br[np.abs(bx - k) < w]; return r if len(r) > 5 else br[np.abs(bx - k) < .04]
            tip = x.max(); cs = np.arange(tip - .235, tip - .15, .008)      # muñeca: el corte más angosto antes de la mano
            mu = cs[int(np.argmin([np.ptp(corte(k)[:, 1]) * np.ptp(corte(k)[:, 2]) for k in cs]))]
            cen = lambda k: (corte(k)[:, 1:].min(0) + corte(k)[:, 1:].max(0)) / 2
            cod = ho + (mu - ho) * .52
            for n, k in (('Arm', max(ho, .27)), ('ForeArm', cod), ('Hand', mu)): yz = cen(k); J[L + n] = np.array([(ho if n == 'Arm' else k) * s, yz[0], yz[1]])
            J[L + 'Arm'][1] = o['hombro_y'] if 'hombro_y' in o else corte(.2)[:, 1].max() - .06      # cerca de la punta del hombro: si queda bajo, la manga se infla al bajar el brazo
            J[L + 'Shoulder'] = np.array([.03 * s, J[L + 'Arm'][1] - .015, J[L + 'Arm'][2] + .035])
            mano = q[x > mu]; my, mz = np.median(mano[:, 1]), J[L + 'Hand'][2]; largo = tip - mu
            dd = q[x > mu + largo * .62]; zc = (dd[:, 2].min() + dd[:, 2].max()) / 2; zi = dd[:, 2].max() - .012; yd = np.median(dd[:, 1])
            for n, z in (('Index', zi), ('Middle', zc - .008)):
                J[L + 'Hand' + n + '1'] = np.array([(mu + largo * .50) * s, yd + .006, z]); J[L + 'Hand' + n + '2'] = np.array([(mu + largo * .74) * s, yd + .003, z])
            th = q[(x > mu + .01) & (x < mu + largo * .75)]; k = th[np.argmax(th[:, 2])]                                     # pulgar: lo que más sale hacia adelante
            b = np.array([(mu + largo * .16) * s, my, mz + .018]); J[L + 'HandThumb1'] = b; J[L + 'HandThumb2'] = b + (k - b) * .55; J[L + '_pulgar'] = k
            cd = o.get('cadera', .095)
            for n, y in (('UpLeg', c.mod(.93)), ('Leg', c.mod(.5)), ('Foot', c.mod(.1))):
                k = q[(np.abs(q[:, 1] - min(y, .72)) < .03) & (x < .3)]; m = (k.min(0) + k.max(0)) / 2; J[L + n] = np.array([(cd * s if n == 'UpLeg' else m[0]), y, m[2] if n != 'UpLeg' else 0])
            pie = q[(q[:, 1] < .06)]; J[L + 'Foot'][2] = pie[:, 2].min() + .075; J[L + 'ToeBase'] = np.array([J[L + 'Foot'][0], .03, pie[:, 2].max() - .08])
            for n in ('Arm', 'ForeArm', 'UpLeg', 'Leg'): J[L + n + '_medio'] = J[L + n]
            J[L + 'ForeArm_twist'] = J[L + 'ForeArm'] * .4 + J[L + 'Hand'] * .6
        tz = lambda y: float(np.mean([*(lambda k: (k[:, 2].min(), k[:, 2].max()))(P[(np.abs(P[:, 1] - y) < .03) & (ax < .12)])]))
        for n, yc in (('Hips', .97), ('Spine', 1.07), ('Spine1', 1.18), ('Spine2', 1.3), ('Neck', 1.5), ('Head', 1.57)): y = c.mod(yc); J[n] = np.array([0, y, tz(y) * (.6 if yc < 1.45 else .9)])
        return J

    # ---- medir ----
    def rayo(c, O, D, lejos=True):
        """Corte del rayo con la malla: el más lejano o el primero."""
        A, B, C = (c.P[c.tri[:, i]] for i in range(3)); e1, e2 = B - A, C - A; h = np.cross(D, e2); a = (e1 * h).sum(1); a = np.where(np.abs(a) < 1e-12, 1e-12, a); s = O - A; u = (s * h).sum(1) / a
        q = np.cross(s, e1); v = (q @ D) / a; t = (e2 * q).sum(1) / a; ok = (u >= -1e-4) & (v >= -1e-4) & (u + v <= 1.0002) & (t > 1e-4)
        if not ok.any(): return None
        i = np.where(ok)[0]; k = i[np.argmax(t[i]) if lejos else np.argmin(t[i])]; return O + D * t[k]
    def cinto(c, grados, y, alto=.02):
        """Punto del contorno del cuerpo a la altura y en el ángulo dado (0 = frente, 90 = izquierda, 180 = espalda) y su distancia al eje."""
        f = np.radians(grados); d = np.array([np.sin(f), 0, np.cos(f)]); r = [np.linalg.norm(p - [0, yy, 0]) for yy in (y - alto, y, y + alto) for g in (-6, 0, 6) for p in [c.rayo(np.array([0, yy, 0.]), np.array([np.sin(f + np.radians(g)), 0, np.cos(f + np.radians(g))]))] if p is not None]
        return d * float(np.median(r)) + [0, y, 0], d

    # ---- agregar ----
    def ancla(c, pieza, hueso, pos, ry=0, rx=0, rz=0, esc=1.):
        a = [np.radians(v) / 2 for v in (rx, ry, rz)]; m = lambda p, q: np.array([p[3] * q[0] + p[0] * q[3] + p[1] * q[2] - p[2] * q[1], p[3] * q[1] - p[0] * q[2] + p[1] * q[3] + p[2] * q[0], p[3] * q[2] + p[0] * q[1] - p[1] * q[0] + p[2] * q[3], p[3] * q[3] - p[0] * q[0] - p[1] * q[1] - p[2] * q[2]])
        X, Y, Z = (np.array([*(np.eye(3)[i] * np.sin(a[i])), np.cos(a[i])]) for i in range(3)); c.nodos.append((pieza, hueso, np.array(pos, float), m(m(Y, X), Z), [esc] * 3 if np.isscalar(esc) else esc))
    def cinta(c, pts, ancho=.034, alza=.006, normales=None, peso=None, suav=2, cerrada=False):
        """Cinta de cuero por los puntos dados; copia los pesos del cuerpo (o va entera al hueso «peso»)."""
        p = np.array(pts, float); n = np.array(normales, float)
        for _ in range(suav): p[1:-1] = p[1:-1] * .5 + (p[:-2] + p[2:]) * .25; n[1:-1] = n[1:-1] * .5 + (n[:-2] + n[2:]) * .25
        t = (np.roll(p, -1, 0) - np.roll(p, 1, 0)) if cerrada else np.gradient(p, axis=0); u = lambda v: v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9); t = u(t); n = u(n - t * (n * t).sum(1, keepdims=True)); w = np.cross(t, n) * ancho / 2; hi, lo = p + n * alza, p - n * .004
        V, Nn, T = [], [], []
        for a, b, nn in ((hi - w, hi + w, n), (hi + w, lo + w, w), (lo - w, hi - w, -w)):
            k = sum(len(v) for v in V); V += [np.stack([a, b], 1).reshape(-1, 3)]; Nn += [u(np.repeat(nn, 2, 0))]; m = len(p)
            for i in range(m if cerrada else m - 1): j = (i + 1) % m; T += [(k + 2 * i, k + 2 * i + 1, k + 2 * j), (k + 2 * i + 1, k + 2 * j + 1, k + 2 * j)]
        c.cintas.append((np.concatenate(V), np.concatenate(Nn), np.array(T), peso))

PADRE = {'Hips': None, 'Spine': 'Hips', 'Spine1': 'Spine', 'Spine2': 'Spine1', 'Neck': 'Spine2', 'Head': 'Neck'}
for L in ('Left', 'Right'):
    PADRE.update({L + 'Shoulder': 'Spine2', L + 'Arm': L + 'Shoulder', L + 'ForeArm': L + 'Arm', L + 'Hand': L + 'ForeArm', L + 'UpLeg': 'Hips', L + 'Leg': L + 'UpLeg', L + 'Foot': L + 'Leg', L + 'ToeBase': L + 'Foot'})
    PADRE.update({L + 'Arm_medio': L + 'Shoulder', L + 'ForeArm_medio': L + 'Arm', L + 'ForeArm_twist': L + 'ForeArm', L + 'UpLeg_medio': 'Hips', L + 'Leg_medio': L + 'UpLeg'})
    for d in ('Index', 'Middle', 'Thumb'): PADRE[L + 'Hand' + d + '1'] = L + 'Hand'; PADRE[L + 'Hand' + d + '2'] = L + 'Hand' + d + '1'
HUESOS = list(PADRE); IX = {n: i for i, n in enumerate(HUESOS)}
tres = lambda b: (np.clip(1 - 2 * b, 0, 1), 1 - np.abs(2 * b - 1), np.clip(2 * b - 1, 0, 1))      # reparto padre / medio / hijo

def pesos(c):
    P, J, tri, o = c.P, c.J, c.tri, c.o; capote = o.get('capote'); W = np.zeros((len(P), len(HUESOS))); x, y0, z = P.T; y = c.can(y0); ax = np.abs(x) * .17 / o.get('hombro', .17)
    brazo = ss(.09, .235, ax) * ss(1.17, 1.28, y + np.clip(ax - .2, 0, 1) * 2) * (1 - ss(1.5, 1.56, y) * (ax < .16)); pierna = 1 - ss(.78, 1.0, y)
    if o.get('faldon'): f = (np.abs(x) < .125) & ((z > .09) | (z < -.17)) & (y0 > .55); pierna = np.where(f, np.minimum(pierna, .3), pierna)
    tronco, bm, bh = tres(brazo); ph, pm, pp = tres(pierna)
    cad = 1 - ss(.98, 1.09, y); e1 = 1 - ss(1.08, 1.2, y); e2 = 1 - ss(1.19, 1.33, y); cu = ss(1.47, 1.53, y); ca = ss(1.52, 1.585, y); hombro = ss(.03, .15, ax) * ss(1.26, 1.42, y) * (1 - cu) * .75
    for n, w in {'Hips': cad, 'Spine': (1 - cad) * e1, 'Spine1': (1 - e1) * e2, 'Spine2': (1 - e2) * (1 - cu) * (1 - hombro), 'Neck': cu * (1 - ca), 'Head': ca}.items(): W[:, IX[n]] += w * tronco * ph
    for L, s in (('Left', 1), ('Right', -1)):
        a = lambda n, w: W.__setitem__((slice(None), IX[L + n]), W[:, IX[L + n]] + w); sx = x * s; m = sx > 0
        a('Shoulder', (1 - e2) * (1 - cu) * hombro * tronco * ph * m); co, mu = abs(J[L + 'ForeArm'][0]), abs(J[L + 'Hand'][0]); f0, fm, f1 = tres(ss(co - .075, co + .075, sx)); h = ss(mu - .03, mu + .025, sx)
        a('Arm_medio', bm * m); b = bh * m; a('Arm', b * f0); a('ForeArm_medio', b * fm); tw = ss(co + .06, mu - .02, sx); a('ForeArm', b * f1 * (1 - h) * (1 - tw)); a('ForeArm_twist', b * f1 * (1 - h) * tw); hw = b * h
        t1, t2, tp = J[L + 'HandThumb1'], J[L + 'HandThumb2'], J[L + '_pulgar']; d = tp - t1; u = np.clip(((P - t1) @ d) / (d @ d), 0, 1.1); dist = np.linalg.norm(P - t1 - u[:, None] * d, axis=1)
        i1, i2 = J[L + 'HandIndex1'], J[L + 'HandIndex2']; pul = (1 - ss(.016, .026, dist)) * ss(.12, .35, u) * (z > J[L + 'Hand'][2] + .012) * (1 - ss(i1[0] * s + .03, i1[0] * s + .05, sx) * (z < tp[2] - .01))
        ded = ss(abs(i1[0]) - .012, abs(i1[0]) + .012, sx) * (1 - pul); d2 = ss(abs(i2[0]) - .01, abs(i2[0]) + .01, sx); ind = ss(-.002, .006, z - (i1[2] - .012)); p2 = ss(.45, .65, u)
        a('HandThumb1', hw * pul * (1 - p2)); a('HandThumb2', hw * pul * p2)
        for n, g in (('Index', ind), ('Middle', 1 - ind)): a('Hand' + n + '1', hw * ded * g * (1 - d2)); a('Hand' + n + '2', hw * ded * g * d2)
        a('Hand', hw * (1 - pul) * (1 - ded / np.maximum(1 - pul, 1e-6)))
        an = .10 if capote else .035; lt = ss(-an, an, sx) * tronco; r = 1 - ss(.42, .58, y); t = 1 - ss(.075, .14, y); pu = ss(J[L + 'ToeBase'][2] - .025, J[L + 'ToeBase'][2] + .025, z) * t
        if capote: k = J[L + 'Leg']; r = r * (1 - ss(.085, .115, np.hypot(x - k[0], z - k[2])) * ss(.30, .36, y) * .8)      # tela: lejos del eje de la pierna
        r0, rm, r1 = tres(r); a('UpLeg_medio', pm * lt); a('UpLeg', pp * lt * r0); a('Leg_medio', pp * lt * rm); a('Leg', pp * lt * r1 * (1 - t)); a('Foot', pp * lt * r1 * t * (1 - pu)); a('ToeBase', pp * lt * r1 * t * pu)
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    _, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.reshape(-1); n = inv.max() + 1; V = np.zeros((n, W.shape[1])); ct = np.bincount(inv, minlength=n)[:, None]; np.add.at(V, inv, W); V /= ct      # las costuras de UV comparten peso
    t = inv[tri]; E = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0); gr = np.bincount(E.ravel(), minlength=n)[:, None]
    for _ in range(3): A = np.zeros_like(V); np.add.at(A, E[:, 0], V[E[:, 1]]); np.add.at(A, E[:, 1], V[E[:, 0]]); V = .5 * V + .5 * A / np.maximum(gr, 1)
    return V[inv]

def cuatro(W): o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); return o.astype(np.uint8), w.astype(np.float32)

def procesar(ent, sal, o):
    j, b = leer_glb(ent); m = mallas_mundo(j, b)[0]; g = {'z+': 0, 'x+': -90, 'z-': 180, 'x-': 90}[o.get('frente', 'x+')] * np.pi / 180; c, s = np.cos(g), np.sin(g); R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    P = m['pos'] @ R.T; Nn = m['nor'] @ R.T; P[:, 1] -= P[:, 1].min(); P *= 1.8 / P[:, 1].max(); P[:, 0] -= (P[:, 0].min() + P[:, 0].max()) / 2; k = P[(P[:, 1] > .9) & (P[:, 1] < 1.2) & (np.abs(P[:, 0]) < .12)]; P[:, 2] -= (k[:, 2].min() + k[:, 2].max()) / 2
    if 'pelo' in o:      # aplasta el pelo para que entre en el casco: (y desde donde, semieje x, y, z, centro z)
        y0, a, h, l, zc = o['pelo']; q = P - [0, y0, zc]; e = (np.abs(q / [a, h, l]) ** 2.4).sum(1) ** (1 / 2.4); f = (P[:, 1] > y0) & (np.abs(P[:, 0]) < .2); P[f] -= (q * (1 - 1 / np.maximum(e, 1))[:, None] * ss(0, .03, q[:, 1])[:, None])[f]
    tri = m['idx'].reshape(-1, 3).astype(int); C = Cuerpo(P, Nn, m['uv'], tri, o); J = C.J; W = pesos(C)
    if o.get('armar'): o['armar'](C)
    tx = j['materials'][m['mat']]['pbrMetallicRoughness']['baseColorTexture']['index']; r = imagen_bytes(j, b, j['textures'][tx]['source']); raw = r[0] if isinstance(r, tuple) else r
    if 'color' in o: raw = recolor(raw, o['color'])
    if 'tapar' in o: raw = tapar(raw, P, m['uv'], tri, *o['tapar'])
    im = Image.open(io.BytesIO(raw)).convert('RGB')
    if raw[:2] != b'\xff\xd8': f = io.BytesIO(); im.save(f, 'JPEG', quality=90); raw = f.getvalue()
    tro, bv, ac = [], [], []; off = [0]; F = np.float32
    def mete(d, ct=None, tp=None, tgt=None, mm=False):
        by = d if isinstance(d, bytes) else d.tobytes(); v = {'buffer': 0, 'byteOffset': off[0], 'byteLength': len(by)}
        if tgt: v['target'] = tgt
        bv.append(v); pad = (4 - len(by) % 4) % 4; tro.append(by + b'\0' * pad); off[0] += len(by) + pad
        if ct is None: return len(bv) - 1
        e = {'bufferView': len(bv) - 1, 'componentType': ct, 'count': len(d), 'type': tp}
        if mm: e['min'] = d.min(0).tolist(); e['max'] = d.max(0).tolist()
        ac.append(e); return len(ac) - 1
    def prim(P, N, W, idx, mat, uv=None):
        si, sw = cuatro(W); at = {'POSITION': mete(P.astype(F), 5126, 'VEC3', 34962, True), 'NORMAL': mete(N.astype(F), 5126, 'VEC3', 34962), 'JOINTS_0': mete(si, 5121, 'VEC4', 34962), 'WEIGHTS_0': mete(sw, 5126, 'VEC4', 34962)}
        if uv is not None: at['TEXCOORD_0'] = mete(uv.astype(F), 5126, 'VEC2', 34962)
        return {'primitives': [{'attributes': at, 'indices': mete(idx.reshape(-1).astype(np.uint16), 5123, 'SCALAR', 34963), 'material': mat}]}
    mes = [prim(P, Nn, W, tri, 0, m['uv'])]
    if C.cintas:
        V, N, T, WW, k = [], [], [], [], 0
        for v, n, t, pe in C.cintas:
            if pe: w = np.zeros((len(v), len(HUESOS))); w[:, IX[pe]] = 1
            else: w = W[np.array([np.argmin(((P - q) ** 2).sum(1)) for q in v])]
            V.append(v); N.append(n); T.append(t + k); WW.append(w); k += len(v)
        mes.append(prim(np.concatenate(V), np.concatenate(N), np.concatenate(WW), np.concatenate(T), 1))
    inv = np.tile(np.eye(4, dtype=F), (len(HUESOS), 1, 1))
    for n, i in IX.items(): inv[i, 3, :3] = -J[n]
    ib = mete(inv, 5126, 'MAT4'); img = mete(raw); nod = [{'name': 'Armature', 'children': [1 + IX['Hips']]}]
    for n in HUESOS: nod.append({'name': 'mixamorig:' + n, 'translation': (J[n] - (J[PADRE[n]] if PADRE[n] else 0)).tolist(), 'children': [1 + IX[q] for q in HUESOS if PADRE[q] == n]})
    for pieza, hueso, pos, q, esc in C.nodos: nod[1 + IX[hueso]]['children'].append(len(nod)); nod.append({'name': 'eq_' + pieza, 'translation': (pos - J[hueso]).tolist(), 'rotation': q.tolist(), 'scale': [float(v) for v in esc]})
    raiz = [0]
    for i, n in enumerate(('cuerpo', 'correas')[:len(mes)]): raiz.append(len(nod)); nod.append({'name': n, 'mesh': i, 'skin': 0})
    for n in nod:
        if n.get('children') == []: del n['children']
    escribir_glb(sal, {'asset': {'version': '2.0', 'generator': 'rig_tpose.py'}, 'scene': 0, 'scenes': [{'nodes': raiz}], 'nodes': nod, 'meshes': mes,
        'skins': [{'joints': [1 + i for i in range(len(HUESOS))], 'inverseBindMatrices': ib, 'skeleton': 1 + IX['Hips']}],
        'materials': [{'name': 'soldado', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .92}}, {'name': 'correas', 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorFactor': [.10, .038, .018, 1], 'metallicFactor': 0, 'roughnessFactor': .8}}],
        'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'images': [{'bufferView': img, 'mimeType': 'image/jpeg'}], 'bufferViews': bv, 'accessors': ac}, tro)
    print(os.path.basename(sal), len(tri), 'tri +', sum(len(t[2]) for t in C.cintas), 'de correas,', len(HUESOS), 'huesos,', len(C.nodos), 'anclas,', os.path.getsize(sal) // 1024, 'kB'); return C
