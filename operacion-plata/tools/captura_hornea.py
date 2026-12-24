#!/usr/bin/env python3
"""Hornea las capturas al formato del juego. Uso: captura_hornea.py CARPETA_100STYLE UAL1.glb UAL2.glb CARPETA_LAFAN SALIDA
Escribe SALIDA/capturas_libres.json (100STYLE CC BY 4.0 + Quaternius CC0) y SALIDA/capturas_privadas.json (LAFAN1, CC BY-NC-ND: uso personal, no se sube al repositorio)."""
import sys, os, json, csv, base64
from multiprocessing import Pool
from scipy.signal import find_peaks
from captura_bvh import *
NM, FC = 32, 20   # cuadros por zancada y cuadros por segundo de las cintas
def media(Q):  # promedio de giros sobre el eje 0
    r = Q[:1]; Q = np.where((Q * r).sum(-1, keepdims=True) < 0, -Q, Q); m = Q.mean(0); return m / np.linalg.norm(m, axis=-1, keepdims=True)
def alisa(Q):  # signo continuo
    for i in range(1, len(Q)): Q[i] = np.where((Q[i] * Q[i - 1]).sum(-1, keepdims=True) < 0, -Q[i], Q[i])
    return Q
def remuestra(X, t):
    i = np.clip(np.floor(t).astype(int), 0, len(X) - 2); k = (t - i).reshape(-1, *[1] * (X.ndim - 1)); return X[i] * (1 - k) + X[i + 1] * k
def b64(Q): return base64.b64encode(np.round(Q * 127 * 256).astype('<i2').tobytes()).decode()
def r4(a): return [round(float(x), 4) + 0 for x in np.ravel(a)]
def marcha(c, a, b, zanc=1, n=NM, junta=5, vel=None, ade_min=-2):
    """una zancada cíclica: se le quita la curva del recorrido y se promedian las más parecidas a la más típica"""
    from scipy.ndimage import uniform_filter1d
    f = c['fps']; Q, P = alisa(c['Q'][a:b].copy()), c['P'][a:b]; y = rumbo(dict(Q=Q, fps=f), .3); H = P[:, 0]; ade = np.stack([np.sin(y), np.cos(y)], 1)
    z = gaussian_filter1d(((P[:, 7] - H)[:, [0, 2]] * ade).sum(1), .03 * f); pk = find_peaks(z, distance=.32 * f, prominence=np.ptp(z) * .3)[0]; S = []
    for i in range(len(pk) - zanc):
        p, q = pk[i], pk[i + zanc]; yy = y[p:q + 1]; g = abs(yy[-1] - yy[0]); d = (q - p) / f; L = uniform_filter1d(H, max(3, (q - p) // zanc), axis=0, mode='nearest')[p:q + 1]; av = np.diff(L[:, [0, 2]], axis=0); v = np.hypot(*av.T).sum() / d; fr = (av * ade[p:q]).sum() / (v * d + 1e-6)
        if (vel and not vel[0] < v < vel[1]) or fr < ade_min: continue
        S.append((p, q, g, d, v, L))
    if len(S) < 3: raise SystemExit(f'pocas zancadas a esa velocidad: {len(S)}')
    D = np.array([s[3] for s in S]); V = np.array([s[4] for s in S]); md, mv = np.median(D), np.median(V); C = []; tol = .15 if zanc == 1 else .4
    for p, q, g, d, v, L in S:
        yy = y[p:q + 1]; k = np.linspace(0, 1, q - p + 1); po = np.polyfit(k, yy, 1)
        if g > 1.0 or np.abs(yy - np.polyval(po, k)).max() > (.16 if zanc == 1 else .5) or abs(d / md - 1) > tol or abs(v / mv - 1) > tol + .05: continue
        t = np.linspace(p, q, n * zanc + 1); ang = np.polyval(po, np.linspace(0, 1, len(t))); m = R.from_rotvec(np.stack([0 * ang, -ang, 0 * ang], 1)); X = remuestra(Q, t); X /= np.linalg.norm(X, axis=-1, keepdims=True); X = np.stack([(m * R.from_quat(X[:, i])).as_quat() for i in range(NB)], 1)
        O = remuestra(L, t - p) * [1, 0, 1]; T_ = remuestra(P, t); U = np.stack([m.apply(T_[:, i] - O) for i in range(P.shape[1])], 1); C.append((X, U, d, v))
    if len(C) < 2: raise SystemExit(f'pocas zancadas {len(C)}/{len(S)}')
    # la más típica y las que más se le parecen; además, que cierre bien
    fl = np.stack([np.where((x[0] * C[0][0]).sum(-1, keepdims=True) < 0, -x[0], x[0]) for x in C]); dd = np.arccos(np.clip(np.abs((fl[:, None] * fl[None]).sum(-1)), 0, 1)).mean((2, 3)); ci = np.arccos(np.clip(np.abs((fl[:, 0] * fl[:, -1]).sum(-1)), 0, 1)).mean(1)
    o = np.argmin(np.median(dd, 1) + ci * .7); cerca = np.argsort(dd[o])[:1 if zanc > 1 else junta]; X = media(fl[cerca]); U = np.mean([C[k][1] for k in cerca], 0); d = np.mean([C[k][2] for k in cerca]); v = np.mean([C[k][3] for k in cerca])
    N = n * zanc; w = np.linspace(0, 1, N + 1)[:, None, None]; e = np.where((X[-1] * X[0]).sum(-1, keepdims=True) < 0, -X[0], X[0]); X = X + (e - X[-1]) * w; X = X[:N] / np.linalg.norm(X[:N], axis=-1, keepdims=True)   # reparte el error de cierre
    h = U[:, 0].copy(); h -= np.linspace(0, 1, N + 1)[:, None] * (h[-1] - h[0]) ; h = h[:N]; h[:, [0, 2]] -= h[:, [0, 2]].mean(0); pie = np.minimum(U[:N, 8, 1], U[:N, 12, 1]); aire = np.maximum(0, pie - np.percentile(pie, 45)); h[:, 1] = np.where(aire > .012, aire, 0)
    return dict(d=round(float(d), 3), v=round(float(v), 3), n=N, h=r4(h), q=b64(X)), len(C), float(np.degrees(ci[o]))
def cinta(c, a, b, bucle=0, avanza=0, piso=None):
    f = c['fps']; t0, t1 = a * f, min(b * f, len(c['Q']) - 1); n = max(4, int(round((t1 - t0) / f * FC))); m = n + (0 if not bucle else int(.5 * FC)); t = t0 + np.arange(m) * (t1 - t0) / (n if bucle else n - 1); t = np.minimum(t, len(c['Q']) - 1.001)
    Q = alisa(c['Q'][int(t0):int(t[-1]) + 3].copy()); t = t - int(t0); X = remuestra(Q, np.minimum(t, len(Q) - 1.001)); X /= np.linalg.norm(X, axis=-1, keepdims=True); P = remuestra(c['P'][int(t0):int(t0) + len(Q)], np.minimum(t, len(Q) - 1.001))
    d = R.from_quat(X[0, 0]).apply([0, 0, 1]); up = R.from_quat(X[0, 0]).apply([0, 1, 0]); d = d if up[1] > .5 else up * np.sign(-d[1] if abs(d[1]) > .3 else 1) if False else d
    if np.hypot(d[0], d[2]) < .5: d = up * (1 if d[1] < 0 else -1)   # acostado: la cabeza marca el frente
    g = R.from_euler('y', -np.arctan2(d[0], d[2])); X = (g * R.from_quat(X.reshape(-1, 4))).as_quat().reshape(X.shape); h = P[:, 0] - P[0, 0] * [1, 0, 1]; h = g.apply(h); v = 0
    if avanza: L = h[n, [0, 2]] if bucle else h[-1, [0, 2]]; v = float(np.hypot(*L) / ((t1 - t0) / f)); k = np.arange(m)[:, None] / n; h[:, [0, 2]] -= k * L
    if avanza and v < .05:   # clip que camina en el lugar: la velocidad la da el pie apoyado
        pz = g.apply((P[:, 8] - P[:, 0])); pd = g.apply((P[:, 12] - P[:, 0])); dt_ = (t1 - t0) / f / n; vs = [-(z[i + 1, 2] - z[i, 2]) / dt_ for z, o in ((pz, pd), (pd, pz)) for i in range(m - 1) if P[i, 8 if z is pz else 12, 1] < P[i, 12 if z is pz else 8, 1]]; v = float(max(0, np.median(vs)))
    if bucle:
        X = alisa(X); k = m - n; w = (np.arange(k) / k)[:, None, None]; A = X[n:n + k]; A = np.where((A * X[:k]).sum(-1, keepdims=True) < 0, -A, A); X[:k] = A * (1 - w) + X[:k] * w; h[:k] = h[n:n + k] * (1 - w[:, 0]) + h[:k] * w[:, 0]; X = X[:n]; h = h[:n]; X /= np.linalg.norm(X, axis=-1, keepdims=True)
    return dict(d=round((t1 - t0) / f, 3), v=round(v, 3), n=n, b=int(bucle), h=r4(h), q=b64(X))
# nombre en el juego: (estilo, tanda)
PASOS = {k: (e, 'FW') for k, e in dict(p_neutro='Neutral', p_marcha='March', p_apurado='Rushed', p_viejo='Old', p_abatido='Depressed', p_rengo_i='LimpLeft', p_rengo_d='LimpRight', p_arrastra='DragLeftLeg', p_borracho='Drunk', p_pesado='Heavyset', p_tieso='Stiff', p_canchero='Strutting', p_orgulloso='Proud', p_manos_atras='ArmsBehindBack', p_jarra='Akimbo', p_cruzado='ArmsFolded', p_bolsillos='HandsInPockets', p_mira_arriba='LookUp', p_oscuridad='InTheDark', p_seguido='Followed', p_agachado='Crouched', p_encorvado='BentForward', p_piernas_abiertas='WideLegs', p_enojado='Angry', p_baston='WalkingStickRight', p_cubierto='ShieldedLeft', p_gentio='CrowdAvoidance', p_hombros='SwingShoulders', p_zancadas='BigSteps', p_contento='Elated', p_puntillas='Tiptoe', p_sigilo='OnToesCrouched', p_echado_atras='LeanBack', p_asalto='Swat').items()}
PASOS.update({k: (e, 'FR') for k, e in dict(c_neutro='Neutral', c_apurado='Rushed', c_enojado='Angry', c_agachado='Crouched', c_pesado='Heavyset', c_rengo='LimpLeft', c_seguido='Followed', c_viejo='Old', c_orgulloso='Proud', c_contento='Elated').items()})
PASOS.update({k: (e, 'BW') for k, e in dict(a_neutro='Neutral', a_agachado='Crouched', a_seguido='Followed', a_apurado='Rushed').items()})
QUIETO = {'q_neutro': 'Neutral', 'q_manos_atras': 'ArmsBehindBack', 'q_jarra': 'Akimbo', 'q_borracho': 'Drunk', 'q_abatido': 'Depressed', 'q_bolsillos': 'HandsInPockets', 'q_cruzado': 'ArmsFolded', 'q_enojado': 'Angry', 'q_mira_arriba': 'LookUp', 'q_viejo': 'Old', 'q_orgulloso': 'Proud'}
# Quaternius: nombre: (clip, bucle, avanza)
UAL = dict(baila=('Dance_Loop', 1), maneja=('Driving_Loop', 1), arregla=('Fixing_Kneeling', 1), charla=('Idle_Talking_Loop', 1), antorcha=('Idle_Torch_Loop', 1), toca=('Interact', 0), levanta_mesa=('PickUp_Table', 0), pina_cruz=('Punch_Cross', 0), pina_jab=('Punch_Jab', 0), empuja=('Push_Loop', 1, 1), rueda=('Roll_RM', 0), se_sienta=('Sitting_Enter', 0), se_para=('Sitting_Exit', 0), sentado=('Sitting_Idle_Loop', 1), sentado_charla=('Sitting_Talking_Loop', 1), nada=('Swim_Fwd_Loop', 1, 1), flota=('Swim_Idle_Loop', 1), paso_formal=('Walk_Formal_Loop', 1, 1), salta_ini=('Jump_Start', 0), salta_cae=('Jump_Land', 0),
  abre_baul=('Chest_Open', 0), trepa=('ClimbUp_1m_RM', 0), come=('Consume', 0), cosecha=('Farm_Harvest', 0), planta=('Farm_PlantSeed', 0), riega=('Farm_Watering', 0), brazos_cruzados=('Idle_FoldArms_Loop', 1), farol=('Idle_Lantern_Loop', 1), dice_no=('Idle_No_Loop', 1), dice_si=('Yes', 0), baranda=('Idle_Rail_Loop', 1), baranda_llama=('Idle_Rail_Call', 0), telefono=('Idle_TalkingPhone_Loop', 1), se_despierta=('LayToIdle', 0), gancho=('Melee_Hook', 0), hacha=('TreeChopping_Loop', 1), carga=('Walk_Carry_Loop', 1, 1), desliza_ini=('Slide_Start', 0), desliza=('Slide_Loop', 1), desliza_fin=('Slide_Exit', 0), corte_a=('Sword_Regular_A', 0), corte_b=('Sword_Regular_B', 0), corte_c=('Sword_Regular_C', 0), corte_combo=('Sword_Regular_Combo', 0), bloquea=('Sword_Block', 0))
# LAFAN1: nombre: (archivo, desde, hasta, bucle, avanza)
F1, F14, F2, F23, F3 = 'fallAndGetUp1_subject1', 'fallAndGetUp1_subject4', 'fallAndGetUp2_subject2', 'fallAndGetUp2_subject3', 'fallAndGetUp3_subject1'; E1, E4, S2, S3 = 'pushAndFall1_subject1', 'pushAndFall1_subject4', 'pushAndStumble1_subject2', 'pushAndStumble1_subject3'; M1, M3, M4 = ['multipleActions1_subject%d' % i for i in (1, 3, 4)]
LAF = dict(
  # caídas completas, con la levantada
  cae_frente=(E4, 26.8, 31.0), cae_frente2=(E4, 36.1, 40.2), cae_frente3=(E4, 45.4, 49.8), cae_frente4=(E4, 150.6, 155.2), cae_frente5=(F1, 13.6, 18.4), cae_atras=(E4, 84.2, 89.1), cae_atras2=(E4, 90.5, 95.5), cae_atras3=(E4, 96.8, 101.8), cae_atras4=(E4, 102.8, 107.7), cae_atras5=(F1, 26.9, 30.9), cae_lado=(E4, 138.0, 143.5), cae_lado2=(F1, 4.7, 9.8), cae_rodando=(E4, 130.0, 136.4), cae_girando=(E4, 144.5, 149.5), cae_corriendo=(S3, 156.9, 164.1), cae_corriendo2=(S3, 149.7, 153.6), cae_corriendo3=(S3, 188.3, 190.5), voltereta=(S2, 148.9, 154.6), voltereta2=(S2, 155.1, 159.8),
  # tropiezos y rodilla en tierra
  tropieza=(F3, 12.9, 14.7), tropieza2=(F3, 16.6, 18.7), tropieza3=(F3, 48.6, 50.3), tropieza4=(E1, 123.1, 124.9), tropieza5=(S2, 162.3, 164.9), tropieza6=(S2, 176.6, 179.6), pozo=(F1, 45.4, 48.2), rodilla=(F1, 41.1, 43.5), resbala=(F3, 39.5, 42.3), resbala2=(F3, 34.8, 37.2), empujado_cae=(E1, 61.4, 65.1), empujado_cae2=(E1, 55.0, 58.9), empujado=(S2, 32.0, 34.2), empujado2=(S2, 51.2, 53.3), empujado3=(S2, 79.0, 81.2), empujado4=(S2, 57.0, 58.4), empuja_fuerte=('push1_subject2', 43.0, 45.0), empuja_corre=('push1_subject2', 52.0, 54.0), empuja_uno=('push1_subject2', 39.0, 40.5),
  # echarse, estar echado, levantarse
  desploma=(F2, 46.4, 48.9), se_acuesta=(F2, 5.1, 10.4), se_incorpora=(F2, 12.0, 16.8), tendido=(F1, 138.6, 142.3, 1), se_acuesta_bca=(F1, 135.5, 139.6), se_alza_bca=(F1, 142.0, 145.2), cuerpo_tierra=(F23, 131.2, 134.4), alza_tierra=(F23, 139.5, 143.2), cuerpo_tierra2=(F23, 102.3, 106.8), alza_tierra2=(F23, 123.9, 127.8), agoniza=(F2, 76.2, 82.3), despierta_lento=(F2, 82.3, 89.1), de_espaldas_lento=(F2, 35.1, 40.0), se_da_vuelta=(F2, 40.0, 44.5),
  # sentarse en el piso
  sienta_piso=(F23, 4.4, 9.2), sentado_piso=(F23, 9.2, 12.6, 1), alza_piso=(F23, 12.6, 17.4), sienta_piso2=('walk3_subject1', 198.6, 201.0), sentado_piso2=('walk3_subject1', 201.0, 202.9, 1), alza_piso2=('walk3_subject1', 202.6, 204.4), sienta_piso3=(F14, 73.4, 77.0), sentado_piso3=(F14, 77.0, 78.9, 1), alza_piso3=(F14, 78.9, 81.1), abraza_rodillas=(F14, 83.8, 88.6), rodillas=(F14, 99.1, 101.4, 1), alza_rodillas=(F14, 101.0, 102.9), sienta_silla=(M3, 24.9, 26.9), arrodilla=(M3, 28.0, 31.6), arrodilla2=(M4, 33.9, 37.6), acampa=(M1, 4.1, 10.8), recostado=(M1, 21.4, 28.5), apoyado_codo=(M1, 30.9, 37.6),
  # arrastrarse, gatear y andar raro
  arrastra=('ground1_subject1', 0, 0, 'ciclo'), arrastra2=('ground1_subject4', 0, 0, 'ciclo'), arrastra3=('ground1_subject5', 0, 0, 'ciclo'), gatea2=('ground2_subject2', 0, 0, 'ciclo'), gatea=('walk3_subject3', 0, 0, 'ciclo'), dolor_espalda=('walk4_subject1', 60.0, 66.0), sin_aire=('walk2_subject1', 60.0, 66.0, 1), agachado_anda=('walk2_subject1', 180.0, 186.0),
  # pelea
  pelea_guardia=('fight1_subject3', 87.0, 90.5, 1), pelea1=('fight1_subject3', 20.9, 24.2), pelea2=('fight1_subject3', 24.2, 28.7), pelea3=('fight1_subject3', 73.7, 78.2), pelea4=('fight1_subject3', 82.4, 86.0), esquiva=('fight1_subject3', 78.5, 80.6), patada=('fight1_subject2', 18.0, 21.0), patada2=('fight1_subject2', 108.0, 111.0), golpes_doblado=('fight1_subject3', 30.2, 34.7),
  # acción
  salta=(M1, 119.0, 121.8), salta2=(M1, 143.6, 146.4), esgrima=(M3, 36.0, 40.0), esgrima2=(M3, 41.4, 46.6), estocada=(M4, 79.2, 82.6), estira=(M4, 102.4, 105.2), tira_piedra=(M4, 141.0, 144.0), apunta_quieto=('aiming1_subject1', 143.0, 148.0, 1), apunta_anda=('aiming1_subject1', 169.0, 175.0), apunta_agachado=('aiming1_subject1', 96.0, 102.0), danza=('dance1_subject1', 60.0, 72.0), danza2=('dance1_subject1', 36.0, 48.0), equilibrio=('obstacles3_subject3', 63.5, 69.0), en_cuclillas=('obstacles3_subject3', 82.6, 88.0))
PASOL = dict(l_camina=('walk1_subject1', 'camina'), l_camina2=('walk1_subject2', 'camina'), l_camina3=('walk1_subject5', 'camina'), l_trota=('run2_subject1', 'trota'), l_corre=('run1_subject2', 'corre'), l_corre2=('run2_subject4', 'corre'), l_pique=('sprint1_subject2', 'pique'), l_pique2=('sprint1_subject4', 'pique'))
def h_paso(x):
    k, e, t, a, b, D = x
    try: m, n, ci = marcha(cargar(f'{D}/{e}_{t}.bvh', 0), a, b, 2 if e == 'Drunk' else 1); return k, m, f'{k:18} zancadas {n:3} cierre {ci:4.1f}° dur {m["d"]:.2f} vel {m["v"]:.2f}'
    except SystemExit as q: return k, None, f'{k} {q}'
def h_quieto(x):
    k, e, a, b, D = x; c = cargar(f'{D}/{e}_ID.bvh', 0); s = min((b - a) / c['fps'], 8.); m = a / c['fps'] + 1; r = min(((np.abs(c['Q'][int((m + o) * 60)] - c['Q'][min(int((m + o + s - 2) * 60), len(c['Q']) - 1)]).sum(), o) for o in np.arange(0, max(.1, (b - a) / 60 - s - 1), .25)))[1]
    return k, cinta(c, m + r, m + r + s - 2, 1), f'{k:18} quieto {s - 2:.1f}s'
def h_laf(x):
    f, L, D = x; c = cargar(f'{D}/{f}.bvh', 1); o = []
    for k, v in L:
        if len(v) == 1:   # tramo de marcha recta a la velocidad pedida
            r = dict(camina=(1.0, 2.0), trota=(2.3, 3.6), corre=(3.5, 5.4), pique=(5.4, 9.))[v[0]]
            try: m, n, ci = marcha(c, 90, len(c['Q']) - 60, junta=4, vel=r, ade_min=.93); o.append((k, m, f'{k:18} {f} zancadas {n} cierre {ci:.1f}° dur {m["d"]} vel {m["v"]}', 1))
            except SystemExit as q: o.append((k, None, f'{k} {f} {q}', 1))
        elif len(v) > 2 and v[2] == 'ciclo':   # arrastre: el tramo que mejor cierra
            Q = alisa(c['Q'].copy()); y = rumbo(c, .5); H = c['P'][:, 0]; f_ = int(c['fps']); mej = (9,)
            for i in range(12 * f_, len(Q) - 6 * f_, 4):
                if H[i, 1] > (.45 if k[:4] == 'arra' else .75) or H[i:i + 3 * f_, 1].max() > .8: continue
                for n in range(int(1. * f_), int(3.6 * f_)):
                    j = i + n; a = np.hypot(*(H[j] - H[i])[[0, 2]]) / (n / f_)
                    if a < .22 or np.ptp(y[i:j]) > .35: continue
                    e = np.arccos(np.clip(np.abs((Q[i] * Q[j]).sum(-1)), 0, 1)).mean() * 2 + abs(H[i, 1] - H[j, 1])
                    if e < mej[0]: mej = (e, i, j, a)
            m = cinta(c, mej[1] / f_, mej[2] / f_, 1, 1); o.append((k, m, f'{k:18} {f} {mej[1] / f_:.1f}-{mej[2] / f_:.1f} cierre {np.degrees(mej[0]):.1f}° vel {m["v"]}', 0))
        else: m = cinta(c, *v); o.append((k, m, f'{k:18} {f} {m["d"]}s', 0))
    return o
if __name__ == '__main__':
    D1, U1, U2, DL, SA = sys.argv[1:6]; cu = {r['STYLE_NAME']: r for r in csv.DictReader(open(D1 + '/Frame_Cuts.csv'))}
    T1 = [(k, e, t, int(cu[e][t + '_START']), int(cu[e][t + '_STOP']), D1) for k, (e, t) in PASOS.items()]; T2 = [(k, e, int(cu[e]['ID_START']), int(cu[e]['ID_STOP']), D1) for k, e in QUIETO.items()]; por = {}
    for k, v in LAF.items(): por.setdefault(v[0], []).append((k, v[1:]))
    for k, v in PASOL.items(): por.setdefault(v[0], []).append((k, v[1:]))
    M, C, MP, CP = {}, {}, {}, {}
    with Pool(4) as P:
        a, b, l = P.map_async(h_paso, T1, 1), P.map_async(h_quieto, T2, 1), P.map_async(h_laf, [(f, L, DL) for f, L in por.items()], 1)
        for k, m, t in a.get(): print(t); M.update({k: m} if m else {})
        for k, m, t in b.get(): print(t); C[k] = m
        for o in l.get():
            for k, m, t, ma in o: print(t); (MP if ma else CP).update({k: m} if m else {})
    for U in (U1, U2):
        G = cargar_glb(U, {v[0] for v in UAL.values()})
        for k, v in UAL.items():
            if v[0] in G and k not in C: c = G[v[0]]; C[k] = cinta(c, 0, (len(c['Q']) - 1) / c['fps'], *v[1:]); print(f'{k:18} {v[0]} {C[k]["d"]}s')
    falta = [k for k in UAL if k not in C]; print('sin clip:', falta); os.makedirs(SA, exist_ok=True)
    for n, o in (('libres', dict(credito='100STYLE (Mason, Starke y Komura, 2022), CC BY 4.0, adaptado; Universal Animation Library de Quaternius, CC0', M=M, C=C)), ('privadas', dict(credito='LAFAN1 (Ubisoft La Forge), CC BY-NC-ND 4.0: uso personal, no redistribuir', M=MP, C=CP))):
        f = f'{SA}/capturas_{n}.json'; json.dump(o, open(f, 'w'), separators=(',', ':')); print(f, os.path.getsize(f) >> 10, 'KB', len(o['M']), 'marchas', len(o['C']), 'cintas')
