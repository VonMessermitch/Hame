/* =====================================================================================================
   recursos/vehiculos/flakpanzer_bf.js · integra el Flakpanzer A7V (recursos/vehiculos/flakpanzer_a7v.js) en VEH32
   y en Battlefield · Conquista.

   · Plantilla VEH32 'flakpz' (cacheada por bando y detalle; las instancias son clones que comparten geometría).
     El modelo ya usa la convención de VEH32: proa +Z, nodos tur0/gun0/muz0 (torreta de popa) y tur1/gun1/muz1 (proa).
   · Clase de comportamiento VEH32.cls.flak: blindado lento y pesado, apoyo de fuego a distancia media.
   · Dos cañones automáticos que disparan en ráfagas contra infantería, autoblindados y camiones (kind 'mg'
     de VEH32, con más alcance y daño que una ametralladora).
   · Reutiliza la animación del recurso: orugas (desplazamiento de textura), ruedas motrices y vibración del
     casco según velocidad y giro (FLAKPANZER_A7V.animar). Al destruirse se oscurece y se caen los cañones.
   · Sonido: fuego de las torretas con las muestras flakpanzer_loop / flakpanzer_loop_fast y enfriamiento
     Flakpanzer_cooldown (samp34), si el motor de sonido está cargado.
   API: VEH32.flakpz32(side) / window.flakpz32(side) -> vehículo VEH32 (luego vehSpawn32 y vehOrder32 como cualquier otro).
   ===================================================================================================== */
(function () {
  'use strict';
  if (typeof THREE === 'undefined' || !window.FLAKPANZER_A7V || typeof VEH32 === 'undefined' || typeof vhInst32 !== 'function') return;
  const FK = window.FLAKPANZER_A7V, D = FK.DIM;

  function tpl(side) {
    const inst = FK.crear({ detalle: vhDet32(), bando: side === 'volsk' ? 'volsk' : 'veyrn' });
    const g = inst.group;
    for (const t of inst.torretas) t.flash.visible = false;
    return { g, spec: {
      type: 'tank', name: 'el Flakpanzer A7V', hp: 2600, armB: .02, armX: .36, vmax: 3.2, turn: .32, acc: .8,
      hw: D.hw, hd: D.hd, h: D.h, cz: D.cz, zf: D.zf, zb: D.zb, crewHp: 0,
      mounts: [
        { n: '0', kind: 'mg', rng: 170, yr: 1.2, arc: 9, cd: 2.4, dmg: 16 },
        { n: '1', kind: 'mg', rng: 170, yr: 1.2, arc: 9, cd: 2.4, dmg: 16 }
      ] } };
  }

  VEH32.cls.flak = { speed: 2.4, road: 3.0, acc: .45, brake: 1.4, turn: .3, wheeled: false, armor: 'heavy', detect: 160, attack: 170, standoff: 55, tactics: 'assault', retreat: .3, smoke: 1, cover: 16 };
  VEH32.clsOf.flakpz = 'flak';

  function flakpz32(side) {
    const v = vhInst32('flakpz', vhSide32(side), tpl);
    v.fkRig = FK.rigDe(v.g, true);
    v.fkFl = [];
    v.g.traverse(o => { if (o.isMesh && o.material && o.material.isMeshBasicMaterial && o.parent && /^muz/.test(o.parent.name)) { o.visible = false; v.fkFl.push(o); } });
    return v;
  }
  VEH32.flakpz32 = flakpz32; window.flakpz32 = flakpz32;

  /* animación de orugas/ruedas, fogonazos, sonido y aspecto destruido */
  function quemar(v) {
    const memo = new Map();
    v.g.traverse(o => {
      if (!o.isMesh || !o.material) return;
      if (o.material.isMeshBasicMaterial) { o.visible = false; return; }
      let m = memo.get(o.material); if (!m) { m = o.material.clone(); if (m.color) m.color.multiplyScalar(.28); if (m.emissive) m.emissive.setHex(0); memo.set(o.material, m); }
      o.material = m;
    });
    for (const M of v.mounts) { M.p.rotation.x = .3; M.y.rotation.z = M.n === '0' ? .22 : -.22; }
  }
  function sonido(v, on) {
    if (typeof samp34 !== 'function') return;
    const p = v.g.position, now = (typeof time !== 'undefined' ? time : performance.now() / 1000);
    if (on) { if (!v.fkSnd || now - v.fkSnd > .55) { v.fkSnd = now; try { samp34(v.fkFast ? 'flakpanzer_loop_fast' : 'flakpanzer_loop', .5, .95 + Math.random() * .1, p.x, p.z); } catch (e) { } v.fkFast = !v.fkFast; v.fkHot = 1; } }
    else if (v.fkHot && now - (v.fkSnd || 0) > 1.2) { v.fkHot = 0; try { samp34('Flakpanzer_cooldown', .35, 1, p.x, p.z); } catch (e) { } }
  }
  function upd(dt) {
    for (const v of VEH32.list) {
      if (v.kind !== 'flakpz' || !v.on || !v.fkRig) continue;
      if (!v.alive) { if (!v.fkBurnt) { v.fkBurnt = 1; quemar(v); } continue; }
      const p = v.g.position, d = (typeof cam !== 'undefined') ? Math.hypot(cam.position.x - p.x, cam.position.z - p.z) : 0;
      if (d < 160) FK.animar(v.fkRig, v.v || 0, v.yr || 0, dt);
      v.fkT = (v.fkT || 0) + dt; let fire = false;
      v.mounts.forEach((M, i) => { const on = M.burst > 0; fire = fire || on; const f = v.fkFl[i]; if (f) f.visible = on && d < 220 && Math.sin(v.fkT * 60 + i * 1.7) > 0; });
      if (d < 260) sonido(v, fire);
    }
  }
  if (typeof vehUpd32 === 'function') {
    const _vu = vehUpd32;
    vehUpd32 = function (dt) { const r = _vu.apply(this, arguments); try { upd(Math.min(dt || 0, .05)); } catch (e) { } return r; };
    VEH32.vehUpd32 = vehUpd32;
  }
})();
