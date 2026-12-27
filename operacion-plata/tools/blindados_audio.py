#!/usr/bin/env python3
"""Sonidos de los blindados uruguayos (P-28): banco/bu_*.mp3 y banco/_wf/bu_*.mp3, solo recortando y rearmando grabaciones del repositorio.
Los usa src/98w_blindados_uru.js.   python3 tools/blindados_audio.py [RAIZ_DEL_REPO [SALIDA]] && python3 tools/banco.py
Lo que sale de Western Front (veil-below/snd, assets/audio/processed/frente) va a _wf/: solo dentro del juego."""
import os, sys, numpy as np
from scipy.signal import butter, sosfiltfilt, resample, fftconvolve
A = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = A if os.path.isdir(A + '/veil-below') else os.path.dirname(A); P_ = H + '/operacion-plata'
O = sys.argv[2] if len(sys.argv) > 2 else P_ + '/banco'; os.makedirs(O + '/_wf', exist_ok=True)
sys.path.insert(0, P_ + '/tools'); from nivel import carga, guarda, SR
g = np.random.default_rng(28)
F = lambda n: carga(H + '/assets/audio/processed/frente/%s.ogg' % n)
V = lambda n: carga(H + '/veil-below/snd/%s.mp3' % n)
I = lambda n: carga(H + '/assets/voz/items/%s.wav' % n)
filt = lambda x, t, f, o=2: sosfiltfilt(butter(o, f, t, fs=SR, output='sos'), x)
N = lambda s: int(s * SR)
def norma(x): return x / (np.abs(x).max() + 1e-9)
def vel(x, v): return resample(x, max(8, int(len(x) / v)))   # v>1: más agudo y corto
def rampa(y, a=.004, b=.03):
    y = y.copy(); n = min(len(y), N(a)); m = min(len(y), N(b)); y[:n] *= np.linspace(0, 1, n); y[-m:] *= np.linspace(1, 0, m) ** 2; return y
def pon(y, s, t, v=1.0):
    i = N(t); s = s[:max(0, len(y) - i)]; y[i:i + len(s)] += s * v
def teje(x, seg, cruce=.35, var=.02):
    n = N(cruce); y = None; L = len(x)
    while y is None or len(y) < seg * SR:
        d = g.integers(L // 4); s = vel(x[d:], g.uniform(1 - var, 1 + var))
        if y is None: y = s.copy(); continue
        t = np.linspace(0, 1, n); y = np.r_[y[:-n], y[-n:] * np.sqrt(1 - t) + s[:n] * np.sqrt(t), s[n:]]
    return y[:N(seg)]
def pareja(x, seg=.5, k=.7):
    n = N(seg); e = np.sqrt(np.maximum(fftconvolve(np.pad(x ** 2, n // 2, 'reflect'), np.ones(n) / n, 'same')[n // 2:n // 2 + len(x)], 0)) + 1e-5; return x * (np.median(e) / e) ** k
def lope(x, hz, prof, irr=.25):   # latido de los cilindros: una envolvente a golpes, apenas irregular
    y = np.zeros(len(x)); t = 0.0
    while t < len(x) / SR:
        p = (1 / hz) * g.uniform(1 - irr * .3, 1 + irr * .3); i = N(t); n = min(N(p), len(x) - i)
        if n <= 0: break
        y[i:i + n] = (1 - prof) + prof * np.exp(-np.arange(n) / SR / (p * .35)) * np.minimum(1, np.arange(n) / N(.004)) * g.uniform(1 - irr, 1 + irr); t += p
    return x * y
def granos(fuentes, seg, por_seg, vmin, vmax, tono=(.85, 1.2), largo=.14):   # rodado: muchos golpes cortos sobre un bucle que da la vuelta
    y = np.zeros(N(seg)); t = 0.0
    while t < seg:
        s = fuentes[g.integers(len(fuentes))]; s = rampa(vel(s[:N(largo * 1.5)], g.uniform(*tono))[:N(largo)], .002, largo * .5); s = norma(s) * g.uniform(vmin, vmax)
        i = N(t); idx = (np.arange(len(s)) + i) % len(y); np.add.at(y, idx, s); t += g.uniform(.5, 1.5) / por_seg
    return y
def recorta(x, umbral=.02):
    i = np.flatnonzero(np.abs(x) > umbral * np.abs(x).max()); return x[i[0]:i[-1] + 1]
S = {}
def sale(n, x, ob, kb=56, wf=False, lazo=False, ar=32000):
    S[n] = (x, ob, kb, wf, lazo, ar)

mot = F('tank_engine_loop_01'); mov = carga(H + '/assets/voz/vehiculos/movimientotanque.wav')[N(.1):N(11)]; ora = F('tank_tracks_loop_01')
# ---- motor de cuatro cilindros chico: tres capas del motor grabado, subidas de tono
ral = filt(filt(lope(pareja(teje(vel(mot, 1.12), 6), .4), 22, .62), 'highpass', 68), 'lowpass', 2600)
mar = filt(filt(pareja(teje(vel(mot, 1.38), 6), .4, .5), 'highpass', 90), 'lowpass', 5200)
esf = teje(vel(mot, 1.22), 5); esf = np.tanh(norma(esf) * 3.2); esf = filt(filt(lope(esf, 41, .3, .15), 'highpass', 120), 'lowpass', 4200)
sale('bu_ral', ral, -21, wf=True, lazo=True); sale('bu_marcha', mar, -20, wf=True, lazo=True); sale('bu_esf', esf, -20, wf=True, lazo=True)
# ---- arranque a manija, apagado y toses
clac = [norma(V('mec_0')), norma(V('mec_2'))]
def motor_var(x, curva):   # lee la grabación con la velocidad que dice la curva (una vuelta de tono por muestra)
    pos = np.cumsum(curva); return np.interp(pos % (len(x) - 1), np.arange(len(x)), x)
def curva(pts, seg): t = np.arange(N(seg)) / SR; return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
base = vel(mot, 1.12)
y = np.zeros(N(2.4))
for k in range(3):   # tres vueltas de manija: trinquete y compresión
    t0 = .05 + k * .36
    for j in range(4): pon(y, clac[j % 2], t0 + j * .055, .3)
    pon(y, rampa(filt(vel(mot, .7)[N(k * .2):N(k * .2 + .24)], 'lowpass', 500), .05, .12), t0 + .08, 1.6)
c = motor_var(base, curva([(0, .35), (.18, .9), (.45, 1.45), (1.2, 1.0)], 1.2)); c = lope(c, 19, .55, .5) * curva([(0, .2), (.12, 1), (.5, .85), (.9, .7), (1.2, 0)], 1.2)
pon(y, norma(c), 1.15, .85); pon(y, rampa(norma(filt(V('puerta_acero_golpe'), 'lowpass', 900)), .002, .2), 1.14, .35)
sale('bu_arr', rampa(filt(y, 'highpass', 70), .005, .25), -19, wf=True)
c = motor_var(base, curva([(0, 1.0), (.3, .9), (1.0, .42), (1.4, .28)], 1.4)); c = lope(c, 13, .7, .4) * curva([(0, 1), (.6, .8), (1.15, .35), (1.4, 0)], 1.4)
y = np.r_[norma(c), np.zeros(N(.25))]; pon(y, norma(V('mec_0')), 1.32, .35); pon(y, rampa(norma(filt(V('puerta_acero_golpe'), 'lowpass', 600)), .002, .2), 1.34, .18)
sale('bu_apaga', rampa(filt(y, 'highpass', 70), .02, .1), -22, wf=True)
pop = norma(filt(V('puerta_acero_golpe'), 'lowpass', 750))
for k in range(1, 4):
    y = np.zeros(N(.42)); a = N(.3 * k); pon(y, rampa(norma(vel(mot, .75 + .08 * k)[a:a + N(.2)]), .003, .15), 0, .8); pon(y, rampa(pop[:N(.18)], .001, .12), .004, 1.0)
    if k > 1: pon(y, rampa(pop[:N(.12)], .001, .09), .13 + .03 * k, .55)
    sale('bu_tos%d' % k, filt(y, 'highpass', 75), -19, wf=True)
# ---- cambio de marcha: embrague, piñones que rascan y la palanca que entra
dp = I('Item_DetonatorPlunger_01'); tb = I('Item_ToolBox_01'); cad = V('cadena')
for k in (1, 2):
    y = np.zeros(N(.5)); r = filt(vel(cad, 2.1 + .3 * k)[N(.1 * k):N(.1 * k + .17)], 'bandpass', (600, 3800)); pon(y, rampa(norma(r), .02, .06), .02, .45 if k == 1 else .7)
    pon(y, rampa(norma(tb[N(.28):N(.5)]), .002, .12), .17, .9); pon(y, norma(V('mec_%d' % (k - 1))), .2, .7); pon(y, rampa(norma(filt(dp[:N(.2)], 'lowpass', 1800)), .003, .1), .0, .3)
    sale('bu_cambio%d' % k, filt(y, 'highpass', 110), -22, wf=True)
# ---- torreta a manivela: trinquete (tocs parejos) sobre el roce de la corona
y = granos([clac[0], clac[1]], 2.4, 1e-6, 0, 0); t = 0.0
while t < 2.4 - 1 / 26:
    s = clac[int(t * 13) % 2] * g.uniform(.55, .8); idx = (np.arange(len(s)) + N(t)) % len(y); np.add.at(y, idx, s); t += 2.4 / 31
r = filt(teje(vel(cad, 1.5), 2.4, .2), 'bandpass', (180, 1400)); y += norma(r) * .22
sale('bu_manivela', y, -24, wf=True, lazo=True)
# ---- tambor del Reibel: sale el vacío, entra el lleno
y = np.zeros(N(1.0)); pon(y, norma(V('mec_1')), 0, .5); pon(y, rampa(norma(I('Shell_DrumBack_01')), .003, .2), .05, .9); sale('bu_tambor1', y, -20, wf=True)
y = np.zeros(N(1.6)); pon(y, rampa(norma(I('Shell_DrumApply_01')), .003, .3), 0, .95); pon(y, norma(V('mec_2')), .86, .75); pon(y, rampa(norma(I('Shell_DrumScroll_01')), .003, .08), 1.0, .6); sale('bu_tambor2', y, -20, wf=True)
# ---- balas en la chapa: afuera (seco y agudo) y adentro (el casco hace de campana)
ch = recorta(F('bullet_on_armour_01')); golpe = recorta(V('puerta_acero_golpe')); eco = recorta(V('metal'))
for k, v in ((1, 1.0), (2, 1.16), (3, .87)):
    sale('bu_fuera%d' % k, rampa(filt(vel(ch, v), 'highpass', 250), .001, .08), -17, wf=True)
    y = np.zeros(N(.62)); pon(y, norma(vel(ch, v * .8)), 0, .8); pon(y, rampa(norma(vel(golpe, v * 1.25)), .001, .2), 0, .75)
    h = np.zeros(N(.2)); h[0] = 1
    for i, (d, q) in enumerate(((.0041, .55), (.0067, .45), (.0113, .35), (.0172, .28), (.0263, .2), (.0391, .14), (.0578, .09))): h[N(d * (1 + .06 * k))] = q * (-1) ** i
    y = fftconvolve(y, h)[:len(y)]
    pon(y, rampa(norma(filt(vel(eco, .55 * v), 'bandpass', (250, 1700))), .002, .25), .004, .35)
    sale('bu_dentro%d' % k, rampa(filt(filt(y, 'highpass', 110), 'lowpass', 4200), .001, .12), -16, wf=True)
# ---- rodado
roca = [V('paso_roca_%d' % i) for i in range(4)]; grava = [V('paso_grava_%d' % i) for i in range(4)]; barro = [V('paso_barro_%d' % i) for i in range(3)]; blando = [V('paso_blando_%d' % i) for i in range(3)]
def lz(x, s=4.0): return teje(x, s, .25, .01)
# banda Kégresse: las orugas grabadas, subidas y sin agudos (la banda es de goma)
sale('bu_banda', filt(filt(pareja(teje(vel(ora, 1.35), 6), .5, .5), 'highpass', 90), 'lowpass', 2400), -21, wf=True, lazo=True)
y = granos(roca, 4.0, 26, .2, 1.0, (.8, 1.25), .085); sale('bu_adoq', filt(y + norma(lz(vel(mov, 1.3))) * .2, 'highpass', 100), -22, wf=True, lazo=True)
y = granos(grava, 4.0, 45, .05, .3, (1.1, 1.5), .1); sale('bu_asfalto', filt(filt(y, 'highpass', 250), 'lowpass', 3800), -24, wf=True, lazo=True)
y = granos(barro, 4.0, 14, .25, 1.0, (.7, 1.1), .2) + granos(blando, 4.0, 18, .1, .5, (.8, 1.2), .15); sale('bu_mojado', filt(y, 'highpass', 90), -22, wf=True, lazo=True)
y = granos(grava, 4.0, 30, .1, .7, (.65, .95), .16) + granos(blando, 4.0, 12, .1, .6, (.7, 1.0), .16); sale('bu_tierra', filt(filt(y, 'highpass', 90), 'lowpass', 3000), -23, wf=True, lazo=True)

tot = 0
for n, (x, ob, kb, wf, lazo, ar) in S.items():
    o = O + ('/_wf/' if wf else '/') + n + '.mp3'; r = guarda(x, o, ob, lazo, kb, ar, 8); tot += os.path.getsize(o)
    print('%-12s %5.2f s  %6.1f LUFS  pico %5.1f  falta %4.1f dB  %5.1f KB %s' % (n, len(x) / SR, r[0], r[1], r[2], os.path.getsize(o) / 1024, '_wf' if wf else ''))
print(len(S), 'archivos,', round(tot / 1024, 1), 'KB')
