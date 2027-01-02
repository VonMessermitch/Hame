#!/usr/bin/env python3
"""Lista de modelos 3D del repositorio, leída de los archivos. Uso: python3 docs/inventario/lista_3d.py
Escribe LISTA_3D.md. Triángulos, huesos y animaciones salen de cada .glb; el autor, de operacion-plata/docs/CREDITOS_MODELOS.md.
Un modelo nuevo en modelos/ que no esté en TIPO aparece en «Sin clasificar»."""
import json, re, struct, subprocess
from pathlib import Path
R = Path(__file__).resolve().parents[2]
OP, M = 'operacion-plata/', 'assets/models/'

def leer(f):
    with open(R / f, 'rb') as h:
        c = h.read(20); return json.loads(h.read(struct.unpack('<I', c[12:16])[0]))
def cuenta(J, mallas=None):
    A = J['accessors']; t = 0
    for i, m in enumerate(J.get('meshes', [])):
        if mallas is not None and i not in mallas: continue
        for p in m['primitives']: t += A[p['indices'] if 'indices' in p else p['attributes']['POSITION']]['count'] // 3
    return t
def dato(f):
    J = leer(f); H = max([len(s['joints']) for s in J.get('skins', [])] or [0]); n = len(J.get('animations', []))
    return f'{cuenta(J):,}'.replace(',', '.'), ' · '.join(x for x in (f'{H} huesos' if H else '', f'{n} anim.' if n else '') if x) or '—'
def nodos(f):
    J = leer(f); N = J['nodes']; out = []
    for i in J['scenes'][0]['nodes']:
        ms, pila = set(), [i]
        while pila:
            q = N[pila.pop()]; pila += q.get('children', [])
            if 'mesh' in q: ms.add(q['mesh'])
        out.append((N[i].get('name', '?'), f'{cuenta(J, ms):,}'.replace(',', '.')))
    return out

TIPO = {  # nombre en castellano de cada archivo de operacion-plata/modelos
 'Armas': dict(madsen='Madsen (la original)', maxim='Maxim MG-08 con trineo', zb26='ZB vz. 30', gewehr98='Mauser modelo 1908', kar98k='Mauser corto (fusil chileno)', mp34='Steyr-Solothurn S1-100', mortero='Mortero', hotchkiss='Hotchkiss de 47 mm', bateria150='Batería de costa de 150 mm', mina='Mina de contacto', cajonmun='Cajones de munición'),
 'Soldados y equipo': dict(arg_infante_1='Infante argentino 1', arg_infante_2='Infante argentino 2', mochila_a='Mochila A', mochila_u='Mochila U', manta='Manta enrollada', bolso='Bolso', botiquin='Botiquín', botiquin_c='Botiquín chico', camilla='Camilla', paracaidas='Paracaídas', chaleco='Chaleco salvavidas'),
 'Vehículos, trenes y aviones': dict(vickers33='Blindado Vickers M1933', bt5='Tanque BT-5', camion38='Camión 1938', auto38='Auto 1938', forda='Ford A', carreta='Carreta', carretilla='Carretillas', trineo='Trineo', tranvia='Tranvía de Montevideo', locomotora='Locomotora', vagon='Vagón cerrado', batea='Vagón abierto', riel='Tramo de vía', junkers52='Junkers Ju 52', potez='Potez 25'),
 'Barcos y puerto': dict(bote='Bote salvavidas', ballenera='Ballenera a motor', pesquero='Bote de pesca', mercante='Buque mercante', ancla='Ancla', boya='Boya', molinete='Molinete', timon='Rueda de timón', telegrafo_maq='Telégrafo de máquinas', manguera='Manga de ventilación', puerta='Puerta estanca', valvula='Válvula', canos='Cañerías', salvavidas='Salvavidas', soga='Rollo de soga', campana='Campana', muelle='Muelle', faro='Faro', bolsa_x=''),
 'Edificios y mapa': dict(neoclasico='Edificio neoclásico modular', local='Local de dos plantas', capilla='Capilla', iglesia='Iglesia colonial', deposito='Depósito', casamata='Casamata', choza='Choza de troncos', rancho='Rancho sobre pilotes', bolivar='Estatua ecuestre', tanque_agua='Tanque de agua', pozo='Pozo de agua', puentecol='Puente colgante', farola='Farola', postes='Postes con cables', frisa='Caballo de frisa', escombros='Escombros de tejas', crateres='Cráteres', cruces='Cruces y tumbas', reflector='Reflector', bancoplaza='Banco de plaza'),
 'Muebles y objetos': dict(acordeon='Acordeón', barril='Barril', bomba='Bomba de agua de mano', cama='Cama de hospital', escritorio='Escritorio', estufa='Salamandra', farol='Farol de aceite', maquina='Máquina de escribir', papeles='Cartas y sobres', pizarra='Pizarrón', planos='Planos y mapas', radio300='Radio de campaña', radio37='Radio de 1937', registradora='Caja registradora', retratos='Retratos', sacos='Bolsas de arpillera', tambores='Tambores', telefono='Teléfono de campaña', manipulador='Manipulador telegráfico', valija='Valija', viaje='Valijas y viaje', hamaca='Hamaca'),
 'Animales': dict(caballo_criollo='Caballo criollo con silla militar', caballo='Caballo ensillado (base anterior)', mula='Mula de carga', vaca='Vaca', oveja='Oveja', perro='Perro', carpincho='Carpincho', yacare='Yacaré', pinguino='Pingüino', foca='Lobo marino', orca='Orca', gaviotas='Gaviotas'),
 'Naturaleza': dict(arboles='Doce árboles', pinos='Pinos nevados', pindo='Palmera pindó', helecho='Helecho', roca='Roca', rocanieve='Rocas con nieve', montana='Montañas nevadas', paredon='Paredón de roca'),
}
TIPO['Barcos y puerto'].pop('bolsa_x')

cred = (R / OP / 'docs/CREDITOS_MODELOS.md').read_text('utf8'); AUT = {}
for l in cred.splitlines():
    c = [x.strip() for x in re.split(r'(?<!\\)\|', l.strip().strip('|'))]; f = re.match(r'(?:.*`modelos/)?(\w+)\.glb', c[0])
    if f and len(c) > 2: AUT[f[1]] = c[2].split(';')[0]
# las dos primeras tablas de créditos nombran por uso, no por archivo
AUT |= dict(madsen='TastyTony', kar98k='TastyTony', bote='mednios', manguera='Stefan Andolf', puerta='Mayday Academy', telegrafo_maq='alexeyshadrin80', salvavidas='Mostly Quads', manipulador='Grand Rapids Public Museum', valija='alina-lotz', mercante='Ronald_Reagan', soga='Avramania', pinos='Vova Truestory', choza='gecko0307', rocanieve='Creates 3D', montana='Shalmon', trineo='forge_of_fantasy', estufa='CG Nerd', roca='CR!STALLL', arboles='99.Miles', iglesia='DanielGrps', deposito='Ruslan Malovsky', camion38='Libau Media', forda='Libau Media', postes='nicholasmatata2', escombros='Pers Scans', crateres='Blenderust', casamata='Tactical_Beard', gaviotas='vicente betoret ferrero', telefono='Ray Ferric', farol='MatiasMyma', cama='tris.blend')

T, total = [], 0
def tabla(tit, filas, nota='', cab=('Modelo', 'Triángulos', 'Huesos y animaciones', 'Origen', 'Archivo')):
    global total
    if not filas: return
    total += len(filas); T.append(f'\n## {tit} ({len(filas)})\n' + (f'\n{nota}\n' if nota else ''))
    T.append('| ' + ' | '.join(cab) + ' |\n|' + '---|' * len(cab)); T.extend('| ' + ' | '.join(f) + ' |' for f in filas)

arch = subprocess.run(['git', '-C', str(R), 'ls-files', '-co', '--exclude-standard', '*.glb'], capture_output=True, text=True).stdout.split()
mad = [f for f in arch if f.startswith(OP + 'recursos/madsen/')]
if mad: tabla('Madsen argentina y variantes', [(Path(f).stem, *dato(f), 'Base de TastyTony, rehecha', f'`{f}`') for f in mad], 'Detalle, nodos y qué es documentado o ficticio: `operacion-plata/recursos/madsen/LEEME.md`.')
brg = [f for f in arch if f.startswith(OP + 'recursos/breguet_xix/')]
if brg: tabla('Avión Breguet XIX argentino', [(Path(f).stem, *dato(f), 'Base de helijah, rehecha; armas de everlastinggrey y janovich3D', f'`{f}`') for f in brg], 'Nodos, medidas y dudas: `operacion-plata/recursos/breguet_xix/LEEME.md`. Historia: `operacion-plata/docs/BREGUET_XIX.md`.')
mod = {Path(f).stem: f for f in arch if re.fullmatch(OP + r'modelos/\w+\.glb', f)}; visto = set()
for t, d in TIPO.items():
    F = [(n, *dato(mod[k]), AUT.get(k, 'ver créditos'), f'`{mod[k]}`') for k, n in d.items() if k in mod]; visto |= d.keys() & mod.keys(); tabla(t, F)
CIV = [k for k in mod if k.startswith('civil_')]; visto |= set(CIV) | {k for k in mod if k.startswith('tripo_')} | {'civiles_1938'}
tabla('Civiles quietos', [(k[6:].replace('_', ' ').capitalize(), *dato(mod[k]), AUT.get(k, 'ver créditos'), f'`{mod[k]}`') for k in CIV], 'Malla entera, sin esqueleto. `civiles_1938.glb` trae dos cortes livianos de cada uno.')
tabla('Sin clasificar', [(k, *dato(f), AUT.get(k, 'ver créditos'), f'`{f}`') for k, f in mod.items() if k not in visto])

NOM = {}
for g, tit, nota in (('soldados', 'Soldados con esqueleto y movimientos', 'Listos para otro proyecto en cuanto a forma. Algunos movimientos son de Mixamo: no se pueden repartir sueltos.'), ('montevideo', 'Montevideo 1938', ''), ('formosa', 'Formosa 1938', '')):
    J = json.loads((R / M / g / f'{g}.json').read_text('utf8'))
    tabla(tit, [(v.get('nombre', k), *dato(f'{M}{g}/{v["archivo"]}'), 'propio o derivado', f'`{M}{g}/{v["archivo"]}`') for k, v in J.items() if (R / M / g / v['archivo']).exists()], nota)
    vistos = {v['archivo'] for v in J.values()}; tabla(tit + ': otros archivos', [(Path(f).stem, *dato(f), 'ver LEEME', f'`{f}`') for f in arch if f.startswith(f'{M}{g}/') and Path(f).name not in vistos])

P = []
for f, n in (('recursos/equipo_argentino/equipo_argentino.glb', 'Equipo argentino'), ('recursos/equipo_uruguayo/equipo_uruguayo.glb', 'Equipo uruguayo'), ('recursos/equipo_aviador_1927/equipo_aviador_1927.glb', 'Equipo de aviador argentino, 1927'), ('recursos/ruinas/ruinas.glb', 'Ruinas y coberturas'), ('recursos/calle_1938/calle_1938.glb', 'Calle de 1938'), ('recursos/campamento_1938/campamento_1938.glb', 'Campamento'), ('recursos/campo_1939/campo_1939.glb', 'Gente de campo'), ('recursos/rio_1939/rio_1939.glb', 'Río y campamento'), ('recursos/zapadores_1939/zapadores_1939.glb', 'Zapadores'), ('recursos/rancho_tropa_1939/rancho_tropa_1939.glb', 'Rancho de tropa'), ('recursos/civiles_1938/civiles_1938_tripo.glb', 'Civiles de 1938')):
    P += [(f'`{a}`', t, n, f'`{f}`') for a, t in nodos(f) if not a.endswith('_l')]
tabla('Piezas hechas con Tripo', P, 'Cada pieza es un nodo del archivo. Generadas desde tu cuenta y corregidas después.', ('Pieza', 'Triángulos', 'Grupo', 'Archivo'))
tabla('Personajes y equipo propios', [(Path(f).stem.replace('_', ' ').capitalize(), *dato(f), 'propio o derivado, ver LEEME', f'`{f}`') for f in arch if f.startswith(OP + 'recursos/') and f not in mad + brg])
tabla('Armas, soldados y otros de Aethrion', [(Path(f).stem.replace('_', ' ').strip().capitalize(), *dato(f), 'ver `docs/CREDITOS_MODELOS.md`', f'`{f}`') for f in arch if re.match(M + r'(weapons|gai|helmets|soldiers|artillery|environment)/|assets_graphics/', f) and '/fuente/' not in f and '/3p/' not in f and '_prueba' not in f])
tabla('Modelos del corto de Wojtek', [(Path(f).stem.replace('_', ' ').capitalize(), *dato(f), 'ver créditos del corto', f'`{f}`') for f in arch if f.startswith('WOJTEK_SHORT/')])

C = json.loads((R / 'recursos/fps_creator_classic/catalogo.json').read_text('utf8')); G = {}
for x in C: G.setdefault(x['archivo'].split('/')[0], []).append(x)
total += len(C); T.append(f'\n## FPS Creator Classic ({len(C)})\n\nDe Blush Bunny Girl, CC BY 4.0. Sin esqueleto ni animación. Carpeta `recursos/fps_creator_classic/`, con láminas para elegir en `laminas/`.\n')
for g, L in G.items(): T.append(f'- **{g.replace("_", " ").capitalize()} ({len(L)}):** ' + ', '.join(Path(x['archivo']).stem for x in L))

(R / 'docs/inventario/LISTA_3D.md').write_text(f'''# Lista de modelos 3D

{total} modelos y piezas en archivo. No cuenta copias livianas, originales sin limpiar ni planchas enteras. Se rehace con `python3 docs/inventario/lista_3d.py`.

Lo que se arma por código (edificios modulares, trincheras, uniformes, criaturas, barcos) no tiene archivo: está en [INVENTARIO.md](INVENTARIO.md). Autores, enlaces y licencias: `operacion-plata/docs/CREDITOS_MODELOS.md`. Lo que falta: `operacion-plata/docs/TRIPO_FALTANTES.md`.
''' + '\n'.join(T) + '\n', 'utf8')
print(total, 'modelos'); print('\n'.join(l for x in T for l in x.split('\n') if l.startswith('## ')))
