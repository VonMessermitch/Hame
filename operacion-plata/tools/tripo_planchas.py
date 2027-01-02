#!/usr/bin/env python3
"""Tres planchas de Tripo de enero de 2027 -> modelos/tripo_rio.glb, tripo_zapadores.glb y tripo_rancho.glb, y copias en ../recursos/.
   1) MESHOPT=<carpeta de meshoptimizer> node tools/plancha_leer.cjs ../recursos/<carpeta>/plancha_original.glb DIR/<clave>   (clave: rio, zap, ran)
   2) MESHOPT=<...> python3 tools/tripo_planchas.py DIR
   Cada objeto vino suelto: se elige por su lugar en la plancha, se endereza, se apoya en y = 0, se lleva a metros y se simplifica. _l es la versión para lejos."""
import json, os, struct, subprocess, sys, tempfile, numpy as np
from io import BytesIO
from PIL import Image
from tripo_malla import *
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = sys.argv[1]; MO = os.environ['MESHOPT']; SOLO = sys.argv[2:]
def corta(p, n, u, f, tri):
    if len(f) <= tri: return p, n, u, f
    with tempfile.TemporaryDirectory() as t:
        for a, k, d in ((p, 'p', '<f4'), (n, 'n', '<f4'), (u, 'u', '<f4'), (f, 'f', '<u4')): np.asarray(a).astype(d).tofile(t + '/' + k)
        np.zeros(len(p), 'u1').tofile(t + '/b'); subprocess.run(['node', A + '/tools/tripo_corte.mjs', t, str(tri), MO], check=True, capture_output=True, text=True); g = np.fromfile(t + '/s', '<u4')
    v, g = np.unique(g, return_inverse=True); return p[v], n[v], u[v], g.reshape(-1, 3)
def glb(sal, L, im, nombre):
    B = bytearray(); V, AC, ME = [], [], []
    def mete(a, tipo=None, comp=5126, t=0, mm=0):
        d = a if isinstance(a, bytes) else a.tobytes(); V.append(dict(buffer=0, byteOffset=len(B), byteLength=len(d), **({'target': t} if t else {}))); B.extend(d + b'\0' * (-len(d) % 4))
        if tipo: AC.append(dict(bufferView=len(V) - 1, componentType=comp, count=len(a), type=tipo, **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})))
        return len(AC) - 1
    for k, p, n, u, f in L:
        ch = len(p) < 65536; ME.append(dict(name=k, primitives=[dict(attributes=dict(POSITION=mete(p.astype('<f4'), 'VEC3', t=34962, mm=1), NORMAL=mete(n.astype('<f4'), 'VEC3', t=34962), TEXCOORD_0=mete(u.astype('<f4'), 'VEC2', t=34962)), indices=mete(f.astype('<u2' if ch else '<u4').reshape(-1, 1), 'SCALAR', 5123 if ch else 5125, 34963), material=0)]))
    b = BytesIO(); Image.fromarray(im).save(b, 'JPEG', quality=93, subsampling=0); mete(b.getvalue())
    G = dict(asset=dict(version='2.0', generator='tools/tripo_planchas.py'), scene=0, scenes=[dict(nodes=list(range(len(ME))))], nodes=[dict(name=m['name'], mesh=i) for i, m in enumerate(ME)], meshes=ME, materials=[dict(name=nombre, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.9))], textures=[dict(source=0, sampler=0)], samplers=[dict(magFilter=9729, minFilter=9987)], images=[dict(mimeType='image/jpeg', bufferView=len(V) - 1)], buffers=[dict(byteLength=len(B))], bufferViews=V, accessors=AC)
    h = json.dumps(G, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(sal, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(B)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); print(os.path.basename(sal), round(len(B) / 1e6, 1), 'MB')
gira = lambda P, t: np.stack([P[..., 0] * np.cos(t) - P[..., 2] * np.sin(t), P[..., 1], P[..., 0] * np.sin(t) + P[..., 2] * np.cos(t)], -1)
def rumbo(P):
    """ángulo que deja la pieza derecha y con su lado largo en z"""
    a = np.radians(np.arange(0, 90, .5)); t = a[int(np.argmin([np.ptp(gira(P, q)[:, 0]) * np.ptp(gira(P, q)[:, 2]) for q in a]))]; W = gira(P, t); return t + (np.pi / 2 if np.ptp(W[:, 0]) > np.ptp(W[:, 2]) else 0)
def nivela(V, N):
    """la canoa vino con una punta levantada: se acuesta con el giro en x que la deja más baja"""
    g = lambda P, t: np.stack([P[..., 0], P[..., 1] * np.cos(t) - P[..., 2] * np.sin(t), P[..., 1] * np.sin(t) + P[..., 2] * np.cos(t)], -1); a = np.radians(np.arange(-30, 30, .25)); t = a[int(np.argmin([np.ptp(g(V, q)[:, 1]) for q in a]))]; return g(V, t), g(N, t)
# clave: carpeta en recursos, archivo, { pieza: (centro en la plancha x, y, z · 'largo' o 'alto' y metros · triángulos · triángulos de lejos · giro extra en grados) }
P = {
 'rio': ('rio_1939', 'tripo_rio', {
  'i_canoa': ((-.181, .259, .29), 'largo', 6.2, 9000, 1200, 0), 'i_carpa': ((-.159, .247, -.009), 'largo', 3.4, 14000, 1800, 0), 'i_hospital': ((-.115, .221, -.333), 'largo', 7.5, 16000, 2000, 0), 'i_lenia': ((-.051, -.001, .354), 'largo', 1.9, 14000, 1400, 0),
  'i_telegrafo': ((-.089, -.044, .023), 'largo', 1.4, 14000, 1400, 0), 'i_tripode': ((.13, -.006, -.159), 'alto', 1.6, 8000, 900, 0), 'i_red': ((.048, -.243, .392), 'largo', 2.3, 16000, 1800, 0), 'i_remos': ((.166, -.234, .157), 'alto', 1.5, 7000, 900, 0),
  'i_barril': ((.327, -.264, -.162), 'alto', .78, 4500, 600, 0), 'i_bidon_a': ((.232, -.266, -.029), 'alto', .47, 4000, 500, 0), 'i_bidon_b': ((.296, -.278, -.081), 'alto', .42, 4000, 500, 0)}),
 'zap': ('zapadores_1939', 'tripo_zapadores', {
  'z_pala': ((-.024, .289, .426), 'alto', 1.35, 4500, 500, 0), 'z_pico': ((-.101, .288, .036), 'alto', .95, 4500, 500, 0), 'z_hacha': ((-.2, .269, -.317), 'alto', 1.0, 9000, 900, 0), 'z_escalera': ((.009, -.075, .411), 'alto', 2.0, 7000, 700, 0), 'z_periscopio': ((-.102, -.075, .046), 'alto', .95, 5000, 600, 0),
  'z_carretel': ((-.162, -.07, -.323), 'alto', .85, 20000, 2200, 0), 'z_pasarela': ((.075, -.444, .361), 'largo', 2.2, 8000, 900, 0), 'z_cizalla': ((.291, -.314, -.115), 'alto', .75, 5000, 500, 0), 'z_balde': ((.115, -.331, -.411), 'alto', .36, 8000, 800, 0)}),
 'ran': ('rancho_tropa_1939', 'tripo_rancho', {
  'y_cocina': ((-.243, .056, .304), 'largo', 3.3, 24000, 2600, 0), 'y_mesa': ((-.318, -.008, .046), 'largo', 2.2, 6000, 600, 0), 'y_banco_a': ((-.315, -.03, .133), 'largo', 1.97, 3500, 400, 0), 'y_banco_b': ((-.322, -.027, -.042), 'largo', 1.95, 3500, 400, 0), 'y_tanque': ((-.104, .065, -.132), 'alto', 1.55, 11000, 1200, 0),
  'y_parrilla': ((-.159, -.012, -.399), 'largo', 1.0, 18000, 2000, 0), 'y_galleta': ((.26, -.108, .425), 'alto', .72, 11000, 1200, 0), 'y_vajilla': ((.267, -.127, .227), 'alto', .5, 10000, 1100, 0), 'y_damajuana': ((.402, -.083, .088), 'alto', .58, 11000, 1100, 0), 'y_lenia': ((.399, -.139, -.107), 'largo', .75, 9000, 900, 0)})}
SAL = {}
for c, (carpeta, arch, PZ) in P.items():
    if SOLO and c not in SOLO: continue
    L = lee(D + '/' + c); ce = np.array([(p[0].min(0) + p[0].max(0)) / 2 for p in L]); G = {k: [] for k in PZ}
    for i, p in enumerate(L): G[min(PZ, key=lambda k: np.linalg.norm(ce[i] - PZ[k][0]))].append(p)
    S = []
    for k, (_, modo, m, tri, tl, ex) in PZ.items():
        o = np.cumsum([0] + [len(p[0]) for p in G[k]]); V = np.concatenate([p[0] for p in G[k]]); F = np.concatenate([p[1] + o[i] for i, p in enumerate(G[k])]); U = np.concatenate([p[2] for p in G[k]]); N = np.concatenate([p[3] for p in G[k]])
        t = rumbo(V) + np.radians(ex); V = gira(V, t); N = gira(N, t)
        if k == 'i_canoa': V, N = nivela(V, N)
        V = V * (m / (np.ptp(V[:, 1]) if modo == 'alto' else max(np.ptp(V[:, 0]), np.ptp(V[:, 2])))); lo, hi = V.min(0), V.max(0); V -= [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]
        q = vertices(V, F, U, N); a, b = corta(*q, tri), corta(*q, tl); S += [(k, *a), (k + '_l', *b)]; print(f'| `{k}` | {len(a[3])} | {len(b[3])} | ' + ' × '.join(f'{x:.2f}' for x in np.ptp(V, axis=0)) + ' |', len(G[k]))
    im = np.asarray(Image.open(D + '/' + c + '/tex.png').convert('RGB')); glb(f'{A}/modelos/{arch}.glb', S, im, carpeta); SAL[arch] = [s[0] for s in S]
p = A + '/assets/tripo.json'; t = {k: v for k, v in json.load(open(p)).items() if v['f'] not in SAL}
for f, L in SAL.items():
    for i, k in enumerate(L): t[k] = dict(f=f, m=[i], e=[[1, 0, 0], [0, 1, 0], [0, 0, 1]], s=1, b=[0, 0, 0])
json.dump(t, open(p, 'w'), separators=(',', ':'))
