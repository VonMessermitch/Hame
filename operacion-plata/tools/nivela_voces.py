#!/usr/bin/env python3
"""Mide cada voz/*.mp3 (LUFS) y escribe src/69b_voces_nivel.js con los dB que le faltan o sobran para llegar a la misma sonoridad. No toca los audios.   python3 tools/nivela_voces.py"""
import glob, json, os, re, subprocess
from concurrent.futures import ThreadPoolExecutor
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); META = -17.4
def mide(f):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'apad=whole_dur=1,ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; return os.path.basename(f)[:-4], float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])
with ThreadPoolExecutor(8) as p: D = dict(p.map(mide, sorted(glob.glob(A + '/voz/*.mp3'))))
G = {k: round(max(-4, min(7.5, META - v)), 1) for k, v in D.items() if abs(META - v) >= .4}
open(A + '/src/69b_voces_nivel.js', 'w').write("/* Corrección de nivel de cada voz, en dB (lo escribe tools/nivela_voces.py) */\n'use strict';\nconst VOZ_DB = " + json.dumps(G, separators=(',', ':')) + ';\n')
R = [v + G.get(k, 0) for k, v in D.items()]; print(len(D), 'voces,', len(G), 'corregidas; antes', min(D.values()), 'a', max(D.values()), '- ahora %.1f a %.1f' % (min(R), max(R)))
