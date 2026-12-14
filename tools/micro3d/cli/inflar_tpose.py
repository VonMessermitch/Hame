#!/usr/bin/env python3
"""inflar_tpose · modelo 3D a partir de DOS fotos en T-pose (frente y espalda) sobre fondo de estudio liso.

Método («inflado» de silueta, al estilo Teddy / Monster Mash):
  1. Segmenta cada foto contra un fondo modelado como superficie polinómica (sirve para estudios con degradado).
  2. Con la distancia de cada píxel al borde de la silueta (d) y el radio local de la pieza (R, máximo de d en
     un entorno) calcula un grosor de sección circular: h = k·sqrt(2·R·d − d²). Brazos, piernas y cabeza salen
     como tubos redondeados; el torso, algo achatado (k < 1).
  3. Arma una capa delantera (+Z) y otra trasera (−Z) sobre una grilla y las cose por el borde: malla cerrada.
  4. Colorea por vértice: el frente con la foto de frente, la espalda con la de atrás (espejada y alineada).
  5. Escribe un GLB (POSITION + NORMAL + COLOR_0), con el frente hacia +Z, los pies en y=0 y la altura pedida.

Límite honesto: es una reconstrucción 2,5D. No inventa lo que ninguna foto ve (costados, entre el brazo y el
torso, debajo del casco), el perfil es siempre redondeado y las partes salientes (cantimplora, cartucheras)
quedan pegadas al cuerpo. Sirve como base o para NPC lejanos; para un personaje principal hace falta un
modelo de IA multivista (TRELLIS) o modelado a mano.

Uso:
  python3 inflar_tpose.py frente.jpg espalda.jpg salida.glb [--alto 1.8] [--paso 2] [--k 0.72] [--borde 8]
  Para bajar triángulos después: npm run aethrion -- salida.glb --tris 3000 ...
"""
import argparse, json, struct, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd


def segmentar(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    H, W, _ = im.shape
    yy, xx = np.mgrid[0:H, 0:W]
    X, Y = xx / W - .5, yy / H - .5
    A = np.stack([np.ones_like(X), X, Y, X * X, X * Y, Y * Y, X ** 3, X * X * Y, X * Y * Y, Y ** 3], -1).reshape(-1, 10)
    sat = im.max(2) - im.min(2)
    lum = im.mean(2)
    fondo = (sat < 12) & (lum > 90)
    for _ in range(3):                                   # ajuste iterativo del fondo
        idx = np.flatnonzero(fondo.ravel())[::7]
        coef = np.stack([np.linalg.lstsq(A[idx], im[..., c].ravel()[idx], rcond=None)[0] for c in range(3)], -1)
        bg = (A @ coef).reshape(H, W, 3)
        d = np.sqrt(((im - bg) ** 2).sum(2))
        fondo = d < 14
    lbg = bg.mean(2)
    sbg = bg.max(2) - bg.min(2)
    obj = ((d > 30) & (np.abs(sat - sbg) > 6)) | (lum < lbg - 70) | (np.abs(sat - sbg) > 16)
    obj = nd.binary_opening(obj, iterations=2)
    lab, n = nd.label(obj)
    if n > 1:
        obj = lab == (1 + int(np.argmax(nd.sum(obj, lab, range(1, n + 1)))))
    obj = nd.binary_fill_holes(nd.binary_closing(obj, iterations=3))
    return im, obj


def limpiar_borde(im, m, r):
    """Copia a la franja de r píxeles del borde el color del interior más cercano (saca el halo del fondo)."""
    if r <= 0: return im
    nucleo = nd.binary_erosion(m, iterations=r)
    if not nucleo.any(): return im
    _, (iy, ix) = nd.distance_transform_edt(~nucleo, return_indices=True)
    return im[iy, ix]


def bbox(m):
    ys, xs = np.nonzero(m)
    return xs.min(), xs.max(), ys.min(), ys.max()


def glb(pos, nor, idx, nombre, col=None, uv=None, jpg=None):
    """GLB mínimo: POSITION + NORMAL + (COLOR_0 | TEXCOORD_0 con una imagen JPEG embebida) + índices."""
    pos = pos.astype(np.float32); nor = nor.astype(np.float32)
    big = len(pos) > 65535
    ind = idx.astype(np.uint32 if big else np.uint16).ravel()
    attrs = {'POSITION': 0, 'NORMAL': 1}
    acc = [{'bufferView': 0, 'componentType': 5126, 'count': len(pos), 'type': 'VEC3', 'min': pos.min(0).tolist(), 'max': pos.max(0).tolist()},
           {'bufferView': 1, 'componentType': 5126, 'count': len(pos), 'type': 'VEC3'}]
    partes = [(pos.tobytes(), 34962), (nor.tobytes(), 34962)]
    if uv is not None:
        partes.append((uv.astype(np.float32).tobytes(), 34962)); attrs['TEXCOORD_0'] = len(acc)
        acc.append({'bufferView': len(acc), 'componentType': 5126, 'count': len(pos), 'type': 'VEC2'})
    else:
        c8 = np.concatenate([np.clip(col * 255 + .5, 0, 255).astype(np.uint8), np.full((len(col), 1), 255, np.uint8)], 1)
        partes.append((c8.tobytes(), 34962)); attrs['COLOR_0'] = len(acc)
        acc.append({'bufferView': len(acc), 'componentType': 5121, 'normalized': True, 'count': len(pos), 'type': 'VEC4'})
    partes.append((ind.tobytes(), 34963))
    acc.append({'bufferView': len(acc), 'componentType': 5125 if big else 5123, 'count': len(ind), 'type': 'SCALAR'})
    if jpg is not None: partes.append((jpg, None))
    views, bins, off = [], b'', 0
    for b, tgt in partes:
        pad = (-off) % 4; bins += b'\0' * pad; off += pad
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(b)}
        if tgt: v['target'] = tgt
        views.append(v); bins += b; off += len(b)
    bins += b'\0' * ((-len(bins)) % 4)
    mat = {'name': nombre, 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0, 'roughnessFactor': 1}}
    j = {'asset': {'version': '2.0', 'generator': 'MICRO3D STUDIO · inflar_tpose'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
         'nodes': [{'mesh': 0, 'name': nombre}],
         'meshes': [{'name': nombre, 'primitives': [{'attributes': attrs, 'indices': len(acc) - 1, 'material': 0}]}],
         'materials': [mat], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(bins)}]}
    if jpg is not None:
        mat['pbrMetallicRoughness']['baseColorTexture'] = {'index': 0}
        j['images'] = [{'bufferView': len(views) - 1, 'mimeType': 'image/jpeg'}]
        j['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}]
        j['textures'] = [{'source': 0, 'sampler': 0}]
    js = json.dumps(j).encode(); js += b' ' * ((-len(js)) % 4)
    return struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bins)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bins), 0x004E4942) + bins


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('frente'); ap.add_argument('espalda'); ap.add_argument('salida')
    ap.add_argument('--alto', type=float, default=1.8, help='altura total en metros')
    ap.add_argument('--paso', type=int, default=2, help='píxeles por celda de la grilla (1 = máximo detalle)')
    ap.add_argument('--k', type=float, default=.72, help='achatado de la sección (1 = circular)')
    ap.add_argument('--suavizado', type=float, default=1.5, help='suavizado del grosor (en celdas)')
    ap.add_argument('--textura', type=int, default=0, help='alto en px de un atlas JPEG frente|espalda (0 = color por vértice). Para low-poly: --paso 10 --textura 512')
    ap.add_argument('--contorno', type=int, default=2, help='pasadas de suavizado del contorno')
    ap.add_argument('--borde', type=int, default=8, help='píxeles del borde que toman el color del interior')
    a = ap.parse_args()

    imF, mF = segmentar(a.frente)
    imB, mB = segmentar(a.espalda)
    imF = limpiar_borde(imF, mF, a.borde); imB = limpiar_borde(imB, mB, a.borde)
    fx0, fx1, fy0, fy1 = bbox(mF)
    bx0, bx1, by0, by1 = bbox(mB)

    # grilla sobre la silueta delantera
    s = max(1, a.paso)
    m = mF[::s, ::s]
    gh, gw = m.shape
    d = nd.distance_transform_edt(m)
    R = np.maximum(nd.grey_dilation(d, size=(int(9 + 40 / s),) * 2), d)       # radio local de cada pieza
    h = a.k * np.sqrt(np.maximum(0, 2 * R * d - d * d))
    h = nd.gaussian_filter(h, a.suavizado) * m
    h[m] = np.maximum(h[m], .6)                                                 # nunca espesor cero dentro

    escala = a.alto / ((fy1 - fy0 + 1) / s)                                     # metros por celda
    cx = (fx0 + fx1) / 2 / s
    ys, xs = np.nonzero(m)
    n = len(xs)
    vid = -np.ones(m.shape, np.int64); vid[ys, xs] = np.arange(n)
    X = (xs - cx) * escala
    Yw = ((fy1 / s) - ys) * escala
    Z = h[ys, xs] * escala

    # colores: frente directo; espalda espejada y llevada a la caja de la silueta trasera
    px, py = xs * s, ys * s
    cF = imF[np.clip(py, 0, imF.shape[0] - 1), np.clip(px, 0, imF.shape[1] - 1)] / 255
    u = (px - fx0) / max(1, fx1 - fx0); v = (py - fy0) / max(1, fy1 - fy0)
    bxp = np.clip((bx1 - u * (bx1 - bx0)).round().astype(int), 0, imB.shape[1] - 1)   # espejo horizontal
    byp = np.clip((by0 + v * (by1 - by0)).round().astype(int), 0, imB.shape[0] - 1)
    cB = imB[byp, bxp] / 255
    cB = np.where(mB[byp, bxp][:, None], cB, cF)                                       # fuera de la silueta trasera: color del frente

    pos = np.concatenate([np.stack([X, Yw, Z], 1), np.stack([X, Yw, -Z], 1)])
    col = np.concatenate([cF, cB])

    # caras: un quad por celda con las 4 esquinas dentro y un triángulo si tiene 3 (borde sin tanta escalera)
    a00 = vid[:-1, :-1]; a01 = vid[:-1, 1:]; a10 = vid[1:, :-1]; a11 = vid[1:, 1:]
    # orden cíclico antihorario visto desde +Z (y de imagen hacia abajo, y del mundo hacia arriba): TL, BL, BR, TR
    cyc = np.stack([a00, a10, a11, a01], -1)
    dentro = (cyc >= 0).sum(-1)
    q = cyc[dentro == 4]
    front = [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    t3 = cyc[dentro == 3]
    if len(t3):
        keep = t3 >= 0
        front.append(t3[keep].reshape(-1, 3))   # el orden cíclico se conserva al quitar la esquina que falta
    front = np.concatenate(front)
    back = front[:, ::-1] + n
    # costura: aristas dirigidas del frente sin su opuesta = borde; quad entre capa delantera y trasera
    e = np.concatenate([front[:, [0, 1]], front[:, [1, 2]], front[:, [2, 0]]])
    clave = e[:, 0] * (2 * n) + e[:, 1]; opuesta = e[:, 1] * (2 * n) + e[:, 0]
    bd = e[~np.isin(clave, opuesta)]
    a_, b_ = bd[:, 0], bd[:, 1]
    seam = np.concatenate([np.stack([b_, a_ + n, a_], 1), np.stack([b_, b_ + n, a_ + n], 1)])
    tris = np.concatenate([front, back, seam])

    # contorno: suavizado de Laplace sólo sobre los vértices del borde (quita la escalera de la grilla)
    vb = np.unique(bd)
    for _ in range(a.contorno):
        acc = np.zeros((n, 2)); cnt = np.zeros(n)
        for u0, u1 in ((a_, b_), (b_, a_)):
            np.add.at(acc, u0, np.stack([X[u1], Yw[u1]], 1)); np.add.at(cnt, u0, 1)
        X[vb] = .5 * X[vb] + .5 * acc[vb, 0] / cnt[vb]
        Yw[vb] = .5 * Yw[vb] + .5 * acc[vb, 1] / cnt[vb]
    pos = np.concatenate([np.stack([X, Yw, Z], 1), np.stack([X, Yw, -Z], 1)])
    u = (X / escala + cx) * s; u = (u - fx0) / max(1, fx1 - fx0)
    v = (fy1 / s - Yw / escala) * s; v = (v - fy0) / max(1, fy1 - fy0)

    # normales suaves
    p = pos[tris]
    fn = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    nor = np.zeros_like(pos)
    for k in range(3):
        np.add.at(nor, tris[:, k], fn)
    nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
    # en el borde las capas se tocan y la normal promedio se anula (raya negra): usar la normal hacia afuera de la silueta
    ds = nd.gaussian_filter(d, 1.5)
    gy, gx = np.gradient(ds)
    o = np.stack([-gx[ys[vb], xs[vb]], gy[ys[vb], xs[vb]], np.zeros(len(vb))], 1)
    o /= np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-9)
    nor[vb] = o; nor[vb + n] = o

    nombre = a.salida.rsplit('/', 1)[-1].rsplit('.', 1)[0]
    if a.textura > 0:
        # atlas: mitad izquierda = recorte de frente, mitad derecha = recorte de espalda espejada (misma caja normalizada)
        import io
        th = a.textura; tw = th  # cada mitad th/2 de ancho: el cuerpo en T es ~0,8 de ancho por alto, alcanza
        hw = tw // 2
        cf = Image.fromarray(imF[fy0:fy1 + 1, fx0:fx1 + 1].astype(np.uint8)).resize((hw, th), Image.LANCZOS)
        cb = Image.fromarray(imB[by0:by1 + 1, bx0:bx1 + 1][:, ::-1].astype(np.uint8)).resize((hw, th), Image.LANCZOS)
        at = Image.new('RGB', (tw, th)); at.paste(cf, (0, 0)); at.paste(cb, (hw, 0))
        bio = io.BytesIO(); at.save(bio, 'JPEG', quality=88); jpg = bio.getvalue()
        uu = (.5 + u * (hw - 1)) / tw; vv = (.5 + v * (th - 1)) / th
        uvs = np.concatenate([np.stack([uu, vv], 1), np.stack([uu + hw / tw, vv], 1)])
        out = glb(pos, nor, tris, nombre, uv=uvs, jpg=jpg)
    else:
        out = glb(pos, nor, tris, nombre, col=col)
    open(a.salida, 'wb').write(out)
    print(f'OK {a.salida}: {len(pos)} vértices, {len(tris)} triángulos, {len(out) / 1024:.0f} KB, '
          f'{(X.max() - X.min()):.2f} × {Yw.max():.2f} × {2 * Z.max():.2f} m')


if __name__ == '__main__':
    main()
