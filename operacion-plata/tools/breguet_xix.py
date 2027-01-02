#!/usr/bin/env python3
"""Breguet XIX A.2 del Ejército Argentino con motor Lorraine-Dietrich 12Eb. Escribe recursos/breguet_xix/breguet_xix_arg.glb y breguet_xix_arg_l.glb.
   Uso: python3 tools/breguet_xix.py --base BASE.glb --armas CARPETA [--salida DIR] [--boceto] [--solo g|l]
   BASE.glb: «Breguet XIX Point d'Interrogation» de helijah (Sketchfab 0489b562e50a4d0ea7cec75959c873ae, CC BY 4.0). De ahí se miden los perfiles de las alas,
   las secciones del fuselaje y el contorno de la cola; las mallas se tejen de nuevo. La Vickers y las Lewis salen de dos modelos CC BY (ver breguet_xix_armas.py). Morro, motor, cabinas, tren y montantes son propios.
   Marco de trabajo: metros, x a la derecha del piloto, y arriba, morro a -z, en línea de vuelo. Al escribir se apoya en el suelo con la cola abajo."""
import sys, os, argparse; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.optimize import brentq
from breguet_xix_malla import *
from breguet_xix_piel import lamina, escribe
from breguet_xix_armas import carga
from leer_glb import glb
AQUI = os.path.dirname(os.path.abspath(__file__)); EJE = .27; C60 = np.cos(np.pi / 3); S60 = np.sin(np.pi / 3)
RUEDA = V(1.04, -1.42, -2.72); RR = .405; BIS_AL = -1.285; BIS_T = 3.872; BIS_E = 3.79; X0A, X1A = 2.6, 6.2

# ───────────── medidas tomadas de la base
class Base:
    def __init__(s, ruta):
        O, _ = glb(ruta); D = {int(o[0].split('_')[-1]): (np.c_[-o[1][:, 2], o[1][:, 1], o[1][:, 0]], o[3]) for o in O}
        s.sup, s.inf = D[18], D[20]; P, F = D[14]; c = P[F].mean(1); s.fus = (P, F[(abs(c[:, 0]) < .62) & (c[:, 2] > -3.05) & (c[:, 1] > -.75)]); s.tim = D[13]
    @staticmethod
    def corta(m, e, v):
        t = m[0][m[1]]; d = t[:, :, e] - v; O = []
        for a, b in ((0, 1), (1, 2), (2, 0)):
            k = (d[:, a] > 0) != (d[:, b] > 0); w = np.full((len(t), 3), np.nan); w[k] = t[k, a] + (t[k, b] - t[k, a]) * (d[k, a] / (d[k, a] - d[k, b]))[:, None]; O.append(w)
        W = np.stack(O, 1); k = (~np.isnan(W[:, :, 0])).sum(1) == 2; W = W[k]; return W[~np.isnan(W[:, :, 0])].reshape(-1, 2, 3)
    def perfil(s, ala, x, f):    # alturas de intradós y extradós en las fracciones f de la cuerda
        S = s.corta(ala, 0, x)[:, :, 1:]; z0, z1 = S[:, :, 1].min(), S[:, :, 1].max(); yi, ys = [], []
        for q in f:
            z = z0 + (z1 - z0) * np.clip(q, .0015, .985); a, b = S[:, 0], S[:, 1]; k = (a[:, 1] - z) * (b[:, 1] - z) <= 0; d = b[k, 1] - a[k, 1]; d[abs(d) < 1e-9] = 1e-9; y = a[k, 0] + (b[k, 0] - a[k, 0]) * np.clip((z - a[k, 1]) / d, 0, 1); yi.append(y.min()); ys.append(y.max())
        return z0, z1, np.array(yi), np.array(ys)
    def fuselaje(s):
        Z = V(-3.03, -2.5, -2, -1.5, -1, 0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 3.8); W, B, T = [], [], []
        for z in Z:
            q = s.corta(s.fus, 2, z).reshape(-1, 3); W.append(abs(q[abs(q[:, 1] - .1) < .15, 0]).max()); B.append(q[:, 1].min()); T.append(q[:, 1].max())
        k = (Z < -.9) | ((Z > .9) & (Z < 2.3)); T = np.interp(Z, Z[k], np.array(T)[k]); a = np.polyfit(Z[(Z > .9) & (Z < 2.3)], T[(Z > .9) & (Z < 2.3)], 1); T[Z > 2.3] = np.polyval(a, Z[Z > 2.3]) + .03 * (Z[Z > 2.3] - 2.3); return Z, np.array(W) * .95, np.array(B), T
    def timon(s): # borde de fuga en función de la altura
        P, F = s.tim; c = P[F].mean(1); m = (P, F[c[:, 2] > 3.87]); Y = np.r_[np.linspace(.16, 1.80, 24), 1.825]; return Y, np.array([s.corta(m, 1, y)[:, :, 2].max() for y in Y])

# ───────────── avión
class Avion:
    def __init__(s, base, fino):
        s.b, s.f, s.N, s.A = base, fino, {}, []; Z, W, B, T = base.fuselaje(); s.FZ, s.FW, s.FB, s.FT = Z, W, B, T
        s.nodo('fuselaje'); s.fuselaje(); s.morro(); s.radiador(); s.cabinas(); s.alas(); s.cabane(); s.montantes(); s.cola(); s.tren(); s.helice(); s.motor(); s.vickers(); s.torreta(); s.bombas(); s.numeros()
        for n, p in dict(punto_piloto=(0, .72, -1.02), punto_observador=(0, .72, .25), punto_boca_fija=(-.30, .845, -3.33), punto_helice=(0, EJE, -4.62)).items(): s.nodo(n, p, 'fuselaje')
    def nodo(s, n, piv=(0, 0, 0), padre='avion'): s.N[n] = dict(piv=V(*piv), padre=padre, L=[])
    def mete(s, n, L): s.N[n]['L'] += L if isinstance(L, list) else [L]
    def q(s, a, b): return a if s.f else b
    # secciones del fuselaje: (centro, semiancho, alto hacia arriba, alto hacia abajo)
    def sec(s, z):
        z = np.asarray(z, float); cy = np.interp(z, [-3.05, -1, 3.9], [.08, .093, .11]); w, b, t = (np.interp(z, s.FZ, q) for q in (s.FW, s.FB, s.FT)); return cy, w, t - cy, cy - b
    def pf(s, z, t, r=1.):    # t: ángulo desde arriba, hacia la derecha
        cy, w, h, b = s.sec(z); c = np.cos(t); return np.stack(np.broadcast_arrays(r * w * np.sin(t), cy + r * np.where(c > 0, h, b) * c, z), -1)
    def fuselaje(s):
        q = s.q; t = np.linspace(0, np.pi, q(25, 15)); k = q(9, 5); t1 = t[k]; za, zb = -1.62, .74; g = 'fus'; A = np.linspace(-3.05, za, q(7, 3)); C = np.r_[np.linspace(zb, 3.3, q(9, 4)), 3.6, 3.84]; B = np.linspace(za, zb, q(15, 6)); G = lambda Z, t_: s.pf(Z[:, None], t_[None])
        L = [rejilla(G(A, t), 'ondulada', True, grupo=g), rejilla(G(B, t[k:]), 'ondulada', True, grupo=g), rejilla(G(C, t), 'tela_fus', True, grupo=g)]
        # cubierta con las dos bocas de cabina, triangulada sobre (z, ángulo)
        K = .6; h1 = ovalo((-.98, 0), .36, .27, q(36, 20), 2.5); h2 = ovalo((.25, 0), .37, .30, q(36, 20), 2.3); s.bocas = h1, h2; med = lambda h: np.r_[[[h[:, 0].min(), 0]], h[(h[:, 1] > 1e-6) & (h[:, 0] < 1e9)][np.argsort(h[(h[:, 1] > 1e-6)][:, 0])], [[h[:, 0].max(), 0]]]
        m1, m2 = med(h1), med(h2); bor = lambda a, b: np.c_[np.linspace(a, b, q(4, 3))[1:-1], np.zeros(q(2, 1))]
        ab = np.r_[[[za, 0]], bor(za, m1[0, 0]), m1, bor(m1[-1, 0], m2[0, 0]), m2, bor(m2[-1, 0], zb), [[zb, 0]]]; arr = np.r_[np.c_[np.full(k, zb), t[1:k + 1] * K], np.c_[B[::-1][1:], np.full(len(B) - 1, t1 * K)], np.c_[np.full(k - 1, za), t[1:k][::-1] * K]]
        ex = np.stack(np.meshgrid(B[1:-1], t[1:k] * K, indexing='ij'), -1).reshape(-1, 2); dm = np.min(np.linalg.norm(ex[:, None] - np.r_[m1, m2][None], axis=2), 1); ex = ex[(dm > .035) & ~dentro(ex, h1) & ~dentro(ex, h2)]
        Q, D = triangula(np.r_[ab, arr], (), ex); P = s.pf(Q[:, 0], Q[:, 1] / K); L.append(Pieza(P, Q, D[:, ::-1] if s.signo(P, D) < 0 else D, 'ondulada', 1, g)); s.mete('fuselaje', ambos(L))
        # adentro
        if True:
            Zi = np.linspace(-1.9, .73, q(12, 4)); ti = np.unique(np.r_[t[k::2], t[-1]]); I = [rejilla(s.pf(Zi[:, None], ti[None], .96), 'interior', False, .5)]; P2 = s.pf(Q[:, 0], Q[:, 1] / K, .96); I.append(Pieza(P2, Q, D if s.signo(P, D) < 0 else D[:, ::-1], 'interior', .5)); I.append(rejilla(s.pf(V(-1.9, za)[:, None], t[:k + 1][None], .96), 'interior', False, .4)); s.mete('fuselaje', ambos(I))
        for z, sg in ((-1.9, 1), (.73, -1)):
            R = np.stack([s.pf(z, np.linspace(0, 2 * np.pi, 25), r) for r in (.96, .02)]); s.mete('fuselaje', rejilla(R, 'interior', sg > 0, .4))
        s.mete('fuselaje', caja((0, -.36, -.60), (.62, .03, 2.5), 'interior', den=.3))
        for h, r, ti in ((h1, .020, 'cuero'), (h2, .013, 'chapa')):   # labio de las bocas
            c = s.pf(h[:, 0], h[:, 1] / K); c = np.r_[c, c[:1]]; s.mete('fuselaje', tubo(c, r, q(7, 4), ti, 1, False)); c2 = s.pf(h[:, 0], h[:, 1] / K, .96); c2 = np.r_[c2, c2[:1]]; s.mete('fuselaje', rejilla(np.stack([c, c2], 1), 'interior', True, .6))
        R = np.array([s.pf(z, np.linspace(0, 2 * np.pi, q(41, 15)), r) for z, r in ((zb - .02, 1.001), (zb - .012, 1.006), (zb + .012, 1.006), (zb + .02, 1.001))]); s.mete('fuselaje', rejilla(R, 'chapa', True)) if s.f else None
        # culote del fuselaje y asideros
        R = np.stack([s.pf(3.84, np.linspace(0, 2 * np.pi, q(25, 11)), r) for r in (1, .01)]); s.mete('fuselaje', rejilla(R, 'chapa', True))
        if s.f:
            for y in (-.28,): s.mete('fuselaje', ambos(tubo([(.40, y, -.30), (.53, y - .02, -.30), (.53, y - .02, -.14), (.40, y, -.14)], .009, 6, 'acero', .5)))
    def signo(s, P, D): a = P[D]; n = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]); return np.sign(np.sum(n * (a.mean(1) * V(1, 1, 0))))
    # ── morro: capó desmontable con las tres jorobas de la W
    def pm(s, z, t, r=1.):
        z = np.asarray(z, float); I = lambda q: np.interp(z, [-4.43, -4.32, -4.2, -4.0, -3.8, -3.6, -3.4, -3.2, -3.05], q); cy, w0, h0, b0 = s.sec(-3.05)
        c = I([.27, .262, .25, .215, .18, .15, .12, .095, float(cy)]); w = I([.372, .405, .432, .470, .497, .518, .535, .547, float(w0)]); hh = I([.64, .668, .69, .715, .74, .755, .77, .78, float(cy + h0)]) - c; b = c - I([-.10, -.175, -.24, -.34, -.425, -.50, -.56, -.605, float(cy - b0)]); k = np.cos(t); return np.stack(np.broadcast_arrays(r * w * np.sin(t), c + r * np.where(k > 0, hh, b) * k, z), -1)
    def joroba(s, ang, Z, C, R, n, base=.25, tipo='chapa', den=1.2):
        u = V(np.sin(ang), np.cos(ang), 0); v = V(u[1], -u[0], 0); O = []
        for z, c, r in zip(Z, C, R):
            a = np.linspace(np.pi, 0, n); p = np.r_[[[-r, base]], [[-r, (base + c) / 2]], np.c_[r * np.cos(a), c + r * np.sin(a)], [[r, (base + c) / 2]], [[r, base]]]; O.append(V(0, EJE, z) + p[:, :1] * v + p[:, 1:] * u)
        return rejilla(np.array(O), tipo, True, den, None, 50)
    def morro(s):
        q = s.q; s.nodo('capota', (0, EJE, -3.05), 'fuselaje'); t = np.linspace(0, np.pi, q(25, 15)); Z = V(-4.43, -4.38, -4.32, -4.2, -4.0, -3.8, -3.6, -3.4, -3.2, -3.05) if s.f else V(-4.43, -4.2, -3.8, -3.4, -3.05)
        L = [rejilla(s.pm(Z[:2 if s.f else 2, None], t[None]), 'chapa', True, grupo='mor'), rejilla(s.pm(Z[1:, None], t[None]), 'ondulada_morro', True, grupo='mor')]; L.append(rejilla(s.pm(-4.43, t[None], V(1, .9)[:, None]), 'chapa', False)); s.mete('capota', ambos(L))
        if s.f: s.mete('capota', ambos([rejilla(s.pm(V(-4.41, -4.2, -3.8, -3.4, -3.06)[:, None], t[None], .98), 'interior', False, .3)]))
        d = np.radians(np.linspace(90, 0, q(7, 4))); zd = -4.17 - .185 * np.sin(d); rd = .0006 + .1794 * np.cos(d); n = q(13, 9)
        zl = V(-3.9, -3.6, -3.4, -3.2, -3.0, -2.84); rl = V(.182, .176, .156, .122, .08, .04); cl = V(.545, .539, .527, .508, .485, .45); s.mete('capota', ambos([s.joroba(np.radians(60), np.r_[zd, zl], np.r_[.545 - .10 * (1 - np.cos(d)), cl], np.r_[rd, rl], n)]))
        zc = V(-3.9, -3.5, -3.05); s.mete('capota', s.joroba(0, np.r_[zd, zc], np.r_[.575 - .10 * (1 - np.cos(d)), .575, .57, .56], np.r_[rd, .182, .182, .186], n)); zz = V(-3.05, -2.5, -1.9, -1.87); s.mete('fuselaje', s.joroba(0, zz, V(.56, .535, .51, .48), V(.186, .195, .20, .17), n, .3)); J = s.joroba(0, V(-1.87, -1.87), V(.48, .36), V(.17, .001), n, .3); s.mete('fuselaje', J); J = s.joroba(0, V(-3.05, -3.05), V(.36, .56), V(.001, .186), n, .3); s.mete('fuselaje', J)
        # toma de aire, tapa de llenado
        s.mete('capota', caja((0, 1.09, -3.80), (.11, .17, .19), 'chapa', .018)); s.mete('capota', caja((0, 1.09, -3.899), (.085, .13, .006), 'hollin', 0)) if s.f else None
        if s.f: s.mete('fuselaje', torno([(.045, 0), (.045, .02), (.035, .032), (0, .032)], (.0, 1.025, -2.72), (0, 1, 0), 14, 'laton'))
        # bocas de escape: pares; las del banco central salen solo por la derecha (fotos argentinas)
        def boca(p, nn):
            O = []
            for dz in (-.042, .042):
                c = V(*p) + V(0, 0, dz); O += [torno([(.038, -.10), (.038, .028), (.031, .030), (.029, -.02), (.0, -.02)], c, uni(V(*nn) + V(0, 0, .45)), q(10, 5), 'escape', 1)]
            v = uni(np.cross(nn, (0, 0, 1))); O += tubo([V(*p) + V(0, 0, .085 * np.cos(a)) + v * .046 * np.sin(a) for a in np.linspace(0, 2 * np.pi, 15)], .008, 5, 'chapa_hollin', 1, False) if s.f else []; return O
        for z in (-4.02, -3.58):
            p = s.pm(z, np.radians(83)); nn = (1, .05, 0); s.mete('capota', ambos(boca(p, nn))); p = s.pm(z, np.radians(30)) + V(.0, .012, 0); s.mete('capota', boca(p, (.62, .78, 0)))
        if s.f:     # rejillas y tomas redondas bajas
            for dz in (0, .05, .10):
                p = s.pm(-3.2 + dz, np.radians(43)); s.mete('capota', ambos(caja(p, (.016, .11, .018), 'aluminio', .004, giro((0, 0, 1), 42))))
            for z, a in ((-4.14, 128),):
                p = s.pm(z, np.radians(a)); p2 = s.pm(z + .02, np.radians(a)); tt = s.pm(z, np.radians(a + 2)) - p; nn = uni(np.cross(p2 - p, tt)); nn *= np.sign(nn[0]); s.mete('capota', ambos([torno([(.062, -.02), (.066, .006), (.056, .010), (.050, -.012), (0, -.016)], p, nn, 16, 'chapa_hollin')]))
    def radiador(s):    # cuadro de panal colgado bajo el morro, retráctil en el real
        s.nodo('radiador', (0, -.40, -3.47), 'fuselaje'); ct = np.array([(-.36, -.30), (.36, -.30), (.36, -.84), (0, -1.0), (-.36, -.84)]); M = giro((1, 0, 0), 5); f = lambda z: (lambda Q: ((np.c_[Q[:, 0], Q[:, 1] + .4, np.full(len(Q), z)]) @ M.T + V(0, -.4, -3.47), np.repeat([M @ V(0, 0, 1)], len(Q), 0)))
        s.mete('radiador', placa(ct, (), f(0), .19, 'chapa', .5, 1)); k = (ct - V(0, -.6)) * V(.93, .93) + V(0, -.6)
        for z, sg in ((-.1, -1), (.1, 1)):
            P, N = f(z)(k); F = np.array([(0, 1, 2), (0, 2, 3), (0, 3, 4)]); iv = np.cross(P[1] - P[0], P[2] - P[0])[2] * sg < 0; s.mete('radiador', Pieza(P, k, F[:, ::-1] if iv else F, 'panal', 1.6)); q = np.r_[k, k[:1]]
            if s.f: s.mete('radiador', tubo(f(z)(q)[0], .012, 5, 'chapa', 1, False)); s.mete('radiador', tubo(f(z * 1.03)(V((0, -.32), (0, -.96)))[0], .009, 5, 'chapa', 1))
        if s.f: s.mete('radiador', ambos(tubo([(.2, -.62, -3.36), (.2, -.48, -3.25), (.18, -.36, -3.12)], .022, 7, 'acero')))
    # ── alas
    def ala(s, malla, x0, x1, f, inv_x, planta, paso=.25):
        b = s.b; sup = malla is b.sup; XS = V(.3, 1, 2, 3, 4, 5, 6) if sup else V(.7, 1.4, 2, 2.8, 3.4, 4); t = [b.perfil(malla, x, f) for x in XS]; yi, ys = np.array([k[2] for k in t]), np.array([k[3] for k in t]); cu = np.array([k[1] - k[0] for k in t]); cu0 = cu.mean(); mid = .5 * (yi + ys); esp = (ys - yi) / cu[:, None]; cam = mid - np.interp(.0, [0, 1], [0, 0]); O = []
        for x in np.asarray(x0 if hasattr(x0, '__len__') else np.linspace(x0, x1, 2)):
            X = min(x, XS[-1]); E = np.array([np.interp(X, XS, esp[:, j]) for j in range(len(f))]); Y = np.array([np.interp(X, XS, mid[:, j]) for j in range(len(f))]); z0, z1, k = planta(x); cr = z1 - z0; c0 = np.subtract(*planta(min(x, x1))[1::-1]); Y = Y[-1] + (Y - Y[-1]) * min(1, cr / c0); O.append((x, z0, z1, Y, E * (z1 - z0) * k))
        return O
    def planta(s, sup):
        xs = (.3, 1, 2, 3, 4, 5, 6) if sup else (.7, 1.4, 2, 2.8, 3.4, 4); m = s.b.sup if sup else s.b.inf; E = [s.b.corta(m, 0, x)[:, :, 2] for x in xs]; z0 = np.polyfit(xs, [e.min() for e in E][:], 1); z1m = (-.915 if sup else -.895); semi, x1, rk = (7.415, 6.42, 1.) if sup else (4.654, 3.95, .7); r1, r2 = .30, .10
        def f(x):
            a = np.polyval(z0, x); b = z1m
            if x <= x1: return a, b, 1.
            u = (x - x1) / (semi - x1); d = a + (b - .04 - a) * u ** 1.25; b2 = b - .10 * max(0, (u - .8) / .2) ** 2 - 0.; c = max(b2 - d, .03); return b2 - c, b2, (c / (b - a)) ** -.25      # punta cortada en diagonal: el borde de fuga es el más largo
        return f, semi, x1
    def alas(s):
        q = s.q; fr = np.r_[0, .012, .04, .09, .16, .25, .36, .48, .6, .70, .80, .87, .94, 1] if s.f else np.r_[0, .03, .14, .36, .62, .87, 1.]
        for nom, m, sup in (('ala_superior', s.b.sup, 1), ('ala_inferior', s.b.inf, 0)):
            s.nodo(nom); pl, semi, x1 = s.planta(sup); nr = int(round(x1 / .25)); base = np.arange(0 if sup else 2, nr + 1) * .25 + (0 if sup else .05)
            if sup: base = np.unique(np.r_[base[abs(base - X1A) > .1], X0A, X1A].round(4)); base = base[(abs(base - X0A) > .11) | (base == X0A)]
            pun = x1 + (semi - x1) * V(.0, .14, .32, .52, .72, .88, .97, 1.) if s.f else x1 + (semi - x1) * V(0, .35, .75, 1.)
            if not s.f: base = V(0, .9, 1.75, X0A, 3.5, 4.4, 5.3, X1A) if sup else V(.55, 1.2, 2.2, 3.1)
            costillas = base
            if s.f: base = np.sort(np.r_[base, (base[1:] + base[:-1]) / 2])
            X = np.unique(np.r_[base, pun].round(4)); S = s.ala(m, X, x1, fr, 0, pl); Q = {}
            for x, z0, z1, Y, E in S:
                hun = 0. if (not s.f or x > x1 or np.min(abs(costillas - x)) < 1e-3) else 1.; zf = z0 + (z1 - z0 - .016 * hun) * fr; y = Y + (0. if x < x1 else .0); E = E * np.where((fr > .03) & (fr < .99), 1 - .035 * hun, 1); E = np.where((fr == 1) | (fr == 0), 0, E); Q[x] = (zf, y - E / 2, y + E / 2)
            def lazo(x, corte=None):   # fuga abajo → ataque → fuga arriba
                zf, a, b = Q[x]
                if corte is not None: zz = np.where(zf < corte, zf, corte); k = np.searchsorted(zf, corte); a = np.interp(zz, zf, a); b = np.interp(zz, zf, b); zf = zz
                return np.r_[np.c_[np.full(len(fr), x), a, zf][::-1], np.c_[np.full(len(fr), x), b, zf][1:]]
            def tramo(X, corte=None): return rejilla(np.array([lazo(x, corte) for x in X]), 'tela_ala', False, 1, None, 40)
            def costado(x, corte, sg, z2=None):    # costilla de cierre a la vista
                l = lazo(x) ; n = len(fr); a, b = l[:n][::-1], l[n - 1:]; k = a[:, 2] > corte - .02; aa, bb = a[k], b[k]; return rejilla(np.stack([aa, bb], 1), 'tela_ala', sg, 1)
            if sup:
                L = [tramo(X[X <= X0A]), tramo(X[(X >= X0A) & (X <= X1A)], BIS_AL - .02), tramo(X[X >= X1A])]; zz = X[(X >= X0A) & (X <= X1A)]
                R = np.array([[lazo(x, BIS_AL - .02)[0], lazo(x, BIS_AL - .02)[-1]] for x in zz]); L += [rejilla(R, 'tela_ala', True, 1), costado(X0A, BIS_AL, False), costado(X1A, BIS_AL, True)]
                s.Qs, s.lazo = Q, lazo
                # alerón
                for lado, sg in (('der', 1), ('izq', -1)):
                    n = 'aleron_' + lado; yb = np.mean([np.interp(BIS_AL, Q[x][0], (Q[x][1] + Q[x][2]) / 2) for x in (X0A, X1A)]); s.nodo(n, (sg * .5 * (X0A + X1A), yb, BIS_AL), nom); A = []
                    xs = zz.copy(); xs[0] += .012; xs[-1] -= .012; gf = np.r_[0, .12, .35, .65, 1.] if s.f else V(0, .4, 1)
                    for x, x_ in zip(xs, zz):
                        zf, a, b = Q[x_]; z = BIS_AL + (zf[-1] - BIS_AL) * gf; a, b = np.interp(z, zf, a), np.interp(z, zf, b); c = (a[0] + b[0]) / 2; r = (b[0] - a[0]) / 2 * .96; th = np.radians(np.linspace(-60, 60, 5 if s.f else 3)); nar = np.c_[np.full(len(th), x), c + r * np.sin(th), BIS_AL - .012 * np.cos(th) * 1.]
                        A.append(np.r_[np.c_[np.full(len(gf), x), a, z][::-1], nar, np.c_[np.full(len(gf), x), b, z]])
                    A = np.array(A); P = [rejilla(A, 'tela_ala', False, 1, None, 40)]
                    for k, iv in ((0, 0), (-1, 1)):
                        c = A[k]; o = c[len(gf)+1:len(gf)+2].mean(0)[None]; U = np.r_[c, o]; n_ = len(c); F = np.c_[np.arange(n_ - 1), np.arange(1, n_), np.full(n_ - 1, n_)]; P.append(Pieza(U, U[:, 1:], F if iv else F[:, ::-1], 'tela_ala'))
                    for x in (X0A + .45, X1A - .55):     # palanca de mando sobre el extradós
                        y = np.interp(BIS_AL + .06, Q[zz[0]][0], Q[zz[0]][2]); P += tubo([(x, y - .02, BIS_AL + .05), (x, y + .10, BIS_AL + .035), (x, y + .20, BIS_AL + .02)], [.018, .013, .010], q(6, 4), 'chapa_verde', 1, True, (.55, 1.2)) + (varilla((x, y + .19, BIS_AL + .02), (x, np.interp(BIS_AL - .48, Q[zz[0]][0], Q[zz[0]][2]) + .07, BIS_AL - .48), .006, 5) if s.f else [])
                    s.mete(n, P if sg > 0 else espejo(P)) if sg > 0 else s.mete(n, espejo(s.N['aleron_der']['L']))
                if s.f:
                    for x in (X0A + .45, X1A - .55): y = np.interp(BIS_AL - .48, Q[zz[0]][0], Q[zz[0]][2]); L += caja((x, y + .04, BIS_AL - .48), (.018, .09, .05), 'chapa_verde', .004)
            else:       # raíz recortada contra el fuselaje
                s.Qi = Q; A = np.array([lazo(x) for x in X]); R0 = A[0].copy(); c_, w_, h_, b_ = s.sec(R0[:, 2]); k = (R0[:, 1] - c_) / b_; R0[:, 0] = np.maximum(w_ * np.sqrt(np.clip(1 - k * k, 0, 1)) - .012, .05); L = [rejilla(np.r_[R0[None], A], 'tela_ala', False, 1, None, 40)]
            L.append(costado(X[-1], -9, False))
            s.mete(nom, ambos(L))
    def yala(s, sup, x, z):      # (intradós, extradós) bajo un punto
        Q = s.Qs if sup else s.Qi; k = min(Q, key=lambda a: abs(a - abs(x))); zf, a, b = Q[k]; return np.interp(z, zf, a), np.interp(z, zf, b)
    def cabane(s):     # planchas laterales con ventanas entre el fuselaje y el ala
        q = s.q; z0, z1 = -2.99, -1.86; K = lambda Q: np.array([.95 + (s.yala(1, .25, a)[0] + .012 - .95) * v for a, v in Q])
        ct = np.r_[[(z0 + .0, 1.)], [(z0 + .17 * np.sin(a) ** .8, 1 - v) for a, v in zip(np.linspace(.3, np.pi - .3, q(9, 4)), np.linspace(.08, .92, q(9, 4)))], [(z0 + .02, -.25), (z1, -.25), (z1, 1.)]]; hu = [ovalo((-2.47, .5), .235, .34, q(24, 10), 2.8), ovalo((-2.03, .5), .11, .32, q(18, 8), 3)]; e = hu if s.f else hu[:1]
        fn = lambda Q: (np.c_[.205 + .085 * Q[:, 1], K(Q), Q[:, 0]], np.repeat([uni(V(1, -.19, 0))], len(Q), 0)); s.mete('fuselaje', ambos(placa(ct, e, fn, .03, 'chapa', q(.09, .5))))
        # parabrisas: marcos de tubo y vidrio
        s.nodo('vidrios', (0, 0, 0), 'fuselaje'); a, b = fn(V(V(-1.87, .04), V(-1.87, 1)))[0]; yt = s.yala(1, .25, -1.32)[0]; c, d = V(.27, .775, -1.30), V(.255, yt - .02, -1.36); m1, m2 = a + (c - a) * .5, b + (d - b) * .5
        for p, r in ((a, b), (c, d), (a, c), (b, d), (m1, m2)): s.mete('fuselaje', ambos(varilla(p, r, .0095, q(6, 3), 'chapa_verde', 1)))
        vi = np.array([[a, b], [c, d]]); s.mete('vidrios', ambos([rejilla(vi, 'vidrio')])); k = np.array([[a, b], [a * V(-1, 1, 1), b * V(-1, 1, 1)]]); s.mete('vidrios', rejilla(k, 'vidrio')); s.mete('fuselaje', varilla(b, b * V(-1, 1, 1), .009, q(6, 3), 'chapa_verde', 1))
        if s.f:      # cables cruzados de la cabane
            s.mete('fuselaje', ambos(varilla((.30, s.yala(1, .3, -2.9)[0], -2.9), (.42, .55, -2.9), .005)))
    def montantes(s):    # montante único de chapa, abierto en abanico en los dos extremos
        q = s.q; A = V(4.52, 0, -2.25); B = V(2.68, 0, -2.25); A[1] = s.yala(1, A[0], A[2])[0]; B[1] = s.yala(0, B[0], B[2])[1]; T = V(0, .10, .22, .34, .5, .66, .78, .90, 1.) if s.f else V(0, .24, .76, 1.); an = np.interp(T, [0, .10, .22, .34, .5, .66, .78, .90, 1], [.40, .245, .155, .128, .125, .13, .165, .26, .40]); th = np.interp(T, [0, .2, .5, .8, 1], [.018, .038, .042, .038, .018]); n = q(13, 9); R = []
        t = np.linspace(0, 2 * np.pi, n); d = uni(A - B); nn = uni(np.cross(d, (0, 0, 1)))
        for f, w, e in zip(T, an, th):
            c = B + (A - B) * f; c = c + d * (.0 if 0 < f < 1 else (.02 if f == 1 else -.02)); p = c + (w * np.cos(t))[:, None] * V(0, 0, 1) + (e * np.sin(t) * (1 - .25 * np.cos(t)))[:, None] * nn
            if f in (0, 1): p[:, 1] = [s.yala(int(f), c[0], z)[1 - int(f)] + (.012 if f else -.012) for z in p[:, 2]]
            R.append(p)
        s.nodo('montantes'); s.mete('montantes', ambos([rejilla(np.array(R), 'chapa_verde', False, 1.2, None, 60)])); L = []
        a = lambda sup, x, z: V(x, s.yala(sup, x, z)[0 if sup else 1], z); r = .0055; m = q(4, 3)
        for z in (-2.60, -1.95): L += varilla(a(0, 2.62, z), a(1, .55, z), r, m, 'cable')                          # tirantes de sustentación
        for z in (-2.62, -2.50): L += varilla(V(2.60, s.yala(0, 2.6, z)[0], z), RUEDA + V(.11, .03, .02), .008, m, 'cable')    # dobles, del buje al ala inferior
        L += varilla((.50, .42, -3.02), (.56, s.yala(0, .55, -2.35)[1], -2.35), .005, m, 'cable'); s.mete('montantes', ambos(L))
    # ── cola
    def cola(s):
        q = s.q; s.nodo('cola', (0, 0, 0), 'fuselaje'); n = q(9, 4)
        # deriva: borde de ataque recto y punta redondeada (foto argentina)
        Y = V(.50, .62, .85, 1.1, 1.35, 1.55, 1.68, 1.76, 1.80, 1.822) if s.f else V(.5, .95, 1.55, 1.75, 1.82); le = lambda y: np.interp(y, [.50, .62, 1.55, 1.68, 1.76, 1.80, 1.822], [2.36, 2.50, 3.44, 3.58, 3.68, 3.76, 3.84]); R = []
        for y in Y:
            a = le(y); b = BIS_T - .018; c = b - a; u = (1 - np.cos(np.linspace(0, np.pi / 2, n))); z = a + c * u; e = np.interp(y, [.5, 1.7, 1.822], [.055, .035, .010]) * np.sqrt(u) ** .9; e = np.minimum(e, e[-1]); R.append(np.r_[np.c_[-e[::-1], np.full(n, y), z[::-1]], np.c_[e, np.full(n, y), z][1:]])
        R = np.array(R); s.mete('cola', [rejilla(R, 'tela_cola', True, 1, None, 50), rejilla(np.stack([R[:, 0], R[:, -1]], 1), 'tela_cola', False, 1), rejilla(np.stack([R[-1][:n][::-1], R[-1][n - 1:]], 1), 'tela_cola', True)])
        # timón: contorno medido en la base
        s.nodo('timon', (0, .7, BIS_T), 'cola'); Yb, Zb = s.b.timon(); Y = np.r_[-.272, -.262, -.235, -.19, -.12, -.02, .10, .25, .42, .575, .60, .8, 1.0, 1.2, 1.4, 1.55, 1.67, 1.75, 1.80, 1.828] if s.f else np.r_[-.27, -.2, -.02, .3, .59, 1.0, 1.4, 1.65, 1.80, 1.828]
        borde = lambda y: np.interp(y, np.r_[-.272, -.262, -.235, -.19, -.12, -.02, .10, .25, Yb[Yb > .4]], np.r_[4.10, 4.24, 4.38, 4.50, 4.61, 4.69, 4.735, 4.76, Zb[Yb > .4]]); R = []; cy, w, h, b = s.sec(3.84)
        for y in Y:
            z1 = max(borde(y), BIS_T + .06); k = (y - cy) / (h if y > cy else b); g = max(w * np.sqrt(max(0, 1 - min(1, k * k))), .012) if y < .55 else 0; g = max(g, np.interp(y, [.4, 1.7, 1.828], [.036, .032, .008])); u = V(0, .25, .5, .75, 1) if s.f else V(0, .5, 1); z = BIS_T + .012 + (z1 - BIS_T - .012) * u; e = g * (1 - u ** 1.3) + .004 * (u < 1); na = [(0, y, BIS_T - .006)]; R.append(np.r_[na, np.c_[e, np.full(len(u), y), z], np.c_[-e[::-1], np.full(len(u), y), z[::-1]], na])
        R = np.array(R); R1 = R[:, :len(R[0]) // 2 + 1]; R1 = np.concatenate([R1, R1[:, -1:] * V(0, 1, 1)], 1); M = [rejilla(R1, 'timon', True, 1.3, 'tim', 60)]; M = ambos(M)
        for k, iv in ((0, True), (-1, False)):
            c = R1[k]; M += ambos([rejilla(np.stack([c, c * V(0, 1, 1)], 1), 'timon', iv, 1)])
        s.mete('timon', M)
        if s.f: s.mete('timon', ambos(tubo([(.02, .30, BIS_T + .10), (.15, .30, BIS_T + .04)], [.014, .008], 5, 'chapa_verde'))); s.mete('cola', torno([(.014, 0), (.014, .10), (.030, .10), (.030, .145), (0, .15)], (0, 1.80, BIS_T - .01), (0, 1, 0), 9, 'chapa_verde'))
        # estabilizador y elevadores: planta medida en la base
        ye = .527; xs = V(.10, .30, .55, .80, 1.05, 1.24, 1.345) if s.f else V(.10, .6, 1.345); R = []; f = V(0, .03, .12, .35, .7, 1) if s.f else V(0, .15, 1)
        for x in xs:
            a = np.interp(x, [.1, 1.345], [2.50, 3.52]); b = BIS_E - .016; z = a + (b - a) * f; e = .055 * np.interp(x, [.1, 1.345], [1, .75]) * np.minimum(1, np.sqrt(f / .35)) * np.where(f > .35, 1 - .35 * (f - .35) / .65, 1); R.append(np.r_[np.c_[np.full(len(f), x), ye - e, z][::-1], np.c_[np.full(len(f), x), ye + e, z][1:]])
        R = np.array(R); L = [rejilla(R, 'tela_cola', False, 1, None, 50), rejilla(np.stack([R[:, 0], R[:, -1]], 1), 'tela_cola', True)]; k = len(f); L.append(rejilla(np.stack([R[-1][:k][::-1], R[-1][k - 1:]], 1), 'tela_cola', False))
        L += tubo([(1.02, ye - .04, 3.50), (.16, -.02, 3.30)], .016, q(8, 4), 'chapa_verde', 1, False, (.6, 1.5)); L += varilla((1.05, ye + .04, 3.62), (.02, 1.52, 3.80), .005, q(4, 3), 'cable'); s.mete('cola', ambos(L))
        for lado, sg in (('der', 1), ('izq', -1)):
            n_ = 'elevador_' + lado; s.nodo(n_, (sg * .9, ye, BIS_E), 'cola'); E = []
            X = V(.145, .22, .33, .55, .8, 1.05, 1.25, 1.353, 1.357, 1.5, 1.7, 1.82, 1.90, 1.95, 1.972) if s.f else V(.145, .33, 1.353, 1.357, 1.8, 1.972); R = []; g = V(0, .05, .2, .55, 1) if s.f else V(0, .3, 1)
            for x in X:
                a = BIS_E if x < 1.355 else np.interp(x, [1.357, 1.72, 1.82, 1.90, 1.95, 1.972], [3.52, 3.52, 3.545, 3.61, 3.72, 3.85]); b = np.interp(x, [.145, .22, .33, 1.72, 1.82, 1.90, 1.95, 1.972], [3.95, 4.13, 4.25, 4.25, 4.235, 4.19, 4.10, 3.98]); z = a + (b - a) * g; m0 = .034 if x < 1.355 else .030; e = m0 * np.minimum(1, np.sqrt(g / .2)) * (1 - g ** 1.5) * np.interp(x, [1.8, 1.972], [1, .35]) + .003; e[0] = .018 if x < 1.355 else 0.002; e[-1] = 0; R.append(np.r_[np.c_[np.full(len(g), x), ye - e, z][::-1], np.c_[np.full(len(g), x), ye + e, z]])
            R = np.array(R); j = np.searchsorted(X, 1.355); E = [rejilla(R[:j], 'tela_cola', False, 1, 'e1', 50), rejilla(R[j:], 'tela_cola', False, 1, 'e1', 50)]; k = len(g)
            for c, iv in ((R[0], True), (R[j - 1], False), (R[j], True), (R[-1], False)): E.append(rejilla(np.stack([c[:k][::-1], c[k:]], 1), 'tela_cola', iv))
            if s.f: E += tubo([(.30, ye - .02, BIS_E + .03), (.30, ye - .17, BIS_E + .0)], [.013, .008], 5, 'chapa_verde') + tubo([(.30, ye + .02, BIS_E + .03), (.30, ye + .15, BIS_E)], [.013, .008], 5, 'chapa_verde')
            s.mete(n_, E if sg > 0 else espejo(s.N['elevador_der']['L']))
        if s.f:     # cables de mando
            C = varilla((.30, ye + .145, BIS_E), (.20, .55, 2.75), .003, 3, 'cable') + varilla((.15, .30, BIS_T + .04), (.20, .30, 2.9), .003, 3, 'cable'); s.mete('cola', ambos(C))
        # patín
        s.nodo('patin', (0, -.37, 2.62), 'cola'); s.mete('patin', tubo([(0, -.37, 2.60), (0, -.415, 3.2), (0, -.475, 3.9), (0, -.50, 4.28)], [.026, .030, .030, .026], q(8, 4), 'madera', 1, True, (1.1, .8))); s.mete('patin', caja((0, -.525, 4.20), (.085, .022, .26), 'acero', .006, giro((1, 0, 0), 4))); s.mete('cola', tubo([(0, -.20, 3.80), (0, -.46, 3.83)], .018, q(8, 4), 'acero')); s.mete('patin', caja((0, -.395, 2.95), (.075, .07, .09), 'acero', .008)) if s.f else None
    # ── tren
    def tren(s):
        q = s.q; s.nodo('tren', (0, 0, 0), 'fuselaje'); T = V(0, .15, .35, .6, .85, 1) if s.f else V(0, .35, 1); n = q(13, 9); t = np.linspace(0, 2 * np.pi, n); R = []; a, b = V(.40, -.44, -2.36), V(.93, -1.40, -2.70); d = uni(b - a); nn = uni(np.cross(d, (0, 0, 1)))
        for f in T: w = np.interp(f, [0, .15, .35, .6, 1], [.50, .37, .245, .17, .115]); e = np.interp(f, [0, .35, 1], [.05, .045, .038]); c = a + (b - a) * f; R.append(c + (w * np.cos(t))[:, None] * V(0, 0, 1) + (e * np.sin(t) * (1 - .3 * np.cos(t)))[:, None] * nn)
        R = np.array(R); L = [rejilla(R, 'chapa_verde', False, 1.2, None, 60)]; L += [Pieza(np.r_[R[-1][:-1], R[-1][:-1].mean(0)[None]], np.r_[R[-1][:-1], R[-1][:-1].mean(0)[None]][:, [0, 2]], np.c_[np.roll(np.arange(n - 1), -1), np.arange(n - 1), np.full(n - 1, n - 1)], 'chapa_verde')]
        L[-1].F = L[-1].F if np.cross(*(L[-1].P[L[-1].F[0]][1:] - L[-1].P[L[-1].F[0]][0]))[1] < 0 else L[-1].F[:, ::-1]
        L += tubo([(.90, RUEDA[1], RUEDA[2]), (1.15, RUEDA[1], RUEDA[2])], .028, q(10, 6), 'acero'); L += varilla((.93, -1.38, -2.78), (.05, -.66, -2.80), .006, q(4, 3), 'cable'); s.mete('tren', ambos(L))
        s.mete('tren', tubo([(-.93, RUEDA[1], RUEDA[2]), (.93, RUEDA[1], RUEDA[2])], .030, q(8, 4), 'chapa_verde', 1, False, (.8, 1.7), (0, 1, 0)))
        rb = .067; rr = RR - rb; W = []; m = q(36, 18); a = np.radians(np.linspace(-132, 132, q(12, 7))); W.append(torno(np.c_[rr + rb * np.cos(a), rb * 1.05 * np.sin(a)], (0, 0, 0), (1, 0, 0), m, 'goma'))
        ri = rr + rb * np.cos(a[0]); W.append(torno([(ri + .002, .055), (ri - .022, .042), (ri - .03, 0), (ri - .022, -.042), (ri + .002, -.055)][::-1], (0, 0, 0), (1, 0, 0), m, 'llanta', quiebre=60)); W[-1].F = W[-1].F[:, ::-1]
        W.append(torno([(0, -.075), (.030, -.075), (.034, -.06), (.052, -.045), (.052, .045), (.034, .06), (.030, .085), (0, .088)], (0, 0, 0), (1, 0, 0), q(14, 7), 'acero'))
        if s.f:      # rayos de chapa doble, calados como en la foto del 7
            for k in range(10):
                g = giro((1, 0, 0), 36 * k); r0 = tubo([(0, .045, 0), (0, ri - .02, 0)], [.021, .013], 6, 'llanta', 1, False, (1.3, .8)) if k == 0 else copia(r0_, g); r0_ = r0 if k == 0 else r0_; W += r0
        else: W += [torno([(ri - .02, .001), (.05, .001)], (.0, 0, 0), (1, 0, 0), m, 'rayos', quiebre=5), torno([(.05, -.001), (ri - .02, -.001)], (.0, 0, 0), (1, 0, 0), m, 'rayos', quiebre=5)]
        for lado, sg in (('der', 1), ('izq', -1)): s.nodo('rueda_' + lado, RUEDA * V(sg, 1, 1), 'tren'); s.mete('rueda_' + lado, copia(W, np.diag([sg, 1, 1.]), RUEDA * V(sg, 1, 1)))
    # ── hélice de madera, cono y buje
    def helice(s):
        q = s.q; o = V(0, EJE, 0); s.nodo('helice', (0, EJE, -4.60)); s.mete('helice', torno([(.0, .0), (.045, .0), (.062, .018), (.078, .03), (.10, .05), (.14, .09), (.24, .18), (.33, .27), (.366, .325), (.345, .33), (.0, .30)], o + V(0, 0, -4.755), (0, 0, 1), q(32, 18), 'cono'))
        r = V(.03, .10, .18, .30, .45, .65, .85, 1.05, 1.22, 1.34, 1.41, 1.44) if s.f else V(.05, .3, .75, 1.2, 1.44); c = np.interp(r, [0, .18, .3, .45, .65, .85, 1.05, 1.22, 1.34, 1.41, 1.44], [.13, .15, .165, .20, .235, .24, .215, .175, .125, .075, .025]); e = np.interp(r, [0, .1, .18, .3, .45, .65, 1.05, 1.44], [.135, .135, .115, .085, .058, .040, .022, .006]); g = np.arctan2(.95, np.maximum(r, .12) * 2 * np.pi * .8); g = np.minimum(g, np.radians(60)); n = q(15, 7); R = []
        t = np.linspace(0, 2 * np.pi, n)
        for ri, ci, ei, gi in zip(r, c, e, g): u = ci / 2 * np.cos(t); v = ei / 2 * np.sin(t) * (1 + .25 * np.cos(t)); x = u * np.cos(gi) + v * np.sin(gi); z = u * np.sin(gi) - v * np.cos(gi); R.append(np.c_[-x, np.full(n, ri), z])
        R = np.array(R); H = [rejilla(R, 'madera_helice', True, 1.2, None, 70)]; k = R[-1]; H.append(Pieza(np.r_[k[:-1], k[:-1].mean(0)[None]], k[np.r_[:n - 1, 0]][:, [0, 2]], np.c_[np.roll(np.arange(n - 1), -1), np.arange(n - 1), np.full(n - 1, n - 1)], 'madera_helice')); H[-1].F = H[-1].F if np.cross(*(H[-1].P[H[-1].F[0]][1:] - H[-1].P[H[-1].F[0]][0]))[1] > 0 else H[-1].F[:, ::-1]
        H = copia(H, t=(0, EJE, -4.62)); s.mete('helice', H + copia(H, np.diag([-1., -1, 1]), (0, 2 * EJE, 0)))
        if s.f:
            s.mete('helice', torno([(0, -.012), (.020, -.012), (.024, 0), (.07, .004), (.07, .02)], o + V(0, 0, -4.757), (0, 0, 1), 16, 'acero')); b = torno([(0, -.014), (.008, -.014), (.008, .01)], (0, .052, -4.752), (0, 0, 1), 6, 'acero'); s.mete('helice', [b.mueve(giro((0, 0, 1), 45 * k), o) for k in range(8)])
    # ── Lorraine-Dietrich 12Eb: tres bancadas de cuatro a 60°
    def motor(s):
        q = s.q; s.nodo('motor', (0, EJE, -3.75), 'fuselaje'); o = V(0, EJE, 0); z0, z1 = -4.28, -3.28; L = []
        if s.f:
            L.append(torno([(0, 0), (.075, 0), (.085, .05), (.15, .07), (.19, .12), (.20, .2), (.20, .94), (.17, 1.0), (0, 1.0)], o + V(0, 0, z0 - .06), (0, 0, 1), 20, 'aluminio')); L += caja(o + V(0, -.20, -3.76), (.26, .24, .92), 'aluminio', .04)
            L += [torno([(.20, 0), (.225, .004), (.225, .022), (.20, .026)], o + V(0, 0, z), (0, 0, 1), 20, 'aluminio') for z in (-4.06, -3.82, -3.58, -3.36)]; L += tubo([o + V(0, -.02, -3.27), o + V(0, -.02, -3.16)], .10, 14, 'aluminio')
            CZ = (-4.17, -3.95, -3.69, -3.47); J = []
            for z in CZ: J += [torno([(.083, .10), (.083, .20), (.070, .205), (.070, .245), (.078, .25), (.078, .50), (.072, .52)], (0, 0, z), (0, 1, 0), 16, 'camisa')] if z == CZ[0] else [J[0].mueve(t=(0, 0, z - CZ[0]))]
            J += caja((0, .545, -3.82), (.15, .07, .90), 'aluminio', .012) + caja((0, .605, -3.82), (.095, .065, .86), 'aluminio', .025); J += [b for z in np.linspace(-4.22, -3.42, 7) for sx in (-1, 1) for b in caja((sx * .058, .592, z), (.022, .022, .03), 'acero', .004)] + tubo([(0, .605, -4.25), (0, .605, -4.29), (0, .50, -4.30), (0, .20, -4.27)], .018, 8, 'laton')
            for z in CZ:      # bujías y cables, admisión por un lado
                J += tubo([(-.075, .46, z), (-.105, .475, z)], .010, 6, 'laton', .6) + tubo([(-.105, .475, z), (-.14, .46, z + .03), (-.135, .40, z + .05), (-.12, .34, -3.55)], .0045, 4, 'goma', .5, False); J += tubo([(-.06, .535, z), (-.115, .53, z), (-.135, .50, z)], .022, 7, 'aluminio', .8)
            J += tubo([(-.137, .495, -4.20), (-.137, .495, -3.44)], .026, 9, 'aluminio') + tubo([(-.137, .49, -3.80), (-.145, .42, -3.80), (-.13, .33, -3.80)], .030, 9, 'aluminio') + tubo([(0, .44, -4.10), (.0, .30, -4.30), (0, .20, -4.30)], .012, 6, 'goma', .6)
            for g, sx in ((0, 1), (60, 1), (-60, -1)):
                M = giro((0, 0, 1), -g) @ np.diag([sx, 1, 1.]); K = copia(J, M, o); L += K
                for z, zp in zip(CZ, (-4.062, -3.978, -3.622, -3.538)):      # colectores hasta la boca del capó
                    zb_ = -4.02 if zp < -3.8 else -3.58; p = (s.pm(zb_, np.radians(83)) * V(sx, 1, 1) if g else s.pm(zb_, np.radians(30)) + V(0, .012, 0)) + V(0, 0, zp - zb_); n = V(sx, .05, 0) if g else V(.62, .78, 0); a = o + M @ V(.06, .525, z); b = o + M @ V(.095, .455, z * .5 + zp * .5); L += tubo([a, b, p - uni(n) * .06, p - uni(n) * .005], [.027, .029, .031, .031], 8, 'escape', .8)
            for sx in (-1, 1): L += tubo([(sx * .09, EJE + .02, -3.24), (sx * .09, EJE + .02, -3.08)], .05, 10, 'magneto') + tubo([(sx * .17, EJE - .05, -4.05), (sx * .30, .0, -3.5), (sx * .33, -.02, -3.0)], .018, 7, 'acero') + tubo([(sx * .17, EJE - .16, -3.9), (sx * .28, -.2, -3.45), (sx * .30, -.28, -3.0)], .016, 7, 'acero')
            L += tubo([(.0, -.06, -3.45), (.0, -.20, -3.40), (.06, -.34, -3.40)], .032, 8, 'goma') + caja((0, -.02, -3.16), (.13, .14, .10), 'aluminio', .015); L += [rejilla(np.stack([s.pf(-3.045, np.linspace(0, 2 * np.pi, 49), r) for r in (.999, .001)]), 'aluminio', False, .5)]
        else: L = [disco(o + V(0, 0, -4.35), (0, 0, -1), .36, 10, 'hollin', .4), rejilla(np.stack([s.pf(-3.045, np.linspace(0, 2 * np.pi, 9), r) for r in (.9, .001)]), 'hollin', False, .2)]; L[0].F = L[0].F if s.cara(L[0])[2] < 0 else L[0].F[:, ::-1]
        s.mete('motor', L)
    def cara(s, p): a = p.P[p.F]; return np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]).sum(0)
    # ── armas del A.2
    def vickers(s):
        q = s.q; s.nodo('ametralladora_fija', (-.30, .845, -2.2), 'fuselaje'); c = V(-.30, .845, 0); L = []; n = q(12, 6)
        L += caja(c + V(0, -.145, -2.72), (.075, .15, .20), 'chapa', q(.008, 0)) + caja(c + V(0, -.11, -2.86), (.03, .18, .05), 'acero', 0) + caja(c + V(0, -.12, -2.40), (.03, .16, .05), 'acero', 0)
        if s.f:
            L += caja(c + V(-.052, .0, -2.72), (.035, .045, .10), 'laton', .004) + tubo([c + V(0, .065, -3.20), c + V(0, .105, -3.20)], .004, 5, 'acero') + tubo([c + V(.022 * np.cos(a), .118 + .022 * np.sin(a), -2.40) for a in np.linspace(0, 2 * np.pi, 15)], .0028, 5, 'acero', 1, False) + tubo([c + V(0, .06, -2.40), c + V(0, .096, -2.40)], .004, 5, 'acero')
            for k in range(8):    # ranuras de la camisa: el arma de avión se enfría con aire
                for z in np.arange(-3.16, -2.78, .062): L += caja(c + giro((0, 0, 1), 45 * k + 22.5) @ V(0, .0480, 0) + V(0, .0212, z), (.013, .0035, .040), 'goma', 0, giro((0, 0, 1), 45 * k + 22.5))
            s.A.append(('vickers', 'vickers', 'ametralladora_fija', c + V(0, 0, -3.33), 0))
        else: L += [torno([(0, 0), (.019, 0), (.019, .05)], c + V(0, 0, -3.33), (0, 0, 1), 6, 'arma'), torno([(0, 0), (.040, 0), (.049, .03), (.049, .57), (.03, .59)], c + V(0, .021, -3.28), (0, 0, 1), 8, 'arma')] + caja(c + V(0, .010, -2.50), (.045, .095, .42), 'arma', 0)
        s.mete('ametralladora_fija', L)
    def lewis(s, c):    # de esta versión propia solo se usan los tambores de repuesto de la cabina
        q = s.q; n = q(10, 5); L = [torno([(.0, .012), (.006, .012), (.008, 0), (.014, 0), (.014, .06), (.011, .07), (.013, .30), (.016, .56), (.02, .60)], c + V(0, 0, -.80), (0, 0, 1), n, 'arma')]; L += caja(c + V(0, -.004, -.03), (.050, .078, .36), 'arma', q(.008, 0)) + tubo([c + V(0, -.034, -.62), c + V(0, -.034, -.2)], .011, q(8, 4), 'arma')
        L += [torno([(.0, .062), (.05, .060), (.108, .052), (.112, .045), (.112, .006), (.100, .0), (.0, .0)][::-1], c + V(0, .042, -.03), (0, 1, 0), q(22, 9), 'tambor')]
        if s.f:
            r = L[-1]; L += [b.mueve(giro((0, 1, 0), 24 * k), c + V(0, .042, -.03)) for b in [caja((.075, .0575, 0), (.055, .006, .008), 'tambor', .002, giro((0, 0, 1), -8))[0]] for k in range(15)]
            L += tubo([c + V(0, .104, -.03), c + V(0, .118, -.03)], .018, 9, 'arma') + tubo([c + V(-.035, -.03, .17), c + V(-.035, .03, .235), c + V(.035, .03, .235), c + V(.035, -.03, .17)], .009, 7, 'arma') + tubo([c + V(0, -.04, .06), c + V(0, -.115, .085)], [.014, .016], 7, 'madera') + caja(c + V(0, .055, .135), (.008, .05, .012), 'acero', .002) + tubo([c + V(0, .012, -.72), c + V(0, .055, -.72)], .004, 5, 'acero')
            L += [torno([(.0145, 0), (.019, .004), (.019, .012), (.0145, .016)], c + V(0, 0, z), (0, 0, 1), 9, 'arma') for z in (-.70, -.42)]
        return L
    def miras(s, c):     # anillo atrás y veleta adelante, como en la foto del artillero (Boletín DEH 4/2014, p. 31)
        if not s.f: return []
        a = np.linspace(0, 2 * np.pi, 17); L = tubo([c + V(0, .01, -.24), c + V(0, .105, -.24)], .0045, 6, 'acero') + [tubo([c + V(R * np.cos(k), .135 + R * np.sin(k), -.24) for k in a], .0028, 5, 'acero', 1, False)[0] for R in (.030, .008)] + [p for g in (45, 135, 225, 315) for p in tubo([c + V(.008 * np.cos(np.radians(g)), .135 + .008 * np.sin(np.radians(g)), -.24), c + V(.03 * np.cos(np.radians(g)), .135 + .03 * np.sin(np.radians(g)), -.24)], .0016, 4, 'acero')]
        # delantera: poste fino, más delgado arriba, con una perlita (foto del Boletín n.º 4, p. 31)
        return L + caja(c + V(0, .006, -.76), (.022, .022, .034), 'arma', .004) + tubo([c + V(0, .012, -.76), c + V(0, .07, -.76), c + V(0, .131, -.76)], [.0042, .0032, .0018], 8, 'acero') + [torno([(0, -.0046), (.0032, -.0032), (.0046, 0), (.0032, .0032), (0, .0046)], c + V(0, .135, -.76), (0, 1, 0), 10, 'acero')]
    def torreta(s):      # anillo Scarff: aro giratorio, arco de elevación y dos Lewis
        q = s.q; yc, zc = .895, .25; r = .41; m = q(36, 14); aro = lambda R_, y, rr, k=5, a0=0, a1=360: tubo([(R_ * np.sin(a), y, zc + R_ * np.cos(a)) for a in np.radians(np.linspace(a0, a1, m + 1))], rr, k, 'acero', 1, False)
        F = [torno([(r + .035, -.03), (r + .045, -.01), (r + .03, .004), (r - .03, .004), (r - .045, -.02), (r - .03, -.03), (r + .035, -.03)], (0, yc, zc), (0, 1, 0), m, 'chapa_verde')]; s.mete('fuselaje', F)
        for a in ((40, 90, 140, 220, 270, 320) if s.f else (90, 270)):
            g = np.radians(a); p = V(r * np.sin(g), yc - .02, zc + r * np.cos(g)); w = float(s.sec(p[2])[1]); x = min(abs(p[0]), w * .93); cy, _, h, _ = s.sec(p[2]); y = cy + h * np.sqrt(max(0, 1 - (x / w) ** 2)); s.mete('fuselaje', varilla(p, (x * np.sign(p[0]) * .92, y - .06, p[2]), .012, q(6, 3), 'chapa_verde', 1))
        s.nodo('torreta', (0, yc, zc), 'fuselaje'); T = aro(r, yc + .02, .017, q(8, 4))
        piv = V(0, yc + .05, zc - .02); ang = np.radians(np.linspace(0, 180, q(15, 7))); ar = lambda el: [(r * .97 * np.cos(a), piv[1] + .30 * np.sin(a) * np.sin(el), piv[2] + .36 * np.sin(a) * np.cos(el)) for a in ang]     # arco que sube o baja las armas
        T += tubo(ar(np.radians(24)), .013, q(7, 4), 'acero', 1) + [p for sx in (-1, 1) for p in caja((sx * r * .97, piv[1] - .005, piv[2]), (.045, .085, .10), 'acero', q(.01, 0)) + (tubo([(sx * r * .97, piv[1] + .02, piv[2] + .05), (sx * r * .8, piv[1] + .10, piv[2] + .25)], .006, 5, 'acero') if s.f else [])]
        s.mete('torreta', T); top = V(0, piv[1] + .30 * np.sin(np.radians(24)), piv[2] + .36 * np.cos(np.radians(24))); s.nodo('ametralladoras', top, 'torreta')
        # Las armas miran a popa con la torreta en cero: el giro de la torreta las lleva a los lados
        h = .085; W = [] if s.f else s.lewis(V(0, h, .0)) + caja((0, h - .085, .05), (.026, .10, .04), 'madera', 0) + tubo([(0, h - .05, .285), (0, h + .06, .275)], .017, 5, 'madera') + caja((0, h, .20), (.03, .05, .16), 'arma', 0); A = caja((0, .03, 0), (.30, .028, .07), 'acero', q(.006, 0)) + tubo([(0, -.02, 0), (0, .03, 0)], .022, q(10, 5), 'acero') + [p for sx in (-1, 1) for p in tubo([(sx * .125, .03, 0), (sx * .125, h - .02, 0)], .014, q(8, 4), 'acero') + s.miras(V(sx * .125, h, -.02)) + copia(W, t=(sx * .125, 0, 0))]
        for n, sx in s.f * (('lewis_izq', 1), ('lewis_der', -1)): s.A.append((n, 'lewis', 'ametralladoras', top + V(sx * .125, h, .02), 180))
        s.mete('ametralladoras', copia(A, np.diag([-1., 1, -1]), top)); s.nodo('punto_boca_torreta', top + V(0, h, .82), 'ametralladoras')
    def bombas(s):     # lanzabombas exterior bajo el ala inferior: nodo aparte, se oculta entero
        q = s.q; s.nodo('portabombas', (0, -.6, -2.2), 'ala_inferior'); n = q(12, 6); B = [torno([(0, -.30), (.014, -.295), (.030, -.25), (.043, -.18), (.050, -.10), (.050, .08), (.046, .09), (.046, .14), (.030, .22), (.018, .30), (0, .305)], (0, 0, 0), (0, 0, 1), n, 'bomba')]
        for k in range(4): B += caja((0, .030, .245), (.004, .058, .12), 'bomba', 0) if k == 0 else copia(B[1:2], giro((0, 0, 1), 90 * k))
        if s.f: B += [torno([(.051, 0), (.0535, .004), (.0535, .022), (.051, .026)], (0, 0, -.04), (0, 0, 1), 12, 'acero'), torno([(.056, .0), (.058, 0), (.058, .075), (.056, .075), (.056, 0)], (0, 0, .23), (0, 0, 1), 16, 'bomba', quiebre=30)]; B += [torno([(0, -.045), (.012, -.04), (.016, 0)], (0, 0, -.30), (0, 0, 1), 8, 'laton')]
        j = 0
        for lado, sg in (('izq', -1), ('der', 1)):
            for x in (1.45, 1.85):
                yl = s.yala(0, x, -2.25)[0]; j += 1; c = V(sg * x, yl - .17, -2.25); R = [p for z in (-2.45, -2.05) for p in tubo([(sg * x, s.yala(0, x, z)[0] + .02, z), (sg * x, yl - .09, z)], .012, q(6, 3), 'acero', .7)] + caja((sg * x, yl - .10, -2.25), (.05, .035, .62), 'chapa_verde', q(.006, 0)); s.mete('portabombas', R); s.nodo(f'bomba_{j}', c, 'portabombas'); s.mete(f'bomba_{j}', copia(B, t=c)); s.nodo(f'punto_bomba_{j}', c, 'portabombas')
    # ── cabinas
    def cabinas(s):
        if not s.f:
            s.mete('fuselaje', caja((0, .60, -1.50), (.44, .26, .02), 'tablero', 0) + caja((0, .05, -.72), (.42, .60, .06), 'cuero', 0) + caja((0, -.05, -.92), (.42, .08, .40), 'cuero', 0)); return
        I = []; ts = np.radians(np.linspace(-63, 63, 21)); ct = s.pf(-1.50, ts, .955)[:, :2]; I += placa(np.r_[ct, [(ct[-1, 0], .455), (ct[0, 0], .455)]], (), lambda Q: (np.c_[Q, np.full(len(Q), -1.50)], np.repeat([V(0, 0, 1)], len(Q), 0)), .018, 'tablero', .2, 2.5) + tubo(s.pf(-1.485, ts[3:-3], .94), .010, 6, 'cuero', 1)
        for x, y, r in ((-.24, .655, .048), (-.12, .655, .048), (0, .655, .055), (.12, .655, .048), (.24, .655, .048), (-.18, .535, .04), (-.06, .535, .04), (.06, .535, .04), (.18, .535, .04)): I += [torno([(r + .004, 0), (r + .006, .010), (r, .012), (r - .003, .004)], (x, y, -1.491), (0, 0, 1), 16, 'laton', 1)]
        # asiento del piloto: cubo de chapa con almohadón
        t = np.linspace(-np.pi * .5, np.pi * .5, 11); seat = [[(.22 * np.sin(a) * (1 + .05 * f), -.12 + f * (.52 if abs(a) < 1 else .30), -.90 + .20 * np.cos(a) * 1. + .04 * f) for a in t] for f in (0, .5, 1)]; P = rejilla(np.array(seat), 'aluminio', False, 1, None, 50); P2 = Pieza(P.P * V(.97, 1, 1) - V(0, 0, .006), P.U, P.F[:, ::-1], 'cuero', 1, None, 50); bo = np.r_[np.array(seat)[:, 0], np.array(seat)[2, 1:], np.array(seat)[1::-1, -1]]; bo = np.stack([bo, bo * V(.97, 1, 1) - V(0, 0, .006)], 1); I += [P, P2, rejilla(bo, 'cuero'), rejilla(bo, 'cuero', True)] + caja((0, -.10, -.92), (.40, .07, .38), 'cuero', .025); I += [p for x in (-.16, .16) for z in (-1.05, -.78) for p in varilla((x, -.35, z), (x, -.12, z), .012, 6, 'acero', .6)]
        for sx in (-1, 1): I += tubo([(sx * .12, .36, -.715), (sx * .11, .30, -.77), (sx * .10, .02, -.80)], .016, 4, 'lona', 1, False, (1.6, .25))
        I += tubo([(0, -.34, -1.20), (0, -.10, -1.20), (0, .18, -1.17)], .014, 8, 'acero') + tubo([(0, .18, -1.17), (0, .30, -1.155)], [.019, .017], 8, 'goma'); a = np.linspace(0, 2 * np.pi, 13); I += tubo([(.035 * np.cos(k), .24 + .05 * np.sin(k), -1.155) for k in a], .006, 5, 'acero', 1, False)
        I += tubo([(-.26, -.27, -1.44), (.26, -.27, -1.44)], .017, 8, 'acero') + tubo([(0, -.35, -1.44), (0, -.25, -1.44)], .02, 8, 'acero') + [p for x in (-.22, .22) for p in caja((x, -.24, -1.44), (.10, .03, .05), 'cuero', .006)]
        I += caja((-.37, .30, -1.12), (.03, .07, .20), 'acero', .008) + [p for k, c in ((0, 'laton'), (.05, 'goma')) for p in tubo([(-.35, .30, -1.14 + k), (-.335, .42, -1.18 + k)], .006, 6, 'acero') + tubo([(-.335, .415, -1.18 + k), (-.335, .445, -1.19 + k)], .014, 8, c)] + tubo([(.37, .25, -1.28), (.345, .25, -1.28)], .10, 18, 'acero') + tubo([(.345, .33, -1.28), (.30, .33, -1.28)], .010, 7, 'madera')
        # larguerillos y cuadernas a la vista
        for z in (-1.35, -.62, -.16, .62): I += tubo([s.pf(z, k, .93) for k in np.radians(np.linspace(62, 298, 19))], .012, 5, 'duraluminio', .6, False)
        for g in (72, 105, 135): I += [p for sx in (-1, 1) for p in tubo([s.pf(z, np.radians(sx * g), .93) for z in np.linspace(-1.85, .9, 8)], .010, 5, 'duraluminio', .5, False)]
        # puesto del observador: banqueta, tambores de repuesto, máquina fotográfica y aparato de radio
        I += caja((0, .02, .55), (.36, .05, .26), 'cuero', .018) + tubo([(0, -.35, .55), (0, 0, .55)], .022, 8, 'acero'); T = [p for p in s.lewis(V(0, 0, 0)) if p.tipo == 'tambor']
        for sx in (-1, 1):
            for z in (.05, .32): I += copia(T, giro((0, 0, 1), -sx * 84), (sx * .30, .28, z + .03)); I += tubo([(sx * .30, .28, z), (sx * .41, .28, z)], .016, 7, 'acero')
        I += caja((0, .22, -.16), (.38, .30, .14), 'madera', .01) + [p for x in (-.11, 0, .11) for p in [torno([(.030, 0), (.030, .012), (0, .016)], (x, .28, -.09), (0, 0, 1), 12, 'goma')]] + caja((.18, -.24, .22), (.20, .22, .22), 'goma', .012); s.mete('fuselaje', I)
    def numeros(s):      # calcos aparte: un solo material; se cambia con map.offset.x (ver LEEME)
        s.nodo('numero', (0, 0, 0), 'fuselaje'); H, W = .62, .62 * .80; zc = 1.80; n = s.q((7, 9), (3, 5)); cy, w, h, b = s.sec(zc); L = []
        for sg in (1, -1):
            U = np.linspace(0, 1, n[0]); Vv = np.linspace(0, 1, n[1]); t0 = np.radians(90); R = float(h + b) / 2 * 1.0; P, T = [], []
            for u in U:      # u crece hacia la derecha de quien lo mira desde afuera
                for v in Vv: z = zc + (W * (.5 - u) if sg > 0 else W * (u - .5)); y = .09 + H * (v - .5); c_, w_, h_, b_ = s.sec(z); k = (y - c_) / (h_ if y > c_ else b_); P.append((sg * (w_ * np.sqrt(1 - k * k) + s.q(.005, .010)), y, z)); T.append((u, 1 - v))
            i = (np.arange(n[0] - 1)[:, None] * n[1] + np.arange(n[1] - 1)).ravel(); F = np.r_[np.c_[i, i + n[1], i + n[1] + 1], np.c_[i, i + n[1] + 1, i + 1]]; q = Pieza(P, T, F, 'numero', 1); q.F = q.F if s.cara(q)[0] * sg > 0 else q.F[:, ::-1]; L.append(q)
        s.mete('numero', L); s.nodo('numero_ala', (0, 0, 0), 'ala_superior')      # número sobre el ala, legible desde atrás
        L = []
        for xc in (-1.55, 1.55):
            P, T = [], []; hh, ww = .80, .64; zf = np.linspace(-2.45, -2.45 + hh, n[1]); xx = np.linspace(xc - ww / 2, xc + ww / 2, n[0])
            for u, x in zip(np.linspace(0, 1, n[0]), xx):
                for v, z in zip(np.linspace(0, 1, n[1]), zf): P.append((x, s.ysup(x, z) + s.q(.006, .012), z)); T.append((u, v))
            i = (np.arange(n[0] - 1)[:, None] * n[1] + np.arange(n[1] - 1)).ravel(); F = np.r_[np.c_[i, i + n[1], i + n[1] + 1], np.c_[i, i + n[1] + 1, i + 1]]; q = Pieza(P, T, F, 'numero', 1); q.F = q.F if s.cara(q)[1] > 0 else q.F[:, ::-1]; L.append(q)
        s.mete('numero_ala', L)
    def ysup(s, x, z): k = np.array(sorted(s.Qs)); i = np.clip(np.searchsorted(k, abs(x)), 1, len(k) - 1); a, b = k[i - 1], k[i]; f = (abs(x) - a) / (b - a); g = lambda c: np.interp(z, s.Qs[c][0], s.Qs[c][2]); return g(a) * (1 - f) + g(b) * f

def reposo():     # ángulo de tres puntos: ruedas y patín tocan el suelo a la vez
    r = V(RUEDA[1], RUEDA[2]); p = V(-.5545, 4.32); h = lambda a: (p[0] * np.cos(a) - p[1] * np.sin(a)) - (r[0] * np.cos(a) - r[1] * np.sin(a) - RR); a = brentq(h, 0, .4); return a, r[0] * np.cos(a) - r[1] * np.sin(a) - RR
if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('--base', required=True); a.add_argument('--salida', default=os.path.join(AQUI, '..', 'recursos', 'breguet_xix')); a.add_argument('--boceto', action='store_true'); a.add_argument('--solo'); a.add_argument('--armas', required=True, help='carpeta con t92.glb y vjan.glb'); g = a.parse_args(); os.makedirs(g.salida, exist_ok=True); base = Base(g.base); an, suelo = reposo(); print('cola abajo %.2f°' % np.degrees(an))
    for nom, fino, tam in (('breguet_xix_arg', True, 1024 if g.boceto else 4096), ('breguet_xix_arg_l', False, 512 if g.boceto else 2048)):
        if g.solo and (g.solo == 'g') != fino: continue
        av = Avion(base, fino); L = lamina(av, tam, fino); escribe(av, L, os.path.join(g.salida, nom + '.glb'), an, suelo, V(0, .0, -2.30), carga(g.armas) if fino else {})
