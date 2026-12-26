/* EL VICKERS, SEGÚN EL VIDEO DE MUESTRA · sonidos propios (tools/vickers_audio.py: ocho disparos, ralentí, marcha, acelerada y orugas) y lo que el video muestra del arma y del casco:
   las vainas salen por debajo del arma, caen en cascada, golpean la chapa, ruedan hacia el borde y terminan en el suelo; el humo de la ráfaga se junta contra el escudo; al arrancar,
   primero tose el escape y recién después se mueve. Vale para todo 'vk34'. Si el banco de sonidos no bajó, suena como antes. */
'use strict';
const VKV = (() => {
  const M = { L: {}, va: [], u: 0, malla: null, n: 0, tiros: 0 }, N = [24, 44, 70], BUC = ['vk_ral', 'vk_marcha', 'vk_oruga'];
  for (let i = 1; i < 9; i++) SON_DB['mg_vk' + i] = 5;
  const listo = () => BUC.map(SON.hay).every(Boolean);
  /* ---------------- vainas: una malla con copias; primero en el aire, después sobre el casco (se mueven con él) y al final en el suelo */
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), eu = new T.Euler(), p3 = new T.Vector3(), u3 = new T.Vector3(1, 1, 1), n3 = new T.Vector3();
  const malla = () => { if (M.malla && M.malla.parent === MUN.g) return M.malla; const g = new T.CylinderGeometry(.0078, .0092, .068, 6); /* apenas mayores que las de verdad: en el teléfono, a seis metros, si no se pierden */ M.malla = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: 0xb98f4a, metalness: .4, roughness: .3, emissive: 0x1a1104 }), N[2]); M.malla.frustumCulled = false; M.malla.count = 0; M.va = []; M.u = 0; MUN.g.add(M.malla); return M.malla; };
  const suelta = (v) => {
    malla(); if (v.p.cerca) relieve(v); const a = v.p.arma; a.updateWorldMatrix(true, false); p3.set(ra(.02, .06), -.08, .27); a.localToWorld(p3); const s = Math.sin(v.yaw), c = Math.cos(v.yaw), lado = 1 /* a la izquierda del arma, como en el video */, k = ra(.45, 1.05) * lado, fr = ra(.05, .4);
    M.va[M.u] = { x: p3.x, y: p3.y, z: p3.z, vx: c * k + s * (v.v + fr), vy: ra(-.1, .35), vz: -s * k + c * (v.v + fr), r: [R() * 6, R() * 6, R() * 6], w: [ra(-14, 14), ra(-9, 9), ra(-14, 14)], t: 0, v: null, bo: 0, de: v, gy: v.y }; M.u = (M.u + 1) % N[CAL.v];
  };
  const tin = (o, v) => { if (hyp(o.x - CAM.position.x, o.z - CAM.position.z) < 14 && RELOJ - (M.tin || -9) > .11) { M.tin = RELOJ; SON.en(R() < .8 ? 'vaina' + (1 + (R() * 4 | 0)) : 'exmetal', o.x, o.y, o.z, .16 * v, .2); } };
  /* relieve del casco visto de arriba, sacado una sola vez de la malla del autor: altura cada 6 cm */
  const PA = .06, GX = 40, GZ = 68; let H = null;
  const relieve = (v) => { if (H) return H; H = new Float32Array(GX * GZ).fill(-1); const P = v.p; P.casco.updateWorldMatrix(true, true); const inv = new T.Matrix4().copy(P.casco.matrixWorld).invert(), L = [new T.Vector3(), new T.Vector3(), new T.Vector3()], M4 = new T.Matrix4();
    P.cerca.traverse((o) => { if (!o.isMesh || o.geometry.type === 'PlaneGeometry') return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count; M4.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < n; i += 3) { for (let k = 0; k < 3; k++) { const j = ix ? ix.getX(i + k) : i + k; L[k].set(p.getX(j), p.getY(j), p.getZ(j)).applyMatrix4(M4); } const [A, B, C] = L, d = (B.z - C.z) * (A.x - C.x) + (C.x - B.x) * (A.z - C.z); if (Math.abs(d) < 1e-7) continue;
      const i0 = Math.max(0, Math.floor(Math.min(A.x, B.x, C.x) / PA + GX / 2)), i1 = Math.min(GX - 1, Math.ceil(Math.max(A.x, B.x, C.x) / PA + GX / 2)), j0 = Math.max(0, Math.floor(Math.min(A.z, B.z, C.z) / PA + GZ / 2)), j1 = Math.min(GZ - 1, Math.ceil(Math.max(A.z, B.z, C.z) / PA + GZ / 2));
      for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) { const x = (q + .5 - GX / 2) * PA, z = (j + .5 - GZ / 2) * PA, a = ((B.z - C.z) * (x - C.x) + (C.x - B.x) * (z - C.z)) / d, b = ((C.z - A.z) * (x - C.x) + (A.x - C.x) * (z - C.z)) / d; if (a < -.01 || b < -.01 || a + b > 1.01) continue; const y = a * A.y + b * B.y + (1 - a - b) * C.y, k = j * GX + q; if (y > H[k] && y < 1.5) H[k] = y; } } }); return H; };
  const alto = (x, z) => { const i = Math.floor(x / PA + GX / 2), j = Math.floor(z / PA + GZ / 2); return i < 0 || j < 0 || i >= GX || j >= GZ ? -1 : H[j * GX + i]; };
  const vainas = (dt) => {
    if (M.flash > 0) { M.flash -= dt; FX.luz.intensity *= Math.exp(-dt * 22); } if (!M.malla || M.malla.parent !== MUN.g) return; let u = 0;
    for (const o of M.va) { if (!o || o.t > 26) continue; o.t += dt;
      if (o.v) { /* apoyada en la chapa: la pendiente y la trepidación la corren; donde la chapa baja, vuelve a caer */ const v = o.v, y0 = alto(o.lx, o.lz), q = v.sp || { p: 0, r: 0 }, s = Math.sin(v.yaw), c = Math.cos(v.yaw), px = alto(o.lx + PA, o.lz), nx = alto(o.lx - PA, o.lz), pz = alto(o.lx, o.lz + PA), nz = alto(o.lx, o.lz - PA), tr = v.est === 'abandonado' ? 0 : .05 + Math.abs(v.v) * .09;
        const gx = cl((nx < 0 ? y0 : nx) - (px < 0 ? y0 : px), -.05, .05), gz = cl((nz < 0 ? y0 : nz) - (pz < 0 ? y0 : pz), -.05, .05); o.vl += (gx * 38 + sgn(o.lx || 1) * tr) * dt; o.vf += gz * 38 * dt; const f = Math.exp(-dt * 2.2); o.vl *= f; o.vf *= f;
        const X = o.lx + o.vl * dt, Z = o.lz + o.vf * dt, y1 = alto(X, Z), w = hyp(o.vl, o.vf); if (y1 > y0 + .035) { o.vl *= -.3; o.vf *= -.3; } else { o.lx = X; o.lz = Z; } if (w > .02) { o.r[1] = Math.atan2(-o.vf, o.vl) + HP; o.r[0] += w * dt / .0075; }
        const h = Math.max(y1, 0); o.x = v.x + c * o.lx + s * o.lz; o.z = v.z - s * o.lx + c * o.lz; o.y = v.y + (y1 > y0 + .035 ? y0 : h > y0 - .035 ? h : y0) + .009 - o.lx * q.r - o.lz * (q.p * 1.15 + (v.cab || 0));
        if (y1 < y0 - .035) { o.v = null; o.bo = 1; o.vx = c * o.vl + s * (o.vf + v.v); o.vz = -s * o.vl + c * (o.vf + v.v); o.vy = 0; o.w = [ra(-9, 9), 0, ra(-9, 9)]; } }
      else if (!o.quieta) { o.vy -= 9.8 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; for (let i = 0; i < 3; i++) o.r[i] += o.w[i] * dt;
        const v = o.de; if (o.vy < 0 && v.p.cerca && o.y < v.y + 1.6) { const s = Math.sin(v.yaw), c = Math.cos(v.yaw), X = o.x - v.x, Z = o.z - v.z, lx = X * c - Z * s, lz = X * s + Z * c, h = alto(lx, lz); if (h > 0 && o.y < v.y + h + .01 && o.y > v.y + h - .22) { o.y = v.y + h + .012; if (o.bo++ < 1) { tin(o, 1); o.vy = ra(.4, .9); o.vx += c * ra(-.25, .4); o.vz -= s * ra(-.25, .4); } else { o.v = v; o.lx = lx; o.lz = lz; o.vl = ((o.vx - s * v.v) * c - (o.vz - c * v.v) * s) * .5; o.vf = ((o.vx - s * v.v) * s + (o.vz - c * v.v) * c) * .5; o.r[2] = HP; } } }
        if (!o.v) { const y = suelo(o.x, o.z, o.gy + .2) + .008; if (o.y < y) { o.y = y; if (o.vy < -1.2 && !o.pi) { o.pi = 1; tin(o, .8); o.vy *= -.22; o.vx *= .4; o.vz *= .4; } else { o.quieta = 1; o.r[0] = 0; o.r[2] = HP; } } } }
      if (hyp(o.x - CAM.position.x, o.z - CAM.position.z) > 45) continue; m4.compose(p3.set(o.x, o.y, o.z), q4.setFromEuler(eu.set(o.r[0], o.r[1], o.r[2], 'YZX')), u3.setScalar(o.t > 25 ? 26 - o.t : 1)); M.malla.setMatrixAt(u++, m4); if (u >= N[2]) break; }
    M.malla.count = u; M.malla.visible = u > 0; if (u) M.malla.instanceMatrix.needsUpdate = true;
  };
  /* ---------------- el tiro: lo cuenta la cinta, así vale para el jugador, los compañeros y cualquier otro que use el tanque */
  const tiro = (v) => {
    M.tiros++; const d = hyp(v.x - CAM.position.x, v.z - CAM.position.z); if (!v.p.arma || !v.p.casco || d > 60) return; if (d < 40) suelta(v); v.cali = Math.min(1, (v.cali || 0) + .035);
    /* el fogonazo pinta la chapa y la tierra de adelante */ const B = bocaV(v, _vb); if (d < 45 && FX.luz.intensity < 1.5) { FX.luz.position.copy(B); FX.luz.intensity = 1.5; M.flash = .3; }
    if (M.tiros % 3 === 0) { p3.set(ra(-.1, .1), .02, .16); v.p.arma.localToWorld(p3); FX.h.pon(p3.x, p3.y, p3.z, Math.cos(v.yaw) * .25 + Math.sin(v.yaw) * v.v * .8, .34, -Math.sin(v.yaw) * .25 + Math.cos(v.yaw) * v.v * .8, ra(.9, 1.5), .08, .5 + .3 * v.cali, 0xb9bcbc, .14 + .14 * v.cali, 0, .8); }
  };
  { const t0 = TV.vk34.tira; TV.vk34.tira = function (v, dt, jug) { const b = v.tam.b; t0(v, dt, jug); v.cali = (v.cali || 0) * Math.exp(-dt * .25); if (v.tam.b === b - 1) tiro(v); }; TV.vk34.mgS = 'mg_vk'; }
  /* ---------------- motor y orugas de los dos más cercanos */
  const nodo = (k, n, vol, rate, v, lp) => { const q = SON.nodo(); if (!q) return; let h = M.L[k]; const t = q.C.currentTime;
    if (vol < .004) { if (!h) return; h.g.gain.setTargetAtTime(0, t, .15); if (h.m === undefined) h.m = RELOJ; else if (RELOJ - h.m > 1.5 || RELOJ < h.m) { try { h.s.stop(); } catch (e) { } h.g.disconnect(); delete M.L[k]; } return; }
    if (!h) { const b = SON.muestra(n); if (!b) return; const C = q.C; h = M.L[k] = { s: C.createBufferSource(), f: C.createBiquadFilter(), g: C.createGain(), p: C.createStereoPanner ? C.createStereoPanner() : null }; h.s.buffer = b; h.s.loop = true; h.f.type = 'lowpass'; h.g.gain.value = 0; h.s.connect(h.f); h.f.connect(h.g); if (h.p) { h.g.connect(h.p); h.p.connect(q.E); } else h.g.connect(q.E); h.s.start(0, R() * b.duration); }
    delete h.m; h.g.gain.setTargetAtTime(vol, t, .1); h.s.playbackRate.setTargetAtTime(rate, t, .14); h.f.frequency.setTargetAtTime(lp, t, .1); if (h.p) { const dx = v.x - CAM.position.x, dz = v.z - CAM.position.z, d = hyp(dx, dz) || 1, a = CAM.rotation.y; h.p.pan.setTargetAtTime(d < 1.5 ? 0 : cl((dx * Math.cos(a) - dz * Math.sin(a)) / d, -1, 1) * Math.min(.8, d / 6), t, .1); }
  };
  const motores = (dt) => {
    const ok = listo(), P = VEH.filter((v) => v.tipo === 'vk34'); let L = [];
    for (const v of P) { v.vkd = hyp(v.x - CAM.position.x, v.z - CAM.position.z); const a = (Math.abs(v.v) - Math.abs(v.vkA === undefined ? v.v : v.vkA)) / Math.max(dt, .001); v.vkA = v.v; v.gas = (v.gas || 0) + (cl(a / 2.2 + Math.abs(v.giro || 0) * .35 + (v.cab || 0) * 1.6, 0, 1) - (v.gas || 0)) * Math.min(1, dt * 5);
      /* arranca: tose el escape y sube de vueltas; una vez por arrancada */ if (Math.abs(v.v) < .25) v.vkP = (v.vkP || 0) + dt; else { if (v.vkP > 1 && v.gas > .12 && v.est === 'ok' && v.vkd < 60) { if (ok) SON.en('vk_acel', v.x, v.y + .8, v.z, .75, .05); const s = Math.sin(v.yaw), c = Math.cos(v.yaw); for (let i = 0; i < 5; i++) FX.h.pon(v.x - c * .66 - s * 1.95, v.y + .72, v.z + s * .66 - c * 1.95, -s * ra(.6, 1.6) + ra(-.2, .2), ra(.2, .6), -c * ra(.6, 1.6) + ra(-.2, .2), ra(1.4, 2.4), .12, ra(.8, 1.3), 0x5e6066, .34, .15, .7); } v.vkP = 0; }
      if (v.est !== 'abandonado' && v.hp > 0) L.push(v); if (ok && v.lz && !v.lz.vk) { SON.para(v.lz); v.lz = { vk: 1, v: 0 }; } /* el motor de siempre deja el lugar */ }
    if (!ok) return; L.sort((a, b) => a.vkd - b.vkd);
    for (let i = 0; i < 2; i++) { const v = L[i], d = v ? v.vkd : 99, yo = v && JUG.st === 'veh' && JUG.veh === v, k = v ? cl(Math.abs(v.v) / v.D.v, 0, 1) : 0, g = v && d < 90 ? (yo ? .8 : 1) / (1 + d / 13) * cl(1.3 - d / 70, 0, 1) : 0, car = v ? cl(k * .75 + v.gas * .5, 0, 1) : 0, lp = 14000 / (1 + d / 24), y = v || CAM.position;
      nodo('r' + i, 'vk_ral', g * .62 * (1 - car * .85), .96 + car * .3, y, lp); nodo('m' + i, 'vk_marcha', g * .95 * tramo(car, .04, .7), .8 + car * .34 + (v ? v.gas * .05 : 0), y, lp); nodo('o' + i, 'vk_oruga', g * .8 * tramo(k + (v ? Math.abs(v.giro || 0) * .25 : 0), .03, .55), .82 + k * .36, y, lp); }
  };
  M.parar = () => { for (const k in M.L) { try { M.L[k].s.stop(); M.L[k].g.disconnect(); } catch (e) { } delete M.L[k]; } };
  { const c = SON.callar; SON.callar = () => { c(); M.parar(); }; }
  { const p0 = paso; paso = function (dt) { p0(dt); if (VEH.some((v) => v.tipo === 'vk34')) motores(dt); else for (const k in M.L) nodo(k, '', 0); vainas(dt); }; }
  return M;
})();
