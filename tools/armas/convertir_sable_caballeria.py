# -*- coding: utf-8 -*-
"""
Sable de caballería (modelo «Cavalry Saber - WW1 Sabre Sword» de Janovich, Sketchfab, CC-BY 4.0;
ver docs/CREDITOS_MODELOS.md) convertido a GLB de juego.

Uso (desde la raíz del repo):   python3 tools/armas/convertir_sable_caballeria.py
Entrada : assets/models/weapons/fuente/sable_caballeria_fuente.glb
Salida  : assets/models/weapons/sable_caballeria.glb
          assets/models/weapons/3p/sable_caballeria_3p.glb  (paso «3p»: separa las correas de la vaina ya simplificada)

Uso del paso 3p (después de tools/armas/convertir_armas_3p.mjs, que une la vaina y las correas porque comparten
material):  python3 tools/armas/convertir_sable_caballeria.py 3p
Cada triángulo de la vaina liviana se asigna a «vaina» o a «correas» según la pieza de la fuente más cercana.

 - Tres nodos: «sable» (hoja + guarnición + puño), «vaina» (la vaina sola) y «correas» (tiros de cuero y presillas
   metálicas de la fuente, nodos Straps y Clips). Vaina y correas comparten material y transformación: el tiro cuelga
   del cinturón y la vaina de las presillas, así que en el juego van juntas (las correas se pueden teñir aparte).
 - Ejes del juego (los mismos del sable procedural de primera persona, sabre32): origen en el centro del puño
   (donde cierra la mano), hoja hacia +Y, guardamano/filo hacia -Z, plano de la hoja en YZ.
 - La vaina queda alineada con la hoja: con el mismo transform que el sable, el sable aparece envainado.
 - Escala: la punta queda a LARGO m del centro del puño.
 - Texturas reducidas para el teléfono (color y normal a 512, metal/rugosidad a 256); sin oclusión.
"""
import os, sys, io, json
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import glb_lib as G

RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
FUENTE = os.path.join(RAIZ, 'assets/models/weapons/fuente/sable_caballeria_fuente.glb')
SALIDA = os.path.join(RAIZ, 'assets/models/weapons/sable_caballeria.glb')
LARGO = 0.93
SABLE = {2, 3, 4}       # handle_metal, Blade, handle_leather
VAINA = {5}             # Scabbard
CORREAS = {0, 1}        # Clips, Straps
SALIDA3P = os.path.join(RAIZ, 'assets/models/weapons/3p/sable_caballeria_3p.glb')


def pca(p):
    c = p.mean(0)
    w, v = np.linalg.eigh(np.cov((p - c).T))
    return c, v[:, -1]


def marco(j, b):
    """mallas de la fuente y la transformación al marco del juego (la misma para sable, vaina y correas)"""
    ms = G.mallas_mundo(j, b)
    by = {m['mesh']: m for m in ms}
    c, _ = pca(by[4]['pos'])
    hoja = by[3]['pos']
    tip = hoja[np.argmax(np.linalg.norm(hoja - c, axis=1))]
    Y = (tip - c) / np.linalg.norm(tip - c)
    bow = by[2]['pos'].mean(0) - c
    bow -= Y * bow.dot(Y)
    Z = -bow / np.linalg.norm(bow)
    X = np.cross(Y, Z); X /= np.linalg.norm(X); Z = np.cross(X, Y)
    R = np.stack([X, Y, Z])
    esc = LARGO / np.linalg.norm(tip - c)
    dv = by[3]['pos'].mean(0) - by[5]['pos'].mean(0)
    dv -= Y * dv.dot(Y)
    return by, lambda k: ((by[k]['pos'] + dv - c) @ R.T) * esc


def paso_3p():
    """separa «correas» de «vaina» en el GLB liviano de tercera persona, sin tocar geometría ni texturas"""
    j, b = G.leer_glb(FUENTE)
    by, conv = marco(j, b)
    ref = [np.concatenate([conv(k) for k in sorted(VAINA)]), np.concatenate([conv(k) for k in sorted(CORREAS)])]
    j3, b3 = G.leer_glb(SALIDA3P)
    if any(n.get('name') == 'correas' for n in j3['nodes']):
        print('3p: ya tiene correas'); return
    iv = next(i for i, n in enumerate(j3['nodes']) if n.get('name') == 'vaina')
    mv = j3['meshes'][j3['nodes'][iv]['mesh']]['primitives'][0]
    P = G.accesor(j3, b3, mv['attributes']['POSITION']).astype(np.float32)
    I = G.accesor(j3, b3, mv['indices']).reshape(-1, 3)
    cen = P[I].mean(1)

    def dmin(Q, R):
        out = np.empty(len(Q), np.float32)
        for a in range(0, len(Q), 512):
            out[a:a + 512] = np.sqrt(((Q[a:a + 512, None, :] - R[None, :, :]) ** 2).sum(2)).min(1)
        return out
    es_c = dmin(cen, ref[1]) < dmin(cen, ref[0])
    out = {k: v for k, v in j3.items() if k not in ('buffers',)}
    out['accessors'], out['bufferViews'] = [], []
    trozos, off = [], [0]

    def vista(data, target=None):
        bb = data.tobytes(); bb += b'\0' * ((4 - len(bb) % 4) % 4)
        bv = {'buffer': 0, 'byteOffset': off[0], 'byteLength': len(bb)}
        if target: bv['target'] = target
        out['bufferViews'].append(bv); trozos.append(bb); off[0] += len(bb)
        return len(out['bufferViews']) - 1
    # copia tal cual las vistas de imágenes; los accesores se reescriben
    for im in out['images']:
        bv = j3['bufferViews'][im['bufferView']]
        im['bufferView'] = vista(np.frombuffer(b3, np.uint8, bv['byteLength'], bv.get('byteOffset', 0)))

    def acc(arr, tipo, target):
        a = {'bufferView': vista(arr, target), 'componentType': 5125 if arr.dtype == np.uint32 else 5126,
             'count': int(arr.shape[0]), 'type': tipo}
        if tipo == 'VEC3':
            a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        out['accessors'].append(a)
        return len(out['accessors']) - 1

    def prim(p0, tris):
        at = {k: G.accesor(j3, b3, v).astype(np.float32) for k, v in p0['attributes'].items()}
        idx = I[tris] if tris is not None else G.accesor(j3, b3, p0['indices']).reshape(-1, 3)
        usa = np.unique(idx); mapa = np.full(len(next(iter(at.values()))), -1, np.int64); mapa[usa] = np.arange(len(usa))
        p = {'attributes': {k: acc(np.ascontiguousarray(v[usa]), {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[v.shape[1]], 34962)
                            for k, v in at.items()},
             'indices': acc(mapa[idx].reshape(-1).astype(np.uint32), 'SCALAR', 34963), 'material': p0.get('material')}
        return p
    mallas = []
    for n in j3['nodes']:
        if 'mesh' not in n: continue
        p0 = j3['meshes'][n['mesh']]['primitives'][0]
        if n.get('name') == 'vaina':
            mallas.append(('vaina', prim(p0, ~es_c))); mallas.append(('correas', prim(p0, es_c)))
        else:
            mallas.append((n.get('name'), prim(p0, None)))
    nodos_viejos = {n.get('name'): n for n in j3['nodes']}
    out['meshes'], out['nodes'] = [], []
    for nm, p in mallas:
        out['meshes'].append({'name': nm, 'primitives': [p]})
        nd = {'name': nm, 'mesh': len(out['meshes']) - 1}
        if nm in nodos_viejos and 'extras' in nodos_viejos[nm]: nd['extras'] = nodos_viejos[nm]['extras']
        out['nodes'].append(nd)
    out['scenes'] = [dict(j3['scenes'][0], nodes=list(range(len(out['nodes']))))]
    G.escribir_glb(SALIDA3P, out, trozos)
    print('3p: vaina', int((~es_c).sum()), 'triángulos, correas', int(es_c.sum()), '->', os.path.getsize(SALIDA3P) // 1024, 'KB')


def main():
    j, b = G.leer_glb(FUENTE)
    ms = G.mallas_mundo(j, b)
    by = {m['mesh']: m for m in ms}
    c, _ = pca(by[4]['pos'])                                  # centro del puño
    hoja = by[3]['pos']
    tip = hoja[np.argmax(np.linalg.norm(hoja - c, axis=1))]
    Y = (tip - c) / np.linalg.norm(tip - c)
    bow = by[2]['pos'].mean(0) - c                            # el guardamano cae del lado del filo
    bow -= Y * bow.dot(Y)
    Z = -bow / np.linalg.norm(bow)
    X = np.cross(Y, Z); X /= np.linalg.norm(X); Z = np.cross(X, Y)
    R = np.stack([X, Y, Z])                                   # filas: mundo -> juego
    esc = LARGO / np.linalg.norm(tip - c)
    # desplazamiento de la vaina para que quede sobre la hoja (solo la componente transversal)
    dv = by[3]['pos'].mean(0) - by[5]['pos'].mean(0)
    dv -= Y * dv.dot(Y)

    def conv(m, off):
        p = ((m['pos'] + off - c) @ R.T) * esc
        n = m['nor'] @ R.T
        t = None
        if m['tan'] is not None:
            t = np.concatenate([m['tan'][:, :3] @ R.T, m['tan'][:, 3:4]], 1)
        return p, n, t, m['uv'], m['idx']

    def juntar(ids, off):
        P, N, Tn, U, I, base = [], [], [], [], [], 0
        for k in sorted(ids):
            p, n, t, u, i = conv(by[k], off)
            P.append(p); N.append(n); Tn.append(t); U.append(u); I.append(i + base); base += len(p)
        return (np.concatenate(P).astype(np.float32), np.concatenate(N).astype(np.float32),
                np.concatenate(Tn).astype(np.float32), np.concatenate(U).astype(np.float32),
                np.concatenate(I).astype(np.uint32))

    partes = {'sable': (juntar(SABLE, 0), 1), 'vaina': (juntar(VAINA, dv), 0),
              'correas': (juntar(CORREAS, dv), 0)}        # material fuente: 0 vaina (y correas), 1 sable

    out = {'asset': {'version': '2.0', 'generator': 'tools/armas/convertir_sable_caballeria.py',
                     'copyright': 'Basado en «Cavalry Saber - WW1 Sabre Sword» de Janovich (Sketchfab), CC BY 4.0, modificado'},
           'scene': 0, 'scenes': [{'nodes': [0, 1, 2]}], 'nodes': [], 'meshes': [], 'materials': [], 'textures': [],
           'images': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}],
           'accessors': [], 'bufferViews': []}
    trozos, off = [], [0]

    def vista(data, target=None):
        bb = data.tobytes(); bb += b'\0' * ((4 - len(bb) % 4) % 4)
        bv = {'buffer': 0, 'byteOffset': off[0], 'byteLength': len(bb)}
        if target: bv['target'] = target
        out['bufferViews'].append(bv); trozos.append(bb); off[0] += len(bb)
        return len(out['bufferViews']) - 1

    def acc(arr, tipo, target):
        a = {'bufferView': vista(arr, target), 'componentType': 5125 if arr.dtype == np.uint32 else 5126,
             'count': int(arr.shape[0]), 'type': tipo}
        if tipo == 'VEC3':
            a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        out['accessors'].append(a)
        return len(out['accessors']) - 1

    def imagen(idx_tex, lado, calidad):
        src = j['textures'][idx_tex]['source']
        im = Image.open(io.BytesIO(G.imagen_bytes(j, b, src))).convert('RGB').resize((lado, lado), Image.LANCZOS)
        f = io.BytesIO(); im.save(f, 'JPEG', quality=calidad, optimize=True)
        bvi = vista(np.frombuffer(f.getvalue(), np.uint8))
        out['images'].append({'bufferView': bvi, 'mimeType': 'image/jpeg'})
        out['textures'].append({'sampler': 0, 'source': len(out['images']) - 1})
        return len(out['textures']) - 1

    matmap = {}
    for nombre, ((P, N, Tn, U, I), mf) in partes.items():
        if mf not in matmap:
            m0 = j['materials'][mf]; pbr = m0['pbrMetallicRoughness']
            mat = {'name': nombre, 'pbrMetallicRoughness': {
                'baseColorTexture': {'index': imagen(pbr['baseColorTexture']['index'], 512, 86)},
                'metallicRoughnessTexture': {'index': imagen(pbr['metallicRoughnessTexture']['index'], 256, 85)},
                'metallicFactor': pbr.get('metallicFactor', 1), 'roughnessFactor': pbr.get('roughnessFactor', 1)}}
            if 'normalTexture' in m0:
                mat['normalTexture'] = {'index': imagen(m0['normalTexture']['index'], 512, 90)}
            out['materials'].append(mat); matmap[mf] = len(out['materials']) - 1
        prim = {'attributes': {'POSITION': acc(P, 'VEC3', 34962), 'NORMAL': acc(N, 'VEC3', 34962),
                               'TANGENT': acc(Tn, 'VEC4', 34962), 'TEXCOORD_0': acc(U, 'VEC2', 34962)},
                'indices': acc(I, 'SCALAR', 34963), 'material': matmap[mf]}
        out['meshes'].append({'name': nombre, 'primitives': [prim]})
        out['nodes'].append({'name': nombre, 'mesh': len(out['meshes']) - 1})
        print(nombre, len(P), 'vértices', len(I) // 3, 'triángulos', 'min', P.min(0).round(3), 'max', P.max(0).round(3))

    pu = partes['sable'][0][0]
    out['nodes'][0]['extras'] = {'punta': pu[np.argmax(pu[:, 1])].round(4).tolist()}
    G.escribir_glb(SALIDA, out, trozos)
    print('->', SALIDA, os.path.getsize(SALIDA) // 1024, 'KB')


if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == '3p':
        paso_3p()
    else:
        main()
