# Kit para editar la skin del soldado de Comunicaciones: láminas en PNG, caras al derecho y guía de partes. Desde operacion-plata/: python3 tools/soldado_comunicaciones_kit.py CARPETA
#   python3 tools/soldado_comunicaciones_kit.py CARPETA --guarda    pega las caras editadas en las láminas y las deja en CARPETA/listas/ como JPG
import sys, os
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'forja')); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from soldado_comunicaciones import HO
S = sys.argv[1]; B = (1130, 0, 2048, 530); os.makedirs(S, exist_ok=True)
if '--guarda' in sys.argv:
    os.makedirs(S + '/listas', exist_ok=True)
    for i in (1, 2, 3): a = Image.open(f'{S}/soldado_{i}.png').convert('RGB'); a.paste(Image.open(f'{S}/cara_{i}.png').convert('RGB').rotate(180), B[:2]); a.save(f'{S}/listas/skin_com_{i}.jpg', quality=93, subsampling=0)
    sys.exit()
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
for i in (1, 2, 3): a = Image.open(f'modelos/skin_com_{i}.jpg').convert('RGB'); a.save(f'{S}/soldado_{i}.png'); a.crop(B).rotate(180).save(f'{S}/cara_{i}.png')
g = Image.open('modelos/skin_com_1.jpg').convert('RGB'); g = Image.blend(g, Image.new('RGB', g.size, (120, 130, 150)), .2); d = ImageDraw.Draw(g)
NO = dict(casco='CASCO', cuello='CUELLO', forro='FORRO', hombrera='HOMBRERA', estuche='ESTUCHE', boton='BOTÓN', hebilla='HEBILLA', cordon='CORDÓN', correa='CORREA', barbijo='BARBIJO', polaina='POLAINA', bota='BOTÍN', suela='SUELA')
for t, b in [('CARA (cabeza abajo)', B), ('GUANTES', (2, 2, 1040, 205)), ('MANGAS', (2, 212, 1004, 1012)), ('GUERRERA', (2, 1020, 984, 2010)), ('BREECHES', (992, 1390, 2044, 2010))] + [(NO[k], (x, y, x + w, y + h)) for k, (x, y, w, h) in HO.items()]:
    d.rectangle(b, outline=(255, 210, 40), width=4); f = F
    while (d.textlength(t, font=f) > max(56, b[2] - b[0] - 12) or f.size > b[3] - b[1] - 4) and f.size > 11: f = F.font_variant(size=f.size - 1)
    q = d.textbbox((b[0] + 6, b[1] + 3), t, font=f); d.rectangle((q[0] - 3, q[1] - 2, q[2] + 3, q[3] + 2), fill=(0, 0, 0)); d.text((b[0] + 6, b[1] + 3), t, font=f, fill=(255, 225, 90))
g.save(S + '/guia_partes.jpg', quality=90)
