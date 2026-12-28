#!/usr/bin/env python3
"""Arma los .glb para compartir o vender con lo que sacó tools/venta/saca.cjs.
Uso: python3 tools/venta/arma.py CARPETA      (necesita numpy, scipy, pillow y xatlas)
Bote, Mauser y Halcón llevan sus láminas tal cual. En el P-28 la pintura saltada, el óxido y el barro los dibuja el juego en vivo:
acá se despliega todo en un solo atlas y se hornean en color, relieve, aspereza y metal, con las mismas cuentas de matBl (52e)."""
import base64, io, json, struct, sys, os
import numpy as np
from PIL import Image
D = sys.argv[1]; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets')
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
f4 = lambda s, k: np.frombuffer(base64.b64decode(s), 'f4').reshape(-1, k).copy() if s else None

class Glb:
    def __init__(s): s.J = dict(asset=dict(version='2.0', generator='Operacion Plata, tools/venta'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], accessors=[], bufferViews=[], animations=[]); s.B = bytearray(); s.tt = {}
    def mete(s, b, t=None):
        s.B += b'\0' * (-len(s.B) % 4); v = dict(buffer=0, byteOffset=len(s.B), byteLength=len(b)); s.B += b
        if t: v['target'] = t
        s.J['bufferViews'].append(v); return len(s.J['bufferViews']) - 1
    def acc(s, a, ty, t=None, lim=False):
        ct = {'f': 5126, 'u': 5125 if a.dtype.itemsize == 4 else 5123}[a.dtype.kind]; o = dict(bufferView=s.mete(a.tobytes(), t), componentType=ct, count=len(a), type=ty)
        if lim: b = a.reshape(len(a), -1); o['min'] = [float(x) for x in b.min(0)]; o['max'] = [float(x) for x in b.max(0)]
        s.J['accessors'].append(o); return len(s.J['accessors']) - 1
    def tex(s, b, mi, n): s.J['images'].append(dict(bufferView=s.mete(b), mimeType=mi, name=n)); s.J['textures'].append(dict(sampler=0, source=len(s.J['images']) - 1)); return len(s.J['textures']) - 1
    def mat(s, **k): s.J['materials'].append(k); return len(s.J['materials']) - 1
    def prim(s, P, N, U, I, mat, C=None, T=None):
        N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); N[np.linalg.norm(N, axis=1) < .5] = (0, 1, 0)
        a = dict(POSITION=s.acc(P.astype('f4'), 'VEC3', 34962, True), NORMAL=s.acc(N.astype('f4'), 'VEC3', 34962), TEXCOORD_0=s.acc(U.astype('f4'), 'VEC2', 34962))
        if C is not None: a['COLOR_0'] = s.acc(np.c_[lin(C), np.ones(len(C))].astype('f4'), 'VEC4', 34962)
        if T is not None: a['TANGENT'] = s.acc(T.astype('f4'), 'VEC4', 34962)
        I = I.reshape(-1); return dict(attributes=a, indices=s.acc(I.astype('u2' if len(P) < 65535 else 'u4'), 'SCALAR', 34963), material=mat)
    def escena(s, M, prims):
        idx = {n['n']: i for i, n in enumerate(M['nodos'])}; mallas = {}
        for n in M['nodos']:
            o = dict(name=n['n'])
            if any(n['p']): o['translation'] = n['p']
            if any(abs(v) > 1e-9 for v in n['q'][:3]): q = np.array(n['q'], float); o['rotation'] = (q / np.linalg.norm(q)).tolist()
            if n['m']:
                k = tuple(n['m'])
                if k not in mallas: s.J['meshes'].append(dict(name=n['n'].replace('_mesh', ''), primitives=[prims[g] for g in k])); mallas[k] = len(s.J['meshes']) - 1
                o['mesh'] = mallas[k]
            s.J['nodes'].append(o)
        for i, n in enumerate(M['nodos']):
            (s.J['nodes'][idx[n['pa']]].setdefault('children', []) if n.get('pa') else s.J['scenes'][0]['nodes']).append(i)
        for c in M['clips']:
            a = dict(name=c['n'], channels=[], samplers=[])
            for n, via, t, v in c['k']:
                kt = tuple(t)
                if kt not in s.tt: s.tt[kt] = s.acc(np.array(t, 'f4'), 'SCALAR', None, True)
                v = np.array(v, 'f8')
                if via == 'rotation':
                    v /= np.linalg.norm(v, axis=1, keepdims=True)
                    for i in range(1, len(v)):
                        if v[i] @ v[i - 1] < 0: v[i] *= -1
                a['samplers'].append(dict(input=s.tt[kt], output=s.acc(v.astype('f4'), 'VEC4' if via == 'rotation' else 'VEC3'), interpolation='LINEAR')); a['channels'].append(dict(sampler=len(a['samplers']) - 1, target=dict(node=idx[n], path=via)))
            s.J['animations'].append(a)
    def guarda(s, ruta):
        for k in ('textures', 'images', 'animations'):
            if not s.J[k]: del s.J[k]
        s.B += b'\0' * (-len(s.B) % 4); s.J['buffers'] = [dict(byteLength=len(s.B))]; j = json.dumps(s.J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
        with open(ruta, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(s.B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(s.B), 0x4E4942) + s.B)
        tri = lambda m: sum(s.J['accessors'][p['indices']]['count'] // 3 for p in s.J['meshes'][m]['primitives'])
        print(os.path.basename(ruta), round(os.path.getsize(ruta) / 1e6, 2), 'MB', sum(tri(n['mesh']) for n in s.J['nodes'] if 'mesh' in n), 'triangulos', [a['name'] for a in s.J.get('animations', [])])

def limpia(I, P):   # triángulos sin superficie
    I = I.reshape(-1, 3); a, b, c = (P[I[:, i]].astype('f8') for i in range(3)); return I[np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-11]
def simple(k, sal, tx, nom, dos=False):
    M = json.load(open(f'{D}/{k}.json')); G = Glb(); t = [G.tex(open(f'{A}/{q}.jpg', 'rb').read(), 'image/jpeg', nom + '_' + z) for q, z in zip(tx, ('basecolor', 'normal', 'metallicroughness'))]
    m = G.mat(name=nom, doubleSided=dos, pbrMetallicRoughness=dict(baseColorTexture=dict(index=t[0]), metallicRoughnessTexture=dict(index=t[2]), metallicFactor=1, roughnessFactor=1), normalTexture=dict(index=t[1])); pr = {}
    for g, q in M['geos'].items():
        P, C = f4(q['P'], 3), f4(q['C'], 3); U = f4(q['U'], 2); U[:, 1] = 1 - U[:, 1]; pr[g] = G.prim(P, f4(q['N'], 3), U, limpia(np.frombuffer(base64.b64decode(q['I']), 'u4'), P), m, C if C.min() < .99 else None)
    G.escena(M, pr); G.guarda(f'{D}/{sal}.glb')

def p28(R=4096):
    import xatlas; from scipy.ndimage import distance_transform_edt, map_coordinates
    M = json.load(open(f'{D}/p28.json')); im = {k: np.asarray(Image.open(io.BytesIO(base64.b64decode(v))).convert('RGB'), 'f4') / 255 for k, v in M['im'].items() if k != 'num'}
    def lee(t, u, v):   # repetida, bilineal; la v del juego va para arriba
        h, w = t.shape[:2]; x = (u % 1) * w - .5; y = ((1 - v) % 1) * h - .5; return np.stack([map_coordinates(t[..., c], [y, x], order=1, mode='grid-wrap') for c in range(3)], 1)
    E = {}; at = xatlas.Atlas()
    for g, q in M['geos'].items():
        if q['mat'] in ('num', 'faro'): continue
        P = f4(q['P'], 3); n = len(P); I = limpia(np.frombuffer(base64.b64decode(q['I']), 'u4'), P); U = f4(q['U'], 2); U = np.zeros((n, 2), 'f4') if U is None else U; W = f4(q['W'], 3); W = np.tile(np.array([[0, .15, .25]], 'f4'), (n, 1)) if W is None else W
        N = f4(q['N'], 3)
        if q['mat'] == 'go' and np.einsum('ij,ij->', P[I[:, 0]], np.cross(P[I[:, 1]], P[I[:, 2]])) < 0: I = I[:, ::-1]; N = -N   # la banda venía dada vuelta: el juego la dibuja de los dos lados
        E[g] = dict(P=P, N=N, U=U, C=f4(q['C'], 3), W=W, I=I, mat=q['mat']); at.add_mesh(P, I.astype('u4'), E[g]['N'])
    co = xatlas.ChartOptions(); co.max_iterations = 2; po = xatlas.PackOptions(); po.padding = 5; po.resolution = R; po.bilinear = True; dens = 520
    while True:
        po.texels_per_unit = dens; at.generate(co, po)
        if at.atlas_count == 1 and max(at.width, at.height) <= R: break
        dens *= .95
    print('atlas', at.width, at.height, 'densidad', round(dens), 'px/m, ocupado', round(at.utilization * 100), '%, islas', at.chart_count)
    esc = np.array([at.width, at.height], 'f8') / R; col = np.zeros((R, R, 3), 'f4'); nor = np.zeros((R, R, 3), 'f4'); mr = np.zeros((R, R, 3), 'f4'); hay = np.zeros((R, R), bool)
    for k, e in enumerate(E.values()):
        vm, I, uv = at[k]; uv = uv * esc; I = I.astype(int); e['Pn'] = P = e['P'][vm]; e['Nn'] = N = e['N'][vm]; e['uv'], e['In'] = uv, I; U, C, W = e['U'][vm], e['C'][vm], e['W'][vm]
        def marco(u):   # tangentes por triángulo, con la v para arriba
            a, b, c = I.T; d1, d2 = P[b] - P[a], P[c] - P[a]; s1, s2 = u[b] - u[a], u[c] - u[a]; de = s1[:, 0] * s2[:, 1] - s2[:, 0] * s1[:, 1]; de = np.where(abs(de) < 1e-14, 1e-14, de)[:, None]; return (d1 * s2[:, 1:] - d2 * s1[:, 1:]) / de, (d2 * s1[:, :1] - d1 * s2[:, :1]) / de
        ua = np.c_[uv[:, 0], 1 - uv[:, 1]]; Ta, Ba = marco(ua); To, Bo = marco(U); TT = np.zeros_like(P, 'f8'); BB = TT.copy(); un = lambda v: v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9); Ta, Ba = un(Ta), un(Ba); To, Bo = un(To), un(Bo)
        for j in range(3): np.add.at(TT, I[:, j], Ta); np.add.at(BB, I[:, j], Ba)
        T = un(TT - N * (TT * N).sum(1, keepdims=True)); mal = np.linalg.norm(T, axis=1) < .5; T[mal] = un(np.cross(N[mal], [.3, .5, .81])); w = np.where((np.cross(N, T) * BB).sum(1) < 0, -1., 1.); e['T'] = np.c_[T, w]
        X, Y, Tn, L = [], [], [], []; px = uv * R - .5
        for i, (a, b, c) in enumerate(I):
            A_, B_, C_ = px[a], px[b], px[c]; x0, y0 = np.floor(np.minimum(np.minimum(A_, B_), C_)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(A_, B_), C_)).astype(int) + 1; x, y = np.meshgrid(np.arange(max(x0, 0), min(x1, R - 1) + 1), np.arange(max(y0, 0), min(y1, R - 1) + 1)); x = x.ravel(); y = y.ravel()
            de = (B_[0] - A_[0]) * (C_[1] - A_[1]) - (C_[0] - A_[0]) * (B_[1] - A_[1])
            if abs(de) < 1e-9: continue
            l1 = ((x - A_[0]) * (C_[1] - A_[1]) - (C_[0] - A_[0]) * (y - A_[1])) / de; l2 = ((B_[0] - A_[0]) * (y - A_[1]) - (x - A_[0]) * (B_[1] - A_[1])) / de; l0 = 1 - l1 - l2; h = np.sqrt(np.maximum([((B_ - C_) ** 2).sum(), ((A_ - C_) ** 2).sum(), ((A_ - B_) ** 2).sum()], 1e-9)) / abs(de) * .75
            ok = (l0 > -h[0]) & (l1 > -h[1]) & (l2 > -h[2])   # hasta tres cuartos de píxel afuera del borde
            if ok.any(): X.append(x[ok]); Y.append(y[ok]); Tn.append(np.full(ok.sum(), i)); L.append(np.stack([l0, l1, l2], 1)[ok])
        X, Y, Tn, L = np.concatenate(X), np.concatenate(Y), np.concatenate(Tn), np.concatenate(L).clip(0, 1); L /= L.sum(1, keepdims=True); mez = lambda a: (a[I[Tn]] * L[..., None]).sum(1)
        u = mez(U); c = mez(C); uso = mez(W); n = un(mez(N.astype('f8'))); est = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(((x - a) / (b - a)).clip(0, 1)); mix = lambda a, b, k: a + (np.asarray(b) - a) * k[:, None]
        n2 = n
        if e['mat'] == 'bl':
            m1, m2 = lee(im['ma'], u[:, 0], u[:, 1]), lee(im['ma'], u[:, 0] * .31 + .17, u[:, 1] * .31 + .17); g = m1[:, 1] * .75 + m2[:, 1] * .25; cB = est(g - .05, g + .05, uso[:, 0]); rB = est(g - .24, g - .02, uso[:, 0]); q = m2[:, 2] * .6 + m1[:, 2] * .4; bB = est(q - .2, q + .14, uso[:, 1])
            c = c * (.86 + .28 * m2[:, :1]); c = mix(c, np.array([.36, .215, .13]) * (.6 + .8 * m1[:, 2:]), rB * .72); c = mix(c, np.array([.43, .42, .40]) * (.7 + .5 * m1[:, :1]), cB * .85); c = mix(c, np.array([.40, .325, .235]) * (.7 + .5 * m1[:, 2:]), bB * .86)
            sp = uso[:, 2] * (.35 + .9 * m1[:, 0]) * (1 - bB) + cB * .35; ru = (.93 - .55 * sp).clip(.34, .96); me = (cB * .75 * (1 - bB)).clip(0, 1)
            z = lee(im['re'], u[:, 0], u[:, 1]) * 2 - 1; To_, Bo_ = To[Tn], Bo[Tn]; n2 = un(To_ * z[:, :1] * .75 + Bo_ * z[:, 1:2] * .75 + n * z[:, 2:])
        elif e['mat'] == 'in': c = c * lee(im['mugre'], u[:, 0], u[:, 1]); ru = np.full(len(c), .82); me = np.zeros(len(c))
        else: m1 = lee(im['ma'], u[:, 0] * .5, u[:, 1] * .4); c = np.array([.215, .2, .185]) * c * (.8 + .5 * m1[:, :1]); c = mix(c, [.33, .27, .2], est(.5, .8, m1[:, 2]) * .55); ru = np.full(len(c), .93); me = np.zeros(len(c))
        t = un(mez(e['T'][:, :3])); b = np.cross(n, t) * np.sign(mez(e['T'][:, 3:])); nt = np.stack([(n2 * t).sum(1), (n2 * b).sum(1), (n2 * n).sum(1).clip(.05)], 1); nt = un(nt)
        col[Y, X] = c.clip(0, 1); nor[Y, X] = nt * .5 + .5; mr[Y, X] = np.stack([np.ones(len(ru)), ru, me], 1); hay[Y, X] = True
    d, (iy, ix) = distance_transform_edt(~hay, return_indices=True); G = Glb(); t = []
    for a, n, q in ((col, 'basecolor', 92), (nor, 'normal', 93), (mr, 'metallicroughness', 90)):
        a = a[iy, ix]; f = io.BytesIO(); Image.fromarray((a * 255 + .5).astype('u1')).save(f, 'JPEG', quality=q, subsampling=0); t.append(G.tex(f.getvalue(), 'image/jpeg', 'P28_' + n)); open(f'{D}/P28_{n}.jpg', 'wb').write(f.getvalue())
    mb = G.mat(name='P28', pbrMetallicRoughness=dict(baseColorTexture=dict(index=t[0]), metallicRoughnessTexture=dict(index=t[2]), metallicFactor=1, roughnessFactor=1), normalTexture=dict(index=t[1])); b64 = lambda k: base64.b64decode(M['im'][k])
    mn = G.mat(name='P28_markings', alphaMode='BLEND', pbrMetallicRoughness=dict(baseColorTexture=dict(index=G.tex(b64('num'), 'image/png', 'P28_markings')), baseColorFactor=[1, 1, 1, .88], metallicFactor=0, roughnessFactor=.85)); mf = G.mat(name='P28_headlight', pbrMetallicRoughness=dict(baseColorTexture=dict(index=G.tex(b64('faro'), 'image/png', 'P28_headlight')), metallicFactor=.3, roughnessFactor=.18)); pr = {}
    for g, q in M['geos'].items():
        if g in E: e = E[g]; Tg = e['T'].copy(); pr[g] = G.prim(e['Pn'], e['Nn'], e['uv'], e['In'], mb, None, Tg)
        else: P, N, U = f4(q['P'], 3), f4(q['N'], 3), f4(q['U'], 2); U[:, 1] = 1 - U[:, 1]; pr[g] = G.prim(P + N * (.003 if q['mat'] == 'num' else 0), N, U, np.frombuffer(base64.b64decode(q['I']), 'u4'), mn if q['mat'] == 'num' else mf)
    G.escena(M, pr); G.guarda(f'{D}/P28_HalfTrack.glb')
Q = sys.argv[2:] or ['bote', 'mauser', 'halcon', 'p28']
if 'bote' in Q: simple('bote', 'Rowboat_1939', ['bote38/t350', 'bote38/t351', 'bote38/t352'], 'Rowboat')
if 'mauser' in Q: simple('mauser', 'Mauser_1891', ['mauser91/t340', 'mauser91/t341', 'mauser91/t342'], 'Mauser1891')
if 'halcon' in Q: simple('halcon', 'Halcon_ML63', ['paraca_arma/t320', 'paraca_arma/t321', 'paraca_arma/t322'], 'HalconML63', True)
if 'p28' in Q: p28()
