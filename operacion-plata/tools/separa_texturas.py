#!/usr/bin/env python3
"""Saca del GLB las texturas más pesadas a archivos sueltos (URI relativa, glTF estándar) hasta que entre en el límite de GitHub (100 MB por archivo). No recomprime nada: los bytes son los mismos.
   python3 -I tools/separa_texturas.py ENTRADA.glb CARPETA_SALIDA nombre [MB]"""
import sys, json, struct
b = open(sys.argv[1], 'rb').read(); S, N = sys.argv[2:4]; T = float((sys.argv + ['90'])[4]) * 1e6; n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; V = j['bufferViews']; tot = len(b); fuera = {}
for i, g in sorted(enumerate(j['images']), key=lambda x: -V[x[1]['bufferView']]['byteLength']):
    if tot <= T: break
    v = V[g['bufferView']]; u = '%s_%d.%s' % (N, i, g['mimeType'].split('/')[1]); open(S + '/' + u, 'wb').write(B[v.get('byteOffset', 0):][:v['byteLength']]); fuera[g.pop('bufferView')] = 1; g['uri'] = u; g.pop('mimeType'); tot -= v['byteLength']; print(u, v['byteLength'])
C, W, M = [], [], {}; o = 0
for i, v in enumerate(V):
    if i in fuera: continue
    d = B[v.get('byteOffset', 0):][:v['byteLength']]; M[i] = len(W); W.append({**v, 'byteOffset': o}); d += b'\0' * (-len(d) % 4); C.append(d); o += len(d)
def re(q):
    if isinstance(q, dict):
        for k, v in q.items():
            if k == 'bufferView': q[k] = M[v]
            else: re(v)
    elif isinstance(q, list): [re(v) for v in q]
j['bufferViews'] = W; re({k: v for k, v in j.items() if k != 'bufferViews'}); j['buffers'][0]['byteLength'] = o; h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
open('%s/%s.glb' % (S, N), 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + o) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', o, b'BIN\0') + b''.join(C)); print(N, 28 + len(h) + o)
