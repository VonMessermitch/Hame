# -*- coding: utf-8 -*-
"""Parte un GLB con varios objetos sueltos (una sola malla) en piezas con nombre, a escala real y centradas.
Uso: python3 partir_equipo.py entrada.glb salida.glb [nombre:alto_m[:giro] ...]   (giro en grados sobre Y, o «plano»: la cara chata queda mirando a +z)
Las piezas se ordenan de izquierda a derecha, primero la fila de atrás; sin nombres solo las lista.
Entrada con frente +x (Tripo); salida con frente +z. Comparten una textura y un material."""
import sys, os, io
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'armas'))
from glb_lib import leer_glb, mallas_mundo, imagen_bytes, escribir_glb
from PIL import Image

j, b = leer_glb(sys.argv[1]); m = mallas_mundo(j, b)[0]; g = lambda v: np.stack([-v[:, 2], v[:, 1], v[:, 0]], 1); P, N = g(m['pos']), g(m['nor']); T = m['idx'].reshape(-1, 3).astype(int)
_, inv = np.unique(np.round(P, 4), axis=0, return_inverse=True); inv = inv.reshape(-1); par = np.arange(inv.max() + 1)
def f(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for t in inv[T]:
    for k in t[1:]: par[f(k)] = f(t[0])
c = np.array([f(i) for i in inv]); ps = []
for k in np.unique(c):
    t = T[c[T[:, 0]] == k]
    if len(t) > 40: q = P[c == k]; ps.append((q.max(0)[1] > P[:, 1].max() * .6, q.mean(0)[0], t, q))
ps.sort(key=lambda p: (not p[0], p[1]))
for i, p in enumerate(ps): print(i, 'atrás' if p[0] else 'adelante', len(p[2]), 'tri', np.ptp(p[3], 0).round(3))
noms = [a.split(':') for a in sys.argv[3:]] or [('p%d' % i, '.3') for i in range(len(ps))]; assert len(noms) == len(ps), 'faltan nombres'
tx = j['materials'][m['mat']]['pbrMetallicRoughness']['baseColorTexture']['index']; r = imagen_bytes(j, b, j['textures'][tx]['source']); raw = r[0] if isinstance(r, tuple) else r
im = Image.open(io.BytesIO(raw)).convert('RGB'); fo = io.BytesIO(); im.save(fo, 'JPEG', quality=88); raw = fo.getvalue()
tro, bv, ac, nod, mes, off = [], [], [], [], [], [0]
def mete(d, ct=None, tp=None, mm=False):
    by = d if isinstance(d, bytes) else d.tobytes(); bv.append({'buffer': 0, 'byteOffset': off[0], 'byteLength': len(by)}); pad = -len(by) % 4; tro.append(by + b'\0' * pad); off[0] += len(by) + pad
    if ct is None: return len(bv) - 1
    e = {'bufferView': len(bv) - 1, 'componentType': ct, 'count': len(d), 'type': tp}
    if mm: e['min'] = d.min(0).tolist(); e['max'] = d.max(0).tolist()
    ac.append(e); return len(ac) - 1
F = np.float32
for (n, alto, *gi), p in zip(noms, ps):
    u, ix = np.unique(p[2], return_inverse=True); q = P[u]; nn = N[u]
    if gi:
        if gi[0] == 'plano': w = np.linalg.eigh(np.cov((q - q.mean(0))[:, [0, 2]].T))[1][:, 0]; w = w * np.sign(w[1]); a = -np.arctan2(w[0], w[1])
        else: a = np.radians(float(gi[0]))
        G = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); q, nn = q @ G.T, nn @ G.T
    q = (q - (q.min(0) + q.max(0)) / 2) * float(alto) / np.ptp(q[:, 1])
    mes.append({'name': n, 'primitives': [{'attributes': {'POSITION': mete(q.astype(F), 5126, 'VEC3', True), 'NORMAL': mete(nn.astype(F), 5126, 'VEC3'), 'TEXCOORD_0': mete(m['uv'][u].astype(F), 5126, 'VEC2')}, 'indices': mete(ix.reshape(-1).astype(np.uint16), 5123, 'SCALAR'), 'material': 0}]}); nod.append({'name': n, 'mesh': len(mes) - 1})
img = mete(raw)
escribir_glb(sys.argv[2], {'asset': {'version': '2.0', 'generator': 'partir_equipo.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nod)))}], 'nodes': nod, 'meshes': mes, 'materials': [{'name': 'equipo', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': .85}}],
    'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}], 'images': [{'bufferView': img, 'mimeType': 'image/jpeg'}], 'bufferViews': bv, 'accessors': ac}, tro)
