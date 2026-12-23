/* MONTEVIDEO · kit de los modelos de Operación Plata (three r128 + GLTFLoader).
     const p = await MONTEVIDEO.crear('p28_1'); escena.add(p.g);
     p.clip('torreta');                     // reproduce un clip en bucle · p.clip('disparo', { una: 1 }) una sola vez · p.para('torreta')
     p.mover(dt, 4, .3);                    // rueda a 4 m/s con la dirección a .3 rad: ruedas, tren y banda de goma
     p.apuntar(yaw, pitch);                 // torreta y arma, en radianes
     p.quemar();                            // lo oscurece y vence la torreta
     p.paso(dt);                            // una vez por cuadro
   Frente hacia +Z, metros, apoyado en y = 0. */
(function (W) {
  'use strict';
  const T = W.THREE, K = W.MONTEVIDEO = { base: 'assets/models/montevideo/', datos: null, lista: null }, C = {};
  const bytes = (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  K.catalogo = async () => K.lista || (K.lista = await (await fetch(K.base + 'montevideo.json')).json());
  K.cargar = (n) => C[n] || (C[n] = new Promise((ok, mal) => { const L = new T.GLTFLoader(); K.datos && K.datos[n] ? L.parse(bytes(K.datos[n]), '', ok, mal) : L.load(K.base + n + '.glb', ok, undefined, mal); }).catch((e) => { delete C[n]; throw e; }));
  K.crear = async (n) => {
    const src = await K.cargar(n), g = src.scene.clone(true), P = {}, mix = new T.AnimationMixer(g), act = {}, ruedas = [], dir = []; let banda = null;
    g.traverse((o) => { if (o.name) P[o.name] = o; if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.name === 'oruga') { if (!banda) { banda = o.material.clone(); banda.map = banda.map.clone(); banda.map.needsUpdate = true; } o.material = banda; } } });
    const rod = src.animations.find((a) => a.name === 'rodar'); if (rod) for (const k of rod.tracks) { const o = P[k.name.split('.')[0]], v = (k.times.length - 1) / 4; ruedas.push([o, v * 2 * Math.PI / rod.duration]); } for (const q of ['dirI', 'dirD', 'steer4', 'steer5']) if (P[q]) dir.push(P[q]);
    const info = (await K.catalogo())[n] || {}, tor = P.torreta || P.tur00, arma = P.arma || P.gun01;
    const M = { nombre: n, info, g, partes: P, mixer: mix, clips: src.animations.map((a) => a.name) };
    M.clip = (c, o) => { o = o || {}; const a = src.animations.find((q) => q.name === c); if (!a) throw Error(n + ' no tiene el clip ' + c); const x = act[c] || (act[c] = mix.clipAction(a)); x.reset(); x.setLoop(o.una ? T.LoopOnce : T.LoopRepeat, Infinity); x.clampWhenFinished = !!o.una; x.timeScale = o.vel || 1; x.play(); return x; };
    M.para = (c) => { for (const k in act) if (!c || k === c) act[k].stop(); };
    M.mover = (dt, v, giro) => { for (const [o, w] of ruedas) o.rotateX(w * dt * v / (info.vel || 1)); if (banda) banda.map.offset.y += v * dt / .42; if (giro !== undefined) for (const d of dir) d.rotation.y = giro; };
    M.apuntar = (yaw, pitch) => { if (tor) tor.rotation.y = yaw; if (arma) arma.rotation.x = -(pitch || 0); };
    M.quemar = () => { const v = new Map(); g.traverse((o) => { if (o.isMesh) { if (!v.has(o.material)) { const m = o.material.clone(); m.color.setHex(0x0b0a09); v.set(o.material, m); } o.material = v.get(o.material); } }); if (M.clips.includes('destruido')) M.clip('destruido', { una: 1 }); };
    M.paso = (dt) => { mix.update(dt); if (banda && act.rodar && act.rodar.isRunning()) banda.map.offset.y += info.vel * act.rodar.timeScale * dt / .42; };
    return M;
  };
})(window);
