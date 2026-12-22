#!/usr/bin/env python3
"""Arma Aethrion_Shadows_of_1919.html (un solo archivo, sin red) desde los kits del repo + shadows1919/src."""
import pathlib
R = pathlib.Path(__file__).resolve().parents[2]; S = R / 'shadows1919'
LIB = ['vendor/three.r128.min.js', 'shadows1919/vendor/yuka.min.js', 'recursos/uniformes/uniformes_aethrion.js', 'recursos/personajes/soldados_fpsc.js',
       'recursos/personajes/soldado_proc.js', 'recursos/personajes/anim_soldado.js', 'recursos/fortificaciones/fort_kit.js', 'recursos/flora/flora_aethrion.js']
esc = lambda t: t.replace('</script', '<\\/script')
g = ''.join(f'<script>/* {p} */\n{esc((R / p).read_text("utf8"))}\n</script>\n' for p in LIB)
g += '<script>(function(){"use strict";\n' + esc('\n'.join((S / 'src' / f).read_text('utf8') for f in ('mundo.js', 'ia.js', 'juego.js'))) + '\n})();</script>\n'
out = R / 'Aethrion_Shadows_of_1919.html'; out.write_text((S / 'src/pagina.html').read_text('utf8').replace('<!--GUIONES-->', g), 'utf8'); print(out, out.stat().st_size // 1024, 'KB')
