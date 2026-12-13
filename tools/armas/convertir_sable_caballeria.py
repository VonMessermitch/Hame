# -*- coding: utf-8 -*-
"""
Sable de caballería (modelo «Cavalry Saber - WW1 Sabre Sword» de Janovich, Sketchfab, CC-BY 4.0;
ver docs/CREDITOS_MODELOS.md) convertido a GLB de juego.

Uso (desde la raíz del repo):   python3 tools/armas/convertir_sable_caballeria.py
Entrada : assets/models/weapons/fuente/sable_caballeria_fuente.glb
Salida  : assets/models/weapons/sable_caballeria.glb

 - Dos nodos: «sable» (hoja + guarnición + puño, una malla) y «vaina» (vaina + abrazaderas + correas, una malla).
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
VAINA = {0, 1, 5}       # Clips, Straps, Scabbard


def pca(p):
    c = p.mean(0)
    w, v = np.linalg.eigh(np.cov((p - c).T))
    return c, v[:, -1]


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

    partes = {'sable': (juntar(SABLE, 0), 1), 'vaina': (juntar(VAINA, dv), 0)}   # material fuente: 0 vaina, 1 sable

    out = {'asset': {'version': '2.0', 'generator': 'tools/armas/convertir_sable_caballeria.py',
                     'copyright': 'Basado en «Cavalry Saber - WW1 Sabre Sword» de Janovich (Sketchfab), CC BY 4.0, modificado'},
           'scene': 0, 'scenes': [{'nodes': [0, 1]}], 'nodes': [], 'meshes': [], 'materials': [], 'textures': [],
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
    main()
