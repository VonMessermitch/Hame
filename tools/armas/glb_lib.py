# -*- coding: utf-8 -*-
"""Utilidades mínimas para leer y escribir GLB (glTF 2.0 binario). Solo numpy.
Lo usa tools/armas/convertir_c10_22.py."""
import json, struct
import numpy as np

CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def leer_glb(ruta):
    d = open(ruta, 'rb').read()
    assert d[:4] == b'glTF'
    pos = 12
    j = None
    binario = b''
    while pos < len(d):
        ln, tp = struct.unpack('<II', d[pos:pos + 8])
        ch = d[pos + 8:pos + 8 + ln]
        if tp == 0x4E4F534A:
            j = json.loads(ch)
        elif tp == 0x004E4942:
            binario = ch
        pos += 8 + ln
    return j, binario


def accesor(j, b, i):
    a = j['accessors'][i]
    bv = j['bufferViews'][a['bufferView']]
    n = NC[a['type']]
    dt = np.dtype(CT[a['componentType']])
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    st = bv.get('byteStride', n * dt.itemsize)
    cnt = a['count']
    if st == n * dt.itemsize:
        arr = np.frombuffer(b, dtype=dt, count=cnt * n, offset=off).reshape(cnt, n)
    else:
        arr = np.zeros((cnt, n), dt)
        for k in range(cnt):
            arr[k] = np.frombuffer(b, dtype=dt, count=n, offset=off + k * st)
    return arr.copy()


def imagen_bytes(j, b, i):
    bv = j['bufferViews'][j['images'][i]['bufferView']]
    o = bv.get('byteOffset', 0)
    return b[o:o + bv['byteLength']]


def matriz_nodo(n):
    if 'matrix' in n:
        return np.array(n['matrix'], dtype=np.float64).reshape(4, 4).T
    t = np.array(n.get('translation', [0, 0, 0]), dtype=np.float64)
    x, y, z, w = n.get('rotation', [0, 0, 0, 1])
    s = n.get('scale', [1, 1, 1])
    R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    M = np.eye(4)
    M[:3, :3] = R * np.array(s)
    M[:3, 3] = t
    return M


def mallas_mundo(j, b):
    """Lista de dicts {nombre, pos, nor, tan, uv, idx} en espacio mundo de la escena.
    «nombre» es el nombre del nodo padre de la malla (Sketchfab pone ahí el número de pieza)."""
    res = []

    def rec(i, M, nombre_padre):
        n = j['nodes'][i]
        W = M @ matriz_nodo(n)
        if 'mesh' in n:
            pr = j['meshes'][n['mesh']]['primitives'][0]
            at = pr['attributes']
            pos = accesor(j, b, at['POSITION']).astype(np.float64)
            nor = accesor(j, b, at['NORMAL']).astype(np.float64)
            tan = accesor(j, b, at['TANGENT']).astype(np.float64) if 'TANGENT' in at else None
            uv = accesor(j, b, at['TEXCOORD_0']).astype(np.float64) if 'TEXCOORD_0' in at else None
            idx = accesor(j, b, pr['indices']).reshape(-1).astype(np.uint32)
            R = W[:3, :3]
            posw = pos @ R.T + W[:3, 3]
            norw = nor @ np.linalg.inv(R).T
            norw /= np.linalg.norm(norw, axis=1, keepdims=True) + 1e-12
            tanw = None
            if tan is not None:
                tw = tan[:, :3] @ R.T
                tw /= np.linalg.norm(tw, axis=1, keepdims=True) + 1e-12
                tanw = np.concatenate([tw, tan[:, 3:4]], axis=1)
            if np.linalg.det(R) < 0:
                idx = idx.reshape(-1, 3)[:, ::-1].reshape(-1).copy()
            res.append(dict(nombre=nombre_padre, pos=posw, nor=norw, tan=tanw, uv=uv, idx=idx, mesh=n['mesh'], mat=pr.get('material'), nodo=n.get('name')))
        for c in n.get('children', []):
            rec(c, W, n.get('name') if 'mesh' not in n and n.get('name', '').isdigit() else nombre_padre)

    for r in j['scenes'][j['scene']]['nodes']:
        rec(r, np.eye(4), None)
    return res


def escribir_glb(ruta, j, trozos):
    """Un solo buffer: los bufferViews de j ya deben apuntar a offsets dentro de b''.join(trozos)."""
    binario = b''.join(trozos)
    j = dict(j)
    j['buffers'] = [{'byteLength': len(binario)}]
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    binario += b'\0' * ((4 - len(binario) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(binario)
    with open(ruta, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
        f.write(struct.pack('<II', len(binario), 0x004E4942) + binario)
