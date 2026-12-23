#!/usr/bin/env python3
"""Sonidos del fusil de cerrojo sacados del video de referencia (uso personal) -> recursos/fusil_cerrojo/*.mp3
   python3 tools/fusil_audio.py audio.wav      (ffmpeg -i video.mp4 -vn audio.wav)
   Limpia el fondo, separa cada golpe y rearma UN tiro: el video los trae en ráfaga de 3 y de 2, que en un fusil de cerrojo no existe."""
import os, sys, subprocess, tempfile, numpy as np, soundfile as sf
from scipy.signal import stft, istft, butter, sosfilt
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'recursos', 'fusil_cerrojo'); os.makedirs(D, exist_ok=True)
a, s = sf.read(sys.argv[1]); a = a.mean(1) if a.ndim > 1 else a; assert s == 48000
f, t, Z = stft(a, s, nperseg=1024, noverlap=768); M = abs(Z)
def limpia(k): N = np.percentile(M[:, (t > 7.2) & (t < 7.8)], 70, axis=1)[:, None]; return istft(Z * np.clip(1 - (k * N / np.maximum(M, 1e-9)) ** 1.5, .02, 1), s, nperseg=1024, noverlap=768)[1][:len(a)]
c, suave = limpia(2.2), limpia(1.1); q = lambda x, y, src=c: src[int(x * s):int(y * s)].copy()
def orilla(x, i=.002, o=.05): n, m = int(i * s), int(o * s); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 2; return x
def filtro(x, tipo, hz): return sosfilt(butter(4, hz, tipo, fs=s, output='sos'), x)
# tiro: el golpe del último disparo de cada ráfaga y la misma cola larga; el tintineo de la vaina (4,48 s) sale de la cola y queda como sonido aparte
def ataque(x, w=.012): i = int((x - w) * s); z = a[i:i + int(2 * w * s)]; e = np.abs(np.diff(z)); return (i + int(np.argmax(e > e.max() * .35)) - 24) / s
b, g = ataque(3.922), ataque(3.272); cola = q(b, 5.32, suave); corte = int((4.46 - b) * s); baja = filtro(cola, 'low', 1500); r = np.clip((np.arange(len(cola)) - corte + 900) / 900, 0, 1); cola = cola * (1 - r) + baja * r
def tiro(x, dur):   # ataque propio y cola compartida
    n = int(dur * s); y = cola.copy(); h = q(x, x + dur, suave); m = int(.12 * s); w = np.ones(n); w[-m:] = np.cos(np.linspace(0, np.pi / 2, m)); v = np.zeros(len(y)); v[n - m:n] = np.sin(np.linspace(0, np.pi / 2, m)); v[n:] = 1; y = y * v; y[:n] += h * w; return orilla(y, .0005, .5)
L = {'fz_tiro1': orilla(cola.copy(), .0005, .5), 'fz_tiro2': tiro(g, .5), 'fz_vaina': orilla(filtro(q(4.475, 5.3), 'high', 1800), .002, .2), 'fz_toma': orilla(q(.06, .98), .02, .15), 'fz_apunta': orilla(q(1.55, 2.0), .06, .12),
     'fz_manija': orilla(q(5.335, 5.47)), 'fz_abre': orilla(q(5.5, 5.74)), 'fz_empuja': orilla(q(5.85, 6.0)), 'fz_cierra': orilla(q(6.06, 6.27)), 'fz_abre2': orilla(q(6.565, 6.83)), 'fz_tope': orilla(q(6.835, 7.14), .002, .1),
     'fz_peine': orilla(q(7.865, 8.35), .002, .08), 'fz_aprieta': orilla(q(8.53, 8.82), .004, .08), 'fz_cierra2': orilla(q(9.31, 9.6)), 'fz_baja': orilla(q(9.63, 9.9))}
# cuerpo: el golpe del video pesa 15 dB menos que los demás tiros del juego; se comprime y se le pone debajo el grave del Mannlicher que ya había
def lee(n): r = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(os.path.dirname(os.path.dirname(D)), 'snd', n + '.mp3'), '-f', 'f32le', '-ac', '1', '-ar', str(s), '-'], capture_output=True, check=True).stdout; return np.frombuffer(r, np.float32).astype(float)
def cuerpo(x, base):
    x = x / abs(x).max(); g = np.sqrt(sosfilt(butter(1, 18, 'low', fs=s, output='sos'), x ** 2).clip(1e-7)); x = x * np.minimum(6, (.3 / np.maximum(g, .02)) ** .6); x[:len(x)] /= abs(x).max(); y = lee(base); i = int(np.argmax(abs(y) > .35)); y = y[max(0, i - 40):][:len(x)]; y = np.pad(y, (0, len(x) - len(y))); y = filtro(y, 'low', 1900) + .3 * y; j = int(np.argmax(abs(x) > .35)); y = np.roll(y, max(0, j - 40)); return orilla(np.tanh(1.5 * x + 1.15 * y / abs(y).max()), .0005, .45)
L['fz_tiro1'], L['fz_tiro2'] = cuerpo(L['fz_tiro1'], 'mann'), cuerpo(L['fz_tiro2'], 'mann2')
# un ciclo entero, para el fusil de los demás: atrás, adelante y cierre
z = np.zeros(int(.75 * s))
for n, x0, v in (('fz_abre', 0, 1), ('fz_empuja', .28, .7), ('fz_cierra', .35, 1)): h = L[n] / abs(L[n]).max() * v; i = int(x0 * s); z[i:i + len(h)] += h[:len(z) - i]
L['fz_ciclo'] = z
pico = {'fz_tiro1': .97, 'fz_tiro2': .97, 'fz_vaina': .8, 'fz_apunta': .35, 'fz_toma': .6, 'fz_manija': .55, 'fz_empuja': .6}
with tempfile.TemporaryDirectory() as W:
    for n, x in L.items():
        x = x * pico.get(n, .8) / abs(x).max(); sf.write(W + '/x.wav', x, s); tr = n.startswith('fz_tiro'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', W + '/x.wav', '-ar', '44100', '-ac', '1', '-b:a', '112k' if tr else '80k', D + '/%s.mp3' % n], check=True); print(f'{n:11s} {len(x)/s:.2f}s {os.path.getsize(D + "/%s.mp3" % n)//1024} KB rms {20*np.log10(np.sqrt((x**2).mean())):.0f}')
