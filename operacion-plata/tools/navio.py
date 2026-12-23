#!/usr/bin/env python3
"""Piezas de barco y Mauser 1912 desde modelos gratuitos de Sketchfab (CC-BY / CC0; autores en docs/CREDITOS_MODELOS.md) -> assets/navio/.
   Uso: python3 -I tools/navio.py DIR   con DIR/<clave>/<clave>.glb (los uid están en DESCARGA)."""
import os, sys, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ)
from leer_glb import glb
from horno import Horno, muestras, reduce
DESCARGA = {'bote': '42bb8fc24d1b4f00851ebc464c876c30', 'manguera': '2cdb1e9161a3415d983c5390b9e20a3f', 'puerta': 'e231fc8580b24c72aa215dcaecc5aa5f', 'hamaca': 'c4d681ef6de14cc698a1bd17da70775d', 'telegrafo_maq': 'a03658a910d24c5881f2bcdce6efbe35', 'salvavidas': 'be4cf3c8b3cd4a929937e6998c753007', 'manipulador': '7aafba51dc5744a1807edf6c1d7152f8', 'kar98k': 'd0ffca9b52864541ae5adbafb8d14064', 'soga': 'f61c5106eaaa45188e2cb805ed998f21', 'valija': 'a798eb12c00b4acbb91e65e6ee350c2d', 'mercante': 'c45b1fa4090a44bca0318091f7fb4476'}
D = sys.argv[1]; X, Y, Z = np.eye(3)
# nombre: (archivo, qué mallas, ejes nuevos [x,y,z] en ejes viejos, medida en metros y eje que la da, triángulos, textura por metro, tono, tinte por material)
G = {'n_bote': ('bote', [0], (Z, Y, -X), (7.4, 2), 860, .55, (.86, .84, .8), {}), 'n_bote_lona': ('bote', [1, 2], (Z, Y, -X), (7.4, 2), 988, .5, (.8, .8, .76), {}),
     'n_manga': ('manguera', None, (-Z, Y, X), (1.75, 1), 460, .9, (.9, .9, .86), {}), 'n_puerta': ('puerta', None, (X, Y, Z), (1.9, 1), 640, .8, (1, 1, 1), {'Material.001': (112, 120, 122), 'Dogs': (92, 74, 48)}),
     'n_hamaca': ('hamaca', None, (-Z, Y, X), (2.25, 2), 230, .9, (.95, .9, .78), {}), 'n_telegrafo': ('telegrafo_maq', [0, 1, 2, 4, 5, 6], (Z, Y, -X), (1.22, 1), 1100, 1.5, (.82, .8, .74), {'brass': (150, 116, 52), 'Default': (142, 108, 48), 'glass': (214, 208, 188), 'speedometr': (222, 214, 192), 'steel': (150, 150, 146), 'arrow': (150, 30, 24)}),
     'n_salvavidas': ('salvavidas', [1], (X, Z, -Y), (.74, 1), 240, 1.3, (.95, .92, .86), {}), 'n_manipulador': ('manipulador', None, (X, Y, Z), (.17, 0), 380, 5, (1, .96, .88), {}), 'n_soga': ('soga', None, (X, Y, Z), (.62, 0), 420, 1, (.86, .8, .7), {}),
     'n_valija': ('valija', None, (Z, Y, -X), (.66, 0), 2000, 1.2, (1, .95, .88), {}), 'n_mercante': ('mercante', None, (X, Y, Z), (112, 2), 4200, .042, (.72, .73, .72), {}),
     'mauser3': ('kar98k', None, (Z, Y, -X), (1.24, 2), 900, 1.6, (1, 1, 1), {'Material': (104, 66, 38), 'Material.001': (52, 53, 56), 'Material.002': (66, 68, 71)})}
PARTES = {'n_telegrafo': {0: 60, 1: 1100, 2: 60, 3: 260, 4: 12, 5: 700}}
H = Horno(os.path.join(os.path.dirname(AQ), 'assets', 'navio'), 67)
for k, (f, sel, ej, (med, e), tri, dens, luz, tin) in G.items():
    O, _ = glb('%s/%s/%s.glb' % (D, f, f)); O = [o for i, o in enumerate(O) if sel is None or i in sel]; R = np.array(ej); assert np.linalg.det(R) > 0, k
    T = np.concatenate([(o[1] @ R.T)[o[3]] for o in O]); lo, hi = T.reshape(-1, 3).min(0), T.reshape(-1, 3).max(0); s = med / (hi - lo)[e]
    base = np.array([(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2])
    if k == 'n_mercante': base[1] = lo[1] + (hi - lo)[1] * .245          # línea de flotación
    if k == 'n_hamaca': base[1] = hi[1]                                  # cuelga de los extremos
    if k in ('n_salvavidas',): base = (lo + hi) / 2
    if k == 'mauser3': base = np.array([(lo[0] + hi[0]) / 2, -.06, .84]) # la palma, detrás del guardamonte
    T = (T - base) * s; UV = np.concatenate([o[2][o[3]] for o in O]); mi = np.concatenate([np.full(len(o[3]), i) for i, o in enumerate(O)])
    def col(t, b):
        u = np.einsum('ij,ijk->ik', b, UV[t]); C = np.zeros((len(t), 3))
        for i, o in enumerate(O):
            m = mi[t] == i; n, c, im, _ = o[4]
            if n in tin: C[m] = tin[n]
            elif im is None: C[m] = c
            else: h, w = im.shape[:2]; C[m] = im[np.minimum((u[m, 1] % 1 * h).astype(int), h - 1), np.minimum((u[m, 0] % 1 * w).astype(int), w - 1), :3] * c / 255
        return np.clip(C * luz, 0, 255)
    sp, sn, c = muestras(T, col, 220000)
    if k in PARTES:   # piezas chicas sueltas: cada malla con su propio cupo, así no se las come la reducción
        V, F, v0 = [], [], 0
        for i, q in PARTES[k].items(): a, b = reduce(T[mi == i], q, med * 1e-5); V.append(a); F.append(b + v0); v0 += len(a)
        V, F = np.concatenate(V), np.concatenate(F)
    else: V, F = reduce(T, tri, med * 1e-5)
    H.pon(k, V, F, sp, sn, c, dens); print(k, len(T), '->', len(F), 'desde', V.min(0).round(2), 'hasta', V.max(0).round(2))
H.hornea(); H.guarda()
