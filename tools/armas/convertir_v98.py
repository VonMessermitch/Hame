# -*- coding: utf-8 -*-
"""
Fusil Veyrn V98 (9 x 56 mm R Veyrn): conversión del GLB fuente «Low-Poly Lebel M1886» de TastyTony (CC-BY 4.0,
ver docs/CREDITOS_MODELOS.md) a un GLB de juego.

Uso (desde la raíz del repo):   python3 tools/armas/convertir_v98.py
Entrada : assets/models/weapons/fuente/veyrn_v98_fusil_fuente.glb  (skin: body_00, bullet1_01, bullet2_02, carrier_03,
          boltcontrol_04, cockingpiece_05, bolthead_06; los huesos de cartuchos y la manija no tienen vértices propios)
Salida  : assets/models/weapons/veyrn_v98.glb   y   src/armas/v98_b64.js

 - Escala: el modelo mide 961,1 unidades de la culata a la boca; se escala a 1307 mm (Lebel real). Eso da 1,36 mm/unidad.
 - Ejes del juego (cañón -Z, arriba +Y, derecha +X), origen en el cuello de la culata (donde va la palma derecha).
 - Nodos en español: cuerpo (body_00) · cerrojo (bolthead_06: cabeza + manija de la derecha) · percutor (cockingpiece_05) ·
   elevador (carrier_03). Los dos cartuchos y la bayoneta son procedurales (los crea el módulo JS).
 - Texturas procedurales PBR: nogal con veta, acero pavonado con desgaste y acero claro (cerrojo, abrazaderas).
"""
import os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
import armas_lib as L

RAIZ = os.path.abspath(os.path.join(AQUI, '..', '..'))
LARGO_UNIDADES = 961.115
ESCALA = 1.307 / LARGO_UNIDADES

CLASE_MAT = {0: 'acero_claro', 1: 'acero', 2: 'acero', 3: 'acero_claro', 4: 'acero', 5: 'acero', 6: 'nogal'}


def clase(mat, hueso, grupo):
    if grupo in ('cerrojo', 'percutor', 'elevador') and mat != 6:
        return 'acero_claro'
    return CLASE_MAT[mat]


CFG = dict(
    script='convertir_v98.py', nombre='v98', var_b64='V98_B64',
    fuente=os.path.join(RAIZ, 'assets/models/weapons/fuente/veyrn_v98_fusil_fuente.glb'),
    salida=os.path.join(RAIZ, 'assets/models/weapons/veyrn_v98.glb'),
    salida_b64=os.path.join(RAIZ, 'src/armas/v98_b64.js'),
    escala=ESCALA, origen_src=(-285.0, 24.0, 0.0),
    huesos={'body_00': 'cuerpo', '_rootJoint': 'cuerpo', 'carrier_03': 'elevador', 'boltcontrol_04': 'cerrojo',
            'cockingpiece_05': 'percutor', 'bolthead_06': 'cerrojo', 'bullet1_01': 'cuerpo', 'bullet2_02': 'cuerpo'},
    grupos={
        'cuerpo': dict(pivote=(-285.0, 24.0, 0.0)),
        'cerrojo': dict(pivote=(-200.0, 51.3, 0.0), padre='cuerpo',
                        mov={'tipo': 'compuesto', 'nota': 'rotación.z = levantar la manija (0..1,45 rad hacia arriba); posición.z = corrida atrás (+Z) hasta 0,13 m'}),
        'percutor': dict(pivote=(-215.0, 53.0, 0.0), padre='cerrojo',
                         mov={'tipo': 'desliza', 'eje': [0, 0, 1], 'recorrido': 0.008, 'nota': 'el percutor sale al armar'}),
        'elevador': dict(pivote=(-131.0, 37.0, 0.0), padre='cuerpo',
                         mov={'tipo': 'gira', 'eje': [1, 0, 0], 'rango': [0.0, -0.5], 'nota': 'rad; el elevador sube el cartucho a la línea de la recámara'}),
    },
    clase=clase,
    puntos={
        'boca': (479.4, 50.2, 0.0), 'mira_delantera': (462.0, 59.7, 0.0), 'mira_trasera': (-45.0, 62.5, 0.0),
        'expulsion': (-190.0, 56.0, 22.0), 'recamara': (-175.0, 50.0, 0.0),
        'ventana_carga': (-150.0, 40.0, 16.0),              # abertura derecha del cajón por donde entra cada cartucho
        'tubo_boca': (360.0, 38.0, 0.0),                    # frente del depósito tubular bajo el cañón
        'agarre_palma': (-285.0, 24.0, 18.0), 'gatillo_punta': (-232.0, 18.0, 0.0),
        'agarre_guardamanos': (70.0, 26.0, 0.0), 'agarre_guardamanos_2': (200.0, 26.0, 0.0),
        'mejilla': (-420.0, 40.0, 0.0), 'punta_culata': (-481.0, 10.0, 0.0),
        'manija_cerrojo': (-185.0, 54.0, 59.0),
    },
    puntos_padre={'manija_cerrojo': 'cerrojo'},
    extras_raiz={
        'arma': 'Fusil Veyrn V98', 'calibre': '9 x 56 mm R Veyrn', 'escala_m_por_unidad_fuente': ESCALA, 'largo_m': 1.307,
        'ejes': 'cañón hacia -Z, arriba +Y, derecha del tirador +X; origen en el cuello de la culata',
        'licencia': 'Modelo base Low-Poly Lebel M1886 por TastyTony, CC-BY 4.0, https://sketchfab.com/3d-models/low-poly-lebel-m1886-0515c4d0454c430ab7f9a93f1671428c'},
    copyright='Basado en «Low-Poly Lebel M1886» de TastyTony (CC-BY 4.0)',
    asset_extras={'author': 'TastyTony', 'license': 'CC-BY-4.0', 'source': 'https://sketchfab.com/3d-models/low-poly-lebel-m1886-0515c4d0454c430ab7f9a93f1671428c'},
)

if __name__ == '__main__':
    L.convertir(CFG)
