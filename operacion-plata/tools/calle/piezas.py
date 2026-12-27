"""Las nueve piezas de «calle de 1938»: qué se conserva de Tripo, qué se corta y qué se modela de nuevo.
   Cada función recibe la malla original en metros (con el giro torcido de la plancha) y devuelve la malla que queda, en su lugar final, y la lista de hojas nuevas. Los números de los cortes se midieron sobre la malla."""
import numpy as np
from . import formas as fo
from .malla import Malla, nor, gira, lleva, suelda
from .formas import Hoja, torno, tubo, barra, losa, disco, bulon, reja, curva, mueve, espejo, propia, clona, tapas, une, chapa_curva
from .pinta import madera, pintada, hierro, metal, goma, soga, liso, imagen, ruido, paso, mez

def junta(*M): V, U, F, o = [], [], [], 0; [(V.append(m.V), U.append(m.U), F.append(m.F + o)) for m in M for o in [sum(len(v) for v in V)]]; return Malla(np.concatenate(V), np.concatenate(U), np.concatenate(F)).limpia()
def en_zona(m, zona, f):
    """aplica f solo a los triángulos cuyo centro cae en la zona"""
    k = zona(m.cen()); return junta(m.quita(k), f(m.deja(k)))
def piso(m, h=None):
    """plano de la base de la pieza (todas vinieron cortadas en cuña) y el arreglo: baja a y = 0 abajo y no toca lo de arriba"""
    N = m.normales(); H = np.ptp(m.V[:, 1]); k = (N[:, 1] < -.8) & (m.V[:, 1] < m.V[:, 1].min() + .25 * H); p = m.V[k]
    for _ in range(8): A = np.c_[p[:, 0], p[:, 2], np.ones(len(p))]; c = np.linalg.lstsq(A, p[:, 1], rcond=None)[0]; e = p[:, 1] - A @ c; q = np.abs(e) < max(.006, 1.6 * np.median(np.abs(e))); p = p[q]
    h = h or m.V[:, 1].max()
    def f(V): b = V[:, 0] * c[0] + V[:, 2] * c[1] + c[2]; V[:, 1] -= b * np.clip(1 - (V[:, 1] - b) / (h - b), 0, 1); return V
    return f
def asienta(V, e=0.): V[:, 1] = np.maximum(V[:, 1], e); return V

# ------------------------------------------------------------------ horno de barro: solo se sacan las dos piedras y se nivela el cimiento
def k_horno(m):
    zona = lambda c: (c[:, 0] > .735) & (c[:, 1] < .21) & (c[:, 2] > -.47) & (c[:, 2] < -.02); m = en_zona(m, zona, lambda q: q.corta([-1, 0, 0], -.752)); m = m.deja(m.sueltas() == 0); m = m.deforma(piso(m)); m = m.deforma(lambda V: asienta(gira(V, 'y', 180) - [.155, 0, .0], 0)); H = tapas(m)
    # dos ladrillos nuevos en el hueco de la hilada de abajo, con el color de los ladrillos sanos de la misma hilada
    for a, b, x, al, u, v in ((.02, .235, -.922, .125, -.36, -.12), (.245, .455, -.925, .125, .72, .53)): H += ladrillo([-.6, .004, a], [x, al, b], clona(f=lambda p, a=a, b=b, u=u, v=v: np.stack([np.minimum(p[:, 0] - .02, -.86), .015 + p[:, 1] * .8, u + (p[:, 2] - a) / (b - a) * (v - u)], 1)), int(a * 1e3))
    H += ladrillo([-.6, .132, .008], [-.94, .198, .262], clona(f=lambda p: np.stack([np.minimum(p[:, 0] - .02, -.86), .015 + (p[:, 1] - .13) * 1.4, .53 + p[:, 2] * .7], 1)), 5)
    return m, H
def ladrillo(a, b, mat, s):
    """bloque de cantos gastados"""
    a, b = np.asarray(a, float), np.asarray(b, float); c, e = (a + b) / 2, np.abs(b - a) / 2; r = min(e) * .4; t = np.r_[-1, -.93, -.82, -.68, np.linspace(-.5, .5, 5), .68, .82, .93, 1] if fo.Q['fino'] else np.array([-1, -.7, .7, 1]); n = len(t); H = []
    for k in range(3):
        for sg in (-1, 1):
            u, v = np.meshgrid(t, t, indexing='ij'); P = np.zeros((n, n, 3)); P[..., k] = sg; P[..., (k + 1) % 3] = u; P[..., (k + 2) % 3] = v; q = P * e; d = np.clip(q, -(e - r), e - r); w = nor(q - d) * r; q = d + w; q += nor(P) * (.02 * (ruido((q + c).reshape(-1, 3), .09, 3, s) - .5)).reshape(n, n, 1); H.append(reja(q + c, mat, sg < 0)); H[-1].ang = 180
    return H

# ------------------------------------------------------------------ carteles (sin marcas)
def letrero(t, w, h, fondo, tinta, borde=None, alto=.6, sucio=1., px=900, fuente='LiberationSerif-Bold', sub=None, ancho=.84):
    """cartel esmaltado con letras de imprenta y saltaduras de óxido"""
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
    W, H = int(w * px * 2), int(h * px * 2); im = Image.new('RGBA', (W, H), (*fondo, 255)); d = ImageDraw.Draw(im); f = None
    for q in ('/usr/share/fonts/truetype/liberation/%s.ttf' % fuente, '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'):
        try: ImageFont.truetype(q, 10); f = q; break
        except OSError: pass
    if borde: b = int(min(W, H) * .07); d.rounded_rectangle([b, b, W - b, H - b], b, outline=(*borde, 255), width=max(2, int(b * .55)))
    for tx, al, y in [(t, alto, .5 if not sub else .4)] + ([(sub, alto * .34, .8)] if sub else []):
        s = 10; 
        while True:
            F = ImageFont.truetype(f, s + 2); b = d.textbbox((0, 0), tx, font=F, anchor='ls')
            if -b[1] > H * al or b[2] - b[0] > W * ancho: break
            s += 2
        F = ImageFont.truetype(f, s); b = d.textbbox((0, 0), tx, font=F, anchor='ls'); d.text((W / 2 - (b[0] + b[2]) / 2, H * y - (b[1] + b[3]) / 2), tx, font=F, fill=(*tinta, 255), anchor='ls')
    im = im.resize((W // 2, H // 2), Image.LANCZOS); a = np.asarray(im, 'f4').copy(); yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]] / px; p = np.c_[xx.ravel(), yy.ravel()]; e = np.minimum(np.minimum(xx, w - xx), np.minimum(yy, h - yy)).ravel(); n = ruido(p, .035, 4, 11); g = ruido(p, .3, 3, 5); o = paso(n - e * 9 + .05, .62, .78) * sucio; q = a[..., :3].reshape(-1, 3) * (.86 + .2 * g)[:, None]; q = mez(q, (92, 54, 34), o); ch = paso(n, .52, .66) * (1 - o) * .25 * sucio; q = mez(q, (150, 118, 84), ch); a[..., :3] = q.reshape(a[..., :3].shape); return Image.fromarray(np.clip(a, 0, 255).astype('u1'), 'RGBA')

# ------------------------------------------------------------------ buzón: se alisa el frente (chapa torcida, perilla y saltadura) y se hacen boca con visera, cartel y puerta
ROJO = (163, 58, 58)
def k_buzon(m):
    m = m.deforma(piso(m)); m = m.deforma(lambda V: asienta(gira(V, 'y', 180))); V = m.V; b = [V[(V[:, 1] > y) & (V[:, 1] < y + .03) & (V[:, 2] < .1)] for y in (.5, .8)]; cx = np.mean([(q[:, 0].min() + q[:, 0].max()) / 2 for q in b]); atras = np.mean([q[:, 2].min() for q in b]); rr = np.mean([np.ptp(q[:, 0]) / 2 for q in b]); m = m.deforma(lambda V: V - [cx, 0, atras + rr])
    V = m.V; an = np.degrees(np.arctan2(V[:, 0], V[:, 2])); r = np.hypot(V[:, 0], V[:, 2]); y = V[:, 1]; ys = np.arange(0, 1.6, .012); lim = np.abs(an) > 75; pr = np.array([np.median(r[lim & (np.abs(y - q) < .012)]) if (lim & (np.abs(y - q) < .012)).sum() > 5 else np.nan for q in ys]); ok = ~np.isnan(pr); R = lambda q: np.interp(q, ys[ok], pr[ok])
    cu = lambda V: (lambda a, y: (1 - paso(np.abs(a), 52, 66)) * paso(y, .13, .16) * (1 - paso(y, 1.245, 1.265)))(np.degrees(np.arctan2(V[:, 0], V[:, 2])), V[:, 1])
    def lisa(V): w = cu(V); r = np.hypot(V[:, 0], V[:, 2]); q = R(V[:, 1]); k = 1 + (q / np.maximum(r, 1e-6) - 1) * np.minimum(w * 1.6, 1); k = np.where(r > q * .8, k, 1); V[:, 0] *= k; V[:, 2] *= k; return V
    m = m.deforma(lisa)
    def otro(P): a = np.radians(136) - np.arctan2(P[:, 0], P[:, 2]); r = R(P[:, 1]); return np.stack([r * np.sin(a), np.maximum(P[:, 1], .035), r * np.cos(a)], 1)
    pie = lambda V: (1 - paso(np.abs(np.degrees(np.arctan2(V[:, 0], V[:, 2]))), 30, 42)) * (1 - paso(V[:, 1], .125, .15)) * paso(V[:, 1], .0, .01) * (np.hypot(V[:, 0], V[:, 2]) > .24); ret = [(lambda V: np.maximum(cu(V), pie(V)), otro)]
    ro = pintada(ROJO, (88, 76, 66), .42, 'metal', .1); fe = hierro((58, 54, 50), ox=.4); br = metal((168, 134, 74)); H = []
    # boca: marco en relieve, ranura negra y visera
    H += chapa_curva(R, -33, 33, .945, 1.045, [0, .004, .014, .017], [0, .013, .013, .003], ro); H += chapa_curva(R, -28.5, 28.5, .967, 1.02, [0, .001], [.0035, .0045], NEGRO)
    t = np.radians(np.linspace(-34.5, 34.5, 25 if fo.Q['fino'] else 9)); f = np.sqrt(np.clip(1 - (np.abs(t) / t.max()) ** 6, 0, 1)) * .97 + .03; pe = [(-.004, 1.088), (.02, 1.084), (.043, 1.068), (.062, 1.042), (.065, 1.034), (.061, 1.031), (.04, 1.052), (.016, 1.066), (-.004, 1.069)]
    P = np.stack([np.stack([(R(np.array([1.06])) + d * f) * np.sin(t), np.full_like(t, h), (R(np.array([1.06])) + d * f) * np.cos(t)], 1) for d, h in pe[::-1]]); H.append(reja(P, ro, True))
    # cartel, puerta con bisagras y cerradura
    H += chapa_curva(R, -36, 36, .815, .92, [0, .002, .006], [0, .005, .006], imagen(letrero('CORREOS', .34, .105, (222, 208, 172), (120, 26, 28), (120, 26, 28), .52)), dens=1.5)
    H += chapa_curva(R, -40, 40, .25, .775, [0, .004, .03, .034, .042], [0, .013, .013, .006, .006], ro)
    q = lambda a, y, d: np.array([(R(np.array([y]))[0] + d) * np.sin(np.radians(a)), y, (R(np.array([y]))[0] + d) * np.cos(np.radians(a))])
    for y in (.34, .68): H += tubo([q(-41.5, y - .035, .006), q(-41.5, y + .035, .006)], .0085, ro, 10, 'plana', arriba=(1, 0, 0)) + (tubo([q(-41.5, y + .034, .006), q(-41.5, y + .044, .006)], .005, br, 8, arriba=(1, 0, 0)) if fo.Q['fino'] else [])
    c = q(31, .52, .006); H += mueve(torno([(.021, 0), (.021, .006), (.018, .009), (.0065, .0095), (.0065, .006), (0, .006)], br, 20, 'z'), c, 'y', 31) + mueve(barra([0, -.022, .009], [0, -.006, .009], .006, .004, NEGRO, arriba=(0, 0, 1)), c, 'y', 31)
    for a in (-37.7, 37.7):
        for y in (.265, .76): H += mueve(bulon((0, 0, 0), 'z', 1, .006, ro, tuerca=False), q(a, y, .013), 'y', a)
    for a in (-33.5, 33.5): H += mueve(bulon((0, 0, 0), 'z', 1, .0045, br, tuerca=False), q(a, .8675, .006), 'y', a)
    return m, H, ret
def NEGRO(c): return np.full((len(c['P']), 3), 9.) + 5 * ruido(c['P'], .03, 2)[:, None]

# ------------------------------------------------------------------ pozo: se saca el taco y las tiras; roldana, soga, balde con asa y agua
def k_pozo(m):
    # el taco se aplasta contra la piedra (su tapa queda de parche) y se borran sus costados
    P0, D = np.array([.5, .33]), nor(np.array([.135, .085])); q = lambda V: V[:, [0, 2]]; V = m.V; en = lambda V: (V[:, 1] < 1.12) & ((q(V) - P0) @ D > .058) & (np.linalg.norm(q(V) - [.625, .405], axis=1) < .13); al = V[(np.abs(np.linalg.norm(q(V) - [.625, .405], axis=1) - .125) < .02) & (V[:, 1] > .74) & ((q(V) - P0) @ D > .06) & (m.normales()[:, 1] > .8)]; pl = np.linalg.lstsq(np.c_[al[:, 0], al[:, 2], np.ones(len(al))], al[:, 1], rcond=None)[0]; s = lambda V: V[:, 0] * pl[0] + V[:, 2] * pl[1] + pl[2] + .001
    k = en(V) & (V[:, 1] > s(V)); b = V[k][:, [0, 2]] - [.62, .418]; V[np.ix_(k, [0, 2])] = [.62, .418] + b * np.minimum(1, .078 / np.maximum(np.linalg.norm(b, axis=1), 1e-6))[:, None]; V[k, 1] = s(V)[k]; f = np.cross(V[m.F[:, 1]] - V[m.F[:, 0]], V[m.F[:, 2]] - V[m.F[:, 0]]); m = m.quita(k[m.F].all(1) & (f[:, 1] <= np.linalg.norm(f, axis=1) * .3))
    r = np.hypot(m.cen()[:, 0] + .06, m.cen()[:, 2] - .07); c = m.cen(); m = m.quita((r < .27) & (c[:, 1] > 1.05) & (c[:, 1] < 2.1)); m = en_zona(m, lambda c: (np.hypot(c[:, 0] + .1, c[:, 2] - .06) < .09) & (c[:, 1] > 2.0) & (c[:, 1] < 2.3), lambda q: q.corta([0, 1, 0], 2.2)); s = m.sueltas(); m = m.deja((s == 0) | (m.cen()[:, 1] < 1))
    f = piso(m, 1e6); G = lambda V: gira(V, 'y', 23.5) - [.0, 0, .0]; m = m.deforma(lambda V: asienta(G(f(V)))); lo, hi = m.V[m.V[:, 1] < .7].min(0), m.V[m.V[:, 1] < .7].max(0); ce = np.array([(lo[0] + hi[0]) / 2, 0, (lo[2] + hi[2]) / 2]); m = m.deforma(lambda V: V - ce)
    H = []; V = m.V; A = V[(V[:, 1] > 1.5)]; zo = np.median(A[:, 2]); xc = (np.percentile(A[:, 0], .5) + np.percentile(A[:, 0], 99.5)) / 2 + .01; q = V[(V[:, 1] > 1.1) & (V[:, 1] < 1.3) & (V[:, 0] > 0)]; xp, zp = q[:, 0].mean(), q[:, 2].mean(); yh = V[(np.abs(V[:, 0] - xc) < .03) & (V[:, 1] > 1.9)][:, 1].min()
    ret = [(lambda V: (1 - paso(np.linalg.norm(V[:, [0, 2]] - TACO, axis=1), .075, .13)) * (V[:, 1] > .6) * (V[:, 1] < .95) * paso(np.linalg.norm(V[:, [0, 2]] - [xp, zp], axis=1), .055, .085), lambda p: gira(p, 'y', 24))] if (TACO := G(f(np.array([[.625, .85, .405]])))[0][[0, 2]] - ce[[0, 2]]) is not None else []
    fe = hierro((66, 62, 56), ox=.45); zi = pintada((112, 114, 108), (104, 78, 56), .4, 'metal', .2); so = soga(); y = yh - .16; R = .062
    N_ = m.normales()
    for x, z in ((xp, zp), (lambda q: (q[:, 0].mean(), q[:, 2].mean()))(V[(V[:, 1] > .9) & (V[:, 1] < 1.1) & (V[:, 0] < 0) & (np.abs(V[:, 2] - zo) < .1)])):
        ys = np.percentile(V[(np.hypot(V[:, 0] - x, V[:, 2] - z) > .1) & (np.hypot(V[:, 0] - x, V[:, 2] - z) < .13) & (V[:, 1] > .65) & (N_[:, 1] > .8)][:, 1], 60) + .014; H += torno([(.104, -.05), (.104, .008), (.098, .013), (.082, .017), (.07, .032), (.052, .055), (.036, .095)], fe, 26, c=(x, ys, z)); H += une(*[bulon((x + .09 * np.cos(a), ys + .012, z + .09 * np.sin(a)), 'y', 1, .009, fe) for a in np.radians([45, 135, 225, 315])])
    # gancho, garrucha de dos chapas y roldana acanalada
    H += tubo([(xc, yh + .03, zo), (xc, yh - .035, zo)], .011, fe, 10); t = np.linspace(0, 2 * np.pi, 19); H += tubo(np.stack([xc + .024 * np.sin(t), yh - .052 + .024 * np.cos(t), np.full(19, zo)], 1), .008, fe, 8, None, (0, 0, 1), cerrado=True)
    el = [(.043 * np.cos(a) * (1 - .25 * max(np.sin(a), 0)), .105 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 25 if fo.Q['fino'] else 11)[:-1]]
    for sg in (-1, 1): H += losa(el, .006, fe, f=lambda p, sg=sg: p + [xc, y + .012, zo + sg * .024 - .003], c=.0015) + bulon((xc, y, zo + sg * .027), 'z', sg, .011, fe) + bulon((xc, y + .085, zo + sg * .027), 'z', sg, .007, fe)
    H += torno([(.012, -.017), (R + .012, -.017), (R + .014, -.012), (R, -.003), (R, .003), (R + .014, .012), (R + .012, .017), (.012, .017)], madera((150, 110, 74), (92, 62, 40)), 28, 'z', (xc, y, zo))
    # soga: sube del balde, pasa por la roldana y baja tirante a la cornamusa del poste
    xb, k = xc - R - .009, R + .009; a1 = np.radians(24); a = np.linspace(np.pi, a1 - .02, 13 if fo.Q['fino'] else 6); arco = np.stack([xc + k * np.cos(a), y + k * np.sin(a), np.full(len(a), zo)], 1); co = np.array([xp - .045, 1.12, zp + .045]); yb = .985; H += tubo(np.r_[[(xb, yb + .5, zo)], [(xb, y - .1, zo)], arco, [arco[-1] * .5 + co * .5 + [.0, -.012, 0]], [co]], .0105, so, 9, None)
    H += tubo([(xp - .045, 1.045, zp + .042), (xp - .042, 1.075, zp + .046), (xp - .04, 1.12, zp + .036), (xp - .042, 1.165, zp + .046), (xp - .045, 1.195, zp + .042)], [.007, .009, .013, .009, .007], fe, 9) + tubo([(xp - .042, 1.12, zp + .04), (xp, 1.12, zp)], .011, fe, 8)
    for i, w in enumerate((-.026, -.008, .01, .027)): t = np.linspace(0, 2 * np.pi, 15 if fo.Q['fino'] else 7); H += tubo(np.stack([co[0] + .005 + (.022 + .003 * (i % 2)) * np.cos(t), 1.12 + w + .02 * np.sin(t) * (-1) ** i, zp + .036 + (.022 + .002 * i) * np.sin(t)], 1), .009, so, 8, None, (0, 1, 0), cerrado=True)
    ro = []
    for i in range(4 if fo.Q['fino'] else 2): t = np.linspace(0, 2 * np.pi, 27 if fo.Q['fino'] else 13); ro += tubo(np.stack([co[0] + (.055 + .006 * i) * np.sin(t) + .004 * i, .955 - .0 * i + (.135 + .012 * i) * np.cos(t), zp + .066 + .011 * (i % 2) + .008 * np.sin(2 * t + i)], 1), .009, so, 8, None, (0, 0, 1), cerrado=True)
    H += ro
    # balde de chapa con refuerzos, orejas y asa
    h, r0, r1 = .27, .112, .152; e = lambda y: r0 + (r1 - r0) * y / h; H += torno([(0, .006), (r0 - .012, .006), (r0 - .008, 0), (r0, 0), (r0 + .003, .004), (e(.02) + .002, .02), (e(.024), .024), (e(.09), .09), (e(.094) + .005, .095), (e(.106) + .005, .105), (e(.11), .11), (e(.2), .2), (e(h) - .001, h - .014), (r1 + .007, h - .012), (r1 + .011, h - .005), (r1 + .007, h + .001), (r1 - .001, h)], zi, 30, c=(xb, yb, zo)); H += torno([(r1 - .001, h), (r1 - .003, h - .01), (e(.03) - .004, .03), (r0 - .006, .014), (0, .013)], zi, 30, c=(xb, yb, zo))
    t = np.linspace(0, np.pi, 17 if fo.Q['fino'] else 8); H += tubo(np.stack([xb + (r1 + .012) * np.cos(t), yb + h - .03 + .215 * np.sin(t) ** .85, np.full(len(t), zo)], 1), .0062, fe, 8, arriba=(0, 0, 1))
    for sg in (-1, 1): H += losa([(-.02, -.03), (.02, -.03), (.02, .012), (.008, .028), (-.008, .028), (-.02, .012)], .005, fe, f=lambda p, sg=sg: np.stack([xb + sg * (r1 + .001 + p[:, 2]), yb + h - .035 + p[:, 1], zo - sg * p[:, 0]], 1)) + bulon((xb + sg * (r1 + .006), yb + h - .055, zo), 'x', sg, .005, fe, tuerca=False)
    H += torno([(.0, -.03), (.014, -.026), (.021, -.01), (.019, .006), (.022, .016), (.015, .03), (.009, .034)], so, 12, c=(xb, yb + h + .19, zo))
    # agua hundida
    H += disco(.64, AGUA, (0, .1, 0), n=40, dens=.35)
    return m, H, ret
def AGUA(c): P = c['P']; g = ruido(P, .5, 3, 2); r = np.hypot(P[:, 0], P[:, 2]); q = mez((12, 17, 16), (40, 52, 52), paso(g + .12 * np.sin(r * 60) * paso(r, .1, .5), .45, .95) * .8); return q * (1 - .6 * paso(r, .35, .56))[:, None]
AGUA.plano = 1

# ------------------------------------------------------------------ surtidor a manivela: quedan la columna y su basa; cilindro de vidrio graduado, globo, manguera con pico, manivela y cartel son nuevos
def VIDRIO(c):
    P = c['P']; a = np.arctan2(P[:, 2], P[:, 0]); n = paso(P[:, 1] + .004 * np.sin(a * 3), 1.93, 1.935); q = mez((128, 70, 34), (164, 100, 48), paso(P[:, 1], 1.45, 1.93)); q = mez(q, (148, 162, 156), n); q *= (.72 + .4 * np.abs(np.sin(a * 1. + .4)))[:, None]
    for w, d, k in ((1.15, .10, .5), (1.42, .035, .35), (2.45, .06, .28), (-1.3, .1, .4)): q = mez(q, (232, 236, 224), np.exp(-((a - w) / d) ** 2) * k)
    q = mez(q, (222, 186, 120), np.exp(-((P[:, 1] - 1.932) / .004) ** 2) * .7); return q * (.9 + .16 * ruido(P, .1, 3, 1))[:, None] * (1 - .35 * paso(np.abs(P[:, 1] - 1.78), .27, .36))[:, None]
VIDRIO.plano = 1
def escala(w=.13, h=.62, px=900):
    from PIL import Image, ImageDraw, ImageFont
    W, H = int(w * px * 2), int(h * px * 2); im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf', int(.034 * px * 2))
    for i in range(1, 21): y = H * (1 - i / 21); l = W * (.42 if i % 5 == 0 else .2); d.rectangle([W * .06, y - 4, W * .06 + l, y + 4], fill=(240, 236, 214, 235)); i % 5 == 0 and d.text((W * .54, y), str(i), font=F, fill=(240, 236, 214, 235), anchor='lm')
    return im.resize((W // 2, H // 2), Image.LANCZOS)
def cupula(r, alto, mat, n=32, m=8, dens=1.):
    """casquete de frente a +z con desplegado plano (T: alto, ancho)"""
    n = fo.lados(n); m = m if fo.Q['fino'] else 3; k = np.linspace(1, 0, m + 1)[:-1]; t = np.linspace(0, 2 * np.pi, n + 1)[:-1]; x = np.r_[(k[:, None] * np.cos(t)).ravel(), 0] * r; y = np.r_[(k[:, None] * np.sin(t)).ravel(), 0] * r; z = alto * (1 - ((x * x + y * y) / r / r) ** 1.25); F = []
    for i in range(m - 1): a = i * n + np.arange(n); b = i * n + (np.arange(n) + 1) % n; F += [np.c_[a, b, b + n], np.c_[a, b + n, a + n]]
    a = (m - 1) * n + np.arange(n); F.append(np.c_[a, (m - 1) * n + (np.arange(n) + 1) % n, np.full(n, m * n)]); return [Hoja(np.c_[x, y, z], np.c_[y + r, x + r], np.concatenate(F), mat, None, dens)]
def k_surtidor(m):
    m = m.corta([0, -1, 0], -1.215); m = m.deja(m.sueltas() == 0)
    V = m.V; ce = lambda y: [(lambda q: (q[:, 0].min() + q[:, 0].max()) / 2)(V[np.abs(V[:, 1] - y) < .03]), (lambda q: (q[:, 2].min() + q[:, 2].max()) / 2)(V[np.abs(V[:, 1] - y) < .03])]; a, b = np.array(ce(.45)), np.array(ce(1.1)); f = piso(m, 1.36)
    def g(V): t = ((V[:, 1:2] - .45) / .65); V[:, [0, 2]] -= a + (b - a) * t; return asienta(gira(f(V), 'y', 180))
    m = m.deforma(g); H = []
    V = m.V; R = lambda y: np.interp(y, [.4, 1.15], [np.percentile(V[(np.abs(V[:, 1] - q) < .03) & (np.abs(V[:, 0]) < .1) & (V[:, 2] > 0)][:, 2], 90) for q in (.4, 1.15)]); pi = pintada((112, 112, 98), (110, 82, 62), .38, 'metal', .12); ca = pintada((136, 108, 90), (96, 78, 66), .4, 'metal', .12); fe = hierro((64, 60, 54), ox=.4); br = metal((160, 128, 74)); y0 = 1.345
    # plato, vidrio con nafta, guardas y tapa
    H += torno([(.25, 1.185), (.292, 1.192), (.3, 1.2), (.303, 1.225), (.318, 1.24), (.328, 1.262), (.328, 1.28), (.318, 1.292), (.322, 1.302), (.33, 1.316), (.322, 1.332), (.3, 1.34), (.3, y0), (.312, y0 + .004), (.312, y0 + .024), (.3, y0 + .034), (.245, y0 + .042), (.235, y0 + .055), (.215, y0 + .058), (.212, y0 + .092), (.2, y0 + .096), (.186, y0 + .096)], ca, 40); H += torno([(.186, y0 + .09), (.186, 2.12)], VIDRIO, 40, dens=.8, arco=(90, 450))
    H += chapa_curva(.1865, -19, 19, 1.455, 2.075, [0, .001], [.0006, .0006], imagen(escala(), VIDRIO)); H[-1].mat.plano = 1
    for a in np.radians([45, 135, 225, 315]):
        c = np.array([.232 * np.cos(a), 0, .232 * np.sin(a)]); H += tubo([c + [0, y0 + .04, 0], c + [0, 2.13, 0]], .0095, fe, 9, None); 
        for y in (y0 + .046, 2.095): H += torno([(.0095, 0), (.017, .003), (.017, .017), (.0095, .02)], br, 10, c=c + [0, y, 0]) if fo.Q['fino'] else []
    for y in (1.62, 1.88): H += torno([(.224, y - .009), (.241, y - .009), (.241, y + .009), (.224, y + .009), (.224, y - .009)], fe, 36)
    H += torno([(.186, 2.1), (.2, 2.1), (.212, 2.104), (.214, 2.118), (.262, 2.122), (.285, 2.132), (.288, 2.15), (.272, 2.165), (.235, 2.172), (.2, 2.19), (.13, 2.225), (.085, 2.238), (.075, 2.25), (.075, 2.262), (.092, 2.268), (.092, 2.284), (.07, 2.292), (.058, 2.31)], ca, 40)
    # globo blanco con letras en las dos caras
    gl = lambda c: mez((206, 200, 180), (236, 230, 212), ruido(c['P'], .12, 4, 1)) * (.86 + .14 * paso(c['P'][:, 1], 2.33, 2.6))[:, None]; gl.plano = 1; G = letrero('NAFTA', .4, .4, (234, 228, 210), (150, 30, 28), None, .23, .0, fuente='LiberationSans-Bold', ancho=.7); W = np.asarray(G).copy(); yy, xx = np.mgrid[-1:1:W.shape[0] * 1j, -1:1:W.shape[1] * 1j]; q = np.hypot(xx, yy); an = (q > .83) & (q < .89); W[an, :3] = (146, 34, 32); W[..., :3] = W[..., :3] * (1 - .22 * np.clip((q - .8) / .2, 0, 1))[..., None]; from PIL import Image; cg = imagen(Image.fromarray(W)); cg.plano = 1; yc = 2.5
    for g_ in (0, 180): H += mueve(cupula(.2, .045, cg, 40, dens=1.2), (0, 0, 0), 'y', g_, f=lambda p: p + [0, yc, .052])
    H += mueve(torno([(.2, -.053), (.211, -.05), (.213, -.036), (.206, -.03), (.21, 0), (.206, .03), (.213, .036), (.211, .05), (.2, .053)], gl, 44, 'z'), (0, yc, 0))
    # manguera: sale del cuerpo por un codo de bronce, hace la comba y sube al pico colgado
    r = R(1.1); H += mueve(torno([(.05, 0), (.05, .01), (.043, .014), (.03, .016), (.028, .03), (.033, .031), (.033, .045), (.022, .047)], br, 18, 'x'), (r - .008, 1.12, -.07)); ma = lambda c: goma(c) * (.93 + .09 * np.sin(c['T'][:, :1] * 420))
    H += tubo(curva([(r + .03, 1.12, -.07), (r + .085, 1.105, -.07), (r + .125, 1.02, -.065), (r + .15, .8, -.05), (r + .165, .52, -.02), (r + .135, .36, .02), (r + .09, .355, .05), (r + .062, .48, .075), (r + .056, .7, .085), (r + .055, .93, .085)], 7), .0185, ma, 12, None)
    x = r + .055; z = .085; H += torno([(.019, .9), (.025, .905), (.025, .95), (.02, .955), (.02, .965)], br, 14, c=(x, 0, z)); H += tubo(curva([(x, .96, z), (x, 1.03, z), (x + .002, 1.1, z), (x + .012, 1.17, z), (x + .04, 1.235, z), (x + .085, 1.27, z)], 4), np.interp(np.linspace(0, 1, (5 * 4 if fo.Q['fino'] else 5 * 2) + 1), [0, .12, .3, .42, .5, 1], [.021, .024, .026, .02, .0145, .0115]), br, 12)
    H += tubo(curva([(x + .016, 1.0, z), (x + .05, 1.01, z), (x + .058, 1.06, z), (x + .046, 1.12, z), (x + .016, 1.135, z)], 4), .0045, fe, 7) + barra((x + .02, 1.12, z), (x + .036, 1.015, z), .012, .005, fe, arriba=(1, 0, 0)); H += barra((r - .01, 1.075, z), (x + .002, 1.075, z), .02, .012, fe) + tubo(curva([(x, 1.08, z - .03), (x + .03, 1.085, z - .032), (x + .034, 1.085, z), (x + .03, 1.085, z + .032), (x, 1.08, z + .03)], 4), .006, fe, 8)
    # manivela
    y = .98; H += mueve(torno([(.075, 0), (.075, .012), (.066, .018), (.042, .022), (.036, .05), (.024, .054), (.018, .056), (.018, .105)], ca, 22, 'x'), (0, 0, 0), 'y', 180, f=lambda p: p + [r - .01, y, 0]); H += une(*[bulon((-(r + .003), y + .058 * np.cos(a), .058 * np.sin(a)), 'x', -1, .006, fe) for a in np.radians([0, 90, 180, 270])])
    e = r + .1; d = np.array([0, np.cos(np.radians(152)), np.sin(np.radians(152))]); H += barra(np.array([-e, y, 0]) - d * .03, np.array([-e, y, 0]) + d * .24, .034, .014, fe, arriba=(1, 0, 0), fino=.75, n=3) + bulon((-e - .007, y, 0), 'x', -1, .013, fe); p = np.array([-e, y, 0]) + d * .22; H += tubo([p, p + [-.03, 0, 0]], .009, fe, 8, None) + torno([(.0, .135), (.012, .134), (.017, .128), (.02, .1), (.021, .07), (.016, .035), (.0185, .028), (.0185, .02), (.009, .018)][::-1], madera((150, 104, 66), (88, 56, 34)), 14, 'x', p * [-1, 1, 1]); H[-1:] = mueve(H[-1:], f=lambda q: q * [-1, 1, -1] + [0, 0, 2 * p[2]])
    q = V[(V[:, 1] > .7) & (V[:, 1] < .97) & (np.abs(V[:, 0]) < .17) & (V[:, 2] > 0)]; Rc = np.percentile(np.hypot(q[:, 0], q[:, 2]), 99) - .001; H += chapa_curva(Rc, -34.4, 34.4, .739, .931, [0, .0005, .002], [-.05, .004, .004], fe) + chapa_curva(Rc, -34, 34, .74, .93, [0, .002, .007], [.003, .006, .007], imagen(letrero('NAFTA', .35, .19, (226, 214, 180), (34, 44, 74), (34, 44, 74), .5, fuente='LiberationSans-Bold')), dens=1.3)
    for a in (-31.5, 31.5):
        for y in (.755, .915): H += mueve(bulon((0, 0, 0), 'z', 1, .005, br, tuerca=False), np.array([np.sin(np.radians(a)), 0, np.cos(np.radians(a))]) * (Rc + .007) + [0, y, 0], 'y', a)
    return m, H

# ------------------------------------------------------------------ carrete de cable: queda el arrollado; discos, bastidor, manivela y asa nuevos
def aro(p, r, mat, n=24, eje='x', g=.006, m=8):
    """anillo de sección redonda"""
    t = np.linspace(0, 2 * np.pi, fo.lados(n) + 1); z = np.zeros_like(t); a, b = r * np.cos(t), r * np.sin(t); return tubo(np.stack({'x': (z, a, b), 'y': (b, z, a), 'z': (a, b, z)}[eje], 1) + np.asarray(p, float), g, mat, m, None, {'x': (1, 0, 0), 'y': (0, 1, 0), 'z': (0, 0, 1)}[eje], cerrado=True)
def k_carrete(m):
    c = m.cen(); m = m.deja((np.hypot(c[:, 0] + .008, c[:, 1] - .49) < .26) & (c[:, 2] < .26) & (c[:, 2] > -.175)); m = m.corta([0, 0, 1], -.135).corta([0, 0, -1], -.222); Y = .435
    def g(V): V = V - [-.008, .49, .0415]; r = np.hypot(V[:, 0], V[:, 1]); return gira(V, 'y', 90) * [1.14, 1, 1] + [0, Y, 0]
    m = m.deforma(g); m = m.quita(np.hypot(m.cen()[:, 1] - Y, m.cen()[:, 2]) < .13); s = m.sueltas(); m = m.deja(s == 0); V = m.V; r = np.hypot(V[:, 1] - Y, V[:, 2]); a = np.arctan2(V[:, 2], V[:, 1] - Y); b = ((a + np.pi) / (2 * np.pi) * 24).astype(int) % 24; e = np.array([np.percentile(r[b == i], 90) if (b == i).any() else .2 for i in range(24)]); e = (e + np.roll(e, 1) + np.roll(e, -1)) / 3; k = .205 / np.interp((a + np.pi) / (2 * np.pi) * 24 - .5, np.arange(-1, 26), np.r_[e[-1], e, e[0], e[1]][:27]); V[:, 1] = Y + (V[:, 1] - Y) * k; V[:, 2] *= k
    ch = pintada((126, 120, 101), (92, 74, 56), .5, 'metal', .14); fe = hierro((66, 62, 55), ox=.4); br = metal((156, 126, 74)); ma = madera((160, 116, 76), (98, 66, 42)); ne = lambda c: np.array([30., 29, 28]) * (.7 + .7 * ruido(c['P'], .02, 3))[:, None]; H = []; t = np.linspace(0, 2 * np.pi, 49 if fo.Q['fino'] else 21)[:-1]; ci = lambda r, n, x=0, y=0: [(x + r * np.cos(a), y + r * np.sin(a)) for a in np.linspace(0, 2 * np.pi, n + 1)[:-1]]
    hu = [ci(.032, 16 if fo.Q['fino'] else 7, .172 * np.cos(a), .172 * np.sin(a)) for a in np.radians(np.arange(5) * 72 + 18)]
    for sg in (-1, 1):
        f = lambda p, sg=sg: np.stack([sg * (.206 + p[:, 2]), Y + p[:, 1], -sg * p[:, 0]], 1); H += losa([(.292 * np.cos(a), .292 * np.sin(a)) for a in t], .006, ch, hu, f=f); H += aro((sg * .209, Y, 0), .293, ch, 48, g=.0085); H += aro((sg * .213, Y, 0), .232, ch, 40, g=.0035, m=6) if fo.Q['fino'] else []
        H += une(*[aro((sg * .213, Y + .172 * np.sin(a), .172 * np.cos(a)), .0335, ch, 16, g=.003, m=6) for a in np.radians(np.arange(5) * 72 + 18)]) if fo.Q['fino'] else []
        for a in np.radians(np.arange(5) * 72 + 54): H += tubo([(sg * .211, Y + .07 * np.sin(a), .07 * np.cos(a)), (sg * .2115, Y + .222 * np.sin(a), .222 * np.cos(a))], .0055, ch, 8) + bulon((sg * .212, Y + .262 * np.sin(a), .262 * np.cos(a)), 'x', sg, .006, fe)
        H += mueve(torno([(.075, -.004), (.075, .006), (.066, .01), (.04, .014), (.034, .03), (.02, .032)], ch, 24, 'x'), (0, Y, 0), 'y', 0 if sg > 0 else 180, f=lambda p: p + [.21, 0, 0])
        # caballete: dos patas, solera, montante del asa y cojinete
        x = sg * .272
        for z in (-1, 1): H += tubo([(x, Y - .01, z * .012), (x, .03, z * .262)], .0145, ch, 12) + torno([(0, 0), (.03, 0), (.032, .006), (.026, .014), (.021, .034), (.0225, .05), (.012, .06), (0, .062)], fe, 14, c=(x, 0, z * .285))
        H += tubo([(x, .032, -.285), (x, .032, .285)], .0145, ch, 12); H += tubo([(x, .19, -.166), (x, .19, .166)], .009, ch, 10); H += mueve(torno([(.0, -.022), (.037, -.022), (.041, -.017), (.041, .017), (.037, .022), (.016, .022)], fe, 20, 'x'), (0, 0, 0), 'y', 0 if sg > 0 else 180, f=lambda p: p + [.272, Y, 0]); H += bulon((x, Y + .055, 0), 'y', 1, .007, br)
    for z in (-1, 1): H += tubo([(-.272, .032, z * .285), (.272, .032, z * .285)], .0125, ch, 12)
    H += tubo([(-.318, Y, 0), (.36, Y, 0)], .0115, fe, 12)
    H += torno([(.14, -.2), (.14, .2)], ne, 24, 'x', (0, Y, 0), dens=.5) + disco(.199, ne, (.197, Y, 0), 'x', 32, .13, 1, .6) + disco(.199, ne, (-.197, Y, 0), 'x', 32, .13, -1, .6)
    # asa: caño doblado con empuñadura de madera
    q = lambda s: [(s * .272, Y + .03, 0), (s * .272, .6, 0), (s * .272, .74, 0), (s * .262, .782, 0), (s * .232, .80, 0), (s * .15, .803, 0)]; H += tubo(curva(q(-1) + q(1)[::-1], 5), .0105, ch, 12, None); H += torno([(.0105, -.092), (.017, -.09), (.0185, -.08), (.0165, -.06), (.0185, -.02), (.0185, .02), (.0165, .06), (.0185, .08), (.017, .09), (.0105, .092)], ma, 16, 'x', (0, .803, 0))
    # manivela
    d = np.array([0, np.cos(np.radians(128)), np.sin(np.radians(128))]); p = np.array([.345, Y, 0]); H += barra(p - d * .028, p + d * .155, .03, .01, fe, arriba=(1, 0, 0), fino=.72, n=3) + bulon((.351, Y, 0), 'x', 1, .011, fe) + torno([(.0085, .0), (.0155, .003), (.017, .012), (.0145, .024), (.0195, .055), (.0185, .078), (.012, .09), (0, .092)], ma, 14, 'x', p + d * .14 + [.006, 0, 0])
    # punta suelta del cable, por un agujero del disco hasta su grapa
    H += tubo(curva([(.185, Y + .195, .06), (.198, Y + .2, .09), (.214, Y + .19, .13), (.226, Y + .15, .17), (.228, Y + .08, .2), (.222, Y + .02, .235), (.224, Y - .03, .25)], 5), .0055, ne, 8); H += barra((.214, Y + .035, .228), (.228, Y + .035, .228), .03, .02, br)
    return m, H

# ------------------------------------------------------------------ zorra de vía: queda la plataforma de tablas con su bastidor; ruedas con pestaña, caballetes y balancín nuevos
TROCHA = .757   # del eje de la vía al centro de la cabeza del riel e_riel (de ,716 a ,797)
def rueda_hierro(r, fe, ro):
    """rueda de vía de fundición, eje z, pestaña hacia -z, centro de la banda en 0"""
    e = r - .25; p = lambda L: [(a + e, b) for a, b in L]; H = torno(p([(.249, .044), (.245, .05), (.215, .05), (.205, .045), (.203, 0), (.205, -.05), (.21, -.07), (.23, -.083), (.262, -.085), (.277, -.08), (.28, -.07), (.277, -.06), (.262, -.052), (.2515, -.044)]), fe, 44, 'z') + torno(p([(.2515, -.044), (.249, .044)]), ro, 44, 'z')
    H += torno([(.03, -.062), (.056, -.06), (.06, -.05), (.06, -.02), (.066, -.012), (.066, .012), (.06, .02), (.055, .05), (.05, .058), (.024, .06)], fe, 22, 'z'); b = np.linspace(0, 1, 4)[:, None]; S = [(.5, -.16), (.5, .16), (.3, .5), (-.3, .5), (-.5, .16), (-.5, -.16), (-.3, -.5), (.3, -.5)]
    v = [tubo(np.c_[.055 + b * (.152 + e), b * 0, b * 0], [.062, .05, .046, .058], fe, sec=[(x, y * .62) for x, y in S], punta=None, arriba=(0, 1, 0)) for _ in range(2)]
    for i in range(8): H += mueve(v[i % 2], (0, 0, 0), 'z', i * 45)
    return H
def k_zorra(m):
    N = m.normales(); V = m.V; k = (N[:, 1] > .9) & (V[:, 1] > .76) & (V[:, 1] < .9); c = np.array([V[k][np.argmax(V[k] @ [a, 0, b])] for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1))]); c[3] = (-.652, .758, .8); X, Z, Y0 = .81, .955, .74; A = np.r_[c, c - [0, .2, 0]]; B = np.array([[a * X, y, b * Z] for y in (Y0, Y0 - .2 * 1.02) for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1))]); m = m.deforma(lleva(A, B)); m = m.corta([0, 1, 0], .507); m = en_zona(m, lambda c: c[:, 1] < Y0 - .062, lambda q: q.corta([1, 0, 0], -.812).corta([-1, 0, 0], -.812).corta([0, 0, 1], -.955).corta([0, 0, -1], -.955)); m = m.corta([0, -1, 0], -(Y0 + .075)); m = m.deja(m.sueltas() == 0)
    al = lambda V: Y0 - .004 + .006 * (ruido(V[:, [0, 2, 1]] * [1, .15, 0], .06, 3, 2)); zo = lambda V, e=0: (np.abs(V[:, 0] - .03) < .42 + e) & (V[:, 2] > -.5 - e) & (V[:, 2] < -.08 + e); V = m.V; ra = (V[:, 0] > .2) & (V[:, 0] < .76) & (V[:, 2] > -.2) & (V[:, 2] < .26); k = (V[:, 1] > Y0 - .03) & (zo(V) | ra); V[k, 1] = al(V[k]); k = V[:, 1] > Y0 + .006; V[k, 1] = Y0 + .002
    m = m.deforma(lambda V: gira(V, 'y', 90)); H = tapas(m)
    for h in H:
        if h.V[:, 1].min() > Y0 - .03: h.mat = clona(.72)
    re = lambda x0, x1, z0, z1, e: (lambda V: paso(V[:, 0], x0 - e, x0) * (1 - paso(V[:, 0], x1, x1 + e)) * paso(V[:, 2], z0 - e, z0) * (1 - paso(V[:, 2], z1, z1 + e)) * (V[:, 1] > Y0 - .03)); ret = [(lambda V, a=re(-.47, -.11, -.43, .38, .03), b=re(-.24, .3, -.84, -.24, .05): np.maximum(a(V), b(V)), lambda P: np.where((P[:, 2:] > -.3) | (P[:, :1] < -.02), P + [.8, 0, 0], P * [1, 1, -1]))]
    ma = madera((172, 131, 92), (108, 74, 48)); os = madera((140, 98, 64), (84, 56, 37)); fe = hierro((58, 55, 51), ox=.4); ro = hierro((112, 108, 100), (100, 74, 54), .15, .9); br = metal((150, 120, 70))
    # rodados
    R = .25; W = rueda_hierro(R, fe, ro)
    for x in (-.62, .62):
        for s in (-1, 1): H += mueve(W, (x, R, s * TROCHA), 'y', 0 if s > 0 else 180)
        H += tubo([(x, R, -.9), (x, R, .9)], .023, fe, 14, 'plana'); H += torno([(.023, -.012), (.04, -.012), (.04, .012), (.023, .012)], fe, 16, 'z', (x, R, .5)) + torno([(.023, -.012), (.04, -.012), (.04, .012), (.023, .012)], fe, 16, 'z', (x, R, -.5))
        for s in (-1, 1):   # placa de guarda atornillada al larguero, con su caja de grasa
            f = lambda p, s=s, x=x: np.stack([x + s * p[:, 0], p[:, 1], s * (.822 + p[:, 2])], 1); H += losa([(-.17, .69), (-.17, .56), (-.085, .3), (-.075, .165), (.075, .165), (.085, .3), (.17, .56), (.17, .69)], .013, fe, [[(-.052, .2), (.052, .2), (.052, .4), (.03, .47), (-.03, .47), (-.052, .4)]], f=f, c=.002)
            H += barra((x, .185, s * .868), (x, .315, s * .868), .1, .09, fe, c=.012, arriba=(0, 0, 1)) + torno([(.034, 0), (.034, .008), (.028, .014), (0, .016)], fe, 18, 'z', (0, 0, 0)); H[-1:] = mueve(H[-1:], (x, R, 0), 'y', 0 if s > 0 else 180, f=lambda p: p + [0, 0, .912])
            for a in (-.13, .13):
                for y in (.6, .66): H += bulon((x + a, y, s * .835), 'z', s, .012, fe)
            H += barra((x, .176, s * .868), (x, .164, s * .868), .13, .1, fe, arriba=(0, 0, 1))
    for s in (-1, 1): H += tubo([(-.545, .19, s * .829), (.545, .19, s * .829)], .011, fe, 10)
    # caballetes en A
    zc = .17
    for s in (-1, 1):
        z = s * zc
        for d in (-1, 1): H += barra((d * .4, Y0 - .004, z), (d * .035, 1.31, z), .062, .075, ma, n=6, arriba=(d, .6, 0)) + losa([(-.09, -.05), (.09, -.05), (.09, .05), (-.09, .05)], .01, fe, f=lambda p, d=d, z=z: np.stack([d * .4 + p[:, 0], Y0 + .001 + p[:, 2], z - p[:, 1]], 1), c=.002) + bulon((d * .465, Y0 + .011, z + .0), 'y', 1, .011, fe) + bulon((d * .335, Y0 + .011, z + .032), 'y', 1, .009, fe)
        H += barra((-.27, .97, z + s * .036), (.27, .97, z + s * .036), .024, .075, ma, n=4, arriba=(0, 1, 0)) + une(*[bulon((d * .237, .97, z + s * .048), 'z', s, .011, fe) for d in (-1, 1)])
        H += losa([(-.075, 1.2), (.075, 1.2), (.062, 1.33), (.03, 1.385), (-.03, 1.385), (-.062, 1.33)], .01, fe, f=lambda p, s=s, z=z: np.stack([s * p[:, 0], p[:, 1], z + s * (.033 + p[:, 2])], 1), c=.002) + bulon((0, 1.34, z + s * .043), 'z', s, .018, fe) + une(*[bulon((d * .045, 1.225, z + s * .043), 'z', s, .008, fe) for d in (-1, 1)])
    H += tubo([(0, 1.34, -zc - .03), (0, 1.34, zc + .03)], .019, fe, 12)
    # balancín con dos manijas en T
    g = np.radians(9); L = lambda x, y=0, z=0: np.array([x * np.cos(g) - y * np.sin(g), 1.34 + x * np.sin(g) + y * np.cos(g), z]); up = L(0, 1) - L(0)
    for s in (-1, 1):
        H += barra(L(0), L(s * .83), .075, .13, ma, n=6, arriba=up, fino=.62) + losa([(0, -.032), (.2, -.036), (.2, .036), (0, .032)], .006, fe, f=lambda p, s=s: np.array([L(s * (.875 - q[0]), q[1] * 1., s * (.0245 + q[2])) for q in p]), c=.001) + losa([(0, -.032), (.2, -.036), (.2, .036), (0, .032)], .006, fe, f=lambda p, s=s: np.array([L(s * (.675 + q[0]), q[1] * 1., -s * (.0245 + q[2])) for q in p]), c=.001)
        for a in (.71, .78): H += bulon(L(s * a, 0, .031), 'z', 1, .009, fe) + bulon(L(s * a, 0, -.031), 'z', -1, .009, fe)
        p = L(s * .85); H += tubo([p - [0, 0, .56], p + [0, 0, .56]], .0165, fe, 12) + torno([(.0165, -.05), (.027, -.045), (.029, 0), (.027, .045), (.0165, .05)], fe, 16, 'z', p)
        for z in (-1, 1): H += torno([(.0165, -.15), (.022, -.148), (.0245, -.13), (.021, -.05), (.023, .03), (.0215, .11), (.0245, .135), (.02, .149), (.0, .152)], os, 14, 'z', p + [0, 0, z * .42])
    H += losa([(-.1, -.078), (.1, -.078), (.085, .072), (-.085, .072)], .008, fe, f=lambda p: np.array([L(q[0], q[1], .038 + q[2]) for q in p]), c=.0015) + losa([(-.085, -.078), (.085, -.078), (.1, .072), (-.1, .072)], .008, fe, f=lambda p: np.array([L(-q[0], q[1], -.038 - q[2]) for q in p]), c=.0015)
    # biela, cigüeñal del eje trasero y guarda del pasaje en el piso
    a, b = L(-.4, 0, .066), np.array([-.62, .33, .066]); H += tubo([a, b], .0135, fe, 10) + torno([(.02, -.016), (.036, -.016), (.036, .016), (.02, .016)], fe, 18, 'z', a) + torno([(.02, -.016), (.036, -.016), (.036, .016), (.02, .016)], fe, 18, 'z', b) + bulon(a + [0, 0, .016], 'z', 1, .013, fe) + bulon(b + [0, 0, .016], 'z', 1, .013, fe) + tubo([a * [1, 1, 0], a], .013, fe, 10) + tubo([b - [0, 0, .06], b], .015, fe, 10) + losa([(.115 * np.cos(t), .115 * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 25 if fo.Q['fino'] else 11)[:-1]], .028, fe, f=lambda p: p + [-.62, R + .02, .005], c=.004)
    xp = a[0] + (b[0] - a[0]) * (a[1] - Y0) / (a[1] - b[1]); H += losa([(-.1, -.055), (.1, -.055), (.1, .055), (-.1, .055)], .012, fe, f=lambda p: np.stack([xp + p[:, 0], Y0 + .002 + p[:, 2], .066 - p[:, 1]], 1), c=.002) + losa([(-.055, -.024), (.055, -.024), (.055, .024), (-.055, .024)], .001, NEGRO, f=lambda p: np.stack([xp + p[:, 0], Y0 + .0142 + p[:, 2], .066 - p[:, 1]], 1), fondo=False)
    return m, H, ret

# ------------------------------------------------------------------ ruedas de carruaje: camas, llanta de hierro, rayos y maza torneada. Eje x, cara de afuera hacia +x
def girada(mat, n=0):
    """la veta corre a lo ancho de la hoja (aros); n: juntas entre camas"""
    def m(c):
        d = dict(c, T=c['T'][:, ::-1], L=c['L'][::-1]); q = mat(d)
        if n: u = c['T'][:, 1] / c['L'][1] * n; f = np.abs(u - np.round(u)) * c['L'][1] / n; q = q * (1 - .7 * np.exp(-(f / .003) ** 2))[:, None] * (.9 + .2 * ((np.floor(u) * .618) % 1))[:, None]
        return q
    return m
def rueda_madera(R, a, alto, n, ma, fe, ll, maza=(.075, .13, .12), rayo=.021, camas=7):
    """R radio total, a medio ancho, alto de la cama, n rayos; maza: radio, largo hacia adentro y hacia afuera"""
    e = .013; ro = R - e; ri = ro - alto; c = .009 if fo.Q['fino'] else .003; H = torno([(ri, -a + c), (ri + c, -a), (ro, -a), (ro, a), (ri + c, a), (ri, a - c), (ri, 0), (ri, -a + c)], girada(ma, camas), 56, 'x') + torno([(ro - .002, -a - .002), (R - .002, -a - .002), (R, -a + .003), (R, a - .003), (R - .002, a + .002), (ro - .002, a + .002)], girada(ll), 56, 'x')
    r, i, o = maza; H += torno([(r * .62, -i), (r * .74, -i + .004), (r * .78, -i * .55), (r * .98, -.034), (r * 1.04, -.02), (r * 1.04, .02), (r * .98, .034), (r * .8, o * .5), (r * .68, o * .92), (r * .62, o)], girada(ma), 24, 'x')
    for x, k in ((-i * .86, .79), (-.032, 1.05), (.032, 1.05), (o * .86, .74)): H += torno([(r * k * .92, x - .009), (r * k + .004, x - .008), (r * k + .004, x + .008), (r * k * .92, x + .009)], fe, 24, 'x')
    H += torno([(r * .6, o - .002), (r * .6, o + .012), (r * .5, o + .02), (r * .34, o + .022), (r * .34, o + .036), (r * .26, o + .043), (0, o + .045)], fe, 18, 'x') + disco(r * .62, fe, (-i, 0, 0), 'x', 24, 0, -1)
    s = [(np.cos(t), .78 * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 13 if fo.Q['fino'] else 5)[:-1]]; u = np.linspace(0, 1, 7 if fo.Q['fino'] else 2); k = np.interp(u, [0, .12, .3, .75, 1], [1.12, 1.2, 1.02, .82, 1.0]) * rayo
    v = [tubo(np.c_[u * 0, r * .9 + u * (ri + .004 - r * .9), u * 0], k, ma, sec=s, punta=None, arriba=(1, 0, 0)) for _ in range(3 if fo.Q['fino'] else 2)]
    for j in range(n): H += mueve(v[j % len(v)], (0, 0, 0), 'x', (j + .5) * 360 / n)
    if fo.Q['fino']: H += une(*[mueve(bulon((0, 0, 0), 'x', 1, .006, fe, tuerca=False), (a, (ro - alto * .5) * np.cos(t), (ro - alto * .5) * np.sin(t)), 'x', 0) for t in (np.arange(camas) + .5) * 2 * np.pi / camas for _ in (0,)])
    return H
def par(W, x, y, z): return mueve(W, (x, y, z)) + mueve(W, (-x, y, z), 'y', 180)

# ------------------------------------------------------------------ armón: queda el cofre con su lona y correas, enderezado; ruedas, eje, timón, volea y puntal nuevos
def k_armon(m):
    m = m.deforma(lambda V: gira(V, 'y', 82.5)); c = m.cen(); m = m.quita(np.abs(c[:, 0] + .03) > .395)
    A = [(-.33, 1.32, -.19), (.27, 1.32, -.19), (-.33, 1.18, 1.28), (.26, 1.18, 1.28), (-.27, .715, -.2), (.215, .715, -.2), (-.27, .595, 1.19), (.215, .595, 1.19)]; X, x_, Z, z_, Y, y_ = .3, .255, .735, .71, 1.335, .755; B = [(-X, Y, -Z), (X, Y, -Z), (-X, Y, Z), (X, Y, Z), (-x_, y_, -z_), (x_, y_, -z_), (-x_, y_, z_), (x_, y_, z_)]
    a0 = -.76; m = m.deforma(lleva(A, B)); m = m.corta([0, 1, 0], y_ + .012); m = en_zona(m, lambda c: (c[:, 2] < -.6) & (c[:, 1] < .97) & (np.abs(c[:, 0]) < .27), lambda q: q.corta([0, 0, 1], -.733)); m = en_zona(m, lambda c: (c[:, 0] > .32) & (c[:, 2] < -.55) & (c[:, 1] > 1.) & (c[:, 1] < 1.22), lambda q: q.corta([-1, 0, 0], -.335)); m = m.deja(m.sueltas() == 0); m = m.deforma(lambda V: gira(V, 'y', 180) + [0, 0, a0]); H = tapas(m)
    ma = madera((174, 130, 92), (106, 76, 54)); ve = pintada((66, 70, 56), (122, 96, 68), .46); fe = hierro((56, 53, 49), ox=.38); ll = hierro((78, 74, 68), (104, 72, 50), .4, .6); R = .625
    H += par(rueda_madera(R, .034, .078, 14, ma, fe, ll, (.078, .125, .12), .0215), .6, R, a0)
    # eje, telera, largueros y travesaños
    H += tubo([(-.7, R, a0), (.7, R, a0)], .026, fe, 14, 'plana') + barra((-.455, R + .012, a0), (.455, R + .012, a0), .1, .115, ve, c=.012, n=4)
    for s in (-1, 1):
        H += barra((s * .19, .727, a0 - .8), (s * .19, .727, a0 + .86), .062, .068, ve, n=6)
        for z in (-.035, .035): H += tubo(curva([(s * .33, R - .062, a0 + z), (s * .33, R + .03, a0 + z)], 2), .008, fe, 8) + bulon((s * .33, R - .046, a0 + z), 'y', -1, .011, fe)
        H += barra((s * .33, R + .073, a0 - .06), (s * .33, R + .073, a0 + .06), .05, .012, fe) + barra((s * .425, R + .013, a0 - .0), (s * .447, R + .013, a0), .112, .127, fe, arriba=(0, 1, 0))
        H += tubo([(s * .19, .7, a0 + .72), (s * .36, R + .02, a0 + .05)], .011, fe, 8)
    for z in (-.74, -.32, .4, .8): H += barra((-.27, .733, a0 + z), (.27, .733, a0 + z), .06, .046, ve, n=2)
    H += barra((-.262, .79, a0 + .742), (.262, .79, a0 + .742), .03, .075, ve, n=4, c=.006) + une(*[bulon((x, .79, a0 + .757), 'z', 1, .009, fe) for x in (-.2, .2)])
    # timón: viga centrada, con guarniciones, argolla y volea
    z0, z1 = a0 - .1, a0 + 2.3; y = .672; H += barra((0, y, z0), (0, y + .015, z1), .078, .09, ma, n=10, c=.016, fino=.72)
    for z, k in ((a0 + .42, 1.), (a0 + .82, .96), (a0 + 1.42, .9), (a0 + 2.0, .8)): H += barra((0, y + (z - z0) * .006, z - .02), (0, y + (z - z0) * .006, z + .02), .088 * k, .1 * k, fe, c=.015) + bulon((0, y + (z - z0) * .006 + .05 * k, z), 'y', 1, .01, fe)
    H += barra((0, y + .0146, z1 - .16), (0, y + .015, z1 + .012), .07, .078, fe, c=.014, fino=.86) + aro((0, y + .012, z1 + .055), .047, fe, 26, 'y', .0115, 10) + torno([(.0, -.02), (.02, -.018), (.022, .0), (.016, .02)], fe, 12, 'z', (0, y + .013, z1 + .008))
    zv = a0 + 1.06; H += barra((-.52, y + .078, zv), (.52, y + .078, zv), .055, .062, ma, n=8, c=.012) + bulon((0, y + .112, zv), 'y', 1, .017, fe) + barra((0, y + .046, zv - .035), (0, y + .046, zv + .035), .07, .01, fe)
    for s in (-1, 1): H += barra((s * .47, y + .078, zv), (s * .528, y + .078, zv), .062, .069, fe, c=.012) + tubo(curva([(s * .5, y + .078, zv + .03), (s * .5, y + .078, zv + .07), (s * .5, y + .055, zv + .1), (s * .5, y + .03, zv + .088), (s * .5, y + .028, zv + .066)], 4), .0075, fe, 8) + tubo([(s * .43, y + .07, zv - .015), (s * .19, .715, a0 + .82)], .0095, fe, 8)
    # puntal: pata a plomo con bisagra, zapata y tornapunta
    zp = a0 + 1.5; yp = y + .008; H += barra((0, yp - .04, zp), (0, .02, zp), .052, .046, ma, n=4, arriba=(0, 0, 1), c=.008, fino=.86) + barra((0, .1, zp), (0, .012, zp), .054, .05, fe, arriba=(0, 0, 1), c=.008) + barra((0, .0, zp), (0, .013, zp), .13, .11, fe, arriba=(0, 0, 1))
    for s in (-1, 1): H += losa([(-.03, -.115), (.03, -.115), (.03, .045), (-.03, .045)], .007, fe, f=lambda p, s=s: np.stack([s * (.036 + p[:, 2]), yp + p[:, 1], zp - s * p[:, 0]], 1), c=.0015) + bulon((s * .043, yp - .085, zp), 'x', s, .01, fe) + bulon((s * .043, yp + .012, zp), 'x', s, .01, fe)
    H += tubo([(0, .24, zp - .02), (0, y - .035, zp - .42)], .0095, fe, 8) + barra((0, y - .044, zp - .46), (0, y - .044, zp - .38), .05, .012, fe)
    return m, H

# ------------------------------------------------------------------ moto: quedan cuadro, tanque, motor, asiento, guardabarros y cola; ruedas con rayos de alambre, horquilla, guardabarros delantero, faro, manubrio y pata lateral nuevos
def VIDRIO_FARO(c):
    x, y = (c['T'] / c['L'] * 2 - 1).T[::-1]; r = np.hypot(x, y); q = mez((214, 214, 202), (150, 152, 144), paso(r, .15, 1)); q = q * (.93 + .1 * np.sin(x * 46))[:, None]; q = mez(q, (250, 244, 214), np.exp(-(np.hypot(x, y + .05) / .2) ** 2) * .9); q = mez(q, (92, 96, 94), paso(-y, .3, 1.1) * .5); return mez(q, (245, 247, 240), np.exp(-(((x + .4) / .16) ** 2 + ((y - .45) / .1) ** 2)) * .8)
VIDRIO_FARO.plano = 1
def TACOS(c):
    a = c['T'][:, 0] - c['L'][0] / 2; b = c['T'][:, 1] / c['L'][1] * 78; k = np.floor((a + .0105) / .021); u = (b + (k % 2) * .5) % 1; h = np.minimum(np.abs(((a + .0105) / .021) % 1 - .5), .5); s = (np.abs(a) < .052) * np.maximum(paso(h, .37, .46), paso(np.abs(u - .5), .33, .42)); q = goma(c); q = q * (1 - .62 * s)[:, None] + 13 * (((np.abs(a) < .052) & (s < .2)))[:, None]; f = np.exp(-((np.abs(a) - .066) / .0022) ** 2) + np.exp(-((np.abs(a) - .088) / .0022) ** 2); return q * (1 - .3 * f)[:, None]
def rueda_moto(R, ol, fe, ac, go, sg=1):
    """cubierta con tacos, llanta, 36 rayos cruzados y campana de freno; eje x"""
    fi = fo.Q['fino']; a = np.radians(np.linspace(-128, 128, 27 if fi else 9)); g = .046; n = 64 if fi else 20; t = np.linspace(0, 2 * np.pi, n + 1); r = R - g + g * np.cos(a); x = g * np.sin(a); rr = np.repeat(r[:, None], n + 1, 1); xx = np.repeat(x[:, None], n + 1, 1)
    H = [reja(np.stack([xx, rr * np.sin(t), rr * np.cos(t)], -1), TACOS)]; rb = R - .0755; H += torno([(rb - .004, -.029), (rb + .004, -.034), (rb + .012, -.033), (rb + .012, -.028), (rb - .004, -.024), (rb - .012, -.012), (rb - .012, .012), (rb - .004, .024), (rb + .012, .028), (rb + .012, .033), (rb + .004, .034), (rb - .004, .029), (rb - .017, .013), (rb - .017, -.013), (rb - .004, -.029)], ol, 48, 'x')
    H += torno([(.0, -.062), (.013, -.061), (.013, -.045), (.03, -.043), (.046, -.036), (.046, -.03), (.026, -.026), (.024, .0), (.03, .014), (.066, .016), (.07, .02), (.07, .036), (.066, .041), (.03, .044), (.016, .05), (.013, .064), (0, .065)], ac, 30, 'x')
    N = 36 if fi else 14; w = .0022 if fi else .0042; v = {}
    for j in range(N):
        s = 1 if j % 2 else -1; k = 1 if (j // 2) % 2 else -1; q = (s, k)
        if q not in v: b = np.radians(k * 24); v[q] = tubo([(s * .033, .043 * np.cos(b), .043 * np.sin(b)), (s * .006, (rb - .014), 0)], w, ac, 5, None, (1, 0, 0), dens=.8)
        H += mueve(v[q], (0, 0, 0), 'x', j * 360 / N)
    return H
def k_moto(m):
    m = m.deforma(lambda V: gira(V, 'y', 104)); R = .32
    def g(V): V[:, 0] += .022 - .065 * (V[:, 1] - .05); V[:, 1] += (R - .305) + np.clip(.015 * (.5 - V[:, 2] / 1.36), 0, .02); return V
    m = m.deforma(g); C1, C0 = np.array([R, .7]), np.array([R, -.63]); q = np.array([1., .27]) / np.hypot(1, .27)   # (y, z) de los ejes
    m = m.corta([0, -q[1], -q[0]], -(q[1] * .9 + q[0] * .46)); m = en_zona(m, lambda c: (c[:, 1] > .685) & (c[:, 2] > .3), lambda q: q.corta([0, 0, -1], -.418)); c = m.cen(); t = m.V[m.F]; no = nor(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])); an = np.degrees(np.arctan2(-(c[:, 2] - C0[1]), c[:, 1] - C0[0])); r1 = np.hypot(c[:, 1] - C1[0], c[:, 2] - C1[1]); r0 = np.hypot(c[:, 1] - C0[0], c[:, 2] - C0[1]); m = m.quita((r1 < .355) | ((r1 < .4) & (c[:, 1] < .3)) | ((r0 < .325) & (np.abs(c[:, 0]) < np.where((r0 > .1) & (r0 < .25), .064, .056)) & ~((r0 > .24) & (an > 15) & (an < 104) & (((no[:, 1] * (c[:, 1] - C0[0]) + no[:, 2] * (c[:, 2] - C0[1])) / r0) > .25))) | ((np.abs(c[:, 0]) > .1) & (c[:, 1] > .86))); s = m.sueltas(); n = np.bincount(s); m = m.deja(n[s] > 400)
    ol = pintada((98, 93, 71), (84, 76, 60), .34, 'metal', .12); os = pintada((80, 76, 58), (78, 70, 56), .34, 'metal', .12); H = [h for h in tapas(m, pintada((62, 58, 42), (60, 54, 42), .2, 'metal')) if h.V[:, 2].min() > .2 or np.linalg.norm(np.ptp(h.V, 0)) < .2]; fe = hierro((60, 57, 52), ox=.3); ac = metal((116, 112, 102), (62, 58, 50)); go = goma; cu = pintada((58, 46, 38), (92, 72, 56), .3, 'metal')
    W = rueda_moto(R, os, fe, ac, go); H += mueve(W, (0, *C1)) + mueve(W, (0, *C0))
    # horquilla: barrales, puentes, pipa de dirección y eje
    top, ax = np.array([.0, .935, .475]), np.array([.0, *C1]); d = nor(ax - top); f = lambda t, x=0., b=0.: top + d * t + [x, b * .36, b * .93]; Lh = np.linalg.norm(ax - top)
    for s in (-1, 1):
        x = s * .066; H += tubo([f(-.01, x), f(.33, x)], .0165, ac, 14, 'plana') + tubo([f(.3, x), f(.32, x), f(Lh - .03, x), f(Lh + .02, x)], [.0205, .023, .022, .019], ol, 14) + torno([(.0165, .0), (.026, .002), (.027, .03), (.0205, .034)], fe, 16, c=(0, 0, 0))
        e = np.degrees(np.arctan2(d[2], -d[1])); H[-1:] = mueve(H[-1:], f(.315, x), 'x', -e, f=lambda p: p - [0, .0, 0]); H += torno([(.016, 0), (.021, .002), (.022, .012), (0, .016)], ac, 14, c=(0, 0, 0)); H[-1:] = mueve(H[-1:], f(-.008, x), 'x', -e)
        H += torno([(.008, -.012), (.022, -.012), (.022, .012), (.008, .014)] if s > 0 else [(.008, -.014), (.022, -.012), (.022, .012), (.008, .012)], fe, 14, 'x', ax + [x, 0, 0]) + bulon(ax + [x + s * .012, 0, 0], 'x', s, .011, ac)
    for t, h in ((.035, .03), (.21, .036)): H += barra(f(t, -.088, -.004), f(t, .088, -.004), .075, h, ol, arriba=tuple(-d), c=.009)
    H += tubo([f(.0, 0, -.034), f(.25, 0, -.034)], [.034, .034], ol, 18, 'plana') + torno([(0, 0), (.02, 0), (.02, .008), (.012, .016), (0, .018)][::1], ac, 12); H[-1:] = mueve(H[-1:], f(-.004, 0, -.034), 'x', -e)
    H += tubo([ax - [.075, 0, 0], ax + [.075, 0, 0]], .009, ac, 10)
    # guardabarros delantero con tirantes
    a = np.radians(np.linspace(38, -104, 27 if fo.Q['fino'] else 9)); p = np.stack([0 * a, C1[0] + (R + .021) * np.cos(a), C1[1] + (R + .021) * np.sin(a)], 1); k = np.radians(np.linspace(-72, 72, 9 if fo.Q['fino'] else 5)); ex = [(.04 * np.cos(b) - .012, .062 * np.sin(b)) for b in k]; sec = ex + [(.0355 * np.cos(b) - .012, .0585 * np.sin(b)) for b in k[::-1]]; H += tubo(p, 1, ol, punta=None, arriba=tuple(nor(p[0] - ax)), sec=fo._antihorario(sec))
    for s in (-1, 1):
        for b in (30, -58, -100): b = np.radians(b); H += tubo([ax + [s * .055, 0, 0], ax + [s * .058, (R + .01) * np.cos(b), (R + .01) * np.sin(b)]], .0048, fe, 7)
    # faro: casco, aro y vidrio
    ce = np.array([0, .855, .56]); tol = fo.Q['tol']; fo.Q['tol'] = min(tol, .8); F = torno([(0, -.075), (.022, -.073), (.05, -.06), (.072, -.036), (.083, -.006), (.086, .022)], ol, 34, 'z') + torno([(.086, .02), (.0915, .023), (.0935, .031), (.0915, .039), (.086, .043), (.0815, .041), (.0815, .037)], ac, 34, 'z') + mueve(cupula(.083, .012, VIDRIO_FARO, 34, dens=1.3), (0, 0, .036)); H += mueve(F, ce, 'x', 4); fo.Q['tol'] = tol
    for s in (-1, 1): H += barra(ce + [s * .083, 0, .0], (s * .078, .848, .513), .012, .034, ol, c=.003, arriba=(0, 1, 0)) + bulon(ce + [s * .089, 0, .0], 'x', s, .008, ac)
    H += torno([(.0, .02), (.024, .018), (.027, .012), (.027, 0), (.024, -.012)][::-1], ac, 18, c=ce + [0, .083, -.022])
    # manubrio parejo con puños, manijas y cables
    for s in (-1, 1): H += barra(f(-.012, s * .034, -.01), f(-.05, s * .034, -.012), .024, .03, fe, arriba=(0, .3, 1), c=.005)
    y0, z0 = f(-.05)[1], f(-.05, 0, -.012)[2]; P = [(.0, y0, z0), (.05, y0, z0), (.1, y0 + .012, z0), (.155, y0 + .045, z0 - .03), (.215, y0 + .052, z0 - .075), (.3, y0 + .042, z0 - .135), (.355, y0 + .036, z0 - .17)]; P = np.array(P); Q_ = np.r_[P[::-1] * [-1, 1, 1], P[1:]]; H += tubo(curva(Q_, 5), .0112, ac, 12, 'plana')
    pu = tubo(np.array([P[5] - (P[6] - P[5]) * .75, P[5] - (P[6] - P[5]) * .68, P[6] - (P[6] - P[5]) * .1, P[6] + (P[6] - P[5]) * .04, P[6] + (P[6] - P[5]) * .1]), [.019, .0158, .0158, .019, .0185], lambda c: goma(c) * (.9 + .12 * np.sin(c['T'][:, :1] * 700)), 14); ma = curva([(.205, y0 + .046, z0 - .04), (.225, y0 + .05, z0 - .03), (.29, y0 + .036, z0 - .068), (.34, y0 + .026, z0 - .1), (.352, y0 + .026, z0 - .112)], 4); lv = tubo(ma, np.interp(np.linspace(0, 1, len(ma)), [0, .15, .9, 1], [.0075, .006, .005, .0072]), ac, 8, arriba=(0, 0, 1)); ab = barra((.2, y0 + .053, z0 - .066), (.218, y0 + .052, z0 - .078), .032, .034, fe, c=.006); fr = tubo(curva([(.2, y0 + .046, z0 - .035), (.13, y0 + .06, z0 + .045), (.07, y0 - .03, z0 + .06), (.05, y0 - .14, z0 + .045)], 6), .0034, fe, 6)
    for L in (pu, lv, ab, fr): H += L + espejo(L)
    # inclinada sobre la pata lateral izquierda
    A = 7.; m = m.deforma(lambda V: gira(V, 'z', -A)); H = mueve(H, (0, 0, 0), 'z', -A); pv = gira(np.array([[.078, .2, -.13]]), 'z', -A)[0]; pie = np.array([pv[0] + .115, .012, pv[2] + .05]); H += barra(pv + [-.02, 0, 0], pv + [.018, 0, 0], .05, .05, fe, c=.008) + bulon(pv + [.018, 0, 0], 'x', 1, .011, ac) + tubo(curva([pv + [.004, 0, 0], pv * [1, .55, 1] + [.045, 0, .018], pie], 4), .0105, fe, 10) + barra(pie + [-.03, -.007, 0], pie + [.035, -.007, .006], .052, .011, fe, c=.002) + tubo(curva([pv + [.012, .01, -.02], pv * [1, .75, 1] + [.03, 0, -.0], pv * [1, .5, 1] + [.052, 0, .02]], 3), .0055, ac, 7)
    d = (m.V[:, 2].min() + 1.035) / 2; m = m.deforma(lambda V: V - [.0, 0, d]); H = mueve(H, (0, 0, -d)); return m, H

# ------------------------------------------------------------------ sulky: queda la caja con su respaldo y capota plegada (la mitad sana, espejada); ruedas, eje, elásticos, varas, asiento, estribos y muchachos nuevos
CUERO = lambda c: pintada((74, 50, 38), (128, 96, 70), .4, 'metal', .16)(c)
def cojin(a, b, s):
    """almohadón de cuero abultado, con capitoné"""
    a, b = np.asarray(a, float), np.asarray(b, float); n, k = (29, 19) if fo.Q['fino'] else (8, 5); u, v = np.meshgrid(np.linspace(0, 1, k), np.linspace(0, 1, n), indexing='ij'); e = np.minimum(np.minimum(u, 1 - u) * 5, 1) * np.minimum(np.minimum(v, 1 - v) * 8, 1); h = np.sqrt(np.clip(1 - (1 - e) ** 2, 0, 1)); w = h - .16 * np.exp(-((np.abs(((v * 4) % 1) - .5) * 9) ** 2 + ((np.abs(((u * 2) % 1) - .5)) * 6) ** 2)) * (e > .5); P = np.stack([a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * w, b[2] + (a[2] - b[2]) * u], -1); return [reja(P, CUERO, True)]
def k_sulky(m):
    m = m.deforma(lambda V: gira(V, 'y', 187)); cx = -.09; m = m.corta([-1, 0, 0], -cx).corta([1, 0, 0], -.572).corta([0, 0, -1], .085); q = np.array([0, 1, -.3]); m = m.corta(q, (.605 + .3 * .75) / np.linalg.norm(q)); m = en_zona(m, lambda c: (c[:, 2] > -.5) & (c[:, 1] < 1.03) & (c[:, 0] < -.4), lambda k: k.corta([1, 0, 0], -.508)); s = m.sueltas(); n = np.bincount(s); m = m.deja(s == 0)
    def g(V): V[:, 1] += .07 * np.clip((cx - V[:, 0]) / .48, 0, 1) * np.clip((V[:, 1] - .7) / .6, 0, 1) + .12; V[:, 0] -= cx; V[np.abs(V[:, 0]) < 2e-4, 0] = 0; V[:, 2] += .62 - .9; return V
    m = m.deforma(g); a0 = -.9; R = .62; c = m.cen(); x = np.abs(c[:, 0]); m = m.quita(((x > .3) & (c[:, 2] > -.62) & (c[:, 1] < .935)) | ((x > .445) & (c[:, 2] > -1.215) & (c[:, 1] > 1.36))); m = m.deja(m.sueltas() == np.bincount(m.sueltas()).argmax()); Hc = [h for h in tapas(m, clona(-.02)) if np.abs(h.V[:, 0]).max() > .02]; m = junta(m, Malla(m.V * [-1, 1, 1], m.U, m.F[:, ::-1])); H = Hc + espejo(Hc)
    ma = madera((176, 160, 128), (112, 97, 72)); os = madera((132, 104, 74), (80, 60, 42)); fe = hierro((58, 55, 50), ox=.38); ll = hierro((86, 82, 74), (104, 74, 52), .35, .6); ne = pintada((58, 58, 50), (118, 98, 72), .45)
    H += par(rueda_madera(R, .023, .056, 12, ma, fe, ll, (.062, .11, .105), .0165, 6), .64, R, a0)
    # varas: dos listones curvos, parejos y paralelos, de abajo de la caja a la punta
    z = np.array([-.52, -.2, .15, .5, .85, 1.3, 1.8, 2.2, 2.5]); y = np.array([.655, .675, .725, .825, .925, .985, .985, .965, .945]); P = curva(np.stack([0 * z + .4, y, z + a0], 1), 4); k = np.interp(P[:, 2] - a0, [-.52, .5, 1.6, 2.5], [1, 1.05, .9, .62]); se = [(b * .031 * 1.18, a * .031) for a, b in ((.9, -.55), (.9, .55), (.55, .95), (-.55, .95), (-.9, .55), (-.9, -.55), (-.55, -.95), (.55, -.95))]; va = tubo(P, k, ma, punta='plana', sec=fo._antihorario(se)); yv = lambda t: np.interp(t, P[:, 2] - a0, P[:, 1]); H += va + espejo(va)
    L = []; pt = lambda t, dx=0., dy=0.: np.array([.4 + dx, yv(t) + dy, a0 + t])
    L += tubo([pt(2.42), pt(2.52)], [.0265, .0235], fe, 12) + aro(pt(1.95, 0, .034), .02, fe, 16, 'z', .0055, 8) + aro(pt(1.55, 0, -.04), .02, fe, 16, 'z', .0055, 8)
    # muchacho: pata de apoyo con bisagra y regatón
    t = 1.25; L += barra(pt(t, 0, -.02), (.4, .03, a0 + t + .03), .044, .038, ma, n=4, arriba=(0, 0, 1), fino=.82, c=.007) + barra((.4, .1, a0 + t + .028), (.4, .0, a0 + t + .03), .043, .038, fe, arriba=(0, 0, 1), c=.006)
    for s in (-1, 1): L += losa([(-.024, -.1), (.024, -.1), (.024, .03), (-.024, .03)], .006, fe, f=lambda p, s=s: np.stack([.4 + s * (.031 + p[:, 2]), yv(t) + p[:, 1], a0 + t - s * p[:, 0]], 1), c=.001) + bulon(pt(t, s * .037, -.07), 'x', s, .008, fe) + bulon(pt(t, s * .037, .006), 'x', s, .008, fe)
    # elástico de cuatro hojas, abrazaderas y gemelos
    for i, l in enumerate((.4, .31, .22, .13)): u = np.linspace(-1, 1, 11 if fo.Q['fino'] else 4); L += tubo(np.stack([0 * u + .4, R + .036 - i * .0 + .0085 * (3 - i) + (.03 + .07 * (l / .4) ** 2 * 0) * 0 + .085 * (u * l / .4) ** 2, a0 + u * l], 1), 1, fe, punta='plana', sec=[(-.004, -.024), (.004, -.024), (.004, .024), (-.004, .024)])
    for d in (-.4, .4): L += tubo([(.4, R + .145, a0 + d), (.4, yv(d) - .02 if d > 0 else yv(d) + .02, a0 + d)], .0095, fe, 8) + tubo([(.366, R + .145, a0 + d), (.434, R + .145, a0 + d)], .012, fe, 10, 'plana')
    for d in (-.03, .03): L += tubo(curva([(.37, R - .045, a0 + d), (.37, R + .05, a0 + d), (.4, R + .078, a0 + d), (.43, R + .05, a0 + d), (.43, R - .045, a0 + d)], 3), .0065, fe, 7)
    L += barra((.4, R - .036, a0 - .05), (.4, R - .036, a0 + .05), .09, .01, fe)
    # compás de la capota
    L += tubo([(.468, 1.425, a0 - .45), (.474, 1.335, a0 - .16), (.478, 1.235, a0 + .16)], .0125, fe, 10) + bulon((.488, 1.235, a0 + .16), 'x', 1, .012, fe)
    # estribo
    e = .6; L += tubo(curva([pt(e - .05, .02, -.02), pt(e - .05, .075, -.1), (.485, .5, a0 + e - .05), (.49, .44, a0 + e - .05), (.49, .43, a0 + e), (.49, .44, a0 + e + .05), (.485, .5, a0 + e + .05), pt(e + .05, .075, -.1), pt(e + .05, .02, -.02)], 4), .0085, fe, 9) + losa([(-.06, -.075), (.06, -.075), (.06, .075), (-.06, .075)], .01, fe, f=lambda p: np.stack([.5 + p[:, 0], .438 + p[:, 2], a0 + e - p[:, 1]], 1), c=.002)
    H += L + espejo(L)
    # eje, travesaños, piso de tablas, volea y asiento
    H += tubo([(-.74, R, a0), (.74, R, a0)], .02, fe, 12, 'plana') + barra((-.52, R, a0), (.52, R, a0), .058, .064, ne, n=4, c=.009)
    for t, w in ((-.46, .055), (.02, .05), (.46, .055), (1.0, .05)): H += barra((-.4, yv(t) + .0, a0 + t), (.4, yv(t) + .0, a0 + t), w, .042, ma, n=4)
    for i in range(4): t = .53 + i * .077; H += barra((-.375, yv(t) + .044, a0 + t), (.375, yv(t) + .044, a0 + t), .071, .018, propio(os), n=3, arriba=(0, 1, -.27))
    H += barra((-.33, yv(1.0) + .048, a0 + 1.04), (.33, yv(1.0) + .048, a0 + 1.04), .046, .05, ma, n=5, c=.012) + bulon((0, yv(1.0) + .075, a0 + 1.04), 'y', 1, .012, fe)
    for s in (-1, 1): H += aro((s * .3, yv(1.0) + .048, a0 + 1.085), .02, fe, 14, 'y', .0055, 7)
    # cajón de tablas pintadas que cierra la caja por abajo: costados, frente y piso
    ve = pintada((80, 78, 62), (118, 102, 78), .42); ct = [(-1.225, .725), (-.95, .705), (-.68, .745), (-.48, .815), (-.452, 1.06), (-.7, 1.085), (-1.16, 1.085)]; La = losa(ct, .013, ve, f=lambda p: np.stack([.483 + p[:, 2], p[:, 1], p[:, 0]], 1), c=.002, dens=.8)
    for a, b in (((-1.17, 1.085), (-.445, 1.066)), ((-1.225, .735), (-.95, .715)), ((-.95, .715), (-.68, .755)), ((-.68, .755), (-.475, .825))): La += barra((.499, a[1], a[0]), (.499, b[1], b[0]), .02, .03, ma, c=.004)
    for z_, y_ in ((-.72, .9), (-1.08, .9)): La += barra((.4985, y_ - .165, z_), (.4985, y_ + .175, z_), .022, .007, fe, arriba=(1, 0, 0), c=.001) + bulon((.502, y_ + .12, z_), 'x', 1, .007, fe) + bulon((.502, y_ - .1, z_), 'x', 1, .007, fe)
    H += La + espejo(La) + barra((0, .81, -.476), (0, 1.085, -.446), .966, .014, ve, arriba=(0, 0, 1), c=.002, dens=.8) + barra((-.49, 1.09, -.444), (.49, 1.09, -.444), .024, .028, ma, c=.005) + barra((0, .757, -1.2), (0, .757, -.68), .964, .014, os, c=.002, dens=.45) + barra((0, .757, -.69), (0, .825, -.476), .964, .014, os, c=.002, dens=.45)
    H += barra((-.405, 1.045, a0 + .02), (.405, 1.045, a0 + .02), .4, .03, os, n=3, c=.006) + cojin((-.4, 1.055, a0 - .19), (.4, 1.15, a0 + .23), 3)
    return m, H
def propio(mat): return lambda c: mat(c)
