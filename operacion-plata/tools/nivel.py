"""Niveles de las muestras: sonoridad (BS.1770, ventana de 400 ms; sirve también para sonidos cortos) y pico real. Lo usan audio.py y fuentes.py."""
import os, subprocess, numpy as np
from scipy.signal import lfilter, resample_poly
from scipy.ndimage import minimum_filter1d, uniform_filter1d
SR = 44100
def carga(f, sr=SR, a=None, d=None):
    q = (['-ss', str(a)] if a else []) + (['-t', str(d)] if d else [])
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', *q, '-i', f, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').astype(float).copy()
def _k(x):   # filtro K a 48 kHz
    x = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x)
    return lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], x)
def sono(x, lazo=False, sr=SR):
    """lazo: integrada con compuerta; si no, el máximo momentáneo"""
    y = resample_poly(x, 48000, sr) if sr != 48000 else x
    y = _k(np.r_[y, np.zeros(19200)]) ** 2; W, H = 19200, 4800
    p = np.array([y[i:i + W].sum() / W for i in range(0, max(1, len(y) - W + 1), H)]) + 1e-12; L = -.691 + 10 * np.log10(p)
    if not lazo: return L.max()
    g = p[L > -70]; g = g[-.691 + 10 * np.log10(g) > -.691 + 10 * np.log10(g.mean()) - 10]; return -.691 + 10 * np.log10(g.mean())
def pico(x): return 20 * np.log10(np.abs(resample_poly(np.r_[0, x, 0], 4, 1)).max() + 1e-12)   # pico real
def limita(x, techo, sr=SR):
    g = np.minimum(1, techo / (np.abs(x) + 1e-12)); n = int(sr * .002) | 1
    g = minimum_filter1d(g, n * 3); g = uniform_filter1d(g, n)
    return np.clip(x * g, -techo, techo)
def escribe(x, out, kb, ar, sr=SR):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-ar', str(ar), '-c:a', 'libmp3lame', '-b:a', '%dk' % kb, '-map_metadata', '-1', out], input=np.asarray(x, 'f4').tobytes(), check=True)
def guarda(x, out, objetivo, lazo=False, kb=64, ar=44100, empuje=5):
    """escribe el mp3 sin picos sobre -1 dBTP (limitando a lo sumo `empuje` dB) y devuelve (sonoridad del archivo, pico, dB que el juego suma al decodificar para llegar a `objetivo`)"""
    x = x / (np.abs(x).max() + 1e-12) * 10 ** (-1.7 / 20); techo = 10 ** (-1.7 / 20)
    g = min(empuje, objetivo - sono(x, lazo))
    for _ in range(8):
        y = limita(x * 10 ** (g / 20), techo); escribe(y, out, kb, ar); z = carga(out); p = pico(z)
        if p <= -1.05: break
        d = -1.2 - p; techo *= 10 ** (d / 20)
        if g < 0: g += d
    L = sono(z, lazo); return round(float(L), 1), round(float(p), 1), round(float(objetivo - L), 1)
