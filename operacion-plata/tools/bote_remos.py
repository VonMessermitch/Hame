#!/usr/bin/env python3
"""Bote de remos de servicio del puesto de Prefectura (tipo 1939), modelado y pintado entero por este programa: ningún modelo, foto ni plano ajeno.
   Marco: metros, x costado, z hacia proa, y=0 en la línea de flotación, z=0 en el centro del largo. Eslora 5,20, manga 1,56, calado 0,18.
   python3 tools/bote_remos.py [malla]     Sale a assets/bote38/: m_bote38, m_bote38_3, m_remo38, m_timon38, m_bichero38, m_achic38 y t350 color, t351 relieve, t352 brillo (R), aspereza (G) y metal (B).
   Con «malla» no vuelve a pintar las láminas. Medidas y fuentes: recursos/bote38/LEEME.md."""
import sys, os, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ); A = os.path.dirname(AQ)
from malla_juego import Bin
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator as Pc, CubicSpline as Cs
S = A + '/assets/bote38/'; os.makedirs(S, exist_ok=True)
rng = np.random.RandomState(1938)
# ================================================ líneas del casco
ZP, ZR, BM, NT, TH, LAP = -2.562, 2.565, .736, 8, .010, .012      # espejo, alefriz de proa, media manga sin borda, tracas, grueso y solape de la tabla
arr = lambda z: .36 + np.where(np.asarray(z) > 0, .22 * (np.abs(z) / 2.6) ** 2.1, .10 * (np.abs(z) / 2.6) ** 2)   # altura de la borda
def bref(z):   # media manga por fuera de las cuadernas, a la altura de la borda
    z = np.asarray(z, float); f, a = np.clip((z + .15) / 2.715, 0, 1), np.clip((-.15 - z) / 2.412, 0, 1)
    return np.where(z > -.15, .022 + (BM - .022) * (1 - f ** 2.8), .47 + (BM - .47) * (1 - a ** 2.2))
EST = [  # z, alto del alefriz, x relativo y alto relativo de siete líneas
 (ZP,   -.055, (.045, .10, .27, .63, .885, .98, 1), (0, .10, .24, .42, .60, .80, 1)),
 (-2.1, -.128, (.034, .16, .42, .74, .92, .985, 1), (0, .04, .14, .32, .54, .77, 1)),
 (-1.5, -.146, (.030, .22, .49, .77, .92, .985, 1), (0, .022, .09, .245, .49, .74, 1)),
 (-.6,  -.148, (.027, .27, .54, .79, .925, .985, 1), (0, .014, .07, .21, .45, .72, 1)),
 (.2,   -.148, (.027, .27, .54, .79, .925, .985, 1), (0, .014, .07, .21, .45, .72, 1)),
 (.95,  -.148, (.030, .24, .50, .755, .905, .98, 1), (0, .020, .085, .235, .475, .735, 1)),
 (1.7,  -.146, (.042, .19, .42, .66, .84, .95, 1), (0, .045, .14, .31, .535, .77, 1)),
 (2.2,  -.135, (.065, .17, .36, .57, .77, .925, 1), (0, .08, .20, .36, .56, .78, 1)),
 (ZR,   -.105, (1, 1, 1, 1, 1, 1, 1), (0, .11, .24, .39, .57, .78, 1))]
_z = [e[0] for e in EST]; YR = Pc(_z, [e[1] for e in EST]); UX = Pc(_z, [e[2] for e in EST]); VY = Pc(_z, [e[3] for e in EST])
ROD = np.array([(-.180, 1.86), (-.172, 2.05), (-.150, 2.24), (-.110, 2.375), (-.050, 2.465), (.05, 2.527), (.20, 2.560), (.40, 2.582), (.60, 2.600)])   # cara de proa de la roda (alto, z)
zroda = Pc(ROD[:, 0], ROD[:, 1])
FR = np.r_[0, np.cumsum([1.12, 1.06, 1, 1, .98, .96, .94, .94])]; FR /= FR[-1]     # reparto de las tracas
def seccion(z):   # cantos de las tracas a babor, de la quilla a la borda
    X, Y = bref(z) * UX(z), YR(z) + (arr(z) - YR(z)) * VY(z); L = np.r_[0, np.cumsum(np.hypot(np.diff(X), np.diff(Y)))]; q = FR * L[-1]
    P = np.c_[Cs(L, X)(q), Cs(L, Y)(q)]; k = np.clip((z - 1.25) / (ZR - 1.25), 0, 1); k = k * k * (3 - 2 * k)
    return np.c_[P, z - (ZR - (zroda(np.clip(P[:, 1], -.18, .6)) - .036)) * k]
def normales(P): t = np.gradient(P[:, :2], axis=0); t = np.c_[t[:, 1], -t[:, 0]]; return np.c_[t / np.linalg.norm(t, axis=1)[:, None], np.zeros(len(P))]
def tabla(z, i, d=1):   # las cuatro esquinas de la traca i: afuera abajo, afuera arriba, adentro arriba, adentro abajo
    P = seccion(z); a, b = P[i], P[i + 1]; t = (b - a) / np.linalg.norm((b - a)[:2]); n = np.array([t[1], -t[0], 0]); k = np.clip((2.50 - z) / .5, 0, 1) * d   # en la roda las tracas mueren al ras
    a0, b0 = a - t * LAP * k * (i > 0), b + t * LAP * k * (i < NT - 1); s = TH * k * (i > 0); return a0 + n * (s + TH), b0 + n * TH, b0, a0 + n * s
_ss = np.linspace(ZP, ZR, 260); _G = np.array([[np.interp(np.linspace(0, NT, 81), np.arange(NT + 1), P[:, j]) for j in range(3)] for P in map(seccion, _ss)])   # malla densa: [s, xyz, 81]
def xin(z, y, d=0.):   # media manga interior a una altura; d la mete hacia adentro (grueso de cuaderna)
    x = np.array([np.interp(y, g[1], g[0], left=0) for g in _G]); zz = np.array([np.interp(y, g[1], g[2]) for g in _G]); return float(np.interp(z, zz, x) - d)
yfon = lambda z, x: float(np.interp(z, [np.interp(x, g[0], g[2]) for g in _G], [np.interp(x, g[0], g[1]) for g in _G]))   # alto del fondo a esa distancia de crujía
xali = lambda z: max(.0215, float(np.interp(z, _G[:, 2, 0], _G[:, 0, 0])) + .005)      # media quilla, para tapar la unión con la primera traca
yali = lambda z: float(np.interp(z, _G[:, 2, 0], _G[:, 1, 0]))   # alefriz de la quilla
# ================================================ zonas de la lámina (px)
TW, D, HB = 2048, 394., 55
ZO = dict(ebab=(0, 0, 2048, 440), eest=(0, 440, 2048, 880), int=(0, 880, 2048, 1320), esp=(0, 1320, 500, 1580), espi=(500, 1320, 1000, 1580), hier=(1000, 1320, 1256, 1450), roja=(1000, 1450, 1256, 1580), cuero=(1256, 1320, 1512, 1580), cabo=(1512, 1320, 1768, 1580), blan=(1768, 1320, 2048, 1580), barn=(0, 1580, 2048, 1790), pint=(0, 1790, 2048, 1910), pana=(0, 1910, 2048, 2048))
def uvz(c, L, Q, u0=None, v0=None):   # L a lo largo (veta), Q a lo ancho, en metros
    x0, y0, x1, y1 = ZO[c]; x0 += 3; y0 += 3; x1 -= 3; y1 -= 3; L, Q = np.asarray(L, float) - np.min(L), np.asarray(Q, float) - np.min(Q); w, h = L.max() * D, Q.max() * D; k, q = min(1, (x1 - x0) / max(w, 1)), min(1, (y1 - y0) / max(h, 1))
    a = x0 + (rng.rand() if u0 is None else u0) * (x1 - x0 - w * k); b = y0 + (rng.rand() if v0 is None else v0) * (y1 - y0 - h * q); return np.c_[a + L * D * k, b + Q * D * q] / TW
uts = lambda z: (np.asarray(z) - ZP) / (ZR - ZP) * (TW - 8) + 4
def uvt(z, i, t, zona): return np.array([uts(z), ZO[zona][1] + (NT - 1 - i) * HB + 3 + (1 - t) * (HB - 6)]) / TW
def uvs(x, y, zona='esp'): return np.c_[ZO[zona][0] + 250 - np.asarray(x) * 500, 1572 - (np.asarray(y) + .06) * 490] / TW      # espejo, visto desde popa
# ================================================ piezas
def oreja(P):   # triangula un polígono simple (n,2)
    P = np.asarray(P, float); I = list(range(len(P))); cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); F = []
    if sum(cr(P[0], P[i], P[i + 1]) for i in range(1, len(P) - 1)) < 0: I = I[::-1]
    while len(I) > 3:
        for k in range(len(I)):
            a, b, c = I[k - 1], I[k], I[(k + 1) % len(I)]
            if cr(P[a], P[b], P[c]) <= 1e-12: continue
            if any(cr(P[a], P[b], P[q]) >= -1e-12 and cr(P[b], P[c], P[q]) >= -1e-12 and cr(P[c], P[a], P[q]) >= -1e-12 for q in I if q not in (a, b, c)): continue
            F.append((a, b, c)); I.pop(k); break
        else: I.pop(0)
    return F + [tuple(I)]
class Obra:
    def __init__(s): s.p = {}; s.parte = 'raiz'
    def pon(s, V, U, F): s.p.setdefault(s.parte, []).append((np.array(V, float), np.array(U, float), np.array(F, int).reshape(-1, 3)))
    def cuerpo(s, E, c, tapas=(1, 1), quita=(), uv=None, redondo=0, u0=None, v0=None, cc=None, cruza=()):
        """Cuerpo por secciones cerradas: E [estación][punto][xyz]. quita: lados que no se ven; cruza: lados partidos por la otra diagonal. uv(k, j, extremo): UV propia. redondo: un solo paño alrededor. Las caras se orientan hacia afuera del centro de cada sección."""
        E = np.asarray(E, float); K, n = E.shape[:2]; V = E.reshape(-1, 3) - E.reshape(-1, 3).mean(0); ix = lambda k, j: k * n + j % n
        def tapa(P): q = P - P.mean(0); return q @ np.linalg.svd(q, full_matrices=False)[2][:2].T
        def giro(k): P = E[k]; T_ = oreja(tapa(P)); o = E[1] if k == 0 else E[K - 2]; f = sum(np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]]) for t in T_); return T_ if f @ (P.mean(0) - o.mean(0)) > 0 else [t[::-1] for t in T_]
        t0, t1 = giro(0), giro(K - 1); T_ = np.array([q for k in range(K - 1) for j in range(n) for q in ((ix(k, j), ix(k, j + 1), ix(k + 1, j + 1)), (ix(k, j), ix(k + 1, j + 1), ix(k + 1, j)))]); W_ = V[T_]; inv = np.einsum('ij,ij->', np.cross(W_[:, 1] - W_[:, 0], W_[:, 2] - W_[:, 0]), W_.mean(1) - np.repeat((E.mean(1)[1:] + E.mean(1)[:-1]) / 2 - E.reshape(-1, 3).mean(0), 2 * n, 0)) < 0; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(E.mean(1), axis=0), axis=1))]
        q = np.r_[0, np.cumsum(np.linalg.norm(np.roll(E, -1, 1) - E, axis=2).mean(0))]
        if redondo:
            W = np.concatenate([np.r_[e, e[:1]] for e in E]); m = n + 1; U = uvz(c, np.repeat(L, m), np.tile(q, K), u0, v0)
            F = np.array([a for k in range(K - 1) for j in range(n) for a in ((k * m + j, k * m + j + 1, k * m + m + j + 1), (k * m + j, k * m + m + j + 1, k * m + m + j))]); s.pon(W, U, F[:, ::-1] if inv else F)
        else:
            W, U, F = [], [], []; Uq = None if uv else uvz(c, np.repeat(L, n + 1), np.tile(q, K), u0, v0).reshape(K, n + 1, 2)
            for j in range(n):
                if j in quita: continue
                b = len(W)
                for k in range(K):
                    W += [E[k, j], E[k, (j + 1) % n]]; U += [uv(k, j, 0), uv(k, j, 1)] if uv else [Uq[k, j], Uq[k, j + 1]]
                    if k: p, t, h, m = b + 2 * k - 2, b + 2 * k - 1, b + 2 * k, b + 2 * k + 1; F += [(p, t, h), (t, m, h)] if j in cruza else [(p, t, m), (p, m, h)]
            F = np.array(F); s.pon(W, U, F[:, ::-1] if inv else F)
        for k, si, Tq in ((0, tapas[0], t0), (K - 1, tapas[1], t1)):
            if si: P = tapa(E[k]); s.pon(E[k], uvz(cc or c, P[:, 0], P[:, 1]), Tq)
    def placa(s, P, h, eje, c0, c, bisel=0, u0=None, v0=None):   # chapa: contorno P (a,b), grueso 2h a lo largo de eje ('x': a=z b=y · 'y': a=x b=z · 'z': a=x b=y)
        P = np.asarray(P, float); n = len(P); A2 = sum(P[i - 1, 0] * P[i, 1] - P[i, 0] * P[i - 1, 1] for i in range(n)); P = P[::-1] if A2 < 0 else P; Pi = P
        if bisel: e = np.roll(P, -1, 0) - P; e /= np.linalg.norm(e, axis=1)[:, None]; m = np.c_[-e[:, 1], e[:, 0]]; g = m + np.roll(m, 1, 0); g /= np.maximum(np.einsum('ij,ij->i', g, m), .5)[:, None]; Pi = P + g * bisel
        ar = lambda Q, w: {'x': np.c_[np.full(n, w + c0), Q[:, 1], Q[:, 0]], 'y': np.c_[Q[:, 0], np.full(n, w + c0), Q[:, 1]], 'z': np.c_[Q[:, 0], Q[:, 1], np.full(n, w + c0)]}[eje]
        E = [ar(Pi, -h), ar(P, -h + bisel), ar(P, h - bisel), ar(Pi, h)] if bisel else [ar(P, -h), ar(P, h)]; Q_ = [Pi, P, P, Pi] if bisel else [P, P]; Fo = oreja(P); l = 0 if np.ptp(P[:, 0]) >= np.ptp(P[:, 1]) else 1
        x0, y0, x1, y1 = ZO[c]; w, hh = np.ptp(P[:, l]) * D, np.ptp(P[:, 1 - l]) * D; ku, kv = min(1, (x1 - x0 - 6) / w), min(1, (y1 - y0 - 6) / hh); a0 = x0 + 3 + (rng.rand() if u0 is None else u0) * (x1 - x0 - 6 - w * ku); b0 = y0 + 3 + (rng.rand() if v0 is None else v0) * (y1 - y0 - 6 - hh * kv)
        uq = lambda Q: np.c_[a0 + (Q[:, l] - P[:, l].min()) * D * ku, b0 + (Q[:, 1 - l] - P[:, 1 - l].min()) * D * kv] / TW; sg = 1 if eje == 'z' else -1
        for k, lado in ((0, -1), (-1, 1)): s.pon(E[k], uq(Pi), Fo if sg * lado > 0 else [f[::-1] for f in Fo])
        W, U, F = [], [], []; g = h * D / TW
        for k in range(len(E) - 1):
            u = uq(Q_[k]), uq(Q_[k + 1]); dv = 0 if bisel and k != 1 else g
            for j in range(n): i = (j + 1) % n; b = len(W); W += [E[k][j], E[k][i], E[k + 1][i], E[k + 1][j]]; U += [u[0][j], u[0][i], u[1][i] + (0, dv), u[1][j] + (0, dv)]; F += [(b, b + 1, b + 2), (b, b + 2, b + 3)] if sg > 0 else [(b, b + 2, b + 1), (b, b + 3, b + 2)]
        U = np.array(U); U[:, 1] = np.clip(U[:, 1], (y0 + 2) / TW, (y1 - 2) / TW); s.pon(W, U, F)
    def tubo(s, C, r, n, c, tapas=(1, 1), u0=None, v0=None, cierra=0, arriba=(0, 1, 0)):   # caño por los puntos C
        C = np.asarray(C, float); K = len(C); r = np.broadcast_to(r, K); t = np.gradient(C, axis=0) if K > 2 else np.repeat([C[1] - C[0]], 2, 0)
        if cierra: t[0] = t[-1] = C[1] - C[-2]
        t = t / np.linalg.norm(t, axis=1)[:, None]; u = np.array(arriba, float); a = np.linspace(0, 2 * np.pi, n + 1)[:-1]; E = []
        for k in range(K): u = u - t[k] * (u @ t[k]); u /= np.linalg.norm(u); w = np.cross(t[k], u); E.append(C[k] + np.outer(np.cos(a) * r[k], w) + np.outer(np.sin(a) * r[k], u))
        s.cuerpo(E, c, tapas, redondo=1, u0=u0, v0=v0)
    def viga(s, a, b, w, h, c, bis=.004, tapas=(1, 1), arriba=(0, 1, 0), **k):   # tabla recta de a hasta b, ancho w y alto h, con los cantos matados
        a, b = np.array(a, float), np.array(b, float); t = (b - a) / np.linalg.norm(b - a); u = np.array(arriba, float); u -= t * (u @ t); u /= np.linalg.norm(u); q = np.cross(t, u); w, h = w / 2, h / 2
        R = np.array([(-w, -h), (w, -h), (w, h - bis), (w - bis, h), (-w + bis, h), (-w, h - bis)] if bis else [(-w, -h), (w, -h), (w, h), (-w, h)]); s.cuerpo([p + np.outer(R[:, 0], q) + np.outer(R[:, 1], u) for p in (a, b)], c, tapas, **k)
def aro(o, c, R, r, plano, n, m):   # argolla
    a = np.linspace(0, 2 * np.pi, n + 1); e, f, g = {'x': ((0, 0, 1), (0, 1, 0), (1, 0, 0)), 'y': ((1, 0, 0), (0, 0, 1), (0, 1, 0)), 'z': ((1, 0, 0), (0, 1, 0), (0, 0, 1))}[plano]; o.tubo(np.array(c) + np.outer(np.cos(a) * R, e) + np.outer(np.sin(a) * R, f), r, m, 'hier', (0, 0), cierra=1, arriba=g)
# ================================================ casco
HZ, HO = (-.70, .40), .75      # horquillas
PIV = {'horq' + a + b: (s * HO, .40, z) for a, z in zip('PR', HZ) for b, s in (('b', 1), ('e', -1))}
def casco(d):
    o = Obra(); ZS = np.r_[np.linspace(ZP, -1.9, 5), np.linspace(-1.6, 1.4, 14), np.linspace(1.58, ZR, 9)] if d else np.r_[ZP, -1.9, -1.0, 0, .9, 1.6, 2.15, ZR]
    for sg, zo in ((1, 'ebab'), (-1, 'eest')):
        for i in range(NT):
            E = np.array([tabla(z, i, d) for z in ZS]); E[..., 0] = np.maximum(E[..., 0], .012) * sg
            def uv(k, j, e, i=i, zo=zo): t = {0: (0, 1), 1: (1, 1), 2: (1, 0), 3: (0, 0)}[j][e]; return uvt(ZS[k], i, t if j in (0, 2) else (-.045 if j == 3 else 1.03), zo if j in (0, 3) else 'int')
            q = ([1] if i == NT - 1 else []) if d else [1, 3][:2 if i else 1]; o.cuerpo(E, None, (0, 0), q, uv, cruza=(2,))      # el paño de adentro se parte por la misma diagonal que el de afuera: si no, asoma donde la tabla se tuerce
            if d: P = E[0]; o.pon(P, uvz('barn', P[:, 0], P[:, 1]), [(0, 2, 1), (0, 3, 2)] if sg > 0 else [(0, 1, 2), (0, 2, 3)])   # punta de la tabla en el espejo
        E = []      # regala, verduguillo y cinta: un solo perfil que corre de la roda al espejo
        for z in ZS:
            P = seccion(z)[-1]; k = np.clip((ZR - z) / .5, 0, 1); a, y, zz = P; xi = max(a - .030, .004); xe = a + .044 * (.72 + .28 * k)
            R = [(xi, y - .030), (xi, y - .004), (xi + .005, y), (xe - .014, y), (xe - .010, y - .005), (xe - .010, y - .013), (xe - .002, y - .017), (xe, y - .027), (xe - .004, y - .037), (a + TH * .6, y - .046)] if d else [(xi, y - .03), (xi, y), (xe - .004, y), (xe, y - .03), (a + TH * .6, y - .046)]; E.append([(x * sg, y_, zz) for x, y_ in R])
        o.cuerpo(E, 'barn', (1, 1), (len(E[0]) - 1,), v0=.35 if sg > 0 else .6, u0=.5)
        if d:      # cuadernas
            for z in np.arange(-2.32, 2.2, .30):
                P = seccion(z); n = normales(P); t = np.array((0, 0, 1.)); P[-1, 1] -= .004; P[0, 0] = 0; w, h = .013, .017
                o.cuerpo([[(q * sg, y, zz) for q, y, zz in (p - t * w, p - t * w - m * h * .75, p - t * w * .7 - m * h, p + t * w * .7 - m * h, p + t * w - m * h * .75, p + t * w)] for p, m in zip(P, n)], 'pint', (0, 0), (5,))
        # durmiente de las bancadas
        zz = np.linspace(-2.30, 1.98, 16 if d else 5); yy = np.where(zz < -1.4, .134 + .010 * np.clip((-1.4 - zz) / .3, 0, 1), .134 + .042 * np.clip((zz - 1.1) / .6, 0, 1)); f = lambda z, y: xin(z, y, .016)
        o.cuerpo([[(q * sg, y + b, z) for q, b in ((f(z, y) + .012, 0), (f(z, y) - .016, 0), (f(z, y) - .018, -.004), (f(z, y - .045) - .016, -.045), (f(z, y - .045) + .012, -.045))] for z, y in zip(zz, yy)], 'pint', (1, 1), (4,) if d else (3, 4))
    # espejo: por fuera, por dentro y el canto con la escotadura para singar
    P = seccion(ZP); P[:-1] += normales(P)[:-1] * TH * 1.3; lado = [(x, y) for x, y in P[1:, :2]]; arc = [(.050 * np.cos(a), .462 - .036 * np.sin(a)) for a in np.linspace(0, np.pi, 9 if d else 3)]; cre = [(.30, .468), (.075, .470)]; esp = lambda L: [(-x, y) for x, y in L[::-1]]
    C = np.array([(P[0, 0], P[0, 1] - .01)] + lado + cre + arc + esp(cre) + esp(lado) + [(-P[0, 0], P[0, 1] - .01)]); n = len(C); z0, z1 = ZP - .002, ZP + .026; F = np.array(oreja(C)); a, b, c_ = C[F[0]]
    if (b[0] - a[0]) * (c_[1] - a[1]) - (b[1] - a[1]) * (c_[0] - a[0]) > 0: F = F[:, ::-1]      # hacia popa
    o.pon(np.c_[C, np.full(n, z0)], uvs(C[:, 0], C[:, 1]), F); o.pon(np.c_[C, np.full(n, z1)], uvs(C[:, 0], C[:, 1], 'espi'), F[:, ::-1])
    T_ = C[NT:n - NT]; m = len(T_); L = np.r_[0, np.cumsum(np.hypot(*np.diff(T_, axis=0).T))]; o.pon(np.r_[np.c_[T_, np.full(m, z0)], np.c_[T_, np.full(m, z1)]], uvz('barn', np.r_[L, L], np.r_[np.zeros(m), np.full(m, .028)]), [q for k in range(m - 1) for q in ((k, m + k + 1, k + 1), (k, m + k, m + k + 1))])
    W, U, F = o.p['raiz'][-1]; fn = np.cross(W[F[:, 1]] - W[F[:, 0]], W[F[:, 2]] - W[F[:, 0]]).sum(0)
    if fn[1] < 0: o.p['raiz'][-1] = (W, U, F[:, ::-1])
    # quilla con el quillote de popa, codaste y roda
    zq = np.r_[np.linspace(ZP, -1.7, 5), -1., 0, 1., 1.6, 1.86, 2.05, 2.2, 2.335] if d else np.array([ZP, -1.9, 0, 1.86, 2.335]); bq = lambda z: float(np.interp(z, ROD[:, 1], ROD[:, 0])) + .004 * (z > 1.9); fila = {2: (1300, 1310), 0: (878, 878), 1: (438, 429), 3: (869, 878)}
    o.cuerpo([[(-.018, bq(z), z), (.018, bq(z), z), (xali(z), yali(z) + .014, z), (-xali(z), yali(z) + .014, z)] for z in zq], None, (1, 0), (), lambda k, j, e: np.array([uts(zq[k]), fila[j][e]]) / TW, cc='hier')
    o.placa([(ZP - .018, -.18), (ZP + .004, -.18), (ZP + .004, .025), (ZP - .018, .025)], .021, 'x', 0, 'roja'); o.placa([(ZP - .018, .025), (ZP + .004, .025), (ZP + .004, .420), (ZP - .018, .420)], .021, 'x', 0, 'barn')
    Y = np.array([-.18, -.172, -.150, -.110, -.050, .05, .20, .40, .605]) if d else np.array([-.18, -.12, .05, .605]); zf = zroda(np.minimum(Y, .6)); gr = np.interp(Y, [-.18, -.1, .1, .6], [.020, .062, .075, .080]); no = np.gradient(np.c_[zf, Y], axis=0); no = np.c_[-no[:, 1], no[:, 0]] / np.linalg.norm(no, axis=1)[:, None]
    E = [[(-.010, y, z), (.010, y, z), (.027, y + a[1] * .034, z + a[0] * .034), (.027, y + a[1] * g, z + a[0] * g), (-.027, y + a[1] * g, z + a[0] * g), (-.027, y + a[1] * .034, z + a[0] * .034)] for y, z, a, g in zip(Y, zf, no, gr)]; E[-1] = [(x, .605, z) for x, y, z in E[-1]]
    def uvr(k, j, e):   # la roda toma la pintura de las amuras a su misma altura
        q = (j + e) % 6; i = float(np.interp(E[k][q][1], _G[-1][1], np.linspace(0, NT, 81))); n_ = int(min(i, NT - 1)); return uvt(ZR - (.004, .05, .12, .30, .24, .12)[q], n_, i - n_, 'int' if j == 3 else 'ebab' if j in (1, 2) else 'eest')
    o.cuerpo(E, None, (0, 1), (), uvr, cc='barn')
    # sobrequilla: al ras de las panas
    zk = np.linspace(-2.45, 2.30, 14) if d else np.linspace(-1.9, 1.3, 3); yk = lambda z: max(-.100, yali(z) + .034); an = lambda z: max(.036, xali(z) + .008) if z > 1.8 else .036; yb_ = lambda z: yali(z) + .010; o.cuerpo([[(-an(z) + .006, yb_(z), z), (an(z) - .006, yb_(z), z), (an(z), yk(z) - .004, z), (an(z) - .004, yk(z), z), (-an(z) + .004, yk(z), z), (-an(z), yk(z) - .004, z)] for z in zk], 'pint', (1, 1), (0,))
    for sg in (1, -1):      # panas
        for x0 in [.042 + i * .092 for i in range(5)] if d else [0]:
            zz = np.linspace(-1.95, 1.75, 38 if d else 9); lim = np.array([xin(z, -.112, .012) for z in zz]); an = x0 + (.084 if d else .5); x1 = np.minimum(an, lim); ok = x1 - x0 > .03; zz, x1 = zz[ok], x1[ok]
            if len(zz) < 2: continue
            if d: ll = x1 < an - .0005; k_ = [k for k in range(len(zz)) if k in (0, len(zz) - 1) or ll[k] or ll[k - 1] or ll[k + 1]]; zz, x1 = zz[k_], x1[k_]
            b = .003; o.cuerpo([[(sg * x0, -.113, z), (sg * x0, -.100 - b, z), (sg * (x0 + b), -.100, z), (sg * (x - b), -.100, z), (sg * x, -.100 - b, z), (sg * x, -.113, z)] if d else [(sg * x0, -.113, z), (sg * x0, -.101, z), (sg * x, -.101, z), (sg * x, -.113, z)] for z, x in zip(zz, x1)], 'pana', (d, d), (5,) if d else (3,))
    # bancadas de los remeros, con su pie al medio y las curvas contra el costado; banquito de proa
    for z, w, y, tk in ((-.25, .24, .16, .026), (.85, .24, .16, .026), (1.78, .26, .20, .024)):
        X = min(xin(z - w / 2, y - tk, .014), xin(z + w / 2, y - tk, .014)); w_ = w / 2; r = .006; R = [(-w_, y - tk + r), (-w_ + r, y - tk), (w_ - r, y - tk), (w_, y - tk + r), (w_, y - r), (w_ - r * .5, y - r * .3), (w_ - r * 1.8, y), (-w_ + r * 1.8, y), (-w_ + r * .5, y - r * .3), (-w_, y - r)] if d else [(-w_, y - tk), (w_, y - tk), (w_, y), (-w_, y)]
        o.cuerpo([[(x, b, z + a) for a, b in R] for x in ((-X, -.2, .2, X) if d else (-X, X))], 'barn', (d, d))
        if not d: continue
        for sg in (1, -1):
            xa = xin(z, y + .02, .015); H = float(arr(z)) - .034; o.placa([(sg * a, b) for a, b in [(xin(z, y, .015), y), (xin(z, y + (H - y) * .5, .015), y + (H - y) * .5), (xin(z, H, .015), H), (xin(z, H, .015) - .024, H), (xa - .034, y + .085), (xa - .055, y + .047), (xa - .095, y + .026), (xa - .150, y + .018), (xa - .165, y)]], .013, 'z', z, 'pint', .003)
        if z < 1.5: o.cuerpo([[(np.cos(a) * r_, yy_, z + np.sin(a) * r_) for a in np.linspace(0, 2 * np.pi, 9)[:-1]] for yy_, r_ in ((-.099, .026), (-.069, .024), (-.049, .017), (.021, .020), (.081, .016), (y - tk - .03, .018), (y - tk, .026))], 'pint', (0, 0), redondo=1)
    # cámara de popa: tablas al través y brazos cortos con la esquina redondeada
    y, tk, g = .17, .022, .004; ZB = np.linspace(-2.30, -1.62, 7) if d else (-2.30, -1.62); X = lambda z: xin(z, y - .01, .018)
    for a, b in zip(ZB, ZB[1:]):
        a, b = a + .003 * (a > -2.29), b - .003 * (b < -1.63); o.cuerpo([[(q * X(a), y - tk, a), (q * X(a), y - g, a), (q * X(a + g), y, a + g), (q * X(b - g), y, b - g), (q * X(b), y - g, b), (q * X(b), y - tk, b)] if d else [(q * X(a), y - tk, a), (q * X(a), y, a), (q * X(b), y, b), (q * X(b), y - tk, b)] for q in (-1, 1)], 'barn', (d, d))
    for sg in (1, -1):
        x5 = X(-1.5); Q = [(X(-1.617), -1.617), (X(-1.53), -1.53), (X(-1.462), -1.462), (X(-1.462) - .105, -1.462)] + ([(x5 - .125, -1.468), (x5 - .143, -1.488), (x5 - .155, -1.53), (x5 - .175, -1.572), (x5 - .21, -1.603)] if d else []) + [(x5 - .26, -1.617)]; o.placa([(sg * a, b) for a, b in Q], tk / 2, 'y', y - tk / 2, 'barn', .004 if d else 0)
    if d:
        for z in (-1.64, -2.20): xx = xin(z, .11, .02); o.viga((-xx, .125, z), (xx, .125, z), .030, .046, 'pint', 0, (0, 0))      # baos de la cámara y sus pies
        for sg in (1, -1): o.viga((sg * .14, max(yfon(-1.64, .14), -.10), -1.64), (sg * .14, .102, -1.64), .030, .030, 'pint', 0, (0, 0), arriba=(0, 0, 1))
        # curvas del espejo, a la altura de la borda, y buzarda; las tres siguen el arrufo
        nb = len(o.p['raiz']); zi = ZP + .026; f = lambda z: float(seccion(z)[-1][0]) - .030
        for sg in (1, -1): o.placa([(sg * a, b) for a, b in [(f(zi), zi), (f(-2.42), -2.42), (f(-2.28), -2.28), (f(-2.28) - .022, -2.28), (f(-2.42) - .036, -2.42), (f(-2.47) - .066, -2.475), (f(-2.5) - .125, -2.505), (f(zi) - .235, -2.514), (f(zi) - .235, zi)]], .014, 'y', float(arr(-2.45)) - .018, 'barn', .003)
        yb = float(arr(2.3)) - .010; f = lambda z: float(np.interp(z, _G[:, 2, -1], _G[:, 0, -1])) - .028; Q = [(0, 2.30), (.035, 2.285), (.075, 2.245), (.115, 2.17), (f(2.10), 2.10), (f(2.2), 2.2), (f(2.32), 2.32), (f(2.42), 2.42), (.004, 2.50)]; nz = len(o.p['raiz']); o.placa(Q + [(-a, b) for a, b in Q[:0:-1]], .013, 'y', yb, 'barn', .003)
        for V, _, _ in o.p['raiz'][nb:nz]: V[:, 1] -= (V[:, 2] + 2.45) * .072
        for V, _, _ in o.p['raiz'][nz:]: V[:, 1] += (V[:, 2] - 2.3) * .16
        ya = yb + .018; o.tubo([(0, ya - .010, 2.36), (0, ya + .016, 2.36)], .011, 8, 'hier', (0, 1), arriba=(1, 0, 0)); aro(o, (0, ya + .008, 2.333), .026, .0045, 'y', 14, 6); aro(o, (0, .30, 2.578), .017, .0045, 'x', 12, 6); aro(o, (0, .272, 2.584), .020, .0035, 'x', 12, 5)      # argollas de la boza
        for sg in (1, -1): aro(o, (sg * .17, .33, ZP + .032), .022, .004, 'z', 12, 5)
    # pedalines: barra en dos cremalleras contra el costado
    for z in (-1.03, .07):
        xx = xin(z, 0, .024); o.viga((-xx, -.002, z), (xx, -.002, z), .052, .030, 'barn', .008 * d, (0, 0))
        if not d: continue
        for sg in (1, -1):
            xa = min(xin(z - .2, -.045, .014), xin(z + .2, -.045, .014)); Q = [(-.20, -.045), (.20, -.045), (.20, -.012)] + [w for c in (.12, 0, -.12) for w in ((c + .034, .014), (c + .028, -.018), (c - .028, -.018), (c - .034, .014))] + [(-.20, -.012)]; o.placa([(z + a, b) for a, b in Q], .013, 'x', sg * (xa - .012), 'pint')
        for x in (-.20, .20): o.viga((x, -.10, z), (x, -.016, z), .034, .026, 'pint', 0, (0, 0), arriba=(0, 0, 1))
    # tacos de las horquillas: dos medias muescas y la chapa del tintero
    for z in HZ:
        for sg in (1, -1):
            y, xm = float(arr(z)), float(bref(z)) + .008
            if not d: o.viga((sg * xm, y + .006, z - .12), (sg * xm, y + .006, z + .12), .062, .016, 'barn', 0); continue
            for q in (1, -1): o.placa([(z + q * a, y + b) for a, b in [(.048, -.002), (.048, .011), (.054, .015), (.085, .015), (.135, -.002)]], .032, 'x', sg * xm, 'barn', .003)
            o.placa([(sg * (xm + a), z + b) for a, b in ((-.030, -.047), (.030, -.047), (.030, .047), (-.030, .047))], .0014, 'y', y + .0008, 'hier'); o.placa([(z + b, y + c) for b, c in ((-.030, .001), (.030, .001), (.022, -.060), (-.022, -.060))], .002, 'x', sg * (xm - .040), 'hier')
    if d:      # hembras del timón
        for y in (.03, .30):
            aro(o, (0, y, -2.600), .0125, .0045, 'y', 12, 6)
            for sg in (1, -1): o.viga((sg * .0235, y, -2.594), (sg * .0235, y, -2.545), .004, .030, 'hier', 0)
    for nom, c in PIV.items():      # horquillas: partes propias, con el giro en el centro de la caña
        o.parte = nom if d else 'raiz'; c = np.array(c); t = np.radians(np.linspace(180, 360, 9 if d else 4)); ar_ = [(.0385 * np.cos(q), .0385 * np.sin(q)) for q in t]; U_ = [(-.040, .050), (-.0405, .030)] + ar_ + [(.0405, .030), (.040, .050)] if d else [(-.04, .05)] + ar_ + [(.04, .05)]
        o.tubo([c + (0, v, u) for u, v in U_], np.r_[.0075, .0058, np.full(len(U_) - 4, .0062), .0058, .0075] if d else .007, 7 if d else 3, 'hier', (d, d), arriba=(1, 0, 0))
        if d: o.tubo([c + (0, -.040, 0), c + (0, -.046, 0), c + (0, -.047, 0), c + (0, -.105, 0)], [.013, .013, .0068, .0062], 7, 'hier', (0, 1), arriba=(1, 0, 0))
        o.parte = 'raiz'
    return o
# ================================================ remo, timón, bichero y pertrechos
def remo():
    o = Obra(); n = 12; a = np.linspace(0, 2 * np.pi, n + 1)[:-1]
    def est(L, c, tapas, **k): o.cuerpo([[(hx * np.cos(q), hy * np.sin(q), z) for q in a] for z, hx, hy in L], c, tapas, redondo=1, **k)
    est([(z, r, r) for z, r in ((-.680, .0125), (-.674, .0165), (-.620, .0178), (-.558, .0165), (-.542, .0225), (-.45, .0245), (-.10, .0255), (.35, .0245), (.95, .0205))] + [(1.30, .0180, .0190)], 'barn', (1, 0), v0=.1, u0=0)
    PL = [(1.30, .0180, .0190), (1.40, .0165, .024), (1.47, .0145, .040), (1.55, .0125, .055), (1.66, .0105, .0625), (1.80, .0085, .065)]; PB = [(1.80, .0085, .065), (1.93, .0070, .065), (1.995, .0055, .0635), (2.013, .0045, .058), (2.020, .0030, .048)]
    def pala(L, c, tapas, u0, v0):   # el plano de la pala contiene a z y a y; nervio al medio y cantos finos. El último tramo va pintado
        E = []
        for z, hx, hy in L: t = np.clip((hy - .019) / .036, 0, 1); f = np.abs(np.sin(a)); px = (1 - t) * np.abs(np.cos(a)) + t * np.where(f > .99, 0, np.where(f > .8, .46, np.where(f > .4, .62, 1))); E.append([(hx * np.sign(round(np.cos(q), 6)) * p, hy * np.sin(q), z) for q, p in zip(a, px)])
        o.cuerpo(E, c, tapas, redondo=1, u0=u0, v0=v0)
    pala(PL, 'barn', (0, 0), .62, .5); pala(PB, 'blan', (0, 1), .5, .5)
    est([(z, r, r) for z, r in ((-.122, .0262), (-.120, .0285), (.098, .0285), (.100, .0258))], 'cuero', (0, 0)); est([(z, r, r) for z, r in ((-.140, .0262), (-.139, .0365), (-.134, .0385), (-.122, .0385), (-.116, .0365), (-.114, .0285))], 'cuero', (0, 0))
    return o
def timon():
    o = Obra(); P = [(-.012, -.215), (-.030, -.24), (-.30, -.24), (-.345, -.215), (-.358, -.15), (-.345, -.06), (-.300, .035), (-.235, .115), (-.170, .180), (-.128, .245), (-.112, .32), (-.108, .45), (-.092, .488), (-.060, .50), (-.022, .496), (-.012, .47)]
    def corte(P, y, arriba):
        Q = []
        for i in range(len(P)):
            a, b = P[i - 1], P[i]; ia, ib = [(q[1] >= y) == arriba for q in (a, b)]
            if ia != ib: t = (y - a[1]) / (b[1] - a[1]); Q.append((a[0] + (b[0] - a[0]) * t, y))
            if ib: Q.append(b)
        return Q
    h = .0145; o.placa(corte(P, .025, False), h, 'x', 0, 'roja', .003); o.placa(corte(P, .025, True), h, 'x', 0, 'barn', .003, u0=.3, v0=.2)
    for sg in (1, -1): o.placa([(-.030, .30), (-.105, .30), (-.103, .44), (-.090, .475), (-.030, .475)], .005, 'x', sg * (h + .004), 'barn', .002)      # cachetes de la cabeza
    for y, l in ((.052, .20), (.322, .098)):   # machos con sus pletinas
        w = h + .0022 + .009 * (y > .2)
        for sg in (1, -1):
            o.viga((sg * w, y, .004), (sg * w, y, -l), .004, .026, 'hier', 0)
            for q in (.045, .095, .165)[:3 if y < .2 else 1]: o.tubo([(sg * (w + .001), y, -q), (sg * (w + .0048), y, -q)], [.0062, .0040], 6, 'hier', (0, 1))
        o.viga((0, y, .004), (0, y, -.012), 2 * w, .026, 'hier', 0); o.tubo([(0, y, 0), (0, y - .048, 0), (0, y - .054, 0)], [.0075, .0075, .004], 8, 'hier', (0, 1), arriba=(1, 0, 0))
    L = [(-.118, .468, .0125, .017), (.12, .470, .0130, .0172), (.32, .474, .0130, .0150), (.55, .479, .0130, .0138), (.66, .480, .0152, .0152), (.72, .480, .0174, .0174), (.744, .480, .0140, .0140), (.750, .480, .0075, .0075)]; a = np.linspace(0, 2 * np.pi, 9)[:-1] + np.pi / 8
    o.cuerpo([[(hx * np.cos(q), y + hy * np.sin(q), z) for q in a] for z, y, hx, hy in L], 'barn', (1, 1), redondo=1, v0=.7); return o      # caña
def bichero():
    o = Obra(); o.tubo([(0, 0, z) for z in (-1.05, -1.04, 0, .90, .945)], [.012, .0155, .0165, .0150, .0135], 9, 'barn', (1, 1), v0=.9); o.tubo([(0, 0, z) for z in (.86, .865, .955, .975, 1.05)], [.0155, .0178, .0165, .0085, .002], 8, 'hier', (0, 1))
    o.tubo([(0, .008, .955), (0, .030, .978), (0, .052, .982), (0, .068, .966), (0, .074, .940), (0, .072, .912), (0, .068, .892)], [.0085, .0085, .0080, .0072, .0060, .0045, .0020], 6, 'hier', (0, 1), arriba=(1, 0, 0)); return o
def pertrechos():
    """Cabo adujado con el rezón encima y el achicador de madera al lado. Apoya en y=0, entra en 0,27 × 0,68: el rezón a proa, el achicador a popa."""
    o = Obra(); r = .0085; C = []
    for v, R0, y in ((0, .125, r), (1, .108, r * 1.05), (2, .090, r), (3, .118, r * 2.75), (4, .100, r * 2.8), (5, .108, r * 4.4)):
        for k in range(12): q = (k / 12 + v) * 2 * np.pi; C.append((np.cos(q) * (R0 + .004 * np.sin(q * 3 + v)), y + .003 * np.sin(q * 2 + v), .02 + np.sin(q) * (R0 * .94 + .004 * np.cos(q * 2))))
    C += [(.118, .034, .055), (.112, .020, .100), (.080, r, .150), (.035, r, .172), (-.02, r, .165)]; o.tubo(C, r, 5, 'cabo', (1, 1), v0=0)
    c = np.array((0, .066, .02)); e = np.array((.30, .10, .95)); e /= np.linalg.norm(e); u = np.cross(e, (0, 1, 0)); u /= np.linalg.norm(u); w = np.cross(u, e); o.tubo([c - e * .15, c, c + e * .15], [.010, .008, .0075], 6, 'hier'); aro(o, c + e * .168, .020, .004, 'x', 10, 5)      # rezón
    for q in np.radians((40, 130, 220, 310)): v = u * np.cos(q) + w * np.sin(q); o.tubo([c - e * .15 + v * a + e * h for a, h in ((0, 0), (.040, -.006), (.066, .016), (.078, .046), (.084, .066))], [.008, .0072, .0068, .010, .002], 5, 'hier', (0, 1), arriba=np.cross(e, v))
    x, z, W, H, l = .0, -.255, .055, .075, .20; X = [(-W, H), (-W, .012), (-W + .012, 0), (W - .012, 0), (W, .012), (W, H)]; Xi = [(W - .008, H), (W - .008, .014), (W - .018, .008), (-W + .018, .008), (-W + .008, .014), (-W + .008, H)]      # achicador: cuchara de madera
    o.cuerpo([[(x + a, b * (k if b > .02 else 1), z + zz) for a, b in X + Xi] for zz, k in ((l * .5, .25), (l * .2, .62), (-l * .15, 1), (-l * .5, 1))], 'barn', (1, 1)); o.placa([(x + a, b) for a, b in X], .005, 'z', z - l * .5, 'barn'); o.tubo([(x, .045, z - l * .5), (x, .050, z - l * .5 - .03), (x, .054, z - l * .5 - .110)], [.011, .010, .013], 7, 'barn', arriba=(1, 0, 0))
    for P, _, _ in o.p['raiz']: P[:, 1] = np.maximum(P[:, 1], 0)
    return o
# ================================================ luz tapada, horneada en los vértices
def hornea(B, nom, minimo=.42, alcance=.55, h=.02):
    b = bytearray(B.b); L = []
    for q in B.M[nom]['p']:
        for m in q['m']: n = m['n']; P = np.frombuffer(B.b, '<u2', n * 3, m['P']).reshape(-1, 3) / 65535. * m['es'] + m['lo'] + np.array(q['t']); N = np.frombuffer(B.b, 'i1', n * 3, m['N']).reshape(-1, 3) / 127.; L.append((m, P, N, np.frombuffer(B.b, '<u2', m['k'], m['I']).reshape(-1, 3).astype(int)))
    lo = np.min([P.min(0) for _, P, _, _ in L], 0) - 3 * h; hi = np.max([P.max(0) for _, P, _, _ in L], 0) + 3 * h; G = np.zeros(np.ceil((hi - lo) / h).astype(int) + 1, bool)
    for _, P, N, I in L:
        T_ = P[I]; ar = np.linalg.norm(np.cross(T_[:, 1] - T_[:, 0], T_[:, 2] - T_[:, 0]), axis=1) / 2; j = np.repeat(np.arange(len(I)), np.maximum((ar / (h * h) * 6).astype(int), 2)); w = rng.rand(len(j), 2); f = w.sum(1) > 1; w[f] = 1 - w[f]; q = ((T_[j, 0] + (T_[j, 1] - T_[j, 0]) * w[:, :1] + (T_[j, 2] - T_[j, 0]) * w[:, 1:] - lo) / h).astype(int); G[q[:, 0], q[:, 1], q[:, 2]] = 1
    K = 64; i = np.arange(K) + .5; ph = np.arccos(1 - 2 * i / K); th = np.pi * (1 + 5 ** .5) * i
    for m, P, N, I in L:
        ac, to = np.zeros(len(P)), np.zeros(len(P))
        for r in np.c_[np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)]:
            w = np.maximum(N @ r, 0) * (1 if r[1] > 0 else .45); w[N @ r < .15] = 0; lib = np.ones(len(P), bool)
            for t in np.arange(1.9 * h, alcance, h * .9): q = np.clip(((P + N * h * 1.1 + r * t - lo) / h).astype(int), 0, np.array(G.shape) - 1); lib &= ~G[q[:, 0], q[:, 1], q[:, 2]]
            ac += w * lib; to += w
        v = np.where(to > 0, minimo + (1 - minimo) * np.clip(ac / np.maximum(to, 1e-6), 0, 1) ** .8, 1); b[m['C']:m['C'] + len(P) * 3] = np.round(np.stack([v ** 1.02, v, v ** .97], 1).clip(0, 1) * 255).astype('u1').tobytes()
    B.b = bytes(b)
# ================================================ láminas
def pinta():
    N = TW; C = np.zeros((N, N, 3)); AL = np.zeros((N, N)); BR = np.full((N, N), .3); RU = np.full((N, N), .7); ME = np.zeros((N, N)); col = lambda *c: np.array(c, float)
    def ru(h, w, s): q = nd.gaussian_filter(rng.randn(h, w), s, mode='reflect'); return q / (q.std() + 1e-9)
    def paso(v, a, b): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
    me = lambda a, b, k: a + (np.asarray(b) - a) * np.asarray(k)[..., None]
    def zona(n): x0, y0, x1, y1 = ZO[n]; return (slice(y0, y1), slice(x0, x1)), y1 - y0, x1 - x0
    xs = np.clip((np.arange(N) - 4) / (N - 8) * (ZR - ZP) + ZP, ZP, ZR); sc = np.array([[tabla(z, i) for i in range(NT)] for z in xs[::8]]); sc = np.array([[[np.interp(np.arange(N), np.arange(0, N, 8), sc[:, i, e, k]) for k in range(3)] for e in range(4)] for i in range(NT)])   # [traca, esquina, xyz, col]: cada píxel sabe en qué punto de la tabla está
    H = NT * HB; r = np.arange(H); ti = NT - 1 - r // HB; tt = np.clip(1 - ((r % HB) - 3) / (HB - 6), 0, 1); cara = lambda e0, e1: [sc[ti, e0, k] * (1 - tt[:, None]) + sc[ti, e1, k] * tt[:, None] for k in range(3)]; EXT, INT = cara(0, 1), cara(3, 2); X, Y, Z = EXT; ti = ti[:, None] * np.ones(N, int); tt = tt[:, None] * np.ones(N)
    GR, ROJO, VERDE, VG = col(133, 141, 139), col(104, 56, 45), col(56, 69, 54), col(121, 130, 109)
    def clava(X_, Y_, txt, xc, yb, alto):   # letras: máscara blanda en metros, X_ crece hacia la derecha del que mira
        f = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', 120); w = int(f.getlength(txt)) + 20; I = Image.new('L', (w, 190)); ImageDraw.Draw(I).text((10, 25), txt, 255, f); b = f.getbbox('I'); k = alto / (b[3] - b[1]); return nd.map_coordinates(np.asarray(I) / 255., [25 + b[3] - (Y_ - yb) / k, (X_ - xc) / k + w / 2], order=1, cval=0)
    def remache(c, a, y0, us, cobre=0):
        for u in us:
            s_ = (slice(max(int(y0) - 4, 0), int(y0) + 5), slice(int(u) - 4, int(u) + 5)); yy, xx = np.mgrid[s_]; yy, xx = yy[:c[s_].shape[0]], xx[:c[s_].shape[0]]; d = np.hypot(yy - y0, xx - u); k = np.clip(2.7 - d, 0, 1); an = np.clip(1.4 - abs(d - 3.1), 0, 1); a[s_] += k * .58 - an * .12; c[s_] = c[s_] * (1 - .15 * an)[..., None] + (k * 6)[..., None]
            if cobre: c[s_] = me(c[s_], col(134, 108, 76), k * (.75 if rng.rand() < .35 else .12))
    us = np.arange(36) * N / 36 + 14
    for zn, sg in (('ebab', 1), ('eest', -1)):
        S_, h, w = zona(zn); veta = ru(h, w, (.8, 40)); g1, g2, g3 = ru(h, w, 34), ru(h, w, 9), ru(h, w, 1.6); chor = ru(h, w, (60, 2.2)); tab = rng.randn(NT)[ti]
        c = GR + (tab * 2.2 + g1 * 3.6 + g2 * 2 + veta * 1.5 + g3 * .9)[..., None]; a = veta * .10 + g3 * .05; br = .34 + g2 * .03
        c = me(c, VERDE + (g1 * 3 + veta * 1.6)[..., None], paso(tt, .20, .24) * (ti == NT - 1)); lin = .030 + .003 * g1; roj = 1 - paso(Y, lin - .003, lin + .003); c = me(c, ROJO + (g1 * 6 + g2 * 4 + veta * 2)[..., None], roj); br = br * (1 - .5 * roj)
        canto_ = np.exp(-tt * 9) + .8 * np.exp(-(1 - tt) * 14); q = g2 * .55 + g3 * .42 + g1 * .35 + canto_ * 1.05 + .5 * np.exp(-(Y / .05) ** 2); d1, d2 = paso(q, 2.05, 2.3), paso(q, 2.45, 2.75); c = me(c, col(150, 146, 132) + (g3 * 4)[..., None], d1 * .75 * (1 - roj * .6)); c = me(c, col(112, 96, 78) + (veta * 7)[..., None], d2 * .85); a = a - d1 * .35 - d2 * .30      # descascarado: imprimación y tabla
        c = c * (1 - .055 * np.clip(chor * paso(Y, .02, .30), 0, 2.5) * (1 - roj * .5))[..., None]
        for zh in HZ: c = me(c, col(112, 78, 54), np.exp(-((Z - zh - .012 * g1) / .030) ** 2) * paso(Y, .02, .33) * (.35 + .25 * chor).clip(0, 1) * .55)      # chorreadura de las horquillas
        bar = np.exp(-((Y - .045 - .008 * g1) / .030) ** 2) * (.62 + .22 * g2 + .12 * chor).clip(0, 1); c = me(c, col(132, 92, 66) + (g3 * 3)[..., None], bar * .72); br = br * (1 - .6 * bar); c = me(c, col(158, 142, 122), np.exp(-((Y - .088 - .010 * g1) / .006) ** 2) * (.5 + .3 * g2).clip(0, 1) * .34)      # barro rojizo y marca de agua
        c = me(c, col(66, 62, 44), (1 - paso(Y, -.10, .015)) * (.45 + .3 * g1).clip(0, 1) * .50); sp = (g3 * .5 + ru(h, w, 1.1) > 2.6) & (Y < .13) & (Y > .04); c = me(c, col(128, 90, 66), nd.gaussian_filter(sp * 1., .6) * .8)
        m = clava(-Z * sg, Y, 'P. G. M.', -1.80 * sg, .300, .066) * (1 - .55 * d1) * (.86 + .05 * g2).clip(.6, 1); c = me(c, col(38, 42, 40), m * .90); a = a + m * .12
        for i in range(NT):
            for t in (.13, .90)[:2 if i < NT - 1 else 1]: remache(c, a, (NT - 1 - i) * HB + 3 + (1 - t) * (HB - 6), us)
        c = c * (1 - np.exp(-(1 - tt) * 11) * (ti < NT - 1) * .30 - np.exp(-tt * 40) * .25)[..., None]; c[-14:] = c[-14:].mean(0, keepdims=True) * .25 + ROJO * .62; a[-14:] = 0; C[S_], AL[S_], BR[S_], RU[S_] = c, a, br, .62 + .06 * g2 + bar * .2
    # --- interior pintado
    X, Y, Z = INT; S_, h, w = zona('int'); veta = ru(h, w, (.8, 46)); g1, g2, g3 = ru(h, w, 36), ru(h, w, 9), ru(h, w, 1.6); chor = ru(h, w, (50, 2)); tab = rng.randn(NT)[ti]; c = VG + (tab * 2.4 + g1 * 4 + g2 * 2 + veta * 2 + g3)[..., None]; a = veta * .13 + g3 * .05; br = .26 + g2 * .03
    dz = np.min([abs(Z - z) for z in np.arange(-2.32, 2.2, .30)], 0); som = np.exp(-(np.maximum(dz - .013, 0) / .016)) * .34; q = g2 * .55 + g3 * .42 + g1 * .4 + 1.1 * np.exp(-(1 - tt) * 10) + 1.0 * np.exp(-((dz - .013) / .02) ** 2) + .7 * paso(Y, .28, .36); d1, d2 = paso(q, 2.0, 2.25), paso(q, 2.5, 2.8)
    c = me(c, col(156, 154, 134) + (g3 * 3)[..., None], d1 * .55); c = me(c, col(122, 100, 76) + (veta * 8)[..., None], d2 * .85); a -= d1 * .3 + d2 * .3; ag = 1 - paso(Y, -.115, -.035 + .02 * g1); c = me(c, col(78, 66, 50) + (g2 * 4)[..., None], ag * .66); c = me(c, col(134, 112, 88), np.exp(-((Y + .028 - .012 * g1) / .007) ** 2) * .30); c = c * (1 - .06 * np.clip(chor, 0, 2.5) * paso(Y, -.05, .2))[..., None]
    for zh in HZ: c = me(c, col(116, 80, 56), np.exp(-((Z - zh - .01 * g1) / .028) ** 2) * paso(Y, .12, .34) * (.35 + .25 * chor).clip(0, 1) * .6)
    for i in range(NT):
        for t in (.12, .88): remache(c, a, (NT - 1 - i) * HB + 3 + (1 - t) * (HB - 6), us, 1)
    c = c * (1 - (np.exp(-tt * 13) * (ti > 0) * .30 + som).clip(0, .55))[..., None]; C[S_], AL[S_], BR[S_], RU[S_] = c, a, br * (1 - .5 * ag), .68 + .05 * g2
    # --- maderas sueltas: la veta corre a lo largo
    def madera(zn, base, fuerte, oscuro, bri, nf, rel):
        S_, h, w = zona(zn); f = np.arange(h)[:, None] + ru(h, w, (16, 220)) * 6; an = .5 + .5 * np.sin(f * .62 + 1.6 * ru(h, w, (7, 160))); fi, fi2 = ru(h, w, (.75, 34)), ru(h, w, (.6, 9)); g1, g2 = ru(h, w, 30), ru(h, w, 8)
        c = col(*base) + (an * 11 - 5 + fi * 5 + g1 * 4)[..., None] * col(1, .84, .62); po = paso(fi2, 1.5, 2.6); c = c * (1 - .20 * po)[..., None]; ga = paso(g1 * .7 + g2 * .5 + fi * .25, .55, 1.7) * fuerte; c = me(c, col(*oscuro) + (fi * 7 + an * 6)[..., None], ga); a = -po * .30 + fi * .10 + an * .08 - ga * .1
        for _ in range(nf): x, y, l = rng.randint(20, w - 160), rng.randint(6, h - 6), rng.randint(30, 150); t = np.arange(l); yq = np.clip((y + t * rng.uniform(-.05, .05)).astype(int), 0, h - 1); a[yq, x + t] -= .45; c[yq, x + t] *= .74
        C[S_], AL[S_], BR[S_], RU[S_] = c, a * rel, bri * (1 - .7 * ga) + .02 * g2, .50 + .3 * ga
    madera('barn', (114, 90, 65), .85, (122, 113, 98), .24, 60, 1.); madera('pana', (116, 105, 87), .55, (100, 90, 74), .12, 50, 1.3)
    S_, h, w = zona('pana'); C[S_] = me(C[S_], col(102, 74, 54), paso(ru(h, w, 22) + .5 * ru(h, w, 6), .5, 2.0) * .55)      # barro pisado
    S_, h, w = zona('pint'); veta = ru(h, w, (.8, 36)); g1, g2, g3 = ru(h, w, 26), ru(h, w, 7), ru(h, w, 1.4); c = VG * .97 + (veta * 2.6 + g1 * 4 + g3)[..., None]; q = g2 * .6 + g3 * .45 + g1 * .5 + veta * .3; d1, d2 = paso(q, 1.55, 1.8), paso(q, 1.95, 2.25); c = me(c, col(154, 152, 132), d1 * .55); c = me(c, col(124, 100, 74) + (veta * 8)[..., None], d2 * .9); C[S_], AL[S_], BR[S_] = c, veta * .13 - d1 * .3 - d2 * .3, .26
    for zn in ('esp', 'espi'):      # espejo, por fuera y por dentro
        S_, h, w = zona(zn); xx = (250 - np.arange(w)) / 500. * np.ones((h, 1)); yy = (252 - np.arange(h)[:, None]) / 490. - .06 + np.zeros(w); veta = ru(h, w, (.8, 34)); g1, g2, g3 = ru(h, w, 26), ru(h, w, 8), ru(h, w, 1.5); chor = ru(h, w, (40, 2)); ex = zn == 'esp'
        c = (GR if ex else VG) + (veta * 2 + g1 * 4 + g2 * 2 + g3)[..., None]; a = veta * .12 + g3 * .05
        for yj in (.075, .205, .375): j = np.exp(-((yy - yj) * 490 / 1.3) ** 2); a -= j * .6; c = c * (1 - .28 * j)[..., None]
        q = g2 * .6 + g3 * .45 + g1 * .45 + .6 * paso(yy, .40, .47); d1, d2 = paso(q, 1.8, 2.05), paso(q, 2.25, 2.5); c = me(c, col(154, 150, 136), d1 * .6); c = me(c, col(118, 98, 76) + (veta * 7)[..., None], d2 * .85); a -= d1 * .3 + d2 * .3
        if ex:
            c = me(c, VERDE + (veta * 2)[..., None], paso(yy, .418, .422)); c = me(c, ROJO + (g1 * 5 + g2 * 3)[..., None], 1 - paso(yy, .027, .033)); c = me(c, col(132, 92, 66), np.exp(-((yy - .048 - .008 * g1) / .03) ** 2) * (.62 + .25 * g2).clip(0, 1) * .7); c = c * (1 - .06 * np.clip(chor, 0, 2.5))[..., None]
            for yh in (.03, .30): c = me(c, col(112, 74, 50), np.exp(-((abs(xx) - .028) / .014) ** 2) * paso(yh - yy, -.01, .02) * (1 - paso(yh - yy, .06, .22)) * .55)
            for t, xc in (('MIRI', -.180), ('ÑAY', .172)): m = clava(-xx, yy, t, xc, .270, .068) * (1 - .5 * d1) * (.9 + .04 * g2).clip(.6, 1); s_ = clava(-xx, yy, t, xc + .004, .266, .068); c = me(c, col(48, 54, 50), s_ * .55 * (1 - m)); c = me(c, col(206, 200, 178), m * .93); a += m * .12
        else: c = me(c, col(88, 74, 56), (1 - paso(yy, .0, .07 + .01 * g1)) * .5)
        C[S_], AL[S_], BR[S_] = c, a, .32
    # --- hierro galvanizado con óxido, obra viva del timón, cuero, cabo y blanco de la pala
    S_, h, w = zona('hier'); g1, g2, g3 = ru(h, w, 14), ru(h, w, 4), ru(h, w, 1.1); fl = nd.gaussian_filter(np.kron(rng.rand(h // 5 + 1, w // 5 + 1), np.ones((5, 5)))[:h, :w], .8); c = col(126, 130, 130) + (fl * 20 - 10 + g1 * 5 + g3 * 3)[..., None]; ox = paso(g1 * .6 + g2 * .6 + g3 * .2, .6, 1.8); c = me(c, col(108, 70, 46) + (g3 * 9)[..., None], ox * .75); C[S_], AL[S_], BR[S_], RU[S_], ME[S_] = c, g3 * .10 + g2 * .10 - ox * .15, .72 * (1 - .7 * ox), .42 + .4 * ox, .85 * (1 - ox)
    S_, h, w = zona('roja'); g1, g2, g3, veta = ru(h, w, 20), ru(h, w, 6), ru(h, w, 1.4), ru(h, w, (.8, 30)); q = paso(g2 * .6 + g3 * .5 + g1 * .4, 1.9, 2.2); c = me(ROJO + (g1 * 5 + g2 * 4 + veta * 2)[..., None], col(112, 92, 72), q * .8); C[S_], AL[S_], BR[S_] = me(c, col(66, 62, 44), (.25 + .2 * g1).clip(0, .7)), veta * .1 - q * .4, .2
    S_, h, w = zona('cuero'); g1, g2, g3 = ru(h, w, 22), ru(h, w, 5), ru(h, w, 1.2); c = me(col(84, 56, 36) + (g1 * 6 + g2 * 5 + g3 * 3)[..., None], col(48, 36, 28), paso(g1 + g2 * .4, .6, 1.8) * .6); a = g3 * .16 + g2 * .2
    for y0 in range(24, h, 60):
        for x0 in range(0, w, 9): a[y0:y0 + 2, x0:x0 + 5] += .8; c[y0:y0 + 2, x0:x0 + 5] = (150, 128, 92)
    C[S_], AL[S_], BR[S_] = c, a, .13
    S_, h, w = zona('cabo'); yy, xx = np.mgrid[:h, :w]; f = np.sin((xx + yy * 1.15) * 2 * np.pi / 8.5); C[S_], AL[S_], BR[S_] = col(146, 126, 92) + (f * 20 + ru(h, w, 14) * 6 + ru(h, w, 1.) * 6)[..., None], f * .8, .06
    S_, h, w = zona('blan'); veta = ru(h, w, (.8, 30)); g1, g2, g3 = ru(h, w, 24), ru(h, w, 6), ru(h, w, 1.4); d1 = paso(g2 * .6 + g3 * .45 + g1 * .3, 1.5, 1.9); c = me(col(196, 192, 176) + (veta * 3 + g1 * 5)[..., None], col(128, 104, 76) + (veta * 8)[..., None], d1 * .85); C[S_], AL[S_], BR[S_] = me(c, col(136, 100, 74), (.12 + .12 * g1).clip(0, .4)), veta * .12 - d1 * .35, .3
    gy, gx = np.gradient(nd.gaussian_filter(AL, .55)); n = np.stack([-gx * 1.5, gy * 1.5, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1)[..., None]; g = lambda a: Image.fromarray(np.clip(np.round(a), 0, 255).astype('u1')); m = (N // 2, N // 2)
    g(C).save(S + 't350.jpg', quality=88, subsampling=0); g(n * 127.5 + 127.5).resize(m, Image.BOX).save(S + 't351.jpg', quality=88, subsampling=0); g(np.stack([BR, RU, ME], -1) * 255).resize(m, Image.BOX).save(S + 't352.jpg', quality=82)
if __name__ == '__main__':
    B_ = Bin()
    for nom, o in (('m_bote38', casco(1)), ('m_bote38_3', casco(0)), ('m_remo38', remo()), ('m_timon38', timon()), ('m_bichero38', bichero()), ('m_achic38', pertrechos())):
        B_.emite(nom, o.p, 't350', canto=75 if 'achic' in nom else 52, orienta=False); M = B_.M[nom]['p']
        for q in M:
            if q['n'] in PIV: q['t'] = list(PIV[q['n']]); q['m'][0]['lo'] = [round(a - b, 5) for a, b in zip(q['m'][0]['lo'], q['t'])]
        hornea(B_, nom, **(dict(minimo=.40) if 'bote' in nom else dict(minimo=.62, alcance=.08, h=.006))); L = [np.array(q['m'][0]['lo']) + q['t'] for q in M]
        print('%-12s %5d triángulos %5d vértices ' % (nom, B_.M[nom]['tri'], sum(q['m'][0]['n'] for q in M)), np.min(L, 0).round(3), np.max([a + q['m'][0]['es'] for a, q in zip(L, M)], 0).round(3))
    B_.guarda(S + 'bote38')
    if 'malla' not in sys.argv: pinta()
