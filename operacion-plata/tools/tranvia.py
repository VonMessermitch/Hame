#!/usr/bin/env python3
"""Letrero del tranvía: «BAHNEN DER STADT CÖLN», el escudo de Colonia y el destino «Rundbahn» pasan a un rótulo de Montevideo inventado para el juego (no copia el de ninguna empresa real).
   python3 -I tools/tranvia.py ENTRADA.glb SALIDA.glb      Solo cambia los píxeles de esos carteles; la malla y lo demás quedan como los hizo felixoesinghaus (CC BY 4.0, modificado)."""
import sys, io, json, struct, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; F = '/usr/share/fonts/truetype/'
img = lambda i: (lambda v: B[v.get('byteOffset', 0):][:v['byteLength']])(j['bufferViews'][j['images'][i]['bufferView']])
de = {m['name']: m for m in j['materials']}; col = lambda n: j['textures'][de[n]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']; nor = lambda n: j['textures'][de[n]['normalTexture']['index']]['source']
def letrero(im, caja, txt, f, alto, color, sombra=None, tr=0, giro=1, sep=0):
    """tapa la caja con el fondo de al lado y escribe; giro 1 = la hoja está de cabeza, 2 = en espejo vertical"""
    x0, y0, x1, y1 = caja; w, h = x1 - x0, y1 - y0; L = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(L); fo = ImageFont.truetype(F + f, alto); an = [d.textlength(c, font=fo) + sep for c in txt]; x = (w - sum(an) + sep) / 2; y = h / 2
    for c, a in zip(txt, an):
        if sombra: d.text((x + 1.5, y + 1.5), c, font=fo, fill=sombra, anchor='lm')
        d.text((x, y), c, font=fo, fill=color, anchor='lm'); x += a
    L = L.transpose(Image.ROTATE_180 if giro == 1 else Image.FLIP_TOP_BOTTOM); im.paste(L, (x0, y0), L)
P = Image.open(io.BytesIO(img(col('floor')))).convert('RGB'); A = np.asarray(P).copy()
# franja del nombre: el fondo sale de su propia fila, de un tramo sin letras
y0, y1, x0, x1 = 692, 725, 116, 816; A[y0:y1, x0:x1] = np.tile(A[y0:y1, 84:104], (1, 35, 1))[:, :x1 - x0]; P = Image.fromarray(A); letrero(P, (x0, y0, x1, y1), 'TRANVÍAS DE MONTEVIDEO', 'liberation/LiberationSans-Bold.ttf', 25, (156, 112, 42), (74, 66, 36), sep=8)
# medallón: sol con cara lisa, de rayos rectos y ondeados
cx, cy, r, K = 460, 617, 55, 8; S = Image.new('RGBA', (r * 2 * K,) * 2, (0, 0, 0, 0)); d = ImageDraw.Draw(S); c = r * K; d.ellipse((0, 0, c * 2, c * 2), fill=(52, 66, 44, 255))
for i in range(16):
    a = i * math.pi / 8; q = [(c + math.cos(a + t) * c * u, c + math.sin(a + t) * c * u) for t, u in ((-.13, .46), (0 if i % 2 else .07, .93), (.13, .46))]; d.polygon(q, fill=(214, 172, 74, 255))
d.ellipse((c * .56, c * .56, c * 1.44, c * 1.44), fill=(222, 182, 86, 255), outline=(120, 86, 30, 255), width=K * 2); S = S.resize((r * 2,) * 2, Image.LANCZOS); P.paste(S, (cx - r, cy - r), S)
Q = Image.open(io.BytesIO(img(col('roof')))).convert('RGB'); A = np.asarray(Q).copy(); gx0, gy0, gx1, gy1 = 868, 1112, 1092, 1192; m = np.asarray(Q.convert('L'))[gy0:gy1, gx0:gx1] < 158; m = np.asarray(Image.fromarray(m).filter(ImageFilter.MaxFilter(9))) > 0
f = A[gy0 - 82:gy1 - 82, gx0:gx1]; q = A[gy0:gy1, gx0:gx1]; q[m] = f[m]; A[gy0:gy1, gx0:gx1] = q; Q = Image.fromarray(A); letrero(Q, (gx0 - 14, gy0, gx1 + 14, gy1), 'ADUANA', 'liberation/LiberationSans-Bold.ttf', 52, (14, 14, 14), giro=2, sep=2)
# el mapa de sombra, rugosidad y metal también traía el nombre y el escudo viejos: mismas zonas, con el rótulo y el sol nuevos en metal
orm = j['textures'][de['floor']['pbrMetallicRoughness']['metallicRoughnessTexture']['index']]['source']; M = Image.open(io.BytesIO(img(orm))).convert('RGB'); A = np.asarray(M).copy(); LISO, METAL = tuple(int(v) for v in np.median(A[560:660, 200:330].reshape(-1, 3), 0)), tuple(int(v) for v in A[617 - 60, 460])
A[y0:y1, x0:x1] = np.tile(A[y0:y1, 84:104], (1, 35, 1))[:, :x1 - x0]; M = Image.fromarray(A); letrero(M, (x0, y0, x1, y1), 'TRANVÍAS DE MONTEVIDEO', 'liberation/LiberationSans-Bold.ttf', 25, METAL, sep=8)
so = np.asarray(S); sol = Image.fromarray(((so[..., 0] > 130) * so[..., 3]).astype('u1')); ImageDraw.Draw(M).ellipse((cx - r, cy - r, cx + r, cy + r), fill=LISO); M.paste(METAL, (cx - r, cy - r), sol); print('liso', LISO, 'metal', METAL)
nue = {}; s = io.BytesIO(); M.save(s, 'PNG', optimize=True); nue[j['images'][orm]['bufferView']] = s.getvalue()
if '--orm' in sys.argv: P = Q = None   # la entrada ya tiene los colores cambiados
for mat, im in (('floor', P), ('roof', Q)) if P else (): s = io.BytesIO(); im.save(s, 'JPEG', quality=96, subsampling=0); nue[j['images'][col(mat)]['bufferView']] = s.getvalue(); len(sys.argv) > 3 and sys.argv[3][:2] != '--' and im.save(sys.argv[3] + '/%s.png' % mat)
C = b''
for i, v in enumerate(j['bufferViews']): o = v.get('byteOffset', 0); d = nue.get(i, B[o:o + v['byteLength']]); v['byteOffset'] = len(C); v['byteLength'] = len(d); C += d + b'\0' * (-len(d) % 4)
j['buffers'][0]['byteLength'] = len(C); h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(sys.argv[2], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(C)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(C), b'BIN\0') + C)
