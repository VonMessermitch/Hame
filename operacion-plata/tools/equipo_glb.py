#!/usr/bin/env python3
"""Pasa assets/equipo a un GLB con una pieza por nodo:  python3 tools/equipo_glb.py SALIDA.glb arg|uru   (necesita numpy)"""
import json, os, struct, sys
import numpy as np
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'equipo_uru' if sys.argv[2:] == ['uru'] else 'equipo'); M = json.load(open(D + '/equipo.json')); B = open(D + '/equipo.bin', 'rb').read(); im = open(D + ('/t44.jpg' if sys.argv[2:] == ['uru'] else '/t43.jpg'), 'rb').read()
J = dict(asset=dict(version='2.0', generator='equipo_glb.py'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], images=[dict(bufferView=0, mimeType='image/jpeg')], samplers=[dict(magFilter=9729, minFilter=9987)], textures=[dict(source=0, sampler=0)], materials=[dict(name='equipo', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.85))]); o = b''
def v(b, t=None):
    global o
    o += b'\0' * (-len(o) % 4); q = dict(buffer=0, byteOffset=len(o), byteLength=len(b)); o += b
    if t: q['target'] = t
    J['bufferViews'].append(q); return len(J['bufferViews']) - 1
def acc(a, ty, ct, t, **k): J['accessors'].append(dict(bufferView=v(a.tobytes(), t), componentType=ct, count=len(a), type=ty, **k)); return len(J['accessors']) - 1
v(im); x = 0
for k, d in M.items():
    m = d['p'][0]['m'][0]; n = m['n']; r = lambda a, t, c: np.frombuffer(B, t, n * c, m[a]).reshape(n, c)
    P = (np.array(m['lo']) + r('P', '<u2', 3) / 65535 * np.array(m['es'])).astype('<f4'); N = r('N', 'i1', 3) / 127.; N = (N / np.maximum(np.linalg.norm(N, axis=1), 1e-6)[:, None]).astype('<f4'); U = (r('U', '<i2', 2) / 32767).astype('<f4'); U[:, 1] = 1 - U[:, 1]; I = np.frombuffer(B, '<u2', m['k'], m['I'])
    J['meshes'].append(dict(name=k, primitives=[dict(attributes=dict(POSITION=acc(P, 'VEC3', 5126, 34962, min=P.min(0).tolist(), max=P.max(0).tolist()), NORMAL=acc(N, 'VEC3', 5126, 34962), TEXCOORD_0=acc(U, 'VEC2', 5126, 34962)), indices=acc(I, 'SCALAR', 5123, 34963), material=0)])); J['nodes'].append(dict(name=k, mesh=len(J['meshes']) - 1, translation=[round(x, 3), 0, 0])); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1); x += .5
    print('| `%s` | %d | %d | %s |' % (k, d['tri'], m['k2'] // 3, ' × '.join('%.0f' % (q * 100) for q in np.ptp(P, 0))))
o += b'\0' * (-len(o) % 4); J['buffers'] = [dict(byteLength=len(o))]; j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(sys.argv[1], 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(o)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(o), 0x004E4942) + o)
