#!/usr/bin/env python3
"""Revisa todos los audios que usa el juego, sin tocarlos. Uso (desde cualquier carpeta):
   python3 operacion-plata/tools/audio_revisa.py [--json SALIDA.json]
Mide en float64: pico, pico real (x4), LUFS momentáneo máximo e integrado (ponderación K), DC, silencio al
principio, final sin fundido, salto de bucle, recorte, frecuencia de muestreo y piso de ruido. Necesita ffmpeg, numpy, scipy."""
import base64, glob, json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.signal import lfilter, resample_poly

A = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def db(x): return float(20 * np.log10(x)) if x > 1e-9 else -180.0

def lee(ruta):
    p = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate,channels', '-of', 'csv=p=0', ruta], capture_output=True, text=True)
    sr, ch = (int(v) for v in p.stdout.strip().split(',')[:2])
    q = subprocess.run(['ffmpeg', '-v', 'error', '-i', ruta, '-f', 'f64le', '-'], capture_output=True)
    x = np.frombuffer(q.stdout, dtype='<f8').reshape(-1, ch)
    return x, sr, ch, q.stderr.decode()[:200]

def k_pond(x, sr):
    """filtro K de BS.1770 recalculado para cualquier frecuencia de muestreo"""
    def biq(x, f0, Q, G, tipo):
        K = np.tan(np.pi * f0 / sr)
        if tipo == 'repisa':
            Vh = 10 ** (G / 20); Vb = Vh ** 0.4996667741545416; a0 = 1 + K / Q + K * K
            b = [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0]
        else:
            a0 = 1 + K / Q + K * K; b = [1, -2, 1]
        a = [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]
        return lfilter(b, a, x, axis=0)
    return biq(biq(x, 1681.974450955533, 0.7071752369554196, 3.999843853973347, 'repisa'), 38.13547087602444, 0.5003270373238773, 0, 'alto')

def mide(nombre, ruta):
    try:
        x, sr, ch, err = lee(ruta)
    except Exception as e:
        return {'n': nombre, 'roto': str(e)[:80]}
    if not len(x): return {'n': nombre, 'roto': 'vacío ' + err}
    m = np.abs(x).max(axis=1); pk = float(m.max())
    tp = float(np.abs(resample_poly(x, 4, 1, axis=0)).max())
    z = (k_pond(np.vstack([x, np.zeros((int(.4 * sr), ch))]), sr) ** 2).sum(axis=1) * (2 if ch == 1 else 1)   # mono suena por los dos lados
    w, h = int(.4 * sr), int(.1 * sr)
    bl = np.array([z[i:i + w].mean() for i in range(0, max(1, len(z) - w + 1), h)])
    L = -0.691 + 10 * np.log10(bl + 1e-20); g = bl[L > -70]
    integ = -180.0
    if len(g):
        rel = -0.691 + 10 * np.log10(g.mean()) - 10; g2 = bl[L > max(-70, rel)]; integ = float(-0.691 + 10 * np.log10(g2.mean()))
    sil = int(np.argmax(m > 10 ** (-50 / 20))) if (m > 10 ** (-50 / 20)).any() else len(m)
    n3 = max(1, int(.003 * sr))
    bloques = np.array([np.sqrt((x[i:i + int(.05 * sr)] ** 2).mean()) for i in range(0, len(x) - int(.05 * sr), int(.05 * sr))] or [pk])
    # recorte: tres muestras seguidas clavadas en el tope del archivo
    t = (m >= min(.999, pk * .999)) if pk >= .98 else np.zeros(len(m), bool)
    rec = int((t[:-2] & t[1:-1] & t[2:]).sum()) if len(t) > 3 else 0
    n100 = int(.1 * sr)
    return {'n': nombre, 'dur': round(len(x) / sr, 3), 'sr': sr, 'ch': ch, 'pico': round(db(pk), 1), 'real': round(db(tp), 1),
            'mom': round(float(L.max()), 1), 'integ': round(integ, 1), 'dc': round(float(np.abs(x.mean(axis=0)).max()), 5),
            'sil_ms': round(sil / sr * 1000, 1), 'ini': round(db(float(m[0])), 1), 'fin': round(db(float(m[-n3:].max())), 1),
            'salto': round(float(np.abs(x[-1] - x[0]).max()), 3),
            'bucle_db': round(db(float(np.sqrt((x[-n100:] ** 2).mean()))) - db(float(np.sqrt((x[:n100] ** 2).mean()))), 1),
            'recorte': rec, 'ruido': round(db(float(np.percentile(bloques, 5))), 1), 'error': err}

def fuentes(tmp):
    L = []
    for c, p in (('snd', ''), ('voz', 'v_'), ('musica', 'm:'), ('recursos/fusil_cerrojo', '')):
        L += [(p + os.path.basename(f)[:-4], f, c) for f in sorted(glob.glob('%s/%s/*.mp3' % (A, c)))]
    for n, b in json.loads(subprocess.run(['gzip', '-dc'], input=open(A + '/sonidos/banco.json', 'rb').read(), capture_output=True).stdout or open(A + '/sonidos/banco.json', 'rb').read()).items():
        f = os.path.join(tmp, n + '.mp3'); open(f, 'wb').write(base64.b64decode(b)); L.append((n, f, 'banco'))
    return L

def niveles_db():
    """ganancias por sonido que el juego suma al decodificar (SON_DB) o al reproducir (VOZ_DB)"""
    D = {}
    for f in sorted(glob.glob(A + '/src/[0-9]*.js')):
        t = open(f, encoding='utf-8').read()
        for m in re.finditer(r'(?:const SON_DB = |Object\.assign\(SON_DB, |const VOZ_DB = )\{([^}]*)\}', t):
            pre = 'v_' if 'VOZ_DB' in m.group(0)[:20] else ''
            for k, v in re.findall(r'"?([\w]+)"?\s*:\s*(-?[\d.]+)', m.group(1)): D[pre + k] = float(v)
    return D

def main():
    with tempfile.TemporaryDirectory() as tmp:
        F = fuentes(tmp); G = niveles_db()
        with ThreadPoolExecutor(4) as ex: R = list(ex.map(lambda q: dict(mide(q[0], q[1]), origen=q[2], gan=G.get(q[0], 0)), F))
    if '--json' in sys.argv: json.dump(R, open(sys.argv[sys.argv.index('--json') + 1], 'w'))
    ok = [r for r in R if 'roto' not in r]
    print('archivos', len(R), '· rotos o vacíos', len(R) - len(ok), [r['n'] for r in R if 'roto' in r])
    def lista(t, f, k, n=14):
        q = [r for r in ok if f(r)]; q.sort(key=lambda r: -abs(r[k]))
        print('%-44s %4d  %s' % (t, len(q), ' '.join('%s(%s)' % (r['n'], r[k]) for r in q[:n])))
    import collections
    print('frecuencias', dict(collections.Counter(r['sr'] for r in ok)), 'canales', dict(collections.Counter(r['ch'] for r in ok)))
    lista('pico real sobre 0 dBTP (dentro del mp3)', lambda r: r['real'] > 0, 'real')
    lista('recorte (3+ muestras clavadas)', lambda r: r['recorte'] > 0, 'recorte')
    lista('DC > 0,005', lambda r: r['dc'] > .005, 'dc')
    lista('silencio inicial > 60 ms (sin voces/música)', lambda r: r['sil_ms'] > 60 and r['origen'] in ('snd', 'banco', 'recursos/fusil_cerrojo'), 'sil_ms')
    lista('arranca de golpe (muestra 0 > -20 dBFS)', lambda r: r['ini'] > -20, 'ini')
    lista('termina sin fundido (> -34 dBFS en 3 ms)', lambda r: r['fin'] > -34, 'fin')
    lista('ruido de fondo > -35 dBFS (p5)', lambda r: r['ruido'] > -35 and r['dur'] > 1, 'ruido')
    # familias: mismo nombre sin número ni sufijo de variante
    fam = collections.defaultdict(list)
    for r in ok:
        if r['origen'] in ('snd', 'banco'): fam[re.sub(r'(_(b|c|d|e|f|wf|lejos))?\d*$', '', r['n']) + ('_lejos' if 'lejos' in r['n'] else '')].append((r['mom'] + r['gan'], r['n']))
    d = sorted(((max(v)[0] - min(v)[0], k, v) for k, v in fam.items() if len(v) > 1), reverse=True)
    print('familias: dispersión de LUFS momentáneo ya con SON_DB; mediana %.1f, peor:' % np.median([q[0] for q in d]))
    for s, k, v in d[:14]: print('   %-12s %.1f dB' % (k, s), ' '.join('%s %.1f' % (n, l) for l, n in sorted(v)))
    vo = [r['integ'] + r['gan'] for r in ok if r['origen'] == 'voz']
    print('voces (%d) LUFS con VOZ_DB: p5 %.1f, mediana %.1f, p95 %.1f' % (len(vo), np.percentile(vo, 5), np.median(vo), np.percentile(vo, 95)))

main()
