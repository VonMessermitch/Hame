#!/usr/bin/env python3
"""Arma operacion-plata/index.html: un solo archivo, sin red. Uso: python3 operacion-plata/build.py"""
import base64, gzip, glob, os, re
A = os.path.dirname(os.path.abspath(__file__)); H = os.path.dirname(A)
r = lambda p: open(p, encoding='utf-8').read(); rb = lambda p: open(p, 'rb').read(); b64 = lambda b: base64.b64encode(b).decode(); gz = lambda b: b64(gzip.compress(b, 9, mtime=0))
S = lambda i, d: '<script type="text/plain" %s>%s</script>\n' % (i, d)
d = S('id="d_bin"', gz(rb(A + '/assets/modelos.bin'))) + S('id="d_cab"', gz(rb(A + '/assets/modelos.json')))
for f in sorted(glob.glob(A + '/assets/tex/t*.jpg')): d += S('data-tex="%s"' % re.findall(r't(\d+)\.jpg', f)[0], b64(rb(f)))
d += S('id="glb_brazos_fp"', gz(rb(H + '/veil-below/assets/brazos_fp.glb')))
for k, c in (('', 'snd'), ('v_', 'voz')):
    for f in sorted(glob.glob(A + '/%s/*.mp3' % c)): d += S('data-snd="%s%s"' % (k, os.path.basename(f)[:-4]), b64(rb(f)))
esc = lambda t: t.replace('</script', '<\\/script')
js = ''.join('<script>%s</script>\n' % esc(r(p)) for p in (H + '/vendor/three.r128.min.js', H + '/vendor/GLTFLoader.r128.js'))
js += '<script>\n' + esc('\n'.join(r(p) for p in sorted(glob.glob(A + '/src/[0-9]*.js'))).replace("'use strict';\n", '')) + '\n</script>'
h = r(A + '/src/plantilla.html').replace('<!--DATOS-->', d).replace('<!--CODIGO-->', js)
open(A + '/index.html', 'w', encoding='utf-8').write(h); print('index.html %.2f MB' % (len(h.encode()) / 1048576))
