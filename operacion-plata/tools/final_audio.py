#!/usr/bin/env python3
"""Sonidos de la escena final que no están en el repositorio: suspiro (el timbre del sargento con aire en vez de voz), fósforo y silla que se arrima.
   python3 tools/final_audio.py CARPETA   (model_fp16.onnx y voces.npz de Kokoro). Escribe snd/suspiro.mp3, snd/cerilla.mp3 y snd/silla.mp3"""
import sys, os, subprocess, tempfile, numpy as np, soundfile as sf
from scipy.signal import lfilter, butter, sosfilt
from scipy.linalg import solve_toeplitz
from kokoro_onnx import Kokoro
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR = 24000; g = np.random.default_rng(7)
def sale(n, a, kb=64): t = tempfile.mktemp('.wav'); sf.write(t, a / np.abs(a).max() * .8, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t, '-ac', '1', '-ar', '32000', '-b:a', '%dk' % kb, '-map_metadata', '-1', A + '/snd/%s.mp3' % n], check=True); os.remove(t); print(n, round(len(a) / SR, 2), 's')
filt = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def env(n, P): t, v = zip(*P); return np.interp(np.arange(n) / SR, t, v)
# suspiro: filtro del tracto vocal (LPC) sacado de su propia «a», excitado con ruido de aire
k = Kokoro(sys.argv[1] + '/model_fp16.onnx', sys.argv[1] + '/voces.npz'); a, sr = k.create('Aaah, aaah.', voice='em_santa', speed=.7, lang='es-419'); a = np.asarray(a, float); i = max(range(0, len(a) - 2400, 600), key=lambda j: (a[j:j + 2400] ** 2).sum()); w = a[i:i + 2400] * np.hanning(2400); w = lfilter([1, -.94], 1, w)
r = np.correlate(w, w, 'full')[2399:2399 + 23]; r[0] *= 1.004; c = np.r_[1, -solve_toeplitz(r[:22], r[1:23])]
n = int(2.3 * SR); ru = g.normal(size=n); voz = lfilter([1], c, ru); voz /= np.abs(voz).max(); aire = filt(ru, 900, 5200); aire /= np.abs(aire).max()
ins = env(n, [(0, 0), (.08, .25), (.45, .5), (.56, 0), (2.3, 0)]); ex = env(n, [(0, 0), (.62, 0), (.74, 1), (1.0, .75), (1.6, .3), (2.2, 0), (2.3, 0)])
sale('suspiro', aire * ins * .8 + (voz * .8 + aire * .25) * ex * (1 + .12 * filt(g.normal(size=n), 3, 9)))
# fósforo: raspado granulado, llamarada y siseo
n = int(1.5 * SR); ru = g.normal(size=n); gr = (g.random(n) < .035) * g.random(n) * 6; ras = filt(ru * (.25 + lfilter([1], [1, -.9], gr)), 2200, 9000) * env(n, [(0, 0), (.02, .7), (.17, 1), (.21, .1), (1.5, 0)]); lla = (filt(ru, 250, 2600) * 1.5 + filt(ru, 3000, 9000) * .8) * env(n, [(0, 0), (.17, 0), (.23, 1), (.42, .5), (.8, .12), (1.5, 0)])
sale('cerilla', ras + lla * .9)
# silla: pata de madera que patina a tirones sobre el piso
n = int(.75 * SR); t = np.arange(n) / SR; f = 95 + 40 * np.sin(t * 7) + 18 * filt(g.normal(size=n), 4, 14); d = (np.cumsum(f) / SR) % 1; x = np.exp(-d * 9) * g.normal(1, .25, n) + .1 * g.normal(size=n)
sale('silla', sum(filt(x, q, q * 1.25) * v for q, v in ((210, 1), (430, .8), (860, .6), (1500, .35), (2600, .2))) * env(n, [(0, 0), (.05, 1), (.4, .7), (.62, .4), (.75, 0)]))
