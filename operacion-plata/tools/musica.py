#!/usr/bin/env python3
"""Lleva la música de recursos/musica al juego.   python3 tools/musica.py CARPETA_WAV   (la que dejó tools/zamba.py)
   musica/*.mp3: archivos aparte, los baja el juego. snd/refugio.mp3: copia liviana que va adentro del HTML, por si no hay conexión.
   src/94y_refugio_datos.js: tiempo de cada nota, para mover manos y fuelle."""
import json, os, subprocess, sys
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = sys.argv[1]
ff = lambda i, o, *k: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', i, *k, o], check=True)
ff(W + '/refugio.wav', A + '/recursos/musica/refugio.mp3', '-b:a', '160k'); ff(W + '/refugio.wav', A + '/musica/refugio.mp3', '-b:a', '112k'); ff(W + '/refugio.wav', A + '/snd/refugio.mp3', '-ac', '1', '-ar', '22050', '-b:a', '24k')
for n in ('vigilia_de_ceniza', 'luz_de_peumo'): ff('%s/recursos/musica/%s.mp3' % (A, n), '%s/musica/%s.mp3' % (A, n), '-b:a', '112k')
J = json.load(open(W + '/refugio.json')); json.dump(J, open(A + '/recursos/musica/refugio.json', 'w'), separators=(',', ':')); r = lambda x: round(x, 2)
G = [[r(n['t']), n['k'], int(n['voz'] in ('mel', 'afina'))] for n in J['notas'] if n['i'] == 'g']; Q = [[r(n['t']), r(n['d']), n['k'], n['v']] for n in J['notas'] if n['i'] == 'a']
open(A + '/src/94y_refugio_datos.js', 'w').write("/* Notas de «Una sola puerta» (lo escribe tools/musica.py). G: [segundo, nota, melodía] · A: [segundo, dura, nota, fuerza] · M: marcas */\n'use strict';\nconst REFU = " + json.dumps(dict(M=J['marcas'], G=G, A=Q), separators=(',', ':')) + ';\n')
