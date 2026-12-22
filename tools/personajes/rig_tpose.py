# -*- coding: utf-8 -*-
"""RIG_TPOSE · pone esqueleto y pesos a un personaje GLB de una sola malla en pose T (por ejemplo, exportado de Tripo).

Uso:  python3 rig_tpose.py entrada.glb salida.glb [--frente x+|x-|z+|z-] [--capote] [--color h0,h1,h,s,v]
  entrada: GLB sin comprimir (si trae EXT_meshopt_compression, pasarlo antes por «gltf-transform dequantize»).
  --capote: faldones largos; siguen sobre todo al muslo y no a la canilla.
  --color:  recolorea los tonos entre h0 y h1 (grados): tono h, saturación y brillo multiplicados por s y v.
Sale con frente +z, 1,80 m de alto, pies en y=0 y nombres de Mixamo (los reconoce PRAGA_MODELOS.adaptar), con índice,
resto de los dedos y pulgar en dos falanges. Solo numpy y PIL."""
import sys, os, io, json, argparse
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

def articulaciones(P):
    J = {}; ax = np.abs(P[:, 0]); punta = ax.max()
    for s, L in ((-1, 'Right'), (1, 'Left')):
        q = P[P[:, 0] * s > 0]; x = q[:, 0] * s; br = q[q[:, 1] > 1.18]; bx = br[:, 0] * s   # br: solo el brazo (sin cartucheras)
        def corte(c, w=.018):
            k = br[np.abs(bx - c) < w]; return k if len(k) > 5 else br[np.abs(bx - c) < .04]
        tip = x.max(); cs = np.arange(tip - .235, tip - .15, .008)      # muñeca: el corte más angosto antes de la mano
        area = [np.ptp(corte(c)[:, 1]) * np.ptp(corte(c)[:, 2]) for c in cs]; mu = cs[int(np.argmin(area))]
        cen = lambda c: (corte(c)[:, 1:].min(0) + corte(c)[:, 1:].max(0)) / 2
        ho = .17; cod = ho + (mu - ho) * .52
        for n, c in (('Arm', ho), ('ForeArm', cod), ('Hand', mu)):
            yz = cen(max(c, .27)) if n == 'Arm' else cen(c); J[L + n] = np.array([c * s, yz[0], yz[1]])
        J[L + 'Shoulder'] = np.array([.05 * s, J[L + 'Arm'][1] + .01, J[L + 'Arm'][2]]); J[L + 'Arm'][1] = corte(.2)[:, 1].max() - .06   # pivote cerca de la punta del hombro: si queda bajo, la manga se infla al bajar el brazo
        mano = q[x > mu]; my, mz = np.median(mano[:, 1]), J[L + 'Hand'][2]; largo = tip - mu
        dd = q[x > mu + largo * .62]; zc = (dd[:, 2].min() + dd[:, 2].max()) / 2; zi = dd[:, 2].max() - .012; yd = np.median(dd[:, 1])
        for n, z in (('Index', zi), ('Middle', zc - .008)):
            J[L + 'Hand' + n + '1'] = np.array([(mu + largo * .50) * s, yd + .006, z]); J[L + 'Hand' + n + '2'] = np.array([(mu + largo * .74) * s, yd + .003, z])
        th = q[(x > mu + .01) & (x < mu + largo * .75)]; k = th[np.argmax(th[:, 2])]                                     # pulgar: lo que más sale hacia adelante
        b = np.array([(mu + largo * .16) * s, my, mz + .018]); J[L + 'HandThumb1'] = b; J[L + 'HandThumb2'] = b + (k - b) * .55; J[L + '_pulgar'] = k; J[L + '_punta'] = tip
        for n, y in (('UpLeg', .93), ('Leg', .5), ('Foot', .1)):
            k = q[(np.abs(q[:, 1] - min(y, .72)) < .03) & (x < .3)]; c = (k.min(0) + k.max(0)) / 2; J[L + n] = np.array([(.095 * s if n == 'UpLeg' else c[0]), y, c[2] if n != 'UpLeg' else 0])
        pie = q[(q[:, 1] < .06)]; J[L + 'Foot'][2] = pie[:, 2].min() + .075; J[L + 'ToeBase'] = np.array([J[L + 'Foot'][0], .03, pie[:, 2].max() - .08])
    tz = lambda y: float(np.mean([*(lambda k: (k[:, 2].min(), k[:, 2].max()))(P[(np.abs(P[:, 1] - y) < .03) & (ax < .12)])]))
    for n, y in (('Hips', .97), ('Spine', 1.07), ('Spine1', 1.18), ('Spine2', 1.3), ('Neck', 1.5), ('Head', 1.57)): J[n] = np.array([0, y, tz(y) * (.6 if y < 1.45 else .9)])
    return J

PADRE = {'Hips': None, 'Spine': 'Hips', 'Spine1': 'Spine', 'Spine2': 'Spine1', 'Neck': 'Spine2', 'Head': 'Neck'}
for L in ('Left', 'Right'):
    PADRE.update({L + 'Shoulder': 'Spine2', L + 'Arm': L + 'Shoulder', L + 'ForeArm': L + 'Arm', L + 'Hand': L + 'ForeArm', L + 'UpLeg': 'Hips', L + 'Leg': L + 'UpLeg', L + 'Foot': L + 'Leg', L + 'ToeBase': L + 'Foot'})
    for d in ('Index', 'Middle', 'Thumb'): PADRE[L + 'Hand' + d + '1'] = L + 'Hand'; PADRE[L + 'Hand' + d + '2'] = L + 'Hand' + d + '1'
HUESOS = list(PADRE); IX = {n: i for i, n in enumerate(HUESOS)}

def pesos(P, J, tri, capote):
    N = len(P); W = np.zeros((N, len(HUESOS))); x, y, z = P.T; ax = np.abs(x); lado = ('Left', 'Right')
    axila = 1.17; brazo = ss(.115, .215, ax) * ss(axila, axila + .1, y + np.clip(ax - .2, 0, 1) * 2) * (1 - ss(1.5, 1.56, y) * (ax < .16))
    pierna = 1 - ss(.80, .99, y); tronco = 1 - brazo
    # tronco
    cad = 1 - ss(.98, 1.09, y); e1 = 1 - ss(1.08, 1.2, y); e2 = 1 - ss(1.19, 1.33, y); cu = ss(1.47, 1.53, y); ca = ss(1.52, 1.585, y)
    hombro = ss(.04, .16, ax) * ss(1.3, 1.42, y) * (1 - cu) * .55
    capas = {'Hips': cad, 'Spine': (1 - cad) * e1, 'Spine1': (1 - e1) * e2, 'Spine2': (1 - e2) * (1 - cu) * (1 - hombro), 'Neck': cu * (1 - ca), 'Head': ca}
    for n, w in capas.items(): W[:, IX[n]] += w * tronco * (1 - pierna)
    W[:, IX['Hips']] += 0
    for L, s in (('Left', 1), ('Right', -1)):
        W[:, IX[L + 'Shoulder']] += (1 - e2) * (1 - cu) * hombro * tronco * (1 - pierna) * (x * s > 0)
        sx = x * s; b = brazo * (sx > 0); co, mu = abs(J[L + 'ForeArm'][0]), abs(J[L + 'Hand'][0]); f = ss(co - .05, co + .05, sx); h = ss(mu - .03, mu + .025, sx)
        W[:, IX[L + 'Arm']] += b * (1 - f); W[:, IX[L + 'ForeArm']] += b * f * (1 - h); hw = b * h
        # dedos
        t1, t2, tp = J[L + 'HandThumb1'], J[L + 'HandThumb2'], J[L + '_pulgar']; d = tp - t1; u = np.clip(((P - t1) @ d) / (d @ d), 0, 1.1); dist = np.linalg.norm(P - t1 - u[:, None] * d, axis=1)
        i1, i2 = J[L + 'HandIndex1'], J[L + 'HandIndex2']; pul = (1 - ss(.016, .026, dist)) * ss(.12, .35, u) * (z > J[L + 'Hand'][2] + .012) * (1 - ss(i1[0] * s + .03, i1[0] * s + .05, sx) * (z < tp[2] - .01))
        ded = ss(abs(i1[0]) - .012, abs(i1[0]) + .012, sx) * (1 - pul); d2 = ss(abs(i2[0]) - .01, abs(i2[0]) + .01, sx); ind = ss(-.002, .006, z - (i1[2] - .012))
        p2 = ss(.45, .65, u); W[:, IX[L + 'HandThumb1']] += hw * pul * (1 - p2); W[:, IX[L + 'HandThumb2']] += hw * pul * p2
        for n, g in (('Index', ind), ('Middle', 1 - ind)): W[:, IX[L + 'Hand' + n + '1']] += hw * ded * g * (1 - d2); W[:, IX[L + 'Hand' + n + '2']] += hw * ded * g * d2
        W[:, IX[L + 'Hand']] += hw * (1 - pul) * (1 - ded / np.maximum(1 - pul, 1e-6))
        # piernas (la entrepierna reparte entre los dos muslos)
        an = .10 if capote else .035; lt = ss(-an, an, sx) * tronco; r = 1 - ss(.45, .56, y); t = 1 - ss(.075, .14, y); pu = ss(J[L + 'ToeBase'][2] - .025, J[L + 'ToeBase'][2] + .025, z) * t
        if capote:   # tela: lejos del eje de la pierna
            c = J[L + 'Leg']; tela = ss(.085, .115, np.hypot(x - c[0], z - c[2])) * ss(.30, .36, y); r = r * (1 - tela * .8)
        W[:, IX[L + 'UpLeg']] += pierna * lt * (1 - r); W[:, IX[L + 'Leg']] += pierna * lt * r * (1 - t); W[:, IX[L + 'Foot']] += pierna * lt * r * t * (1 - pu); W[:, IX[L + 'ToeBase']] += pierna * lt * r * t * pu
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    # suavizado sobre la malla soldada (las costuras de UV comparten peso)
    _, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.reshape(-1); n = inv.max() + 1; V = np.zeros((n, W.shape[1])); ct = np.bincount(inv, minlength=n)[:, None]; np.add.at(V, inv, W); V /= ct
    t = inv[tri]; E = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0); gr = np.bincount(E.ravel(), minlength=n)[:, None]
    for _ in range(3): A = np.zeros_like(V); np.add.at(A, E[:, 0], V[E[:, 1]]); np.add.at(A, E[:, 1], V[E[:, 0]]); V = .5 * V + .5 * A / np.maximum(gr, 1)
    W = V[inv]; o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); return o.astype(np.uint8), w.astype(np.float32)

def main():
    a = argparse.ArgumentParser(); a.add_argument('ent'); a.add_argument('sal'); a.add_argument('--frente', default='x+'); a.add_argument('--capote', action='store_true'); a.add_argument('--color'); a.add_argument('--tapar', help='x0,x1: borra parches amarillos de la manga'); a.add_argument('--tex', type=int, default=2048); o = a.parse_args()
    j, b = leer_glb(o.ent); m = mallas_mundo(j, b)[0]; g = {'z+': 0, 'x+': -90, 'z-': 180, 'x-': 90}[o.frente] * np.pi / 180; c, s = np.cos(g), np.sin(g); R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    P = m['pos'] @ R.T; Nn = m['nor'] @ R.T; P[:, 1] -= P[:, 1].min(); P *= 1.8 / P[:, 1].max(); P[:, 0] -= (P[:, 0].min() + P[:, 0].max()) / 2; k = P[(P[:, 1] > .9) & (P[:, 1] < 1.2) & (np.abs(P[:, 0]) < .12)]; P[:, 2] -= (k[:, 2].min() + k[:, 2].max()) / 2
    tri = m['idx'].reshape(-1, 3); J = articulaciones(P); si, sw = pesos(P, J, tri, o.capote)
    tx = j['materials'][m['mat']]['pbrMetallicRoughness']['baseColorTexture']['index']; r = imagen_bytes(j, b, j['textures'][tx]['source']); raw = r[0] if isinstance(r, tuple) else r
    if o.color: raw = recolor(raw, [float(v) for v in o.color.split(',')])
    if o.tapar: raw = tapar(raw, P, m['uv'], tri, *[float(v) for v in o.tapar.split(',')])
    im = Image.open(io.BytesIO(raw)).convert('RGB')
    if im.size[0] > o.tex: im = im.resize((o.tex, o.tex), Image.LANCZOS); f = io.BytesIO(); im.save(f, 'JPEG', quality=88); raw = f.getvalue()
    tro, bv, ac = [], [], []; off = [0]
    def mete(d, ct=None, tp=None, tgt=None, mm=False):
        by = d if isinstance(d, bytes) else d.tobytes(); v = {'buffer': 0, 'byteOffset': off[0], 'byteLength': len(by)}
        if tgt: v['target'] = tgt
        bv.append(v); pad = (4 - len(by) % 4) % 4; tro.append(by + b'\0' * pad); off[0] += len(by) + pad
        if ct is None: return len(bv) - 1
        e = {'bufferView': len(bv) - 1, 'componentType': ct, 'count': len(d), 'type': tp}
        if mm: e['min'] = d.min(0).tolist(); e['max'] = d.max(0).tolist()
        ac.append(e); return len(ac) - 1
    F = np.float32; at = {'POSITION': mete(P.astype(F), 5126, 'VEC3', 34962, True), 'NORMAL': mete(Nn.astype(F), 5126, 'VEC3', 34962), 'TEXCOORD_0': mete(m['uv'].astype(F), 5126, 'VEC2', 34962), 'JOINTS_0': mete(si, 5121, 'VEC4', 34962), 'WEIGHTS_0': mete(sw, 5126, 'VEC4', 34962)}
    ii = mete(m['idx'].astype(np.uint16), 5123, 'SCALAR', 34963); inv = np.tile(np.eye(4, dtype=F), (len(HUESOS), 1, 1))
    for n, i in IX.items(): inv[i, 3, :3] = -J[n]
    ib = mete(inv, 5126, 'MAT4'); img = mete(raw); nod = [{'name': 'Armature', 'children': [1 + IX['Hips']]}]
    for n in HUESOS:
        e = {'name': 'mixamorig:' + n, 'translation': (J[n] - (J[PADRE[n]] if PADRE[n] else 0)).tolist()}; h = [1 + IX[q] for q in HUESOS if PADRE[q] == n]
        if h: e['children'] = h
        nod.append(e)
    nod.append({'name': 'cuerpo', 'mesh': 0, 'skin': 0})
    escribir_glb(o.sal, {'asset': {'version': '2.0', 'generator': 'rig_tpose.py'}, 'scene': 0, 'scenes': [{'nodes': [0, len(nod) - 1]}], 'nodes': nod, 'meshes': [{'primitives': [{'attributes': at, 'indices': ii, 'material': 0}]}],
        'skins': [{'joints': [1 + i for i in range(len(HUESOS))], 'inverseBindMatrices': ib, 'skeleton': 1 + IX['Hips']}], 'materials': [{'name': 'soldado', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .92}}],
        'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'images': [{'bufferView': img, 'mimeType': 'image/jpeg' if raw[:2] == b'\xff\xd8' else 'image/png'}], 'bufferViews': bv, 'accessors': ac}, tro)
    print(o.sal, len(P), 'vértices', len(tri), 'triángulos', os.path.getsize(o.sal) // 1024, 'kB')
    for n in ('Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'LeftHandThumb1', 'LeftHandIndex1', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase'): print(' ', n, J[n].round(3))

if __name__ == '__main__': main()
