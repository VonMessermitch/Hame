#!/usr/bin/env python3
"""Dos planchas de Tripo -> modelos/tripo_campamento.glb (pava, fogata, fuego, tienda, saco de dormir) y modelos/tripo_campo.glb (paisano, arriero, mujer, canoero).
   1) MESHOPT=<carpeta de meshoptimizer> node tools/plancha_leer.cjs ../recursos/campamento_1938/plancha_original.glb DIR1   (y ../recursos/campo_1939/... DIR2)
   2) MESHOPT=<...> python3 tools/tripo_campo.py DIR1 DIR2
   Separa las piezas, las apoya en y = 0 mirando a +z, les da su medida en metros, corta a las dos personas que vinieron pegadas por donde menos se tocan, baja el rojo de la piel,
   saca los cortes livianos (_l) y anota todo en assets/tripo.json."""
import json, os, struct, subprocess, sys, tempfile, numpy as np
from io import BytesIO
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import maximum_flow, breadth_first_order
from tripo_malla import *
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D1, D2 = sys.argv[1:3]; MO = os.environ['MESHOPT']
def corta(p, n, u, f, tri):
    if len(f) <= tri: return p, n, u, f
    with tempfile.TemporaryDirectory() as t:
        for a, k, d in ((p, 'p', '<f4'), (n, 'n', '<f4'), (u, 'u', '<f4'), (f, 'f', '<u4')): np.asarray(a).astype(d).tofile(t + '/' + k)
        np.zeros(len(p), 'u1').tofile(t + '/b'); print('   ', subprocess.run(['node', A + '/tools/tripo_corte.mjs', t, str(tri), MO], check=True, capture_output=True, text=True).stdout.strip()); g = np.fromfile(t + '/s', '<u4')
    v, g = np.unique(g, return_inverse=True); return p[v], n[v], u[v], g.reshape(-1, 3)
def glb(sal, L, im, nombre):
    B = bytearray(); V, AC, ME = [], [], []
    def mete(a, tipo=None, comp=5126, t=0, mm=0):
        d = a if isinstance(a, bytes) else a.tobytes(); V.append(dict(buffer=0, byteOffset=len(B), byteLength=len(d), **({'target': t} if t else {}))); B.extend(d + b'\0' * (-len(d) % 4))
        if tipo: AC.append(dict(bufferView=len(V) - 1, componentType=comp, count=len(a), type=tipo, **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})))
        return len(AC) - 1
    for k, p, n, u, f in L: ch = len(p) < 65536; ME.append(dict(name=k, primitives=[dict(attributes=dict(POSITION=mete(p.astype('<f4'), 'VEC3', t=34962, mm=1), NORMAL=mete(n.astype('<f4'), 'VEC3', t=34962), TEXCOORD_0=mete(u.astype('<f4'), 'VEC2', t=34962)), indices=mete(f.astype('<u2' if ch else '<u4').ravel(), 'SCALAR', 5123 if ch else 5125, 34963), material=0)]))
    b = BytesIO(); Image.fromarray(im).save(b, 'JPEG', quality=93, subsampling=0); mete(b.getvalue()); G = dict(asset=dict(version='2.0', generator='tools/tripo_campo.py'), scene=0, scenes=[dict(nodes=list(range(len(ME))))], nodes=[dict(name=m['name'], mesh=i) for i, m in enumerate(ME)], meshes=ME, materials=[dict(name=nombre, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.92))], textures=[dict(source=0, sampler=0)], samplers=[dict(magFilter=9729, minFilter=9987)], images=[dict(mimeType='image/jpeg', bufferView=len(V) - 1)], buffers=[dict(byteLength=len(B))], bufferViews=V, accessors=AC)
    h = json.dumps(G, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(sal, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(B)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); print(os.path.basename(sal), round(len(B) / 1e6, 1), 'MB')
def rumbo(P):
    """ángulo del rectángulo más chico que encierra la planta"""
    a = np.radians(np.arange(0, 90, .5)); q = [np.ptp(P[:, 0] * np.cos(t) - P[:, 2] * np.sin(t)) * np.ptp(P[:, 0] * np.sin(t) + P[:, 2] * np.cos(t)) for t in a]; return a[int(np.argmin(q))]
gira = lambda P, t: np.stack([P[:, 0] * np.cos(t) - P[:, 2] * np.sin(t), P[:, 1], P[:, 0] * np.sin(t) + P[:, 2] * np.cos(t)], 1)
SAL = {}; LUZ = {'t_tienda': [.64, .66, .69], 't_saco': [.64, .66, .69]}   # la lona vino muy clara para el sol del juego
# ---- campamento: lugar en la plancha (x, z) · medida: 'alto', 'ancho' o las tres · triángulos · giro extra
PZ = {'t_pava': ((.187, .277), ('alto', .27), 9000, 0), 't_fogata': ((.05, -.04), ('ancho', .95), 22000, 0), 't_fuego': ((-.06, -.36), ('alto', .62), 9000, 0), 't_tienda': ((.1, .26), (1.95, 1.3, 2.15), 24000, np.pi / 2), 't_saco': ((-.11, -.22), (.74, .27, 1.86), 18000, 0)}
L0 = lee(D1); G = {k: [] for k in PZ}; grandes = [p for p in L0 if len(p[1]) > 9000]
ce = lambda p: (p[0].min(0) + p[0].max(0)) / 2
for p in L0:
    c = ce(p); arriba = p[0][:, 1].min() > .05; cand = [k for k in PZ if (k in ('t_pava', 't_fogata', 't_fuego')) == arriba]; G[min(cand, key=lambda k: np.hypot(c[0] - PZ[k][0][0], c[2] - PZ[k][0][1]))].append(p)
S = []
for k, (_, me, tri, ex) in PZ.items():
    o = np.cumsum([0] + [len(p[0]) for p in G[k]]); V = np.concatenate([p[0] for p in G[k]]); F = np.concatenate([p[1] + o[i] for i, p in enumerate(G[k])]); U = np.concatenate([p[2] for p in G[k]]); N = np.concatenate([p[3] for p in G[k]])
    t = rumbo(V) if k in ('t_tienda', 't_saco') else 0; W = gira(V, t)
    if k == 't_saco' and np.ptp(W[:, 0]) > np.ptp(W[:, 2]): t += np.pi / 2; W = gira(V, t)
    t += ex; W = gira(V, t); N = gira(N.reshape(-1, 3), t).reshape(-1, 3, 3); d = np.ptp(W, axis=0); e = np.full(3, me[1] / (d[1] if me[0] == 'alto' else max(d[0], d[2]))) if isinstance(me[0], str) else np.array(me) / d
    W = W * e; N = unit(N / e); W -= [(W[:, 0].min() + W[:, 0].max()) / 2, W[:, 1].min(), (W[:, 2].min() + W[:, 2].max()) / 2]; p, n, u, f = vertices(W, F, U, N); print(k, len(G[k]), 'trozos', len(f), 'triángulos', np.ptp(W, axis=0).round(2)); S.append((k, *corta(p, n, u, f, tri)))
    if k == 't_fuego':   # la llama sola, sin las astillas de abajo, para ponerla entre los leños de la fogata
        _, p, n, u, f = S[-1]; g = f[p[f][:, :, 1].min(1) > .15]; v, g = np.unique(g, return_inverse=True); q = p[v] - [0, .15, 0]; S.append(('t_llama', q, n[v], u[v], g.reshape(-1, 3))); print('t_llama', len(g) // 3)
SAL['tripo_campamento'] = [s[0] for s in S]; glb(A + '/modelos/tripo_campamento.glb', S, np.asarray(Image.open(D1 + '/tex.png').convert('RGB')), 'campamento')
# ---- gente
T = np.asarray(Image.open(D2 + '/tex.png').convert('RGB')).astype('f4') / 255
r, g, b = T[..., 0], T[..., 1], T[..., 2]; m = ss(1.32, 1.62, r / np.maximum(g, .02)) * ss(.10, .2, r - b); l = T @ np.array([.3, .59, .11], 'f4'); T = np.clip(T + m[..., None] * ((l[..., None] + (T - l[..., None]) * .62) * np.array([1.12, 1.12, 1.1], 'f4') - T), 0, 1)   # piel: menos rojo y un poco más de luz
def separa(V, F, U, N, za, zb):
    """corte mínimo entre lo que está a z > za y lo que está a z < zb"""
    e = np.unique(np.sort(np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2), 1), axis=0); n = len(V); w = np.maximum(1, np.linalg.norm(V[e[:, 0]] - V[e[:, 1]], axis=1) * 4000).astype('i4'); a, b = np.where(V[:, 2] > za)[0], np.where(V[:, 2] < zb)[0]; X = 10 ** 6
    i = np.r_[e[:, 0], e[:, 1], np.full(len(a), n), b]; j = np.r_[e[:, 1], e[:, 0], a, np.full(len(b), n + 1)]; c = np.r_[w, w, np.full(len(a) + len(b), X)].astype('i4'); C = coo_matrix((c, (i, j)), (n + 2, n + 2)).tocsr(); fl = maximum_flow(C, n, n + 1); R = C - fl.flow; R.data[R.data < 0] = 0; R.eliminate_zeros(); la = np.zeros(n + 2, bool); la[breadth_first_order(R, n)[0]] = 1; la = la[:n]; print('corte', fl.flow_value, 'puntos', la.sum(), (~la).sum())
    At = np.concatenate([U, N], 2); R = []
    for s in (~la, la): v, f, at, _ = quita(V, F, At, s); q, f = np.unique(f, return_inverse=True); R.append((v[q], f.reshape(-1, 3), at[..., :2], at[..., 2:]))
    return R
L0 = sorted(lee(D2), key=lambda p: -len(p[1])); L = separa(*L0[0], .27, .12) + L0[1:]
QUIEN = {'cm_paisano': (.34, 1.85, .642), 'cm_arriero': (.03, 1.78, .632), 'cm_mujer': (-.2, 1.6, .603, -.38), 'cm_canoero': (-.39, 1.79, .634, -.6)}   # z en la plancha · alto con sombrero · altura del mentón en la plancha · giro para que el cuerpo mire al frente
S = []; CU = {}
for k, (z, al, me, *ya) in QUIEN.items():
    V, F, U, N = min(L, key=lambda p: abs(ce(p)[2] - z)); s = al / np.ptp(V[:, 1]); R = lambda q: np.stack([-q[..., 2], q[..., 1], q[..., 0]], -1); V = R(V) * s; N = unit(R(N)); t = ya[0] if ya else 0; V = gira(V, t); N = gira(N.reshape(-1, 3), t).reshape(-1, 3, 3); V[:, 1] -= V[:, 1].min(); pie = V[V[:, 1] < .1]; V -= [(pie[:, 0].min() + pie[:, 0].max()) / 2, 0, (pie[:, 2].min() + pie[:, 2].max()) / 2]
    y = me * s - .02; an = V[np.abs(V[:, 1] - y) < .02]; x0 = np.median(V[V[:, 1] > y + .1][:, 0]); an = an[np.abs(an[:, 0] - x0) < .1]; CU[k] = [round(float(q), 3) for q in (y, np.percentile(an[:, 2], [2, 98]).mean(), al - y, x0)]
    p, n, u, f = vertices(V, F, U, N); print(k, len(f), np.ptp(V, axis=0).round(2), CU[k]); S.append((k, *corta(p, n, u, f, 36000))); S.append((k + '_l', *corta(p, n, u, f, 5000)))
SAL['tripo_campo'] = [s[0] for s in S]; glb(A + '/modelos/tripo_campo.glb', S, np.uint8(T * 255 + .5), 'campo')
p = A + '/assets/tripo.json'; t = {k: v for k, v in json.load(open(p)).items() if v['f'] not in SAL}
for f, L in SAL.items():
    for i, k in enumerate(L): t[('h_' if k[:3] == 'cm_' else '') + k] = dict(f=f, m=[i], e=[[1, 0, 0], [0, 1, 0], [0, 0, 1]], s=1, b=[0, 0, 0], **({'luz': LUZ[k]} if k in LUZ else {}), **({'cu': CU[k.replace('_l', '')]} if k[:3] == 'cm_' else {}))
json.dump(t, open(p, 'w'), separators=(',', ':'))
