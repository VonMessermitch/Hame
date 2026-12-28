#!/usr/bin/env python3
"""Segunda y tercera tanda de modelos gratuitos de Sketchfab (CC-BY y CC0; autores en docs/CREDITOS_MODELOS.md) -> assets/<capa>. No se usa nada que el autor marque «NoAI».
   Uso: python3 -I tools/sketchfab.py DIR [nieve|pueblo|arboleda|canal|casa|helecho|campo|puerto|rol|mula|nuevos]   con DIR/<clave>/<clave>.glb (los uid están en DESCARGA)."""
import os, sys, json, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ)
from leer_glb import glb
DESCARGA = {'pinos': '6c588ea426904f0b91a9f1f3081014bf', 'choza': '857c02ab61834df8a8d125ccce6fec2a', 'rocanieve': 'ec1bd62ca9c64d65960e48d36bb91cfe', 'montana': '715f6b08d53c43e9a03eb6d9bb729b25', 'trineo': '6f521686830b42728a1b9bf300a2e62a', 'estufa': '550ce37a358e4057909337113a022a32', 'roca': '395d76f9641340fb8593d032f5701394', 'arboles': '5ff5a51e74324845a4e4905f182dfb2b', 'camion38': '1986239266ee44c788fd6effe4055704', 'forda': '7c5b1727026b407baa67a10ba9e2be23', 'iglesia': 'c6cb2b84c399478fac07049c0c03e023', 'deposito': 'b9b3c1486c9e435c919ac16fa4845554', 'postes': 'fb4e9f629d6b41cdbbc28c47dc0deec2', 'escombros': 'c7544d9183c24ed3a716f8255536afa8', 'crateres': 'dd2790b20cc84d779c59cf031ce5351c', 'casamata': '65a0b82826f440d9aef3181946881c2b', 'gaviotas': '73aed843190a4dfda55f2b65cc0f8d63', 'madsen': 'd1ffde544e9345c490037a5e84bd9cc4', 'telefono': 'bccb73645bfa4925b76d4d52a5be3711', 'farol': 'be7f2451597e49f1906afce8805128ab', 'cama': '3b2ccb0cc5fc4dda8c929300ccd3d49c'}
# cuarta tanda: se arman desde el .zip (gltf) de Sketchfab, no desde su .glb, que trae las texturas achicadas a 1024
DESCARGA4 = {'tranvia': '5c6c2a7babd34845a66572dc604dca8a', 'farola': '849dc9dd243c407aa3a7cc9738c05b24', 'neoclasico': '05d1a493f875482893e6df756420746d', 'vaca': '0e780cb5ab6d457198ded7d4e191a03e', 'caballo': 'b08743c2c4734fb98a4e0a2f5767c318', 'carpincho': '95f171f43a9149438988de80c30eaf35', 'yacare': '6c08e6042db348bf9beebe5b24e6b464', 'pindo': '2128328672f6410f9a37a4e0e08c9f8f', 'rancho': 'f6dc892674be4265b0151f1534bee511', 'carreta': '477ceb47315540318c0656cd3515b2d0', 'potez': '170bd2b20fa64704b74c59fb13305da4', 'oveja': '08b05ae799d947f1a68c49b2d661eb53', 'perro': '21b7336c58a442578ab88fc47233ef11', 'camilla': 'aa9beef8fca84e27a5e34f3f31a9f242', 'frisa': 'a99f8daa113a4439b24869e41643ecb4', 'puentecol': '80e930f984174748bd8ef78a084b7686', 'mortero': '68e2272726104ef2bb8faac4936ee0c1'}
DESCARGA3 = {'hotchkiss': '51f12290619f40b1ad4496a74373c1bd', 'ballenera': 'fbcf4df5bab7439b9e1e385c9f41c272', 'bateria150': '2de0f65b178f470d9c95594e08c5f573', 'paredon': '918dc8e1b1f0443993a251c1302510bf', 'chaleco': 'e398088539fd4ecdb116298e11f62b91', 'valvula': '8ec3518543b74d229725783e7d725c11', 'reflector': 'bc6233051f70457a9a13b38c46fc9cb9', 'bomba': '2b104fdc55b94acfb1e2d78a8f3043f7', 'campana': 'b538491f112c457e96267cb234972cab', 'faro': 'dab98033118949728804bfc5f4076b8f', 'pesquero': 'f4b38ccf5ffb46018aa7931c0e106654', 'pinguino': '9e59070815fe451d93398e2ebdb9bb92', 'foca': '28d9c15e455b4bbca3843ca1a3629b76', 'orca': '63b680d7e58f463a9868ed7bf163094a', 'helecho': '93d1f6a261e24b8394d0ea41cf985ef9', 'cajonmun': 'd5d50decc3464768ad979bbee29e51af', 'radio37': '234e6bfc7dd346e9a0f821020a336ea1', 'maquina': '1d6009449fe84fd79454c4081eb743bf', 'papeles': '303f54d7a6e84aad9af3f341c2fa4ad7', 'retratos': 'b90e04b416be4581888b3dcf47d17588', 'viaje': '3a91bfd0201b40eea50f7b068c76ab72', 'auto38': 'e3a9b187643c4bbb84c485b1dd2a53a3', 'escritorio': '67cc4558a0e74bb6be61a1af1eb13b66', 'acordeon': '2083a6e3c61c49e29678d24bfe471238', 'barril': '5b7aefe2295f4ea5953bccb970ae76c0', 'capilla': '657c8affcf5e4df2826c5762ef1b2def', 'local': '548d4a0e62b54efcab4483fb6d0c3611', 'botiquin': 'e325557d18ba4bf091b2ea430f6e5ba1', 'tanque_agua': '0b5af9b63f2e40b9a25596efee992773'}
# quinta tanda, también desde el .zip: el barco, el puerto y la pesada de argentinos y chilenos
DESCARGA5 = {'gewehr98': '387295724d4d40c3867098e096a63318', 'zb26': '72aa3c8d5464495da4df6bb42adb24a0', 'mina': '5df948888c3748479a8b83ac1c5e0066', 'molinete': 'c16e5ae35a0249b882f9c18904cd40a6', 'ancla': '3f95a9814ab14cf78e4999e990ac82ff', 'timon': '939ac8e24b474037a35be0d489e0961c', 'canos': 'a10a6011334e4d11a7023d67705ac1d4', 'boya': '62f7c151f4c048508b8cf5526f8588f9', 'muelle': '14800755f6df45bcb07d71bee1464ab2', 'tambores': '3d70d70e05ed4031894a353f4428a199', 'maxim': '9663a9148db14ed29155b69aaa16db10'}
D = sys.argv[1]; QUE = sys.argv[2:] or ['nieve', 'pueblo', 'arboleda']; X, Y, Z = np.eye(3); I3 = (X, Y, Z); r = lambda a, b: list(range(a, b))
VID = (46, 54, 58)
def guitarra():   # propia, por código: caja en ocho, boca, puente, mástil, clavijero y seis cuerdas. Frente a +z
    O = []
    def pon(n, V, F, c): O.append((n, np.array(V, float), np.zeros((len(V), 2)), np.array(F), (n, np.array(c, float), None, 0)))
    def caja(n, x0, x1, y0, y1, z0, z1, c, x2=None): x2 = x1 if x2 is None else x2; x3 = x0 if x2 == x1 else -x2; V = [(x0, y0, z0), (x1, y0, z0), (x2, y1, z0), (x3, y1, z0), (x0, y0, z1), (x1, y0, z1), (x2, y1, z1), (x3, y1, z1)]; pon(n, V, [(0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7), (0, 1, 5), (0, 5, 4), (2, 3, 7), (2, 7, 6), (1, 2, 6), (1, 6, 5), (0, 4, 7), (0, 7, 3)], c)
    a = np.linspace(0, 2 * np.pi, 40, endpoint=False); y = .235 - .235 * np.cos(a); r = np.interp(y, [0, .03, .1, .17, .26, .32, .39, .45, .47], [.05, .13, .182, .172, .122, .128, .136, .1, .04]); P = np.c_[r * np.sign(np.sin(a)) * np.where(np.abs(np.sin(a)) < 1e-6, 0, 1), y]; n = len(a)
    for nom, z, c, s in (('tapa', .045, (186, 134, 70), 1), ('fondo', -.045, (92, 52, 28), -1)): V = [(0, .22, z)] + [(p[0], p[1], z) for p in P]; pon(nom, V, [(0, 1 + i, 1 + (i + 1) % n)[::s] for i in range(n)], c)
    V = [(p[0], p[1], z) for z in (-.045, .045) for p in P]; pon('aro', V, [t for i in range(n) for t in ((i, (i + 1) % n, n + i), ((i + 1) % n, n + (i + 1) % n, n + i))], (104, 60, 32))
    for R, z, c in ((.052, .0462, (214, 176, 104)), (.044, .047, (18, 12, 9))): V = [(0, .3, z)] + [(R * np.cos(q), .3 + R * np.sin(q), z) for q in np.linspace(0, 2 * np.pi, 20, endpoint=False)]; pon('boca', V, [(0, 1 + i, 1 + (i + 1) % 20) for i in range(20)], c)
    caja('puente', -.075, .075, .125, .148, .045, .057, (58, 32, 20)); caja('mastil', -.027, .027, .4, .84, .018, .05, (96, 60, 34)); caja('diapason', -.028, .028, .345, .84, .05, .056, (44, 28, 20)); caja('clavijero', -.032, .032, .84, 1.02, .008, .036, (92, 52, 28), .04); caja('cejuela', -.027, .027, .836, .843, .05, .06, (232, 224, 200))
    for i in range(6): x = -.02 + i * .008; caja('cuerda', x - .0011, x + .0011, .137, .84, .0605, .0622, (214, 208, 190)); s = -1 if i < 3 else 1; q = .875 + (i % 3) * .05; caja('clavija', *sorted((s * .034, s * .062)), q - .008, q + .008, .014, .028, (222, 212, 184))
    return O
AN = np.radians(23.6); PAVON = {'h-190': (52, 55, 58), 'material_0': (74, 66, 50), 'stell': (120, 122, 120), 'copper': (150, 98, 58), 'wood_walnut': (104, 70, 42)}
# nombre: archivo, mallas (lista, o {cupo: mallas} para reducir por separado), ejes, (medida, eje), triángulos, textura por metro, tono; tin: tinte por material; nie: nieve en lo que mira para arriba; cen: centrado también en alto; ml: mallas que entran en la copia liviana, si no son todas
T = {'nieve': (69, {
  'q_choza': dict(f='choza', m={44: [0], 48: [2], 2: [3], **{(56, i): [i] for i in list(range(4, 40, 2)) + [40, 42, 44, 45, 46, 47]}, **{(16, i): [i] for i in list(range(5, 41, 2)) + [41, 43]}, 22: [48], 900: [49], 72: [50], 54.: [52]}, e=I3, t=(8.45, 0), d=.42, tin={'mSnow': (236, 242, 250)}),
  'q_choza_p': dict(f='choza', m=[1], e=I3, t=(1.08, 0), tri=12, d=.8),
  'q_nieve': dict(f='rocanieve', e=I3, t=(4, 0), tri=520, d=.55), 'q_roca': dict(f='roca', e=I3, t=(5, 0), tri=420, d=.34), 'q_roca_n': dict(f='roca', e=I3, t=(5, 0), tri=420, d=.34, nie=.62),
  'q_montana': dict(f='montana', e=I3, t=(170, 0), tri=1500, d=.0135), 'q_trineo': dict(f='trineo', e=I3, t=(1.75, 2), tri=1000, d=.8, par=1e-3), 'q_estufa': dict(f='estufa', e=I3, t=(1.15, 1), tri=760, d=1.2, luz=1.25, par=5e-4),
  'q_farol': dict(f='farol', e=I3, t=(.34, 1), tri=700, d=2.2, par=2e-4), 'q_guitarra': dict(hecho=guitarra, e=I3, t=(1.02, 1), tri=700, d=1.2), 'q_telefono': dict(f='telefono', e=I3, t=(.3, 0), tri=1100, d=2.4, luz=1.5, par=4e-4),
  'q_cama': dict(f='cama', e=I3, t=(1.95, 2), tri=1500, d=.75), 'q_madsen': dict(f='madsen', e=(X, -Z, Y), t=(1.14, 2), tri=1700, d=1.9, luz=.8, tin={'Material.005': (96, 62, 38)}, rejilla=1),
  'q_gaviota': dict(f='gaviotas', piel=1, e=I3, t=(1.25, 0), tri=199, d=.7)}),
 'pueblo': (70, {
  'q_deposito': dict(f='deposito', e=I3, t=(24.3, 2), m={705: [0], 2300: [1], 700: [2]}, d=.2, par=5e-3), 'q_iglesia': dict(f='iglesia', e=(Z, Y, -X), t=(12.6, 0), tri=3000, d=.12, par=2e-3, tin={'Material.001': (232, 228, 216), 'Material.014': (232, 228, 216), 'Material.013': (176, 128, 44)}),
  'q_camion': dict(f='camion38', m=[i for i in range(38) if not 20 <= i <= 27 and i != 4], e=I3, t=(5.88, 2), tri=4200, d=.62, par=5e-4, tin={'van_paint_2': (92, 98, 84), 'Glass': VID, 'paint2': (44, 46, 44), 'white': (70, 66, 60), 'interior': (40, 38, 36)}),
  'q_camion_r': dict(f='camion38', m=[22, 23], e=I3, t=(.89, 1), tri=340, d=1, cen=1, par=1e-3), 'q_ford': dict(f='forda', m=[i for i in range(59) if not 36 <= i <= 39 and not 41 <= i <= 52], e=I3, t=(3.92, 2), tri=4400, d=.7, par=5e-4, tin={'body_1': (52, 66, 74), 'body_2': (26, 27, 29), 'glass': VID, 'tyre': (30, 30, 31), 'metal': (168, 168, 164), 'chassis': (44, 44, 44)}),
  'q_ford_r': dict(f='forda', m=[45, 46, 47, 48], e=I3, t=(.832, 1), tri=560, d=1, cen=1, par=1e-3, tin={'tyre': (32, 32, 33), 'white_wall': (44, 44, 44), 'spokes': (188, 160, 112), 'metal': (168, 168, 164)}),
  'q_casamata': dict(f='casamata', e=I3, t=(4.6, 0), tri=560, d=.5), 'q_tejas': dict(f='escombros', e=I3, t=(5.4, 0), tri=1100, d=.5), 'q_crater': dict(f='crateres', m=[10], e=I3, t=(5, 0), tri=182, d=.5), 'q_crater2': dict(f='crateres', m=[13], e=I3, t=(5, 0), tri=182, d=.5),
  'q_poste': dict(f='postes', m=[19, 21, 22, 23, 24, 25, 26, 35], e=I3, t=(7.6, 1), tri=380, d=.5, tin={'bark_brown_01.001': (112, 96, 80)})}),
 # tercera tanda: el canal, la mar y los interiores
 'canal': (73, {
  'c_paredon': dict(f='paredon', e=I3, t=(26, 0), tri=620, d=.09, luz=(.86, .92, .98)), 'c_bote': dict(f='ballenera', e=(Z, Y, -X), t=(7.9, 2), tri=2100, d=.36, par=4e-4), 'c_canon150': dict(f='bateria150', e=I3, t=(6.6, 2), tri=700, d=.3),
  'c_hk_pie': dict(f='hotchkiss', e=I3, s=1., b=(.64, 0, .02), y=(-9, .6), tri=520, d=.7, par=5e-4, tin={'Color_D03': (74, 82, 84)}), 'c_hk': dict(f='hotchkiss', e=(-X, Y, -Z), s=1., b=(-.64, 1.33, -.02), y=(.6, 99), tri=1500, d=.8, par=4e-4, tin={'Color_D03': (82, 90, 92), 'm_0134_DimGray': (60, 64, 66), 'm_0137_Black': (16, 16, 16)}),
  'c_reflector': dict(f='reflector', e=(Z, Y, -X), t=(2.6, 1), tri=1100, d=.42, par=1e-3, tin={'MilitaerGronn': (84, 94, 90), 'GlassMatr': (214, 224, 226), 'Speil': (196, 204, 206), 'Metal': (58, 62, 64)}), 'c_faro': dict(f='faro', e=I3, t=(22, 1), tri=2600, d=.13, par=4e-3, luz=(.92, .94, .96)),
  'c_pesquero': dict(f='pesquero', e=I3, t=(4.6, 2), tri=900, d=.42, par=1e-3), 'c_pinguino': dict(f='pinguino', e=I3, t=(.68, 1), tri=420, d=1.1), 'c_foca': dict(f='foca', e=(-Z, Y, X), t=(1.7, 2), tri=420, d=.7, luz=.8), 'c_orca': dict(f='orca', e=(-X, Y, -Z), t=(6.8, 2), tri=900, d=.24),
  'c_chaleco': dict(f='chaleco', e=I3, t=(.62, 1), tri=420, d=1.1, luz=(.82, .74, .66)), 'c_valvula': dict(f='valvula', e=(-Z, Y, X), t=(.44, 1), cen=1, tri=420, d=1.2, luz=2.6, tinta=(150, 60, 40)), 'c_bomba': dict(f='bomba', e=I3, t=(1.25, 1), tri=520, d=.8, tin={'metalic': (74, 84, 86)}), 'c_campana': dict(f='campana', e=I3, t=(.62, 1), tri=700, d=1.1), 'c_cajon': dict(f='cajonmun', e=(Z, Y, -X), t=(.86, 0), tri=700, d=.9)}),
 # cuarta tanda (dic. 2026): ciudad, campo litoral y puesto de campaña. piel: con esqueleto, en reposo; esp: en espejo; lisa: mallas sin su estampado; pal: palmera que vino sin pintar (radio del tronco, tronco, hoja)
 'campo': (76, {
  'k_tranvia': dict(sol=.025, f='tranvia', e=(Z, Y, -X), t=(9.9, 2), tri=4600, d=.5, tin={'glass': VID, 'glass_002': VID}), 'k_farola': dict(f='farola', e=I3, s=2.05, b=(0, 0, 0), tri=420, d=.6, luz=1.15), 'k_neo': dict(sol=0.06, f='neoclasico', m=[13], e=I3, s=1.1, b=(214.9, 3.6, 6.), tri=1100, d=.24), 'k_neo_e': dict(sol=0.06, f='neoclasico', m=[13], e=(-X, Y, Z), esp=1, s=1.1, b=(-214.9, 3.6, 6.), tri=1100, d=.24),
  'k_vaca': dict(f='vaca', piel=1, e=I3, t=(1.52, 1), tri=520, d=.6), 'k_caballo': dict(f='caballo', piel=1, e=(Z, Y, -X), t=(2.2, 1), tri=700, d=.6, tin={'Material.001': (72, 44, 29), 'Material': (40, 27, 20), 'Material.008': (62, 54, 38), 'Material.003': (24, 19, 16)}), 'k_carpincho': dict(f='carpincho', piel=1, e=I3, t=(.72, 1), tri=320, d=1, luz=1.35), 'k_yacare': dict(f='yacare', e=I3, t=(2.3, 2), tri=320, d=.8, luz=(1.7, 1.55, 1.15)),
  'k_oveja': dict(f='oveja', piel=1, e=I3, t=(1., 1), tri=420, d=.8), 'k_perro': dict(f='perro', piel=1, e=I3, t=(.66, 1), tri=420, d=1.1),
  'k_pindo': dict(f='pindo', e=I3, t=(9.2, 1), tri=460, d=.2, pal=(.6, (112, 94, 74), (66, 88, 40))), 'k_rancho': dict(f='rancho', e=I3, t=(8.2, 0), tri=1100, d=.3, luz=1.25), 'k_carreta': dict(sol=0.03, f='carreta', e=I3, t=(3.5, 0), tri=1200, d=.5, luz=(.62, .62, .66)),
  'k_potez': dict(sol=0.05, f='potez', m=[i for i in range(186) if i != 112], e=((.569, 0, .822), Y, (-.822, 0, .569)), t=(14.1, 0), tri=1800, d=.2), 'k_potez_h': dict(f='potez', m=[112], e=((.569, 0, .822), Y, (-.822, 0, .569)), s=1.036, cen=1, tri=60, d=.4),
  'k_camilla': dict(sol=0.015, f='camilla', e=I3, t=(2.2, 0), tri=420, d=1, luz=1.5, lisa=([1, 2], (150, 142, 112))), 'k_frisa': dict(f='frisa', e=I3, t=(4.2, 0), tri=420, d=.5, par=1e-3), 'k_puente': dict(sol=.01, f='puentecol', e=I3, t=(11, 0), tri=2400, d=.25), 'k_mortero': dict(f='mortero', m=[1], e=I3, t=(1.2, 1), tri=560, d=1.2, luz=1.5)}),
 # la mula: nuestra versión del caballo (tools/mula.py). La copia liviana va sin crin, mechón ni cabezada
 'mula': (83, {'k_mula': dict(f='mula', piel=1, e=(Z, Y, -X), s=1., b=(0, 0, 0), t=(2., 1), ml=[0, 1, 4], tri=700, d=1)}),
 # quinta tanda: barco y puerto. La boya viene con un cuadrado de mar que no se usa; de la Maxim quedan aparte el trípode y los cartuchos y el cajón que el autor dejó sueltos en el aire
 'puerto': (77, {
  'j_mina': dict(f='mina', e=I3, t=(1.95, 1), cen=1, tri=420, d=.16, luz=(.5, .52, .5)), 'j_molinete': dict(f='molinete', e=(Z, Y, -X), s=.8, b=(0, 0, 0), tri=800, sol=.012, d=0.168, luz=.85),
  'j_ancla': dict(f='ancla', e=((np.cos(AN), -np.sin(AN), 0), (np.sin(AN), np.cos(AN), 0), Z), t=(2.1, 1), cen=1, tri=340, d=.15), 'j_timon': dict(f='timon', e=I3, t=(1.12, 1), cen=1, tri=360, d=0.294, par=3e-4),
  'j_canos': dict(f='canos', e=I3, t=(5.87, 0), cen=1, tri=460, sol=.004, d=.1), 'j_boya': dict(f='boya', m=[0], e=I3, s=1., b=(0, 0, 0), sol=.02, tri=640, d=0.109, luz=(.86, .84, .82)),
  'j_muelle': dict(f='muelle', e=I3, s=.35, b=(0, 0, 0), ml=[0, 1, *range(102, 135)], tri=600, sol=.03, d=0.084), **{'j_tambor' + n: dict(f='tambores', m=[i], e=I3, t=(.88, 1), tri=96, d=0.21) for i, n in enumerate(('', '_a', '_b', '_c'))},
  'j_maxim': dict(f='maxim', m=[0, 1, 5, 6, 7, 8, 9, 10, 11, 12], e=(-Z, Y, X), s=.094, b=(0, 0, 0), tri=560, d=.23, par=4e-4, tin=PAVON), 'j_maxim_pie': dict(f='maxim', m=[13], e=(Z, Y, -X), s=.094, b=(0, 0, 0), tri=200, d=.16, par=4e-4, tin=PAVON)}),
 # sexta tanda: lo que llevan a la espalda y a la cadera los soldados de la campaña del Plata (radista, sanitario, enlace, oficiales y tropa). Se bajan del .zip y se arman con tools/arma_glb.py
 'rol': (79, {
  'g_radio': dict(f='radio300', e=((-1, 0, 0), Y, (0, 0, -1)), s=.0058, b=(0, 37.6, 0), tri=620, d=1.5, par=3e-4, luz=(.95, .82, .62)), 'g_manta': dict(f='manta', e=(Z, Y, -X), t=(.44, 0), cen=1, tri=260, d=1.1, luz=(.72, .72, .74)),
  'g_mochila_a': dict(f='mochila_a', e=((-1, 0, 0), Y, (0, 0, -1)), t=(.5, 1), cen=1, tri=520, d=1.1, luz=(.95, .92, .84)), 'g_mochila_u': dict(f='mochila_u', e=((-1, 0, 0), Y, (0, 0, -1)), s=.86, b=(0, .3, 0), tri=760, d=1.1, luz=(.88, .88, .86), par=3e-4),
  'g_planos': dict(f='planos', e=I3, t=(.27, 1), cen=1, tri=200, d=1.6, luz=(.9, .84, .74)), 'g_bolso': dict(f='bolso', y=(-1.1, -.78), e=I3, t=(.29, 0), cen=1, tri=260, d=1.4, luz=(.62, .42, .28)), 'g_botiquin': dict(f='botiquin_c', e=(Z, Y, -X), t=(.29, 0), cen=1, tri=240, d=1.5, luz=(.8, .72, .66))}),
 # septima tanda: la ciudad de Formosa (misión IV) y su estación. Dos piezas son de Poly Haven (CC0); la locomotora baja el celeste de fábrica a verde apagado
 'pathfinder': (81, {   # sexta campaña de descargas: los dos GLB salen de tools/junkers.py
  'v_junkers': dict(f='junkers52', e=I3, s=1., b=(0, 3., 0), tri=5200, d=.1, par=6e-3), 'v_paraca': dict(f='paracaidas', e=I3, s=5.04, b=(0, -1, 0), tri=1500, d=.12, luz=1.35)}),
 'estacion': (80, {
  'e_loco': dict(f='locomotora', e=(Z, Y, -X), t=(7.8, 2), tri=2600, d=.3, par=1e-3, luz=(.96, .66, .58)), 'e_vagon': dict(f='vagon', e=(Z, Y, -X), t=(9.2, 2), tri=1500, d=.2, par=2e-3, luz=(1.5, 1.35, 1.2)),
  'e_batea': dict(f='batea', e=I3, t=(6.4, 2), tri=900, d=.3, par=2e-3, luz=2.2, tin={'Material_1': (104, 80, 56), 'Material_2': (52, 50, 48), 'Material_3': (92, 72, 52)}), 'e_estatua': dict(f='bolivar', e=I3, s=1.55, b=(.635, -2.26, -.66), tri=3200, d=.42, luz=(.56, .86, .52)),
  'e_registradora': dict(f='registradora', e=I3, t=(.44, 0), tri=900, d=1.8, par=5e-4), 'e_carretilla': dict(f='carretilla', m=[0], e=I3, t=(1.29, 1), tri=700, d=.9, par=5e-4), 'e_sacos': dict(f='sacos', e=I3, t=(1.9, 0), tri=600, d=.6, luz=(.8, .78, .72)),
  'e_riel': dict(f='riel', e=I3, s=1., b=(0, .0455, 0), tri=560, d=.35, par=1.2e-2, luz=(1.6, 1.5, 1.4)),
  'e_pozo': dict(f='pozo', e=I3, t=(2.7, 1), tri=700, d=.4), 'e_banco': dict(f='bancoplaza', e=I3, t=(1.5, 0), tri=400, d=.6, luz=(.62, .7, .56)), 'e_pizarra': dict(f='pizarra', e=I3, t=(1.35, 1), tri=300, d=.7),
  **{'e_cruz' + n: dict(f='cruces', m=[i], e=I3, t=(h, 1), tri=120, d=.7) for i, n, h in ((0, '1', 1.3), (1, '2', 1.35), (2, '3', 1.15))}, 'e_cajon': dict(f='cruces', m=[3, 4], e=I3, t=(1.5, 0), tri=400, d=.5)}),
 'casa': (74, {
  'c_radio': dict(f='radio37', e=I3, t=(.54, 0), tri=420, d=2.6, tin={'RAD0002_Glass': (236, 220, 172)}), 'c_maquina': dict(f='maquina', e=I3, t=(.4, 0), tri=1300, d=2.2, luz=1.5), 'c_papeles': dict(f='papeles', e=I3, t=(.62, 0), tri=200, d=1.6, luz=(.92, .87, .74)), 'c_retratos': dict(f='retratos', m=[1, 3, 4], e=(X, -Z, Y), t=(.62, 0), tri=84, d=1.7, luz=.9),
  'c_valija': dict(f='viaje', m=[4], e=(Z, Y, -X), t=(.62, 0), tri=700, d=1.2, luz=(.8, .82, .8)), 'c_mapa': dict(f='viaje', m=[3], e=(X, -Z, Y), t=(.82, 1), tri=60, d=1.3), 'c_camara': dict(f='viaje', m=[1, 2], e=I3, t=(.15, 1), tri=420, d=3), 'c_escritorio': dict(f='escritorio', e=(Z, Y, -X), t=(1.7, 0), tri=700, d=.72), 'c_acordeon': dict(f='acordeon', e=I3, t=(.62, 1), tri=1100, d=1.2),
  'c_barril': dict(f='barril', e=I3, t=(1.0, 1), tri=700, d=.72), 'c_botiquin': dict(f='botiquin', e=(Z, Y, -X), t=(.42, 0), tri=420, d=1.6), 'c_tanque': dict(f='tanque_agua', e=I3, t=(7.6, 1), tri=700, d=.2, tin={'Material': (104, 92, 80), 'Material_1': (62, 84, 92)}),
  'c_capilla': dict(f='capilla', e=I3, t=(15.5, 0), tri=1500, d=.17, luz=(.94, .92, .88)), 'c_local': dict(f='local', e=I3, t=(11, 0), tri=1100, d=.3),
  'c_auto': dict(f='auto38', e=I3, t=(4.75, 2), tri=5200, d=.36, par=5e-4, tin={'blue_paint': (44, 50, 54), 'Glass': VID, 'v8wheel_blue': (70, 72, 70), 'mirror.001': (180, 184, 186)})})}
def partes(V0, tri, paso):   # reduce cada parte conexa con su cupo, según su superficie: así no se pierden las chicas
    from horno import reduce
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, inv = np.unique(np.round(V0.reshape(-1, 3) / paso).astype(np.int64), axis=0, return_inverse=True); F = inv.reshape(-1, 3); n = F.max() + 1; g = coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 1]], np.r_[F[:, 1], F[:, 2]])), (n, n)); c = connected_components(g, False)[1][F[:, 0]]
    ar = np.bincount(c, np.linalg.norm(np.cross(V0[:, 1] - V0[:, 0], V0[:, 2] - V0[:, 0]), axis=1) / 2); nu = np.bincount(c); w = ar ** .62; cu = np.minimum(nu, np.maximum(12, tri * w / w.sum())); V, Q, v0 = [], [], 0
    for _ in range(6): so = tri - cu.sum(); li = cu < nu; cu = np.where(li, np.minimum(nu, np.maximum(12, cu + so * w / max(w[li].sum(), 1e-9))), cu) if so > 0 and li.any() else cu
    orden = np.argsort(c, kind='stable'); cor = np.r_[0, np.cumsum(nu)]
    for i in range(len(nu)):
        if ar[i] < ar.sum() * 2e-5: continue
        a, b = reduce(V0[orden[cor[i]:cor[i + 1]]], int(cu[i]), paso); V.append(a); Q.append(b + v0); v0 += len(a)
    return np.concatenate(V), np.concatenate(Q)
def alturas(P, F):   # para cada triángulo, el punto más bajo de la pieza conexa a la que pertenece
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, v = np.unique(np.round(P, 4), axis=0, return_inverse=True); v = v.ravel(); G = v[F]; n = v.max() + 1; c = connected_components(coo_matrix((np.ones(len(G) * 2), (np.r_[G[:, 0], G[:, 1]], np.r_[G[:, 1], G[:, 2]])), (n, n)), False)[1][G[:, 0]]
    y = np.full(c.max() + 1, 1e9); np.minimum.at(y, c, P[F].min(1)[:, 1]); return y[c]
def capa(k):
    from horno import Horno, muestras, reduce
    tex, G = T[k]; H = Horno(os.path.join(os.path.dirname(AQ), 'assets', k), tex, 600 if k == 'puerto' else 256 if k == 'mula' else 512 if k in ('rol', 'estacion', 'pathfinder') else 2048)   # la última tanda, a la mitad: la página tiene tope de tamaño
    for n, g in G.items():
        O, j = (g['hecho'](), None) if 'hecho' in g else glb(os.path.dirname(AQ) + '/modelos/mula.glb' if k == 'mula' else '%s/%s/%s.glb' % (D, g['f'], g['f']), g.get('piel') and k in ('campo', 'mula'))
        if g.get('piel') and k not in ('campo', 'mula'):   # posición de reposo, sin el esqueleto
            a = j['meshes'][0]['primitives'][0]['attributes']['POSITION']; b = open('%s/%s/%s.glb' % (D, g['f'], g['f']), 'rb').read(); L = int.from_bytes(b[12:16], 'little'); q = j['accessors'][a]; v = j['bufferViews'][q['bufferView']]; P = np.lib.stride_tricks.as_strided(np.frombuffer(b[28 + L:], 'u1', (q['count'] - 1) * v.get('byteStride', 12) + 12, v.get('byteOffset', 0) + q.get('byteOffset', 0)), (q['count'], 12), (v.get('byteStride', 12), 1)).copy().view('<f4').astype(float); O = [(O[0][0], P) + O[0][2:]]
        m = g.get('ml', g.get('m')); sel = [i for l in m.values() for i in l] if isinstance(m, dict) else m if m is not None else list(range(len(O))); O = [O[i] for i in sel]; R = np.array(g['e'], float); assert np.linalg.det(R) > 0 or g.get('esp'), n; O = [(o[0], o[1], o[2], o[3][:, ::-1], o[4]) for o in O] if g.get('esp') else O
        if g.get('y'):   # por piezas sueltas enteras: el pie es lo que toca el suelo
            Q = []
            for o in O: h = alturas(o[1], o[3]); q = (h >= g['y'][0]) & (h < g['y'][1]); Q += [(o[0], o[1], o[2], o[3][q], o[4])] if q.any() else []
            O = Q
        V0 = np.concatenate([(o[1] @ R.T)[o[3]] for o in O]); lo, hi = V0.reshape(-1, 3).min(0), V0.reshape(-1, 3).max(0); med, e = g.get('t', (1, 1)); s = g.get('s') or med / (hi - lo)[e]; base = np.array([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2 if g.get('cen') else lo[1], (lo[2] + hi[2]) / 2])
        if n in ('q_choza', 'q_choza_p'): s = .9; base = np.zeros(3) if n == 'q_choza' else np.array([lo[0], 0, (lo[2] + hi[2]) / 2])   # la puerta gira sobre su bisagra
        if n in ('q_camion', 'q_ford'): base[1] = -.09 if n == 'q_camion' else -.41; print('  origen', n, base.round(3), s)   # el piso lo dan las ruedas
        if n == 'q_madsen': base = np.array([0, -560, 700.])
        if n == 'q_gaviota': base = np.zeros(3)
        if g.get('b'): base = np.array(g['b'])
        V0 = (V0 - base) * s; UV = np.concatenate([o[2][o[3]] for o in O]); mi = np.concatenate([np.full(len(o[3]), i) for i, o in enumerate(O)]); tin, luz = g.get('tin', {}), np.array(g.get('luz', 1.)); NN = np.cross(V0[:, 1] - V0[:, 0], V0[:, 2] - V0[:, 0]); NN /= np.maximum(np.linalg.norm(NN, axis=1), 1e-12)[:, None]
        def col(t, b):
            u = np.einsum('ij,ijk->ik', b, UV[t]); C = np.zeros((len(t), 3))
            for i, o in enumerate(O):
                a = mi[t] == i; nm, c, im, _ = o[4]
                if nm in tin: C[a] = tin[nm]
                elif im is None: C[a] = c
                else: h, w = im.shape[:2]; C[a] = im[np.minimum((u[a, 1] % 1 * h).astype(int), h - 1), np.minimum((u[a, 0] % 1 * w).astype(int), w - 1), :3] * c / 255
            C = C * luz
            if g.get('lisa'): C[np.isin(mi[t], g['lisa'][0])] = g['lisa'][1]
            if g.get('pal'): p = np.einsum('ij,ijk->ik', b, V0[t]); C = np.where((np.hypot(p[:, 0] - eje[0], p[:, 2] - eje[1]) < g['pal'][0])[:, None], g['pal'][1], g['pal'][2]) * 1.
            if g.get('tinta'): C = C.mean(1)[:, None] / 255 * np.array(g['tinta']) * 1.3 + 14
            if g.get('nie'): p = np.einsum('ij,ijk->ik', b, V0[t]); f = np.clip((NN[t, 1] + .16 * np.sin(p[:, 0] * 3.1 + p[:, 2] * 2.3) + .1 * np.sin(p[:, 2] * 7.7) - g['nie']) / .16, 0, 1)[:, None]; C = C * (1 - f) + np.array([232, 238, 247]) * f
            return np.clip(C, 0, 255)
        q = V0.reshape(-1, 3); eje = q[q[:, 1] < (hi - lo)[1] * s * .1][:, [0, 2]].mean(0)
        sp, sn, c = muestras(V0, col, 300000 if k == 'pueblo' else 220000); paso = med * 1e-5 if not g.get('rejilla') else 2e-5
        if isinstance(m, dict):
            V, F, v0, q = [], [], 0, 0
            for cu, l in m.items(): a, b = (partes if g.get('par') else reduce)(V0[(mi >= q) & (mi < q + len(l))], cu[0] if isinstance(cu, tuple) else cu, g.get('par') or paso); V.append(a); F.append(b + v0); v0 += len(a); q += len(l)
            V, F = np.concatenate(V), np.concatenate(F)
        elif g.get('par'): V, F = partes(V0, g['tri'], g['par'])
        else: V, F = reduce(V0, g['tri'], g.get('sol') or paso); V = np.clip(V, V0.reshape(-1, 3).min(0), V0.reshape(-1, 3).max(0))   # sin puntas fuera de la caja del original
        H.pon(n, V, F, sp, sn, c, g['d']); print(n, len(V0), '->', len(F), 'desde', V.min(0).round(2), 'hasta', V.max(0).round(2), flush=True)
    if k in ('puerto', 'rol', 'estacion', 'mula'): H.cal = 58 if k == 'puerto' else 72
    H.hornea(); H.guarda()
def arboleda():   # copas de planos cruzados con recorte: van con su propia textura con transparencia
    from PIL import Image
    sal = os.path.join(os.path.dirname(AQ), 'assets', 'arboleda'); os.makedirs(sal, exist_ok=True); B, M = b'', {}
    def mete(a): nonlocal B; o = len(B); b = a.tobytes(); B += b + b'\0' * (-len(b) % 12); return o
    for f, tex, L, med, q in (('pinos', 71, {'q_pino1': 1, 'q_pino2': 0, 'q_pino3': 2}, {'q_pino1': 13, 'q_pino2': 8.4, 'q_pino3': 10}, 82), ('arboles', 72, {'q_abeto1': 3, 'q_abeto2': 2, 'q_conifera': 7, 'q_alamo': 1, 'q_mata': 10}, {'q_abeto1': 15, 'q_abeto2': 11, 'q_conifera': 16, 'q_alamo': 13, 'q_mata': 1.7}, 72)):
        O, _ = glb('%s/%s/%s.glb' % (D, f, f)); im = O[0][4][2]; A = im[..., 3] > 100; C = np.where(A[..., None], im[..., :3], 0); ll = A.copy()
        for _ in range(16):   # corre el color hacia afuera del recorte, así no queda borde claro
            S = sum(np.roll(C * ll[..., None], d, (0, 1)) for d in ((0, 1), (0, -1), (1, 0), (-1, 0))); c = sum(np.roll(ll, d, (0, 1)).astype(float) for d in ((0, 1), (0, -1), (1, 0), (-1, 0))); nu = ~ll & (c > 0); C[nu] = S[nu] / c[nu][:, None]; ll |= nu
        C[~ll] = C[ll].mean(0); Image.fromarray(np.dstack([np.clip(C * (1.0 if f == 'pinos' else 1.25), 0, 255), im[..., 3]]).astype('u1'), 'RGBA').save(sal + '/t%d.webp' % tex, quality=q, method=6)
        for n, i in L.items():
            _, P, U, F, _ = O[i]; P = P - np.array([(P[:, 0].min() + P[:, 0].max()) / 2, P[:, 1].min(), (P[:, 2].min() + P[:, 2].max()) / 2]); P *= med[n] / P[:, 1].max(); N = P * np.array([1, 0, 1]); N /= np.maximum(np.linalg.norm(N, axis=1), .05)[:, None]; N = N * .55 + np.array([0, .75, 0]); N /= np.linalg.norm(N, axis=1)[:, None]
            F = np.concatenate([F, F[:, ::-1]]); lo = P.min(0); es = np.maximum(np.ptp(P, 0), 1e-6); um = float(np.abs(U).max()) + 1; V = U.copy(); V[:, 1] = 1 - V[:, 1]; um = max(1., float(np.abs(V).max()))
            M[n] = {'p': [{'n': 'raiz', 'pa': None, 't': [0, 0, 0], 'q': [0, 0, 0, 1], 'm': [{'m': 't%d' % tex, 'n': len(P), 'k': F.size, 'lo': [round(float(x), 5) for x in lo], 'es': [round(float(x), 6) for x in es], 'P': mete(np.round((P - lo) / es * 65535).astype('<u2')), 'N': mete(np.round(N * 127).astype('i1')), 'C': mete(np.full((len(P), 3), 255, 'u1')), 'I': mete(F.astype('<u2')), 'U': mete(np.round(V / um * 32767).astype('<i2')), 'um': um}]}], 'tri': len(F)}; print(n, len(F), 'tri', es.round(1))
    open(sal + '/arboleda.bin', 'wb').write(B); json.dump(M, open(sal + '/arboleda.json', 'w'), separators=(',', ':')); print('bin', len(B), [(f, os.path.getsize(sal + '/' + f)) for f in os.listdir(sal)])
def helecho():
    from PIL import Image
    global D; sal = os.path.join(os.path.dirname(AQ), 'assets', 'helecho'); os.makedirs(sal, exist_ok=True); O, _ = glb('%s/helecho/helecho.glb' % D); _, P, U, F, m = O[0]; im = m[2]; A = im[..., 3] > 100; C = np.where(A[..., None], im[..., :3], 0); ll = A.copy()
    for _ in range(16): S = sum(np.roll(C * ll[..., None], d, (0, 1)) for d in ((0, 1), (0, -1), (1, 0), (-1, 0))); c = sum(np.roll(ll, d, (0, 1)).astype(float) for d in ((0, 1), (0, -1), (1, 0), (-1, 0))); nu = ~ll & (c > 0); C[nu] = S[nu] / c[nu][:, None]; ll |= nu
    C[~ll] = C[ll].mean(0); Image.fromarray(np.dstack([np.clip(C * np.array([.74, .8, .62]), 0, 255), im[..., 3]]).astype('u1'), 'RGBA').save(sal + '/t75.webp', quality=80, method=6)
    from horno import reduce; P = P - np.array([(P[:, 0].min() + P[:, 0].max()) / 2, P[:, 1].min(), (P[:, 2].min() + P[:, 2].max()) / 2]); P *= 2.3 / np.ptp(P[:, 0]); N = P * np.array([1, 0, 1]) * .2 + np.array([0, .9, 0]); N /= np.linalg.norm(N, axis=1)[:, None]; B, M = b'', {}
    def mete(a): nonlocal B; o = len(B); b = a.tobytes(); B += b + b'\0' * (-len(b) % 12); return o
    F = np.concatenate([F, F[:, ::-1]]); lo = P.min(0); es = np.ptp(P, 0); V = U.copy(); V[:, 1] = 1 - V[:, 1]; um = max(1., float(np.abs(V).max())); M['q_helecho'] = {'p': [{'n': 'raiz', 'pa': None, 't': [0, 0, 0], 'q': [0, 0, 0, 1], 'm': [{'m': 't75', 'n': len(P), 'k': F.size, 'lo': [round(float(x), 5) for x in lo], 'es': [round(float(x), 6) for x in es], 'P': mete(np.round((P - lo) / es * 65535).astype('<u2')), 'N': mete(np.round(N * 127).astype('i1')), 'C': mete(np.full((len(P), 3), 255, 'u1')), 'I': mete(F.astype('<u2')), 'U': mete(np.round(V / um * 32767).astype('<i2')), 'um': um}]}], 'tri': len(F)}; print('q_helecho', len(F), es.round(2), im.shape)
    open(sal + '/helecho.bin', 'wb').write(B); json.dump(M, open(sal + '/helecho.json', 'w'), separators=(',', ':'))
# segunda tanda y barco: mismas piezas, pero con el archivo del autor. b: origen en las unidades del autor; r: en reposo, sin esqueleto; h: follaje recortado; nie: nieve encima
NAVIO = {'n_bote': dict(f='bote', m=[0], e=(Z, Y, -X), t=(7.4, 2)), 'n_bote_lona': dict(f='bote', m=[1, 2], e=(Z, Y, -X), t=(7.4, 2)), 'n_manga': dict(f='manguera', e=(-Z, Y, X), t=(1.75, 1)), 'n_puerta': dict(f='puerta', e=I3, t=(1.9, 1)), 'n_telegrafo': dict(f='telegrafo_maq', m=[0, 1, 2, 4, 5, 6], e=(Z, Y, -X), t=(1.22, 1)),
  'n_salvavidas': dict(f='salvavidas', m=[1], e=(X, Z, -Y), t=(.74, 1), cen=1), 'n_manipulador': dict(f='manipulador', e=I3, t=(.17, 0)), 'n_soga': dict(f='soga', e=I3, t=(.62, 0)), 'n_valija': dict(f='valija', e=(Z, Y, -X), t=(.66, 0)), 'n_mercante': dict(f='mercante', e=I3, t=(112, 2)), 'mauser3': dict(f='kar98k', e=(Z, Y, -X), t=(1.24, 2))}
ARBOL = {'q_pino1': ('pinos', 1, 13), 'q_pino2': ('pinos', 0, 8.4), 'q_pino3': ('pinos', 2, 10), 'q_abeto1': ('arboles', 3, 15), 'q_abeto2': ('arboles', 2, 11), 'q_conifera': ('arboles', 7, 16), 'q_alamo': ('arboles', 1, 13), 'q_mata': ('arboles', 10, 1.7)}
PINTA = {'bote': ((.86, .84, .8), {}), 'manguera': ((.9, .9, .86), {}), 'puerta': (None, {'Material.001': (112, 120, 122), 'Dogs': (92, 74, 48)}), 'telegrafo_maq': (None, {'brass': (150, 116, 52), 'Default': (142, 108, 48), 'glass': (214, 208, 188), 'speedometr': (222, 214, 192), 'steel': (150, 150, 146), 'arrow': (150, 30, 24)}), 'salvavidas': ((.95, .92, .86), {}), 'soga': ((.86, .8, .7), {}), 'mercante': ((.72, .73, .72), {}), 'kar98k': (None, {'Material': (104, 66, 38), 'Material.001': (52, 53, 56), 'Material.002': (66, 68, 71)})}
def previos():   # tin: pintura de facción o de época sobre materiales lisos del autor; luz: tono general. Malla y texturas no se tocan
    G = {n: dict(g) for k in ('nieve', 'pueblo') for n, g in T[k][1].items() if 'hecho' not in g}; G.update({n: dict(g) for n, g in NAVIO.items()}); G.update({n: dict(f=f, m=[i], e=I3, t=(a, 1), h=1) for n, (f, i, a) in ARBOL.items()})
    for n, g in G.items():
        if isinstance(g.get('m'), dict): g['m'] = [i for l in g['m'].values() for i in l]
        if n in ('q_choza', 'q_choza_p', 'q_camion', 'q_ford', 'q_madsen', 'q_gaviota', 'n_mercante', 'mauser3'):
            O, _ = glb('%s/%s/%s.glb' % (D, g['f'], g['f'])); R = np.array(g['e']); P = np.concatenate([(o[1] @ R.T)[o[3].ravel()] for i, o in enumerate(O) if 'm' not in g or i in g['m']]); lo, hi = P.min(0), P.max(0); c = (lo + hi) / 2
            if n in ('q_choza', 'q_choza_p'): g['s'] = .9
            if n == 'q_madsen': g['r'] = 2
            if n == 'q_gaviota': g['r'] = 1; g['m'] = [0]
            g['b'] = {'q_choza': [0, 0, 0], 'q_choza_p': [lo[0], 0, c[2]], 'q_camion': [c[0], -.09, c[2]], 'q_ford': [c[0], -.41, c[2]], 'q_madsen': [0, -560, 700.], 'q_gaviota': [0, 0, 0], 'n_mercante': [c[0], lo[1] + (hi - lo)[1] * .245, c[2]], 'mauser3': [c[0], -.06, .84]}[n]
    for f in {g['f'] for g in G.values()}:
        L = [g for g in G.values() if g['f'] == f]; luz, tin = PINTA.get(f, (None, {})); tin = dict(tin)
        for g in L:
            for k, v in g.pop('tin', {}).items(): tin.setdefault(k, v)
            q = g.pop('luz', None); luz = luz if luz is not None or q is None or np.max(q) > 1 else (np.ones(3) * q).tolist()
        for g in L: g.update({k: v for k, v in (('tin', {k: '#%02x%02x%02x' % tuple(v) for k, v in tin.items()}), ('luz', luz)) if v})
    return G
def nuevos(q_='puerto'):   # suma una tanda (la quinta, o la que se pida) a modelos/ y a la tabla sin volver a armar las anteriores
    import shutil
    A = os.path.dirname(AQ); q = A + '/assets/originales.json'; J = json.load(open(q)); h = lambda c: '#%02x%02x%02x' % tuple(c)
    for n, g in T[q_][1].items():
        J[n] = {k: g[k] for k in ('f', 'm', 'e', 't', 's', 'b', 'cen', 'y') if k in g}; os.path.exists(A + '/modelos/%s.glb' % g['f']) or shutil.copyfile('%s/%s/%s.glb' % (D, g['f'], g['f']), A + '/modelos/%s.glb' % g['f'])
        if 'tin' in g: J[n]['tin'] = {k: h(c) for k, c in g['tin'].items()}
        if 'luz' in g: J[n]['luz'] = (np.ones(3) * g['luz']).tolist()
    json.dump(J, open(q, 'w'), separators=(',', ':'), default=lambda o: np.asarray(o).tolist())
def originales():   # los GLB tal cual a modelos/ y la tabla con escala y orientación (src/21_originales.js)
    import shutil, subprocess
    A = os.path.dirname(AQ); os.makedirs(A + '/modelos', exist_ok=True); G = {n: {q: v for q, v in g.items() if q not in ('tin', 'luz')} for k in ('canal', 'casa', 'campo') for n, g in T[k][1].items()}; G['q_helecho'] = dict(f='helecho', e=I3, t=(2.3, 0)); G.update(previos())
    for n, g in T['campo'][1].items():
        if 'luz' in g: G[n]['luz'] = (np.ones(3) * g['luz']).tolist()
        if 'tin' in g and n == 'k_caballo': G[n]['tin'] = {k: '#%02x%02x%02x' % v for k, v in g['tin'].items()}
        G[n].pop('sol', 0)
        if 'lisa' in g: G[n]['lisa'] = [g['lisa'][0], '#%02x%02x%02x' % g['lisa'][1]]
        if 'pal' in g: G[n]['pal'] = [g['pal'][0], *('#%02x%02x%02x' % c for c in g['pal'][1:])]
    json.dump({'soldados_chile': {'f': 'soldados_chile', 'cuerpos': 1}, **{n: {k: g[k] for k in ('f', 'm', 'e', 't', 's', 'b', 'y', 'cen', 'r', 'h', 'nie', 'tin', 'luz', 'esp', 'lisa', 'pal') if k in g} for n, g in G.items()}}, open(A + '/assets/originales.json', 'w'), separators=(',', ':'), default=lambda o: np.asarray(o).tolist())
    for f in {g['f'] for g in G.values()}: q = '%s/%s/%s.glb' % (D, f, f); shutil.copyfile(q, A + '/modelos/%s.glb' % f) if os.path.getsize(q) < 1e8 else subprocess.run([sys.executable, '-I', AQ + '/separa_texturas.py', q, A + '/modelos', f], check=True)
for k in QUE: (originales(), nuevos(), nuevos('rol'), nuevos('estacion'), nuevos('mula')) if k == 'originales' else nuevos() if k == 'nuevos' else (capa(k), nuevos(k)) if k in ('rol', 'estacion', 'pathfinder', 'mula') else helecho() if k == 'helecho' else arboleda() if k == 'arboleda' else capa(k)
