'use strict';
const ESCENAS = {}, CAM = new T.PerspectiveCamera(30, 9 / 16, .05, 1200), plano = (p, m, fov, rol) => { CAM.position.set(...p); CAM.up.set(Math.sin(rol || 0), Math.cos(rol || 0), 0); CAM.lookAt(...m); if (fov && CAM.fov !== fov) CAM.fov = fov; CAM.updateProjectionMatrix(); CAM.updateMatrixWorld(); };
const mezV = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/* mano que respira: movimiento mínimo de cámara */
const pulso = (t, a = .012) => [a * (Math.sin(t * 1.3) + .5 * Math.sin(t * 2.9 + 1)), a * .7 * (Math.sin(t * 1.7 + 2) + .4 * Math.sin(t * 3.7)), 0];
/* banco de pruebas */
ESCENAS.banco = { d: 10, async monta() {
  const e = await escena({ cielo: 'kloofendal_overcast_puresky', niebla: [0x9aa098, .01], sol: [2, 3, 3, 0xfff0d8, 1.8] }); e.add(await suelo({ t: 'brown_mud_03', w: 60, n: 60 }));
  const S = [new Soldado({ prenda: 'casco' }), new Soldado({ prenda: 'boina' }), new Soldado({ prenda: 'nada' }), new Soldado({ prenda: 'boina' })], O = new Oso(1), C = new Oso(0); S.forEach((s, i) => { e.add(s.g); s.en(-1.7 + i * .85, 0, 0, 0); }); O.en(2.2, 0, 0, -.6); C.en(.9, 0, 1, -.2); e.add(O.g, C.g);
  return { e, paso(t) { S[0].pose('p_marcha', t); S[1].pose('q_neutro', t); S[2].pose('p_neutro', t + .3); S[3].pose('q_neutro', t, { L: { p: [1.05, 1.1, .4] }, R: { p: [.65, 1.1, .4] } }); O.pose('Walk', t); C.pose('Sitting_Idle_01', t); const k = Math.floor(t); if (k === 0) plano([0, 1.3, 7.5], [0, .9, 0], 40); else if (k === 1) plano([3.6, 1.2, 3.4], [.6, 1, 0], 40); else if (k === 2) plano([-.55, 1.65, 1.5], [-.85, 1.6, 0], 34); else if (k === 3) plano([.9, .5, 2.6], [.9, .28, 1], 30); else if (k === 4) plano([0, 1.4, -4.5], [.2, .9, 0], 50); else plano([1.8, 1.4, 4], [2, .9, 0], 40); } };
} };
/* posturas propias de piernas para el soldado */
const RX = (a) => Q_().setFromAxisAngle(V(1, 0, 0), a * G), RODILLA = (O) => { O[5].copy(RX(-88)); O[6].copy(RX(4)); O[7].copy(Q_()); O[8].copy(Q_()); O[9].copy(RX(8)); O[10].copy(RX(88)); O[11].copy(RX(62)); O[12].copy(RX(20)); }, SUELO = (O) => { O[0].copy(RX(-12)); O[5].copy(RX(-112)); O[6].copy(RX(-8)); O[7].copy(RX(-10)); O[8].copy(O[7]); O[9].copy(RX(-100)); O[10].copy(RX(-6)); O[11].copy(RX(-8)); O[12].copy(O[11]); };
ESCENAS.poses = { d: 3, async monta() {
  const e = await escena({ cielo: 'kloofendal_overcast_puresky', niebla: [0x9aa098, .01], sol: [2, 3, 3, 0xfff0d8, 1.8] }); e.add(await suelo({ t: 'brown_mud_03', w: 60, n: 60 })); const B = [0, 1, 2, 3, 4, 5, 6].map((i) => { const o = new Oso(i === 6 ? .5 : 1); e.add(o.g); o.en(-6 + i * 2, 0, 0, i === 5 ? .6 : 0); return o; }), S = [0, 1, 2, 3, 4].map((i) => { const s = new Soldado({ prenda: 'nada' }); e.add(s.g); s.en(-2 + i * 1.1, 0, 4, 0); return s; });
  return { e, paso(t) { const k = Math.floor(t);
    B[0].pose('StandHind_Idle_01', 0); B[1].pose('StandHind_Idle_01', 0, { gira: { RigLFLeg1: [.6, 0, 0], RigRFLeg1: [.6, 0, 0] } }); B[2].pose('StandHind_Idle_01', 0, { gira: { RigLFLeg1: [0, .6, 0], RigRFLeg1: [0, .6, 0] } }); B[3].pose('StandHind_Idle_01', 0, { gira: { RigLFLeg1: [0, 0, .6], RigRFLeg1: [0, 0, .6] } }); B[4].pose('StandHind_Idle_01', 0, { gira: { RigLFLeg2: [0, 0, .6], RigRFLeg2: [0, 0, .6], RigLBLeg1: [0, 0, .5] } }); B[5].pose('Lying_Idle_01', 1); B[6].pose('Sitting_Idle_02', 1);
    S[0].pose('q_neutro', 0, { piernas: RODILLA, apoyo: [10] }); S[1].pose('q_neutro', 0, { piernas: SUELO, apoyo: [0], dobla: .1 }); S[2].pose('sentado', 0, {}); S[3].pose('carga', .3); S[4].pose('planta', 1.2);
    if (k === 0) plano([-1, 1.4, 11], [-1, 1, 0], 62); else if (k === 1) plano([0, 1, 9], [0.2, .8, 4], 30); else plano([-9, 1.4, 4.5], [-2, 1, 0], 50); } };
} };
ESCENAS.caras = { d: 6, async monta() { const e = await escena({ cielo: 'kloofendal_overcast_puresky', niebla: [0x9aa098, .01], sol: [2, 3, 3, 0xfff0d8, 1.8] }), s = new Soldado({ prenda: 'nada' }); e.add(s.g); return { e, paso(t) { const k = Math.floor(t), a = [0, -.6, .6, 1.57, 0, 0][k]; s.en(0, 0, 0, 0).pose('q_neutro', 0, { cab: k === 4 ? [.5, .3, 0] : k === 5 ? [-.1, -.7, 0] : [0, 0, 0] }); plano([Math.sin(a) * 1.15, 1.62, Math.cos(a) * 1.15], [0, 1.6, 0], 24); } }; } };
