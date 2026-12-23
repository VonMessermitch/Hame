#!/usr/bin/env python3
"""Música original de «El último hombre de Torch», en re menor. Orquesta: VSCO 2 Community Edition (CC0). Guitarra: FreePats Spanish Classical Guitar (CC0).
   python3 -I musica.py CARPETA_VSCO CARPETA_GUITARRA SALIDA.wav        Los segundos son los de la película (ver CORTES en guion.js)."""
import sys, re, glob, numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
B, G, OUT = sys.argv[1:4]; S = 44100; DUR = 126.5; N = dict(zip('C C# D D# E F F# G G# A A# B'.split(), range(12))); R = np.random.default_rng(7)
MIX = np.zeros((int(DUR * S) + S * 6, 2)); SECO = np.zeros_like(MIX); CACHE = {}
def nota(s): a = re.match(r'([A-G]#?)(\d)', s); return N[a[1]] + 12 * (int(a[2]) + 1)
def lee(f):
    if f not in CACHE:
        x, sr = sf.read(f); x = x if x.ndim == 1 else x.mean(1); x = resample_poly(x, 147, 160) if sr == 48000 else x
        on = max(0, int(np.argmax(np.abs(x) > np.abs(x).max() * .06)) - 300); x = x[on:]; CACHE[f] = x / (np.sqrt(np.mean(x[int(.4 * S):int(2.2 * S)] ** 2)) + 1e-9) * .1
    return CACHE[f]
def banco(p, capa):   # los nombres de VSCO van una octava por debajo
    d = {}
    for f in glob.glob(B + '/' + p + '/*.wav'):
        a = re.search(r'_([A-G]#?\d)_v(\d)', f)
        if a: d.setdefault(nota(a[1]) + 12, {})[int(a[2])] = f
    return {k: v[min(v, key=lambda c: abs(c - capa))] for k, v in d.items()}
I = {'cel': (banco('Strings/Cello Section/susvib', 1), -.35), 'vio': (banco('Strings/Violin Section/susVib', 1), .35), 'vla': (banco('Strings/Viola Section/susvib', 1), .1), 'cb': (banco('Strings/Solo Contrabass/SusVib', 1), -.15),
     'tpt': (banco('Brass/Trumpet/susvib', 1), .15), 'cor': (banco('Brass/F Horn/sus', 2), -.25)}
def pon(x, t, pan, sala=1.): i = int(t * S); x = x[:len(MIX) - i]; g = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]); MIX[i:i + len(x)] += x[:, None] * g * sala; SECO[i:i + len(x)] += x[:, None] * g
def toca(ins, k, t, d, v, at=.25, re_=.5, forma=None):
    k = nota(k) if isinstance(k, str) else k; b, pan = I[ins]; q = min(b, key=lambda c: abs(c - k)); x = lee(b[q]); r = 2 ** ((k - q) / 12); n = int((d + re_) * S); p = np.arange(n) * r; L = len(x) - 2
    a, z = int(.9 * S), min(int(4.2 * S), int(L * .62)); X = int(.5 * S)   # si la muestra es corta, se empalma consigo misma
    if p[-1] > L * .8:
        y = np.zeros(n); ini = 0.; base = 0
        while ini < p[-1]:
            u = p - ini + base; m = (u >= base) & (u < z); s = u[m] - base; e = np.ones(m.sum()); e = np.minimum(e, np.clip(s / X, 0, 1) if base else 1); e = np.minimum(e, np.clip((z - u[m]) / X, 0, 1)); y[m] += np.interp(u[m], np.arange(len(x)), x) * np.sin(e * np.pi / 2); ini += z - base - X; base = a
    else: y = np.interp(p, np.arange(len(x)), x)
    s = np.arange(n) / S; e = np.clip(s / at, 0, 1) ** 1.3 * np.clip((d + re_ - s) / re_, 0, 1) ** 1.3
    if forma: e = e * np.interp(s / d, *forma)
    pon(y * e * v, t + R.normal(0, .008), pan)
CREC = ([0, 1], [.25, 1]); DEC = ([0, 1], [1, .3]); OLA = ([0, .5, 1], [.45, 1, .45])
GUI = {}
for f in glob.glob(G + '/**/samples/*.wav', recursive=True): a = re.search(r'([A-G]#?\d)\.wav$', f); GUI[nota(a[1])] = f
def gui(k, t, d, v):
    k = nota(k) if isinstance(k, str) else k; q = min(GUI, key=lambda c: abs(c - k)); x = lee(GUI[q]); p = np.arange(int((d + .4) * S)) * 2 ** ((k - q) / 12); p = p[p < len(x) - 2]; y = np.interp(p, np.arange(len(x)), x); s = np.arange(len(y)) / S; y *= np.clip((d + .4 - s) / .4, 0, 1); y[-300:] *= np.linspace(1, 0, 300); pon(y * v * .5, t, -.1, .9)
TIM = {}
for i in range(1, 6):
    x, sr = sf.read(B + f'/Percussion/Timpani/Timpani{i}_Hit_v3_rr1_Sum.wav'); x = x if x.ndim == 1 else x.mean(1); x = resample_poly(x, 147, 160) if sr == 48000 else x; w = x[S // 4:S // 4 + 65536]; F = np.abs(np.fft.rfft(w * np.hanning(len(w)), 1 << 19)); h = 50 * (1 << 19) // S; j = h + F[h:int(200 * (1 << 19) / S)].argmax(); TIM[69 + 12 * np.log2(j * S / (1 << 19) / 440)] = x / np.abs(x).max()
print('timbales', [round(k, 1) for k in TIM])
def tim(k, t, v): k = nota(k); q = min(TIM, key=lambda c: abs(c - k)); x = TIM[q]; p = np.arange(int(4 * S)) * 2 ** ((k - q) / 12); p = p[p < len(x) - 2]; y = np.interp(p, np.arange(len(x)), x); y[-4000:] *= np.linspace(1, 0, 4000); pon(y * v * .55, t, 0)
def redoble(k, t, d, v0, v1): n = int(d * 11); [tim(k, t + i * d / n, (v0 + (v1 - v0) * i / n) * (.85 + .3 * R.random())) for i in range(n)]
def acorde(t, d, ns, v, f=None, at=.5):
    for ins, k in zip(('cb', 'cel', 'vla', 'vla', 'vio'), ns):
        if k: toca(ins, k, t, d, v * {'cb': 1.1, 'cel': .95, 'vla': .7, 'vio': .6}[ins], at, .7, f)
def canto(ins, t, q, L, v):   # L: (nota, negras)
    for k, d in L:
        if k: toca(ins, k, t, d * q * 1.02, v, .12 if ins == 'tpt' else .2, .3)
        t += d * q
    return t
# 1 · el mar: pedal de re y un lamento de violonchelos que sube hasta la explosión
toca('cb', 'D2', .8, 14.4, .55, 3, .3, CREC); toca('cel', 'D2', 3, 12.2, .4, 3, .3, CREC); canto('cel', 3.4, 1.05, [('A3', 2), ('G3', 1), ('F3', 2), ('E3', 1), ('D3', 2), ('F3', 1), ('E3', 2.2)], .5)
for t in (4.6, 7.8, 11, 13): tim('D2', t, .22)
toca('vla', 'A#3', 11.6, 3.6, .4, 2, .2, CREC); toca('vio', 'C#5', 12.6, 2.6, .34, 1.6, .15, CREC); redoble('A2', 13.4, 1.8, .06, .42)
# la playa
for i in range(9): tim('D2', 16.3 + i * .4, .5 if i % 3 == 0 else .26)
for k in ('D2', 'D3', 'G#3'): toca('cel' if k != 'D2' else 'cb', k, 16.3, 3.1, .6, .15, .4, CREC)
# 2 · la bandera: tensión baja; después el avance
toca('cb', 'D2', 19.8, 11.6, .5, 1, .4); toca('cel', 'A2', 20.6, 5.6, .4, 1.2, .5, OLA); toca('cel', 'A#2', 26, 5.4, .42, 1, .3, CREC); toca('vio', 'A4', 22.4, 3.4, .22, 1.2, .8, DEC); redoble('D2', 29.6, 2, .06, .45)
q = 1.1; T0 = 31.7   # himno: Dm · Sib · Fa/La · La
for i, ns in enumerate([('D2', 'D3', 'F3', 'A3', None), ('A#1', 'A#2', 'F3', 'D4', None), ('A1', 'A2', 'F3', 'C4', None)]): acorde(T0 + i * 2 * q, 2 * q, ns, 1., None, .18); tim(['D2', 'A#1', 'A1'][i], T0 + i * 2 * q, .8)
canto('vio', T0, q, [('D5', 1.5), ('E5', .5), ('F5', 1), ('D5', 1), ('C5', 1), ('A4', 1.1)], 1.); canto('cor', T0, q, [('D4', 1.5), ('E4', .5), ('F4', 1), ('D4', 1), ('C4', 1), ('A3', 1.1)], .75)
# 3 · la pregunta: un hilo de violines y el corazón. Se corta en el disparo (52.5)
toca('vio', 'A5', 39.2, 13.1, .2, 2.5, .04, CREC); toca('vio', 'A#5', 46.2, 6.1, .13, 3, .04, CREC); toca('cb', 'D2', 41, 11.3, .42, 2, .04)
for i in range(13): tim('D2', 41.6 + i * .85, .2 if i % 2 else .3); 
# 4 · la aldea: guitarra sola; con el sombrero entra la trompeta
def arp(t, ks, v, p=.31): [gui(k, t + i * p, 2.2, v * (1.15 if i == 0 else .85)) for i, k in enumerate(ks)]
for t, ks in ((57.6, ('D3', 'A3', 'D4', 'F4')), (60.6, ('D3', 'A3', 'D4', 'E4'))): arp(t, ks, .7)
arp(64.4, ('A2', 'E3', 'C#4', 'E4'), .6); gui('D3', 68.7, 3, .7); toca('cb', 'D2', 66, 6.4, .3, 1.5, .6)
for i, ks in enumerate([('D3', 'A3', 'D4', 'F4', 'D4', 'A3'), ('A#2', 'F3', 'D4', 'F4', 'D4', 'F3')]): arp(70.6 + i * 2.0, ks, .85, .333)
arp(74.6, ('A2', 'E3', 'C#4', 'G4', 'C#4'), .85, .36); canto('tpt', 71.5, .66, [('A4', 1.5), ('D5', .5), ('F5', 1.6), ('E5', .5), ('D5', .9), ('C#5', 2.4)], .5); toca('cel', 'D3', 70.6, 3.9, .4, 1, .3); toca('cel', 'C#3', 74.6, 1.8, .45, .3, .05)
# 5 · el muro: violonchelo y violas, casi un rezo
acorde(78.6, 3.2, (None, 'D3', 'F3', 'A3'), .42, OLA, 1); acorde(81.7, 3.1, ('A#1', 'A#2', 'F3', 'D4'), .42, OLA, .9); acorde(84.7, 3.7, ('F2', 'C3', 'F3', 'A3'), .45, DEC, .8); canto('cel', 79.6, 1.0, [('F3', 1.6), ('E3', .5), ('D3', 1.4), ('A3', 1.6), ('G3', .6), ('F3', 2.4)], .5)
gui('A2', 96.3, 2.4, .8); gui('D3', 96.62, 2.4, .6)
# 6 · la loma: el himno, ahora en fa mayor
q = 1.02; t = 97.6
for ns, d in ((('F2', 'C3', 'A3', 'C4'), 3), (('A#1', 'A#2', 'F3', 'D4'), 3), (('D2', 'D3', 'F3', 'A3'), 3), (('C2', 'C3', 'G3', 'E4'), 3), (('A#1', 'A#2', 'F3', 'D4'), 2.2)): acorde(t, d * q, ns, .55, OLA, .6); t += d * q
canto('vio', 97.6, q, [('C5', 1.5), ('D5', .5), ('F5', 1), ('D5', 2), ('C5', 1), ('A4', 3), ('G4', 3), ('F4', 2)], .48); canto('cor', 97.6, q, [('A3', 3), ('A#3', 3)], .4)
# el sombrero: guiño de western
arp(114.5, ('D3', 'A3', 'D4', 'F4', 'A4'), .95, .16); canto('tpt', 115.5, .42, [('A4', .5), ('D5', 2.6)], .45)
# título: todos
for i, (ns, k) in enumerate([(('D2', 'D3', 'F3', 'A3'), 'D2'), (('A#1', 'A#2', 'F3', 'D4'), 'A#1'), (('G2', 'G2', 'D3', 'A#3'), 'G2')]): acorde(118.5 + i * 1.25, 1.25, ns, 1.05, None, .08); tim(k, 118.5 + i * 1.25, .9)
canto('vio', 118.5, .625, [('D5', 1.5), ('E5', .5), ('F5', 1), ('D5', 1), ('A#4', 1), ('G4', 1)], 1.); canto('cor', 118.5, .625, [('D4', 1.5), ('E4', .5), ('F4', 1), ('D4', 1), ('A#3', 1), ('G3', 1)], .8)
acorde(122.25, 2.4, ('D2', 'D3', 'F#3', 'A3', 'D5'), .85, DEC, .12); tim('D2', 122.25, .8); arp(122.6, ('D3', 'A3', 'D4', 'F#4', 'A4', 'D5'), .8, .17)
# sala: cola de 2,4 s
n = int(2.6 * S); s = np.arange(n) / S; H = np.stack([sosfilt(butter(1, [160, 4200], 'band', fs=S, output='sos'), R.normal(0, 1, n)) * np.exp(-s * 2.9) for _ in range(2)], 1); H[:int(.018 * S)] = 0; H /= np.sqrt((H ** 2).sum(0))
CORTE = int(52.5 * S)   # el disparo apaga la música y también su eco
def sala(a, b): x = SECO[a:b]; return np.stack([fftconvolve(x[:, c], H[:, c]) for c in (0, 1)], 1)
w = np.zeros((len(MIX) + n, 2)); u = sala(0, CORTE)[:CORTE]; w[:CORTE] += u; u = sala(CORTE, len(SECO)); w[CORTE:CORTE + len(u)] += u; MIX[CORTE:CORTE + int(.05 * S)] = 0
y = (MIX + .42 * w[:len(MIX)])[:int(DUR * S)]; y = sosfilt(butter(2, 32, 'high', fs=S, output='sos'), y, axis=0); y /= np.sqrt(np.mean(y[int(32 * S):int(38 * S)] ** 2)) / .13; y = np.tanh(y * 1.05) / 1.05; y[-S:] *= np.linspace(1, 0, S)[:, None]; sf.write(OUT, y, S, subtype='PCM_16')
print('por tramo (dB):', *['%d-%d:%.0f' % (a, a + 6, 20 * np.log10(np.sqrt(np.mean(y[a * S:(a + 6) * S] ** 2)) + 1e-9)) for a in range(0, 121, 6)], 'pico %.2f' % np.abs(y).max())
