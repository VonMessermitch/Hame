# -*- coding: utf-8 -*-
"""
Tanda 12: la pistola Nambu Type 14 que ya usa la primera persona del nivel 17 (assets/models/gai/type_14_nambu_pistol.glb,
vGAI/src/nambu_vgai.js) pasada al formato de las armas en tercera persona (como la C96: metros, -Z boca, +Y arriba,
+X derecha del tirador, origen en la parte baja de la empuñadura, ~8,5 cm bajo el ánima). Largo real 0,229 m.
Fuente en ejes del archivo: +X boca, +Y arriba, Z espesor. Sin simplificar (2,7 k vértices).

Uso (desde la raíz del repo):  python3 tools/armas/convertir_t12.py
Salida: assets/models/weapons/type14_nambu.glb (texturas a 512) y assets/models/weapons/3p/type14_nambu_3p.glb (256).
"""
import os, sys, shutil
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQUI)
import convertir_t11 as C

SRC = os.path.join(C.RAIZ, 'assets/models/gai/type_14_nambu_pistol.glb')


def m_nambu(j, ms):
    P = np.concatenate([m['pos'] for m in ms])
    R = C.base(np.array([0., 0., 1.]), np.array([0., 1., 0.]), np.array([-1., 0., 0.]))   # filas: X, Y, Z de salida en la fuente
    lo, hi = P[:, 0].min(), P[:, 0].max(); esc = .229 / (hi - lo)
    # ánima: centro del cañón en la punta (+X)
    sb = P[:, 0] > hi - (hi - lo) * .03; bore = P[sb, 1].mean()
    yo = bore - .085 / esc                                    # parte baja de la empuñadura, como la C96
    s = np.abs(P[:, 1] - yo) < .25; s &= P[:, 0] < 0          # corte de la empuñadura (detrás del guardamonte)
    xo = (P[s, 0].min() + P[s, 0].max()) / 2 if s.any() else -.65
    o = np.array([xo, yo, (P[:, 2].min() + P[:, 2].max()) / 2])
    Q = ((P - o) @ R.T) * esc
    zb = float(Q[:, 2].min())
    refs = {'boca': [0, round(float(Q[Q[:, 2] < zb + .004, 1].mean()), 4), round(zb, 4)], 'agarre_palma': [0, 0, 0],
            'atras': round(float(Q[:, 2].max()), 4), 'abajo': round(float(Q[:, 1].min()), 4), 'arriba': round(float(Q[:, 1].max()), 4)}
    return R, o, esc, refs, None


if __name__ == '__main__':
    shutil.copyfile(SRC, C.FU + 'type14_nambu_fuente.glb')
    C.convertir('type14_nambu', 'type14_nambu_fuente.glb', m_nambu,
                'Pistola Type 14 Nambu del repositorio (assets/models/gai, ver docs/CREDITOS_MODELOS.md), reorientada y a escala', 1.0, .001)
