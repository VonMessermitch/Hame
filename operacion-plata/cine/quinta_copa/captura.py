#!/usr/bin/env python3
"""Cabeza y párpados desde video (MediaPipe) para «La quinta copa». Solo ángulos y apertura: ni imagen ni sonido del video.
   python3 captura.py salida.js pose0.json pose1.json …   (cuadros a 24 por segundo: M matriz de la cara, b gestos)"""
import sys, json, numpy as np
from scipy.signal import savgol_filter
D = {e['f']: e for p in sys.argv[2:] for e in json.load(open(p))}; F = 24
# nombre: (desde, hasta, cuánto del ángulo se usa)
CLIPS = {'charla': (13.6, 20.1, 1), 'duda': (20.6, 22.3, .8), 'habla': (30.2, 33.3, .55), 'bebe': (2.55, 5.8, .8), 'perfil': (25.6, 27.6, 1)}
def eu(M): R = np.array(M)[:3, :3]; R = R / np.linalg.norm(R, axis=0); return [np.arctan2(R[0, 2], R[2, 2]), np.arcsin(np.clip(-R[1, 2], -1, 1)), np.arctan2(R[1, 0], R[1, 1])]
out = {}
for n, (a, b, k) in CLIPS.items():
    t = np.arange(round(a * F), round(b * F)); T = np.array([i for i in t if i in D and 'M' in D[i]]); V = np.array([eu(D[i]['M']) for i in T]); P = np.array([max(D[i]['b']['eyeBlinkLeft'], D[i]['b']['eyeBlinkRight']) for i in T])
    m = np.median(V, 0); ok = (np.abs(V - m) < .7).all(1); W = np.stack([np.interp(t, T[ok], V[ok, j]) for j in range(3)], 1); W = savgol_filter(W, 11, 2, axis=0); W = (W - W[:6].mean(0)) * k; p = np.interp(t, T, P); base = np.percentile(p, 35); p = np.clip((p - base - .12) / .4, 0, 1)
    out[n] = {'c': np.round(W * 100).astype(int).tolist(), 'p': np.round(p * 100).astype(int).tolist()}; print(n, len(t) / F, 's, con cara %d%%' % (100 * len(T) / len(t)), 'giro', np.degrees(W[:, 0]).min().round(), np.degrees(W[:, 0]).max().round(), 'inclina', np.degrees(W[:, 1]).min().round(), np.degrees(W[:, 1]).max().round(), 'parpadeos', int(((p[1:] > .5) & (p[:-1] <= .5)).sum()))
open(sys.argv[1], 'w').write("/* sale de cine/quinta_copa/captura.py: giro, inclinación y ladeo de la cabeza (centésimas de radián) y párpado (0 a 100), 24 por segundo */\n'use strict';\nconst QCAP = " + json.dumps(out, separators=(',', ':')) + ';\n')
