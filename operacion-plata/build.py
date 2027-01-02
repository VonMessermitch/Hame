#!/usr/bin/env python3
"""Arma operacion-plata/index.html: un solo archivo, sin red. Uso: python3 operacion-plata/build.py"""
import base64, gzip, glob, json, os, re
A = os.path.dirname(os.path.abspath(__file__)); H = os.path.dirname(A)
r = lambda p: open(p, encoding='utf-8').read(); rb = lambda p: open(p, 'rb').read(); b64 = lambda b: base64.b64encode(b).decode(); gz = lambda b: b64(gzip.compress(b, 9, mtime=0))
S = lambda i, d: '<script type="text/plain" %s>%s</script>\n' % (i, d)
# modelos del inventario + armas argentinas (tools/armas_arg.cjs): un solo binario, con los comienzos corridos
B = rb(A + '/assets/modelos.bin'); B += b'\0' * (-len(B) % 12); C = json.loads(r(A + '/assets/modelos.json')); C3 = json.loads(r(A + '/assets/armas/armas.json'))
for M in C3.values():
    for q in M['p']:
        for m in q['m']: m.update({k: m[k] + len(B) for k in 'PNCIU' if k in m})
B2 = B + rb(A + '/assets/armas/armas.bin'); B2 += b'\0' * (-len(B2) % 12); C4 = json.loads(r(A + '/assets/plancha/plancha.json'))   # coberturas y ruinas (tools/plancha.py)
for M in C4.values():
    for q in M['p']:
        for m in q['m']: m.update({k: m[k] + len(B2) for k in 'PNCIU' if k in m})
B3 = B2 + rb(A + '/assets/plancha/plancha.bin'); B3 += b'\0' * (-len(B3) % 12); C5 = {}
for D in ('equipo', 'equipo_uru'):   # equipo de cada facción (tools/equipo.py)
    Q = json.loads(r(A + '/assets/%s/equipo.json' % D))
    for M in Q.values():
        for q in M['p']:
            for m in q['m']: m.update({k: m[k] + len(B3) for k in ('P', 'N', 'C', 'I', 'U', 'I2') if k in m})
    C5.update(Q); B3 += rb(A + '/assets/%s/equipo.bin' % D); B3 += b'\0' * (-len(B3) % 12)
for D in ('ametralladora', 'campana', 'plancha_formosa', 'sable', 'navio', 'chile', 'nieve', 'pueblo', 'arboleda', 'canal', 'casa', 'helecho', 'campo', 'puerto', 'rol', 'estacion', 'pathfinder', 'paraca', 'paraca_arma', 'mauser91', 'bote38', 'chichonera', 'plancha_ciudad', 'mula', 'criollo', 'guardiamarina', 'soldado_com'):   # Vickers paraguaya (tools/ametralladora.cjs); vida de campaña (tools/plancha.py DIR formosa); cañones, erizo de acero y alambre (tools/campana.cjs); nieve, pueblo y arboleda de Sketchfab (tools/sketchfab.py)
    Q = json.loads(r(A + '/assets/%s/%s.json' % (D, D)))
    for M in Q.values():
        for m in [m for q in M.get('p', []) for m in q['m']] + ([M['piel']] if 'piel' in M else []): m.update({k: m[k] + len(B3) for k in ('P', 'N', 'C', 'I', 'U', 'J', 'W', 'SG') if k in m})
    C5.update(Q); B3 += rb(A + '/assets/%s/%s.bin' % (D, D)); B3 += b'\0' * (-len(B3) % 12)
d = S('id="d_bin"', gz(B3)) + S('id="d_cab"', gz(json.dumps({**C, **C3, **C4, **C5}, separators=(',', ':')).encode()))
for f in sorted(glob.glob(A + '/assets/tex/t*.jpg') + glob.glob(A + '/assets/armas/t*.jpg') + glob.glob(A + '/assets/plancha*/t*.jpg') + glob.glob(A + '/assets/equipo*/t*.jpg') + glob.glob(A + '/assets/correaje/t*.jpg') + glob.glob(A + '/assets/pathfinder/t*.jpg') + glob.glob(A + '/assets/paraca*/t*.jpg') + glob.glob(A + '/assets/chichonera/t*.jpg') + glob.glob(A + '/assets/mauser91/t*.jpg') + glob.glob(A + '/assets/bote38/t*.jpg') + glob.glob(A + '/assets/armas_fp/t*.jpg') + glob.glob(A + '/assets/ametralladora/t*.jpg') + glob.glob(A + '/assets/campana/t*.jpg') + glob.glob(A + '/assets/sable/t*.jpg') + glob.glob(A + '/assets/navio/t*.jpg') + glob.glob(A + '/assets/chile/t*.jpg') + glob.glob(A + '/assets/nieve/t*.jpg') + glob.glob(A + '/assets/pueblo/t*.jpg') + glob.glob(A + '/assets/arboleda/t*.webp') + glob.glob(A + '/assets/canal/t*.jpg') + glob.glob(A + '/assets/casa/t*.jpg') + glob.glob(A + '/assets/campo/t*.jpg') + glob.glob(A + '/assets/mula/t*.jpg') + glob.glob(A + '/assets/criollo/t*.jpg') + glob.glob(A + '/assets/puerto/t*.jpg') + glob.glob(A + '/assets/rol/t*.jpg') + glob.glob(A + '/assets/estacion/t*.jpg') + glob.glob(A + '/assets/helecho/t*.webp')): d += S('data-tex="%s"%s' % (re.findall(r't(\d+)\.\w+$', f)[0], ' data-m="webp"' if f.endswith('webp') else ''), b64(rb(f)))
d += S('id="d_media"', r(A + '/assets/media.json'))   # cuáles tienen copia a 1024 en modelos/media
d += S('id="d_orig"', json.dumps({**json.loads(r(A + '/assets/originales.json')), **json.loads(r(A + '/assets/tripo.json'))}, separators=(',', ':')))   # modelos originales: escala y orientación; los GLB van aparte en modelos/
d += S('id="glb_brazos_fp"', gz(rb(H + '/veil-below/assets/brazos_fp.glb')))
for f in sorted(glob.glob(A + '/recursos/fusil_cerrojo/*.mp3')): d += S('data-snd="%s"' % os.path.basename(f)[:-4], b64(rb(f)))   # tools/fusil_audio.py
for k, c in (('', 'snd'), ('v_', 'voz')):
    for f in sorted(glob.glob(A + '/%s/*.mp3' % c)): d += S('data-snd="%s%s"' % (k, os.path.basename(f)[:-4]), b64(rb(f)))
esc = lambda t: t.replace('</script', '<\\/script')
js = ''.join('<script>%s</script>\n' % esc(r(p)) for p in (H + '/vendor/three.r128.min.js', H + '/vendor/GLTFLoader.r128.js'))
js += '<script>\n' + esc('\n'.join(r(p) for p in sorted(glob.glob(A + '/src/[0-9]*.js'))).replace("'use strict';\n", '')) + '\n</script>'
h = r(A + '/src/plantilla.html').replace('<!--DATOS-->', d).replace('<!--CODIGO-->', js)
open(A + '/index.html', 'w', encoding='utf-8').write(h); print('index.html %.2f MB' % (len(h.encode()) / 1048576))
