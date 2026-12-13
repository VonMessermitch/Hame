# -*- coding: utf-8 -*-
"""
Biblioteca común para convertir modelos de armas con skin (Sketchfab / TastyTony) a GLB «de juego».
La usan convertir_sturm_v22k.py, convertir_v98.py y convertir_vmg19.py. Solo numpy + Pillow.

Qué hace
 1. Lee el GLB con skin y «hornea» la pose de reposo (los vértices quedan en el espacio del modelo).
 2. Cambia a los ejes del juego (cañón hacia -Z, arriba +Y, derecha del tirador +X) y a metros reales.
    En los tres modelos fuente: cañón = +X, arriba = +Y, derecha del tirador = +Z  ->  juego (x,y,z) = (sz, sy, -sx).
 3. Reparte los triángulos por hueso (el skin es rígido: cada vértice tiene un solo hueso) y por clase de
    material, y arma una jerarquía de nodos en español con pivotes propios (para animar por código).
 4. Genera texturas PBR procedurales (acero pavonado, nogal, cuero, latón) y UV triplanares en metros,
    y hornea el desgaste de aristas en un atributo por vértice (_DESGASTE) que el runtime usa para
    mostrar el metal pelado en las aristas (ver nucleo_armas.js).
"""
import io, json, math, os, struct, sys, base64
import numpy as np
from PIL import Image, ImageFilter, ImageFile
ImageFile.MAXBLOCK = 2 ** 26

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import glb_lib as g


# ------------------------------------------------------------------------------------------ skin
def cargar_skin(ruta):
    """Piezas del fuente con la pose de reposo aplicada. Devuelve (lista de piezas, nombres de huesos, json)."""
    j, b = g.leer_glb(ruta)
    N = j['nodes']
    padre = {}
    for i, n in enumerate(N):
        for c in n.get('children', []):
            padre[c] = i

    def glob(i):
        M = g.matriz_nodo(N[i])
        while i in padre:
            i = padre[i]
            M = g.matriz_nodo(N[i]) @ M
        return M
    sk = j['skins'][0]
    ibm = g.accesor(j, b, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(np.float64)
    JM = [glob(jn) @ ibm[k] for k, jn in enumerate(sk['joints'])]
    nombres = [N[jn]['name'] for jn in sk['joints']]
    res = []
    for mi, m in enumerate(j['meshes']):
        pr = m['primitives'][0]
        at = pr['attributes']
        pos = g.accesor(j, b, at['POSITION']).astype(np.float64)
        nor = g.accesor(j, b, at['NORMAL']).astype(np.float64)
        idx = g.accesor(j, b, pr['indices']).reshape(-1).astype(np.uint32)
        J = g.accesor(j, b, at['JOINTS_0']).astype(int)
        W = g.accesor(j, b, at['WEIGHTS_0']).astype(np.float64)
        ph = np.concatenate([pos, np.ones((len(pos), 1))], 1)
        out = np.zeros_like(pos)
        on = np.zeros_like(pos)
        for k in range(4):
            for jj in np.unique(J[:, k]):
                s = J[:, k] == jj
                out[s] += W[s, k:k + 1] * (ph[s] @ JM[jj].T)[:, :3]
                on[s] += W[s, k:k + 1] * (nor[s] @ np.linalg.inv(JM[jj][:3, :3]).T)
        on /= np.linalg.norm(on, axis=1, keepdims=True) + 1e-12
        dom = J[np.arange(len(J)), W.argmax(1)]
        res.append(dict(pos=out, nor=on, idx=idx, jn=dom, mat=pr['material'], nombre=m.get('name', str(mi))))
    return res, nombres, j


def a_juego(p, esc, origen):
    """Puntos del fuente (x adelante, y arriba, z derecha) -> metros del juego (x derecha, y arriba, z atrás)."""
    q = (np.asarray(p, dtype=np.float64) - np.asarray(origen, dtype=np.float64)) * esc
    return np.stack([q[..., 2], q[..., 1], -q[..., 0]], axis=-1)


def dir_juego(n):
    n = np.asarray(n, dtype=np.float64)
    return np.stack([n[..., 2], n[..., 1], -n[..., 0]], axis=-1)


# ------------------------------------------------------------------------------------------ desgaste
def desgaste_vertices(pos, idx):
    """Valor 0..1 por vértice: cuánto se dobla la superficie ahí (aristas vivas = 1). pos (N,3), idx (3T,)."""
    tri = idx.reshape(-1, 3)
    p = pos[tri]
    fn = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    ln = np.linalg.norm(fn, axis=1, keepdims=True)
    fn = fn / (ln + 1e-15)
    sc = float(np.abs(pos).max()) or 1.0
    clave = np.round(pos / (sc * 2e-5)).astype(np.int64)
    _, wid = np.unique(clave, axis=0, return_inverse=True)
    wid = wid.reshape(-1)
    nw = wid.max() + 1
    # normal media y mínimo coseno por vértice soldado
    media = np.zeros((nw, 3))
    for k in range(3):
        np.add.at(media, wid[tri[:, k]], fn)
    media /= np.linalg.norm(media, axis=1, keepdims=True) + 1e-12
    mind = np.ones(nw)
    for k in range(3):
        d = (fn * media[wid[tri[:, k]]]).sum(1)
        np.minimum.at(mind, wid[tri[:, k]], d)
    e = np.clip((1 - mind) / 0.30, 0, 1)
    # las piezas finas (tubos, alambres, tornillos) son todo arista: sin desgaste (el largo medio de arista debe superar ~6 mm)
    el = np.zeros(nw); cnt = np.zeros(nw)
    for k in range(3):
        a, b = tri[:, k], tri[:, (k + 1) % 3]
        L = np.linalg.norm(pos[a] - pos[b], axis=1)
        np.add.at(el, wid[a], L); np.add.at(cnt, wid[a], 1)
    el /= np.maximum(cnt, 1)
    e *= np.clip((el - .006) / .012, 0, 1)
    return e[wid]


# ------------------------------------------------------------------------------------------ texturas
def _ruido(n, rng, su, sv):
    """Ruido gaussiano filtrado, periódico (tileable), normalizado a media 0 y desvío 1. su/sv = difuminado en px."""
    w = rng.standard_normal((n, n))
    F = np.fft.fft2(w)
    fx = np.fft.fftfreq(n)[None, :]
    fy = np.fft.fftfreq(n)[:, None]
    f = np.exp(-2 * math.pi ** 2 * ((su * fx) ** 2 + (sv * fy) ** 2))
    r = np.real(np.fft.ifft2(F * f))
    return (r - r.mean()) / (r.std() + 1e-9)


def _normal_de_altura(h, k):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5
    n = np.stack([-gx * k, gy * k, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return ((n * .5 + .5) * 255)


def textura(clase, n=512, semilla=7):
    """Devuelve (basecolor, orm, normal) como float 0..255 (n,n,3). Todo tileable.
    ORM = (oclusión, rugosidad, metal). El motor del juego no usa gestión de color: el albedo es el color final."""
    rng = np.random.default_rng(semilla + sum(map(ord, clase)) % 997)
    u = np.arange(n)[None, :] / n
    v = np.arange(n)[:, None] / n
    if clase in ('acero', 'acero_claro'):
        cepillo = _ruido(n, rng, 40, 1.6)         # rayado largo en el sentido del cañón (u)
        fino = _ruido(n, rng, 1.6, 1.6)
        manchas = _ruido(n, rng, 25, 25)
        picado = np.clip(_ruido(n, rng, 1.8, 1.8) - 2.4, 0, 1)
        base = np.array([58, 62, 72.]) if clase == 'acero' else np.array([118, 120, 124.])
        col = base[None, None, :] * (1 + .10 * cepillo[..., None] + .05 * fino[..., None] + .07 * manchas[..., None])
        col = col * (1 - .5 * picado[..., None])
        # marcas de mecanizado: bandas finas transversales
        bandas = (np.sin(2 * math.pi * (v * 48 + .6 * _ruido(n, rng, 60, 3))) > .93) * 1.0
        col *= (1 - .12 * bandas[..., None])
        rug = np.clip(.40 + .07 * cepillo + .05 * manchas + .5 * picado, .2, .95)
        orm = np.stack([np.full((n, n), 255.) - 60 * picado, rug * 255, np.full((n, n), 255.)], -1)
        alt = .5 * cepillo + .25 * fino - 1.5 * picado
        return col, orm, _normal_de_altura(alt, .55)
    if clase == 'nogal':
        baja = _ruido(n, rng, 40, 40)
        fibra = _ruido(n, rng, 55, .9)
        fibra2 = _ruido(n, rng, 22, .6)
        poro = np.clip(_ruido(n, rng, 5, .5) - 1.6, 0, 1)
        t = v * 17 + .22 * baja + .10 * fibra
        anillo = .5 + .5 * np.sin(2 * math.pi * t)
        anillo = anillo ** 1.2
        osc = np.array([54, 32, 19.]); cla = np.array([108, 72, 44.])
        m = np.clip(.15 + .4 * anillo + .12 * fibra + .06 * fibra2, 0, 1)[..., None]
        col = osc * (1 - m) + cla * m
        col = col * (1 + .04 * baja[..., None]) * (1 - .45 * poro[..., None])
        rug = np.clip(.52 + .06 * fibra2 + .3 * poro, .3, .95)
        orm = np.stack([255 - 90 * poro, rug * 255, np.zeros((n, n))], -1)
        return col, orm, _normal_de_altura(.5 * fibra + .35 * fibra2 - 2 * poro, 1.2)
    if clase == 'cuero':
        celda = _ruido(n, rng, 3.2, 3.2)
        grano = np.clip(-np.abs(celda) + .8, 0, 1)          # surcos de piel: valles donde |celda|~0
        manch = _ruido(n, rng, 30, 30)
        fino = _ruido(n, rng, .7, .7)
        col = np.array([50, 36, 26.])[None, None, :] * (1 + .12 * manch[..., None] + .05 * fino[..., None] - .25 * (1 - grano)[..., None])
        rug = np.clip(.62 + .08 * manch - .1 * grano, .35, .95)
        orm = np.stack([255 - 70 * (1 - grano), rug * 255, np.zeros((n, n))], -1)
        return col, orm, _normal_de_altura(grano * 1.2 + .15 * fino, 2.2)
    if clase in ('laton', 'bala'):
        cepillo = _ruido(n, rng, 40, .8)
        manch = _ruido(n, rng, 20, 20)
        base = np.array([196, 150, 62.]) if clase == 'laton' else np.array([178, 118, 80.])
        col = base[None, None, :] * (1 + .07 * cepillo[..., None] + .10 * manch[..., None])
        rug = np.clip(.30 + .05 * cepillo + .06 * manch, .15, .8)
        orm = np.stack([np.full((n, n), 255.), rug * 255, np.full((n, n), 255.)], -1)
        return col, orm, _normal_de_altura(.4 * cepillo, 1.0)
    raise ValueError(clase)


def jpg(a, q, sub):
    buf = io.BytesIO()
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(buf, 'JPEG', quality=q, subsampling=sub, optimize=True)
    return buf.getvalue()


# parámetros por clase: (textura usada, tamaño de la baldosa en metros, color (factor), metal/rugosidad no se tocan)
CLASES = {
    'acero': dict(tex='acero', tile=.14, factor=(1, 1, 1), desgaste=True),
    'acero_claro': dict(tex='acero_claro', tile=.14, factor=(1, 1, 1), desgaste=True),
    'nogal': dict(tex='nogal', tile=.30, factor=(1, 1, 1), desgaste=False),
    'cuero': dict(tex='cuero', tile=.08, factor=(1, 1, 1), desgaste=False),
    'laton': dict(tex='laton', tile=.04, factor=(1, 1, 1), desgaste=False),
    'bala': dict(tex='bala', tile=.04, factor=(1, 1, 1), desgaste=False),
}


def uv_triplanar(pos_m, nor, tile):
    """UV por triángulo según el eje dominante de la normal. pos_m (T,3,3) en metros del juego; u va a lo largo del cañón (z)."""
    fn = np.cross(pos_m[:, 1] - pos_m[:, 0], pos_m[:, 2] - pos_m[:, 0])
    a = np.abs(fn)
    eje = a.argmax(1)
    uv = np.zeros((len(pos_m), 3, 2))
    for e in range(3):
        s = eje == e
        if not s.any():
            continue
        P = pos_m[s]
        if e == 0:      # cara lateral (normal ±X): (z, y)
            uv[s] = np.stack([P[..., 2], P[..., 1]], -1)
        elif e == 1:    # cara superior/inferior: (z, x)
            uv[s] = np.stack([P[..., 2], P[..., 0]], -1)
        else:           # extremos (normal ±Z): (x, y)
            uv[s] = np.stack([P[..., 0], P[..., 1]], -1)
    return uv / tile


# ------------------------------------------------------------------------------------------ construcción
def pad4(b):
    return b + b'\0' * ((4 - len(b) % 4) % 4)


class Constructor:
    def __init__(self):
        self.trozos = []
        self.bv = []
        self.acc = []
        self.mallas = []
        self.nodos = []
        self.tri = 0
        self.vert = 0

    def add_bv(self, data, target=None):
        off = sum(len(t) for t in self.trozos)
        data = pad4(data)
        self.trozos.append(data)
        d = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
        if target:
            d['target'] = target
        self.bv.append(d)
        return len(self.bv) - 1

    def add_acc(self, arr, tipo, comp, target=None, minmax=False):
        bv = self.add_bv(arr.tobytes(), target)
        a = {'bufferView': bv, 'componentType': comp, 'count': int(arr.shape[0]), 'type': tipo}
        if minmax:
            a['min'] = [float(x) for x in arr.min(0)]
            a['max'] = [float(x) for x in arr.max(0)]
        self.acc.append(a)
        return len(self.acc) - 1

    def nodo(self, nombre, trans, padre=None, extras=None, mesh=None):
        n = {'name': nombre}
        if np.abs(trans).max() > 0:
            n['translation'] = [float(x) for x in trans]
        if extras:
            n['extras'] = extras
        if mesh is not None:
            n['mesh'] = mesh
        self.nodos.append(n)
        k = len(self.nodos) - 1
        if padre is not None:
            self.nodos[padre].setdefault('children', []).append(k)
        return k


def convertir(cfg):
    """cfg: ver los convertir_*.py. Genera el GLB y el .js con el base64."""
    esc, org = cfg['escala'], np.array(cfg['origen_src'], float)
    piezas, nombres, jsrc = cargar_skin(cfg['fuente'])
    if cfg.get('modificar'):
        cfg['modificar'](piezas, nombres)
    nj = {n: i for i, n in enumerate(nombres)}
    hueso_grupo = {nj[h]: gr for h, gr in cfg['huesos'].items()}
    # todos los huesos con vértices deben estar asignados
    usados = set(int(k) for p in piezas for k in np.unique(p['jn']))
    faltan = [nombres[k] for k in usados if k not in hueso_grupo]
    assert not faltan, 'huesos sin grupo: %s' % faltan

    # pivotes de cada grupo (metros del juego, absolutos)
    piv = {gr: a_juego(d['pivote'], esc, org) for gr, d in cfg['grupos'].items()}
    # reparto de triángulos por (grupo, clase)
    acum = {}
    for p in piezas:
        tri = p['idx'].reshape(-1, 3)
        jt = p['jn'][tri]
        # hueso del triángulo: el del vértice mayoritario
        mayor = np.where(jt[:, 1] == jt[:, 2], jt[:, 1], jt[:, 0])
        for k in np.unique(mayor):
            gr = hueso_grupo[int(k)]
            s = mayor == k
            cl = cfg['clase'](p['mat'], nombres[int(k)], gr)
            if cl is None:
                continue
            acum.setdefault((gr, cl), []).append((p, tri[s]))
    C = Constructor()
    mats_usados = sorted(set(cl for (_, cl) in acum))
    # --- texturas por «tex»
    texs = sorted(set(CLASES[c]['tex'] for c in mats_usados))
    imgs, idx_tex = [], {}
    tam = cfg.get('tam_tex', 512)
    for t in texs:
        nt = tam if t in ('acero', 'acero_claro', 'nogal') else max(256, tam // 2)
        b0, o0, n0 = textura(t, nt)
        idx_tex[t] = len(imgs)
        imgs.append((jpg(b0, 86, 2), jpg(o0, 88, 0), jpg(n0, 90, 0)))
    # --- mallas
    totales = 0
    mallas_grupo = {}
    for (gr, cl), lst in sorted(acum.items()):
        pos_l, nor_l, uv_l, des_l = [], [], [], []
        for p, tri in lst:
            P = a_juego(p['pos'], esc, org) - piv[gr]
            Nn = dir_juego(p['nor'])
            des = desgaste_vertices(a_juego(p['pos'], esc, org), p['idx']) if CLASES[cl]['desgaste'] else np.zeros(len(p['pos']))
            pos_l.append(P[tri]); nor_l.append(Nn[tri]); des_l.append(des[tri])
            # uv: en metros del juego absolutos (para que la veta continúe entre piezas)
            uv_l.append(uv_triplanar(a_juego(p['pos'], esc, org)[tri], None, CLASES[cl]['tile']))
        P = np.concatenate(pos_l).reshape(-1, 3)
        Nn = np.concatenate(nor_l).reshape(-1, 3)
        UV = np.concatenate(uv_l).reshape(-1, 2)
        D = np.concatenate(des_l).reshape(-1)
        # el giro de ejes (sz,sy,-sx) tiene det +1: el orden de los triángulos se conserva
        ix = np.arange(len(P), dtype=np.uint32)
        # soldar vértices idénticos (misma posición, normal y uv) para no triplicar el peso
        clave = np.concatenate([np.round(P / 1e-6), np.round(Nn * 1000), np.round(UV * 1000), np.round(D * 100)[:, None]], 1)
        _, primero, inverso = np.unique(clave, axis=0, return_index=True, return_inverse=True)
        inverso = inverso.reshape(-1)
        P, Nn, UV, D = P[primero], Nn[primero], UV[primero], D[primero]
        ix = inverso.astype(np.uint32)
        at = {'POSITION': C.add_acc(P.astype(np.float32), 'VEC3', 5126, 34962, True),
              'NORMAL': C.add_acc(Nn.astype(np.float32), 'VEC3', 5126, 34962),
              'TEXCOORD_0': C.add_acc(UV.astype(np.float32), 'VEC2', 5126, 34962),
              '_DESGASTE': C.add_acc(D.astype(np.float32).reshape(-1, 1), 'SCALAR', 5126, 34962)}
        arr = ix.astype(np.uint16) if len(P) < 65535 else ix
        ixa = C.add_acc(arr.reshape(-1, 1), 'SCALAR', 5123 if len(P) < 65535 else 5125, 34963)
        C.mallas.append({'name': 'malla_%s_%s' % (gr, cl), 'primitives': [{'attributes': at, 'indices': ixa, 'material': mats_usados.index(cl)}]})
        mallas_grupo.setdefault(gr, []).append(len(C.mallas) - 1)
        C.tri += len(ix) // 3
        C.vert += len(P)
    # --- nodos
    cero = np.zeros(3)
    raiz = C.nodo(cfg['nombre'], cero, None, cfg['extras_raiz'])
    ids = {}
    ordenados = list(cfg['grupos'].items())          # el padre siempre antes que el hijo
    for gr, d in ordenados:
        pad = d.get('padre')
        if pad is None:
            nid = C.nodo(gr, cero, raiz)
        else:
            nid = C.nodo(gr, piv[gr] - piv[pad], ids[pad], {'mov': d['mov']} if 'mov' in d else None)
        ids[gr] = nid
        if 'mov' in d and pad is None:
            C.nodos[nid]['extras'] = {'mov': d['mov']}
        for k, mi in enumerate(mallas_grupo.get(gr, [])):
            C.nodo('%s_malla%d' % (gr, k), cero, nid, None, mesh=mi)
    base = cfg.get('padre_anclas', 'cuerpo')
    for nom, pt in cfg['puntos'].items():
        padre_n = cfg.get('puntos_padre', {}).get(nom, base)
        C.nodo(nom, a_juego(pt, esc, org) - piv[padre_n], ids[padre_n])
    # --- materiales e imágenes
    imgs_j, tex_j, mats = [], [], []
    for t in texs:
        trio = imgs[idx_tex[t]]
        for k, nombre in enumerate(['basecolor', 'orm', 'normal']):
            bv = C.add_bv(trio[k])
            imgs_j.append({'bufferView': bv, 'mimeType': 'image/jpeg', 'name': t + '_' + nombre})
            tex_j.append({'sampler': 0, 'source': len(imgs_j) - 1})
    for cl in mats_usados:
        t0 = idx_tex[CLASES[cl]['tex']] * 3
        mats.append({'name': cl, 'doubleSided': False,
                     'pbrMetallicRoughness': {'baseColorTexture': {'index': t0}, 'metallicRoughnessTexture': {'index': t0 + 1},
                                              'baseColorFactor': list(CLASES[cl]['factor']) + [1.0]},
                     'occlusionTexture': {'index': t0 + 1}, 'normalTexture': {'index': t0 + 2}})
    jsn = {'asset': {'version': '2.0', 'generator': 'tools/armas/armas_lib.py', 'copyright': cfg['copyright'], 'extras': cfg['asset_extras']},
           'scene': 0, 'scenes': [{'name': cfg['nombre'], 'nodes': [raiz]}], 'nodes': C.nodos, 'meshes': C.mallas,
           'accessors': C.acc, 'bufferViews': C.bv, 'images': imgs_j, 'textures': tex_j, 'materials': mats,
           'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]}
    g.escribir_glb(cfg['salida'], jsn, C.trozos)
    tamb = os.path.getsize(cfg['salida'])
    print('GLB %s  %.0f KB  %d triángulos, %d vértices, %d materiales' % (cfg['salida'], tamb / 1024, C.tri, C.vert, len(mats)))
    with open(cfg['salida_b64'], 'w') as f:
        f.write('/* Generado por tools/armas/%s: GLB en base64 (para abrir el visor sin servidor). */\n' % cfg['script'])
        f.write("window.%s='" % cfg['var_b64'] + base64.b64encode(open(cfg['salida'], 'rb').read()).decode() + "';\n")
    print('b64:', os.path.getsize(cfg['salida_b64']) // 1024, 'KB')
    return piezas, nombres
