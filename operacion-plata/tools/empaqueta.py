#!/usr/bin/env python3
"""Copia de modelos/ más liviana de bajar y con la misma calidad, para alojar el juego donde hay un tope de tamaño (el artefacto: 256 MB).
   Las texturas PNG pasan a WebP sin pérdida (se comprueba píxel por píxel) y las imágenes que solo usan piezas que el juego no muestra quedan en 1×1. Mallas y JPEG, sin tocar.
   --chico: además, texturas de color a 1024 como mucho y las demás (relieve, rugosidad, metal, sombra) a la mitad. Las mallas no cambian nunca.
   --chico y --media: además salen las tangentes, que el juego no usa.
   --media: ninguna textura pasa de 1024 (lo mismo que el motor hace en calidad media y baja): son las copias de modelos/media, para que el teléfono baje menos.
   --gz: el archivo sale comprimido con gzip si así ahorra más de 100 KB (src/21_originales.js lo abre).
   Uso: python3 -I tools/empaqueta.py SALIDA [--chico] [--gz] [archivo.glb ...]"""
CHICO = '--chico' in __import__('sys').argv; MEDIA = '--media' in __import__('sys').argv
import sys, os, io, json, struct, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SAL = sys.argv[1]; os.makedirs(SAL, exist_ok=True); T = {**json.load(open(A + '/assets/originales.json')), **json.load(open(A + '/assets/tripo.json'))}; NADA = io.BytesIO(); Image.new('RGB', (1, 1), (255, 255, 255)).save(NADA, 'PNG')
def ref(o, S):   # texturas nombradas dentro de un material
    if isinstance(o, dict):
        for k, v in o.items(): S.add(v['index']) if k.endswith('Texture') and isinstance(v, dict) and 'index' in v else ref(v, S)
    elif isinstance(o, list): [ref(v, S) for v in o]
def poco(b): import gzip; z = gzip.compress(b, 9, mtime=0); return z if len(z) < len(b) - 100000 else b
def uno(f):
    b = open(A + '/modelos/' + f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; O = []
    for g in j.get('images', []):   # texturas sueltas: vuelven adentro
        if 'uri' in g: u = g.pop('uri'); d = open(A + '/modelos/' + os.path.basename(u), 'rb').read(); B += b'\0' * (-len(B) % 4); g['bufferView'] = len(j['bufferViews']); g['mimeType'] = 'image/' + u.rsplit('.', 1)[1]; j['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=len(d))); B += d
    for t in j.get('textures', []):
        w = t.get('extensions', {}).pop('EXT_texture_webp', None)
        if w: t['source'] = w['source']; t['extensions'] or t.pop('extensions')
    for k in ('extensionsUsed', 'extensionsRequired'):
        if k in j: j[k] = [x for x in j[k] if x != 'EXT_texture_webp'] or j.pop(k) and []
        if not j.get(k, 1): del j[k]
    def baja(i):
        q = j['nodes'][i]
        if 'mesh' in q: O.extend(p.get('material') for p in j['meshes'][q['mesh']]['primitives'])
        for c in q.get('children', []): baja(c)
    for r in j['scenes'][j.get('scene', 0)]['nodes']: baja(r)
    us = set()
    for g in T.values():
        if g['f'] + '.glb' == f: us |= {O[i] for i in g['m']} if 'm' in g else set(O)
    tx = set(); [ref(j['materials'][m], tx) for m in us if m is not None]; im = {j['textures'][t]['source'] for t in tx if 'source' in j['textures'][t]}; nuevo = {}; quit_ = 0; cl = set()
    for m in us:
        q = j['materials'][m] if m is not None else {}; pb = q.get('pbrMetallicRoughness', {}); sg = q.get('extensions', {}).get('KHR_materials_pbrSpecularGlossiness', {})
        for t in (pb.get('baseColorTexture'), sg.get('diffuseTexture'), q.get('emissiveTexture')):
            if t: cl.add(j['textures'][t['index']]['source'])
    for i, g in enumerate(j.get('images', [])):
        v = j['bufferViews'][g['bufferView']]; o = v.get('byteOffset', 0); d = B[o:o + v['byteLength']]
        if i not in im: nuevo[g['bufferView']] = NADA.getvalue(); g['mimeType'] = 'image/png'; quit_ += 1; continue
        if CHICO or MEDIA:
            p = Image.open(io.BytesIO(d)); l = max(p.size); q = min(l, 1024) if i in cl or MEDIA else max(min(l, 256), min(l, 2048) // 2 if l <= 1024 else 512)
            if q < l:
                al = p.mode in ('RGBA', 'LA') or 'transparency' in p.info; p = p.convert('RGBA' if al else 'RGB').resize((max(1, p.size[0] * q // l), max(1, p.size[1] * q // l)), Image.LANCZOS); s = io.BytesIO(); jp = d[:2] == b'\xff\xd8'; p.save(s, 'JPEG', quality=93) if jp else p.save(s, 'WEBP', lossless=True, exact=True, quality=70, method=4); nuevo[g['bufferView']] = s.getvalue(); g['mimeType'] = 'image/jpeg' if jp else 'image/webp'; continue
        if d[:4] != b'\x89PNG' or d[24] != 8 or b'gAMA' in d[:200] or b'iCCP' in d[:200]: continue
        p = Image.open(io.BytesIO(d)); p = p.convert('RGBA' if p.mode in ('RGBA', 'LA') or 'transparency' in p.info else 'RGB'); s = io.BytesIO(); p.save(s, 'WEBP', lossless=True, exact=True, quality=70, method=4); w = Image.open(io.BytesIO(s.getvalue())).convert(p.mode); assert np.array_equal(np.asarray(w), np.asarray(p)), f
        if s.tell() < len(d): nuevo[g['bufferView']] = s.getvalue(); g['mimeType'] = 'image/webp'
    if CHICO or MEDIA:   # las tangentes y el segundo mapa de coordenadas no los lee el motor (matOri las apaga): los bloques que quedan sin uso no se guardan
        for q in j['meshes']:
            for x in q['primitives']: [x['attributes'].pop(k, 0) for k in ('TANGENT', 'TEXCOORD_1', 'TEXCOORD_2', 'TEXCOORD_3')]
        ac = {a for q in j['meshes'] for x in q['primitives'] for a in [*x['attributes'].values(), x.get('indices'), *[b for t in x.get('targets', []) for b in t.values()]] if a is not None} | {q['inverseBindMatrices'] for q in j.get('skins', []) if 'inverseBindMatrices' in q} | {a for n in j.get('animations', []) for q in n['samplers'] for a in (q['input'], q['output'])}
        ub = {a['bufferView'] for i, a in enumerate(j['accessors']) if i in ac and 'bufferView' in a} | {g['bufferView'] for g in j.get('images', [])}
        for i, a in enumerate(j['accessors']):
            if i not in ac and a.get('bufferView') not in ub: a.pop('bufferView', 0); a.pop('byteOffset', 0); a['count'] = 1; a.pop('min', 0); a.pop('max', 0)
        for i, v in enumerate(j['bufferViews']):
            if i not in ub: nuevo[i] = b'\0' * 64
    C = b''
    for i, v in enumerate(j['bufferViews']): o = v.get('byteOffset', 0); d = nuevo.get(i, B[o:o + v['byteLength']]); v['byteOffset'] = len(C); v['byteLength'] = len(d); C += d + b'\0' * (-len(d) % 4)
    j['buffers'][0]['byteLength'] = len(C); h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); s = struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(C)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(C), b'BIN\0') + C; s = poco(s) if '--gz' in sys.argv else s; open(SAL + '/' + f, 'wb').write(s); print(f, len(b) >> 10, '->', len(s) >> 10, 'KB, imágenes sin uso', quit_, flush=True)
for f in [x for x in sys.argv[2:] if x[:2] != '--'] or sorted(x for x in os.listdir(A + '/modelos') if x.endswith('.glb')): uno(f)
