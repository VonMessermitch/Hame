"""Horno común: reduce piezas, las desenvuelve en un atlas y hornea el color de la malla original. Lo usan navio.py y soldados_chile.py.
   Necesita numpy, scipy, pillow, xatlas y fast-simplification."""
import json, os, numpy as np, xatlas, fast_simplification as fs
from PIL import Image, ImageFilter
from scipy.spatial import cKDTree
rng = np.random.default_rng(1)
def muestras(H, colorea, n=500000):
    """H: triángulos (t,3,3). colorea(t, bar) -> rgb. Puntos densos de color sobre la malla original"""
    N = np.cross(H[:, 1] - H[:, 0], H[:, 2] - H[:, 0]); a = np.linalg.norm(N, axis=1); N /= np.maximum(a, 1e-12)[:, None]; t = rng.choice(len(H), n, p=a / a.sum()); u = rng.random((n, 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; b = np.c_[1 - u.sum(1), u]
    return np.einsum('ij,ijk->ik', b, H[t]), N[t], colorea(t, b)
def reduce(H, tri, paso=1e-4):
    _, w, inv = np.unique(np.round(H.reshape(-1, 3) / paso).astype(np.int64), axis=0, return_index=True, return_inverse=True); V = H.reshape(-1, 3)[w].astype('f4'); F = inv.reshape(-1, 3).astype('i4'); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    for ag in (3, 5, 7):
        if len(F) > tri * 1.03: V, F = fs.simplify(V, F, target_count=int(tri), agg=ag)
    return np.asarray(V, float), np.asarray(F)
class Horno:
    def __init__(s, sal, tex, lado=2048): s.sal, s.tex, s.L, s.Q, s.A, s.bin, s.M = sal, tex, lado, [], xatlas.Atlas(), b'', {}
    def pon(s, k, V, F, sp, sn, col, dens=1, Vt=None, arista=.743):
        """Vt: posiciones agrandadas para repartir la textura (la cara lleva más)"""
        s.A.add_mesh(((V if Vt is None else Vt) * dens).astype('f4'), F.astype('u4')); s.Q.append((k, V, F, sp, sn, col, dens, arista))
    def mete(s, a): o = len(s.bin); b = a.tobytes(); s.bin += b + b'\0' * (-len(b) % 12); return o
    def hornea(s, extra=None):
        L = s.L; po = xatlas.PackOptions(); po.resolution = L; po.padding = 4; po.bilinear = True; co = xatlas.ChartOptions(); co.max_cost = 3.; s.A.generate(chart_options=co, pack_options=po); print('atlas', s.A.width, s.A.height, 'hojas', s.A.atlas_count, 'uso', round(float(np.mean(s.A.utilization)), 3)); assert s.A.atlas_count == 1, 'no entra'
        img = np.zeros((L, L, 3), np.float32); lleno = np.zeros((L, L), bool)
        for m, (k, Vr, Fr, sp, sn, col, dn, ari) in enumerate(s.Q):
            vm, fi, uv = s.A[m]; uv = np.asarray(uv); 
            if uv.max() > 1.5: uv = uv / L
            tr = Vr[vm][fi]; nf = np.cross(tr[:, 1] - tr[:, 0], tr[:, 2] - tr[:, 0]); aa = np.linalg.norm(nf, axis=1); nf = nf / np.maximum(aa, 1e-12)[:, None]; X, Y, W, NN = [], [], [], []
            for q in range(len(fi)):
                T = uv[fi[q]] * L - .5; x0, y0 = np.floor(T.min(0)).astype(int) - 1; x1, y1 = np.ceil(T.max(0)).astype(int) + 1; gx, gy = np.meshgrid(np.arange(max(x0, 0), min(x1, L - 1) + 1), np.arange(max(y0, 0), min(y1, L - 1) + 1)); d = (T[1, 0] - T[0, 0]) * (T[2, 1] - T[0, 1]) - (T[2, 0] - T[0, 0]) * (T[1, 1] - T[0, 1])
                if abs(d) < 1e-9: continue
                b1 = ((gx - T[0, 0]) * (T[2, 1] - T[0, 1]) - (T[2, 0] - T[0, 0]) * (gy - T[0, 1])) / d; b2 = ((T[1, 0] - T[0, 0]) * (gy - T[0, 1]) - (gx - T[0, 0]) * (T[1, 1] - T[0, 1])) / d; e = 1.2 * max(np.ptp(T[:, 0]), np.ptp(T[:, 1]), 1) / abs(d); ok = (b1 >= -e) & (b2 >= -e) & (b1 + b2 <= 1 + e)
                B = np.clip(np.stack([1 - b1 - b2, b1, b2], -1)[ok], 0, 1); B /= B.sum(1)[:, None]; X.append(gx[ok]); Y.append(gy[ok]); W.append(B @ tr[q]); NN.append(np.repeat(nf[q:q + 1], len(B), 0))
            X, Y, W, NN = map(np.concatenate, (X, Y, W, NN)); e = np.ptp(sp, 0).max(); K = .06 * e; dd, ii = cKDTree(np.c_[sp, sn * K]).query(np.c_[W, NN * K], k=4, workers=-1); ww = 1 / (dd + .0012 * e); img[Y, X] = (col[ii] * ww[..., None]).sum(1) / ww.sum(1)[:, None]; lleno[Y, X] = True
            # normales con arista viva
            lado = np.repeat(np.arange(len(fi)), 3); esq = vm[fi].ravel(); orden = {}; ve, FI, PP, NO, UU, OR = {}, [], [], [], [], []
            for j, c in enumerate(esq): orden.setdefault(c, []).append(lado[j])
            for j in range(len(esq)):
                q = lado[j]; ca = np.array(orden[esq[j]]); ca = ca[nf[ca] @ nf[q] > ari]; no = (nf[ca] * aa[ca][:, None]).sum(0) if len(ca) else nf[q]; no = no / max(np.linalg.norm(no), 1e-9); v = fi.ravel()[j]; id_ = (v, *np.round(no * 24).astype(int))
                if id_ not in ve: ve[id_] = len(PP); PP.append(Vr[vm[v]]); NO.append(no); UU.append([uv[v][0], 1 - uv[v][1]]); OR.append(vm[v])
                FI.append(ve[id_])
            PP, NO, UU = np.array(PP), np.array(NO), np.array(UU); lo = PP.min(0); es = np.maximum(np.ptp(PP, 0), 1e-6)
            r = {'m': 't%d' % s.tex, 'n': len(PP), 'k': len(FI), 'lo': [round(float(x), 5) for x in lo], 'es': [round(float(x), 6) for x in es], 'P': s.mete(np.round((PP - lo) / es * 65535).astype('<u2')), 'N': s.mete(np.round(NO * 127).astype('i1')), 'C': 0, 'I': s.mete(np.array(FI, '<u2')), 'U': s.mete(np.round(np.clip(UU, 0, 1) * 32767).astype('<i2')), 'um': 1}
            C = np.full((len(PP), 3), 255, 'u1'); x = extra(k, PP, np.array(OR), r) if extra else None
            if x is not None: C = x
            r['C'] = s.mete(C); s.M[k] = {'p': [{'n': 'raiz', 'pa': None, 't': [0, 0, 0], 'q': [0, 0, 0, 1], 'm': [r]}], 'tri': len(FI) // 3}; print(' ', k, len(PP), 'v', len(FI) // 3, 'tri', es.round(2))
        for _ in range(24):
            if lleno.all(): break
            S = np.zeros_like(img); c = np.zeros((L, L), np.float32); z = np.where(lleno[..., None], img, 0)
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): S += np.roll(z, (dy, dx), (0, 1)); c += np.roll(lleno, (dy, dx), (0, 1))
            nu = ~lleno & (c > 0); img[nu] = S[nu] / c[nu][:, None]; lleno |= nu
        img[~lleno] = img[lleno].mean(0); os.makedirs(s.sal, exist_ok=True); s.img = img
        Image.fromarray(np.clip(img, 0, 255).astype('u1')).filter(ImageFilter.UnsharpMask(1.2, 50, 2)).save(s.sal + '/t%d.jpg' % s.tex, quality=getattr(s, 'cal', 80), optimize=True)
    def guarda(s): b = os.path.basename(s.sal); open(s.sal + '/' + b + '.bin', 'wb').write(s.bin); json.dump(s.M, open(s.sal + '/' + b + '.json', 'w'), separators=(',', ':')); print('bin', len(s.bin), 'jpg', os.path.getsize(s.sal + '/t%d.jpg' % s.tex), 'tri', sum(m['tri'] for m in s.M.values()))
