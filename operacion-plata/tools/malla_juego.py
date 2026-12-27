"""Escribe mallas en el formato del juego (posiciones de 16 bits, normales de 8, uv de 16). La usan arma_paraca.py y equipo_paraca.py.
   Cada parte es una lista de pedazos (P en metros, U con v hacia abajo, F triángulos). Orienta las caras hacia afuera y parte las normales en los cantos."""
import json, numpy as np
def orienta_malla(V, F):   # da vuelta los triángulos hasta que todos los vecinos coincidan; después, hacia afuera por el volumen
    F = np.array(F).copy(); h = np.unique((np.asarray(V) * 2e4).round().astype(int), axis=0, return_inverse=True)[1].ravel(); L = {}
    for i, t in enumerate(F):
        for k in range(3): a, b = h[t[k]], h[t[(k + 1) % 3]]; L.setdefault((min(a, b), max(a, b)), []).append((i, a < b))
    ve = [[] for _ in F]
    for q in L.values():
        if len(q) == 2 and q[0][0] != q[1][0]: (i, a), (j, b) = q; ve[i].append((j, a == b)); ve[j].append((i, a == b))
    st = np.zeros(len(F), int)
    for r in range(len(F)):
        if st[r]: continue
        st[r] = 1; pila, G = [r], [r]
        while pila:
            i = pila.pop()
            for j, mal in ve[i]:
                if not st[j]: st[j] = -st[i] if mal else st[i]; pila.append(j); G.append(j)
        G = np.array(G); W = V[F[G]]; vol = (np.einsum('ij,ij->i', W[:, 0] - V.mean(0), np.cross(W[:, 1] - W[:, 0], W[:, 2] - W[:, 0])) * st[G]).sum()
        if vol < 0: st[G] *= -1
    F[st < 0] = F[st < 0][:, ::-1]; return F
class Bin:
    def __init__(s): s.b = b''; s.M = {}
    def mete(s, a): q = len(s.b); b = a.tobytes(); s.b += b + b'\0' * (-len(b) % 4); return q
    def emite(s, nombre, partes, tex, canto=38, orienta=True):
        p = []; tri = 0; c0 = np.cos(np.radians(canto))
        for nom, L in partes.items():
            PP, UU, NN, FF = [], [], [], []; k = 0
            for V, U, F in L:
                V, U, F = np.asarray(V, float), np.asarray(U, float), np.asarray(F, int); f = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); ok = np.linalg.norm(f, axis=1) > 1e-12; F, f = F[ok], f[ok]
                if orienta:   # volumen con signo; en las tapas planas, el lado en que están
                    vol = np.einsum('ij,ij->', V[F].mean(1) - V.mean(0), f)
                    if np.ptp(V[:, 0]) < 1e-7: vol = f[:, 0].sum() * (1 if V[0, 0] > 0 else -1)
                    if vol < 0: F = F[:, ::-1]; f = -f
                fn = f / np.linalg.norm(f, axis=1)[:, None]; h = np.unique((V * 5e4).round().astype(int), axis=0, return_inverse=True)[1].ravel(); ady = {}
                for i, t in enumerate(F):
                    for v in t: ady.setdefault(h[v], []).append(i)
                M = {}
                for i, t in enumerate(F):
                    for v in t:
                        J = [j for j in ady[h[v]] if fn[j] @ fn[i] > c0]; nn = f[J].sum(0); nn /= np.linalg.norm(nn) or 1; key = (v, tuple((nn * 40).round().astype(int)))
                        if key not in M: M[key] = k; k += 1; PP.append(V[v]); UU.append(U[v]); NN.append(nn)
                        FF.append(M[key])
            PP, UU, NN = map(np.array, (PP, UU, NN)); lo = PP.min(0); es = np.maximum(np.ptp(PP, 0), 1e-6); UU = UU.copy(); UU[:, 1] = 1 - UU[:, 1]; tri += len(FF) // 3; assert len(PP) < 65536
            p.append({'n': nom, 'pa': None if nom == 'raiz' else 'raiz', 't': [0, 0, 0], 'q': [0, 0, 0, 1], 'm': [{'m': tex, 'n': len(PP), 'k': len(FF), 'lo': [round(float(x), 5) for x in lo], 'es': [round(float(x), 6) for x in es], 'P': s.mete(np.round((PP - lo) / es * 65535).astype('<u2')), 'N': s.mete(np.round(NN * 127).astype('i1')), 'C': s.mete(np.full((len(PP), 3), 255, 'u1')), 'I': s.mete(np.array(FF, '<u2')), 'U': s.mete(np.round(np.clip(UU, 0, 1) * 32767).astype('<i2')), 'um': 1}]}); print(nombre, nom, len(FF) // 3, lo.round(3), (lo + es).round(3))
        s.M[nombre] = {'p': p, 'tri': tri}
    def guarda(s, base): open(base + '.bin', 'wb').write(s.b); json.dump(s.M, open(base + '.json', 'w'), separators=(',', ':')); print({k: v['tri'] for k, v in s.M.items()}, len(s.b), 'bytes')
