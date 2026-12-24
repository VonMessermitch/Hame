#!/usr/bin/env python3
"""Música original de «La quinta copa», en re menor. El tema son cinco notas, una por golpe del teléfono; la quinta queda sin resolver hasta el final. Orquesta y piano: VSCO 2 Community Edition (CC0).
   python3 -I musica.py CARPETA_VSCO SALIDA.wav        Los segundos son los de la película (src/95q_quinta_copa.js)."""
import sys, re, glob, numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
B, OUT = sys.argv[1:3]; S = 44100; DUR = 120.; N = dict(zip('C C# D D# E F F# G G# A A# B'.split(), range(12))); R = np.random.default_rng(7)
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
     'cor': (banco('Brass/F Horn/sus', 2), -.25), 'cla': (banco('Woodwinds/Clarinet/susLong', 1), .2)}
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
PO = 0   # octava de los nombres del piano (se mide abajo)
CREC = ([0, 1], [.25, 1]); DEC = ([0, 1], [1, .3]); OLA = ([0, .5, 1], [.45, 1, .45])
PIA = {}
for f in sorted(glob.glob(B + '/Keys/Upright Nr1/*_mf_*.wav')):
    a = re.search(r'([A-G]#?)(\d)_[a-z]*(\d)?', f.split('/')[-1]) or re.search(r'_([A-G]#?)(\d)', f)
    if a: PIA.setdefault(nota(a[1] + a[2]) + PO, f)
def pia(k, t, d, v):
    k = nota(k); q = min(PIA, key=lambda c: abs(c - k)); x = lee(PIA[q]); p = np.arange(int((d + .6) * S)) * 2 ** ((k - q) / 12); p = p[p < len(x) - 2]; y = np.interp(p, np.arange(len(x)), x); n = len(y); y *= np.clip((n - np.arange(n)) / (.6 * S), 0, 1); pon(y * v * .5, t, -.08, 1.6)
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
TEMA = [('A3', 1), ('D4', 1), ('F4', 1), ('E4', 1.4)]   # y la quinta: re
# 1 · la noche: contrabajo, y el tema en el piano, sin la quinta nota
toca('cb', 'D2', .3, 10, .42, 2.5, 1, OLA); toca('cel', 'A2', 1.6, 7.4, .24, 2.5, 1, OLA)
for i, (k, d) in enumerate([('A3', 0), ('D4', 1.05), ('F4', 2.1), ('E4', 3.15)]): pia(k, 1 + d, 3, .5)
# 2-6 · la mesa: casi nada. Una nota por copa; en la quinta el violonchelo se queda solo
pia('D3', 9.6, 4, .3); toca('cel', 'D3', 10.7, 5, .26, 1.4, 1.4, OLA); toca('vla', 'F3', 12.4, 3.4, .2, 1.2, 1.2, OLA)
canto('cel', 17.8, 1.02, [('A3', 1), ('F3', 1), ('E3', 2)], .26); toca('cb', 'D2', 21.4, 4, .26, 1.4, .1, CREC)
# 7-9 · el teléfono: silencio. Un hilo de violín desde «cinco golpes»
toca('vio', 'A4', 30.4, 11.2, .11, 3, .8, CREC); toca('cb', 'D2', 33.4, 13.6, .3, 3, 1, CREC)
for i in range(8): tim('D2', 37.4 + i * 1.02, .11 if i % 2 else .17)
# 11 · «es mío»: la trompa dice el tema; con el farol se arma la marcha
canto('cor', 44.2, .78, [('A3', 1), ('D4', 1), ('F4', 1), ('E4', 1.6)], .4); acorde(47.2, 3, ('D2', 'D3', 'F3', 'A3'), .4, CREC, .8)
# 12-13 · la puerta y el cable
acorde(50.2, 2.6, ('A#1', 'A#2', 'F3', 'D4', 'F4'), .82, None, .1); tim('A#1', 50.2, .7); acorde(52.8, 2.6, ('G2', 'G2', 'D3', 'A#3', 'D4'), .7, None, .2); tim('G2', 52.8, .5)
for i in range(13): toca('cb', 'D2', 55.3 + i * .32, .2, .5 if i % 4 == 0 else .3, .03, .12); toca('cel', 'D3', 55.3 + i * .32, .18, .3, .03, .1)
canto('cor', 55.4, .8, TEMA, .42)
# 14 · los tanques: acorde quieto. La patrulla: solo el pulso
acorde(59.0, 2.7, ('D2', 'A2', 'F3', 'A3', 'D4'), .72, OLA, .5); toca('cor', 'D3', 59.2, 2.4, .5, .6, .5, OLA); tim('D2', 59, .6)
toca('vio', 'A#4', 61.6, 2.1, .2, .8, .06, CREC); toca('vla', 'A3', 61.6, 2.1, .22, .8, .06, CREC)
for i in range(4): tim('D2', 61.7 + i * .5, .24)
# 15-16 · la bengala deja todo en suspenso; después corre
toca('vio', 'D5', 64.0, 1.6, .3, .5, .1, OLA)
for i in range(22):
    t = 65.6 + i * .31; a = i % 8 in (0, 3, 6); toca('cb', 'D2' if i < 12 else 'A#1' if i < 17 else 'A1', t, .17, .85 if a else .45, .02, .1); toca('cel', ('D3', 'D3', 'F3', 'D3', 'E3', 'D3', 'F3', 'G#3')[i % 8], t, .16, .6 if a else .4, .02, .1); tim('D2' if i < 12 else 'A1', t, .5 if a else .15)
canto('cor', 68.6, .62, [('A3', 1), ('D4', 1), ('F4', 1), ('E4', 1), ('G#4', 1.5)], .8); toca('vio', 'G#4', 70.2, 2.2, .5, 1.2, .1, CREC); redoble('A1', 71.0, 1.4, .15, .6)
# 17 · Teska: la quinta nota, por fin, grave y sola
pia('D3', 74.8, 5, .55); toca('cel', 'D2', 74.9, 5.2, .4, .8, 1.6, DEC)
# 18-21 · dos hombres y una pistola: un unísono que no se mueve
toca('vla', 'A3', 80.3, 8, .16, 2, .6, CREC); toca('cb', 'D2', 82.8, 9.2, .22, 2.5, .8, CREC); pia('A3', 88.0, 3, .22); pia('D4', 89.2, 3, .22); pia('F4', 90.4, 3, .22)
# 22-23 · la mano; el alba en fa mayor
pia('E4', 91.7, 3, .3); canto('cel', 92.8, .8, [('F3', 1), ('A3', 1), ('C4', 1)], .5)
q = 1.0; t = 95.2
for ns, d in ((('F2', 'C3', 'A3', 'C4', 'F4'), 2.6), (('A#1', 'A#2', 'F3', 'D4', 'F4'), 2.6)): acorde(t, d * q, ns, .66, OLA, .5); t += d
canto('vio', 95.2, 1.04, [('C5', 1), ('F5', 1), ('A5', 1), ('G5', 1.4)], .42); canto('cor', 95.2, 1.04, [('A3', 1), ('C4', 1), ('F4', 1), ('D4', 1.6)], .45)
# 24-25 · la puerta: se corta la música hasta «lo mandó Teska»
toca('cb', 'D2', 101.6, 5, .24, 1.6, .5, OLA); toca('cel', 'A2', 107.7, 3.6, .3, 1.2, 1, OLA); toca('vla', 'F3', 108.4, 3, .24, 1.2, 1, OLA); pia('A3', 109.6, 3, .3); pia('D4', 110.6, 3, .3)
# 27-28 · «cinco»: el tema entero en el piano. La quinta nota cae sobre el negro
acorde(115.9, 3.6, ('A#1', 'A#2', 'F3', 'D4'), .36, OLA, .9)
for k, a in (('A3', 116.2), ('D4', 116.95), ('F4', 117.7), ('E4', 118.45)): pia(k, a, 3, .55)
pia('D4', 119.3, 3, .5); pia('D3', 119.3, 3, .4)
# sala: cola de 2,4 s
n = int(2.6 * S); s = np.arange(n) / S; H = np.stack([sosfilt(butter(1, [160, 4200], 'band', fs=S, output='sos'), R.normal(0, 1, n)) * np.exp(-s * 2.9) for _ in range(2)], 1); H[:int(.018 * S)] = 0; H /= np.sqrt((H ** 2).sum(0))
def sala(a, b): x = SECO[a:b]; return np.stack([fftconvolve(x[:, c], H[:, c]) for c in (0, 1)], 1)
w = sala(0, len(SECO))
y = (MIX + .42 * w[:len(MIX)])[:int(DUR * S)]; y = sosfilt(butter(2, 32, 'high', fs=S, output='sos'), y, axis=0); y /= np.sqrt(np.mean(y[int(50 * S):int(55 * S)] ** 2)) / .13; y = np.tanh(y * 1.05) / 1.05; y[-S // 4:] *= np.linspace(1, 0, len(y[-S // 4:]))[:, None]; sf.write(OUT, y, S, subtype='PCM_16')
print('por tramo (dB):', *['%d-%d:%.0f' % (a, a + 6, 20 * np.log10(np.sqrt(np.mean(y[a * S:(a + 6) * S] ** 2)) + 1e-9)) for a in range(0, 119, 6)], 'pico %.2f' % np.abs(y).max())
