#!/usr/bin/env python3
"""Arma veil-below/index.html: un solo archivo, sin red. Uso: python3 veil-below/build.py"""
import base64, gzip, glob, os
A = os.path.dirname(os.path.abspath(__file__)); H = os.path.dirname(A); Y = os.path.join(H, '..', 'yuka-aethrion-', 'build', 'yuka.min.js')
r = lambda p: open(p, encoding='utf-8').read(); b64 = lambda b: base64.b64encode(b).decode()
yk = os.path.join(A, 'vendor', 'yuka.min.js')
if not os.path.exists(yk): os.makedirs(os.path.dirname(yk), exist_ok=True); open(yk, 'w', encoding='utf-8').write(r(Y))
I = {'ataque': 'M5 19L17 7M14 4l6 6M4 16l4 4', 'bloqueo': 'M12 3l8 3v6c0 5-4 8-8 9c-4-1-8-4-8-9V6z', 'esquiva': 'M4 12h13M12 6l6 6l-6 6M4 7v10', 'patada': 'M8 3v9l-2 5h13c0-3-3-4-6-4V3', 'salto': 'M12 20V5M6 11l6-6l6 6', 'agach': 'M12 4v11M6 9l6 6l6-6M5 20h14', 'usar': 'M8 12V6a1.5 1.5 0 0 1 3 0v5V4.500a1.500 1.500 0 0 1 3 0V11V6a1.500 1.500 0 0 1 3 0v8c0 4-2 7-6 7c-3 0-5-2-7-6c-1-2 1-3 2-2z', 'recarga': 'M19 12a7 7 0 1 1-2-5M17 3v4h-4', 'arma': 'M7 7h11l-3-3M17 17H6l3 3', 'farol': 'M9 6h6l2 4v8H7v-8zM12 6V3M12 12v3', 'pausa': 'M8 5v14M16 5v14', 'mochila': 'M6 9a6 6 0 0 1 12 0v11H6zM9 5V3h6v2M9 14h6', 'cuaderno': 'M6 4h12v16H6zM9 4v16M12 9h3', 'orden': 'M5 20V4l13 4l-13 5', 'venda': 'M12 5v14M5 12h14', 'bengala': 'M6 20l8-10M16 4v3M20 8h-3M19 4l-2 2'}
N = {'ataque': 'Atacar', 'bloqueo': 'Cubrirse', 'esquiva': 'Esquivar', 'patada': 'Patear', 'salto': 'Saltar', 'agach': 'Agacharse', 'usar': 'Usar', 'arma': 'Cambiar arma', 'recarga': 'Recargar', 'farol': 'Farol', 'pausa': 'Pausa', 'mochila': 'Mochila', 'cuaderno': 'Cuaderno', 'orden': 'Ordenar al grupo', 'venda': 'Vendarse', 'bengala': 'Bengala'}
sup = ('pausa', 'mochila', 'cuaderno', 'orden', 'venda', 'bengala')
bt = '\n'.join('<div class="bt%s" id="b_%s" role="button" aria-label="%s"><svg viewBox="0 0 24 24"><path d="%s"/></svg></div>' % (' sup' if k in sup else '', k, N[k], p) for k, p in I.items())
G = ['plancha_equipo', 'plancha_entorno', 'drunvak_equipo', 'praga_equipo', 'drunvak', 'praga_kryger', 'praga_vetr', 'praga_keller', 'brazos_fp', 'armas_fuego']
d = ''.join('<script type="text/plain" id="glb_%s">%s</script>\n' % (g, b64(gzip.compress(open('%s/assets/%s.glb' % (A, g), 'rb').read(), 9, mtime=0))) for g in G)
d += '<script type="text/plain" id="glb_cascos">%s</script>\n' % b64(gzip.compress(open(H + '/assets/models/helmets/great_war_helmets.glb', 'rb').read(), 9, mtime=0))
d += ''.join('<script type="text/plain" data-snd="%s">%s</script>\n' % (k, b64(open(f, 'rb').read())) for k, f in [('v_' + os.path.basename(f)[:-4], f) for f in sorted(glob.glob(A + '/voz/*.mp3'))] + [(os.path.basename(f)[:-4], f) for f in sorted(glob.glob(A + '/snd/*.mp3'))])
lib = [H + '/vendor/three.r128.min.js', H + '/vendor/GLTFLoader.r128.js', yk, H + '/recursos/flora/flora_aethrion.js', H + '/kd/src/kd_orun_arq.js', H + '/kd/src/kd_bestias.js', H + '/kd/src/kd_modelos.js', H + '/recursos/cascos/cascos_gw.js']
js = ''.join('<script>%s</script>\n' % r(p).replace('</script', '<\\/script') for p in lib)
js += '<script>\n' + '\n'.join(r(p) for p in sorted(glob.glob(A + '/src/[0-9]*.js'))).replace("'use strict';\n", '') .replace('</script', '<\\/script') + '\n</script>'
h = r(A + '/src/plantilla.html').replace('<!--BOTONES-->', bt).replace('<!--DATOS-->', d).replace('<!--CODIGO-->', js)
open(A + '/index.html', 'w', encoding='utf-8').write(h); print('index.html %.2f MB' % (len(h.encode()) / 1048576))
