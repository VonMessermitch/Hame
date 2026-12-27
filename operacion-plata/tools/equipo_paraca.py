#!/usr/bin/env python3
"""Casco y mochila de los paracaidistas, con las fotos de recursos/paracaidista/.
   Casco (m_cascoea, t323): el Stahlhelm completo de assets/models/helmets/great_war_helmets.glb (Volmet, CC BY 4.0), llevado columna por columna al perfil de casco.webp; la pintura y
   la escarapela salen de la misma foto. Mochila (m_mochilaea, t324): la bolsa de mochila.png con su relieve, la tapa, las dos correas y el bolsillo del costado.
   python3 tools/equipo_paraca.py   -> assets/paraca/"""
import os, sys, numpy as np
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ); A = os.path.dirname(AQ)
from leer_glb import glb
from malla_juego import Bin, orienta_malla
from PIL import Image, ImageDraw
from scipy import ndimage as nd
S = A + '/assets/paraca/'; R = A + '/recursos/paracaidista/'; os.makedirs(S, exist_ok=True); B = Bin(); rng = np.random.RandomState(5)
lee = lambda f: np.asarray(Image.open(R + f).convert('RGB')).astype(float) / 255
def toma(I, x, y): return np.stack([nd.map_coordinates(I[..., c], [y, x], order=1, mode='nearest') for c in range(3)], -1)
def sal(n, a, q=92): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')).save(S + 't%d.jpg' % n, quality=q, optimize=True, subsampling=0); print(n, os.path.getsize(S + 't%d.jpg' % n) // 1024, 'KB')
# ================================================================= casco
# perfil de la foto en píxeles de 1000x666, visera a la derecha; se lo nivela 8 grados
SUP = [(82, 480), (112, 440), (135, 395), (155, 320), (172, 250), (195, 185), (235, 125), (290, 84), (350, 63), (430, 55), (510, 60), (590, 82), (660, 120), (720, 175), (770, 240), (805, 295), (826, 322), (880, 358), (940, 392)]
INF = [(82, 484), (100, 494), (200, 520), (300, 540), (400, 558), (500, 578), (600, 595), (645, 598), (680, 582), (705, 550), (730, 508), (770, 465), (820, 436), (880, 416), (930, 404), (940, 396)]
gi = np.radians(8); CX, CY = 512, 330; rot = lambda P: (lambda q: np.c_[CX + q[:, 0] * np.cos(gi) + q[:, 1] * np.sin(gi), CY - q[:, 0] * np.sin(gi) + q[:, 1] * np.cos(gi)])(np.array(P, float) - (CX, CY)); des = lambda x, y: (CX + (x - CX) * np.cos(gi) - (y - CY) * np.sin(gi), CY + (x - CX) * np.sin(gi) + (y - CY) * np.cos(gi))
s_, i_ = rot(SUP), rot(INF); x0, x1 = min(s_[0, 0], i_[0, 0]), max(s_[-1, 0], i_[-1, 0]); L_ = .334; e = L_ / (x1 - x0)   # largo real, m
sup = lambda x: np.interp(x, s_[:, 0], s_[:, 1]); inf = lambda x: np.interp(x, i_[:, 0], i_[:, 1]); yb = i_[:, 1].max()
o = [q for q in glb(A + '/../assets/models/helmets/great_war_helmets.glb')[0] if 'Stahlhelm' in q[0]][0]; V, F = o[1], np.array(o[3]).reshape(-1, 3); V = np.c_[-(V[:, 2] - (V[:, 2].min() + V[:, 2].max()) / 2), V[:, 1], V[:, 0] - (V[:, 0].min() + V[:, 0].max()) / 2]   # la visera del archivo mira a +X: a +z
h = np.unique((V * 1e5).round().astype(int), axis=0, return_inverse=True)[1].ravel(); G = h[F]; p = np.arange(h.max() + 1)
while 1:
    m = p[G].min(1); q = p.copy(); [np.minimum.at(q, G[:, i], m) for i in range(3)]; q = q[q]
    if (q == p).all(): break
    p = q
c = p[G[:, 0]]; k, n = np.unique(c, return_counts=True); print('partes del casco', [(int(m), V[F[c == j]].reshape(-1, 3).min(0).round(3).tolist(), V[F[c == j]].reshape(-1, 3).max(0).round(3).tolist()) for j, m in zip(k, n)])
F = F[c == k[n.argmax()]]; u, F = np.unique(F, return_inverse=True); F = F.reshape(-1, 3); V = V[u]
# de costado, el contorno del modelo y el de la foto se comparan desde un centro común, ángulo por ángulo, con las puntas (visera, lóbulo, copa, nuca) puestas una sobre otra
def contorno(P):
    a = np.arctan2(P[:, 1], P[:, 0]); r = np.hypot(P[:, 0], P[:, 1]); g_ = np.linspace(-np.pi, np.pi, 721); R_ = np.zeros(721); i = np.clip(((a + np.pi) / (2 * np.pi) * 720).round().astype(int), 0, 720); np.maximum.at(R_, i, r); R_[0] = R_[-1] = max(R_[0], R_[-1]); ok = R_ > 0; return lambda t: np.interp((t + np.pi) % (2 * np.pi) - np.pi, g_[ok], R_[ok])
denso = lambda P, n=60: np.concatenate([P[i] * (1 - t) + P[(i + 1) % len(P)] * t for i in range(len(P)) for t in [np.linspace(0, 1, n)[:, None]]])
xm = (x0 + x1) / 2; ce = np.array([0., .075]); fo = np.r_[s_, i_[::-1]]; fo = np.c_[(fo[:, 0] - xm) * e, (yb - fo[:, 1]) * e] - ce; pf = denso(fo); K_ = L_ / np.ptp(V[:, 2]); V *= K_; V[:, 2] -= (V[:, 2].min() + V[:, 2].max()) / 2; V[:, 1] -= V[:, 1].min()
ps = np.concatenate([V[F[:, i]] * (1 - t) + V[F[:, (i + 1) % 3]] * t for i in range(3) for t in np.linspace(0, 1, 40)])[:, [2, 1]] - ce; Rs, Rp = contorno(ps), contorno(pf); th = lambda q: np.arctan2(q[1], q[0])
bajo = ps[ps[:, 1] < ps[:, 1].min() + .004]; lob = rot([(690, 572)])[0]; ms = [th(ps[ps[:, 0].argmin()]), th(bajo[bajo[:, 0].argmax()]), th(ps[ps[:, 0].argmax()]), np.pi / 2]; mp = [th(pf[pf[:, 0].argmin()]), th(((lob[0] - xm) * e - ce[0], (yb - lob[1]) * e - ce[1])), th(pf[pf[:, 0].argmax()]), np.pi / 2]; print('puntas', np.degrees(ms).round(), np.degrees(mp).round())
ms, mp = [np.array([(v - 2 * np.pi if i == 0 and v > 0 else v) for i, v in enumerate(q)]) for q in (ms, mp)]; ms, mp = np.r_[ms, ms[0] + 2 * np.pi], np.r_[mp, mp[0] + 2 * np.pi]; d2 = V[:, [2, 1]] - ce; a = np.arctan2(d2[:, 1], d2[:, 0]); a = np.where(a < ms[0], a + 2 * np.pi, a); r = np.hypot(d2[:, 0], d2[:, 1]); an = np.interp(a, ms, mp); rn = r / Rs(a) * Rp(an)
Q = np.c_[V[:, 0] * (.262 / np.ptp(V[:, 0])), ce[1] + rn * np.sin(an), ce[0] + rn * np.cos(an)]
F = orienta_malla(Q, F); f = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); f /= np.linalg.norm(f, axis=1)[:, None] + 1e-12; cen = Q[F].mean(1) - (0, .05, 0); de = (f * cen).sum(1) / np.linalg.norm(cen, axis=1); aden = de < -.2; FT, F = F, F[de > .1]; print('afuera', (de > .1).sum(), 'forro', aden.sum(), 'de', len(FT))
# lámina: disco visto desde arriba (r = ángulo desde la punta). Cada punto toma la foto por su costado; donde el casco se da vuelta, la misma pintura sin foto
W = 1024; ang = lambda P: np.arctan2(np.hypot(P[:, 0] / .131, P[:, 2] / .167), (P[:, 1] - .055) / .15)
def disco(P): r = np.clip(ang(P) / np.radians(150), 0, 1) * .492; a = np.arctan2(P[:, 0] / .131, P[:, 2] / .167); return np.c_[.5 + r * np.sin(a), .5 - r * np.cos(a)]
U = disco(Q); foto = lee('casco.webp'); foto = np.asarray(Image.fromarray((foto * 255).astype('u1')).resize((1000, 666), Image.LANCZOS)).astype(float) / 255
m = Image.new('L', (1000, 666)); ImageDraw.Draw(m).polygon(SUP + INF[::-1], fill=1); m = nd.binary_erosion(np.asarray(m) > 0, iterations=12); id_ = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); foto = foto[id_[0], id_[1]]
yy, xx = np.mgrid[0:666, 0:1000]; esc = np.hypot(xx - 504, yy - 330); me = nd.gaussian_filter((esc < 70).astype(float), 3); lu = foto.mean(2); base = np.median(foto[m & (esc > 80)], 0); suave = nd.gaussian_filter(lu * (1 - me), 38) / np.maximum(nd.gaussian_filter(1 - me, 38), .05); pint = foto * (lu[m].mean() / np.maximum(suave, .05))[..., None] ** .85
OL = np.array([.235, .232, .158]); g = OL.mean() / base.mean(); limpia = np.clip(pint * g * .93, 0, .8); q = limpia.mean(2, keepdims=True); to = OL.mean() * 1.12; limpia *= np.where(q > to, (to + (q - to) * .35) / np.maximum(q, .01), 1); limpia = limpia * .75 + (limpia.mean(2, keepdims=True) * OL / OL.mean()) * .25; esca = np.clip(foto * 1.12, 0, 1); ens = limpia * (1 - me[..., None]) + np.where((esc < 66)[..., None], esca, limpia) * me[..., None]
# parche de pintura limpia para tapar la escarapela del lado izquierdo y vestir frente, nuca y punta
pz = limpia[180:300, 330:430]; pz = pz - nd.gaussian_filter(pz, (18, 18, 0)); pz = np.concatenate([np.concatenate([pz, pz[:, ::-1]], 1), np.concatenate([pz, pz[:, ::-1]], 1)[::-1]], 0)
TX = np.zeros((W, W, 3)); po = np.full((W, W, 6), np.nan); vn = np.zeros_like(Q); ff = np.cross(Q[F[:, 1]] - Q[F[:, 0]], Q[F[:, 2]] - Q[F[:, 0]]); hh = np.unique((Q * 2e4).round().astype(int), axis=0, return_inverse=True)[1].ravel(); ac = np.zeros((hh.max() + 1, 3)); [np.add.at(ac, hh[F[:, i]], ff) for i in range(3)]; vn = ac[hh]; vn /= np.maximum(np.linalg.norm(vn, axis=1), 1e-9)[:, None]
for t_ in F:
    a = U[t_] * W - .5; mn, mx = np.floor(a.min(0)).astype(int) - 1, np.ceil(a.max(0)).astype(int) + 1; gx, gy = np.meshgrid(np.arange(max(mn[0], 0), min(mx[0], W - 1) + 1), np.arange(max(mn[1], 0), min(mx[1], W - 1) + 1)); D = (a[1, 1] - a[2, 1]) * (a[0, 0] - a[2, 0]) + (a[2, 0] - a[1, 0]) * (a[0, 1] - a[2, 1])
    if abs(D) < 1e-9: continue
    l0 = ((a[1, 1] - a[2, 1]) * (gx - a[2, 0]) + (a[2, 0] - a[1, 0]) * (gy - a[2, 1])) / D; l1 = ((a[2, 1] - a[0, 1]) * (gx - a[2, 0]) + (a[0, 0] - a[2, 0]) * (gy - a[2, 1])) / D; l2 = 1 - l0 - l1; ok = (l0 > -.02) & (l1 > -.02) & (l2 > -.02); val = np.concatenate([l0[..., None] * Q[t_[0]] + l1[..., None] * Q[t_[1]] + l2[..., None] * Q[t_[2]], l0[..., None] * vn[t_[0]] + l1[..., None] * vn[t_[1]] + l2[..., None] * vn[t_[2]]], -1); po[gy[ok], gx[ok]] = val[ok]
hu = np.isnan(po[..., 0]); id_ = nd.distance_transform_edt(hu, return_distances=False, return_indices=True); po = po[id_[0], id_[1]]
PX = (x0 + x1) / 2 + po[..., 2] / e; PY = yb - po[..., 1] / e; fx, fy = des(PX, PY); der = po[..., 0] < 0   # derecha del que lo lleva: -x (mira a +z)
lad = nd.gaussian_filter(np.clip((np.abs(po[..., 3]) - .52) / .3, 0, 1), 4); cf = np.where(der[..., None], toma(ens, fx, fy), toma(limpia, fx, fy)); lejos = np.hypot(fx - 504, fy - 330); lad = np.where(~der & (lejos < 95), lad * np.clip((lejos - 72) / 23, 0, 1), lad); lad = np.where(der & (lejos < 80), 1, lad)
gr = np.arange(W); syn = np.median(limpia[m & (esc > 90) & (esc < 190)], 0) * (1 + .05 * (lambda q: q / q.std())(nd.gaussian_filter(rng.randn(W, W), 30))[..., None]) + pz[gr[:, None] % pz.shape[0], gr[None] % pz.shape[1]] * 1.0
TX = cf * lad[..., None] + syn * (1 - lad[..., None]); TX *= (1 + .035 * (lambda q: q / q.std())(nd.gaussian_filter(rng.randn(W, W), .9)))[..., None]
rim = np.clip((po[..., 1] - (yb - inf(PX)) * e) / .006, 0, 1); TX *= (.55 + .45 * np.clip(rim, 0, 1))[..., None] ; TX[-60:, -60:] = (.17, .125, .085)
sal(323, TX)
cas = [(Q, U, FT[~aden]), (Q, np.full((len(Q), 2), .975), FT[aden])]   # por dentro, el cuero del forro
B.emite('m_cascoea', {'raiz': cas}, 't323', 50, orienta=False)
# ================================================================= mochila
foto = lee('mochila.png'); foto = foto[:, :, :3]; K = foto.shape[0] / 1000
CU = [(228, 66), (400, 68), (600, 68), (800, 66), (938, 64), (962, 95), (984, 160), (992, 260), (984, 400), (962, 500), (930, 640), (900, 770), (868, 812), (834, 850), (806, 880), (720, 910), (640, 915), (560, 896), (478, 884), (380, 884), (290, 868), (262, 800), (262, 640), (262, 480), (248, 330), (232, 160)]
BO = [(146, 302), (240, 304), (262, 460), (266, 640), (254, 858), (160, 856), (44, 838), (48, 640), (56, 500), (88, 372)]
m = Image.new('L', foto.shape[1::-1]); d = ImageDraw.Draw(m); [d.polygon([(x * K, y * K) for x, y in P], fill=1) for P in (CU, BO)]; m = nd.binary_erosion(np.asarray(m) > 0, iterations=7); id_ = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); foto = foto[id_[0], id_[1]]
lu = foto.mean(2); su = nd.gaussian_filter(lu, 90); foto = foto * (su[m].mean() / np.maximum(su, .05))[..., None] ** .55; foto = np.clip(foto * 1.25, 0, 1); T2 = np.asarray(Image.fromarray((foto * 255).astype('u1')).resize((1024, 1024), Image.LANCZOS)) / 255.
sal(324, T2)
from scipy.interpolate import griddata
def bolsa(pol, cx, cy, esc, prof, nx, ny, extra, z0=0, girada=0):   # frente inflado sobre el contorno, y lomo que cierra contra la espalda
    pol = np.array(pol, float); x0, x1, y0, y1 = pol[:, 0].min(), pol[:, 0].max(), pol[:, 1].min(), pol[:, 1].max(); G_, UV = [], []
    def borde(y):
        r = []
        for (a, b) in zip(pol, np.roll(pol, -1, 0)):
            if (a[1] - y) * (b[1] - y) <= 0 and a[1] != b[1]: r.append(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]))
        return min(r), max(r)
    for j in range(ny + 1):
        v = j / ny; y = y0 + 1 + (y1 - y0 - 2) * (.5 - .5 * np.cos(np.pi * v)); a, b = borde(y)
        for i in range(nx + 1):
            u = .5 - .5 * np.cos(np.pi * i / nx); x = a + (b - a) * u; s, t_ = 2 * u - 1, 2 * (y - y0) / (y1 - y0) - 1; al = prof * (1 - abs(s) ** 3.2) ** .5 * (1 - abs(t_) ** 4) ** .45; G_.append((x, y, al + extra(x, y) * min(1, al / prof * 1.5))); UV.append((x + ((x0 + x1) / 2 - x) * .03, y + ((y0 + y1) / 2 - y) * .02))
    G_ = np.array(G_); UV = np.array(UV); n = nx + 1
    for j in range(ny + 1):   # la tela se reparte por el largo real del costado, así no se estira en el canto
        q = G_[j * n:(j + 1) * n]; l = np.r_[0, np.cumsum(np.hypot(np.diff(q[:, 0]), np.diff(q[:, 2]) / esc))]; UV[j * n:(j + 1) * n, 0] = UV[j * n, 0] + (UV[(j + 1) * n - 1, 0] - UV[j * n, 0]) * (l / l[-1])
    P = np.c_[(G_[:, 0] - cx) * esc, (cy - G_[:, 1]) * esc, -(z0 + G_[:, 2])]; P[:, 0] *= -1; n = nx + 1   # vista desde atrás: la derecha de la foto es la derecha (-x) del que la lleva
    F = [t for j in range(ny) for i in range(nx) for t in ((j * n + i, j * n + i + 1, (j + 1) * n + i + 1), (j * n + i, (j + 1) * n + i + 1, (j + 1) * n + i))]; U = np.array(UV) / 1000
    bo = [i for i in range(n)] + [j * n + nx for j in range(1, ny + 1)] + [ny * n + i for i in range(nx - 1, -1, -1)] + [j * n for j in range(ny - 1, 0, -1)]; m = len(bo); Vb = np.r_[P[bo], P[bo] * (1, 1, 0) + (0, 0, -z0 + prof * .55)]; Ub = np.r_[U[bo], U[bo] + (np.array([(x0 + x1) / 2, (y0 + y1) / 2]) / 1000 - U[bo]) * .22]; k = m; Fb = [t for i in range(m) for t in ((i, (i + 1) % m, k + (i + 1) % m), (i, k + (i + 1) % m, k + i))]
    c = len(Vb); Vb = np.r_[Vb, [Vb[k:].mean(0)]]; Ub = np.r_[Ub, [((x0 + x1) / 2000, (y0 + y1) / 2000)]]; Fb += [(k + i, k + (i + 1) % m, c) for i in range(m)]; N = len(P); return np.r_[P, Vb], np.r_[U, Ub], np.r_[np.array(F), np.array(Fb) + N]
def tapa(x, y):   # la tapa monta sobre la bolsa; correas y hebillas, un poco más
    bx = np.interp(x, [228, 262, 300, 340, 400, 560, 740, 860, 930, 990], [300, 430, 520, 575, 600, 592, 588, 580, 530, 400]); a = .010 * np.clip((bx - y) / 14 + .5, 0, 1)
    for c0, c1 in (((452, 480), (446, 800)), ((788, 480), (738, 790))): xc = c0[0] + (c1[0] - c0[0]) * np.clip((y - c0[1]) / (c1[1] - c0[1]), 0, 1); a = max(a, .015 * (1 if abs(x - xc) < 34 and 474 < y < 812 else 0))
    return a
E_ = .335 / 764; cu = bolsa(CU, 610, 490, E_, .098, 26, 28, tapa); bol = bolsa(BO, 610, 490, E_, .072, 8, 12, lambda x, y: .008 if y < 595 - abs(x - 155) * .9 and y > 480 else 0, z0=-.012)
bol[0][:, 0] -= .012; cu, bol = [(P, U, orienta_malla(P, F)) for P, U, F in (cu, bol)]
B.emite('m_mochilaea', {'raiz': [cu, bol]}, 't324', 60, orienta=False)
B.guarda(S + 'paraca')
