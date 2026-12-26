#!/usr/bin/env python3
"""Traza de Colonia del Sacramento para la misión «Pathfinder»: calles, costa y manzanas sacadas de OpenStreetMap (© OpenStreetMap contributors, ODbL 1.0).
   python3 tools/colonia_osm.py MAPA.osm > src/12c_colonia_osm.js     MAPA.osm: https://www.openstreetmap.org/api/0.6/map?bbox=-57.8555,-34.4765,-57.8395,-34.4655
   Es la planta de hoy: sirve para el casco (calles que no cambiaron) y para el damero; lo que NO es de 1938 se saca acá abajo, en FUERA. Ver HISTORICAL_AUDIT.md.
   Metros desde (-34.4722, -57.8515); x al este, z al sur (el norte es -z)."""
import sys, math, json, xml.etree.ElementTree as ET
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import unary_union, polygonize, linemerge
r = ET.parse(sys.argv[1]).getroot(); N = {n.get('id'): (float(n.get('lat')), float(n.get('lon'))) for n in r.iter('node')}; la, lo, K = -34.4722, -57.8515, 111320
P = lambda i: ((N[i][1] - lo) * K * math.cos(math.radians(la)), -(N[i][0] - la) * K)
Z = box(-240, -345, 432, 160); ed, cos, cal = [], [], []
for w in r.iter('way'):
    t = {q.get('k'): q.get('v') for q in w.findall('tag')}; L = [P(q.get('ref')) for q in w.findall('nd') if q.get('ref') in N]
    if len(L) < 2: continue
    if 'building' in t and len(L) > 3: g = Polygon(L).buffer(0); ed.append(g) if g.intersects(Z) and g.area > 12 else None
    elif t.get('natural') == 'coastline': cos.append(LineString(L))
    elif t.get('highway') in ('residential', 'pedestrian', 'living_street', 'unclassified', 'tertiary', 'secondary', 'primary') and LineString(L).intersects(Z): cal.append((t.get('name'), LineString(L).intersection(Z)))
# lo que no existía: el Portón de Campo y la muralla reconstruidos (1968-71), la escollera deportiva, la terminal y sus galpones
FUERA = unary_union([box(80, 34, 128, 120), box(-40, -420, -245, -330), box(300, 96, 600, 400)])
ed = [g for g in ed if not FUERA.contains(g.centroid)]
C = linemerge(cos); C = list(C.geoms) if hasattr(C, 'geoms') else [C]; marco = box(-300, -420, 470, 260)
tierra = max(polygonize(unary_union([marco.exterior] + [c for c in C])), key=lambda g: g.contains(Point(200, -100)) * g.area)
# las escolleras finas se borran abriendo y cerrando la figura
tierra = tierra.buffer(-14).buffer(14); tierra = max(tierra.geoms, key=lambda g: g.area) if hasattr(tierra, 'geoms') else tierra; tierra = tierra.simplify(1.6)
A = {'de los Suspiros': 'Ansina', 'De los Suspiros': 'Ansina'}   # el nombre de 1938 según la investigación
calles = []
for n, g in cal:
    for q in (g.geoms if hasattr(g, 'geoms') else [g]):
        if q.length > 6 and tierra.buffer(3).contains(q.centroid): calles.append((A.get(n, n), q.simplify(.8)))
ancho = lambda n: 9.6 if n == 'Avenida General Flores' else 5.4
red = unary_union([q.buffer(ancho(n) / 2, cap_style=2) for n, q in calles])
M = unary_union([g.buffer(.7, join_style=2) for g in ed]).buffer(-.7, join_style=2).difference(red).intersection(tierra.buffer(-3)); M = [g for g in (M.geoms if hasattr(M, 'geoms') else [M]) if g.area > 26 and g.intersects(Z)]
# lugar para la iglesia (va con su modelo) y para el muelle; el baldío de hoy al norte de la avenida se completa con frentes inventados (última lista, 'relleno')
SACA = unary_union([box(80, -146, 103, -110), box(-34, -330, -12, -290)]); M = [q for g in M for q in (lambda d: d.geoms if hasattr(d, 'geoms') else [d])(g.difference(SACA)) if q.area > 26]
M = [g.simplify(.9) for g in M]; M = [g for g in M if g.is_valid and g.geom_type == 'Polygon']
REL = [Polygon([(61, -184), (91, -184.6), (91, -196), (60, -195)]), Polygon([(111, -185.2), (175, -187), (175, -199), (111, -197)])]
def partes(g, a): return [q.simplify(.25) for q in (g.geoms if hasattr(g, 'geoms') else [g]) if q.geom_type == 'Polygon' and q.area > a]
ocup = unary_union(M + REL); av = unary_union([q.buffer(5, cap_style=2, join_style=2) for n, q in calles if n == 'Avenida General Flores']); vieja = unary_union([q.buffer(2.9, join_style=2) for n, q in calles if n != 'Avenida General Flores']).difference(av)
zona = tierra.buffer(-2).intersection(box(-240, -345, 372, 160)); av, vieja = av.intersection(zona), vieja.intersection(zona); toda = unary_union([av, vieja])
ver = unary_union([av.buffer(4.6, join_style=2), vieja.buffer(3.4, join_style=2)]).difference(toda.buffer(.02)).difference(ocup).intersection(zona)
q = lambda c: [round(v * 10) for p in list(c.coords)[:-1] for v in p]; l = lambda c: [round(v * 10) for p in c.coords for v in p]
J = lambda o: json.dumps(o, separators=(',', ':'), ensure_ascii=False)
print("/* COLONIA · planta de la ciudad en decímetros, generada por tools/colonia_osm.py. © OpenStreetMap contributors, ODbL 1.0 (openstreetmap.org/copyright).\n   costa; calles [nombre, puntos]; manzanas [contorno, patios…]. x al este, z al sur */\n'use strict';")
pol = lambda g: [q(g.exterior)] + [q(h) for h in g.interiors if Polygon(h).area > 1]
print('const COLO = { costa: %s, calles: %s, manz: %s, relleno: %s, avenida: %s, piedra: %s, vereda: %s };' % (J(q(tierra.exterior)), J([[n or '', l(g)] for n, g in calles]), J([[q(g.exterior)] + [q(h) for h in g.interiors if Polygon(h).area > 60] for g in M]), J([[q(g.exterior)] for g in REL]), J([pol(g) for g in partes(av, 4)]), J([pol(g) for g in partes(vieja, 4)]), J([pol(g) for g in partes(ver, 1.5)])))
print(len(ed), 'edificios', len(M), 'manzanas', sum(len(g.exterior.coords) for g in M), 'lados', sum(g.exterior.length for g in M), 'm de frente', tierra.area, file=sys.stderr)
