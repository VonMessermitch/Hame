/* VIGILIA · patrullas que caminan sin saber que hay alguien, y cuánto tardan en darse cuenta. Reutilizable en cualquier misión:
     const v = vigilia('uru', [[x, z], ...ronda], { n: 2, farol: 1, fn: alDarLaAlarma, dice: 'id de voz' })
   Mientras no sospechan, ni disparan ni les disparan (el mismo recurso de 45g_picada.js). Ven según la distancia, la postura, la velocidad, la luz (colClaro) y si hay algo en el medio.
   Un disparo del jugador despierta a los que estén cerca. La alarma no termina la misión: la convierte en un tiroteo. */
'use strict';
const VIG = { L: [], al: 0, k: 0, ojo: null, vio: 0 };
function vigilia(uni, via, o) {
  o = Object.assign({ n: 2, farol: 1, vel: 1.25, vista: 17 }, o); const G = []; for (let i = 0; i < o.n; i++) { const [x, z] = via[0], e = soldado(uni[i] && Array.isArray(uni) ? uni[i] : Array.isArray(uni) ? uni[0] : uni, x + (i % 2 ? 1.2 : 0), z + i * 1.4, Object.assign({ yaw: via[1] ? Math.atan2(via[1][0] - x, via[1][1] - z) : o.yaw || 0, orden: { t: 'def', x, z, r: 1 } }, o.e)); e.mudo = e.monte = 1; e.vMax = o.vel; e.k2 = i; G.push(e); }
  const v = { G, via, o, i: 1 % via.length, s: 0, pau: 0, al: 0, q: 0, dir: 1 }; for (const e of G) e.vig = v; VIG.L.push(v); if (!MUN.tapa || !MUN.tapa.vig) { const t0 = MUN.tapa; MUN.tapa = (q) => !!(q.vig && !q.vig.al) || !!(t0 && t0(q)); MUN.tapa.vig = 1; }
  if (o.farol && CAB.q_farol) { /* farol en la mano izquierda, con su halo y su charco de luz */ const e = G[0], f = modelo('q_farol'), h = new T.Sprite(new T.SpriteMaterial({ map: LIENZO.pue_brillo, color: 0xffb060, transparent: true, depthWrite: false, blending: T.AdditiveBlending })), p = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-HP), new T.MeshBasicMaterial({ map: LIENZO.pue_brillo, color: 0xffa858, transparent: true, opacity: .42, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); h._lz = p._lz = 1; h.scale.setScalar(1.5); p.scale.set(7, 1, 7); p.geometry.propia = 1; for (const m of [f, h, p]) MUN.g.add(m); v.luz = { x: e.x, z: e.z, r: 4.6 };
    MUN.anim.push((t) => { const vivo = !e.muerto && !e.fuera, H = e.g.H, w = _va; if (vivo) { H.mL.getWorldPosition(w); f.position.set(w.x, w.y - .37, w.z); f.rotation.set(Math.sin(t * 3) * .1, e.yaw, Math.sin(t * 2.3) * .08); } else { f.position.y = suelo(e.x, e.z, e.y) + .02; } h.position.copy(f.position); h.position.y += .16; h.scale.setScalar(1.45 + Math.sin(t * 11) * .05); p.position.set(f.position.x, suelo(e.x, e.z, e.y) + .07, f.position.z); v.luz.x = f.position.x; v.luz.z = f.position.z; }); }
  return v;
}
const vigClaro = (x, z) => { let k = typeof colClaro === 'function' ? colClaro(x, z) : 0; for (const v of VIG.L) if (v.luz) k = Math.max(k, 1 - tramo(hyp(x - v.luz.x, z - v.luz.z), 1.6, v.luz.r)); return k; };
const vigPasto = (x, z) => !!MUN.pastoC && MUN.pastoC.some((p) => hyp(p[0] - x, p[1] - z) < p[2]);
/* todos los de la ronda pasan a pelear; los que están cerca también */
function vigAlarma(v, sin) {
  if (v.al) return; v.al = 1; v.s = 1; VIG.al++; const cj = v.G.find((e) => !e.muerto && !e.fuera); for (const e of v.G) if (!e.muerto && !e.fuera) { if (e.act) quitaActo(e); if (e.toma) dejaToma(e); e.modo = null; e.fijo = 0; e.mudo = e.monte = 0; e.vMax = 0; e.dx = undefined; e.ruta = null; e.orden = { t: 'def', x: e.x, z: e.z, r: 8 }; e.ox = JUG.x; e.oz = JUG.z; e.oy = undefined; e.objT = e.ultT = RELOJ; }
  if (!sin && cj) { decir(v.o.grita || 'cp37'); cj.habla = 1; } for (const w of VIG.L) if (!w.al && w.G.some((e) => v.G.some((q) => hyp(e.x - q.x, e.z - q.z) < 38))) vigAlarma(w, 1); if (v.o.fn) v.o.fn(v);
}
function vigPaso(dt) {
  if (!VIG.L.length) return; let ojo = 0; for (const v of VIG.L) {
    if (v.al) continue; const V = v.G.filter((e) => !e.muerto && !e.fuera); if (!V.length) { v.al = 2; continue; } for (const e of V) { e.sup = 0; e.tum = e.ag = 0; e.obj = null; e.veo = false; }
    /* le dieron a uno: los demás no siguen paseando */ if (V.length < v.G.length || V.some((e) => e.hp < e.hpM)) { vigAlarma(v); continue; }
    const g = V[0], [wx, wz] = v.via[v.i], qui = v.s > .45; if (!v.o.fijo) { if (v.pau > 0) { v.pau -= dt; if (v.pau <= 0) { v.i = (v.i + 1) % v.via.length; v.q++; } } else if (v.via.length > 1 && hyp(g.x - wx, g.z - wz) < 1.8) v.pau = v.o.pausa === undefined ? ra(2, 5) : v.o.pausa;
      V.forEach((e, k) => { const x = qui || v.pau > 0 ? e.x : wx + (k ? .9 : 0), z = qui || v.pau > 0 ? e.z : wz + (k ? .9 : 0), pk = qui || v.pau > 0 ? -1 : v.q; e.vMax = k && hyp(e.x - g.x, e.z - g.z) < 1.5 ? .7 : v.o.vel * (k ? 1.15 : 1); if (!e.orden || e.orden.pk !== pk) { e.orden = pk < 0 ? { t: 'def', x: e.x, z: e.z, r: .4, pk } : { t: 'ya', x, z, pk }; e.dx = undefined; } if (qui) { e.mira = JUG; } else if (e.mira === JUG) e.mira = null; }); }
    let m = 0; if (JUG.st === 'pie' && !JUG.muerto && !v.o.ciega) { const ag = JUG.ag > .5, sp = hyp(JUG.vx, JUG.vz), cl_ = vigClaro(JUG.x, JUG.z), R_ = v.o.vista * (ag ? .55 : 1) * (sp > 4.4 ? 1.35 : sp < .4 ? .85 : 1) * (.7 + .75 * cl_) * (ag && vigPasto(JUG.x, JUG.z) ? .4 : 1);
      for (const e of V) { const dx = JUG.x - e.x, dz = JUG.z - e.z, d = hyp(dx, dz); if (d > R_ || Math.abs(JUG.y - e.y) > 6) continue; const a = Math.abs(angD(e.yaw, Math.atan2(dx, dz))), oye = sp > 4.4 && d < 7 || d < 1.9; if (a > 1.3 && !oye) continue; if (!ve(e.x, e.y + 1.6, e.z, JUG.x, JUG.y + (ag ? .75 : 1.45), JUG.z)) continue; m = Math.max(m, (.32 + 1.5 * (1 - d / R_)) * (a > .8 ? .6 : 1)); } }
    const s0 = v.s; v.s = cl(v.s + (m ? m * [.75, 1, 1.3][AJ.dif] : -.22) * dt, 0, 1); ojo = Math.max(ojo, v.s); if (s0 < .5 && v.s >= .5 && RELOJ > (v.qv || 0)) { v.qv = RELOJ + 9; VIG.vio++; g.habla = 1; decir(v.o.quien || 'cp36'); } if (v.s >= 1) vigAlarma(v);
  }
  /* el ojo: cuánto falta para que lo descubran */ const E = VIG.ojo; E.hidden = !(ojo > .02); if (!E.hidden) { E.firstChild.style.width = ojo * 100 + '%'; E.className = ojo > .5 ? 'al' : ''; }
}
{ const s = document.createElement('style'); s.textContent = '#vigi{position:fixed;left:50%;top:62%;width:110px;height:7px;margin-left:-55px;background:rgba(8,10,12,.6);border:1px solid rgba(236,230,214,.4);pointer-events:none;z-index:2}#vigi i{display:block;height:100%;background:#e8d9a8}#vigi.al i{background:#e0572c}#vigi::before{content:"Te están viendo";position:absolute;left:0;right:0;bottom:11px;text-align:center;font-size:13px;color:#ece6d6;text-shadow:0 1px 2px #000}'; document.head.append(s); const d = VIG.ojo = document.createElement('div'); d.id = 'vigi'; d.hidden = true; d.append(document.createElement('i')); $('#hud').append(d);
  const p0 = IA.paso; IA.paso = (dt) => { p0(dt); if (VIG.L.length && JUEGO.on) { if (JUG.st === 'cine') VIG.ojo.hidden = true; else vigPaso(dt); } };
  const r0 = IA.ruido; IA.ruido = (x, z, b) => { r0(x, z, b); if (b === 'A') for (const v of VIG.L) if (!v.al && v.G.some((e) => !e.muerto && hyp(e.x - x, e.z - z) < (JUG.arma === 'pistola' ? 42 : 60))) vigAlarma(v); };
  const v0 = vaciar; vaciar = function (...a) { VIG.L.length = 0; VIG.ojo.hidden = true; return v0(...a); }; }
