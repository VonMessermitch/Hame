#!/usr/bin/env python3
"""Captura del manejo de un fusil de cerrojo desde video -> src/36_cerrojo_datos.js
   1) python3 tools/captura_fusil_ve.py DIR_MEDIAPIPE video.mp4   deja sigue.json: el fusil clavado cuadro a cuadro (SIFT) y la mano derecha medida sobre él
   2) python3 tools/captura_fusil.py sigue.json src/36_cerrojo_datos.js
   Cada tramo guarda cómo avanza la mano entre dos agarres (0..1, sin volver atrás) y cuánto se arquea; el juego lo aplica entre sus propios puntos de agarre.
   Del video NO se toma: los tiros seguidos sin accionar el cerrojo, la manija baja con el cerrojo abierto, ni el final con la recámara abierta."""
import sys, json, numpy as np
from scipy.signal import savgol_filter
R = json.load(open(sys.argv[1])); T = np.array([e['t'] for e in R]); V = [(e['t'], e['g']) for e in R if e['g'] and e['g'][5] > 2700]; tv = np.array([t for t, _ in V]); P = np.array([g[:2] for _, g in V])
TR = {'ir': (4.92, 5.25), 'gira': (5.25, 5.45), 'tira': (5.45, 5.80), 'empuja': (5.92, 6.08), 'baja': (6.0, 6.12), 'vuelve': (6.08, 6.29), 'saco': (6.93, 7.1), 'trae': (7.33, 7.72), 'asienta': (7.72, 7.98), 'pulgar': (8.0, 8.27), 'aprieta': (8.35, 8.6), 'saca': (8.62, 8.86), 'ir3': (9.08, 9.4), 'cierra': (9.42, 9.6), 'suelta': (9.6, 9.79)}
out = {}
for n, (a, b) in TR.items():
    t = np.linspace(a, b, 9); q = np.stack([np.interp(t, tv, P[:, k]) for k in (0, 1)], 1); q = np.stack([np.convolve(np.pad(q[:, k], 1, 'edge'), [.25, .5, .25], 'valid') for k in (0, 1)], 1); d = q[-1] - q[0]; L = np.hypot(*d) or 1
    s = np.clip(np.maximum.accumulate((q - q[0]) @ d / L ** 2), 0, 1); s = (s - s[0]) / (s[-1] - s[0]); arc = ((q - q[0]) @ np.array([-d[1], d[0]]) / L ** 2) * (1 if d[0] < 0 else -1); arc = arc - np.linspace(arc[0], arc[-1], 9); out[n] = [s.round(3).tolist(), arc.round(3).tolist()]; print(f'{n:8s} {b-a:.2f}s recorre {L:.2f}  s', s.round(2).tolist(), 'arco', round(float(abs(arc).max()), 2))
# sacudida del fusil: lo que se mueve el arma mientras la mano trabaja (metros y radianes, ya sin la deriva lenta)
def mec(a, b, n):
    t = np.arange(a, b, 1 / 24); X = np.stack([np.interp(t, T, [e[k] for e in R]) for k in ('dx', 'dy', 'ang', 'esc')], 1); X = savgol_filter(X, 5, 2, axis=0); X = X - np.linspace(X[0], X[-1], len(t)); X *= [.0007, -.0007, -np.pi / 180 * .8, -.3]; X = np.clip(X, -.05, .05); u = np.linspace(0, len(t) - 1, n); return np.stack([np.interp(u, np.arange(len(t)), X[:, k]) for k in range(4)], 1).round(4).tolist()
out['mecT'] = mec(4.95, 6.35, 24); out['mecR'] = mec(6.35, 9.9, 48)
open(sys.argv[2], 'w').write("/* sale de tools/captura_fusil.py · manejo de cerrojo capturado de video: avance de la mano y arco de cada tramo, y sacudida del fusil [x, y, ladeo, z] */\n'use strict';\nconst CAPF = " + json.dumps(out, separators=(',', ':')) + ';\n')
