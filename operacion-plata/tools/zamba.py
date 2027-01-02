#!/usr/bin/env python3
"""«Una sola puerta»: aire de zamba original en la menor para guitarra y acordeón. Se toca nota por nota con muestras CC0 (ver recursos/musica/README.md).
   python3 -I tools/zamba.py CARPETA_GUITARRA CARPETA_ACORDEON CARPETA_FREESOUND SALIDA     (las dos primeras: el .7z de FreePats ya abierto)
   Escribe WAV de cada versión, las pistas separadas y un JSON con el tiempo de cada nota (sirve para animar las manos y el fuelle)."""
import sys, re, glob, json, subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
GD, AD, FD, OUT = sys.argv[1:5]; S = 44100; N = dict(zip('C C# D D# E F F# G G# A A# B'.split(), range(12))); m2f = lambda k: 440 * 2 ** ((k - 69) / 12)
def wav(f):
    r, x = wavfile.read(f); assert r == S, (f, r); x = x / 32768 if x.dtype == np.int16 else x / 2147483648 if x.dtype == np.int32 else x.astype(float); return x.mean(1) if x.ndim > 1 else x
def mp3(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(S), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').astype(float)
def pasa(x, a, b): return sosfilt(butter(2, [a, b], 'band', fs=S, output='sos'), x)
def bajo(x, f): return sosfilt(butter(1, f, 'low', fs=S, output='sos'), x)
# ------------------------------------------------------------------ instrumentos
GUI = {}
for f in glob.glob(GD + '/**/samples/*.wav', recursive=True):
    a = re.search(r'([A-G]#?)(\d)\.wav$', f); k = N[a[1]] + 12 * (int(a[2]) + 1); x = wav(f); on = max(0, int(np.argmax(np.abs(x) > np.abs(x).max() * .1)) - 130); x = x[on:]
    w = x[3000:68536]; F = np.abs(np.fft.rfft(w * np.hanning(len(w)), 1 << 19)); df = S / (1 << 19); c = []   # afinación medida en los dos primeros armónicos
    for h in (1, 2): i, j = int(m2f(k) * h * .965 / df), int(m2f(k) * h * 1.036 / df); q = i + F[i:j].argmax(); c.append((F[q], 1200 * np.log2(q * df / h / m2f(k))))
    GUI[k] = (x / np.sqrt(np.mean(x[:S // 3] ** 2)) * .16, sum(a * b for a, b in c) / sum(a for a, b in c))
CENTRO = {47: -21.5, 50: -22.5, 54: -10.1, 55: -23.7, 57: -18.6, 59: -17.1, 60: -16.0, 62: -22.7, 64: -17.3, 66: -14.7, 67: -17.8, 69: -15.9, 71: -17.4, 72: -20.0, 74: -15.9, 76: -18.5, 79: -8.6}   # cents: centro de las dos lengüetas, medido en ESTUDIO_MUSICA; el banco afina sólo la de arriba y deja el acordeón bajo
ACO = []; AFINA = 0   # cents sobre la afinación a 440: toca.py la baja para temas de época
for a in re.finditer(r'<region> sample=(\S.*?\.wav) pitch_keycenter=(\d+) lokey=(\d+) hikey=(\d+) tune=(-?\d+)\s+loop_start=(\d+) loop_end=(\d+)', open(glob.glob(AD + '/**/*.sfz', recursive=True)[0]).read()):
    x = wav(glob.glob(AD + '/**/' + a[1], recursive=True)[0]); l0, l1 = int(a[6]), int(a[7]); ACO.append((int(a[3]), int(a[4]), int(a[2]), CENTRO[int(a[2])], x / np.sqrt(np.mean(x[l0:l1] ** 2)) * .13, l0, l1))
VUELTA = {}   # la misma nota seguida alterna dos muestras vecinas, así no suena a máquina
def cuerda(k, d, v, cents=None, palma=0):   # palma: cuerda tapada con el canto de la mano
    q = sorted(GUI, key=lambda c: (abs(c - k), c))[:2]; VUELTA[k] = VUELTA.get(k, -1) + 1; q = q[VUELTA[k] % 2 if cents is None and abs(q[1] - k) <= 2 else 0]; x, c = GUI[q]; r = 2 ** ((k - q) / 12 - c / 1200 + AFINA / 1200); n = int((d + .3) * S); t = np.arange(n) * r
    if cents is not None: t = np.cumsum(r * 2 ** (np.interp(np.arange(n) / S, *cents) / 1200))   # clavija que gira
    t = t[t < len(x) - 2]; y = np.interp(t, np.arange(len(x)), x); n = len(y); s = np.arange(n) / S; y *= np.clip((d + .3 - s) / .3, 0, 1) ** 1.5; y[:40] *= np.linspace(0, 1, 40); y[-400:] *= np.linspace(1, 0, min(400, n))
    if palma: y = bajo(y * np.exp(-s * 13), 1500) * 1.5
    return bajo(y, 1300 + 6500 * v ** 1.3) * v
def lengueta(k, d, env, cents=0):
    lo, hi, q, tu, x, l0, l1 = next(z for z in ACO if z[0] <= k <= z[1]); r = 2 ** ((k - q) / 12 + (tu + AFINA + cents) / 1200); n = int((d + .12) * S); t = 1200 + np.arange(n) * r; L = l1 - l0; X = int(.04 * S); u = np.where(t >= l1, l0 + (t - l0) % L, t); I = np.arange(len(x)); y = np.interp(u, I, x)
    j = (t >= l0 + L - X) & (u > l1 - X); a = (u[j] - (l1 - X)) / X; y[j] = y[j] * np.cos(a * np.pi / 2) + np.interp(u[j] - L, I, x) * np.sin(a * np.pi / 2)   # empalme sin salto
    s = np.arange(n) / S; e = np.interp(s, *env); y = y * e * np.clip(s / .07, 0, 1) * np.clip((d + .12 - s) / .12, 0, 1); return bajo(y, 3400)
# ------------------------------------------------------------------ partitura: (corchea 0-5, dura, nota). Seis corcheas por compás
AC = {'Am': (45, 52, 57, 60, 64), 'Dm': (50, 57, 62, 65, 69), 'G7': (43, 50, 55, 59, 65), 'C': (48, 55, 60, 64, 67), 'F': (41, 53, 57, 60, 65), 'DmF': (41, 53, 57, 62, 65), 'E7': (40, 52, 56, 62, 64), 'CE': (40, 52, 55, 60, 64), 'A7': (49, 52, 57, 61, 67)}
INTRO = [('Am', []), ('Am', [(3, 1, 64), (4, 1, 69), (5, 1, 71)]), ('F', [(0, 3, 72), (3, 1, 71), (4, 2, 69)]), ('CE', [(0, 4, 67), (4, 1, 69), (5, 1, 67)]), ('DmF', [(0, 2, 65), (2, 1, 69), (3, 2, 74), (5, 1, 72)]), ('E7', [(0, 3, 71), (3, 1, 68), (4, 2, 64)]), ('Am', [(0, 6, 69)]), ('Am', [])]
ESTR = [('Am', [(1, 1, 64), (2, 1, 69), (3, 2, 72), (5, 1, 71)]), ('Am', [(0, 4, 69), (4, 1, 69), (5, 1, 71)]), ('Dm', [(0, 2, 72), (2, 1, 74), (3, 2, 77), (5, 1, 76)]), ('G7', [(0, 3, 74), (3, 3, 71)]),
        ('C', [(1, 1, 67), (2, 1, 72), (3, 2, 76), (5, 1, 74)]), ('F', [(0, 3, 72), (3, 1, 72), (4, 2, 69)]), ('DmF', [(0, 2, 74), (2, 1, 72), (3, 2, 71), (5, 1, 69)]), ('E7', [(0, 5, 68)]),
        ('F', [(1, 1, 69), (2, 1, 72), (3, 2, 77), (5, 1, 76)]), ('CE', [(0, 3, 76), (3, 1, 74), (4, 2, 72)]), ('E7', [(0, 2, 71), (2, 1, 72), (3, 1, 71), (4, 2, 68)]), ('Am', [(0, 6, 69)])]
ESTB = [('Dm', [(0, 2, 77), (2, 1, 77), (3, 2, 76), (5, 1, 74)]), ('G7', [(0, 3, 74), (3, 1, 71), (4, 1, 72), (5, 1, 74)]), ('C', [(0, 4, 76), (4, 1, 74), (5, 1, 72)]), ('A7', [(0, 3, 73), (3, 1, 76), (4, 1, 77), (5, 1, 79)]),
        ('Dm', [(0, 2, 81), (2, 1, 79), (3, 2, 77), (5, 1, 76)]), ('F', [(0, 3, 77), (3, 1, 76), (4, 2, 72)]), ('DmF', [(0, 2, 74), (2, 1, 76), (3, 1, 77), (4, 1, 74), (5, 1, 71)]), ('E7', [(0, 5, 76)]),
        ('F', [(1, 1, 72), (2, 1, 77), (3, 2, 76), (5, 1, 74)]), ('CE', [(0, 3, 72), (3, 1, 71), (4, 2, 67)]), ('E7', [(0, 2, 68), (2, 1, 69), (3, 2, 71), (5, 1, 68)]), ('Am', [(0, 6, 69)])]
COLA = [('F', [(1, 1, 72), (2, 1, 77), (3, 2, 76), (5, 1, 74)]), ('CE', [(0, 3, 72), (3, 1, 71), (4, 2, 67)]), ('E7', [(0, 2, 68), (2, 1, 69), (3, 2, 71), (5, 1, 68)]), ('Am', [(0, 6, 69)])]
ESC = [0, 2, 4, 5, 7, 9, 11]
# las seis cuerdas de cada postura, de la grave a la aguda (0 = no suena)
SEIS = {n: tuple(c + int(f) if f != 'x' else 0 for c, f in zip((40, 45, 50, 55, 59, 64), t.split())) for n, t in {
    'Em': '0 2 2 0 0 0', 'E': '0 2 2 1 0 0', 'E7': '0 2 0 1 0 0', 'Am': 'x 0 2 2 1 0', 'A': 'x 0 2 2 2 0', 'A7': 'x 0 2 0 2 0', 'Dm': 'x 0 0 2 3 1', 'D': 'x 0 0 2 3 2', 'D7': 'x 0 0 2 1 2', 'G': '3 2 0 0 0 3', 'G7': '3 2 0 0 0 1',
    'C': 'x 3 2 0 1 0', 'C7': 'x 3 2 3 1 0', 'CE': '0 3 2 0 1 0', 'F': '1 3 3 2 1 1', 'DmF': '1 0 0 2 3 1', 'Fmaj7': '1 3 3 2 1 0', 'B7': 'x 2 1 2 0 2', 'Bm': 'x 2 4 4 3 2', 'B': 'x 2 4 4 4 2', 'F#m': '2 4 4 2 2 2', 'F#7': '2 4 2 3 2 2', 'Gm': '3 5 5 3 3 3', 'Cm': 'x 3 5 5 4 3', 'Bb': 'x 1 3 3 3 1', 'Eb': 'x 6 8 8 8 6', 'C#m': 'x 4 6 6 5 4'}.items()}
def rasguido(ac, sube, v):
    """La mano va y viene: abajo barre las seis cargando los graves; arriba toca las agudas, más liviano. Devuelve (nota, demora, fuerza)"""
    k = [c for c in SEIS[ac] if c]; k = k[::-1][:4] if sube else k; paso = .008 if sube else .0105; return [(c, i * paso * (1 + .25 * (i % 2)), v * ((.62 - .06 * i) if sube else (.74 - .05 * i))) for i, c in enumerate(k)]
def tercera(k, ac):   # nota del acorde o tercera de la escala, siempre abajo de la melodía
    cl = {c % 12 for c in AC[ac]}; return next((k - i for i in (3, 4, 5, 6, 8, 9) if (k - i) % 12 in cl), k - 12)
class Toma:
    def __init__(s, seg, semilla): s.r = np.random.default_rng(semilla); s.p = {n: np.zeros(int(seg * S)) for n in ('guitarra', 'guitarra2', 'acordeon', 'caja')}; s.n = []; s.t = 0; s.pul = []
    def pon(s, p, t, y): i = int(t * S); y = y[:len(s.p[p]) - i]; s.p[p][i:i + len(y)] += y
    alta = 0   # segunda lengüeta, corrida esos cents: el temblor del acordeón
    dos = 0   # dos guitarras: la que canta y la que acompaña, en lados distintos
    def g(s, t, k, d, v, voz='acomp', palma=0): t = max(0, t + s.r.normal(0, .006)); v = float(np.clip(v * (1 + s.r.normal(0, .06)), .05, 1)); s.pon('guitarra2' if s.dos and voz in ('acomp', 'bajo') else 'guitarra', t, cuerda(k, d, v, None, palma)); s.n.append(dict(i='g', t=round(t, 3), d=round(d, 3), k=k, v=round(v, 2), voz=voz))
    def a(s, t, k, d, v, f=0, voz='mel'): e = ([0, d * .45, d], [v * .75, v, v * (.55 if f else .85)]); s.pon('acordeon', t, lengueta(k, d, e)); s.alta and s.pon('acordeon', t, lengueta(k, d, e, s.alta) * .55); s.n.append(dict(i='a', t=round(t, 3), d=round(d, 3), k=k, v=round(v, 2), voz=voz))
    def golpe(s, t, v, bajo_=1): s.pon('caja', t, PARCHE[bajo_] * v)
    def compas(s, ac, mel, c=.365, gm=.62, am=0, ar=0, ga=.3, caja=0, seg=0, ras=0):
        """c = corchea en segundos; gm melodía de guitarra; am melodía de acordeón; ar colchón; ga acompañamiento; seg = la guitarra dobla abajo"""
        T = s.t; cs = np.cumsum([0] + [c * (1 + .035 * np.sin(i * 1.05)) for i in range(6)]) + T; fin = cs[6]; s.pul.append(round(T, 3)); A = AC[ac]; oc = {o for o, d, k in mel} if gm else set(); s.g(cs[0], A[0], fin - T + .15, ga * 1.75, 'bajo')
        techo = min([k for o, d, k in mel], default=99) if gm else 99
        if ras:   # la pareja junta: rasguido de zamba, mano que baja y sube, apoyo en la segunda y tercera negra
            cerca = lambda o, k: any(O < o + 2 and O + D > o and abs(K - z - k) in (1, 11, 13) for O, D, K in mel for z in ((0, 12) if seg else (0,)))
            for o, sube, v, du in ((1, 1, .55, .16), (2, 0, .95, .3), (3, 1, .5, .14), (4, 0, 1.12, .45), (5, 1, .6, .2)):
                for k, dt, f in rasguido(ac, sube, v * ras):
                    if not cerca(o, k): s.g(cs[o] + dt, k, du, f)
        for o, idx, v in () if ras else ((1, 2, .8), (2, 3, 1.1), (3, 1, 1.25), (4, 3, 1.05), (4, 4, .9), (5, 2, .75)):
            k = A[idx]
            if gm and (k >= techo - 1 or (o in oc and idx == 4)): continue
            if (gm or am or seg) and any(O < o + 3 and O + D > o and abs(K - z - k) in (1, 11, 13) for O, D, K in mel for z in ((0, 12) if seg else (0,))): continue   # nada a medio tono de la melodía
            s.g(cs[o] + (.02 if idx == 4 else 0), k, fin - cs[o] + .1, ga * v)
        for o, d, k in mel:
            dd = cs[min(6, o + d)] - cs[o] if o + d <= 6 else c * d
            if gm: s.g(cs[o] + .012, k, dd + .12, gm * (1.08 if o in (0, 3) else .92), 'mel'); (d >= 3 and gm > .5) and s.g(cs[o] + .03, tercera(k, ac), dd + .1, gm * .45, 'mel')
            if seg: s.g(cs[o] + .01, k - 12, dd + .1, seg, 'mel')
            if am: s.a(cs[o], k, dd * .97, am, d >= 4); d >= 2 and s.a(cs[o] + .02, tercera(k, ac), dd * .95, am * .5, d >= 4, 'seg')
        if ar:
            top = [k for k in (A[3], A[4])]
            for k in top: s.a(T + .03, k, (fin - T) * .96, ar, 1, 'colchon')
        if caja: s.golpe(cs[0], caja * .45, 0); s.golpe(cs[2], caja * .8); s.golpe(cs[4], caja); s.golpe(cs[5], caja * .3, 0)
        s.t = fin
x = mp3(FD + '/345636.mp3'); i = int(np.argmax(np.abs(x) > .1)); x = x[max(0, i - 60):]; J = np.arange(len(x)); q = np.interp(np.arange(0, len(x) - 2, .62), J, x); PARCHE = {1: bajo(q[:int(.9 * S)] * np.exp(-np.arange(int(.9 * S)) / S * 4), 420) * 1.2, 0: pasa(x[:int(.3 * S)] * np.exp(-np.arange(int(.3 * S)) / S * 22), 500, 3500) * .5}
FUELLE = mp3(FD + '/485839.mp3'); FUELLE = pasa(FUELLE, 150, 5000)
def ritmo(n, i, fin=0): return .365 * (1.0 + (.05 if i % 4 == 3 else 0) + (.10 if fin and i >= n - 2 else 0) + (.09 if fin and i == n - 1 else 0))
def acorde_final(s):
    for i, k in enumerate((45, 52, 57, 60, 64, 69)): s.g(s.t + i * .055, k, 5, .5 - i * .02, 'final')
    s.g(s.t + 1.9, 76, 3.5, .34, 'final'); s.t += 5.6
# ------------------------------------------------------------------ versión para la escena
def escena(corta=0):   # corta: una sola estrofa, la de la cinemática
    s = Toma(118, 7); t = .4   # afina: la quinta y la segunda, contra una cuerda ya afinada
    for k, d, c in ((52, 1.5, None), (45, 2.6, ([0, .5, 1.5, 1.9], [-85, -85, -12, 0])), (64, 1.2, None), (59, 2.3, ([0, .4, 1.0, 1.35, 1.6], [-60, -60, 14, 14, 0]))): s.pon('guitarra', t, cuerda(k, d, .42, c)); s.n.append(dict(i='g', t=round(t, 3), d=d, k=k, v=.42, voz='afina')); t += d * .82
    s.t = t + .9; mar = {'musica': round(s.t, 2)}
    for i, (ac, me) in enumerate(INTRO[:2] + INTRO[4:6]): s.compas(ac, me, ritmo(4, i) * 1.04, gm=.5, ga=.25)
    mar['estrofa'] = round(s.t, 2)
    for i, (ac, me) in enumerate([] if corta else ESTR): s.compas(ac, me, ritmo(12, i), gm=.6)
    mar['estrofa2'] = round(s.t, 2); s.pon('acordeon', s.t + 1.0, FUELLE[:int(2.6 * S)] * .35 * np.linspace(1, .2, int(2.6 * S))[:len(FUELLE[:int(2.6 * S)])])
    for i, (ac, me) in enumerate(ESTR):
        if i == 4:   # entra tarde y errada; la guitarra se frena, y sigue
            mar['error'] = round(s.t + .365, 2); T = s.t; s.g(T, 48, 1.6, .5, 'bajo'); s.g(T + .37, 67, .5, .5, 'mel'); s.a(T + .4, 66, .42, .5, 1, 'error'); s.a(T + .42, 61, .36, .3, 1, 'error'); s.pon('acordeon', T + 1.0, FUELLE[int(.6 * S):int(1.7 * S)] * .3); s.t += 2.5; mar['retoma'] = round(s.t, 2)
        s.compas(ac, me, ritmo(12, i), gm=.6, ar=0 if i < 5 else .07 + .008 * i)
    mar['juntos'] = round(s.t, 2)
    for i, (ac, me) in enumerate(ESTB): s.compas(ac, me, ritmo(12, i), gm=0, am=.5 + .1 * np.sin(np.pi * i / 11), ga=.36, seg=.3 if i >= 8 else 0, ras=.3 + .06 * np.sin(np.pi * i / 11))
    mar['cola'] = round(s.t, 2)
    for i, (ac, me) in enumerate(COLA):
        c = ritmo(4, i, 1) * 1.03
        if i == 1: mar['acordeon_calla'] = round(s.t + 3 * c, 2)
        s.compas(ac, me if i else me, c, gm=.42 if i < 1 else .55, ga=.3 if i < 2 else .24, ar=0)
        if i == 0: [s.a(s.pul[-1] + o * c, k, d * c * .97, .42) for o, d, k in me]
        if i == 1: s.a(s.pul[-1], 72, 3 * c * .93, .36, 1); s.a(s.pul[-1] + .02, 64, 3 * c * .9, .2, 1, 'seg')
    mar['final'] = round(s.t, 2); acorde_final(s); mar['fin'] = round(s.t, 2); return s, mar
# ------------------------------------------------------------------ versión completa, para el menú o los créditos
def completa():
    s = Toma(130, 11); s.t = .4; mar = {'musica': .4}
    for i, (ac, me) in enumerate(INTRO): s.compas(ac, me, ritmo(8, i), gm=.52, ga=.28)
    mar['estrofa'] = round(s.t, 2)
    for i, (ac, me) in enumerate(ESTR): s.compas(ac, me, ritmo(12, i), gm=.62, caja=.16 if i >= 4 else 0)
    mar['estrofa2'] = round(s.t, 2)
    for i, (ac, me) in enumerate(ESTR): s.compas(ac, me, ritmo(12, i), gm=.62, ar=.09 + .006 * i, caja=.24)
    mar['estribillo'] = round(s.t, 2)
    for i, (ac, me) in enumerate(ESTB): s.compas(ac, me, ritmo(12, i), gm=0, am=.52 + .12 * np.sin(np.pi * i / 11), ga=.38, seg=.3 if i >= 8 else 0, caja=.32, ras=.34)
    mar['cola'] = round(s.t, 2)
    for i, (ac, me) in enumerate(COLA): s.compas(ac, me, ritmo(4, i, 1), gm=.5, am=.4 - .07 * i, ga=.32, caja=.2 if i < 3 else .1)
    mar['final'] = round(s.t, 2); acorde_final(s); mar['fin'] = round(s.t, 2); return s, mar
def cuarto(sem, seg):   # pieza chica de madera: rebotes cortos y cola apagada
    r = np.random.default_rng(sem); n = int(seg * S); h = r.normal(0, 1, n) * np.exp(-np.arange(n) / S * 6.9 / seg); h = pasa(h, 180, 3800); h[:int(.006 * S)] = 0; h /= np.sqrt((h ** 2).sum())
    for d, g in ((.007, .5), (.0113, .4), (.0171, .33), (.0239, .25)): h[int((d + r.uniform(0, .002)) * S)] += g
    return h
def mezcla(p, n, seg, hum):
    P = {'guitarra': (1.0, -.28), 'guitarra2': (.95, -.62), 'acordeon': (1.3, .30), 'caja': (1.0, .05), 'chas': (1.0, -.28)}; L = np.zeros(n); R = np.zeros(n)
    for k, (g, pan) in P.items():
        if k in p: L += p[k][:n] * g * np.cos((pan + 1) * np.pi / 4); R += p[k][:n] * g * np.sin((pan + 1) * np.pi / 4)
    M = np.stack([L + hum * fftconvolve(.7 * L + .3 * R, cuarto(3, seg))[:n], R + hum * fftconvolve(.3 * L + .7 * R, cuarto(4, seg))[:n]]); return sosfilt(butter(2, 55, 'high', fs=S, output='sos'), M)
if __name__ == '__main__':
  for nom, f, seg, hum in (('escena', escena, .45, .3), ('refugio', lambda: escena(1), .45, .3), ('completa', completa, .9, .34)):
      s, mar = f(); n = int((mar['fin'] + .5) * S); M = mezcla(s.p, n, seg, hum); g = .84 / np.abs(M).max(); fin = np.ones(n); fin[-int(1.5 * S):] = np.linspace(1, 0, int(1.5 * S)) ** 1.5
      sal = {nom: M}
      if nom == 'escena': sal.update({nom + '_guitarra': mezcla({k: s.p[k] for k in ('guitarra', 'guitarra2')}, n, seg, hum), nom + '_acordeon': mezcla({'acordeon': s.p['acordeon']}, n, seg, hum)})
      for a, y in sal.items(): wavfile.write('%s/%s.wav' % (OUT, a), S, (np.clip(y * g * fin, -1, 1).T * 32767).astype('i2'))
      json.dump(dict(titulo='Una sola puerta', marcas={k: float(v) for k, v in mar.items()}, compases=[float(v) for v in s.pul], notas=sorted(s.n, key=lambda z: z['t'])), open('%s/%s.json' % (OUT, nom), 'w'), separators=(',', ':')); print(nom, {k: float(v) for k, v in mar.items()}, len(s.n), 'notas, guitarra', max(z['k'] for z in s.n if z['i'] == 'g'), 'acordeon', min([z['k'] for z in s.n if z['i'] == 'a']))
