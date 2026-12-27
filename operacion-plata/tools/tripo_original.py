#!/usr/bin/env python3
"""Planchas de Tripo en su calidad original -> modelos/tripo_*.glb: cada pieza con toda su malla y la textura tal cual salió, en el mismo lugar, medida y orientación que la copia liviana.
   python3 -I tools/tripo_original.py plancha|formosa|ciudad|arg|uru  DIR  plancha_original.glb      (DIR: lo que deja tools/plancha_leer.cjs)
   Reusa las cuentas de tools/plancha.py y tools/equipo.py: corre solo la parte que ubica cada pieza y se queda con la malla entera antes de reducirla."""
import json, os, re, struct, sys, types, numpy as np
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); QUE, D, GLB = sys.argv[1:4]
for m in ('xatlas', 'fast_simplification'):   # no hacen falta: ni se reduce ni se rehace la textura
    x = types.ModuleType(m); x.Atlas = lambda: types.SimpleNamespace(add_mesh=lambda *a: 0); x.simplify = lambda V, F, **k: (V, F); sys.modules[m] = x
eq = QUE in ('arg', 'uru'); s = open(A + '/tools/%s.py' % ('equipo' if eq else 'plancha'), encoding='utf-8').read(); s = s[:s.index('po = xatlas.PackOptions()')]
ob = '    N = np.cross(H[:, 1] - H[:, 0], H[:, 2] - H[:, 0]); ar'; assert s.count(ob) == 1
s = s.replace(ob, '    SACA(k, F, H, (1.12, 1.06, .96))\n' + ob if eq else '    SACA(k, F, H, np.array(TONO.get(k, (1.04, 1, .93) if FOR else (1.06, .97, .85))) * luz)\n' + ob)
s = re.sub(r'900000|1600000', '10', s); P0 = np.fromfile(D + '/pos.f32', 'f4').reshape(-1, 3).astype(float); NO = np.fromfile(D + '/nor.f32', 'f4').reshape(-1, 3).astype(float); UV0 = np.fromfile(D + '/uv.f32', 'f4').reshape(-1, 2); L = []
def SACA(k, F, H, luz):
    v, i = np.unique(F, return_inverse=True); q = P0[F.ravel()]; h = H.reshape(-1, 3); M, r, *_ = np.linalg.lstsq(np.c_[q, np.ones(len(q))], h, rcond=None); e = np.abs(np.c_[q, np.ones(len(q))] @ M - h).max(); assert e < 1e-4, (k, e)
    n = NO[v] @ np.linalg.inv(M[:3]).T; n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]; f = i.reshape(-1, 3); f = f if np.linalg.det(M[:3]) > 0 else f[:, ::-1]; L.append((k, (np.c_[P0[v], np.ones(len(v))] @ M).astype('<f4'), n.astype('<f4'), UV0[v].astype('<f4'), f.astype('<u4').ravel(), [round(float(x), 4) for x in np.broadcast_to(luz, 3)]))
sys.argv = ['x', D] + ([QUE] if eq else [QUE] if QUE in ('formosa', 'ciudad') else []); exec(compile(s, 'plancha', 'exec'), {'__name__': 'x', '__file__': A + '/tools/x.py', 'SACA': SACA})
b = open(GLB, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bv = j['bufferViews'][j['images'][0]['bufferView']]; o = 28 + n + bv.get('byteOffset', 0); tex = b[o:o + bv['byteLength']]; assert tex[:2] == b'\xff\xd8'
B = b''; V = []; AC = []; ME = []; ND = []; MA = []
def mete(a, tipo=None, comp=5126, t=0, mm=0):
    global B
    d = a if isinstance(a, bytes) else a.tobytes(); V.append(dict(buffer=0, byteOffset=len(B), byteLength=len(d), **({'target': t} if t else {}))); B += d + b'\0' * (-len(d) % 4)
    if tipo: AC.append(dict(bufferView=len(V) - 1, componentType=comp, count=len(a), type=tipo, **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})))
    return len(AC) - 1
nom = 'tripo_' + {'plancha': 'ruinas', 'formosa': 'formosa', 'ciudad': 'ciudad', 'arg': 'equipo_arg', 'uru': 'equipo_uru'}[QUE]; tab = {}
for q, (k, P, N, U, I, luz) in enumerate(L):
    at = dict(POSITION=mete(P, 'VEC3', t=34962, mm=1), NORMAL=mete(N, 'VEC3', t=34962), TEXCOORD_0=mete(U, 'VEC2', t=34962)); ME.append(dict(name=k, primitives=[dict(attributes=at, indices=mete(I, 'SCALAR', 5125, 34963), material=q)])); ND.append(dict(name=k, mesh=q)); MA.append(dict(name=k, doubleSided=False, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.9)))
    tab[k] = dict(f=nom, m=[q], e=[[1, 0, 0], [0, 1, 0], [0, 0, 1]], s=1, b=[0, 0, 0], luz=luz, ent=1); print(k, len(I) // 3, luz)
mete(tex); J = dict(asset=dict(version='2.0', generator='tools/tripo_original.py'), scene=0, scenes=[dict(nodes=list(range(len(ND))))], nodes=ND, meshes=ME, materials=MA, textures=[dict(source=0, sampler=0)], samplers=[dict(magFilter=9729, minFilter=9987)], images=[dict(mimeType='image/jpeg', bufferView=len(V) - 1)], accessors=AC, bufferViews=V, buffers=[dict(byteLength=len(B))])
h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(A + '/modelos/%s.glb' % nom, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(B)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(B), b'BIN\0') + B)
if eq: tab = {nom[6:]: dict(f=nom, kit='eu'[QUE == 'uru'], luz=L[0][5], ent=1)}
p = A + '/assets/tripo.json'; t = json.load(open(p)) if os.path.exists(p) else {}; t = {k: v for k, v in t.items() if v['f'] != nom}; t.update(tab); json.dump(t, open(p, 'w'), separators=(',', ':')); print(nom, round((28 + len(h) + len(B)) / 1e6, 1), 'MB', sum(len(x[4]) for x in L) // 3, 'tri')
