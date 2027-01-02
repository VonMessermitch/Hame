"""Armas del Breguet XIX hechas sobre dos modelos de Sketchfab (CC BY 4.0), adaptados a las fotos argentinas de 1926 a 1930:
   t92.glb  «Type 92 (Lewis) aircraft machine gun» de everlastinggrey, 16fa605f24334ff3803a73a5e984d6d8: la Lewis de avión, sin camisa. Se saca el cilindro de la boca y se pavonan cañón y tubo.
   vjan.glb «Vicker's Machine gun (ww1)» de janovich3D, fd9943363a5b47128e8a99777d7e70b7: se sacan manijas, mira y salidas de agua, que el arma de avión no lleva.
   Marco de cada arma: metros, cañón hacia -z, eje del cañón en x = y = 0. El corte usa meshoptimizer (variable MESHOPT)."""
import io, json, os, struct, subprocess, tempfile
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); FUERA = ('drain', 'vent01', 'vent02', 'grips', 'gripholders', 'ironsight', 'frontbolt')
def lee(f):
    b = open(f, 'rb').read(); m = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + m]); B = b[28 + m:]; BV = J['bufferViews']
    def acc(i):
        a = J['accessors'][i]; v = BV[a['bufferView']]; n = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4)[a['type']]; t = np.dtype({5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}[a['componentType']]); o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride', 0) or t.itemsize * n
        return np.ndarray((a['count'], n), t, B, o, (s, t.itemsize)).copy()
    O = {}
    def anda(i, M):
        n = J['nodes'][i]; L = np.eye(4)
        if 'matrix' in n: L = np.array(n['matrix'], float).reshape(4, 4).T
        else:
            x, y, z, w = n.get('rotation', (0, 0, 0, 1)); L[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(n.get('scale', (1, 1, 1))); L[:3, 3] = n.get('translation', (0, 0, 0))
        M = M @ L
        if 'mesh' in n:
            for p in J['meshes'][n['mesh']]['primitives']: A = p['attributes']; O[J['meshes'][n['mesh']]['name'].split('__')[0]] = (acc(A['POSITION']).astype(float), acc(A['NORMAL']).astype(float), acc(A['TEXCOORD_0']).astype(float), acc(p['indices']).reshape(-1, 3).astype(int), M)
        for c in n.get('children', ()): anda(c, M)
    for i in J['scenes'][0]['nodes']: anda(i, np.eye(4))
    v = lambda k: BV[J['images'][k]['bufferView']]; return O, [np.asarray(Image.open(io.BytesIO(B[v(k).get('byteOffset', 0):][:v(k)['byteLength']])).convert('RGB')) for k in range(3)]
def lleva(P, N, M, e=(1, 1, 1)): e = np.array(e, float); N = N @ M.T / e; return (P @ M.T) * e, N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
def corta(P, N, U, F, tri):
    v, g = np.unique(F, return_inverse=True); P, N, U, F = P[v], N[v], U[v], g.reshape(-1, 3)
    if len(F) <= tri: return P, N, U, F
    with tempfile.TemporaryDirectory() as t:
        for a, k, d in ((P, 'p', '<f4'), (N, 'n', '<f4'), (U, 'u', '<f4'), (F, 'f', '<u4')): a.astype(d).tofile(os.path.join(t, k))
        np.zeros(len(P), 'u1').tofile(os.path.join(t, 'b')); subprocess.run(['node', os.path.join(AQUI, 'tripo_corte.mjs'), t, str(tri), os.environ['MESHOPT']], check=True, capture_output=True); F = np.fromfile(os.path.join(t, 's'), '<u4')
    v, g = np.unique(F, return_inverse=True); return P[v], N[v], U[v], g.reshape(-1, 3)
def tinta(im):     # Lewis: acero claro a pavonado; manija roja del tambor a cuero; amarillo a bronce
    a = im.astype(float) / 255; l = a.mean(-1, keepdims=True); s = a.max(-1, keepdims=True) - a.min(-1, keepdims=True); k = np.clip((l - .30) / .3, 0, 1) * np.clip((.14 - s) / .08, 0, 1); a = a * (1 - k) + k * (.10 + .22 * l) * np.array([.92, .96, 1.04])
    r, g, b = np.moveaxis(a, -1, 0); ro = np.clip((r - 2.2 * np.maximum(g, b) - .15) / .2, 0, 1)[..., None]; a = a * (1 - ro) + ro * r[..., None] * np.array([.24, .15, .09]); am = np.clip((np.minimum(r, g) - b - .18) / .1, 0, 1)[..., None] * (g > .5)[..., None]; ma = np.clip((r - b - .2) / .15, 0, 1)[..., None] * (1 - ro) * (1 - am); a = a * (1 - ma) + ma * a * np.array([.55, .62, .75]); return (np.clip(a * (1 - am) + am * a * .5, 0, 1) * 255).astype('u1')
def carga(d):     # solo para la versión de cerca: la liviana lleva formas simples propias con las mismas medidas
    O, im = lee(os.path.join(d, 't92.glb')); P, N, U, F, M = next(iter(O.values())); e = np.linalg.det(M[:3, :3]) ** (1 / 3); P = P @ M[:3, :3].T + M[:3, 3]; N = N @ M[:3, :3].T / e
    c = P[F]; F = F[~((c[..., 0].max(1) > 117.5) & (c[..., 1].max(1) > 6.2))]; q = P[(P[:, 0] > 60) & (P[:, 0] < 110) & (P[:, 1] > .5)]; eje = (q.min(0) + q.max(0)) / 2; k = 1.13 / 266.3
    G = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float); P, N = lleva((P - [132.7, eje[1], eje[2]]) * k, N, G); P[:, 2] -= .83; lw = corta(P, N, U, F, 9000); il = [tinta(im[0]), *im[1:]]; print('   Lewis: eje a', eje.round(2), 'largo', np.ptp(P[F.ravel()], axis=0).round(3), 'triángulos', len(lw[3]))
    O, im = lee(os.path.join(d, 'vjan.glb')); L = [(n, *v) for n, v in O.items() if n not in FUERA]; o = np.cumsum([0] + [len(l[1]) for l in L]); P, N, U = (np.concatenate([l[j] for l in L]) for j in (1, 2, 3)); F = np.concatenate([l[4] + o[i] for i, l in enumerate(L)])
    G = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float); P, N = lleva(P, N, G, (.049, .049, .0635)); P[:, 2] += 1.5505 * .0635; P[:, 1] += .433 * .049; vk = corta(P, N, U, F, 9000); print('   Vickers: largo', np.ptp(P[F.ravel()], axis=0).round(3), P[F.ravel()].min(0).round(3), 'triángulos', len(vk[3]))
    return dict(lewis=(lw, il), vickers=(vk, im))
