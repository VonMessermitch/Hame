"""Dos Vickers de ficción con Bofors de 40 mm: «de asalto» (torre cerrada, faldones, ametralladora en el casco) y «antiaéreo» (torre abierta). Regenera recursos/vickers_bofors.
     MESHOPT=carpeta/meshoptimizer python3 tools/vickers_bofors.py --escaneo bofors.glb [--solo asalto|antiaereo|bofors] [--liviano] [--tubo 1.72]
   Casco, rodaje y ametralladora: modelos/vickers33.glb (Jonas Prunskus, CC BY 4.0). El Bofors L/60 es superficie propia medida sobre el escaneo «Mobile Anti Aircraft Gun 40mm» de artfletch
   (CC BY 4.0, sketchfab.com/3d-models/2ca7a58415fb472399716013d4d34785); --escaneo repite la medición y frena si no coincide. El tubo de asalto con freno de boca es inventado.
   Marco: metros, y arriba, frente a +z, izquierda del tanque en +x: el mismo del vickers33.glb."""
import argparse, json, os, struct, sys
import numpy as np
from PIL import Image
from breguet_xix_malla import V, uni, Pieza, copia, espejo, ambos, giro, base_de, rejilla, torno, tubo, caja, placa, denso, dentro, triangula
from breguet_xix_armas import lee, corta
import vickers_bofors_piel as piel
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI); FINO = True; X, Y, Z = np.eye(3); ZT = -.20; TUBOS = dict(corto=1.72, medio=2.12, largo=2.80)
n_ = lambda f, l: f if FINO else l
CRED = '«Vickers M1933» de Jonas Prunskus (https://sketchfab.com/3d-models/vickers-m1933-af01a2296b6b448aa3c83c5554b59c62, CC BY 4.0), modificado'
CREDB = 'Bofors 40 mm medido sobre «Mobile Anti Aircraft Gun 40mm» de artfletch (https://sketchfab.com/3d-models/2ca7a58415fb472399716013d4d34785, CC BY 4.0)'

# ---------- sólidos
def orejas(p):
    i = list(range(len(p))); F = []; z = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    while len(i) > 3:
        for k in range(len(i)):
            a, b, c = i[k - 1], i[k], i[(k + 1) % len(i)]
            if z(p[a], p[b], p[c]) <= 1e-12: continue
            if any(z(p[a], p[b], p[q]) > -1e-12 and z(p[b], p[c], p[q]) > -1e-12 and z(p[c], p[a], p[q]) > -1e-12 for q in i if q not in (a, b, c)): continue
            F.append((a, b, c)); i.pop(k); break
        else: F += [(i[0], i[k], i[k + 1]) for k in range(1, len(i) - 1)]; return F
    return F + [tuple(i)]
def extr(pol, o, u, v, e, tipo, b=.003, den=1., q=20):   # prisma de canto matado: polígono en (u, v), espesor e hacia u×v
    p = np.asarray(pol, float); o, u, v = V(*o), V(*u), V(*v); w = np.cross(u, v); k = len(p)
    if sum(p[i - 1, 0] * p[i, 1] - p[i, 0] * p[i - 1, 1] for i in range(k)) < 0: p = p[::-1]
    a = lambda Q, h: o + Q[:, :1] * u + Q[:, 1:] * v + h * w; F = np.array(orejas(p)); L = []; b = min(b, e * .45) if FINO or b > .01 else 0
    if b: d = uni(np.roll(p, -1, 0) - p); n1 = np.c_[d[:, 1], -d[:, 0]]; n0 = np.roll(n1, 1, 0); r = p - (n0 + n1) / np.maximum(1 + (n0 * n1).sum(1), .35)[:, None] * b
    else: r = p
    g = object(); c = lambda Q: np.r_[Q, Q[:1]]; L += [Pieza(a(r, 0), p, F[:, ::-1], tipo, den, g, 50), Pieza(a(r, e), p, F, tipo, den, g, 50)]
    if b: L += [rejilla(np.stack([a(c(r), 0), a(c(p), b)]), tipo, False, den, g, 50), rejilla(np.stack([a(c(p), e - b), a(c(r), e)]), tipo, False, den, g, 50)]
    return L + [rejilla(np.stack([a(c(p), b), a(c(p), e - b)]), tipo, False, den, None, q)]
perfil = lambda pol, x0, x1, tipo='arma', b=.003, den=1., q=20: extr(pol, (max(x0, x1), 0, 0), Z, Y, abs(x1 - x0), tipo, b, den, q)    # polígono (z, y) estirado en x
def cil(a, b, r, tipo, n=16, r1=None, den=1., bis=.0):      # cilindro macizo; bis: canto redondeado
    a, b = V(*a), V(*b); l = np.linalg.norm(b - a); r1 = r if r1 is None else r1; n = n_(n, max(6, n // 2)); pf = [(0, 0), (r, 0), (r1, l), (0, l)] if not bis else [(0, 0), (r - bis, 0), (r, bis), (r1, l - bis), (r1 - bis, l), (0, l)]
    B = base_de(b - a); t = np.linspace(0, 2 * np.pi, n + 1)[:-1]; L = [torno(pf[1:-1], a, b - a, n, tipo, den)]
    for q, h, k in ((pf[1][0], 0, -1), (pf[-2][0], l, 1)): Q = np.r_[q * np.c_[np.cos(t), np.sin(t)], [[0, 0]]]; i = np.arange(n); F = np.c_[i, (i + 1) % n, np.full(n, n)]; L.append(Pieza(a + Q @ B[:, :2].T + B[:, 2] * h, Q, F if k > 0 else F[:, ::-1], tipo, den))
    return L
def anillo(o, eje, R, r, tipo, n=24, m=6, den=1.): B = base_de(eje); t = np.linspace(0, 2 * np.pi, n_(n, max(8, n // 2)) + 1); return tubo(V(*o) + R * (np.cos(t)[:, None] * B[:, 0] + np.sin(t)[:, None] * B[:, 1]), r, n_(m, 3), tipo, den, False)
HEX = torno([(.0125, 0), (.0116, .0085), (0, .0098)], (0, 0, 0), Z, 6, 'perno', 1.6, quiebre=30); REM = torno([(.0095, 0), (.0072, .0048), (0, .0066)], (0, 0, 0), Z, 6, 'perno', 1.6, quiebre=70)
def perno(p, n, e=1., que=None): return [(que or HEX).mueve(base_de(n) * e, V(*p))] if FINO else []
def hilera(a, b, n, paso, e=1., que=None, borde=.0): a, b = V(*a), V(*b); l = np.linalg.norm(b - a) - 2 * borde; k = max(1, int(round(l / paso))); d = uni(b - a); return [q for i in range(k + 1) for q in perno(a + d * (borde + l * i / k), n, e, que)]
def cordon(*p, r=.007): return tubo([V(*q) for q in p], r, 5, 'soldadura', .8, False) if FINO else []
class Muro:       # cuadrilátero visto de afuera: a b abajo, c d arriba; el espesor va hacia adentro
    def __init__(s, a, b, c, d, esp=.02, tipo='chapa', huecos=(), den=1.):
        a, b, c, d = (V(*q) for q in (a, b, c, d)); s.o = (a + b) / 2; s.u = uni(b - a); s.w = uni(np.cross(b - a, d - a)); s.v = np.cross(s.w, s.u); s.p = np.array([((q - s.o) @ s.u, (q - s.o) @ s.v) for q in (a, b, c, d)]); s.esq = (a, b, c, d)
        if len(huecos): f = lambda Q: (s.o + Q[:, :1] * s.u + Q[:, 1:] * s.v - s.w * esp / 2, np.repeat(s.w[None], len(Q), 0)); s.L = placa(s.p, huecos, f, esp, tipo, n_(.12, .5), den)
        else: s.L = extr(s.p, s.o - s.w * esp, s.u, s.v, esp, tipo, .003, den)
    def en(s, x, y, h=0.): return s.o + x * s.u + y * s.v + h * s.w
    def M(s): return np.stack([s.u, s.v, s.w], 1)
    def remaches(s, ins=.028, paso=.085, e=1., lados=(0, 1, 2, 3), que=None):
        q = s.p; c = q.mean(0); r = np.array([p + np.sign(c - p) * ins for p in q]); return [b for i in lados for b in hilera(s.en(*r[i]), s.en(*r[(i + 1) % 4]), s.w, paso, e, que or REM, paso * .0 if i % 2 == 0 else paso * .9)]
    def sobre(s, pol, h, e, tipo='blindaje', b=.004, pern=.03, paso=.14):     # plancha añadida con bulones
        L = extr(pol, s.en(0, 0, h), s.u, s.v, e, tipo, b); p = np.asarray(pol, float); c = p.mean(0)
        if h > .002: L += [q for x in p for q in cil(s.en(*(x + uni(c - x) * pern * 1.3)), s.en(*(x + uni(c - x) * pern * 1.3), h), .012, 'acero', 6)] if FINO else []
        r = np.array([x + np.sign(c - x) * pern for x in p])
        for i in range(len(p)): L += hilera(s.en(*r[i], h + e), s.en(*r[(i + 1) % len(p)], h + e), s.w, paso)[:-1 if len(p) > 2 else None]
        return L
def muros(B, T, y0, y1, esp=.02, tipo='chapa', huecos={}): k = len(B); return [Muro((B[i][0], y0, B[i][1]), (B[(i + 1) % k][0], y0, B[(i + 1) % k][1]), (T[(i + 1) % k][0], y1, T[(i + 1) % k][1]), (T[i][0], y1, T[i][1]), esp, tipo, huecos.get(i, ())) for i in range(k)]
simetrico = lambda P: P + [(-x, z) for x, z in P[::-1]]
def circ(r, n, c=(0, 0)): t = np.linspace(0, 2 * np.pi, n, endpoint=False); return np.c_[c[0] + r * np.cos(t), c[1] + r * np.sin(t)]
def techo(pol, y, esp, tipo, huecos=(), den=1.): f = lambda Q: (np.c_[Q[:, 0], np.full(len(Q), y - esp / 2), Q[:, 1]], np.repeat(Y[None], len(Q), 0)); return placa(np.asarray(pol, float), huecos, f, esp, tipo, n_(.12, .5), den)
def manija(a, b, n, h=.035, r=.006, tipo='acero'):
    if not FINO: return []
    a, b, n = V(*a), V(*b), V(*n); d = uni(b - a) * h * .35; return tubo([a, a + n * h * .7, a + n * h + d, b + n * h - d, b + n * h * .7, b], r, n_(6, 3), tipo, .7, False)

# ---------- munición: peine de cuatro tiros 40 × 311R
def tiro(c, k, n=None):     # c: centro del culote; eje +z
    n = n or n_(10, 4); g = object(); t = lambda pf, ti, **q: torno(pf, c, Z, n, ti, 1.4, **{'quiebre': 60, **q}); R = [t([(0, 0), (.031, 0), (.031, .0045), (.0268, .007), (.0298, .012), (.0285, .235), (.0212, .262), (.0208, .311)] if FINO else [(0, 0), (.031, 0), (.0285, .235), (.0208, .262), (.0208, .311)], 'laton')]
    og = [(.0199, .311), (.0199, .345), (.0199, .353), (.0199, .366), (.0188, .385), (.0155, .412), (.0095, .436), (.0045, .447), (0, .447)] if k == 'at' else [(.0199, .311), (.0199, .345), (.0199, .353), (.0199, .366), (.0192, .388), (.0168, .412), (.0135, .430), (.0120, .4315), (.0085, .447), (0, .447)]
    s = [(0, 2, k), (2, 4, k + '_b'), (4, 5, k), (5, len(og), k + '_b')] if FINO else [(0, 4, k), (4, len(og), k + '_b')]
    if not FINO: return [t([(0, 0), (.031, 0), (.028, .24), (.0208, .30)], 'laton'), t([(.0205, .30), (.0205, .366)], k), t([(.0205, .366), (.008, .447), (0, .447)], k + '_b')]
    for a, b, ti in s: R.append(t(og[a:min(b + 1, len(og))], ti, quiebre=45))
    return R
def peine(k):       # origen: centro del peine a la altura de los culotes; los tiros se apilan en y, puntas a +z
    a = tiro(V(0, 0, 0), k); L = [q for i in range(4) for q in copia(a, None, (0, .0635 * (i - 1.5), 0))]
    return L + perfil([(-.006, -.122), (.010, -.122), (.010, .122), (-.006, .122)], -.0345, -.0325, 'acero', .0005) + perfil([(-.006, -.122), (.010, -.122), (.010, .122), (-.006, .122)], .0325, .0345, 'acero', .0005) + (caja((0, .1265, .002), (.066, .006, .018), 'acero', .001) + caja((0, -.1265, .002), (.066, .006, .018), 'acero', .001) if FINO else [])

# ---------- Bofors; origen en los muñones, caño a +z
def cajon(zf, cargador):      # cajón de mecanismos, puente de carga y eyector; zf: frente del cajón
    L = perfil([(-.34, -.12), (-.30, -.154), (zf - .085, -.154), (zf, -.10), (zf, .10), (zf - .065, .15), (-.30, .15), (-.34, .11)], -.112, .112, 'arma', .005) + perfil([(-.325, -.138), (zf - .09, -.138), (zf - .09, -.118), (-.325, -.118)], -.126, .126, 'arma') + perfil([(-.325, .104), (zf - .07, .104), (zf - .07, .126), (-.325, .126)], -.128, .128, 'arma')
    if zf > .5: L += perfil([(.13, .149), (.50, .149), (.47, .186), (.15, .186)], -.09, .09, 'arma', .006) + manija((-.02, .186, .38), (.02, .186, .38), Y)
    for s in (1, -1):
        L += cil((s * .10, 0, 0), (s * .131, 0, 0), .157, 'arma', 36, bis=.004) + cil((s * .13, 0, 0), (s * .146, 0, 0), .085, 'arma', 24, bis=.004) + cil((s * .14, 0, 0), (s * .215, 0, 0), .046, 'acero', 18, bis=.004)
        L += [q for g in np.arange(0, 360, 30) for q in perno((s * .131, .134 * np.sin(np.radians(g)), .134 * np.cos(np.radians(g))), s * X, .8)] + caja((s * .116, .03, -.255), (.02, .07, .06), 'arma', .004) + caja((s * .114, -.05, -.24), (.012, .05, .09), 'arma', .003)
        L += [q for z in np.arange(-.30, zf - .1, .085) for y in (-.128, .115) for q in perno((s * .128, y, z), s * X, .55)] if FINO else []
    if zf > .5: L += caja((.116, .03, .33), (.006, .05, .16), 'laton', .001) + caja((-.118, .0, .30), (.014, .09, .20), 'arma', .003) + caja((.118, -.06, .30), (.014, .04, .24), 'arma', .003)
    # palanca de armar: baja por la culata y sube con empuñadura, como en el escaneo
    L += tubo([(-.14, -.11, -.10), (-.14, -.115, -.22), (-.143, -.06, -.318), (-.145, .10, -.325), (-.15, .17, -.26), (-.16, .20, -.13), (-.16, .215, -.10)], .012, n_(8, 4), 'arma', .7) + cil((-.16, .205, -.105), (-.16, .345 if cargador else .25, -.105), .013, 'acero', 8, bis=.003)
    L += cil((0, .06, -.34), (0, .06, -.385), .04, 'arma', 16, bis=.005) + caja((0, -.015, -.345), (.13, .085, .02), 'hueco')
    # eyector de vainas: canaleta curva hacia abajo y adelante
    e = np.array([(-.335, .005), (-.44, .01), (-.535, -.02), (-.60, -.09), (-.625, -.18), (-.60, -.27), (-.53, -.345)] if cargador else [(-.335, .005), (-.40, 0), (-.45, -.05), (-.46, -.12)]); pz = np.c_[0 * e[:, 0], e[:, 1], e[:, 0]]
    L += tubo(pz, .058, n_(14, 6), 'arma', .8, False, (.95, .75), arriba=Y, quiebre=60) + tubo(pz[::-1], .053, n_(14, 6), 'acero', .5, False, (.95, .75), arriba=Y, quiebre=60)
    if FINO: L += [q for i in (1, 3, len(pz) - 1) if i < len(pz) for q in tubo([pz[i] - .012 * uni(pz[i] - pz[i - 1]), pz[i] + .004 * uni(pz[i] - pz[i - 1])], .064, 14, 'arma', .8, True, (.95, .77), arriba=Y)]
    al = .24 if not cargador else .40       # cargador: caras con ventana, guías traseras curvas y dedos delanteros
    for s in (1, -1):
        L += perfil([(-.215, .145), (.135, .145), (.135, .24), (.08, al), (-.17, al), (-.215, al - .05)], s * .046, s * .056, 'arma', .002) + perfil([(-.19, .145), (.11, .145), (.10, .20), (-.18, .20)], s * .055, s * .092, 'arma', .006)
        if FINO: L += cil((s * .09, .172, -.03), (s * .104, .172, -.03), .024, 'acero', 12, bis=.002) + [q for z in (-.17, .09) for q in perno((s * .092, .172, z), s * X, .8)]
        if cargador:
            c = np.array([(-.318, .12), (-.318, .36), (-.324, .43), (-.345, .50), (-.385, .56), (-.44, .605)]); g = np.gradient(c, axis=0); g = uni(np.c_[g[:, 1], -g[:, 0]]) * .020
            L += perfil(np.r_[c, (c - g)[::-1]], s * .034, s * .050, 'arma', .002, q=40) + perfil(np.r_[c - g * .8, (c - g)[::-1]], s * .014, s * .05, 'acero', 0, q=40); c = np.array([(.155, .13), (.155, .36), (.168, .43), (.20, .49)]); g = np.array([(1, 0), (1, 0), (.95, -.25), (.8, -.55)]) * .016
            L += perfil(np.r_[c, (c + g)[::-1]], s * .022, s * .05, 'arma', .002, q=40) + perfil([(-.32, .30), (-.19, .30), (-.19, .325), (-.32, .325)], s * .05, s * .057, 'arma', .001) + perfil([(.08, .25), (.16, .25), (.16, .272), (.08, .272)], s * .05, s * .056, 'arma', .001)
    return L
def sector():
    a = np.radians(np.linspace(203, 327, n_(95, 14))); r = np.where(np.arange(len(a)) % 2 == 0, .440, .426 if FINO else .44); arc = np.c_[r * np.cos(a), r * np.sin(a)]; b = np.radians(np.linspace(322, 208, n_(14, 5))); L = []
    L += perfil(np.r_[arc, np.c_[.395 * np.cos(b), .395 * np.sin(b)]], .032, .068, 'arma', .0015) + perfil(np.r_[np.c_[.40 * np.cos(b[::-1]), .40 * np.sin(b[::-1])], [(.17, -.15), (-.17, -.15)]], .042, .058, 'arma', .002)
    for g in (235, 270, 297): t = np.radians(g); L += caja((.05, .27 * np.sin(t), .27 * np.cos(t)), (.034, .012, .26), 'arma', .002, np.stack([X, V(0, np.cos(t), -np.sin(t)), V(0, np.sin(t), np.cos(t))], 1))
    return L
def curvo(r, z0, z1, huecos, esp, tipo, paso):    # chapa enrollada en torno al eje z: plano (arco, z)
    f = lambda Q: (np.c_[r * np.sin(Q[:, 0] / r), r * np.cos(Q[:, 0] / r), Q[:, 1]], np.c_[np.sin(Q[:, 0] / r), np.cos(Q[:, 0] / r), 0 * Q[:, 0]]); l = 2 * np.pi * r
    c = denso([(0, z0), (l, z0), (l, z1), (0, z1)], paso); hs = [denso(h, paso * 1.3) for h in huecos]; nz = max(1, int((z1 - z0) / paso)); gx, gz = np.meshgrid(np.arange(1, round(l / paso)) * l / round(l / paso), z0 + (np.arange(1, nz)) * (z1 - z0) / nz); G = np.c_[gx.ravel(), gz.ravel()]
    for h in hs: G = G[~dentro(G, h) & (np.linalg.norm(G[:, None] - denso(h, paso / 2)[None], axis=2).min(1) > paso * .45)]
    Q, D = triangula(c, hs, G); P, N = f(Q); L = []
    for k, t in ((1, D), (-1, D)): p = Pieza(P + N * k * esp / 2, Q, t, tipo); m = np.cross(*(p.P[p.F[:, i]] - p.P[p.F[:, 0]] for i in (1, 2))); m = (m * N[p.F[:, 0]]).sum() * k; p.F = p.F if m > 0 else p.F[:, ::-1]; L.append(p)
    for h in hs: h = np.r_[h, h[:1]]; P, N = f(h); q = rejilla(np.stack([P - N * esp / 2, P + N * esp / 2], 1), tipo, quiebre=50); t = q.P[q.F]; m = (np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]) * (P[:-1].mean(0) - t.mean(1))).sum(); q.F = q.F if m > 0 else q.F[:, ::-1]; L.append(q)
    for z, s in ((z0, -1), (z1, 1)): L.append(torno([(r + esp / 2, 0), (r - esp / 2, 0)], (0, 0, z), s * Z, 32, tipo))
    for p in L: p.quiebre = 40
    return L
def manguito():       # camisa del recuperador, con ventanas que dejan ver el resorte
    if FINO:
        r = .097; l = 2 * np.pi * r; H = [np.array([(s + .010 * np.sin(t), z + (.020 if np.cos(t) >= 0 else -.020) + .010 * np.cos(t)) for t in np.linspace(0, 2 * np.pi, 12, endpoint=False)]) for s in (np.arange(8) + .5) * l / 8 for z in (.70, .775, .85)]
        L = curvo(r, .655, .895, H, .010, 'arma', .024)
    else: L = [torno([(.102, .655), (.102, .895)], (0, 0, 0), Z, 10, 'arma')]
    t = lambda pf: torno(pf, (0, 0, 0), Z, n_(32, 10), 'arma', quiebre=30)
    L += [t([(.10, .58), (.118, .582), (.118, .625), (.108, .655), (.09, .656)]), t([(.09, .888), (.108, .89), (.108, .915), (.088, .935), (.083, 1.13), (.092, 1.135), (.092, 1.178), (.086, 1.184), (.056, 1.184), (.054, 1.176), (.054, 1.02)])]
    return L + [torno([(.030, 0), (.036, .006), (.036, .44), (.030, .45), (0, .45)], (0, -.128, .52), Z, n_(16, 6), 'arma'), *cil((0, -.128, .96), (0, -.128, 1.07), .018, 'acero', 10)] + [q for z in (.64, .90) for q in caja((0, -.105, z), (.085, .06, .03), 'arma', .004)] + [q for g in range(0, 360, 45) for q in perno((.118 * np.sin(np.radians(g)), .118 * np.cos(np.radians(g)), .603), (np.sin(np.radians(g)), np.cos(np.radians(g)), 0), .6)]
def tubo_aa():        # L/60: radios leídos del escaneo cada 7 cm; boca a 2,83
    pf = [(0, .30), (.050, .30), (.050, 1.20), (.046, 1.24), (.0445, 1.40), (.0410, 1.60), (.0385, 1.95), (.0365, 2.30), (.0355, 2.56), (.0395, 2.565), (.0395, 2.60), (.0375, 2.615), (.0375, 2.63), (.0415, 2.69), (.0500, 2.765), (.0570, 2.825), (.0570, 2.832), (.0530, 2.832), (.0440, 2.765), (.0330, 2.69), (.0215, 2.625), (.0200, 2.62), (.0200, 2.20), (0, 2.20)]
    if not FINO: pf = [pf[i] for i in (1, 2, 5, 8, 12, 15, 16, 20, 21, 23)]
    k = next(i for i, p in enumerate(pf) if p[1] == 2.62 or p[1] == 2.625 and not FINO); L = [torno(pf[:k + 1], (0, 0, 0), Z, n_(28, 8), 'tubo', 1.2), torno(pf[k:], (0, 0, 0), Z, n_(20, 6), 'hueco', .4)]
    if FINO: t = np.linspace(0, 15 * 2 * np.pi, 15 * 12 + 1); L += tubo(np.c_[.074 * np.cos(t), .074 * np.sin(t), .60 + .36 * t / t[-1]], .0085, 6, 'acero', .6) + [torno([(.0375, 2.604), (.041, 2.606), (.041, 2.612), (.0375, 2.614)], (0, 0, 0), Z, 20, 'acero')]
    return L
def tubo_as(lt):      # tubo de asalto: grueso, escalonado, con manguito; termina donde enrosca el freno
    m = .37 + lt; pf = [(0, .28), (.074, .28), (.074, 1.06), (.070, 1.075), (.070, 1.16), (.061, 1.19), (.058, m - .42), (.055, m - .10), (.050, m - .09), (.050, m + .01), (.0205, m + .01)]
    return m, [torno(pf, (0, 0, 0), Z, n_(32, 9), 'tubo', 1.2), torno([(.0205, 0), (.0200, -.55), (0, -.55)], (0, 0, m + .01), Z, n_(20, 6), 'hueco', .3)] + [torno([(.0615, 0), (.066, .004), (.066, .034), (.0605, .038)], (0, 0, 1.20), Z, n_(32, 9), 'tubo')]
def freno():          # dos cámaras con ventanas laterales pasantes, tabiques y labio; z = 0 en la boca del tubo; largo 0,225
    r, e = .0600, .013; l = 2 * np.pi * r; L = []; ven = ((.030, .090), (.116, .176))
    if FINO:
        H = []
        for c in (l / 4, 3 * l / 4):
            for a, b in ven: w, q = .036, .012; H.append(np.array([(c + sx * (w - q) + q * np.cos(t), sz * ((b - a) / 2 - q) + (a + b) / 2 + q * np.sin(t)) for sx, sz, t0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for t in np.radians(t0 + np.array([0, 30, 60, 90]))]))
        L += curvo(r, 0, .205, H, e, 'tubo', .0118)
    else:
        for a, b in ((0, .03), (.090, .116), (.176, .205)): L.append(torno([(.066, a), (.066, b)], (0, 0, 0), Z, 8, 'tubo'))
        for g in (-1, 1): L += caja((0, g * .056, .10), (.07, .014, .17), 'tubo')
    for z0, z1 in ((.001, .020), (.096, .110), (.184, .204)): L.append(torno([(.056, z0), (.0235, z0), (.0235, z1), (.056, z1)][::-1], (0, 0, 0), Z, n_(28, 8), 'acero', .8))      # tabiques con el paso del proyectil
    L += [torno([(.0500, -.060), (.0585, -.055), (.0625, -.045), (.0625, -.004), (.060, .001)], (0, 0, 0), Z, n_(32, 9), 'tubo'), torno([(.064, .190), (.0725, .194), (.0735, .200), (.0735, .218), (.0700, .225), (.0300, .225), (.0240, .214), (.0235, .195)], (0, 0, 0), Z, n_(36, 10), 'tubo', quiebre=45)]
    if FINO: L += [torno([(.066, .097), (.0695, .099), (.0695, .107), (.066, .109)], (0, 0, 0), Z, 32, 'tubo')] + [q for g in (30, 150, 270) for q in perno((.0625 * np.cos(np.radians(g)), .0625 * np.sin(np.radians(g)), -.025), (np.cos(np.radians(g)), np.sin(np.radians(g)), 0), .55)]
    return L
def miras():          # barra con miras de aro antiaéreas a cada lado
    yb, zb = .235, .30; L = cil((-.50, yb, zb), (.50, yb, zb), .014, 'arma', 10) + [q for s in (1, -1) for q in perfil([(zb - .03, .14), (zb + .03, .14), (zb + .014, yb), (zb - .014, yb)], s * .07, s * .085, 'arma')]
    for s in (1, -1):
        c = V(s * .44, yb + .125, zb); L += cil((s * .44, yb, zb), (s * .44, yb + .03, zb), .009, 'acero', 8) + [q for R in ((.095, .058, .022) if FINO else (.095, .04)) for q in anillo(c, Z, R, .0032 if R > .03 else .0024, 'acero', 28, 5, .5)]
        L += [q for d in (X, Y) for a in (1, -1) for q in tubo([c + a * d * .022, c + a * d * .095], .0017, 4, 'acero', .4, False)] if FINO else []
        L += cil((s * .44, yb, zb), (s * .44, yb, zb - .30), .009, 'arma', 8) + cil((s * .44, yb, zb - .30), (s * .44, yb + .115, zb - .30), .006, 'acero', 6) + anillo((s * .44, yb + .125, zb - .30), Z, .012, .0035, 'acero', 12, 5, .5)
    return L
def volante(c, eje, R, pal=.10):
    c, e = V(*c), uni(eje); B = base_de(e); L = anillo(c, e, R, .0085, 'acero', 28, 7, .6) + cil(c - e * pal, c + e * .018, .012, 'acero', 8) + cil(c - e * .014, c + e * .014, .024, 'acero', 10, bis=.003)
    for g in (90, 210, 330): d = B[:, 0] * np.cos(np.radians(g)) + B[:, 1] * np.sin(np.radians(g)); L += tubo([c + d * .02, c + d * R], .006, n_(6, 3), 'acero', .5, False)
    return L + cil(c + B[:, 1] * R, c + B[:, 1] * R + e * .085, .012, 'cuero', 8, bis=.003)

# ---------- casco: la malla del autor con un hueco para el anillo nuevo
def recorta(S, planos):       # S: (P, N, U, F); saca lo que queda dentro del convexo n·x < d
    P, N, U, F = S; A = np.concatenate([P, N, U], 1)[F]; D = np.stack([A[..., :3] @ n - d for n, d in planos], -1); fuera = (D >= -1e-6).all(1).any(-1); dentro = (D <= 1e-6).all((1, 2)) & ~fuera; O = [A[fuera]]; ex = []
    for t in A[~fuera & ~dentro]:
        pol = list(t)
        for n, d in planos:
            s = [q[:3] @ n - d for q in pol]; I, E = [], []
            for i in range(len(pol)):
                a, b, sa, sb = pol[i], pol[(i + 1) % len(pol)], s[i], s[(i + 1) % len(pol)]; (E if sa > 0 else I).append(a)
                if (sa > 0) != (sb > 0): m = a + (b - a) * sa / (sa - sb); I.append(m); E.append(m)
            if len(E) > 2: ex += [np.stack([E[0], E[i], E[i + 1]]) for i in range(1, len(E) - 1)]
            pol = I
            if len(pol) < 3: break
    if ex: O.append(np.array(ex))
    return suelda(np.concatenate(O))
def suelda(A): R, i = np.unique(np.round(A.reshape(-1, 8), 5), axis=0, return_inverse=True); F = i.ravel().reshape(-1, 3); k = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); return R[:, :3], R[:, 3:6], R[:, 6:], F[k]
BB = simetrico([(.705, .80), (.805, .67), (.805, -.94), (.735, -1.01)]); BT = simetrico([(.685, .725), (.785, .61), (.785, -.91), (.715, -.985)]); BB = BB[-1:] + BB[:-1]; BT = BT[-1:] + BT[:-1]; YF, YB = .945, 1.40     # barbeta: pie en los guardabarros, techo
GL = lambda z, h=0.: V(0, 1.116 + (.768 - z) * .2706, z) + h * uni(V(0, 1, .2706)); NA = lambda y, h=0.: V(0, y, 1.607 + (y - .35) * .2024) + h * uni(V(0, -.2024, 1))
def base(orig):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    O, _ = orig; P, N, U, F, _ = O['casco']; P = P.copy(); _, ix = np.unique(np.round(P, 4), axis=0, return_inverse=True); G = ix.ravel()[F]; k = G.max() + 1; e = np.r_[G[:, :2], G[:, 1:]]; nc, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (k, k)), directed=False); fc = l[G[:, 0]]; viva = np.ones(len(F), bool)
    for c in range(nc):
        m = fc == c; v = np.unique(F[m]); a, b = P[v].min(0), P[v].max(0); x, y, z = (a + b) / 2; t = (b - a).max()
        if t > 1: continue
        if abs(x) > .76 and .93 < a[1] and b[1] < 1.02 and t > .1: P[v, 0] += (.058 if x > 0 else -.035); continue     # pala y hacha, corridas para dejar lugar a la barbeta
        if abs(x) < .72 and z > -.99 and z < .80 and y > .97 or abs(x) < .70 and .78 <= z < 1.70 and y > .86 or abs(x) < .62 and z > 1.58 and .40 < y < .84: viva[m] = False
    S = (P, N, U, F[viva]); C = [(uni(V(b[1] - a[1], 0, a[0] - b[0])), a) for a, b in zip(BB, BB[1:] + BB[:1])]; pl = []
    for n, a in C: n = n if n @ V(-a[0], 0, -a[1] - .1) < 0 else -n; pl.append((n, n @ V(a[0], 0, a[1]) - .004))
    S = recorta(S, pl + [(-Y, -.985)]); t = np.radians(np.arange(16) * 22.5); S = recorta(S, [(V(np.cos(a), 0, np.sin(a)), .704 + np.sin(a) * ZT) for a in t] + [(-Y, -.60)])
    return S
def adelgaza(S, chicas, grandes):      # las chapas grandes (guardabarros, costados) se simplifican aparte: así no se abren
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    P, N, U, F = S; _, ix = np.unique(np.round(P, 4), axis=0, return_inverse=True); G = ix.ravel()[F]; k = G.max() + 1; e = np.r_[G[:, :2], G[:, 1:]]; nc, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (k, k)), directed=False); fc = l[G[:, 0]]; a = np.full((nc, 3), 9.); b = -a; c = P[F]; np.minimum.at(a, fc, c.min(1)); np.maximum.at(b, fc, c.max(1)); g = ((b - a).max(1) > .6)[fc]
    if not chicas: return corta(P, N, U, F[g], grandes)
    A, B = corta(P, N, U, F[g], grandes), corta(P, N, U, F[~g], chicas); return tuple(np.concatenate([A[i], B[i]]) for i in range(3)) + (np.concatenate([A[3], B[3] + len(A[0])]),)
def toma(orig, n, tri): P, N, U, F, M = orig[0][n]; return corta(P, N, U, F, tri)
def oruga(orig, s, tri):      # todos los eslabones en su recorrido de reposo, 15 % más anchos hacia los dos lados
    R = json.load(open(AQUI + '/vickers33/pie.json')); o = np.array(R['oruga'])
    P, N, U, F = toma(orig, 'eslabon', tri); P = P.copy(); P[:, 0] = R['x'] * np.sign(P[:, 0]) + (P[:, 0] - R['x'] * np.sign(P[:, 0])) * 1.15
    if P[:, 0].mean() * s < 0: P = P * [-1, 1, 1]; N = N * [-1, 1, 1]; F = F[:, ::-1]
    L = []; d = np.roll(o, -1, 0) - np.roll(o, 1, 0)
    for (z, y), (dz, dy) in zip(o, d): a = np.arctan2(-dy, dz); M = giro(X, np.degrees(a)); L.append((P @ M.T + [0, y, z], N @ M.T, U, F))
    return L

# ---------- vehículo
def rodaje_l():       # versión liviana: llanta, rayos y maza en lugar de la malla fina, con las mismas medidas
    a = PIE['x']; t = lambda pf, n=10: [torno(pf, (a, 0, 0), X, n, 'chapa', .6)]; g = lambda r, e: [(r * .8, -e), (r, -e), (r, e), (r * .8, e), (r * .8, -e)]
    L = dict(rueda=t(g(.256, .06)), motriz=t([(.04, -.07), (.24, -.05), (.30, -.02), (.30, .02), (.24, .05), (.10, .09), (0, .09)], 12), tensora=t(g(.246, .05)), rodillo=t([(.06, -.09), (.14, -.05), (.14, .05), (.06, .09), (0, .09)], 8))
    for n, r in (('rueda', .22), ('tensora', .21)):
        for k in range(3): L[n] += caja((a, 0, 0), (.03, 2 * r, .045), 'chapa', 0, giro(X, 60 * k), .6)
        L[n] += t([(.06, -.07), (.06, .08), (0, .09)], 6)
    return L
class Vehiculo:
    def __init__(s): s.N, s.m, s.proto, s.deco = {}, {}, {}, []
    def nodo(s, n, piv, padre=None, **extra): s.N[n] = dict(piv=V(*piv), padre=padre, L=[], B=[], malla=n, rot=None, extra=extra or None)
    def mete(s, n, L, t=(0, 0, 0)): s.N[n]['L'] += copia(L, None, t) if np.abs(t).max() > 0 else L
    def puesta(s, n, malla, piv, padre, M=np.eye(3)): s.nodo(n, piv, padre); s.N[n].update(malla=malla, rot=cuat(M))
    def triangulos(s, sin=()): return {n: np.concatenate([p.P[p.F] for p in d['L']] + [b[0][b[3]] for b in d['B']]) for n, d in s.N.items() if d['L'] or d['B']}
    def guarda(s, ruta, lado, base_img, anim, extras, nombre, cred):
        if not FINO:       # en la liviana no van las piezas de menos de 9 cm
            for d in s.N.values(): d['L'] = [p for p in d['L'] if np.ptp(p.P, axis=0).max() > (.09 if len(p.F) < 30 else .13) or p.tipo == 'faro']
        G = [d['L'] for d in s.N.values() if d['L']]; oc = np.concatenate([b[0][b[3]] for d in s.N.values() for b in d['B']] + [np.zeros((1, 3, 3)) - 9]); lam = piel.lamina(G, list(s.proto.values()), oc, lado, s.deco); ma = {}
        for n, d in s.N.items():
            if d['malla'] == n and (d['L'] or d['B']):
                for p in d['L']: p.P = p.P - d['piv']
                ma[n] = (d['L'], [(b[0] - d['piv'], *b[1:]) for b in d['B']])
        for n, L in s.proto.items(): ma['_' + n] = (L, [])
        no = {n: dict(padre=d['padre'], pos=d['piv'] - (s.N[d['padre']]['piv'] if d['padre'] else 0), rot=d['rot'], malla=d['malla'], extra=d['extra']) for n, d in s.N.items()}
        piel.escribe(ruta, no, ma, lam, base_img, anim, extras, nombre, cred, FINO)
def cuat(M):
    w = np.sqrt(max(0, 1 + np.trace(M))) / 2
    if w > 1e-3: return [(M[2, 1] - M[1, 2]) / 4 / w, (M[0, 2] - M[2, 0]) / 4 / w, (M[1, 0] - M[0, 1]) / 4 / w, w]
    v, e = np.linalg.eigh((M + M.T) / 2); a = e[:, -1]; return [*a, 0.]

def chasis(v, orig, texto):       # casco reforzado, barbeta, rodaje, orugas anchas y ametralladora: común a los dos
    v.nodo('casco', (0, 0, 0)); S = base(orig); S = adelgaza(S, n_(11000, 0), n_(99999, 2750)); v.N['casco']['B'].append(S); L = []
    rl = None if FINO else rodaje_l()
    for i, (n, q, tf, tl) in enumerate((('motriz', 1, 2300, 110), ('tensora', 1, 1900, 110), ('rodillo', 2, 700, 40), ('rueda', 4, 1350, 100))):
        for k in range(q):
            for s, lado in ((0, 'der'), (1, 'izq')):
                a = f'{n}{k}{s}'; p = V(*PIE['piv'][a]); nm = f'{n}_{lado}' + (f'_{k + 1}' if q > 1 else ''); v.nodo(nm, p)
                if not FINO: v.mete(nm, copia(rl[n], None, p) if s else espejo(copia(rl[n], None, p))); continue
                P, N, U, F = toma(orig, a, tf); v.N[nm]['B'].append((P + p, N, U, F))
    for s, lado in ((-1, 'der'), (1, 'izq')):
        v.nodo('oruga_' + lado, (0, 0, 0))
        if FINO: v.N['oruga_' + lado]['B'] += oruga(orig, s, 72); continue
        o = np.array(PIE['oruga']); d = np.roll(o, -1, 0) - np.roll(o, 1, 0); E = caja((s * PIE['x'], 0, 0), (.345, .034, .084), 'oruga')
        for (z, y), (dz, dy) in list(zip(o, d))[::2]: v.mete('oruga_' + lado, copia(E, giro(X, np.degrees(np.arctan2(-dy, dz))), (0, y, z)))
    W = muros(BB, BT, YF, YB, .02); R = [p for w in W for p in w.L]
    for i, w in enumerate(W): R += w.remaches() + cordon(w.esq[1], w.esq[2])
    R += techo(BT, YB + .006, .018, 'chapa', [circ(.70, n_(48, 16), (0, ZT))]); c = V(0, 0, ZT); R += [q for a, b in zip(BT, BT[1:] + BT[:1]) for q in cordon((a[0], YB + .004, a[1]), (b[0], YB + .004, b[1]))]
    R += [torno([(.755, .0), (.755, .020), (.70, .020), (.70, -.03)], c + Y * (YB + .005), Y, n_(56, 18), 'acero', .7)]      # pista del anillo: luz interior 1,40
    R += [torno([(.70, .80), (.70, .0), (0, 0)], c + Y * .60, Y, n_(40, 14), 'interior', .6)]
    L += R; f = W[0]       # frente: plancha añadida, visor del conductor y bola de la ametralladora
    mx, my = -.33, .285; L += f.sobre([(-.575, .155), (.575, .155), (.545, .425), (-.545, .425)], .006, .014, paso=.16)
    o = f.en(.31, .30, .02); M = f.M(); L += caja(o + f.w * .012, (.30, .15, .026), 'blindaje', .006, M) + caja(o + f.w * .027 + f.v * .018, (.21, .022, .008), 'hueco', 0, M) + caja(o + f.w * .030 + f.v * .046, (.25, .018, .022), 'blindaje', .004, M) + [q for a in (-.1, .1) for q in cil(o + f.w * .02 + a * f.u + f.v * .078 - f.u * .03, o + f.w * .02 + a * f.u + f.v * .078 + f.u * .03, .012, 'acero', 8)] + [q for a in (-.125, .125) for b in (-.05, .05) for q in perno(o + f.w * .025 + a * f.u + b * f.v, f.w)]
    b = f.en(mx, my, .034); L += [torno([(.158, -.016), (.158, .0), (.150, .010), (.122, .028), (.104, .030), (.100, .010), (.100, -.02)], b, f.w, n_(36, 12), 'blindaje', quiebre=30)] + [q for g in range(0, 360, 45) for q in perno(b + .140 * (np.cos(np.radians(g)) * f.u + np.sin(np.radians(g)) * f.v) + f.w * .016, f.w, .9)]
    v.nodo('mg_casco', b, None, ejes='rotación XYZ: y = deriva ±18°, x = elevación −10° (arriba) a +8°'); t = np.radians(np.linspace(-38, 90, n_(12, 5))); v.mete('mg_casco', [torno(np.c_[.097 * np.cos(t), .097 * np.sin(t)], b, f.w, n_(28, 10), 'blindaje', quiebre=60)] + [torno([(.072, .062), (.072, .098), (.064, .106), (.055, .106)], b, Z, n_(24, 9), 'blindaje')] + cil(b + V(.062, .045, .06), b + V(.062, .045, .105), .011, 'acero', 8))
    P, N, U, F = toma(orig, 'arma', n_(9999, 90)); v.N['mg_casco']['B'].append((P + b + V(0, 0, .03), N, U, F)); v.nodo('punto_boca_mg', b + V(0, 0, .43), 'mg_casco')
    g = lambda x, z, h=0.: GL(z, h) + V(x, 0, 0); u, w = X, uni(V(0, -.2706, 1)); nn = uni(V(0, 1, .2706))      # glacis: dos planchas y eslabones de repuesto
    class Pl(Muro):
        def __init__(s, o, u, v): s.o, s.u, s.v, s.w = o, u, v, np.cross(u, v)
    G = Pl(GL(1.24), X, uni(V(0, .2706, -1))); L += G.sobre([(-.68, -.455), (-.012, -.455), (-.012, .40), (-.56, .40), (-.68, .24)], .022, .014, paso=.17) + G.sobre([(.68, -.455), (.012, -.455), (.012, .40), (.56, .40), (.68, .24)], .022, .014, paso=.17) + cordon(G.en(-.72, .30, .004), G.en(-.60, .44, .004)) + cordon(G.en(.72, .30, .004), G.en(.60, .44, .004))
    Nz = Pl(NA(.605), X, uni(V(0, 1, .2024))); L += Nz.sobre([(-.655, -.215), (.655, -.215), (.655, .225), (-.655, .225)], .024, .014, paso=.155) + Nz.sobre([(-.27, -.075), (.27, -.075), (.27, .075), (-.27, .075)], .038, .005, 'chapa', .001, .018, .5)
    v.deco.append((piel.letrero(texto), Nz.en(0, 0, .043), X, Nz.v, Nz.w, (.50, .135), .9)); L += caja(G.en(.34, -.02, .046), (.46, .26, .020), 'chapa', .006, G.M()) + manija(G.en(.28, -.09, .056), G.en(.40, -.09, .056), G.w) + [q for a in (.18, .50) for q in cil(G.en(a - .035, .115, .056), G.en(a + .035, .115, .056), .012, 'acero', 8)]     # escotilla del conductor
    P, N, U, F = toma(orig, 'eslabon', n_(120, 12)); P = P - [np.sign(P[:, 0].mean()) * PIE['x'], 0, 0]
    for i in range(n_(8, 6)): A = np.stack([X, -G.w, np.cross(X, -G.w)], 1); v.N['casco']['B'].append((P @ A.T + G.en(-.34, -.19 + i * n_(.0487, .066), .066), N @ A.T, U, F))
    L += [q for a in (-.19, -.49) for q in caja(G.en(a, -.02, .088), (.03, .43, .008), 'chapa', .002, G.M())] + [q for a in (-.19, -.49) for b in (-.225, .185) for q in perno(G.en(a, b, .090), G.w)]
    T = Muro((-.12, .600, -1.489), (-.65, .600, -1.489), (-.65, .745, -1.537), (-.12, .745, -1.537), .006); L += T.L + [q for a in (-.235, .235) for b in (.016, .136) for q in perno(T.en(a, b), T.w, .6)]; v.deco.append((piel.letrero(texto), T.en(0, .076, .0), T.u, T.v, T.w, (.50, .135), .9))
    if FINO: L += [q for s in (1, -1) for q in manija((s * .795, 1.28, -.35), (s * .795, 1.28, -.17), s * X)] + [q for s in (1, -1) for z in (.2, -.62) for q in tubo([V(s * .79, 1.34, z), V(s * .84, 1.33, z), V(s * .85, 1.29, z), V(s * .83, 1.27, z)], .008, 6, 'acero', .6)]
    if not FINO:      # lo chico del casco, con formas simples
        for s in (1, -1): L += caja((s * .92, 1.03, 1.415), (.14, .18, .10), 'chapa', .02) + cil((s * .92, 1.045, 1.46), (s * .92, 1.045, 1.475), .048, 'faro', 12) + [q for z in (-.63, .62) for x in (.83, .98) for q in extr([(-.34, .26), (.34, .26), (.34, .31), (.10, .40), (-.10, .40), (-.34, .31)], (s * x - .012, 0, z), Z, Y, .024, 'chapa', 0)]
        L += cil((-.895, 1.04, -1.11), (-.895, 1.04, -.37), .072, 'chapa', 18) + tubo([(-.92, 1.06, -1.40), (-.92, 1.06, -1.10)], .024, 5, 'acero') + tubo([(-.895, 1.04, -.37), (-.89, 1.03, .05), (-.74, 1.03, .12)], .022, 5, 'acero') + [torno([(.20, 0), (.20, .08), (.12, .08), (.12, .02), (0, .02)], (.32, .84, -1.30), uni(V(0, .46, -.89)), 12, 'chapa')]
    v.mete('casco', L)
    for s, lado in ((1, 'izq'), (-1, 'der')):       # faldones: cinco paños por lado colgados de escuadras
        zs = [1.47, .905, .335, -.235, -.805, -1.375]; ys = .935
        for i in range(5):
            a, b = zs[i] - .011, zs[i + 1] + .011; ab = .475; pol = [(a, ys), (a, ab), (b, ab), (b, ys)]
            if i == 0: pol = [(a, ys - .02), (a, .70), (a - .19, ab), (b, ab), (b, ys), (a - .06, ys)]
            if i == 4: pol = [(a, ys), (a, ab), (b + .17, ab), (b, .68), (b, ys)]
            x = s * 1.122; n = f'faldon_{lado}_{i + 1}'; v.nodo(n, (x, ys, (a + b) / 2), None, eje='z: abre hacia afuera; se puede soltar entero'); Q = perfil(pol, x, x + s * .010, 'blindaje', .002)
            q = lambda z, y, e=1.: perno((x + s * .010, y, z), s * X, e); Q += [k for z in np.linspace(a - (.09 if i == 0 else .04), b + .04, 4) for k in q(z, ys - .035)] + perfil([(a - .03, .700), (b + .03, .700), (b + .03, .722), (a - .03, .722)], x + s * .009, x + s * .019, 'blindaje', .003) + [k for z in np.linspace(a - .06, b + .06, 4) for k in perno((x + s * .019, .711, z), s * X, .7)]
            if FINO: Q += manija((x + s * .01, .60, (a + b) / 2 + .06), (x + s * .01, .60, (a + b) / 2 - .06), s * X, .03, .005)
            for z in (a - .12, b + .12):
                Q += perfil([(z - .02, .88), (z + .02, .88), (z + .02, .951), (z - .02, .951)], x, x - s * .006, 'acero', .001) + caja((x - s * .030, .954, z), (.066, .007, .04), 'acero', .001) + perno((x - s * .045, .957, z), Y, .8)
                if FINO: Q += cil((x - s * .003, .70, z), (x - s * .032, .74, z), .008, 'acero', 6) + tubo([(x - s * .030, .74, z), (x - s * .030, .93, z)], .007, 5, 'acero', .5, False)
            v.mete(n, Q)

def asalto(v, lt):
    """torre cerrada, con el tubo corto de freno de boca"""
    c = V(0, 0, ZT); y0, y1 = 1.445, 2.092; g = V(0, 1.745, ZT + .38); B = simetrico([(.50, .72), (.765, .40), (.765, -.48), (.56, -1.02)]); T = simetrico([(.475, .695), (.715, .385), (.715, -.465), (.525, -.985)]); B = B[-1:] + B[:-1]; T = T[-1:] + T[:-1]; d = lambda P: [(x, z + ZT) for x, z in P]
    v.nodo('torre', c + Y * y0, None, ejes='y: giro 360°'); v.nodo('canon', g, 'torre', ejes='x: elevación de −8° (x = +8°) a +18° (x = −18°)'); v.nodo('tubo', g, 'canon', ejes='z: retroceso de 0 a −0,20 m'); v.nodo('mg_coaxial', g, 'canon')
    boca_e = denso([(.165, ZT - .47), (.495, ZT - .47), (.495, ZT - .15), (.165, ZT - .15)], .11); hueco = np.array([(-.375, g[1] - y0 - .258), (.375, g[1] - y0 - .258), (.375, g[1] - y0 + .30), (-.375, g[1] - y0 + .30)]); W = muros(d(B), d(T), y0, y1, .030, 'chapa', {0: [denso(hueco, .05)]}); L = [p for w in W for p in w.L]
    for i, w in enumerate(W):
        L += cordon(w.esq[1], w.esq[2], r=.009);
        if i: L += w.remaches(.026, .082)
    L += techo(d(T), y1 + .016, .022, 'chapa', [boca_e]) + [q for a, b in zip(d(T), d(T)[1:] + d(T)[:1]) for q in cordon((a[0], y1, a[1]), (b[0], y1, b[1]), r=.009)] + techo(d(B), y0 + .006, .012, 'chapa', [circ(.70, n_(40, 16), (0, ZT))], .5) + [torno([(.70, -.012), (.742, -.012), (.742, .004), (.70, .004), (.70, -.012)], c + Y * y0, Y, n_(56, 18), 'acero', .5)]
    # blindaje añadido: frente a los lados del mantelete, hombros, costados y techo
    f = W[0]; h = y1 - y0
    for i in (1, 7): w = W[i]; a = abs(w.p[0, 0]) - .035; L += w.sobre([(-a, .05), (a, .05), (a - .01, h - .06), (-a + .01, h - .06)], .014, .018, paso=.155)
    for i in (2, 6): w = W[i]; a = abs(w.p[0, 0]); m = 1 if i == 2 else -1; L += w.sobre([(-a + .03, .05), (-.025, .05), (-.025, h - .06), (-a + .04, h - .06)], .016, .018, paso=.15) + w.sobre([(.0, .05), (a - .03, .05), (a - .04, h - .06), (.0, h - .06)], .016, .018, paso=.15)
    for i in (3, 5): w = W[i]; a = abs(w.p[0, 0]); M = w.M(); o = w.en(0, .34); L += cil(o, o + w.w * .022, .085, 'blindaje', 24, bis=.004) + cil(o + w.w * .02, o + w.w * .030, .022, 'acero', 12) + [q for k in range(0, 360, 60) for q in perno(o + w.w * .022 + .066 * (np.cos(np.radians(k)) * w.u + np.sin(np.radians(k)) * w.v), w.w, .8)]
    for s in (1, -1):        # visores de los hombros: bloque con ranura
        w = W[1 if s > 0 else 7]; o = w.en(0, .40, .032); M = w.M(); L += caja(o + w.w * .012, (.20, .085, .026), 'blindaje', .005, M) + caja(o + w.w * .024, (.135, .014, .006), 'hueco', 0, M) + caja(o + w.w * .028 + w.v * .020, (.17, .012, .016), 'blindaje', .003, M) + [q for a in (-.082, .082) for q in perno(o + w.w * .025 + a * w.u - w.v * .022, w.w, .8)]
        o = V(s * .395, g[1], 0); pf = [(g[2] + .30, g[1] - .262)] + [(g[2] + .455 * np.cos(t), g[1] + .455 * np.sin(t)) for t in np.radians(np.linspace(-36, 36, n_(15, 5)))] + [(g[2] + .30, g[1] + .262)]
        L += perfil(pf, s * .374, s * .414, 'blindaje', .006, q=40) + [q for t in (-24, 0, 24) for q in perno((s * .414, g[1] + .40 * np.sin(np.radians(t)), g[2] + .40 * np.cos(np.radians(t))), s * X)]
    wz = lambda y: ZT + .72 - (y - y0) * .025 / h
    for a, b in ((g[1] + .258, g[1] + .31), (g[1] - .290, g[1] - .250)): L += caja((0, (a + b) / 2, wz(a) + .020), (.83, b - a, .050), 'blindaje', .006) + [q for x in np.linspace(-.37, .37, 6) for q in perno((x, (a + b) / 2, wz(a) + .045), Z, .9)]
    # cúpula del comandante (derecha), escotilla del cargador (izquierda), periscopio, ventilador y ganchos
    k = V(-.34, y1 + .014, ZT - .33); L += [torno([(.265, 0), (.265, .016), (.245, .018), (.238, .125), (.215, .135), (.20, .135)], k, Y, n_(40, 12), 'blindaje', quiebre=30)] + cil(k + Y * .12, k + Y * .15, .208, 'chapa', 32, bis=.008) + [q for a in range(0, 360, 30) for q in perno(k + V(.252 * np.sin(np.radians(a)), .016, .252 * np.cos(np.radians(a))), Y, .75)]
    for a in range(0, 360, 60): r = V(np.sin(np.radians(a)), 0, np.cos(np.radians(a))); M = base_de(r); L += caja(k + r * .240 + Y * .078, (.105, .034, .020), 'blindaje', .004, M) + caja(k + r * .249 + Y * .078, (.082, .011, .005), 'hueco', 0, M)
    L += manija(k + V(-.06, .15, .08), k + V(.06, .15, .08), Y) + [q for s in (1, -1) for q in cil(k + V(s * .07 - .03, .148, -.205), k + V(s * .07 + .03, .148, -.205), .014, 'acero', 8)] + caja(k + V(0, .152, 0), (.006, .004, .40), 'hueco')
    e = V(.33, y1 + .016, ZT - .30); v.nodo('escotilla', e + V(0, .012, -.215), 'torre', ejes='x: abre hacia atrás, 0° a −115°'); v.mete('escotilla', extr([(z, x) for x, z in ((-.19, -.20), (.19, -.20), (.19, .12), (.13, .20), (-.13, .20), (-.19, .12))], e, Z, X, .020, 'blindaje', .006) + manija(e + V(-.05, .02, .10), e + V(.05, .02, .10), Y) + [q for s in (1, -1) for q in cil(e + V(s * .11 - .04, .012, -.215), e + V(s * .11 + .04, .012, -.215), .013, 'acero', 8)] + extr([(z, x) for x, z in ((-.13, -.14), (.13, -.14), (.13, .09), (.09, .14), (-.09, .14), (-.13, .09))], e + Y * .018, Z, X, .012, 'blindaje', .005))
    L += techo([(e[0] - .215, e[2] - .225), (e[0] + .215, e[2] - .225), (e[0] + .215, e[2] + .225), (e[0] - .215, e[2] + .225)], e[1] + .001, .016, 'chapa', [boca_e]); p = V(.30, y1 + .016, ZT + .27); L += cil(p, p + Y * .05, .062, 'chapa', 20, bis=.006) + caja(p + V(0, .075, .0), (.085, .06, .075), 'chapa', .010) + caja(p + V(0, .08, .038), (.060, .026, .004), 'vidrio')
    q = V(-.02, y1 + .016, ZT + .20); L += [torno([(.085, 0), (.085, .012), (.060, .020), (.060, .034), (.105, .034), (.105, .046), (.080, .066), (0, .074)], q, Y, n_(28, 10), 'chapa', quiebre=45)]
    L += [t for s in (1, -1) for z in (.52, -.80) for t in tubo([(s * .44, y1 + .01, ZT + z - .04), (s * .44, y1 + .05, ZT + z - .025), (s * .44, y1 + .05, ZT + z + .025), (s * .44, y1 + .01, ZT + z + .04)], .010, n_(8, 3), 'acero', .6, False)]
    # contrapeso: cajón trasero con correas y rollo de lona
    r = W[4]; zb = ZT - 1.02; L += perfil([(zb + .02, y0 + .10), (zb - .17, y0 + .10), (zb - .19, y0 + .13), (zb - .18, y0 + .42), (zb + .03, y0 + .46)], -.46, .46, 'chapa', .006) + perfil([(zb + .03, y0 + .455), (zb - .195, y0 + .415), (zb - .195, y0 + .375), (zb - .187, y0 + .375), (zb - .187, y0 + .405), (zb + .03, y0 + .44)], -.475, .475, 'chapa', .002) + [t for s in (1, -1) for t in caja((s * .25, y0 + .345, zb - .195), (.05, .08, .018), 'acero', .003)]
    L += tubo([(-.50, y1 - .07, zb - .035), (-.46, y1 - .07, zb - .035), (0, y1 - .078, zb - .04), (.46, y1 - .07, zb - .035), (.50, y1 - .07, zb - .035)], [.05, .066, .070, .066, .05], n_(14, 6), 'lona', .8) + [t for x in (-.3, .3) for t in anillo((x, y1 - .073, zb - .036), X, .071, .006, 'cuero', 20, 5, .5)]
    v.deco += [('escarapela', W[i].en((-1 if i == 2 else 1) * -.22, .30, .034), W[i].u, W[i].v, W[i].w, (.17, .17), .85) for i in (2, 6)]
    # por dentro: suelo giratorio, montantes y peines en el cajón de la torre
    L += [q for s in (1, -1) for q in perfil([(g[2] - .07, y0 + .01), (g[2] + .07, y0 + .01), (g[2] + .05, g[1] + .05), (g[2] - .05, g[1] + .05)], s * .17, s * .195, 'interior', .003)] + caja((0, y0 + .03, ZT - .80), (.90, .012, .26), 'interior'); v.mete('torre', L)
    for i, t in enumerate(('at', 'at', 'ati', 'ati')): v.puesta(f'peine_{t}' + ('_2' if i % 2 else ''), '_' + t, V(-.37 + .245 * i, y0 + .07, ZT - .80), 'torre', np.stack([Z, X, Y], 1))
    m, Tb = tubo_as(lt); piel.BOCA[0] = g[2] + m + .225; v.mete('tubo', Tb, g); v.nodo('freno_boca', g + V(0, 0, m), 'tubo'); v.mete('freno_boca', freno(), g + V(0, 0, m)); v.nodo('punto_boca', g + V(0, 0, m + .226), 'tubo')
    C = cajon(.33, False); a = np.radians(np.linspace(-37, 38, n_(24, 7))); sec = lambda r, x: np.stack([np.full(len(a), x), r * np.sin(a), r * np.cos(a)], 1); E = np.stack([sec(.40, x) for x in (-.369, .369)]); I = np.stack([sec(.365, x) for x in (-.369, .369)]); g_ = object()
    ap = np.radians(np.linspace(34, 50, 4)); C += [rejilla(np.stack([np.stack([np.full(4, x), .364 * np.sin(ap), .364 * np.cos(ap)], 1) for x in (-.369, .369)]), 'chapa', True)]; C[-1].F = orienta(C[-1], V(0, .5, 1)); C += [rejilla(E, 'blindaje', True, 1, g_), rejilla(I, 'interior', False, .6)] + [rejilla(np.stack([E[i], I[i]]), 'blindaje', i == 0) for i in (0, 1)]; [setattr(C[i], 'F', orienta(C[i], V(*d))) for i, d in ((-4, (0, 0, 1)), (-3, (0, 0, -1)), (-2, (-1, 0, 0)), (-1, (1, 0, 0)))]
    def arc(x0, x1, a0, a1, r0, r1, t='blindaje'): q = np.radians(np.linspace(a0, a1, n_(12, 4))); return perfil(np.r_[np.c_[r1 * np.cos(q), r1 * np.sin(q)], np.c_[r0 * np.cos(q[::-1]), r0 * np.sin(q[::-1])]], x0, x1, t, .004, q=40)
    C += arc(-.155, .155, -27, 21, .395, .412) + [q for s in (1, -1) for t in (-23, -9, 4, 17) for q in perno((s * .135, .412 * np.sin(np.radians(t)), .412 * np.cos(np.radians(t))), (0, np.sin(np.radians(t)), np.cos(np.radians(t))), 1.)]
    C += [torno([(.128, .395), (.128, .47), (.120, .50), (.108, .52), (.104, .74), (.112, .745), (.112, .790), (.104, .80), (.080, .80), (.078, .79), (.078, .60)], (0, 0, 0), Z, n_(36, 10), 'blindaje', quiebre=30)] + [q for t in range(0, 360, 45) for q in perno((.112 * np.sin(np.radians(t + 22)), .112 * np.cos(np.radians(t + 22)), .768), (np.sin(np.radians(t + 22)), np.cos(np.radians(t + 22)), 0), .7)]
    C += [torno([(.040, .38), (.040, .432), (.034, .440), (.022, .440), (.020, .41), (0, .41)], (-.235, .055, 0), Z, n_(20, 8), 'blindaje'), *cil((-.235, .055, .30), (-.235, .055, .418), .019, 'vidrio', 12), *caja((-.235, .103, .425), (.075, .010, .07), 'blindaje', .003), *cil((-.235, .055, .33), (-.235, .055, -.22), .018, 'acero', 10), *cil((-.235, .055, -.22), (-.235, .055, -.27), .026, 'cuero', 10)]      # mira telescópica
    C += [torno([(.085, .385), (.085, .412), (.076, .424), (.062, .424), (.060, .39)], (.245, .0, 0), Z, n_(26, 9), 'blindaje')] + [q for t in range(0, 360, 60) for q in perno((.245 + .074 * np.cos(np.radians(t)), .074 * np.sin(np.radians(t)), .41), Z, .55)]; v.mete('canon', C, g)
    P, N, U, F = toma(v.orig, 'arma', n_(9999, 90)); k_ = .88; v.N['mg_coaxial']['B'].append((P * k_ + g + V(.245, 0, .335), N, U, F)); v.nodo('punto_boca_coaxial', g + V(.245, 0, .69), 'mg_coaxial')
    for n, p in (('puesto_comandante', (-.34, 1.10, ZT - .33)), ('puesto_apuntador', (.36, 1.02, ZT - .05)), ('puesto_conductor', (.31, .62, .55))): v.nodo(n, p, 'torre' if 'conductor' not in n else None, mira='+z')
    return dict(canon=(-8, 18))
def orienta(p, d): a = p.P[p.F]; n = np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]).sum(0); return p.F if n @ d > 0 else p.F[:, ::-1]

def antiaereo(v):
    c = V(0, 0, ZT); y0, y1 = 1.445, 1.965; g = V(0, 1.72, ZT + .10); d = lambda P: [(x, z + ZT) for x, z in P]; piel.BOCA[0] = g[2] + 2.83
    B = simetrico([(.34, .79), (.79, .36), (.79, -.40), (.60, -.72), (.60, -1.10)]); T = simetrico([(.36, .84), (.845, .38), (.845, -.42), (.63, -.76), (.63, -1.14)]); B = B[-1:] + B[:-1]; T = T[-1:] + T[:-1]
    v.nodo('torre', c + Y * y0, None, ejes='y: giro 360°'); v.nodo('canon', g, 'torre', ejes='x: elevación de −5° (x = +5°) a +90° (x = −90°)'); v.nodo('tubo', g, 'canon', ejes='z: retroceso de 0 a −0,20 m')
    W = muros(d(B), d(T), y0, y1, .014); L = []; sl = .195; f = W[0]; h = f.p[2, 1]
    for s in (1, -1): a = f.p[1, 0]; b = f.p[2, 0]; L += extr([(s * sl, .035), (s * a, 0), (s * b, h), (s * sl, h)], f.o - f.w * .014, f.u, f.v, .014, 'chapa') + f.sobre([(s * (sl - .012), .04), (s * (a - .005), .04), (s * (b - .005), h + .03), (s * (sl - .012), h + .03)], .001, .016, pern=.028, paso=.11)
    L += extr([(-sl, 0), (sl, 0), (sl, .035), (-sl, .035)], f.o - f.w * .014, f.u, f.v, .014, 'chapa')
    for i, w in enumerate(W):
        if i: L += w.L + w.remaches(.022, .08)
        L += cordon(w.esq[1], w.esq[2]); a, b = w.esq[3], w.esq[2]
        if i: L += tubo([a + Y * .004, b + Y * .004], .013, n_(8, 4), 'chapa', .7)        # canto enrollado
        if i in (1, 2, 8, 9): e = abs(w.p[0, 0]) - .05; L += w.sobre([(-e, .07), (e, .07), (e + .01, h - .09), (-e - .01, h - .09)], .010, .012, paso=.16)
        if FINO and i: L += [q for x in ((-.25, .25) if abs(w.p[0, 0]) > .3 else (0,)) for q in extr([(0, 0), (.05, 0), (.008, .40), (0, .40)], w.en(x - .004, .02, -.014), -w.w, w.v, .008, 'chapa', .001)]      # cartelas interiores
    L += techo(d(B), y0 + .006, .012, 'chapa', [circ(.705, n_(48, 16), (0, ZT))]) + [torno([(.705, -.012), (.745, -.012), (.745, .002), (.705, .002), (.705, -.012)], c + Y * y0, Y, n_(56, 18), 'acero', .5)]
    # cesto: piso giratorio, columnas y montantes de los muñones
    yp = .635; L += [torno([(0, -.012), (.675, -.012), (.675, 0), (0, 0)], c + Y * yp, Y, n_(40, 14), 'piso', .9)] + [q for a in (40, 140, 220, 320) for q in tubo([c + V(.655 * np.cos(np.radians(a)), yp, .655 * np.sin(np.radians(a))), c + V(.655 * np.cos(np.radians(a)), y0 - .01, .655 * np.sin(np.radians(a))), c + V(.73 * np.cos(np.radians(a)), y0 - .0, .73 * np.sin(np.radians(a)))], .016, n_(8, 4), 'chapa', .7)]
    gz, gy = g[2], g[1]
    for s in (1, -1):
        L += perfil([(gz - .24, yp), (gz + .30, yp), (gz + .27, yp + .10), (gz + .115, gy - .28), (gz + .085, gy + .02), (gz + .05, gy + .075), (gz - .05, gy + .075), (gz - .085, gy + .02), (gz - .115, gy - .28), (gz - .21, yp + .10)], s * .172, s * .190, 'arma', .004) + perfil([(gz - .012, yp + .05), (gz + .012, yp + .05), (gz + .012, gy - .12), (gz - .012, gy - .12)], s * .19, s * .235, 'arma', .003)
        L += cil((s * .165, gy, gz), (s * .222, gy, gz), .078, 'arma', 24, bis=.005) + cil((s * .22, gy, gz), (s * .234, gy, gz), .040, 'acero', 16, bis=.003) + [q for a in range(0, 360, 60) for q in perno((s * .222, gy + .062 * np.sin(np.radians(a)), gz + .062 * np.cos(np.radians(a))), s * X, .75)]
        L += [q for z in (-.18, .24) for q in perfil([(gz + z - .035, yp), (gz + z + .035, yp), (gz + z + .035, yp + .014), (gz + z - .035, yp + .014)], s * .165, s * .25, 'arma', .002)] + [q for z in (-.18, .24) for q in perno((s * .225, yp + .014, gz + z), Y)]
        # equilibradores: los dos cartuchos verticales del original
        o = V(s * .255, 1.00, gz + .235); L += [torno([(0, 0), (.034, 0), (.045, .012), (.045, .40), (.034, .412), (0, .412)], o, Y, n_(18, 7), 'arma', quiebre=40)] + cil(o + Y * .41, V(s * .215, gy - .17, gz + .06), .010, 'acero', 8) + caja(o + V(-s * .035, .06, 0), (.07, .05, .05), 'arma', .004) + caja(o + V(-s * .035, .34, 0), (.07, .05, .05), 'arma', .004) + cil(V(s * .185, gy - .17, gz + .06), V(s * .235, gy - .17, gz + .06), .016, 'acero', 10)
    t = np.radians(-52); q = V(0, gy + .472 * np.sin(t), gz + .472 * np.cos(t)); L += cil(q - X * .185, q + X * .30, .016, 'acero', 10); w = np.radians(np.arange(n_(28, 8)) * 360 / n_(28, 8)); L += perfil(np.c_[q[2] + np.where(np.arange(len(w)) % 2, .033, .041) * np.cos(w), q[1] + np.where(np.arange(len(w)) % 2, .033, .041) * np.sin(w)], .024, .076, 'acero', .001)
    # mandos: cajas de engranajes y volantes; izquierda eleva, derecha gira
    for s in (1, -1):
        o = V(s * .34, 1.36, gz + .29); L += caja(o, (.12, .15, .13), 'arma', .012) + cil(o + V(-s * .15, 0, 0), o - V(s * .05, 0, 0), .020, 'acero', 10) + cil(o - Y * .07, V(o[0], yp, o[2]), .022, 'arma', 12) + cil(V(o[0], yp, o[2]), V(o[0], yp + .012, o[2]), .055, 'arma', 16) + [q for a in (-.045, .045) for b in (-.05, .05) for q in perno(o + V(s * .06, a, b), s * X, .7)] + cil(o + V(0, .06, -.02), o + V(0, .10, -.04), .035, 'arma', 14, bis=.004) + volante(o + V(0, .135, -.115), (0, .50, -.86), .105, .10)
        # asiento de chapa sobre brazo, respaldo y apoyapiés
        a = V(s * .42, 1.10, ZT - .20); L += [torno([(0, -.012), (.09, -.008), (.155, .012), (.182, .048), (.177, .053), (.155, .028), (.095, .004), (0, .002)], a, Y, n_(26, 9), 'chapa', quiebre=60), torno([(.125, .008), (.135, .022), (.120, .034), (0, .030)], a, Y, n_(24, 8), 'cuero', quiebre=70)] + cil(a - Y * .012, V(a[0], yp, a[2]), .022, 'arma', 12) + cil(V(a[0], yp, a[2]), V(a[0], yp + .012, a[2]), .07, 'arma', 16) + tubo([a + V(0, -.02, -.02), a + V(0, -.02, -.17), a + V(0, .06, -.205), a + V(0, .20, -.205)], .011, n_(7, 4), 'acero', .6) + caja(a + V(0, .24, -.198), (.22, .13, .022), 'cuero', .010) + caja(a + V(0, .24, -.214), (.20, .11, .008), 'chapa', .003)
        L += perfil([(ZT + .30, yp), (ZT + .46, yp), (ZT + .46, yp + .10)], s * .36, s * .50, 'piso', .002)
        v.nodo('puesto_apuntador_' + ('izq' if s > 0 else 'der'), a + Y * .034, 'torre', mira='+z', nota='asiento: cadera'); 
    v.nodo('puesto_conductor', (.31, .62, .55), None, mira='+z')
    # estante trasero: ocho peines parados, dos filas de cuatro
    z1, z2 = ZT - .855, ZT - .985; L += caja((0, y0 + .018, ZT - .92), (1.17, .012, .33), 'chapa', .002) + [q for z in (ZT - .785, ZT - .92, ZT - 1.055) for q in caja((0, y0 + .20, z), (1.18, .030, .006), 'chapa', .001)] + [q for x in np.linspace(-.58, .58, 5) for q in caja((x, y0 + .12, ZT - .92), (.006, .21, .28), 'chapa', .001)]; v.mete('torre', L)
    for i in range(8): x = -.435 + .29 * (i % 4); k = 'ati' if i % 4 in (0, 1, 2) else 'at'; j = sum(1 for q in range(i) if (q % 4 == 3) == (k == 'at')); v.puesta(f'peine_{k}' + (f'_{j + 1}' if j else ''), '_' + k, V(x, y0 + .030, z1 if i < 4 else z2), 'torre', np.stack([Z, X, Y], 1))
    v.deco += [('escarapela', W[i].en(0, .26, .024), W[i].u, W[i].v, W[i].w, (.17, .17), .85) for i in (2, 9)]
    L = bofors_fijo(); pa = .805; L += extr([(-.165, -.215), (.165, -.215), (.165, .27), (.12, .315), (-.12, .315), (-.165, .27)], (0, 0, pa), X, Y, .016, 'blindaje', .004) + [q for x in (-.14, .14) for y in np.arange(-.185, .27, .0875) for q in perno((x, y, pa + .016), Z, .9)] + [q for s in (1, -1) for q in extr([(0, 0), (.11, 0), (0, .10)], (s * .115 + .005, .095, pa), -Z, Y, .010, 'arma', .001)] + [torno([(.150, .016), (.150, .030), (.125, .036), (.112, .036)], (0, 0, pa), Z, n_(32, 10), 'blindaje')]      # mantelete que acompaña al caño
    v.mete('canon', L, g); v.mete('tubo', tubo_aa(), g); v.nodo('punto_boca', g + V(0, 0, 2.833), 'tubo'); v.puesta('peine_cargado', '_ati', g + V(0, .285, -.298), 'canon')
    return dict(canon=(-5, 90))
def bofors_fijo(): return cajon(.585, True) + sector() + manguito() + miras()

# ---------- medición del escaneo
def mide(f):
    b = open(f, 'rb').read(); m = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + m]); B = b[28 + m:]; P = []; M = np.eye(4)
    for me in J['meshes']: a = J['accessors'][me['primitives'][0]['attributes']['POSITION']]; w = J['bufferViews'][a['bufferView']]; s = w.get('byteStride', 12); P.append(np.ndarray((a['count'], 3), '<f4', B, w.get('byteOffset', 0) + a.get('byteOffset', 0), (s, 4)).astype(float))
    for i in (0, 1, 3): M = M @ np.array(J['nodes'][i]['matrix']).reshape(4, 4).T
    P = (np.concatenate(P) @ M[:3, :3].T + M[:3, 3]) * [-35, 35, -35]; q = P[(P[:, 2] > P[:, 2].max() - 1.4) & (P[:, 1] > .35) & (abs(P[:, 0]) < .21)]; c = q.mean(0); _, _, w = np.linalg.svd(q - c, full_matrices=False); d = w[0] * np.sign(w[0][2]); t = (P - c) @ d; r = np.linalg.norm(P - c - t[:, None] * d, axis=1); fin = t[r < .1].max(); R = {k: np.median(r[(abs(fin - t - k) < .02) & (r < .16)]) for k in (.0, .35, 1.0, 1.6, 1.8)}
    print('escaneo a escala 35 m/u: largo de marcha %.2f m (real 6,38), radios del caño en mm a 0/0,35/1,0/1,6/1,8 m de la boca:' % np.ptp(P[:, 2]), *(round(1e3 * v) for v in R.values()))
    for k, v in {.0: .057, .35: .0355, 1.0: .039, 1.6: .045, 1.8: .084}.items(): assert abs(R[k] - v) < .007, ('el escaneo no coincide con las medidas usadas', k, R[k], v)

# ---------- animación de muestra
q_ = lambda e, g: [float(k) for k in np.r_[np.asarray(e, float) * np.sin(np.radians(g) / 2), np.cos(np.radians(g) / 2)]]
def muestra(v, tipo):
    tb = v.N['tubo']['piv'] - v.N['canon']['piv']; T, D = [0.], [0.]
    for t in ((1., 3.5, 6.5, 9.) if tipo == 'asalto' else (4.6, 5.1, 5.6, 6.1, 10., 10.5, 11., 11.5)): T += [t, t + .05, t + .36]; D += [0, -.20, 0]
    R = [('tubo', 'translation', T, [(tb + V(0, 0, d)).tolist() for d in D])]; gi = lambda n, e, t, g: R.append((n, 'rotation', t, [q_(e, k) for k in g]))
    if tipo == 'bofors': gi('canon', X, [0, 2, 4, 8, 12], [0, 5, 0, -90, 0]); return {'muestra': R}
    gi('torre', Y, [0, 1.5, 3, 5.5, 8, 10.5, 12], [0, 0, 60, 180, 300, 360, 360])
    if tipo == 'asalto': gi('canon', X, [0, .8, 1.5, 3, 4.5, 6, 8, 12], [0, 8, 8, -18, -18, 0, 0, 0]); gi('escotilla', X, [0, 9, 10, 11, 12], [0, 0, -115, -115, 0])
    else: gi('canon', X, [0, 1.5, 3, 4.5, 6.5, 8.5, 9.8, 12], [0, 5, 5, -45, -45, -90, -90, 0])
    M = [(0, 0), (15, 0), (15, -10), (-15, -10), (-15, 6), (0, 0), (0, 0)]; R.append(('mg_casco', 'rotation', [0, 1, 2, 4, 5, 6, 12], [cuat(giro(Y, a) @ giro(X, b)) for a, b in M])); return {'muestra': R}
def hace(tipo, orig, lt, ruta, lado, img):
    v = Vehiculo(); v.orig = orig; v.proto = {k: peine(k) for k in ('at', 'ati')}
    if tipo == 'bofors':
        v.nodo('canon', (0, 0, 0), None, ejes='x: elevación de −5° (x = +5°) a +90° (x = −90°)'); v.nodo('tubo', (0, 0, 0), 'canon', ejes='z: retroceso de 0 a −0,20 m'); piel.BOCA[0] = 2.83; v.mete('canon', bofors_fijo()); v.mete('tubo', tubo_aa()); v.nodo('punto_boca', (0, 0, 2.833), 'tubo'); v.puesta('peine_cargado', '_ati', V(0, .285, -.298), 'canon')
        for i, k in enumerate(('at', 'ati')): v.puesta('peine_' + k, '_' + k, V(.55 + .2 * i, 0, -.2), None)
        lim = dict(canon=(-5, 90)); cr = CREDB
    else: chasis(v, orig, 'E.A. 21' if tipo == 'asalto' else 'E.A. 34'); lim = asalto(v, lt) if tipo == 'asalto' else antiaereo(v); cr = CRED + '; ' + CREDB
    if ruta: v.guarda(ruta, lado, img, muestra(v, tipo), dict(elevacion_grados=lim['canon'], retroceso_m=.2, **({} if tipo == 'bofors' else dict(oruga_recorrido=PIE['oruga']))), 'bofors_40mm' if tipo == 'bofors' else 'vickers_' + tipo, cr)
    return v
PIE = json.load(open(AQUI + '/vickers33/pie.json'))
if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('--escaneo'); a.add_argument('--salida', default=RAIZ + '/recursos/vickers_bofors'); a.add_argument('--solo'); a.add_argument('--liviano', action='store_true'); a.add_argument('--fino', action='store_true'); a.add_argument('--tubo', type=float, default=TUBOS['corto']); a.add_argument('--lado', type=int); a = a.parse_args(); os.makedirs(a.salida, exist_ok=True)
    if a.escaneo: mide(a.escaneo)
    f = RAIZ + '/modelos/vickers33.glb'; orig = lee(f); b = open(f, 'rb').read(); m = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + m]); im = []
    for i in range(3): w = J['bufferViews'][J['images'][i]['bufferView']]; im.append(b[28 + m + w.get('byteOffset', 0):][:w['byteLength']])
    import io
    def chica(x): s = io.BytesIO(); Image.open(io.BytesIO(x)).convert('RGB').resize((1024, 1024), Image.LANCZOS).save(s, 'JPEG', quality=86); return s.getvalue()
    for FINO in [True] * (not a.liviano) + [False] * (not a.fino):
        for t in ('asalto', 'antiaereo', 'bofors'):
            if a.solo and t != a.solo or t == 'bofors' and not FINO: continue
            lado = a.lado or (1024 if not FINO else 2048 if t == 'bofors' else 4096); hace(t, orig, a.tubo, f"{a.salida}/{'bofors_40mm' if t == 'bofors' else 'vickers_' + t}{'' if FINO else '_l'}.glb", lado, im if FINO else [chica(x) for x in im])
