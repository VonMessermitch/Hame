#!/usr/bin/env python3
"""Toca una partitura de texto con los instrumentos de zamba.py.   python3 -I tools/toca.py GUITARRA ACORDEON FREESOUND SALIDA PARTITURA.txt"""
import sys, os, re, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy.io import wavfile
import zamba as Z, partitura as P; S = Z.S
# posturas de guitarra: bajo, bajo alternado, cuerda tercera, (segunda, primera), arpegio
PO = {'Em': (40, 47, 55, (59, 64), 59), 'E': (40, 47, 56, (59, 64), 59), 'E7': (40, 47, 56, (62, 64), 59), 'Am': (45, 40, 57, (60, 64), 60), 'A': (45, 40, 57, (61, 64), 61), 'A7': (45, 40, 55, (61, 64), 61), 'Dm': (50, 45, 57, (62, 65), 62), 'D': (50, 45, 57, (62, 66), 62), 'D7': (50, 45, 57, (60, 66), 60),
      'G': (43, 50, 55, (59, 67), 59), 'G7': (43, 50, 55, (59, 65), 59), 'C': (48, 43, 55, (60, 64), 60), 'C7': (48, 43, 58, (60, 64), 60), 'F': (41, 48, 57, (60, 65), 60), 'Fmaj7': (41, 48, 57, (60, 64), 60), 'B7': (47, 42, 57, (59, 66), 63), 'Bm': (47, 42, 59, (62, 66), 62), 'B': (47, 42, 59, (63, 66), 63), 'F#m': (42, 49, 57, (61, 66), 61), 'Gm': (43, 50, 58, (62, 67), 62), 'Bb': (46, 41, 58, (62, 65), 62), 'F#7': (42, 49, 58, (61, 64), 61), 'C#m': (49, 44, 56, (61, 64), 61), 'Eb': (51, 46, 58, (63, 67), 63), 'Cm': (48, 43, 55, (60, 63), 60)}
FZ = dict(ppp=.26, pp=.34, p=.44, mp=.55, mf=.67, f=.8, ff=.92)
def chasquido(r):   # las seis cuerdas apagadas con la palma: nota cortísima y ruido de púa
    n = int(.075 * S); y = np.zeros(n); e = np.exp(-np.arange(n) / S * 70)
    for q, k in enumerate((45, 50, 55, 59, 64)): z = Z.cuerda(k, .06, .9)[:n - q * 260]; y[q * 260:q * 260 + len(z)] += z * .5
    return y * e + Z.pasa(r.normal(0, 1, n), 1400, 5200) * e ** 1.6 * .16
def toca(f, semilla=5):
    cab, C, av = P.leer(f); assert not av, av; paso = dict(x.split(': ') for x in cab['PATRON_GUITARRA'].split(', ') if ': ' in x); marcha = 'chasquido' in paso.get('3', ''); chama = 'apagado breve' in paso.get('3', ''); aire = .35 if marcha else .7 if chama else 1;   # la marcha va derecha, sin respirar entre frases
    n = len(C); c0 = 60 / float(cab['CORCHEAS_POR_MINUTO']); m = 0; T = [.5]; fu = []
    for i, c in enumerate(C):   # respira al final de cada frase de cuatro y frena en el cierre
        fin = i == n - 1 or C[i + 1]['sec'] != c['sec']; falta = n - 1 - i
        for j in range(6): T.append(T[-1] + c0 * (1 + aire * (.03 * np.sin(j * 1.05) + (.05 if i % 4 == 3 and j > 3 else 0) + (.07 if fin and j > 2 else 0)) + (.05 * (4 - falta) if falta < 4 else 0)))
        fu.append(FZ[c['f']])
    at = lambda q: float(np.interp(q, np.arange(len(T)), T)); fz = lambda q: float(np.interp(q / 6 - .5, np.arange(n), fu)); s = Z.Toma(T[-1] + 9, semilla); s.p['chas'] = np.zeros_like(s.p['guitarra']); s.dos = 1
    q = re.search(r'A4 = (\d+) Hz(?: \(\+(\d+) cents)?', cab['TONO']); Z.AFINA = 1200 * np.log2(float(q[1]) / 440) if q else 0; s.alta = float(q[2] or 0) if q else 0   # diapasón de la época y lengüeta de arriba apenas corrida
    G, A = cab['G'], cab['A']; son = lambda V, a, b: [k for t, d, ks, _ in V if t < b and t + d > a for k in ks]
    for t, d, ks, _ in G:
        hay = bool(son(A, t, t + d)); v = fz(t) * (.82 if hay else 1.12) * ((1.2 if t % (3 if int(t // 6) % 2 == 0 else 2) == 0 else .86) if marcha else 1.06 if t % 3 == 0 else .95)   # marcha: 3+3 y 2+2+2, un compás y un compás
       
        for i, k in enumerate(ks): s.g(at(t) + i * .05, k, at(t + d) - at(t) + (.25 if d >= 2 else .12) + (3 if t + d >= n * 6 else 0), v * (.85 if len(ks) > 1 else 1), 'mel')
    for t, d, ks, _ in A:
        for i, k in enumerate(sorted(ks, reverse=True)): v = fz(t + d / 2) * (1.08 if i == 0 else .56); s.a(at(t) + .01 * i, k, (at(t + d) - at(t)) * .975, v, d >= 3, 'mel' if i == 0 else 'seg')
    ult = G[-1]; tonada = 'rasguido' in paso.get('2', '')   # patrón rasgueado
    for i, c in enumerate(C):
        if 6 * i >= ult[0] and len(ult[2]) > 1: break   # el último acorde suena solo
        propio = {t % 6: ks for t, d, ks, _ in G if 6 * i <= t < 6 * i + 6}; ga = fu[i] * .52
        def pon(j, k, v, dt=0, corto=0, palma=0):
            a, b = 6 * i + j, 6 * i + min(6, j + 2); cer = son(G, a, b) + son(A, a, b)
            if any(abs(k - q) in (0, 1, 11, 13) for q in cer): return
            s.g(at(a) + dt, k, corto or at(b) - at(a) + .2, ga * v, 'acomp', palma)
        def enlace(fin):   # al cerrar cada frase de cuatro, los bajos caminan por grado hasta la fundamental que viene
            if marcha or fin < 6 or i % 4 != 3 or i + 1 >= n or min((k for ks in propio.values() for k in ks), default=99) < 50: return
            m = PO[C[i + 1]['ac'][0][2].split('/')[0]][0]; esc = {(Z.N[cab['TONO'][0]] + (1 if '#' in cab['TONO'] else -1 if 'b' in cab['TONO'][1:] else 0) + x) % 12 for x in ((0, 2, 3, 5, 7, 8, 10) if 'm' in cab['TONO'] else (0, 2, 4, 5, 7, 9, 11))}
            abajo = [x for x in range(m - 1, m - 6, -1) if x % 12 in esc][:2]; [pon(4 + q, x, 1.15, 0, .3) for q, x in enumerate(abajo[::-1]) if x >= 40]
        for t0, d, ac in c['ac']:
            b, alt, ter, ag, ar = PO[ac.split('/')[0]]; en = lambda j: t0 <= j < t0 + d
            graves = [k for j, ks in propio.items() if j < 2 for k in ks if k <= 54]
            if en(0) or t0 > 0: (graves and t0 == 0) or pon(int(t0), b, 1.7)
            if marcha:
                R = (ter,) + ag; tr = int(t0); aca = lambda j: t0 <= j < t0 + d; q6 = C[i + 1]['ac'][0][2] if i + 1 < n else ac; sig = PO[q6][0]
                def ras(j, v, corto, sube=0): [pon(j, k, f, e, corto) for k, e, f in Z.rasguido(ac, sube, v * 1.25)]
                if i % 2 and t0 == 0 and d == 6 and c['sec'] != 'INTRO':   # compás en 2+2+2: bajos tapados con la palma en las tres negras (fundamental, tercera, quinta) y la mano que va y viene
                    tri = [b, next((x for x in range(b + 3, b + 5) if x % 12 in {z % 12 for z in Z.SEIS[ac] if z}), b), b + 7]
                    for q, x in enumerate(tri): q == 0 and graves or pon(2 * q, x, 1.9, 0, .3, 1)
                    for j, su, v, co in ((1, 1, .6, .1), (2, 0, .85, .12), (3, 1, .55, .08), (4, 0, 1.2, .22), (5, 1, .6, .1)): ras(j, v, co, su)
                    if c['sec'] == 'ESTRIBILLO': s.pon('chas', at(6 * i + 3), chasquido(s.r) * ga * .5)
                    continue
                if aca(0) and t0 == 0 and not graves: s.g(at(6 * i), b, .13, ga * 1.9, 'bajo')   # martillado
                if aca(1): ras(1, .75, .07)
                if aca(2): s.pon('chas', at(6 * i + 2), chasquido(s.r) * ga * .8)
                if aca(3): pon(3, alt if q6 == ac or t0 else sig + (1 if b > sig else -1), 1.6, 0, .15)   # llega por semitono al bajo que viene
                if aca(4): ras(4, 1.15, .2)
                if aca(5): pon(5, ag[1], .85, 0, .16)
                continue
            if chama:   # chamamé: bajo, rasguido seco, mano que apaga, bajo que camina, cuerda suelta y rasguido liviano. La guitarra marca 3+3 y los agudos caen en 2+2+2, contra el acordeón
                sig = PO[C[i + 1]['ac'][0][2]][0] if i + 1 < n else b; coro = c['sec'] == 'ESTRIBILLO'; cierre = c['sec'] == 'FINAL'
                ras = lambda j, v, sube=0, corto=0: [pon(j, k, f, e, corto) for k, e, f in Z.rasguido(ac, sube, v * 1.3)]
                if en(1): ras(1, .3 if cierre else .55, 0, .1)
                if en(2) and not cierre: s.pon('chas', at(6 * i + 2), chasquido(s.r) * ga * (.42 if coro else .28))
                if en(3) and t0 < 3: pon(3, sig - 1 if sig != b and abs(sig - alt) < 6 else alt, 1.45, 0, .3)
                if en(4): pon(4, ag[0], .8)
                if en(5): ras(5, .25 if cierre else .5 if coro else .42, 0, .18)
                continue
            if tonada:
                R = (ter,) + ag; ras = lambda j, v, sube=0, corto=0: [pon(j, k, f, e * 1.5, corto) for k, e, f in Z.rasguido(ac.split('/')[0], sube, v * 1.3)]
                if en(1): ras(1, .42, 0, .1)
                if en(2): ras(2, .5, 1)
                if en(3) and t0 < 3: pon(3, alt, 1.35)
                if en(4): pon(4, ter, .75); pon(4, ag[0], .7, .012)
                if en(5): ras(5, .5, 0, .16)
                enlace(t0 + d)
                continue
            if en(1) and not graves: pon(1, ter, .8)
            if en(2): [pon(2, k, .8) for k in ag]
            if en(3) and t0 < 3: pon(3, alt, 1.25)
            if en(4): [pon(4, k, .72 + .08 * q, q * .022) for q, k in enumerate((ter,) + ag)]
            if en(5): pon(5, ar, .6)
            enlace(t0 + d)
    s.t = T[-1] + 3.4; mar = {}
    for i, c in enumerate(C): mar.setdefault(c['sec'].lower(), round(T[6 * i], 2))
    mar['fin'] = round(s.t, 2); return cab, s, mar, [round(T[6 * i], 3) for i in range(n)]
if __name__ == '__main__':
    out, f = sys.argv[4:6]; nom = os.path.splitext(os.path.basename(f))[0]; cab, s, mar, co = toca(f); n = int((mar['fin'] + .3) * S); mz = lambda p: Z.mezcla(p, n, .7, .33); M = mz(s.p); g = .84 / np.abs(M).max(); w = np.ones(n); w[-int(2 * S):] = np.linspace(1, 0, int(2 * S)) ** 1.5
    for a, y in ((nom, M), (nom + '_guitarra', mz({k: s.p[k] for k in ('guitarra', 'guitarra2', 'chas')})), (nom + '_acordeon', mz({'acordeon': s.p['acordeon']}))): wavfile.write('%s/%s.wav' % (out, a), S, (np.clip(y * g * w, -1, 1).T * 32767).astype('i2'))
    json.dump(dict(titulo=cab['TITULO'], marcas=mar, compases=co, notas=sorted(s.n, key=lambda z: z['t'])), open('%s/%s.json' % (out, nom), 'w'), separators=(',', ':')); print(cab['TITULO'], mar, len(s.n), 'notas')
