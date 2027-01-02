"""Lámina PBR del Breguet XIX y escritura del .glb. La pintura se calcula en el espacio del avión (metros), no sobre el desplegado: costillas, remaches,
   escarapelas, bandera y hollín caen donde corresponde en cualquier paño. Lo usa tools/breguet_xix.py."""
import io, json, struct
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates, distance_transform_edt, zoom, gaussian_filter
from breguet_xix_malla import normales, uni
RNG = np.random.default_rng(19); RED = RNG.random((64, 64, 64)).astype(np.float32); hexa = lambda s: np.array([int(s[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255
VERDE, VERDE2, CELESTE, BLANCO, ORO, ALU = (hexa(c) for c in ('434c27', '4e5731', '6ba6d6', 'e4e2d8', 'd9a032', 'a9acab')); CELDAS = ('5', '7', '9', '12', '29')
def ruido(P, esc, oct=3):
    r = 0; a = .5; S = 0
    for o in range(oct): r = r + a * map_coordinates(RED, np.moveaxis(P / esc * 2 ** o + 7.3 * o, -1, 0), order=1, mode='grid-wrap'); S += a; a *= .5
    return (r / S).astype(np.float32)
suave = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mez = lambda a, b, k: a + (b - a) * k[..., None]; peri = lambda x, p: np.abs((x / p + .5) % 1 - .5) * p      # distancia al múltiplo más cercano
def escarapela(rgb, d, r): # celeste, blanco, celeste
    for q, c in ((1, CELESTE), (.68, BLANCO), (.32, CELESTE)): rgb = mez(rgb, c, 1 - suave(r * q - .004, r * q + .004, d))
    return rgb
TAB = [(-.24, .655, .048), (-.12, .655, .048), (0, .655, .055), (.12, .655, .048), (.24, .655, .048), (-.18, .535, .04), (-.06, .535, .04), (.06, .535, .04), (.18, .535, .04)]
def pinta(tipo, P, N):    # → color, altura en m, aspereza, metal
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; ax = abs(x); cero = np.zeros(x.shape, np.float32); n1, n2, n3 = ruido(P, 1.1), ruido(P, .16), ruido(P, .012, 2); h = cero.copy(); met = cero.copy(); C = lambda c: np.broadcast_to(np.asarray(c, np.float32), x.shape + (3,)).copy()
    verde = lambda: C(VERDE) * (1 + .22 * (n1 - .5) + .16 * (n2 - .5) + .05 * (n3 - .5))[..., None]; rug = .62 + .18 * (n2 - .5)
    remache = lambda u, v, pu, pv, r=.0042: np.sqrt(np.clip(1 - (peri(u, pu) ** 2 + (peri(v, pv) if pv else v) ** 2) / r ** 2, 0, 1))
    def gasta(rgb, k, c=ALU): return mez(rgb, c, k)
    if tipo in ('tela_ala', 'tela_cola', 'timon'):
        c = verde(); e = {'tela_ala': ax, 'tela_cola': np.where(abs(N[..., 1]) > .6, ax, y), 'timon': y}[tipo]; p = .25 if tipo == 'tela_ala' else .17; d = peri(e, p); h += -.0022 * (1 - np.cos(d / p * 2 * np.pi)) * .5 * 2; cinta = 1 - suave(.014, .017, d); h += .0006 * cinta
        hilo = (1 - suave(.002, .0045, d)) * (peri(z, .06) < .014); h += .0006 * hilo
        if tipo == 'timon':
            s0, s1 = .585, 1.83; f = (y - s0) / (s1 - s0); b = np.where((abs(f - .5) < 1 / 6)[..., None], BLANCO, CELESTE) * (1 + .06 * (n2 - .5) + .05 * (n1 - .5))[..., None]; cz, cy = 4.33, (s0 + s1) / 2; r = np.hypot(z - cz, y - cy); a = np.arctan2(y - cy, z - cz); rayo = .088 + .038 * (1 - np.abs((a / (2 * np.pi) * 32) % 2 - 1) * 1.6); sol = 1 - suave(-.003, .003, r - np.maximum(rayo, .08)); b = mez(b, ORO, sol); cara = (1 - suave(.0, .006, abs(r - .076))) * .5 + ((np.hypot(z - cz - .026, y - cy - .018) < .009) | (np.hypot(z - cz + .026, y - cy - .018) < .009) | ((abs(y - cy + .030) < .005) & (abs(z - cz) < .026))) * .6; b = mez(b, hexa('8a5a14'), cara * (r < .09)); c = mez(c, b, (f > 0).astype(np.float32))
        elif tipo == 'tela_ala':
            arr = (y > 1); borde = z < -2.83 + .035 * ax; d2 = peri(ax + .125, .25); h += .0007 * (1 - suave(.008, .014, d2)) * borde
            if arr.mean() > .5: c = np.where((N[..., 1] > 0)[..., None], escarapela(c, np.hypot(ax - 5.45, z + 1.98), .72), c)
            che = suave(-3.05, -3.11, z - .034 * ax) * (n3 > .68) * .4; c = gasta(c, che * suave(.45, .6, n2), hexa('7d7c62'))
        c *= (1 + .10 * cinta - .05 * suave(.02, .0, abs(d - .017)))[..., None]; c = mez(c, hexa('3a3524'), .22 * suave(.58, .8, n1) + .10 * suave(.6, .8, n2)); return c, h, rug + .12, met
    if tipo in ('ondulada', 'ondulada_morro', 'tela_fus'):
        cy = .09 if tipo != 'ondulada_morro' else .09 + .18 * np.clip((-3.05 - z) / 1.38, 0, 1); t = np.arctan2(ax, y - cy); s = t * .62; c = verde()
        if tipo == 'tela_fus':
            g = np.degrees(t); d = peri(g, 12.) ; h += .0035 * np.exp(-(d / 1.3) ** 2) - .0015 * (1 - np.cos(d / 12 * 2 * np.pi)); cu = peri(z - .74, .62); h += .0007 * (1 - suave(.016, .019, cu)); c *= (1 + .14 * np.exp(-(d / 1.5) ** 2) - .04 * (cu < .018))[..., None]; c = escarapela(c, np.hypot(z - 1.13, y - .09), .33)
        else:
            p = .038; f = (s / p) % 1; h += .0032 * (1 - np.abs(2 * f - 1)) ** 1.4; c *= (.90 + .20 * (1 - np.abs(2 * f - 1)))[..., None]; J = (-3.05, -2.34, -1.62, -.86, .02, .72) if tipo == 'ondulada' else (-4.30, -3.07)
            for j in J: d = abs(z - j); fr = 1 - suave(.020, .022, d); h = h * (1 - fr) + .0016 * fr; h += .0016 * remache(s, z - j - .011, .032, 0) + .0016 * remache(s, z - j + .011, .032, 0); c = mez(c, c * .80, fr * .5); c = gasta(c, fr * .4 * (n3 > .76))
            for g in (44, 96, 150): d = abs(s - np.radians(g) * .62); fr = 1 - suave(.014, .016, d); h = h * (1 - fr) + .0014 * fr; h += .0016 * fr * remache(z, d, .04, 0)
            if tipo == 'ondulada':      # estribo calado y puertas de visita
                k = (abs(z - .47) < .020) & (abs(y - .19) < .14); c[k] = hexa('11120d'); h[k] -= .006; k = np.maximum(abs(z + 2.66) - .16, abs(y + .12) - .13); m = 1 - suave(.0, .004, abs(k)); c *= (1 - .55 * m)[..., None]; h -= .0012 * m
            else:
                for g in (60, 118): d = abs(s - np.radians(g) * .62); m = 1 - suave(.0015, .004, d); c *= (1 - .6 * m)[..., None]; h -= .0015 * m
                for zc in (-4.1, -3.3): k = (abs(z - zc) < .035) & (abs(s - np.radians(116) * .62) < .012); c[k] = ALU * .6; h[k] += .004
            bri = suave(.70, .84, n2) * (n3 > .66); c = gasta(c, bri * .45)
        hol = 0
        for zz in (-4.02, -3.58): hol = hol + np.exp(-((y - .345 + .02 * (z - zz)) / (.05 + .05 * np.clip(z - zz, 0, 9))) ** 2) * (z > zz - .05) * np.exp(-np.clip(z - zz, 0, 9) / 1.1) * (ax > .2)
        c = mez(c, hexa('15140f'), np.clip(hol * (.55 + .5 * n2), 0, .85)); ace = suave(-.30, -.60, y) * suave(-3.6, -2.9, z) * suave(2.6, -.5, z) * suave(.40, .65, ruido(P * np.array([1, 1, .12]), .09)); c = mez(c, hexa('1d1a11'), .6 * ace)
        c = mez(c, hexa('3a3524'), .20 * suave(.55, .8, n1)); return c, h, np.clip(rug - .25 * ace + .2 * np.clip(hol, 0, 1), .25, .95), met
    M = dict(chapa=(VERDE, .55, 0), chapa_verde=(VERDE, .55, 0), cono=(VERDE2, .42, 0), chapa_hollin=(hexa('26271a'), .8, .1), hollin=(hexa('0c0c0b'), .95, 0), escape=(hexa('4a3527'), .72, .55), aluminio=(ALU, .42, .85), duraluminio=(hexa('8f9487'), .5, .7), acero=(hexa('4b4c4a'), .45, .75), arma=(hexa('26282a'), .38, .8), tambor=(hexa('303234'), .42, .75), laton=(hexa('a8823f'), .35, .9), cable=(hexa('55554f'), .5, .6),
             camisa=(hexa('3b3e3f'), .42, .5), magneto=(hexa('5a3a22'), .5, .1), goma=(hexa('1d1c1a'), .88, 0), llanta=(hexa('3d4328'), .6, .1), rayos=(hexa('15150f'), .8, 0), cuero=(hexa('50301b'), .6, 0), lona=(hexa('8a8058'), .9, 0), madera=(hexa('6d4a2a'), .6, 0), madera_helice=(hexa('452b18'), .32, 0), interior=(hexa('7c8270'), .7, .05), tablero=(hexa('1a1b19'), .5, .1), panal=(hexa('5b4630'), .5, .6), bomba=(hexa('6a6648'), .6, .1))[tipo]
    c = C(M[0]) * (1 + .22 * (n1 - .5) + .22 * (n2 - .5) + .10 * (n3 - .5))[..., None]; rug = np.full(x.shape, M[1], np.float32) + .15 * (n2 - .5); met = np.full(x.shape, M[2], np.float32)
    if tipo in ('chapa', 'chapa_verde', 'cono', 'bomba'): k = suave(.72, .84, n2) * (n3 > .66) * .7; c = gasta(c, k); met += .6 * k
    if tipo == 'chapa' : e = .0010 * remache(z, peri(y + x * .3, .12), .05, 0, .004); h += e
    if tipo == 'cono': r = np.hypot(x, y - .27); m = 1 - suave(.001, .004, abs(r - .30)); c *= (1 - .6 * m)[..., None]; h -= .001 * m
    if tipo == 'escape': c = mez(c, hexa('8a5a38'), .6 * suave(.5, .7, n2)); c = mez(c, hexa('100f0e'), .5 * suave(.5, .75, n1))
    if tipo in ('madera', 'madera_helice'):
        v = np.sin((z * 90 + x * 30 + 2.2 * ruido(P * np.array([1, .12, 1]), .05)) * 2.2); c *= (1 + .13 * v)[..., None]; h += .00015 * v
        if tipo == 'madera_helice': c *= (1 + .10 * np.sign(np.sin(z * 2 * np.pi / .034)))[..., None]
    if tipo == 'goma': r = np.hypot(y + 1.42, z + 2.72); e = (ax > .8) & (y < -.9); ban = e * suave(.375, .392, r); g = np.arctan2(y + 1.42, z + 2.72); h -= .004 * ban * ((peri(ax - 1.04, .022) < .003) + (peri(g * .4 + (ax - 1.04), .05) < .004)); c = mez(c, hexa('6b5f45'), np.clip(e * (.38 * suave(.33, .40, r) * (.5 + n2) + .15), 0, .8))
    if tipo == 'rayos': g = np.arctan2(y + 1.42, z + 2.72); d = peri(g, 2 * np.pi / 10) * np.hypot(y + 1.42, z + 2.72); k = 1 - suave(.016, .022, d); c = mez(c, hexa('4a5032'), k)
    if tipo == 'interior': d = peri(z, .12); h += .002 * (1 - suave(.004, .008, d)); c *= (1 - .15 * (d < .008))[..., None]; c = mez(c, hexa('3d3727'), .5 * suave(-.25, -.35, y) * n2)
    if tipo == 'panal':
        p = .016; u, v = x / p, y / p / .866; v0 = np.round(v); u0 = np.round(u - .5 * (v0 % 2)) + .5 * (v0 % 2); d = np.hypot((u - u0), (v - v0) * .866); k = suave(.36, .46, d); c = mez(C(hexa('0d0b09')), c * 1.4, k); h += .004 * k; rug = np.where(k > .5, rug, .95); met *= k
    if tipo == 'cuero': h += .0008 * n3; m = 1 - suave(.002, .004, peri(x, .085)); c *= (1 - .35 * m)[..., None]; h -= .0015 * m; c = mez(c, hexa('8a6038'), .5 * suave(.55, .75, n2))
    if tipo == 'tablero':
        for i, (a, b, r) in enumerate(TAB):
            d = np.hypot(x - a, y - b); g = np.arctan2(x - a, y - b); k = d < r; c[k] = hexa('0e0f0e'); t = (peri(g, np.pi / 6) * d < .0012) & (d > r * .74) & (d < r * .92) | (peri(g, np.pi / 30) * d < .0006) & (d > r * .84) & (d < r * .92); c[t & k] = hexa('e6e2c8'); w = -2.2 + i * .61; al = (x - a) * np.sin(w) + (y - b) * np.cos(w); pe = abs((x - a) * np.cos(w) - (y - b) * np.sin(w)); c[(pe < .0017) & (al > -.01) & (al < r * .78)] = hexa('f2ecd0'); rug = np.where(k, .18, rug); met = np.where(k, 0, met)
        for a in np.arange(-.30, .31, .15): k = (np.hypot(x - a, y - .47) < .008); c[k] = hexa('b08a45'); h[k] += .002
    return c, h, np.clip(rug, .12, 1), np.clip(met, 0, 1)

def empaca(T, lado, m):   # estantes; T: (alto, ancho) en píxeles → posiciones o None
    O = np.argsort(-T[:, 0]); X = Y = m; H = 0; R = np.zeros((len(T), 2), int)
    for i in O:
        h, w = T[i]
        if X + w + m > lado: X = m; Y += H + m; H = 0
        if Y + h + m > lado or w + 2 * m > lado: return None
        R[i] = Y, X; X += w + m; H = max(H, h)
    return R
def sombra(L, N, Ps, Ns):   # oclusión: rayos en una grilla de 4 cm con todo el avión
    c = .04; o = np.array([-7.6, -2, -5.]); n = (np.array([15.2, 4.2, 10.2]) / c).astype(int); G = np.zeros(n + 1, bool); r = np.random.default_rng(3)
    for p in L:
        a = p.P[p.F]; A = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1) / 2; k = np.minimum(np.ceil(A / (c * c) * 3).astype(int) + 1, 6000); i = np.repeat(np.arange(len(a)), k); u = r.random((len(i), 2)); f = u.sum(1) > 1; u[f] = 1 - u[f]; q = a[i, 0] + (a[i, 1] - a[i, 0]) * u[:, :1] + (a[i, 2] - a[i, 0]) * u[:, 1:]; j = ((q - o) / c).astype(int); j = np.clip(j, 0, n); G[tuple(j.T)] = True
    k = np.arange(40) + .5; ph = np.arccos(1 - 2 * k / 40); th = np.pi * (1 + 5 ** .5) * k; D = np.c_[np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)]; S = np.zeros(len(Ps)); W = np.zeros(len(Ps))
    for d in D:
        w = np.clip(Ns @ d, 0, 1); viv = w > .05; l = np.ones(len(Ps)); q0 = Ps + Ns * c * 1.5
        for t in np.linspace(.03, .75, 14): j = np.clip(((q0 + d * t - o) / c).astype(int), 0, n); g = G[tuple(j.T)] & viv; l[g] = np.minimum(l[g], t / .75 * .8)
        S += w * l; W += w
    return (S / np.maximum(W, 1e-6)).astype(np.float32)
def lamina(av, lado, fino):
    L, NN = [], []
    for n, d in av.N.items():
        G = [p for p in d['L'] if len(p.F)]; d['L'] = G
        if not G: continue
        no, _ = normales(G); k = 0
        for p in G: p.N = no[k:k + 3 * len(p.F)].reshape(-1, 3, 3); k += 3 * len(p.F); L.append(p)
    due = {}
    for p in L:
        if p.tipo not in ('vidrio', 'numero'): due.setdefault(id(p.panio), p)
    K = list(due.values()); mn = np.array([p.U.min(0) for p in K]); tam = np.array([(p.U.max(0) - p.U.min(0)) * p.den for p in K]); rot = tam[:, 0] > tam[:, 1]; T0 = np.where(rot[:, None], tam[:, ::-1], tam); a, b = lado * .03, lado * .5; m = 3 if fino else 2
    for _ in range(22):
        c = (a + b) / 2; T = np.ceil(T0 * c).astype(int) + 2; R = empaca(T, lado, m)
        if R is None: b = c
        else: a = c
    T = np.ceil(T0 * a).astype(int) + 2; R = empaca(T, lado, m); ppm = a; print('lámina %d: %d paños, %.0f px/m, uso %.0f%%' % (lado, len(K), ppm, 100 * T.prod(1).sum() / lado ** 2))
    col = np.zeros((lado, lado, 3), np.uint8); nor = np.full((lado, lado, 3), (128, 128, 255), np.uint8); orm = np.full((lado, lado, 3), (255, 160, 0), np.uint8); lle = np.zeros((lado, lado), bool); AO = []
    for p, mi, r, t, o in zip(K, mn, rot, T, R):
        UV = (p.U - mi) * p.den * ppm + 1; UV = UV if r else UV[:, ::-1]      # columna, fila
        p.panio.uv = (UV + [o[1], o[0]]) / lado; H, W = t; IP = np.full((H, W, 3), np.nan, np.float32); IN = np.zeros((H, W, 3), np.float32); q = UV[p.F]
        for f in range(len(q)):
            a_, b_, c_ = q[f]; x0, y0 = np.maximum(np.floor(q[f].min(0) - .8).astype(int), 0); x1, y1 = np.minimum(np.ceil(q[f].max(0) + .8).astype(int), [W - 1, H - 1]); dt = (b_[0] - a_[0]) * (c_[1] - a_[1]) - (c_[0] - a_[0]) * (b_[1] - a_[1])
            if abs(dt) < 1e-7 or x1 < x0 or y1 < y0: continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); w1 = ((X - a_[0]) * (c_[1] - a_[1]) - (c_[0] - a_[0]) * (Y - a_[1])) / dt; w2 = ((b_[0] - a_[0]) * (Y - a_[1]) - (X - a_[0]) * (b_[1] - a_[1])) / dt; w0 = 1 - w1 - w2; e = -.8 / max(1., np.sqrt(abs(dt)) * .7); k = (w0 > e) & (w1 > e) & (w2 > e)
            if not k.any(): continue
            w = np.stack([w0, w1, w2], -1)[k]; yy, xx = Y[k].astype(int), X[k].astype(int); IP[yy, xx] = w @ p.P[p.F[f]]; IN[yy, xx] = w @ p.N[f]
        vac = np.isnan(IP[..., 0])
        if vac.all(): continue
        if vac.any(): i = distance_transform_edt(vac, return_distances=False, return_indices=True); IP, IN = IP[tuple(i)], IN[tuple(i)]
        IN = uni(IN).astype(np.float32); c, h, ru, me = pinta(p.tipo, IP, IN); s = max(1, int(round(ppm * p.den / 22))); AO.append((IP[::s, ::s], IN[::s, ::s], (H, W), o)); g1, g0 = np.gradient(h * ppm * p.den) if min(H, W) > 1 else (0 * h, 0 * h); n = uni(np.stack([-g0, g1, np.ones_like(h)], -1)); Y, X = o
        col[Y:Y + H, X:X + W] = np.clip(c * 255, 0, 255); nor[Y:Y + H, X:X + W] = np.clip(n * 127.5 + 128, 0, 255); orm[Y:Y + H, X:X + W, 1] = ru * 255; orm[Y:Y + H, X:X + W, 2] = me * 255; lle[Y:Y + H, X:X + W] = True
    oc = sombra([p for p in L if p.tipo != 'vidrio' and p.tipo != 'numero'], None, np.concatenate([a[0].reshape(-1, 3) for a in AO]), np.concatenate([a[1].reshape(-1, 3) for a in AO])); k = 0
    for P, _, (H, W), (Y, X) in AO:
        n = P.shape[0] * P.shape[1]; a = oc[k:k + n].reshape(P.shape[:2]); k += n; a = gaussian_filter(a, .6, mode='nearest'); yy, xx = np.meshgrid(np.linspace(0, a.shape[0] - 1, H), np.linspace(0, a.shape[1] - 1, W), indexing='ij'); a = np.clip(map_coordinates(a, [yy, xx], order=1, mode='nearest') * 1.12, .12, 1)
        orm[Y:Y + H, X:X + W, 0] = a * 255; col[Y:Y + H, X:X + W] = (col[Y:Y + H, X:X + W] * (.62 + .38 * a)[..., None]).astype(np.uint8)
    i = distance_transform_edt(~lle, return_distances=False, return_indices=True); return [im[tuple(i)] for im in (col, nor, orm)]
def numeros_png():
    W, H = 256, 320; k = 2; I = Image.new('L', (W * 5 * k, H * k), 0); d = ImageDraw.Draw(I); g = int(44 * k)
    def dig(n, x0, w):
        x0 *= k; w *= k; t, b = 16 * k, 304 * k; x1 = x0 + w; h = g / 2
        def L(*p):      # pincel redondo: une curvas y rectas sin muescas
            p = np.array(p, float)
            for a, e in zip(p[:-1], p[1:]):
                for f in np.linspace(0, 1, int(np.hypot(*(e - a)) / 3) + 2): x, y = a + (e - a) * f; d.ellipse([x - h, y - h, x + h, y + h], fill=255)
        def arco(cx, cy, rx, ry, a0, a1): a = np.radians(np.linspace(a0, a1, 40)); L(*np.c_[cx + (rx - h) * np.cos(a), cy + (ry - h) * np.sin(a)])
        cx = (x0 + x1) / 2; rx = w / 2
        if n == '7': d.rectangle([x0, t, x1, t + g], fill=255); d.polygon([(x1 - g * 1.12, t + 4), (x1, t + 4), (x1, t + g), (cx + g * .45, b), (cx - g * .62, b)], fill=255)
        if n == '1': d.rectangle([cx, t, cx + g, b], fill=255); d.polygon([(cx, t), (cx, t + g * 1.1), (cx - g * .9, t + g * 1.7), (cx - g * .9, t + g * .8)], fill=255)
        if n == '5': d.rectangle([x0 + g * .25, t, x1 - g * .2, t + g], fill=255); d.polygon([(x0 + g * .25, t), (x0 + g * 1.2, t), (x0 + g * .95, t + 130 * k), (x0, t + 150 * k)], fill=255); arco(cx, b - 92 * k, rx, 92 * k, -152, 145)
        if n == '9': arco(cx, t + 92 * k, rx, 92 * k, 0, 360); a = np.radians(np.linspace(0, 82, 40)); q = x0 + .12 * w; L(*np.c_[q + (x1 - h - q) * np.cos(a), t + 92 * k + (b - h - t - 92 * k) * np.sin(a)])
        if n == '2': a = np.radians(np.linspace(-185, 28, 50)); q = np.c_[cx + (rx - h) * np.cos(a), t + 86 * k + (86 * k - h) * np.sin(a)]; L(*q, (x0 + h, b - h)); d.rectangle([x0, b - g, x1, b], fill=255)
    for i, c in enumerate(CELDAS):
        if len(c) == 1: dig(c, i * W + 50, 156)
        else: dig(c[0], i * W + (2 if c[0] == '1' else 8), 112); dig(c[1], i * W + (118 if c[0] == '1' else 134), 114)
    A = np.asarray(I.resize((W * 5, H), Image.LANCZOS)); r = np.random.default_rng(5); n = gaussian_filter(r.random(A.shape), 3); n = (n - n.mean()) / n.std(); R = np.zeros(A.shape + (4,), np.uint8); R[..., :3] = (BLANCO * 255 * (1 + .03 * n[..., None])).clip(0, 255); R[..., 3] = A; return R
def escribe(av, lam, ruta, an, suelo, cg, armas):
    B = bytearray(); BV, AC, MS, ND = [], [], [], []
    def vista(b, t=None):
        while len(B) % 4: B.append(0)
        BV.append(dict(buffer=0, byteOffset=len(B), byteLength=len(b), **({'target': t} if t else {}))); B.extend(b); return len(BV) - 1
    def acc(a, ti, t=None, mm=False):
        a = np.asarray(a); ct = {'f': 5126, 'u': 5123 if a.dtype.itemsize == 2 else 5125}[a.dtype.kind]; AC.append(dict(bufferView=vista(a.tobytes(), t), componentType=ct, count=len(a), type=ti, **(dict(min=np.atleast_1d(a.min(0)).tolist(), max=np.atleast_1d(a.max(0)).tolist()) if mm else {}))); return len(AC) - 1
    def jpg(a, c, pa=0): f = io.BytesIO(); Image.fromarray(a).save(f, 'JPEG', quality=c, subsampling=pa, optimize=True); return dict(bufferView=vista(f.getvalue()), mimeType='image/jpeg')
    col, nor, orm = lam; g = col.shape[0]; orm = np.asarray(Image.fromarray(orm).resize((g // 2,) * 2, Image.BOX)); f = io.BytesIO(); Image.fromarray(numeros_png()).save(f, 'PNG', optimize=True); IM = [jpg(col, 88, 2), jpg(nor, 86), jpg(orm, 85), dict(bufferView=vista(f.getvalue()), mimeType='image/png')]
    nombres = list(av.N); ind = {n: i + 2 for i, n in enumerate(nombres)}; c, s = np.cos(an), np.sin(an); rot = lambda p: np.array([p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]); t = -rot(cg) * [0, 0, 1] - [0, suelo, 0]; ND = [dict(name='breguet_xix', children=[1]), dict(name='avion', translation=t.tolist(), rotation=[float(np.sin(an / 2)), 0, 0, float(np.cos(an / 2))], children=[])]; tri = 0; info = {}
    for n in nombres:
        d = av.N[n]; pa = d['padre']; o = d['piv'] - (av.N[pa]['piv'] if pa in av.N else 0); nd = dict(name=n); ND.append(nd)
        if np.abs(o).max() > 1e-9: nd['translation'] = [float(q) for q in o]
        (ND[1] if pa == 'avion' else ND[ind[pa]]).setdefault('children', []).append(ind[n])
        if not d['L']: continue
        prim = []
        for mat in (0, 1, 2):
            G = [p for p in d['L'] if {'vidrio': 1, 'numero': 2}.get(p.tipo, 0) == mat]
            if not G: continue
            P = np.concatenate([p.P[p.F].reshape(-1, 3) for p in G]) - d['piv']; N = np.concatenate([p.N.reshape(-1, 3) for p in G]); U = np.concatenate([(p.panio.uv if mat == 0 else (p.U * [.2, 1] + [.2, 0] if mat == 2 else p.U))[p.F].reshape(-1, 2) for p in G]); A = np.c_[P, N, U].astype(np.float32); _, i, v = np.unique(np.round(A, 4), axis=0, return_index=True, return_inverse=True); A = A[i]; v = v.ravel(); F = v.reshape(-1, 3); F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; tri += len(F); info[n] = len(F)
            prim.append(dict(attributes=dict(POSITION=acc(A[:, :3], 'VEC3', 34962, True), NORMAL=acc(uni(A[:, 3:6]).astype(np.float32), 'VEC3', 34962), TEXCOORD_0=acc(A[:, 6:], 'VEC2', 34962)), indices=acc(F.ravel().astype(np.uint16 if len(A) < 65536 else np.uint32), 'SCALAR', 34963), material=mat))
        MS.append(dict(name=n, primitives=prim)); nd['mesh'] = len(MS) - 1
    MA = []
    for i, (k, ((P, N, U, F), ims)) in enumerate(armas.items()):     # armas importadas: una malla y un material por tipo
        t_ = 1024 if av.f else 512; b0 = len(IM); IM += [jpg(np.asarray(Image.fromarray(m).resize((t_, t_), Image.LANCZOS)), 88) for m in ims]; tri += len(F) * sum(a[1] == k for a in av.A); info[k] = len(F)
        MA.append(dict(name=k, pbrMetallicRoughness=dict(baseColorTexture=dict(index=b0), metallicRoughnessTexture=dict(index=b0 + 1)), normalTexture=dict(index=b0 + 2))); MS.append(dict(name=k, primitives=[dict(attributes=dict(POSITION=acc(P.astype(np.float32), 'VEC3', 34962, True), NORMAL=acc(N.astype(np.float32), 'VEC3', 34962), TEXCOORD_0=acc(U.astype(np.float32), 'VEC2', 34962)), indices=acc(F.ravel().astype(np.uint16 if len(P) < 65536 else np.uint32), 'SCALAR', 34963), material=3 + i)]))
        for n, q_, pa, pos, g_ in av.A:
            if q_ == k: ND.append(dict(name=n, mesh=len(MS) - 1, translation=[float(v) for v in pos - av.N[pa]['piv']], rotation=[0, float(np.sin(np.radians(g_ / 2))), 0, float(np.cos(np.radians(g_ / 2)))])); ND[ind[pa]].setdefault('children', []).append(len(ND) - 1)
    Q = lambda e, g: [float(v) for v in np.r_[np.asarray(e, float) * np.sin(np.radians(g) / 2), np.cos(np.radians(g) / 2)]]; AN = []
    def anima(nom, pistas):
        S, C = [], []
        for n, ts, e, gs in pistas: S.append(dict(input=acc(np.array(ts, np.float32), 'SCALAR', None, True), output=acc(np.array([Q(e, k) for k in gs], np.float32), 'VEC4'), interpolation='LINEAR')); C.append(dict(sampler=len(S) - 1, target=dict(node=ind[n], path='rotation')))
        AN.append(dict(name=nom, samplers=S, channels=C))
    anima('helice', [('helice', [0, .1, .2, .3, .4], (0, 0, 1), [0, -90, -180, -270, -360])]); T = [0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]; m = lambda *g: list(g) + [0] * (11 - len(g))
    anima('mandos', [('aleron_der', T, (1, 0, 0), m(0, 16, 0, -16, 0)), ('aleron_izq', T, (1, 0, 0), m(0, -16, 0, 16, 0)), ('elevador_der', T, (1, 0, 0), m(0, 0, 0, 0, 0, 20, 0, -18, 0)), ('elevador_izq', T, (1, 0, 0), m(0, 0, 0, 0, 0, 20, 0, -18, 0)), ('timon', T, (0, 1, 0), m(0, 0, 0, 0, 0, 0, 0, 22, 0, -22, 0))])
    tx = lambda i: dict(index=i); J = dict(asset=dict(version='2.0', generator='tools/breguet_xix.py', copyright='Basado en "Breguet XIX Point d\'Interrogation" de helijah, "Type 92 (Lewis) aircraft machine gun" de everlastinggrey y "Vicker\'s Machine gun (ww1)" de janovich3D (CC BY 4.0), modificados'), scene=0, scenes=[dict(nodes=[0])], nodes=ND, meshes=MS, accessors=AC, bufferViews=BV, images=IM, samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)], textures=[dict(source=i, sampler=0) for i in range(len(IM))], animations=AN,
        materials=[dict(name='piel', pbrMetallicRoughness=dict(baseColorTexture=tx(0), metallicRoughnessTexture=tx(2)), normalTexture=tx(1), occlusionTexture=tx(2)), dict(name='vidrio', alphaMode='BLEND', doubleSided=True, pbrMetallicRoughness=dict(baseColorFactor=[.75, .85, .85, .22], metallicFactor=0, roughnessFactor=.08)), dict(name='numero', alphaMode='MASK', alphaCutoff=.5, pbrMetallicRoughness=dict(baseColorTexture=tx(3), metallicFactor=0, roughnessFactor=.7))] + MA, buffers=[dict(byteLength=0)])
    while len(B) % 4: B.append(0)
    J['buffers'][0]['byteLength'] = len(B); j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4)
    with open(ruta, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x4E4942) + B)
    print(ruta, 'triángulos', tri, '%.1f MB' % ((28 + len(j) + len(B)) / 1e6), 'traslado', t.round(3)); print('  ', info)
