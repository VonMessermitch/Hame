#!/usr/bin/env python3
"""Bucles GRABADOS que reemplazan a los que se hacían por código: motores y orugas (grabaciones del repositorio, a su tono natural), viento de tormenta,
agua contra el casco y lluvia sobre techo (CC0, banco/fuentes/clima).   python3 tools/lazos_audio.py && python3 tools/banco.py
Todos salen sin lo que el parlante de un teléfono no puede dar (por debajo de ~70 Hz solo zumba) y a la misma sonoridad."""
import os, sys, numpy as np
from scipy.signal import butter, sosfiltfilt, resample
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from nivel import carga, guarda, SR
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); H = os.path.dirname(A); g = np.random.default_rng(7)
filt = lambda x, t, f, o=2: sosfiltfilt(butter(o, f, t, fs=SR, output='sos'), x)
P = lambda n: carga(H + '/assets/audio/processed/frente/%s.ogg' % n); C = lambda n: carga(A + '/banco/fuentes/clima/%s.mp3' % n)
def teje(x, seg, cruce=.35):   # alarga un bucle corto: tramos desde puntos distintos y apenas distintos de tono, cosidos con fundido
    n = int(cruce * SR); y = x[:0]; L = len(x)
    while len(y) < seg * SR:
        v = g.uniform(.975, 1.025); d = g.integers(L // 4); s = x[d:]; s = resample(s, int(len(s) / v))
        if not len(y): y = s.copy(); continue
        t = np.linspace(0, 1, n); m = y[-n:] * np.sqrt(1 - t) + s[:n] * np.sqrt(t); y = np.r_[y[:-n], m, s[n:]]
    return y[:int(seg * SR)]
def pareja(x, seg=1.5, k=.7):   # empareja lo que sube y baja despacio, sin tocar el ataque
    n = int(seg * SR); e = np.sqrt(np.convolve(np.pad(x ** 2, n // 2, 'reflect'), np.ones(n) / n, 'same')[n // 2:n // 2 + len(x)]) + 1e-6; return x * (np.median(e) / e) ** k
mov = carga(H + '/assets/voz/vehiculos/movimientotanque.wav')[int(.1 * SR):int(11 * SR)]
S = {   # nombre: (señal, sonoridad, kbps, carpeta)
  'm_tanque': (pareja(filt(mov, 'highpass', 62)), -19, 64, ''),
  'm_motor': (filt(teje(P('tank_engine_loop_01'), 11), 'highpass', 70), -20, 56, '_wf/'),
  'm_orugas': (filt(teje(P('tank_tracks_loop_01'), 11), 'highpass', 75), -20, 56, '_wf/'),
  'w_viento': (filt(pareja(C('tormenta_a'), 6, .4), 'highpass', 95), -21, 48, ''),
  'w_viento2': (filt(pareja(C('tormenta_b'), 6, .4), 'highpass', 95), -21, 48, ''),
  'w_agua': (filt(C('oleaje_rio')[:int(18 * SR)], 'highpass', 90), -21, 48, ''),
  'w_techo': (filt(C('lluvia_techo')[:int(14 * SR)], 'highpass', 90), -21, 48, ''),
}
for n, (x, ob, kb, c) in S.items(): o = A + '/banco/%s%s.mp3' % (c, n); print(n, round(len(x) / SR, 1), 's', guarda(x, o, ob, True, kb, 32000, 6), os.path.getsize(o) // 1000, 'kB')
