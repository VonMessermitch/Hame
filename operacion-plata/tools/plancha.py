#!/usr/bin/env python3
"""Plancha «coberturas y ruinas» (Tripo, una sola generación) -> piezas de juego.
   1) node tools/plancha_leer.cjs plancha.glb DIR   2) python3 tools/plancha.py DIR
   Separa por partes sueltas, endereza, da medida real, reduce, desenvuelve en un atlas común y hornea el color de la malla original.
   Segunda plancha, «vida de campaña» para Formosa (doce piezas): python3 tools/plancha.py DIR formosa -> assets/plancha_formosa/.
   Tercera, «calle de 1938» (nueve piezas): python3 tools/plancha.py DIR ciudad -> assets/plancha_ciudad/.
   Necesita numpy, scipy, pillow, xatlas y fast-simplification. Sale a assets/plancha/."""
import json, os, sys, numpy as np, xatlas, fast_simplification as fs
from PIL import Image, ImageFilter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
D = sys.argv[1]; SAL = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'plancha'); LADO = 2048; TEX = 42
# nombre: punto de la plancha para reconocerla (x,z), medida, giro extra, triángulos, luz
PZ = {'r_escombros': ((-.29, -.25), 11, 0, 1300, 1.0), 'r_adoquines': ((.19, .35), 8, 0, 900, 1.05), 'r_carga': ((.2, -.09), 11.3, 0, 1100, 1.0), 'r_carro': ((-.04, -.38), 11, 0, 1200, 1.0),
      'r_bolsas': ((.05, 0), 14, 0, 760, 1), 'r_muebles': ((.335, .28), 11.8, 0, 1100, 1.05), 'r_erizo': ((.06, -.41), 7.9, 0, 300, 1.15), 'r_esquina': ((.107, .37), 16.8, 0, 900, 1.0), 'r_muro': ((-.11, .08), 14, 0, 640, 1.0), 'r_silla': ((.386, .172), 9.3, 0, 320, 1.05)}
TONO = {'r_bolsas': (1.08, .98, .78), 'r_adoquines': (1, .97, .92)}; DENS = {}; CIU = sys.argv[2:] == ['ciudad']; FOR = CIU or sys.argv[2:] == ['formosa']
if FOR:   # punto de la plancha (y,z): está parada, de frente a +x. DENS: las piezas chicas llevan más textura por metro
    SAL = SAL + '_formosa'; TEX = 45; TONO = {k: (1.04, 1, .92) for k in ()}
    PZ = {'f_mate': ((.236, .386), 1.05, 0, 320, 1.1), 'f_catre': ((.224, .135), 7.2, 0, 760, 1.0), 'f_machete': ((.238, -.112), 2.55, 0, 340, 1.2), 'f_carreta': ((.234, -.35), 11, 0, 1500, 1.12), 'f_radio': ((-.01, .394), 3.3, 180, 900, 1.2), 'f_horno': ((-.014, .147), 9.5, -90, 700, 1.02),
          'f_tinaja': ((-.006, -.105), 6.6, 0, 560, 1.05), 'f_camilla': ((-.03, -.36), 6.7, 0, 640, 1.0), 'f_mesa': ((-.254, .398), 6.3, 0, 280, .92), 'f_sacos': ((-.238, .148), 6, 90, 760, .95), 'f_cajon': ((-.245, -.102), 4, 180, 800, 1.1), 'f_fogon': ((-.253, -.361), 6.2, 0, 1000, .95)}
    DENS = {'f_mate': 3.6, 'f_machete': 2.4, 'f_radio': 2.2, 'f_cajon': 1.7, 'f_fogon': 1.4, 'f_tinaja': 1.1, 'f_mesa': 1.05, 'f_horno': .75, 'f_carreta': .9}
if CIU:   # tercera, «calle de 1938»: nueve objetos, parada de frente a +x. El largo o el frente queda hacia +z
    SAL = SAL.replace('_formosa', '_ciudad'); TEX = 46; TONO = {k: (1.04, 1, .94) for k in ()}
    PZ = {'k_horno': ((.358, .334), 5.1, 0, 1100, 1.0), 'k_pozo': ((.337, -.015), 7.7, 0, 1500, 1.0), 'k_buzon': ((.328, -.267), 4.86, 0, 700, 1.0), 'k_surtidor': ((-.003, .272), 7.22, 0, 900, 1.0), 'k_sulky': ((-.031, .018), 6.36, 0, 2600, 1.0),
          'k_moto': ((-.058, -.273), 4.6, 0, 2800, 1.0), 'k_zorra': ((-.392, .314), 5.5, 0, 1800, 1.0), 'k_carrete': ((-.361, -.028), 3.27, 0, 1800, 1.0), 'k_armon': ((-.37, -.31), 5.5, 0, 2400, 1.0)}
    DENS = {}
P = np.fromfile(D + '/pos.f32', 'f4').reshape(-1, 3).astype(float); UV = np.fromfile(D + '/uv.f32', 'f4').reshape(-1, 2); I = np.fromfile(D + '/idx.u32', 'u4').reshape(-1, 3); im = np.asarray(Image.open(D + '/tex.png').convert('RGB')).astype(np.float32)
_, w, inv = np.unique(np.round(P * 20000).astype(int), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); J = inv[I]; n = len(w)
_, l = connected_components(coo_matrix((np.ones(len(J) * 2), (np.r_[J[:, 0], J[:, 1]], np.r_[J[:, 1], J[:, 2]])), (n, n)), False); tl = l[J[:, 0]]
cen = {c: (P[I[tl == c]].reshape(-1, 3).min(0) + P[I[tl == c]].reshape(-1, 3).max(0)) / 2 for c in np.unique(tl)}
rng = np.random.default_rng(1); A = xatlas.Atlas(); Q = []
def yaw(q):
    """giro que deja la planta en su rectángulo más chico"""
    b = (1e9, 0)
    for a in np.arange(0, np.pi / 2, np.pi / 360):
        c, s = np.cos(a), np.sin(a); x = q[:, 0] * c + q[:, 2] * s; z = -q[:, 0] * s + q[:, 2] * c; b = min(b, (np.ptp(x) * np.ptp(z), a))
    return b[1]
for k, (en, esc, g, tri, luz) in PZ.items():
    c = min(cen, key=lambda c: np.hypot(cen[c][1 if FOR else 0] - en[0], cen[c][2] - en[1])); F = I[tl == c]; v = P[F].reshape(-1, 3)
    if k == 'f_machete':   # hoja hacia -z y filo hacia +y, como la boca y las miras de un arma; el origen en el puño
        e_ = np.linalg.eigh(np.cov((v - v.mean(0)).T))[1]; t_ = e_[:, 2] * -np.sign(e_[1, 2]); f_ = e_[:, 1] * -np.sign(e_[1, 1]); Pb = P; P = np.stack([P @ np.cross(f_, -t_), P @ f_, P @ -t_], 1); v = P[F].reshape(-1, 3)
    a = (0 if k in ('r_escombros', 'r_adoquines', 'f_machete', 'f_mate', 'f_fogon') else yaw(v)) + g * np.pi / 180; co, si = np.cos(a), np.sin(a)
    R = lambda q: np.stack([q[:, 0] * co + q[:, 2] * si, q[:, 1], -q[:, 0] * si + q[:, 2] * co], 1) * esc * np.array([1, {'f_catre': .74, 'f_camilla': .78}.get(k, 1), 1])
    v = R(v); lo, hi = v.min(0), v.max(0); base = np.array([(lo[0] + hi[0]) / 2, np.percentile(v[:, 1], .4), (lo[2] + hi[2]) / 2]); 
    if k == 'f_machete': q_ = v[v[:, 2] > hi[2] - .13]; base = np.array([*((q_.min(0) + q_.max(0)) / 2)[:2], hi[2] - .075])
    H = v.reshape(-1, 3, 3) - base
    # muestras densas de color sobre la malla original
    N = np.cross(H[:, 1] - H[:, 0], H[:, 2] - H[:, 0]); ar = np.linalg.norm(N, axis=1); N /= np.maximum(ar, 1e-12)[:, None]; t = rng.choice(len(H), 900000, p=ar / ar.sum()); u = rng.random((len(t), 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; b = np.c_[1 - u.sum(1), u]
    sp = np.einsum('ij,ijk->ik', b, H[t]); st = np.einsum('ij,ijk->ik', b, UV[F][t]); px = np.clip((st[:, 0] % 1 * im.shape[1]).astype(int), 0, im.shape[1] - 1); py = np.clip((st[:, 1] % 1 * im.shape[0]).astype(int), 0, im.shape[0] - 1); col = np.clip(im[py, px] * luz * TONO.get(k, (1.04, 1, .93) if FOR else (1.06, .97, .85)), 0, 255)  # tono cálido, como el resto del juego
    # malla soldada y reducida
    G = J[tl == c]; vs, gi = np.unique(G, return_inverse=True); gi = gi.reshape(-1, 3); V = R(P[w[vs]]) - base; Vr, Fr = V.astype('f4'), gi.astype('i4')
    for ag in (3, 5, 7):
        if len(Fr) > tri * 1.02: Vr, Fr = fs.simplify(Vr, Fr, target_count=tri, agg=ag)
    A.add_mesh((Vr * DENS.get(k, 1)).astype('f4'), Fr.astype('u4')); Q.append((k, Vr, Fr, sp, N[t], col)); P = Pb if k == 'f_machete' else P; print(k, len(F), '->', len(Fr), 'medida', np.ptp(Vr, 0).round(2), 'giro', round(a * 57.3))
po = xatlas.PackOptions(); po.resolution = LADO; po.padding = 4; po.bilinear = True; po.bruteForce = False; co_ = xatlas.ChartOptions(); co_.max_cost = 3.
A.generate(chart_options=co_, pack_options=po); print('atlas', A.width, A.height, 'hojas', A.atlas_count, 'uso', A.utilization)
assert A.atlas_count == 1, 'no entra en una hoja'
L = LADO; img = np.zeros((L, L, 3), np.float32); lleno = np.zeros((L, L), bool); binr = b''; M = {}
def mete(a):
    global binr
    o = len(binr); s = a.tobytes(); binr += s + b'\0' * (-len(s) % 12); return o
for m, (k, Vr, Fr, sp, sn, col) in enumerate(Q):
    vm, fi, uv = A[m]; tr = Vr[vm][fi]; nf = np.cross(tr[:, 1] - tr[:, 0], tr[:, 2] - tr[:, 0]); aa = np.linalg.norm(nf, axis=1); nf = nf / np.maximum(aa, 1e-12)[:, None]
    X, Y, W, NN = [], [], [], []
    for q in range(len(fi)):
        T = uv[fi[q]] * L - .5; x0, y0 = np.floor(T.min(0)).astype(int) - 1; x1, y1 = np.ceil(T.max(0)).astype(int) + 1; gx, gy = np.meshgrid(np.arange(max(x0, 0), min(x1, L - 1) + 1), np.arange(max(y0, 0), min(y1, L - 1) + 1)); d = (T[1, 0] - T[0, 0]) * (T[2, 1] - T[0, 1]) - (T[2, 0] - T[0, 0]) * (T[1, 1] - T[0, 1])
        if abs(d) < 1e-9: continue
        b1 = ((gx - T[0, 0]) * (T[2, 1] - T[0, 1]) - (T[2, 0] - T[0, 0]) * (gy - T[0, 1])) / d; b2 = ((T[1, 0] - T[0, 0]) * (gy - T[0, 1]) - (gx - T[0, 0]) * (T[1, 1] - T[0, 1])) / d; e = 1.2 * max(np.ptp(T[:, 0]), np.ptp(T[:, 1]), 1) / abs(d); ok = (b1 >= -e) & (b2 >= -e) & (b1 + b2 <= 1 + e)
        B = np.stack([1 - b1 - b2, b1, b2], -1)[ok]; B = np.clip(B, 0, 1); B /= B.sum(1)[:, None]; X.append(gx[ok]); Y.append(gy[ok]); W.append(B @ tr[q]); NN.append(np.repeat(nf[q:q + 1], len(B), 0))
    X, Y, W, NN = map(np.concatenate, (X, Y, W, NN)); dn = DENS.get(k, 1); K = .18 / dn; tree = cKDTree(np.c_[sp, sn * K]); dd, ii = tree.query(np.c_[W, NN * K], k=4, workers=-1); ww = 1 / (dd + .004 / dn); img[Y, X] = (col[ii] * ww[..., None]).sum(1) / ww.sum(1)[:, None]; lleno[Y, X] = True
    # normales con arista viva a 42 grados
    lado = np.repeat(np.arange(len(fi)), 3); esq = vm[fi].ravel(); orden = {}
    for j, e in enumerate(esq): orden.setdefault(e, []).append(lado[j])
    ve, FI = {}, []; PP, NO, UU = [], [], []
    for j in range(len(esq)):
        q = lado[j]; ca = np.array(orden[esq[j]]); ca = ca[nf[ca] @ nf[q] > .743]; no = (nf[ca] * aa[ca][:, None]).sum(0) if len(ca) else nf[q]; no = no / max(np.linalg.norm(no), 1e-9); v = fi.ravel()[j]; id_ = (v, *np.round(no * 24).astype(int))
        if id_ not in ve: ve[id_] = len(PP); PP.append(Vr[vm[v]]); NO.append(no); UU.append([uv[v][0], 1 - uv[v][1]])
        FI.append(ve[id_])
    PP, NO, UU = np.array(PP), np.array(NO), np.array(UU); lo = PP.min(0); es = np.maximum(np.ptp(PP, 0), 1e-6)
    M[k] = {'p': [{'n': 'raiz', 'pa': None, 't': [0, 0, 0], 'q': [0, 0, 0, 1], 'm': [{'m': 't%d' % TEX, 'n': len(PP), 'k': len(FI), 'lo': [round(float(x), 5) for x in lo], 'es': [round(float(x), 6) for x in es], 'P': mete(np.round((PP - lo) / es * 65535).astype('<u2')), 'N': mete(np.round(NO * 127).astype('i1')), 'C': mete(np.full((len(PP), 3), 255, 'u1')), 'I': mete(np.array(FI, '<u2')), 'U': mete(np.round(np.clip(UU, 0, 1) * 32767).astype('<i2')), 'um': 1}]}], 'tri': len(FI) // 3}
# cajas de choque [x, z, ancho, fondo, y0, y1] que siguen la forma: franjas a lo largo de un eje
def franjas(sp, eje, n, fil=None, alto=93):
    q = sp if fil is None else sp[fil]; o = 2 - eje; a, b = q[:, eje].min(), q[:, eje].max(); L = []
    for i in range(n):
        u, v = a + (b - a) * i / n, a + (b - a) * (i + 1) / n; t = q[(q[:, eje] >= u) & (q[:, eje] <= v)]; z0, z1 = np.percentile(t[:, o], [2, 98]); top = [t[(t[:, eje] >= u + (v - u) * j / 6) & (t[:, eje] <= u + (v - u) * (j + 1) / 6)][:, 1].max(initial=0) for j in range(6)]; c = [(u + v) / 2, (z0 + z1) / 2, v - u, z1 - z0] if eje == 0 else [(z0 + z1) / 2, (u + v) / 2, z1 - z0, v - u]; L.append([round(float(x), 2) for x in c + [0, np.mean(top)]])
    return L
if FOR:
    for k, Vr, Fr, sp, sn, col in Q:
        e = np.ptp(sp, 0); m_ = (sp.min(0) + sp.max(0)) / 2; un = [round(float(x), 2) for x in (m_[0], m_[2], e[0], e[2], 0, e[1])]
        M[k]['col'] = {'f_mate': [], 'f_machete': [], 'f_camilla': [], 'f_carreta': franjas(sp, 2 if e[2] > e[0] else 0, 3), 'f_sacos': [[un[0], un[1], round(un[2] * .92, 2), round(un[3] * .92, 2), 0, .5], [un[0], un[1], round(un[2] * .5, 2), round(un[3] * .7, 2), 0, un[5]]], 'f_horno': [[un[0], un[1], un[2], un[3], 0, .3], [un[0], un[1], round(un[2] * .8, 2), round(un[3] * .8, 2), 0, un[5]]], 'f_fogon': [[un[0], un[1], un[2], un[3], 0, .2]]}.get(k, [un])
        M[k]['cub'] = [un] if k in ('f_carreta', 'f_horno', 'f_sacos') else []
for k, Vr, Fr, sp, sn, col in [] if FOR else Q:
    e = np.ptp(sp, 0)
    M[k]['col'] = {'r_bolsas': lambda: franjas(sp, 0, 6), 'r_muro': lambda: franjas(sp, 0, 6), 'r_carga': lambda: franjas(sp, 2, 3), 'r_muebles': lambda: franjas(sp, 2, 3), 'r_carro': lambda: franjas(sp, 0, 2, sp[:, 0] < .25), 'r_erizo': lambda: [[0, 0, 1.1, 1.1, 0, 1.3]], 'r_silla': lambda: [[0, 0, .45, .45, 0, .5]],
        'r_esquina': lambda: franjas(sp, 0, 4, sp[:, 2] > 1.25) + franjas(sp, 2, 4, (sp[:, 0] < -1.2) & (sp[:, 2] < 1.25)), 'r_escombros': lambda: [[0, 0, float(round(e[0] * .84, 2)), float(round(e[2] * .84, 2)), 0, .5], [0, 0, float(round(e[0] * .52, 2)), float(round(e[2] * .52, 2)), 0, .98]], 'r_adoquines': lambda: [[0, 0, float(round(e[0] * .86, 2)), float(round(e[2] * .86, 2)), 0, .36], [0, 0, float(round(e[0] * .5, 2)), float(round(e[2] * .5, 2)), 0, .72]]}[k]()
    # cobertura para la IA: una caja simple por pieza, aparte de los choques
    M[k]['cub'] = {'r_bolsas': [[0, -.5, 2.6, 1.3, 0, 1]], 'r_muro': [[0, 0, 5.2, .64, 0, 1.3]], 'r_carga': [[0, 0, 2.2, 2.1, 0, 1.4]], 'r_muebles': [[0, 0, 1.96, 1.54, 0, 1.7]], 'r_carro': [[-.7, 0, 1.9, .95, 0, 1.44]], 'r_erizo': [[0, 0, 1.1, 1.1, 0, 1.3]], 'r_esquina': [[0, 1.62, 3.9, .72, 0, 2.4], [-1.5, -.35, .55, 3.2, 0, 2.2]], 'r_escombros': [[0, 0, 2.5, 2.7, 0, .98]], 'r_adoquines': [[0, 0, 1.6, 1.7, 0, .74]]}.get(k, [])
# los bordes se extienden para que no asome el fondo al alejarse
for _ in range(24):
    if lleno.all(): break
    s = np.zeros_like(img); c = np.zeros((L, L), np.float32); z = np.where(lleno[..., None], img, 0)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): s += np.roll(z, (dy, dx), (0, 1)); c += np.roll(lleno, (dy, dx), (0, 1))
    nu = ~lleno & (c > 0); img[nu] = s[nu] / c[nu][:, None]; lleno |= nu
img[~lleno] = img[lleno].mean(0); Image.fromarray(np.clip(img, 0, 255).astype('u1')).filter(ImageFilter.UnsharpMask(1.2, 60, 2)).save(SAL + '/t%d.jpg' % TEX, quality=80, optimize=True)
open(SAL + '/' + os.path.basename(SAL) + '.bin', 'wb').write(binr); json.dump(M, open(SAL + '/' + os.path.basename(SAL) + '.json', 'w'), separators=(',', ':')); print('bin', len(binr), 'jpg', os.path.getsize(SAL + '/t%d.jpg' % TEX), 'tri', sum(m['tri'] for m in M.values()))
