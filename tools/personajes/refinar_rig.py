# -*- coding: utf-8 -*-
"""REFINAR_RIG · corrige esqueleto y pesos de los personajes de Tripo partiendo de los GLB ya armados.

Los crudos de Tripo no están en el repositorio, así que esto no pasa por armar_koruna.py: lee la malla en pose T del GLB
(rig_tpose.py la dejó en 1,80 m, frente +z), vuelve a ubicar articulaciones, recalcula los pesos y agrega huesos livianos.
Geometría, UV, texturas, correas y equipo quedan como estaban; los nombres de los 44 huesos y las anclas eq_* también.

Uso: python3 refinar_rig.py carpeta_original carpeta_salida [carpeta_maestros] [nombres...]
  carpeta_original: GLB de rig_tpose.py (los de antes de este arreglo: «git show dc7d736:<ruta>»)
  carpeta_maestros: de dónde se miden las articulaciones (malla completa); así la copia liviana comparte esqueleto con la maestra.
Es repetible: siempre se parte del original, nunca de una salida anterior. Solo numpy."""
import os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'armas')); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glb_lib import leer_glb, accesor, escribir_glb
from rig_tpose import ss, tres, PADRE

U = lambda v: v / np.linalg.norm(v)
# punta de cada dedo medida por distancia geodésica desde la muñeca: pulgar, índice, medio, anular, meñique (lado izquierdo, derecho)
R = {
    'drunvak': dict(cinto=.965, alto_cinto=.055, axila=(.262, 1.215), hombro_top=(.150, 1.55), menton=1.44, caderas=(.60, .83), rodilla=.43, tobillo=(.06, .15), columna=(1.02, 1.12, 1.16, 1.30), manga=1.05,
        dedos={'Left': [(.781, 1.265, .300), (.898, 1.257, .333), (.930, 1.243, .304), (.950, 1.257, .268), (.954, 1.258, .229)], 'Right': [(-.782, 1.262, .307), (-.907, 1.266, .336), (-.932, 1.247, .301), (-.943, 1.259, .269), (-.961, 1.247, .222)]}, muneca=None, placas=True, faldon='tablas', barba=True),
    'praga_kryger': dict(cinto=1.078, alto_cinto=.035, axila=(.236, 1.315), hombro_top=(.140, 1.545), menton=1.545, caderas=(.78, 1.0), rodilla=.5, tobillo=(.075, .14), columna=(1.12, 1.22, 1.22, 1.35), manga=1.19, bolsas=True, muneca=.708,
        dedos={'Left': [(.780, 1.368, .121), (.889, 1.399, .057), (.898, 1.398, .032), (.886, 1.389, -.005), (.864, 1.385, -.030)], 'Right': [(-.783, 1.373, .122), (-.884, 1.409, .071), (-.891, 1.406, .036), (-.885, 1.376, -.003), (-.865, 1.391, -.041)]}),
    'praga_vetr': dict(cinto=1.078, alto_cinto=.035, axila=(.228, 1.29), hombro_top=(.140, 1.51), menton=1.545, caderas=(.78, 1.0), rodilla=.5, tobillo=(.075, .14), columna=(1.12, 1.22, 1.22, 1.35), manga=1.17, muneca=None,
        dedos={'Left': [(.798, 1.330, .114), (.885, 1.358, .065), (.889, 1.346, .043), (.893, 1.355, .017), (.876, 1.352, -.018)], 'Right': [(-.801, 1.326, .109), (-.885, 1.358, .063), (-.895, 1.351, .051), (-.893, 1.354, .023), (-.878, 1.356, -.009)]}),
    'praga_keller': dict(cinto=1.118, alto_cinto=.035, axila=(.240, 1.335), hombro_top=(.140, 1.56), menton=1.55, caderas=(.78, 1.0), rodilla=.5, tobillo=(.075, .14), columna=(1.15, 1.24, 1.24, 1.36), manga=1.21, muneca=.708, faldon='gaban',
        dedos={'Left': [(.781, 1.423, .086), (.874, 1.466, .036), (.891, 1.454, .009), (.890, 1.465, -.018), (.870, 1.456, -.045)], 'Right': [(-.778, 1.422, .091), (-.874, 1.464, .040), (-.894, 1.464, .002), (-.891, 1.466, -.019), (-.874, 1.462, -.049)]}),
}
EXTRA = {'Faldon_del': 'Hips', 'Faldon_tras': 'Hips', 'Barba': 'Head'}      # no los reconoce clasificar(): los mueve PRAGA_MODELOS con «fino»

def seg(P, a, b):
    """distancia de cada punto al segmento y fracción recorrida"""
    d = b - a; u = np.clip((P - a) @ d / (d @ d), 0, 1); return np.linalg.norm(P - a - u[:, None] * d, axis=1), (P - a) @ d / (d @ d)

def articular(P, J, o):
    """Articulaciones corregidas; P es la malla completa."""
    J = {k: v.copy() for k, v in J.items()}
    for L, s in (('Left', 1), ('Right', -1)):
        A, E, H = J[L + 'Arm'], J[L + 'ForeArm'], J[L + 'Hand']; T = [np.array(t) for t in o['dedos'][L]]; X = P[P[:, 0] * s > .3]
        if o['muneca']:      # la muñeca quedaba hasta 3 cm corrida entre un brazo y otro
            k = X[np.abs(X[:, 0] * s - o['muneca']) < .02]; H = np.array([o['muneca'] * s, *(k[:, 1:].min(0) + k[:, 1:].max(0)) / 2])
        # codo y muñeca al centro del corte perpendicular al hueso
        for _ in range(3):
            for q in ('E', 'H'):
                c = E if q == 'E' else H; d = U(U(E - A) + U(H - E)) if q == 'E' else U(H - E); k = X[(np.abs((X - c) @ d) < .02) & (np.linalg.norm(X - c, axis=1) < .13)]
                a = np.cross(d, [0, 1, 0]); a = U(a); b = np.cross(a, d); m = lambda v: ((k - c) @ v).min() / 2 + ((k - c) @ v).max() / 2
                if len(k) > 6: c = c + a * m(a) + b * m(b)
                if q == 'E': E = c
                else: H = c
        J[L + 'ForeArm'], J[L + 'Hand'] = E, H; f = U(T[2] - H); w = U(np.cross([0, 1, 0], f) * -s); n = np.cross(f, w) * s      # f dedos, w hacia el pulgar, n dorso
        if w[2] < 0: w = -w
        n = np.array([0, 1., 0]) - f * f[1]; n = U(n); la = np.linalg.norm(T[2] - H)
        def sup(p):      # al centro del grosor de la mano
            k = X[np.linalg.norm((X - p) - ((X - p) @ n)[:, None] * n, axis=1) < .016]; return p if len(k) < 3 else p + n * (((k - p) @ n).min() + ((k - p) @ n).max()) / 2
        for q, i, lat in (('Index', 1, .012), ('Middle', 2, 0)):
            b = sup(H + (T[i] - H) * .50 + w * lat); J[L + 'Hand' + q + '1'] = b; J[L + 'Hand' + q + '2'] = b + (T[i] - b) * .46
        b = sup(H + f * la * .13 + w * .026); J[L + 'HandThumb1'] = b; J[L + 'HandThumb2'] = b + (T[0] - b) * .52; J[L + 'ForeArm_twist'] = E * .4 + H * .6
        y = J[L + 'Foot'][1] + .035; k = P[(np.abs(P[:, 1] - y) < .02) & (P[:, 0] * s > .02)]; J[L + 'Foot'][[0, 2]] = (k[:, [0, 2]].min(0) + k[:, [0, 2]].max(0)) / 2      # tobillo bajo el centro de la caña
        for q in ('Arm', 'ForeArm', 'UpLeg', 'Leg'): J[L + q + '_medio'] = J[L + q]
    if o.get('faldon') == 'tablas': J['Faldon_del'] = np.array([0, .885, .165]); J['Faldon_tras'] = np.array([0, .92, -.16])
    if o.get('faldon') == 'gaban': J['Faldon_del'] = np.array([0, 1.02, .10]); J['Faldon_tras'] = np.array([0, 1.02, -.12])
    if o.get('barba'): J['Barba'] = np.array([0, 1.475, .13])
    return J

def pesos(P, tri, J, o, IX):
    W = np.zeros((len(P), len(IX))); x, y, z = P.T; ax = np.abs(x); c0, hc = o['cinto'], o['alto_cinto']
    # brazo: distancia al plano que va de la axila a la punta del hombro (antes dependía sólo de |x| y se llevaba costillas, correas y bolsas)
    (xa, ya), (xt, yt) = o['axila'], o['hombro_top']; t = U(np.array([xt - xa, yt - ya])); nn = np.array([t[1], -t[0]]); d = (ax - xa) * nn[0] + (y - ya) * nn[1]; k = np.clip((y - ya) / (yt - ya), 0, 1); d = np.where(y > yt, np.minimum(d, ax - xt), d)
    brazo = ss(-.035 - .035 * k, .05 + .035 * k, d) * np.maximum(ss(o['manga'] - .06, o['manga'] + .02, y), ss(.33, .36, ax) * (y > .95)) * (1 - ss(yt - .02, yt + .03, y) * (ax < .22)); tronco, bm, bh = tres(brazo)
    pierna = 1 - ss(*o['caderas'], y)
    if o.get('faldon') == 'tablas': tab = (ax < .125) & ((z > .10) | (z < -.135)) & (y > .60) & (y < c0 - .02); pierna = np.where(tab, 0, pierna)
    ph, pm, pp = tres(pierna)
    s0, s1, s2, s3 = o['columna']; cad = 1 - ss(c0 - hc - .09, c0 - hc, y); e1 = 1 - ss(c0 + hc, max(s1, c0 + hc + .08), y); e2 = 1 - ss(s2, s3, y)
    # cabeza: por delante manda la mandíbula y no la altura del cuello
    me = o['menton']; fr = ss(.03, .08, z) * (ax < .13); cy = 1.5; ca = np.maximum(ss(1.515, 1.585, y), fr * ss(me - .012, me + .02, y)); cu = np.maximum(ss(1.455, 1.53, y) * (ax < .16), ca) if o.get('barba') else np.maximum(ss(1.475, 1.535, y), ca)
    hombro = ss(.03, .15, ax) * ss(ya - .04, ya + .12, y) * (1 - cu) * .75
    for n, w in {'Hips': cad, 'Spine': (1 - cad) * e1, 'Spine1': (1 - e1) * e2, 'Spine2': (1 - e2) * (1 - cu) * (1 - hombro), 'Neck': cu * (1 - ca), 'Head': ca}.items(): W[:, IX[n]] += w * tronco * ph
    r = o['rodilla']; ta0, ta1 = o['tobillo']
    for L, s in (('Left', 1), ('Right', -1)):
        a = lambda n, w: W.__setitem__((slice(None), IX[L + n]), W[:, IX[L + n]] + w); sx = x * s; m = sx > 0
        A, E, H = J[L + 'Arm'], J[L + 'ForeArm'], J[L + 'Hand']; du, df = U(E - A), U(H - E); a('Shoulder', (1 - e2) * (1 - cu) * hombro * tronco * ph * m)
        f0, fm, f1 = tres(ss(-.07, .07, (P - E) @ U(du + df))); h = ss(-.028, .022, (P - H) @ df); tw = ss(.22, .92, (P - E) @ df / np.linalg.norm(H - E)); b = bh * m
        a('Arm_medio', bm * m); a('Arm', b * f0); a('ForeArm_medio', b * fm); a('ForeArm', b * f1 * (1 - h) * (1 - tw)); a('ForeArm_twist', b * f1 * (1 - h) * tw); hw = b * h
        # dedos: cada vértice va con el dedo más cercano y dobla según su propio largo
        T = [np.array(t) for t in o['dedos'][L]]; f = U(T[2] - H); la = np.linalg.norm(T[2] - H); mid = J[L + 'HandMiddle1']; b1, b2 = J[L + 'HandThumb1'], J[L + 'HandThumb2']; dt, ut = seg(P, b1 + (b2 - b1) * .25, T[0]); D, Q = [], []
        wl = J[L + 'HandIndex1'] - mid
        for i, base in ((1, J[L + 'HandIndex1']), (2, mid), (3, mid - wl * .9), (4, mid - wl * 1.8)): q, v = seg(P, base, T[i]); D.append(q); Q.append(v)
        D = np.array(D); Q = np.array(Q); g = D.argmin(0); v = np.take_along_axis(Q, g[None], 0)[0]; dm = D.min(0); pul = ss(-.006, .008, dm - dt) * ss(-.02, .22, ut); ded = ss(-.16, .16, v) * (1 - pul); d2 = ss(.32, .60, v); p2 = ss(.30, .56, ut)
        a('HandThumb1', hw * pul * (1 - p2)); a('HandThumb2', hw * pul * p2)
        for n, e in (('Index', g == 0), ('Middle', g > 0)): a('Hand' + n + '1', hw * ded * e * (1 - d2)); a('Hand' + n + '2', hw * ded * e * d2)
        a('Hand', hw * (1 - pul - ded))
        an = .10 if o.get('faldon') == 'gaban' else .035; lt = ss(-an, an, sx) * tronco; K = J[L + 'Leg']; q = 1 - ss(r - .075, r + .075, y); tb = 1 - ss(ta0, ta1, y); zt = J[L + 'ToeBase'][2]; pu = ss(zt - .025, zt + .025, z) * tb
        if o.get('faldon') == 'gaban': q = q * (1 - ss(.085, .115, np.hypot(x - K[0], z - K[2])) * ss(.30, .36, y) * .8)
        r0, rm, r1 = tres(q); a('UpLeg_medio', pm * lt); a('UpLeg', pp * lt * r0); a('Leg_medio', pp * lt * rm); a('Leg', pp * lt * r1 * (1 - tb)); a('Foot', pp * lt * r1 * tb * (1 - pu)); a('ToeBase', pp * lt * r1 * tb * pu)
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    # soldar costuras de UV y suavizar sobre la malla
    _, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.reshape(-1); n = inv.max() + 1; ct = np.bincount(inv, minlength=n)[:, None]; junta = lambda M: (lambda V: (np.add.at(V, inv, M), V / ct)[1])(np.zeros((n, M.shape[1])))
    e = inv[tri]; Ed = np.unique(np.sort(np.concatenate([e[:, [0, 1]], e[:, [1, 2]], e[:, [2, 0]]]), 1), axis=0); gr = np.maximum(np.bincount(Ed.ravel(), minlength=n)[:, None], 1)
    def suave(V, k, f=.5):
        for _ in range(k): B = np.zeros_like(V); np.add.at(B, Ed[:, 0], V[Ed[:, 1]]); np.add.at(B, Ed[:, 1], V[Ed[:, 0]]); V = (1 - f) * V + f * B / gr
        return V
    V = suave(junta(W), 3); Pv = junta(P); x, y, z = Pv.T; ax = np.abs(x)
    def rigido(m, w, borde=1):
        """los vértices de la máscara pasan a un solo juego de pesos: la pieza gira entera, sin estirarse"""
        nonlocal V
        m = suave(m.astype(float)[:, None], borde) if borde else m.astype(float)[:, None]; m = np.maximum(m, 0); f = np.zeros(V.shape[1])
        for q, v in w.items(): f[IX[q]] = v
        V = V * (1 - m) + f * m
    # cinturón y lo que cuelga de él: el cuero no se estira
    rigido((np.abs(y - c0) < hc) & (ax < .27), {'Spine': 1}, 0)
    if o.get('bolsas'): rigido((ax > .205 + np.clip(1.05 - y, 0, .2) * .16) & (y > .89) & (y < 1.14), {'Spine': 1}, 0)
    if o.get('placas'):
        for L, s in (('Left', 1), ('Right', -1)): sx = x * s; rigido((sx > .138 + np.clip(y - 1.47, 0, 1) * .5) & (sx < .37) & (y < 1.575) & (y > 1.345) & (y > 1.37 + (sx - .29) * 1.3), {L + 'Arm_medio': .65, L + 'Shoulder': .35}, 0)      # hombreras
        for L, s in (('Left', 1), ('Right', -1)):
            sx = x * s; rigido((sx > .185) & (y > .665) & (y < .90) & (sx > .20 + (.85 - y) * .16), {'Hips': .62, L + 'UpLeg_medio': .38}, 0)      # escarcelas y bolsa
            K = J[L + 'Leg']; rigido((np.abs(y - .465) < .058) & (z > .055) & (sx > .08), {L + 'Leg_medio': 1}, 0)      # rodilleras
    fd = o.get('faldon')
    if fd == 'tablas':
        for q, m in (('Faldon_del', (ax < .125) & (z > .10)), ('Faldon_tras', (ax < .125) & (z < -.135))): t = (m & (y > .60)) * (1 - ss(J[q][1] - .06, J[q][1] + .01, y)); f = np.zeros(V.shape[1]); f[IX[q]] = 1; V = V * (1 - t[:, None]) + f * t[:, None]
    if fd == 'gaban':
        for q, sg in (('Faldon_del', 1), ('Faldon_tras', -1)): t = (y > .40) * (1 - ss(.70, .98, y)) * ss(.02, .10, z * sg) * (1 - ss(.05, .20, ax)) * .5; f = np.zeros(V.shape[1]); f[IX[q]] = 1; V = V * (1 - t[:, None]) + f * t[:, None]
    if o.get('barba'): t = (ax < .125) * ss(.05, .10, z) * (1 - ss(1.42, 1.485, y)) * ss(1.30, 1.34, y) * ss(.115, .135, z + (1.42 - y) * -.15); f = np.zeros(V.shape[1]); f[IX['Barba']] = 1; V = V * (1 - t[:, None]) + f * t[:, None]
    return V[inv]

def cuatro(W):
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w[w < .012] = 0; w /= w.sum(1, keepdims=True); o[w == 0] = 0; return o.astype(np.uint8), w.astype(np.float32)

def leer(ruta):
    j, b = leer_glb(ruta); hu = j['skins'][0]['joints']; nom = [j['nodes'][i]['name'].split(':')[1] for i in hu]; par = {c: i for i, n in enumerate(j['nodes']) for c in n.get('children', [])}; J = {}
    for i, n in zip(hu, nom): J[n] = np.array(j['nodes'][i]['translation'], float) + (J[j['nodes'][par[i]]['name'].split(':')[1]] if par[i] in hu else 0)
    return j, b, nom, J

def refinar(ent, sal, o, maestro):
    j, b, nom, J0 = leer(ent); _, _, _, Jm = leer(maestro) if maestro != ent else (0, 0, 0, J0); jm, bm = leer_glb(maestro); at = lambda j, b, m, k: accesor(j, b, j['meshes'][m]['primitives'][0]['attributes'][k])
    J = articular(at(jm, bm, 0, 'POSITION').astype(float), Jm, o); nuevos = [k for k in EXTRA if k in J]; nom2 = nom + nuevos; IX = {n: i for i, n in enumerate(nom2)}; hu = j['skins'][0]['joints']; padre = {**PADRE, **EXTRA}
    N = j['nodes']; nodo = {n: i for n, i in zip(nom, hu)}
    # las anclas conservan su lugar en el mundo; la espada del drunvak la acomoda al puño PRAGA_MODELOS con «fino»
    ancla = {c: (n, J0[n] + np.array(N[c].get('translation', [0, 0, 0]))) for n, i in nodo.items() for c in N[i].get('children', []) if N[c]['name'].startswith('eq_')}
    for k in nuevos: N.append({'name': 'mixamorig:' + k}); nodo[k] = len(N) - 1; hu.append(nodo[k]); N[nodo[padre[k]]].setdefault('children', []).append(nodo[k])
    for n, i in nodo.items(): N[i]['translation'] = (J[n] - (J[padre[n]] if padre[n] else 0)).tolist()
    for c, (n, p) in ancla.items(): N[c]['translation'] = (p - J[n]).tolist()
    # datos nuevos: pesos por malla y matrices inversas
    F = np.float32; nuevo = {}; P = at(j, b, 0, 'POSITION').astype(float); tri = accesor(j, b, j['meshes'][0]['primitives'][0]['indices']).reshape(-1, 3).astype(int); W = pesos(P, tri, J, o, IX); a = j['meshes'][0]['primitives'][0]['attributes']; nuevo[a['JOINTS_0']], nuevo[a['WEIGHTS_0']] = cuatro(W)
    for m in range(1, len(j['meshes'])):      # correas: copian el cuerpo sin brazo; las que iban enteras a un hueso quedan igual
        Q = at(j, b, m, 'POSITION').astype(float); I = at(j, b, m, 'JOINTS_0').astype(int); w0 = at(j, b, m, 'WEIGHTS_0'); D = np.zeros((len(Q), len(nom2))); np.add.at(D, (np.arange(len(Q))[:, None], I), w0); una = D.max(1) > .999
        ce = np.argsort(((Q[:, None] - P[None]) ** 2).sum(2), 1)[:, :4]; w = W[ce].mean(1)
        for L in ('Left', 'Right'): w[:, IX[L + 'Shoulder']] += w[:, IX[L + 'Arm']] + w[:, IX[L + 'Arm_medio']] * .6; w[:, IX[L + 'Arm']] = 0; w[:, IX[L + 'Arm_medio']] *= .4
        w[una] = D[una]; a = j['meshes'][m]['primitives'][0]['attributes']; nuevo[a['JOINTS_0']], nuevo[a['WEIGHTS_0']] = cuatro(w)
    inv = np.tile(np.eye(4, dtype=F), (len(nom2), 1, 1))
    for n, i in IX.items(): inv[i, 3, :3] = -J[n]
    ib = j['skins'][0]['inverseBindMatrices']; nuevo[ib] = inv.reshape(-1, 16)
    # se reescribe el binario vista por vista: lo demás pasa tal cual
    dueno = {}; ac = j['accessors']; bv = j['bufferViews']; datos = []
    for i, c in enumerate(ac): dueno.setdefault(c['bufferView'], []).append(i)
    acc = {i: (nuevo[i] if i in nuevo else accesor(j, b, i)) for i in range(len(ac))}; imgs = {im['bufferView'] for im in j.get('images', [])}; nbv, tro, off = [], [], 0
    def mete(by, tgt=None):
        nonlocal off
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(by)}
        if tgt: v['target'] = tgt
        nbv.append(v); by += b'\0' * (-len(by) % 4); tro.append(by); off += len(by); return len(nbv) - 1
    idx = {m['primitives'][0]['indices'] for m in j['meshes']}
    for i, c in enumerate(ac):
        d = acc[i]; c.pop('byteOffset', None); c['count'] = len(d); c['componentType'] = {np.dtype(np.uint8): 5121, np.dtype(np.uint16): 5123, np.dtype(np.uint32): 5125, np.dtype(F): 5126}[d.dtype]; c['bufferView'] = mete(d.tobytes(), None if i == ib else 34963 if i in idx else 34962)
        if i in nuevo and 'min' in c: del c['min'], c['max']
    for im in j.get('images', []): v = bv[im['bufferView']]; o0 = v.get('byteOffset', 0); im['bufferView'] = mete(b[o0:o0 + v['byteLength']])
    j['bufferViews'] = nbv; j['asset'] = {'version': '2.0', 'generator': 'rig_tpose.py + refinar_rig.py'}; escribir_glb(sal, j, tro)
    print(os.path.basename(sal), len(nom2), 'huesos,', len(P), 'vértices,', os.path.getsize(sal) // 1024, 'kB'); return J, W

if __name__ == '__main__':
    e, s = sys.argv[1:3]; ma = sys.argv[3] if len(sys.argv) > 3 and os.path.isdir(sys.argv[3]) else e; q = [n for n in sys.argv[3:] if n in R] or list(R)
    for n in q: refinar(os.path.join(e, n + '.glb'), os.path.join(s, n + '.glb'), R[n], os.path.join(ma, n + '.glb'))
