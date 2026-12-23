#!/usr/bin/env python3
"""Planchas de equipo (Tripo, una sola generación por facción) -> piezas para los kits de src/42_equipo.js.
   1) node tools/plancha_leer.cjs plancha.glb DIR   2) python3 tools/equipo.py DIR arg|uru   3) MESHOPT=… node tools/equipo_lejos.mjs arg|uru
   Cada pieza queda en metros con x a lo largo del cinturón, y=0 arriba (de donde cuelga), z=0 contra el cuerpo y +z hacia afuera.
   Necesita numpy, scipy, pillow, xatlas y fast-simplification. Sale a assets/equipo/ (arg) o assets/equipo_uru/ (uru)."""
import json, os, sys, numpy as np, xatlas, fast_simplification as fs
from PIL import Image, ImageFilter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
D = sys.argv[1]; FAC = sys.argv[2] if len(sys.argv) > 2 else 'arg'; URU = FAC == 'uru'; SAL = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'assets', 'equipo_uru' if URU else 'equipo'); os.makedirs(SAL, exist_ok=True); LADO = 2048; TEX = 44 if URU else 43
# nombre: centro (y,z) en la plancha · alto o ancho real en metros (eje 1 = alto, 0 = ancho) · factor de fondo · triángulos
PZ = {'e_mochila': ((.269, .387), 1, .42, .8, 620), 'e_morral': ((.245, .122), 1, .27, .62, 220), 'e_cartuchera': ((.001, .398), 0, .2, .62, 420), 'e_cantimplora': ((.24, -.128), 1, .215, .62, 280), 'e_marmita': ((.22, -.397), 1, .16, .7, 320), 'e_pala': ((-.247, .423), 1, .5, .85, 280),
      'e_cargadores': ((-.001, .153), 1, .26, .62, 260), 'e_antigas': ((-.265, .17), 1, .28, .6, 240), 'e_prismaticos': ((-.33, -.387), 0, .155, .9, 460), 'e_caja': ((-.018, -.112), 0, .2, .78, 200), 'e_bolso': ((-.291, -.096), 0, .3, .6, 260), 'e_pistolera': ((-.042, -.379), 1, .25, .75, 280)}
DER = set()   # piezas que se enderezan (la plancha las trajo algo giradas)
if URU:
    PZ = {'u_mochila': ((.27, .368), 1, .4, .72, 640), 'u_cantimplora': ((.258, .118), 1, .235, .62, 300), 'u_morral': ((.251, -.159), 1, .27, .6, 260), 'u_marmita': ((.255, -.404), 1, .16, .72, 320), 'u_mauser': ((-.005, .39), 0, .185, .72, 420), 'u_pistolera': ((-.015, .131), 1, .27, .7, 280),
          'u_cargadores': ((-.014, -.145), 1, .215, .62, 300), 'u_petacas': ((-.019, -.391), 0, .17, .75, 300), 'u_mascara': ((-.26, .421), 1, .25, .95, 340), 'u_hacha': ((-.253, .19), 1, .4, .9, 280), 'u_cartucheras': ((-.2815, -.076), 0, .185, .68, 320), 'u_municion': ((-.286, -.368), 0, .25, .95, 240)}
    DER = {'u_mochila', 'u_morral', 'u_mauser', 'u_pistolera', 'u_cargadores', 'u_petacas', 'u_hacha', 'u_cartucheras', 'u_municion'}
P = np.fromfile(D + '/pos.f32', 'f4').reshape(-1, 3).astype(float); UV = np.fromfile(D + '/uv.f32', 'f4').reshape(-1, 2); I = np.fromfile(D + '/idx.u32', 'u4').reshape(-1, 3); im = np.asarray(Image.open(D + '/tex.png').convert('RGB')).astype(np.float32)
_, w, inv = np.unique(np.round(P * 20000).astype(int), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); J = inv[I]; n = len(w)
_, l = connected_components(coo_matrix((np.ones(len(J) * 2), (np.r_[J[:, 0], J[:, 1]], np.r_[J[:, 1], J[:, 2]])), (n, n)), False); tl = l[J[:, 0]]
cen = {c: (P[I[tl == c]].reshape(-1, 3).min(0) + P[I[tl == c]].reshape(-1, 3).max(0)) / 2 for c in np.unique(tl)}
GP = np.pi / 2   # cuarto de vuelta de los prismáticos
rng = np.random.default_rng(1); A = xatlas.Atlas(); Q = []
def yaw(q):
    """giro que deja la planta en su rectángulo más chico"""
    b = (1e9, 0)
    for a in np.arange(0, np.pi / 2, np.pi / 360):
        c, s = np.cos(a), np.sin(a); x = q[:, 0] * c + q[:, 2] * s; z = -q[:, 0] * s + q[:, 2] * c; b = min(b, (np.ptp(x) * np.ptp(z), a))
    return b[1]
for k, (en, eje, med, fon, tri) in PZ.items():
    c = min(cen, key=lambda c: np.hypot(cen[c][1] - en[0], cen[c][2] - en[1])); cual = tl == c
    if k == 'u_cartucheras': cual = np.isin(tl, sorted(cen, key=lambda c: np.hypot(cen[c][1] - en[0], cen[c][2] - en[1]))[:2])   # el par vino en dos mallas
    F = I[cual]; giro = lambda q: np.stack([-q[:, 2], q[:, 1], q[:, 0]], 1)   # el frente de la plancha es +x
    if k == 'e_prismaticos':   # derechos y colgando: oculares arriba, planos contra el pecho
        q = P[F].reshape(-1, 3); a = yaw(q); q0 = giro(q); c0, s0 = np.cos(a + GP), np.sin(a + GP); giro = lambda q, c0=c0, s0=s0: np.stack([q[:, 0] * c0 + q[:, 2] * s0, q[:, 0] * s0 - q[:, 2] * c0, q[:, 1]], 1)
    if k in DER:
        q = giro(P[F].reshape(-1, 3)); a = yaw(q); a = a - np.pi / 2 if a > np.pi / 4 else a; g0 = giro; ca, sa = np.cos(a), np.sin(a); giro = lambda q, g0=g0, ca=ca, sa=sa: (lambda r: np.stack([r[:, 0] * ca + r[:, 2] * sa, r[:, 1], -r[:, 0] * sa + r[:, 2] * ca], 1))(g0(q)); print(k, 'giro', round(np.degrees(a), 1))
    if k == 'u_hacha':   # cabeza arriba y mango a plomo
        q = giro(P[F].reshape(-1, 3)); x = q[:, 0]; pu = q[x > x.max() - .02].mean(0); me = q[(x > x.max() - .11) & (x < x.max() - .08)].mean(0); a = np.arctan2(pu[1] - me[1], pu[0] - me[0]) + np.pi / 2; g1 = giro; cb, sb = np.cos(a), np.sin(a); giro = lambda q, g1=g1, cb=cb, sb=sb: (lambda r: np.stack([r[:, 0] * cb + r[:, 1] * sb, -r[:, 0] * sb + r[:, 1] * cb, r[:, 2]], 1))(g1(q))
    v = giro(P[F].reshape(-1, 3)); esc = np.array([1, 1, fon]) * med / np.ptp(v[:, eje]); R = lambda q: giro(q) * esc; v = R(P[F].reshape(-1, 3)); lo, hi = v.min(0), v.max(0); base = np.array([(lo[0] + hi[0]) / 2, hi[1], np.percentile(v[:, 2], .5)]); H = v.reshape(-1, 3, 3) - base
    # muestras densas de color sobre la malla original
    N = np.cross(H[:, 1] - H[:, 0], H[:, 2] - H[:, 0]); ar = np.linalg.norm(N, axis=1); N /= np.maximum(ar, 1e-12)[:, None]; t = rng.choice(len(H), 1600000, p=ar / ar.sum()); u = rng.random((len(t), 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; b = np.c_[1 - u.sum(1), u]
    sp = np.einsum('ij,ijk->ik', b, H[t]); st = np.einsum('ij,ijk->ik', b, UV[F][t]); px = np.clip((st[:, 0] % 1 * im.shape[1]).astype(int), 0, im.shape[1] - 1); py = np.clip((st[:, 1] % 1 * im.shape[0]).astype(int), 0, im.shape[0] - 1); col = np.clip(im[py, px] * (1.12, 1.06, .96), 0, 255)
    # malla soldada y reducida
    G = J[cual]; vs, gi = np.unique(G, return_inverse=True); gi = gi.reshape(-1, 3); V = R(P[w[vs]]) - base; Vr, Fr = V.astype('f4'), gi.astype('i4')
    for ag in (3, 5, 7):
        if len(Fr) > tri * 1.02: Vr, Fr = fs.simplify(Vr, Fr, target_count=tri, agg=ag)
    A.add_mesh(Vr.astype('f4'), Fr.astype('u4')); Q.append((k, Vr, Fr, sp, N[t], col)); print(k, len(F), '->', len(Fr), 'medida', np.ptp(Vr, 0).round(2))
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
    X, Y, W, NN = map(np.concatenate, (X, Y, W, NN)); K = .014; tree = cKDTree(np.c_[sp, sn * K]); dd, ii = tree.query(np.c_[W, NN * K], k=4, workers=-1); ww = 1 / (dd + .0004); img[Y, X] = (col[ii] * ww[..., None]).sum(1) / ww.sum(1)[:, None]; lleno[Y, X] = True
    # normales con arista viva a 57 grados
    lado = np.repeat(np.arange(len(fi)), 3); esq = vm[fi].ravel(); orden = {}
    for j, e in enumerate(esq): orden.setdefault(e, []).append(lado[j])
    ve, FI = {}, []; PP, NO, UU = [], [], []
    for j in range(len(esq)):
        q = lado[j]; ca = np.array(orden[esq[j]]); ca = ca[nf[ca] @ nf[q] > .545]; no = (nf[ca] * aa[ca][:, None]).sum(0) if len(ca) else nf[q]; no = no / max(np.linalg.norm(no), 1e-9); v = fi.ravel()[j]; id_ = (v, *np.round(no * 24).astype(int))
        if id_ not in ve: ve[id_] = len(PP); PP.append(Vr[vm[v]]); NO.append(no); UU.append([uv[v][0], 1 - uv[v][1]])
        FI.append(ve[id_])
    PP, NO, UU = np.array(PP), np.array(NO), np.array(UU); lo = PP.min(0); es = np.maximum(np.ptp(PP, 0), 1e-6)
    M[k] = {'p': [{'n': 'raiz', 'pa': None, 't': [0, 0, 0], 'q': [0, 0, 0, 1], 'm': [{'m': 't%d' % TEX, 'n': len(PP), 'k': len(FI), 'lo': [round(float(x), 5) for x in lo], 'es': [round(float(x), 6) for x in es], 'P': mete(np.round((PP - lo) / es * 65535).astype('<u2')), 'N': mete(np.round(NO * 127).astype('i1')), 'C': mete(np.full((len(PP), 3), 255, 'u1')), 'I': mete(np.array(FI, '<u2')), 'U': mete(np.round(np.clip(UU, 0, 1) * 32767).astype('<i2')), 'um': 1}]}], 'tri': len(FI) // 3}
# parche blanco para correas y hebillas, que van con color por vértice
from scipy.ndimage import uniform_filter
z = uniform_filter(lleno.astype(np.float32), 44, mode='constant', cval=1); y, x = np.unravel_index(z.argmin(), z.shape); assert z[y, x] < 1e-4, 'sin lugar para el parche'; img[y - 18:y + 18, x - 18:x + 18] = 235; lleno[y - 18:y + 18, x - 18:x + 18] = True; M['u_mochila' if URU else 'e_mochila']['blanco'] = [round(float((x + .5) / L), 5), round(float(1 - (y + .5) / L), 5)]
# los bordes se extienden para que no asome el fondo al alejarse
for _ in range(24):
    if lleno.all(): break
    s = np.zeros_like(img); c = np.zeros((L, L), np.float32); z = np.where(lleno[..., None], img, 0)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): s += np.roll(z, (dy, dx), (0, 1)); c += np.roll(lleno, (dy, dx), (0, 1))
    nu = ~lleno & (c > 0); img[nu] = s[nu] / c[nu][:, None]; lleno |= nu
img[~lleno] = img[lleno].mean(0); Image.fromarray(np.clip(img, 0, 255).astype('u1')).filter(ImageFilter.UnsharpMask(1.2, 60, 2)).save(SAL + '/t%d.jpg' % TEX, quality=78, optimize=True)
open(SAL + '/equipo.bin', 'wb').write(binr); json.dump(M, open(SAL + '/equipo.json', 'w'), separators=(',', ':')); print('bin', len(binr), 'jpg', os.path.getsize(SAL + '/t%d.jpg' % TEX), 'tri', sum(m['tri'] for m in M.values()))
