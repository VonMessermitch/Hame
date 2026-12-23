#!/usr/bin/env python3
"""Versión de uso personal: mete la música de un video de referencia en la caminata y en el final. Ese audio NO va en el repositorio.
   python3 pista_ref.py musica.wav referencia.wav salida.wav"""
import sys, numpy as np, soundfile as sf
from scipy.signal import resample_poly
m, S = sf.read(sys.argv[1]); r, s2 = sf.read(sys.argv[2]); r = r if r.ndim == 1 else r.mean(1); assert S == 44100
if s2 != S: r = resample_poly(r, S, s2)
def rampa(t, a, b): return np.clip((t - a) / (b - a), 0, 1)
t = np.arange(len(m)) / S
# (entra, sale, corrimiento, entrada suave, salida suave): el golpe 7,96 cae en el disparo y el 12,52 en el título
for a, b, c, fi, fo in ((68.7, 76.62, 68.665, .5, .03), (114.45, 126.45, 106.08, .12, 1.6)):
    g = rampa(t, a, a + fi) * (1 - rampa(t, b - fo, b)); q = np.interp(t - c, np.arange(len(r)) / S, r, 0, 0); m = m * (1 - rampa(t, a - .6, a + .1) * (1 - rampa(t, b, b + .5)))[:, None] + (q * g * .72)[:, None]
sf.write(sys.argv[3], np.clip(m, -.98, .98), S, subtype='PCM_16')
