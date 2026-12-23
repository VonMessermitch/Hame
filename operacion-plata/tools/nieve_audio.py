# -*- coding: utf-8 -*-
"""Sonidos propios de la misión de la nieve, por síntesis (sin muestras ajenas): pasos en nieve (nieve1-3) y la guitarra del refugio (guitarra), melodía original.
Uso: python3 tools/nieve_audio.py   → snd/*.mp3"""
import numpy as np, subprocess, os
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = 44100; rng = np.random.default_rng(38)
def sale(n, x, br='64k', v=.8):
    x = np.asarray(x); x = x / (abs(x).max() + 1e-9) * v
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(S), '-ac', '1', '-i', '-', '-b:a', br, '-ar', '32000', '%s/snd/%s.mp3' % (A, n)], input=x.astype('<f4').tobytes(), check=True)
def banda(x, a, b):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / S); F *= 1 / (1 + (a / np.maximum(f, 1)) ** 4) / (1 + (f / b) ** 4); return np.fft.irfft(F, len(x))
for k in range(3):   # crujido: granos de hielo que se aplastan, más densos al principio, sobre un golpe sordo
    n = int(.34 * S); x = np.zeros(n); t = np.arange(n) / S
    for i in range(260):
        p = int(rng.beta(1.5, 3.2) * (n - 900)); L = int(rng.integers(60, 420)); f = rng.uniform(900, 4200); q = np.arange(L) / S
        x[p:p + L] += np.sin(2 * np.pi * f * q + rng.uniform(0, 6)) * np.exp(-q * rng.uniform(250, 900)) * rng.uniform(.1, 1)
    x = banda(x, 350, 4200) + banda(rng.normal(size=n), 250, 1500) * np.exp(-((t - .09) / .07) ** 2) * 1.1 + np.sin(2 * np.pi * (78 - k * 5) * t) * np.exp(-t * 24) * .8
    sale('nieve%d' % (k + 1), x * np.minimum(1, t / .008) * np.minimum(1, (t[-1] - t) / .05))
def cuerda(f, d, v):   # Karplus-Strong con brillo según la fuerza
    N = S / f; L = int(N); fr = N - L; b = rng.uniform(-1, 1, L + 1); b = np.convolve(b, np.ones(5) / 5, 'same'); b -= b.mean(); n = int(d * S); y = np.zeros(n); y[:L + 1] = b
    g = .9965 if f < 200 else .9945
    for i in range(L + 1, n): a = y[i - L] * (1 - fr) + y[i - L - 1] * fr; y[i] = g * (.5 * a + .5 * (y[i - L - 1] * (1 - fr) + y[max(0, i - L - 2)] * fr))
    return y * v * np.minimum(1, (n - np.arange(n)) / (S * .08))
m = lambda k: 440 * 2 ** ((k - 69) / 12)
# aire de milonga en la menor: bajo 3-3-2 y melodía lenta. [compás: bajos], [melodía: tiempo en corcheas, nota, fuerza]
B = [(45, 52, 57), (45, 52, 57), (50, 57, 53), (45, 52, 57), (52, 56, 59), (45, 52, 57), (50, 57, 53), (52, 56, 59), (45, 52, 57)]
M = [(4, 64), (6, 69), (8, 72), (11, 71), (14, 69), (16, 74), (19, 72), (22, 69), (24, 71), (27, 69), (30, 64), (32, 68), (35, 71), (38, 74), (40, 72), (43, 71), (46, 69), (48, 77), (51, 76), (54, 74), (56, 71), (59, 68), (62, 64), (64, 69)]
c = .265; x = np.zeros(int((9 * 8 * c + 3.5) * S))
def pon(t, k, d, v): y = cuerda(m(k), d, v); p = int((t + rng.uniform(0, .014)) * S); y = y[:len(x) - p]; x[p:p + len(y)] += y
for i, (a, b, d) in enumerate(B):
    pon(i * 8 * c, a, 1.7, .8); pon((i * 8 + 3) * c, b, 1.2, .5); pon((i * 8 + 6) * c, d, 1, .45)
for t, k in M: pon(t * c, k, 1.9, .75)
r = np.zeros_like(x)
for d, g in ((.031, .3), (.047, .22), (.071, .16), (.113, .1)): p = int(d * S); r[p:] += x[:-p] * g   # cuarto chico de madera
x = banda(x + r, 85, 5200) + banda(x, 95, 230) * .7; sale('guitarra', x, '56k', .75)
