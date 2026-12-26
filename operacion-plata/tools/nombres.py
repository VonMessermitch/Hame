#!/usr/bin/env python3
"""Nombres globales repetidos entre los módulos de src/: todos comparten un solo ámbito y node --check no los ve.
   Dos `function` iguales no dan error: gana la última y rompe la otra en silencio."""
import glob, os, re, sys, collections
D = collections.defaultdict(list)
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', '[0-9]*.js'))):
    for i, l in enumerate(open(f, encoding='utf-8'), 1):
        m = re.match(r'(?:async )?(function\*?|class|const|let|var)\s+([\w$]+)', l)
        if not m: continue
        N = [m[2]]
        if m[1] in ('const', 'let', 'var'):   # const a = 1, b = …: solo comas de primer nivel
            n, q, k = 0, '', m.end()
            while k < len(l):
                c = l[k]
                if q: k += c == '\\'; q = '' if c == q else q
                elif c in '\'"`': q = c
                elif c in '([{': n += 1
                elif c in ')]}': n -= 1
                elif c == ';' and not n: break
                elif c == ',' and not n:
                    w = re.match(r',\s*([A-Za-z_$][\w$]*)\s*(?:=(?!>)|,|;)', l[k:]); w and N.append(w[1])
                k += 1
        for n in N: D[n].append('%s:%d' % (os.path.basename(f), i))
R = {n: p for n, p in D.items() if len(p) > 1}
for n, p in R.items(): print(n, *p)
print(len(D), 'nombres,', len(R), 'repetidos'); sys.exit(bool(R))
