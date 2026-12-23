"""Lee una partitura de texto (recursos/musica/partituras/*.txt) y la revisa.   python3 -I tools/partitura.py ARCHIVO"""
import re, sys
N = dict(zip('C C# D D# E F F# G G# A A# B'.split(), range(12))); N.update(Db=1, Eb=3, Gb=6, Ab=8, Bb=10)
def nota(s): a = re.fullmatch(r'([A-G][#b]?)(\d)', s); return N[a[1]] + 12 * (int(a[2]) + 1)
def voz(txt):
    o, t = [], 0.
    for p in txt.split():
        a = re.fullmatch(r'([^:]+):([\d.]+)(~?)', p); d = float(a[2])
        if a[1] != 'R': o.append([t, d, [nota(x) for x in a[1].split('+')], bool(a[3])])
        t += d
    return o, t
def leer(f):
    cab, C, av = {}, [], []
    for l in open(f, encoding='utf-8'):
        a = re.match(r'\[(.+?)\] (\d+) \| (.+?) \| G: (.*?) \| A: (.*?) \| (\w+)', l)
        if not a: b = re.match(r'([A-Z_]+): (.*)', l); b and cab.update({b[1]: b[2]}); continue
        c = dict(sec=a[1], n=int(a[2]), f=a[6], ac=[]); t = 0.
        for x in a[3].split(): q = x.split(':'); d = float(q[1]) if len(q) > 1 else 6 - t; c['ac'].append((t, d, q[0])); t += d
        for k, i in (('G', 4), ('A', 5)):
            c[k], s = voz(a[i])
            if s != 6: av.append('compás %d, %s suma %g' % (c['n'], k, s))
            if s < 6 and c[k] and c[k][-1][3]:   # corto y ligado al siguiente: es una anacrusa, va al final del compás
                for z in c[k]: z[0] += 6 - s
        C.append(c)
    for k in 'GA':   # une ligaduras; tiempo absoluto en corcheas
        L = [[i * 6 + t, d, ks, li] for i, c in enumerate(C) for t, d, ks, li in c[k]]; o = []
        for z in L:
            if o and o[-1][3] and o[-1][2] == z[2] and abs(o[-1][0] + o[-1][1] - z[0]) < .01: o[-1][1] += z[1]; o[-1][3] = z[3]
            else: o.append(z)
        cab[k] = o
    return cab, C, av
def choques(cab):
    r = []
    for t, d, ks, _ in cab['G']:
        for T, D, KS, _ in cab['A']:
            s = min(t + d, T + D) - max(t, T)
            if s > 0: r += [(int(max(t, T) // 6) + 1, max(t, T) % 6 + 1, k, K, s, abs(k - K)) for k in ks for K in KS if abs(k - K) % 12 in (1, 11) or abs(k - K) in (2,)]
    return r
if __name__ == '__main__':
    cab, C, av = leer(sys.argv[1]); print(cab['TITULO'], len(C), 'compases'); print(*av, sep='\n'); inv = 'C C# D D# E F F# G G# A A# B'.split(); nm = lambda k: inv[k % 12] + str(k // 12 - 1)
    for c, t, k, K, s, d in choques(cab): print('compás %d, corchea %g: guitarra %s contra acordeón %s, %g corcheas%s' % (c, t, nm(k), nm(K), s, ' (tono)' if d == 2 else ' (MEDIO TONO)'))
    for k, lo, hi in (('G', 40, 83), ('A', 57, 79)): print(k, 'fuera de rango:', [nm(x) for z in cab[k] for x in z[2] if not lo <= x <= hi], 'rango usado', nm(min(x for z in cab[k] for x in z[2])), nm(max(x for z in cab[k] for x in z[2])))
