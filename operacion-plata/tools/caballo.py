#!/usr/bin/env python3
"""El caballo criollo: esqueleto y galope de modelos/caballo.glb (Ayan, CC BY 4.0) -> modelos/caballo_criollo.glb.
   Uso: python3 tools/caballo.py [SALIDA.glb | --gris MALLA.npz | --liviano]   --liviano, después de la corrida normal: assets/criollo y la ficha k_caballo. Necesita lo mismo que tools/mula.py, de donde importa volumen, pesos y pintura (no la modifica).
   1. esculpe el cuerpo nuevo en un volumen: cada parte es una sucesión de cortes (abajo, arriba, medio ancho), y encima van músculos, surcos y cara
   2. deforma el caballo de origen hasta esas mismas proporciones: de ahí salen las articulaciones y los pesos
   3. saca la malla, pinta pelaje y relieve desde la posición en el cuerpo, y agrega crin, cola, ojos y apero
   Medidas en metros: x hacia la cola (mira a -x), y hacia arriba, z a su izquierda. Suelo en y = 0. Cruz a 1,44."""
import os, sys, numpy as np
sys.dont_write_bytecode = True
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ)
import mula as M
from mula import st, uni, dice, en, zona, smin, gradiente, tubo, elip
from scipy import ndimage as ni
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Rot
RAIZ = os.path.dirname(AQ); GRIS = '--gris' in sys.argv
M.H = H = .0052 if GRIS and '--fino' not in sys.argv else .0035; NZ = int(.70 / H / 2) * 2
M.LO = LO = np.array([-1.48, -.03, -(NZ - 1) / 2 * H]); M.DIM = DIM = np.array([int(2.52 / H), int(2.06 / H), NZ])

# ---------- 1. cortes: abajo (x, y), arriba (x, y), medio ancho, dónde es más ancho (0 abajo, 1 arriba), redondez de abajo y de arriba, centro en z ----------
TRONCO = [(-.772, 1.00, -.772, 1.12, .045, .5, 2.0, 2.0), (-.755, .945, -.755, 1.18, .098, .48, 2.0, 2.0), (-.70, .872, -.70, 1.26, .162, .45, 2.1, 2.1), (-.61, .805, -.61, 1.36, .212, .45, 2.2, 2.0), (-.46, .775, -.46, 1.42, .238, .46, 2.2, 1.9), (-.30, .763, -.30, 1.440, .250, .46, 2.15, 1.75), (-.17, .760, -.17, 1.432, .266, .46, 2.1, 1.85), (0, .762, 0, 1.411, .284, .48, 2.1, 2.1), (.13, .790, .13, 1.422, .287, .50, 2.1, 2.2),
    (.25, .840, .25, 1.447, .274, .52, 2.1, 2.2), (.36, .885, .36, 1.470, .254, .55, 2.0, 2.15), (.48, .905, .48, 1.477, .262, .58, 2.0, 2.2), (.62, .930, .62, 1.450, .262, .56, 2.1, 2.2), (.73, .950, .73, 1.404, .236, .52, 2.2, 2.1), (.80, .985, .80, 1.352, .190, .50, 2.2, 2.0), (.840, 1.03, .840, 1.300, .132, .50, 2.1, 2.0), (.860, 1.085, .860, 1.245, .080, .5, 2.0, 2.0), (.868, 1.13, .868, 1.20, .032, .5, 2.0, 2.0)]
CUELLO = [(-.990, 1.515, -1.045, 1.810, .068, .50, 2.0, 2.0), (-.945, 1.425, -.920, 1.790, .084, .48, 2.1, 1.75), (-.880, 1.29, -.715, 1.730, .098, .44, 2.1, 1.65), (-.820, 1.14, -.51, 1.592, .122, .42, 2.1, 1.6), (-.755, 1.00, -.32, 1.455, .168, .42, 2.2, 1.7), (-.62, .93, -.12, 1.400, .19, .45, 2.2, 1.9)]
CABEZA = [(-.990, 1.590, -1.070, 1.825, .078, .55, 2.0, 2.0), (-.984, 1.518, -1.146, 1.797, .096, .62, 2.0, 2.3), (-1.026, 1.466, -1.207, 1.750, .1015, .64, 2.0, 2.5), (-1.090, 1.440, -1.264, 1.680, .0895, .66, 2.1, 2.5), (-1.160, 1.410, -1.318, 1.604, .0745, .62, 2.2, 2.4), (-1.226, 1.379, -1.366, 1.524, .0645, .55, 2.3, 2.3), (-1.278, 1.346, -1.408, 1.458, .0655, .52, 2.4, 2.4), (-1.332, 1.316, -1.429, 1.406, .057, .50, 2.4, 2.4), (-1.362, 1.318, -1.433, 1.378, .044, .50, 2.2, 2.2)]
# de frente el criollo es macizo: lo que ensanchan tronco, cuello y quijada las medidas tomadas de perfil
TRONCO = [(*q[:4], q[4] * 1.085, *q[5:]) for q in TRONCO]; CUELLO = [(*q[:4], q[4] * k, *q[5:]) for q, k in zip(CUELLO, (1.20, 1.24, 1.26, 1.24, 1.14, 1.08))]; CABEZA = [(*q[:4], q[4] * k, *q[5:]) for q, k in zip(CABEZA, (1.14, 1.10, 1.08, 1.06, 1.03, 1, 1, 1, 1))]
# mano (pata delantera): atrás, adelante
MANO = [(-.42, 1.10, -.62, 1.10, .060, .50, 2.0, 2.0, .135), (-.365, .965, -.655, .955, .085, .50, 2.1, 2.1, .150), (-.368, .875, -.612, .845, .078, .50, 2.1, 2.1, .150), (-.382, .770, -.583, .765, .069, .50, 2.1, 2.1, .146), (-.398, .650, -.556, .665, .0565, .54, 2.2, 2.1, .139), (-.413, .560, -.538, .565, .0475, .55, 2.4, 2.2, .134), (-.412, .505, -.535, .510, .0505, .55, 2.5, 2.6, .132), (-.411, .465, -.533, .470, .0520, .60, 2.4, 2.8, .131), (-.424, .430, -.521, .430, .0455, .62, 2.1, 2.5, .131),
    (-.440, .385, -.507, .385, .0335, .58, 2.0, 2.1, .131), (-.446, .300, -.499, .300, .0295, .52, 2.0, 2.0, .132), (-.437, .235, -.499, .238, .0345, .52, 2.0, 2.1, .134), (-.414, .187, -.503, .195, .0470, .52, 2.1, 2.3, .136), (-.409, .158, -.511, .172, .0455, .50, 2.1, 2.3, .138), (-.436, .108, -.526, .136, .0360, .50, 2.2, 2.2, .141), (-.442, .078, -.541, .108, .0400, .50, 2.2, 2.2, .143), (-.437, .052, -.552, .080, .0480, .50, 2.2, 2.2, .145)]
TEND_M = [(-.408, .500, -.440, .500, .014, .5, 2, 2, .131), (-.415, .435, -.442, .435, .0145, .5, 2, 2, .131), (-.421, .380, -.456, .380, .0155, .5, 2, 2, .131), (-.419, .290, -.455, .290, .0155, .5, 2, 2, .132), (-.409, .225, -.437, .230, .0175, .5, 2, 2, .134), (-.404, .175, -.44, .18, .022, .5, 2, 2, .137)]
CASCO_M = [(-.440, .060, -.5505, .0845, .0495, .55, 2.0, 2.1, .145), (-.446, .030, -.573, .045, .0560, .56, 2.0, 2.1, .146), (-.452, -.004, -.596, -.004, .0630, .56, 2.0, 2.1, .147)]
MANO = [(q[0] + .004 * k, q[1], q[2] - .012 * k, q[3], q[4] * (1 + .17 * k), *q[5:8], q[8] + .010) for q in MANO for k in [float(np.clip((q[1] - .40) / .30, 0, 1))]]; TEND_M = [(*q[:8], q[8] + .010) for q in TEND_M]; CASCO_M = [(*q[:8], q[8] + .008) for q in CASCO_M]
# pata trasera
PATA = [(.80, 1.26, .52, 1.27, .070, .5, 2.0, 2.0, .120), (.846, 1.10, .46, 1.14, .097, .5, 2.2, 2.2, .140), (.834, .985, .428, .995, .094, .5, 2.2, 2.2, .148), (.812, .880, .463, .905, .086, .5, 2.2, 2.2, .150), (.792, .800, .522, .822, .0735, .52, 2.2, 2.2, .150), (.800, .725, .604, .742, .059, .58, 2.0, 2.2, .147), (.826, .660, .672, .660, .0455, .62, 2.0, 2.2, .144), (.862, .612, .722, .595, .0410, .60, 2.0, 2.3, .142), (.880, .570, .757, .545, .0450, .60, 2.1, 2.5, .141), (.884, .515, .783, .493, .0455, .58, 2.2, 2.5, .141), (.882, .460, .808, .445, .0390, .58, 2.1, 2.3, .141),
    (.877, .395, .826, .390, .0325, .55, 2.0, 2.1, .142), (.880, .310, .832, .310, .0305, .52, 2.0, 2.0, .143), (.886, .255, .830, .260, .0350, .52, 2.0, 2.1, .144), (.910, .205, .826, .215, .0460, .52, 2.1, 2.3, .145), (.914, .172, .820, .188, .0445, .50, 2.1, 2.3, .146), (.896, .122, .808, .150, .0355, .50, 2.2, 2.2, .148), (.900, .084, .795, .116, .0395, .50, 2.2, 2.2, .149), (.908, .055, .784, .083, .0470, .50, 2.2, 2.2, .150)]
PATA = [(q[0], q[1], q[2] - .010 * k, q[3], q[4] * (1 + .15 * k), *q[5:8], q[8] + .012) for q in PATA for k in [float(np.clip((q[1] - .55) / .25, 0, 1))]]
TEND_P = [(.785, .810, .745, .810, .022, .5, 2, 2, .146), (.822, .725, .770, .722, .0150, .5, 2, 2, .143), (.866, .655, .805, .645, .0120, .5, 2, 2, .141), (.904, .602, .840, .588, .0165, .5, 2.2, 2.2, .140), (.910, .560, .872, .552, .0175, .5, 2.2, 2.2, .140), (.907, .490, .868, .488, .0155, .5, 2, 2, .141), (.904, .400, .868, .400, .0150, .5, 2, 2, .142), (.906, .290, .870, .290, .0155, .5, 2, 2, .143), (.915, .230, .886, .234, .0175, .5, 2, 2, .145), (.918, .185, .886, .19, .022, .5, 2, 2, .146)]
CASCO_P = [(.906, .060, .7860, .0875, .0480, .55, 2.0, 2.1, .150), (.900, .030, .7670, .045, .0535, .56, 2.0, 2.1, .151), (.892, -.004, .7460, -.004, .0590, .56, 2.0, 2.1, .152)]
TEND_P = [(*q[:8], q[8] + .012) for q in TEND_P]; CASCO_P = [(*q[:8], q[8] + .012) for q in CASCO_P]
def corre(y, trasera, lado):   # las patas no están a la par: lo que se adelanta cada una
    return (-.012 - .020 * st(.95, .60, y) if lado > 0 else -.012 - .088 * st(1.0, .58, y)) if trasera else (0 * y if lado > 0 else -.022 * st(.95, .5, y))

def bloque(lo, hi): a = np.maximum(np.floor((np.array(lo) - LO) / H).astype(int), 0); b = np.minimum(np.ceil((np.array(hi) - LO) / H).astype(int), DIM); return tuple(slice(*q) for q in zip(a, b))
def ejes(s): return [np.arange(q.start, q.stop) * H + LO[k] for k, q in enumerate(s)]
def normal(d):   # de función cualquiera a distancia aproximada
    g = np.gradient(d, H); m = np.sqrt(g[0] ** 2 + g[1] ** 2 + g[2] ** 2); return d / np.maximum(m, .35)
def cortes(E, s, tapa=(.05, .05), lado=1, dx=None):
    """distancia al cuerpo que forman los cortes E, en el bloque s"""
    E = np.array([list(q) + [0.] * (9 - len(q)) for q in E], float); n = 26 * (len(E) - 1) + 1; k = np.arange(len(E)); S = PchipInterpolator(k, E)(np.linspace(0, k[-1], n)); S = ni.gaussian_filter1d(S, 5, axis=0, mode='nearest')
    X, Y, Z = ejes(s); x, y = np.meshgrid(X, Y, indexing='ij'); x = x - (dx(y) if dx else 0); mej = np.full(x.shape, 9., np.float32); q = np.zeros(x.shape, np.float32); t = np.zeros(x.shape, np.float32); ex = np.zeros(x.shape, np.float32)
    v = S[:, 2:4] - S[:, :2]; L = np.linalg.norm(v, axis=1); f = lambda i: ((x - S[i, 0]) * v[i, 1] - (y - S[i, 1]) * v[i, 0]) / L[i]; p = lambda i: ((x - S[i, 0]) * v[i, 0] + (y - S[i, 1]) * v[i, 1]) / L[i] ** 2
    c = (S[:, :2] + S[:, 2:4]) / 2; w0 = c[-1] - c[0]; h = n // 2; w0 = c[h + 1] - c[h]; sg = np.sign(w0[0] * v[h, 1] - w0[1] * v[h, 0]); fa = f(0) * sg   # f crece al avanzar de corte en corte
    for i in range(n - 1):
        fb = f(i + 1) * sg; m = (fa >= 0) & (fb < 0); a = fa / np.maximum(fa - fb, 1e-9); tt = p(i) * (1 - a) + p(i + 1) * a; c = np.abs(tt - .5); m &= c < mej; mej[m] = c[m]; q[m] = (i + a)[m]; t[m] = tt[m]; fa = fb
    for i, e, r in ((0, -f(0) * sg, tapa[0]), (n - 1, f(n - 1) * sg, tapa[1])): tt = p(i); m = (e > 0) & (np.abs(tt - .5) < mej); mej[m] = np.abs(tt - .5)[m]; q[m] = i; t[m] = tt[m]; ex[m] = (e / r)[m]
    fuera = mej > 8; w, c, nb, nt, zc = [np.interp(q, np.arange(n), S[:, j]).astype(np.float32) for j in range(4, 9)]; l = np.interp(q, np.arange(n), L).astype(np.float32); u = np.abs(np.where(t > c, (t - c) / np.maximum(1 - c, .05), (c - t) / np.maximum(c, .05))); N = np.where(t > c, nt, nb)
    d = np.empty((len(X), len(Y), len(Z)), np.float32); uN = np.minimum(u, 9) ** N; es = np.minimum(w, l / 2)
    for k, z in enumerate(Z): a = np.minimum(np.abs(z * lado - zc) / w, 9); d[:, :, k] = (np.sqrt((a ** N + uN) ** (2 / N) + np.minimum(ex, 9) ** 2) - 1) * es
    d[fuera] = .2; return normal(d)

# ---------- 2. músculos y surcos, dibujados de costado: puntos, ancho, alto en mm (positivo sale, negativo entra) ----------
BULTO = [(-.475, .985, .095, .125, 25, 13), (-.655, 1.035, .060, .085, 15, 9), (-.49, 1.20, .055, .15, -35, 6), (-.385, 1.25, .045, .13, -28, 5), (-.60, 1.36, .15, .05, -42, 5), (-.73, 1.50, .15, .055, -47, 5), (-.90, 1.60, .07, .10, 20, 4), (-.33, 1.385, .09, .035, -8, -5),
    (.315, 1.365, .045, .032, 10, 9), (.345, 1.19, .045, .11, 10, -10), (.54, 1.34, .16, .065, -12, 7), (.60, 1.14, .11, .15, 10, 8), (.485, .965, .060, .060, 0, 9), (.765, 1.14, .040, .15, 8, 7), (.10, 1.00, .22, .13, 0, 5), (-.16, 1.12, .07, .17, -8, -4), (.10, 1.385, .25, .030, 4, 5), (-.36, 1.05, .020, .10, -8, -4)]
SURCO = [([(-1.005, 1.76), (-.966, 1.64), (-.968, 1.54), (-1.0, 1.475)], .020, -8), ([(-.30, 1.33), (-.315, 1.17), (-.345, 1.03), (-.385, .92), (-.45, .865)], .030, -6.8), ([(-.47, 1.27), (-.475, 1.14), (-.535, 1.04), (-.60, .965), (-.63, .91)], .028, -6.0), ([(-.44, 1.40), (-.55, 1.27), (-.65, 1.15), (-.715, 1.05)], .038, -6.0),
    ([(-.965, 1.50), (-.895, 1.385), (-.83, 1.25), (-.775, 1.12), (-.745, 1.04)], .026, -6.8), ([(-.935, 1.47), (-.865, 1.34), (-.80, 1.20), (-.765, 1.09)], .032, 3.4), ([(-.915, 1.70), (-.80, 1.61), (-.68, 1.49), (-.57, 1.38)], .032, -3.0), ([(-.40, 1.33), (-.43, 1.20), (-.46, 1.12)], .021, -2.5),
    ([(.325, 1.33), (.345, 1.20), (.375, 1.05), (.43, .935)], .033, -6.0), ([(.685, 1.36), (.725, 1.22), (.735, 1.08), (.72, .96), (.70, .86)], .026, -5.1), ([(.47, 1.28), (.52, 1.16), (.545, 1.03), (.56, .93)], .032, -3.4), ([(.42, 1.40), (.50, 1.30), (.62, 1.22)], .032, -2.5), ([(-.36, .875), (-.20, .865), (.0, .88), (.2, .93), (.33, .99)], .038, -2.5)]
def curva(P, n=90): P = np.array(P, float); k = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; return PchipInterpolator(k, P)(np.linspace(0, k[-1], n))
def cerca2(x, y, P):   # distancia a una curva y cuánto pesa (se pierde en las puntas)
    C = curva(P); d, i = cKDTree(C).query(np.c_[x.ravel(), y.ravel()]); u = i / (len(C) - 1); return d.reshape(x.shape), (st(0, .18, u) * st(1, .82, u) * .85 + .15).reshape(x.shape)
def relieve(x, y, B, S):
    A = np.zeros(x.shape)
    for cx, cy, rx, ry, a, mm in B: a = np.radians(a); u, v = (x - cx) * np.cos(a) + (y - cy) * np.sin(a), -(x - cx) * np.sin(a) + (y - cy) * np.cos(a); A += mm * np.exp(-1.3 * ((u / rx) ** 2 + (v / ry) ** 2))
    for P, w, mm in S: d, k = cerca2(x, y, P); A += mm * k * np.exp(-(d / w) ** 2)
    return A * 1e-3
PATAS_R = dict(mano=([(-.475, .78, .055, .09, 8, 5), (-.415, .80, .030, .09, 0, 4), (-.495, .478, .030, .035, 0, 2.5)], [([(-.455, .90), (-.45, .76), (-.448, .64), (-.445, .555)], .011, -4.5), ([(-.445, .44), (-.449, .36), (-.447, .27), (-.442, .215)], .0062, -3.2), ([(-.50, .52), (-.455, .50), (-.425, .47)], .008, -2), ([(-.43, .165), (-.47, .135), (-.52, .145)], .010, -2)]),
    pata=([(.66, .80, .07, .085, 30, 6), (.755, .80, .03, .08, 15, 3), (.825, .515, .030, .030, 0, 3)], [([(.70, .90), (.745, .78), (.79, .70), (.845, .625)], .012, -5), ([(.876, .46), (.877, .38), (.879, .30), (.884, .24)], .0062, -3.2), ([(.79, .555), (.83, .545), (.865, .56)], .009, -2.5), ([(.85, .60), (.862, .55), (.866, .49)], .007, -2.5), ([(.895, .18), (.86, .15), (.82, .16)], .010, -2)]))

M.OREJA = OREJA = dict(base=np.array([-1.062, 1.792, .060]), punta=np.array([-1.126, 1.970, .112]), abre=np.array([-.72, -.10, .55])); ANCHO_O = ([0, .12, .3, .5, .7, .86, .95, 1.], [.026, .035, .043, .0435, .034, .022, .011, .002])
def oreja(X, z):
    b, u, o, s, L = M.eje_oreja(z); q = X - b; t = q @ u / L; tc = np.clip(t, 0, 1); q = q - np.outer(np.sin(tc * np.pi) * .010, [1., 0, 0]) + np.outer(tc ** 3 * .012, [0, 0, z]); w = np.interp(tc, *ANCHO_O); e = np.interp(tc, ANCHO_O[0], [.027, .030, .029, .025, .019, .012, .007, .002]); a, c = q @ s, q @ o
    fuera = (np.sqrt((a / w) ** 2 + (c / e) ** 2 + 1e-9) - 1) * np.minimum(w, e); fuera = np.maximum(fuera, (np.abs(t - .5) - .5) * L); wi, ei = np.maximum(w - .0055, .001), np.maximum(e * 1.25, .002); dentro = (np.sqrt((a / wi) ** 2 + ((c - e * .80) / ei) ** 2 + 1e-9) - 1) * np.minimum(wi, ei); return -smin(-fuera, np.maximum(dentro, (.14 - t) * L * .6), .003)

# ---------- 3. cara ----------
M.ROJO = ROJO = .0228; OJO0 = np.array([-1.183, 1.682, .07]); DZ = np.array([-.34, .16, .92])
NARIZ = np.array([-1.390, 1.424, .052]); BOCA = [(-1.392, 1.345), (-1.352, 1.352), (-1.315, 1.372), (-1.283, 1.396)]
def pinceles(D, L):   # pincel esférico en el espacio, en espejo: centro, radios, giro de costado, mm
    for c, r, a, mm in L:
        a = np.radians(a); ca, sa = np.cos(a), np.sin(a); R = 2.3 * max(r[0], r[1]); l = [R, R, 2.3 * r[2]]
        for z in ((1, -1) if abs(c[2]) > 1e-6 else (1,)):
            o = np.array(c) * [1, 1, z]
            def f(d, X): q = X - o; u, v = q[:, 0] * ca + q[:, 1] * sa, -q[:, 0] * sa + q[:, 1] * ca; return d - mm * 1e-3 * np.exp(-1.6 * ((u / r[0]) ** 2 + (v / r[1]) ** 2 + (q[:, 2] / r[2]) ** 2))
            zona(D, o - l, o + l, f)
def raya(D, P, w, mm):   # surco o cordón por puntos del espacio, pegado a la piel, en espejo
    for z in (1, -1):
        C = curva(np.array(P, float) * [1, 1, z], 40)
        for _ in range(6): C = C - gradiente(D, C) * en(D, C)[:, None] * [0, 0, 1]
        k = cKDTree(C)
        def f(d, X): a, i = k.query(X, distance_upper_bound=w * 2.6); v = np.isfinite(a); u = np.minimum(i, 39) / 39; return d - np.where(v, mm * 1e-3 * np.exp(-(np.where(v, a, 9) / w) ** 2) * (st(0, .2, u) * st(1, .8, u) * .9 + .1), 0)
        zona(D, C.min(0) - w * 2.6, C.max(0) + w * 2.6, f)
def coma(q, z):   # del espacio a la forma del ollar: largo, ancho, profundidad
    r = np.radians(66); a, b = q[:, 0] * np.cos(r) + q[:, 1] * np.sin(r), -q[:, 0] * np.sin(r) + q[:, 1] * np.cos(r); return a, b - 6 * a ** 2 + .1 * a, q @ uni(np.array([-.55, .06, .80 * z]))
def cara(D):
    pinceles(D, [((-1.068, 1.575, .09), (.078, .085, .05), 0, 13), ((-1.03, 1.52, .07), (.045, .05, .05), 0, 4), ((-1.175, 1.708, .085), (.050, .024, .045), 35, 10), ((-1.135, 1.752, .080), (.022, .028, .035), 20, -10), ((-1.115, 1.690, .09), (.04, .022, .04), 0, 4), ((-1.10, 1.79, .055), (.045, .030, .04), 0, 4), ((-1.245, 1.66, .060), (.045, .020, .03), 58, -5), ((-1.262, 1.50, .06), (.060, .028, .04), 52, -5),
        ((-1.355, 1.392, .052), (.030, .032, .026), 0, 5), ((-1.300, 1.345, .035), (.032, .024, .03), 20, 5), ((-1.272, 1.375, .0), (.018, .016, .03), 0, -4), ((-1.325, 1.545, .0), (.06, .02, .022), 58, 2)])
    raya(D, [(-1.155, 1.628, .09), (-1.205, 1.590, .085), (-1.250, 1.535, .07)], .014, 6.5)        # cresta de la cara
    raya(D, [(-1.17, 1.575, .09), (-1.172, 1.51, .085), (-1.145, 1.455, .07), (-1.11, 1.45, .05)], .017, -6)   # borde del masetero
    raya(D, [(-1.215, 1.640, .09), (-1.250, 1.575, .07), (-1.288, 1.51, .06)], .007, 2.0); raya(D, [(-1.20, 1.52, .08), (-1.245, 1.475, .07), (-1.30, 1.43, .06)], .010, 2.6)   # venas y tendón del labio
    for z in (1, -1):
        dz = uni(DZ * [1, 1, z]); c = OJO0 * [1, 1, z]; h = np.linspace(-.06, .07, 260); v = en(D, c + h[:, None] * dz); c = c + dz * (h[np.argmax(v > 0)] - .0172); fr = uni(uni(np.cross([0, 1., 0], dz) * -z) + np.array([0, -.34, 0])); ar = np.cross(fr, dz); ar = ar * np.sign(ar[1])
        if z > 0: M.OJO = c
        def f(d, X):
            q = X - c; l = np.linalg.norm(q, axis=1); a, b = q @ fr, q @ ar; d = smin(d, l - ROJO - .0036, .014); arr = .0104 * np.sqrt(np.clip(1 - ((a + .002) / .0225) ** 2, 0, 1)); aba = .0088 * np.sqrt(np.clip(1 - (a / .0225) ** 2, 0, 1)); ab = np.maximum(b - arr, -b - aba) + .004 * (np.abs(a) > .0235)
            d = d - .0016 * np.exp(-((b - arr - .0035) / .0028) ** 2) * st(.030, .018, np.abs(a)) * (l < .045) + .0028 * np.exp(-((b - arr - .0115) / .0030) ** 2) * st(.032, .016, np.abs(a)) * (l < .05) + .0018 * np.exp(-((b + aba + .009) / .0032) ** 2) * st(.030, .014, np.abs(a)) * (l < .05)   # filo del párpado y pliegues
            return np.maximum(d, -np.maximum(np.maximum(l - ROJO - .006, ab), -(q @ dz)))
        zona(D, c - .06, c + .06, f); n = NARIZ * [1, 1, z]
        def g(d, X): a, b, p = coma(X - n, z); R = np.sqrt((a / .0345) ** 2 + (b / (.0175 - .16 * np.clip(a, -.02, .03))) ** 2); return d - .0055 * np.exp(-((R - 1.55) / .42) ** 2) * st(.040, .018, np.abs(p))   # aleta
        def g2(d, X): a, b, p = coma(X - n, z); R = (np.sqrt((a / .0315) ** 2 + (b / (.0155 - .14 * np.clip(a, -.02, .03))) ** 2 + 1e-6) - 1 + .35 * st(.005, -.03, p)) * .016; return -smin(-d, np.maximum(R, -(p + .030)), .004)   # hueco
        zona(D, n - .07, n + .07, g); zona(D, n - .065, n + .065, g2)
    k = cKDTree(curva(BOCA, 60))   # boca: un tajo que entra
    def f(d, X): a, i = k.query(X[:, :2]); u = i / 59; return d + .0075 * np.exp(-(a / .0042) ** 2) * st(1, .93, u) * st(-.016, .004, d + .004) - .0022 * np.exp(-((a - .010) / .006) ** 2) * st(1, .8, u)
    zona(D, (-1.43, 1.31, -.08), (-1.26, 1.43, .08), f)

# ---------- 4. cuerpo ----------
M.COLA = COLA = np.array([(.700, 1.368, .016), (.780, 1.355, .038), (.848, 1.300, .046), (.884, 1.20, .048), (.900, 1.05, .056), (.906, .90, .068), (.908, .76, .079), (.906, .62, .090), (.900, .50, .094), (.893, .40, .082), (.888, .32, .046)])
def volumen():
    D = np.full(DIM, .5, np.float32); m = NZ // 2; med = lambda lo, hi: (*bloque((*lo, 0), (*hi, .35))[:2], slice(m, NZ)); s = med((-.85, .68), (.95, 1.56)); D[s] = cortes(TRONCO, s, (.008, .008))
    s = med((-1.15, .85), (-.05, 1.90)); D[s] = smin(D[s], cortes(CUELLO, s, (.05, .10)), .035); s = med((-1.48, 1.26), (-.90, 1.92)); D[s] = smin(D[s], cortes(CABEZA, s, (.045, .012)), .016 + .012 * st(1.66, 1.78, ejes(s)[1])[None, :, None]); dice('tronco, cuello y cabeza')
    X, Y = [np.arange(DIM[k]) * H + LO[k] for k in (0, 1)]; x, y = np.meshgrid(X, Y, indexing='ij'); A = relieve(x, y, BULTO, SURCO).astype(np.float32) * 1.55; Z = np.arange(m, NZ) * H + LO[2]
    for k in range(m, NZ): D[:, :, k] -= A * st(.03, .09, Z[k - m])
    D[:, :, :m] = D[:, :, m:][:, :, ::-1]; dice('músculos')
    for de, (E, T, C, R) in ((1, (MANO, TEND_M, CASCO_M, PATAS_R['mano'])), (0, (PATA, TEND_P, CASCO_P, PATAS_R['pata']))):
        for z in (1, -1):
            caja = lambda x0, y0, z0, x1, y1, z1: bloque((x0, y0, z0 if z > 0 else -z1), (x1, y1, z1 if z > 0 else -z0)); x0, x1 = (-.75, -.28) if de else (.30, 1.02); s = caja(x0, -.03, .01, x1, 1.48, .30); dx = lambda y: corre(y, not de, z); sub = lambda s2: tuple(slice(a.start - b.start, a.stop - b.start) for a, b in zip(s2, s))
            g = cortes(E, s, (.10, .02), z, dx); s2 = caja(x0, .12, .06, x1, .85, .24); g[sub(s2)] = smin(g[sub(s2)], cortes(T, s2, (.03, .03), z, dx), .0115)
            xx, yy = np.meshgrid(*ejes(s)[:2], indexing='ij'); zz = ejes(s)[2] * z; A = relieve(xx - dx(yy), yy, *R).astype(np.float32); zc = np.interp(yy, [.1, .5, .8], [.14, .135, .15]); g -= A[:, :, None] * (.25 + .75 * st(-.02, .02, zz[None, None] - zc[:, :, None])).astype(np.float32)
            s3 = caja(x0, -.03, .05, x1, .125, .26); g[sub(s3)] = smin(g[sub(s3)], cortes(C, s3, (.012, .05), z, dx), .004); D[s] = smin(D[s], g, (.008 + .050 * st(.62, .95, yy)).astype(np.float32)[:, :, None])
    dice('patas'); D[:] = ni.gaussian_filter(D, .0026 / H); g = ni.gaussian_filter(D, .011 / H); w = (st(.84, .98, y) * st(-.98, -.84, x)).astype(np.float32)[:, :, None]; D += (g - D) * w; del g   # el tronco, más liso que patas y cabeza
    # pecho: pectorales y su surco; grupa partida, canal del lomo
    pinceles(D, [((-.735, .985, .075), (.055, .070, .060), 0, 15), ((-.735, 1.0, 0), (.06, .13, .022), 0, -16), ((-.70, .875, .06), (.05, .05, .05), 0, 7), ((-.76, 1.16, 0), (.05, .10, .03), 0, -4), ((-.69, .98, .165), (.05, .10, .022), 0, -7), ((-.65, .86, .0), (.07, .05, .02), 0, -7), ((.80, 1.10, 0), (.07, .17, .020), 0, -13), ((.5, 1.48, 0), (.20, .04, .018), 0, -4), ((.1, 1.42, 0), (.30, .04, .016), 0, -3.5)])
    for z in (1, -1):
        b, u, o, _, L = M.eje_oreja(z); zona(D, np.minimum(b, b + u * L) - .06, np.maximum(b, b + u * L) + .06, lambda d, X: smin(smin(d, np.linalg.norm(X - b - u * .008, axis=1) - .026, .025), oreja(X, z), .012))
    cara(D); j = int((0 - LO[1]) / H) + 1; D[:, :j] = np.maximum(D[:, :j], .001); dice('cara'); return D


# ---------- 5. del caballo de origen al nuevo: para articulaciones y pesos ----------
M.MARCAS = MARCAS = np.array([(-.30, 1.46, -.30, 1.44), (-.40, 1.60, -.46, 1.56), (-.50, 1.69, -.60, 1.66), (-.64, 1.80, -.80, 1.76), (-.76, 1.85, -.97, 1.81), (.08, 1.36, 0, 1.411), (.30, 1.39, .25, 1.447), (.53, 1.43, .48, 1.477), (.74, 1.33, .77, 1.38), (.825, 1.15, .872, 1.16), (.79, .95, .825, .95),
    (-.61, 1.15, -.775, 1.06), (-.595, 1.0, -.75, .95), (-.50, .90, -.60, .80), (-.1, .82, -.1, .762), (.1, .845, .13, .79), (.3, .92, .25, .845), (.42, .92, .41, .90), (-.71, 1.45, -.93, 1.40), (-.64, 1.25, -.835, 1.17),
    (-.375, .80, -.485, .80), (-.375, .48, -.476, .478), (-.385, .30, -.476, .30), (-.39, .17, -.46, .175), (-.46, .085, -.55, .09), (-.40, .07, -.445, .06), (-.49, 0, -.60, 0), (-.41, 0, -.457, 0),
    (.50, .92, .42, .93), (.62, .75, .62, .76), (.81, .56, .86, .58), (.70, .52, .72, .53), (.76, .30, .80, .30), (.745, .17, .81, .19), (.61, 0, .685, 0), (.745, 0, .835, 0),
    (-.80, 1.89, -1.06, 1.82), (-.945, 1.772, -1.184, 1.684), (-1.06, 1.67, -1.33, 1.585), (-1.145, 1.56, -1.435, 1.40), (-1.08, 1.46, -1.32, 1.315), (-.93, 1.53, -1.13, 1.42), (-.80, 1.58, -1.0, 1.50)], float); M.TPS = M._tps(); M.ANCHO = np.array([(-2., 1.), (2., 1.)])
def articula(R, v):
    J = R['J1']; J = {n: J[k].copy() for n, k in M.ID.items()}
    for n in ('spine.015', 'spine.016', 'spine.014', 'spine.012', 'spine.011'): J[n][2] = 0
    for l, z in (('L', 1), ('R', -1)):
        def eje(y, x0, x1, dy=.012): m = (np.abs(v[:, 1] - y) < dy) & (v[:, 0] > x0) & (v[:, 0] < x1) & (v[:, 2] * z > .02); a, b = v[m].min(0), v[m].max(0); return np.array([(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2])
        J['forearm.' + l], J['hand.' + l], J['f_toe.' + l] = eje(.472, -.7, -.3), eje(.180, -.7, -.3), eje(.095, -.7, -.3); J['upper_arm.' + l][2] = J['forearm.' + l][2]; J['foot.' + l] = eje(.545, .55, .93) + [.008, 0, 0]; J['r_toe.' + l] = eje(.188, .55, .93); J['shin.' + l][2] = J['foot.' + l][2] + .01
        b, u, o, s, L = M.eje_oreja(z); J['ear.' + l] = b + u * .02; J['ear.%s.001' % l] = b + u * L * .42; J['eye.' + l] = M.OJO * [1, 1, z]
    for n, y in zip(SP, (1.315, 1.17, 1.0, .84, .69)): J[n] = np.array([np.interp(y, COLA[::-1, 1], COLA[::-1, 0]), y, 0])
    return J
SP = ['spine.004', 'spine.003', 'spine.002', 'spine.001', 'spine']
def origen():   # el caballo de origen, deformado, con puntos sueltos sobre la piel
    P, F, W, J = M.fuente(); et = sum(W[:, M.ID[n]] for n in SP); a = lambda X: M.deforma(X) * np.c_[np.ones(len(X)), np.ones(len(X)), np.interp(X[:, 1], [.0, .55, .95, 1.2], [.76, .70, .95, 1.12])]; P1 = a(P); y0 = P1[:, 1].min(); J1 = a(J); J1[:, 1] -= y0; P1[:, 1] -= y0; F2 = F[et[F].max(1) < .4]
    ar = np.linalg.norm(np.cross(P1[F2[:, 1]] - P1[F2[:, 0]], P1[F2[:, 2]] - P1[F2[:, 0]]), axis=1) / 2; r = np.random.default_rng(7); t = np.repeat(np.arange(len(F2)), np.maximum(1, np.ceil(ar / 2.5e-5)).astype(int)); u = r.random((len(t), 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; b = np.c_[1 - u.sum(1), u]; return dict(pt=np.einsum('ij,ijk->ik', b, P1[F2[t]]), tri=t, bar=b, F=F2, W=W, J1=J1)
def pesos(R, v, f, J):
    c = COLA.copy(); c[:, 2] = .0005; c[:, 0] += .05; M.COLA = c; W = M.pesos(R, v, f, J); M.COLA = COLA; ID = M.ID; x, y, z = v.T
    for a in SP: W[:, ID['spine.006']] += W[:, ID[a]]; W[:, ID[a]] = 0
    def reparte(m, L): T_ = W[:, [ID[a] for a, _ in L]].sum(1); [W.__setitem__((m, ID[a]), (T_ * p)[m]) for a, p in L]
    for l, s in (('L', 1), ('R', -1)):   # menudillo y cuartilla doblan donde están en este cuerpo
        m = (z * s > 0) & (x < 0) & (y < .40); b = st(.208, .152, y - .25 * (x - J['hand.' + l][0])); c = st(.110, .078, y - .25 * (x - J['f_toe.' + l][0])); reparte(m, (('forearm.' + l, 1 - b), ('hand.' + l, b - c * b), ('f_toe.' + l, c * b)))
        m = (z * s > 0) & (x > .5) & (y < .40); c = st(.218, .158, y - .25 * (x - J['r_toe.' + l][0])); reparte(m, (('foot.' + l, 1 - c), ('r_toe.' + l, c)))
    return W

# ---------- 6. pelo: crin, flequillo y cola, de mechones que caen y apoyan en la piel ----------
def cintas(C, an, nor, W, r):
    """C: (n, pasos, 3) ejes; an: ancho por mechón; nor: (n, pasos, 3) hacia afuera. Tiras que terminan en punta"""
    n, k = C.shape[:2]; t = uni(np.gradient(C, axis=1)); l = uni(np.cross(t, nor)); u = np.linspace(0, 1, k); w = an[:, None] / 2 * np.interp(u, [0, .12, .6, 1], [.55, 1, .85, .0])[None]; u0 = r.random(n) * .90; P, N, U, WW, I = [], [], [], [], []
    for e in (-1, 1): P.append(C + l * (e * w)[..., None]); N.append(uni(nor + l * e * .45)); U.append(np.stack([np.broadcast_to((u0 + (e + 1) * .05)[:, None], (n, k)), np.broadcast_to(u[None], (n, k))], -1)); WW.append(W)
    P, N, U, WW = [np.concatenate(q, 1).reshape(n * 2 * k, -1) for q in (P, N, U, WW)]; b = np.arange(n)[:, None] * 2 * k
    for j in range(k - 1): a, c, d, e = b + j, b + j + 1, b + k + j, b + k + j + 1; I += [np.c_[a, d, c]] + ([np.c_[d, e, c]] if j < k - 2 else [])
    return P, N, U, np.concatenate(I), WW
def cae(D, b, d, L, k, g, capa, rig=1.25):   # cada mechón avanza, la gravedad lo dobla y la piel lo frena
    n = len(b); sub = 3; C = [b]; p = b.copy(); d = uni(d)
    for i in range((k - 1) * sub):
        q = p.copy(); d = uni(d + g * rig / sub); p = p + d * (L / (k - 1) / sub)[:, None]
        for _ in range(2): e = en(D, p); m = e < capa; p[m] += (gradiente(D, p[m]) * (capa[m] - e[m])[:, None])
        d = uni(p - q)
        if i % sub == sub - 1: C.append(p.copy())
    return np.stack(C, 1)
CRESTA = lambda D, x: np.array([(lambda h, q: h[np.nonzero(q < 0)[0].max()])(h, en(D, np.c_[h * 0 + a, h, h * 0])) for h in [np.linspace(1.38, 1.86, 481)] for a in x])
def crin(R, v, W):
    r = np.random.default_rng(11); D = R['D']; n = 430; x = np.sort(r.uniform(-1.075, -.165, n)); gx = np.linspace(-1.07, -.16, 120); cy = ni.gaussian_filter1d(CRESTA(D, gx), 2); ys = np.interp(x, gx, cy); t = np.arctan2(np.interp(x, gx, np.gradient(cy, gx)), 1); up = np.c_[-np.sin(t), np.cos(t), x * 0]; al = np.c_[np.cos(t), np.sin(t), x * 0]; z = r.normal(size=n) * .007 - .003
    cruz = st(-.36, -.20, x); L = (.155 + .030 * np.sin(x * 21) * .4 + .075 * cruz) * r.uniform(.62, 1.20, n) * st(-1.08, -1.0, x).clip(.6); b = np.c_[x, ys - .007, z]; di = up * (1 - .35 * cruz)[:, None] + al * (r.normal(.28, .16, n) + .45 * cruz)[:, None] + np.c_[z * 0, z * 0, r.normal(.62, .22, n)]; g = np.c_[r.normal(.10, .10, n) + .15 * cruz, np.full(n, -.80), np.full(n, .30) + .20 * cruz]; C = cae(D, b, di, L, 5, g, r.uniform(.003, .018, n))
    # una segunda capa, cortita y parada, tapa el nacimiento
    m = 150; x2 = np.sort(r.uniform(-1.05, -.25, m)); y2 = np.interp(x2, gx, cy); t2 = np.arctan2(np.interp(x2, gx, np.gradient(cy, gx)), 1); C2 = cae(D, np.c_[x2, y2 - .006, r.normal(size=m) * .009 - .004], np.c_[-np.sin(t2) + .45 * np.cos(t2), np.cos(t2) + .45 * np.sin(t2), r.normal(.0, .30, m)], r.uniform(.045, .070, m), 5, np.c_[np.full(m, .1), np.full(m, -.25), np.full(m, .05)], np.full(m, .002))
    f = 120; a = r.random(f); zf = (a - .5) * .060; xf = -1.082 + r.uniform(-.045, .030, f); yf = np.array([(lambda h: h[np.nonzero(en(D, np.c_[h * 0 + q, h, h * 0 + w]) < 0)[0].max()])(np.linspace(1.6, 1.9, 301)) for q, w in zip(xf, zf)]); C3 = cae(D, np.c_[xf, yf - .005, zf], np.c_[np.full(f, -.9), np.full(f, .04), zf * 9 + r.normal(size=f) * .15], r.uniform(.11, .215, f) * (1 - .30 * np.exp(-(zf / .010) ** 2)), 5, np.c_[np.full(f, -.18), np.full(f, -.80), zf * 4.5], r.uniform(.003, .013, f))
    C = np.concatenate([C, C2, C3]); k = C.shape[1]; w = np.r_[r.uniform(.0120, .0210, n), r.uniform(.010, .016, m), r.uniform(.008, .015, f)]; q = C.reshape(-1, 3); nor = uni(gradiente(D, q) + [0, .35, 0]).reshape(C.shape); i = cKDTree(v).query(np.repeat(C[:, 0], k, 0))[1]; Wb = W[i].copy()
    for a in M.HU:
        if a.startswith('ear'): Wb[:, M.ID['skull']] += Wb[:, M.ID[a]]; Wb[:, M.ID[a]] = 0
    return cintas(C, w, nor, Wb.reshape(len(C), k, -1), r)
def eje_cola(s): i = s * (len(COLA) - 1); return np.stack([PchipInterpolator(np.arange(len(COLA)), COLA[:, k])(np.clip(i, 0, len(COLA) - 1)) for k in range(3)], -1)
def cola():
    r = np.random.default_rng(5); n = 340; k = 7; s0 = r.random(n) ** 1.5 * .50; s1 = np.clip(s0 + r.uniform(.45, .75, n), .6, 1) - .0; s1 = np.where(r.random(n) < .55, r.uniform(.86, 1.0, n), s1); fi = r.uniform(0, 2 * np.pi, n); ro = np.sqrt(r.uniform(.35, 1.1, n)); u = np.linspace(0, 1, k); S = s0[:, None] + (s1 - s0)[:, None] * u[None]; A = eje_cola(S); t = uni(np.gradient(A[..., :2], axis=1)); nx = np.stack([-t[..., 1], t[..., 0]], -1); f = fi[:, None] + r.normal(size=n)[:, None] * .60 * u[None]; R_ = A[..., 2] * ro[:, None] * (.35 + .65 * st(0, .18, u))[None] + .013 * np.sin(u[None] * 7 + fi[:, None] * 3) * u[None]
    c, q = np.cos(f), np.sin(f); C = np.stack([A[..., 0] + nx[..., 0] * c * R_, A[..., 1] + nx[..., 1] * c * R_, q * R_ * .78], -1); nor = uni(np.stack([nx[..., 0] * c, nx[..., 1] * c + .10, q], -1)); C[..., 1] -= (r.uniform(-.01, .06, n)[:, None] * u[None] ** 2); w = r.uniform(.014, .030, n); P = C.reshape(-1, 3); W = M.pesos_cola(P).reshape(n, k, -1); a = cintas(C, w, nor, W, r)
    # alma: el maslo y lo tupido de adentro
    m, h = 10, 12; s = np.linspace(0, .93, h); A = eje_cola(s); t = uni(np.gradient(A[:, :2], axis=0)); nx = np.c_[-t[:, 1], t[:, 0]]; an = np.arange(m) / m * 2 * np.pi; R_ = A[:, 2] * np.interp(s, [0, .1, .6, .93], [.40, .86, .62, .12]); P = np.stack([A[:, :1] + nx[:, :1] * np.cos(an) * R_[:, None], A[:, 1:2] + nx[:, 1:] * np.cos(an) * R_[:, None], np.sin(an) * R_[:, None] * .78], -1); N = np.stack([nx[:, :1] * np.cos(an), nx[:, 1:] * np.cos(an), np.broadcast_to(np.sin(an), (h, m))], -1); F = []
    for i in range(h - 1):
        for j in range(m): p, q, x, y = i * m + j, i * m + (j + 1) % m, (i + 1) * m + j, (i + 1) * m + (j + 1) % m; F += [(p, q, x), (q, y, x)]
    F = np.array(F); P = P.reshape(-1, 3); N = uni(N.reshape(-1, 3)); g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F if (g * N[F[:, 0]]).sum() > 0 else F[:, ::-1]; U = np.c_[np.tile(np.abs(np.arange(m) / m * 2 - 1), h), np.repeat(s, m)]; b = (P, N, U, F, M.pesos_cola(P)); o = len(a[0]); return tuple(np.concatenate([x, y + (o if i == 3 else 0)]) for i, (x, y) in enumerate(zip(a, b)))

# ---------- 7. apero: recado, cabezada y riendas, apoyados en la piel ----------
def sale(D, x, y0, th, h1=.44):   # desde el eje del tronco hacia afuera en el ángulo th (0 arriba, + a la izquierda): dónde termina la piel
    x, th = np.broadcast_arrays(x, th); d = np.stack([x * 0, np.cos(th), np.sin(th)], -1).reshape(-1, 3); o = np.c_[x.ravel(), np.full(x.size, y0), np.zeros(x.size)]; h = np.linspace(.08, h1, 260); v = en(D, (o[:, None] + d[:, None] * h[None, :, None]).reshape(-1, 3)).reshape(len(o), -1); k = np.argmax(v > 0, 1); k = np.maximum(k, 1); i = np.arange(len(o)); a, b = v[i, k - 1], v[i, k]; r = h[k - 1] + (h[1] - h[0]) * a / np.minimum(a - b, -1e-6); p = o + d * r[:, None]; return p.reshape(*x.shape, 3), d.reshape(*x.shape, 3)
def normales(P, F):
    N = np.zeros_like(P); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    for k in range(3): np.add.at(N, F[:, k], fn)
    return uni(N)
def manto(D, X, TH, alto, y0=1.10, fondo=.001):   # paño o cuero sobre el lomo: grilla (x, ángulo), alto sobre la piel; los bordes bajan hasta ella
    p, d = sale(D, X, y0, TH); q = p + d * alto[..., None]; b = p + d * fondo; m, n = X.shape; I = np.arange(m * n).reshape(m, n); F = np.concatenate([np.c_[I[:-1, :-1].ravel(), I[1:, :-1].ravel(), I[1:, 1:].ravel()], np.c_[I[:-1, :-1].ravel(), I[1:, 1:].ravel(), I[:-1, 1:].ravel()]]); P = q.reshape(-1, 3)
    if (np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]) * d.reshape(-1, 3)[F[:, 0]]).sum() < 0: F = F[:, ::-1]
    o = np.r_[I[0], I[1:, -1], I[-1, -2::-1], I[-2:0:-1, 0]]; k = len(o); a = P[o]; z = b.reshape(-1, 3)[o]; c = len(P); G = []
    for i in range(k): j = (i + 1) % k; G += [(c + i, c + j, c + k + i), (c + j, c + k + j, c + k + i)]
    G = np.array(G); P2 = np.r_[P, a, z]; ce = P.mean(0)
    if (np.cross(P2[G[:, 1]] - P2[G[:, 0]], P2[G[:, 2]] - P2[G[:, 0]]) * (P2[G].mean(1) - ce)).sum() < 0: G = G[:, ::-1]
    return P2, np.r_[normales(P, F), normales(P2, G)[c:]], np.r_[F, G]
def tubo3(C, r, m=8, cerrado=False, tapas=True):   # caño de radio r (número o por punto) a lo largo de C
    C = np.array(C, float); n = len(C); r = np.broadcast_to(r, n); t = uni(np.roll(C, -1, 0) - np.roll(C, 1, 0)) if cerrado else uni(np.gradient(C, axis=0)); e = uni(np.cross(t, [.31, .2, .93] if abs(t[0][2]) < .8 else [.93, .3, .2])); b = np.cross(t, e); a = np.arange(m) / m * 2 * np.pi; N = e[:, None] * np.cos(a)[None, :, None] + b[:, None] * np.sin(a)[None, :, None]; P = (C[:, None] + N * r[:, None, None]).reshape(-1, 3); N = N.reshape(-1, 3); F = []
    for i in range(n if cerrado else n - 1):
        for j in range(m): p, q, x, y = i * m + j, i * m + (j + 1) % m, (i + 1) % n * m + j, (i + 1) % n * m + (j + 1) % m; F += [(p, x, q), (q, x, y)]
    F = np.array(F); g = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); F = F if (g * N[F[:, 0]]).sum() > 0 else F[:, ::-1]
    if tapas and not cerrado:
        for i, s in ((0, -1), (n - 1, 1)): c = len(P); P = np.r_[P, C[i:i + 1], P[i * m:i * m + m]]; N = np.r_[N, np.repeat(t[i:i + 1] * s, m + 1, 0)]; G = np.array([(c, c + 1 + j, c + 1 + (j + 1) % m) for j in range(m)]); g = np.cross(P[G[0, 1]] - P[c], P[G[0, 2]] - P[c]) @ (t[i] * s); F = np.r_[F, G if g > 0 else G[:, ::-1]]
    return P, N, F
def junta(L, W=None): k = np.cumsum([0] + [len(q[0]) for q in L]); return np.concatenate([q[0] for q in L]), np.concatenate([q[1] for q in L]), np.concatenate([q[2] + a for q, a in zip(L, k)]), np.concatenate([q[3] for q in L])
GR = np.pi / 180; ESTRIBO = np.array([-.075, .845, .338]); MANO_R = np.array([-.090, 1.535, .050])   # donde apoya el pie y donde la mano izquierda toma las riendas, con el jinete de 92b_mulas.js
COST, CANTO, EJES = [], [], []   # por dónde pasan las costuras, los cantos gastados y los ejes de los rollos: los usa la pintura
def apero(R, v, W):
    """devuelve {pieza.pintura: (P, N, F, pesos)}"""
    D = R['D']; k = cKDTree(v); X = {}; de = lambda P: W[k.query(P)[1]]
    def pon(q, t, w=None): X.setdefault(q, []).append((*t, de(t[0]) if w is None else np.repeat(w[None], len(t[0]), 0)))
    def rig(x, th): p, d = sale(D, np.linspace(x - .06, x + .06, 5), 1.10, np.full(5, th * GR)); w = de(p).mean(0); return w / w.sum()   # una pieza dura no se dobla con la piel
    def red(x0, x1, a0, a1, m, n, punta=.0):   # grilla con las esquinas redondeadas
        u, w = np.meshgrid(np.linspace(-1, 1, m), np.linspace(-1, 1, n), indexing='ij'); k = 1 - punta * np.abs(w) ** 6; return (x0 + x1) / 2 + u * k * (x1 - x0) / 2, ((a0 + a1) / 2 + w * (a1 - a0) / 2 * (1 - punta * .35 * np.abs(u) ** 6)) * GR, u, w
    def placa(q, x, t, alto, fondo=.001, w=None, cose=0, piso=False, canto=True):
        alto = np.broadcast_to(alto, x.shape); g = manto(D, x, t, alto, fondo=np.broadcast_to(fondo, x.shape)[..., None]); pon(q, g, w); m, n = x.shape; I = np.arange(m * n).reshape(m, n); J_ = I[np.clip(np.arange(m), 1, m - 2)][:, np.clip(np.arange(n), 1, n - 2)]; o = np.r_[I[0], I[1:, -1], I[-1, -2::-1], I[-2:0:-1, 0]]; P = g[0]; a = P[o]; fino = lambda a: curva(np.r_[a, a[:1]], max(8, int(np.linalg.norm(np.diff(np.r_[a, a[:1]], axis=0), axis=1).sum() / .002)))
        if canto: CANTO.append(fino(a))
        for c in np.atleast_1d(cose): c and COST.append(fino(a + uni(P[J_.ravel()[o]] - a) * c))
        if piso: p, d = sale(D, x, 1.10, t); b = (p + d * np.broadcast_to(fondo, x.shape)[..., None]).reshape(-1, 3); F = g[2][:2 * (m - 1) * (n - 1), ::-1]; pon(q, (b, -d.reshape(-1, 3), F), w)
        return P[:m * n].reshape(m, n, 3)
    def tira(q, x, t, al, an, w=None, es=.003, cose=True):   # correa sobre la piel, por (x, ángulo)
        p, d = sale(D, np.asarray(x, float), 1.10, np.asarray(t, float) * GR); c = p + d * np.broadcast_to(al, len(p))[:, None]; tg = uni(np.gradient(c, axis=0)); pon(q, M.cinta(c, tg, d, an, es, 0), w); l = uni(np.cross(tg, d)); [COST.append(curva(c + d * es + l * s * (an / 2 - .003), 60)) for s in (1, -1) if cose]; return c, tg, d
    def hebilla(q, c, t, n, an, w=None): l = uni(np.cross(t, n)); a = an / 2 + .004; b = .011; c = c + n * .006; pon(q, tubo3(np.array([c + l * i * a + t * j * b for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]), .0026, 4, True), w); pon(q, tubo3(np.array([c - t * b - n * 0, c + t * b + n * .002]), .0018, 3, tapas=False), w)
    def por(Q, m, al=.0060):   # correa por puntos, apoyada en la piel
        p = curva(Q, m)
        for _ in range(8): p = p - gradiente(D, p) * (en(D, p) - al)[:, None]
        return p, uni(np.gradient(p, axis=0)), gradiente(D, p)
    def rollo(q, qc, x, a, al, r, lados, atas, an):   # prenda arrollada a lo ancho del lomo, con sus correas
        a = np.linspace(-a, a, 13) * GR; p, d = sale(D, np.full(13, x), 1.10, a); C = ni.gaussian_filter1d(p + d * al, 1.3, axis=0, mode='nearest'); R_ = r * (1 + .03 * np.sin(np.arange(13) * 2.1)) * np.r_[.80, .97, np.ones(9), .97, .80]; R_[[i for i in atas]] *= .93; w = rig(x, 0); pon(q, tubo3(C, R_, lados), w); EJES.append((curva(C, 80), r)); tg = uni(np.gradient(C, axis=0))
        for i in atas: b = np.arange(11) / 11 * 2 * np.pi; n = np.array([1., 0, 0]) * np.cos(b)[:, None] + np.cross(tg[i], [1., 0, 0]) * np.sin(b)[:, None]; o = C[i] + n * (R_[i] + .002); pon(qc, M.cinta(o, uni(np.roll(o, -1, 0) - np.roll(o, 1, 0)), n, an, .003, 1), w); j = np.argmax(n @ uni(np.array([np.sign(x) * .8, .6, 0]))); hebilla(qc.split('.')[0] + '.metal', o[j], uni(np.roll(o, -1, 0) - np.roll(o, 1, 0))[j], n[j], an, w)
        return w
    # mandil de paño con ribete, y el fuste: dos tablas que dejan libre el espinazo y siguen atrás del asiento
    x, t, u, w = red(-.300, .525, -66, 66, 14, 15, .14); placa('recado.pano', x, t, .0110 + .0015 * np.sin(x * 60) * np.abs(np.sin(t)), cose=.022); w0 = rig(.05, 0)
    for s in (1, -1):
        x, t, u, w = red(-.215, .480, 9, 34, 7, 3, .10); placa('recado.fieltro', x, t * s, .018 + .004 * (1 - w ** 4), fondo=.006, canto=False); x, t, u, w = red(-.240, .505, 11, 33, 8, 4, .22); placa('recado.madera', x, t * s, .032, fondo=.019, w=None)
    # asiento tensado entre los arzones, con canal al medio y vivo en el borde
    x, t, u, w = red(-.205, .258, -33, 33, 13, 11, .20); c = np.cos(t * 2.0).clip(0); h = .034 + .014 * np.cos(t * 2.6).clip(0) + .034 * st(-.10, -.20, x) * c + .052 * st(.13, .25, x) * c - .009 * np.exp(-(t / GR / 5) ** 2) * st(-.19, -.10, x) * st(.24, .15, x); P = placa('recado.cuero', x, t, h, fondo=.030, cose=(.010, .016)); q = np.r_[P[:, 0], P[-1, 1:], P[-2::-1, -1], P[0, -2:0:-1]]; pon('recado.cuero', tubo3(curva(np.r_[q, q[:1]], 31)[:-1], .0045, 4, True))
    # arzones: arco de cuero con chapa. El delantero, más alto y con la escotadura sobre la cruz
    for x0, x1, a, al, k_, ho in ((-.246, -.192, 38, .046, .066, .046), (.244, .292, 37, .050, .072, .034)):
        x, t, u, w = red(x0, x1, -a, a, 4, 13, .10); f = np.cos(t / a / GR * np.pi / 2).clip(0) ** .8; mi = np.cos(t / GR / 15 * np.pi / 2).clip(0) * (np.abs(t) < 15 * GR); al_ = al + k_ * f - .010 * u ** 2; placa('recado.cuero', x, t, al_, fondo=.022 + ho * np.sqrt(mi), w=w0, cose=.007, piso=True)
        xm = x0 - .0015 if x0 < 0 else x1 + .0015; t = np.linspace(-a + 3, a - 3, 11); al2 = np.interp(t * GR, x[0] * 0 + np.linspace(-a, a, 13) * GR, al_[0]) - .006; p, d = sale(D, np.full(11, xm), 1.10, t * GR); p = p + d * al2[:, None]; pon('recado_hierro.hierro', tubo3(p, .0050, 4), w0)   # refuerzo de chapa en la cara de afuera
    for s in (1, -1):
        # faldón con borde cosido y rodillera; debajo, los latiguillos de la cincha
        x, t, u, w = red(-.225, .165, 26, 82, 9, 9, .30); placa('recado.cuero', x, t * s, .0190 + .004 * (1 - u ** 4) * (1 - w ** 4), fondo=.012, cose=(.008, .013)); x, t, u, w = red(-.218, -.158, 36, 70, 5, 7, .25); placa('recado.cuero', x, t * s, .021 + .019 * (1 - np.abs(u) ** 3) * (1 - w ** 4), fondo=.018, cose=.006)
        for xx in (-.155, -.108):
            c, tg, d = tira('recado.cuero', np.full(4, xx), np.linspace(78, 101, 4) * s, .0185, .022); hebilla('recado_hierro.hierro', c[2], tg[2], d[2], .022)
        # ación con hebilla y pasador, y el estribo de ojo redondo a plomo
        p, d = sale(D, np.array([-.060]), 1.10, np.array([40 * s * GR])); w_ = rig(-.06, 50 * s); pm, dm = sale(D, np.array([-.068]), 1.10, np.array([62 * s * GR])); p2, d2 = sale(D, np.array([-.075]), 1.10, np.array([82 * s * GR])); E = ESTRIBO * [1, 1, s]; top = E + [0, .135, 0]; C = curva([p[0] + d[0] * .030, pm[0] + dm[0] * .031, p2[0] + d2[0] * .034, (p2[0] + d2[0] * .034) * [.4, .4, 0] + top * [.6, .6, 1], top], 11); tg = uni(np.gradient(C, axis=0)); n = np.repeat([[0., 0, 1. * s]], 11, 0) * .35 + np.r_[np.repeat(dm, 11, 0)] * .65; n = uni(n - tg * (n * tg).sum(1)[:, None]); pon('recado.cuero', M.cinta(C, tg, n, .026, .004, 0), w_); [COST.append(curva(C + n * .004 + uni(np.cross(tg, n)) * i * .0095, 120)) for i in (1, -1)]; hebilla('recado_hierro.hierro', C[3], tg[3], n[3], .026, w_); pon('recado.cuero', M.cinta(*[q[5:7] for q in (C + n * .0035, tg, n)], .033, .003, 0), w_)
        a = np.linspace(-38, 218, 13) * GR; A = np.c_[a * 0, .068 + np.sin(a) * .068, np.cos(a) * .067] + E; g = tubo3(A, .0044, 5); g[0][:, 0] = E[0] + (g[0][:, 0] - E[0]) * 2.6; pon('recado_hierro.hierro', g, w_); g = tubo3(np.array([[E[0], E[1] + .020, E[2] - .056], [E[0], E[1] + .020, E[2] + .056]]), .006, 6); g[0][:, 0] = E[0] + (g[0][:, 0] - E[0]) * 3.6; pon('recado_hierro.hierro', g, w_); pon('recado_hierro.hierro', M.aro(E + [0, .140, 0], np.array([1., 0, 0]), .010, .003, 8, 3), w_)
        # argollas: adelante, a los lados, en el arzón trasero y la de sable
        for xx, a_, al in ((-.252, 31, .040), (.205, 47, .0125), (.300, 31, .040)): p, d = sale(D, np.array([xx]), 1.10, np.array([a_ * s * GR])); pon('recado_hierro.hierro', M.aro(p[0] + d[0] * al, uni(d[0] + [np.sign(xx) * .8, 0, 0]), .013, .0028, 8, 3), w0)
        # alforja de lona: cuerpo contra el flanco, dos bolsillos y dos tapas redondeadas con correíta
        w_ = rig(.33, 62 * s); x, t, u, w = red(.262, .565, 43, 91, 8, 7, .16); placa('alforjas.lona', x, t * s, .014 + .036 * (1 - np.abs(u) ** 5) ** .6 * (1 - np.abs(w) ** 5) ** .6, w=w_, cose=.012)
        for xx in (.340, .487):
            x, t, u, w = red(xx - .068, xx + .068, 58, 88, 7, 6, .22); placa('alforjas.lona', x, t * s, .034 + .046 * (1 - np.abs(u) ** 4) ** .55 * (1 - np.abs(w) ** 5) ** .55, fondo=.03, w=w_, cose=.008)
            x, t, u, w = red(xx - .073, xx + .073, 50, 76, 7, 5, .0); t = t - np.abs(u) ** 2.6 * 9.5 * GR * (w + 1) / 2; placa('alforjas.lona', x, t * s, .043 + .046 * (1 - np.abs(u) ** 5) ** .5 * (.35 + .65 * st(-1, -.1, w)), fondo=.030, w=w_, cose=.007); c, tg, d = tira('alforjas.cuero', np.full(5, xx), np.linspace(66, 83, 5) * s, [.088, .0945, .094, .087, .081], .018, w_); hebilla('alforjas.metal', c[3], tg[3], d[3], .018, w_)
    x, t, u, w = red(.305, .435, -45, 45, 4, 11, .0); placa('alforjas.lona', x, t, .041, fondo=.010, w=rig(.33, 0), cose=.010)   # la unión de las dos, sobre las tablas
    a = np.arange(24) / 24 * 2 * np.pi; p, d = sale(D, np.full(24, -.132), 1.10, a); g = np.abs(np.degrees((a + np.pi) % (2 * np.pi) - np.pi)); q = p + d * np.where(g < 84, .008, .0125)[:, None]; pon('recado.cincha', M.cinta(q, uni(np.roll(q, -1, 0) - np.roll(q, 1, 0)), d, .080, .004, 1))
    rollo('rollo.manta', 'rollo.cuero', .352, 37, .104, .068, 11, (2, 6, 10), .026); rollo('rollo.lona', 'rollo.cuero', -.287, 44, .050, .035, 8, (3, 9), .018)
    # pechera fina: del arzón delantero al pecho, con una tira a la cincha por abajo
    pe = []
    for s in (1, -1):
        g = por([(-.245, 1.30, .245 * s), (-.42, 1.235, .255 * s), (-.60, 1.165, .190 * s), (-.72, 1.13, .09 * s), (-.74, 1.125, 0)], 12, .008); pon('pechera.cuero', M.cinta(*g, .024, .0035, 0)); [COST.append(curva(g[0] + g[2] * .0035 + uni(np.cross(g[1], g[2])) * i * .009, 200)) for i in (1, -1)]; hebilla('pechera.metal', g[0][3], g[1][3], g[2][3], .024); c, tg, d = tira('pechera.cuero', [-.246, -.245, -.245], np.array([35, 44, 53]) * s, [.032, .020, .012], .020)
    g = por([(-.74, 1.125, 0), (-.69, .98, 0), (-.56, .84, 0), (-.36, .775, 0), (-.16, .765, 0)], 11, .008); pon('pechera.cuero', M.cinta(*g, .024, .0035, 0)); pon('pechera.metal', M.aro(g[0][0] + g[2][0] * .006, g[2][0], .020, .003, 10, 4))
    # cabezada sobre bozal
    cr = M.peso1(1, skull=1.)[0]
    def lazo(c, d, m, al=.0045):   # corte de la cabeza por el plano que contiene a z y a d
        d = uni(np.array([*d, 0.])); a = np.linspace(0, 2 * np.pi, m, endpoint=False); o = np.outer(np.cos(a), d) + np.outer(np.sin(a), [0, 0, 1.]); h = np.linspace(.012, .24, 300); c = np.array([*c, 0.]); r = np.array([h[np.argmax(k > 0)] if (k := en(D, c + h[:, None] * q)).max() > 0 else .1 for q in o]); r = ni.gaussian_filter1d(r, 1., mode='wrap') + al; p = c + o * r[:, None]; t = uni(np.roll(p, -1, 0) - np.roll(p, 1, 0)); n = uni(np.cross(np.cross(d, [0, 0, 1.]), t)); return p, t, n * np.sign((n * o).sum(1))[:, None]
    for c_, d_, an, m in (((-1.235, 1.475), (.78, -.62), .021, 26), ((-1.190, 1.535), (.78, -.62), .024, 26), ((-1.03, 1.66), (.17, .985), .019, 28)): pn, tn, nn = lazo(c_, d_, m); pon('cabezada.cab', M.cinta(pn, tn, nn, an, .0035, 1), cr)
    BOC = np.array([-1.283, 1.398]); fr = []
    for s in (1, -1):
        b = np.array([*BOC, .062 * s]); b = b - gradiente(D, b[None])[0] * en(D, b[None])[0]; o = gradiente(D, b[None])[0]; an = b + o * .009; fr.append(b); pon('cabezada_aros.aros', M.aro(an, uni(o + [0, 0, s * .6]), .030, .0036, 14, 5), cr); pon('cabezada_aros.aros', tubo3(np.array([b - [0, 0, .03 * s], an]), .006, 5, tapas=False), cr)
        g = por([an + [.012, .026, 0], (-1.215, 1.50, .078 * s), (-1.13, 1.64, .098 * s), (-1.075, 1.755, .082 * s), (-1.052, 1.80, .062 * s)], 11); pon('cabezada.cab', M.cinta(*g, .019, .0035, 0), cr); hebilla('cabezada_aros.aros', g[0][5], g[1][5], g[2][5], .019, cr)
        g = por([(-1.165, 1.515, .078 * s), (-1.110, 1.585, .098 * s), (-1.072, 1.685, .098 * s), (-1.030, 1.775, .072 * s), (-1.022, 1.805, .050 * s)], 10, .0045); pon('cabezada.cab', M.cinta(*g, .021, .0035, 0), cr); pon('cabezada_aros.aros', M.aro(g[0][0] + g[2][0] * .005, g[2][0], .017, .003, 10, 4), cr)
    pf = por([(-1.072, 1.765, .080), (-1.125, 1.790, .055), (-1.150, 1.797, 0), (-1.125, 1.790, -.055), (-1.072, 1.765, -.080)], 11); pon('cabezada.cab', M.cinta(*pf, .019, .0035, 0), cr)
    # riendas dobles a la mano izquierda, y el cabestro colgado del bozal al arzón
    HU = M.ID; nud = ['skull', 'spine.015', 'spine.012', 'spine.011', 'spine.010']
    def guia(Q, m, sep): C = curva(Q, m); [C.__setitem__(slice(None), C + gradiente(D, C) * np.where((e := en(D, C)) < sep, sep - e, 0)[:, None]) for _ in range(4)]; C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4; u = np.linspace(0, 4, m); w = np.zeros((m, len(M.HU))); [w.__setitem__((slice(None), HU[q]), np.interp(u, range(5), np.eye(5)[i])) for i, q in enumerate(nud)]; return C, w
    for s, b in zip((1, -1), fr):
        b = b + gradiente(D, b[None])[0] * .010
        for j in (0, 1):
            C, w = guia([b + [.027 - .012 * j, -.011 - .016 * j, 0], (-1.06, 1.335 - .034 * j, .135 * s), (-.80, 1.40 - .036 * j, .150 * s), (-.50, 1.545 - .030 * j, .110 * s), MANO_R + [-.05, .01 - .012 * j, .025 * s], MANO_R + [0, -.008 * j, 0]], 18, .016); t = uni(np.gradient(C, axis=0)); n = uni(np.cross(t, [0, 1., 0])); n *= np.sign(n[:, 2:3] * s); [X.setdefault('riendas.rienda', []).append((*a, np.tile(w, (4, 1)))) for a in (M.cinta(C, t, n, .016, .003, 0), M.cinta(C - n * .0015, t, -n, .016, .0015, 0))]
    C = curva([MANO_R, MANO_R + [.03, -.035, .03], MANO_R + [.045, -.12, .05], MANO_R + [.06, -.17, .055]], 7); t = uni(np.gradient(C, axis=0)); n = np.repeat([[0., 0, 1]], 7, 0); [pon('riendas.rienda', M.cinta(C, t, n * q, .017, .003, 0), np.eye(len(HU))[HU['spine.010']]) for q in (1, -1)]
    C, w = guia([(-1.135, 1.425, 0), (-1.10, 1.34, .05), (-.93, 1.225, .13), (-.72, 1.24, .19), (-.48, 1.35, .20), (-.262, 1.43, .165)], 15, .014); g = tubo3(C, .0062, 4); X['riendas.soga'] = [(*g, np.r_[np.repeat(w, 4, 0), np.repeat(w[:1], 5, 0), np.repeat(w[-1:], 5, 0)])]
    # piezas de quita y pon que NO se ven en las fotos: el juego las saca salvo que se las pidan
    w_ = rig(-.25, -45); C = np.array([[-.275, 1.42, -.245], [-.300, 1.25, -.335], [-.325, 1.06, -.375], [-.345, .90, -.370]]); C = curva(C, 9); g = tubo3(C, np.linspace(.058, .034, 9), 10); g[0][:, 2] = np.repeat(0, len(g[0])) + g[0][:, 2]; pon('extra_funda.cuero', g, w_)
    for i in (1, 6): b = np.arange(12) / 12 * 2 * np.pi; tg = uni(C[i + 1] - C[i - 1]); e1 = uni(np.cross(tg, [0, 0, 1.])); n = e1 * np.cos(b)[:, None] + np.cross(tg, e1) * np.sin(b)[:, None]; o = C[i] + n * (np.linspace(.058, .034, 9)[i] + .002); pon('extra_funda.cuero', M.cinta(o, uni(np.roll(o, -1, 0) - np.roll(o, 1, 0)), n, .022, .003, 1), w_)
    w_ = rig(.2, 50); p, d = sale(D, np.full(6, .215), 1.10, np.linspace(47, 74, 6) * GR); g = p + d * .030; pon('extra_portasable.cuero', M.cinta(g, uni(np.gradient(g, axis=0)), d, .040, .004, 0), w_); pon('extra_portasable.cuero', tubo3(np.array([g[-1] + [0, .02, .012], g[-1] + [.006, -.07, .014]]), .024, 8, tapas=False), w_)
    return {q: junta(l) for q, l in X.items()}

# ---------- 8. pelaje ----------
CAB0 = np.array([-1.184, 1.684, 0]); EJ = uni(np.array([-1.425, 1.395, 0]) - CAB0)
def flujo(X, N):   # hacia dónde se acuesta el pelo
    x, y, z = X.T; f = np.c_[np.ones(len(X)), np.full(len(X), -.30), np.zeros(len(X))]; mz = lambda f, w, v: f * (1 - w)[:, None] + np.asarray(v) * w[:, None]
    f = mz(f, st(-.45, -.70, x), [.62, -.78, 0]); f = mz(f, st(.45, .70, x) * st(1.25, .95, y), [.25, -1, 0]); f = mz(f, st(.06, .0, np.hypot((x - .36) / 1.0, (y - 1.12) / 2)) * .8, [-.3, .9, 0]); f = mz(f, st(.92, .74, y), [.05, -1, 0]); f = mz(f, st(-1.00, -1.08, x) * st(1.25, 1.35, y), -EJ * [1, 1, 0] * 1.); f = mz(f, st(-.90, -1.0, x) * st(1.84, 1.86, y), [0, 1, 0]); return uni(f - N * (f * N).sum(1)[:, None])
def pelaje(R, X, N, NH):
    """color (0 a 255) y alto del pelo (mm) en cada punto de la piel"""
    x, y, z = X.T; az = np.abs(z); D = R['D']; fl = flujo(X, NH); p1 = M.capilar(X, fl, .0019, .024, 1); p2 = M.capilar(X, fl, .0060, .055, 40, 9); n1 = M.nube(X, .17, 60); n2 = M.nube(X, .045, 70); pelo = .62 * p1 + .38 * p2; bo = n2 * .9 + pelo * .6; lin = p1 * .55 + p2 * .75 + n2 * .8   # lin: borde de las marcas, deshilachado en el sentido del pelo
    C = np.zeros((len(X), 3)) + [106, 55, 31]; mz = lambda w, c: C.__setitem__(slice(None), C * (1 - np.clip(w, 0, 1))[:, None] + np.asarray(c, float) * np.clip(w, 0, 1)[:, None]); g2 = lambda cx, cy, rx, ry: np.exp(-((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)
    mz(.50 * st(-.5, .7, n1), [124, 64, 35]); mz(.45 * st(.4, -.7, n1) , [96, 46, 25])
    mz(.55 * g2(.30, 1.05, .22, .14), [142, 82, 48]); mz(.45 * g2(.72, 1.10, .12, .20), [136, 74, 41]); mz(.40 * g2(-.48, 1.0, .11, .12), [134, 74, 43]); mz(.35 * g2(-.72, 1.38, .12, .14), [132, 73, 43]); mz(.40 * g2(-1.07, 1.57, .09, .09), [130, 70, 39])
    mz(.60 * st(.5, .98, NH[:, 1]) * st(1.25, 1.36, y) * st(-1.0, -.9, x), [84, 40, 23]); mz(.70 * g2(-.30, 1.31, .11, .11) + .5 * g2(-.60, 1.46, .18, .07) + .4 * g2(.33, 1.18, .05, .14), [78, 38, 23]); mz(.35 * st(.95, .80, y) * st(-.35, -.2, x) * st(.4, .3, x), [92, 44, 25])   # lomo y cruz, más tostados
    A = relieve(x, y, BULTO, SURCO) * 1e3 * st(.05, .12, az) * (x < .87); C *= (1 + np.clip(A * .030, -.22, .18))[:, None]   # los surcos guardan sombra
    d = np.abs(z) + np.maximum(0, .96 - NH[:, 1]) * .05; cre = st(-.14, -.24, x) * st(-1.14, -1.04, x) * (y > 1.38) * (NH[:, 1] > .05) * st(.022, .010, az + bo * .004); mz(cre, [34, 26, 24])
    # cabos negros: de la rodilla y el garrón para abajo, con el borde que sube por delante y por el tendón
    de = x < .1; lado = NH[:, 2] * np.sign(z); corte = np.where(de, .60 + .05 * st(.2, -.9, NH[:, 0]) - .03 * st(.2, 1, lado), .645 - .35 * (x - .80) * -1 * .5 - .05 * st(.3, 1, lado)); ne = st(corte + .11, corte - .075, y + bo * .022 + .035 * n1); mz(ne * .55 * st(corte + .11, corte + .0, y), [66, 34, 22]); mz(ne * .95, [30, 25, 24]); mz(.50 * ne * st(.15, .9, lado) * st(.42, .36, y) * st(.18, .24, y) * st(-.3, .5, n2), [66, 47, 36])
    # caras internas y vientre, más claros
    den = st(.20, .65, -lado) * (y < .98) * (((x > -.66) & (x < -.30)) | (x > .36)); mz(den * .55 * st(.66, .80, y + bo * .02), [136, 92, 64]); mz(.45 * st(-.72, -.98, NH[:, 1]) * st(.70, .76, y) * (x > -.66), [120, 72, 45])
    # cuartillas traseras blancas
    alto = np.where(z > 0, .232 + .030 * st(.5, -.6, NH[:, 0]) - .018 * st(.3, .9, lado), .318 + .012 * NH[:, 0]); bl = st(.011, -.009, y - alto + lin * .0105) * (x > .5); mz(bl, [206, 198, 185]); mz(bl * .35 * st(.15, .07, y) * st(-.3, .6, n2), [176, 148, 130]); mz(bl * .30 * st(-.2, .9, n2), [178, 166, 148])
    # cabeza: s, del ojo al hocico
    ca = st(-.97, -1.03, x) * st(1.27, 1.31, y); q = X * [1, 1, 0] - CAB0; s = q @ EJ; mz(ca * .35 * st(.05, .22, s) * st(.9, -.2, n1), [94, 47, 27]); mz(ca * .40 * st(.15, .23, s) * st(1.50, 1.42, y), [136, 88, 56])
    hoc = st(.212, .288, s + bo * .007 + .03 * n1) * ca; mz(hoc, [70, 63, 61]); mz(hoc * .55 * st(.28, .36, s), [48, 43, 44]); mz(hoc * .45 * st(-.1, .8, n2) * st(.24, .30, s), [98, 89, 85])
    # lista: ancha en la frente, angosta al medio, se abre y muere rosada entre los ollares. Las cerdas del borde se meten en el color
    fr = ca * st(.05, .40, -(NH @ np.array([.83, -.50, 0]))); an_ = np.interp(s, [-.125, -.10, -.075, -.045, 0, .06, .14, .22, .28, .32, .355, .385], [0, .018, .029, .031, .0190, .0130, .0135, .0160, .0180, .0160, .0115, 0]); cz = np.interp(s, [-.1, 0, .12, .25, .36], [.003, .001, -.002, .002, 0]) + .004 * M.nube(np.c_[s, s * 0, s * 0], .05, 9); lis = st(.0040, -.0040, np.abs(z - cz) - an_ + lin * .0044) * fr * (an_ > .001); mz(lis, [216, 210, 200]); mz(lis * st(.285, .335, s + n2 * .012), [196, 138, 124]); mz(lis * .25 * st(0, .9, n2), [190, 178, 166])
    O = M.OJO; oj = np.linalg.norm(X - O * np.c_[z * 0 + 1, z * 0 + 1, np.sign(z)], axis=1); dz = uni(DZ); e1 = uni(uni(np.cross([0, 1., 0], dz) * -1) + np.array([0, -.34, 0])); e2 = np.cross(e1, dz); e2 = e2 * np.sign(e2[1]); qo = (X - O * np.c_[z * 0 + 1, z * 0 + 1, np.sign(z)]) * np.c_[z * 0 + 1, z * 0 + 1, np.sign(z)]; oe = np.hypot((qo @ e1) / 1.35, (qo @ e2)) + 9 * (oj > .07); mz(ca * .66 * st(.036, .016, oe + bo * .002), [54, 36, 30]); mz(ca * st(.0172, .0135, oe + bo * .0004), [22, 17, 17])
    for sg in (1, -1):
        a, b, p = coma(X - NARIZ * [1, 1, sg], sg); Rn = np.sqrt((a / .0345) ** 2 + (b / (.0175 - .16 * np.clip(a, -.02, .03))) ** 2); m = (az < .11) * (x < -1.33) * (z * sg > 0); mz(m * .65 * st(1.9, 1.1, Rn), [52, 45, 46]); mz(m * st(1.02, .80, Rn), [22, 17, 18]); mz(m * .35 * st(.9, .6, Rn) * st(-.016, -.03, p), [70, 36, 34])
    k, i = cKDTree(curva(BOCA, 60)).query(X[:, :2]); mz(ca * .8 * st(.0055, .002, k) * (i < 59), [38, 31, 32]); mz(ca * .45 * hoc * st(.02, .006, k), [70, 62, 62])
    for sg in (1, -1):   # orejas: filo y punta negros, adentro oscuro con pelusa más clara contra el borde
        b, u, o, l, L = M.eje_oreja(sg); q = X - b; t = q @ u / L; m = st(.06, .16, t) * (np.linalg.norm(q - np.outer(np.clip(t, 0, 1), u * L), axis=1) < .075) * (z * sg > 0); w = np.interp(np.clip(t, 0, 1), *ANCHO_O); la = np.abs(q @ l) / np.maximum(w, .004); dn = st(.02, .40, NH @ o) * st(1.0, .86, la); mz(m * .5, [106, 54, 30]); mz(m * dn, [46, 31, 26]); mz(m * dn * .6 * st(.45, .80, la + pelo * .06), [104, 70, 50]); mz(m * np.maximum(st(.86, .97, la + bo * .03) * st(.25, .5, t), st(.76, .95, t + bo * .03)), [25, 20, 20])
    C *= 1 + np.array([-.04, .04, .05]) * np.clip((C.max(1) - C.min(1)) / np.maximum(C.max(1), 1) * 2.2 - .7, 0, 1)[:, None]; cl = C.mean(1) / 255; C *= (1 + pelo * (.085 - .045 * cl) + n2 * .05 + n1 * .04)[:, None]
    # cascos: pared con vetas que bajan y anillos que siguen la corona
    yc = corona(x, z); cas = st(.0035, -.002, y - yc + pelo * .0016) * (y < .14); e = M.capilar(X, np.array([[0, 1., 0]]), .0026, .034, 90, 7); v = np.sin((yc - y) * 560 + n2 * 1.2) * .5 + np.sin((yc - y) * 230 + 1) * .5; K = np.array([62, 49, 39]) * (1 + .035 * e + .11 * v + .16 * n2)[:, None]; K *= (1 - .30 * st(.020, .0, y) - .18 * st(.020, .0, yc - y))[:, None]; C[:] = C * (1 - cas)[:, None] + K * cas[:, None]; mz(.55 * (1 - cas) * st(.016, .004, y - yc) * (y < .14) * st(-.5, .8, pelo), [104, 78, 55])
    oc = sum(np.maximum(0, h_ - en(D, X + NH * h_)) / h_ * k_ for h_, k_ in ((.012, .22), (.03, .26), (.07, .22), (.14, .16))); C *= (1 - .78 * np.clip(oc, 0, .85))[:, None]; C = 255 * np.clip(C / 255, 0, 1) ** .88   # el motor suma la luz sin pasar a lineal
    return np.clip(C, 0, 255), np.where(cas > .5, .12 * e + .11 * v, pelo * .16 * (1 - .55 * hoc) * (1 + .5 * bl + .35 * ne)), fl
def corona(x, z):   # alto del borde del casco
    de = x < .1; s = np.where(z > 0, 1, -1); x = x - np.where(de, np.where(s > 0, 0, -.022), np.where(s > 0, -.032, -.100)); return np.where(de, .0605 - (x + .440) * .222, .0605 - (x - .906) * .225)
TINTA = dict(cuero=[90, 54, 32], cab=[78, 47, 28], rienda=[116, 78, 46], cincha=[112, 92, 62], soga=[150, 128, 88], madera=[104, 78, 50], lona=[142, 130, 97], manta=[98, 90, 68], pano=[76, 78, 52], fieltro=[86, 82, 74], hierro=[112, 109, 102], metal=[128, 122, 108], aros=[128, 125, 116])
def pinta_apero(nom, X):
    nom = nom.split('.')[-1]; a = M.nube(X, .03, 31); g = M.ruido(X, .0016, 33); uso = M.nube(X, .11, 36); C = np.array(TINTA[nom], float) * (.88 + .18 * a + .14 * g + .14 * uso)[:, None]; h = g * .12; mz = lambda m, c: C.__setitem__(slice(None), C * (1 - m)[:, None] + np.array(c, float) * m[:, None]); az = np.abs(X[:, 2])
    if nom in ('hierro', 'metal', 'aros'): mz(.5 * st(.2, 1.1, a + g * .4), [84, 66, 50]); return C, g * .03
    if nom in ('cuero', 'cab', 'rienda'):
        if nom == 'cuero': k = st(1.445, 1.475, X[:, 1]) * st(.19, .09, az) * st(-.20, -.10, X[:, 0]) * st(.26, .18, X[:, 0]); mz(.42 * k * (.7 + .5 * a).clip(0, 1), [160, 110, 68]); k = st(.17, .22, az) * st(.11, .02, np.abs(X[:, 0] + .03)) * (X[:, 1] > 1.0); mz(.22 * k, [150, 102, 62])
        d = cKDTree(np.concatenate(CANTO)).query(X, distance_upper_bound=.02)[0]; mz(.55 * st(.0055, .0015, d + g * .0012), [58, 34, 21]); mz(.34 * st(.002, .006, d) * st(.014, .007, d) * (.5 + .6 * a).clip(0, 1), [158, 112, 72])
    if nom in ('lona', 'manta', 'pano', 'cincha'):
        t = np.sin(X[:, 0] * 1500) * np.sin(X[:, 1] * 1500 + X[:, 2] * 1500); C *= (1 + .06 * t)[:, None]; h = h + t * .10; mz(.30 * st(.1, 1.1, uso + .5 * a) * (nom == 'lona'), [122, 108, 78])
        for c, r in EJES:   # las puntas de la prenda arrollada muestran las vueltas
            d, i = cKDTree(c).query(X, distance_upper_bound=.12); m = ((i == 0) | (i == len(c) - 1)) & (d < r * .80); C[m] *= (.66 + .34 * np.sin(d[m] / r * 26))[:, None]; h[m] += np.sin(d[m] / r * 26) * .9
        if nom == 'pano': p = CANTO[0]; d = cKDTree(p).query(X, distance_upper_bound=.05)[0]; k = st(.020, .018, d); mz(k * .9, [128, 104, 62]); h += k * .5
    if nom == 'madera': v_ = M.capilar(X, np.array([[1., 0, 0]]), .0030, .09, 41, 9); C *= (1 + .09 * v_)[:, None]; h = h + v_ * .04
    if nom == 'soga': C *= (.84 + .3 * np.sin((X[:, 0] + X[:, 1] * .6 + X[:, 2] * .8) * 900))[:, None]
    if nom in ('cuero', 'lona', 'pano') and COST:   # puntadas: cuatro milímetros y medio de hilo, dos y medio de hueco
        Q = np.concatenate(COST); l = np.concatenate([np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))] for c in COST]); d, i = cKDTree(Q).query(X, distance_upper_bound=.008); ok = np.isfinite(d); i = np.where(ok, i, 0); su = st(.0024, .0008, d) * ok; pu = st(.0014, .0005, d) * ok * (l[i] % .007 < .0045); mz(su * .45, np.array(TINTA[nom]) * .45); h -= su * .7; mz(pu * .62, [168, 138, 94] if nom != 'lona' else [176, 164, 130]); h += pu * 1.0
    return C, h

# ---------- 9. hoja de color y relieve (el mismo método que la mula, con la cabeza más grande en la hoja y materiales propios) ----------
LADO = 2048
def pinta(R, piezas):
    import io, xatlas; from PIL import Image; L = LADO; at = xatlas.Atlas()
    for n, P, N, F, k in piezas:
        Q = P * k
        if n == 'cuerpo': c = np.array([-1.0, 1.60, 0]); e = 1 + .75 * st(-.98, -1.16, P[:, 0]) * st(1.25, 1.32, P[:, 1]); Q = c + (P - c) * e[:, None]
        at.add_mesh(Q.astype('f4'), F.astype('u4'), N.astype('f4'))
    po = xatlas.PackOptions(); po.resolution = L; po.padding = 4; po.bilinear = True; co = xatlas.ChartOptions(); co.max_cost = 9.; co.normal_deviation_weight = 1.; co.max_iterations = 3; at.generate(chart_options=co, pack_options=po); esc = max(at.width, at.height); dice('desplegado', at.width, at.height, at.atlas_count, 'islas', at.chart_count, 'uso %.2f' % np.mean(at.utilization)); assert at.atlas_count == 1
    col = np.zeros((L, L, 3), np.float32); nor = np.zeros((L, L, 3), np.float32); nor[..., 2] = 1; lleno = np.zeros((L, L), bool); alt = np.zeros((L, L), np.float32); SAL = []; TEX = []
    for m, (nom, P, N, F, k) in enumerate(piezas):
        vm, fi, uv = at[m]; uv = np.asarray(uv, float); uv = uv * (np.array([at.width, at.height]) / esc if uv.max() <= 1.01 else 1 / esc); vm = np.asarray(vm); fi = np.asarray(fi).astype(int); tr, tn, tu = P[vm][fi], N[vm][fi], uv[fi] * L - .5; SAL.append((vm, fi, uv)); G = [[], [], [], []]
        for q in range(len(fi)):
            T = tu[q]; x0, y0 = np.maximum(np.floor(T.min(0)).astype(int) - 2, 0); x1, y1 = np.minimum(np.ceil(T.max(0)).astype(int) + 2, L - 1); d = (T[1, 0] - T[0, 0]) * (T[2, 1] - T[0, 1]) - (T[2, 0] - T[0, 0]) * (T[1, 1] - T[0, 1])
            if abs(d) < 1e-9: continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); b1 = ((gx - T[0, 0]) * (T[2, 1] - T[0, 1]) - (T[2, 0] - T[0, 0]) * (gy - T[0, 1])) / d; b2 = ((T[1, 0] - T[0, 0]) * (gy - T[0, 1]) - (gx - T[0, 0]) * (T[1, 1] - T[0, 1])) / d; b0 = 1 - b1 - b2; e = 1.5 * np.sqrt(np.array([((T[(i + 1) % 3] - T[(i + 2) % 3]) ** 2).sum() for i in range(3)])) / abs(d); ok = (b0 >= -e[0]) & (b1 >= -e[1]) & (b2 >= -e[2]); B = np.stack([b0, b1, b2], -1)[ok]; G[0].append(gx[ok]); G[1].append(gy[ok]); G[2].append(B); G[3].append(np.full(len(B), q))
        gx, gy, B, q = map(np.concatenate, G); den = (B >= -1e-6).all(1); o = np.r_[np.nonzero(~den)[0], np.nonzero(den)[0]]; ig = gy[o] * L + gx[o]; _, u = np.unique(ig[::-1], return_index=True); u = o[::-1][u]; gx, gy, B, q = gx[u], gy[u], B[u], q[u]; lib = ~lleno[gy, gx]; gx, gy, B, q = gx[lib], gy[lib], B[lib], q[lib]
        X = np.einsum('ij,ijk->ik', B, tr[q]); Bc = np.clip(B, 0, 1); Bc /= Bc.sum(1)[:, None]; Ng = uni(np.einsum('ij,ijk->ik', Bc, tn[q])); e1, e2 = tr[q, 1] - tr[q, 0], tr[q, 2] - tr[q, 0]; d1, d2 = (tu[q, 1] - tu[q, 0]), (tu[q, 2] - tu[q, 0]); de = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; Tu = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / de[:, None]; Tv = (e2 * d1[:, :1] - e1 * d2[:, :1]) / de[:, None]; NH = Ng
        if nom == 'cuerpo':
            for _ in range(2): X = X - gradiente(R['D'], X) * en(R['D'], X)[:, None]
            NH = gradiente(ni.gaussian_filter(R['D'], .7), X); m_ = (NH * Ng).sum(1) < .3; NH[m_] = Ng[m_]; C, h, fl = pelaje(R, X, Ng, NH); dice('pelaje', len(X))
        elif nom == 'pelo': a = M.capilar(X, np.array([[0, 1., 0]]), .0020, .07, 21, 9); b = M.capilar(X, np.array([[0, 1., 0]]), .0075, .10, 24, 9); t = X[:, 1] / .12; C = np.array([27, 22, 20]) * (1 + .36 * a + .22 * b)[:, None] * (.72 + .55 * t)[:, None] + np.array([22, 10, 4]) * (np.clip(t - .55, 0, 1) * np.clip(.5 + b, 0, 1.5))[:, None]; h = a * .13 + b * .10
        elif nom == 'ojo': q_ = (X - M.OJO * np.c_[X[:, :2] * 0 + 1, np.sign(X[:, 2])]) * np.c_[X[:, :2] * 0 + 1, np.sign(X[:, 2])]; d = uni(DZ); f = uni(np.cross([0, 1., 0], d)); a, b = q_ @ f, q_ @ np.cross(d, f); r = np.hypot(a, b) / ROJO; C = np.array([40, 22, 15]) * (1.2 - .55 * r + .25 * M.ruido(np.c_[np.arctan2(b, a) * .02, r * .004, r * 0], .0016, 3))[:, None]; pu = st(1.15, .85, np.sqrt((a / (ROJO * .50)) ** 2 + (b / (ROJO * .28)) ** 2)); bl = st(.80, .95, r); C = C * (1 - bl)[:, None] + np.array([40, 28, 26]) * bl[:, None]; C = C * (1 - pu)[:, None] + np.array([8, 8, 11]) * pu[:, None]; h = np.zeros(len(X))
        else: C, h = pinta_apero(nom, X)
        C = np.clip(C, 0, 255); col[gy, gx] = C; TEX.append((gx, gy, Tu, Tv, Ng, NH)); alt[gy, gx] = h; lleno[gy, gx] = True
    for _ in range(3): m = ni.uniform_filter(lleno.astype(np.float32), 3); s = ni.uniform_filter(np.where(lleno, alt, 0), 3); nu = ~lleno & (m > 0); alt[nu] = s[nu] / m[nu]; c = np.stack([ni.uniform_filter(np.where(lleno, col[..., k], 0), 3) for k in range(3)], -1); col[nu] = c[nu] / m[nu][:, None]; lleno |= nu   # el margen toma el alto de al lado antes de derivar
    gu = (np.roll(alt, -1, 1) - np.roll(alt, 1, 1)) / 2e3; gv = (np.roll(alt, -1, 0) - np.roll(alt, 1, 0)) / 2e3
    for gx, gy, Tu, Tv, Ng, NH in TEX: lu, lv = np.linalg.norm(Tu, axis=1), np.linalg.norm(Tv, axis=1); Nh = uni(NH - Tu / lu[:, None] * np.clip(gu[gy, gx] / lu, -.6, .6)[:, None] - Tv / lv[:, None] * np.clip(gv[gy, gx] / lv, -.6, .6)[:, None]); T = uni(Tu - Ng * (Tu * Ng).sum(1)[:, None]); B = np.cross(Ng, T); B *= np.sign(-(B * Tv).sum(1))[:, None]; nor[gy, gx] = uni(np.c_[(Nh * T).sum(1), (Nh * B).sum(1), np.maximum((Nh * Ng).sum(1), .2)])
    i = ni.distance_transform_edt(~lleno, return_distances=False, return_indices=True); col = col[i[0], i[1]]; nor[~lleno] = (0, 0, 1); dice('hoja lista, ocupada %.2f' % lleno.mean())
    J = lambda a, q: (lambda b: (Image.fromarray(np.clip(np.round(a), 0, 255).astype('u1')).save(b, 'JPEG', quality=q, subsampling=0, optimize=True), b.getvalue())[1])(io.BytesIO()); return SAL, J(col, 88), J(nor * 127.5 + 127.5, 86)

# ---------- 10. archivo ----------
MATS = [dict(name='Material.001', r=.58, m=0., nor=1), dict(name='casco', r=.55, m=0., nor=1), dict(name='ojo', r=.06, m=0.), dict(name='crin', r=.60, m=0., nor=1, dos=1), dict(name='apero', r=.66, m=0., nor=1), dict(name='hierro', r=.40, m=.6)]
def escribe(sal, J, partes, col, nor):
    import json, struct; G0, JN, HU = M.G0, M.JN, M.HU; b = bytearray(); ac, bv = [], []
    def vista(d, t=None): b.extend(b'\0' * (-len(b) % 4)); bv.append({'buffer': 0, 'byteOffset': len(b), 'byteLength': len(d), **({'target': t} if t else {})}); b.extend(d); return len(bv) - 1
    def mete(a, tipo, ct, t=None, lim=False, norm=False): a = np.asarray(a); ac.append({'bufferView': vista(a.tobytes(), t), 'componentType': ct, 'count': len(a), 'type': tipo, **({'normalized': True} if norm else {}), **({'min': np.atleast_1d(a.min(0)).tolist(), 'max': np.atleast_1d(a.max(0)).tolist()} if lim else {})}); return len(ac) - 1
    nod = json.loads(json.dumps(G0['nodes'])); mal = {i for i, n in enumerate(nod) if 'mesh' in n or (i not in JN and i > 4)}; viva = [i for i in range(len(nod)) if i not in mal]; nu = {a: k for k, a in enumerate(viva)}; W0 = M.mundo(3).copy(); W0[:3] *= M.E0; W0[1, 3] -= M.Y0[0]; nod[3]['matrix'] = (np.linalg.inv(M.mundo(2)) @ W0).T.ravel().tolist(); MU, dt = {}, {}
    def baja(i, W):
        n = nod[i]
        if i in JN and HU[JN.index(i)] in J and i != 4: q = np.linalg.solve(W, [*J[HU[JN.index(i)]], 1])[:3]; dt[i] = q - np.array(n.get('translation', [0, 0, 0])); n['translation'] = q.tolist()
        W = W @ M.local(n); MU[i] = W; [baja(c, W) for c in n.get('children', []) if c not in mal]
    baja(0, np.eye(4)); IB = np.stack([np.linalg.inv(MU[i]).T for i in JN]).astype('<f4'); IB[:, :3, 3] = 0; IB[:, 3, 3] = 1; ib = mete(IB.reshape(-1, 16), 'MAT4', 5126)
    MA = [{'name': m['name'], 'doubleSided': bool(m.get('dos')), 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': m['m'], 'roughnessFactor': m['r']}, **({'normalTexture': {'index': 1}} if m.get('nor') else {})} for m in MATS]; me, nuevos = [], []
    for nom, ma, P, N, U, F, W in partes:
        u, inv = np.unique(F, return_inverse=True); F = inv.reshape(-1, 3); P, N, U, W = P[u], uni(N[u]), U[u], W[u]; i, w = M.cuatro(W); q = np.round(w * 65535); q[:, 0] += 65535 - q.sum(1); assert len(P) < 65536
        a = {'POSITION': mete(P.astype('<f4'), 'VEC3', 5126, 34962, True), 'NORMAL': mete(N.astype('<f4'), 'VEC3', 5126, 34962), 'TEXCOORD_0': mete(U.astype('<f4'), 'VEC2', 5126, 34962), 'JOINTS_0': mete(i.astype('u1'), 'VEC4', 5121, 34962), 'WEIGHTS_0': mete(q.astype('<u2'), 'VEC4', 5123, 34962, norm=True)}; me.append({'name': nom, 'primitives': [{'attributes': a, 'indices': mete(F.astype('<u2').ravel(), 'SCALAR', 5123, 34963), 'material': ma, 'mode': 4}]}); nuevos.append({'name': nom, 'mesh': len(me) - 1, 'skin': 0}); print('  ', nom, len(P), 'vértices', len(F), 'triángulos')
    S = [nod[i] for i in viva]
    for n in S:
        if 'children' in n: n['children'] = [nu[c] for c in n['children'] if c in nu]
    pa = S[nu[4]]; pa.setdefault('children', []); pa['children'] += list(range(len(S), len(S) + len(nuevos))); S += nuevos; an = G0['animations'][0]; sm, ch, mem = [], [], {}
    for c in an['channels']:
        i, p = c['target']['node'], c['target']['path']; s = an['samplers'][c['sampler']]; v = M.acc(s['output']).astype('<f4')
        if p == 'translation': v = (v + dt.get(i, 0)).astype('<f4')
        q_ = {'spine.004': 0, 'spine.003': 1, 'spine.002': 2, 'spine.001': 3, 'spine': 4}.get(HU[JN.index(i)] if i in JN else '')
        if q_ is not None and p == 'rotation':   # la cola del autor sale tiesa: acá se levanta de la raíz, cae en curva y la onda baja hacia la punta
            T_ = M.acc(s['input']).astype(float).ravel(); w = 2 * np.pi * T_ / T_[-1] - q_ * .75; a = (.80 + .13 * np.sin(w)) if q_ == 0 else (.06, -.22, -.30, -.20)[q_ - 1] + (.05 + .035 * q_) * np.sin(w); b_ = .05 * np.sin(w / 1. + 1.1) * (1 + .5 * q_); pa_ = next(k for k, o in enumerate(nod) if i in o.get('children', [])); Wp = MU[pa_][:3, :3]; Wp = Wp / np.linalg.norm(Wp, axis=0); Rp = Rot.from_matrix(Wp); v = (Rp.inv() * Rot.from_rotvec(np.c_[b_, b_ * 0, a]) * Rp * Rot.from_quat(nod[i].get('rotation', [0, 0, 0, 1]))).as_quat(); g_ = np.sign((v[1:] * v[:-1]).sum(1)); v[1:] *= np.cumprod(np.where(g_ == 0, 1, g_))[:, None]; v = v.astype('<f4')
        if s['input'] not in mem: mem[s['input']] = mete(M.acc(s['input']).astype('<f4').ravel(), 'SCALAR', 5126, lim=True)
        sm.append({'input': mem[s['input']], 'output': mete(v, 'VEC4' if p == 'rotation' else 'VEC3', 5126), 'interpolation': 'LINEAR'}); ch.append({'sampler': len(sm) - 1, 'target': {'node': nu[i], 'path': p}})
    im = [{'name': n, 'mimeType': 'image/jpeg', 'bufferView': vista(d)} for n, d in (('criollo_color', col), ('criollo_relieve', nor))]; b.extend(b'\0' * (-len(b) % 4))
    j = {'asset': {'version': '2.0', 'generator': 'tools/caballo.py', 'extras': {'title': 'Caballo criollo', 'license': 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)', 'basado_en': G0['asset']['extras']}}, 'scene': 0, 'scenes': [{'nodes': [nu[0]]}], 'nodes': S, 'meshes': me, 'materials': MA, 'textures': [{'sampler': 0, 'source': 0}, {'sampler': 0, 'source': 1}], 'images': im, 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
         'skins': [{'inverseBindMatrices': ib, 'joints': [nu[i] for i in JN], 'skeleton': nu[M.SK['skeleton']]}], 'animations': [{'name': an['name'], 'samplers': sm, 'channels': ch}], 'accessors': ac, 'bufferViews': bv, 'buffers': [{'byteLength': len(b)}]}
    q = json.dumps(j, separators=(',', ':'), ensure_ascii=False).encode(); q += b' ' * (-len(q) % 4); open(sal, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(q) + len(b)) + struct.pack('<I4s', len(q), b'JSON') + q + struct.pack('<I4s', len(b), b'BIN\0') + b); dice(sal, os.path.getsize(sal), 'bytes', sum(len(p[5]) for p in partes), 'triángulos')
def todo(sal):
    R = dict(D=volumen(), **origen()); M.TRI = 20000; v, f, n = M.cuerpo(R); J = articula(R, v); W = pesos(R, v, f, J); cr, co = crin(R, v, W), cola(); pelo = [np.concatenate([a, b + (len(cr[0]) if i == 3 else 0)]) for i, (a, b) in enumerate(zip(cr, co))]; oj = M.ojos(); AP = apero(R, v, W)
    Q = np.array([[0, 0, 0], [.30, 0, 0], [.30, .12, 0], [0, .12, 0]], float); TI = (Q, Q * 0 + [0, 0, 1], np.array([[0, 1, 2], [0, 2, 3]])); E = {'cuero': .62, 'lona': .55, 'pano': .42, 'manta': .45, 'madera': .4, 'fieltro': .3, 'cincha': .4, 'hierro': .45, 'metal': .45, 'cab': .7, 'aros': .6, 'rienda': .45, 'soga': .4}   # muestra de pelo que comparten crin y cola
    SAL, col, nor = pinta(R, [('cuerpo', v, n, f, 1.), ('pelo', *TI, 1.15), ('ojo', *oj[:3], 2.)] + [(q, *AP[q][:3], E[q.split('.')[1]] * (.5 if 'extra' in q else 1)) for q in AP]); A = {}
    for q, (vm, fi, uv), (P, N, w) in zip(['cuerpo', 'pelo', 'ojo', *AP], SAL, [(v, n, W), (*TI[:2], None), (oj[0], oj[1], oj[3])] + [(a[0], a[1], a[3]) for a in AP.values()]): A[q] = (P[vm], N[vm], uv, fi, None if w is None else w[vm])
    P, N, U, F, w = A['cuerpo']; c = P[F]; k = ((c[..., 1] - corona(c[..., 0], c[..., 2])).max(1) < .003) & (c[..., 1].max(1) < .13); partes = [('criollo_pelo', 0, P, N, U, F[~k], w), ('criollo_cascos', 1, P, N, U, F[k], w)]
    o = [np.argmin(np.abs(A['pelo'][0] - q).sum(1)) for q in Q]; tu = A['pelo'][2][o]; s, t = np.clip(pelo[2][:, :1], .02, .98), np.clip(pelo[2][:, 1:], .03, .97); partes.append(('criollo_crin', 3, pelo[0], pelo[1], (tu[0] * (1 - s) + tu[1] * s) * (1 - t) + (tu[3] * (1 - s) + tu[2] * s) * t, pelo[3], pelo[4])); partes.append(('criollo_ojos', 2, *A['ojo']))
    def une(nom, ma, L): k = np.cumsum([0] + [len(A[q][0]) for q in L]); partes.append((nom, ma, *[np.concatenate([A[q][i] + (a if i == 3 else 0) for q, a in zip(L, k)]) for i in range(5)]))
    [une(n_, 5 if n_ in ('cabezada_aros', 'recado_hierro') else 4, [q for q in AP if q.split('.')[0] == n_]) for n_ in ('cabezada', 'cabezada_aros', 'riendas', 'recado', 'recado_hierro', 'alforjas', 'rollo', 'pechera', 'extra_funda', 'extra_portasable')]; escribe(sal, J, partes, col, nor)
    D = R['D']; print('ojo', M.OJO.round(3))
    for x in (-.3, -.15, 0, .15, .3, .48): h = np.linspace(.7, 1.6, 901); q = h[en(D, np.c_[h * 0 + x, h, h * 0]) < 0]; a = np.linspace(0, .34, 681); print('x %.2f: lomo %.3f, vientre %.3f, medio ancho a 1,30/1,15/1,00: %s' % (x, q.max(), q.min(), [round(float(a[en(D, np.c_[a * 0 + x, a * 0 + y, a]) < 0].max()), 3) for y in (1.3, 1.15, 1.0)]))

if __name__ == '__main__' and GRIS:
    D = volumen(); R = dict(D=D, **origen()); SAL = sys.argv[sys.argv.index('--gris') + 1]
    if '--malla' in sys.argv:
        M.TRI = 21500; v, f, n = M.cuerpo(R); J = articula(R, v); W = pesos(R, v, f, J); P = [crin(R, v, W), cola()]; dice([len(q[3]) for q in P], len(f)); print({k: q.round(3).tolist() for k, q in J.items() if k[:4] in ('thig', 'shin', 'foot', 'r_to', 'uppe', 'fore', 'hand', 'f_to', 'spin', 'skul', 'jaw')})
        L = [(v, f)] + [(q[0], q[3]) for q in P]; c = np.concatenate([np.full((len(q[1]), 3), a) for q, a in zip(L, ([205, 190, 175.], [70, 62, 58], [70, 62, 58]))]); k = np.cumsum([0] + [len(q[0]) for q in L]); np.savez(SAL, v=np.concatenate([q[0] for q in L]), f=np.concatenate([q[1] + a for q, a in zip(L, k)]), c=c)
    else: v, f = M.malla_de(D); np.savez(SAL, v=v, f=f); dice(len(f), v.min(0), v.max(0), M.OJO)

# ---------- 11. caballo liviano ----------
def liviano(glb_, capa, tex=84):
    """Dos copias de pocos triángulos con la misma forma y los mismos colores: k_caballo (entera, mientras baja el archivo grande) y caballo (por partes, con los nodos g0 a g13 del caballo que anda por código)"""
    import json; from horno import Horno, muestras, reduce; from leer_glb import glb; O, j = glb(glb_, True); O = {j['meshes'][i]['name']: o for i, o in enumerate(O)}; gira = lambda P: np.c_[P[:, 2], P[:, 1], -P[:, 0]]
    def sopa(L):
        T_ = np.concatenate([gira(O[n][1])[O[n][3]] for n in L]); U = np.concatenate([O[n][2][O[n][3]] for n in L]); im = O[L[0]][4][2]; im = im[..., :3]; h, w = im.shape[:2]
        return T_, lambda t, b: (lambda u: im[np.clip((u[:, 1] * h).astype(int), 0, h - 1), np.clip((u[:, 0] * w).astype(int), 0, w - 1)])(np.einsum('ij,ijk->ik', b, U[t]))
    TC, cc = sopa(['criollo_pelo', 'criollo_cascos', 'criollo_ojos']); SC = muestras(TC, cc, 260000); H_ = Horno(capa, tex, 512); H_.cal = 82
    liso = lambda V, c: (V, np.tile([0, 0, 0.], (len(V), 1)), np.tile(np.array(c, float), (len(V), 1)))
    # crin: una cuña que sigue a los mechones; cola: un caño que se afina
    Q = gira(O['criollo_crin'][1]); R_ = []
    for a in np.linspace(.40, 1.10, 9): q = Q[np.abs(Q[:, 2] - a) < .05]; al = q[q[:, 1] > np.quantile(q[:, 1], .97)].mean(0); ba = q[q[:, 1] < np.quantile(q[:, 1], .10)].mean(0); k = np.sign(ba[0] - al[0]) or 1; R_.append([al + [0, .012, 0], ba + [k * .014, 0, 0], ba + [-k * .03, .012, 0]])
    R_ = np.array(R_); n = len(R_); CV = R_.reshape(-1, 3); CF = [t for i in range(n - 1) for a in range(3) for b in [(a + 1) % 3] for t in ((i * 3 + a, i * 3 + b, i * 3 + 3 + b), (i * 3 + a, i * 3 + 3 + b, i * 3 + 3 + a))] + [(0, 2, 1), (n * 3 - 3, n * 3 - 2, n * 3 - 1)]
    s = np.linspace(0, 1, 8); E = gira(eje_cola(s)); an = np.arange(7) / 7 * 2 * np.pi; ra_ = np.array([.030, .046, .054, .066, .078, .084, .066, .020]); tg = uni(np.gradient(E, axis=0)); u = np.array([1., 0, 0]); KV = np.concatenate([e + r_ * (np.cos(an)[:, None] * u * .78 + np.sin(an)[:, None] * np.cross(t, u)) for e, r_, t in zip(E, ra_, tg)]); KF = [q for i in range(7) for a in range(7) for b in [(a + 1) % 7] for q in ((i * 7 + a, i * 7 + b, i * 7 + 7 + b), (i * 7 + a, i * 7 + 7 + b, i * 7 + 7 + a))]
    def afuera(V, F): F = np.array(F); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); vol = (V[F[:, 0]] * c).sum(); return V, F if vol > 0 else F[:, ::-1]
    CV, CF = afuera(CV - CV.mean(0), CF)[0] + CV.mean(0), afuera(CV - CV.mean(0), CF)[1]; KV, KF = afuera(KV - KV.mean(0), KF)[0] + KV.mean(0), afuera(KV - KV.mean(0), KF)[1]
    def pon(k, V, F, S, d=1.): H_.pon(k, V, F, *S, d, arista=.35)
    def pelo(V, F): N_ = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); return V[F].mean(1), uni(N_), np.array([34, 28, 25]) * (.85 + .4 * np.random.default_rng(3).random(len(F)))[:, None]
    def junta_(L): k = np.cumsum([0] + [len(q[0]) for q in L]); return np.concatenate([q[0] for q in L]), np.concatenate([np.asarray(q[1]) + a for q, a in zip(L, k)]), [np.concatenate([q[2][i] for q in L]) for i in range(3)]
    V, F = reduce(TC, 640, 2e-5); pon('k_caballo', V, F, SC, .8); pon('k_caballo.1', *junta_([(CV, CF, pelo(CV, CF)), (KV, KF, pelo(KV, KF))]), .8)   # crin y apero se hornean aparte: juntos, tomaban el color del pelo de al lado
    # por partes: cada una se mete un poco en la de al lado, así al doblar no se abre
    nod = {q['n']: q for q in json.load(open(RAIZ + '/assets/modelos.json'))['caballo']['p']}; mu = {}
    for n, q in nod.items(): m = np.eye(4); x, y, z, w = q['q']; m[:3, :3] = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]; m[:3, 3] = q['t']; mu[n] = (mu[q['pa']] if q['pa'] else np.eye(4)) @ m
    def parte(F, V, *campos):   # recorta la malla donde cada campo es positivo, partiendo los triángulos: borde parejo
        for fn in campos:
            d = fn(V); V, nuevos, G, me = V, [], [], {}
            def medio(a, b):
                k = (min(a, b), max(a, b))
                if k not in me: t = d[k[0]] / (d[k[0]] - d[k[1]]); me[k] = len(V) + len(nuevos); nuevos.append(V[k[0]] + (V[k[1]] - V[k[0]]) * t)
                return me[k]
            for t in F:
                q = []
                for a, b in zip(t, np.roll(t, -1)):
                    if d[a] > 0: q.append(a)
                    if (d[a] > 0) != (d[b] > 0): q.append(medio(a, b))
                G += [(q[0], q[i], q[i + 1]) for i in range(1, len(q) - 1)]
            V = np.concatenate([V, np.array(nuevos).reshape(-1, 3)]); F = np.array(G)
        u, i = np.unique(F, return_inverse=True); return V[u], i.reshape(-1, 3)
    V, F = reduce(TC, 1500, 2e-5); fr = lambda c: c[:, 2] > 0; cue = lambda c: (c[:, 1] - 1.33) * .62 + (c[:, 2] - .60) * .78; cab = lambda c: np.minimum((c[:, 2] - 1.03) * .80 + (1.60 - c[:, 1]) * .60, c[:, 2] - .93)
    ancho = lambda c, arr: np.minimum((.23 if arr else .34) - np.abs(c[:, 2] - (.55 if arr else -.72)), 9); pata = lambda c, s, arr: np.minimum(c[:, 0] * s - .035, ancho(c, arr))
    sin_patas = lambda c: -np.minimum(np.where(c[:, 2] > 0, .775, .872) - c[:, 1], np.maximum(np.maximum(pata(c, 1, 1), pata(c, -1, 1)), np.maximum(pata(c, 1, 0), pata(c, -1, 0))))
    def bola(c, r_, m=8, n=5): a, b = np.meshgrid(np.arange(1, n) / n * np.pi, np.arange(m) / m * 2 * np.pi, indexing='ij'); q = np.concatenate([np.stack([np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)], -1).reshape(-1, 3), [[0, 1, 0], [0, -1, 0]]]); o = m * (n - 1); g = [t for i in range(n - 2) for j in range(m) for k in [(j + 1) % m] for t in ((i * m + j, i * m + k, i * m + m + k), (i * m + j, i * m + m + k, i * m + m + j))] + [t for j in range(m) for k in [(j + 1) % m] for t in ((o, k, j), (o + 1, o - m + j, o - m + k))]; q, g = afuera(q, g); return q * r_ + c, g
    def borde(v, f): w = np.unique(np.round(v, 5), axis=0, return_inverse=True)[1].ravel(); E_ = np.sort(np.concatenate([w[f[:, [0, 1]]], w[f[:, [1, 2]]], w[f[:, [2, 0]]]]), 1); e, n_ = np.unique(E_, axis=0, return_counts=True); return np.isin(w, e[n_ == 1])   # vértices del borde abierto
    def mete(V, y0, y1, eje_, k): w = np.clip((V[:, 1] - y0) / (y1 - y0), 0, 1)[:, None]; C = np.array(eje_, float); return V + (C - V) * w * k * [1, 0, 1]
    P = {'g1': parte(F, V, sin_patas, lambda c: -cue(c)), 'g2': parte(F, V, lambda c: cue(c), lambda c: -cab(c)), 'g3': parte(F, V, lambda c: cab(c))}
    v, f = P['g1']
    for s_ in (1, -1):
        for arr, zc, yb, ya in ((1, .55, .775, .90), (0, -.66, .872, .97)): k = np.clip((ya - v[:, 1]) / (ya - yb), 0, 1) * (pata(v, s_, arr) > -.02) * .45; o = np.array([s_ * .14, 0, zc]); v = v + (o - v) * k[:, None] * [1, 0, 1]   # el muñón se afina y queda adentro de la pata
    bo = borde(v, f) & (np.abs(cue(v)) > .02)
    for s_ in (1, -1):
        for de in (1, 0):
            k = bo & (v[:, 0] * s_ > 0) & ((v[:, 2] > 0) == de)
            if k.any(): v[k] = v[k].mean(0) + [0, .03, 0]   # y se cierra: sin borde abierto a la vista
    P['g1'] = (v, f)
    for s_, a, b, arr, yc, yr, top in ((1, 'g6', 'g7', 1, 1.03, .455, 1.10), (-1, 'g8', 'g9', 1, 1.03, .455, 1.10), (1, 'g10', 'g11', 0, 1.05, .500, 1.12), (-1, 'g12', 'g13', 0, 1.05, .500, 1.12)):
        q = V[(pata(V, s_, arr) > 0) & (np.abs(V[:, 1] - yr) < .05)]; ro = np.array([q[:, 0].mean(), yr, (q[:, 2].min() + q[:, 2].max()) / 2]); mu[b][:3, 3] = ro; nod[b]['t'] = [round(float(w), 4) for w in ro - mu[a][:3, 3]]   # la rodilla y el garrón del criollo no están donde los del caballo de bloques
        for n_, lo, hi in ((a, yr - .012, top), (b, -1, yr + .012)):
            v, f = parte(F, V, lambda c: pata(c, s_, arr), lambda c: c[:, 1] - lo, lambda c: hi - c[:, 1]); v = mete(v, .86, top, [mu[a][0, 3], 0, mu[a][2, 3]], .16) if n_ == a else mete(v, yr - .02, yr + .07, [v[:, 0].mean(), 0, v[v[:, 1] > yr - .1][:, 2].mean()], .12)
            if n_ == a: k = borde(v, f) & (v[:, 1] > yr + .06); v[k] = [mu[a][0, 3] * .85, 1.0, mu[a][2, 3] - (.04 if arr else 0)]   # la boca de arriba se cierra hacia adentro: no quedan puntas al mover la pata
            P[n_] = (v, f)
            if n_ == b: P[n_ + 'b'] = bola(ro, (np.ptp(q, 0) / 2 * .93) * [1, 0, 1] + [0, .045, 0], 6, 4)
            if n_ == a: P[n_ + 'b'] = bola([s_ * .135, .965 if arr else .98, .575 if arr else -.70], [.088, .150, .125] if arr else [.10, .17, .17])   # hombro o muslo: cierra la pata por arriba cuando se levanta
    L = {n_: [(v, f, SC)] for n_, (v, f) in P.items() if n_[-1] != 'b'}; [L[n_[:-1]].append((v, f, SC)) for n_, (v, f) in P.items() if n_[-1] == 'b']; L['g2'].append((CV, CF, pelo(CV, CF))); L['g5'] = [(KV, KF, pelo(KV, KF))]
    for n_, q, t in (('g1', ['recado', 'alforjas', 'rollo'], 440), ('g3', ['cabezada'], 210)): T_, c_ = sopa(q); v, f = reduce(T_, t, 2e-4); v = v * [1.07 if n_ == 'g3' else 1.02, 1, 1]; L[n_].append((v, f, muestras(T_, c_, 60000)))
    for n_, l in L.items():
        i = np.linalg.inv(mu[n_]); cu_ = [q for q in l if q[2] is SC]; ot = [q for q in l if q[2] is not SC]
        for c, g in enumerate([q for q in (cu_, ot) if q]): v, f, S = (*junta_([(q[0], q[1], (SC[0][:1],) * 3) for q in g])[:2], SC) if g is cu_ else junta_(g); pon('caballo_%s%s' % (n_, '.1' if c else ''), v @ i[:3, :3].T + i[:3, 3], f, (S[0] @ i[:3, :3].T + i[:3, 3], S[1] @ i[:3, :3].T, S[2]), .8)
    H_.hornea(); me = {}
    for k in sorted(H_.M): me.setdefault(k.split('.')[0], []).extend(H_.M[k]['p'][0]['m'])
    tri = lambda L: sum(m['k'] // 3 for m in L); H_.M = {'k_caballo': {'p': [{'n': 'raiz', 'pa': None, 't': [0, 0, 0], 'q': [0, 0, 0, 1], 'm': me['k_caballo']}], 'tri': tri(me['k_caballo'])}, 'caballo': {'p': [{**{c: q[c] for c in ('n', 'pa', 't', 'q')}, 'm': me.get('caballo_' + n_, [])} for n_, q in nod.items()], 'tri': sum(tri(L) for k, L in me.items() if k != 'k_caballo')}}; H_.guarda()
    p = RAIZ + '/assets/originales.json'; J = json.load(open(p)); J['k_caballo'] = {'f': 'caballo_criollo', 'e': [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], 't': [2., 1], 's': 1., 'b': [0, 0, 0]}; json.dump(J, open(p, 'w'), separators=(',', ':'))

if __name__ == '__main__' and '--liviano' in sys.argv: liviano(RAIZ + '/modelos/caballo_criollo.glb', RAIZ + '/assets/criollo')
elif __name__ == '__main__' and not GRIS: todo(sys.argv[1] if len(sys.argv) > 1 else RAIZ + '/modelos/caballo_criollo.glb')
