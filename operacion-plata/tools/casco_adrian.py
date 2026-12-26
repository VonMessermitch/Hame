#!/usr/bin/env python3
"""Casco Adrian: saca la malla completa de assets/models/helmets/great_war_helmets.glb (Volmet, CC BY 4.0) a src/39c_casco_adrian.js.
   La visera del archivo mira a +X: acá se gira para que mire a +Z, como los soldados. python3 tools/casco_adrian.py"""
import json, struct, base64, os, numpy as np
A = os.path.dirname(os.path.abspath(__file__)) + '/../'; b = open(A + '../assets/models/helmets/great_war_helmets.glb', 'rb').read()
n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
def acc(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]; k = {'VEC3': 3, 'SCALAR': 1}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or np.dtype(t).itemsize * k
    return np.array([np.frombuffer(B, t, k, o + q * st) for q in range(a['count'])])
pr = [m for m in j['meshes'] if 'Adrian' in m['name']][0]['primitives'][0]; P, N = [acc(pr['attributes'][k]).astype(float) for k in ('POSITION', 'NORMAL')]; I = acc(pr['indices']).reshape(-1, 3).astype(int)
m = lambda i: np.array(j['nodes'][i]['matrix']).reshape(4, 4).T
W = m(0) @ m(1) @ m([k for k, q in enumerate(j['nodes']) if q.get('name') == 'Adrian'][0]); P = (W @ np.c_[P, np.ones(len(P))].T).T[:, :3]; N = N @ np.linalg.inv(W[:3, :3])
g = lambda q: np.c_[-q[:, 2], q[:, 1], q[:, 0]]; P, N = g(P), g(N)
Q = np.round(P * 1e5).astype(int); U, inv = np.unique(Q, axis=0, return_inverse=True); inv = inv.ravel(); T = []
for t in I:
    a, c, d = P[t]; f = np.cross(c - a, d - a); q = inv[t]
    if len(set(q)) < 3: continue
    T.append(q if f @ N[t].sum(0) >= 0 else q[[0, 2, 1]])
e = lambda a, t: base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
open(A + 'src/39c_casco_adrian.js', 'w').write("/* CASCO ADRIAN · malla completa de «Great War helmets», de Volmet (CC BY 4.0). Generado por tools/casco_adrian.py: no editar a mano */\n'use strict';\nconst ADRIAN = { p: '" + e(U, '<i2') + "', i: '" + e(T, '<u2') + "' };\n")
print('vértices', len(U), 'triángulos', len(T), 'límites', U.min(0) / 1e5, U.max(0) / 1e5)
