#!/usr/bin/env python3
"""Voces de animales, todas CC0 de freesound.org (ver banco/PROCEDENCIA_ANIMALES.md). Escribe banco/a_*.mp3 y snd/galope.mp3, snd/relincho.mp3.   python3 -I tools/animales_audio.py"""
import os, subprocess, numpy as np
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = A + '/banco/fuentes/animales/'; S = 32000
# nombre: (id, desde, hasta, velocidad, corte de graves en Hz, nivel LUFS)
V = dict(vaca1=(177253, .8, 2.4, 1, 70), vaca2=(177253, 3.6, 5.25, .94, 70), vaca3=(177253, 6.2, 7.95, .9, 70), vaca4=(401636, 2.35, 3.85, 1, 90),
  oveja1=(172712, .6, 1.95, 1, 150), oveja2=(644830, .2, 1.6, .96, 150), oveja3=(644830, 2.4, 4.25, 1, 150), oveja4=(692900, .15, 1.7, 1, 150), oveja5=(692899, 2.3, 3.55, 1, 200),
  caballo1=(347036, 1.2, 3.75, 1, 150), caballo2=(826753, .05, 2.05, 1, 200), caballo3=(510903, 5.05, 6.9, 1, 150), bufa1=(475483, 0, .5, 1, 80), bufa2=(538697, 4.9, 5.65, 1, 120), bufa3=(538697, 7.6, 8.45, 1, 120), bufa4=(437111, 6.05, 6.75, 1, 120),
  perro1=(332176, .1, 1.45, 1, 120), perro2=(401820, 1.05, 1.6, 1, 120), perro3=(401820, 6.05, 6.7, 1, 120), perro4=(337101, 4.3, 5.5, 1, 150), grune=(401820, 8.8, 10.65, 1, 90),
  gaviota1=(510917, 3.1, 6.2, 1, 500), gaviota2=(510917, 6.0, 9.75, 1, 500), gaviota3=(166703, .8, 3.7, 1, 600), gaviota4=(263786, 0, .39, 1, 500),
  pinguino1=(700949, 1.3, 4.4, 1, 150), pinguino2=(700949, 11.6, 12.95, 1, 150), pinguino3=(700949, 15.95, 17.05, 1, 150), pinguino4=(700949, 21.9, 23.6, 1, 150),
  foca1=(499564, .05, 1.3, 1, 90), foca2=(499564, 3.5, 4.35, 1, 90), foca3=(499564, 30.4, 32.55, 1, 90), foca4=(849186, 2.15, 2.75, 1, 90),
  carpincho1=(583077, .1, 1.25, .62, 70), carpincho2=(583077, 2.15, 3.5, .58, 70), carpincho3=(583077, 9.0, 10.35, .6, 70),
  yacare1=(527844, 1.2, 3.0, .92, 45), yacare2=(527844, 7.5, 9.7, .88, 45), orca1=(198937, 15.0, 16.7, .92, 80),
  buho1=(787733, 1.75, 5.0, .95, 150), buho2=(787733, 10.75, 14.3, .92, 150), ave1=(649218, 3.05, 4.3, 1, 1200), ave2=(649218, 9.45, 12.9, 1, 1200), ave3=(649218, 14.2, 15.3, 1, 1200), ave4=(649218, 20.4, 21.7, 1, 1200))
def lee(i): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', F + '%d.mp3' % i, '-ac', '1', '-ar', str(S), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').astype(float)
def sale(o, x, kb, hp=60, meta=-18):
    filt = 'highpass=f=%d' % hp; e = ['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(S), '-ac', '1', '-i', '-']; b = x.astype('f4').tobytes()
    r = subprocess.run(e + ['-af', filt + ',apad=whole_dur=1,ebur128=peak=true', '-f', 'null', '-'], input=b, capture_output=True).stderr.decode(); lu = float(r.split('I:')[-1].split('LUFS')[0]); pk = float(r.split('Peak:')[-1].split('dBFS')[0])
    subprocess.run(e[:1] + ['-v', 'error', '-y'] + e[3:] + ['-af', filt + ',volume=%.2fdB' % min(meta - lu, -1.5 - pk), '-c:a', 'libmp3lame', '-b:a', '%dk' % kb, '-map_metadata', '-1', o], input=b, check=True)
C = {}
for n, (i, a, b, v, hp) in V.items():
    x = C.setdefault(i, lee(i))[int(a * S):int(b * S)]
    if v != 1: x = np.interp(np.arange(0, len(x) - 1, v), np.arange(len(x)), x)
    x = x.copy(); f = int(.015 * S); g = min(int(.12 * S), len(x) // 3); x[:f] *= np.linspace(0, 1, f); x[-g:] *= np.linspace(1, 0, g) ** 1.5; sale(A + '/banco/a_%s.mp3' % n, x, 48, hp)
# galope: los trancos de una grabación, barajados y con fuerza y tono que varían. El largo es múltiplo del tranco más lo que el motor funde (.6 s + 2400 muestras), así el bucle cae a compás
x = lee(322448); e = np.abs(x); h = int(.01 * S); e = e[:len(e) // h * h].reshape(-1, h).mean(1); e -= e.mean(); ac = [float((e[k:] * e[:-k]).mean()) for k in range(35, 80)]; T = (35 + int(np.argmax(ac))) * .01; i0 = int(.27 * S); t = int(T * S); K = [x[i0 + k * t:i0 + (k + 1) * t] for k in range(4)]; r = np.random.default_rng(7); N = 14; y = np.zeros(int((N * T + .6 + .1) * S) + t)
P = [(r.integers(4), .8 + .3 * r.random(), .94 + .1 * r.random()) for _ in range(N)]
for q in range(int(len(y) / t)):
    k, g, v = P[q % N]; z = np.interp(np.arange(0, len(K[k]) - 1, v), np.arange(len(K[k])), K[k]) * g; a = q * t; z = z[:len(y) - a]; z[-200:] *= np.linspace(1, 0, 200); y[a:a + len(z)] += z
sale(A + '/snd/galope.mp3', y[:int((N * T + .6 + 2400 / 44100) * S)], 40, 60, -20); print('tranco %.2f s' % T)
x = lee(538697)[int(4.9 * S):int(5.65 * S)]; sale(A + '/snd/relincho.mp3', np.concatenate([x, np.zeros(int(.12 * S)), lee(347036)[int(1.2 * S):int(3.75 * S)] * .8]), 40, 120)
# coro de ranas en bucle: la cola se funde con el principio
x = lee(323628); c = int(1.2 * S); y = x[int(2 * S):int(14 * S)].copy(); w = np.linspace(0, 1, c); y[:c] = y[:c] * np.sqrt(w) + x[int(14 * S):int(14 * S) + c] * np.sqrt(1 - w); sale(A + '/banco/ranas_b.mp3', y, 48, 250, -20)
print(len(V), 'voces')
