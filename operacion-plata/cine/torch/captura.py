#!/usr/bin/env python3
"""Captura de movimiento desde video: pasa los puntos de MediaPipe (pose 3D, malla facial, manos) a curvas de huesos para captura.js.
   python3 captura.py pose.json captura.js        pose.json: lista por cuadro (24 fps) con M (matriz de la cara), b (gestos de la cara), p2/p3 (cuerpo)"""
import sys, json, numpy as np
from scipy.signal import savgol_filter
D = {e['f']: e for e in json.load(open(sys.argv[1]))}; F = 24
# nombre: (desde, hasta, cuadro de referencia) en segundos del video
CLIPS = {'alza': (.34, 1.38, 1.3), 'ala': (1.5, 2.58, 1.5), 'gira': (7.6, 10.75, 7.7), 'aprieta': (10.9, 12.7, 10.95), 'habla': (14.25, 16.2, 14.3), 'pita': (16.9, 18.05, 18.0)}
def euler(M):   # orden YXZ: giro, inclinación, ladeo
    R = np.array(M)[:3, :3]; R = R / np.linalg.norm(R, axis=0); return [np.arctan2(R[0, 2], R[2, 2]), np.arcsin(np.clip(-R[1, 2], -1, 1)), np.arctan2(R[1, 0], R[1, 1])]
def llena(a, b, f):   # huecos por interpolación, saltos fuera y suavizado
    t = np.arange(round(a * F), round(b * F)); v = [(i, f(D[i])) for i in t if i in D and f(D[i]) is not None]
    if len(v) < 5: return None, 0
    T = np.array([x for x, _ in v]); V = np.array([y for _, y in v], float).reshape(len(v), -1); m = np.median(V, 0); s = np.median(np.abs(V - m), 0) * 7 + .04; ok = (np.abs(V - m) < s).all(1); T, V = T[ok], V[ok]
    W = np.stack([np.interp(t, T, V[:, k]) for k in range(V.shape[1])], 1); n = min(11, len(t) // 2 * 2 - 1); return savgol_filter(W, n, 2, axis=0), len(T) / len(t)
out = {}
for n, (a, b, r) in CLIPS.items():
    c, q = llena(a, b, lambda e: euler(e['M']) if 'M' in e else None)
    if c is None: print(n, 'sin cara'); continue
    j, _ = llena(a, b, lambda e: [e['b']['jawOpen'], (e['b']['eyeSquintLeft'] + e['b']['eyeSquintRight']) / 2, e['b']['mouthSmileLeft'], e['b']['mouthSmileRight']] if 'b' in e else None)
    i = min(len(c) - 1, max(0, round(r * F) - round(a * F))); d = c - c[i]; print(f'{n:8s} {len(c)/F:.2f}s cobertura {q:.0%} giro {np.degrees(d[:,0].min()):.0f}..{np.degrees(d[:,0].max()):.0f} inclina {np.degrees(d[:,1].min()):.0f}..{np.degrees(d[:,1].max()):.0f} ladeo {np.degrees(d[:,2].min()):.0f}..{np.degrees(d[:,2].max()):.0f} | ref abs', np.degrees(c[i]).round(), '| mandíbula', j[:, 0].min().round(2), j[:, 0].max().round(2), 'entrecierra', j[:, 1].mean().round(2)); out[n] = {'c': d.round(3).tolist(), 'j': j[:, 0].round(3).tolist()}
# mano al ala: muñeca y punta del índice desde la nariz, en anchos de cara
def ala(e):
    if 'h' not in e or 'p2' not in e: return None
    h = min(e['h'], key=lambda z: z['p'][0][0])['p']; f = e['p2']; a = (e['y'][1] - e['y'][0]) / 864; w = abs(f[7][0] - f[8][0]); return [(h[0][0] - f[0][0]) / w, -(h[0][1] - f[0][1]) * a / w, (h[8][0] - f[0][0]) / w, -(h[8][1] - f[0][1]) * a / w]
c, q = llena(1.5, 2.58, ala); print('mano al ala', f'{q:.0%}', c[::5].round(2).tolist()); out['ala']['h'] = c.round(3).tolist()
# caminata: caderas, rodillas y tobillos
w, q = llena(4.95, 6.9, lambda e: [e['p2'][23][0] + e['p2'][24][0], e['p2'][27][1], e['p2'][28][1], e['p2'][25][1], e['p2'][26][1], e['p2'][11][1] - e['p2'][12][1]] if 'p2' in e and e['p2'][27][2] > .3 else None); print('caminata cobertura', q); y = w[:, 1] - w[:, 2]; print('tobillo izq-der', (y * 100).round(1).tolist())
# brazos en el marco del pecho, en largos de brazo
def brazo(s, e_, m):
    def f(e):
        if 'p3' not in e or e['p2'][m][2] < .25: return None
        p = np.array(e['p3']) * [1, -1, -1]; X = p[11] - p[12]; X /= np.linalg.norm(X); U = (p[11] + p[12] - p[23] - p[24]); U -= X * (U @ X); U /= np.linalg.norm(U); Z = np.cross(X, U); L = np.linalg.norm(p[e_] - p[s]) + np.linalg.norm(p[m] - p[e_]); v = (p[m] - p[s]) / L; return [v @ X, v @ U, v @ Z]
    return f
for n, a, b, k in (('disparo', 2.7, 4.85, (12, 14, 16)), ('hombro', 18.3, 20.5, (11, 13, 15))):
    c, q = llena(a, b, brazo(*k)); print(n, f'{q:.0%}', c[::4].round(2).tolist()); out[n] = {'m': c.round(3).tolist()}
open(sys.argv[2], 'w').write('/* sale de captura.py: curvas de huesos sacadas de video, 24 por segundo. c: giro, inclinación y ladeo de la cabeza · j: mandíbula · m: muñeca desde el hombro, en largos de brazo */ var CAPT = ' + json.dumps(out, separators=(',', ':')) + ';\n')
