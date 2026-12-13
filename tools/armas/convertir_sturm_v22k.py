# -*- coding: utf-8 -*-
"""
Subfusil de Veyrn Sturm V22K «Varnholt» (9,9 x 26 mm): conversión del GLB fuente
«Low-Poly Danuvia 43M» de TastyTony (CC-BY 4.0, ver docs/CREDITOS_MODELOS.md) a un GLB de juego.

Uso (desde la raíz del repo):   python3 tools/armas/convertir_sturm_v22k.py
Entrada : assets/models/weapons/fuente/veyrn_sturm_v22k_subfusil_fuente.glb  (skin con 9 huesos)
Salida  : assets/models/weapons/veyrn_sturm_v22k.glb   y   src/armas/sturm_v22k_b64.js (para el visor sin servidor)

Qué hace (el trabajo común está en armas_lib.py)
 - Hornea la pose de reposo del skin, pasa a ejes del juego (cañón -Z, arriba +Y, derecha +X) y a metros reales:
   953 mm con la culata desplegada (el modelo mide 3,4566 unidades de punta de cañón a placa de culata).
 - Origen en la empuñadura (centro de la cacha de pistola).
 - Huesos del fuente -> nodos en español:  body_00 cuerpo · bolt_01 cerrojo · mag_02 cargador (con sus cartuchos
   bullet_03 / bullets_04) · magrelease_05 reten · stockfold_06 culata · stoclkbutt_07 culata_apoyo · safety_08 seguro.
 - Texturas procedurales PBR (acero pavonado con rayado y picado, nogal con veta, cuero para la placa de culata,
   latón para los cartuchos) y desgaste de aristas por vértice.
"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import armas_lib as L

RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
LARGO_UNIDADES = 3.4566                    # de la placa de culata a la boca, en unidades del fuente (medido)
ESCALA = 0.953 / LARGO_UNIDADES            # Danuvia 43M real: 953 mm con culata desplegada

CLASE_MAT = {0: 'nogal', 1: 'acero', 2: 'acero', 3: 'acero', 4: 'acero', 5: 'acero', 6: 'acero', 7: 'acero',
             8: 'acero_claro', 9: 'acero_claro', 10: 'bala', 11: 'laton', 12: 'laton'}


def clase(mat, hueso, grupo):
    if grupo == 'culata_apoyo':
        return 'cuero'
    if grupo in ('cerrojo', 'reten', 'seguro') and mat not in (0,):
        return 'acero_claro'
    return CLASE_MAT[mat]


CFG = dict(
    script='convertir_sturm_v22k.py', nombre='sturm_v22k', var_b64='STURM_V22K_B64',
    fuente=os.path.join(RAIZ, 'assets/models/weapons/fuente/veyrn_sturm_v22k_subfusil_fuente.glb'),
    salida=os.path.join(RAIZ, 'assets/models/weapons/veyrn_sturm_v22k.glb'),
    salida_b64=os.path.join(RAIZ, 'src/armas/sturm_v22k_b64.js'),
    escala=ESCALA, origen_src=(-0.74, 0.0, 0.0),
    huesos={'body_00': 'cuerpo', 'bolt_01': 'cerrojo', 'mag_02': 'cargador', 'bullet_03': 'cartuchos_a', 'bullets_04': 'cartuchos_b',
            'magrelease_05': 'reten', 'stockfold_06': 'culata', 'stoclkbutt_07': 'culata_apoyo', 'safety_08': 'seguro',
            '_rootJoint': 'cuerpo'},
    grupos={
        'cuerpo': dict(pivote=(-0.74, 0.0, 0.0)),
        'cerrojo': dict(pivote=(-0.233, 0.41, 0.0), padre='cuerpo',
                        mov={'tipo': 'desliza', 'eje': [0, 0, 1], 'recorrido': 0.083, 'nota': 'cerrojo atrás = +Z (hacia el tirador); cadencia automática con cerrojo abierto'}),
        'cargador': dict(pivote=(0.33, 0.33, 0.0), padre='cuerpo',
                         mov={'tipo': 'gira', 'eje': [0, 0, 1], 'rango': [0.0, 1.45], 'nota': 'rad; el cargador se pliega hacia adelante bajo el guardamanos'}),
        'cartuchos_a': dict(pivote=(0.056, 0.368, -0.015), padre='cargador'),
        'cartuchos_b': dict(pivote=(0.063, 0.342, 0.002), padre='cargador'),
        'reten': dict(pivote=(0.203, 0.255, 0.0), padre='cuerpo',
                      mov={'tipo': 'gira', 'eje': [0, 0, 1], 'rango': [0.0, 0.5], 'nota': 'rad; retén del cargador'}),
        'culata': dict(pivote=(-0.92, 0.252, 0.0), padre='cuerpo',
                       mov={'tipo': 'gira', 'eje': [0, 1, 0], 'rango': [0.0, 3.1416], 'nota': 'rad; plegada hacia adelante por el costado (el runtime separa la bisagra ~4 cm para librar el cajón)'}),
        'culata_apoyo': dict(pivote=(-1.685, 0.112, 0.0), padre='culata'),
        'seguro': dict(pivote=(-0.627, 0.408, 0.0), padre='cuerpo',
                       mov={'tipo': 'gira', 'eje': [0, 0, 1], 'rango': [0.0, 0.7], 'nota': 'rad; palanca del seguro, lado izquierdo'}),
    },
    clase=clase,
    puntos={
        'boca': (1.733, 0.361, 0.0), 'mira_delantera': (1.65, 0.468, 0.0), 'mira_trasera': (0.15, 0.443, 0.0),
        'expulsion': (-0.05, 0.40, 0.10), 'recamara': (0.0, 0.36, 0.0),
        'cargador_asiento': (0.21, 0.335, 0.0),            # arriba del cargador (donde empieza)
        'gatillo_punta': (-0.53, 0.165, 0.0),              # punta del índice
        'agarre_palma': (-0.74, 0.0, 0.10), 'agarre_pulgar': (-0.70, 0.19, 0.11),
        'agarre_guardamanos': (0.78, 0.25, 0.0),           # bajo el guardamanos: mano izquierda
        'agarre_cargador': (0.2, -0.1, 0.0),               # mano izquierda en el cargador
        'manija_cerrojo': (0.05, 0.37, 0.17),              # manija de armado (lado derecho, sigue al cerrojo)
        'mejilla': (-1.4, 0.25, 0.0),
    },
    puntos_padre={'manija_cerrojo': 'cerrojo', 'cargador_asiento': 'cuerpo'},
    extras_raiz={
        'arma': 'Veyrn Sturm V22K «Varnholt»', 'calibre': '9,9 x 26 mm Veyrn', 'escala_m_por_unidad_fuente': ESCALA,
        'largo_m': 0.953, 'largo_plegada_m': 0.75, 'cargador': 40,
        'ejes': 'cañón hacia -Z, arriba +Y, derecha del tirador +X; origen en el centro de la cacha de pistola',
        'licencia': 'Modelo base Low-Poly Danuvia 43M por TastyTony, CC-BY 4.0, https://sketchfab.com/3d-models/low-poly-danuvia-43m-4e8cf61ec46b42d89911340cab8a0dc4'},
    copyright='Basado en «Low-Poly Danuvia 43M» de TastyTony (CC-BY 4.0)',
    asset_extras={'author': 'TastyTony', 'license': 'CC-BY-4.0', 'source': 'https://sketchfab.com/3d-models/low-poly-danuvia-43m-4e8cf61ec46b42d89911340cab8a0dc4'},
)

if __name__ == '__main__':
    L.convertir(CFG)
