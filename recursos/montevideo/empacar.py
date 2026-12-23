#!/usr/bin/env python3
"""Arma la galería en un solo archivo, sin red. Uso: python3 recursos/montevideo/empacar.py SALIDA.html"""
import base64, json, re, sys
from pathlib import Path
A = Path(__file__).resolve().parent; H = A.parents[1]; M = H / 'assets/models/montevideo'
h = (A / 'galeria.html').read_text(); esc = lambda t: t.replace('</script', '<\\/script')
js = ''.join('<script>%s</script>\n' % esc(p.read_text()) for p in (H / 'vendor/three.r128.min.js', H / 'vendor/GLTFLoader.r128.js', A / 'montevideo_kit.js'))
L = json.loads((M / 'montevideo.json').read_text()); D = {n: base64.b64encode((M / (n + '.glb')).read_bytes()).decode() for n in L}
js += '<script>MONTEVIDEO.lista=%s;MONTEVIDEO.datos=%s</script>' % (json.dumps(L, ensure_ascii=False), json.dumps(D))
i, j = h.index('<!--LIBS-->'), h.index('<!--/LIBS-->'); Path(sys.argv[1]).write_text(h[:i] + js + h[j + 12:]); print(sys.argv[1], round(Path(sys.argv[1]).stat().st_size / 1048576, 2), 'MB')
