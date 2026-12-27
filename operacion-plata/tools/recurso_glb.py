#!/usr/bin/env python3
"""Pasa modelos del formato del juego (.bin + .json) a .glb suelto, con su lámina adentro, para guardarlos como recurso.
   Uso: python3 tools/recurso_glb.py assets/CARPETA/BASE MODELO SALIDA.glb [y0]      (y0: altura que se resta, para llevar el origen a la base)"""
import sys, os, io, json, struct
import numpy as np
from PIL import Image
base, mod, sal = sys.argv[1:4]; y0 = float(sys.argv[4]) if len(sys.argv) > 4 else 0
if os.path.exists(sal): sys.exit('ya existe, no se pisa: ' + sal)
J = json.load(open(base + '.json'))[mod]; B = open(base + '.bin', 'rb').read(); m = J['p'][0]['m'][0]; n = m['n']; D = os.path.dirname(base)
lee = lambda t, o, k: np.frombuffer(B, t, k, m[o])
P = (np.array(m['lo']) + lee('<u2', 'P', n * 3).reshape(-1, 3) / 65535 * np.array(m['es']) - (0, y0, 0)).astype('<f4'); N = lee('i1', 'N', n * 3).reshape(-1, 3).astype('f4'); N = (N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6)).astype('<f4')
U = (lee('<i2', 'U', n * 2).reshape(-1, 2) / 32767 * m['um']).astype('<f4'); I = lee('<u2', 'I', m['k'])
G = dict(asset=dict(version='2.0', generator='tools/recurso_glb.py'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(name=mod, mesh=0)], accessors=[], bufferViews=[], images=[], textures=[], samplers=[dict(magFilter=9729, minFilter=9987)]); bl = b''
def vista(b, **k):
    global bl; G['bufferViews'].append(dict(buffer=0, byteOffset=len(bl), byteLength=len(b), **k)); bl += b + b'\0' * (-len(b) % 4); return len(G['bufferViews']) - 1
def acc(a, ct, tp, tg, **k): G['accessors'].append(dict(bufferView=vista(a.tobytes(), target=tg), componentType=ct, count=len(a), type=tp, **k)); return len(G['accessors']) - 1
def tex(f): G['images'].append(dict(mimeType='image/jpeg', name=os.path.basename(f), bufferView=vista(open(f, 'rb').read()))); G['textures'].append(dict(sampler=0, source=len(G['images']) - 1)); return len(G['textures']) - 1
U = np.c_[U[:, 0], 1 - U[:, 1]].astype('<f4')   # el juego cuenta la v hacia arriba
A = dict(POSITION=acc(P, 5126, 'VEC3', 34962, min=P.min(0).tolist(), max=P.max(0).tolist()), NORMAL=acc(N, 5126, 'VEC3', 34962), TEXCOORD_0=acc(U, 5126, 'VEC2', 34962)); idx = acc(I, 5123, 'SCALAR', 34963)
mt = dict(name=m['m'], doubleSided=True, pbrMetallicRoughness=dict(baseColorTexture=dict(index=tex('%s/%s.jpg' % (D, m['m']))), metallicFactor=0, roughnessFactor=.9)); nm = {'t330': 't331', 't332': 't333'}.get(m['m'])
if nm: mt['normalTexture'] = dict(index=tex('%s/%s.jpg' % (D, nm)))
G['materials'] = [mt]; G['meshes'] = [dict(name=mod, primitives=[dict(attributes=A, indices=idx, material=0)])]; G['buffers'] = [dict(byteLength=len(bl))]
j = json.dumps(G, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(sal, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(bl)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(bl), b'BIN\0') + bl); print(sal, J['tri'], 'tri', os.path.getsize(sal) // 1024, 'KB')
