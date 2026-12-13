# -*- coding: utf-8 -*-
"""
Pistola reglamentaria de Eisenmark C10/22: conversión del GLB fuente (Mauser C96 de luka.macurov,
CC-BY 4.0, ver docs/CREDITOS_MODELOS.md) a un GLB «de juego» con esqueleto de arma.

Uso (desde la raíz del repo):
    python3 tools/armas/convertir_c10_22.py
Entrada : assets/models/weapons/fuente/eisenmark_c10_22_pistola_fuente.glb
Salida  : assets/models/weapons/eisenmark_c10_22.glb
          src/armas/c10_22_b64.js        (GLB embebido en base64 para abrir el visor sin servidor)

Qué hace
 1. Aplana las 14 mallas sueltas a espacio mundo y las convierte a metros reales (312 mm de largo).
 2. Ejes del juego: cañón hacia -Z, arriba +Y (el fuente lo tiene hacia +Z: giro de 180° en Y).
 3. Origen en la empuñadura (tornillo de las cachas): ahí va la palma de la mano.
 4. Ensancha la boca del cañón para el calibre 9,6 (el C96 original es 7,63).
 5. Re-jerarquiza en piezas con pivote propio, nombradas en español (ver PIEZAS).
 6. Graba en las cachas un «9» y el dragón de hierro geométrico de Eisenmark en el costado del armazón
    (se pinta en las texturas, siguiendo la UV real de cada cara).
 7. Recomprime texturas (JPEG 1024; ORM y normales en 4:4:4) y remapea la rugosidad (la madera venía en 0).
"""
import io, json, math, os, struct, sys, base64
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
sys.path.insert(0, AQUI)
import glb_lib as g

FUENTE = os.path.join(RAIZ, 'assets/models/weapons/fuente/eisenmark_c10_22_pistola_fuente.glb')
SALIDA = os.path.join(RAIZ, 'assets/models/weapons/eisenmark_c10_22.glb')
SALIDA_B64 = os.path.join(RAIZ, 'src/armas/c10_22_b64.js')

ESCALA = 0.312 / 473.0                    # metros por unidad del fuente (largo real del C96: 312 mm)
ORIGEN_SRC = np.array([0.0, -61.0, -196.0])  # tornillo de las cachas, en unidades del fuente

# Identificación visual de cada pieza (nodo glTF «name» del fuente -> pieza del arma).
# Verificada renderizando cada malla resaltada (ver informe): las hipótesis de bounding box eran
# correctas salvo que el «seguro» con perilla es la '12' (palanca izquierda trasera) y la '13' es
# un pestillo lateral derecho; la '5' y la '4' son las orejas de montar del cerrojo.
#   nodo -> (grupo, descripción)
PIEZAS = {
    '1': ('cuerpo', 'armazón + empuñadura + caja del cargador fijo'),
    '3': ('cuerpo', 'cajón / marco superior'),
    '6': ('cuerpo', 'tornillo de cachas'),
    '11': ('cuerpo', 'pasador del martillo'),
    '7': ('canon', 'cañón + extensión del cañón + guía de peine'),
    '10': ('canon', 'perno transversal'),
    '2': ('cerrojo', 'cerrojo (tira superior)'),
    '4': ('cerrojo', 'orejas del cerrojo (travesaño trasero)'),
    '5': ('cerrojo', 'oreja lateral'),
    '9': ('martillo', 'martillo con anillo'),
    '14': ('gatillo', 'gatillo'),
    '12': ('seguro', 'palanca del seguro (lado izquierdo, trasera)'),
    '13': ('pestillo', 'pestillo lateral del cajón (lado derecho)'),
    '8': ('anilla', 'anilla de correa'),
}

# Pivotes en unidades del fuente (x, y, z) y datos de movimiento para el runtime
PIVOTES_SRC = {
    'cuerpo': (0, -61, -196),
    'canon': (0, -61, -196),
    'cerrojo': (0, 112.4, -133.6),
    'martillo': (0, 89.7, -180.8),       # pasador '11'
    'gatillo': (0, 20.0, -106.0),
    'seguro': (17.0, 68.0, -181.0),
    'pestillo': (-17.0, 91.0, -140.5),
    'anilla': (0, -118.0, -213.0),
}
# Puntos sin geometría (boca, mira, expulsión...) en unidades del fuente
PUNTOS_SRC = {
    'boca': (0, 89.5, 236.4),
    'mira_delantera': (0, 112.8, 228.0),
    'mira_trasera': (0, 118.7, -75.0),
    'expulsion': (-10.0, 112.0, -120.0),   # lado derecho del tirador (fuente -X)
    'cargador': (0, 101.0, -28.0),          # asiento del peine: arranque de los cartuchos sobre el cajón
    'recamara': (0, 100.0, -140.0),
    'cargador_fijo': (0, 20.0, -45.0),      # caja del cargador fijo (donde caen los cartuchos)
    'agarre_palma': (-20.0, -40.0, -205.0),
    'agarre_pulgar': (21.0, -5.0, -190.0),
}

# --------------------------------------------------------------------------------------------
def a_juego(p):
    """Puntos (N,3) del fuente -> metros, ejes del juego, origen en la empuñadura."""
    p = np.asarray(p, dtype=np.float64)
    q = (p - ORIGEN_SRC) * ESCALA
    return np.stack([-q[..., 0], q[..., 1], -q[..., 2]], axis=-1)


def dir_juego(n):
    n = np.asarray(n, dtype=np.float64)
    return np.stack([-n[..., 0], n[..., 1], -n[..., 2]], axis=-1)


def suave(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def ensanchar_boca(pos):
    """Calibre 9,6: la boca del cañón es ~14 % más gruesa (el eje del cañón es x=0, y=89.5)."""
    pos = pos.copy()
    ry = pos[:, 1] - 89.5
    rx = pos[:, 0]
    d = np.hypot(rx, ry)
    w = suave(205, 228, pos[:, 2]) * suave(15, 10.5, d)
    f = 1 + 0.15 * w
    pos[:, 0] = rx * f
    pos[:, 1] = 89.5 + ry * f
    return pos


# --------------------------------------------------------------------------------------------
# Decales: se pintan en las texturas siguiendo la UV real
def rasterizar_decal(base, norm, malla, centro_src, normal_src, arriba_src, tam, mascara, fuerza_col, fuerza_nor,
                     tol_plano=6.0):
    """Proyecta `mascara` (L, 0..255, 1 = grabado) sobre las caras de `malla` cuya normal mira a normal_src y que
    están a menos de tol_plano del plano. `centro_src` en unidades del fuente; `tam` = lado del decal (unidades)."""
    H, W = base.shape[:2]
    pos, uv, idx, nor = malla['pos'], malla['uv'], malla['idx'].reshape(-1, 3), malla['nor']
    n0 = np.array(normal_src, float); n0 /= np.linalg.norm(n0)
    e2 = np.array(arriba_src, float); e2 -= n0 * e2.dot(n0); e2 /= np.linalg.norm(e2)
    e1 = np.cross(e2, n0)  # derecha vista desde fuera
    c0 = np.array(centro_src, float)
    ms = np.asarray(mascara, np.float32) / 255.0
    mh, mw = ms.shape
    acum = np.zeros((H, W), np.float32)
    for tri in idx:
        vp = pos[tri]
        if (nor[tri] @ n0).min() < 0.6:
            continue
        if np.abs((vp - c0) @ n0).max() > tol_plano:
            continue
        uvp = uv[tri] * [W, H]
        mn = np.floor(uvp.min(0)).astype(int) - 1
        mx = np.ceil(uvp.max(0)).astype(int) + 1
        mn = np.maximum(mn, 0); mx = np.minimum(mx, [W - 1, H - 1])
        if (mx - mn).min() < 0:
            continue
        xs, ys = np.meshgrid(np.arange(mn[0], mx[0] + 1), np.arange(mn[1], mx[1] + 1))
        P = np.stack([xs + 0.5, ys + 0.5], -1).reshape(-1, 2)
        a, b, c = uvp
        den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(den) < 1e-9:
            continue
        l1 = ((b[1] - c[1]) * (P[:, 0] - c[0]) + (c[0] - b[0]) * (P[:, 1] - c[1])) / den
        l2 = ((c[1] - a[1]) * (P[:, 0] - c[0]) + (a[0] - c[0]) * (P[:, 1] - c[1])) / den
        l3 = 1 - l1 - l2
        ok = (l1 >= -0.02) & (l2 >= -0.02) & (l3 >= -0.02)
        if not ok.any():
            continue
        P3 = l1[ok, None] * vp[0] + l2[ok, None] * vp[1] + l3[ok, None] * vp[2]
        la = (P3 - c0) @ e1 / tam + 0.5
        lb = 0.5 - (P3 - c0) @ e2 / tam
        dentro = (la >= 0) & (la < 1) & (lb >= 0) & (lb < 1)
        if not dentro.any():
            continue
        v = ms[(lb[dentro] * mh).astype(int), (la[dentro] * mw).astype(int)]
        px = P[ok][dentro].astype(int)
        px[:, 0] = np.clip(px[:, 0], 0, W - 1); px[:, 1] = np.clip(px[:, 1], 0, H - 1)
        acum[px[:, 1], px[:, 0]] = np.maximum(acum[px[:, 1], px[:, 0]], v)
    # relleno de huecos de 1 px y suavizado para que el grabado sea legible tras el JPEG
    im = Image.fromarray((acum * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    A = np.asarray(im, np.float32) / 255.0
    # color: oscurece (quemado en la madera / pavón gastado en el acero)
    base[:] = np.clip(base * (1 - fuerza_col * A[..., None]), 0, 255)
    # normal: altura = A, hundida
    gy, gx = np.gradient(A)
    norm[..., 0] = np.clip(norm[..., 0] - gx * fuerza_nor * 255, 0, 255)
    norm[..., 1] = np.clip(norm[..., 1] - gy * fuerza_nor * 255, 0, 255)
    return acum.sum()


def glifo_nueve(lado=256):
    im = Image.new('L', (lado, lado), 0)
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', int(lado * 0.95))
    d.text((lado / 2, lado / 2), '9', font=f, fill=255, anchor='mm')
    return im


def glifo_dragon(lado=256):
    """Dragón de hierro geométrico: escudo hexagonal; dentro, cabeza triangular, cresta de tres dientes y
    ala plegada en dos facetas (solo líneas rectas y ángulos, sin ave)."""
    S = 4
    L = lado * S
    im = Image.new('L', (L, L), 0)
    d = ImageDraw.Draw(im)
    cx = cy = L / 2

    def P(x, y):  # coordenadas -1..1
        return (cx + x * L * 0.46, cy - y * L * 0.46)
    hexa = [P(math.cos(math.radians(60 * k + 30)), math.sin(math.radians(60 * k + 30))) for k in range(6)]
    d.line(hexa + [hexa[0]], fill=255, width=int(L * 0.035), joint='curve')
    # cabeza (triángulo apuntando a la derecha) + hocico
    d.polygon([P(-.05, .22), P(.42, .06), P(.05, -.14)], fill=255)
    d.polygon([P(.42, .06), P(.5, .0), P(.36, -.02)], fill=255)
    # cresta: tres dientes
    for k in range(3):
        x0 = -.35 + k * .17
        d.polygon([P(x0, .26 - k * .02), P(x0 + .06, .5 - k * .03), P(x0 + .13, .22 - k * .02)], fill=255)
    # cuello / cuerpo
    d.polygon([P(-.05, .22), P(.05, -.14), P(-.1, -.62), P(-.3, -.62), P(-.28, -.1)], fill=255)
    # ala plegada: dos facetas
    d.polygon([P(-.28, -.05), P(-.78, .36), P(-.7, -.1), P(-.4, -.18)], fill=255)
    d.polygon([P(-.7, -.1), P(-.82, -.5), P(-.44, -.3), P(-.4, -.18)], fill=255)
    # cola
    d.polygon([P(-.1, -.62), P(.38, -.76), P(-.3, -.62)], fill=255)
    return im.resize((lado, lado), Image.LANCZOS)


# --------------------------------------------------------------------------------------------
def pad4(b):
    return b + b'\0' * ((4 - len(b) % 4) % 4)


def main():
    j, b = g.leer_glb(FUENTE)
    mallas = {m['nombre']: m for m in g.mallas_mundo(j, b)}
    assert len(mallas) == 14 and set(mallas) == set(PIEZAS), 'el fuente no es el esperado'

    # texturas
    def img(i):
        return Image.open(io.BytesIO(g.imagen_bytes(j, b, i))).convert('RGB')
    base = np.asarray(img(0), np.float32).copy()
    orm = np.asarray(img(1), np.float32).copy()
    nor = np.asarray(img(2), np.float32).copy()

    # 1) boca 9,6 sobre el fuente (antes de convertir)
    mallas['7']['pos'] = ensanchar_boca(mallas['7']['pos'])

    # 2) decales (en espacio del fuente). Cachas: «9» en ambos lados. Armazón: dragón en el costado derecho
    #    (fuente -X = lado derecho del tirador, el que se ve en una foto de catálogo).
    nueve = np.asarray(glifo_nueve(), np.uint8)
    dragon = np.asarray(glifo_dragon(), np.uint8)
    cn = {}
    for lado, sx in (('der', -1), ('izq', 1)):
        cn[lado] = rasterizar_decal(base, nor, mallas['1'], (sx * 22, -42, -206), (sx, 0, 0), (0, 1, 0), 34, nueve, 0.78, 0.55,
                                    tol_plano=9)
    cn['dragon'] = rasterizar_decal(base, nor, mallas['1'], (-16, 12, -35), (-1, 0, 0), (0, 1, 0), 52, dragon, 0.6, 0.5,
                                    tol_plano=3)
    print('decales (px pintados):', cn)

    # 3) rugosidad: la madera venía en 0 (espejo). G' = 0.22 + 0.78 G
    orm[..., 1] = 255 * (0.22 + 0.78 * orm[..., 1] / 255.0)

    def jpg(a, q, sub):
        buf = io.BytesIO()
        Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(buf, 'JPEG', quality=q, subsampling=sub, optimize=True)
        return buf.getvalue()
    # el albedo fuente es muy oscuro para un motor sin gestión de color: se aclara (pavón azulado ~0,25)
    base = np.clip(base * 1.9 + 10, 0, 255)
    tex = [jpg(base, 88, 2), jpg(orm, 90, 0), jpg(nor, 93, 0)]
    for k, t in enumerate(tex):
        print('textura', k, len(t) // 1024, 'KB')

    # 4) piezas por grupo (geometría en espacio del juego, relativa al pivote del grupo)
    piv = {k: a_juego(v) for k, v in PIVOTES_SRC.items()}
    grupos = {}
    for nodo, (gr, desc) in PIEZAS.items():
        grupos.setdefault(gr, []).append(nodo)

    trozos = []
    bufferViews, accessors, meshes, nodes = [], [], [], []

    def add_bv(data, target=None):
        off = sum(len(t) for t in trozos)
        data = pad4(data)
        trozos.append(data)
        bv = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
        if target:
            bv['target'] = target
        bufferViews.append(bv)
        return len(bufferViews) - 1

    def add_acc(arr, tipo, comp, target=None, minmax=False):
        bv = add_bv(arr.tobytes(), target)
        a = {'bufferView': bv, 'componentType': comp, 'count': int(arr.shape[0]), 'type': tipo}
        if minmax:
            a['min'] = [float(x) for x in arr.min(0)]
            a['max'] = [float(x) for x in arr.max(0)]
        accessors.append(a)
        return len(accessors) - 1

    totales = {'tri': 0, 'vert': 0}

    def malla_de(nodo, pivote):
        m = mallas[nodo]
        pos = a_juego(m['pos']) - pivote
        nr = dir_juego(m['nor'])
        tn = m['tan']
        at = {}
        at['POSITION'] = add_acc(pos.astype(np.float32), 'VEC3', 5126, 34962, True)
        at['NORMAL'] = add_acc(nr.astype(np.float32), 'VEC3', 5126, 34962)
        if tn is not None:
            t4 = np.concatenate([dir_juego(tn[:, :3]), tn[:, 3:4]], 1)
            at['TANGENT'] = add_acc(t4.astype(np.float32), 'VEC4', 5126, 34962)
        at['TEXCOORD_0'] = add_acc(m['uv'].astype(np.float32), 'VEC2', 5126, 34962)
        # el giro 180° en Y es una rotación propia (det +1): el orden de triángulos se conserva
        ix = add_acc(m['idx'].astype(np.uint16).reshape(-1, 1), 'SCALAR', 5123, 34963)
        meshes.append({'name': 'malla_' + PIEZAS[nodo][0] + '_' + nodo, 'primitives': [{'attributes': at, 'indices': ix, 'material': 0}]})
        totales['tri'] += len(m['idx']) // 3
        totales['vert'] += len(m['pos'])
        return len(meshes) - 1

    def nuevo_nodo(nombre, trans, padre=None, extras=None, mesh=None):
        n = {'name': nombre}
        if np.abs(trans).max() > 0:
            n['translation'] = [float(x) for x in trans]
        if extras:
            n['extras'] = extras
        if mesh is not None:
            n['mesh'] = mesh
        nodes.append(n)
        k = len(nodes) - 1
        if padre is not None:
            nodes[padre].setdefault('children', []).append(k)
        return k

    cero = np.zeros(3)
    # movimientos de cada pieza móvil (el runtime los lee de los extras; se repiten en arma_c10_22.js como respaldo)
    mov = {
        'cerrojo': {'tipo': 'desliza', 'eje': [0, 0, 1], 'recorrido': 0.0225, 'nota': 'cerrojo atrás = +Z (hacia el tirador)'},
        'martillo': {'tipo': 'gira', 'eje': [1, 0, 0], 'rango': [0.0, 0.62], 'nota': 'rad; positivo = amartillado (hacia atrás)'},
        'gatillo': {'tipo': 'gira', 'eje': [1, 0, 0], 'rango': [0.0, 0.5], 'nota': 'rad; positivo = tirado'},
        'seguro': {'tipo': 'gira', 'eje': [1, 0, 0], 'rango': [0.0, 0.7], 'nota': 'rad; positivo = puesto'},
        'pestillo': {'tipo': 'gira', 'eje': [1, 0, 0], 'rango': [0.0, 0.2]},
        'anilla': {'tipo': 'pendulo', 'eje': [1, 0, 0]},
        'canon': {'tipo': 'desliza', 'eje': [0, 0, 1], 'recorrido': 0.004, 'nota': 'retroceso corto del cañón'},
    }
    raiz = nuevo_nodo('c10_22', cero, None, {
        'arma': 'Eisenmark C10/22', 'calibre': '9,6 x 19 mm', 'escala_m_por_unidad_fuente': ESCALA, 'largo_m': 0.312,
        'ejes': 'canon hacia -Z, arriba +Y, derecha del tirador +X; origen en el tornillo de las cachas',
        'licencia': 'Modelo base C96 pistol por luka.macurov, CC-BY 4.0, https://sketchfab.com/3d-models/c96-pistol-8cff1263f74a42cabde6cd4f77470f90',
        'piezas': {k: v[1] + ' (' + v[0] + ')' for k, v in PIEZAS.items()}})
    cuerpo = nuevo_nodo('cuerpo', cero, raiz)
    pivotes_abs = {'cuerpo': piv['cuerpo']}
    for gr in ['cuerpo', 'canon', 'cerrojo', 'martillo', 'gatillo', 'seguro', 'pestillo', 'anilla']:
        pv = piv[gr]
        if gr == 'cuerpo':
            nodo_g = cuerpo
        else:
            nodo_g = nuevo_nodo(gr, pv - piv['cuerpo'], cuerpo, {'mov': mov[gr]} if gr in mov else None)
        for pz in grupos[gr]:
            mi = malla_de(pz, pv)
            nuevo_nodo('pieza_%s_%s' % (gr, pz), cero, nodo_g, {'fuente_nodo': pz, 'desc': PIEZAS[pz][1]}, mesh=mi)
    # puntos de anclaje (sin geometría); el 'canon' lleva boca y mira delantera para que acompañen su retroceso
    for nom, pt in PUNTOS_SRC.items():
        pj = a_juego(pt)
        padre = cuerpo
        nuevo_nodo(nom, pj - piv['cuerpo'], padre)

    jsn = {
        'asset': {'version': '2.0', 'generator': 'tools/armas/convertir_c10_22.py',
                  'copyright': 'Basado en «C96 pistol» de luka.macurov (CC-BY 4.0)',
                  'extras': {'author': 'luka.macurov', 'license': 'CC-BY-4.0', 'source': 'https://sketchfab.com/3d-models/c96-pistol-8cff1263f74a42cabde6cd4f77470f90'}},
        'scene': 0, 'scenes': [{'name': 'c10_22', 'nodes': [raiz]}], 'nodes': nodes, 'meshes': meshes,
        'accessors': accessors, 'bufferViews': bufferViews,
        'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}],
    }
    # imágenes al final del buffer
    imgs = []
    for k, t in enumerate(tex):
        bv = add_bv(t)
        imgs.append({'bufferView': bv, 'mimeType': 'image/jpeg', 'name': ['basecolor', 'orm', 'normal'][k]})
    jsn['bufferViews'] = bufferViews
    jsn['images'] = imgs
    jsn['textures'] = [{'sampler': 0, 'source': i} for i in range(3)]
    jsn['materials'] = [{'name': 'c10_22_acero_y_madera', 'doubleSided': False,
                         'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 1}},
                         'occlusionTexture': {'index': 1}, 'normalTexture': {'index': 2}}]
    g.escribir_glb(SALIDA, jsn, trozos)
    tam = os.path.getsize(SALIDA)
    print('GLB: %s  %.1f KB  %d triángulos, %d vértices' % (SALIDA, tam / 1024, totales['tri'], totales['vert']))
    with open(SALIDA_B64, 'w') as f:
        f.write('/* Generado por tools/armas/convertir_c10_22.py: GLB de la C10/22 en base64 (para abrir el visor sin servidor). */\n')
        f.write("window.C10_22_B64='" + base64.b64encode(open(SALIDA, 'rb').read()).decode() + "';\n")
    print('b64:', os.path.getsize(SALIDA_B64) // 1024, 'KB')


if __name__ == '__main__':
    main()
