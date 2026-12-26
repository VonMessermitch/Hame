#!/usr/bin/env python3
"""Saca del video de muestra del usuario (Vickers argentino, 10 s, hecho por el usuario) los sonidos del tanque y los deja en banco/mg_vk*.mp3 y banco/vk_*.mp3.
   python3 -I tools/vickers_audio.py VIDEO.mp4 && python3 tools/banco.py
   El video queda fuera del repositorio. Cortes: ralentí 0,1–1,15 · acelerada 1,15–3,95 · motor cargado 2,2–3,35 · orugas 3,95–7,75 · ráfaga 8,15–9,98"""
import os, subprocess, sys, tempfile
import numpy as np
from scipy import signal
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SR = 44100; T = tempfile.mkdtemp()
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
S = lambda a, b: x[int(a * SR):int(b * SR)].copy()
pasa = lambda y, f, t, o=2: signal.sosfiltfilt(signal.butter(o, f, t, fs=SR, output='sos'), y)
db = lambda y: 20 * np.log10(np.sqrt(np.mean(y ** 2)) + 1e-9)
def borde(y, a, b): n = int(a * SR); m = int(b * SR); y = y.copy(); y[:n] *= np.linspace(0, 1, n) ** .5; y[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2; return y
def sale(n, y, nivel=None, pico=.89):
    if nivel is not None: y = y * 10 ** ((nivel - db(y)) / 20)
    else: y = y * pico / np.abs(y).max()
    m = np.abs(y).max()
    if m > pico: y = np.tanh(y / pico) * pico if m < pico * 1.6 else y * pico / m
    w = T + '/o.f32'; y.astype(np.float32).tofile(w); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', w, '-b:a', '112k', '-map_metadata', '-1', A + '/banco/%s.mp3' % n], check=True)
    print('%-9s %.2f s  rms %.1f  pico %.2f' % (n, len(y) / SR, db(y), np.abs(y).max()))
# ---- ráfaga: el periodo sale de la autocorrelación de la envolvente; la fase, del ataque
r = S(8.12, 10.02); n = int(.001 * SR); e = np.sqrt(np.convolve(pasa(r, 1500, 'high') ** 2, np.ones(n * 3) / n / 3, 'same'))[::n]; d = np.maximum(0, np.gradient(np.log(e + 1e-3))); q = d - d.mean(); ac = np.correlate(q, q, 'full')[len(q) - 1:]; P = 60 + int(np.argmax(ac[60:131])); f = int(np.argmax([d[k::P].mean() for k in range(P)])); print('periodo', P, 'ms =', round(60000 / P), 'tiros/min')
ini = []; k = f
while k + P < len(d):
    a = max(0, k - 12); k = a + int(np.argmax(d[a:k + 13])); ini.append(k); k += P
print(len(ini), 'tiros', ini)
# la cola: el video corta en plena ráfaga; se arma con el ruido que queda entre tiros, cada vez más grave y más bajo
C = []; m = np.mean([e[k - 6:k + P] / e[k - 6:k + P].max() for k in ini if k >= 6 and k + P <= len(e)], 0); print('forma media cada 4 ms:', np.round(m[::4], 2))
for k in ini:
    a = int((k - 3) * SR / 1000); y = r[a:a + int(.056 * SR)]   # a los 56 ms ya entra el tiro siguiente
    if len(y) >= int(.056 * SR): C.append(y)
fin = [y[int(.028 * SR):] for y in C]; rng = np.random.default_rng(1934); L = int(.34 * SR); cola = np.zeros(L); p = 0; w = len(fin[0]); h = np.hanning(w)
while p + w < L: cola[p:p + w] += fin[rng.integers(len(fin))][:w] * h[:len(fin[0][:w])]; p += w // 2
t = np.arange(L) / SR; cola = pasa(cola, 2600, 'low') * np.exp(-t / .085)
def tiro(y):
    n = len(y); o = np.zeros(n + L); c = min(int(.018 * SR), n); y = y.copy(); y[-c:] *= np.cos(np.linspace(0, np.pi / 2, c)); y[:int(.0015 * SR)] *= np.linspace(0, 1, int(.0015 * SR)); o[:n] += y; j = n - c; z = cola.copy(); z[:c] *= np.sin(np.linspace(0, np.pi / 2, c)); o[j:j + L] += z; o = pasa(borde(o, .0005, .08), 55, 'high')
    w = int(.004 * SR); e_ = np.sqrt(np.convolve(o ** 2, np.ones(w) / w, 'same')); e_ = np.convolve(e_, np.hanning(w) / np.hanning(w).sum(), 'same') / e_.max(); return o * np.maximum(e_, .02) ** -.45   # sube el cuerpo sin recortar la punta: queda a la par de las otras ametralladoras
# los ocho más parejos entre sí
niv = np.array([db(y) for y in C]); el = sorted(np.argsort(np.abs(niv - np.median(niv)))[:8]); g = np.median([np.abs(C[i]).max() for i in el])
for i, k in enumerate(el): sale('mg_vk%d' % (i + 1), tiro(C[k]), pico=.86)
# ---- motor y orugas
sale('vk_ral', pasa(S(.08, 1.2), 45, 'high'), -21)
sale('vk_marcha', pasa(S(2.15, 3.4), 45, 'high'), -20)
sale('vk_acel', borde(pasa(S(1.1, 3.95), 45, 'high'), .25, .9), -19)
o = pasa(S(3.95, 7.75), 160, 'high'); w = int(.35 * SR); env = np.sqrt(np.convolve(o ** 2, np.ones(w) / w, 'same')) + 1e-4; o = o / env ** .75   # el video baja el volumen al acercarse: se empareja para que el bucle no respire
sale('vk_oruga', o, -21)
