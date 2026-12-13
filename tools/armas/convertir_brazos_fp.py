# -*- coding: utf-8 -*-
"""
Brazos y manos de primera persona: «First Person arms» de DJMaesen (Sketchfab, CC-BY 4.0;
ver docs/CREDITOS_MODELOS.md) convertido a GLB de juego.

Uso (desde la raíz del repo):   python3 tools/armas/convertir_brazos_fp.py
Entrada : assets/models/weapons/fuente/brazos_fp_fuente.glb
Salida  : assets/models/weapons/brazos_fp.glb        (dos mallas con piel: brazo_R y brazo_L, 19 huesos cada una)
          assets/models/weapons/brazos_fp_mascara.png (mapa de zonas 256 px: R = piel, G = manga, B = guante)

 - El original trae un solo SkinnedMesh con los dos brazos (4246 vértices, 50 huesos, 3 PNG de 1024 px, 0 animaciones).
   Se parte en brazo derecho e izquierdo (cada uno con su esqueleto de 19 huesos con peso; las puntas «4» quedan como nodos
   marcadores para saber dónde acaba cada dedo). Se quitan TANGENT y TEXCOORD_1.
 - Ejes del juego: en metros, adelante = -Z, arriba = +Y, brazo derecho en +X, pose de reposo = la del modelo (brazos abiertos).
 - Textura de color «neutra»: la piel queda como está; manga y guante se pasan a gris de media 120 para que el juego los
   tiña por facción (src/armas/brazos_fp_glb.js). La máscara dice qué zona es cada píxel.
 - Normal 512 px JPEG; se descartan oclusión y metal/rugosidad.
"""
import os, sys, io, json
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import glb_lib as G

RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
FUENTE = os.path.join(RAIZ, 'assets/models/weapons/fuente/brazos_fp_fuente.glb')
SALIDA = os.path.join(RAIZ, 'assets/models/weapons/brazos_fp.glb')
MASCARA = os.path.join(RAIZ, 'assets/models/weapons/brazos_fp_mascara.png')
ESC = 0.01                                   # cm -> m
RT = np.diag([-1.0, 1.0, -1.0])              # modelo (adelante +Z) -> juego (adelante -Z)


def matriz(n):
    return G.matriz_nodo(n)


def mundo_nodos(j):
    W = {}
    def rec(i, M):
        W[i] = M @ matriz(j['nodes'][i])
        for c in j['nodes'][i].get('children', []):
            rec(c, W[i])
    for r in j['scenes'][j['scene']]['nodes']:
        rec(r, np.eye(4))
    return W


def quat(R):
    """matriz 3x3 -> quaternion (x,y,z,w)"""
    m = R
    t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1) * 2; w = .25 * s; x = (m[2, 1] - m[1, 2]) / s; y = (m[0, 2] - m[2, 0]) / s; z = (m[1, 0] - m[0, 1]) / s
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]:
        s = np.sqrt(1 + m[0, 0] - m[1, 1] - m[2, 2]) * 2; w = (m[2, 1] - m[1, 2]) / s; x = .25 * s; y = (m[0, 1] + m[1, 0]) / s; z = (m[0, 2] + m[2, 0]) / s
    elif m[1, 1] > m[2, 2]:
        s = np.sqrt(1 + m[1, 1] - m[0, 0] - m[2, 2]) * 2; w = (m[0, 2] - m[2, 0]) / s; x = (m[0, 1] + m[1, 0]) / s; y = .25 * s; z = (m[1, 2] + m[2, 1]) / s
    else:
        s = np.sqrt(1 + m[2, 2] - m[0, 0] - m[1, 1]) * 2; w = (m[1, 0] - m[0, 1]) / s; x = (m[0, 2] + m[2, 0]) / s; y = (m[1, 2] + m[2, 1]) / s; z = .25 * s
    q = np.array([x, y, z, w]); return q / np.linalg.norm(q)


def jpg(im, q):
    b = io.BytesIO(); im.save(b, 'JPEG', quality=q, optimize=True); return b.getvalue()


def main():
    j, b = G.leer_glb(FUENTE)
    pr = j['meshes'][0]['primitives'][0]; at = pr['attributes']
    pos = G.accesor(j, b, at['POSITION']).astype(np.float64)
    nor = G.accesor(j, b, at['NORMAL']).astype(np.float64)
    uv = G.accesor(j, b, at['TEXCOORD_0']).astype(np.float32)
    ji = G.accesor(j, b, at['JOINTS_0']).astype(int)
    wt = G.accesor(j, b, at['WEIGHTS_0']).astype(np.float64)
    idx = G.accesor(j, b, pr['indices']).reshape(-1, 3).astype(int)
    sk = j['skins'][0]; jn = sk['joints']; names = [j['nodes'][n]['name'] for n in jn]
    IBM = G.accesor(j, b, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(np.float64); BIND = {}
    Wn = mundo_nodos(j)
    # hijos por nodo y nombres
    padre = {}
    for i, n in enumerate(j['nodes']):
        for c in n.get('children', []): padre[c] = i
    # lado dominante por vértice
    dom = ji[np.arange(len(ji)), wt.argmax(1)]
    lado = np.array([0 if names[d].startswith('L_') else 1 for d in dom])

    # ---- textura: neutra + máscara
    imgs = [Image.open(io.BytesIO(G.imagen_bytes(j, b, i))).convert('RGB') for i in range(3)]
    alb = np.asarray(imgs[0]).astype(np.float32)
    H, W = alb.shape[:2]
    lum = (alb[..., 0] * .3 + alb[..., 1] * .59 + alb[..., 2] * .11)
    cálido = ((alb[..., 0] - alb[..., 2]) > 22) & (alb[..., 0] > 70)
    yy, xx = np.mgrid[0:H, 0:W]
    manga = (xx <= W * .5) & (yy > H * .355) & ~cálido
    piel = cálido
    # las franjas grises de relleno entre islas (junto a la piel) cuentan como guante; se recortan para no dar líneas blancas
    guante = ~(manga | piel)
    masc = np.zeros((H, W, 3), np.uint8); masc[..., 0] = piel * 255; masc[..., 1] = manga * 255; masc[..., 2] = guante * 255
    neutra = alb.copy()
    for m in (manga, guante):
        L = lum[m]
        ref = np.percentile(L, 60) + 1e-3                 # el valor típico pasa a 120
        g = np.clip(lum / ref * 120.0, 0, 255 if m is manga else 150)
        for c in range(3): neutra[..., c][m] = g[m]
    n512 = Image.fromarray(np.clip(neutra, 0, 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS)
    mk = Image.fromarray(masc).resize((256, 256), Image.BILINEAR)
    mk.save(MASCARA, optimize=True)
    nrm = imgs[2].resize((512, 512), Image.LANCZOS)
    img_alb, img_nrm = jpg(n512, 90), jpg(nrm, 85)

    # ---- armar el glTF nuevo
    trozos = []; bvs = []; accs = []
    def bv(data, target=None):
        pad = (4 - sum(len(t) for t in trozos) % 4) % 4
        if pad: trozos.append(b'\0' * pad)
        off = sum(len(t) for t in trozos)
        trozos.append(data)
        d = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
        if target: d['target'] = target
        bvs.append(d); return len(bvs) - 1
    def acc(arr, tipo, ct, target=None, minmax=False):
        v = bv(arr.tobytes(), target)
        a = {'bufferView': v, 'componentType': ct, 'count': int(arr.shape[0]), 'type': tipo}
        if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1

    nodos = []; skins = []; mallas = []; raiz_escena = []
    info = {}
    for s, pref in ((1, 'R_'), (0, 'L_')):
        sid = [k for k in range(len(jn)) if names[k].startswith(pref)]       # huesos con peso del lado (índices del skin original)
        nodes_lado = [jn[k] for k in sid]
        # nodos del lado: los joints + marcadores de punta (hijos que no son joint)
        todos = []
        def rec(i):
            todos.append(i)
            for c in j['nodes'][i].get('children', []): rec(c)
        rec(jn[sid[0]])
        # mundo en el marco del juego (metros, unos ejes).
        # OJO: en este modelo la pose de reposo de los nodos NO es la pose con la que se pintó la malla (bind pose): los huesos
        # quedaban corridos 4-5 cm del centro de los dedos y la malla se deformaba al doblarlos. La pose de vinculación real es
        # inversa(inverseBindMatrix) de cada hueso; los nodos sin bind (puntas «4») se cuelgan de su padre con su transformación local.
        def bind_mundo(i):
            if i in BIND: return BIND[i]
            if i in jn and not np.allclose(IBM[jn.index(i)], np.eye(4)):
                M = np.linalg.inv(IBM[jn.index(i)])
            else:
                M = bind_mundo(padre[i]) @ matriz(j['nodes'][i])
            BIND[i] = M; return M
        def mundo_j(i):
            M = bind_mundo(i); R = RT @ M[:3, :3]; p = RT @ M[:3, 3] * ESC
            U, _, Vt = np.linalg.svd(R); R = U @ Vt                       # sin escala residual
            N = np.eye(4); N[:3, :3] = R; N[:3, 3] = p; return N
        WJ = {i: mundo_j(i) for i in todos}
        # nodos glTF
        base = len(nodos); mapa = {}
        for i in todos:
            mapa[i] = base + len(mapa)
        for i in todos:
            nm = j['nodes'][i]['name']; pn = padre.get(i)
            if pn in WJ: L = np.linalg.inv(WJ[pn]) @ WJ[i]
            else: L = WJ[i]
            nd = {'name': nm, 'translation': [float(v) for v in L[:3, 3]], 'rotation': [float(v) for v in quat(L[:3, :3])]}
            ch = [mapa[c] for c in j['nodes'][i].get('children', [])]
            if ch: nd['children'] = ch
            nodos.append(nd)
        raiz_escena.append(mapa[todos[0]])
        # vértices del lado
        vs = np.where(lado == s)[0]; rem = -np.ones(len(pos), int); rem[vs] = np.arange(len(vs))
        tri = idx[np.all(lado[idx] == s, axis=1)]; tri = rem[tri]
        # huesos con peso (joints del skin)
        usados = [k for k in sid if not (names[k].split('_')[1][-1] == '4')]
        cmap = {k: n for n, k in enumerate(usados)}
        J = np.zeros((len(vs), 4), np.uint8); Wt = np.zeros((len(vs), 4), np.float32)
        arm = cmap[[k for k in sid if 'arm' in names[k]][0]]
        for n, v in enumerate(vs):
            acum = {}
            for q in range(4):
                if wt[v, q] <= 1e-4: continue
                k = ji[v, q]; c = cmap.get(k, arm)
                acum[c] = acum.get(c, 0) + wt[v, q]
            it = sorted(acum.items(), key=lambda t: -t[1])[:4]; tot = sum(w for _, w in it)
            for q, (c, w) in enumerate(it): J[n, q] = c; Wt[n, q] = w / tot
        P = (pos[vs] @ RT.T * ESC).astype(np.float32)
        Nn = (nor[vs] @ RT.T).astype(np.float32)
        UV = uv[vs].astype(np.float32)
        ib = np.array([np.linalg.inv(WJ[jn[k]]).T.reshape(-1) for k in usados], np.float32)   # column-major
        a_pos = acc(P, 'VEC3', 5126, 34962, True); a_nor = acc(Nn, 'VEC3', 5126, 34962); a_uv = acc(UV, 'VEC2', 5126, 34962)
        a_j = acc(J, 'VEC4', 5121, 34962); a_w = acc(Wt, 'VEC4', 5126, 34962)
        a_i = acc(tri.reshape(-1).astype(np.uint16), 'SCALAR', 5123, 34963)
        a_ib = acc(ib.reshape(-1, 16), 'MAT4', 5126)
        skins.append({'joints': [mapa[jn[k]] for k in usados], 'inverseBindMatrices': a_ib, 'skeleton': mapa[todos[0]], 'name': 'piel_' + pref[0]})
        mallas.append({'name': 'brazo_' + pref[0], 'primitives': [{'attributes': {'POSITION': a_pos, 'NORMAL': a_nor, 'TEXCOORD_0': a_uv, 'JOINTS_0': a_j, 'WEIGHTS_0': a_w}, 'indices': a_i, 'material': 0}]})
        nodos.append({'name': 'malla_' + pref[0], 'mesh': len(mallas) - 1, 'skin': len(skins) - 1})
        raiz_escena.append(len(nodos) - 1)
        info[pref[0]] = (len(vs), len(tri), len(usados))
    # imágenes
    v_a = bv(img_alb); v_n = bv(img_nrm)
    jj = {'asset': {'version': '2.0', 'generator': 'tools/armas/convertir_brazos_fp.py',
                    'copyright': 'Basado en «First Person arms» de DJMaesen (Sketchfab), CC BY 4.0, modificado: dos mallas, 19 huesos por brazo, texturas reducidas',
                    'extras': j['asset'].get('extras', {})},
          'scene': 0, 'scenes': [{'nodes': raiz_escena}], 'nodes': nodos, 'skins': skins, 'meshes': mallas,
          'materials': [{'name': 'brazos', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0.0, 'roughnessFactor': 0.85}, 'normalTexture': {'index': 1}}],
          'textures': [{'sampler': 0, 'source': 0}, {'sampler': 0, 'source': 1}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
          'images': [{'bufferView': v_a, 'mimeType': 'image/jpeg'}, {'bufferView': v_n, 'mimeType': 'image/jpeg'}],
          'accessors': accs, 'bufferViews': bvs}
    G.escribir_glb(SALIDA, jj, trozos)
    print('GLB', os.path.getsize(SALIDA) // 1024, 'KB', info, 'máscara', os.path.getsize(MASCARA) // 1024, 'KB')


if __name__ == '__main__':
    main()
