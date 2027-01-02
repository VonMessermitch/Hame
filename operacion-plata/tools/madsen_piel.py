"""Lámina de las Madsen: acomoda los desplegados, pinta cada punto según su lugar en el arma (vetas, pavonado gastado en los cantos, pintura saltada, punzonado) y escribe los .glb. La llama tools/madsen_arg.py."""
import json, struct, io, os, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
from scipy.spatial import cKDTree
LADO = 2048; FU = '/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'
def fuente(n, serif=0):
    p = FU % '-Bold' if not serif else FU.replace('Sans', 'Serif') % '-Bold'; return ImageFont.truetype(p, n) if os.path.exists(p) else ImageFont.load_default()
def letra(w, h, renglones, escudo=None, marco=0, k=24):   # punzones: (texto, x, y, alto, ancho, arco) en mm; devuelve f(u, v) -> 0..1
    im = Image.new('L', (w * k, h * k)); d = ImageDraw.Draw(im)
    for t, x, y, al, an, arco in renglones:
        f = fuente(200); b = d.textbbox((0, 0), t, font=f); q = Image.new('L', (b[2] - b[0] + 8, b[3] - b[1] + 8)); ImageDraw.Draw(q).text((4 - b[0], 4 - b[1]), t, fill=255, font=f); q = q.resize((int(an * k), int(al * k)), Image.LANCZOS)
        if arco: a = np.asarray(q); m = a.shape[1]; c = (4.2 * ((np.arange(m) - m / 2) / (m / 2)) ** 2 * k).astype(int); o = np.zeros((a.shape[0] + c.max() + 1, m), 'u1'); [o.__setitem__((slice(c[i], c[i] + a.shape[0]), i), a[:, i]) for i in range(m)]; q = Image.fromarray(o)
        im.paste(q, (int(x * k - q.size[0] / 2), int((y - al / 2) * k)), q)
    if escudo:   # óvalo con sol naciente, gorro en la pica, manos y laureles: dibujo propio y simple
        x, y, r = [v * k for v in escudo]; W = max(2, int(.28 * k)); ov = lambda q, e=0: [x - .58 * q + e, y - .8 * q + e, x + .58 * q - e, y + .8 * q - e]
        d.ellipse(ov(r), outline=255, width=W); d.line([x - .57 * r, y, x + .57 * r, y], fill=255, width=W); d.line([x, y + .46 * r, x, y - .3 * r], fill=255, width=W); d.chord([x - .13 * r, y - .5 * r, x + .13 * r, y - .2 * r], 180, 360, fill=255); d.arc([x - .3 * r, y + .2 * r, x + .3 * r, y + .5 * r], 180, 360, fill=255, width=W)
        for i in range(9): a = np.pi * (i + .5) / 9; d.line([x - .42 * r * np.cos(a), y - .8 * r - .1 * r * np.sin(a), x - .6 * r * np.cos(a), y - .8 * r - .34 * r * np.sin(a)], fill=255, width=W)
        for s in (1, -1):
            for i in range(9): a = np.radians(-50 + i * 15); cx, cy = x + s * .8 * r * np.cos(a), y + .98 * r * np.sin(a); d.ellipse([cx - .07 * r, cy - .12 * r, cx + .07 * r, cy + .12 * r], fill=255)
    if marco: m = marco * k; d.rectangle([m, m, w * k - m, h * k - m], outline=255, width=int(.3 * k))
    a = nd.gaussian_filter(np.asarray(im) / 255., .06 * k); return lambda u, v: nd.map_coordinates(a, [np.asarray(v) * k, np.asarray(u) * k], order=1, mode='constant')
# ---------------------------------------------------- ruido en el espacio: no hay costuras
class Ruido:
    def __init__(s, n=96, sem=26): r = np.random.RandomState(sem); s.n = n; s.v = []; [s.v.append((lambda q: (q / q.std()).astype('f4'))(nd.gaussian_filter(r.randn(n, n, n), 1.3, mode='wrap'))) for _ in range(3)]
    def __call__(s, P, mm, k=0): return nd.map_coordinates(s.v[k % 3], (P / (np.asarray(mm, float) / 2.6) + 7.3 * k).T, order=1, mode='grid-wrap')
RU = Ruido(); sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mez = lambda a, b, t: a * (1 - t[:, None]) + np.asarray(b, float) * t[:, None]
def pinta(mat, P, N, d, m):   # P en mm (x, y, s), d: distancia al canto vivo más cercano, m: punzonado. Devuelve color, aspereza, metal y relieve en mm
    n = len(P); R = RU; cte = lambda c: np.tile(np.asarray(c, float), (n, 1)); g = R(P, 30, 0); f = R(P, 5, 1); u = R(P, 1.3, 2); ray = np.clip(R(P, (.9, .9, 26), 1) - 1.9, 0, 1.2) + .7 * np.clip(R(P, (1, 20, 1.2), 2) - 2.2, 0, 1); mano = R(P, 75, 2); mp = np.maximum(m, 0)
    if mat in ('pavon', 'camisa'):
        cam = mat == 'camisa'; c = cte((.262, .268, .282)) if not cam else cte((.268, .258, .254)); c *= (1 + .06 * g + .022 * f + .03 * u)[:, None]; pat = sm(.5 * g + .7 * mano + .10 * f, .35 if not cam else -.15, 1.5); c = mez(c, (.268, .236, .218), pat * (.40 if not cam else .8))
        w = np.clip(sm(-d + 1.15 + .30 * f + .40 * g, 0, 1.), 0, 1) * np.clip(.80 + .28 * g, .2, 1); roce = sm(.08 * f + .55 * g + .6 * mano + .10 * u, 1.1, 2.6) * .30; w = np.maximum(w * .85, roce); c = mez(c, (.56, .545, .52), w * .8); c += .11 * ray[:, None]
        pic = sm(R(P, 2.6, 1) * .5 + g * .55 + .3 * mano, 1.5, 2.3); c = mez(c, (.22, .15, .11), pic * .5); r = np.clip(.40 + .05 * g + .012 * u - .10 * w + .25 * pic + .05 * pat, .2, .9); me = .82 - .3 * pic + .13 * w; r = r + (.07 if cam else 0); h = .0015 * u - .03 * pic - .012 * ray; c = c * (1 - .35 * mp)[:, None] + (.27 * mp)[:, None]; r = r + .1 * mp
    elif mat == 'acero':
        c = cte((.56, .555, .54)); c *= (1 + .05 * g + .015 * f + .03 * u + .05 * R(P, (1.1, 1.1, 30), 0))[:, None]; man = sm(.15 * f + .9 * g, .7, 2.6); c = mez(c, (.36, .33, .29), man * .45); c = mez(c, (.66, .655, .64), sm(-d + .5, 0, .7) * .5); c += .07 * ray[:, None]; r = np.clip(.33 + .04 * g + .012 * u + .2 * man, .2, .9); me = .95 - .3 * man; h = .0015 * u - .012 * ray; c = c * (1 - .66 * mp)[:, None]; r = np.clip(r + .25 * mp, 0, 1)
    elif mat in ('cargador', 'caja', 'tripode'):
        base = dict(cargador=(.338, .358, .345), caja=(.365, .345, .255), tripode=(.285, .292, .245))[mat]; c = cte(base) * (1 + .06 * g + .035 * f + .03 * u)[:, None]; c = mez(c, np.array(base) * [1.18, 1.14, 1.05], sm(mano, .2, 1.6) * .5)
        fuerza = dict(cargador=.12, caja=.02, tripode=.05)[mat]; s = np.maximum(sm(-d + .50 + .55 * f + .40 * g + fuerza, 0, .22), sm(.62 * R(P, 3.4, 0) + .55 * R(P, 17, 1) + .22 * u, 1.72 - fuerza, 1.86 - fuerza)); ox = sm(.5 * f + .8 * R(P, 9, 2), .1, 1.4); pe = np.clip(nd_aro(s), 0, 1); mt = mez(cte((.46, .45, .43)), (.29, .165, .095), ox * .8); c = c * (1 - s[:, None]) + mt * s[:, None]
        su = sm(R(P, (7, 34, 7), 1) + .4 * g, .9, 2.2); c = mez(c, (.20, .17, .125), su * .32); c += (.05 * ray * (1 - s))[:, None]; r = np.clip(.60 + .05 * g + .04 * u - .16 * s * (1 - ox) + .1 * su, .25, .95); me = s * (1 - .55 * ox) * .9; h = -.05 * s + .003 * u - .01 * ray; c = c * (1 - .1 * pe)[:, None] + (.42 * mp)[:, None] * np.array([1, .98, .9]); c = np.clip(c, 0, .95)
    elif mat == 'cuero':
        c = cte((.245, .140, .088)) * (1 + .12 * g + .10 * f + .06 * u)[:, None]; w = np.maximum(sm(-d + .9 + .7 * f + .4 * g, 0, 1.6) * .75, sm(.6 * g + .6 * f, .9, 2.) * .6); c = mez(c, (.50, .285, .155), w); gr = np.abs(R(P, 2.0, 0)); c *= (1 - .25 * sm(-gr, -.25, 0))[:, None]; cos = sm(-np.abs(np.abs(P[:, 0] + 114) - 9.6), -.55, -.25) * sm(np.sin(P[:, 2] * 2 + P[:, 1] * 2), -.3, .1); c = mez(c, (.56, .46, .32), cos * .8); r = np.clip(.68 + .08 * f - .12 * w, .3, .95); me = np.zeros(n); h = -.07 * sm(-gr, -.3, 0) + .03 * f + .05 * cos
    elif mat in ('laton', 'cobre'): b, o = ((.68, .55, .33), (.40, .29, .17)) if mat == 'laton' else ((.60, .42, .33), (.34, .22, .17)); c = cte(b) * (1 + .05 * g + .04 * f)[:, None]; c = mez(c, o, sm(.7 * f + .6 * R(P, 9, 0), .2, 2.) * .6); r = .33 + .06 * np.clip(f, -1, 2); me = np.full(n, .95); h = .004 * u
    elif mat == 'madera':   # nogal aceitado; la veta sube con el lomo
        x, y, s = P.T; v = y + 1.5 * R(P, (16, 16, 130), 0) + .6 * R(P, (5, 5, 50), 1) - .30 * np.clip(190 - s, 0, 190) * .0 + .18 * np.clip(s - 150, 0, 200); ani = np.hypot(v + 85, x * 1.5 + 30 + .05 * s); a1 = .5 + .5 * np.sin(ani / 4.6 * 2 * np.pi + .9 * R(P, (20, 20, 120), 2)); a2 = .5 + .5 * np.sin(ani / 1.35 * 2 * np.pi); fib = R(P, (.9, .9, 17), 0); t = np.clip(.34 * a1 ** 1.7 + .10 * a2 + .13 * fib + .17 * g + .14, 0, 1)
        c = mez(cte((.450, .285, .170)), (.215, .125, .078), t); c = mez(c, (.30, .125, .085), sm(s, 200, 240) * .45); poro = np.clip(R(P, (.8, .8, 9), 2) - 1.55, 0, 1); c *= (1 - .5 * poro)[:, None]; osc = sm(.8 * mano + .55 * g, .4, 1.9); c *= (1 - .48 * osc)[:, None]; w = sm(-d + 1.4 + 1.1 * f + .8 * g, 0, 2.4); c = mez(c, (.52, .335, .19), w * .45); gol = sm(R(P, 6.5, 1) * .8 + .5 * g, 1.75, 2.3); c *= (1 - .45 * gol)[:, None]; c += .07 * ray[:, None]
        r = np.clip(.50 + .07 * t + .1 * poro - .07 * osc + .05 * f, .3, .9); me = np.zeros(n); h = -.07 * poro - .03 * t - .16 * gol - .03 * ray
    else: c = cte((.035, .035, .037)); r = np.full(n, .85); me = np.full(n, .1); h = np.zeros(n)
    q = np.clip(-m, 0, 1); c = mez(c, (.03, .03, .03), q); r = r * (1 - q) + .9 * q; me = me * (1 - q)
    return np.clip(c, .012, 1), r, me, h - .13 * np.clip(m, 0, 1) + .8 * np.clip(m, -1, 0)
nd_aro = lambda s: 4 * s * (1 - s)
# ---------------------------------------------------- acomodo de las islas
def acomoda(C, W, mar=1):   # estantes: las más altas primero. C: (ancho, alto) en mm; busca la mayor escala que entra
    def prueba(k):
        q = np.ceil(C * k).astype(int) + 2 * mar + 1; 
        if q.max() > W: return None
        o = np.lexsort((-q[:, 0], -q[:, 1])); pos = np.zeros((len(C), 2), int); E = []; y = 0
        for i in o:
            w, h = q[i]; m = None
            for e in E:   # cada estante guarda tramos libres debajo de lo ya puesto
                for t in e:
                    if t[1] >= w and t[2] >= h and (m is None or t[2] - h < m[0]): m = (t[2] - h, e, t)
            if m is None:
                if y + h > W: return None
                E.append([[0, W, h, y]]); y += h; m = (0, E[-1], E[-1][0])
            _, e, t = m; pos[i] = (t[0], t[3]); e.remove(t); e.append([t[0] + w, t[1] - w, t[2], t[3]])
            if t[2] - h > 3: e.append([t[0], w, t[2] - h, t[3] + h])
        return pos
    a, b = .1, 12.
    for _ in range(14):
        k = (a + b) / 2; p = prueba(k)
        if p is None: b = k
        else: a, best = k, p
    return a, best
PESO = dict(tripode=.55, caja=.66, cargador=.8, cuero=.85, acero=.9, pavon=1.05, camisa=1.1, madera=1.1, negro=.4)   # quién se lleva más lámina
def entrega(S, esc, baja=1):
    import time; t0 = time.time(); dic = lambda *a: print('%5.1f s' % (time.time() - t0), *a, flush=True); W = LADO // baja; sol = []; vis = set()
    for n, N in esc:
        for k, (pa, pv, L) in N.items():
            for o in L:
                if o.ab: print('  abierto', n, k, o.mat, o.ab)
                if id(o.madre) not in vis: vis.add(id(o.madre)); sol.append(o.madre)
    isl = []
    for o in sol:
        o.uv = []
        for j, (P, U, F, d) in enumerate(o.L):
            V = U - U.min(0); rot = V[:, 1].max() > V[:, 0].max(); V = V[:, ::-1] if rot else V
            e1, e2 = V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]   # que no quede espejada
            if (e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() > 0: V = V * [-1, 1]; V = V - V.min(0)
            o.uv.append(V * d * PESO.get(o.mat, 1.)); isl.append((o, j))
    k, pos = acomoda(np.array([np.maximum(o.uv[j].max(0), .2) for o, j in isl]), W); dic(len(sol), 'sólidos', len(isl), 'islas; %.2f píxeles por mm' % k)
    PX = np.zeros((W, W, 3), 'f4'); NX = np.zeros((W, W, 3), 'f4'); ID = np.full((W, W), -1); TID = np.zeros((W, W), int)
    N_ = {}
    for i, (o, j) in enumerate(isl): o.uv[j] = o.uv[j] * k + pos[i] + 1.5
    for ks, o in enumerate(sol):
        nn = o.normales(); N_[id(o)] = nn; c0 = 0
        for j, (P, U, F, d) in enumerate(o.L):
            V = o.uv[j]; P3 = P * [1, 1, -1]
            for q, t in enumerate(F):
                a, b, c = V[t]; x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(a, b), c) - 1.2).astype(int), 0); x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c) + 1.2).astype(int), W); D = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
                if abs(D) < 1e-9: continue
                X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); w1 = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / D; w2 = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / D; w0 = 1 - w1 - w2; hb = [abs(D) / max(np.hypot(*(p - r)), 1e-6) for p, r in ((b, c), (c, a), (a, b))]
                den = (w0 >= -.02) & (w1 >= -.02) & (w2 >= -.02); fl = (w0 * hb[0] >= -1.1) & (w1 * hb[1] >= -1.1) & (w2 * hb[2] >= -1.1) & (ID[y0:y1, x0:x1] < 0); M = den | fl
                if not M.any(): continue
                B = np.stack([w0[M], w1[M], w2[M]], 1); PX[y0:y1, x0:x1][M] = B @ P3[t]; z = B @ nn[c0 + q]; NX[y0:y1, x0:x1][M] = z / np.maximum(np.linalg.norm(z, axis=1), 1e-6)[:, None]; ID[y0:y1, x0:x1][M] = ks; TID[y0:y1, x0:x1][M] = c0 + q
            c0 += len(F)
    dic('rasterizada, ocupa %.0f %%' % (100 * (ID >= 0).mean()))
    # sombra propia: desde 72 direcciones, qué puntos quedan tapados. Cada sólido se mide en la primera variante donde aparece
    yy, xx = np.where(ID >= 0); ids = ID[yy, xx]; PP, NN = PX[yy, xx].astype(float), NX[yy, xx].astype(float); AO = np.ones(len(ids)); o = np.argsort(ids, kind='stable'); c = np.searchsorted(ids[o], np.arange(len(sol) + 1)); IX = [o[c[i]:c[i + 1]] for i in range(len(sol))]; nro = {id(s): i for i, s in enumerate(sol)}; hecho = set(); g = np.arange(72); zf = 1 - (2 * g + 1) / 72; an = np.pi * (1 + 5 ** .5) * g; DR = np.stack([np.sqrt(1 - zf ** 2) * np.cos(an), zf, np.sqrt(1 - zf ** 2) * np.sin(an)], 1)
    ocu = {}   # por variante: triángulos que no se ven desde ningún lado (tapas enterradas, interior del cajón)
    for n, N in esc:
        for suelto in (0, 1):   # el cargador se mide aparte: al salir deja ver lo de abajo
            G = [(k_, i_, o_) for k_, (pa, pv, L) in N.items() if (k_ in ('cargador', 'cartuchos') and n != 'madsen_arg_cinta') == bool(suelto) for i_, o_ in enumerate(L)]
            if not G or (suelto and nro[id(G[0][2].madre)] in hecho): continue
            at = lambda o_, i: (PP[i] * [1, 1, -1]) @ o_.M_total()[:3, :3].T + o_.M_total()[:3, 3]; T = []; QP = []; QN = []; co_ = [0]
            for _, _, o_ in G: i = IX[nro[id(o_.madre)]]; x = at(o_, i); T.append(x[::1 if len(i) < 4000 else 2]); nn = NN[i] @ o_.M_total()[:3, :3].T; QP.append(x + nn * .7); QN.append(nn); co_.append(co_[-1] + len(i))
            T, QP, QN = map(np.concatenate, (T, QP, QN))
            def una(w):
                e1 = np.cross(w, [.3, .1, .9]); e1 /= np.linalg.norm(e1); e2 = np.cross(w, e1); a, b = T @ e1, T @ e2; a0, b0 = a.min() - 2, b.min() - 2; ce = 1.15; na, nb = int((np.ptp(a) + 4) / ce) + 1, int((np.ptp(b) + 4) / ce) + 1; Z = np.full(na * nb, -1e9); np.maximum.at(Z, ((a - a0) / ce).astype(int) * nb + ((b - b0) / ce).astype(int), T @ w); c_ = np.maximum(QN @ w, 0); q = c_ > 0
                ia = np.clip(((QP[q] @ e1 - a0) / ce).astype(int), 0, na - 1) * nb + np.clip(((QP[q] @ e2 - b0) / ce).astype(int), 0, nb - 1); dz = Z[ia] - QP[q] @ w; s_ = np.zeros(len(QP)); s_[q] = c_[q] * np.where(dz > 1.6, np.clip((dz - 30) / 160, 0, .75), 1); vi = np.zeros(len(QP), bool); vi[q] = dz <= 1.6; return s_, c_, vi
            from concurrent.futures import ThreadPoolExecutor; su = np.zeros(len(QP)); pe = np.full(len(QP), 1e-6); ve = np.zeros(len(QP), bool)
            with ThreadPoolExecutor(4) as ex:
                for s_, c_, vi in ex.map(una, DR): su += s_; pe += c_; ve |= vi
            for j, (k_, i_, o_) in enumerate(G):
                i = nro[id(o_.madre)]; a_, b_ = co_[j], co_[j + 1]
                if i not in hecho: AO[IX[i]] = np.clip(su[a_:b_] / pe[a_:b_], 0, 1); hecho.add(i)
                nt = sum(len(l[2]) for l in o_.madre.L); tv = TID[yy[IX[i]], xx[IX[i]]]; hay = np.bincount(tv, minlength=nt) > 0; ocu[n, k_, i_] = hay & (np.bincount(tv, ve[a_:b_], minlength=nt) == 0) if k_ in ('raiz', 'cargador', 'giro', 'elevacion', 'tripode', 'caja') else np.zeros(nt, bool)
    dic('sombra propia')
    C, R, ME, H = np.zeros((W, W, 3)), np.ones((W, W)), np.zeros((W, W)), np.zeros((W, W)); O = np.ones((W, W))
    for i, s_ in enumerate(sol):
        x = IX[i]
        if not len(x): continue
        K = s_.cantos(); d = cKDTree(K).query(PP[x], distance_upper_bound=12, workers=-1)[0] if len(K) else np.full(len(x), 12.); d = np.minimum(d, 12); m = s_.fx(PP[x], NN[x]) if s_.fx else np.zeros(len(x)); des = np.array([(i * 37.7) % 311, (i * 91.3) % 173, 0]) if s_.mat != 'madera' else 0.; des = des * (s_.mat != 'cuero'); c, r, me, h = pinta(s_.mat, PP[x] + des, NN[x], d, m); a = AO[x]; mugre = np.clip(1 - a, 0, 1) ** 1.5
        c = c * (1 - .42 * mugre)[:, None]; r = np.clip(r + .18 * mugre, .05, 1); C[yy[x], xx[x]] = c; R[yy[x], xx[x]] = r; ME[yy[x], xx[x]] = me; H[yy[x], xx[x]] = h; O[yy[x], xx[x]] = .12 + .88 * a
    dic('pintada'); v = ID < 0; _, (iy, ix) = nd.distance_transform_edt(v, return_indices=True); C, R, ME, H, O = (q[iy, ix] for q in (C, R, ME, H, O)); IDl = ID[iy, ix]
    O = nd.gaussian_filter(O, .8 / baja); esq = k; h_ = H * esq * 2.3; borde = lambda ax: (np.roll(ID, 1, ax) == ID) & (np.roll(ID, -1, ax) == ID); gx, gy = (np.roll(h_, -1, 1) - np.roll(h_, 1, 1)) / 2 * borde(1), (np.roll(h_, -1, 0) - np.roll(h_, 1, 0)) / 2 * borde(0); gx, gy = np.clip(gx, -.7, .7), np.clip(gy, -.7, .7); n = np.stack([-gx, gy, np.ones_like(gx)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True)
    def jpg(x, q, sub): f = io.BytesIO(); Image.fromarray((np.clip(x, 0, 1) * 255 + .5).astype('u1')).save(f, 'JPEG', quality=q, subsampling=sub, optimize=True); return f.getvalue()
    IM = [jpg(C, 90, 0), jpg(n * .5 + .5, 88, 0), jpg(np.stack([O, R, ME], 2), 84, 0)]; dic('lámina', [len(x) // 1024 for x in IM], 'KB')
    for n_, N in esc: glb_(S, n_, N, IM, N_, W, ocu)
    dic('listo')
# ---------------------------------------------------- archivo
def glb_(S, nombre, N, IM, NO, W, ocu):
    b = bytearray(); BV, AC, ME, ND = [], [], [], []; nom = list(N); tri = 0; LO, HI = np.full(3, 1e9), np.full(3, -1e9)
    def vista(x, t=None):
        while len(b) % 4: b.append(0)
        q = dict(buffer=0, byteOffset=len(b), byteLength=len(x)); b.extend(x); q.update(dict(target=t) if t else {}); BV.append(q); return len(BV) - 1
    def acc(a, ty, t=None, lim=0): c = {'f': 5126, 'u': 5125 if a.dtype.itemsize == 4 else 5123}[a.dtype.kind]; q = dict(bufferView=vista(a.tobytes(), t), componentType=c, count=len(a), type=ty); q.update(dict(min=np.atleast_1d(a.min(0)).tolist(), max=np.atleast_1d(a.max(0)).tolist()) if lim else {}); AC.append(q); return len(AC) - 1
    cero = lambda p: np.array(p, float) * [1, 1, -1] / 1000
    for k in nom:
        pa, pv, L = N[k]; q = dict(name=k); o = cero(pv) - (cero(N[pa][1]) if pa else cero(pv)); 
        if np.abs(o).max() > 1e-9: q['translation'] = [round(float(x), 6) for x in o]
        if L:
            PP, NN, UU = [], [], []
            for si, s in enumerate(L):
                R = s.M_total()[:3, :3]; n = NO[id(s.madre)]; c0 = 0
                for j, (P0, _, F0, _) in enumerate(s.madre.L):
                    P = s.L[j][0]; F = s.L[j][2]; ok = ~ocu[nombre, k, si][c0:c0 + len(F0)] if (nombre, k, si) in ocu else np.ones(len(F0), bool); m = n[c0:c0 + len(F0)] @ R.T; m = m[:, ::-1] if np.linalg.det(R) < 0 else m; c0 += len(F0); F0 = F0[ok][:, ::-1] if np.linalg.det(R) < 0 else F0[ok]; F = F[ok]; m = m[ok]; PP.append(P[F].reshape(-1, 3) / 1000 - cero(pv)); NN.append(m.reshape(-1, 3)); UU.append(s.madre.uv[j][F0].reshape(-1, 2) / W)
            X = np.concatenate([np.concatenate(PP), np.concatenate(NN), np.concatenate(UU)], 1).astype('<f4'); _, i0, iv = np.unique(np.c_[np.round(X[:, :3] * 1e6), np.round(X[:, 3:6] * 500), np.round(X[:, 6:] * 2e4)], axis=0, return_index=True, return_inverse=True); iv = iv.ravel(); X = X[i0]; X[:, 3:6] /= np.linalg.norm(X[:, 3:6], axis=1)[:, None]; t = iv.reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; tri += len(t); I = t.ravel().astype('<u4' if len(X) > 65535 else '<u2')
            ME.append(dict(name=k, primitives=[dict(attributes=dict(POSITION=acc(X[:, :3], 'VEC3', 34962, 1), NORMAL=acc(X[:, 3:6], 'VEC3', 34962), TEXCOORD_0=acc(X[:, 6:], 'VEC2', 34962)), indices=acc(I, 'SCALAR', 34963), material=0)])); q['mesh'] = len(ME) - 1; LO = np.minimum(LO, X[:, :3].min(0) + cero(pv)); HI = np.maximum(HI, X[:, :3].max(0) + cero(pv))
        ND.append(q)
    for i, k in enumerate(nom):
        if N[k][0]: ND[nom.index(N[k][0])].setdefault('children', []).append(i)
    AN = recarga(N, ND, nom, acc); J = dict(asset=dict(version='2.0', generator='operacion-plata/tools/madsen_arg.py', copyright='Basado en «Low-Poly Madsen Machine gun» de TastyTony, CC BY 4.0'), scene=0, scenes=[dict(name=nombre, nodes=[i for i, k in enumerate(nom) if not N[k][0]])], nodes=ND, meshes=ME, **(dict(animations=AN) if AN else {}),
        materials=[dict(name='madsen', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicRoughnessTexture=dict(index=2)), normalTexture=dict(index=1), occlusionTexture=dict(index=2))], textures=[dict(source=i, sampler=0) for i in range(3)], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=33071, wrapT=33071)], images=[dict(name=n, mimeType='image/jpeg', bufferView=vista(x)) for n, x in zip(('color', 'relieve', 'sombra_aspereza_metal'), IM)], accessors=AC, bufferViews=BV)
    while len(b) % 4: b.append(0)
    J['buffers'] = [dict(byteLength=len(b))]; j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4); open(S + nombre + '.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(b)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(b), 0x4E4942) + bytes(b))
    print('%-28s %6d triángulos  %2d nodos  %5d KB  caja %s m' % (nombre, tri, len(nom), (len(b) + len(j)) // 1024, np.round(HI - LO, 3)))
def recarga(N, ND, nom, acc):   # muestra: sale el cargador, entra otro y se tira de la manija
    if 'cargador' not in N: return []
    ab = N['cargador'][1][1] < -20; T = np.array([0, .25, .6, .95, 1.35, 1.75, 2.1, 2.2, 2.45, 2.75, 2.95, 3.2], '<f4'); y = -1 if ab else 1; b = np.array(ND[nom.index('cargador')]['translation']); D = np.array([(0, 0, 0), (0, 0, 0), (0, .05, 0), (-.05, .13, .02), (-.20, .22, .10), (-.05, .13, .02), (0, .05, 0), (0, 0, 0), (0, 0, 0), (0, 0, 0), (0, 0, 0), (0, 0, 0)]) * [1, y, 1]; g = np.radians([0, 0, 0, 0, 0, 0, 0, 0, 0, 78, 78, 0]); t = acc(T, 'SCALAR', lim=1); m = np.zeros((12, 4), '<f4'); m[:, 0] = np.sin(g / 2); m[:, 3] = np.cos(g / 2)
    return [dict(name='recarga', samplers=[dict(input=t, output=acc((b + D).astype('<f4'), 'VEC3'), interpolation='LINEAR'), dict(input=t, output=acc(m, 'VEC4'), interpolation='LINEAR')], channels=[dict(sampler=0, target=dict(node=nom.index('cargador'), path='translation')), dict(sampler=1, target=dict(node=nom.index('palanca'), path='rotation'))])]
