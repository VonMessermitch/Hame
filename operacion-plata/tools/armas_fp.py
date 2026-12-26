#!/usr/bin/env python3
"""Mapas de relieve y de metal/aspereza para las armas en primera persona, sacados de los GLB del repositorio con el mismo despliegue que ya usan
   las mallas del juego.  python3 tools/armas_fp.py   (necesita pillow y numpy). Sale a assets/armas_fp/: t50… (src/35_manos.js, FPMAT dice cuál es cuál)"""
import io, json, os, struct, numpy as np
from PIL import Image
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); H = os.path.dirname(A); S = A + '/assets/armas_fp/'; os.makedirs(S, exist_ok=True)
def abre(f):
    b = open(H + '/' + f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); L = []
    for im in j['images']: v = j['bufferViews'][im['bufferView']]; o = 28 + n + v.get('byteOffset', 0); L.append(Image.open(io.BytesIO(b[o:o + v['byteLength']])).convert('RGB'))
    return j, L
def guarda(n, im, lado, q): im.resize((lado, lado), Image.LANCZOS).save(S + 't%d.jpg' % n, quality=q, optimize=True, subsampling=0 if q > 80 else 2); print(n, lado, os.path.getsize(S + 't%d.jpg' % n) // 1024, 'KB')
# Mauser C10/22: color, relieve y metal del modelo completo
j, L = abre('assets/models/weapons/eisenmark_c10_22.glb'); guarda(50, L[0], 1024, 84); guarda(51, L[2], 1024, 82); guarda(52, L[1], 512, 80)
# Mannlicher: mismo reparto de la hoja que veil-below/tools/armas_fuego.cjs
j, L = abre('assets/models/gai/mannlicher_m95_infanterie_repetier-gewehr_m.95.glb'); pos = {}; P = [(.5, .5, .25), (.75, .5, .25), (.5, 0, .5), (.5, .75, .25), (.75, .75, .25), (0, .5, .25), (0, 0, .5)]; orden = []
def rec(i):
    n = j['nodes'][i]
    if 'mesh' in n: orden.extend(p['material'] for p in j['meshes'][n['mesh']]['primitives'])
    for h in n.get('children', []): rec(h)
for r in j['scenes'][j.get('scene', 0)]['nodes']: rec(r)
no, orm = Image.new('RGB', (1024, 1024), (128, 128, 255)), Image.new('RGB', (1024, 1024), (255, 200, 0))
for m, (u, v, s) in zip(orden, P):
    q = j['materials'][m]; img = lambda t: L[j['textures'][t['index']]['source']].resize((int(s * 1024),) * 2, Image.LANCZOS); c = (int(u * 1024), int(v * 1024)); no.paste(img(q['normalTexture']), c); orm.paste(img(q['pbrMetallicRoughness']['metallicRoughnessTexture']), c)
guarda(53, no, 1024, 82); guarda(54, orm, 512, 80)
# subfusil: materiales repetidos (acero, acero claro, cuero, nogal)
j, L = abre('assets/models/weapons/veyrn_sturm_v22k.glb'); I = {im['name']: L[i] for i, im in enumerate(j['images'])}
for n, k in ((55, 'acero'), (57, 'acero_claro'), (59, 'nogal')): guarda(n, I[k + '_normal'], 512, 78); guarda(n + 1, I[k + '_orm'], 256, 78)
# manga y guantes
j, L = abre('veil-below/assets/brazos_fp.glb'); guarda(61, L[1], 512, 80)
# Steyr M1912: color, relieve y metal del modelo completo
j, L = abre('assets/models/gai/steyr_hahn_m1912_m12_hand_gun.glb'); print([i.size for i in L]); guarda(280, L[0], 1024, 86); guarda(281, L[2], 1024, 84); guarda(282, L[1], 512, 82)
