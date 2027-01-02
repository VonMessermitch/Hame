"""Pintura, lámina PBR y escritura de los Vickers con Bofors (tools/vickers_bofors.py). La pintura se calcula en metros sobre la pieza armada: polvo abajo y en los bordes,
   chorreado vertical, saltaduras en los cantos, escarapela y matrícula. El casco conserva su propia lámina; ésta viste sólo lo nuevo, con los mismos tonos."""
import io, json, struct
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import map_coordinates, distance_transform_edt, gaussian_filter
from breguet_xix_malla import normales, uni
from breguet_xix_piel import ruido, suave, mez, empaca, hexa, CELESTE, BLANCO
VERDE, TIERRA, ACERO, CREMA, LATON = (hexa(c) for c in ('4b5834', '70674f', '3a3b3a', '8f8b74', 'a07c3c'))
LETRA = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; BOCA = [3.]      # z de la boca: de ahí hacia atrás el caño está quemado
def letrero(t):
    I = Image.new('L', (1024, 300), 0); d = ImageDraw.Draw(I); d.text((512, 150), t, 255, ImageFont.truetype(LETRA, 190), 'mm'); return np.asarray(I, np.float32) / 255

def pinta(tipo, P, N, bo, deco):     # bo: distancia en m al canto de la pieza → color, altura en m, aspereza, metal
    y = P[..., 1]; sh = y.shape; n1, n2, n3 = ruido(P, .55), ruido(P, .085), ruido(P, .011, 2); h = np.zeros(sh, np.float32); C = lambda c: np.broadcast_to(np.asarray(c, np.float32), sh + (3,)).copy(); ve = np.clip(1 - abs(N[..., 1]) * 1.4, 0, 1)
    def polvo(c, k=1.): n4 = ruido(P, .028); d = (.55 * suave(.44, .76, .5 * n1 + .5 * n2 + .17 * np.exp(-bo / .018) + .18 * suave(1.15, .5, y)) + .45 * suave(.52, .60, .25 * n1 + .35 * n2 + .40 * n4 + .07 * np.exp(-bo / .025) + .05 * suave(1.1, .5, y))) * k; return mez(c, TIERRA * (1 + .25 * (n3 - .5))[..., None], .82 * d)
    def saltado(c, ru, cant=1.):       # pintura saltada: acero oscuro en los cantos
        k = suave(.62, .66, n3 * .62 + n2 * .38 + .17 * cant * np.exp(-bo / .005) - .045); c = mez(c, ACERO * 1.15, k * .9); return c, ru * (1 - k) + .42 * k, .55 * k, -.0004 * k
    if tipo in ('chapa', 'blindaje', 'soldadura', 'perno', 'arma', 'interior'):
        c = C({'interior': CREMA, 'arma': VERDE * .93}.get(tipo, VERDE)) * (1 + .30 * (n1 - .5) + .26 * (n2 - .5) + .10 * (n3 - .5))[..., None]; ru = .60 + .25 * (n2 - .5)
        cho = ruido(P * np.array([1, .09, 1], np.float32), .05); c *= (1 - .30 * ve * suave(.55, .75, cho))[..., None]
        if tipo == 'soldadura': h += .0004 * np.sin((P @ np.array([1., 1., 1.])) * 620); c *= .92
        if tipo == 'blindaje': h += .0007 * n2 + .0005 * n3
        if tipo == 'perno': c *= .9
        c = polvo(c, {'arma': .7, 'interior': .55, 'perno': .8}.get(tipo, 1.))
        for im, o, u, v, n, (a, b), al in deco:
            q = P - o; s, t = q @ u, q @ v; k = (N @ n > .8) & (abs(q @ n) < .06) & (abs(s) < a / 2) & (abs(t) < b / 2)
            if not k.any(): continue
            gas = al * (.96 - .5 * suave(.52, .66, n2[k] * .6 + n3[k] * .4))
            if isinstance(im, str): r = np.hypot(s[k], t[k]) / (a / 2); cc = c[k]; c[k] = cc + (np.where(((r < .32) | (r > .67))[:, None], CELESTE * .78, BLANCO * .80) - cc) * (gas * (r < .98))[:, None]
            else: w = map_coordinates(im, [(.5 - t[k] / b) * im.shape[0], (.5 + s[k] / a) * im.shape[1]], order=1); f = np.broadcast_to(hexa('15171d'), (k.sum(), 3)).copy(); c[k] = f + (hexa('b9bbb5') - f) * (w * gas)[:, None]
        c, ru, met, q = saltado(c, ru, {'arma': .6, 'perno': .15, 'soldadura': 0}.get(tipo, 1.)); return c, h + q + .00025 * n3, ru, met
    if tipo == 'oruga': return C(hexa('45433c')) * (1 + .7 * (n2 - .5) + .3 * (n3 - .5))[..., None], h, .55 + 0 * n2, h + .35
    if tipo == 'acero': c = C(ACERO * .8) * (1 + .35 * (n2 - .5) + .2 * (n3 - .5))[..., None]; c = mez(c, TIERRA * .8, .35 * suave(.5, .75, n1)); return c, .0002 * n3, .44 + .25 * (n2 - .5), h + .65
    if tipo == 'tubo': c = C(VERDE * .8) * (1 + .3 * (n2 - .5))[..., None]; c = mez(c, ACERO * .62, .92 * suave(BOCA[0] - .55, BOCA[0] - .12, P[..., 2] + .12 * (n2 - .5))); c, ru, met, q = saltado(polvo(c, .5), .5 + .2 * (n2 - .5), .5); return c, q, ru, np.maximum(met, .3)
    B = dict(laton=(LATON, .32, .9), at=(hexa('1d1f21'), .5, .1), ati=(hexa('6b6c35'), .5, .05), at_b=(hexa('d8d4c6'), .5, 0), ati_b=(hexa('b3261c'), .5, 0), capsula=(hexa('b98a4a'), .3, .9)).get(tipo)
    if B: return C(B[0]) * (1 + .25 * (n2 - .5) + .1 * (n3 - .5))[..., None], h, B[1] + .25 * (n2 - .5), h + B[2]
    if tipo == 'cuero': c = C(hexa('4a3220')) * (1 + .5 * (n2 - .5))[..., None]; return mez(c, hexa('7b5a3c'), .5 * suave(.55, .75, n3)), .0006 * n3, .62 + .2 * (n2 - .5), h
    if tipo == 'lona': return C(hexa('6c6748')) * (1 + .5 * (n2 - .5))[..., None], .0012 * n2 + .0003 * np.sin(P[..., 0] * 1500), .9 + 0 * n2, h
    if tipo == 'piso':     # chapa estampada en rombos
        x, z = P[..., 0], P[..., 2]; u, v = (x + z) / .036, (x - z) / .036; fu, fv = (u % 1) - .5, (v % 1) - .5; al = (np.floor(u) + np.floor(v)) % 2; a_, b_ = np.where(al > 0, fu, fv), np.where(al > 0, fv, fu); k = 1 - suave(.7, 1., np.hypot(a_ / .42, b_ / .13)); c = C(VERDE * .62) * (1 + .4 * (n2 - .5))[..., None]; c = mez(c, TIERRA * .85, .6 * suave(.4, .7, n1) * (1 - k)); return mez(c, ACERO * 1.5, .7 * k), .0016 * k, .6 - .2 * k, .7 * k
    if tipo == 'faro': return C(hexa('b9c0c2')), h, h + .15, h + .5
    if tipo == 'vidrio': return C(hexa('20303a')), h, h + .1, h
    return C(hexa('0c0c0c')), h, h + .95, h      # hueco

def sombra(Ps, Ns, a, c=.025):     # oclusión: rayos sobre una grilla con todo el vehículo
    o = np.array([-1.6, -.1, -2.3]); n = (np.array([3.2, 2.9, 5.8]) / c).astype(int); G = np.zeros(n + 1, bool); r = np.random.default_rng(3)
    A = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1) / 2; k = np.minimum(np.ceil(A / c ** 2 * 3).astype(int) + 1, 9000); i = np.repeat(np.arange(len(a)), k); u = r.random((len(i), 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; q = a[i, 0] + (a[i, 1] - a[i, 0]) * u[:, :1] + (a[i, 2] - a[i, 0]) * u[:, 1:]; j = ((q - o) / c).astype(int); j = j[((j >= 0) & (j <= n)).all(1)]; G[tuple(j.T)] = True
    k = np.arange(48) + .5; ph = np.arccos(1 - 2 * k / 48); th = np.pi * (1 + 5 ** .5) * k; S = np.zeros(len(Ps)); W = np.zeros(len(Ps)); q0 = Ps + Ns * c * 1.6
    for d in np.c_[np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)]:
        w = np.clip(Ns @ d, 0, 1); l = np.ones(len(Ps)); viv = np.where(w > .05)[0]
        for t in np.linspace(.5, .01, 13): j = ((q0[viv] + d * t - o) / c).astype(int); ok = ((j >= 0) & (j <= n)).all(1); g = G[tuple(np.clip(j, 0, n).T)] & ok; l[viv[g]] = t / .5 * .8
        S += w * l; W += w
    return (S / np.maximum(W, 1e-6)).astype(np.float32)

def lamina(grupos, sueltos, ocl, lado, deco):   # grupos: piezas por nodo; sueltos: los que se pintan sin sombra (peines)
    L = []; libre = {id(p.panio) for G in sueltos for p in G}
    for G in list(grupos) + list(sueltos):
        if not G: continue
        no, _ = normales(G); k = 0
        for p in G: p.N = no[k:k + 3 * len(p.F)].reshape(-1, 3, 3); k += 3 * len(p.F); L.append(p)
    due = {}
    for p in L: due.setdefault(id(p.panio), p)
    K = list(due.values()); mn = np.array([p.U.min(0) for p in K]); tam = np.array([(p.U.max(0) - p.U.min(0)) * p.den for p in K]); rot = tam[:, 0] > tam[:, 1]; T0 = np.where(rot[:, None], tam[:, ::-1], tam); a, b = lado * .01, lado * .6; m = 3 if lado > 2000 else 1
    for _ in range(18):
        c = (a + b) / 2; R = empaca(np.ceil(T0 * c).astype(int) + 2, lado, m); a, b = (a, c) if R is None else (c, b)
    T = np.ceil(T0 * a).astype(int) + 2; R = empaca(T, lado, m); ppm = a; print('   lámina %d: %d paños, %.0f px/m, uso %.0f%%' % (lado, len(K), ppm, 100 * T.prod(1).sum() / lado ** 2), flush=True)
    col = np.zeros((lado, lado, 3), np.uint8); nor = np.full((lado, lado, 3), (128, 128, 255), np.uint8); orm = np.full((lado, lado, 3), (255, 160, 0), np.uint8); lle = np.zeros((lado, lado), bool); AO = []
    for p, mi, r, t, o in zip(K, mn, rot, T, R):
        UV = (p.U - mi) * p.den * ppm + 1; UV = UV if r else UV[:, ::-1]; p.panio.uv = (UV + [o[1], o[0]]) / lado; H, W = t; IP = np.full((H, W, 3), np.nan, np.float32); IN = np.zeros((H, W, 3), np.float32); q = UV[p.F]
        for f in range(len(q)):
            a_, b_, c_ = q[f]; x0, y0 = np.maximum(np.floor(q[f].min(0) - .8).astype(int), 0); x1, y1 = np.minimum(np.ceil(q[f].max(0) + .8).astype(int), [W - 1, H - 1]); dt = (b_[0] - a_[0]) * (c_[1] - a_[1]) - (c_[0] - a_[0]) * (b_[1] - a_[1])
            if abs(dt) < 1e-7 or x1 < x0 or y1 < y0: continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); w1 = ((X - a_[0]) * (c_[1] - a_[1]) - (c_[0] - a_[0]) * (Y - a_[1])) / dt; w2 = ((b_[0] - a_[0]) * (Y - a_[1]) - (X - a_[0]) * (b_[1] - a_[1])) / dt; w0 = 1 - w1 - w2; e = -.8 / max(1., np.sqrt(abs(dt)) * .7); k = (w0 > e) & (w1 > e) & (w2 > e)
            if not k.any(): continue
            w = np.stack([w0, w1, w2], -1)[k]; yy, xx = Y[k].astype(int), X[k].astype(int); IP[yy, xx] = w @ p.P[p.F[f]]; IN[yy, xx] = w @ p.N[f]
        vac = np.isnan(IP[..., 0])
        if vac.all(): IP[:] = p.P[p.F[0, 0]]; IN[:] = p.N[0, 0]; vac[:] = False
        bo = (distance_transform_edt(np.pad(~vac, 1))[1:-1, 1:-1] / (ppm * p.den)).astype(np.float32)
        if vac.any(): i = distance_transform_edt(vac, return_distances=False, return_indices=True); IP, IN = IP[tuple(i)], IN[tuple(i)]
        IN = uni(IN).astype(np.float32); c, h, ru, me = pinta(p.tipo, IP, IN, bo, deco); s = max(1, int(round(ppm * p.den / 30)))
        if id(p.panio) not in libre: AO.append((IP[::s, ::s], IN[::s, ::s], (H, W), o))
        g1, g0 = np.gradient(h * ppm * p.den) if min(H, W) > 1 else (0 * h, 0 * h); n = uni(np.stack([-g0, g1, np.ones_like(h)], -1)); Y, X = o
        col[Y:Y + H, X:X + W] = np.clip(c * 255, 0, 255); nor[Y:Y + H, X:X + W] = np.clip(n * 127.5 + 128, 0, 255); orm[Y:Y + H, X:X + W, 1] = np.clip(ru, .1, 1) * 255; orm[Y:Y + H, X:X + W, 2] = np.clip(me, 0, 1) * 255; lle[Y:Y + H, X:X + W] = True
    oc = sombra(np.concatenate([a[0].reshape(-1, 3) for a in AO]), np.concatenate([a[1].reshape(-1, 3) for a in AO]), np.concatenate([p.P[p.F] for G in grupos for p in G] + [ocl])); k = 0
    for P, _, (H, W), (Y, X) in AO:
        n = P.shape[0] * P.shape[1]; a = oc[k:k + n].reshape(P.shape[:2]); k += n; a = gaussian_filter(a, .6, mode='nearest'); yy, xx = np.meshgrid(np.linspace(0, a.shape[0] - 1, H), np.linspace(0, a.shape[1] - 1, W), indexing='ij'); a = np.clip(map_coordinates(a, [yy, xx], order=1, mode='nearest') * 1.15, .15, 1)
        orm[Y:Y + H, X:X + W, 0] = a * 255; col[Y:Y + H, X:X + W] = (col[Y:Y + H, X:X + W] * (.50 + .50 * a)[..., None]).astype(np.uint8)
    i = distance_transform_edt(~lle, return_distances=False, return_indices=True); return [im[tuple(i)] for im in (col, nor, orm)]

def escribe(ruta, nodos, mallas, lam, base, anim, extras, nombre, credito, fino):   # nodos: nombre → dict(padre, pos, rot, malla, extra); mallas: nombre → (piezas, trozos de la base)
    B = bytearray(); BV, AC, MS, IM = [], [], [], []
    def vista(b, t=None):
        B.extend(b'\0' * (-len(B) % 4)); BV.append(dict(buffer=0, byteOffset=len(B), byteLength=len(b), **({'target': t} if t else {}))); B.extend(b); return len(BV) - 1
    def acc(a, ti, t=None, mm=False):
        a = np.asarray(a); ct = {'f': 5126, 'u': 5123 if a.dtype.itemsize == 2 else 5125}[a.dtype.kind]; AC.append(dict(bufferView=vista(a.tobytes(), t), componentType=ct, count=len(a), type=ti, **(dict(min=np.atleast_1d(a.min(0)).tolist(), max=np.atleast_1d(a.max(0)).tolist()) if mm else {}))); return len(AC) - 1
    def jpg(a, c, pa=0): f = io.BytesIO(); Image.fromarray(a).save(f, 'JPEG', quality=c, subsampling=pa, optimize=True); return f.getvalue()
    col, nor, orm = lam; g = len(col); MA = []
    def material(n, ims, oc):
        k = len(IM); IM.extend(dict(bufferView=vista(b), mimeType='image/jpeg') for b in ims); MA.append(dict(name=n, doubleSided=not oc, pbrMetallicRoughness=dict(baseColorTexture=dict(index=k), metallicRoughnessTexture=dict(index=k + 1)), normalTexture=dict(index=k + 2), **(dict(occlusionTexture=dict(index=k + 1)) if oc else {})))
    material('forja', [jpg(col, 90, 2), jpg(np.asarray(Image.fromarray(orm).resize((g // 2,) * 2, Image.BOX)) if fino else orm, 86), jpg(nor, 88)], True)
    if any(b for _, b in mallas.values()): material('vickers', base, False)
    im = {}; tris = {}
    for n, (L, Bs) in mallas.items():
        pr = []; tris[n] = 0
        for mat in (0, 1):
            if mat == 0 and L: P = np.concatenate([p.P[p.F].reshape(-1, 3) for p in L]); N = np.concatenate([p.N.reshape(-1, 3) for p in L]); U = np.concatenate([p.panio.uv[p.F].reshape(-1, 2) for p in L])
            elif mat == 1 and Bs: P, N, U = (np.concatenate([b[k][b[3]].reshape(-1, b[k].shape[1]) for b in Bs]) for k in (0, 1, 2))
            else: continue
            A = np.c_[P, N, U].astype(np.float32); _, i, v = np.unique(np.round(A, 4), axis=0, return_index=True, return_inverse=True); A = A[i]; F = v.ravel().reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; tris[n] += len(F)
            pr.append(dict(attributes=dict(POSITION=acc(A[:, :3], 'VEC3', 34962, True), NORMAL=acc(uni(A[:, 3:6]).astype(np.float32), 'VEC3', 34962), TEXCOORD_0=acc(A[:, 6:], 'VEC2', 34962)), indices=acc(F.ravel().astype(np.uint16 if len(A) < 65536 else np.uint32), 'SCALAR', 34963), material=mat))
        if pr: im[n] = len(MS); MS.append(dict(name=n, primitives=pr))
    nom = list(nodos); ind = {n: i + 1 for i, n in enumerate(nom)}; ND = [dict(name=nombre, children=[], extras=extras)]; tot = 0
    for n in nom:
        d = nodos[n]; nd = dict(name=n); ND.append(nd)
        if np.abs(d['pos']).max() > 1e-9: nd['translation'] = [round(float(v), 6) for v in d['pos']]
        if d.get('rot') is not None: nd['rotation'] = [float(v) for v in d['rot']]
        if d.get('extra'): nd['extras'] = d['extra']
        if d['malla'] in im: nd['mesh'] = im[d['malla']]; tot += tris[d['malla']]
    for n in nom: (ND[ind[nodos[n]['padre']]] if nodos[n]['padre'] else ND[0]).setdefault('children', []).append(ind[n])
    AN = []
    for an, pistas in anim.items():
        S, Cc = [], []
        for n, ca, ts, vs in pistas: S.append(dict(input=acc(np.array(ts, np.float32), 'SCALAR', None, True), output=acc(np.array(vs, np.float32), 'VEC4' if ca == 'rotation' else 'VEC3'), interpolation='LINEAR')); Cc.append(dict(sampler=len(S) - 1, target=dict(node=ind[n], path=ca)))
        AN.append(dict(name=an, samplers=S, channels=Cc))
    B.extend(b'\0' * (-len(B) % 4)); J = dict(asset=dict(version='2.0', generator='tools/vickers_bofors.py', copyright=credito), scene=0, scenes=[dict(nodes=[0])], nodes=ND, meshes=MS, accessors=AC, bufferViews=BV, images=IM, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], textures=[dict(source=i, sampler=0) for i in range(len(IM))], materials=MA, buffers=[dict(byteLength=len(B))], **({'animations': AN} if AN else {}))
    j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4); z = 28 + len(j) + len(B)
    with open(ruta, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, z) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x4E4942) + B)
    print('  ', ruta.split('/')[-1], tot, 'triángulos dibujados, %.1f MB' % (z / 1e6), {k: v for k, v in tris.items() if v > 900}, flush=True)
