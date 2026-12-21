# -*- coding: utf-8 -*-
"""
Tanda 11: tres modelos nuevos convertidos a GLB de juego (créditos y licencias en docs/CREDITOS_MODELOS.md).

  bayoneta_cuchillo  «Knife Bayonet for Mosin-Nagant Rifle 1927» (J_W, licencia Sketchfab Standard)
                     -> bayoneta general de los fusiles. Ejes: origen en la guarda (anillo de la boca), hoja hacia -Y,
                        empuñadura +Y, plano de la hoja YZ, gavilán curvo hacia -Z. Largo 0,40 m (hoja ~0,27 m).
  t_gewehr           «Low-Poly T-Gewehr» (TastyTony, CC BY 4.0) -> fusil antitanque AT-18.
                     Ejes de las armas del juego: -Z boca, +Y arriba, +X derecha del tirador; origen en la empuñadura
                     (donde cierra la mano). Largo 1,69 m.
  canister_gas       «German Gasmask canister (ww2)» (Janovich, CC BY 4.0) -> portacareta del soldado de Veyrn.
                     Origen en el centro, eje largo +Y (tapa arriba), presillas de la correa hacia -Z. Largo 0,26 m.

Uso (desde la raíz del repo):  MESHOPT=/ruta/meshoptimizer/index.js python3 tools/armas/convertir_t11.py
Salida: assets/models/weapons/<nombre>.glb (texturas a 512) y assets/models/weapons/3p/<nombre>_3p.glb (simplificado con
tools/armas/simplificar.mjs, sólo color base a 256). Los puntos de referencia van en scenes[0].extras.refs (metros, ejes
del archivo).
"""
import os, sys, io, json, subprocess
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import glb_lib as G

RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
FU = os.path.join(RAIZ, 'assets/models/weapons/fuente/')
SAL = os.path.join(RAIZ, 'assets/models/weapons/')


def pca(P):
    c = P.mean(0)
    w, v = np.linalg.eigh(np.cov((P - c).T))
    return c, v[:, ::-1].T                                   # filas: eje largo, medio, corto


def base(X, Y, Z):
    X = X / np.linalg.norm(X); Y = Y / np.linalg.norm(Y); Z = np.cross(X, Y); Z /= np.linalg.norm(Z); Y = np.cross(Z, X)
    return np.stack([X, Y, Z])


def simplificar(P, I, ratio, err):
    if ratio >= .999: return I
    q = json.dumps({'pos': P.astype(np.float32).reshape(-1).tolist(), 'idx': I.reshape(-1).tolist(), 'ratio': ratio, 'error': err})
    r = subprocess.run(['node', os.path.join(AQUI, 'simplificar.mjs')], input=q.encode(), capture_output=True, env=os.environ)
    if r.returncode: raise SystemExit('simplificar: ' + r.stderr.decode()[:400])
    return np.array(json.loads(r.stdout), np.uint32).reshape(-1, 3)


def compactar(at, I):
    usa = np.unique(I); m = np.full(len(at['P']), -1, np.int64); m[usa] = np.arange(len(usa))
    return {k: (v[usa] if v is not None else None) for k, v in at.items()}, m[I].astype(np.uint32)


def escribir(ruta, partes, j, b, tex, refs, nota):
    """partes: [(nombre, {P,N,U}, I, material_fuente)]"""
    out = {'asset': {'version': '2.0', 'generator': 'tools/armas/convertir_t11.py', 'copyright': nota}, 'scene': 0,
           'scenes': [{'nodes': list(range(len(partes))), 'extras': {'refs': refs}}], 'nodes': [], 'meshes': [], 'materials': [],
           'textures': [], 'images': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}],
           'accessors': [], 'bufferViews': []}
    trozos, off = [], [0]

    def vista(data, target=None):
        bb = data.tobytes(); bb += b'\0' * ((4 - len(bb) % 4) % 4)
        bv = {'buffer': 0, 'byteOffset': off[0], 'byteLength': len(bb)}
        if target: bv['target'] = target
        out['bufferViews'].append(bv); trozos.append(bb); off[0] += len(bb)
        return len(out['bufferViews']) - 1

    def acc(arr, tipo, target):
        a = {'bufferView': vista(arr, target), 'componentType': 5125 if arr.dtype == np.uint32 else 5126, 'count': int(arr.shape[0]), 'type': tipo}
        if tipo == 'VEC3': a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        out['accessors'].append(a); return len(out['accessors']) - 1
    imgs = {}

    def imagen(ti, lado, cal):
        src = j['textures'][ti]['source']
        if (src, lado) in imgs: return imgs[(src, lado)]
        im = Image.open(io.BytesIO(G.imagen_bytes(j, b, src))).convert('RGB').resize((lado, lado), Image.LANCZOS)
        f = io.BytesIO(); im.save(f, 'JPEG', quality=cal, optimize=True)
        out['images'].append({'bufferView': vista(np.frombuffer(f.getvalue(), np.uint8)), 'mimeType': 'image/jpeg'})
        out['textures'].append({'sampler': 0, 'source': len(out['images']) - 1}); imgs[(src, lado)] = len(out['textures']) - 1
        return imgs[(src, lado)]
    matmap = {}
    for nm, at, I, mf in partes:
        if mf not in matmap:
            m0 = j['materials'][mf] if mf is not None else {}; pbr = m0.get('pbrMetallicRoughness', {})
            mat = {'name': m0.get('name', nm), 'pbrMetallicRoughness': {'metallicFactor': pbr.get('metallicFactor', 0), 'roughnessFactor': pbr.get('roughnessFactor', .8)}}
            if 'baseColorFactor' in pbr: mat['pbrMetallicRoughness']['baseColorFactor'] = pbr['baseColorFactor']
            if 'baseColorTexture' in pbr and at['U'] is not None:
                mat['pbrMetallicRoughness']['baseColorTexture'] = {'index': imagen(pbr['baseColorTexture']['index'], tex, 84)}
                if tex > 256:
                    if 'metallicRoughnessTexture' in pbr: mat['pbrMetallicRoughness']['metallicRoughnessTexture'] = {'index': imagen(pbr['metallicRoughnessTexture']['index'], 256, 85)}
                    if 'normalTexture' in m0: mat['normalTexture'] = {'index': imagen(m0['normalTexture']['index'], tex, 90)}
            out['materials'].append(mat); matmap[mf] = len(out['materials']) - 1
        a = {'POSITION': acc(at['P'].astype(np.float32), 'VEC3', 34962), 'NORMAL': acc(at['N'].astype(np.float32), 'VEC3', 34962)}
        if at['U'] is not None: a['TEXCOORD_0'] = acc(at['U'].astype(np.float32), 'VEC2', 34962)
        out['meshes'].append({'name': nm, 'primitives': [{'attributes': a, 'indices': acc(I.reshape(-1).astype(np.uint32), 'SCALAR', 34963), 'material': matmap[mf]}]})
        out['nodes'].append({'name': nm, 'mesh': len(out['meshes']) - 1})
    G.escribir_glb(ruta, out, trozos)
    return sum(len(p[2]) for p in partes)


def convertir(nombre, fuente, marco, nota, ratio3p, err3p, juntar=True):
    j, b = G.leer_glb(FU + fuente)
    ms = G.mallas_mundo(j, b)
    R, o, esc, refs, nombres = marco(j, ms)
    grupos = {}
    for m in ms:
        P = ((m['pos'] - o) @ R.T) * esc; N = m['nor'] @ R.T
        k = (m['mat'] if juntar else m['mesh'])
        nm = nombres(m) if nombres else nombre
        g = grupos.setdefault((nm, k), {'P': [], 'N': [], 'U': [], 'I': [], 'n': 0, 'mat': m['mat'], 'nm': nm})
        g['P'].append(P); g['N'].append(N); g['U'].append(m['uv']); g['I'].append(m['idx'].reshape(-1, 3) + g['n']); g['n'] += len(P)
    full, light = [], []
    for g in grupos.values():
        at = {'P': np.concatenate(g['P']), 'N': np.concatenate(g['N']), 'U': None if any(u is None for u in g['U']) else np.concatenate(g['U'])}
        I = np.concatenate(g['I']).astype(np.uint32)
        full.append((g['nm'], at, I, g['mat']))
        I3 = simplificar(at['P'], I, ratio3p, err3p); at3, I3 = compactar(at, I3)
        light.append((g['nm'], at3, I3, g['mat']))
    t0 = escribir(SAL + nombre + '.glb', full, j, b, 512, refs, nota)
    t1 = escribir(SAL + '3p/' + nombre + '_3p.glb', light, j, b, 256, refs, nota)
    P = np.concatenate([p[1]['P'] for p in full])
    print(nombre, 'triángulos', t0, '->', t1, '(3p)', 'caja', P.min(0).round(3), P.max(0).round(3), 'refs', json.dumps(refs))


def m_bayoneta(j, ms):
    P = np.concatenate([m['pos'] for m in ms]); c, A = pca(P); L = (P - c) @ A.T
    # la hoja es el lado fino del eje largo: el pomo (lado de la empuñadura) es el más grueso
    lo, hi = L[:, 0].min(), L[:, 0].max(); t = (hi - lo) * .15
    gro = lambda s: np.ptp(L[s, 1]) + np.ptp(L[s, 2])
    hoja_neg = gro(L[:, 0] < lo + t) < gro(L[:, 0] > hi - t)
    Yd = A[0] * (1 if hoja_neg else -1)                       # +Y hacia la empuñadura
    # guarda: el corte con más alto (eje medio)
    xs = np.linspace(lo, hi, 80); h = [np.ptp(L[np.abs(L[:, 0] - x) < (hi - lo) / 80, 1]) if (np.abs(L[:, 0] - x) < (hi - lo) / 80).sum() > 3 else 0 for x in xs]
    xg = xs[int(np.argmax(h))]; sg = np.abs(L[:, 0] - xg) < (hi - lo) / 40
    # gavilán curvo: el extremo de la guarda que más se aleja del eje -> -Z
    gl = L[sg]; lado = 1 if abs(gl[:, 1].max()) > abs(gl[:, 1].min()) else -1
    Zd = -A[1] * lado
    R = base(np.cross(Yd, Zd), Yd, Zd)
    o = c + A[0] * xg
    esc = .402 / (hi - lo)
    Q = ((P - o) @ R.T) * esc
    refs = {'punta': Q[np.argmin(Q[:, 1])].round(4).tolist(), 'pomo': [0, round(float(Q[:, 1].max()), 4), 0], 'hoja': round(float(-Q[:, 1].min()), 4)}
    return R, o, esc, refs, None


def m_tgewehr(j, ms):
    P = np.concatenate([m['pos'] for m in ms]); c, A = pca(P); L = (P - c) @ A.T
    lo, hi = L[:, 0].min(), L[:, 0].max()
    gro = lambda s: np.ptp(L[s, 1])
    t = (hi - lo) * .08
    boca_neg = gro(L[:, 0] < lo + t) < gro(L[:, 0] > hi - t)  # el cañón es fino; la culata es alta
    Zd = A[0] * (1 if boca_neg else -1)                       # -Z hacia la boca
    # la empuñadura de pistola cuelga hacia abajo: el lado del eje medio con el punto más lejano en el tercio de atrás
    zz = L[:, 0] * (1 if boca_neg else -1)
    atras = zz > (zz.max() - (hi - lo) * .4)
    abajo = 1 if abs(L[atras, 1].min()) > abs(L[atras, 1].max()) else -1
    Yd = A[1] * abajo                                          # +Y arriba (la empuñadura queda abajo)
    R = base(np.cross(Yd, Zd), Yd, Zd)
    esc = 1.69 / (hi - lo)
    Q0 = ((P - c) @ R.T) * esc
    # empuñadura: la parte más baja detrás del gatillo; el centro de la mano a 1/3 de su alto desde arriba
    sel = Q0[:, 2] > Q0[:, 2].max() - .7
    yb = Q0[sel, 1].min(); g = Q0[sel & (Q0[:, 1] < yb + .06)]
    gz = float(g[:, 2].mean()) - .045                         # la empuñadura se inclina: la mano cierra 4,5 cm por delante del pie
    ys = Q0[np.abs(Q0[:, 2] - gz) < .03, 1]
    yg = float(yb + (np.median(ys[ys > yb + .02]) - yb) * .55) if (ys > yb + .02).any() else yb + .05
    og = np.array([0, yg, gz])
    o = c + (og / esc) @ R                                     # origen (fuente) en la empuñadura
    Q = ((P - o) @ R.T) * esc
    # puntos: boca, culata, guardamanos (a 0,5 m de la empuñadura hacia la boca, a media altura del arma ahí), cerrojo (lo más a la derecha)
    zb = float(Q[:, 2].min()); zc = float(Q[:, 2].max())
    s = np.abs(Q[:, 2] - (-.5)) < .04; yf = float(Q[s, 1].mean()) if s.any() else .05
    ib = int(np.argmax(Q[:, 0])); top = float(Q[:, 1].max())
    sb = np.abs(Q[:, 2] - zc) < .03
    refs = {'boca': [0, round(float(Q[Q[:, 2] < zb + .02, 1].mean()), 4), round(zb, 4)], 'punta_culata': [0, round(float(Q[sb, 1].mean()), 4), round(zc, 4)],
            'agarre_palma': [0, 0, 0], 'agarre_guardamanos': [0, round(yf - .02, 4), -.5], 'cerrojo': Q[ib].round(4).tolist(), 'arriba': round(top, 4),
            'bipode': [0, round(float(Q[np.abs(Q[:, 2] - (zb * .62)) < .04, 1].min()) if (np.abs(Q[:, 2] - (zb * .62)) < .04).any() else 0, 4), round(zb * .62, 4)],
            'recamara': [0, round(float(top - .05), 4), round(float(Q[ib, 2]), 4)]}
    return R, o, esc, refs, None


def m_canister(j, ms):
    P = np.concatenate([m['pos'] for m in ms]); c, A = pca(P)
    by = {m['mesh']: m for m in ms}
    lid = np.concatenate([m['pos'] for m in ms if 'lid' in (m['nodo'] or '')]).mean(0)
    cl = np.concatenate([m['pos'] for m in ms if 'clip' in (m['nodo'] or '')]).mean(0)
    Yd = A[0] * np.sign((lid - c) @ A[0])
    cz = (cl - c) - Yd * ((cl - c) @ Yd); Zd = -cz / np.linalg.norm(cz)
    R = base(np.cross(Yd, Zd), Yd, Zd)
    L = (P - c) @ R.T
    o = c + R[1] * (L[:, 1].max() + L[:, 1].min()) / 2 + R[2] * (L[:, 2].max() + L[:, 2].min()) / 2 + R[0] * (L[:, 0].max() + L[:, 0].min()) / 2
    esc = .26 / np.ptp(L[:, 1])
    Q = ((P - o) @ R.T) * esc
    refs = {'radio': round(float(max(np.ptp(Q[:, 0]), np.ptp(Q[:, 2])) / 2), 4), 'largo': .26, 'presillas': (((cl - o) @ R.T) * esc).round(4).tolist()}
    return R, o, esc, refs, None


if __name__ == '__main__':
    os.makedirs(SAL + '3p', exist_ok=True)
    convertir('bayoneta_cuchillo', 'bayoneta_cuchillo_fuente.glb', m_bayoneta,
              'Basado en «Knife Bayonet for Mosin-Nagant Rifle 1927» de J_W (Sketchfab), licencia Sketchfab Standard, modificado', .45, .004)
    convertir('t_gewehr', 't_gewehr_fuente.glb', m_tgewehr,
              'Basado en «Low-Poly T-Gewehr» de TastyTony (Sketchfab), CC BY 4.0, modificado', .7, .002)
    convertir('canister_gas', 'canister_gas_fuente.glb', m_canister,
              'Basado en «German Gasmask canister (ww2)» de Janovich (Sketchfab), CC BY 4.0, modificado', .14, .01)
