#!/usr/bin/env python3
"""Plancha «calle de 1938» (Tripo) corregida pieza por pieza -> modelos/tripo_ciudad.glb, assets/tripo.json, assets/plancha_ciudad/ y recursos/calle_1938/.
   1) MESHOPT=carpeta_de_meshoptimizer node tools/plancha_leer.cjs ../recursos/calle_1938/plancha_original.glb DIR
   2) python3 tools/corrige_ciudad.py DIR
   Prueba de una pieza sola, sin tocar el juego:  python3 tools/corrige_ciudad.py DIR k_buzon salida.glb [liviana]
   Lo bueno de la malla y la textura originales queda igual, texel por texel; lo malo se corta y se modela en tools/calle/piezas.py con color horneado (tools/calle/pinta.py).
   Necesita numpy, scipy, pillow, shapely, xatlas y fast-simplification."""
import io, itertools, json, os, struct, sys, time, numpy as np
from PIL import Image
AQ = os.path.dirname(os.path.abspath(__file__)); A = os.path.dirname(AQ); sys.path.insert(0, AQ); Image.MAX_IMAGE_PIXELS = None
from calle import malla, formas, pinta, piezas
from calle.malla import Malla, nor
from scipy.spatial import cKDTree
LUZ = {'k_horno': [.9, .87, .815], 'k_pozo': [.92, .89, .835], 'k_zorra': [.94, .91, .855], 'k_armon': [.96, .93, .875]}; DPM = {'k_carrete': 900, 'k_moto': 900, 'k_buzon': 900}; LADO = 4096

def color(im, U): y = np.clip((U[:, 1] % 1 * im.shape[0]).astype(int), 0, im.shape[0] - 1); x = np.clip((U[:, 0] % 1 * im.shape[1]).astype(int), 0, im.shape[1] - 1); return im[y, x].astype('f4')
def arma(k, cruda, im, fino=True):
    """pieza corregida: malla original que queda, hojas nuevas, retoques sobre la textura original y función de color vecino"""
    formas._id = itertools.count(1); formas.Q['fino'] = fino; r = getattr(piezas, k)(cruda.copia()); m, H = r[:2]; ret = r[2] if len(r) > 2 else []; rng = np.random.default_rng(7); N = m.normales(); re = np.zeros((0, 6))
    if len(m.F): _, P, u, no = pinta.muestras(m.V, m.F, 400000, rng, np.c_[m.U, np.zeros(len(m.U))][m.F], N[m.F]); C = color(im, u); 
    def vecino_de(P, C): t = cKDTree(P); return lambda Q, P0=None: (lambda d, i: (C[i] * (1 / (d + .002))[..., None]).sum(1) / (1 / (d + .002)).sum(1)[:, None])(*t.query(Q, k=6, workers=-1))
    for zona, src in ret:   # retoque: texeles de la zona repintados con color de otro lado de la misma pieza
        T = m.U[m.F] * [im.shape[1], im.shape[0]] - .5; t = m.V[m.F]; z = np.max([zona(q) for q in (t[:, 0], t[:, 1], t[:, 2], t.mean(1), t[:, :2].mean(1), t[:, 1:].mean(1), t[:, [0, 2]].mean(1))], 0) > 0; x, y, Z, _ = pinta.trama(T[z], m.V[m.F][z], 2.); w = zona(Z)[:, None]; ok = (w[:, 0] > 0) & (x >= 0) & (y >= 0) & (x < im.shape[1]) & (y < im.shape[0]); x, y, Z, w = x[ok], y[ok], Z[ok], w[ok]; lim = zona(P) <= 0; g = vecino_de(P[lim], C[lim])(src(Z)); re = np.r_[re, np.c_[y, x, g * w + im[y, x] * (1 - w), w]]
    return m, H, re, (vecino_de(P, C) if len(m.F) else None)
def aplica(im, re): im = im.copy(); i = re[:, :2].astype(int); im[i[:, 0], i[:, 1]] = np.clip(re[:, 2:5], 0, 255); return im
def nube_de(m, H, n=900000):
    V = [m.V] + [h.V for h in H]; o = np.cumsum([0] + [len(v) for v in V]); F = np.concatenate([m.F] + [h.F + o[i + 1] for i, h in enumerate(H)]); return pinta.muestras(np.concatenate(V), F, n, np.random.default_rng(3))[1]
def unicas(H): d = {}; [d.setdefault(h.id, h) for h in H]; return list(d.values())
def glb(ruta, mallas, tex, mime='image/jpeg', gen='tools/corrige_ciudad.py'):
    """mallas: [(nombre, V, N, U, F)], un nodo y un material por pieza, una sola textura"""
    B = bytearray(); BV, AC, ME, ND, MA = [], [], [], [], []
    def mete(a, tipo=None, comp=5126, t=0, mm=0):
        d = a if isinstance(a, bytes) else a.tobytes(); BV.append(dict(buffer=0, byteOffset=len(B), byteLength=len(d), **({'target': t} if t else {}))); B.extend(d + b'\0' * (-len(d) % 4))
        if tipo: AC.append(dict(bufferView=len(BV) - 1, componentType=comp, count=len(a), type=tipo, **({'min': a.min(0).tolist(), 'max': a.max(0).tolist()} if mm else {})))
        return len(AC) - 1
    for q, (k, V, N, U, F) in enumerate(mallas):
        V, N, U = (np.asarray(x, '<f4') for x in (V, N, U)); ch = len(V) < 65536; I = np.asarray(F).ravel().astype('<u2' if ch else '<u4'); at = dict(POSITION=mete(V, 'VEC3', t=34962, mm=1), NORMAL=mete(N, 'VEC3', t=34962), TEXCOORD_0=mete(U, 'VEC2', t=34962)); ME.append(dict(name=k, primitives=[dict(attributes=at, indices=mete(I, 'SCALAR', 5123 if ch else 5125, 34963), material=q)])); ND.append(dict(name=k, mesh=q)); MA.append(dict(name=k, doubleSided=False, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=.9)))
    mete(tex); J = dict(asset=dict(version='2.0', generator=gen), scene=0, scenes=[dict(nodes=list(range(len(ND))))], nodes=ND, meshes=ME, materials=MA, textures=[dict(source=0, sampler=0)], samplers=[dict(magFilter=9729, minFilter=9987)], images=[dict(mimeType=mime, bufferView=len(BV) - 1)], accessors=AC, bufferViews=BV, buffers=[dict(byteLength=len(B))]); h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(ruta, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(B)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B))
def jpg(im, q): b = io.BytesIO(); Image.fromarray(np.clip(im, 0, 255).astype('u1')).save(b, 'JPEG', quality=q, subsampling=0, optimize=True); return b.getvalue()
def funde(m, H, uvm, uvh):
    """une original y nuevo en una malla: normales suaves en lo original y arista viva en lo nuevo; suelda esquinas iguales"""
    V, N, U = [m.V[m.F].reshape(-1, 3)], [m.normales()[m.F].reshape(-1, 3)], [uvm[m.F].reshape(-1, 2)]; o = {}
    if H:
        v = np.concatenate([h.V for h in H]); i = np.cumsum([0] + [len(h.V) for h in H]); f = np.concatenate([h.F + i[j] for j, h in enumerate(H)]); V.append(v[f].reshape(-1, 3)); N.append(formas.normales(v, f, np.concatenate([np.full(len(h.F), h.ang) for h in H])).reshape(-1, 3)); U.append(np.concatenate([uvh(h) for h in H])[f].reshape(-1, 2))
    V, N, U = map(np.concatenate, (V, N, U)); q = np.c_[np.round(V * 2e5), np.round(N * 100), np.round(U * 60000)].astype(np.int64); _, a, b = np.unique(q, axis=0, return_index=True, return_inverse=True); F = b.ravel().reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0])]; return V[a], N[a], U[a], F

def islas(m):
    """islas del desplegado original que siguen en uso: número por triángulo"""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    w = np.unique(np.round(m.U * 65536).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); G = w[m.F]; n = w.max() + 1; l = connected_components(coo_matrix((np.ones(len(G) * 2), (np.r_[G[:, 0], G[:, 1]], np.r_[G[:, 1], G[:, 2]])), (n, n)), False)[1][G[:, 0]]; return np.unique(l, return_inverse=True)[1].ravel()
def marca(T, pad=1.5):
    """máscara de texeles de unos triángulos (en píxeles) y su esquina"""
    x, y, _, _ = pinta.trama(T, np.zeros((len(T), 3, 1)), pad); v = np.round(T.reshape(-1, 2)).astype(int); x, y = np.r_[np.asarray(x, int), v[:, 0]], np.r_[np.asarray(y, int), v[:, 1]]; o = np.array([y.min(), x.min()]); q = np.zeros((np.ptp(y) + 1, np.ptp(x) + 1), bool); q[y - o[0], x - o[1]] = True; return q, o
CHOQUE = {   # [x, z, ancho, fondo, y0, y1]
    'k_horno': [[0, 0, 1.78, 1.5, 0, .33], [0, 0, 1.42, 1.36, 0, 1.4]], 'k_pozo': [[0, 0, 1.76, .9, 0, .77], [0, 0, .9, 1.76, 0, .77], [0, 0, 1.4, 1.4, 0, .77], [-.62, .09, .1, .1, 0, 2.1], [.58, .09, .1, .1, 0, 2.1]], 'k_buzon': [[0, 0, .56, .56, 0, 1.52]], 'k_surtidor': [[0, 0, .78, .78, 0, .26], [0, 0, .58, .58, 0, 2.7]],
    'k_sulky': [[-.64, -.9, .2, 1.24, 0, 1.24], [.64, -.9, .2, 1.24, 0, 1.24], [0, -1.0, .98, 1.24, .55, 1.5], [0, -.16, .86, .5, .7, 1], [-.4, .36, .08, .08, 0, 1], [.4, .36, .08, .08, 0, 1], [-.4, .8, .07, 1.62, .9, 1.03], [.4, .8, .07, 1.62, .9, 1.03]],
    'k_moto': [[.05, 0, .26, 2.0, 0, .75], [.1, .42, .66, .22, .9, 1.07]], 'k_zorra': [[0, 0, 1.92, 1.64, 0, .75], [0, 0, .82, .46, .75, 1.38]], 'k_carrete': [[0, 0, .58, .6, 0, .72]],
    'k_armon': [[-.6, -.76, .2, 1.25, 0, 1.25], [.6, -.76, .2, 1.25, 0, 1.25], [0, -.76, .7, 1.52, .5, 1.36], [0, .3, 1.06, .1, .68, .8], [0, .8, .1, 1.5, .6, .74], [0, .74, .12, .12, 0, .66]]}
CUBRE = {'k_horno': [[0, 0, 1.78, 1.5, 0, 1.3]], 'k_pozo': [[0, 0, 1.76, 1.76, 0, .77]], 'k_buzon': [[0, 0, .56, .56, 0, 1.52]], 'k_surtidor': [[0, 0, .62, .62, 0, 2.1]], 'k_sulky': [[0, -.95, 1.44, 1.24, 0, 1.35]], 'k_moto': [[.05, 0, .3, 1.9, 0, .75]], 'k_zorra': [[0, 0, 1.92, 1.64, 0, .75]], 'k_carrete': [], 'k_armon': [[0, -.76, 1.36, 1.5, 0, 1.3]]}
LIV = {'k_horno': 1900, 'k_pozo': 2700, 'k_buzon': 1400, 'k_surtidor': 2700, 'k_sulky': 3000, 'k_moto': 3000, 'k_zorra': 3000, 'k_carrete': 2400, 'k_armon': 3000}; TOL = {'k_sulky': 1.8, 'k_zorra': 2.3, 'k_moto': 2., 'k_armon': 1.5, 'k_surtidor': 1.2}; CHICO = {'k_sulky': .13, 'k_zorra': .12, 'k_moto': .08, 'k_armon': .1}
DENS = {'k_buzon': 1.7, 'k_carrete': 1.45, 'k_surtidor': 1.15, 'k_moto': 1.35, 'k_horno': .85, 'k_pozo': .85, 'k_armon': .85, 'k_sulky': .85, 'k_zorra': .9}
ORDEN = ['k_horno', 'k_pozo', 'k_buzon', 'k_surtidor', 'k_sulky', 'k_moto', 'k_zorra', 'k_carrete', 'k_armon']

def registra():
    """assets/tripo.json: solo las entradas de esta plancha, de una vez"""
    p = A + '/assets/tripo.json'; t = json.load(open(p)); q = {k: dict(f='tripo_ciudad', m=[i], e=[[1, 0, 0], [0, 1, 0], [0, 0, 1]], s=1, b=[0, 0, 0], luz=LUZ.get(k, [1.0, .97, .91]), ent=1) for i, k in enumerate(ORDEN)}; t = json.load(open(p)); t = {**{k: v for k, v in t.items() if v['f'] != 'tripo_ciudad'}, **q}; open(p + '.tmp', 'w').write(json.dumps(t, separators=(',', ':'))); os.replace(p + '.tmp', p)
def _suelta(H):   # los materiales son funciones y no viajan entre procesos
    for h in H: h.mat = None
    return H
def _pieza(a):
    k, cruda, im = a; m, H, re, vec = arma(k, cruda, im); return k, m, _suelta(H), re
def _hornea(a):
    k, cruda, im, f = a; m, H, re, vec = arma(k, cruda, im); return k, pinta.hornea(unicas(H), nube_de(m, H, 1500000), DPM.get(k, 600) * f, vec, 96)
def _liviana(a):
    k, cruda, im = a; formas.Q['tol'] = TOL.get(k, 1.); m, H, _, _ = arma(k, cruda, im, False); V, F, n = [m.V], [m.F], len(m.V)   # las tapas se reducen junto con lo original; lo que mide menos de un puño no va
    for h in H:
        if h.tapa: V.append(h.V); F.append(h.F + n); n += len(h.V)
    V = np.concatenate(V); return k, Malla(V, np.zeros((len(V), 2)), np.concatenate(F)), [h for h in _suelta(H) if not h.tapa and np.linalg.norm(np.ptp(h.V, 0)) > CHICO.get(k, .085)]
def completa(D, im, P):
    """las nueve piezas en su textura común de 4096: las islas originales se corren enteras, sin remuestrear, y en el lugar que dejó lo cortado entra lo nuevo"""
    from multiprocessing import Pool
    with Pool(4) as po: R = po.map(_pieza, [(k, P[k], im) for k in ORDEN], 1)
    im2 = im.copy(); IS = []; cel = 4
    for k, m, H, re in R:
        i = re[:, :2].astype(int); im2[i[:, 0], i[:, 1]] = np.clip(re[:, 2:5], 0, 255); l = islas(m); T = m.U[m.F] * LADO - .5
        for c in range(l.max() + 1): q, o = marca(T[l == c]); IS.append((k, c, q, o))
    anc = lambda q: np.pad(q, 2)   # dos texeles de aire por lado
    viejo = [np.asarray(anc(q)) for _, _, q, _ in IS]; print('islas originales', len(IS), 'ocupan %.1f %%' % (100 * sum(q.sum() for q in viejo) / LADO ** 2))
    for f in (.95, .9, .86, .82, .78, .74, .7, .66, .62, .58, .54, .5):
        NU = []
        for k, m, H, re in R:
            for h in unicas(H): d = DPM.get(k, 600) * f * h.dens; wh = np.ceil(h.T.max(0) * d).astype(int) + 1; q = np.zeros(wh, bool); x, y, _, _ = pinta.trama((h.T * d)[h.F][..., ::-1], np.zeros((len(h.F), 3, 1)), 1.); s = (x >= 0) & (y >= 0) & (x < wh[1]) & (y < wh[0]); q[y[s], x[s]] = True; NU.append((k, h, q, d))
        ar = (sum(q.sum() for q in viejo) + sum(q.sum() for *_, q, _ in NU)) / LADO ** 2; print('  densidad nueva x%.2f -> %.1f %%' % (f, ar * 100))
        if ar > .84: continue
        try: pos = pinta.acomoda(viejo + [np.pad(q, 2) for *_, q, _ in NU], LADO, cel); break
        except ValueError as e: print('  ', e)
    with Pool(4) as po: S = dict(po.map(_hornea, [(k, P[k], im, f) for k in ORDEN], 1))
    nu = np.zeros((LADO, LADO, 3), 'f4'); ll = np.zeros((LADO, LADO), bool); UV = {}; PO = {}
    for (k, c, q, o), (y, x) in zip(IS, pos): y += 2; x += 2; a, b = np.where(q); u, v = np.clip(a + o[0], 0, LADO - 1), np.clip(b + o[1], 0, LADO - 1); nu[a + y, b + x] = im2[u, v]; ll[a + y, b + x] = True; PO[k, c] = (x - o[1], y - o[0])
    for (k, h, q, d), (y, x) in zip(NU, pos[len(IS):]): y += 2; x += 2; a, b, d2 = S[k][h.id]; assert a.shape[:2] == q.shape and abs(d - d2) < 1e-6; s = a.shape; nu[y:y + s[0], x:x + s[1]][b] = a[b]; ll[y:y + s[0], x:x + s[1]] |= b; UV[k, h.id] = (x, y, d)
    nu = pinta.extiende(nu, ll); M = []
    for k, m, H, re in R:
        l = islas(m); co = np.array([PO[k, c] for c in range(l.max() + 1)])[l]; T = m.U[m.F] * LADO + co[:, None]; m2 = Malla(m.V[m.F].reshape(-1, 3), np.zeros((len(m.F) * 3, 2)), np.arange(len(m.F) * 3).reshape(-1, 3)); M.append((k, *funde(m2, H, T.reshape(-1, 2) / LADO, lambda h: (h.T[:, ::-1] * UV[k, h.id][2] + [UV[k, h.id][0] + .5, UV[k, h.id][1] + .5]) / LADO))); print(' ', k, 'original', len(m.F), 'nuevo', sum(len(h.F) for h in H), 'total', len(M[-1][4]), 'medida', np.ptp(M[-1][1], 0).round(2), 'desde', M[-1][1].min(0).round(3))
    return M, nu

def liviana(D, im, P, M, tex):
    """copia de 2048 para adentro del HTML: lo original se reduce, lo nuevo se modela con menos lados, y el color se hornea desde la completa"""
    import xatlas, fast_simplification as fs
    from multiprocessing import Pool
    L = 2048; SAL = A + '/assets/plancha_ciudad'; os.makedirs(SAL, exist_ok=True)
    with Pool(4) as po: R = po.map(_liviana, [(k, P[k], im) for k in ORDEN], 1)
    AT = xatlas.Atlas(); G = []
    for (k, m, H), (_, V, N, U, F) in zip(R, M):
        w = malla.suelda(m.V); v0 = np.zeros((w.max() + 1, 3), 'f4'); v0[w] = m.V; f0 = w[m.F]; f0 = f0[(f0[:, 0] != f0[:, 1]) & (f0[:, 1] != f0[:, 2]) & (f0[:, 2] != f0[:, 0])]; nn = sum(len(h.F) for h in H); q = max(LIV[k] - nn, 350); Vr, Fr = v0, f0.astype('i4')
        for ag in (3, 5, 7, 8):
            if len(Fr) > q * 1.03: Vr, Fr = fs.simplify(Vr.astype('f4'), Fr.astype('i4'), target_count=q, agg=ag)
        o = [len(Vr)]
        for h in H: o.append(o[-1] + len(h.V))
        Vt = np.concatenate([Vr] + [h.V for h in H]); Ft = np.concatenate([Fr] + [h.F + o[i] for i, h in enumerate(H)]); an = np.concatenate([np.full(len(Fr), 50.)] + [np.full(len(h.F), h.ang) for h in H]); w = malla.suelda(Vt, 1e-4); vv = np.zeros((w.max() + 1, 3)); vv[w] = Vt; Ft = w[Ft]; t = vv[Ft]; ok = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) > 1e-9; Ft, an = Ft[ok], an[ok]
        no = formas.normales(vv, Ft, an); _, sp, su, sn = pinta.muestras(V, F, 1600000, np.random.default_rng(1), U[F], N[F]); sn = nor(sn); ar = cKDTree(sp); s = np.ones(len(sp), bool)
        for d in (.007, .014): j = ar.query(sp + sn * d, workers=-1)[1]; e = sp[j] - sp; h = np.einsum('ij,ij->i', e, sn); s &= ~((h > .003) & (np.linalg.norm(e - sn * h[:, None], axis=1) < .004) & (np.einsum('ij,ij->i', sn, sn[j]) > .5))
        sp, su, sn = sp[s], su[s], sn[s];   # lo que quedó tapado por otra chapa no pinta
        AT.add_mesh((vv * DENS.get(k, 1)).astype('f4'), Ft.astype('u4')); G.append((k, vv, Ft, no, sp, color(tex, su), nor(sn))); print('  liviana', k, 'original', len(m.F), '->', len(Fr), 'nuevo', nn, 'total', len(Ft))
    po = xatlas.PackOptions(); po.resolution = L; po.padding = 3; po.bilinear = True; co = xatlas.ChartOptions(); co.max_cost = 3.5; AT.generate(chart_options=co, pack_options=po); print('  atlas', AT.width, AT.height, AT.atlas_count, round(AT.utilization, 3)); assert AT.atlas_count == 1
    esc = np.array([AT.width, AT.height]) / max(AT.width, AT.height); img = np.zeros((L, L, 3), 'f4'); ll, adn = np.zeros((L, L), bool), np.zeros((L, L), bool); B = bytearray(); J = {}
    def mete(a): o = len(B); s = a.tobytes(); B.extend(s + b'\0' * (-len(s) % 12)); return o
    for i, (k, vv, Ft, no, sp, col, sn) in enumerate(G):
        vm, fi, uv = AT[i]; uv = uv * esc; tr = vv[vm][fi]; o = {tuple(sorted(f)): j for j, f in enumerate(Ft.tolist())}; j = np.array([o[tuple(sorted(f))] for f in vm[fi].tolist()]); g = np.zeros((len(fi), 3, 3))
        for c in range(3):
            for e in range(3): s = Ft[j][:, e] == vm[fi][:, c]; g[s, c] = no[j[s], e]
        x, y, Z, _, den = pinta.trama(uv[fi] * L - .5, np.concatenate([tr, g], 2), 1.2, True); ok = (x >= 0) & (y >= 0) & (x < L) & (y < L); x, y, Z, den = x[ok], y[ok], Z[ok], den[ok]; s = den | ~adn[y, x]; x, y, Z, den = x[s], y[s], Z[s], den[s]; adn[y[den], x[den]] = True;   # el borde estirado de una isla no pisa a otra
        dn = DENS.get(k, 1); K = .05 / dn; dd, ii = cKDTree(np.c_[sp, sn * K]).query(np.c_[Z[:, :3] + nor(Z[:, 3:]) * .003, nor(Z[:, 3:]) * K], k=4, workers=-1); ww = 1 / (dd + .002 / dn); img[y, x] = (col[ii] * ww[..., None]).sum(1) / ww.sum(1)[:, None] * LUZ.get(k, [1.0, .97, .91]); ll[y, x] = True
        PP, NO, UU = tr.reshape(-1, 3), g.reshape(-1, 3), uv[fi].reshape(-1, 2); q = np.c_[np.round(PP * 1e5), np.round(NO * 60), np.round(UU * 32767)].astype(np.int64); _, a, b = np.unique(q, axis=0, return_index=True, return_inverse=True); FI = b.ravel(); PP, NO, UU = PP[a], NO[a], UU[a]; UU = np.c_[UU[:, 0], 1 - UU[:, 1]]; lo = PP.min(0); es = np.maximum(np.ptp(PP, 0), 1e-6); assert len(PP) < 65536
        J[k] = {'p': [{'n': 'raiz', 'pa': None, 't': [0, 0, 0], 'q': [0, 0, 0, 1], 'm': [{'m': 't46', 'n': len(PP), 'k': len(FI), 'lo': [round(float(v), 5) for v in lo], 'es': [round(float(v), 6) for v in es], 'P': mete(np.round((PP - lo) / es * 65535).astype('<u2')), 'N': mete(np.round(NO * 127).astype('i1')), 'C': mete(np.full((len(PP), 3), 255, 'u1')), 'I': mete(FI.astype('<u2')), 'U': mete(np.round(np.clip(UU, 0, 1) * 32767).astype('<i2')), 'um': 1}]}], 'tri': len(FI) // 3, 'col': CHOQUE[k], 'cub': CUBRE[k]}
    img = pinta.extiende(img, ll); Image.fromarray(np.clip(img, 0, 255).astype('u1')).save(SAL + '/t46.jpg', quality=84, optimize=True); open(SAL + '/plancha_ciudad.bin', 'wb').write(bytes(B)); json.dump(J, open(SAL + '/plancha_ciudad.json', 'w'), separators=(',', ':')); print('  bin', len(B), 'jpg', os.path.getsize(SAL + '/t46.jpg'), 'tri', sum(q['tri'] for q in J.values()))

def prueba(D, k, sal, fino):
    t0 = time.time(); im = np.asarray(Image.open(D + '/tex.png').convert('RGB')); m, H, re, vec = arma(k, malla.lee(D)[k], im, fino); im = aplica(im, re); dpm = DPM.get(k, 600); S = pinta.hornea(unicas(H), nube_de(m, H), dpm, vec, 48); L = 4096; pos = pinta.acomoda([S[h.id][1] for h in unicas(H)], L); nu = np.zeros((L, 4096, 3), 'f4'); ll = np.zeros((L, 4096), bool); U = {}
    for h, (y, x) in zip(unicas(H), pos): a, b, d = S[h.id]; s = a.shape; nu[y:y + s[0], x:x + s[1]][b] = a[b]; ll[y:y + s[0], x:x + s[1]] |= b; U[h.id] = (y, x, d)
    nu = pinta.extiende(nu, ll); T = np.r_[im, nu.astype('u1')]; T = np.asarray(Image.fromarray(T).resize((2048, 4096), Image.LANCZOS)); uvh = lambda h: (h.T[:, ::-1] * U[h.id][2] + [U[h.id][1] + .5, U[h.id][0] + 4096.5]) / [4096, 8192]; R = funde(m, H, m.U * [1, .5], uvh); glb(sal, [(k, *R)], jpg(T, 90)); print(k, 'original', len(m.F), 'nuevo', sum(len(h.F) for h in H), 'medida', np.ptp(R[0], 0).round(3), 'min', R[0].min(0).round(3), '%.0f s' % (time.time() - t0))
if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'vista':   # junta las láminas de tools/lamina_glb.cjs en la vista previa
        W = Image.new('RGB', (1860, 1680))
        for i, k in enumerate(ORDEN): W.paste(Image.open('%s/%s.jpg' % (sys.argv[2], k)).crop((0, 560, 620, 1120)), (i % 3 * 620, i // 3 * 560))
        W.save(A + '/../recursos/calle_1938/vista_previa.jpg', quality=88)
    if len(sys.argv) == 2:
        D = sys.argv[1]; im = np.asarray(Image.open(D + '/tex.png').convert('RGB')); P = malla.lee(D); t0 = time.time(); M, tex = completa(D, im, P); tj = jpg(tex, 93); glb(A + '/modelos/tripo_ciudad.glb', M, tj); print('completa', round(os.path.getsize(A + '/modelos/tripo_ciudad.glb') / 1e6, 1), 'MB', '%.0f s' % (time.time() - t0)); registra(); tex = np.asarray(Image.open(io.BytesIO(tj)).convert('RGB')); liviana(D, im, P, M, tex); R = A + '/../recursos/calle_1938'; os.makedirs(R, exist_ok=True); open(R + '/calle_1938.glb', 'wb').write(open(A + '/modelos/tripo_ciudad.glb', 'rb').read()); print('listo %.0f s' % (time.time() - t0))
    if len(sys.argv) > 3: prueba(sys.argv[1], sys.argv[2], sys.argv[3], len(sys.argv) < 5)
