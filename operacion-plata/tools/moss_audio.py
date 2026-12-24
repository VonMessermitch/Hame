#!/usr/bin/env python3
"""Recorta y nivela los efectos hechos con MOSS (tools/moss_genera.py) → banco/*.mp3 y src/69e_sonidos_moss.js.   python3 tools/moss_audio.py CARPETA_WAV ; después, tools/banco.py"""
import os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from nivel import carga, guarda, SR
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = sys.argv[1]; DB = {}
# nombre: (toma, desde, hasta, sonoridad)
E = dict(d_rampa=('d_rampa_1', 0, 1.6, -17), imp_agua1=('imp_agua1_1', 0, .75, -21), imp_agua2=('imp_agua2_1', .1, 1.5, -22), caida_agua=('caida_agua_1', 0, 1.2, -19), imp_vidrio1=('imp_vidrio1_2', 0, 1.1, -18), imp_vidrio2=('imp_vidrio2_1', 0, 1.1, -19),
  bayo1=('bayo1_2', .17, .6, -20), bayo2=('bayo2_2', .17, .8, -19))
for n, (f, a, b, lu) in E.items():
    x = carga('%s/%s.wav' % (D, f))[int(a * SR):int(b * SR)].copy(); u, v = int(.004 * SR), int(min(.3, (b - a) * .3) * SR)
    x[:u] *= np.linspace(0, 1, u); x[-v:] *= np.linspace(1, 0, v) ** 1.5; L, p, DB[n] = guarda(x, A + '/banco/%s.mp3' % n, lu, False, 64); print(n, 'sonoridad', L, 'pico', p, 'suma', DB[n])
open(A + '/src/69e_sonidos_moss.js', 'w').write("/* dB de los efectos hechos con MOSS (lo escribe tools/moss_audio.py) */\n'use strict';\nObject.assign(SON_DB, {" + ', '.join('%s: %s' % q for q in DB.items()) + '});\n')
