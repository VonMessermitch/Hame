/* ===========================================================================
   v50 · lab_v50 · LAB50 — el campamento como LABORATORIO de recursos del juego
   Registro único de todo lo que se construyó para el campamento Tokovsky (nivel 11) y que ahora se puede
   usar desde cualquier nivel, desde la consola y desde el editor de mapas:
     LAB50.list(cat?)            → definiciones {id, nombre, de, cat, desc, uso, spawn, demo}
     LAB50.spawn(id, x, z, o)    → crea el recurso en (x,z) absolutas (o delante del jugador si no se pasan) y devuelve un handle
     LAB50.demo(id)              → lo muestra delante del jugador (con la animación/mecánica en marcha)
     LAB50.clear()               → quita todo lo que creó el laboratorio (handles .remove())
     LAB50.open() / close()      → «Banco de pruebas» (paleta táctil)    ·   LAB50.report() → lo aprendido y probado
   Mientras LAB50.on sea true los módulos eis_* aceptan niveles distintos del 11 (herr, caballos, hud, blindados).
   Nada por cuadro salvo un gancho de update escalonado (anima NPC sueltos y emite 'frame' fuera del nivel 11).
   =========================================================================== */
(function () {
'use strict';
if (typeof T === 'undefined' || !window.EIS50 || window.LAB50) return;
const E = window.EIS50, PI = Math.PI, HY = Math.hypot;
const L = window.LAB50 = { ver: '1.0', on: false, defs: [], byId: {}, made: [], tried: {}, learned: {}, err: { n: 0, last: '' },
  cats: { tropas: 'Tropas de Eisenmark', facciones: 'Soldados por facción', blindados: 'Blindados E-1…E-4', monturas: 'Caballos y draco', armas: 'Armas y puestos', edificios: 'Edificios y trinchera', herramientas: 'Herramientas', anim: 'Animaciones', mecanicas: 'Mecánicas', ia: 'Cerebro Aethrion' } };
const M = n => E.mod[n] || null;
const safe = (tag, fn) => { try { return fn(); } catch (e) { L.err.n++; L.err.last = tag + ': ' + e.message; if (L.err.n < 6) console.warn('LAB50 ' + tag, e); return null; } };
const toast = t => { try { if (typeof say === 'function') say(t, 2.6); } catch (e) {} };
const front = d => { const p = P.g.position; return [p.x - Math.sin(yaw) * d, p.z - Math.cos(yaw) * d]; };

/* ------------------------------------------------------------------ registro */
L.reg = function (d) {
  if (!d || !d.id) return null; if (L.byId[d.id]) return L.byId[d.id];
  d.cat = d.cat || 'mecanicas'; d.nombre = d.nombre || d.id; d.de = d.de || ''; d.desc = d.desc || ''; d.uso = d.uso || 'LAB50.spawn(\'' + d.id + '\')';
  L.defs.push(d); L.byId[d.id] = d; L.registerPieza(d); return d;
};
L.list = cat => (L.defs.length || safe('b', () => L.build()), L.defs).filter(d => !cat || d.cat === cat && (!d.ok || d.ok()));
L.get = id => L.byId[id] || null;
/* el editor de mapas ve los recursos por PIEZAS50 (no duplica los que ya estén registrados) */
L.registerPieza = function (d) {
  const PZ = window.PIEZAS50; if (!PZ || !d.spawn || d.noPieza || PZ.byId['lab_' + d.id]) return;
  PZ.reg({ id: 'lab_' + d.id, nombre: d.nombre + (d.de ? ' · ' + d.de : ''), cat: 'laboratorio', origen: 'lab_v50 · ' + d.cat, estado: 'nueva', params: {}, costo: { tris: d.tris || 0, draws: d.draws || 1 },
    notas: d.desc, plantilla: () => ({ tris: d.tris || 0, draws: d.draws || 1, verts: 0, bb: [-1, -1, 1, 1, 2, 0], obs: [], circ: [], cov: [], doors: [] }),
    crear(x, z, ry, o) { const h = L.spawn(d.id, x, z, Object.assign({ ry: ry || 0 }, o || {})); const g = h && h.g || new T.Group(); return { id: 'lab_' + d.id, g, ob: [], cov: [], doors: [], x, z, ry, quitada: false, quitar() { this.quitada = true; if (h && h.remove) h.remove(); } }; } });
};
L.spawn = function (id, x, z, o) {
  const d = L.byId[id]; if (!d || !d.spawn) return null; o = o || {};
  if (x == null || z == null) { const f = front(o.dist || 7); x = f[0]; z = f[1]; if (o.ry == null) o.ry = yaw; }
  if (typeof level !== 'undefined' && level !== 11) { L.on = true; L.lvl = level; }
  L.tried[id] = (L.tried[id] || 0) + 1; if (d.learn) L.learned[d.learn] = true;
  const h = safe('spawn ' + id, () => d.spawn(x, z, o)); if (!h) return null;
  if (!h.remove) h.remove = () => { const g = h.g; if (g && g.parent) g.parent.remove(g); };
  h.id = id; h.def = d; L.made.push(h); return h;
};
L.demo = function (id) { const d = L.byId[id]; if (!d) return null; L.tried[id] = (L.tried[id] || 0) + 1; if (d.learn) L.learned[d.learn] = true; if (d.demo) return safe('demo ' + id, () => d.demo()); return L.spawn(id, null, null, { demo: true }); };
L.clear = function () {
  for (const h of L.made.splice(0)) safe('remove ' + h.id, () => h.remove());
  for (const n of L.npcs.splice(0)) { const i = NPC11.indexOf(n); if (i >= 0) NPC11.splice(i, 1); if (n.g.parent) n.g.parent.remove(n.g); }
  safe('clear:blind', () => { const B = M('blindados'); if (B && L.on && level !== 11) { for (const h of B.list().slice()) if (h.lab) { if (h.v.g.parent) h.v.g.parent.remove(h.v.g); if (h.v.ob) { const i = obstB.indexOf(h.v.ob); if (i >= 0) obstB.splice(i, 1); h.v.ob = null; } B.list().splice(B.list().indexOf(h), 1); } } });
  if (level !== 11) L.on = false; L.refreshUI();
};
L.npcs = [];
L.stat = () => ({ made: L.made.length, npcs: L.npcs.length, tried: Object.keys(L.tried).length, total: L.defs.length, learned: Object.keys(L.learned).length, err: L.err.n, on: L.on });
L.report = function () {
  const t = Object.keys(L.tried).map(k => L.byId[k] && L.byId[k].nombre).filter(Boolean), a = Object.keys(L.learned);
  const LEARN = { tropas: 'los roles de la Marca', doctrina: 'doctrinas Stahlwall / Sturmfaust / Eisenbewegung', trinchera: 'trinchera por segmentos y sacos', mg: 'MG 08', mortero: 'observador y mortero', blindados: 'blindados E-1…E-4', caballos: 'caballos y carga', antiaerea: 'antiaérea contra el draco', sanidad: 'camilla y heridos', peso: 'peso de equipo', cobertura: 'posturas y cobertura', ia: 'cerebro Aethrion' };
  const learned = Object.keys(LEARN).filter(k => (E.done && ({ tropas: E.done.truppen, doctrina: E.done.doktrin, trinchera: E.done.pionier, mg: E.done.mg, mortero: E.done.moerser, blindados: E.done.panzer, caballos: E.done.reiter, antiaerea: E.done.draken, sanidad: E.done.verband })[k]) || L.learned[k]).map(k => LEARN[k]);
  return '<br><br><span style="color:#c9a23a">LABORATORIO DEL CAMPAMENTO (Prüfstand)</span><br>• Aprendido: <b>' + (learned.length ? learned.join(' · ') : 'lo básico del campo') + '</b><br>• Probado en el banco: <b>' + (t.length ? t.length + ' recursos (' + t.slice(0, 8).join(', ') + (t.length > 8 ? '…' : '') + ')' : 'nada todavía (el banco está en la mesa del Prüfstand)') + '</b><br>• Recursos disponibles: ' + L.defs.length + ' · en cualquier nivel: LAB50.open()';
};

/* ------------------------------------------------------------------ gancho por cuadro (solo fuera del nivel 11) */
(function () {
  if (typeof update !== 'function') return; const _u = update;
  update = function (dt) {
    const r = _u.apply(this, arguments);
    if (L.on && level !== 11 && playing) safe('frame', () => {
      for (const n of L.npcs) { if (n._lt === n.t) { n.lv = level; if (typeof npcAnim11 === 'function' && n.g.visible) { const p = n.g.position; if (n.tgt) { const dx = n.tgt[0] - p.x, dz = n.tgt[1] - p.z, d = HY(dx, dz); if (d > .3) { p.x += dx / d * n.sp * dt; p.z += dz / d * n.sp * dt; n.g.rotation.y = Math.atan2(dx, dz); } } npcAnim11(n, dt); } } n._lt = n.t; }
      E.emit('frame', dt); const K = M('caballos'); if (K) { if (!K.ready) { K.ready = true; try { K.tick(dt); } finally { K.ready = false; } } else K.tick(dt); }
      brainTick(dt);
    });
    return r;
  };
})();
E.sub('reset', () => { L.made.length = 0; L.npcs.length = 0; if (level === 11 || L.lvl !== level) L.on = false; });


/* ------------------------------------------------------------------ peso del jugador (todos los niveles)
   kg del equipo = armas + munición + granadas; penaliza la velocidad hasta -15 % (se reduce el desplazamiento horizontal del cuadro) y se muestra en el HUD. */
const PL = L.carga = { kg: 0, pen: 0, on: true };
const WKG = { rifle: 4.2, smg: 4.0, revolver: 1.1, sword: 1.2, mg: 0 };
PL.calc = function () { let kg = 6.5; try { for (const k in P.weapons) { const w = P.weapons[k]; if (!w) continue; kg += (WKG[k] != null ? WKG[k] : 2.5) * (typeof L11 !== 'undefined' && level === 11 && L11.arm && L11.arm.indexOf(k) < 0 ? 0 : 1) + ((w.mag || 0) + (w.reserve || 0)) * .012; } kg += (P.grenades || 0) * .6; } catch (e) {} PL.kg = Math.round(kg * 10) / 10; PL.pen = Math.min(.15, Math.max(0, (kg - 9) / 16 * .15)); return PL; };
(function () {
  if (typeof update !== 'function') return; const _u = update; let ox = 0, oz = 0, t = 0, hud = null;
  update = function (dt) {
    const p = P.g.position; ox = p.x; oz = p.z; const r = _u.apply(this, arguments); if (L.squad.npcs.length && playing) safe('squad', () => L.squadTick(dt));
    if (PL.on && playing && !P.veh && !P.mg && !(typeof L9 !== 'undefined' && L9.cine)) { t -= dt; if (t <= 0) { t = .5; PL.calc(); if (!hud && document.getElementById('ammo')) { hud = document.createElement('div'); hud.id = 'carga50'; hud.style.cssText = 'position:fixed;left:50%;bottom:4px;transform:translateX(-50%);font:11px sans-serif;color:#d9cfa8;z-index:20;pointer-events:none;opacity:.85'; document.body.appendChild(hud); } if (hud) hud.textContent = 'CARGA ' + PL.kg + ' kg' + (PL.pen > .005 ? ' · velocidad -' + Math.round(PL.pen * 100) + ' %' : ''); }
      if (PL.pen > 0 && p.y < 1 && Math.abs(p.x - ox) + Math.abs(p.z - oz) < 3) { p.x -= (p.x - ox) * PL.pen; p.z -= (p.z - oz) * PL.pen; } }
    /* t12: el texto de carga no se ve en cinemáticas ni fuera del juego */
    if (hud) { const on = playing && !(typeof L9 !== 'undefined' && L9.cine); if (hud.__on !== on) { hud.__on = on; hud.style.display = on ? '' : 'none'; } }
    return r;
  };
})();


/* ------------------------------------------------------------------ escuadra de prueba + órdenes con nombre alemán (cualquier nivel) */
const ORD = { halten: ['MANTENER', 'Halten!'], stellung: ['CUBRIR', 'Stellung beziehen'], sturm: ['ASALTAR', 'Sturmangriff'], sammeln: ['SEGUIR', 'Sammeln'] };
L.squad = { npcs: [], order: 'sammeln' };
L.order = function (k) { const S = L.squad; if (!ORD[k]) return false; S.order = k; const pp = P.g.position; S.npcs.forEach((n, i) => { n.lv = level; const o = ORD[k]; if (k === 'halten') { n.tgt = null; n.act = 'idle'; } else if (k === 'stellung') { n.tgt = [pp.x + (i - 1.5) * 3 - Math.sin(yaw) * 6, pp.z - Math.cos(yaw) * 6]; n.act = 'crouch'; } else if (k === 'sturm') { n.tgt = [pp.x - Math.sin(yaw) * 28 + (i - 1.5) * 2.5, pp.z - Math.cos(yaw) * 28]; n.act = 'run'; n.sp = 5; } else { n.act = 'march'; n.sp = 3.2; } }); toast(ORD[k][1] + ' (' + ORD[k][0] + ')'); L.learned.tropas = true; return true; };
L.squadTick = function (dt) { const S = L.squad; if (!S.npcs.length) return; S._t = (S._t || 0) - dt; if (S._t > 0) return; S._t = .6; const pp = P.g.position; S.npcs.forEach((n, i) => { if (S.order === 'sammeln') { n.tgt = [pp.x + (i - 1.5) * 2.4 + Math.sin(yaw) * 3, pp.z + 3 + (i % 2) * 1.5 + Math.cos(yaw) * 3]; if (HY(n.g.position.x - pp.x, n.g.position.z - pp.z) < 4) { n.act = 'idle'; } else n.act = 'march'; } else if (S.order === 'sturm' && n.tgt && HY(n.g.position.x - n.tgt[0], n.g.position.z - n.tgt[1]) < 1.5) { n.act = 'aim'; } else if (S.order === 'stellung' && n.tgt && HY(n.g.position.x - n.tgt[0], n.g.position.z - n.tgt[1]) < 1.2) n.act = 'crouch'; }); };

/* ------------------------------------------------------------------ soldados de facción (reutiliza npc11 + vestidores) */
function npcAt(x, z, o) { const n = npc11(x, z, Object.assign({ name: 'Soldado', act: 'idle', f: o.ry || 0 }, o.npc || {})); n.lv = level; n.keep = 1; n.lab = 1; n.g.rotation.y = o.ry || 0; L.npcs.push(n); return n; }
function mkH(n) { return { g: n.g, npc: n, remove() { const i = NPC11.indexOf(n); if (i >= 0) NPC11.splice(i, 1); const j = L.npcs.indexOf(n); if (j >= 0) L.npcs.splice(j, 1); if (n.g.parent) n.g.parent.remove(n.g); } }; }

/* ------------------------------------------------------------------ definiciones */
L.build = function () {
  const T_ = M('tropas'), K = M('caballos'), B = M('blindados'), H = M('herr'), C = M('campo'), HU = M('hud');
  /* ---- tropas: 30 roles ---- */
  if (T_ && T_.ROLES) for (const id of Object.keys(T_.ROLES)) { const lb = T_.label(id) || {};
    L.reg({ id: 'tropa:' + id, nombre: lb.de || id, de: lb.de, cat: 'tropas', desc: (lb.es || '') + (lb.arma ? ' · ' + lb.arma : ''), uso: "LAB50.spawn('tropa:" + id + "', x, z, {act:'idle'})", learn: 'tropas', tris: 1500,
      spawn: (x, z, o) => { const n = T_.make(id, { x, z, ry: o.ry || 0, act: o.act, stat: !!o.stat, name: o.name }); if (!n) return null; if (!o.stat) { n.lv = level; if (o.act) n.act = o.act; if (level !== 11 && NPC11.indexOf(n) >= 0) L.npcs.push(n); } return o.stat ? { g: n } : { g: n.g, npc: n, remove() { const i = NPC11.indexOf(n); if (i >= 0) NPC11.splice(i, 1); const j = L.npcs.indexOf(n); if (j >= 0) L.npcs.splice(j, 1); if (n.g.parent) n.g.parent.remove(n.g); } }; } }); }
  if (T_) for (const id of ['reuss', 'halm', 'hartwig', 'lindner', 'kovac', 'roth', 'varga', 'adler', 'funker'])
    L.reg({ id: 'named:' + id, nombre: 'Instructor ' + id, cat: 'tropas', desc: 'personaje con nombre del campamento', learn: 'tropas', tris: 1500, spawn: (x, z, o) => { const n = T_.named(id); if (!n) return null; n.g.position.set(x, 0, z); n.g.rotation.y = o.ry || 0; n.lv = level; if (level !== 11) L.npcs.push(n); return { g: n.g, npc: n }; } });
  /* ---- facciones ---- */
  const FAC = [['imperio', 'Imperio (base)', null], ['volsk', 'Volskaya', 'volsk32'], ['veyrn', 'Veyrn', 'veyrn32']];
  for (const [id, nm, fn] of FAC) for (const kind of ['rifle', 'mg', 'officer', 'medic', 'sapper'])
    L.reg({ id: 'fac:' + id + ':' + kind, nombre: nm + ' · ' + kind, cat: 'facciones', desc: 'soldado vestido por facción (gear_v50 + vestidor de la facción)', tris: 1800,
      spawn: (x, z, o) => { const n = npcAt(x, z, o); if (fn && typeof window[fn] === 'function') { try { window[fn](n, kind, {}); } catch (e) {} } if (window.GEAR50 && GEAR50.dress) { try { GEAR50.dress(n, id, kind, {}); } catch (e) {} } return mkH(n); } });
  L.reg({ id: 'fac:eisen:linie', nombre: 'Eisenmark · línea', cat: 'facciones', desc: 'fusilero hechtgrau (tropas.make)', tris: 1500, spawn: (x, z, o) => { const n = T_ && T_.make('linie', { x, z, ry: o.ry || 0 }); if (!n) return null; n.lv = level; if (level !== 11) L.npcs.push(n); return { g: n.g, npc: n }; } });
  /* ---- blindados ---- */
  if (B) for (const id of B.ids) { const f = B.ficha(id) || {};
    L.reg({ id: 'blindado:' + id, nombre: f.de || id, de: f.de, cat: 'blindados', desc: (f.es || f.arma || ''), uso: "LAB50.spawn('blindado:" + id + "', x, z); BLIND.board(h)", learn: 'blindados', tris: 9000, draws: 6,
      spawn: (x, z, o) => { const h = B.make(id, { x, z, ry: o.ry || 0 }); if (!h) return null; h.lab = 1; return { g: h.g, h, remove() { if (h.v.g.parent) h.v.g.parent.remove(h.v.g); if (h.v.ob) { const i = obstB.indexOf(h.v.ob); if (i >= 0) obstB.splice(i, 1); h.v.ob = null; } const i = B.list().indexOf(h); if (i >= 0) B.list().splice(i, 1); for (const c of h.v.eis.crew) if (c.m.parent) c.m.parent.remove(c.m); } }; } }); }
  /* ---- monturas ---- */
  if (K) {
    for (const [coat, nm] of [['bay', 'Alazán'], ['dark', 'Oscuro'], ['grey', 'Tordo'], ['roan', 'Roano']])
      L.reg({ id: 'caballo:' + coat, nombre: 'Caballo ' + nm, cat: 'monturas', desc: 'mkHorse con ciclos idle/paso/trote/galope; se monta con USAR', learn: 'caballos', tris: 3000, spawn: (x, z, o) => { const h = K.horse(x, z, { coat, ry: o.ry || 0, rider: o.rider, idles: ['graze', 'shake', 'stamp'] }); if (!h) return null; if (o.gait) h.vSet = K.speeds[o.gait] || 0; if (level !== 11) L.on = true; return { g: h.g, horse: h, remove() { scene.remove(h.g); const i = K.free.indexOf(h); if (i >= 0) K.free.splice(i, 1); const j = K.horses.indexOf(h); if (j >= 0) K.horses.splice(j, 1); } }; } });
    for (const r of ['reiter', 'dragoner', 'aufklaerer', 'schwer'])
      L.reg({ id: 'jinete:' + r, nombre: 'Jinete ' + r, cat: 'monturas', desc: 'caballo con jinete congelado salvo brazos', learn: 'caballos', tris: 4500, spawn: (x, z, o) => { const h = K.horse(x, z, { coat: 'bay', ry: o.ry || 0, rider: r }); if (!h) return null; h.vSet = K.speeds.walk; if (level !== 11) L.on = true; return { g: h.g, horse: h, remove() { scene.remove(h.g); const i = K.free.indexOf(h); if (i >= 0) K.free.splice(i, 1); const j = K.horses.indexOf(h); if (j >= 0) K.horses.splice(j, 1); } }; } });
    L.reg({ id: 'draco:practica', nombre: 'Draco de práctica', cat: 'monturas', desc: 'draco con 3 zonas de impacto que vuela pasadas sobre el punto elegido (cualquier nivel); dispará con una MG o antiaérea', learn: 'antiaerea', tris: 8000, draws: 8, spawn: (x, z) => { if (level !== 11) L.on = true; const prev = K.draco; const d = K.practiceDraco({ fresh: true, auto: false, short: level !== 11, post: [x, z], start: true }); if (!d) return null; d.run = true; d.cd = 3; if (prev && prev !== d) { try { prev.stop && prev.stop(); } catch (e) {} } return { g: d.A && d.A.root, remove() { try { d.run = false; d.dispose && d.dispose(); } catch (e) {} if (K.draco === d) K.draco = null; } }; } });
  }
  /* ---- armas y puestos ---- */
  L.reg({ id: 'mg08', nombre: 'MG 08 Maxim', de: 'Maschinengewehr 08', cat: 'armas', desc: 'ametralladora en pedestal con escudo; USAR para montar', learn: 'mg', tris: 2500,
    spawn: (x, z, o) => { if (typeof mkMG08 !== 'function') return null; const m = mkMG08(x, z, o.ry || 0, level); return { g: m.g, mg: m, remove() { if (m.g.parent) m.g.parent.remove(m.g); const i = MGS.indexOf(m); if (i >= 0) MGS.splice(i, 1); } }; } });
  L.reg({ id: 'flak', nombre: 'Puesto antiaéreo', cat: 'armas', desc: 'MG 08 con elevación hasta 70°', learn: 'antiaerea', spawn: (x, z, o) => { if (typeof mkMG08 !== 'function') return null; const m = mkMG08(x, z, o.ry || 0, level); m.aa = true; return { g: m.g, mg: m, remove() { if (m.g.parent) m.g.parent.remove(m.g); const i = MGS.indexOf(m); if (i >= 0) MGS.splice(i, 1); } }; } });
  L.reg({ id: 'ma1909', nombre: 'Carabina Ma. 1909', cat: 'armas', desc: 'carabina de cerrojo de los zapadores (pieza del editor «ma1909_carabina»)', tris: 1200,
    spawn: (x, z, o) => { const p = window.PIEZAS50 && PIEZAS50.byId.ma1909_carabina; if (p) { const r = p.crear(x, z, o.ry || 0, { variante: o.bayoneta ? 1 : 0 }); return { g: r.g, remove: () => r.quitar() }; } if (typeof mkMa1909 === 'function') { const g = mkMa1909({ lite: true }); g.position.set(x, .3, z); scene.add(g); return { g }; } return null; } });
  L.reg({ id: 'granada', nombre: 'Granada de palo', cat: 'armas', desc: 'lanza una granada hacia delante (sin daño al jugador a > 6 m)', uso: 'LAB50.demo(\'granada\')', noPieza: true, demo: () => { const g = P.grenades; P.grenades = Math.max(1, g || 0); if (typeof throwG === 'function') throwG(); toast('Granada lanzada'); return {}; } });
  /* ---- edificios y trinchera ---- */
  if (C) {
    L.reg({ id: 'trinchera', nombre: 'Segmento de trinchera', de: 'Schützengraben', cat: 'edificios', desc: '6 m con parapeto y sacos (campo.segment); registra colisión y cobertura', learn: 'trinchera', tris: 600, spawn: (x, z, o) => { const s = C.segment(x, z, o.ry || 0, { sacos: o.sacos || 2 }); return s ? { g: s.g, seg: s, remove: () => s.remove && s.remove() } : null; } });
    L.reg({ id: 'nido', nombre: 'Nido de MG', de: 'MG-Nest', cat: 'edificios', desc: 'trinchera con MG 08 en el centro (campo.nest)', learn: 'mg', tris: 3000, spawn: (x, z, o) => { const s = C.nest(x, z, o.ry || 0); return s ? { g: s.g, seg: s, remove: () => s.remove && s.remove() } : null; } });
    L.reg({ id: 'cartel', nombre: 'Cartel bilingüe', de: 'Schild', cat: 'edificios', desc: 'cartel de madera con texto alemán/castellano (campo.sign)', spawn: (x, z, o) => { const g = C.sign(x, z, o.texto || 'PRÜFSTAND\nBanco de pruebas', o.ry || 0); return g ? { g } : null; } });
    L.reg({ id: 'alambrada', nombre: 'Alambrada', de: 'Stacheldraht', cat: 'edificios', desc: 'campo.wire(x,z,w,d)', spawn: (x, z, o) => { const g = C.wire(x, z, o.w || 8, o.d || 2); return g && g.isObject3D ? { g } : { g: new T.Group() }; } });
    L.reg({ id: 'campo:edificios', nombre: 'Campamento completo (edificios)', cat: 'edificios', desc: 'Ehrenhof, Offiziersschule, Verbandplatz, Pionierdepot, Panzerwerk, Reiterhof, Flakstand… Está construido en el nivel 11 (EIS50.mod.campo.pos).', noPieza: true, demo: () => { toast('Los edificios están en el nivel 11 (menú → Campamento Tokovsky)'); return {}; } });
  }
  /* ---- herramientas ---- */
  if (H) for (const [id, nm] of [['pala', 'Pala'], ['sacos', 'Sacos de arena'], ['prismaticos', 'Prismáticos']])
    L.reg({ id: 'herr:' + id, nombre: nm, cat: 'herramientas', desc: 'primera persona (herr.equip); FUEGO/RECARGAR = acción primaria/secundaria; null guarda', uso: "EIS50.mod.herr.equip('" + id + "')", learn: id === 'pala' ? 'trinchera' : id === 'prismaticos' ? 'mortero' : 'trinchera', noPieza: true,
      demo: () => { H.equip(id); toast(nm + ' en mano · ARM para guardar'); return {}; } });
  /* ---- animaciones (acciones npcAnim11) ---- */
  const ACTS = ['idle', 'march', 'aim', 'crouch', 'sit', 'faint', 'smoke', 'run'].concat(T_ ? Object.keys(T_.acts || {}) : []);
  const seen = {}; for (const a of ACTS) { if (seen[a]) continue; seen[a] = 1;
    L.reg({ id: 'anim:' + a, nombre: 'Acción · ' + a, cat: 'anim', desc: 'npcAnim11 acción «' + a + '» en un soldado de Eisenmark', learn: 'tropas', noPieza: true, uso: "LAB50.spawn('anim:" + a + "')", spawn: (x, z, o) => { const n = T_ ? T_.make('linie', { x, z, ry: o.ry || 0 }) : npcAt(x, z, o); if (!n) return null; n.lv = level; n.act = a; if (level !== 11 && L.npcs.indexOf(n) < 0) L.npcs.push(n); return { g: n.g, npc: n, remove() { const i = NPC11.indexOf(n); if (i >= 0) NPC11.splice(i, 1); const j = L.npcs.indexOf(n); if (j >= 0) L.npcs.splice(j, 1); if (n.g.parent) n.g.parent.remove(n.g); } }; } }); }
  for (const g of ['walk', 'trot', 'canter', 'gallop'])
    if (K) L.reg({ id: 'anim:caballo_' + g, nombre: 'Ciclo de caballo · ' + g, cat: 'anim', desc: 'ciclo de patas y cola a ' + (K.speeds[g] || 0) + ' m/s', noPieza: true, learn: 'caballos', spawn: (x, z, o) => L.byId['caballo:bay'].spawn(x, z, Object.assign({ gait: g }, o)) });
  /* ---- mecánicas ---- */
  const posture = (id, nm, fn, desc) => L.reg({ id: 'postura:' + id, nombre: nm, cat: 'mecanicas', desc, noPieza: true, learn: 'cobertura', demo: () => { fn(); return {}; } });
  posture('de_pie', 'Postura · de pie', () => { P.cr = false; P.pr = false; try { coverExit(); } catch (e) {} }, 'jugador de pie');
  posture('agachado', 'Postura · agachado', () => { P.pr = false; P.cr = true; }, 'jugador agachado (AGACHAR)');
  posture('tumbado', 'Postura · cuerpo a tierra', () => { P.cr = false; P.pr = true; }, 'jugador tumbado (TUMBARSE)');
  posture('cobertura', 'Cobertura · pegarse', () => { try { coverEnter(); } catch (e) {} }, 'LOCO2: pegado al obstáculo más cercano (CUB)');
  L.reg({ id: 'postura:npc_cobertura', nombre: 'Soldado en cobertura (LOCO2)', cat: 'mecanicas', desc: 'LOCO2.force con pared: asoma/se esconde', learn: 'cobertura', noPieza: true,
    spawn: (x, z, o) => { const n = T_ ? T_.make('linie', { x, z, ry: o.ry || 0 }) : npcAt(x, z, o); if (!n) return null; n.lv = level; if (level !== 11) L.npcs.push(n); n.act = 'aim'; if (window.LOCO2) safe('loco2', () => LOCO2.force(n, { lvl: o.lvl == null ? 1 : o.lvl, cov: { nx: Math.sin(o.ry || 0), nz: Math.cos(o.ry || 0), h: 1, hi: false, sx: 0 } })); return { g: n.g, npc: n, remove() { if (window.LOCO2) safe('l2rel', () => LOCO2.force(n, null)); const i = NPC11.indexOf(n); if (i >= 0) NPC11.splice(i, 1); const j = L.npcs.indexOf(n); if (j >= 0) L.npcs.splice(j, 1); if (n.g.parent) n.g.parent.remove(n.g); } }; } });
  L.reg({ id: 'peso:marcha', nombre: 'Marcha con peso de equipo', cat: 'mecanicas', desc: 'GEAR50.weight(kg) y LOCO2: paso corto, inclinación y menos velocidad. Dos soldados: ligero y cargado.', learn: 'peso', noPieza: true,
    spawn: (x, z, o) => { const a = T_ ? T_.make('linie', { x, z, ry: o.ry || 0 }) : npcAt(x, z, o), b = T_ ? T_.make('grenadier', { x: x + 2, z, ry: o.ry || 0 }) : npcAt(x + 2, z, o); for (const n of [a, b]) { n.lv = level; n.act = 'march'; n.sp = 1.6; n.tgt = [n.g.position.x + 40 * Math.sin(o.ry || 0), n.g.position.z + 40 * Math.cos(o.ry || 0)]; if (level !== 11) L.npcs.push(n); } b.g.userData.load50 = 1; a.g.userData.load50 = 0; const kg = n => window.GEAR50 ? Math.round(GEAR50.weight(n) * 10) / 10 : '?'; toast('Peso: ligero ' + kg(a) + ' kg · cargado ' + kg(b) + ' kg'); return { g: a.g, npcs: [a, b], remove() { for (const n of [a, b]) { const i = NPC11.indexOf(n); if (i >= 0) NPC11.splice(i, 1); const j = L.npcs.indexOf(n); if (j >= 0) L.npcs.splice(j, 1); if (n.g.parent) n.g.parent.remove(n.g); } } }; } });
  if (H) for (const k of ['graben', 'sacos', 'nest']) L.reg({ id: 'colocar:' + k, nombre: 'Colocar · ' + (k === 'graben' ? 'trinchera' : k === 'sacos' ? 'sacos' : 'nido de MG'), cat: 'mecanicas', desc: 'fantasma verde/rojo con la pala; COLOCAR/GIRAR/CANCELAR (Q/E/R)', learn: 'trinchera', noPieza: true, uso: "EIS50.mod.herr.place.start('" + k + "')",
    demo: () => { L.on = level !== 11 || L.on; H.equip(k === 'sacos' ? 'sacos' : 'pala'); H.place.start(k); if (HU && HU.placeBar) HU.placeBar(true); toast('Apuntá al suelo y COLOCAR'); return {}; } });
  if (K) L.reg({ id: 'montar:caballo', nombre: 'Montar caballo', cat: 'mecanicas', desc: 'spawnea un caballo a 3 m y monta (USAR desmonta)', learn: 'caballos', noPieza: true, demo: () => { const f = front(3), h = L.spawn('caballo:bay', f[0], f[1], { ry: yaw }); if (h) { L.on = true; safe('mount', () => K.mount(h.horse)); } return h; } });
  if (B) L.reg({ id: 'conducir:blindado', nombre: 'Conducir / artillar blindado', cat: 'mecanicas', desc: 'spawnea el E-3 y sube de artillero (FUEGO: obús)', learn: 'blindados', noPieza: true, demo: () => { const f = front(9), h = L.spawn('blindado:E3', f[0], f[1], { ry: yaw + PI }); if (h) safe('board', () => B.board(h.h)); return h; } });
  L.reg({ id: 'mortero:observador', nombre: 'Mortero con observador', cat: 'mecanicas', desc: 'prismáticos + marca; el mortero cae 1,5 s después en la marca', learn: 'mortero', noPieza: true, demo: () => { if (H) H.equip('prismaticos'); const f = front(55); E.emit('herr:mark', { x: f[0], z: f[1], dist: 55 }); setTimeout(() => safe('shell', () => { if (typeof shell9 === 'function') shell9(f[0], f[1], 1); }), 1500); toast('Marcá y observá el impacto'); return {}; } });
  L.reg({ id: 'herido:camilla', nombre: 'Herido y camilla', cat: 'mecanicas', desc: 'herido que se arrastra con USAR y se carga en la camilla', learn: 'sanidad', noPieza: true, spawn: (x, z, o) => { if (!T_) return null; const w = T_.wounded(x, z), s = T_.stretcher(x + 3, z); if (!w || !s) return null; if (level !== 11) { L.npcs.push(w); w.lv = level; } return { g: w.g, remove() { if (w.g.parent) w.g.parent.remove(w.g); if (s.g.parent) s.g.parent.remove(s.g); const i = NPC11.indexOf(w); if (i >= 0) NPC11.splice(i, 1); const j = L.npcs.indexOf(w); if (j >= 0) L.npcs.splice(j, 1); } }; } });
  for (const k of ['stahlwall', 'sturmfaust', 'eisenbewegung']) L.reg({ id: 'doctrina:' + k, nombre: 'Doctrina · ' + ((E.DOC && E.DOC[k] && E.DOC[k].nom) || k), cat: 'mecanicas', desc: 'EIS50.doctrine(\'' + k + '\'): bonificaciones de la doctrina', learn: 'doctrina', noPieza: true, demo: () => { E.doctrine(k); toast('Doctrina: ' + ((E.DOC && E.DOC[k] && E.DOC[k].nom) || k)); return {}; } });
  if (HU) {
    L.reg({ id: 'ordenes:aleman', nombre: 'Órdenes con nombre alemán', cat: 'mecanicas', desc: 'MANTENER (Halten!) · CUBRIR (Stellung beziehen) · ASALTAR (Sturmangriff) · SEGUIR (Sammeln)', learn: 'tropas', noPieza: true, demo: () => { toast(HU.orders.list.map(o => o[0] || o.k || o).join(' · ')); safe('ord', () => HU.orders.open()); return {}; } });
    L.reg({ id: 'veteranía:+1', nombre: 'Veteranía · +1 baja', cat: 'mecanicas', desc: 'suma una baja al contador de veteranía (rango sube cada 3)', noPieza: true, demo: () => { HU.vet.add(1); toast('Veteranía: rango ' + HU.vet.rank()); return {}; } });
  }
  L.reg({ id: 'ordenes:escuadra', nombre: 'Escuadra de prueba (4 soldados)', cat: 'mecanicas', desc: 'cuatro soldados de Eisenmark a tus órdenes; usá los botones Halten / Stellung / Sturm / Sammeln', learn: 'tropas', noPieza: true,
    spawn: (x, z, o) => { if (!T_) return null; const S = L.squad; const made = [0, 1, 2, 3].map(i => { const n = T_.make(i === 3 ? 'panzerabwehr' : 'linie', { x: x + (i - 1.5) * 2.2, z, ry: o.ry || 0 }); n.lv = level; n.sp = 3; if (level !== 11 && L.npcs.indexOf(n) < 0) L.npcs.push(n); return n; }); S.npcs.push(...made); L.order('sammeln'); return { g: made[0].g, remove() { for (const n of made) { const k = S.npcs.indexOf(n); if (k >= 0) S.npcs.splice(k, 1); const i = NPC11.indexOf(n); if (i >= 0) NPC11.splice(i, 1); const j = L.npcs.indexOf(n); if (j >= 0) L.npcs.splice(j, 1); if (n.g.parent) n.g.parent.remove(n.g); } } }; } });
  for (const k of Object.keys(ORD)) L.reg({ id: 'orden:' + k, nombre: ORD[k][0] + ' · ' + ORD[k][1], cat: 'mecanicas', desc: 'orden con nombre alemán a la escuadra de prueba', learn: 'tropas', noPieza: true, demo: () => { if (!L.squad.npcs.length) L.demo('ordenes:escuadra'); L.order(k); return {}; } });
  L.reg({ id: 'hud:oleada', nombre: 'Aviso de oleada', cat: 'mecanicas', desc: 'barra superior con cuenta regresiva (hud.aviso)', noPieza: true, demo: () => { if (HU) HU.aviso('OLEADA · Pasada por el norte', 8); return {}; } });
  /* ---- cerebro Aethrion ---- */
  L.reg({ id: 'ia:soldado', nombre: 'Soldado de prueba con cerebro', cat: 'ia', desc: 'enemigo real (AI33 + BRAIN50) a 25 m; el panel muestra miedo, moral y dudas', learn: 'ia', noPieza: true,
    spawn: (x, z) => { if (typeof sp10 !== 'function') return null; const e = sp10('fus', x, z, { force: true }); if (!e) return null; L.brainE = e; e.train = 1; return { g: e.g, e, remove() { try { kill(e); } catch (er) {} if (e.g.parent) e.g.parent.remove(e.g); if (L.brainE === e) L.brainE = null; } }; } });
  L.reg({ id: 'ia:miedo', nombre: 'Meter miedo al soldado de prueba', cat: 'ia', desc: 'BRAIN50.qa.fear(e, 0.9)', learn: 'ia', noPieza: true, demo: () => { if (L.brainE && window.BRAIN50 && BRAIN50.qa) BRAIN50.qa.fear(L.brainE, .9); else toast('Primero spawneá el soldado de prueba'); return {}; } });
  L.reg({ id: 'ia:rendir', nombre: 'Hacerlo rendirse', cat: 'ia', desc: 'BRAIN50.qa.surrender(e)', learn: 'ia', noPieza: true, demo: () => { if (L.brainE && window.BRAIN50 && BRAIN50.qa) BRAIN50.qa.surrender(L.brainE); else toast('Primero spawneá el soldado de prueba'); return {}; } });
  L.reg({ id: 'ia:toggle', nombre: 'Encender / apagar el cerebro', cat: 'ia', desc: 'BRAIN50.setOn(!on)', learn: 'ia', noPieza: true, demo: () => { if (window.BRAIN50) { const on = BRAIN50.setOn(!BRAIN50.on); toast('Cerebro Aethrion: ' + (on ? 'ENCENDIDO' : 'APAGADO')); } return {}; } });
  L.refreshUI();
};
function brainTick(dt) { L._bt = (L._bt || 0) - dt; if (L._bt > 0) return; L._bt = .3; const el = document.getElementById('lab50-br'); if (!el) return; const e = L.brainE, b = e && e.b50; el.textContent = 'Cerebro ' + (window.BRAIN50 && BRAIN50.on ? 'ON' : 'OFF') + (b ? ' · miedo ' + b.fear.toFixed(2) + ' · moral ' + b.mor.toFixed(2) + ' · dudas ' + (b.hes || 0).toFixed(2) + (b.sur ? ' · RENDIDO' : '') : ' · sin soldado de prueba'); }

/* ------------------------------------------------------------------ Banco de pruebas (paleta táctil) */
const UI = { cat: 'tropas', open: false };
function el(tag, css, txt) { const e = document.createElement(tag); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; }
const press = (e, fn) => { e.onclick = fn; e.ontouchstart = ev => { ev.preventDefault(); ev.stopPropagation(); fn(); }; };
L.open = function () {
  if (typeof document === 'undefined') return false; if (!L.defs.length) L.build();
  let p = document.getElementById('lab50'); if (!p) { p = el('div', 'position:fixed;top:6px;right:6px;bottom:6px;width:min(300px,46vw);z-index:60;background:rgba(18,22,26,.93);border:2px solid #c9a23a;color:#f3e6c4;font:13px sans-serif;display:flex;flex-direction:column;border-radius:6px;pointer-events:auto'); p.id = 'lab50'; document.body.appendChild(p); }
  UI.open = true; p.style.display = 'flex'; if (level !== 11) L.on = true; L.refreshUI(); return true;
};
L.close = function () { const p = document.getElementById('lab50'); if (p) p.style.display = 'none'; UI.open = false; if (level !== 11 && !L.made.length) L.on = false; };
L.toggle = () => (UI.open ? L.close() : L.open());
L.refreshUI = function () {
  const p = document.getElementById('lab50'); if (!p || !UI.open) return; p.innerHTML = '';
  const hd = el('div', 'display:flex;justify-content:space-between;align-items:center;padding:6px 8px;border-bottom:1px solid #c9a23a;font-weight:bold'); hd.appendChild(el('span', '', 'PRÜFSTAND · Banco de pruebas')); const x = el('button', 'min-width:44px;min-height:40px;font-size:18px', '×'); press(x, L.close); hd.appendChild(x); p.appendChild(hd);
  const tabs = el('div', 'display:flex;flex-wrap:wrap;gap:3px;padding:4px'); for (const c of Object.keys(L.cats)) { const n = L.list(c).length; if (!n) continue; const b = el('button', 'min-height:36px;padding:2px 6px;font-size:12px;' + (c === UI.cat ? 'background:#c9a23a;color:#111' : ''), L.cats[c].split(' ')[0] + ' ' + n); press(b, () => { UI.cat = c; L.refreshUI(); }); tabs.appendChild(b); } p.appendChild(tabs);
  const br = el('div', 'padding:2px 8px;font-size:12px;color:#9fd'); br.id = 'lab50-br'; p.appendChild(br);
  const ls = el('div', 'flex:1;overflow-y:auto;padding:4px;-webkit-overflow-scrolling:touch');
  for (const d of L.list(UI.cat)) { const b = el('button', 'display:block;width:100%;min-height:44px;margin:3px 0;text-align:left;padding:4px 8px;font-size:13px;background:#2b3138;color:#f3e6c4;border:1px solid #556;border-radius:4px'); b.innerHTML = '<b>' + d.nombre + '</b>' + (L.tried[d.id] ? ' ✓' : '') + '<br><span style="font-size:11px;opacity:.75">' + (d.desc || '').slice(0, 90) + '</span>'; press(b, () => { const r = d.demo ? L.demo(d.id) : L.spawn(d.id, null, null, {}); if (!r && !d.demo) toast('No se pudo crear ' + d.nombre); L.refreshUI(); }); ls.appendChild(b); }
  p.appendChild(ls);
  const ft = el('div', 'display:flex;gap:4px;padding:4px;border-top:1px solid #c9a23a'); for (const [t, f] of [['Limpiar', L.clear], ['Cerebro', () => L.demo('ia:toggle')], ['Postura', () => { if (P.pr) { P.pr = false; P.cr = false; } else if (P.cr) { P.cr = false; P.pr = true; } else P.cr = true; }]]) { const b = el('button', 'flex:1;min-height:44px;font-size:13px', t); press(b, f); ft.appendChild(b); } p.appendChild(ft);
};
L.button = function (show) {
  let b = document.getElementById('lab50-btn'); if (!b) { b = el('button', 'position:fixed;top:96px;left:6px;z-index:55;min-width:56px;min-height:44px;background:rgba(18,22,26,.85);color:#c9a23a;border:2px solid #c9a23a;border-radius:6px;font:bold 13px sans-serif;display:none', 'LAB'); b.id = 'lab50-btn'; document.body.appendChild(b); press(b, L.toggle); }
  b.style.display = show ? 'block' : 'none';
};
/* mesa del Prüfstand + carteles bilingües + tarjeta de bienvenida (solo nivel 11; posiciones libres medidas contra obstB/obst) */
const signTex = (l1, l2) => { const c = document.createElement('canvas'); c.width = 512; c.height = 192; const x = c.getContext('2d'); x.fillStyle = '#33281c'; x.fillRect(0, 0, 512, 192); x.strokeStyle = '#c9a23a'; x.lineWidth = 8; x.strokeRect(8, 8, 496, 176); x.textAlign = 'center'; x.textBaseline = 'middle';
  const fit = (t, px, w, f) => { let s = px; x.font = f + ' ' + s + 'px Georgia,serif'; while (x.measureText(t).width > 470 && s > 12) { s -= 2; x.font = f + ' ' + s + 'px Georgia,serif'; } };
  fit(l1, 66, 0, 'bold'); x.fillStyle = '#eadfc2'; x.fillText(l1, 256, 72); fit(l2, 38, 0, 'italic'); x.fillStyle = '#b9ae92'; x.fillText(l2, 256, 140); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
/* cartel propio (no usa el atlas de campo: ese se congela al terminar el build) */
L.sign = function (x, z, l1, l2, ry, w, y) { w = w || 3; const h = w * .375, g = new T.Group(), m = new T.MeshBasicMaterial({ map: signTex(l1, l2), side: T.DoubleSide });
  const pl = new T.Mesh(new T.PlaneGeometry(w, h), m); pl.position.y = (y || 2.2); g.add(pl); const q = PB(); for (const s of [-1, 1]) pBox(q, .14, (y || 2.2) + h / 2, .14, 0x4a3420, s * (w / 2 + .08), (y || 2.2) / 2 + h / 4, 0); pbMesh(q, g, VCV);
  g.position.set(x, 0, z); g.rotation.y = ry || 0; scene.add(g); return g; };
E.sub('build', X => safe('mesa', () => {
  const tx = X - 14, tz = 14, g = new T.Group(), q = PB();
  pBox(q, 2.8, .12, 1.3, 0x7a5a34, 0, .92, 0); for (const sx of [-1.25, 1.25]) for (const sz of [-.5, .5]) pBox(q, .1, .9, .1, 0x4a3420, sx, .45, sz);
  for (let i = 0; i < 6; i++) pBox(q, .34, .08 + (i % 3) * .06, .26, [0x5a6a74, 0x7a3a22, 0x3a5a3a, 0xc9a23a, 0x4a5a80, 0x6a5a40][i], -1.05 + i * .42, 1.02, .05);
  pBox(q, .9, .04, .6, 0xe8dfc6, 0, .99, .3);
  pbMesh(q, g, VCV); g.position.set(tx, 0, tz); scene.add(g); obstB.push({ x: tx, z: tz, hw: 1.5, hd: .8, h: 1 }); L.table = [tx, tz + 1.4];
  L.sign(tx, tz - .75, 'PRÜFSTAND', 'Banco de pruebas · botón LAB', 0, 3.0, 1.55);
  L.sign(X - 6, -13, 'TOKOVSKY', 'Ausbildung · seguí a Koller', Math.PI, 3.2, 2.0);
}));
let wel = false;
E.sub('frame', () => { if (wel || level !== 11 || L11.ph < 1 || L9.cine || !playing) return; wel = true; safe('bienvenida', () => {
  const d = el('div', 'position:fixed;left:50%;top:14%;transform:translateX(-50%);width:min(520px,88vw);z-index:70;background:rgba(18,22,26,.95);border:2px solid #c9a23a;border-radius:8px;color:#f3e6c4;font:15px/1.4 sans-serif;padding:14px 16px;text-align:left');
  d.innerHTML = '<b style="color:#c9a23a;font-size:17px">Willkommen in Tokovsky</b><br><b>Dos funciones en un solo campamento:</b><br>1. <b>Tutorial</b>: seguí a Koller por las fases y las 9 estaciones (cada una tiene su cartel alemán/castellano).<br>2. <b>Prüfstand (laboratorio)</b>: el botón <b>LAB</b> o la mesa del patio (USAR) abre un banco de pruebas para spawnear soldados de cada facción, blindados, caballos, el draco, la MG 08, trincheras, doctrinas y el cerebro Aethrion, en este o en cualquier nivel.<br><br>';
  const b = el('button', 'min-height:44px;min-width:120px;font-size:15px', 'Entendido'); press(b, () => d.remove()); d.appendChild(b); document.body.appendChild(d); setTimeout(() => d.remove(), 16000); }); });
E.sub('reset', () => { wel = false; const d = document.getElementById('lab50'); if (d && level !== 11) d.style.display = 'none'; });
/* en el nivel 11 el botón está siempre; la mesa del Prüfstand (USAR) también abre el banco */
safe('build0', () => L.build());
E.sub('frame', () => { if (level === 11 && playing && !L9.cine) L.button(true); });
{ const _w = works11; works11 = function () { const W = _w.apply(this, arguments); if (level === 11 && L.table && !L9.cine && !(E.cur)) W.push({ x: L.table[0], z: L.table[1], r: 3.4, dur: .5, lbl: 'Banco de pruebas (Prüfstand)', fn: () => L.open() }); return W; }; }
/* informe final */
{ const _e = E.report; E.report = function () { return _e.apply(this, arguments) + L.report(); }; }
/* ?lab=1 abre el banco en cualquier nivel */
if (typeof location !== 'undefined' && /[?&]lab=1/.test(location.search)) { setTimeout(() => safe('auto', () => { L.open(); L.button(true); }), 2500); }
})();
