#!/usr/bin/env python3
"""Segunda tanda de modelos gratuitos de Sketchfab (CC-BY; autores en docs/CREDITOS_MODELOS.md): nieve, pueblo y arboleda -> assets/nieve, assets/pueblo, assets/arboleda.
   Uso: python3 -I tools/sketchfab.py DIR [nieve|pueblo|arboleda]   con DIR/<clave>/<clave>.glb (los uid están en DESCARGA)."""
import os, sys, json, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ)
from leer_glb import glb
DESCARGA = {'pinos': '6c588ea426904f0b91a9f1f3081014bf', 'choza': '857c02ab61834df8a8d125ccce6fec2a', 'rocanieve': 'ec1bd62ca9c64d65960e48d36bb91cfe', 'montana': '715f6b08d53c43e9a03eb6d9bb729b25', 'trineo': '6f521686830b42728a1b9bf300a2e62a', 'estufa': '550ce37a358e4057909337113a022a32', 'roca': '395d76f9641340fb8593d032f5701394', 'arboles': '5ff5a51e74324845a4e4905f182dfb2b', 'camion38': '1986239266ee44c788fd6effe4055704', 'forda': '7c5b1727026b407baa67a10ba9e2be23', 'iglesia': 'c6cb2b84c399478fac07049c0c03e023', 'deposito': 'b9b3c1486c9e435c919ac16fa4845554', 'postes': 'fb4e9f629d6b41cdbbc28c47dc0deec2', 'escombros': 'c7544d9183c24ed3a716f8255536afa8', 'crateres': 'dd2790b20cc84d779c59cf031ce5351c', 'casamata': '65a0b82826f440d9aef3181946881c2b', 'gaviotas': '73aed843190a4dfda55f2b65cc0f8d63', 'madsen': 'd1ffde544e9345c490037a5e84bd9cc4', 'telefono': 'bccb73645bfa4925b76d4d52a5be3711', 'farol': 'be7f2451597e49f1906afce8805128ab', 'guitarra': 'c0ae96b52bed4f5791cf6cea9f213694', 'cama': '3b2ccb0cc5fc4dda8c929300ccd3d49c'}
D = sys.argv[1]; QUE = sys.argv[2:] or ['nieve', 'pueblo', 'arboleda']; X, Y, Z = np.eye(3); I3 = (X, Y, Z); r = lambda a, b: list(range(a, b))
VID = (46, 54, 58)
# nombre: archivo, mallas (lista, o {cupo: mallas} para reducir por separado), ejes, (medida, eje), triángulos, textura por metro, tono; tin: tinte por material; nie: nieve en lo que mira para arriba; cen: centrado también en alto
T = {'nieve': (69, {
  'q_choza': dict(f='choza', m={44: [0], 48: [2], 2: [3], **{(56, i): [i] for i in list(range(4, 40, 2)) + [40, 42, 44, 45, 46, 47]}, **{(16, i): [i] for i in list(range(5, 41, 2)) + [41, 43]}, 22: [48], 900: [49], 72: [50], 54.: [52]}, e=I3, t=(8.45, 0), d=.42, tin={'mSnow': (236, 242, 250)}),
  'q_choza_p': dict(f='choza', m=[1], e=I3, t=(1.08, 0), tri=12, d=.8),
  'q_nieve': dict(f='rocanieve', e=I3, t=(4, 0), tri=520, d=.55), 'q_roca': dict(f='roca', e=I3, t=(5, 0), tri=420, d=.34), 'q_roca_n': dict(f='roca', e=I3, t=(5, 0), tri=420, d=.34, nie=.62),
  'q_montana': dict(f='montana', e=I3, t=(170, 0), tri=1500, d=.0135), 'q_trineo': dict(f='trineo', e=I3, t=(1.75, 2), tri=1000, d=.8, par=1e-3), 'q_estufa': dict(f='estufa', e=I3, t=(1.15, 1), tri=760, d=1.2, luz=1.25, par=5e-4),
  'q_farol': dict(f='farol', e=I3, t=(.34, 1), tri=700, d=2.2, par=2e-4), 'q_guitarra': dict(f='guitarra', e=I3, t=(1.02, 1), tri=267, d=1.6), 'q_telefono': dict(f='telefono', e=I3, t=(.3, 0), tri=1100, d=2.4, luz=1.5, par=4e-4),
  'q_cama': dict(f='cama', e=I3, t=(1.95, 2), tri=1500, d=.75), 'q_madsen': dict(f='madsen', e=(X, -Z, Y), t=(1.14, 2), tri=1700, d=1.9, luz=.8, tin={'Material.005': (96, 62, 38)}, rejilla=1),
  'q_gaviota': dict(f='gaviotas', piel=1, e=I3, t=(1.25, 0), tri=199, d=.7)}),
 'pueblo': (70, {
  'q_deposito': dict(f='deposito', e=I3, t=(24.3, 2), m={705: [0], 2300: [1], 700: [2]}, d=.2, par=5e-3), 'q_iglesia': dict(f='iglesia', e=(Z, Y, -X), t=(12.6, 0), tri=3000, d=.12, par=2e-3, tin={'Material.001': (232, 228, 216), 'Material.014': (232, 228, 216), 'Material.013': (176, 128, 44)}),
  'q_camion': dict(f='camion38', m=[i for i in range(38) if not 20 <= i <= 27 and i != 4], e=I3, t=(5.88, 2), tri=4200, d=.62, par=5e-4, tin={'van_paint_2': (92, 98, 84), 'Glass': VID, 'paint2': (44, 46, 44), 'white': (70, 66, 60), 'interior': (40, 38, 36)}),
  'q_camion_r': dict(f='camion38', m=[22, 23], e=I3, t=(.89, 1), tri=340, d=1, cen=1, par=1e-3), 'q_ford': dict(f='forda', m=[i for i in range(59) if not 36 <= i <= 39 and not 41 <= i <= 52], e=I3, t=(3.92, 2), tri=4400, d=.7, par=5e-4, tin={'body_1': (52, 66, 74), 'body_2': (26, 27, 29), 'glass': VID, 'tyre': (30, 30, 31), 'metal': (168, 168, 164), 'chassis': (44, 44, 44)}),
  'q_ford_r': dict(f='forda', m=[45, 46, 47, 48], e=I3, t=(.832, 1), tri=560, d=1, cen=1, par=1e-3, tin={'tyre': (32, 32, 33), 'white_wall': (44, 44, 44), 'spokes': (188, 160, 112), 'metal': (168, 168, 164)}),
  'q_casamata': dict(f='casamata', e=I3, t=(4.6, 0), tri=560, d=.5), 'q_tejas': dict(f='escombros', e=I3, t=(5.4, 0), tri=1100, d=.5), 'q_crater': dict(f='crateres', m=[10], e=I3, t=(5, 0), tri=182, d=.5), 'q_crater2': dict(f='crateres', m=[13], e=I3, t=(5, 0), tri=182, d=.5),
  'q_poste': dict(f='postes', m=[19, 21, 22, 23, 24, 25, 26, 35], e=I3, t=(7.6, 1), tri=380, d=.5, tin={'bark_brown_01.001': (112, 96, 80)})})}
def partes(V0, tri, paso):   # reduce cada parte conexa con su cupo, según su superficie: así no se pierden las chicas
    from horno import reduce
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, inv = np.unique(np.round(V0.reshape(-1, 3) / paso).astype(np.int64), axis=0, return_inverse=True); F = inv.reshape(-1, 3); n = F.max() + 1; g = coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (n, n)); c = connected_components(g, False)[1][F[:, 0]]
    ar = np.bincount(c, np.linalg.norm(np.cross(V0[:, 1] - V0[:, 0], V0[:, 2] - V0[:, 0]), axis=1) / 2); nu = np.bincount(c); w = ar ** .62; cu = np.minimum(nu, np.maximum(12, tri * w / w.sum())); V, Q, v0 = [], [], 0
    for _ in range(6): so = tri - cu.sum(); li = cu < nu; cu = np.where(li, np.minimum(nu, np.maximum(12, cu + so * w / max(w[li].sum(), 1e-9))), cu) if so > 0 and li.any() else cu
    orden = np.argsort(c, kind='stable'); cor = np.r_[0, np.cumsum(nu)]
    for i in range(len(nu)):
        if ar[i] < ar.sum() * 2e-5: continue
        a, b = reduce(V0[orden[cor[i]:cor[i + 1]]], int(cu[i]), paso); V.append(a); Q.append(b + v0); v0 += len(a)
    return np.concatenate(V), np.concatenate(Q)
def capa(k):
    from horno import Horno, muestras, reduce
    tex, G = T[k]; H = Horno(os.path.join(os.path.dirname(AQ), 'assets', k), tex)
    for n, g in G.items():
        O, j = glb('%s/%s/%s.glb' % (D, g['f'], g['f']))
        if g.get('piel'):   # posición de reposo, sin el esqueleto
            a = j['meshes'][0]['primitives'][0]['attributes']['POSITION']; b = open('%s/%s/%s.glb' % (D, g['f'], g['f']), 'rb').read(); L = int.from_bytes(b[12:16], 'little'); q = j['accessors'][a]; v = j['bufferViews'][q['bufferView']]; P = np.lib.stride_tricks.as_strided(np.frombuffer(b[28 + L:], 'u1', (q['count'] - 1) * v.get('byteStride', 12) + 12, v.get('byteOffset', 0) + q.get('byteOffset', 0)), (q['count'], 12), (v.get('byteStride', 12), 1)).copy().view('<f4').astype(float); O = [(O[0][0], P) + O[0][2:]]
        m = g.get('m'); sel = [i for l in m.values() for i in l] if isinstance(m, dict) else m if m is not None else list(range(len(O))); O = [O[i] for i in sel]; R = np.array(g['e']); assert np.linalg.det(R) > 0, n
        V0 = np.concatenate([(o[1] @ R.T)[o[3]] for o in O]); lo, hi = V0.reshape(-1, 3).min(0), V0.reshape(-1, 3).max(0); med, e = g['t']; s = med / (hi - lo)[e]; base = np.array([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2 if g.get('cen') else lo[1], (lo[2] + hi[2]) / 2])
        if n in ('q_choza', 'q_choza_p'): s = .9; base = np.zeros(3) if n == 'q_choza' else np.array([lo[0], 0, (lo[2] + hi[2]) / 2])   # la puerta gira sobre su bisagra
        if n in ('q_camion', 'q_ford'): base[1] = -.09 if n == 'q_camion' else -.41; print('  origen', n, base.round(3), s)   # el piso lo dan las ruedas
        if n == 'q_madsen': base = np.array([0, -560, 700.])
        if n == 'q_gaviota': base = np.zeros(3)
        V0 = (V0 - base) * s; UV = np.concatenate([o[2][o[3]] for o in O]); mi = np.concatenate([np.full(len(o[3]), i) for i, o in enumerate(O)]); tin, luz = g.get('tin', {}), np.array(g.get('luz', 1.)); NN = np.cross(V0[:, 1] - V0[:, 0], V0[:, 2] - V0[:, 0]); NN /= np.maximum(np.linalg.norm(NN, axis=1), 1e-12)[:, None]
        def col(t, b):
            u = np.einsum('ij,ijk->ik', b, UV[t]); C = np.zeros((len(t), 3))
            for i, o in enumerate(O):
                a = mi[t] == i; nm, c, im, _ = o[4]
                if nm in tin: C[a] = tin[nm]
                elif im is None: C[a] = c
                else: h, w = im.shape[:2]; C[a] = im[np.minimum((u[a, 1] % 1 * h).astype(int), h - 1), np.minimum((u[a, 0] % 1 * w).astype(int), w - 1), :3] * c / 255
            C = C * luz
            if g.get('nie'): p = np.einsum('ij,ijk->ik', b, V0[t]); f = np.clip((NN[t, 1] + .16 * np.sin(p[:, 0] * 3.1 + p[:, 2] * 2.3) + .1 * np.sin(p[:, 2] * 7.7) - g['nie']) / .16, 0, 1)[:, None]; C = C * (1 - f) + np.array([232, 238, 247]) * f
            return np.clip(C, 0, 255)
        sp, sn, c = muestras(V0, col, 300000 if k == 'pueblo' else 220000); paso = med * 1e-5 if not g.get('rejilla') else 2e-5
        if isinstance(m, dict):
            V, F, v0, q = [], [], 0, 0
            for cu, l in m.items(): a, b = (partes if g.get('par') else reduce)(V0[(mi >= q) & (mi < q + len(l))], cu[0] if isinstance(cu, tuple) else cu, g.get('par') or paso); V.append(a); F.append(b + v0); v0 += len(a); q += len(l)
            V, F = np.concatenate(V), np.concatenate(F)
        elif g.get('par'): V, F = partes(V0, g['tri'], g['par'])
        else: V, F = reduce(V0, g['tri'], paso)
        H.pon(n, V, F, sp, sn, c, g['d']); print(n, len(V0), '->', len(F), 'desde', V.min(0).round(2), 'hasta', V.max(0).round(2), flush=True)
    H.hornea(); H.guarda()
def arboleda():   # copas de planos cruzados con recorte: van con su propia textura con transparencia
    from PIL import Image
    sal = os.path.join(os.path.dirname(AQ), 'assets', 'arboleda'); os.makedirs(sal, exist_ok=True); B, M = b'', {}
    def mete(a): nonlocal B; o = len(B); b = a.tobytes(); B += b + b'\0' * (-len(b) % 12); return o
    for f, tex, L, med, q in (('pinos', 71, {'q_pino1': 1, 'q_pino2': 0, 'q_pino3': 2}, {'q_pino1': 13, 'q_pino2': 8.4, 'q_pino3': 10}, 82), ('arboles', 72, {'q_abeto1': 3, 'q_abeto2': 2, 'q_conifera': 7, 'q_alamo': 1, 'q_mata': 10}, {'q_abeto1': 15, 'q_abeto2': 11, 'q_conifera': 16, 'q_alamo': 13, 'q_mata': 1.7}, 72)):
        O, _ = glb('%s/%s/%s.glb' % (D, f, f)); im = O[0][4][2]; A = im[..., 3] > 100; C = np.where(A[..., None], im[..., :3], 0); ll = A.copy()
        for _ in range(16):   # corre el color hacia afuera del recorte, así no queda borde claro
            S = sum(np.roll(C * ll[..., None], d, (0, 1)) for d in ((0, 1), (0, -1), (1, 0), (-1, 0))); c = sum(np.roll(ll, d, (0, 1)).astype(float) for d in ((0, 1), (0, -1), (1, 0), (-1, 0))); nu = ~ll & (c > 0); C[nu] = S[nu] / c[nu][:, None]; ll |= nu
        C[~ll] = C[ll].mean(0); Image.fromarray(np.dstack([np.clip(C * (1.0 if f == 'pinos' else 1.25), 0, 255), im[..., 3]]).astype('u1'), 'RGBA').save(sal + '/t%d.webp' % tex, quality=q, method=6)
        for n, i in L.items():
            _, P, U, F, _ = O[i]; P = P - np.array([(P[:, 0].min() + P[:, 0].max()) / 2, P[:, 1].min(), (P[:, 2].min() + P[:, 2].max()) / 2]); P *= med[n] / P[:, 1].max(); N = P * np.array([1, 0, 1]); N /= np.maximum(np.linalg.norm(N, axis=1), .05)[:, None]; N = N * .55 + np.array([0, .75, 0]); N /= np.linalg.norm(N, axis=1)[:, None]
            F = np.concatenate([F, F[:, ::-1]]); lo = P.min(0); es = np.maximum(np.ptp(P, 0), 1e-6); um = float(np.abs(U).max()) + 1; V = U.copy(); V[:, 1] = 1 - V[:, 1]; um = max(1., float(np.abs(V).max()))
            M[n] = {'p': [{'n': 'raiz', 'pa': None, 't': [0, 0, 0], 'q': [0, 0, 0, 1], 'm': [{'m': 't%d' % tex, 'n': len(P), 'k': F.size, 'lo': [round(float(x), 5) for x in lo], 'es': [round(float(x), 6) for x in es], 'P': mete(np.round((P - lo) / es * 65535).astype('<u2')), 'N': mete(np.round(N * 127).astype('i1')), 'C': mete(np.full((len(P), 3), 255, 'u1')), 'I': mete(F.astype('<u2')), 'U': mete(np.round(V / um * 32767).astype('<i2')), 'um': um}]}], 'tri': len(F)}; print(n, len(F), 'tri', es.round(1))
    open(sal + '/arboleda.bin', 'wb').write(B); json.dump(M, open(sal + '/arboleda.json', 'w'), separators=(',', ':')); print('bin', len(B), [(f, os.path.getsize(sal + '/' + f)) for f in os.listdir(sal)])
for k in QUE: arboleda() if k == 'arboleda' else capa(k)
