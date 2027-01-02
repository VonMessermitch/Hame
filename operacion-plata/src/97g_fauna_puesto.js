/* FAUNA DEL PUESTO · capítulo 9. Perro, vacas, carpinchos, yacarés, garzas, pájaros que levantan vuelo, murciélagos y bichos de farol;
   y la versión de lejos del caballo grande. Los animales solo reaccionan a tiros, explosiones y al jugador (nunca al enemigo: no delatan a nadie),
   no chocan (salvo las vacas, que ya lo hacían) y ninguno recibe violencia: huyen. Nada se asigna por cuadro. */
'use strict';
/* t: reloj del último tiro o explosión, x,z: dónde, n: cuenta para que cada bicho sepa si ya lo oyó */
const FAU = { n: 0, x: 0, z: 0, L: {} };
{ const oye = (x, z) => { FAU.n++; FAU.x = x; FAU.z = z; };
  const t0 = PELEA.tiro; PELEA.tiro = (x, z) => { t0(x, z); oye(x, z); };
  const e0 = estallido; estallido = function (x, y, z, r, tipo) { e0(x, y, z, r, tipo); if (y < 40) oye(x, z); };
  for (const k of ['f1']) PIDE[k] = [...new Set([...PIDE[k], 'k_carpincho', 'k_yacare'])];
  REPARTO.puesto.b = [];   /* los dos carpinchos fijos del reparto no se llegaban a ver: ahora viven acá */
}
/* ¿sonó algo a menos de r de (x,z) desde la última vez que preguntó este bicho? */
const fauOye = (q, x, z, r) => { if (q.visto === FAU.n) return false; q.visto = FAU.n; return hyp(FAU.x - x, FAU.z - z) < r; };
const fauCerca = (x, z, r) => JUG.st !== 'cine' && !JUEGO.muerto && hyp(JUG.x - x, JUG.z - z) < r;
const fauSon = (L, x, y, z, v) => { const n = SON.una(L); if (n) SON.en(n, x, y, z, v, .08); };
/* punto de la orilla sin juncos (si no, el bicho no se ve): se corre de a poco hacia los costados */
function fauClaro(x0, dz, h) { for (let i = 0; i < 24; i++) { const x = x0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .8, z = orilla(x, dz, h); if (!MUN.tapa || !MUN.tapa({ x, z, agS: 1 }) && !MUN.tapa({ x, z: z + dz * 1.5, agS: 1 })) return [x, z]; } return [x0, orilla(x0, dz, h)]; }
/* aleteo hecho por código: golpes de ruido sordo que se van espaciando */
let FAU_ALA = null;
function fauAleteo(x, y, z, v, lento) {
  const N = SON.nodo && SON.nodo(); if (!N) return;
  if (!FAU_ALA) { const sr = N.C.sampleRate, b = N.C.createBuffer(1, sr * 1.4 | 0, sr), d = b.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, g = Math.max(0, Math.sin(t * PI * 2 * (15 - t * 5))) ** 3; p += (Math.random() * 2 - 1 - p) * .22; d[i] = p * g * Math.min(1, t * 9) * Math.max(0, 1 - t / 1.4) * 1.6; } FAU_ALA = b; }
  SON.sinte(FAU_ALA, x, y, z, v, lento ? .55 : ra(.9, 1.15));
}
function fauSalpica(x, z, k) {
  for (let i = 0; i < [5, 9, 13][CAL.v] * k; i++) FX.h.pon(x + ra(-.3, .3), MUN.nivel + .08, z + ra(-.3, .3), ra(-.9, .9), ra(.8, 2.2) * k, ra(-.9, .9), ra(.35, .7), .06, ra(.2, .5) * k, 0xc4cec8, .45, -5);
  fauSon(['imp_agua1', 'imp_agua2'], x, MUN.nivel, z, .55 * k);
}
/* ------------------------------------------------------------------ vacas: las del corral; con tiros se revuelven, cabecean y mugen */
function fauVaca(x, z, ry, s) {
  const g = bicho('k_vaca', x, z, ry, s); if (!g.mix) return; const F = ORI.f[ORI_T.k_vaca.f], c = (n) => F.an.find((a) => a.name === n), ca = c('Armature|Attack1');
  const q = { visto: FAU.n, sus: 0, cab: 0, meta: ry }, cabeza = ca && g.mix.clipAction(ca); if (cabeza) { cabeza.setLoop(T.LoopOnce, 1); cabeza.enabled = false; }
  MUN.anim.push((t, dt) => {
    if (fauOye(q, x, z, 110)) { if (q.sus <= 0) { fauSon(['a_vaca1', 'a_vaca2', 'a_vaca3', 'a_vaca4'], x, g.position.y + 1.2, z, .8); q.cab = ra(.2, 1.4); } q.sus = ra(6, 9); q.meta = ry + cl(angD(ry, Math.atan2(x - FAU.x, z - FAU.z)), -.38, .38) + ra(-.08, .08); }
    if (q.sus > 0) { q.sus -= dt; q.cab -= dt; if (q.cab <= 0 && cabeza) { q.cab = ra(2.2, 4); cabeza.enabled = true; cabeza.reset().setEffectiveWeight(.75).play().fadeOut(1.15); } if (q.sus <= 0) q.meta = ry; }
    g.rotation.y += cl(angD(g.rotation.y, q.meta), -dt * .5, dt * .5); g.mix.timeScale = q.sus > 0 ? 1.8 : 1;
  });
}
/* ------------------------------------------------------------------ el perro del puesto: recibe al jugador, ronda, acompaña a Heredia y con tiros se mete bajo la galería */
function fauPerro() {
  if (!ORI.on.k_perro) return; const g = animal('k_perro', tramoClip('k_perro', 'q')), h = animal('k_perro', tramoClip('k_perro', 'a')), V = BICHO.k_perro.v;
  for (const q of [g, h]) { q.traverse((o) => { if (o.isMesh) o.castShadow = true; }); MUN.g.add(q); }
  const RONDA = [[3, 12], [13, 11], [15, 4], [10, 12.6]], HERIDO = [[13, 11], [15, 5.9], [20.7, 5.9], [15, 5.9], [3, 12]], REFUGIO = [[-3, 9.4], [-9.6, 6.9]];
  const q = { visto: FAU.n, n: 'k_perro', g, x: 6, z: 17, y: suelo(6, 17, 9), yaw: .3, i: 0, esp: 2, miedo: 0, paso: 0, saluda: 0, sigue: 0, ladra: 0, voz: 0, fase: -1 }; FAU.L.perro = q; (MUN.bichos = MUN.bichos || []).push(q);
  const ladra = (n) => { q.ladra = n; q.voz = 0; };
  /* un paso hacia (tx,tz); no atraviesa paredes ni bolsas: si algo tapa, se queda */
  const va = (tx, tz, v, dt, para) => {
    const d = hyp(tx - q.x, tz - q.z); if (d < para) return 2; const w = Math.atan2(tx - q.x, tz - q.z), e = angD(q.yaw, w), giro = v > 2 ? 7 : 3.2; q.yaw += cl(e, -dt * giro, dt * giro); const u = v * cl(1.2 - Math.abs(e), .15, 1);
    if (rayo(q.x, q.y + .45, q.z, Math.sin(q.yaw), 0, Math.cos(q.yaw), .7) < .55) { q.yaw += dt * 3; return 0; } q.x += Math.sin(q.yaw) * u * dt; q.z += Math.cos(q.yaw) * u * dt; return 1;
  };
  MUN.anim.push((t, dt) => {
    const f = JUEGO.fase | 0; if (f !== q.fase) { if (q.fase < 0 && f >= 2) { q.x = REFUGIO[1][0]; q.z = REFUGIO[1][1]; q.y = suelo(q.x, q.z, 1.2); q.miedo = 20; q.paso = 2; q.saluda = 1; } else if (f >= 1) q.saluda = 1; q.fase = f; q.i = 0; }
    if (fauOye(q, q.x, q.z, 85)) { if (q.miedo <= 0) { q.paso = 0; fauSon(['a_perro1', 'a_perro4', 'a_grune'], q.x, q.y + .5, q.z, .8); } q.miedo = 26; q.sigue = 0; q.ladra = 0; }
    let an = 0, vel = 1;
    if (q.miedo > 0) { q.miedo -= dt; if (q.paso < REFUGIO.length) { const [a, b] = REFUGIO[q.paso], r = va(a, b, V * 3.3, dt, .5); if (r === 2) q.paso++; else { an = r; vel = 2.1; } } else q.yaw += cl(angD(q.yaw, Math.atan2(FAU.x - q.x, FAU.z - q.z)), -dt, dt); if (q.miedo <= 0) { q.i = 0; q.paso = 0; q.esp = 2; } }
    else if (!q.saluda && fauCerca(q.x, q.z, 24)) { q.saluda = 1; q.sigue = 16; ladra(3); }
    else if (q.sigue > 0) { /* sale a recibirlo y lo acompaña a un costado, sin cruzarse en la mira */
      q.sigue -= dt; const s = Math.sin(JUG.yaw), c = Math.cos(JUG.yaw), tx = JUG.x - s * 2.6 + c * 1.8, tz = JUG.z - c * 2.6 - s * 1.8, d = hyp(JUG.x - q.x, JUG.z - q.z); const v = d > 8 ? V * 3 : V * 1.3;
      if (d < 60) { const r = va(tx, tz, v, dt, 1.1); if (r === 2) q.yaw += cl(angD(q.yaw, Math.atan2(JUG.x - q.x, JUG.z - q.z)), -dt * 3, dt * 3); else { an = r; vel = v / V * .75; } } else q.sigue = 0;
      if (q.sigue <= 0) { q.i = 0; q.esp = 1; } }
    else { const P = f >= 1 ? HERIDO : RONDA; if (q.esp > 0) q.esp -= dt; else { const [a, b] = P[q.i % P.length], r = va(a, b, V, dt, .45); if (r === 2) { q.i++; q.esp = f >= 1 && a > 20 ? ra(11, 18) : ra(3, 8); } else { an = r; if (!r) q.i++; } } }
    if (q.ladra > 0 && (q.voz -= dt) <= 0) { q.ladra--; q.voz = ra(.5, .8); fauSon(['a_perro1', 'a_perro2', 'a_perro3', 'a_perro4'], q.x, q.y + .5, q.z, .85); }
    q.y = suelo(q.x, q.z, q.y + .5); const cer = hyp(q.x - CAM.position.x, q.z - CAM.position.z) < 90; g.visible = cer && !an; h.visible = cer && !!an; if (h.mix) h.mix.timeScale = vel;
    const m = an ? h : g; m.position.set(q.x, q.y, q.z); m.rotation.y = q.yaw;
  });
}
/* ------------------------------------------------------------------ carpinchos: pastan en la barranca; con un tiro o si te les vas encima, se tiran al río y se van nadando */
function fauCarpincho(x, z, ry, s) {
  if (!ORI.on.k_carpincho) return; const g = animal('k_carpincho', soloGiros('k_carpincho', 'capybara_skeleton|idle')), h = animal('k_carpincho', soloGiros('k_carpincho', 'capybara_skeleton|walk_cycle'));
  /* el pelaje del original se ve rosado con la luz del alba: se lo lleva a pardo, en una copia propia del material (los de la misión II no cambian) */
  let pardo; for (const m of [g, h]) { m.scale.setScalar(s); m.traverse((o) => { if (!o.isMesh) return; o.castShadow = true; if (!pardo) { const b = o.material; pardo = b.clone(); pardo.onBeforeCompile = b.onBeforeCompile; pardo.customProgramCacheKey = b.customProgramCacheKey; pardo.color.r *= .88; pardo.color.g *= .7; pardo.color.b *= .5; } o.material = pardo; }); MUN.g.add(m); }
  const q = { visto: FAU.n, x, z, y: MUN.alt(x, z), yaw: ry, e: 0, t: 0 }; (FAU.L.carp = FAU.L.carp || []).push(q);
  MUN.anim.push((t, dt) => {
    if (q.e === 3) return;
    if (!q.e && (fauOye(q, q.x, q.z, 75) || fauCerca(q.x, q.z, JUG.ag > .5 ? 4.5 : 8))) { q.e = 1; q.t = ra(.05, .7); fauSon(['a_carpincho1', 'a_carpincho2', 'a_carpincho3'], q.x, q.y + .5, q.z, .8); }
    if (q.e === 1 && (q.t -= dt) <= 0) q.e = 2;
    if (q.e === 2) { /* al agua: derecho al centro del río, desviado del ruido */
      const sur = q.z > MUN.rioZ(q.x), w = Math.atan2(cl(q.x - FAU.x, -8, 8), sur ? -12 : 12); q.yaw += cl(angD(q.yaw, w), -dt * 6, dt * 6); const hondo = q.y < MUN.nivel + .05, v = hondo ? 1.1 : 3.2;
      q.x += Math.sin(q.yaw) * v * dt; q.z += Math.cos(q.yaw) * v * dt; const piso = MUN.alt(q.x, q.z), nado = MUN.nivel - .36 * s;
      if (piso < nado) { if (!q.mojado) { q.mojado = 1; q.t = 0; fauSalpica(q.x, q.z, 1); } q.t += dt; q.y = nado - Math.max(0, q.t - 3.5) * .16; if (R() < dt * 6) FX.h.pon(q.x, MUN.nivel + .06, q.z, ra(-.4, .4), .12, ra(-.4, .4), .9, .08, .7, 0xaab4ae, .3, -.3); if (q.t > 6) q.e = 3; } else q.y = piso;
    } else q.y = MUN.alt(q.x, q.z);
    const an = q.e === 2, ver = q.e !== 3 && hyp(q.x - CAM.position.x, q.z - CAM.position.z) < 85; g.visible = ver && !an; h.visible = ver && an; if (h.mix) h.mix.timeScale = q.mojado ? 1 : 2.6; const m = an ? h : g; m.position.set(q.x, q.y, q.z); m.rotation.y = q.yaw;
  });
}
/* ------------------------------------------------------------------ yacarés: asoleándose a medio cuerpo; si los molestan se deslizan y quedan los ojos un momento */
function fauYacare(x, dz, ry) {
  if (!ORI.on.k_yacare) return; const g = animal('k_yacare'), z = orilla(x, dz, .1); g.rotation.order = 'YXZ'; g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); MUN.g.add(g);
  const q = { visto: FAU.n, x, z, y: MUN.alt(x, z) - .02, yaw: ry, e: 0, t: 0 }; (FAU.L.yac = FAU.L.yac || []).push(q); g.position.set(x, q.y, z); g.rotation.y = ry;
  MUN.anim.push((t, dt) => {
    if (q.e === 3) return; const ver = hyp(q.x - CAM.position.x, q.z - CAM.position.z) < 95; g.visible = ver;
    if (!q.e) { if (fauOye(q, q.x, q.z, 65) || fauCerca(q.x, q.z, JUG.ag > .5 ? 4 : 7)) { q.e = 1; q.t = 0; fauSon(['a_yacare1', 'a_yacare2'], q.x, q.y + .3, q.z, .8); } else if (ver) g.scale.y = 1 + Math.sin(t * .9 + x) * .025; return; }
    q.t += dt; if (q.t < .5) return; /* gira hacia el agua y se desliza */
    const w = dz > 0 ? PI : 0; q.yaw += cl(angD(q.yaw, w), -dt * 1.7, dt * 1.7); const v = Math.min(1.5, (q.t - .5) * 1.4) * cl(1.2 - Math.abs(angD(q.yaw, w)), .2, 1); q.x += Math.sin(q.yaw) * v * dt; q.z += Math.cos(q.yaw) * v * dt;
    const piso = MUN.alt(q.x, q.z), flota = MUN.nivel - .17; if (piso < flota) { if (!q.mojado) { q.mojado = q.t; fauSalpica(q.x, q.z, .8); } q.y += cl(flota - Math.max(0, q.t - q.mojado - 4) * .12 - q.y, -dt * .5, dt * .5); if (q.t - q.mojado > 7.5) { q.e = 3; g.visible = false; } else if (R() < dt * 4) FX.h.pon(q.x, MUN.nivel + .06, q.z, ra(-.2, .2), .08, ra(-.2, .2), 1.1, .1, .8, 0xaab4ae, .26, -.2); } else q.y = piso - .02;
    g.position.set(q.x, q.y, q.z); g.rotation.set(!q.mojado ? .06 : 0, q.yaw, Math.sin(q.t * 5) * .03);
  });
}
/* ------------------------------------------------------------------ garzas blancas en el bajo: quietas en una pata; con un tiro o al arrimarse, levantan vuelo río abajo */
const FAU_B = 0xe6e8e2, FAU_N = 0x2c2a26, FAU_P = 0xd8a030;
let FAU_GZ = null;
function fauGarzaPiezas() {
  if (FAU_GZ) return FAU_GZ; const e = new T.IcosahedronGeometry(.5, 1), c = new T.CylinderGeometry(.5, .5, 1, 5), pico = new T.ConeGeometry(.5, 1, 5);
  const cuerpo = [[e, FAU_B, 0, .66, -.02, -.22, 0, 0, .2, .22, .46], [e, FAU_B, 0, .64, -.25, -.45, 0, 0, .09, .08, .26]];
  const cuello = [[c, FAU_B, 0, .8, .19, .75, 0, 0, .07, .24, .07], [c, FAU_B, 0, .96, .22, -.25, 0, 0, .055, .2, .055], [e, FAU_B, 0, 1.07, .22, 0, 0, 0, .09, .085, .13], [pico, FAU_P, 0, 1.06, .34, HP + .08, 0, 0, .035, .18, .035]];
  const patas = [-1, 1].flatMap((k) => [[c, FAU_N, k * .045, .28, .02, k * .05, 0, 0, .022, .58, .022], [c, FAU_P, k * .045, .012, .06, HP, 0, 0, .02, .12, .02]]);
  const patasV = [-1, 1].map((k) => [c, FAU_N, k * .045, .6, -.52, HP - .06, 0, 0, .022, .5, .022]);
  /* ala: dos tramos planos con la punta oscura apenas */
  const ala = (k) => { const P = [], C = [], col = new T.Color(); const tri = (hex, ...v) => { col.setHex(hex); for (const p of v) { P.push(p[0] * k, p[1], p[2]); C.push(col.r, col.g, col.b); } };
    const a = [.06, 0, .14], b = [.06, 0, -.14], m = [.42, .02, .13], n = [.42, .02, -.16], o = [.8, 0, -.06], p = [.62, 0, -.2]; tri(FAU_B, a, m, b); tri(FAU_B, b, m, n); tri(FAU_B, m, o, n); tri(0xd4d6d0, n, o, p);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; };
  return FAU_GZ = { pie: cuerpo.concat(cuello, patas), vuela: cuerpo.concat(cuello, patasV), alas: [ala(-1), ala(1)], mat: new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x1c1e22 }) };
}
function fauGarza(x, dz, ry) {
  const P = fauGarzaPiezas(), z = orilla(x, dz, -.22), y = MUN.alt(x, z) - .02, pie = meshU(P.pie), vu = new T.Group(); vu.add(meshU(P.vuela)); const alas = P.alas.map((g, i) => { const m = new T.Mesh(g, P.mat); m.position.set(i ? .05 : -.05, .72, 0); vu.add(m); return m; });
  pie.position.set(x, y, z); pie.rotation.y = ry; vu.visible = false; MUN.g.add(pie, vu);
  const q = { visto: FAU.n, x, y, z, e: 0, t: 0, yaw: ry, f: R() * 6 }; (FAU.L.garza = FAU.L.garza || []).push(q);
  MUN.anim.push((t, dt) => {
    if (q.e === 3) return;
    if (!q.e) { pie.visible = hyp(q.x - CAM.position.x, q.z - CAM.position.z) < 120; if (fauOye(q, q.x, q.z, 70) || fauCerca(q.x, q.z, JUG.ag > .5 ? 9 : 17)) { q.e = 1; q.t = -ra(0, .5); } else pie.rotation.y = ry + Math.sin(t * .17 + q.f) ** 5 * .5; return; }
    q.t += dt; if (q.t < 0) return;
    if (q.e === 1) { q.e = 2; pie.visible = false; vu.visible = true; const ax = fauCerca(q.x, q.z, 40) ? JUG.x : FAU.x; q.meta = (q.x > ax ? HP : -HP) + ra(-.3, .3); fauAleteo(q.x, q.y + 1, q.z, 1.1, 1); if (R() < .7) fauSalpica(q.x, q.z, .4); }
    q.yaw += cl(angD(q.yaw, q.meta), -dt * 1.4, dt * 1.4); const v = Math.min(8.5, 2 + q.t * 3.5); q.x += Math.sin(q.yaw) * v * dt; q.z += Math.cos(q.yaw) * v * dt + (MUN.rioZ(q.x) - q.z) * Math.min(1, dt * .25); q.y += cl(2.6 - q.t * .16, .25, 2.4) * dt;
    const bat = Math.sin(t * 9 + q.f); vu.position.set(q.x, q.y + bat * -.04, q.z); vu.rotation.set(-.12, q.yaw, 0, 'YXZ'); alas[0].rotation.z = -bat * .85 - .1; alas[1].rotation.z = bat * .85 + .1;
    if (q.t > 22 || hyp(q.x - CAM.position.x, q.z - CAM.position.z) > 190) { q.e = 3; vu.visible = false; }
  });
}
/* ------------------------------------------------------------------ bandadas y murciélagos: cada grupo es una sola malla de tres triángulos por animal */
function fauAves(n, col) {
  const P = new Float32Array(n * 27), g = new T.BufferGeometry(), at = new T.BufferAttribute(P, 3); at.setUsage(T.DynamicDrawUsage); g.setAttribute('position', at); g.propia = 1;
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); m.frustumCulled = false; m.visible = false; MUN.g.add(m); return { m, P, at };
}
/* escribe el animal i: en (x,y,z) mirando yaw, envergadura e, alas en a (radianes) */
function fauPon(P, i, x, y, z, yaw, e, a) {
  const s = Math.sin(yaw), c = Math.cos(yaw), w = Math.cos(a) * e, h = Math.sin(a) * e; let k = i * 27;
  const v = (l, u, f) => { P[k++] = x + c * l + s * f; P[k++] = y + u; P[k++] = z - s * l + c * f; };
  v(0, 0, e * .34); v(0, 0, -e * .22); v(-w, h, -e * .16); v(0, 0, e * .34); v(w, h, -e * .16); v(0, 0, -e * .22); v(-e * .09, 0, -e * .1); v(e * .09, 0, -e * .1); v(0, 0, -e * .55);
}
/* pájaros posados en el juncal o el pajonal (no se ven): al primer estampido cercano salen todos */
function fauBandada(x, z, n0) {
  const n = Math.round(n0 * [.55, .8, 1][CAL.v]), M = fauAves(n, 0x2a241e), B = Array.from({ length: n }, () => ({})); const q = { visto: FAU.n, x, z, e: 0, t: 0 }; (FAU.L.banda = FAU.L.banda || []).push(q);
  MUN.anim.push((t, dt) => {
    if (q.e === 2) return;
    if (!q.e) { if (!(fauOye(q, x, z, 70) || fauCerca(x, z, JUG.ag > .5 ? 5 : 9))) return; q.e = 1; q.t = 0; M.m.visible = true; const ax = fauCerca(x, z, 45) ? JUG.x : FAU.x, az = fauCerca(x, z, 45) ? JUG.z : FAU.z, huye = Math.atan2(x - ax, z - az);
      for (const b of B) { b.x = x + ra(-3.5, 3.5); b.z = z + ra(-2.5, 2.5); b.y = MUN.alt(b.x, b.z) + ra(.2, .9); const w = huye + ra(-1.45, 1.45), v = ra(3.5, 7); b.vx = Math.sin(w) * v; b.vz = Math.cos(w) * v; b.vy = ra(4.5, 7.5); b.t = -ra(0, .9) * R(); b.f = R() * 6; b.w = ra(17, 24); }
      fauAleteo(x, MUN.alt(x, z) + 1, z, 1.3); if (CAL.v > 0) lateral((function* () { yield .35; fauAleteo(x, MUN.alt(x, z) + 4, z, .8); })()); }
    q.t += dt; for (let i = 0; i < n; i++) { const b = B[i]; b.t += dt; if (b.t < 0) { fauPon(M.P, i, b.x, -50, b.z, 0, 0, 0); continue; } b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; b.vy += (1 - b.vy) * dt * .4; fauPon(M.P, i, b.x + Math.sin(t * 1.7 + b.f) * .4, b.y, b.z, Math.atan2(b.vx, b.vz), .55 * cl(b.t * 6, .3, 1) * cl((11 - q.t) / 2, 0, 1), Math.sin(t * b.w + b.f) * .9); }
    M.at.needsUpdate = true; if (q.t > 11) { q.e = 2; M.m.visible = false; }
  });
}
/* murciélagos sobre los faroles y el camino mientras es de noche; con la primera luz suben y se van al monte */
function fauMurcielagos(L) {
  const n = [3, 5, 7][CAL.v] * L.length, M = fauAves(n, 0x100e12), B = Array.from({ length: n }, (_, i) => { const [x, y, z] = L[i % L.length]; return { cx: x, cy: y, cz: z, a: R() * 6, w: ra(1.1, 2.2) * (i % 2 ? 1 : -1), r: ra(1.4, 4.5), f: R() * 6, sube: 0 }; });
  MUN.anim.push((t, dt) => {
    const dia = PUE_E.k > .4; let hay = 0;
    for (let i = 0; i < n; i++) { const b = B[i]; if (dia) b.sube += dt * ra(.6, 1.2); const cx = b.cx - CAM.position.x, cz = b.cz - CAM.position.z; if (b.sube > 16 || cx * cx + cz * cz > 3600) { fauPon(M.P, i, 0, -50, 0, 0, 0, 0); continue; } hay = 1;
      b.a += b.w * dt * (1 + Math.sin(t * 2.3 + b.f) * .5); const r = b.r * (1 + .45 * Math.sin(t * 1.3 + b.f * 2)) + b.sube, x = b.cx + Math.cos(b.a) * r, z = b.cz + Math.sin(b.a) * r * .8, y = b.cy + Math.sin(t * 3.1 + b.f) * .6 + Math.sin(t * 7.7 + b.f) * .22 + b.sube;
      fauPon(M.P, i, x, y, z, Math.atan2(-Math.sin(b.a) * b.w, Math.cos(b.a) * b.w), .2, Math.sin(t * 27 + b.f) * 1.05); }
    M.m.visible = !!hay; if (hay) M.at.needsUpdate = true;
  });
}
/* cascarudos y polillas dando vueltas a los faroles: una sola nube de puntos */
function fauBichos(L) {
  const por = [6, 10, 15][CAL.v], n = por * L.length, P = new Float32Array(n * 3), g = new T.BufferGeometry(), at = new T.BufferAttribute(P, 3); at.setUsage(T.DynamicDrawUsage); g.setAttribute('position', at); g.propia = 1;
  const B = Array.from({ length: n }, () => [R() * 6, ra(2.5, 7) * (R() < .5 ? -1 : 1), ra(.09, .5), ra(-.28, .22), R() * 6]), mt = new T.PointsMaterial({ map: LIENZO.pue_brillo, color: 0xffe6b8, size: .115, transparent: true, depthWrite: false }), pts = new T.Points(g, mt); pts.frustumCulled = false; MUN.g.add(pts);
  MUN.anim.push((t, dt) => {
    const k = cl((.62 - PUE_E.k) * 4, 0, 1); let cerca = 0; if (k > 0) for (let j = 0; j < L.length; j++) if (hyp(L[j][0] - CAM.position.x, L[j][2] - CAM.position.z) < 32) cerca = 1; pts.visible = !!cerca; if (!cerca) return; mt.opacity = k * .95;
    for (let i = 0; i < n; i++) { const b = B[i], F = L[i / por | 0], a = b[0] + t * b[1], r = b[2] * (.7 + .3 * Math.sin(t * 5.1 + b[4])); P[i * 3] = F[0] + Math.cos(a) * r + Math.sin(t * 13 + b[4]) * .03; P[i * 3 + 1] = F[1] + b[3] + Math.sin(t * 6.3 + b[4]) * .09; P[i * 3 + 2] = F[2] + Math.sin(a) * r; } at.needsUpdate = true;
  });
}
/* ------------------------------------------------------------------ lo que se arma al cargar el mapa del puesto */
VIDA.puesto = function () {
  FAU.L = {};
  for (const [x, z, r] of [[12, -19, .8], [17, -22, 2.4], [20.5, -17.5, 4]]) fauVaca(x, z, r, ra(.95, 1.05));
  fauPerro();
  /* a los costados del embarque, donde se abre el juncal: se ven bajando la barranca y desde las canoas */
  for (const [x, dz, r, k, h] of [[6.5, 1, 2.4, 1.05, .3], [8.4, 1, 3.5, .9, .4], [7.8, 1, 1.6, .6, .7], [-12, 1, 2, 1, .3], [-14, 1, 4, .72, .45], [8, -1, .6, 1, .3]]) { const [X, Z] = fauClaro(x, dz, h); fauCarpincho(X, Z, dz < 0 ? r - PI : r, k); }
  for (const [x, dz, r] of [[11, 1, PI + .7], [-20, 1, PI - 1.1], [-10, -1, -.5]]) { const [X] = fauClaro(x, dz, .1); fauYacare(X, dz, r); }
  for (const [x, dz, r] of [[3, 1, 1.9], [-9, 1, -2.2], [5, -1, -1.3]]) { const [X] = fauClaro(x, dz, -.22); fauGarza(X, dz, r); }
  fauBandada(-17, orilla(-17, 1, .6), 24); fauBandada(27, orilla(27, 1, .5), 14); fauBandada(38, -24, 14); fauBandada(-8, 70, 12);
  const H = MUN.alt(-6, 2) + .08, G = MUN.alt(24, 6) + .08, F = [[-1.4, H + 2.03, 8], [19.25, G + 2.13, 8.2], [-2.2, H + .74, .4], [.9, MUN.alt(.9, 13) + 1.25, 13], [-14.2, MUN.alt(-14.2, 10.6) + 1.6, 10.6]];
  fauBichos(F); fauMurcielagos([[-1.4, H + 3.6, 9.5], [18, G + 4, 9], [5, 5.5, 52]]);
};
/* ------------------------------------------------------------------ el caballo grande, de lejos: las nueve mallas fundidas en dos y con la cuarta parte de triángulos.
   Los mismos huesos y la misma piel: solo se juntan los vértices que a esa distancia caen en el mismo punto de pantalla */
const FAU_CAB = new Map();
function fauFunde(mallas, color, lado, uv = 24) {
  const P = [], N = [], U = [], C = [], SI = [], SW = [], I = [], M = new Map(), V = new Map(); /* V: el vértice que representa a cada celda. Los dos lados de una costura del desplegado usan el mismo, si no se abre una raja */
  mallas.forEach((o, mi) => { const g = o.geometry, A = g.attributes, ix = g.index ? g.index.array : null, n = ix ? ix.length : A.position.count, col = o.material.color, v = [0, 0, 0];
    for (let t = 0; t < n; t += 3) { for (let j = 0; j < 3; j++) { const i = ix ? ix[t + j] : t + j, x = A.position.getX(i), y = A.position.getY(i), z = A.position.getZ(i); const cel = mi + ':' + Math.round(x / lado) + ',' + Math.round(y / lado) + ',' + Math.round(z / lado), key = cel + (color ? '' : ',' + Math.round(A.uv.getX(i) * uv) + ',' + Math.round(A.uv.getY(i) * uv));
        let q = M.get(key); if (q === undefined) { q = P.length / 3; M.set(key, q); let e = V.get(cel); if (e === undefined) V.set(cel, e = i); P.push(A.position.getX(e), A.position.getY(e), A.position.getZ(e)); N.push(A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)); if (color) C.push(col.r, col.g, col.b); else U.push(A.uv.getX(i), A.uv.getY(i)); SI.push(A.skinIndex.getX(e), A.skinIndex.getY(e), A.skinIndex.getZ(e), A.skinIndex.getW(e)); const w = [A.skinWeight.getX(e), A.skinWeight.getY(e), A.skinWeight.getZ(e), A.skinWeight.getW(e)], W = w[0] + w[1] + w[2] + w[3] || 1; /* los pesos de la mula vienen en enteros: acá se llevan a sumar 1 */ SW.push(w[0] / W, w[1] / W, w[2] / W, w[3] / W); } v[j] = q; }
      if (v[0] !== v[1] && v[1] !== v[2] && v[0] !== v[2]) I.push(v[0], v[1], v[2]); } });
  const g = new T.BufferGeometry(), F = (a, k) => new T.Float32BufferAttribute(a, k); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', F(N, 3)); if (color) g.setAttribute('color', F(C, 3)); else g.setAttribute('uv', F(U, 2)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', F(SW, 4)); g.setIndex(I); g.computeBoundingSphere();
  const b = (color ? mallas[0] : mallas.reduce((a, q) => q.geometry.attributes.position.count > a.geometry.attributes.position.count ? q : a)).material, m = b.clone(); /* el material de la malla más grande: el pelo */ m.onBeforeCompile = b.onBeforeCompile; m.customProgramCacheKey = b.customProgramCacheKey; if (b.defines) m.defines = Object.assign({}, b.defines); if (color) { m.color.setRGB(1, 1, 1); m.vertexColors = true; } return { g, m };
}
function fauCaballoLejos(h) {
  const L = []; h.g.traverse((o) => { if (o.isSkinnedMesh) L.push(o); }); if (L.length < 5) return; const lisas = L.filter((o) => !o.material.map), pint = L.filter((o) => o.material.map);
  /* solo si todas las pintadas comparten la imagen y todas cuelgan igual: si el modelo cambia, queda el de siempre */
  if (pint.some((o) => o.material.map.image !== pint[0].material.map.image) || L.some((o) => o.parent !== L[0].parent || !o.geometry.attributes.uv)) return;
  /* cada pelaje tiñe el cuero en un material propio: la copia fundida se guarda por colores */
  const id = L[0].geometry.uuid; let G = FAU_CAB.get(id); if (!G) { if (FAU_CAB.size > 2) FAU_CAB.delete(FAU_CAB.keys().next().value); /* caballo y mula a la vez, cada uno con lo suyo */ FAU_CAB.set(id, G = new Map()); } const clave = L.map((o) => (o.material.pelaje || o.material.color).getHexString()).join(); let F = G.get(clave);
  if (!F) { const c = new T.Box3(), b = new T.Box3(); for (const o of L) { o.geometry.computeBoundingBox(); c.union(b.copy(o.geometry.boundingBox)); } const lado = Math.max(c.max.x - c.min.x, c.max.y - c.min.y, c.max.z - c.min.z) / (h.mu ? 60 : 72); G.set(clave, F = [lisas.length && fauFunde(lisas, 1, lado), pint.length && fauFunde(pint, 0, lado, h.mu ? 14 : 24)].filter(Boolean)); }
  const B = F.map((q) => { const s = new T.SkinnedMesh(q.g, q.m), o = L[0]; s.position.copy(o.position); s.quaternion.copy(o.quaternion); s.scale.copy(o.scale); s.bind(o.skeleton, o.bindMatrix); s.frustumCulled = false; s.castShadow = o.castShadow; s.receiveShadow = o.receiveShadow; s.visible = false; o.parent.add(s); return s; });
  let lejos = false; MUN.anim.push(() => { const d = CAM.position.distanceTo(h.g.position) * (CAM.fov / 68), r = [14, 21, 28][CAL.v], l = d > (lejos ? r - 1.5 : r); if (l === lejos) return; lejos = l; for (const o of L) o.visible = !l; for (const s of B) s.visible = l; });
}
{ const m0 = mula; mula = function (...a) { const h = m0.apply(this, a); if (h && h.g) fauCaballoLejos(h); return h; }; }
