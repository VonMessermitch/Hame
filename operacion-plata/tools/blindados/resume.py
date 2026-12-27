# Promedia las líneas JSON de mide_ia.cjs por capítulo y modo. Uso: python3 resume.py r1.jsonl
import json, sys, collections
G = collections.defaultdict(list)
for f in sys.argv[1:]:
    for l in open(f):
        if l.startswith('{'):
            m = json.loads(l); G[(m['cap'], m['on'])].append(m)
K = ['fin', 'seg', 'tiros', 'blancos', 'bajas', 'amigos', 'propias', 'danoVeh', 'perdidos', 'vehEne', 'alJug', 'quietoExp', 'movExp', 'activo', 'dup', 'con2', 'ms', 'msCuadro']
for k in sorted(G):
    L = G[k]
    print(k, len(L), ' '.join(f'{n}={sum(m[n] for m in L) / len(L):.3g}' for n in K), ' '.join(m.get('n', '') for m in L[:3]))
    for m in L:
        if not m['fin']:
            print('   sin fin: semilla', m['sem'], 'fase', m['fase'], m['obj'])
