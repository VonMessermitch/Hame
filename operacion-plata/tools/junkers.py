#!/usr/bin/env python3
"""Junkers Ju 52 y paracaídas de la misión de Colonia, a partir de los GLB de Sketchfab.
   python3 -I tools/junkers.py ENTRADA_avion.glb SALIDA_avion.glb ENTRADA_paracaidas.glb SALIDA_paracaidas.glb
   Avión: «Junkers Ju 52 / CASA 352L» de mgg8 (CC0). Se quitan las cruces, las letras, el escudo y las palas (en vuelo va un disco), y el camuflaje alemán pasa a chapa desnuda con el timón celeste y blanco.
   La malla y las chapas quedan como las hizo su autor. Paracaídas: «Army Parachute» de amaraklov (CC BY 4.0): solo cambia el color, de verde a tela cruda."""
import io, json, os, struct, sys, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from leer_glb import glb
def abre(f): b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]
def cierra(f, j, B): j['buffers'] = [{'byteLength': len(B)}]; q = json.dumps(j, separators=(',', ':')).encode(); q += b' ' * (-len(q) % 4); B += b'\0' * (-len(B) % 4); open(f, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(q) + len(B)) + struct.pack('<II', len(q), 0x4E4F534A) + q + struct.pack('<II', len(B), 0x4E4942) + B)
def png(im): s = io.BytesIO(); im.save(s, 'PNG', optimize=True); return s.getvalue()
j, B = abre(sys.argv[1]); O, _ = glb(sys.argv[1]); img = lambda i: (lambda v: Image.open(io.BytesIO(B[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB'))(j['bufferViews'][j['images'][i]['bufferView']]); T = lambda q: j['textures'][q['index']]['source']
def chapa(im, fus=0):
    A = np.asarray(im).astype(float); l = A.mean(2, keepdims=True); amar = (A[..., 0] > 150) & (A[..., 2] < 90); s = A.max(2) - A.min(2)
    # cada color del camuflaje se lleva al mismo gris guardando el dibujo fino de las chapas (diferencia con su propio tono)
    K = np.stack([np.abs(A - np.array(c)).sum(2) for c in ((104, 118, 100), (56, 48, 45), (168, 172, 178), (27, 28, 27), (216, 167, 35))], 0).argmin(0); M = np.zeros(l.shape)
    for k in range(5):
        m = K == k
        if m.any(): M[m] = l[m] - np.median(l[m])
    C = np.clip(np.array([146, 150, 151]) + M * 1.5, 0, 255); C[K == 3] = np.clip(np.array([96, 99, 101]) + M[K == 3], 0, 255)
    if fus and amar.any():
        y, x = np.where(amar & (np.arange(A.shape[1])[None] > A.shape[1] * .8)); a, b = y.min(), y.max()
        for i, c in enumerate(((116, 170, 206), (232, 232, 224), (116, 170, 206))): m = (y >= a + (b - a + 1) * i / 3) & (y < a + (b - a + 1) * (i + 1) / 3); C[y[m], x[m]] = c
    return Image.fromarray(C.astype('u1'))
bv, im2, tx, mt, acc, prim, N = [], [], [], [], [], [], b''
def mete(b, **k):
    global N
    N += b'\0' * (-len(N) % 4); bv.append(dict(buffer=0, byteOffset=len(N), byteLength=len(b), **k)); N += b; return len(bv) - 1
def imagen(i): im2.append({'mimeType': 'image/png', 'bufferView': mete(png(i))}); tx.append({'source': len(im2) - 1, 'sampler': 0}); return {'index': len(tx) - 1}
hel = [(0., 9.), (3.95, 7.), (-3.95, 7.)]
for n, o in enumerate(O):
    nm, c, im, _ = o[4]; V, U, F = o[1], o[2], o[3]; J = next(m for m in j['materials'] if m['name'] == nm); R = {'name': nm, 'pbrMetallicRoughness': {'metallicFactor': .35, 'roughnessFactor': .55}}
    if im.shape[0] < 9:
        u = (U[F].mean(1)[:, 0] * im.shape[1]).astype(int); p = V[F].mean(1); q = np.ones(len(F), bool)
        if n == 0: q &= ~np.isin(u, (6, 10, 26, 73))   # cruces, letras y escudo
        if n == 1: q &= ~(np.isin(u, (10, 26)) & (np.abs(p[:, 0]) > 2))
        # palas: lo que gira por delante de cada motor, fuera del cubo
        z = V[F][:, :, 2]; r = np.minimum.reduce([np.hypot(V[F][:, :, 0] - x, V[F][:, :, 1] - y).max(1) for x, y in ((0., 3.36), (4.02, 3.12), (-4.02, 3.12))]); 
        if n in (0, 1): q &= ~((p[:, 2] > np.where(np.abs(p[:, 0]) > 2, 6.95, 8.9)) & (r > .62) & (p[:, 1] > 1.6))
        F = F[q]; R['pbrMetallicRoughness']['baseColorTexture'] = None; col = im
    if not len(F): continue
    k, F2 = np.unique(F, return_inverse=True); F = F2.reshape(-1, 3); V, U = V[k].astype('<f4'), U[k].astype('<f4'); f = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); X = np.zeros(V.shape); _, h = np.unique(np.concatenate([(V * 500).round()], 1), axis=0, return_inverse=True); h = h.ravel(); Q = np.zeros((h.max() + 1, 3)); [np.add.at(Q, h[F[:, i]], f) for i in range(3)]; X = Q[h]; fl = f / np.maximum(np.linalg.norm(f, axis=1), 1e-12)[:, None]; X /= np.maximum(np.linalg.norm(X, axis=1), 1e-12)[:, None]
    R['pbrMetallicRoughness']['baseColorTexture'] = imagen(Image.fromarray(im[..., :3].astype('u1')) if im.shape[0] < 9 else chapa(img(T(J['pbrMetallicRoughness']['baseColorTexture'])), 'fus' in nm))
    if J.get('normalTexture') and im.shape[0] >= 9: R['normalTexture'] = imagen(img(T(J['normalTexture'])))
    mt.append(R); A = len(acc); I = F.astype('<u4').ravel()
    for a, t, e in ((V, 'VEC3', 1), (X.astype('<f4'), 'VEC3', 0), (U, 'VEC2', 0)): acc.append(dict(bufferView=mete(a.tobytes(), target=34962), componentType=5126, count=len(a), type=t, **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if e else {})))
    acc.append(dict(bufferView=mete(I.tobytes(), target=34963), componentType=5125, count=len(I), type='SCALAR')); prim.append({'name': nm, 'primitives': [{'attributes': {'POSITION': A, 'NORMAL': A + 1, 'TEXCOORD_0': A + 2}, 'indices': A + 3, 'material': len(mt) - 1}]}); print(nm, len(F))
cierra(sys.argv[2], {'asset': {'version': '2.0', 'generator': 'operacion-plata', 'extras': {'title': 'Junkers Ju 52 / CASA 352L', 'author': 'mgg8', 'license': 'CC0'}}, 'scene': 0, 'scenes': [{'nodes': list(range(len(prim)))}], 'nodes': [{'mesh': i, 'name': m['name']} for i, m in enumerate(prim)], 'meshes': prim, 'materials': mt, 'textures': tx, 'images': im2, 'samplers': [{'wrapS': 10497, 'wrapT': 10497}], 'accessors': acc, 'bufferViews': bv}, N)
# paracaídas
j, B = abre(sys.argv[3]); s = T(j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']); N = b''
for k, v in enumerate(j['bufferViews']):
    q = B[v.get('byteOffset', 0):][:v['byteLength']]
    if k == j['images'][s]['bufferView']: a = np.asarray(Image.open(io.BytesIO(q)).convert('RGB')).astype(float).mean(2); a = a / np.percentile(a, 92); q = png(Image.fromarray(np.clip(a[..., None] ** .55 * np.array([206, 200, 182]), 0, 255).astype('u1'))); j['images'][s]['mimeType'] = 'image/png'
    N += b'\0' * (-len(N) % 4); v['byteOffset'] = len(N); v['byteLength'] = len(q); N += q
cierra(sys.argv[4], j, N)
