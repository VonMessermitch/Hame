#!/usr/bin/env python3
"""Tres planchas de Tripo de enero de 2027 -> modelos/tripo_rio.glb, tripo_zapadores.glb y tripo_rancho.glb, y copias en ../recursos/.
   1) MESHOPT=<carpeta de meshoptimizer> node tools/plancha_leer.cjs ../recursos/<carpeta>/plancha_original.glb DIR/<clave>   (clave: rio, zap, ran)
   2) MESHOPT=<...> python3 tools/tripo_planchas.py DIR
   Las piezas de tripo_piezas.HECHAS se modelan de cero a partir de referencias, con las muestras pintadas de tripo_texturas.py.
   El resto sale de la plancha: se elige por su lugar, se endereza, se apoya en y = 0, se lleva a metros y se simplifica; RETOCA corrige dos de ellas.
   Las dos clases comparten una plancha de 2048; las islas de Tripo se mudan sin volver a muestrear. _l es la versión para lejos."""
import json, os, struct, subprocess, sys, tempfile, numpy as np
from io import BytesIO
from PIL import Image
from scipy import ndimage as nd
from scipy.fft import next_fast_len
from tripo_malla import *
import shutil, tripo_piezas as PP, tripo_texturas as TX
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = sys.argv[1]; MO = os.environ['MESHOPT']; SOLO = sys.argv[2:]
def corta(p, n, u, f, tri):
    if len(f) <= tri: return p, n, u, f
    with tempfile.TemporaryDirectory() as t:
        for a, k, d in ((p, 'p', '<f4'), (n, 'n', '<f4'), (u, 'u', '<f4'), (f, 'f', '<u4')): np.asarray(a).astype(d).tofile(t + '/' + k)
        np.zeros(len(p), 'u1').tofile(t + '/b'); subprocess.run(['node', A + '/tools/tripo_corte.mjs', t, str(tri), MO], check=True, capture_output=True, text=True); g = np.fromfile(t + '/s', '<u4')
    v, g = np.unique(g, return_inverse=True); return p[v], n[v], u[v], g.reshape(-1, 3)
def glb(sal, L, im, nombre, red=None):
    B = bytearray(); V, AC, ME = [], [], []
    def mete(a, tipo=None, comp=5126, t=0, mm=0):
        d = a if isinstance(a, bytes) else a.tobytes(); V.append(dict(buffer=0, byteOffset=len(B), byteLength=len(d), **({'target': t} if t else {}))); B.extend(d + b'\0' * (-len(d) % 4))
        if tipo: AC.append(dict(bufferView=len(V) - 1, componentType=comp, count=len(a), type=tipo, **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})))
        return len(AC) - 1
    for k, p, n, u, f, mat in L:
        ch = len(p) < 65536; ME.append(dict(name=k, primitives=[dict(attributes=dict(POSITION=mete(p.astype('<f4'), 'VEC3', t=34962, mm=1), NORMAL=mete(n.astype('<f4'), 'VEC3', t=34962), TEXCOORD_0=mete(u.astype('<f4'), 'VEC2', t=34962)), indices=mete(f.astype('<u2' if ch else '<u4').reshape(-1, 1), 'SCALAR', 5123 if ch else 5125, 34963), material=mat)]))
    b = BytesIO(); Image.fromarray(im).save(b, 'JPEG', quality=93, subsampling=0); mete(b.getvalue()); iv = [len(V) - 1]
    if red is not None: b = BytesIO(); Image.fromarray(red).save(b, 'PNG', optimize=True); mete(b.getvalue()); iv.append(len(V) - 1)
    MT = [dict(name=nombre, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.9))] + ([dict(name='red', alphaMode='MASK', alphaCutoff=.22, doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=1), metallicFactor=0, roughnessFactor=.95))] if red is not None else [])
    # GLTFLoader agrega cada nodo cuando termina de bajar su material y el motor elige las mallas por su orden en la escena: con dos texturas ese orden sería una carrera.
    # Las piezas del segundo material cuelgan del último nodo del primero (sin moverse de lugar), y así quedan siempre al final.
    NO = [dict(name=m['name'], mesh=i) for i, m in enumerate(ME)]; C = [i for i, s in enumerate(L) if s[5]]; RA = [i for i in range(len(L)) if i not in C]; assert C == list(range(len(RA), len(L)))
    if C: NO[RA[-1]]['children'] = C
    G = dict(asset=dict(version='2.0', generator='tools/tripo_planchas.py'), scene=0, scenes=[dict(nodes=RA)], nodes=NO, meshes=ME, materials=MT, textures=[dict(source=i, sampler=0) for i in range(len(iv))], samplers=[dict(magFilter=9729, minFilter=9987)], images=[dict(mimeType='image/png' if i else 'image/jpeg', bufferView=v) for i, v in enumerate(iv)], buffers=[dict(byteLength=len(B))], bufferViews=V, accessors=AC)
    h = json.dumps(G, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(sal, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(B)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); print(os.path.basename(sal), round(len(B) / 1e6, 1), 'MB')
gira = lambda P, t: np.stack([P[..., 0] * np.cos(t) - P[..., 2] * np.sin(t), P[..., 1], P[..., 0] * np.sin(t) + P[..., 2] * np.cos(t)], -1)
def rumbo(P):
    """ángulo que deja la pieza derecha y con su lado largo en z"""
    a = np.radians(np.arange(0, 90, .5)); t = a[int(np.argmin([np.ptp(gira(P, q)[:, 0]) * np.ptp(gira(P, q)[:, 2]) for q in a]))]; W = gira(P, t); return t + (np.pi / 2 if np.ptp(W[:, 0]) > np.ptp(W[:, 2]) else 0)
# clave: carpeta en recursos, archivo, { pieza: (centro en la plancha x, y, z · 'largo' o 'alto' y metros · triángulos · triángulos de lejos · giro extra en grados) }
P = {
 'rio': ('rio_1939', 'tripo_rio', {
  'i_canoa': ((-.181, .259, .29), 'largo', 6.2, 9000, 1200, 0), 'i_carpa': ((-.159, .247, -.009), 'largo', 3.4, 14000, 1800, 0), 'i_hospital': ((-.115, .221, -.333), 'largo', 7.5, 16000, 2000, 0), 'i_lenia': ((-.051, -.001, .354), 'largo', 1.9, 14000, 1400, 0),
  'i_telegrafo': ((-.089, -.044, .023), 'largo', 1.4, 14000, 1400, 0), 'i_tripode': ((.13, -.006, -.159), 'alto', 1.6, 8000, 900, 0), 'i_red': ((.048, -.243, .392), 'largo', 2.3, 16000, 1800, 0), 'i_remos': ((.166, -.234, .157), 'alto', 1.5, 7000, 900, 0),
  'i_barril': ((.327, -.264, -.162), 'alto', .78, 4500, 600, 0), 'i_bidon_a': ((.232, -.266, -.029), 'alto', .47, 4000, 500, 0), 'i_bidon_b': ((.296, -.278, -.081), 'alto', .42, 4000, 500, 0)}),
 'zap': ('zapadores_1939', 'tripo_zapadores', {
  'z_pala': ((-.024, .289, .426), 'alto', 1.35, 4500, 500, 0), 'z_pico': ((-.101, .288, .036), 'alto', .95, 4500, 500, 0), 'z_hacha': ((-.2, .269, -.317), 'alto', 1.0, 9000, 1300, 0), 'z_escalera': ((.009, -.075, .411), 'alto', 2.0, 7000, 700, 0), 'z_periscopio': ((-.102, -.075, .046), 'alto', .95, 5000, 600, 0),
  'z_carretel': ((-.162, -.07, -.323), 'alto', .85, 20000, 2200, 0), 'z_pasarela': ((.075, -.444, .361), 'largo', 2.2, 8000, 900, 0), 'z_cizalla': ((.291, -.314, -.115), 'alto', .75, 5000, 500, 0), 'z_balde': ((.115, -.331, -.411), 'alto', .36, 8000, 800, 0)}),
 'ran': ('rancho_tropa_1939', 'tripo_rancho', {
  'y_cocina': ((-.243, .056, .304), 'largo', 3.3, 24000, 2600, 0), 'y_mesa': ((-.318, -.008, .046), 'largo', 2.2, 6000, 600, 0), 'y_banco_a': ((-.315, -.03, .133), 'largo', 1.97, 3500, 400, 0), 'y_banco_b': ((-.322, -.027, -.042), 'largo', 1.95, 3500, 400, 0), 'y_tanque': ((-.104, .065, -.132), 'alto', 1.55, 11000, 1200, 0),
  'y_parrilla': ((-.159, -.012, -.399), 'largo', 1.0, 18000, 2000, 0), 'y_galleta': ((.26, -.108, .425), 'alto', .72, 11000, 1200, 0), 'y_vajilla': ((.267, -.127, .227), 'alto', .5, 10000, 1100, 0), 'y_damajuana': ((.402, -.083, .088), 'alto', .58, 11000, 1100, 0), 'y_lenia': ((.399, -.139, -.107), 'largo', .75, 9000, 900, 0)})}
SAL = {}
def islas(F, U, n):
    """a qué isla del desplegado pertenece cada triángulo"""
    _, i = np.unique(np.c_[F.ravel(), np.round(U.reshape(-1, 2) * 1e5).astype(int)], axis=0, return_inverse=True); i = i.reshape(-1, 3); return np.unique(trozos(i, i.max() + 1)[i[:, 0]], return_inverse=True)[1]
def atlas(im, KE, nombres):
    """plancha nueva de 2048: las muestras pintadas y las islas de Tripo que siguen en uso, corridas sin volver a muestrear (píxel por píxel). Cambia KE[pieza][2] y devuelve la imagen y el lugar de cada muestra"""
    S, Q = im.shape[0], 4; n = S // Q; lib = np.ones((n, n), 'f4'); out = np.zeros_like(im); ya = np.zeros((S, S), bool); R = {}
    def lugar(m):
        h, w = m.shape; H_, W_ = next_fast_len(n + h), next_fast_len(n + w); c = np.fft.irfft2(np.fft.rfft2(1 - lib, (H_, W_)) * np.conj(np.fft.rfft2(m.astype('f4'), (H_, W_))), (H_, W_))[:n - h + 1, :n - w + 1]; l = np.argwhere(c < .5)
        if not len(l): raise SystemExit('no entra en la plancha')
        y, x = l[0]; lib[y:y + h, x:x + w][m] = 0; return y * Q, x * Q
    for k in sorted(nombres, key=lambda k: (-TX.M[k][1], -TX.M[k][0])):
        a = TX.pinta(k); h, w = a.shape[:2]; G = Q; y, x = lugar(np.ones((-(-(h + 2 * G) // Q), -(-(w + 2 * G) // Q)), bool)); out[y:y + h + 2 * G, x:x + w + 2 * G] = np.pad(a, ((G, G), (G, G), (0, 0)), 'edge'); ya[y:y + h + 2 * G, x:x + w + 2 * G] = 1; R[k] = np.array([x + G, y + G, w, h], float)
    L = []
    for k, q in KE.items():
        V, F, U, N = q; i = islas(F, U, len(V)); q[2] = U.copy(); o = np.argsort(i, kind='stable'); c = np.r_[0, np.cumsum(np.bincount(i))]
        for j in range(len(c) - 1): t = o[c[j]:c[j + 1]]; u = U[t] * S; lo = (np.floor(u.reshape(-1, 2).min(0)) // Q * Q - Q).astype(int); hi = np.ceil(u.reshape(-1, 2).max(0)).astype(int) + Q; m = raster(u - lo, np.zeros((len(u), 3, 1)), *(-(-(hi - lo) // Q) * Q))[1]; px = np.clip((u.reshape(-1, 2) - lo).astype(int), 0, np.array(m.shape)[::-1] - 1); m[px[:, 1], px[:, 0]] = 1; L.append((m.sum(), k, t, lo, nd.binary_dilation(m, iterations=3)))
    for _, k, t, lo, m in sorted(L, key=lambda z: -z[0]): h, w = m.shape; c = m.reshape(h // Q, Q, w // Q, Q).any((1, 3)); y, x = lugar(c); Y, X = np.nonzero(m); out[y + Y, x + X] = im[np.clip(Y + lo[1], 0, S - 1), np.clip(X + lo[0], 0, S - 1)]; ya[y + Y, x + X] = 1; KE[k][2][t] += (np.array([x, y]) - lo) / S
    i = nd.distance_transform_edt(~ya, return_distances=False, return_indices=True); print('plancha usada', round(ya.mean() * 100), '% · islas', len(L)); return out[i[0], i[1]], R
def afina_hacha(V):
    """el cabo del hacha vino del grueso de una muñeca: se lo lleva a unos 4 cm sin mover el hierro ni el tronco"""
    y = V[:, 1]; c = V[(y > .72) & (y < .96)]; a = c.mean(0); d = np.linalg.svd(c - a)[2][0]; d = d if d[1] > 0 else -d; t = (V - a) @ d; e = a + t[:, None] * d; r = np.linalg.norm(V - e, axis=1); k = ss(-.155, -.10, t) * (r < .07); return e + (V - e) * (1 - .30 * k)[:, None]
def asienta_bolsa(V):
    """la bolsa se apoyaba en una punta: se le da panza y una base redonda"""
    V = V.copy(); c = V[V[:, 1] > .2][:, [0, 2]]; c = (c.min(0) + c.max(0)) / 2; d = V[:, [0, 2]] - c; r = np.hypot(*d.T); th = np.arctan2(d[:, 1], d[:, 0]); y = V[:, 1]; nt, ny = 48, 40; it = ((th + np.pi) / 2 / np.pi * nt).astype(int) % nt; iy = np.clip((y / .72 * ny).astype(int), 0, ny - 1); R = np.zeros((ny, nt)); np.maximum.at(R, (iy, it), r); R = nd.gaussian_filter(nd.maximum_filter(R, 3, mode=('nearest', 'wrap')), (1.2, 2), mode=('nearest', 'wrap')); ref = nd.gaussian_filter1d(R[int(.42 / .72 * ny):int(.52 / .72 * ny)].mean(0), 2, mode='wrap'); ref = ref * .6 + ref.mean() * .4
    f = lambda T: nd.map_coordinates(T, [np.clip(y / .72 * ny - .5, 0, ny - 1), (th + np.pi) / 2 / np.pi * nt - .5], order=1, mode='grid-wrap'); Y = (np.arange(ny) + .5) / ny * .72; pf = np.interp(Y, [0, .02, .06, .14, .24, .36, .46], [.80, .93, 1.02, 1.09, 1.10, 1.05, 1.]); O = ref[None] * pf[:, None]; k = (1 - ss(.40, .52, Y))[:, None]; O = O * k + R * (1 - k); V[:, [0, 2]] = c + d * (f(O) / np.maximum(f(R), .02))[:, None]; b = y < .035; V[:, 1] = np.where(y < .1, np.maximum(0, (y - .03 * (1 - y / .1))), y); return V
RETOCA = {'z_hacha': afina_hacha, 'y_galleta': asienta_bolsa}
for c, (carpeta, arch, PZ) in P.items():
    if SOLO and c not in SOLO: continue
    L = lee(D + '/' + c); ce = np.array([(p[0].min(0) + p[0].max(0)) / 2 for p in L]); G = {k: [] for k in PZ}
    for i, p in enumerate(L): G[min(PZ, key=lambda k: np.linalg.norm(ce[i] - PZ[k][0]))].append(p)
    KE, HE = {}, {}
    for k, (_, modo, m, tri, tl, ex) in PZ.items():
        if k in PP.HECHAS: HE[k] = [PP.HECHAS[k](q).junta() for q in (1, .35)]; continue   # hecha de cero
        o = np.cumsum([0] + [len(p[0]) for p in G[k]]); V = np.concatenate([p[0] for p in G[k]]); F = np.concatenate([p[1] + o[i] for i, p in enumerate(G[k])]); U = np.concatenate([p[2] for p in G[k]]); N = np.concatenate([p[3] for p in G[k]])
        t = rumbo(V) + np.radians(ex); V = gira(V, t); N = gira(N, t); V = V * (m / (np.ptp(V[:, 1]) if modo == 'alto' else max(np.ptp(V[:, 0]), np.ptp(V[:, 2])))); lo, hi = V.min(0), V.max(0); V -= [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]
        if k in RETOCA: V = RETOCA[k](V); N = normales(V, F)[F] if k == 'y_galleta' else N
        KE[k] = [V, F, U, N]
    im, R = atlas(np.asarray(Image.open(D + '/' + c + '/tex.png').convert('RGB')), KE, {t for a in HE.values() for b in a for t in set(b[4]) if t != 'red'}); S = []
    for k, (_, modo, m, tri, tl, ex) in PZ.items():
        if k in KE: V, F, U, N = KE[k]; q = vertices(V, F, U, N); a, b = corta(*q, tri), corta(*q, tl); V = a[0]
        else:
            ab = []; ce_ = None
            for (V, F, U, N, T), mx in zip(HE[k], (tri * 1.5, tl * 1.5)):
                v = V[np.unique(F)]; lo, hi = v.min(0), v.max(0); ce_ = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) if ce_ is None else ce_; V = V - ce_; u = U.copy()
                for t in set(T) - {'red'}: x, y, w, h = R[t]; w_ = T == t; u[w_] = (np.clip(U[w_], .003, .997) * [w, h] + [x, y]) / 2048
                ab.append(vertices(V, F, u, N)); print('   ojo, pasa el tope:', k, len(F), int(mx)) if len(F) > mx else 0
            a, b = ab; V = a[0]
        red = k in HE and 'red' in HE[k][0][4]; S += [(k, *a, int(red)), (k + '_l', *b, int(red))]; print(f'| `{k}` | {len(a[3])} | {len(b[3])} | ' + ' × '.join(f'{x:.2f}' for x in np.ptp(V, axis=0)) + ' |', 'de cero' if k in HE else 'Tripo' + (' retocada' if k in RETOCA else ''))
    S.sort(key=lambda s: s[5])
    glb(f'{A}/modelos/{arch}.glb', S, im, carpeta, TX.red() if any(s[5] for s in S) else None); SAL[arch] = [s[0] for s in S]; shutil.copy(f'{A}/modelos/{arch}.glb', f'{A}/../recursos/{carpeta}/{carpeta}.glb')
p = A + '/assets/tripo.json'; t = {k: v for k, v in json.load(open(p)).items() if v['f'] not in SAL}
for f, L in SAL.items():
    for i, k in enumerate(L): t[k] = dict(f=f, m=[i], e=[[1, 0, 0], [0, 1, 0], [0, 0, 1]], s=1, b=[0, 0, 0])
json.dump(t, open(p, 'w'), separators=(',', ':'))
