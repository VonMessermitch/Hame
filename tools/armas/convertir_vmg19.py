# -*- coding: utf-8 -*-
"""
Fusil ametrallador de Veyrn V-MG 19 «Karsk» (9 x 56 mm R Veyrn, cargador de 26): conversión del GLB fuente
«Low-Poly BAR 1918» de TastyTony (CC-BY 4.0, ver docs/CREDITOS_MODELOS.md) a un GLB de juego.

Uso (desde la raíz del repo):   python3 tools/armas/convertir_vmg19.py
Entrada : assets/models/weapons/fuente/veyrn_ametralladora_fuente.glb
          (skin: BODY_00, BOLT_01, BOLTARM_02, MAG_03, BULLET_04, BULLETS_05, CHARGINGHANDLE_06, CH RETENTION PIN_07, SELECTOR_08)
Salida  : assets/models/weapons/veyrn_vmg19.glb   y   src/armas/vmg19_b64.js

 - Escala: el modelo mide 149,665 unidades de la culata a la boca; se escala a 1214 mm (BAR real): 8,11 mm por unidad.
 - Ejes del juego (cañón -Z, arriba +Y, derecha +X); origen en el cuello de la culata / empuñadura.
 - El cargador del fuente es de 20; se alarga un 30 % hacia abajo (la parte que sobresale del pozo) y se le da una curva
   suave hacia adelante, para que entren 26 cartuchos con pestaña de 9 x 56 R. Los cartuchos visibles (bullet_04 / bullets_05)
   quedan en la boca del cargador.
 - Nodos en español: cuerpo · cerrojo (BOLT_01) · brazo_cerrojo (BOLTARM_02) · cargador (MAG_03 + sus cartuchos) ·
   manija (CHARGINGHANDLE_06, a la izquierda) · pasador (CH RETENTION PIN_07) · selector (SELECTOR_08).
 - Texturas procedurales PBR (nogal, acero pavonado con desgaste, latón/cobre de los cartuchos).
"""
import os, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import armas_lib as L

RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
ESCALA = 1.214 / 149.665

CLASE_MAT = {0: 'nogal', 1: 'acero', 2: 'acero', 3: 'bala', 4: 'acero_claro', 5: 'laton', 6: 'acero_claro', 7: 'acero_claro', 8: 'acero_claro',
             9: 'acero', 10: 'acero', 11: 'acero', 12: 'acero', 13: 'acero_claro', 14: 'acero', 15: 'acero'}


def clase(mat, hueso, grupo):
    return CLASE_MAT[mat]


Y_POZO = -2.0          # el cargador entra en el cajón hasta acá; lo de abajo se alarga
ALARGUE = 1.30         # 20 -> 26 cartuchos
CURVA = 0.006          # curvatura hacia adelante (unidades fuente): dx = CURVA * s^2, s = profundidad bajo el pozo


def alargar_cargador(piezas, nombres):
    k = nombres.index('MAG_03')
    n = 0
    for p in piezas:
        s = (p['jn'] == k) & (p['pos'][:, 1] < Y_POZO)
        if not s.any():
            continue
        prof = Y_POZO - p['pos'][s, 1]
        p['pos'][s, 1] = Y_POZO - prof * ALARGUE
        p['pos'][s, 0] += CURVA * (prof * ALARGUE) ** 2
        n += int(s.sum())
    print('cargador alargado: %d vértices (x%.2f) con curva' % (n, ALARGUE))


CFG = dict(
    script='convertir_vmg19.py', nombre='vmg19', var_b64='VMG19_B64',
    fuente=os.path.join(RAIZ, 'assets/models/weapons/fuente/veyrn_ametralladora_fuente.glb'),
    salida=os.path.join(RAIZ, 'assets/models/weapons/veyrn_vmg19.glb'),
    salida_b64=os.path.join(RAIZ, 'src/armas/vmg19_b64.js'),
    escala=ESCALA, origen_src=(-46.0, -1.5, 0.0), modificar=alargar_cargador,
    huesos={'BODY_00': 'cuerpo', '_rootJoint': 'cuerpo', 'BOLT_01': 'cerrojo', 'BOLTARM_02': 'brazo_cerrojo', 'MAG_03': 'cargador',
            'BULLET_04': 'cartuchos_a', 'BULLETS_05': 'cartuchos_b', 'CHARGINGHANDLE_06': 'manija', 'CH RETENTION PIN_07': 'pasador',
            'SELECTOR_08': 'selector'},
    grupos={
        'cuerpo': dict(pivote=(-46.0, -1.5, 0.0)),
        'cerrojo': dict(pivote=(-9.6, 8.0, 0.0), padre='cuerpo',
                        mov={'tipo': 'desliza', 'eje': [0, 0, 1], 'recorrido': 0.097, 'nota': 'cerrojo atrás = +Z; ciclo a la cadencia (lento ~400, rápido ~600 tiros/min)'}),
        'brazo_cerrojo': dict(pivote=(-16.0, 8.0, 0.0), padre='cuerpo',
                              mov={'tipo': 'desliza', 'eje': [0, 0, 1], 'recorrido': 0.097, 'nota': 'va con el cerrojo'}),
        'cargador': dict(pivote=(-13.7, 2.0, 0.0), padre='cuerpo',
                         mov={'tipo': 'compuesto', 'nota': 'sale hacia abajo y se inclina al recargar; 26 cartuchos'}),
        'cartuchos_a': dict(pivote=(-13.0, 4.5, 0.0), padre='cargador'),
        'cartuchos_b': dict(pivote=(-13.0, 2.5, 0.0), padre='cargador'),
        'manija': dict(pivote=(-28.0, 3.0, -3.2), padre='cuerpo',
                       mov={'tipo': 'desliza', 'eje': [0, 0, 1], 'recorrido': 0.09, 'nota': 'manija de carga (izquierda): hacia atrás = +Z'}),
        'pasador': dict(pivote=(-20.7, 3.0, -2.2), padre='cuerpo'),
        'selector': dict(pivote=(-31.5, -1.2, -0.5), padre='cuerpo',
                         mov={'tipo': 'gira', 'eje': [1, 0, 0], 'rango': [0.0, 1.3], 'nota': 'rad; 0 tiro a tiro, 0,65 automático lento, 1,3 automático rápido'}),
    },
    clase=clase,
    puntos={
        'boca': (74.9, 7.4, 0.0), 'mira_delantera': (68.0, 12.8, 0.0), 'mira_trasera': (-33.0, 13.6, 0.0),
        'expulsion': (-10.0, 8.5, 2.2), 'recamara': (-4.0, 7.5, 0.0), 'cargador_asiento': (-14.0, 1.0, 0.0),
        'gatillo_punta': (-29.0, -3.5, 0.0), 'agarre_palma': (-46.0, -1.5, 2.0), 'agarre_guardamanos': (28.0, -1.5, 0.0),
        'agarre_cargador': (-13.0, -10.0, 0.0), 'bipode_pivote': (52.0, 4.0, 0.0), 'mejilla': (-62.0, 6.0, 0.0), 'punta_culata': (-74.7, 2.0, 0.0),
        'manija_carga': (-28.0, 3.0, -4.6), 'pasador_punta': (-20.7, 3.0, -2.5),
    },
    puntos_padre={'manija_carga': 'manija'},
    extras_raiz={
        'arma': 'Veyrn V-MG 19 «Karsk»', 'calibre': '9 x 56 mm R Veyrn', 'escala_m_por_unidad_fuente': ESCALA, 'largo_m': 1.214, 'cargador': 26,
        'ejes': 'cañón hacia -Z, arriba +Y, derecha del tirador +X; origen en el cuello de la culata',
        'licencia': 'Modelo base Low-Poly BAR 1918 por TastyTony, CC-BY 4.0, https://sketchfab.com/3d-models/low-poly-bar-1918-e63c69174f15414ba14aeed9f3219191'},
    copyright='Basado en «Low-Poly BAR 1918» de TastyTony (CC-BY 4.0)',
    asset_extras={'author': 'TastyTony', 'license': 'CC-BY-4.0', 'source': 'https://sketchfab.com/3d-models/low-poly-bar-1918-e63c69174f15414ba14aeed9f3219191'},
)

if __name__ == '__main__':
    L.convertir(CFG)
