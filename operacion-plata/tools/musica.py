#!/usr/bin/env python3
"""Lleva la música de recursos/musica al juego.   python3 tools/musica.py CARPETA_WAV   (la que dejó tools/zamba.py)
   musica/*.mp3: archivos aparte, los baja el juego. snd/refugio.mp3: copia liviana que va adentro del HTML, por si no hay conexión.
   src/94y_refugio_datos.js: tiempo de cada nota, para mover manos y fuelle."""
import json, os, subprocess, sys, numpy as np
from scipy.io import wavfile
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = sys.argv[1]
ff = lambda i, o, *k: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', i, *k, o], check=True)
def nivel(n, meta=-18.5):   # los temas de menú y cinemática, a la misma sonoridad y sin pasar de -1 dB
    import re; r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', '%s/%s.wav' % (W, n), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return 'volume=%.2fdB' % min(meta - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]), -.8 - float(re.findall(r'Peak:\s+(-?[\d.]+)', r)[-1]))
ff(W + '/refugio.wav', A + '/recursos/musica/refugio.mp3', '-b:a', '160k'); ff(W + '/refugio.wav', A + '/musica/refugio.mp3', '-af', nivel('refugio'), '-b:a', '112k'); ff(W + '/refugio.wav', A + '/snd/refugio.mp3', '-ac', '1', '-ar', '22050', '-b:a', '24k')
for n in ('vigilia_de_ceniza', 'luz_de_peumo'): ff('%s/%s.wav' % (W, n), '%s/musica/%s.mp3' % (A, n), '-af', nivel(n), '-b:a', '112k')
import shutil
for n in ('vigilia_de_ceniza', 'luz_de_peumo', 'escena', 'completa'):
    shutil.copy('%s/%s.json' % (W, n), A + '/recursos/musica/')
    for p, kb in (('', '160k'), ('_guitarra', '128k'), ('_acordeon', '96k')):
        if os.path.exists('%s/%s%s.wav' % (W, n, p)): ff('%s/%s%s.wav' % (W, n, p), '%s/recursos/musica/%s%s.mp3' % (A, n, p), '-b:a', kb)
# combate de Formosa: intro, cuerpo que se repite (compases 5 a 32) y final. El salto va 30 ms antes de la barra, con la onda empalmada para que no chasquee
Q = json.load(open(W + '/quebracho_de_acero.json')); c = Q['compases']; S, x = wavfile.read(W + '/quebracho_de_acero.wav'); x = x.astype(float); a, b = (int((c[i] - .03) * S) for i in (4, 32)); n = int(.05 * S); k = np.linspace(0, np.pi / 2, n)[:, None]; x[b - n:b] = x[b - n:b] * np.cos(k) + x[a - n:a] * np.sin(k)
wavfile.write(W + '/quebracho_juego.wav', S, np.clip(x, -32767, 32767).astype('i2')); ff(W + '/quebracho_juego.wav', A + '/musica/quebracho_de_acero.mp3', '-b:a', '112k')
for p in ('', '_guitarra', '_acordeon'): ff(W + '/quebracho_de_acero%s.wav' % p, A + '/recursos/musica/quebracho_de_acero%s.mp3' % p, '-b:a', '160k')
json.dump(Q, open(A + '/recursos/musica/quebracho_de_acero.json', 'w'), separators=(',', ':'))
open(A + '/src/69_quebracho_datos.js', 'w').write("/* Compases de «Quebracho de Acero», en segundos (lo escribe tools/musica.py): a y b son la vuelta del cuerpo */\n'use strict';\nconst QUEB = " + json.dumps(dict(a=round(a / S, 4), b=round(b / S, 4), c=[round(z - .03, 3) for z in c]), separators=(',', ':')) + ';\n')
J = json.load(open(W + '/refugio.json')); json.dump(J, open(A + '/recursos/musica/refugio.json', 'w'), separators=(',', ':')); r = lambda x: round(x, 2)
G = [[r(n['t']), n['k'], int(n['voz'] in ('mel', 'afina'))] for n in J['notas'] if n['i'] == 'g']; Q = [[r(n['t']), r(n['d']), n['k'], n['v']] for n in J['notas'] if n['i'] == 'a']
open(A + '/src/94y_refugio_datos.js', 'w').write("/* Notas de «Una sola puerta» (lo escribe tools/musica.py). G: [segundo, nota, melodía] · A: [segundo, dura, nota, fuerza] · M: marcas */\n'use strict';\nconst REFU = " + json.dumps(dict(M=J['marcas'], G=G, A=Q), separators=(',', ':')) + ';\n')
