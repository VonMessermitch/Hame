"""Piezas de las tres planchas hechas de cero, en metros, piso en y = 0. Cada función devuelve una Pz; q es la finura (1 de cerca, menos de .5 para la copia de lejos).
   Las medidas que salen de una fuente están en el README de cada carpeta de recursos; lo demás es diseño propio."""
import numpy as np
from tripo_malla import unit, normales_filo
import tripo_texturas as TX
PI = np.pi; A = lambda *a: np.array(a, float)
def tri(x): x = np.mod(x, 2.); return np.where(x > 1, 2 - x, x)   # va y vuelve: la muestra se repite en espejo y no muestra la costura
def gx(t): c, s = np.cos(t), np.sin(t); return A([1, 0, 0], [0, c, -s], [0, s, c])
def gy(t): c, s = np.cos(t), np.sin(t); return A([c, 0, s], [0, 1, 0], [-s, 0, c])
def gz(t): c, s = np.cos(t), np.sin(t); return A([c, -s, 0], [s, c, 0], [0, 0, 1])
def hacia(d):
    """giro que lleva el eje z a la dirección d, con x lo más horizontal posible"""
    d = unit(A(*d)); x = np.cross([0, 1, 0], d); x = A(1, 0, 0) if np.linalg.norm(x) < 1e-6 else unit(x); return np.stack([x, np.cross(d, x), d], 1)
class Pz:
    def __init__(s, q=1., semilla=1): s.L = []; s.q = q; s.r = np.random.default_rng(semilla); s.g = np.eye(3); s.o = A(0, 0, 0)
    fino = property(lambda s: s.q > .5)
    def n(s, k, m=3): return max(m, int(round(k * (s.q if s.q >= 1 else s.q ** .8))))
    def en(s, o=(0, 0, 0), g=None): s.o = A(*o); s.g = np.eye(3) if g is None else g; return s
    def mete(s, V, F, U, t, filo=40):
        """U por esquina en metros sobre la muestra t (un nombre o uno por triángulo); se pasa a 0..1"""
        red = isinstance(t, str) and t == 'red'; F = np.asarray(F, int); U = np.asarray(U, float); V = np.asarray(V, float) @ s.g.T + s.o; T = np.broadcast_to(np.asarray(t, object), len(F)); v = V[F]; ok = np.linalg.norm(np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]), axis=1) > 1e-10; F, U, T = F[ok], U[ok], T[ok]; W = np.array([[TX.M[k][0] / TX.M[k][2], TX.M[k][1] / TX.M[k][2]] for k in T]) if not red else 1.; s.L.append((V, F, U / (W[:, None] if not red else 1.), normales_filo(V, F, filo), T)); return s
    def azar(s, t, a, b):
        """esquina al azar de la muestra donde entra un retazo de a x b; si no entra, se achica"""
        w, h, p = TX.M[t][:3]; w, h = w / p, h / p; ka, kb = min(1, .98 * w / a), min(1, .98 * h / b); return A(s.r.uniform(.01 * w, max(.01 * w, w * .99 - a * ka)), s.r.uniform(.01 * h, max(.01 * h, h * .99 - b * kb))), A(ka, kb)
    def caja(s, c, d, t='tabla', g=None, bi=.004, torc=0., punta='corte', eje=None):
        """bloque de medidas d (x, y, z) con las aristas matadas; la veta va por el lado más largo y las puntas muestran el corte"""
        d = A(*d); g = np.eye(3) if g is None else g; e = int(np.argmax(d)) if eje is None else eje; bi = min(bi, d.min() * .3) if s.fino else 0; h = d / 2; S = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float); V, F, FA = [], [], []; J = s.r.normal(size=(8, 3)) * torc; cap = punta if t in ('tabla', 'vieja', 'cajon', 'palo', 'canoa') else t
        if bi:
            V = np.concatenate([S * h - S * bi * (1 - np.eye(3)[a]) + J for a in range(3)]); I = lambda a, i: a * 8 + i
        else: V = S * h + J; I = lambda a, i: i
        ix = {tuple(q.astype(int)): i for i, q in enumerate(S)}; Q = []
        for a in range(3):
            b, k = (a + 1) % 3, (a + 2) % 3
            for sg in (-1, 1):
                L = []
                for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)): p = [0, 0, 0]; p[a] = sg; p[b] = u; p[k] = v; L.append(I(a, ix[tuple(p)]))
                Q.append((L if sg > 0 else L[::-1], a))
            if bi:
                for su in (-1, 1):
                    for sv in (-1, 1):
                        p = [0, 0, 0]; p[b] = su; p[k] = sv; p[a] = -1; i0 = ix[tuple(p)]; p[a] = 1; i1 = ix[tuple(p)]; L = [I(b, i0), I(b, i1), I(k, i1), I(k, i0)]; Q.append((L if su * sv < 0 else L[::-1], b if b != e else k))
        for L, a in Q: F += [(L[0], L[1], L[2]), (L[0], L[2], L[3])]; FA += [a, a]
        if bi:
            for i, q in enumerate(S): L = [I(0, i), I(1, i), I(2, i)]; F.append(L if q.prod() > 0 else L[::-1]); FA.append((e + 1) % 3)
        F = np.array(F); FA = np.array(FA); U = np.zeros((len(F), 3, 2)); T = np.empty(len(F), object)
        for a in range(3):
            m = FA == a; T[m] = cap if a == e and max(d) > 1.5 * sorted(d)[1] else t; tt = T[m][0]; ej = [k for k in range(3) if k != a]; ej.sort(key=lambda k: (k != e, -d[k])); of, k = s.azar(tt, d[ej[0]], d[ej[1]]); X = V[F[m]] + h; U[m] = X[..., ej] * k + of
            if t in ('verde', 'verde2', 'zinc', 'lonab', 'lona') and 1 in ej and a != 1: U[m] = np.stack([X[..., [j for j in ej if j != 1][0]] * s.azar(tt, d[[j for j in ej if j != 1][0]], d[1])[1][0], (d[1] - X[..., 1]) * s.azar(tt, .1, d[1])[1][1]], -1)
        W = np.array([[TX.M[k][0] / TX.M[k][2], TX.M[k][1] / TX.M[k][2]] for k in T])[:, None]; U = np.clip(U, 0, W * .999); return s.mete(V @ g.T + A(*c), F, U, T if len(set(T)) > 1 else T[0], 50)
    def viga(s, a, b, w, h, t='tabla', giro=0., **k):
        """listón de a hasta b"""
        a, b = A(*a), A(*b); return s.caja((a + b) / 2, (w, h, np.linalg.norm(b - a)), t, hacia(b - a) @ gz(giro), **k)
    def tubo(s, P, r, t='hierro', n=8, tapa=True, cerrado=False, filo=50, x0=None, punta=None, suelto=1.):
        """caño, soga o palo a lo largo de P; r: un número, uno por punto o (rx, ry) por punto"""
        P = np.asarray(P, float); m = len(P); R = np.broadcast_to(np.asarray(r, float).reshape(-1, 1) if np.ndim(r) < 2 else np.asarray(r, float), (m, np.ndim(r) < 2 and 1 or 2)); R = np.c_[R, R][:, :2] if R.shape[1] == 1 else R; n = s.n(n); D = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if cerrado else unit(np.gradient(P, axis=0)); x = np.cross(D[0], [0, 1, 0]) if x0 is None else A(*x0); x = np.cross(D[0], [1, 0, 0]) if np.linalg.norm(x) < .05 else x; X = []
        for d in D: x = unit(x - d * (x @ d)); X.append(x)
        X = np.array(X); Y = np.cross(D, X); a = np.arange(n) / n * 2 * PI + PI / n; V = P[:, None] + X[:, None] * (np.cos(a)[None, :, None] * R[:, :1, None]) + Y[:, None] * (np.sin(a)[None, :, None] * R[:, 1:, None]); V = V.reshape(-1, 3); w, h, p = TX.M[t][:3]; w, h = w / p, h / p; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; L = l[-1] + (np.linalg.norm(P[0] - P[-1]) if cerrado else 0); c = 2 * PI * R.max(); u0, v0 = s.r.uniform(0, 1), s.r.uniform(0, 1); kv = 1 if t == 'soga' else max(1, round(c / h / 2) ) * 2 if c > h else 2 * min(.5, c / h / 2); lar = l if L / w > .98 else l + u0 * (w - L); F, U = [], []
        for i in range(m if cerrado else m - 1):
            i1 = (i + 1) % m; ua, ub = lar[i] / w, (lar[i1] if i1 else L + lar[0]) / w
            if t == 'soga': k = np.floor(ua); ua, ub = (ua - k), (ub - k); ua, ub = (ua, ub) if ub <= 1 else (0, min(1, ub - ua))
            for j in range(n):
                j1 = (j + 1) % n; f = (i * n + j, i1 * n + j, i1 * n + j1, i * n + j1); va, vb = tri(j / n * kv + v0), tri((j + 1) / n * kv + v0)
                if t == 'soga': va, vb = j / n, (j + 1) / n; q = [(ua, va), (ub, va), (ub, vb), (ua, vb)]
                else: q = [(tri(ua), va), (tri(ub), va), (tri(ub), vb), (tri(ua), vb)]
                F += [(f[0], f[2], f[1]), (f[0], f[3], f[2])]; U += [(q[0], q[2], q[1]), (q[0], q[3], q[2])]
        s.mete(V, F, np.array(U) * A(w, h), t, filo)
        if tapa and not cerrado:
            k = punta or ('corte' if t in ('palo', 'corteza', 'tabla', 'vieja', 'cajon') else t); W, H_, p = TX.M[k][:3]; rr = .47 * min(W, H_) / p; es = rr if k == 'corte' else min(rr, R.max())
            for i, sg in ((0, 1), (m - 1, -1)): N = V[i * n:i * n + n]; F = [(0, j, (j + 1) % n)[::sg] for j in range(1, n - 1)]; e = np.c_[np.cos(a), np.sin(a)] * es + A(W, H_) / p / 2; s.mete(N, F, e[np.array(F)], k, filo)
        return s
    def palo(s, a, b, r0, r1=None, t='palo', n=8, comba=.01, pasos=5, **k):
        """palo redondo natural: un poco torcido y de grueso desparejo"""
        a, b = A(*a), A(*b); m = s.n(pasos, 2); u = np.linspace(0, 1, m); j = s.r.normal(size=3) * comba; P = a + (b - a) * u[:, None] + np.sin(u * PI)[:, None] * j; r = (r0 + ((r1 or r0) - r0) * u) * (1 + s.r.normal(size=m) * .04); return s.tubo(P, r, t, n, **k)
    def torno(s, perfil, t='hierro', n=20, filo=40, vert=False, c=(0, 0, 0), g=None, arco=(0, 2 * PI), unif=True):
        """cuerpo de revolución alrededor de y: perfil [(radio, altura)] de abajo hacia arriba por afuera"""
        B = A(*perfil).reshape(-1, 2); n = s.n(n, 6); ent = arco[1] - arco[0] > 6.28; k = n if ent else n + 1; a = arco[0] + np.arange(k) / n * (arco[1] - arco[0]); m = len(B); V = np.stack([B[:, :1] * np.cos(a), np.broadcast_to(B[:, 1:], (m, k)), B[:, :1] * np.sin(a)], -1).reshape(-1, 3); w, h, p = TX.M[t][:3]; w, h = w / p, h / p; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(B, axis=0), axis=1))]; L = l[-1]; c_ = (arco[1] - arco[0]) * B[:, 0].max(); wa, wl = (h, w) if vert else (w, h); ka = max(1, round(c_ / wa / 2)) * 2 if c_ > wa * 1.4 else min(2, 2 * c_ / wa / 2); es = l / wl if L > wl * .98 else (l + s.r.uniform(0, 1) * (wl - L)) / wl; F, U = [], []
        for i in range(m - 1):
            for j in range(n):
                j1 = (j + 1) % k; f = (i * k + j, (i + 1) * k + j, (i + 1) * k + j1, i * k + j1); a0, a1 = tri(j / n * ka), tri((j + 1) / n * ka); l0, l1 = 1 - tri(es[i]), 1 - tri(es[i + 1]); q = [(a0, l0), (a0, l1), (a1, l1), (a1, l0)]; q = [(y, x) for x, y in q] if vert else q; F += [(f[0], f[1], f[2]), (f[0], f[2], f[3])]; U += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
        return s.mete(V @ (np.eye(3) if g is None else g).T + A(*c), F, np.array(U) * A(w, h), t, filo)
    def disco(s, c, r, t, n=20, g=None):
        """tapa redonda con la textura de plano; mira a +y"""
        n = s.n(n, 6); a = np.arange(n) / n * 2 * PI; V = np.r_[[[0, 0, 0]], np.c_[np.cos(a), 0 * a, np.sin(a)] * r]; F = np.array([(0, 1 + (j + 1) % n, 1 + j) for j in range(n)]); w, h, p = TX.M[t][:3]; k = min(1, .48 * min(w, h) / p / r); return s.mete(V @ (np.eye(3) if g is None else g).T + A(*c), F, V[F][..., [0, 2]] * k + A(w, h) / p / 2, t)
    def tela(s, G, t, um, vm, rev=None, filo=70, paso=None):
        """superficie de grilla (m, n, 3). um, vm: metros de tela por columna y por fila; cada paño de ancho «paso» repite la muestra. rev: muestra de la cara de atrás"""
        m, n = G.shape[:2]; w, h, p = TX.M[t][:3]; w, h = w / p, h / p; F, U = [], []; um = np.asarray(um, float); vm = np.asarray(vm, float); paso = paso or w
        for i in range(m - 1):
            for j in range(n - 1):
                f = (i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1); k = np.floor((um[j] + um[j + 1]) / 2 / paso); a, b = (um[j] / paso - k) * w, (um[j + 1] / paso - k) * w; a, b = np.clip([a, b], 0, w); q = [(a, vm[i]), (a, vm[i + 1]), (b, vm[i + 1]), (b, vm[i])]; F += [(f[0], f[1], f[2]), (f[0], f[2], f[3])]; U += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
        V = G.reshape(-1, 3); F = np.array(F); U = np.array(U); s.mete(V, F, U, t, filo)
        if rev: W, H_, p = TX.M[rev][:3]; e = A(W, H_) / p; s.mete(V, F[:, ::-1], tri(U[:, ::-1] / e) * e, rev, filo)
        return s
    def junta(s):
        """todo en una malla por esquinas: V, F, U, N y la muestra de cada triángulo"""
        o = np.cumsum([0] + [len(x[0]) for x in s.L]); return np.concatenate([x[0] for x in s.L]), np.concatenate([x[1] + o[i] for i, x in enumerate(s.L)]), np.concatenate([x[2] for x in s.L]), np.concatenate([x[3] for x in s.L]), np.concatenate([x[4] for x in s.L])
def arco(c, r, a0, a1, n, u=(1, 0, 0), v=(0, 1, 0)): a = np.linspace(a0, a1, n); return A(*c) + np.outer(np.cos(a) * r, u) + np.outer(np.sin(a) * r, v)
def cuelga(G, fijo, paso, peso=.004, veces=220, floja=1.012, piso=None):
    """la tela se asienta sola: puntos unidos por hilos de largo fijo, con su peso; «fijo» no se mueve"""
    P = G.copy(); Q = G.copy(); w = np.where(fijo, 0., 1.)[..., None]; L = []
    for a, b in (((0, 1), 0), ((1, 0), 0), ((1, 1), 0), ((1, -1), 1)):
        i, j = a; A1 = np.s_[:P.shape[0] - i, (0 if j >= 0 else 1):P.shape[1] - max(j, 0)]; B1 = np.s_[i:, max(j, 0):(P.shape[1] if j >= 0 else -1)]; L.append((A1, B1, np.linalg.norm(G[B1] - G[A1], axis=-1, keepdims=True) * floja, .5 if i * j == 0 else .18))
    for _ in range(veces):
        V = (P - Q) * .93; Q = P.copy(); P = P + w * (V - A(0, peso, 0) * .05)
        for _ in range(5):
            D = np.zeros_like(P); C = np.zeros(P.shape[:2] + (1,))
            for a, b, l, k in L: d = P[b] - P[a]; n = np.linalg.norm(d, axis=-1, keepdims=True) + 1e-9; e = d * (1 - l / n) * k; e = np.where(n > l, e, e * .25); D[a] += e; D[b] -= e; C[a] += k; C[b] += k
            P += w * D / np.maximum(C, .5) * 1.0
        if piso is not None: P[..., 1] = np.maximum(P[..., 1], piso)
    return P
def viento(z, a, b, flojo=.03, r=.006, n=8, tensor=True):
    """soga de carpa de a hasta la estaca b, con tensor de madera y estaca clavada hacia afuera"""
    a, b = A(*a), A(*b); u = np.linspace(0, 1, z.n(n, 2)); P = a + (b - a) * u[:, None]; P[:, 1] -= np.sin(u * PI) * flojo; z.tubo(P, r, 'soga', 5 if z.fino else 3, tapa=False); d = unit((b - a) * A(1, 0, 1)); z.viga(b - A(0, .1, 0) - d * .03, b + A(0, .07, 0) + d * .035, .032, .032, 'vieja', bi=.005)
    if tensor and z.fino: p = a + (b - a) * .62 - A(0, flojo * .9, 0); z.caja(p, (.022, .014, .11), 'cajon', hacia(b - a), .004); z.tubo(arco(b + A(0, .035, 0), .024, 0, 2 * PI, 9, (1, 0, 0), (0, .35, 1))[:-1], r * .8, 'soga', 4, cerrado=True)
# ———————————————————————————————————————————————————————— RÍO
def i_canoa(q):
    """monóxila: un solo tronco, costado casi recto, paredes de 3 cm, puntas macizas levantadas y cuatro bancos donde se sientan los remeros"""
    z = Pz(q, 3); m = z.n(44, 14); k = 11 if z.fino else 7; Z = np.linspace(-3.06, 3.06, m); s = Z / 3.06; W = .42 * (1 - np.abs(s) ** 5.5 * .62); B = .62 + .10 * np.abs(s) ** 3.2; pi_ = .22 * np.clip((np.abs(s) - .74) / .26, 0, 1) ** 1.7; r = z.r.normal(size=(m, 2)) * .004
    def sec(w, y0, y1, e, lado):   # media sección: del fondo a la borda, panza redonda y costado derecho
        u = np.linspace(0, 1, k)[None] ** .9; a = u * PI / 2; x = w[:, None] * np.sin(a) ** e; y = y0[:, None] + (y1 - y0)[:, None] * (1 - np.cos(a) ** e); return np.stack([x * lado, y, np.broadcast_to(Z[:, None], x.shape)], -1)
    e = .62; ex = [np.concatenate([sec(W + r[:, 0] * 0, pi_, B, e, -1)[:, ::-1], sec(W, pi_, B, e, 1)[:, 1:]], 1)][0]; az = z.r.normal(size=ex.shape[:2]) * .0035 * (np.abs(np.abs(ex[..., 0]) - 0) > .02); ex[..., 0] += az * np.sign(ex[..., 0]); g = .03; fo = pi_ + .055; dentro = np.abs(s) < .93; Wi = np.maximum(W - g, .02); i0, i1 = np.where(dentro)[0][[0, -1]]; mz = np.clip((.93 - np.abs(s)) / .05, 0, 1) ** .5; fi = np.minimum(B - .012, fo + (B - .03 - fo) * (1 - mz)); inn = np.concatenate([sec(Wi, fi, B, e, -1)[:, ::-1], sec(Wi, fi, B, e, 1)[:, 1:]], 1); inn[..., 1] += z.r.normal(size=inn.shape[:2]) * .003 * (inn[..., 1] < B[:, None] - .02)
    n = ex.shape[1]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ex[m // 2], axis=0), axis=1))]; w, h, p = TX.M['canoa'][:3]; w, h = w / p, h / p
    def piel(G, inv, v0=0, t='canoa'):
        V = G.reshape(-1, 3); F, U = [], []; a, b = G.shape[:2]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(G[a // 2], axis=0), axis=1))]
        for i in range(a - 1):
            for j in range(b - 1): f = (i * b + j, (i + 1) * b + j, (i + 1) * b + j + 1, i * b + j + 1); c = [(tri(G[x, 0, 2] / w + .02) * w, tri((L[y] + v0) / h) * h) for x, y in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]; T = [(0, 1, 2), (0, 2, 3)]; T = [t_[::-1] for t_ in T] if inv else T; F += [[f[x] for x in t_] for t_ in T]; U += [[c[x] for x in t_] for t_ in T]
        z.mete(V, F, U, t, 45)
    piel(ex, True); piel(inn[i0:i1 + 1], False, .3)
    for lado in (0, -1):   # borda: cinta entre la pared de afuera y la de adentro, apenas redondeada
        a, b = ex[:, lado], inn[:, lado].copy(); b[:i0] = a[:i0] * A(0, 1, 1); b[i1 + 1:] = a[i1 + 1:] * A(0, 1, 1); c = (a + b) / 2 + A(0, .006, 0); G = np.stack([a, c, b], 1); piel(G, lado == -1, .5)
    for sg, i in ((-1, 0), (1, m - 1)):   # punta: testa cortada a hacha
        L = ex[i]; c = L.mean(0) + A(0, .03, sg * .04); V = np.r_[L, [c]]; F = [((j + 1, j, n) if sg < 0 else (j, j + 1, n)) for j in range(n - 1)] + [((0, n - 1, n) if sg < 0 else (n - 1, 0, n))]; of = A(.1, .1); U = (V[np.array(F)][..., [1, 0]] - c[[1, 0]]) * .17 + .091; z.mete(V, F, U, 'corte', 30)
    for i, j in ((i0, i0 - 1), (i1, i1 + 1)): V = A(inn[i, 0], inn[i, -1], [0, B[j] + .001, Z[j]], ex[j, 0], ex[j, -1]); F = np.array([(0, 1, 2), (0, 2, 3), (1, 4, 2)]); F = F if np.cross(V[1] - V[0], V[2] - V[0])[1] > 0 else F[:, ::-1]; V[:, 1] += .002; z.mete(V, F, np.abs(V[F][..., [2, 0]]) * .3 + .1, 'canoa')
    for i, t in ((i0, -1), (i1, 1)):   # mamparo macizo donde termina el hueco
        L = inn[i]; c = L.mean(0); V = np.r_[L, [c]]; F = [((j + 1, j, n) if t > 0 else (j, j + 1, n)) for j in range(n - 1)] + [((0, n - 1, n) if t > 0 else (n - 1, 0, n))]; z.mete(V, F, (V[np.array(F)][..., [1, 0]] - c[[1, 0]]) * .17 + .091, 'corte', 30)
    for x in (-1.95, -.62, .71, 2.04): i = np.argmin(np.abs(Z - x)); z.caja((0, .586, x), (2 * (W[i] - .02), .068, .262), 'vieja', bi=.006)
    return z
def carpa(q, largo, ancho, yh, ya, alero, t, sem, n=(44, 22), semi=7, paso=.8, boca=True, caida=.0):
    """cuerpo común de las dos carpas: dos faldones que cuelgan de la cumbrera y de los vientos, paredes, frentes"""
    z = Pz(q, sem); a, b = z.n(n[0], 13), z.n(n[1], 7); Zs = np.linspace(-largo / 2, largo / 2, a); X = ancho / 2; lad = np.hypot(X + alero, yh - ya + alero * .9); amarre = [int(round(k * (a - 1) / semi)) for k in range(semi + 1)]; G = []
    for sg in (-1, 1):
        u = np.linspace(0, 1, b)[:, None]; P = np.stack(np.broadcast_arrays(sg * u * (X + alero), yh - u * (yh - ya + alero * .9), Zs[None]), -1).astype(float); P += z.r.normal(size=P.shape) * .0012; fj = np.zeros(P.shape[:2], bool); fj[0, [0, a // 2, -1]] = 1; fj[-1, amarre] = 1; fj[:, [0, -1]] = 1; P[0, :, 1] -= .006 * np.abs(np.sin((Zs / largo + .5) * 2 * PI)); fj[0] = 1; P = cuelga(P, fj, 0, .006, 200, 1.008); G.append(P)
    R = 'sombra' + t[4:]
    for sg, P in zip((-1, 1), G): u = Zs + largo / 2; v = np.linspace(.02, min(lad, TX.M[t][1] / TX.M[t][2] * .76), b); Q = P if sg < 0 else P[:, ::-1]; z.tela(Q, t, u if sg < 0 else u[::-1], v, R, paso=paso)
    for sg, P in zip((-1, 1), G):   # dobladillo del borde, con espesor
        if z.fino: z.tubo(P[-1], .009, 'soga', 4, tapa=False)
    return z, G, Zs, amarre, a, b
def pared(z, a, b, y0, y1, t, k=9, onda=.02, vueltas=3, limpio=False, rev=True, fase=0, comba=0, m=5):
    """paño vertical de a hasta b (x, z): alto y1 (número o función de 0..1), barro abajo"""
    a, b = A(*a), A(*b); k = z.n(k, 3); m = z.n(m, 3); u = np.linspace(0, 1, k); L = np.linalg.norm(b - a); nn = A(-(b - a)[1], (b - a)[0]) / L; top = np.array([y1(x) if callable(y1) else y1 for x in u]); v = np.linspace(0, 1, m)[:, None]; y = top * (1 - v) + y0 * v; o = onda * (np.sin(u * vueltas * 2 * PI + fase)[None] * (.35 + .65 * v) + .3 * np.sin(u * vueltas * 4.7 * PI + 1)[None]) * np.sin(np.clip(u, .0, 1) * PI)[None] ** .4 + comba * np.sin(v * PI); p = a + (b - a) * u[:, None]; G = np.stack([p[None, :, 0] + nn[0] * o, y, p[None, :, 1] + nn[1] * o], -1); w, h, pp = TX.M[t][:3]; h = h / pp * (.78 if limpio else 1); z.tela(G, t, u * L, h * .995 - np.minimum(y.max() - y0, h * .9) * (1 - v[:, 0]), 'sombra' + t[4:] if rev else None); return G
def techo(G, sg, x, z0, z1, baja=.012):
    """alto de la pared en la posición x para que nunca asome por encima de la lona caída"""
    P = G[0 if sg < 0 else 1]; y = np.array([np.interp(x, np.abs(P[:, j, 0]), P[:, j, 1]) for j in range(P.shape[1])]) - baja; Z = P[:, :, 2].mean(0); return lambda u: float(np.interp(z0 + (z1 - z0) * u, Z, y))
def i_carpa(q):
    L, W, H_, E = 2.9, 2.0, 1.95, .42; z, G, Zs, am, a, b = carpa(q, L, W, H_, E, .10, 'lona', 5, semi=4)
    for sg in (-1, 1): pared(z, (sg * (W / 2 - .035), sg * L / 2), (sg * (W / 2 - .035), -sg * L / 2), .0, techo(G, sg, W / 2 - .02, sg * L / 2, -sg * L / 2), 'lona', 21, .014, 4)
    f = lambda x: E - .09 + (H_ - E + .03) * (1 - abs(2 * x - 1)); pared(z, ((W / 2 - .035), -L / 2 + .03), (-(W / 2 - .035), -L / 2 + .03), 0, f, 'lona', 15, .012, 2, m=7)
    for sg in (-1, 1):   # la boca: cada hoja recogida contra su lado
        k, m = z.n(15, 6), z.n(10, 4); u = np.linspace(0, 1, k)[None]; v = np.linspace(0, 1, m)[:, None]; y = (H_ - .06) * (1 - v); borde = (W / 2 - .002) * np.clip((H_ - y) / (H_ - E), 0, 1); ab = .5 * v ** .8 * (1 - .35 * ss_(v, .55, .0)); ancho = (.10 + .36 * v) * np.minimum(1, v * 9); x = borde - u * ancho * (1 - 0); zz = L / 2 - .004 + .045 * np.sin(u * 5.5 * PI + v) * v ** .6 + .10 * u * v; P = np.stack(np.broadcast_arrays(sg * x, y, zz), -1); um = (u[0] if sg < 0 else 1 - u[0]) * .78 + .01; h = TX.M['lona'][1] / TX.M['lona'][2]; P = P if sg < 0 else P[:, ::-1]; z.tela(P, 'lona', um, h * .99 - y[:, 0] * .72, 'sombra')
    for s_ in (-1, 1): zf = (L / 2 - .015) if s_ > 0 else -(L / 2 - .07) ; z.palo((0, -.0, zf + s_ * .0), (0, H_ + .05, zf), .024, .02, n=8, comba=.004)
    z.palo((0, H_ - .13, -L / 2), (0, H_ - .13, L / 2), .02, n=6, comba=.0, pasos=3)
    for sg, P in zip((-1, 1), G):
        for i in am: p = P[-1, i]; e = -1 if i == 0 else 1 if i == a - 1 else 0; viento(z, p, (p[0] + sg * .36, .06, p[2] + e * .2), .012, .0055, 5)
        for i in range(0, a, max(1, (a - 1) // 4)): x = sg * (W / 2 + .03); z.viga((x - sg * .02, .0, Zs[i]), (x + sg * .03, .11, Zs[i]), .026, .026, 'vieja', bi=.004)
    return z
def ss_(x, a, b): return TX.ss(a, b, x)
def i_hospital(q):
    L, W, H_, E = 6.5, 4.0, 3.55, 1.72; z, G, Zs, am, a, b = carpa(q, L, W, H_, E, .14, 'lonab', 7, (62, 24) if q >= 1 else (44, 14), 6, 1.1)
    X = W / 2 - .05
    for sg in (-1, 1):
        c = [-L / 2, -L / 2 + 1.5, -L / 2 + 2.3, L / 2 - 2.3, L / 2 - 1.5, L / 2]
        for i in range(5):
            p0, p1 = (c[i], c[i + 1]) if sg < 0 else (c[i + 1], c[i]); za, zb = (sg * X, p0), (sg * X, p1); K = 15 if i % 2 == 0 and i != 1 else 7; va = i in (1, 3)
            if not va: pared(z, za, zb, 0, techo(G, sg, X + .02, p0, p1), 'lonab', K, .022, 2 + (i == 2) * 2); continue
            pared(z, za, zb, 0, .86, 'lonab', 7, .012, 1); pared(z, za, zb, 1.38, techo(G, sg, X + .02, p0, p1), 'lonab', 7, .004, 1, m=3, limpio=True); m = (p0 + p1) / 2; h = abs(p1 - p0)   # ventana: paño recortado, tela de mosquitero oscura y la cortina enrollada arriba
            z.caja((sg * (X - .02), 1.12, m), (.004, .56, h), 'negro', bi=0); ins = .03
            for y in (.875, 1.375): z.caja((sg * (X + .006), y, m), (.012, .05, h + .06), 'lonab', bi=.003)
            for d in (-1, 1): z.caja((sg * (X + .006), 1.12, m + d * h / 2), (.012, .54, .05), 'lonab', bi=.003)
            z.caja((sg * X, 1.12, m), (.012, .5, .03), 'lonab', bi=.003); z.tubo(np.stack([np.full(7, sg * (X + .055)), 1.44 + .008 * np.sin(np.arange(7) * 2.), m + np.linspace(-.5, .5, 7) * h * 1.12], 1), .05 * (1 + .07 * np.sin(np.arange(7) * 3.1)), 'lonab', 10)
            if z.fino: [z.tubo(arco((sg * (X + .055), 1.44, m + d), .057, 0, 2 * PI, 11)[:-1], .006, 'soga', 4, cerrado=True) for d in (-.26, .26)]
    f = lambda x: E - .09 + (H_ - E + .03) * (1 - abs(2 * x - 1)); pared(z, (X, -L / 2 + .04), (-X, -L / 2 + .04), 0, f, 'lonab', 25, .022, 3, m=10); w = .62 / X / 2   # fondo cerrado
    for sg in (-1, 1):   # frente: dos paños y la puerta recogida
        k = .62; fa = lambda u, sg=sg: E - .09 + (H_ - E + .03) * (1 - (k + (X - k) * (1 - u if sg < 0 else u)) / X)
        pr = ((k, L / 2 - .04), (X, L / 2 - .04)) if sg > 0 else ((-X, L / 2 - .04), (-k, L / 2 - .04)); pared(z, *pr, 0, fa, 'lonab', 13, .02, 2, m=8)
        m, n_ = z.n(11, 5), z.n(11, 5); u = np.linspace(0, 1, n_)[None]; v = np.linspace(0, 1, m)[:, None]; y = np.broadcast_to(2.12 * (1 - v), (m, n_)); an = .10 + .20 * np.abs(v - .48) ** .8 + .25 * np.exp(-(v / .12) ** 2); x = k + .01 - u * an; P = np.stack(np.broadcast_arrays(sg * x, y, L / 2 - .02 + .055 * np.sin(u * 5 * PI) * (.4 + np.abs(v - .48))), -1); P = P if sg < 0 else P[:, ::-1]; h = TX.M['lonab'][1] / TX.M['lonab'][2]; z.tela(P, 'lonab', np.linspace(.02, .75, n_), h * .99 - y[:, 0], 'sombrab')
        if z.fino: z.tubo(arco((sg * (k - .045), 1.09, L / 2 - .02), .085, 0, 2 * PI, 13, (1, 0, 0), (0, .15, .8))[:-1], .012, 'soga', 5, cerrado=True)
    g = lambda u: E - .09 + (H_ - E + .03) * (1 - .62 * abs(2 * u - 1) / X); pared(z, (-k, L / 2 - .05), (k, L / 2 - .05), 2.06, g, 'lonab', 7, .006, 1, m=5, limpio=True)
    for s_ in (-1, 0, 1): z.palo((0, 0, s_ * (L / 2 - .09)), (0, H_ + (.10 if s_ else -.21), s_ * (L / 2 - .09)), .042, .036, n=9, comba=.006)
    z.palo((0, H_ - .19, -L / 2 + .05), (0, H_ - .19, L / 2 - .05), .035, n=7, comba=0, pasos=3)
    for sg, P in zip((-1, 1), G):
        for i in am: p = P[-1, i]; e = -1 if i == 0 else 1 if i == a - 1 else 0; viento(z, p, (p[0] + sg * .46, .07, p[2] + e * .34), .03, .009, 7)
        for i in range(0, a, max(1, (a - 1) // 7)): x = sg * (X + .03); z.viga((x - sg * .02, 0, Zs[i]), (x + sg * .04, .13, Zs[i]), .032, .032, 'vieja', bi=.004)
    return z
def i_telegrafo(q):
    """mesa con manipulador Morse de palanca, registrador de cinta a cuerda (tipo Morse de fin del siglo XIX) y cuatro pilas de vaso. El operador se sienta en +x"""
    z = Pz(q, 11); T = .75
    for i, x in enumerate((-.265, -.09, .09, .265)): z.caja((x, T - .0175, 0), (.172, .035, 1.4), 'vieja', bi=.004, torc=.0008)
    for x in (-.29, .29):
        for s in (-1, 1): z.viga((x, 0, s * .60), (x, T - .035, s * .60), .065, .065, 'vieja', bi=.006)
        z.caja((x, T - .09, 0), (.028, .105, 1.14), 'vieja')
    for s in (-1, 1): z.caja((0, T - .09, s * .60), (.52, .105, .028), 'vieja'); z.caja((0, .2, s * .60), (.52, .06, .03), 'vieja')
    z.caja((0, .2, 0), (.07, .03, 1.17), 'vieja'); m = z.n(12)
    # manipulador: base, palanca con perilla, puente con pivote, tornillo de tope y bornes
    z.en((.19, T, .40), gy(PI / 2 - .1)); z.caja((0, .011, 0), (.095, .022, .175), 'cajon', bi=.003); z.caja((0, .026, .0), (.03, .008, .15), 'laton', bi=.001)
    for s in (-1, 1): z.caja((s * .019, .042, .012), (.007, .038, .02), 'laton', bi=.0015)
    z.tubo([(-.03, .051, .012), (.03, .051, .012)], .0042, 'laton', 8); z.tubo([(0, .05, -.06), (0, .052, -.02), (0, .051, .012), (0, .049, .065), (0, .052, .083)], A([.006, .0045]) * np.ones((5, 1)), 'laton', 8); z.torno([(.006, 0), (.006, .012), (.016, .015), (.0185, .02), (.016, .026), (.004, .029), (0, .029)], 'negro', 16, c=(0, .051, .08)); z.torno([(.004, 0), (.004, .036), (.0085, .037), (.0085, .042), (0, .043)], 'laton', 10, c=(0, .026, -.055)); z.torno([(.006, 0), (.006, .016), (0, .017)], 'laton', 10, c=(0, .03, .05))
    for s in (-1, 1): z.torno([(.007, 0), (.007, .01), (.004, .011), (.004, .015), (.008, .016), (.008, .023), (0, .024)], 'laton', 10, c=(s * .033, .022, -.072))
    # registrador: base de madera, caja de relojería de bronce, carrete de cinta arriba, electroimán de dos bobinas, rodillos, llave de cuerda
    z.en((.02, T, -.02), gy(PI / 2)); z.caja((0, .03, 0), (.39, .026, .22), 'cajon', bi=.005); [z.caja((s * .16, .009, 0), (.04, .018, .2), 'cajon', bi=.002) for s in (-1, 1)]; B = .043
    for y in (-.045, .045): z.caja((-.05, B + .06, y), (.2, .1, .005), 'laton', bi=.001)
    z.caja((-.05, B + .057, 0), (.19, .09, .082), 'negro', bi=.001); z.caja((-.05, B + .113, 0), (.2, .004, .094), 'laton', bi=.001)
    for x, y in ((-.14, .02), (-.14, .1), (.04, .02), (.04, .1)) if z.fino else (): z.tubo([(x, B + y, .046), (x, B + y, .054)], .007, 'acero', 8)
    for x, y, r in ((-.095, .07, .011), (-.07, .062, .009), (.0, .07, .006)): z.tubo([(x, B + y, .048), (x, B + y, .078)], r, 'laton', 10)
    z.tubo([(-.1, B + .03, .048), (-.1, B + .03, .085)], .005, 'laton', 8); z.tubo(arco((-.1, B + .012, .088), .02, 0, 2 * PI, 13)[:-1], .0035, 'laton', 5, cerrado=True)   # llave de la cuerda
    z.torno([(.022, 0), (.024, .008), (.024, .02), (.008, .022), (.006, .04), (0, .041)], 'negro', 14, c=(-.02, B + .115, .03))   # tintero
    cr = A(.055, B + .245, 0); z.caja((.055, B + .16, -.012), (.014, .17, .008), 'laton', bi=.001)
    for s in (-.013, .013): z.tubo(arco(cr + A(0, 0, s), .098, 0, 2 * PI, z.n(28, 10) + 1)[:-1], A([.008, .002]) * np.ones((z.n(28, 10), 1)), 'laton', 4, cerrado=True, x0=(1, 0, 0), filo=60)
    for s in ((-.013, .013) if z.fino else (.013,)):
        for j in range(5): a = j * 2 * PI / 5 + .3; d = A(np.cos(a), np.sin(a), 0); z.viga(cr + d * .014 + A(0, 0, s), cr + d * .095 + A(0, 0, s), .011, .003, 'laton', bi=.0005)
    z.torno([(0, -.011), (.045, -.011), (.045, .011), (0, .011)], 'papel', 20, c=cr, g=gx(PI / 2)); z.tubo([cr - A(0, 0, .022), cr + A(0, 0, .024)], .008, 'laton', 8)
    c = np.array([(.1, B + .235), (.09, B + .15), (.05, B + .079), (0, B + .08), (-.07, B + .077), (-.1, B + .084), (-.135, B + .06), (-.17, B + .02), (-.205, B - .03), (-.225, B - .039), (-.28, B - .041), (-.33, B - .036)]); k = len(c); g = np.stack([np.c_[c, np.full(k, .058)], np.c_[c, np.full(k, .069)]]); g[:, 0, 2] -= .055; g[:, 1, 2] -= .03; l = np.linspace(.01, .2, k); z.tela(g, 'papel', l, [.02, .032], 'papel')   # la cinta baja del carrete, pasa por los rodillos y cae sobre la mesa
    for y in (-.022, .022): z.torno([(.02, 0), (.02, .006), (.017, .007), (.017, .06), (.02, .061), (.02, .067), (.006, .068), (.006, .074), (0, .074)], 'negro', 14, c=(.105, B, y))
    z.caja((.105, B + .082, 0), (.022, .008, .075), 'acero', bi=.001); z.caja((.075, B + .083, 0), (.05, .005, .01), 'laton', bi=.001); z.torno([(.011, 0), (.006, .006), (.006, .1), (.009, .103), (.009, .112), (0, .116)], 'laton', 10, c=(.15, B, 0)); z.tubo([(.15, B + .085, 0), (.118, B + .085, 0)], .003, 'laton', 6)
    for y in (-.06, .06): z.torno([(.008, 0), (.008, .012), (.004, .013), (.004, .018), (.009, .019), (.009, .027), (0, .028)], 'laton', 10, c=(.17, B, y))
    # pilas: cajón bajo y cuatro vasos con su borne
    z.en((-.03, T, -.50)); z.caja((0, .008, 0), (.25, .012, .25), 'cajon', bi=.002)
    for s in (-1, 1): z.caja((s * .125, .045, 0), (.012, .09, .262), 'cajon', bi=.002); z.caja((0, .045, s * .125), (.238, .09, .012), 'cajon', bi=.002)
    bo = []
    for x in (-.06, .06):
        for y in (-.06, .06): z.torno([(0, .014), (.05, .014), (.052, .02), (.052, .125), (.045, .136), (.045, .148), (.042, .15), (0, .15)], 'vidrio', 16, c=(x, 0, y)); z.torno([(.044, .149), (.044, .156), (0, .157)], 'negro', 14, c=(x, 0, y)); z.tubo([(x, .155, y), (x, .18, y)], .012, 'negro', 8); z.torno([(.006, 0), (.006, .012), (0, .013)], 'laton', 8, c=(x, .18, y)); z.tubo([(x + .03, .15, y), (x + .03, .185, y)], .0035, 'acero', 6); bo.append((x, y))
    w = lambda P: z.tubo(P, .0022, 'negro', 4, tapa=False) if z.fino else 0
    for (x, y), (X, Y) in zip(bo[:-1], bo[1:]): w([(x + .03, .184, y), ((x + X) / 2 + .02, .2, (y + Y) / 2), (X, .189, Y)])
    z.en(); w([(-.09, T + .189, -.56), (-.2, T + .12, -.52), (-.24, T + .004, -.42), (-.2, T + .003, -.25), (-.05, T + .03, -.19), (-.04, T + .06, -.19)]); w([(.06, T + .184, -.44), (.14, T + .14, -.38), (.17, T + .004, -.30), (.2, T + .003, -.1), (.16, T + .003, .2), (.07, T + .004, .47), (.10, T + .006, .46), (.122, T + .036, .44)]); w([(.08, T + .06, -.19), (.18, T + .004, -.16), (.1, T + .003, .1), (.06, T + .003, .3), (.09, T + .005, .35), (.115, T + .036, .375)]); return z
def i_tripode(q):
    z = Pz(q, 13); N = A(0, 1.43, 0); P = []
    for i in range(3): a = i * 2 * PI / 3 + .25; d = A(np.cos(a), 0, np.sin(a)); w = A(-d[2], 0, d[0]) * .022; p0 = d * .70; z.palo(p0, N - d * .09 * 0 + w + (N + w - p0) * .11, .026, .019, 'corteza' if i == 1 else 'palo', 9, .014, 7)
    for k in range(4 if z.fino else 1): z.tubo(arco((0, 1.40 + k * .017, 0), .05, 0, 2 * PI, z.n(15, 7), (1, 0, 0), (0, .18 * (-1) ** k, 1))[:-1], .009 if z.fino else .03, 'soga', 6, cerrado=True)
    y0 = .75; n = 13 if z.fino else 0   # cadena de eslabones y gancho
    z.tubo([(0, 1.40, 0), (0, 1.36, 0)], .007, 'hierro', 6)
    for k in range(n): y = 1.345 - k * .034; u = (1, 0, 0) if k % 2 else (0, 0, 1); z.tubo(arco((0, y, 0), 1, 0, 2 * PI, 9, np.array(u) * .0115, (0, .0225, 0))[:-1], .0037, 'hierro', 5, cerrado=True)
    if not n: z.tubo([(0, 1.37, 0), (0, .93, 0)], .008, 'hierro', 4)
    z.tubo(np.r_[[(0, .925, 0), (0, .90, 0)], arco((0, .878, 0), .018, PI / 2, -PI * .9, 9, (1, 0, 0))], .0045, 'hierro', 6)
    c = (0, .45, 0); z.torno([(0, 0), (.06, .003), (.115, .03), (.15, .085), (.155, .135), (.14, .185), (.131, .205), (.137, .222), (.152, .228), (.152, .234), (.134, .236)], 'hollin', 26, c=c); z.torno([(.145, .236), (.145, .241), (.1, .256), (.03, .264), (0, .265)], 'hollin', 26, c=c); z.torno([(.007, .262), (.007, .278), (.018, .282), (.018, .291), (0, .295)], 'hierro', 10, c=c)
    for s in (-1, 1): z.tubo(arco((s * .156, .45 + .212, 0), .016, 0, 2 * PI, 9, (1, 0, 0))[:-1], .005, 'hierro', 6, cerrado=True)
    z.tubo(np.r_[[(-.160, .655, 0)], arco((0, .67, 0), 1, PI * .97, PI * .03, 15, (.156, 0, 0), (0, .197, 0)), [(.160, .655, 0)]], .0052, 'hierro', 6)
    for i in range(3): a = i * 2 * PI / 3 + .8; z.palo((np.cos(a) * .09, .475, np.sin(a) * .09), (np.cos(a) * .13, .415, np.sin(a) * .13), .011, .008, 'hollin', 6, 0, 2)
    return z
def i_remos(q):
    """dos palas de canoa de una pieza apoyadas en un banco"""
    z = Pz(q, 17); z.caja((0, .425, -.0), (.15, .032, .95), 'vieja', bi=.005, torc=.0015); z.caja((.155, .425, 0), (.15, .032, .95), 'vieja', bi=.005, torc=.0015)
    for s in (-1, 1):
        z.caja((.077, .385, s * .36), (.27, .048, .06), 'vieja')
        for d in (-1, 1): z.viga((.077 + d * .15, 0, s * .41), (.077 + d * .095, .37, s * .36), .05, .045, 'vieja', bi=.005)
        z.viga((.077 - .125, .13, s * .397), (.077 + .125, .13, s * .397), .022, .045, 'vieja')
    for zc, l, x0 in ((-.17, 1.56, -.40), (.16, 1.47, -.36)):
        u = np.array([0, .03, .10, .2, .30, .36, .42, .5, .7, .9, .955, .975, .99, 1]) if z.fino else np.array([0, .1, .3, .4, .95, 1]); rx = np.interp(u, [0, .03, .1, .2, .3, .36, .42, .5, .9, .955, .975, 1], [.028, .052, .073, .076, .058, .03, .019, .0165, .0165, .02, .034, .03]); ry = np.interp(u, [0, .1, .3, .36, .42, .9, .955, 1], [.005, .007, .011, .016, .017, .0165, .018, .016]); a = A(x0, .005, zc); b = A(-.083, .441, zc * .8); d = unit(b - a); P = a + d * (u * l)[:, None] - np.outer(np.sin(u * PI) * .006, d); P += A(-.022, .012, 0); z.tubo(P, np.c_[rx, ry], 'tabla' if zc < 0 else 'palo', 12, x0=(0, 0, 1), filo=60)
    return z
def i_barril(q):
    """duelas, seis aros de hierro y tapa de tablas hundida, con tapón"""
    z = Pz(q, 19); H_ = .78; R = lambda y: .205 + .055 * np.sin(y / H_ * PI) ** 1.1; n = 20; y = np.linspace(0, H_, z.n(9, 5))
    for j in range(n):
        a0, a1 = (j + .015) / n * 2 * PI, (j + .985) / n * 2 * PI; k = z.r.uniform(-.0016, .0016); a = np.array([a0, a0 + .02, a1 - .02, a1]) if z.fino else np.array([a0 - .01, a1 + .01]); h = np.array([-.005, 0, 0, -.005]) if z.fino else np.zeros(2); rr = R(y)[:, None] + k + h[None]; G = np.stack([rr * np.cos(a), np.broadcast_to(y[:, None], rr.shape), rr * np.sin(a)], -1); w, hh, p = TX.M['tabla'][:3]; of, _ = z.azar('vieja', H_, .09); V = G.reshape(-1, 3); m, c = G.shape[:2]; F, U = [], []
        for i in range(m - 1):
            for e in range(c - 1): f = (i * c + e, (i + 1) * c + e, (i + 1) * c + e + 1, i * c + e + 1); q_ = [(y[i], a[e] * .22), (y[i + 1], a[e] * .22), (y[i + 1], a[e + 1] * .22), (y[i], a[e + 1] * .22)]; q_ = [(s + of[0], t - a[0] * .22 + of[1]) for s, t in q_]; F += [(f[0], f[1], f[2]), (f[0], f[2], f[3])]; U += [(q_[0], q_[1], q_[2]), (q_[0], q_[2], q_[3])]
        z.mete(V, F, U, 'vieja', 30)
    z.torno(np.c_[R(y) - .007, y], 'negro', 20)
    e = .0032 if z.fino else .008   # de lejos las duelas son más chatas: el aro sobresale un poco más y tiene sus mismas caras
    for y0, h in ((.012, .036), (.115, .03), (.235, .03), (.515, .03), (.635, .03), (.732, .036)): P = [(R(y0) - .002, y0), (R(y0) + e, y0 + .001), (R(y0 + h) + e, y0 + h - .001), (R(y0 + h) - .002, y0 + h)]; z.torno(P if z.fino else P[1:3], 'hierro', 24 if z.fino else 46)
    z.torno([(R(H_), H_), (R(H_) - .018, H_), (R(.74) - .02, H_ - .035)], 'vieja', 24)
    for i, x in enumerate((-.135, -.045, .045, .135)):   # tapa de cuatro tablas
        r = R(.74) - .018; x0, x1 = x - .0435, x + .0435; X = np.linspace(x0, x1, 4); t = np.sqrt(np.maximum(r * r - X ** 2, 0)); G = np.stack([np.c_[X, X * 0 + H_ - .034 + .002 * (i % 2), -t], np.c_[X, X * 0 + H_ - .034 + .002 * (i % 2), t]]); of, _ = z.azar('vieja', .4, .09); F, U = [], []
        for j in range(3): f = (j, 4 + j, 5 + j, j + 1); V = G.reshape(-1, 3); q_ = [(V[v][2] + .2 + of[0], V[v][0] - x0 + of[1]) for v in f]; F += [(f[0], f[1], f[2]), (f[0], f[2], f[3])]; U += [(q_[0], q_[1], q_[2]), (q_[0], q_[2], q_[3])]
        z.mete(V, F, U, 'vieja', 30)
    z.disco((0, H_ - .045, 0), R(.74) - .018, 'negro', 16); z.disco((0, .001, 0), R(0), 'negro', 16, gx(PI)); z.torno([(.022, 0), (.02, .012), (0, .013)], 'corte', 10, c=(.09, H_ - .034, .05)); return z
def lata(z, w, h, d, frente, otros):
    """caja de hojalata: bordes redondos, costura, aros de refuerzo estampados y fondo embutido"""
    r = .014; k = 3 if z.fino else 1; P = []
    for cx, cz, a in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
        for j in range(k + 1): t = (a + j / k) * PI / 2; P.append((cx * (w / 2 - r) + np.cos(t) * r, cz * (d / 2 - r) + np.sin(t) * r))
    P = np.array(P); n = len(P); Y = [(0, .0), (.0025, .0), (.0025, .007), (0, .009), (0, h * .5 - .006), (-.0022, h * .5), (0, h * .5 + .006), (0, h - .009), (.0025, h - .007), (.0025, h), (-.003, h), (-.004, h - .006)] if z.fino else [(0, 0), (0, h)]; V, F, U, T = [], [], [], []
    for o, y in Y: V += [(x * (1 + o * 2 / w), y, q * (1 + o * 2 / d)) for x, q in P]
    f0 = TX.M[frente][0] / TX.M[frente][2], TX.M[frente][1] / TX.M[frente][2]
    for i in range(len(Y) - 1):
        for j in range(n):
            j1 = (j + 1) % n; f = (i * n + j, (i + 1) * n + j, (i + 1) * n + j1, i * n + j1); X = np.array([V[v] for v in f]); m = X.mean(0); ladox = abs(m[0]) / w > abs(m[2]) / d; c = (-X[:, 2] * np.sign(m[0]) / d if ladox else X[:, 0] * np.sign(m[2]) / w) * .97 + .5; t = frente if not ladox else otros; g = TX.M[t]; g = g[0] / g[2], g[1] / g[2]; uv = np.c_[c * g[0], (1 - X[:, 1] / h * .97 - .015) * g[1]]; F += [(f[0], f[1], f[2]), (f[0], f[2], f[3])]; U += [uv[[0, 1, 2]], uv[[0, 2, 3]]]; T += [t, t]
    z.mete(V, F, U, np.array(T, object) if frente != otros else frente, 40); y = h - .006 if z.fino else h
    for s, yy in ((1, y), (-1, .004)): F = np.array([(0, j + 1, j)[::1 if s > 0 else -1] for j in range(1, n - 1)]); V2 = np.c_[P[:, 0] * .97, np.full(n, yy), P[:, 1] * .97]; z.mete(V2, F, V2[F][..., [0, 2]] * .9 + .14, otros, 40)
    return y
def i_bidon_a(q):
    """lata cuadrada de nafta o querosén de unos 20 litros (el envase común del combustible en cajones de dos)"""
    z = Pz(q, 23); y = lata(z, .238, .35, .238, 'lata', 'hojalata'); z.torno([(.024, 0), (.024, .006), (.021, .007), (.021, .012), (0, .013)], 'laton', 14, c=(.068, y, .068)); z.tubo([(-.06, y + .001, -.045), (-.062, y + .016, -.03), (-.062, y + .022, 0), (-.062, y + .016, .03), (-.06, y + .001, .045)], .0035, 'acero', 6, tapa=False)
    for s in (-1, 1): z.caja((-.06, y + .002, s * .047), (.018, .003, .022), 'hojalata', bi=.0005)
    return z
def i_bidon_b(q):
    """lata de dos galones con tapa a rosca de bronce y manija, como las de la Primera Guerra"""
    z = Pz(q, 29); y = lata(z, .165, .29, .25, 'verde', 'verde'); z.torno([(.03, 0), (.03, .008), (.024, .012), (.024, .03), (.027, .031), (.027, .041), (.01, .043), (.01, .047), (0, .047)], 'laton', 14, c=(0, y, .075)); z.tubo([(0, y, -.095), (0, y + .034, -.085), (0, y + .04, -.06), (0, y + .04, .0), (0, y + .036, .022), (0, y, .032)], A([.011, .003]) * np.ones((6, 1)), 'acero', 6, x0=(1, 0, 0)); z.caja((0, y + .004, -.03), (.012, .008, .15), 'acero', bi=.001); return z
def i_red(q):
    """caballete de palos con la red colgada a secar. Material aparte, con transparencia"""
    z = Pz(q, 31); E = 512.; cel = 32 / E; Lz = 1.02; Y = 1.42
    def rr(fn, *a, **k):   # palo, soga y corcho toman su franja de la plancha de la red
        m = len(z.L); fn(*a, **k)
        for i in range(m, len(z.L)):
            V, F, U, N, T = z.L[i]; b = {'palo': (384, 80), 'corte': (384, 80), 'soga': (464, 24), 'laton': (488, 24)}[T[0]]; U = np.stack([U[..., 0] if T[0] != 'corte' else U[..., 0] * .1 + .3, (b[0] + 2 + np.clip(U[..., 1], 0, 1) * (b[1] - 4)) / E], -1); z.L[i] = (V, F, U, N, np.array(['red'] * len(F), object))
    for s in (-1, 1):
        for d in (-1, 1): rr(z.palo, (d * .40, 0, s * (Lz - .02) + d * .02), (-d * .07, Y + .15, s * (Lz - .05) + d * .02), .029, .023, 'palo', 9, .012, 6)
        for k in range(3 if z.fino else 0): rr(z.tubo, arco((0, Y - .035 + k * .02, s * (Lz - .045)), .055, 0, 2 * PI, 13, (1, 0, 0), (0, .2 * (-1) ** k, .9))[:-1], .008, 'soga', 5, cerrado=True)
    rr(z.palo, (0, Y + .03, -1.15), (0, Y + .03, 1.15), .027, .023, 'palo', 9, .01, 7); m, n = (23, 41) if z.fino else (9, 15); u = np.linspace(-1, 1, n)[None]; v = np.linspace(0, 1, m)[:, None]
    for c, (sg, largo, amp, fa) in enumerate(((1, 1.02, .05, 0), (-1, .70, .045, 1.3))):   # dos caídas: la red pasa por encima del travesaño
        pl = np.cos(u * 4 * PI + fa); y = Y + .058 - v * (largo + .10 * pl * 0 + .09 * np.cos(u * 2.5 * PI + fa)) - .0; x = sg * (.03 + .16 * v ** 1.3 + amp * pl * v ** .5 + .03 * np.sin(u * 11 + v * 4)); zz = u * (.90 - .05 * v) + .02 * np.sin(v * 9 + u * 3); G = np.stack(np.broadcast_arrays(x, y, zz), -1); x0 = G[0] * 1.; G[0] = np.c_[np.zeros(n), np.full(n, Y + .062), x0[:, 2]]; ca = 48 if z.fino else 42; cu = ca / (n - 1); cv = (26 if sg > 0 else 18) / (m - 1); F, U = [], []
        for i in range(m - 1):
            for j in range(n - 1):
                a, b = (j * cu) % 12, (i * cv) % 10; a, b = min(a, 16 - cu), min(b, 12 - cv); f = (i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1); q_ = [(a, b), (a, b + cv), (a + cu, b + cv), (a + cu, b)]; T = [(0, 1, 2), (0, 2, 3)]; T = T if sg > 0 else [t[::-1] for t in T]; F += [[f[x] for x in t] for t in T]; U += [[q_[x] for x in t] for t in T]
        z.mete(G.reshape(-1, 3), F, np.array(U) * cel, 'red', 80); rr(z.tubo, G[-1], .008, 'soga', 5, tapa=False)
        for j in range(1, n - 1, 3 if z.fino else 4): p = G[-1, j]; d = unit(G[-1, j + 1] - G[-1, j - 1]); rr(z.tubo, [p - d * .03, p - d * .022, p + d * .022, p + d * .03], [.012, .024, .024, .012], 'laton', 7)
        for j in range(0, n, 4): rr(z.tubo, arco((0, Y + .03, G[0, j, 2]), .034, 0, 2 * PI, 9, (1, 0, 0), (0, 1, .1))[:-1], .005, 'soga', 4, cerrado=True) if c == 0 and z.fino else 0
    return z
# ———————————————————————————————————————————————————————— ZAPADORES
def z_escalera(q):
    """escalera corta de trinchera: dos largueros de listón y siete peldaños clavados en rebaje"""
    z = Pz(q, 37); H_ = 2.; 
    for s in (-1, 1): z.caja((0, H_ / 2, s * .225), (.085, H_, .045), 'tabla', bi=.005, torc=.0015)
    for k in range(7):
        y = .17 + k * .28; w = z.r.normal() * .006; z.caja((.036, y, 0), (.032, .07, .52), 'vieja' if k % 3 == 1 else 'tabla', gx(w), .004, .001)
        if z.fino: [z.tubo([(.05, y + d + w * s * 30 * .2, s * .225), (.0545, y + d + w * s * 6, s * .225)], .005, 'hierro', 6) for s in (-1, 1) for d in (-.016, .016)]
    return z
def z_periscopio(q):
    """caja de chapa con dos espejos a 45°: el de arriba mira al frente (+x), el de abajo hacia atrás, al observador (-x)"""
    z = Pz(q, 41); H_, w, e = .95, .125, .0035; a = .135; h = w / 2
    for s in (-1, 1): z.caja((0, H_ / 2, s * (h - e / 2)), (w, H_, e), 'verde', bi=.001)
    z.caja((h - e / 2, (H_ - a - .012) / 2, 0), (e, H_ - a - .012, w - 2 * e), 'verde', bi=.001); z.caja((-h + e / 2, (H_ + a + .012) / 2, 0), (e, H_ - a - .012, w - 2 * e), 'verde', bi=.001); z.caja((0, H_ - e / 2, 0), (w + .006, e, w + .006), 'verde', bi=.001); z.caja((0, e / 2, 0), (w + .006, e, w + .006), 'verde', bi=.001)
    for x, y in ((h, H_ - a / 2 - .004), (-h, a / 2 + .004)):   # marco de las dos bocas
        for s in (-1, 1): z.caja((x, y, s * (h - .006)), (.006, a, .012), 'verde2', bi=.001); z.caja((x, y + s * (a / 2), 0), (.006, .012, w), 'verde2', bi=.001)
    for y, sg in ((H_ - .066, 1), (.066, -1)):   # espejo inclinado, con su respaldo de chapa. Dorso oscuro
        n = A(sg * 1., -1. * sg, 0) / 2 ** .5; u = A(1., 1., 0) / 2 ** .5; k = (w - 2 * e) / 2; c = A(0, y, 0); L = .0805; P = [c - u * L - A(0, 0, k), c + u * L - A(0, 0, k), c + u * L + A(0, 0, k), c - u * L + A(0, 0, k)]; W, Hh, p = TX.M['espejo'][:3]; W, Hh = W / p, Hh / p; uv = A([0, Hh], [0, 0], [W, 0], [W, Hh]); F = np.array([(0, 1, 2), (0, 2, 3)]); F = F if np.cross(P[1] - P[0], P[2] - P[0]) @ n > 0 else F[:, ::-1]; z.mete(P, F, uv[F], 'espejo'); z.mete(np.array(P) - n * .003, F[:, ::-1], uv[F] * .3, 'negro')
    for s in (-1, 1): z.tubo([(0, .40, s * h), (0, .405, s * (h + .035)), (0, .42, s * (h + .045)), (0, .50, s * (h + .045)), (0, .515, s * (h + .035)), (0, .52, s * h)], .006, 'hierro', 7); [z.caja((0, y, s * (h + .0015)), (.03, .035, .003), 'hierro', bi=.0005) for y in (.398, .522)]
    z.caja((0, .475, 0), (w + .005, .018, w + .005), 'verde2', bi=.001); z.caja((-h - .004, .60, 0), (.005, .32, .022), 'hierro', bi=.001); z.caja((-h - .009, .46, 0), (.008, .03, .034), 'hierro', bi=.001)   # fleje con púa para clavarlo en el parapeto
    if z.fino:
        for s in (-1, 1):
            for y in np.linspace(.05, .9, 8): z.torno([(.004, 0), (.003, .002), (0, .0025)], 'acero', 6, c=(h - .012, y, s * h), g=gx(s * PI / 2))
    return z
def z_carretel(q):
    """rollo de alambre de púas con cruz de listones en cada cara (como salía de fábrica), montado en un eje sobre un caballete para tenderlo. El eje corre en x"""
    z = Pz(q, 43); C = A(0, .49, 0); R = .325; B = .165; g = gz(PI / 2); z.en(C, g); z.torno([(.07, -B), (R - .04, -B), (R - .012, -B + .03), (R - .006, 0), (R - .012, B - .03), (R - .04, B), (.07, B)], 'alambre', 30, filo=50); z.en(C)
    v = 11 if z.fino else 0; s_ = z.n(26)   # las vueltas de afuera, en relieve y con sus púas
    for k in range(v):
        x = -B + .018 + k * (2 * B - .036) / (v - 1); f = z.r.uniform(0, 6, 3); a = np.linspace(0, 2 * PI, s_ + 1)[:-1]; r = R + .003 + .006 * np.sin(a * 2 + f[0]) + (-.012 if k in (0, v - 1) else 0); z.tubo(np.stack([x + .008 * np.sin(a * 3 + f[1]), np.cos(a) * r, np.sin(a) * r], 1), .0032, 'hierro', 4, cerrado=True)
        for j in range(15): t = (j + z.r.uniform(.1, .9)) / 15 * 2 * PI; p = A(x, np.cos(t) * (R + .003), np.sin(t) * (R + .003)); o = unit(p * A(0, 1, 1)); d = np.cross(o, [1, 0, 0]); w = z.r.uniform(-.5, .5); [z.tubo([p - o * .002, p + (o * 1. + d * (e + w * .4) + A(w, 0, 0)) * .019], [.0022, .0004], 'acero', 3, tapa=False) for e in (-.9, .9)]; z.tubo([p - d * .006, p + d * .006], .006, 'hierro', 4)
    for s in (-1, 1):
        for k, a in enumerate((.35, .35 + PI / 2)): z.caja(C * 0 + A(s * (B + .012 + k * .022), 0, 0), (.021, .69, .085), 'tabla', gx(a), .004, .001)
        z.torno([(.045, -.003), (.045, .003), (.02, .003)], 'hierro', 12, c=(s * (B + .048), 0, 0), g=gz(-s * PI / 2))
    z.en(); z.tubo([(-.34, .49, 0), (.34, .49, 0)], .016, 'hierro', 10); [z.tubo([(.33, .49, 0), (.35, .49, 0)], .024, 'hierro', 8), z.tubo([(.345, .49, 0), (.35, .44, .06), (.35, .385, .125)], .009, 'hierro', 7), z.tubo([(.335, .385, .125), (.43, .385, .125)], .014, 'palo', 9)]
    for s in (-1, 1):
        x = s * .275
        for d in (-1, 1): z.viga((x + s * .012 * d, 0, d * .36), (x + s * .012 * d, .545, -d * .03), .024, .075, 'vieja', bi=.005)
        z.caja((x, .11, 0), (.028, .06, .62), 'vieja'); [z.tubo([(x - .032, y, zz), (x + .032, y, zz)], .008, 'hierro', 6) for y, zz in ((.49, .03), (.11, .29), (.11, -.29))] if z.fino else 0
    for d in (-1, 1): z.caja((0, .15, d * .262), (.60, .06, .028), 'vieja')
    return z
def z_pasarela(q):
    """enrejado de trinchera: dos largueros y travesaños angostos con luz entre uno y otro"""
    z = Pz(q, 47); L = 2.2
    for s in (-1, 1): z.caja((s * .215, .045, 0), (.05, .09, L), 'vieja', bi=.005, torc=.0015)
    n = 16
    for k in range(n):
        y = -L / 2 + .06 + k * (L - .12) / (n - 1); z.caja((z.r.normal() * .008, .103 + z.r.uniform(-.0015, .0015), y), (.60 + z.r.uniform(-.015, .015), .025, .082 + z.r.uniform(-.008, .006)), 'tabla' if z.r.uniform() > .3 else 'vieja', gy(z.r.normal() * .016), .004, .0012)
        if z.fino: [z.tubo([(s * .215, .114, y + d), (s * .215, .1175, y + d)], .0048, 'hierro', 5) for s in (-1, 1) for d in (-.02, .02)]
    return z
# ———————————————————————————————————————————————————————— RANCHO
def rueda(z, x, R=.50, n=12, s=1):
    """rueda de madera de doce rayos con llanta de hierro; eje en x"""
    c = A(x, R, 0); g = gz(PI / 2); z.en(c, g); k = 32; z.torno([(R - .062, -.026), (R - .008, -.028), (R - .008, .028), (R - .062, .026), (R - .062, -.026)], 'vieja', k, filo=35); z.torno([(R - .008, -.03), (R, -.029), (R, .029), (R - .008, .03)], 'hierro', k, filo=35); z.torno([(0, -.10), (.05, -.10), (.062, -.085), (.082, -.03), (.082, .03), (.062, .085), (.05, .11), (0, .11)][::1], 'vieja', 14, filo=40)
    for y, r in ((-.082, .068), (.082, .068), (.036, .085), (-.036, .085)): z.torno([(r - .006, -.009), (r, -.009), (r, .009), (r - .006, .009)], 'hierro', 14, c=(0, y, 0)) if z.fino else 0
    z.torno([(.036, .1), (.036, .145), (.028, .15), (0, .15)][::1], 'hierro', 12, g=gx(0 if s < 0 else PI))
    for j in range(n): a = (j + .5) / n * 2 * PI; d = A(np.cos(a), 0, np.sin(a)); z.tubo(np.outer([.07, .12, .3, R - .05], d), A([.021, .016], [.019, .015], [.0155, .014], [.018, .0155])[:], 'vieja', 8 if z.fino else 4, tapa=False, x0=(0, 1, 0))
    z.en()
def y_cocina(q):
    """cocina rodante de un eje: marmita grande con doble tapa, marmita chica para café, hogar con puerta y cenicero, chimenea rebatible, lanza con argolla y pata"""
    z = Pz(q, 53); y0 = .62; R = .5
    for s in (-1, 1): rueda(z, s * .66, R, 12, -s)
    z.tubo([(-.60, R, 0), (.60, R, 0)], .028, 'hierro', 8)
    for s in (-1, 1):   # bastidor: largueros, elásticos y lanza que se cierra en la argolla
        z.caja((s * .40, y0, -.27), (.055, .085, 1.62), 'verde2', bi=.005); z.viga((s * .40, y0, .50), (s * .05, .60, 1.66), .055, .08, 'verde2', bi=.005); u = np.linspace(-1, 1, 7)
        for k in range(3 if z.fino else 1): l = .36 - k * .08; z.tubo(np.stack([np.full(7, s * .46), .575 - .075 * (1 - u ** 2) - k * .011, u * l], 1), A([.026, .005]) * np.ones((7, 1)), 'hierro', 4, x0=(1, 0, 0), filo=30)
        [z.caja((s * .445, .585, d * .36), (.07, .06, .035), 'hierro', bi=.003) for d in (-1, 1)]
    for zz in (-1.02, -.52, .50): z.caja((0, y0, zz), (.82, .07, .05), 'verde2', bi=.004)
    z.caja((0, .60, 1.72), (.15, .10, .22), 'hierro', bi=.006); z.tubo(arco((0, .60, 1.90), .05, 0, 2 * PI, 15, (1, 0, 0), (0, 0, 1))[:-1], .014, 'hierro', 8, cerrado=True); z.viga((0, .6, 1.0), (0, .60, 1.64), .05, .05, 'verde2'); z.caja((0, .605, 1.02), (.50, .06, .05), 'verde2'); z.tubo([(.0, .56, 1.45), (0, .03, 1.53)], .02, 'hierro', 8); z.caja((0, .015, 1.53), (.16, .03, .12), 'hierro', bi=.004)   # pata de apoyo
    # cuerpo: cajón de chapa remachado, con el hogar del lado de la lanza y el cenicero abajo
    z.caja((0, .88, -.02), (.72, .50, .76), 'verde', bi=.014); z.caja((0, 1.135, -.02), (.76, .028, .80), 'verde2', bi=.004); z.caja((0, .625, -.02), (.66, .11, .62), 'hollin', bi=.006)
    for s in (-1, 1):
        for y in (.67, 1.09): z.caja((s * .363, y, -.02), (.008, .04, .74), 'verde2', bi=.002)
    F_ = .36; z.caja((0, .87, F_ + .008), (.36, .29, .016), 'hierro', bi=.003); z.caja((-.01, .87, F_ + .022), (.29, .215, .018), 'hollin', bi=.005); [z.tubo([(-.165, y - .03, F_ + .024), (-.165, y + .03, F_ + .024)], .011, 'hierro', 8) for y in (.80, .94)]; [z.caja((-.09, y, F_ + .034), (.16, .024, .007), 'hierro', bi=.001) for y in (.80, .94)]; z.tubo([(.105, .87, F_ + .03), (.105, .87, F_ + .062), (.175, .875, F_ + .066)], .008, 'acero', 7); z.caja((0, .665, F_ - .035), (.42, .085, .02), 'hollin', bi=.004); z.tubo([(-.06, .665, F_ - .025), (-.05, .665, F_ + .01), (.05, .665, F_ + .01), (.06, .665, F_ - .025)], .006, 'acero', 6)
    if z.fino:
        for s in (-1, 1):
            for k in range(8): [z.torno([(.008, 0), (.006, .004), (0, .005)], 'verde2', 6, c=(s * .367, y, -.34 + k * .091), g=gz(-s * PI / 2)) for y in (.67, 1.09)]
        for k in range(4): z.caja((-.06 + k * .04, .815, F_ + .033), (.018, .05, .004), 'negro', bi=0)
    c = (0, 0, .03); z.torno([(.325, 1.14), (.325, 1.34), (.345, 1.345), (.345, 1.375), (.33, 1.38)], 'verde', 30, c=c, filo=35); z.torno([(.352, 1.376), (.355, 1.392), (.33, 1.41), (.22, 1.445), (.1, 1.46), (0, 1.462)], 'zinc', 30, c=c, filo=35); z.torno([(.11, 1.452), (.11, 1.474), (.1, 1.48), (0, 1.486)], 'verde2', 18, c=c); z.tubo(np.r_[[(-.055, 1.475, .03)], arco((0, 1.50, .03), .045, PI * .95, .05 * PI, 7, (1.2, 0, 0), (0, .8, 0)), [(.055, 1.475, .03)]], .0075, 'hierro', 7)
    for k in range(6): a = k * PI / 3 + .3; d = A(np.cos(a), 0, np.sin(a)); p = A(*c) + d * .352; z.tubo([p + A(0, 1.315, 0) + d * .012, p + A(0, 1.415, 0) + d * .012], .007, 'acero', 6); z.caja(p + A(0, 1.318, 0), (.03, .03, .03), 'hierro', gy(-a), .003); z.caja(p + A(0, 1.402, 0) - d * .01, (.055, .009, .022), 'hierro', gy(-a), .002); z.tubo([p + A(0, 1.418, 0) + d * .012 - np.cross(d, [0, 1, 0]) * .025, p + A(0, 1.418, 0) + d * .012 + np.cross(d, [0, 1, 0]) * .025], .005, 'acero', 5)
    z.tubo([(.335, .735, .12), (.43, .735, .12)], .018, 'laton', 9); z.torno([(.012, -.03), (.016, -.02), (.016, .012), (.007, .015), (.007, .034), (0, .036)], 'laton', 10, c=(.42, .735, .12)); z.tubo([(.42, .773, .085), (.42, .773, .155)], .006, 'laton', 6); z.tubo([(.43, .735, .12), (.455, .73, .12), (.462, .70, .12)], .013, 'laton', 8)   # canilla de la marmita
    # atrás: marmita de café, cajón de víveres, chimenea
    z.caja((0, .76, -.72), (.70, .24, .52), 'verde', bi=.008); z.caja((0, .888, -.72), (.73, .018, .55), 'verde2', bi=.004); [z.caja((s * .2, .80, -.985), (.05, .07, .012), 'hierro', bi=.002) for s in (-1, 1)]; c = (.17, 0, -.70); z.torno([(.15, .897), (.15, 1.085), (.16, 1.09), (.16, 1.105), (.14, 1.118), (.05, 1.135), (0, 1.137)], 'zinc', 22, c=c); z.torno([(.006, 1.13), (.006, 1.15), (.018, 1.153), (.018, 1.165), (0, 1.17)], 'negro', 10, c=c)
    X, Z = -.20, -.56; z.torno([(.085, .897), (.085, 1.05), (.095, 1.055), (.095, 1.085), (.078, 1.09), (.078, 1.62), (.086, 1.625), (.086, 1.655), (.078, 1.66), (.078, 1.98), (.07, 1.985)], 'hollin', 18, c=(X, 0, Z)); z.caja((X, 1.07, Z - .1), (.05, .05, .03), 'hierro', bi=.003); z.tubo([(X - .05, 1.07, Z - .11), (X + .05, 1.07, Z - .11)], .009, 'acero', 7); [z.tubo([(X + np.cos(a) * .074, 1.96, Z + np.sin(a) * .074), (X + np.cos(a) * .074, 2.06, Z + np.sin(a) * .074)], .004, 'hierro', 5) for a in (.4, 2.5, 4.6)]; z.torno([(.02, 2.045), (.135, 2.045), (.135, 2.05), (.05, 2.095), (0, 2.10)], 'hollin', 18, c=(X, 0, Z)); z.tubo([(X, 1.66, Z + .075), (-.02, 1.15, -.37)], .006, 'hierro', 5)
    for s in (-1, 1): z.caja((s * .66, 1.06, 0), (.15, .012, .5), 'verde2', bi=.003); [z.tubo([(s * .37, .98, d), (s * .6, 1.05, d)], .008, 'hierro', 5) for d in (-.2, .2)]
    z.palo((-.49, .725, -.75), (-.49, .735, .62), .016, .013, 'palo', 7, .002, 3); z.caja((-.49, .735, .69), (.05, .012, .16), 'acero', bi=.002); return z   # atizador colgado
def tijera(z, y, w, h, t, x=.09, e=.045):
    """patas en cruz con travesaño"""
    for d in (-1, 1): z.viga((-d * w, 0, y + d * e / 2), (d * w * .78, h, y + d * e / 2), e, x, t, bi=.005)
    z.tubo([(0, h * .55, y - e - .012), (0, h * .55, y + e + .012)], .011, 'hierro', 7)
def y_mesa(q):
    z = Pz(q, 59); H_ = .77
    for k in range(4): z.caja((-.2775 + k * .185, H_ - .019, z.r.normal() * .004), (.181, .038, 2.2), 'tabla', bi=.005, torc=.0015)
    for s in (-1, 1): tijera(z, s * .80, .33, H_ - .075, 'vieja'); z.caja((0, H_ - .058, s * .80), (.66, .04, .10), 'vieja')
    z.caja((0, .36, 0), (.035, .09, 1.58), 'vieja'); [z.viga((0, .37, s * .30), (0, H_ - .05, s * .68), .05, .05, 'vieja') for s in (-1, 1)]; [z.tubo([(-.2775 + k * .185 + d, H_ - .001, s * .8), (-.2775 + k * .185 + d, H_ + .0012, s * .8)], .006, 'hierro', 6) for s in (-1, 1) for k in range(4) for d in (-.045, .045)] if z.fino else 0; return z
def banco(q, sem, L, H_):
    z = Pz(q, sem); [z.caja((s * .078, H_ - .018, z.r.normal() * .005), (.152, .036, L), 'tabla', bi=.005, torc=.0018) for s in (-1, 1)]
    for s in (-1, 1): tijera(z, s * (L / 2 - .24), .155, H_ - .07, 'vieja', .07, .038); z.caja((0, H_ - .054, s * (L / 2 - .24)), (.28, .036, .085), 'vieja')
    z.caja((0, H_ * .48, 0), (.03, .07, L - .5), 'vieja'); [z.tubo([(x, H_ - .001, s * (L / 2 - .24)), (x, H_ + .0012, s * (L / 2 - .24))], .0055, 'hierro', 6) for s in (-1, 1) for x in (-.11, -.045, .045, .11)] if z.fino else 0; return z
def y_banco_a(q): return banco(q, 61, 1.97, .49)
def y_banco_b(q): return banco(q, 67, 1.95, .48)
def y_tanque(q):
    """tambor de agua de chapa derecho sobre caballete de tirantes, con canilla de bronce hacia +z, tapa con bisagra y nivel de caña"""
    z = Pz(q, 71); h = .68; R = .29; a = .30
    for x in (-1, 1):
        for d in (-1, 1): z.viga((x * (a + .035), 0, d * (a + .035)), (x * (a - .03), h - .035, d * (a - .03)), .075, .075, 'vieja', bi=.007)
    for s in (-1, 1): z.caja((s * (a - .005), h - .09, 0), (.032, .10, .64), 'vieja'); z.caja((0, h - .09, s * (a - .005)), (.60, .10, .032), 'vieja'); z.caja((s * (a + .02), .2, 0), (.03, .075, .66), 'vieja'); z.caja((0, .2, s * (a + .02)), (.62, .075, .03), 'vieja'); z.viga((s * (a + .012), .24, -.27), (s * (a + .012), h - .1, .25), .028, .06, 'vieja')
    for k in range(5): z.caja((-.27 + k * .135, h - .0175, 0), (.131, .035, .68), 'tabla', torc=.001)
    P = [(0, 0), (R - .004, 0), (R, .004), (R, .02), (R - .006, .024)]
    for y in (.25, .50): P += [(R - .006, y - .016), (R + .005, y - .006), (R + .005, y + .006), (R - .006, y + .016)]
    P += [(R - .006, .735), (R, .74), (R + .003, .755), (R, .765), (R - .012, .765), (R - .014, .752)]; z.torno(P, 'verde', 32, c=(0, h, 0), filo=35); z.torno([(R - .012, .752), (.06, .768), (0, .77)], 'verde2', 32, c=(0, h, 0)); z.torno([(.10, .76), (.10, .785), (.092, .79), (.02, .797), (0, .797)], 'verde2', 20, c=(.0, h, .03)); z.tubo([(-.045, h + .795, .03), (-.04, h + .822, .03), (.04, h + .822, .03), (.045, h + .795, .03)], .006, 'hierro', 7); z.caja((0, h + .778, -.085), (.07, .012, .04), 'hierro', bi=.002)
    for s in (-1, 1): z.tubo([(s * (R - .004), h + .62, -.055), (s * (R + .035), h + .63, -.055), (s * (R + .035), h + .63, .055), (s * (R - .004), h + .62, .055)], .0075, 'hierro', 7); [z.caja((s * (R - .002), h + .62, d), (.008, .05, .03), 'hierro', bi=.002) for d in (-.055, .055)]
    y = h + .075; z.tubo([(0, y, R - .01), (0, y, R + .07)], .013, 'laton', 10); z.tubo([(0, y, R + .002), (0, y, R + .012)], .026, 'laton', 6); z.torno([(.015, -.02), (.019, -.012), (.019, .016), (.009, .02), (.009, .04), (0, .041)], 'laton', 12, c=(0, y, R + .065)); z.tubo([(-.034, y + .044, R + .065), (.034, y + .044, R + .065)], A([.006, .004]) * np.ones((2, 1)), 'laton', 7); z.tubo([(0, y, R + .07), (0, y - .002, R + .10), (0, y - .016, R + .118), (0, y - .045, R + .12)], .0115, 'laton', 10)
    return z
def y_parrilla(q):
    """parrilla de hierro: marco de ángulo, barras paralelas de sección redonda, dos travesaños, cuatro patas y brasas debajo"""
    z = Pz(q, 73); L, W, h = 1.0, .72, .42
    for s in (-1, 1): z.caja((s * (W / 2 - .003), h, 0), (.006, .04, L), 'hierro', bi=.001); z.caja((s * (W / 2 - .018), h - .017, 0), (.036, .006, L), 'hierro', bi=.001); z.caja((0, h, s * (L / 2 - .003)), (W, .04, .006), 'hierro', bi=.001); z.caja((0, h - .017, s * (L / 2 - .018)), (W, .006, .036), 'hierro', bi=.001)
    for d in (-.24, .24): z.caja((0, h - .012, d), (W - .012, .010, .028), 'hierro', bi=.001)
    n = 23 if z.fino else 12
    for k in range(n): x = -W / 2 + .032 + k * (W - .064) / (n - 1); z.tubo([(x, h - .001, -L / 2 + .006), (x + z.r.normal() * .0015, h - .003, 0), (x, h - .001, L / 2 - .006)], .006, 'hollin' if k % 4 else 'hierro', 7, tapa=False)
    for x in (-1, 1):
        for d in (-1, 1): z.caja((x * (W / 2 + .004), h / 2 + .008, d * (L / 2 - .024)), (.006, h + .012, .042), 'hierro', bi=.001); z.caja((x * (W / 2 - .014), h / 2 + .008, d * (L / 2 + .004)), (.042, h + .012, .006), 'hierro', bi=.001); z.caja((x * (W / 2 - .012), .004, d * (L / 2 - .012)), (.08, .008, .08), 'hierro', bi=.002)
    for s in (-1, 1): z.tubo([(-.1, h + .005, s * (L / 2 + .002)), (-.1, h + .01, s * (L / 2 + .05)), (.1, h + .01, s * (L / 2 + .05)), (.1, h + .005, s * (L / 2 + .002))], .007, 'hierro', 7)
    m = z.n(20, 8); a = np.arange(m) / m * 2 * PI; z.torno([(.40, .0), (.34, .018), (.2, .04), (0, .05)], 'ceniza', 20, filo=80)   # cama de ceniza y carbones sueltos
    for k in range(46 if z.fino else 10):
        r = .30 * z.r.uniform() ** .6; t = z.r.uniform(0, 6.3); e = z.r.uniform(.022, .042) * (1 if z.fino else 1.9); d = unit(z.r.normal(size=3) * A(1, .35, 1)); c = A(np.cos(t) * r * 1., .045 + .055 * (1 - r / .32) + z.r.uniform(0, .018), np.sin(t) * r * 1.15); g_ = hacia(d); u = np.array([-1, -.55, .5, 1]); z.tubo(c + np.outer(u * e * 1.35, d), np.array([.5, .95, 1, .55]) * e * .62, 'brasas', 6, filo=25)
    return z
def y_vajilla(q):
    """cajón de víveres con tres platos playos apilados, jarro enlozado, cucharón y tenedor de lata"""
    z = Pz(q, 79); X, Y, Z = .40, .32, .60
    for s in (-1, 1):
        for k in range(3): z.caja((s * (X / 2 - .008), .055 + k * .105, 0), (.016, .099, Z), 'cajon', bi=.003, torc=.0008); z.caja((0, .055 + k * .105, s * (Z / 2 - .008)), (X - .034, .099, .016), 'cajon', bi=.003, torc=.0008)
        for d in (-1, 1): z.caja((s * (X / 2 + .008), Y / 2, d * (Z / 2 - .035)), (.016, Y - .004, .062), 'cajon', bi=.003); [z.tubo([(s * (X / 2 + .0155), y, d * (Z / 2 - .035)), (s * (X / 2 + .0175), y, d * (Z / 2 - .035))], .0045, 'hierro', 5) for y in (.055, .16, .265)] if z.fino else 0
        z.tubo([(-.055, .2, s * (Z / 2 + .002)), (-.05, .17, s * (Z / 2 + .018)), (0, .158, s * (Z / 2 + .022)), (.05, .17, s * (Z / 2 + .018)), (.055, .2, s * (Z / 2 + .002))], .008, 'soga', 6)
    for k in range(4): z.caja((-.1485 + k * .099, Y + .0075, 0), (.096, .015, Z + .004), 'cajon', bi=.003, torc=.0008)
    T = Y + .015
    for k, r in enumerate((.118, .116, .117)): c = (-.045 + k * .003, T + k * .0075, -.12 + k * .004); z.torno([(0, .002), (.074, .002), (.088, .008), (r, .026), (r + .002, .029), (r - .002, .030), (.087, .0115), (.072, .0055), (0, .005)], 'esmalte', 28, c=c, filo=50)
    c = (.075, T, .155); z.torno([(0, .001), (.041, .001), (.043, .005), (.043, .088), (.0455, .092), (.043, .094), (.0405, .09), (.0405, .006), (0, .005)], 'esmalte', 22, c=c, filo=45); z.tubo(A(*c) + A([.0, .078, .042], [.0, .078, .066], [.0, .060, .078], [.0, .036, .070], [.0, .022, .042]), A([.007, .0025]) * np.ones((5, 1)), 'esmalte', 6, x0=(1, 0, 0), tapa=False)
    for (x, zz, g), cuch in (((-.10, .13, .5), 1), ((-.045, .17, .32), 0)):
        z.en((x, T + .004, zz), gy(g)); z.tubo([(0, .010, -.035), (0, .0065, -.03), (0, .001, .02), (0, .003, .07), (0, .002, .09)], A([.0025, .0015], [.0035, .0015], [.004, .0015], [.008, .0012], [.005, .001]), 'acero', 6, x0=(1, 0, 0))
        if cuch: u = np.linspace(0, 1, 7); z.tubo(np.stack([u * 0, .008 - .006 * np.sin(u * PI), -.035 - u * .062], 1), np.c_[.0205 * np.sin(np.clip(u * .93 + .05, 0, 1) * PI) ** .7 + .001, .002 + 0 * u], 'acero', 8, x0=(1, 0, 0))
        else: z.caja((0, .009, -.047), (.022, .002, .024), 'acero', bi=.0005); [z.tubo([(d, .009, -.057), (d * .95, .006, -.08), (d * .9, .009, -.098)], .0012, 'acero', 4) for d in (-.0095, -.0032, .0032, .0095)]
    z.en(); return z
HECHAS = {f.__name__: f for f in (i_canoa, i_carpa, i_hospital, i_telegrafo, i_tripode, i_remos, i_barril, i_bidon_a, i_bidon_b, i_red, z_escalera, z_periscopio, z_carretel, z_pasarela, y_cocina, y_mesa, y_banco_a, y_banco_b, y_tanque, y_parrilla, y_vajilla)}
