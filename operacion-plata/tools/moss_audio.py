#!/usr/bin/env python3
"""Recorta y nivela los efectos hechos con MOSS (tools/moss_genera.py) → banco/*.mp3 y src/69e_sonidos_moss.js.   python3 tools/moss_audio.py CARPETA_WAV ; después, tools/banco.py"""
import os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from nivel import carga, guarda, SR
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = sys.argv[1]; DB = {}
# nombre: (toma, desde, hasta, sonoridad)
E = {}
for n, (f, a, b, lu) in E.items():
    x = carga('%s/%s.wav' % (D, f))[int(a * SR):int(b * SR)].copy(); u, v = int(.004 * SR), int(min(.3, (b - a) * .3) * SR)
    x[:u] *= np.linspace(0, 1, u); x[-v:] *= np.linspace(1, 0, v) ** 1.5; L, p, DB[n] = guarda(x, A + '/banco/%s.mp3' % n, lu, False, 64); print(n, 'sonoridad', L, 'pico', p, 'suma', DB[n])
open(A + '/src/69e_sonidos_moss.js', 'w').write("/* dB de los efectos hechos con MOSS (lo escribe tools/moss_audio.py) */\n'use strict';\nObject.assign(SON_DB, {" + ', '.join('%s: %s' % q for q in DB.items()) + '});\n')
