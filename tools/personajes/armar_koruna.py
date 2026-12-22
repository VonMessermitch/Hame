# -*- coding: utf-8 -*-
"""Arma los personajes de Koruna IV: esqueleto, correas y anclas de equipo.
Uso: python3 armar_koruna.py carpeta_con_crudos   (vetr_raw.glb, kryger_raw.glb, keller_raw.glb, drunvak_raw.glb; frente +x, sin comprimir)
Las alturas de cinturón, cejas y mentón están medidas sobre cada modelo."""
import sys, os
import numpy as np
from rig_tpose import procesar, leer_glb, mallas_mundo
AQ = os.path.dirname(os.path.abspath(__file__)); SAL = os.path.join(AQ, '..', '..', 'assets', 'models', 'soldiers')
def medidas(f): j, b = leer_glb(os.path.join(SAL, f)); return {m['nodo']: np.ptp(m['pos'], 0) for m in mallas_mundo(j, b)}
EQ, DQ = medidas('praga_equipo.glb'), medidas('drunvak_equipo.glb')
ROT = lambda a: np.array([np.sin(a), np.cos(a)])

def al_cinto(c, M, pieza, grados, y, baja=0., esc=1., hunde=.012, giro=0, hueso='Spine', rz=0):
    """Cuelga la pieza del cinturón: apoyada en el contorno, mirando hacia afuera y con el borde de arriba «baja» m por debajo de y."""
    p, d = c.cinto(grados, y); t = M[pieza] * esc; g = np.radians(giro); prof = abs(t[2] * np.cos(g)) + abs(t[0] * np.sin(g)); pos = p + d * (prof / 2 - hunde); pos[1] = y - baja - t[1] / 2; c.ancla(pieza, hueso, pos, ry=grados + giro, rz=rz, esc=esc); return pos, t

def tirantes(c, y_cinto, x=.132):
    """Dos tirantes: de la mochila, por encima del hombro, al frente, y por debajo del brazo de vuelta a la mochila."""
    for s in (-1, 1):
        pts, nor = [], []; zc = c.J['Spine2'][2]
        for a in np.radians(np.arange(-68, 101, 7)):      # 0 = arriba, positivo = al frente
            xx = s * (x + .012 * max(0, np.sin(a))); O = np.array([xx, 1.29, zc]); D = np.array([0, np.cos(a), np.sin(a)]); p = c.rayo(O, D)
            if p is not None: pts.append(p); nor.append(D)
        y1 = pts[-1][1]
        for k, a in enumerate(np.radians(np.arange(40, 151, 10))):      # costado, bajando hacia la espalda
            y = y1 - .05 - .012 * k; D = np.array([s * np.sin(a), 0, np.cos(a)]); p = c.rayo(np.array([0, y, 0.]), D)
            if p is not None: pts.append(p); nor.append(D)
        c.cinta(pts, .032, .016 if c.o.get('capote') else .011, nor, suav=6)

def barbuquejo(c, y_ala, y_menton, z=.0, ancho=.016):
    """Del ala del casco, por la mejilla, justo debajo del mentón."""
    C = np.array([0, (y_ala + y_menton) / 2 + .015, z]); pts, nor = [], []; zm = c.P[(np.abs(c.P[:, 0]) < .015) & (np.abs(c.P[:, 1] - y_menton) < .012), 2].max() - .03
    for a in np.radians(np.arange(-100, 101, 8)):
        D = np.array([np.sin(a), -(C[1] - y_menton) / .09 * max(np.cos(a), -.2), max(np.cos(a), 0) * (zm - z) / .09]); D /= np.linalg.norm(D); p = c.rayo(C, D, lejos=False)
        if p is not None: pts.append(p); nor.append(D)
    c.cinta(pts, ancho, .004, nor, suav=3, peso='Head')

def aro(c, cen, hx, hz, ancho=.022, hueso='Spine2'):
    """Correa que ata un objeto a la mochila."""
    a = np.linspace(0, 2 * np.pi, 20, endpoint=False); f = lambda v: np.sign(v) * np.abs(v) ** .6
    c.cinta([cen + [hx * f(np.sin(t)), 0, hz * f(np.cos(t))] for t in a], ancho, .004, [[np.sin(t), 0, np.cos(t)] for t in a], hueso, 0, True)

def casco(c, cejas, z): c.ancla('casco', 'Head', [0, cejas + .014 - .22 * .36, z], rx=-2, esc=(.415, .36, .445))      # PRAGA_CASCO: ala al frente en y=0,22, a los costados 0,16

def carga(c, pieza, alto, y0, y_ref=1.3):
    """Mochila o radio: apoyada en la espalda, con la base en y0."""
    t = EQ[pieza] * (alto / EQ[pieza][1]); zb = np.mean([c.rayo(np.array([x, y, 0.]), np.array([0, 0, -1.]))[2] for x in (-.07, 0, .07) for y in (y0 + .06, y_ref)]); p = np.array([0, y0 + alto / 2, zb - t[2] / 2 + .05]); c.ancla(pieza, 'Spine2', p, ry=180, esc=alto / EQ[pieza][1]); return p, t

def vetr(c):
    y = 1.115; tirantes(c, y); carga(c, 'mochila', .44, 1.12); casco(c, 1.675, .0); barbuquejo(c, 1.665, 1.545)
    for g in (-33, 33): al_cinto(c, EQ, 'cartucheras', g, y, -.012)
    al_cinto(c, EQ, 'cantimplora', 122, y, -.02, .85); al_cinto(c, EQ, 'morral', -128, y, .012, .85)

def kryger(c):
    y = 1.112; tirantes(c, y); p, t = carga(c, 'mochila', .44, 1.12); casco(c, 1.68, -.004); barbuquejo(c, 1.67, 1.545)
    e = .52 / EQ['pala'][1]; w = EQ['pala'] * e; q = p + [-(t[0] / 2 + .012), .03, .01]; c.ancla('pala', 'Spine2', q, ry=90, esc=e)
    for dy in (-.06, .12): aro(c, q + [.02, dy, 0], .045, .03)
    k = EQ['cuerda']; q = p + [t[0] / 2 + k[0] / 2 - .03, .02, .01]; c.ancla('cuerda', 'Spine2', q)
    for dy in (-.075, .09): aro(c, q + [-.008, dy, 0], k[0] / 2 + .008, k[2] * .40)
    al_cinto(c, EQ, 'lampara', -38, y, .004, .9); al_cinto(c, EQ, 'cantimplora', 128, y, -.02, .85)

def keller(c):
    y = 1.152; tirantes(c, y); p, t = carga(c, 'radio', .40, 1.17); casco(c, 1.68, -.008); barbuquejo(c, 1.67, 1.55)
    k = EQ['cuerda'] * .95; b, _ = c.cinto(180, y - .02); q = np.array([0, 1.17 - k[2] / 2, b[2] - k[0] / 2 + .012]); c.ancla('cuerda', 'Spine', q, rx=90, rz=90, esc=.95)      # enrollada bajo la radio, sobre el cinturón
    for dx in (-.075, .075):
        a = np.linspace(0, 2 * np.pi, 18, endpoint=False); c.cinta([q + [dx, k[2] * .42 * np.cos(u), (k[0] / 2 + .006) * np.sin(u)] for u in a], .02, .004, [[0, np.cos(u), np.sin(u)] for u in a], 'Spine', 0, True)
    for g in (-34, 34): al_cinto(c, EQ, 'cartucheras', g, y, -.012)
    al_cinto(c, EQ, 'cantimplora', 122, y, -.02, .85); al_cinto(c, EQ, 'morral', -122, y, .012, .85)

def drunvak(c):
    y = .985; J = c.J
    # armas en la mano: palma hacia abajo en la pose T, el mango cruza la palma de atrás hacia adelante
    for L, s in (('Right', -1), ('Left', 1)):
        h = J[L + 'Hand']; i = J[L + 'HandMiddle1']; palma = h * .35 + i * .65 + [0, -.034, .012]
        if s < 0:
            t = DQ['espada'][1]; c.ancla('espada', 'RightHand', palma + [0, 0, t * .39], rx=90)
            t = DQ['pistola']; c.ancla('pistola_mano', 'RightHand', palma + [-t[1] * .30 * .8 + .03, .0, .04 + t[1] * .30 * .6], ry=36, rx=90, rz=90)
        else: a = J['LeftForeArm'] * .45 + h * .55; c.ancla('escudo', 'LeftForeArm', a + [0, .13, 0], rx=-90)
    al_cinto(c, DQ, 'pistola', -38, y, -.12, hunde=.015, rz=165); al_cinto(c, DQ, 'cuerno', 42, y, .01, hunde=.015); al_cinto(c, DQ, 'farol_chico', 140, y, .0); 
    zb = c.rayo(np.array([0, 1.25, 0.]), np.array([0, 0, -1.]))[2]; c.ancla('martillo', 'Spine2', [0, 1.22, zb - .035], ry=180, rz=38)
    c.ancla('casco', 'Head', [0, 1.668, .045], esc=1.1)

RECETAS = {
    'praga_vetr': ('vetr_raw.glb', dict(tapar=(.2, .5), pelo=(1.69, .098, .118, .112, -.002), armar=vetr)),
    'praga_kryger': ('kryger_raw.glb', dict(color=(60, 170, 150, .42, .82), pelo=(1.69, .098, .118, .112, -.004), armar=kryger)),
    'praga_keller': ('keller_raw.glb', dict(capote=True, pelo=(1.69, .098, .118, .112, -.01), armar=keller)),
    'drunvak': ('drunvak_raw.glb', dict(hombro=.235, hombro_y=1.425, cadera=.13, faldon=True, color=(24, 62, 80, .4, .72), pelo=(1.655, .118, .145, .13, .012), hitos=[(0, 0), (.13, .1), (.43, .5), (.78, .93), (.95, 1.07), (1.17, 1.17), (1.30, 1.3), (1.5, 1.5), (1.57, 1.585), (1.8, 1.8)], armar=drunvak)),
}
if __name__ == '__main__':
    for n, (f, o) in RECETAS.items():
        if len(sys.argv) < 3 or n in sys.argv[2:]: procesar(os.path.join(sys.argv[1], f), os.path.join(SAL, n + '.glb'), o)
