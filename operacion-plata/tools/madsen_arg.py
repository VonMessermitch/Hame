#!/usr/bin/env python3
"""Fusil ametrallador Madsen, modelo argentino 1926, 7,65 × 53 mm: cinco variantes, el trípode suelto y una sola lámina.
   Parte de «Low-Poly Madsen Machine gun» de TastyTony (CC BY 4.0, modelos/madsen.glb): de ahí salen la proporción general, el alza con su chapa y corredera, la cola del disparador,
   el seguro y la palanca del retén, todo subdividido. Lo demás se modela acá, sobre las medidas del manual de fábrica y de fotos (que no están en el repositorio).
   python3 tools/madsen_arg.py            hace recursos/madsen/*.glb
   python3 tools/madsen_arg.py --boceto   lo mismo con la lámina a la cuarta parte, para mirar la forma
   Medidas en milímetros: x derecha, y arriba desde el eje del ánima, s del talón de la culata (0) a la boca (1143). Sale en metros, boca a -z, con la muñeca de la culata en el origen."""
import sys, os, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [AQ, AQ + '/forja']; A = os.path.dirname(AQ)
from madsen_solidos import *
from madsen_piel import letra, entrega
from leer_glb import glb
from malla import subdivide, partes
S = A + '/recursos/madsen/'; os.makedirs(S, exist_ok=True)
I_ = lambda T: (lambda x: np.interp(x, [q[0] for q in sorted(T)], [q[1] for q in sorted(T)]))
from scipy.interpolate import PchipInterpolator
pc = lambda T: PchipInterpolator(*np.array(sorted(T), float).T)
PAV, CAM, ACE, CAR, CAJ, CUE, LAT, COB, MAD, TRI, NEG = 'pavon camisa acero cargador caja cuero laton cobre madera tripode negro'.split()
def disco(c, r, t0, t1, mat, eje='x', n=18, bis=.6, **k): a, b = (t0, t1) if t0 < t1 else (t1, t0); return rev([(a, 0), (a, r - bis), (a + bis, r), (b - bis, r), (b, r - bis), (b, 0)], mat, c, eje, n, **k)
def tornillo(c, r, t0, t1, mat=PAV, eje='x', g=.6):   # cabeza con ranura de destornillador
    w = .17 * r; d = .5; lado = 1 if t1 > t0 else -1
    L = [rev([(t0, 0), (t0, r), (t1 - lado * d, r), (t1, r - d), (t1, 0)], mat, c, eje, 14)]; q = np.array([(-r * .8, -w), (r * .8, -w), (r * .8, w), (-r * .8, w)]); R = np.array([[np.cos(g), -np.sin(g)], [np.sin(g), np.cos(g)]]); q = q @ R.T + c; L.append(ext(q, min(t1 - lado * .3, t1 + lado * .05), max(t1 - lado * .3, t1 + lado * .05), NEG, eje, 0, red=0, den=.5)); return L
def remache(c, r, t0, t1, mat=COB, eje='x', n=9): d = t1 - t0; return rev([(t0, 0), (t0, r), (t0 + .7 * d, r * .78), (t1, 0)], mat, c, eje, n, den=.8, filo=70)
# ==================================================== piezas del modelo base
def base():
    O, _ = glb(A + '/modelos/madsen.glb', True); M = []
    for n, P, U, F, m in O:
        for t in partes(dict(P=P, U=U, F=F)): M.append((m[0], len(t['F']), t))
    return M
BASE = base()
def toma_base(mat, n, xmin, i=0):
    r = [t for m, k, t in BASE if m == mat and k == n and abs(t['P'][:, 0].min() - xmin) < .4]; assert r, (mat, n, xmin); return r[i]
def de_base(mat, n, xmin, f, m, largo=4.5, filo=42, i=0, **k):   # f: (x, y, z de la base) -> (x, y, s). Aristas vivas según filo, curvas subdivididas
    t = toma_base(mat, n, xmin, i); q = np.stack(f(t['P'][:, 0], t['P'][:, 1], t['P'][:, 2]), 1) * [1, 1, -1]; d = subdivide(dict(P=q, U=t['U'], F=t['F']), largo, filo, 3); return planchas(d['P'], d['F'], m, filo=filo, **k)
fr = lambda ex=2.73, x0=0., y0=0.: (lambda bx, by, bz: (bz * ex + x0, (by + 30.1) * ex + y0, 292 + (bx + 69.3) * ex))
fa = lambda bx, by, bz: (bz * 2.35, 17. + (by + 24.9) * 3.4, 492 + (bx - 5.88) * 2.87)
# ==================================================== cañón, camisa, reforzador
RAN = [(873.5, 27.5), (804, 27.5), (734.5, 27.5), (664, 27.5), (597, 26)]
def canon():
    p = [(500, 0), (500, 12.5), (574, 12.5)]; s = 576.
    while s < 925: p += [(s, 9.2), (s + 5.4, 12.)]; s += 10.8
    p += [(930, 9.5), (1086, 8.6), (1087.2, 7.6), (1087.2, 3.95), (1060, 3.9), (1060, 0)]; return rev(p, PAV, n=11, den=.3, filo=32)
def tubo(): return [camisa(15.5, 13.6, 560, 968, CAM, 6, RAN, 3.9, a0=np.pi / 2, na=6, lateral=1)]
def manguito():
    L = [camisa(17.6, 15.3, 498, 567, CAM, 2, [(540, 17)], 2.4, lateral=9, na=6)]
    L += [rev([(566.2, 15.2), (566.2, 17.6), (568.4, 17.6), (569.4, 16.6), (569.4, 15.2)], CAM, n=36, cerrado=True)]
    for x in (1, -1): L.append(disco((508, 7.), 2.2, 15.6 * x, 16.9 * x, NEG, n=12, bis=.1, den=.5))
    return L
def reforzador():
    L = [rev([(692, 15.3), (692, 16.6), (692.8, 17.3), (705.2, 17.3), (706, 16.6), (706, 15.3)], CAM, n=36, cerrado=True)]                       # anillo central
    L += [rev([(903, 15.2), (903, 17.5), (904, 18.3), (911, 18.3), (911.8, 17.6), (928.2, 17.6), (929, 18.3), (936, 18.3), (937, 17.5), (937, 15.2)], PAV, n=36, cerrado=True)]   # anilla de la horquilla
    L += [rev([(964, 15.2), (964, 18), (965, 18.8), (988.6, 18.8), (988.6, 15.2)], PAV, n=36, cerrado=True)]                                       # anilla con envase para el guion
    k = 18; q = [(r * np.cos(a), r * np.sin(a)) for i in range(k) for r, d in ((16.9, -.30), (16.9, .30), (18.9, .34), (18.9, .66)) for a in [(i + d) * 2 * np.pi / k]]; L += [ext(q, 988.3, 999.6, PAV, 's', .5, [circulo((0, 0), 15, 24)], red=0, filo=35)]
    L += [rev([(999, 14), (999, 18.5), (1003, 18.5), (1003.6, 17.8), (1048, 17.8), (1048.6, 17.3), (1060, 17.1), (1066, 16.3), (1073, 14.2), (1078, 13.2), (1084, 13.), (1142, 16.4), (1143, 15.6), (1142, 14.3), (1100, 11.4), (1087, 11)], CAM, n=36, cerrado=True)]
    L += [rev([(1086.6, 4.2), (1086.6, 11.3), (1089, 11.3), (1089, 6.5), (1087.6, 4.2)], ACE, n=32, cerrado=True, den=.7)]; return L
def guion():
    L = [ext([(-9.5, 17), (-9.5, 21.5), (-7, 24.5), (7, 24.5), (9.5, 21.5), (9.5, 17)], 971, 987, PAV, 's', .6, red=.6)]
    for x in (1, -1): L += [ext([(973, 23), (973, 27), (975, 38), (977.5, 41), (981, 41), (983.5, 38), (985, 27), (985, 23)], min(5.2 * x, 7 * x), max(5.2 * x, 7 * x), PAV, bis=.45, red=1.5)] + tornillo((979, 27), 2., 6.8 * x, 7.9 * x)
    L += [ext([(974, 23), (977, 42.4), (979.5, 43), (981, 42.4), (983.5, 23)], -.95, .95, PAV, bis=.3, red=.5), ext([(-4.6, 23.5), (-4.6, 26.5), (4.6, 26.5), (4.6, 23.5)], 973, 985, PAV, 's', .5, red=.4), disco((979, 21), 2.2, -11, 11, ACE, n=14)]; return L
# ==================================================== cajón de mecanismos
ESC = {}
def frente_izq(P, N):   # «MADSEN», escudo y modelo, punzonados en el costado izquierdo
    if 'izq' not in ESC: ESC['izq'] = letra(72, 54, [('MADSEN', 36, 9.5, 8.6, 46, 1), ('MODELO ARGENTINO', 36, 41.5, 4.0, 46, 0), ('1926', 36, 47.6, 4.4, 15, 0)], escudo=(36, 26, 9.4))
    return ESC['izq'](501 - P[:, 2], 14 - P[:, 1]) * (N[:, 0] < -.9)
def placa_der(P, N):
    if 'der' not in ESC: ESC['der'] = letra(72, 24, [('FUSIL AMETRALLADOR', 36, 5.2, 3.3, 54, 0), ('MADSEN', 36, 11.3, 5.2, 38, 0), ('CAL. 7,65', 36, 18.2, 3.7, 28, 0)], marco=1.3)
    return ESC['der'](P[:, 2] - 375, -6 - P[:, 1]) * (N[:, 0] > .9)
def cajon():
    L = [ext([(499, 13.8), (427, 13.8), (427, -41), (488, -41), (499, -33)], -18.6, 18.6, PAV, bis=1.1, red=1.6, seg=3, caras=(2.6, 1.), fx=frente_izq)]
    L += [ext([(429, 14.5), (429, -40), (300, -40), (291.5, -28), (291.5, 11), (296, 17), (309, 17), (311, 14.5)], -17.2, 17.2, PAV, bis=1., red=1.8, seg=3)]
    L += [ext([(-8, -8), (-8, -30), (8, -30), (8, -8)], 497, 510, PAV, 's', .8, red=1.5), disco((0, -25), 3.2, 509, 512, PAV, 's', 16)]
    # tapa de arriba, en dos escalones, con su charnela
    L += [ext([(489, 13), (489, 19), (474, 22), (441, 31), (432, 32.5), (338, 32.5), (318, 27), (302, 20), (302, 13)], -16.4, 16.4, PAV, bis=1.4, red=[1, 3, 8, 12, 10, 12, 10, 3, 1], seg=4)]
    L += [ext([(470, 20), (444, 33), (433, 39.3), (341, 39.3), (322, 32), (312, 24), (312, 18), (470, 18)], -10.4, 10.4, PAV, bis=2.4, red=[2, 10, 9, 14, 12, 3, 1, 1], seg=4)]
    L += [disco((483, 18.5), 4.4, -19.6, 19.6, PAV, n=20, bis=1.)] + tornillo((483, 18.5), 3., 19.3, 20.4, ACE)
    L += [ext([(293, 12), (293, 24), (297, 28), (303, 28), (306, 22), (306, 12)], -9, 9, PAV, bis=1., red=2.5, seg=3), disco((299.5, 20.5), 3.6, -18.5, 18.5, PAV, n=18), ext([(-5, 27), (-5, 30.5), (5, 30.5), (5, 27)], 295, 302, PAV, 's', .6)]
    # derecha: plancha trasera, inscripción y pernos
    L += [ext([(298, 9), (298, -37), (366, -37), (366, -20), (358, -11), (346, -4), (340, 9)], 16.5, 19.4, PAV, bis=.7, red=[3, 3, 2, 5, 6, 6, 2], seg=3)]
    L += [ext([(376, -7), (376, -29), (446, -29), (446, -7)], 17, 20, ACE, bis=.7, red=1.2, caras=(.1, 2.2), fx=placa_der)]
    for s, y in ((379.5, -18), (442.5, -18)): L += tornillo((s, y), 1.5, 19.7, 20.5, ACE)
    L += [ext([(300, 11), (300, 6), (420, 6), (420, 11)], 16.9, 18.1, PAV, bis=.4, red=.8, den=.8)]
    L += tornillo((340, -52), 4.2, 15, 18.4) + [disco((421, -46), 4.4, -17.4, 17.4, PAV, n=18, bis=.8)] + tornillo((421, -46), 3., 17.2, 18.2, ACE)
    # izquierda, atrás: eje de la manija con su tuerca y los bloques del pestillo
    L += [disco((317, -30), 9.2, -20.6, -16.5, PAV, n=28, bis=.9), ext(circulo((317, -30), 6, 6), -23.4, -20, PAV, bis=.7, red=.5, filo=35), disco((317, -30), 2.6, -24.6, -22.5, ACE, n=14)]
    L += [ext([(300, 4), (300, 15), (318, 15), (318, 4)], -23.5, -16.5, PAV, bis=.8, red=1.2), ext([(320, 2.5), (320, 13.5), (334, 13.5), (334, 2.5)], -21.5, -16.5, PAV, bis=.7, red=1.)] + tornillo((309, 9.5), 3., -23.2, -24.5)
    L += [ext(capsula((296.5, 15), 4.6, (295.5, -16), 4.2, 7), -22., -16.5, PAV, bis=.8, red=0)] + tornillo((295.5, -15), 2.6, -21.7, -23.)
    return L
def abajo():   # armazón inferior: caja del mecanismo, colas que abrazan la muñeca
    L = [ext([(424, -35), (424, -47), (414, -54), (414, -66), (330, -66), (322, -60.5), (286, -58), (262, -64), (241, -74.5), (236, -71), (240, -54), (270, -37), (274, -33), (274, -15), (284, -6), (293, 4), (300, -6), (300, -35)], -15.6, 15.6, PAV, bis=.9, red=[1, 1, 2, 2.5, 3, 3, 8, 8, 2, 2, 5, 4, 4, 4, 5, 2, 3, 1], seg=3)]
    L += [ext([(412, -43), (412, -64), (387.5, -64), (387.5, -43)], -16.6, 16.6, PAV, bis=.7, red=1.2), ext([(386.5, -43), (386.5, -64), (360, -64), (360, -43)], -16.6, 16.6, PAV, bis=.7, red=1.2)]
    L += [ext([(332, -63), (420, -63), (424, -67.6), (420, -69.5), (414, -67.8), (332, -67.8)], -12.5, 12.5, PAV, bis=.6, red=.8)]; return L
def perilla(): return [disco((0, 450), 8.2, -49, -38, PAV, 'y', 22, 1.2), ext([(-1, 443), (1, 443), (1, 457), (-1, 457)], -49.4, -48.7, NEG, 'y', 0, red=0, den=.5)]
def guardamonte():
    t = np.linspace(0, 2 * np.pi, 34, endpoint=False); C = [(0, -73 + 15.2 * np.sin(a), 303.5 + 22.6 * np.cos(a)) for a in t]; sec = redondea([(-5, -1.6), (5, -1.6), (5, 1.6), (-5, 1.6)], 1.1, 2)
    return [barrido(C, sec, PAV, (1, 0, 0), True, cortes=(0, 6)), ext([(326, -57), (333, -57), (333, -67.5), (325.5, -73), (321, -69)], -5, 5, PAV, bis=.8, red=2), ext([(290, -55), (282, -56), (272, -62), (277, -67), (283, -71), (286, -66)], -5, 5, PAV, bis=.8, red=2)]
def brocal_izq():   # brocal del cargador de arriba, con su ventana
    L = [ext([(428, 24.5), (398, 24.5), (398, 12), (370.5, 12), (370.5, 24.5), (340, 24.5), (340, -21), (428, -21)], -41.2, -38.2, PAV, bis=.8, red=[2, 2, 2.5, 2.5, 2, 2, 2, 2], seg=3, huecos=[redondea(caja2(348, 419, -16.5, 2.5), 2, 3)])]
    for a, b in ((427, 431.5), (336.5, 341)): L.append(ext([(-41, -21), (-15, -21), (-15, 26.5), (-41, 26.5)], a, b, PAV, 's', .8, red=1.2))
    L += [ext([(-40, 337), (-15, 337), (-15, 431), (-40, 431)], -22.5, -19.5, PAV, 'y', .6), ext([(-41.5, -16.5), (-43.4, -15), (-43.4, 1.5), (-41.5, 3), (-37, 3), (-37, -16.5)], 419.6, 424, PAV, 's', .5), ext([(-41.5, -16.5), (-43.4, -15), (-43.4, 1.5), (-41.5, 3), (-37, 3), (-37, -16.5)], 343.5, 348, PAV, 's', .5)]
    L += [disco((381, -25), 5.6, -36, -16, PAV, n=20, bis=.9)] + tornillo((381, -25), 3.4, -35.7, -37.2); return L
def barra(): return [ext(redondea([(-36, -9), (-27, -9), (-27, -1.8), (-36, -1.8)], 1.6, 3), 349.5, 417.5, ACE, 's', .6, red=0)]
def palanca():
    e = (335, 28); L = [rev([(18, 0), (18, 15.4), (26, 15.4), (27, 14.4), (31, 14.4), (32, 13.4), (32, 0)], PAV, (317, -31), 'x', 36)] + [disco((317, -31), 4.2, 31.8, 33, ACE, n=18)]
    L += [ext(capsula((317, -31), 11.4, e, 7.8, 10), 24.2, 30.2, PAV, bis=1.3, red=0), rev([(28, 0), (28, 9), (31, 9), (32, 8), (33, 9.8), (35, 10.4), (40, 9), (48, 7.9), (56, 8.8), (61, 10.7), (64, 10.9), (66.5, 9.4), (67.3, 6), (67.3, 0)], PAV, e, 'x', 20, filo=40)] + tornillo(e, 4.4, 67., 68.2, ACE); return L
# ==================================================== culata
ARRIBA = pc([(3, -17.7), (20, -18.5), (97, -20.5), (150, -22.6), (176, -24.4), (190, -28), (200, -34), (213, -39), (225, -39.3), (238, -36), (259, -27.5), (273, -18.5), (288, -14)])
ABAJO = pc([(3, -124), (97, -108.5), (160, -90), (200, -80.5), (236, -71), (262, -60.5), (288, -54)])
ANCHO = pc([(3, 20.5), (60, 21), (120, 20.5), (170, 18.6), (205, 15.6), (235, 14.7), (288, 14.6)])
def seccion(s, n=32, d=0.):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False) + np.pi / 2; a, b, w = float(ARRIBA(s)) + d, float(ABAJO(s)) - d, float(ANCHO(s)) + d; c, k = np.cos(t), np.sin(t); e = np.interp(s, [0, 190, 290], [.66, .84, .8]); x = w * np.sign(c) * np.abs(c) ** e; y = (a + b) / 2 + (a - b) / 2 * np.sign(k) * np.abs(k) ** .86
    return np.c_[x * (1 - .16 * np.clip(k, 0, 1) ** 2 * (s < 190) * np.clip((190 - s) / 40, 0, 1)), y]
def culata():
    s = np.r_[7, 8.2, np.linspace(18, 150, 6), np.linspace(162, 245, 15), 262, 288]; L = [loft([np.c_[seccion(q, 32, -1. if i == 0 else 0), np.full(32, -q)] for i, q in enumerate(s)], MAD, cortes=(0, 16), filo=60)]
    L += [loft([np.c_[seccion(8, 32, d), np.full(32, -q)] for q, d in ((7.6, -.1), (7.6, .5), (6.9, .9), (4.6, .9), (4, .2))], PAV, cortes=(0, 16), filo=40)]                                       # cantonera fija
    L += [barrido([(0, y, x) for x, y in ((203, -81.5), (181, -87.5), (163, -91.5))], redondea([(-7, -1.2), (7, -1.2), (7, 1.2), (-7, 1.2)], .7, 2), PAV, (1, 0, 0), filo=40)]                          # pie de las anillas
    for q, y in ((196, -85), (174, -91)):
        L += [barrido([(13 * np.cos(a), y - 1 - 4.4 * np.sin(a) * np.sign(1) - 3, q - 3 + 8 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 16, endpoint=False)], circulo((0, 0), 1.5, 6), PAV, (0, 1, 0), True, den=.7), disco((q - 3, y - 1.8), 2.8, -11.5, 11.5, PAV, n=14)]
    L += [ext([(38, -84), (38, -106), (78, -100), (78, -80)], 15.5, 20.9, PAV, bis=.8, red=2.5, seg=3), disco((58, -92), 6.4, 20.5, 24.5, PAV, n=24), ext(capsula((51, -90.4), 3, (65, -93.6), 3), 24, 26.6, PAV, bis=.7, red=0)]   # base del dispositivo de afuste, con su tuerca mariposa
    for q in ((43, -94.5), (73, -90)): L += tornillo(q, 2.7, 20.6, 21.7, ACE)
    L += [ext([(4.5, -14), (4.5, -19.5), (34, -19.6), (34, -16.6), (16, -15.6)], -6, 6, PAV, bis=.7, red=1.)] + [tornillo((0, 27), 2.6, -17., -16., ACE, 'y')[0]]                                       # charnela
    return L
def cantonera():
    C = [(4.5, -12.5), (1.6, -18), (1.2, -40), (2.4, -66), (1.8, -92), (.2, -112), (-3.2, -125), (-5.4, -128)]; n = len(C); q = PchipInterpolator(np.arange(n), C)(np.linspace(0, n - 1, 22)); w = np.interp(np.arange(22), [0, 2, 8, 17, 21], [6, 12, 17, 15, 8]); S_ = []
    for i, (s, y) in enumerate(q): t = q[min(i + 1, 21)] - q[max(i - 1, 0)]; t /= np.linalg.norm(t); m = np.array([t[1], -t[0]]); S_.append([(x * w[i], y + m[1] * e, -(s + m[0] * e)) for x, e in ((1, .5), (.94, 1.3), (-.94, 1.3), (-1, .5), (-1, -.5), (-.94, -1.3), (.94, -1.3), (1, -.5))])
    return [loft(S_, PAV, cortes=(0, 4), filo=40), disco((6, -11.5), 4, -8.5, 8.5, PAV, n=18), disco((6, -11.5), 2, -9.6, 9.6, ACE, n=12)]
# ==================================================== alza, disparador, seguro y retén, de la base
def gradua(P, N):   # graduación de la chapa del alza
    s = P[:, 2]; d = np.abs((s - 503) / 4.1 - np.round((s - 503) / 4.1)) * 4.1; lar = np.where(np.round((s - 503) / 4.1) % 2 == 0, 4.6, 2.8); return np.where((N[:, 1] > .7) & (s > 501) & (s < 549) & (np.abs(P[:, 0]) < lar), np.clip(1.2 - d / .32, 0, 1), 0)
def alza_base(): return [de_base('Material.004', 178, 7.11, fa, PAV, 14.), de_base('Material.006', 40, 25.64, fa, PAV), de_base('Material.006', 16, 26.1, fa, PAV)]
def alza(): return [de_base('Material.007', 140, 5.88, fa, PAV, 60., fx=gradua, den=1.5)] + [de_base('Material.004', 16, 7.77, fa, PAV, i=i) for i in (0, 1)]
def gatillo(): return [de_base('Material.004', 36, -69.32, lambda x, y, z: (z * 2.6, (y + 30.1) * 2.55 - 3.5, 292 + (x + 69.3) * 2.73), ACE, 4.)]
def seguro(): return [de_base('Material.006', 116, -56., fr(), PAV, 4.)]
def reten(): return [de_base('Material.006', 44, -59.04, lambda x, y, z: ((z + 10) * 1.9 - 26, (y + 24.3) * 2.3 + 12, 331 + (x + 52.6) * 2.5), PAV, 4.)]
# ==================================================== cartucho 7,65 × 53 y cargadores
def cartucho(n=11):
    v = rev([(0, 0), (0, 5.2), (.8, 5.95), (1.7, 5.95), (2.2, 5.), (3.7, 5.9), (43, 5.45), (46.6, 4.35), (53.5, 4.25), (53.5, 0)], LAT, n=n, den=.9, filo=40); b = rev([(52, 0), (52, 3.9), (62, 3.9), (69, 3.2), (74.5, 1.9), (77.2, 0)], COB, n=n, den=.9); return [v, b]
CART = cartucho()
class Cargador:
    def __init__(s, R, ang, nom):   # arco: R del eje y grados. Boca abajo, en y = 4; el lomo sale recto y se curva hacia la boca del arma
        s.R, s.g, s.y0, s.x = R, np.radians(ang), 2., -27.3; s.L = R * s.g; s.cuerpo = s.hace()
    def p(s, a, d, x): c = 384 + s.R * (1 - np.cos(a)); return np.stack(np.broadcast_arrays(s.x + x, s.y0 + s.R * np.sin(a) - d * np.sin(a), -(c + d * np.cos(a))), -1)
    def sec(s, a, w, h, r=2.6, k=3, dh=0.): q = redondea([(-w, -h), (w, -h), (w, h), (-w, h)], r, k); return s.p(a, q[:, 1] + dh, q[:, 0])
    def hace(s):
        n = max(8, int(np.degrees(s.g) / 4.2)); a = np.linspace(0, s.g, n + 1); e = 14 / s.R; w, h = 10.4, 41.4; c = (1, 4, 8, 11)
        L = [loft([s.sec(e, w - 1.1, h - 1.1, 1.7), s.sec(0, w - 1.1, h - 1.1, 1.7), s.sec(0, w, h)] + [s.sec(t, w, h) for t in a[1:]], CAR, cortes=(0, 4, 8, 12))]
        f = 11 / s.R; L += [loft([s.sec(s.g - f, w + .15, h + .15), s.sec(s.g - f, w + .95, h + .95), s.sec(s.g + .6 / s.R, w + .95, h + .95), s.sec(s.g + 1.8 / s.R, w - .2, h - .2)], CAR, cortes=(0, 4, 8, 12), filo=40)]   # refuerzo y tapa
        L += [loft([s.sec(13.5 / s.R, w - .4, h - .4), s.sec(13.5 / s.R, w + .1, h + .1), s.sec(13 / s.R, w + .8, h + .8), s.sec(1.2 / s.R, w + .8, h + .8), s.sec(.6 / s.R, w + .2, h + .2), s.sec(.6 / s.R, w - .4, h - .4)], ACE, cortes=(0, 4, 8, 12), filo=40)]
        for x in (1, -1):
            b0, b1 = 27 / s.R, s.g - 32 / s.R; t = np.linspace(b0, b1, n); C = s.p(t, np.full(n, -3.), x * (w - .1)) * [1, 1, -1]; L.append(barrido(C, [(-2.7, -.6), (-1.6, .75), (0, 1.2), (1.6, .75), (2.7, -.6)], CAR, (0, .1, 1), esc=np.r_[.35, .8, np.ones(n - 4), .8, .35] * 1., den=1., filo=60))          # nervio
            for d in (-32, 0, 32): L.append(s.rem(s.g - f / 2, d, x, w + .9))
            for d in (-34, -12, 12, 34): L.append(s.rem(7 / s.R, d, x, w + .7, 1.5))
        for t in (.3, .62): L.append(s.costado(t * s.g))
        q0, q1 = 128 / s.R, -5 / s.R; A0, A1 = s.p(q0, 14., 0)[1:] * [1, -1], s.p(q1, 3., 0)[1:] * [1, -1]; L += [ext(redondea(capsula(A0[::-1], 5.6, A1[::-1], 5.4, 7), 0), s.x - w - 2.2, s.x - w - .7, PAV, bis=.35, red=0)]   # muelle exterior
        u = (A1 - A0) / np.linalg.norm(A1 - A0); L += [remache(tuple((A0 + u * k)[::-1]), 2.2, s.x - w - 1.9, s.x - w - 3.4) for k in (0, 22)]; return L
    def rem(s, a, d, x, w, r=1.9):
        p = s.p(a, d, 0); return remache((-p[2], p[1]), r, s.x + x * (w - .3), s.x + x * (w + .9))
    def costado(s, a):   # remaches del lomo
        p = s.p(a, 41.2, 0) * [1, 1, -1]; q = remache((s.x, p[1]), 1.5, p[2], p[2] + 1., eje='s'); return q.mueve(giro((-1, 0, 0), np.degrees(a), tuple(p)))
    def balas(s):   # tres a la vista, al tresbolillo
        O = []
        for k, (x, a) in enumerate(((-4.1, 1.5), (4.1, 8.5), (-4.1, 15.5))): p = s.p(a / s.R, 0, x); M = giro((-1, 0, 0), np.degrees(a / s.R), (0, 0, 0)); O += [c.mueve(corre(p[0], p[1], -p[2]) @ M @ corre(0, 0, -39)) for c in CART]
        return O
# ==================================================== horquilla
def pata_horquilla(lado):   # en su lugar, con la pata abierta 21° y el pie a 388 mm del eje
    pv = np.array([13. * lado, -29., 920.]); L1 = 378.; eje = 'y'
    tu = [rev([(-204, 0), (-204, 9.2), (-202, 9.8), (-188, 9.8), (-186, 8.4), (-36, 8.4), (-34, 9.4), (-20, 9.4), (-18, 8.2), (-16, 0)], CAM, (0, 0), eje, 22), ext([(-4.6, 5), (-4.6, -5), (4.6, -5), (4.6, 5)], -20, 3, PAV, 'y', .8, red=1.6)] + [disco((0, 0), 2.9, -5.4, 5.4, ACE, n=16)]
    tu += [ext([(8, -200), (18, -198), (22, -192), (20, -189), (8, -191)], -1.6, 1.6, PAV, bis=.4, red=1.)]                                       # traba del tubo
    ti = [rev([(-346, 0), (-346, 6.2), (-345, 6.8), (-190, 6.8), (-190, 0)], PAV, (0, 0), eje, 18), rev([(-L1, 0), (-L1 + 1, 2), (-358, 5.2), (-346, 7.6), (-340, 7.8), (-339, 6.6), (-338, 0)], PAV, (0, 0), eje, 18)]
    M = np.eye(4); M[:3, :3] = (giro((0, 0, 1), 21 * lado) @ giro((1, 0, 0), 2))[:3, :3]; M[:3, 3] = pv * [1, 1, -1]; f = lambda T: [t.mueve(M) for t in T]; pie = (M @ [0, -366, 0, 1])[:3] * [1, 1, -1]
    za = [rev([(-5, 0), (-5, 4), (-3.4, 9), (-3.8, 16), (-8.6, 27), (-7.6, 27.6), (-5, 25), (-1.6, 17), (0, 10), (6.8, 8.4), (8, 7.2), (8, 0)], PAV, (0, 0), eje, 30, filo=40), ext([(-4, 9), (-11, 21), (-9, 23), (-1, 12)], -1.2, 1.2, PAV, 'y', .3, red=.8).mueve(corre(0, -1.5, 0))]
    return pv, pie, f(tu), f(ti), [t.mueve(corre(*pie)) for t in za]
def yugo():   # orejas de la anilla: cada pata gira entre dos, sobre un perno a lo largo de x
    L = [ext([(-21, -15.5), (-21, -21), (21, -21), (21, -15.5), (12, -11), (-12, -11)], 910, 930, PAV, 's', .8, red=[2, 2, 2, 2, 6, 6], seg=3)]
    for x in (-21, -7.6, 5.1, 18.5): L.append(ext([(911, -18), (911, -29), (914, -36), (926, -36), (929, -29), (929, -18)], x, x + 2.5, PAV, bis=.5, red=[1, 5, 6, 6, 5, 1], seg=3))
    for x in (1, -1): L += tornillo((920, -29), 3.6, 20.8 * x, 22.2 * x, ACE)
    return L
# ==================================================== cargador por abajo (ficticia)
def abajo_inf():   # mismo armazón, con la boca del cargador en lugar de la caja baja
    L = [ext([(338, -36), (338, -60.5), (322, -60.5), (286, -58), (262, -64), (241, -74.5), (236, -71), (240, -54), (270, -37), (274, -33), (274, -15), (284, -6), (293, 4), (300, -6), (300, -36)], -15.6, 15.6, PAV, bis=.9, red=[1, 2, 3, 8, 8, 2, 2, 5, 4, 4, 4, 5, 2, 3, 1], seg=3)]
    hue = lambda d: redondea([(-11.3 - d, 341.6 - d), (11.3 + d, 341.6 - d), (11.3 + d, 426.6 + d), (-11.3 - d, 426.6 + d)], 2.5, 3); cu = lambda d: redondea([(-15.4 - d, 336.6 - d), (15.4 + d, 336.6 - d), (15.4 + d, 431.6 + d), (-15.4 - d, 431.6 + d)], 3.5, 4)
    L += [ext(cu(0), -80, -38, PAV, 'y', .6, [hue(0)], red=0), ext(cu(2.2), -84.5, -76.5, PAV, 'y', 1.2, [hue(0)], red=0), ext(cu(1.1), -47, -40, PAV, 'y', .8, [hue(0)], red=0)]
    for x in (1, -1):
        L += [ext([(352, -50), (352, -72), (416, -72), (416, -50)], min(15 * x, 16.5 * x), max(15 * x, 16.5 * x), PAV, bis=.5, red=3, seg=3)]
        for q in (344, 424): L += tornillo((q, -59), 2.6, 15.2 * x, 16.4 * x, ACE)
    L += [ext([(-7, 430), (7, 430), (7, 443), (-7, 443)], -56, -44, PAV, 'y', .8, red=1.5)]; return L
def reten_inf(): return [ext([(435.5, -49), (441, -49), (443, -60), (440, -74), (443, -84), (449, -90), (446, -93), (438, -87), (435, -76), (437, -61)], -5.5, 5.5, PAV, bis=.8, red=2., seg=3), disco((438.6, -52), 2.2, -8.6, 8.6, ACE, n=14)]
def tapa_inf():   # donde iba el cargador: tapa atornillada con ventana de expulsión
    L = [ext([(430, 20), (424, 25), (344, 25), (338, 20), (338, -22), (430, -22)], -21.4, -16.5, PAV, bis=.9, red=[3, 3, 3, 3, 2, 2], seg=3, huecos=[redondea(caja2(352, 408, -12, 6), 2.5, 3)])]
    for q in ((345, 18), (423, 18), (345, -16), (423, -16)): L += tornillo(q, 3.2, -21.1, -22.6, ACE)
    return L + [ext([(-21, 24), (-21, 27.5), (-13, 31), (-13, 24)], 343, 425, PAV, 's', .6, red=1.2), disco((-22.8, -14.6), 1.7, 352, 408, PAV, 's', 12), ext([(-21, -14), (-24, -13), (-31, -18), (-32, -17), (-24, -11.6), (-21, -12)][::-1], 353, 407, PAV, 's', .3, red=.4)]
def cierre_inf(): return [ext([(351, -13), (351, 7), (409, 7), (409, -13)], -17.9, -16, ACE, bis=.2, red=0), ext([(356, 2), (356, 4.6), (396, 4.6), (396, 2)], -18.6, -17, ACE, bis=.3, red=.5), disco((401, -3), 2.5, -18.6, -17, PAV, n=14, bis=.3)]
# ==================================================== alimentación a cinta
def camino():   # eje de la cinta (x, y): de la caja, por encima de la tapa, a la derecha
    P = np.array([(-84, -62), (-84, -40), (-84, -18), (-84, 4), (-83, 20), (-77, 36), (-64, 48), (-46, 54), (-26, 55), (-6, 55), (12, 53), (26, 45), (33.5, 30), (35, 14), (35.5, -4), (36, -22)], float); q = PchipInterpolator(np.arange(len(P)), P)(np.linspace(0, len(P) - 1, 900)); return q, np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
PASO = 15.6
def eslabon(n=10):   # aro abierto que abraza la vaina y lengüeta que toma al siguiente
    a = np.radians(np.linspace(28, 332, n)); o = np.c_[7.1 * np.cos(a), 7.1 * np.sin(a)]; i = np.c_[6.2 * np.cos(a), 6.2 * np.sin(a)][::-1]; L = [ext(np.r_[o, i], z, z + 9, ACE, 's', 0, red=0, den=.8, filo=40) for z in (11, 31)]
    return L + [ext([(4.6, -3.2), (9.9, -2), (9.9, -1.1), (4.6, -2.3)], 11.5, 39.5, ACE, 's', 0, red=0, den=.8)]
def cinta():
    q, l = camino(); E = eslabon(); O = []; C = []
    for k in range(int((l[-1] - 10) / PASO)):
        s = 16 + k * PASO; p = np.array([np.interp(s, l, q[:, j]) for j in (0, 1)]); t = np.array([np.interp(s + 3, l, q[:, j]) - np.interp(s - 3, l, q[:, j]) for j in (0, 1)]); M = corre(p[0], p[1], 345) @ giro((0, 0, 1), np.degrees(np.arctan2(t[1], t[0]))); O += [e.mueve(M) for e in E]
        if p[0] < -24: C += [c.mueve(M) for c in CART]
    return O, C
def agujeros(P, N): x, y, s = P[:, 0], P[:, 1], P[:, 2]; a = np.arctan2(y - 8, x + 24); d = np.hypot((a - np.round(a / .42) * .42) * 50, s - 385); return -1. * np.clip(3.4 - d, 0, 1)
def entrada_cinta():
    q, l = camino(); g = q[(q[:, 1] > 9) | (q[:, 0] > 0)]; g = g[g[:, 1] > -5][::14]; t = np.gradient(g, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; n = np.c_[-t[:, 1], t[:, 0]]; n *= np.sign((n * (g - [-24, 8])).sum(1))[:, None]; C = [(a, b, 385) for a, b in g + n * 9.9]
    L = [barrido(C, redondea([(-17, -1.5), (17, -1.5), (17, 1.5), (-17, 1.5)], .9, 2), PAV, (0, 0, 1), cortes=(0, 6), fx=agujeros, filo=40)]                                       # la herradura
    for d in (-16.2, 16.2): L.append(barrido([(a, b, 385 + d) for a, b in g + n * 9.], redondea([(-1.1, -2.6), (1.1, -2.6), (1.1, 1.), (-1.1, 1.)], .5, 1), PAV, (0, 0, 1), filo=40, den=.7))
    x, y = C[-1][:2]; L += [ext([(366, -5.5), (366, 11), (404, 11), (404, -5.5)], 17.6, x + 2.4, PAV, bis=.9, red=3, seg=3)] + tornillo((373, 3), 3, x + 2.1, x + 3.6, ACE) + tornillo((397, 3), 3, x + 2.1, x + 3.6, ACE)
    # boca de entrada a la izquierda: guía que baja los cartuchos a la caja de mecanismos
    L += [ext([(-38, 20), (-41, 24), (-41, 43), (-38.5, 43), (-36, 27), (-15.5, 27), (-15.5, 20)], a, b, PAV, 's', .7, red=1) for a, b in ((339, 343), (425.6, 430))] + [ext([(-41.2, 20), (-41.2, 42.5), (-38.6, 42.5), (-38.6, 20)], 340, 429, PAV, 's', .6, red=1)]
    # mira auxiliar, por encima de la cinta
    L += [barrido([(0, 37, 328), (0, 60, 328), (0, 73, 332), (0, 78, 342), (0, 78, 380), (0, 78, 440)], redondea([(-5, -1.8), (5, -1.8), (5, 1.8), (-5, 1.8)], .9, 2), PAV, (1, 0, 0), filo=40), ext([(320, 36), (320, 41), (337, 41), (337, 36)], -8, 8, PAV, bis=.8, red=1), disco((0, 436), 2.2, 79, 86, PAV, 'y', 14), rev([(85, 0), (85.7, 1.7), (87.5, 2.5), (89.3, 1.7), (90, 0)], ACE, (0, 436), 'y', 16, filo=60)]
    L += [ext([(-5, 78), (-5, 92), (-1.3, 92), (-.5, 87.5), (.5, 87.5), (1.3, 92), (5, 92), (5, 78)], 343, 346, PAV, 's', .4, red=[0, 1.5, .3, .3, .3, .3, 1.5, 0])]
    for s in (323.5, 333.5): L += [tornillo((6.2 if s < 330 else -6.2, s), 1.6, 40.7, 41.8, ACE, 'y')[0]]
    return L
CX0, CX1, CY0, CY1, CS0, CS1 = -133., -58., -138., 18., 334., 436.
def caja():   # caja de cinta: chapa, nervios, remaches y charnela
    R = lambda d, r=5: redondea([(CX0 + d, CS0 + d), (CX1 - d, CS0 + d), (CX1 - d, CS1 - d), (CX0 + d, CS1 - d)], r, 3); fila = lambda d, y, r=5: (lambda q: np.c_[q[:, 0], np.full(len(q), y), -q[:, 1]])(R(d, r))
    L = [loft([fila(6, CY0, 3), fila(1.6, CY0 + 1.6, 4.4), fila(0, CY0 + 6), fila(0, CY1 - 7), fila(0, CY1), fila(1.6, CY1, 3.6), fila(1.6, CY1 - 78, 3.6)], CAJ, cortes=(0, 4, 8, 12), filo=40)]
    for y in (-28, -62, -96):   # nervios embutidos en tres caras
        L.append(ext(capsula((CX0 + 15, y), 3.2, (CX1 - 15, y), 3.2, 5), CS1 - .6, CS1 + 1.5, CAJ, 's', 1.1, red=0)); L.append(ext(capsula((CX0 + 15, y), 3.2, (CX1 - 15, y), 3.2, 5), CS0 - 1.5, CS0 + .6, CAJ, 's', 1.1, red=0)); L.append(ext(capsula((CS0 + 16, y), 3.2, (CS1 - 16, y), 3.2, 5), CX0 - 1.5, CX0 + .6, CAJ, 'x', 1.1, red=0))
    for x in (CX0 + 7, CX1 - 7):
        for y in (-11, -45, -79, -113): L += [remache((x, y), 1.9, CS1 - .3, CS1 + 1.1, CAJ, 's', 10), remache((x, y), 1.9, CS0 + .3, CS0 - 1.1, CAJ, 's', 10)]
    L += [disco((CX0 - 1.6, CY1 - .2), 2.3, CS0 + 8 + 22 * k, CS0 + 27 + 22 * k, CAJ, 's', 12, .4) for k in (0, 2)]
    # enganche al cajón de mecanismos
    L += [ext([(350, -19), (350, 12), (420, 12), (420, -19)], CX1 - .5, CX1 + 2.6, PAV, bis=.7, red=3, seg=3), ext([(CX1 + 1, 352), (-37, 352), (-37, 364), (CX1 + 1, 364)], -17, 9, PAV, 'y', .8, red=1), ext([(CX1 + 1, 406), (-37, 406), (-37, 418), (CX1 + 1, 418)], -17, 9, PAV, 'y', .8, red=1)]; return L
def tapa_caja():
    L = [ext([(CX0 - 1, CS0 - 1), (CX0 + 36, CS0 - 1), (CX0 + 36, CS1 + 1), (CX0 - 1, CS1 + 1)], CY1 - .2, CY1 + 2.6, CAJ, 'y', .9, red=3, seg=3), disco((CX0 - 1.6, CY1 - .2), 2.3, CS0 + 30, CS0 + 49, CAJ, 's', 12, .4), disco((CX0 - 1.6, CY1 - .2), 2.3, CS0 + 74, CS0 + 93, CAJ, 's', 12, .4)]
    L += [ext([(CX0 + 4, CS0 + 30), (CX0 + 12, CS0 + 30), (CX0 + 12, CS0 + 49), (CX0 + 4, CS0 + 49)], CY1 + 2, CY1 + 3.6, CAJ, 'y', .5, red=1.5)]; return L
def correa():
    x = CX0 + 19; C = [(x, -22, CS1 + 3.2), (x, -4, CS1 + 3.4), (x, 11, CS1 + 4), (x, 20, CS1 + 2), (x, 27, CS1 - 7), (x, 33, CS1 - 25), (x, 36, 385), (x, 33, CS0 + 25), (x, 27, CS0 + 7), (x, 20, CS0 - 2), (x, 11, CS0 - 4), (x, -4, CS0 - 3.4), (x, -22, CS0 - 3.2)]; q = PchipInterpolator(np.arange(13), C)(np.linspace(0, 12, 49)); L = [barrido(q, redondea([(-12, -1.5), (12, -1.5), (12, 1.5), (-12, 1.5)], .9, 2), CUE, (1, 0, 0), cortes=(0, 6), filo=45, den=1.1)]
    for s, d in ((CS1, 1), (CS0, -1)): L += [ext([(x - 14, -19), (x - 14, -12), (x + 14, -12), (x + 14, -19)], min(s + 3.4 * d, s + 5.8 * d), max(s + 3.4 * d, s + 5.8 * d), PAV, 's', .6, red=1.5)] + [remache((x + k, -15.5), 2.2, s + 5.5 * d, s + 7.2 * d, LAT, 's', 12) for k in (-7, 7)] + [ext([(x + k - 2, -18), (x + k - 2, -13), (x + k + 2, -13), (x + k + 2, -18)], min(s - .5 * d, s + 3.6 * d), max(s - .5 * d, s + 3.6 * d), PAV, 's', .2, red=0, den=.5) for k in (-11.5, 11.5)]
    return L
# ==================================================== trípode de campaña (diseño propio)
PM, SUELO = np.array([0., -46., 535.]), -388.
def cuna():   # lo que sube y baja: abrazadera del manguito y arco de elevación
    a = np.radians(np.linspace(0, -180, 22)); L = [ext(np.r_[[(17.75, 9)], np.c_[17.75 * np.cos(a), 17.75 * np.sin(a)], [(-17.75, 9), (-22.5, 9)], redondea([(-22.5, 9), (-22.5, -8), (-12, -25), (12, -25), (22.5, -8), (22.5, 9)], 9, 5)[1:]], 519, 551, TRI, 's', .9, red=0)]
    for x in (1, -1): L += [ext([(523, 11.5), (523, -7), (528, -12), (542, -12), (547, -7), (547, 11.5)], min(21.6 * x, 25 * x), max(21.6 * x, 25 * x), TRI, bis=.8, red=3, seg=3), disco((535, 1), 3.4, 16.5 * x, 33 * x, ACE, n=16), disco((535, 1), 6.4, 24.6 * x, 28 * x, PAV, n=20), ext(capsula((527, 1), 3, (543, 1), 3, 5), min(29 * x, 34.5 * x), max(29 * x, 34.5 * x), PAV, bis=1.2, red=0)]
    for x in (-14.5, 9.5): L.append(ext([(520, -20), (520, -40), (527, -58), (543, -58), (550, -40), (550, -20)], x, x + 5, TRI, bis=.8, red=[1, 5, 7, 7, 5, 1], seg=3))
    L += [ext([(-14, -20), (14, -20), (14, -33), (-14, -33)], 521, 549, TRI, 's', 1, red=1)]
    an = lambda r, a, b, n: [(PM[2] - r * np.cos(q), PM[1] - r * np.sin(q)) for q in np.radians(np.linspace(a, b, n))]; L.append(ext(np.array([(541, -56), (543, -40), (532, -36)] + an(97, 9, 80, 16)), -19.2, -14.3, TRI, bis=.8, red=0, huecos=[redondea(an(81, 20, 70, 9) + an(28, 66, 24, 4), 2, 2), ]))
    L.append(ext(np.array(an(91.6, 14, 76, 14) + an(86.4, 76, 14, 14)), -19.9, -19, NEG, bis=0, red=0, den=.6)); return L
def cabezal():   # gira sobre la corona: horquilla, freno del arco y manija
    L = [ext([(524, -58), (528, -35.5), (542, -35.5), (546, -58), (556, -140), (514, -140)], -8.8, 8.8, TRI, bis=1.2, red=[3, 9, 9, 3, 2, 2], seg=4), disco((535, -46), 5, -17.5, 17.5, ACE, n=22)] + tornillo((535, -46), 8, 14.2, 19.6, PAV) + [disco((535, -46), 8, -23.6, -19, PAV, n=24)]
    L += [ext([(520, -98), (522, -128), (482, -116), (466, -113), (462, -104), (468, -97), (482, -96)], -11.8, -5.5, TRI, bis=.9, red=[2, 2, 5, 5, 5, 5, 5], seg=3)]; k = (473.5, -106.3)
    est = np.array([(k[0] + r * np.cos(a), k[1] + r * np.sin(a)) for i in range(5) for r, d in ((15, -.2), (15, .2), (10.5, .36), (10.5, .64)) for a in [(i + d) * 2 * np.pi / 5]]); L += [disco(k, 5, -30, -5, ACE, n=18), disco(k, 9.5, -25, -19.6, PAV, n=24), ext(redondea(est, 2.2, 3), -37, -28, PAV, bis=1.6, red=0), disco(k, 4, -38.6, -36.5, ACE, n=16)]
    L += [rev([(-153, 0), (-153, 40), (-152, 41), (-143, 41), (-141.5, 39.5), (-138, 20), (-137, 0)], TRI, (0, 535), 'y', 48, filo=40)]
    L += [barrido([(30, -147, 552), (52, -147, 565), (66, -143, 573)], circulo((0, 0), 3, 10), PAV, (0, 1, 0), esc=[1, .9, .9]), rev([(-148, 0), (-147, 4), (-143, 5.6), (-139, 4), (-138, 0)], PAV, (68, 574), 'y', 18, filo=60)]; return L
def limbo(P, N): a = np.degrees(np.arctan2(P[:, 0], P[:, 2] - 535)); d = np.abs(a / 5 - np.round(a / 5)) * 5 * .83; lar = np.where(np.round(a / 5) % 2 == 0, -157, -159.); return np.where((P[:, 1] > lar - 3.4) & (np.hypot(P[:, 0], P[:, 2] - 535) > 45.6), np.clip(1.1 - d / .42, 0, 1), 0)
PATAS = dict(del_=(0., 300.), izq=(-143., 400.), der=(143., 400.))
def corona():
    L = [rev([(-206, 0), (-206, 14), (-200, 22), (-184, 27), (-172, 30), (-166, 46), (-165, 47), (-154, 47), (-153, 46), (-153, 0)], TRI, (0, 535), 'y', 60, filo=40, fx=limbo, den=1.2), disco((0, 535), 9, -216, -205, PAV, 'y', 6, 1)]
    for az, _ in PATAS.values():
        R = giro((0, 1, 0), -az); M = corre(0, 0, 535) @ R
        for x in (-15.5, 10.5): L.append(ext([(20, -170), (20, -200), (48, -200), (56, -190), (56, -178), (48, -170)], x, x + 5, TRI, bis=.9, red=[1, 1, 6, 5, 5, 6], seg=3).mueve(M))
    return L
def pata_tripode(az, rad):
    pv = np.array([0, -185., 44.]); pie = np.array([0, SUELO + 10, rad]); v = pie - pv; L = np.linalg.norm(v); g = np.degrees(np.arctan2(v[2], -v[1])); e = 'y'
    T = [rev([(-.56 * L, 0), (-.56 * L, 14.2), (-.56 * L + 1.5, 15.2), (-.56 * L + 20, 15.2), (-.56 * L + 21.5, 13.2), (-26, 13.2), (-24, 14.4), (-10, 14.4), (-8, 12), (-8, 0)], TRI, (0, 0), e, 28), ext([(-11, -7), (11, -7), (11, 9), (-11, 9)][::-1], -14, 0, TRI, 'y', 1, red=2), ext([(-9, -16), (9, -16), (9, 5), (4, 9), (-4, 9), (-9, 5)], -9.8, 9.8, TRI, bis=1, red=[1, 1, 3, 4, 4, 3], seg=3), rev([(-L + 8, 0), (-L + 8, 9), (-L + 10, 10.2), (-.5 * L, 10.2), (-.5 * L, 0)], PAV, (0, 0), e, 22)] + [disco((0, 0), 4.5, -19, 19, ACE, n=20)] + [disco((0, 0), 8, 15.4 * x, 20.5 * x, PAV, 'x', 6, .7) for x in (1, -1)]
    b = -.56 * L + 11; T += [disco((0, b), 3, 13, 27, ACE, 's', 14), ext([(-3, b - 9), (3, b - 9), (4, b), (3, b + 9), (-3, b + 9), (-4, b)], 24, 30, PAV, 's', 1, red=1.5), rev([(-L - 7, 0), (-L - 4.5, 5), (-L, 7.4), (-L + 4.5, 7.4), (-L + 9, 5), (-L + 10, 0)], PAV, (0, 0), e, 20, filo=60)]
    Z = [rev([(-10, 0), (-10, 30), (-9, 33), (-5, 34.5), (-3.8, 34), (-5.5, 30), (-5, 18), (-1, 11), (6, 9.4), (7, 8.4), (7, 0)], TRI, (0, 0), e, 36, filo=40), rev([(-32, 0), (-29, 1.6), (-10, 5.5), (-8, 0)], PAV, (0, 0), e, 14)]
    G = corre(0, 0, 535) @ giro((0, 1, 0), -az); M = G @ corre(pv[0], pv[1], pv[2]) @ giro((1, 0, 0), g); N_ = G @ corre(*pie); P = lambda Q, p: (Q @ [p[0], p[1], -p[2], 1])[:3] * [1, 1, -1]; return P(G, pv), P(G, pie), [t.mueve(M) for t in T], [t.mueve(N_) for t in Z]
# ==================================================== variantes
PU = (0., -58., 232.)   # muñeca de la culata: el origen del arma
def arma(feed, horq=True):
    N = {'raiz': (None, PU, FIJO + FEED[feed])}
    if horq:
        for n, l in (('izq', -1), ('der', 1)): pv, pie, tu, ti, za = HORQ[l]; N['bipode_' + n] = ('raiz', pv, tu); N['tubo_' + n] = ('bipode_' + n, pv, ti); N['zapata_' + n] = ('tubo_' + n, pie, za)
    N['palanca'] = ('raiz', (0, -31, 317), PAL); N['gatillo'] = ('raiz', (0, -56, 307), GAT); N['seguro'] = ('raiz', (-15.6, -54, 334), SEG); N['alza'] = ('raiz', (0, 29, 553), ALZ); N['cantonera'] = ('raiz', (0, -11.5, 6), CAN)
    mon = (0, PM[1], PM[2]); V = dict(punto_boca=(0, 0, 1143), punto_mano_der=PU, punto_mano_izq=(0, -16, 640), punto_mira=(0, 43, 250), punto_vaina=(0, -70, 400), punto_montaje=mon)
    if feed in CARG: c, b = CARG[feed]; N['cargador'] = ('raiz', (0, -50, 384) if feed == 'inferior' else (-27.3, 2, 384), c); N['cartuchos'] = ('cargador', N['cargador'][1], b)
    if feed in ('largo', 'corto'): N['reten'] = ('raiz', (-26, 12, 333), RET); N['cierre'] = ('raiz', (-31.5, -5, 384), BAR)
    if feed == 'inferior': N['reten'] = ('raiz', (0, -52, 438.6), RETI); N['cierre'] = ('raiz', (-17, -3, 380), CIE); V['punto_vaina'] = (-26, -3, 380)
    if feed == 'cinta': N['caja'] = ('raiz', (-40, 9, 385), CAJA); N['tapa'] = ('caja', (CX0 - 1.6, CY1 - .2, 385), TAPC); N['correa'] = ('caja', (CX0 + 19, 10, 385), COR); N['cinta'] = ('raiz', (-24, 30, 385), CIN[0]); N['cartuchos'] = ('cinta', (-24, 30, 385), CIN[1]); V['punto_mira'] = (0, 87.5, 300)
    for v, p in V.items(): N[v] = ('raiz', p, [])
    return N
def tripode(): 
    N = {'tripode': (None, (0, SUELO, 535), COR_), 'giro': ('tripode', (0, -153, 535), CAB), 'elevacion': ('giro', tuple(PM), CUN), 'punto_montaje': ('elevacion', tuple(PM), [])}
    for k, (pv, pie, t, z) in PAT.items(): N['pata_' + k] = ('tripode', pv, t); N['zapata_t_' + k] = ('pata_' + k, pie, z)
    return N
def arma_todo():
    global FIJO, FEED, HORQ, PAL, GAT, SEG, ALZ, CAN, RET, BAR, RETI, CIE, CARG, CAJA, TAPC, COR, CIN, CUN, CAB, COR_, PAT
    FIJO = [canon()] + tubo() + manguito() + reforzador() + guion() + yugo() + cajon() + perilla() + guardamonte() + culata() + alza_base()
    HORQ = {-1: pata_horquilla(-1)}; e = espeja(-1); f = lambda p: p * [-1, 1, 1]; a = HORQ[-1]; HORQ[1] = (f(a[0]), f(a[1]), *[[t.mueve(e) for t in l] for l in a[2:]])
    PAL, GAT, SEG, ALZ, CAN, RET, BAR = palanca(), gatillo(), seguro(), alza(), cantonera(), reten(), barra(); BRO, ABA, INF, RETI, CIE, ENT = brocal_izq(), abajo(), abajo_inf() + tapa_inf(), reten_inf(), cierre_inf(), entrada_cinta()
    FEED = dict(largo=ABA + BRO, corto=ABA + BRO, inferior=INF, cinta=ABA + BRO + ENT); CL, CC = Cargador(262., 70, 'largo'), Cargador(350., 37, 'corto'); bl, bc = CL.balas(), CC.balas()
    d = corre(27.3, 0) @ espeja(1, -1, 1, -23.)   # el corto, boca arriba, entra por abajo
    CARG = dict(largo=(CL.cuerpo, bl), corto=(CC.cuerpo, bc), inferior=([t.mueve(d) for t in CC.cuerpo], [t.mueve(d) for t in bc])); CAJA, TAPC, COR, CIN = caja(), tapa_caja(), correa(), cinta()
    CUN, CAB, COR_ = cuna(), cabezal(), corona(); PAT = {k.strip('_'): pata_tripode(*v) for k, v in PATAS.items() if k != 'izq'}; a = PAT['der']; PAT['izq'] = (f(a[0]), f(a[1]), [t.mueve(e) for t in a[2]], [t.mueve(e) for t in a[3]]); a = np.array(PAT['der'][1]) - PAT['del'][1]; PAT['del'] = (*PAT['del'][:3], [t.mueve(corre(*-a)) for t in PAT['der'][3]])
    AR = {k: arma(k) for k in ('largo', 'corto', 'inferior', 'cinta')}; TR = tripode(); TA = dict(TR); SO = arma('largo', False); SO['raiz'] = ('punto_montaje', PU, SO['raiz'][2]); SO.pop('punto_montaje'); TA.update(SO)
    ESC_ = [('madsen_arg_1926', AR['largo']), ('madsen_arg_superior_corto', AR['corto']), ('madsen_arg_inferior', AR['inferior']), ('madsen_arg_cinta', AR['cinta']), ('madsen_arg_tripode', TA), ('tripode', TR)]
    return ESC_
if __name__ == '__main__': entrega(S, arma_todo(), 2 if '--boceto' in sys.argv else 1)
