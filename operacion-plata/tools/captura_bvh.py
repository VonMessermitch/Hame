#!/usr/bin/env python3
"""Lee capturas BVH (100STYLE y LAFAN1) y las lleva a los 19 huesos de src/38_movimientos.js: giros globales mirando a +z desde la pose en T.
Lo usa tools/captura_hornea.py. No trae datos: las capturas se bajan aparte."""
import numpy as np
from scipy.spatial.transform import Rotation as R
from scipy.ndimage import gaussian_filter1d
NB = 19
H100 = 'Hips Chest Chest3 Neck Head LeftHip LeftKnee LeftAnkle LeftToe RightHip RightKnee RightAnkle RightToe LeftCollar LeftShoulder LeftElbow RightCollar RightShoulder RightElbow'.split()
HLAF = 'Hips Spine Spine2 Neck Head LeftUpLeg LeftLeg LeftFoot LeftToe RightUpLeg RightLeg RightFoot RightToe LeftShoulder LeftArm LeftForeArm RightShoulder RightArm RightForeArm'.split()

def leer(f, paso=1):
    t = open(f).read(); a, b = t.split('MOTION'); L = b.strip().split('\n', 2)
    dt = float(L[1].split(':')[1]); M = np.array(L[2].split(), dtype=np.float32).reshape(int(L[0].split(':')[1]), -1)[::paso]
    J = []; pila = []; fin = 0
    for l in a.split('\n'):
        w = l.split()
        if not w: continue
        if w[0] in ('ROOT', 'JOINT'): J.append(dict(n=w[1], p=pila[-1] if pila else -1)); pila.append(len(J) - 1)
        elif w[0] == 'End': fin = 1; pila.append(-9)
        elif w[0] == 'OFFSET' and pila[-1] != -9: J[pila[-1]]['o'] = np.array(w[1:4], float)
        elif w[0] == 'CHANNELS': J[pila[-1]]['c'] = w[2:]
        elif w[0] == '}': pila.pop()
    Q, P, k = [], [], 0
    for j in J:
        c = j['c']; d = M[:, k:k + len(c)]; k += len(c); rot = [i for i, x in enumerate(c) if 'rot' in x]
        q = R.from_euler(''.join(c[i][0] for i in rot), d[:, rot], degrees=True)
        if j['p'] < 0: P.append(d[:, :3].astype(float)); Q.append(q)
        else: P.append(P[j['p']] + Q[j['p']].apply(j['o'])); Q.append(Q[j['p']] * q)
    return dict(fps=1 / dt / paso, n=[j['n'] for j in J], P=np.stack(P, 1), Q=np.stack([q.as_quat() for q in Q], 1), n_c=len(M), o=np.array([j['o'] for j in J]))

def ejes(x, z):  # base cuyo X y Z locales van a esas direcciones del mundo
    x = np.array(x, float); x /= np.linalg.norm(x); z = np.array(z, float); z -= x * z.dot(x); z /= np.linalg.norm(z)
    return R.from_matrix(np.stack([x, np.cross(z, x), z], 1))
def refs_lafan():
    """orientación de cada hueso de LAFAN1 en la pose en T (X a lo largo del hueso). Los ángulos salen de medir la marcha tranquila: curva de la espalda, cuello y planta apoyada"""
    g = np.radians; r = [ejes([0, np.cos(g(a)), np.sin(g(a))], [1, 0, 0]) for a in (0, 5, 11, 8, 18)]
    for _ in 'LR': r += [ejes([0, -1, 0], [-1, 0, 0])] * 2 + [ejes([0, -np.sin(g(a)), np.cos(g(a))], [-1, 0, 0]) for a in (25, 3.5)]
    for s in (1, -1): r += [ejes([s, 0, 0], [0, s, 0])] * 3
    return r
def cargar(f, lafan, paso=1):
    b = leer(f, paso); I = [b['n'].index(k) for k in (HLAF if lafan else H100)]; Q = b['Q'][:, I]
    if lafan: Q = np.stack([(R.from_quat(Q[:, i]) * r.inv()).as_quat() for i, r in enumerate(refs_lafan())], 1)
    P = b['P'][:, I]; E = b['P'][:, [b['n'].index('LeftHand' if lafan else 'LeftWrist'), b['n'].index('RightHand' if lafan else 'RightWrist')]]
    pierna = np.linalg.norm(b['o'][b['n'].index('LeftLeg' if lafan else 'LeftKnee')]) + np.linalg.norm(b['o'][b['n'].index('LeftFoot' if lafan else 'LeftAnkle')])
    P = np.concatenate([P, E], 1) / pierna; piso = np.percentile(np.minimum(P[:, 8, 1], P[:, 12, 1]), 5); P[..., 1] -= piso
    return dict(fps=b['fps'], Q=Q, P=P, pierna=pierna)
def rumbo(c, s=.25):  # hacia dónde mira la cadera, suavizado
    d = R.from_quat(c['Q'][:, 0]).apply([0, 0, 1]); a = np.unwrap(np.arctan2(d[:, 0], d[:, 2])); return gaussian_filter1d(a, s * c['fps']) if s else a
def cargar_glb(f, clips, fps=30):
    """Universal Animation Library (Quaternius): mismos 19 huesos desde el GLB. Devuelve {clip: captura}"""
    import json, struct
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5126: np.float32, 5123: np.uint16, 5121: np.uint8, 5122: np.int16}[a['componentType']]; k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        return np.frombuffer(B, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], k).astype(float)
    N = j['nodes']; pa = {c: i for i, q in enumerate(N) for c in q.get('children', [])}; nom = {q.get('name'): i for i, q in enumerate(N)}
    A = ['DEF-' + k for k in 'hips spine.001 spine.003 neck head thigh.L shin.L foot.L toe.L thigh.R shin.R foot.R toe.R shoulder.L upper_arm.L forearm.L shoulder.R upper_arm.R forearm.R hand.L hand.R'.split()]
    if A[0] not in nom: A = 'pelvis spine_01 spine_03 neck_01 Head thigh_l calf_l foot_l ball_l thigh_r calf_r foot_r ball_r clavicle_l upperarm_l lowerarm_l clavicle_r upperarm_r lowerarm_r hand_l hand_r'.split()
    I = [nom[k] for k in A]; sk = j['skins'][0]; ibm = acc(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); atad = {k: np.linalg.inv(m) for k, m in zip(sk['joints'], ibm)}
    rot = lambda M: R.from_matrix(M[:3, :3] / np.linalg.norm(M[:3, :3], axis=0)); W0 = [atad[i] for i in I]; p0 = np.array([m[:3, 3] for m in W0])
    iz = p0[5] - p0[9]; fr = np.cross(iz, [0, 1, 0]); G = R.from_euler('y', -np.arctan2(fr[0], fr[2])); ref = []
    D = {5: (6, [0, -1, 0]), 6: (7, [0, -1, 0]), 9: (10, [0, -1, 0]), 10: (11, [0, -1, 0]), 14: (15, [1, 0, 0]), 15: (19, [1, 0, 0]), 17: (18, [-1, 0, 0]), 18: (20, [-1, 0, 0])}
    for i in range(19):
        q = G * rot(W0[i])
        if i in D: d = G.apply(p0[D[i][0]] - p0[i]); d /= np.linalg.norm(d); t = np.array(D[i][1], float); e = np.cross(d, t); s = np.linalg.norm(e); q = R.from_rotvec(e / s * np.arctan2(s, d @ t) if s > 1e-6 else [0, 0, 0]) * q
        ref.append(q.inv())
    pierna = np.linalg.norm(p0[5] - p0[6]) + np.linalg.norm(p0[6] - p0[7]); out = {}
    orden = []; 
    def baja(i):
        orden.append(i)
        for c in N[i].get('children', []): baja(c)
    for r in range(len(N)):
        if r not in pa: baja(r)
    for a in j['animations']:
        if a['name'] not in clips: continue
        S = {}; dur = 0
        for c in a['channels']: s = a['samplers'][c['sampler']]; t, v = acc(s['input'])[:, 0], acc(s['output']); dur = max(dur, t[-1]); S[c['target']['node'], c['target']['path']] = (t, v, s.get('interpolation'))
        T_ = np.arange(0, dur + 1e-6, 1 / fps); m = len(T_); Wp, Wr, We = {}, {}, {}
        from scipy.spatial.transform import Slerp
        def val(i, k, d):
            if (i, k) not in S: return np.tile(np.array(N[i].get(k, d), float), (m, 1))
            t, v, _ = S[i, k]
            if len(t) == 1: return np.tile(v[0], (m, 1))
            u = np.clip(T_, t[0], t[-1]); return Slerp(t, R.from_quat(v))(u).as_quat() if k == 'rotation' else np.stack([np.interp(u, t, v[:, z]) for z in range(3)], 1)
        for i in orden:
            p, q, e = val(i, 'translation', [0, 0, 0]), R.from_quat(val(i, 'rotation', [0, 0, 0, 1])), val(i, 'scale', [1, 1, 1])
            if i in pa: o = pa[i]; Wp[i] = Wp[o] + Wr[o].apply(We[o] * p); Wr[i] = Wr[o] * q; We[i] = We[o] * e
            else: Wp[i], Wr[i], We[i] = p, q, e
        P = np.stack([G.apply(Wp[i]) for i in I], 1) / pierna; Q = np.stack([(G * Wr[i] * ref[k]).as_quat() for k, i in enumerate(I[:19])], 1)
        out[a['name']] = dict(fps=fps, Q=Q, P=P, pierna=pierna)
    return out
