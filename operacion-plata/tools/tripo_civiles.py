#!/usr/bin/env python3
"""Cuatro civiles de 1938 (Tripo, una sola generación) -> modelos/tripo_civiles.glb, para DESFILE.civil y DESFILE.gentio.
   1) MESHOPT=<carpeta de meshoptimizer> node tools/plancha_leer.cjs ../recursos/civiles_1938/plancha_original.glb DIR
   2) MESHOPT=<carpeta de meshoptimizer> python3 tools/tripo_civiles.py DIR [salida.glb]
   Qué hace: separa a las personas; saca los mechones en forma de argolla; parte y alisa cabeza y manos; marca los dedos del nene; le da a cada cara un lugar propio en la textura
   (franja de abajo, 512 x 512 por cara) y la pinta (tools/tripo_caras.py); emprolija la piel; saca un corte liviano (_l) que respeta las costuras (tools/tripo_corte.mjs).
   Los pies en y = 0 y la mirada a +z. Anota escala y cuello en assets/tripo.json, salvo que se pida otra salida."""
import json, os, struct, subprocess, sys, tempfile, numpy as np
from io import BytesIO
from PIL import Image
from scipy.spatial import cKDTree
from tripo_malla import *
import tripo_caras as TC
A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = sys.argv[1]; SAL = sys.argv[2] if len(sys.argv) > 2 else A + '/modelos/tripo_civiles.glb'
QUIEN = {'tr_joven': (.381, 1.64), 'tr_senora': (.122, 1.60), 'tr_nene': (-.092, 1.36), 'tr_obrero': (-.342, 1.75)}   # z en la plancha y alto en metros
if not os.path.exists(os.environ.get('MESHOPT', '') + '/package.json') and '--malla' not in sys.argv: sys.exit('falta MESHOPT=<carpeta del paquete meshoptimizer>')
LIVIANO = 5000; MUNECA = {'tr_joven': .87, 'tr_senora': .80, 'tr_nene': .66, 'tr_obrero': .90}
T0 = np.asarray(Image.open(D + '/tex.png').convert('RGB')).astype('f4') / 255; LADO = T0.shape[0]; TIRA = 512
# mechones sueltos: recorridos (cm) y radio. «caja»: x, y, z mínimos y máximos
MECHA = {'tr_joven': [(.78, [(-9.1, 149.6, -12.2), (-9.7, 149.4, -11), (-10.2, 149.1, -10), (-10.4, 149.1, -8.9), (-10.7, 149.1, -7), (-10.6, 149.4, -5.2), (-10.1, 150.1, -3.7), (-9.8, 150.5, -2.9), (-9.2, 150.9, -2), (-8.3, 151.2, -1), (-7.9, 151.5, -.2)])],
         'tr_senora': [(.62, [(9, 142.9, -.4), (9.2, 143.1, .4), (9, 143.4, 1.2), (8.8, 143.7, 1.9), (8.3, 144.05, 2.35)]), (.6, [(-7.6, 143.4, 3.7), (-7.8, 142.9, 3.3), (-8.2, 142.5, 2.6)])]}
CAJA = {'tr_joven': [(8.25, 151.3, -6.2, 12, 152.85, -1.2)]}
def sin_mechas(k, V, F, At):
    s = np.zeros(len(V), bool); q = V * 100
    for r, L in MECHA.get(k, []):
        L = np.array(L, float)
        for a, b in zip(L[:-1], L[1:]): t = np.clip(((q - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)[:, None]; s |= np.linalg.norm(q - a - t * (b - a), axis=1) < r
    for c in CAJA.get(k, []): s |= (q > c[:3]).all(1) & (q < c[3:]).all(1)
    if not s.any(): return V, F, At, np.zeros(len(V))
    cerca = cKDTree(V[s]); V, F, At, n = quita(V, F, At, s); c = trozos(F, len(V)); m = np.bincount(c).argmax(); f = c[F[:, 0]] == m; v, F = np.unique(F[f], return_inverse=True); V = V[v]; At = At[f]; print('  ', k, 'mechones: tapones', n, 'puntos sacados', s.sum())
    return V, F.reshape(-1, 3), At, ss(.02, .006, cerca.query(V)[0])
def piel_de(c, tope=9., sombra=False):
    """0..1: qué tan piel es un color (naranja, ni muy oscuro ni gris). tope: rojo sobre verde a partir del cual es pelo; sombra: acepta también la piel oscura"""
    r, g, b = c[..., 0], c[..., 1], c[..., 2]; q = r / np.maximum(g, .01)
    if sombra: return ss(.05, .12, r - b) * ss(.16, .27, r) * ss(1.05, 1.15, q) * ss(tope + .12, tope, q)
    return ss(tope + .12, tope, q) * ss(.05, .13, r - g) * ss(.14, .26, r - b) * ss(.38, .5, r) * ss(1.05, 1.18, r / np.maximum(g, .01))
# el nene vino con las manos como mitones: tres surcos por mano. z (cm) de cada surco en el nudillo (y = .565) y en la punta (y = .5)
SURCO = {-1: [(3.0, 2.8), (1.25, 1.1), (-.5, -.45)], 1: [(3.3, 2.6), (1.6, 1.2), (-.2, -.25)]}
def surco(V):
    """distancia en z al surco más cercano (con signo), de qué surco se trata y cuánto manda (0 en el dorso y en el pulgar)"""
    t = np.clip((.565 - V[..., 1]) / .065, 0, 1.2); d = np.full(V.shape[:-1], 9.)
    for l in (-1, 1):
        for a, b in SURCO[l]: e = V[..., 2] - (a + (b - a) * t) / 100; d = np.where((np.sign(V[..., 0]) == l) & (np.abs(e) < np.abs(d)), e, d)
    return d, ss(.572, .555, V[..., 1]) * (np.abs(V[..., 0]) > .12) * ~((np.abs(V[..., 0]) < .167) & (V[..., 1] > .535))
def dedos(V, F, At, man):
    V = V.copy(); d, m = surco(V); V[:, 2] -= np.where((np.abs(d) < .0009) & (m * man > .02), d, 0); dd = lambda i: surco(V[i])
    def corta(a, b): x, y = dd(a), dd(b); return (np.minimum(x[1], y[1]) * np.minimum(man[a], man[b]) > .02) & (x[0] * y[0] < 0) & (np.minimum(abs(x[0]), abs(y[0])) > 1e-5) & (abs(x[0] - y[0]) < .012)
    n = len(V); V, F, At = parte(V, F, At, corta, 0, lambda a, b: abs(dd(a)[0]) / (abs(dd(a)[0]) + abs(dd(b)[0]))); man = np.r_[man, np.ones(len(V) - n)]; d, m = surco(V); m = m * man
    V = V - normales(V, F) * (m * (.0024 * np.exp(-(d / .0022) ** 2) - .0005 * np.exp(-((np.abs(d) - .008) / .004) ** 2)))[:, None]; return alisa(V, F, m * .6, 2), F, At, man
PERS = {}; L0 = lee(D)
for k, (z, al) in QUIEN.items():
    V, F, U, N = min(L0, key=lambda m: abs((m[0][:, 2].min() + m[0][:, 2].max()) / 2 - z)); s = al / np.ptp(V[:, 1]); R = lambda q: np.stack([-q[..., 2], q[..., 1], q[..., 0]], -1); V = R(V) * s; N = R(N); V[:, 1] -= V[:, 1].min(); pie = V[V[:, 1] < .12 * al]; V -= [(pie[:, 0].min() + pie[:, 0].max()) / 2, 0, (pie[:, 2].min() + pie[:, 2].max()) / 2]
    b = min((np.ptp(V[np.abs(V[:, 1] - y) < .008 * al][:, 0]), y) for y in np.arange(.8, .9, .005) * al)[1]; an = V[np.abs(V[:, 1] - b) < .012 * al]; cu = [round(float(x), 3) for x in (b, (an[:, 2].min() + an[:, 2].max()) / 2, al - b, (an[:, 0].min() + an[:, 0].max()) / 2)]
    At = np.concatenate([U, N], 2); V, F, At, pelo = sin_mechas(k, V, F, At); n0 = len(F)
    def zonas(V, F, At):
        p = np.zeros(len(V)); np.maximum.at(p, F.ravel(), piel_de(toma(T0, At[..., 0], At[..., 1]), TC.CARA[k].get('pelirrojo', 9)).ravel()); cab = ss(cu[0] - .015, cu[0] + .02, V[:, 1])
        # manos: los trozos que quedan sueltos al cortar la persona a la altura de la muñeca
        c = toma(T0, At[..., 0], At[..., 1]); tibio = np.zeros(len(V)); np.maximum.at(tibio, F.ravel(), (c[..., 0] - c[..., 2]).ravel()); ba = (V[:, 1] < MUNECA[k]) & ((tibio > .1) | (k in ('tr_nene', 'tr_obrero'))); g = F[ba[F].all(1)]; c = trozos(g, len(V)); man = np.zeros(len(V))
        for h in np.unique(c[g[:, 0]]):
            v = c == h
            if v.sum() > 60 and abs(V[v, 0].mean()) > .13: man[v] = 1
        return p, cab, man * ss(MUNECA[k], MUNECA[k] - .02, V[:, 1])
    p, cab, man = zonas(V, F, At); V = alisa(V, F, pelo, 25, .5, -.5) if pelo.any() else V
    CARA = TC.CARA[k]; x0, zc = CARA['eje']; yb, yt = CARA['alto']
    def marca(largo_cara, largo_cab, largo_mano):
        def f(a, b):
            m = (V[a] + V[b]) / 2; l = np.linalg.norm(V[a] - V[b], axis=1); fr = (m[:, 2] > zc) & (m[:, 1] > yb - .02) & (m[:, 1] < yt) & (np.minimum(p[a], p[b]) > .3)
            return ((np.minimum(man[a], man[b]) > .5) & (l > largo_mano)) | (np.minimum(cab[a], cab[b]) > .5) & (l > np.where(fr, largo_cara, largo_cab))
        return f
    pares = [(.0085, .016, .011), (.007, .9, .9)] if k != 'tr_nene' else [(.008, .014, .010), (.006, .9, .0075)]
    for t in pares: V, F, At = parte(V, F, At, marca(*t)); p, cab, man = zonas(V, F, At)
    if k == 'tr_nene':
        fina = lambda a, b: (surco((V[a] + V[b]) / 2)[1] * np.minimum(man[a], man[b]) > .1) & (np.linalg.norm(V[a] - V[b], axis=1) > .0052)
        for _ in range(2): V, F, At = parte(V, F, At, fina); p, cab, man = zonas(V, F, At)
    V = alisa(V, F, np.maximum(cab * CARA.get('alisa', .6), man * .5), CARA.get('vueltas', 2))
    for x, y, z, r, n in CARA.get('plancha', []): V = alisa(V, F, ss(r, r * .4, np.linalg.norm(V * 100 - [x, y, z], axis=1)), n)   # facetas puntuales
    if k == 'tr_nene': V, F, At, _ = dedos(V, F, At, man); p, cab, man = zonas(V, F, At)
    # dónde gira la cabeza en el juego: el sombreador reparte el giro entre cu - 3 cm y cu + 4,5 cm, así que esa franja va entre el cuello de la ropa y la boca: más arriba tuerce la boca, más abajo arrastra la ropa (probado a 60 grados). x y z: el centro del cuello
    me = CARA['menton']; ba = CARA.get('giro', .019); w = V[(p > .4) & (V[:, 1] > me - .035) & (V[:, 1] < me - .004) & (np.abs(V[:, 0]) < .09) & (V[:, 2] < .07)]; giro = [round(me - ba, 3), round(float(np.percentile(w[:, 2], [2, 98]).mean()), 3), round(al - me + ba, 3), round(float(np.percentile(w[:, 0], [2, 98]).mean()), 3)]
    PERS[k] = dict(giro=giro, V=V, F=F, U0=At[..., :2], N0=unit(At[..., 2:]), man=man, cab=cab, p=p, cu=cu, al=al, n0=n0); tm = lambda q: (q[F].min(1) > .5).sum(); print(k, 'triángulos', n0, '->', len(F), '(cabeza', tm(cab), 'manos', tm(man), ') giro', giro)
if '--malla' in sys.argv: import pickle; pickle.dump(PERS, open(D + '/pers.pkl', 'wb')); sys.exit()
# --- lugar propio para cada cara: proyección en cilindro alrededor del eje de la cabeza, en la franja nueva de abajo
AN, AL = LADO, LADO + TIRA; ESC = {}
for n, (k, q) in enumerate(PERS.items()):
    V, F = q['V'], q['F']; c = TC.CARA[k]; (x0, zc), (yb, yt) = c['eje'], c['alto']; th = np.arctan2(V[:, 0] - x0, V[:, 2] - zc); UV = np.stack([th * .075, V[:, 1] + .25 * (V[:, 2] - zc)], 1); t = UV[F]; e1, e2 = t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]; ar = (e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]) / np.maximum(np.linalg.norm(cara_n(V, F), axis=1), 1e-12)
    y = V[F][:, :, 1].mean(1); si = (ar > .22) & (np.abs(th[F]).max(1) < 1.28) & (y > yb) & (y < yt) & ((q['p'][F].mean(1) > .3) | TC.nucleo(k, V[F].mean(1)))
    ed = np.sort(np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2), 1); _, ei = np.unique(ed, axis=0, return_inverse=True); ei = ei.reshape(-1, 3)
    for _ in range(4): cu_ = np.bincount(ei[si].ravel(), minlength=ei.max() + 1); si |= (ar > .12) & ((cu_[ei] > 0).sum(1) >= 2)   # tapa huequitos
    tc = trozos(np.r_[F[si]], len(V))[F[:, 0]]; tc[~si] = -1; g = np.bincount(tc[si]).argmax(); si = tc == g
    lo, hi = UV[F[si]].reshape(-1, 2).min(0), UV[F[si]].reshape(-1, 2).max(0); lx = max(-lo[0], hi[0]); es = min((TIRA - 14) / (2 * lx), (TIRA - 14) / (hi[1] - lo[1])); X = np.stack([TIRA / 2 + UV[:, 0] * es, TIRA / 2 - (UV[:, 1] - (lo[1] + hi[1]) / 2) * es], 1)
    # si dos triángulos caen en el mismo lugar queda el de afuera; el otro sigue con su textura vieja
    idd, mk = raster(X[F[si]], np.repeat(np.where(si)[0][:, None, None], 3, 1).astype('f8'), TIRA, TIRA, np.hypot(V[:, 0] - x0, V[:, 2] - zc)[F[si]]); vis = np.bincount(np.round(idd[mk][:, 0]).astype(int), minlength=len(F)); ta = np.abs(ar * np.linalg.norm(cara_n(V, F), axis=1) / 2) * es * es; tapado = si & (vis < .55 * ta - 2); si &= ~tapado
    U = q['U0'] * [1, LADO / AL]; U = np.where(si[:, None, None], (X[F] + [n * TIRA, LADO]) / [AN, AL], U); q.update(U=U, si=si); print(k, 'cara:', si.sum(), 'triángulos,', round(es / 1000, 2), 'px/mm, tapados', tapado.sum())
    m = np.maximum(ss(q['cu'][0] - .13, q['cu'][0] - .10, V[:, 1]), q['man'])[F][..., None]; q['N'] = unit(q['N0'] * (1 - m) + normales_filo(V, F, 62) * m)
# --- textura: cada texel sabe de quién es, dónde queda en la persona y para dónde mira
T = np.zeros((AL, AN, 3), 'f4'); T[:LADO] = T0; QU = np.full((AL, AN), -1); PO = np.zeros((AL, AN, 3), 'f4'); PM = np.zeros((AL, AN), 'f4'); PX = PM.copy()
for n, (k, q) in enumerate(PERS.items()):
    at = np.concatenate([q['V'][q['F']], q['U0'], q['man'][q['F']][..., None], q['N'][..., :1]], 2); O, m = raster(q['U'] * [AN, AL], at, AN, AL); m[LADO:, :n * TIRA] = 0; QU[m] = n; PO[m] = O[m][:, :3]; PM[m] = O[m][:, 5]; PX[m] = O[m][:, 6]; c = m.copy(); c[:LADO] = 0; T[c] = toma(T0, O[c][:, 3], O[c][:, 4])
rng = np.random.default_rng(1938)
for n, (k, q) in enumerate(PERS.items()): T = TC.piel(k, T, QU == n, PO, PM, PX, MUNECA[k], q, n * TIRA, LADO, TIRA, rng, lambda c, **o: piel_de(c, **{'tope': TC.CARA[k].get('pelirrojo', 9), **o}), surco)
# margen de cada isla: el color sigue unos píxeles para afuera, así no aparecen rayas al achicarse
from scipy.ndimage import distance_transform_edt
d, (iy, ix) = distance_transform_edt(QU < 0, return_indices=True); f = (d > 0) & ((d < 10) | (np.arange(AL)[:, None] >= LADO)); T[f] = T[iy[f], ix[f]]
jp = BytesIO(); Image.fromarray(np.uint8(np.clip(T, 0, 1) * 255 + .5)).save(jp, 'JPEG', quality=93, subsampling=0); tex = jp.getvalue()
if '--tex' in sys.argv: Image.fromarray(np.uint8(np.clip(T[LADO:], 0, 1) * 255 + .5)).save(D + '/caras.png')
# --- cortes livianos
MO = os.environ.get('MESHOPT', ''); L = []; CU = {}
for k, q in PERS.items():
    p, n, u, f = vertices(q['V'], q['F'], q['U'], q['N']); L.append((k, p, n, u, f)); CU[k] = q['giro']
    if '--rapido' in sys.argv: continue
    # al simplificar, un triángulo puede cruzar el borde hundido de una isla y pintarse con lo de al lado: se busca comparando el color de cada muestra con el que corresponde
    # a ese lugar del cuerpo, se traban los puntos de la costura que están ahí y se repite
    baja = np.zeros(len(p), 'u1'); h = np.array([(a / 7, b / 7, 1 - (a + b) / 7) for a in range(8) for b in range(8 - a)]); n_ = list(PERS).index(k); yo = np.argwhere(QU == n_)[::5]; ab = cKDTree(PO[yo[:, 0], yo[:, 1]]); cy = T[yo[:, 0], yo[:, 1]]; mejor = None
    _, w, nw = np.unique(np.round(p * 1e5).astype(int), axis=0, return_inverse=True, return_counts=True); co = np.where(nw[w.ravel()] > 1)[0]; ac = cKDTree(p[co])
    with tempfile.TemporaryDirectory() as t:
        p.astype('<f4').tofile(t + '/p'); n.astype('<f4').tofile(t + '/n'); u.astype('<f4').tofile(t + '/u'); f.astype('<u4').tofile(t + '/f')
        for vuelta in range(14):
            baja.tofile(t + '/b'); info = subprocess.run(['node', A + '/tools/tripo_corte.mjs', t, str(LIVIANO), MO], check=True, capture_output=True, text=True).stdout.strip(); g = np.fromfile(t + '/s', '<u4').reshape(-1, 3)
            e = np.einsum('sv,tvc->tsc', h, p[g]); c = np.einsum('sv,tvc->tsc', h, u[g]); hay = T[np.clip((c[..., 1] * AL).astype(int), 0, AL - 1), np.clip((c[..., 0] * AN).astype(int), 0, AN - 1)]; _, i = ab.query(e.reshape(-1, 3), 8); df = np.abs(cy[i] - hay.reshape(-1, 1, 3)).sum(2).min(1).reshape(len(g), -1)
            mal = df > .28; m = mal.sum(1) > 2; ar = (np.linalg.norm(cara_n(p, g), axis=1) / 2 * mal.mean(1) * m).sum() * 1e4
            if len(g) <= LIVIANO * 1.08 and (mejor is None or ar < mejor[0]): mejor = (ar, g, info, m.sum())
            if not m.any() or len(g) > LIVIANO * 1.08: break
            for x in e[m][mal[m]][::2]: baja[co[ac.query_ball_point(x, .008)]] = 1
    print(k + '_l', mejor[2], 'vueltas', vuelta + 1, 'triángulos cruzados', mejor[3], 'cm2', round(mejor[0], 1)); f = mejor[1]
    v, f = np.unique(f, return_inverse=True); L.append((k + '_l', p[v], n[v], u[v], f.reshape(-1, 3)))
# --- GLB
B = b''; V = []; AC = []; ME = []
def mete(a, tipo=None, comp=5126, t=0, mm=0):
    global B
    d = a if isinstance(a, bytes) else a.tobytes(); V.append(dict(buffer=0, byteOffset=len(B), byteLength=len(d), **({'target': t} if t else {}))); B += d + b'\0' * (-len(d) % 4)
    if tipo: AC.append(dict(bufferView=len(V) - 1, componentType=comp, count=len(a), type=tipo, **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})))
    return len(AC) - 1
for k, p, n, u, f in L: ME.append(dict(name=k, primitives=[dict(attributes=dict(POSITION=mete(p.astype('<f4'), 'VEC3', t=34962, mm=1), NORMAL=mete(n.astype('<f4'), 'VEC3', t=34962), TEXCOORD_0=mete(u.astype('<f4'), 'VEC2', t=34962)), indices=mete(f.astype('<u2' if len(p) < 65536 else '<u4').ravel(), 'SCALAR', 5123 if len(p) < 65536 else 5125, 34963), material=0)]))
mete(tex); G = dict(asset=dict(version='2.0', generator='tools/tripo_civiles.py'), scene=0, scenes=[dict(nodes=list(range(len(ME))))], nodes=[dict(name=m['name'], mesh=i) for i, m in enumerate(ME)], meshes=ME, materials=[dict(name='civiles_tr', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.92))], textures=[dict(source=0, sampler=0)], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)], images=[dict(mimeType='image/jpeg', bufferView=len(V) - 1)], accessors=AC, bufferViews=V, buffers=[dict(byteLength=len(B))])
h = json.dumps(G, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(SAL, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(B)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(B), b'BIN\0') + B)
print(os.path.basename(SAL), round((28 + len(h) + len(B)) / 1e6, 1), 'MB, textura', AN, 'x', AL)
if SAL == A + '/modelos/tripo_civiles.glb':
    p = A + '/assets/tripo.json'; t = {k: v for k, v in json.load(open(p)).items() if v['f'] != 'tripo_civiles'}
    for i, m in enumerate(ME): t['h_' + m['name']] = dict(f='tripo_civiles', m=[i], e=[[1, 0, 0], [0, 1, 0], [0, 0, 1]], s=1, b=[0, 0, 0], cu=CU[m['name'].replace('_l', '')])
    json.dump(t, open(p, 'w'), separators=(',', ':'))
