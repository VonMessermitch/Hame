#!/usr/bin/env python3
"""banco/fuentes/armas/*.mp3: lo que NO sale del repositorio, grabaciones CC0 recortadas y síntesis propia (ver banco/PROCEDENCIA_ARMAS.md).
Uso: python3 tools/fuentes.py FREESOUND FSL   (FREESOUND: carpeta con ID.mp3 bajados de freesound.org; FSL: «Prepared SFX Library» descomprimida)"""
import os, sys, glob, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from nivel import carga, escribe, SR
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); FS, FSL = sys.argv[1], sys.argv[2]; O = A + '/banco/fuentes/armas'; os.makedirs(O, exist_ok=True)
g = np.random.default_rng(23); fs = lambda i: carga('%s/%s.mp3' % (FS, i)); arma = lambda n: carga(glob.glob('%s/*/%s.wav' % (FSL, n))[0])
def golpes(x, th=-20, sep=.3):
    h = SR // 200; e = np.array([np.abs(x[i:i + h]).max() for i in range(0, len(x) - h, h)]); T = e.max() * 10 ** (th / 20); out = []; i = 0
    while i < len(e):
        if e[i] > T and (i == 0 or e[i] > 2 * e[max(0, i - 8):i].mean()): out.append(i * h / SR); i += int(sep * 200)
        else: i += 1
    return out
def tr(x, a, d, ent=.004, sal=None):
    y = x[int(a * SR):int((a + d) * SR)].copy(); n = min(len(y), int(SR * ent)); m = min(len(y), int(SR * (min(d * .3, .4) if sal is None else sal)))
    y[:n] *= np.linspace(0, 1, n)
    if m: y[-m:] *= np.linspace(1, 0, m) ** 1.5
    return y
def tiro(n, k, d): x = arma(n); t = golpes(x, -14, 1.0)[k]; return tr(x, max(0, t - .006), d, .002)
def fuerte(x, d, desde=0, hasta=1e9):   # la ventana de d segundos con más energía que empieza en un golpe
    T = [t for t in golpes(x, -26, .2) if desde <= t <= hasta and t + d * .5 < len(x) / SR] or [desde]; s = max(T, key=lambda t: (x[int(t * SR):int((t + d * .4) * SR)] ** 2).sum()); return tr(x, max(0, s - .02), d, .008)
def filt(x, tipo, f, o=2): return sosfilt(butter(o, f, tipo, fs=SR, output='sos'), x)
def mez(d, *L):
    y = np.zeros(int(d * SR))
    for s, t, v in L:
        i = int(t * SR); s = s[:len(y) - i] / (np.abs(s).max() + 1e-9) * v; y[i:i + len(s)] += s
    m = int(SR * .08); y[-m:] *= np.linspace(1, 0, m); return y
def S(n, x): escribe(x / (np.abs(x).max() + 1e-9) * .85, '%s/%s.mp3' % (O, n), 96, 44100)
# ---- The Free Firearm Sound Library (CC0): tomas de más, para variar; el repositorio sigue siendo la base ----
S('fsl_mosin1', tiro('M_21P', 0, 2.0)); S('fsl_mosin2', tiro('M_21P', 1, 1.6)); S('fsl_enfield', tiro('B_24P', 0, 1.8)); S('fsl_1911', tiro('A_42P', 0, .8))
# ---- freesound.org, todo CC0 ----
S('cerrojo1', tr(fs(802673), .08, 1.6, .003, .1)); S('cerrojo2', tr(fs(263459), 1.85, 1.6, .003, .2)); S('cerrojo3', fuerte(fs(370345), 1.2, .5, 5))
v = fs(210102); t = sorted(golpes(v, -20, .18)); 
for k, i in enumerate((1, 4, 7)): S('vaina%d' % (k + 1), tr(v, max(0, t[i % len(t)] - .012), .5, .004))
c = fs(31574); S('cr_chapa1', fuerte(c, 2.2, 20, 60)); S('cr_chapa2', fuerte(c, 2.6, 90, 130)); S('cr_chapa3', fuerte(c, 1.8, 140, 180))
S('cr_madera1', tr(fs(456814), 0, 2.1, .02)); S('cr_madera2', tr(fs(377552), 0, .9, .01))
S('campana_barco', tr(fs(353233), .1, 3.8, .003, 1.0))
S('lluvia', tr(fs(584945), 5, 12.6, .05, .05)); S('trueno', mez(5.97, (fs(683420)[int(.3 * SR):], 0, 1), (tr(fs(446753), 1.2, 4.5), .9, .35)))
# ---- alarma: gong de chapa golpeado a ritmo (síntesis) ----
def gong(d, f0, T=1.6):
    t = np.arange(int(d * SR)) / SR; y = sum(v * np.sin(2 * np.pi * f0 * r * t + g.random() * 6) * np.exp(-t * (3.2 + r * .9) / T) for r, v in ((1, 1), (1.48, .6), (2.09, .8), (2.56, .5), (3.93, .35), (5.4, .2))); return y + filt(g.normal(size=len(t)), 'bandpass', [1200, 5000]) * np.exp(-t * 60) * 1.6
S('alarma', mez(2.0, *[(gong(1.0, 410 + (k % 2) * 6), k * .3, .8 + .2 * (k % 2 == 0)) for k in range(6)])); S('campana_lejos', filt(mez(4.5, (gong(3.5, 392, 3.0), 0, 1), (gong(3.0, 392, 3.0), 1.5, .7)), 'lowpass', 1500))
# ---- murmullo de tropa: voces propias del juego cortadas en granos dados vuelta (no se entiende nada), muchas a la vez y filtradas ----
V = sorted(glob.glob(A + '/voz/*.mp3')); g2 = np.random.default_rng(5); N = int(12.6 * SR); m = np.zeros(N)
for voz in range(14):
    y = np.zeros(0)
    while len(y) < N:
        x = carga(V[g2.integers(len(V))]); G = []; i = 0
        while i < len(x):
            L = int(SR * g2.uniform(.09, .19)); q = x[i:i + L][::-1].copy(); k = min(len(q) // 2, int(.012 * SR))
            if k: q[:k] *= np.linspace(0, 1, k); q[-k:] *= np.linspace(1, 0, k)
            G.append(q); i += L
        y = np.r_[y, np.concatenate(G), np.zeros(int(SR * g2.uniform(.1, 1.2)))]
    y = np.roll(y[:N], g2.integers(N)); m += y * g2.uniform(.3, 1)
m = filt(filt(m, 'highpass', 180), 'lowpass', 1700, 3); n = int(.4 * SR); ir = g2.normal(size=n) * np.exp(-np.arange(n) / SR * 11) * .03; ir[0] = 1; S('voces', tr(fftconvolve(m, ir), .4, 12.0, .05, .05))
print(len(os.listdir(O)), 'fuentes', round(sum(os.path.getsize(O + '/' + f) for f in os.listdir(O)) / 1e6, 2), 'MB')
