#!/usr/bin/env python3
"""Equipo de aviador argentino (1926-1930), de una plancha de Tripo a piezas sueltas: recursos/equipo_aviador_1927/equipo_aviador_1927.glb
   1) MESHOPT=<carpeta de meshoptimizer> node tools/plancha_leer.cjs ../recursos/equipo_aviador_1927/plancha_original.glb DIR
   2) MESHOPT=<...> python3 tools/equipo_aviador.py DIR [SALIDA.glb]
   Cada pieza queda derecha (por simetría), con el frente a +z, apoyada en y = 0, centrada y en metros. _l es la versión para lejos."""
import io, json, os, struct, sys
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from tripo_malla import vertices
from breguet_xix_armas import corta
A = os.path.dirname(os.path.abspath(__file__)); D = sys.argv[1]; SAL = sys.argv[2] if len(sys.argv) > 2 else A + '/../../recursos/equipo_aviador_1927/equipo_aviador_1927.glb'
# pieza: (centro en la plancha, eje que se mide, metros, triángulos, de lejos)
PZ = {'traje': ((-.09, .21, .37), 1, 1.50, 16000, 1400), 'arnes': ((-.03, .2, .11), 1, .86, 14000, 1400), 'casco': ((-.04, .2, -.13), 0, .235, 14000, 1100), 'antiparras': ((-.06, .22, -.38), 0, .185, 9000, 900), 'guantes': ((-.02, -.25, .39), 1, .38, 12000, 1000),
      'botas': ((.05, -.25, .12), 1, .42, 14000, 1200), 'paracaidas': ((-.04, -.27, -.15), 1, .40, 12000, 900), 'tubo_acustico': ((.06, -.23, -.4), 1, .62, 9000, 900)}
r = lambda n, t, k: np.fromfile(f'{D}/{n}', t).reshape(-1, k); P, N, U, F = r('pos.f32', '<f4', 3).astype(float), r('nor.f32', '<f4', 3).astype(float), r('uv.f32', '<f4', 2).astype(float), r('idx.u32', '<u4', 3).astype(int)
g = np.unique(P.round(5), axis=0, return_inverse=True)[1].ravel()[F]; n = g.max() + 1; T = connected_components(coo_matrix((np.ones(2 * len(g)), (np.r_[g[:, 0], g[:, 1]], np.r_[g[:, 1], g[:, 2]])), (n, n)), directed=False)[1][g[:, 0]]
G = {k: [] for k in PZ}
for t in np.unique(T): q = P[F[T == t]].reshape(-1, 3); c = (q.min(0) + q.max(0)) / 2; G[min(PZ, key=lambda k: np.linalg.norm(c - PZ[k][0]))].append(t)
gira = lambda V, a: np.stack([V[:, 0] * np.cos(a) + V[:, 2] * np.sin(a), V[:, 1], -V[:, 0] * np.sin(a) + V[:, 2] * np.cos(a)], 1)
def derecha(V):     # giro que hace coincidir la pieza con su espejo
    V = V - (V.min(0) + V.max(0)) / 2; e = np.abs(V).max(); m = 40; best = []
    for a in np.radians(np.arange(-40, 40.1, 1)):
        W = gira(V, a); W[:, 0] -= (W[:, 0].min() + W[:, 0].max()) / 2; h = np.histogramdd(W, (m,) * 3, ((-1.3 * e, 1.3 * e),) * 3)[0] > 0; best.append(((h & h[::-1]).sum() / h.sum(), -abs(a), a))
    return max(best)
def parche(V, M, W, f, c=(.070, .1395), r=.0095, uv=(1205, 600), esc=1700):     # el guante izquierdo trajo un hueco que atraviesa el cuero: se tapa siguiendo la superficie de afuera
    d = np.hypot(V[:, 0] - c[0], V[:, 1] - c[1]); s = (d > .006) & (d < .022) & (M[:, 2] > .5); z = V[s, 2]; s = np.flatnonzero(s)[z > z.max() - .009]; B_ = lambda x, y: np.c_[np.ones_like(x), x, y, x * x, x * y, y * y]; X = V[s] - [*c, 0]
    for _ in range(4): k = np.linalg.lstsq(B_(X[:, 0], X[:, 1]), X[:, 2], rcond=None)[0]; e = X[:, 2] - B_(X[:, 0], X[:, 1]) @ k; X = X[e > -.0008]
    a = np.arange(10) * np.pi / 5; q = np.r_[[[0, 0]], np.c_[np.cos(a), np.sin(a)] * r]; h = B_(q[:, 0], q[:, 1]) @ k - .0010; n = np.c_[-k[1] - 2 * k[3] * q[:, 0] - k[4] * q[:, 1], -k[2] - 2 * k[5] * q[:, 1] - k[4] * q[:, 0], np.ones(11)]; o = len(V)
    return np.r_[V, np.c_[q + c, h]], np.r_[M, n / np.linalg.norm(n, axis=1, keepdims=True)], np.r_[W, (q * esc + uv) / 2048], np.r_[f, [(o, o + 1 + j, o + 1 + (j + 1) % 10) for j in range(10)]]
L = []
for k, (_, eje, m, tri, tl) in PZ.items():
    f = F[np.isin(T, G[k])]; v, i = np.unique(f, return_inverse=True); f = i.reshape(-1, 3); V = P[v][:, [2, 1, 0]] * [-1, 1, 1]; M = N[v][:, [2, 1, 0]] * [-1, 1, 1]; W = U[v]; s, _, a = derecha(V) if k != 'guantes' else (0, 0, 0.); V, M = gira(V, a), gira(M, a); V *= m / np.ptp(V[:, eje]); V -= [(V[:, 0].min() + V[:, 0].max()) / 2, V[:, 1].min(), (V[:, 2].min() + V[:, 2].max()) / 2]
    if k == 'paracaidas': V[:, 1] = np.maximum(V[:, 1] - .016, 0)     # traía una placa pegada abajo
    if k == 'botas':     # la suela dentada es de después: queda lisa, de cuero, como las de la época
        y = V[:, 1]; V[:, 1] = np.where(y < .017, 0, np.where(y < .03, (y - .017) * .03 / .013, y)); V[:, 1] = np.where(V[:, 1] < .04, V[:, 1] * .6, V[:, 1] - .016); c = V[f]; nn = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]); ar = np.linalg.norm(nn, axis=1); pl = c[..., 1].max(1) < 1e-6     # planta: se sueldan las caras aplastadas
        ok = (ar > 1e-10) & ~(pl & (nn[:, 1] > 0)); f, c, nn, pl = f[ok], c[ok], nn[ok] / ar[ok][:, None], pl[ok]; E = M[f]; E[pl] = [0, -1, 0]; b = ~pl & (c[..., 1].min(1) < .018); h = E[b] * [1, 0, 1]; E[b] = h / np.maximum(np.linalg.norm(h, axis=-1, keepdims=True), 1e-9); V, M, W, f = vertices(V, f, W[f], E)
    a1, a2 = corta(V, M, W, f, tri), corta(V, M, W, f, tl)
    if k == 'guantes': a1, a2 = parche(*a1), parche(*a2)
    L += [(k, *a1), (k + '_l', *a2)]; print(f'| `{k}` | {len(a1[3])} | {len(a2[3])} | ' + ' × '.join(f'{x:.2f}' for x in np.ptp(a1[0], axis=0)) + f' | giro {np.degrees(a):.0f}°, simetría {s:.2f}')
im = np.asarray(Image.open(D + '/tex.png').convert('RGB')).astype(float) / 255
B = bytearray(); BV, AC = [], []
def mete(b, t=None): BV.append(dict(buffer=0, byteOffset=len(B), byteLength=len(b), **({'target': t} if t else {}))); B.extend(b + b'\0' * (-len(b) % 4)); return len(BV) - 1
def acc(a, ty, ct, t): AC.append(dict(bufferView=mete(a.tobytes(), t), componentType=ct, count=len(a), type=ty, **(dict(min=a.min(0).tolist(), max=a.max(0).tolist()) if ty == 'VEC3' else {}))); return len(AC) - 1
ME = []
for k, V, M, W, f in L: M = M / np.maximum(np.linalg.norm(M, axis=1, keepdims=True), 1e-9); ME.append(dict(name=k, primitives=[dict(attributes=dict(POSITION=acc(V.astype('<f4'), 'VEC3', 5126, 34962), NORMAL=acc(M.astype('<f4'), 'VEC3', 5126, 34962), TEXCOORD_0=acc(W.astype('<f4'), 'VEC2', 5126, 34962)), indices=acc(f.astype('<u2').ravel(), 'SCALAR', 5123, 34963), material=0)])); assert len(V) < 65536
b = io.BytesIO(); Image.fromarray((im * 255).round().astype('u1')).save(b, 'JPEG', quality=93, subsampling=0); iv = mete(b.getvalue())
J = json.dumps(dict(asset=dict(version='2.0', generator='tools/equipo_aviador.py'), scene=0, scenes=[dict(nodes=list(range(len(ME))))], nodes=[dict(name=m['name'], mesh=i) for i, m in enumerate(ME)], meshes=ME, materials=[dict(name='equipo_aviador', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.72))], textures=[dict(source=0, sampler=0)], samplers=[dict(magFilter=9729, minFilter=9987)], images=[dict(mimeType='image/jpeg', bufferView=iv)], buffers=[dict(byteLength=len(B))], bufferViews=BV, accessors=AC), separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4)
open(SAL, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(J) + len(B)) + struct.pack('<I4s', len(J), b'JSON') + J + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); print(SAL, round(len(B) / 1e6, 1), 'MB')
