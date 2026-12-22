/* SHADOWS OF 1919 · jugador, interacciones, objetivos, cinemáticas, HUD, controles (PC y táctil) y guardado. */
const $ = id => document.getElementById(id);
const DIFS = { recluta: { ojo: .7, punt: .7, dano: 14, sueno: 240 }, veterano: { ojo: 1, punt: 1, dano: 21, sueno: 150 }, sombra: { ojo: 1.35, punt: 1.2, dano: 30, sueno: 95 } };
let DIF = DIFS.veterano, dif = 'veterano', tiempo = 0, jugando = false, cine = null, pausa = false, fin = false;
const CLAVE = 'aethrion_shadows1919_v1', cuentas = { ko: 0, muertos: 0, alarmas: 0, cuerpos: 0, tiros: 0, inter: 0 };
const INICIO = { x: -20, z: 55 };
const obj = { planos: false, vagon: false, telegrafo: false, preso: false, energia: false, salida: false }; let mecha = 0, infoN = 0;

const jugador = Object.assign(new Y.GameEntity(), { x: INICIO.x, z: INICIO.z, yaw: PI, vida: 100, pose: 0, vel: 0, balas: 5, reserva: 10, piedras: 6, granadas: 0, vendas: 3, visible: 0, enMata: false, disfraz: false, delata: 0, carga: null, tCiclo: 0, tRec: 0, altoPecho: 1.3, altoCab: 1.65, sangra: 0,
  herir(n, g) { if (fin || this.vida <= 0) return; this.vida -= n; if (n > 18) this.sangra = Math.min(3, this.sangra + 1); $('dano').style.opacity = .8; Son.golpe(); soltar(); if (this.vida <= 0) { this.vida = 0; morir(); } } });
const ropaPropia = vestirSoldado({ fac: 'zhenghua', seed: 5, hat: 'cap', hatC: 0x4e4a36, coat: 0x5c5640, pants: 0x4e4a38, puttee: 0x4a4636, pack: false }, 'berthier'), ropaAjena = vestirSoldado({ fac: 'eisenmark', seed: 5, hat: 'stahl', pack: false }); ropaAjena.visible = false;
let jm = ropaPropia; const C = { yaw: PI, pit: -.08, lado: 1, d: 2.7, fov: 58, prism: false, sac: 0 }, ent = { x: 0, z: 0, corre: false, apunta: false, usa: false, inter: false };

function aviso(t) { const d = document.createElement('div'); d.textContent = t; $('avisos').appendChild(d); setTimeout(() => d.remove(), 5200); while ($('avisos').children.length > 3) $('avisos').firstChild.remove(); }
function soltar() { if (jugador.carga) { jugador.carga = null; } }
const adelante = a => ({ x: Math.sin(a), z: Math.cos(a) });

/* ---- interacciones: mantener pulsado ---- */
const COSAS = [
  { x: -4, z: -31.4, t: 'Fotografiar los planos', s: 2, ok: () => !obj.planos, f() { obj.planos = true; destello(); logro('Planos fotografiados: Eisenmark excava bajo la cordillera'); } },
  { x: 28, z: -10.2, t: 'Colocar la carga en el vagón', s: 2.8, ok: () => !obj.vagon && !mecha, f() { mecha = 40; aviso('Mecha de 40 segundos. Aléjate del andén.'); } },
  { x: -28, z: 1.8, t: 'Cortar el telégrafo', s: 1.8, ok: () => !obj.telegrafo, f() { obj.telegrafo = true; puesto.telegrafo = false; logro('Telégrafo cortado: no podrán pedir refuerzos'); } },
  { x: -9.6, z: 9.2, t: 'Sabotear el generador', s: 2, ok: () => energia, f() { obj.energia = true; cortarEnergia(); logro('Generador parado: el puesto queda a oscuras'); ruido(-9, 9, 26, 'golpe'); } },
  { x: -30.4, z: -30.4, t: 'Liberar al prisionero', s: 2, ok: () => !obj.preso, f() { obj.preso = true; preso.libre = true; Son.m('door_steel_open', .6, preso); for (const g of guardias) g.marca = 60; logro('Prisionero libre: te señala a toda la guarnición'); preso.camino = ruta(preso, { x: -43, z: -6.5 }); } }];
COSAS.push({ x: 17.6, z: -7.1, t: 'Tomar granadas', s: 1, ok: () => !obj.granadas, f() { obj.granadas = true; jugador.granadas += 2; aviso(TACTIL ? 'Dos granadas de mango: botón Granada' : 'Dos granadas de mango: G para lanzar'); Son.cerrojo(); } }, { x: 31.2, z: 4.4, t: 'Tomar munición del armero', s: 1.2, ok: () => !obj.armero, f() { obj.armero = true; jugador.reserva += 15; aviso('15 cartuchos'); Son.cerrojo(); } });
const preso = { x: -31, z: -29.6, camino: [], libre: false, m: vestirSoldado({ coat: 0x6a6252, pants: 0x4a463c, seed: 21, hat: 'none', pack: false, kit: {} }, false) };
function pj(g) { const f = adelante(g.yaw), d = g.dist(jugador) || 1; return ((jugador.x - g.x) * f.x + (jugador.z - g.z) * f.z) / d; }
function opciones() {
  const o = [], J = jugador; if (J.carga) return [{ k: 'E', t: 'Soltar el cuerpo', s: 0, f: soltar }];
  for (const g of guardias) if (g.vivo && g.dist(J) < 1.75 && J.pose < 2 && !['COMBATE', 'ALARMA'].includes(g.en) && (pj(g) < .25 || J.disfraz) && trazo(J.x, 1.2, J.z, g.x, 1.2, g.z) >= 1) { o.push({ k: 'E', t: 'Reducir en silencio', s: .9, g, f() { g.caer(true); Son.golpe(g); ruido(g.x, g.z, 3, 'golpe'); } }, { k: 'V', t: 'Interrogar', s: 2.2, g, f() { interrogar(g); } }); return o; }
  for (const c of COSAS) if (c.ok() && hyp(c.x - J.x, c.z - J.z) < 1.9) { o.push({ k: 'E', t: c.t, s: c.s, f: c.f }); return o; }
  let b = null; for (const g of guardias) if (!g.vivo && g.dist(J) < 1.6 && (!b || g.dist(J) < b.dist(J))) b = g;
  if (b) { o.push({ k: 'E', t: 'Arrastrar el cuerpo', s: 0, f() { J.carga = b; J.pose = 1; } }); if (!J.disfraz && !b.oficial) o.push({ k: 'V', t: 'Ponerse su uniforme', s: 2.5, f() { J.disfraz = true; ropaPropia.visible = false; ropaAjena.visible = true; jm = ropaAjena; J.reserva += 5; b.m.visible = true; aviso('Con su uniforme pasas de lejos. Correr, agacharte o apuntar te delata; el oficial te reconoce de cerca.'); } }); }
  if (listoSalir() && hyp(J.x - INICIO.x, J.z - INICIO.z) < 4) o.unshift({ k: 'E', t: 'Retirarse al paso', s: 1, f: terminar });
  return o;
}
const listoSalir = () => obj.planos && obj.vagon;
function interrogar(g) {
  cuentas.inter++; const T0 = ['«La línea del telégrafo sale de la caseta del oeste. Sin ella, nadie vendrá.»', '«El capitán guarda los planos en la comandancia, al norte. Sale a fumar a la puerta.»', '«Hay un hombre encerrado en el calabozo, al noroeste. Conoce las rondas.»', '«El generador está junto al portón. Alimenta el reflector.»']; aviso(T0[infoN++ % T0.length]);
  for (const o of guardias) if (o.dist(g) < 45) o.marca = Math.max(o.marca, 40); g.caer(true); Son.golpe(g);
}
let accion = null;
function tickInteraccion(dt) {
  const op = opciones(); let act = null; for (const o of op) if ((o.k === 'E' && ent.usa) || (o.k === 'V' && ent.inter)) { act = o; break; }
  if (act && ent.nuevo !== false) { if (!accion || accion.t !== act.t) { accion = { t: act.t, p: 0, g: act.g }; if (act.g) act.g.preso = true; } accion.p += dt; if (accion.p >= act.s) { ent.nuevo = false; const f = act.f; if (act.g) act.g.preso = false; accion = null; f(); } } else if (accion) { if (accion.g) { accion.g.preso = false; if (accion.g.vivo) { accion.g.pista = { x: jugador.x, z: jugador.z, t: tiempo }; accion.g.sosp = 1; accion.g.pasar('ALARMA'); } } accion = null; }
  if (!ent.usa && !ent.inter) ent.nuevo = true;
  const h = op.map(o => `<div><b>${TACTIL ? (o.k === 'E' ? 'Acción' : 'Extra') : o.k}</b>${o.t}${accion && accion.t === o.t ? `<i style="width:${Math.min(100, accion.p / (o.s || .1) * 100)}%"></i>` : ''}</div>`).join(''); if (h !== tickInteraccion.h) $('ops').innerHTML = tickInteraccion.h = h;
  return !!accion;
}
function logro(t) { aviso(t); Son.bien(); pintarObj(); guardar(); }
function destello() { $('flash').style.opacity = 1; Son.seco(); setTimeout(() => $('flash').style.opacity = 0, 60); }

/* ---- fusil, piedras, vendas ---- */
const dirCam = new T.Vector3();
function disparar() {
  const J = jugador; if (!ent.apunta || J.tCiclo > 0 || J.tRec > 0 || J.carga || C.prism || accion) return; if (!J.balas) { Son.seco(); recargar(); return; }
  J.balas--; J.tCiclo = 1.35; J.tTiro = .25; cuentas.tiros++; J.delata = 8; Son.tiro(J); setTimeout(() => Son.cerrojo(), 380); ruido(J.x, J.z, 58, 'tiro');
  cam.getWorldDirection(dirCam); const s = J.vel > .4 ? .02 : .003, o = cam.position, d = dirCam; d.x += (Math.random() - .5) * s; d.y += (Math.random() - .5) * s; d.z += (Math.random() - .5) * s; d.normalize(); C.pit += .035; C.yaw += (Math.random() - .5) * .02;
  const L = 90, muro = trazo(o.x, o.y, o.z, o.x + d.x * L, o.y + d.y * L, o.z + d.z * L) * L; let mejor = muro, blanco = null, cab = false;
  for (const g of guardias) if (g.vivo) for (const [y, r, h] of [[1.72, .17, 1], [1.25, .32, 0], [.6, .28, 0]]) { const vx = g.x - o.x, vy = y - o.y, vz = g.z - o.z, t = vx * d.x + vy * d.y + vz * d.z; if (t < 1 || t > mejor) continue; if (hyp(vx - d.x * t, vy - d.y * t, vz - d.z * t) < r) { mejor = t; blanco = g; cab = !!h; } }
  const f = adelante(J.yaw); chispa(J.x + f.x * 1.1, J.altoPecho + .12, J.z + f.z * 1.1, { c: 0xffd070, s: .13, k: 1.6, T: .07 });
  if (blanco) { blanco.herir(cab ? 200 : 65, cab); $('mira').className = 'da'; setTimeout(() => $('mira').className = '', 160); } else if (muro < L) { Son.impacto({ x: o.x + d.x * muro, z: o.z + d.z * muro }, Math.random() < .3); chispa(o.x + d.x * muro, o.y + d.y * muro, o.z + d.z * muro, { c: 0xc8c4b8, s: .07, k: .9, T: .4 }); }
}
function recargar() { const J = jugador; if (J.tRec > 0 || J.balas > 4 || !J.reserva) return; J.tRec = 2.8; Son.cerrojo(); }
const vuelos = [];
function piedra() { const J = jugador; if (!J.piedras || J.carga || !jugando) return; J.piedras--; cam.getWorldDirection(dirCam); const m = new T.Mesh(new T.DodecahedronGeometry(.07), new T.MeshLambertMaterial({ color: 0x8a8f98 })); m.position.set(J.x, J.altoCab, J.z); escena.add(m); vuelos.push({ m, v: new T.Vector3(dirCam.x * 13, dirCam.y * 13 + 4.2, dirCam.z * 13) }); }
function lanzarGranada() { const J = jugador; if (!J.granadas || J.carga || !jugando) return; J.granadas--; cam.getWorldDirection(dirCam); const m = granadaG ? granadaG.clone() : new T.Mesh(new T.CylinderGeometry(.04, .04, .3), new T.MeshLambertMaterial({ color: 0x3a4038 })); m.position.set(J.x, J.altoCab, J.z); escena.add(m); vuelos.push({ m, gr: 3.2, v: new T.Vector3(dirCam.x * 12, dirCam.y * 12 + 4.5, dirCam.z * 12) }); }
function estallarGranada(p) { Son.granada(p); C.sac = Math.max(C.sac, .7 * Son.d(p, 14)); for (let i = 0; i < 16; i++) chispa(p.x, .4, p.z, { c: [0xffc060, 0xff7a28, 0x4a443c][i % 3], s: .3, k: 2.2, T: .5 + Math.random() * .6, v: [Math.random() * 9 - 4.5, 2 + Math.random() * 5, Math.random() * 9 - 4.5], g: 6, a: .9 }); const dan = o => { const d = hyp(o.x - p.x, o.z - p.z); return d < 6.5 && trazo(p.x, .5, p.z, o.x, 1, o.z) >= 1 ? (6.5 - d) * 34 : 0; }; for (const g of guardias) { const n = g.vivo ? dan(g) : 0; if (n) g.herir(n); } const n = dan(jugador); if (n) jugador.herir(n); jugador.delata = 8; ruido(p.x, p.z, 75, 'explosion'); }
function tickPiedras(dt) { for (let i = vuelos.length - 1; i >= 0; i--) { const p = vuelos[i]; if (!p.gr) continue; const a = p.m.position; if ((p.gr -= dt) <= 0) { escena.remove(p.m); vuelos.splice(i, 1); estallarGranada(a); continue; } if (p.fin) continue; const b = vA.copy(a).addScaledVector(p.v, dt); p.v.y -= 12 * dt; p.m.rotation.x += dt * 9; if (b.y < .08) { p.v.set(p.v.x * .4, -p.v.y * .3, p.v.z * .4); a.y = .08; if (p.v.length() < 1.2) p.fin = 1; } else if (trazo(a.x, a.y, a.z, b.x, b.y, b.z) < 1) { p.v.x *= -.35; p.v.z *= -.35; } else a.copy(b); }
  tickPiedras0(dt); }
function tickPiedras0(dt) { for (let i = vuelos.length - 1; i >= 0; i--) { const p = vuelos[i]; if (p.gr) continue; const a = p.m.position, b = vA.copy(a).addScaledVector(p.v, dt); p.v.y -= 12 * dt; const k = trazo(a.x, a.y, a.z, b.x, b.y, b.z); if (k < 1 || b.y < .06) { Son.piedra(a); ruido(a.x, a.z, 15, 'piedra'); escena.remove(p.m); vuelos.splice(i, 1); } else a.copy(b); } }
function vendar() { const J = jugador; if (!J.vendas || J.tVenda > 0 || (J.vida > 99 && !J.sangra)) return; J.vendas--; J.tVenda = 2.5; aviso('Vendando la herida…'); }
function postura(n) { const J = jugador; if (J.carga) return; const q = J.pose === n ? 0 : n; if (q < J.pose) { const alto = q ? 1.1 : 1.7; if (cajas.some(c => !c.off && c.y0 > .4 && c.y0 < alto && Math.abs(J.x - c.x) < c.hw + .3 && Math.abs(J.z - c.z) < c.hd + .3)) return; } J.pose = q; }

function tickJugador(dt) {
  const J = jugador, ocup = tickInteraccion(dt); if (!jugando) return; let mx = ent.x, mz = ent.z, m = Math.min(1, hyp(mx, mz)); if (ocup || J.tVenda > 0) m = 0;
  const apunta = ent.apunta && !J.carga, corre = ent.corre && m > .5 && J.pose === 0 && !apunta && !J.carga, vm = J.carga ? 1 : J.pose === 2 ? .75 : J.pose === 1 ? 1.7 : apunta ? 1.3 : corre ? 4.5 : 2;
  const f = adelante(C.yaw); let vx = 0, vz = 0; if (m > .1) { const L = hyp(mx, mz); mx /= L; mz /= L; vx = (f.x * mz - f.z * mx) * vm * Math.max(.45, m); vz = (f.z * mz + f.x * mx) * vm * Math.max(.45, m); }
  const ox = J.x, oz = J.z; J.x += vx * dt; J.z += vz * dt; empujar(J, J.pose === 2 ? .34 : .3, [1.7, 1.1, .6][J.pose]); J.vel = lerp(J.vel, hyp(J.x - ox, J.z - oz) / dt, .3);
  if (apunta) J.yaw += angDif(C.yaw, J.yaw) * Math.min(1, dt * 14); else if (m > .1) J.yaw += angDif(Math.atan2(vx, vz) + (J.carga ? PI : 0), J.yaw) * Math.min(1, dt * 9);
  J.altoPecho = [1.3, .85, .28][J.pose]; J.altoCab = [1.68, 1.15, .42][J.pose]; J.enMata = J.pose > 0 && arbustos.some(a => hyp(a.x - J.x, a.z - J.z) < a.r);
  J.luz = nivelLuz(J, J.altoPecho); J.fuente = nivelLuz.f; J.visible = clamp([1, .6, .34][J.pose] * (.22 + .78 * J.luz) * (J.vel > 3 ? 1.35 : J.vel > .3 ? 1 : .75) * (J.enMata ? .14 : 1), 0, 1); J.delata = Math.max(0, J.delata - dt, corre || apunta || J.pose || J.carga ? 1.2 : 0);
  if (J.vel > .3) { J.pd = (J.pd || 0) + J.vel * dt; if (J.pd > (corre ? 1.3 : .8)) { J.pd = 0; const k = J.pose === 2 ? .15 : J.pose === 1 ? .3 : corre ? 1.4 : .7; Son.paso(J, k); if (J.pose < 2) huella(J); else if (Math.abs(J.x + 46) < 1.5) Son.m('barbed_wire', .35); ruido(J.x, J.z, J.pose === 2 ? .6 : J.pose === 1 ? 1.5 : corre ? 12 : 4.2, 'paso'); } }
  if (J.carga) { const a = adelante(J.yaw), c = J.carga; c.x = J.x + a.x * .9; c.z = J.z + a.z * .9; c.yaw = J.yaw; }
  J.tCiclo = Math.max(0, J.tCiclo - dt); J.tTiro = Math.max(0, (J.tTiro || 0) - dt); if (J.tRec > 0 && (J.tRec -= dt) <= 0) { const n = Math.min(5 - J.balas, J.reserva); J.balas += n; J.reserva -= n; } if (J.tVenda > 0 && (J.tVenda -= dt) <= 0) { J.vida = Math.min(100, J.vida + 45); J.sangra = 0; }
  if (J.sangra) { J.vida = Math.max(8, J.vida - J.sangra * .45 * dt); }
  const mv = J.vel > .25; const s = J.tRec > 0 && J.pose < 2 && !mv ? 'recarga' : J.pose === 2 ? (mv ? 'arrastre' : apunta ? 'tumbado' : 'tumbado_quieto') : J.pose === 1 ? (apunta && !mv ? 'apuntar_agachado' : mv ? 'avance_agachado' : 'agachado') : apunta && !mv ? 'apuntar' : corre ? 'trotar' : mv ? 'caminar' : 'cadera';
  jm.position.set(J.x, 0, J.z); jm.rotation.y = J.yaw; ANIMSOLD.actualizar(jm, s, dt, { vel: Math.max(.5, J.vel), pitch: apunta ? C.pit : 0 }); jm.visible = !C.prism;
  if (mecha > 0 && (mecha -= dt) <= 0) { mecha = 0; obj.vagon = true; puesto.via = false; volarVagon(); Son.estalla({ x: 28, z: -12 }); C.sac = 1; for (let i = 0; i < 26; i++) chispa(28 + Math.random() * 5 - 2.5, 1 + Math.random() * 2, -12, { c: [0xffb040, 0xff6a20, 0x3a322c][i % 3], s: .6, k: 3.5, T: .7 + Math.random(), v: [Math.random() * 12 - 6, 4 + Math.random() * 8, Math.random() * 12 - 6], g: 6, a: .9 }); const d = hyp(J.x - 28, J.z + 12); if (d < 11) J.herir((11 - d) * 12); for (const g of guardias) if (g.vivo && hyp(g.x - 28, g.z + 12) < 6) g.caer(false); if (J.vida > 0) { ruido(28, -12, 300, 'explosion'); logro('Munición destruida y vía cortada: no llegarán trenes'); if (listoSalir()) aviso('Vuelve al bosque del sur para retirarte'); } }
}
function tickPreso(dt) { if (!preso.m.visible) return; let s = 'agachado', v = 0; if (preso.libre) { const p = preso.camino[0]; if (p) { const d = hyp(p.x - preso.x, p.z - preso.z); if (d < .4) preso.camino.shift(); else { v = 2.6; preso.yaw = Math.atan2(p.x - preso.x, p.z - preso.z); preso.x += (p.x - preso.x) / d * v * dt; preso.z += (p.z - preso.z) / d * v * dt; s = 'trotar'; } } else { preso.m.visible = false; aviso('El prisionero cruzó la alambrada del oeste'); } } preso.m.position.set(preso.x, 0, preso.z); preso.m.rotation.y = preso.yaw || PI / 2; ANIMSOLD.actualizar(preso.m, s, dt, { vel: v || .5 }); }

/* ---- cámara ---- */
function tickCam(dt) {
  if (cine) return; const J = jugador, ap = ent.apunta && !J.carga; C.sac = Math.max(0, C.sac - dt * .8); const f = adelante(C.yaw), cp = Math.cos(C.pit), h = [1.62, 1.12, .62][J.pose]; C.h = lerp(C.h || h, h, Math.min(1, dt * 9)); C.lx = lerp(C.lx === undefined ? 1 : C.lx, C.lado, Math.min(1, dt * 9));
  C.d = lerp(C.d, ap ? 1.35 : 2.8, Math.min(1, dt * 9)); C.fov = lerp(C.fov, C.prism ? 13 : ap ? 40 : 58, Math.min(1, dt * 12)); const lat = (ap ? .48 : .5) * C.lx, sac = C.sac * C.sac * .25;
  let bx = J.x, by = C.h, bz = J.z; if (!C.prism) { const sx = J.x - f.z * lat, sz = J.z + f.x * lat; const k = Math.max(0, trazo(J.x, by, J.z, sx, by, sz) - .15); bx = J.x + (sx - J.x) * k; bz = J.z + (sz - J.z) * k; const tx = bx - f.x * cp * C.d, ty = Math.max(.25, by + .12 - Math.sin(C.pit) * C.d), tz = bz - f.z * cp * C.d, q = trazo(bx, by, bz, tx, ty, tz), q2 = q < 1 ? Math.max(.05, q - .08) : 1; bx += (tx - bx) * q2; by += (ty - by) * q2; bz += (tz - bz) * q2; }
  cam.position.set(bx + (Math.random() - .5) * sac, by + (Math.random() - .5) * sac, bz + (Math.random() - .5) * sac); cam.lookAt(cam.position.x + f.x * cp, cam.position.y + Math.sin(C.pit), cam.position.z + f.z * cp); if (Math.abs(cam.fov - C.fov) > .05) { cam.fov = C.fov; cam.updateProjectionMatrix(); }
  jm.visible = !C.prism && hyp(bx - J.x, bz - J.z) > .45;
  if (C.prism) for (const g of guardias) if (g.vivo) { vA.set(g.x, 1.3, g.z).project(cam); if (vA.z < 1 && hyp(vA.x, vA.y) < .3 && trazo(J.x, J.altoCab, J.z, g.x, 1.4, g.z) >= 1) { if (g.marca < 1) Son.seco(); g.marca = Math.max(g.marca, 45); } }
}

/* ---- cinemáticas con los personajes y el escenario del juego ---- */
const ESCENAS = {
  intro: [[6, [-34, 22, 62], [10, 14, 34], [0, 2, 0], [0, 2, -20], 'Invierno de 1919. Vertiente oriental de las Cuatro Coronas.'], [6, [38, 5, -3], [18, 3.5, -4], [28, 1.5, -12], [27, 1.5, -12], 'Eisenmark ha llevado una vía hasta aquí. Los vagones suben llenos de explosivo y bajan vacíos.'], [6, [8, 3, -18], [3, 2.6, -21], [3, 1.6, -29], [0, 1.6, -30], 'Zheng-Hua necesita saber qué buscan bajo la montaña. Oficialmente, aquí no hay nadie.'], [5.5, [-23, 1.5, 51], [-21.4, 1.7, 52.6], [-20, 1.2, 55], [-20, 1.35, 55], 'Lin Wei cruza la frontera al caer la noche, con un fusil, una cámara y una sola carga.']],
  fin: [[5, [-17, 1.6, 51], [-16, 2.4, 48], [-20, 1.2, 55], [-20, 1.2, 55], 'Lin Wei vuelve al bosque antes de que cambie la guardia.'], [6, [16, 8, 10], [10, 16, 30], [28, 2, -12], [20, 2, -12], 'Detrás, el andén arde. Las fotografías dicen algo peor: la excavación ya ha encontrado una puerta.']] };
function cinematica(n, luego) { cine = { l: ESCENAS[n], i: 0, t: 0, luego }; document.body.classList.add('cine'); jugando = false; jm.position.set(jugador.x, 0, jugador.z); }
function saltar() { if (!cine) return; const f = cine.luego; cine = null; document.body.classList.remove('cine'); $('sub').textContent = ''; f(); }
function tickCine(dt) { if (!cine) return; const e = cine.l[cine.i]; cine.t += dt; const k = clamp(cine.t / e[0], 0, 1), s = k * k * (3 - 2 * k), v = i => lerp(e[1][i], e[2][i], s), w = i => lerp(e[3][i], e[4][i], s); cam.position.set(v(0), v(1), v(2)); cam.lookAt(w(0), w(1), w(2)); if (cam.fov !== 46) { cam.fov = 46; cam.updateProjectionMatrix(); } if ($('sub').textContent !== e[5]) $('sub').textContent = e[5]; if (k >= 1) { cine.t = 0; if (++cine.i >= cine.l.length) saltar(); } }

/* ---- guardado ---- */
function guardar() { if (jugador.vida <= 0) return; const J = jugador, s = { v: 1, dif, t: tiempo, obj: Object.assign({}, obj), J: ['x', 'z', 'yaw', 'vida', 'pose', 'balas', 'reserva', 'piedras', 'granadas', 'vendas', 'disfraz', 'sangra'].reduce((o, k) => (o[k] = J[k], o), {}), cuentas, puesto, infoN, g: guardias.map(g => ({ x: g.x, z: g.z, yaw: g.yaw, vivo: g.vivo, ko: g.ko, d: g.despierta, vida: g.vida, h: g.hallado })) }; try { localStorage.setItem(CLAVE, JSON.stringify(s)); } catch (e) { } guardar.ult = JSON.stringify(s); }
function leer() { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { return null; } }
function cargar(s) {
  dif = s.dif; DIF = DIFS[dif]; tiempo = s.t; Object.assign(obj, s.obj); Object.assign(jugador, s.J); Object.assign(cuentas, s.cuentas); Object.assign(puesto, s.puesto); infoN = s.infoN; if (jugador.disfraz) { ropaPropia.visible = false; ropaAjena.visible = true; jm = ropaAjena; } if (obj.energia) cortarEnergia(); if (obj.vagon) volarVagon(); if (obj.preso) preso.m.visible = false;
  s.g.forEach((d, i) => { const g = guardias[i] || new Guardia({ p: [[d.x, d.z], [10, 0], [-10, -14]] }, i); g.x = d.x; g.z = d.z; g.yaw = d.yaw; g.vida = d.vida; if (!d.vivo) { g.vivo = false; g.ko = d.ko; g.despierta = d.d; g.hallado = d.h; g.tCae = .98; g.m.userData.gun.visible = false; } }); C.yaw = jugador.yaw; }

/* ---- HUD ---- */
function pintarObj() {
  const l = [['planos', 'Fotografiar los planos de la comandancia', 1], ['vagon', 'Volar el vagón de munición', 1], ['salida', 'Retirarse al bosque del sur', 1], ['telegrafo', 'Cortar el telégrafo'], ['energia', 'Parar el generador'], ['preso', 'Liberar al prisionero']];
  $('obj').innerHTML = l.map(o => `<li class="${obj[o[0]] ? 'ok' : ''} ${o[2] ? '' : 'op'}">${o[1]}</li>`).join('');
}
const cap = $('capa'), k2 = cap.getContext('2d'); let W, H;
function medir() { W = innerWidth; H = innerHeight; ren.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix(); const d = Math.min(2, devicePixelRatio); cap.width = W * d; cap.height = H * d; k2.setTransform(d, 0, 0, d, 0, 0); } addEventListener('resize', medir); medir();
const PUNTOS = () => [!obj.planos && [-4, -32, 'Planos'], !obj.vagon && !mecha && [28, -12, 'Vagón'], listoSalir() && [INICIO.x, INICIO.z, 'Salida'], !obj.telegrafo && [-29, 2, 'Telégrafo', 1], energia && [-9.6, 10, 'Generador', 1], !obj.preso && [-31, -30, 'Calabozo', 1]].filter(Boolean);
function texto(t, x, y, c, s) { k2.font = `${s || 14}px Georgia,serif`; k2.textAlign = 'center'; k2.lineWidth = 3; k2.strokeStyle = 'rgba(6,10,18,.75)'; k2.strokeText(t, x, y); k2.fillStyle = c; k2.fillText(t, x, y); }
function hud() {
  k2.clearRect(0, 0, W, H); if (cine || !jugando) return; const J = jugador, rumbo = (Math.atan2(Math.sin(C.yaw), -Math.cos(C.yaw)) + 2 * PI) % (2 * PI), an = Math.min(420, W * .5), X = a => W / 2 + angDif(a, rumbo) / 1.1 * an / 2;
  k2.strokeStyle = 'rgba(220,228,244,.35)'; k2.lineWidth = 1; k2.beginPath(); for (let i = 0; i < 48; i++) { const a = i * PI / 24; if (Math.abs(angDif(a, rumbo)) < 1.1) { k2.moveTo(X(a), 30); k2.lineTo(X(a), i % 6 ? 34 : 38); } } k2.stroke();
  ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'].forEach((n, i) => { const a = i * PI / 4; if (Math.abs(angDif(a, rumbo)) < 1.05) texto(n, X(a), 25, '#dfe6f4', 14); });
  let rot = null; for (const p of PUNTOS()) { const a = Math.atan2(p[0] - J.x, -(p[1] - J.z)), d = clamp(angDif(a, rumbo), -1.1, 1.1), x = W / 2 + d / 1.1 * an / 2; k2.fillStyle = p[3] ? '#9fb0c8' : '#f0b04a'; k2.beginPath(); k2.moveTo(x, 40); k2.lineTo(x - 5, 48); k2.lineTo(x + 5, 48); k2.fill(); if (Math.abs(d) < .3 && (!rot || Math.abs(d) < rot.d)) rot = { d: Math.abs(d), f: () => texto(`${p[2]} · ${hyp(p[0] - J.x, p[1] - J.z) | 0} m`, x, 63, p[3] ? '#b4c2da' : '#f0b04a', 13) }; }
  if (rot) rot.f();
  for (const g of guardias) { if (!g.vivo) continue; const d = g.dist(J); vA.set(g.x, 2.25, g.z).project(cam); const fr = vA.z < 1, sx = (vA.x * .5 + .5) * W, sy = (-vA.y * .5 + .5) * H; if (fr && (g.marca > 0 || g.sosp > .15 && d < 40)) { k2.fillStyle = COL[g.en]; k2.globalAlpha = g.marca > 0 ? .95 : .8; k2.beginPath(); k2.moveTo(sx, sy + 5); k2.lineTo(sx - 5, sy - 3); k2.lineTo(sx + 5, sy - 3); k2.fill(); k2.globalAlpha = 1; } if (fr && g.voz && d < 32) texto(g.voz, sx, sy - 10, '#f4ead0', 14);
    if (g.sosp > .05 && (g.ve || g.sosp > .3) && d < 45) { const a = Math.atan2(Math.sin(C.yaw - Math.atan2(g.x - J.x, g.z - J.z)), Math.cos(C.yaw - Math.atan2(g.x - J.x, g.z - J.z))), R = Math.min(W, H) * .2; k2.strokeStyle = COL[g.en]; k2.globalAlpha = .35 + g.sosp * .6; k2.lineWidth = 3 + g.sosp * 5; k2.beginPath(); k2.arc(W / 2, H / 2, R, a - PI / 2 - .1 - g.sosp * .16, a - PI / 2 + .1 + g.sosp * .16); k2.stroke(); k2.globalAlpha = 1; } }
  if (C.prism) { k2.fillStyle = '#05080e'; k2.beginPath(); k2.rect(0, 0, W, H); const R = Math.min(W * .27, H * .44); k2.arc(W / 2 - R * .72, H / 2, R, 0, 7, true); k2.fill('evenodd'); k2.fillStyle = '#05080e'; k2.globalCompositeOperation = 'destination-out'; for (const s of [-1, 1]) { k2.beginPath(); k2.arc(W / 2 + s * R * .72, H / 2, R, 0, 7); k2.fill(); } k2.globalCompositeOperation = 'source-over'; }
}
let tH = 0;
function hudLento(dt) { if ((tH -= dt) > 0) return; tH = .12; const J = jugador, e = estadoGeneral(); $('estado').textContent = NOMBRE[e]; $('estado').style.color = COL[e]; $('vida').style.width = J.vida + '%'; $('sangra').textContent = J.sangra ? 'Sangrando' : ''; $('muni').textContent = `${J.balas} / ${J.reserva}`; $('cosas').textContent = `Piedras ${J.piedras} · Granadas ${J.granadas} · Vendas ${J.vendas}`; const v = J.visible; Son.vivo(); $('ojo').style.background = v < .22 ? '#7fa6e0' : v < .45 ? '#f0b04a' : '#ff5a3a'; $('penumbra').style.opacity = jugando ? clamp(1 - v * 3, 0, 1) : 0; $('ojo').style.width = v * 100 + '%'; $('ojoT').textContent = (J.enMata ? 'Oculto en la maleza' : J.fuente || '') + (J.disfraz ? ' · disfrazado' : ''); $('mecha').textContent = mecha ? `Mecha ${Math.ceil(mecha)} s` : ''; $('mira').style.display = ent.apunta && !C.prism && jugando ? 'block' : 'none'; if ($('dano').style.opacity > 0) $('dano').style.opacity = Math.max(J.vida < 35 ? .3 : 0, $('dano').style.opacity - .07); if ($('pose')) $('pose').textContent = ['De pie', 'Agachado', 'Cuerpo a tierra'][J.pose]; }

/* ---- pantallas ---- */
function pantalla(n) { for (const e of document.querySelectorAll('.pant')) e.hidden = e.id !== n; document.body.classList.toggle('menu', !!n); }
function empezar(s) { pantalla(null); Son.abrir(); if (!TACTIL) atrapar(); if (s) { cargar(s); pintarObj(); jugando = true; } else { DIF = DIFS[dif]; pintarObj(); cinematica('intro', () => { jugando = true; C.yaw = jugador.yaw = PI; guardar(); aviso(TACTIL ? 'Palanca izquierda para moverte, arrastra a la derecha para mirar' : 'WASD moverse · C agacharse · Z tumbarse · E acción'); setTimeout(() => aviso('El portón está vigilado. Al oeste, la alambrada tiene un hueco a ras de suelo.'), 5500); }); } }
function morir() { jugando = false; jm.rotation.set(-PI / 2, jugador.yaw, 0, 'YXZ'); jm.position.y = .17; if (document.exitPointerLock) document.exitPointerLock(); setTimeout(() => pantalla('muerte'), 1400); }
function terminar() {
  obj.salida = true; fin = true; pintarObj(); for (const g of guardias) g.voz = null; cinematica('fin', () => {
    if (document.exitPointerLock) document.exitPointerLock(); const q = cuentas, r = !q.alarmas && !q.muertos ? 'Fantasma' : !q.alarmas ? 'Sombra' : q.alarmas < 3 ? 'Explorador' : 'Soldado', m = tiempo / 60 | 0;
    $('rango').textContent = r; $('datos').innerHTML = [['Tiempo', `${m} min ${tiempo % 60 | 0} s`], ['Alarmas', q.alarmas], ['Reducidos', q.ko], ['Muertos', q.muertos], ['Cuerpos descubiertos', q.cuerpos], ['Disparos', q.tiros]].map(a => `<tr><td>${a[0]}</td><td>${a[1]}</td></tr>`).join('');
    $('consec').innerHTML = [obj.telegrafo ? 'El mando de Eisenmark tardará días en saber qué pasó: el telégrafo está cortado.' : 'El telégrafo sigue en pie. La próxima guarnición estará avisada.', obj.preso ? 'El prisionero llega a las líneas propias con las rondas en la memoria.' : 'El prisionero sigue en el calabozo. Nadie sabrá lo que oyó.', q.muertos ? `Eisenmark entierra a ${q.muertos} de los suyos y pedirá represalias.` : 'No ha muerto nadie. Eisenmark no puede probar que alguien cruzó la frontera.'].map(t => `<li>${t}</li>`).join('');
    try { localStorage.setItem(CLAVE + '_op1', JSON.stringify({ rango: r, obj, cuentas, t: tiempo })); localStorage.removeItem(CLAVE); } catch (e) { } pantalla('final'); });
}
$('nueva').onclick = () => empezar(null); $('seguir').onclick = () => empezar(leer()); if (!leer()) $('seguir').hidden = true;
for (const b of document.querySelectorAll('[data-dif]')) b.onclick = () => { dif = b.dataset.dif; for (const q of document.querySelectorAll('[data-dif]')) q.setAttribute('aria-pressed', q === b); };
for (const b of document.querySelectorAll('.otra')) b.onclick = () => { try { sessionStorage.setItem('s19', b.dataset.que); } catch (e) { } location.reload(); };
$('volver').onclick = () => { pantalla(null); pausa = false; if (!TACTIL) atrapar(); }; $('sens').oninput = e => { sens = +e.target.value; }; $('vol').oninput = e => { Son.vol = +e.target.value; if (Son.out) Son.out.gain.value = Son.vol; };
function pausar() { if (!jugando || pausa) return; pausa = true; pantalla('pausa'); }

/* ---- controles ---- */
let sens = 1, atrapado = false; const lienzo = ren.domElement, tec = {};
function atrapar() { try { const p = lienzo.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
document.addEventListener('pointerlockchange', () => { const a = document.pointerLockElement === lienzo; if (atrapado && !a && jugando && !fin) pausar(); atrapado = a; });
const mirar = (dx, dy) => { const s = .0023 * sens * (C.prism ? .22 : ent.apunta ? .55 : 1); C.yaw -= dx * s; C.pit = clamp(C.pit - dy * s, -1.1, .9); };
const MAPA = { KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
function teclas() { let x = 0, z = 0; for (const c in MAPA) if (tec[c]) { x += MAPA[c][0]; z += MAPA[c][1]; } ent.x = x; ent.z = z; ent.corre = !!(tec.ShiftLeft || tec.ShiftRight); ent.usa = !!tec.KeyE; ent.inter = !!tec.KeyV; }
const HACER = { agacha: () => postura(1), tumba: () => postura(2), recarga: recargar, piedra, granada: lanzarGranada, venda: vendar, prism: () => { C.prism = !C.prism; }, hombro: () => { C.lado *= -1; }, pausa: pausar, tiro: disparar, apunta: () => { ent.apunta = !ent.apunta; $('bApunta').setAttribute('aria-pressed', ent.apunta); } };
const TEC = { KeyC: 'agacha', KeyZ: 'tumba', KeyR: 'recarga', KeyQ: 'piedra', KeyG: 'granada', KeyH: 'venda', KeyB: 'prism', KeyT: 'hombro', KeyP: 'pausa' };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (cine && (e.code === 'Space' || e.code === 'Enter')) { saltar(); e.preventDefault(); return; } if (!jugando) return; if (MAPA[e.code] || e.code === 'Space') e.preventDefault(); if (!e.repeat && TEC[e.code] && !pausa) HACER[TEC[e.code]](); tec[e.code] = true; teclas(); });
addEventListener('keyup', e => { tec[e.code] = false; teclas(); }); addEventListener('blur', () => { for (const c in tec) tec[c] = false; teclas(); });
$('saltar').onclick = saltar;
if (!TACTIL) {
  let arr = false; addEventListener('mousemove', e => { if (jugando && !pausa && (atrapado || arr)) mirar(e.movementX, e.movementY); });
  lienzo.addEventListener('mousedown', e => { if (!jugando || pausa) return; if (!atrapado) atrapar(); if (e.button === 2) ent.apunta = true; if (e.button === 0) { if (ent.apunta) disparar(); else arr = true; } }); addEventListener('mouseup', e => { if (e.button === 2) ent.apunta = false; arr = false; }); addEventListener('contextmenu', e => e.preventDefault());
} else {
  document.body.classList.add('tactil'); let pal = null, ojo = null; const base = $('palanca'), bola = base.firstElementChild;
  lienzo.addEventListener('pointerdown', e => { if (!jugando || pausa) return; lienzo.setPointerCapture(e.pointerId); if (e.clientX < W * .42 && !pal) { pal = { id: e.pointerId, x: e.clientX, y: e.clientY }; base.style.cssText = `display:block;left:${e.clientX - 55}px;top:${e.clientY - 55}px`; } else if (!ojo) ojo = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  lienzo.addEventListener('pointermove', e => { if (pal && e.pointerId === pal.id) { const dx = e.clientX - pal.x, dy = e.clientY - pal.y, d = hyp(dx, dy), k = Math.min(1, d / 50); ent.x = d ? dx / d * k : 0; ent.z = d ? -dy / d * k : 0; ent.corre = d > 72; bola.style.transform = `translate(${ent.x * 40}px,${-ent.z * 40}px)`; bola.style.background = ent.corre ? '#f0b04a' : ''; } else if (ojo && e.pointerId === ojo.id) { mirar((e.clientX - ojo.x) * 2.4, (e.clientY - ojo.y) * 2.4); ojo.x = e.clientX; ojo.y = e.clientY; } });
  const suelta = e => { if (pal && e.pointerId === pal.id) { pal = null; ent.x = ent.z = 0; ent.corre = false; base.style.display = 'none'; } if (ojo && e.pointerId === ojo.id) ojo = null; }; lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);
  for (const b of document.querySelectorAll('#botones [data-h]')) b.addEventListener('pointerdown', e => { e.preventDefault(); if (jugando && !pausa) HACER[b.dataset.h](); });
  for (const [i, c] of [['bUsa', 'usa'], ['bInter', 'inter']]) { const b = $(i); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); ent[c] = true; }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => ent[c] = false); }
}

/* ---- bucle ---- */
GUARNICION.forEach((d, i) => new Guardia(d, i));
let ult = performance.now(), reloj = 0;
function avanzar(dt) {
  DT = dt; reloj += dt; if (jugando) { tiempo += dt; tickJugador(dt); refuerzos(); } for (const g of guardias) g.tick(dt); tickPreso(dt); tickPiedras(dt); if (!jugando && jugador.vida > 0) ANIMSOLD.actualizar(jm, 'agachado', dt, {}); if (!jugando && jugador.vida > 0) { jm.position.set(jugador.x, 0, jugador.z); jm.rotation.y = jugador.yaw; jm.visible = true; }
  const c = guardias.find(g => g.vivo && g.en === 'COMBATE' && g.pista); foco.caza = c && c.pista.z > 14 ? c.pista : null; tickFoco(reloj, dt); tickBengala(reloj, dt); tickSombras(cine || !jugando ? cam.position.x * .5 : jugador.x, cine || !jugando ? cam.position.z * .4 - 6 : jugador.z - 6); tickFx(reloj, dt); if (cine) tickCine(dt); else if (jugando || jugador.vida <= 0) tickCam(dt); else { const a = Math.sin(reloj * .05) * 4; cam.position.set(-13 + a, 5.5, 15.5); cam.lookAt(2 + a * .5, 1.5, -12); }
}
let lento = 0, nivelG = 0;
function rendir(ms) { lento = lerp(lento, ms, .03); if (lento > 42 && reloj > 6 && nivelG < 3) { nivelG++; lento = 20; if (nivelG === 1) ren.setPixelRatio(Math.min(1, devicePixelRatio)); else if (nivelG === 2) { luna.shadow.mapSize.set(512, 512); if (luna.shadow.map) { luna.shadow.map.dispose(); luna.shadow.map = null; } focoLuz.castShadow = false; } else ren.setPixelRatio(.75); medir(); } }   // si el equipo no llega, baja calidad sola
function bucle(t) { if (!document.hidden) rendir(Math.min(200, t - ult)); requestAnimationFrame(bucle); const dt = Math.min(.05, (t - ult) / 1000); ult = t; if (pausa || dt <= 0) return; avanzar(dt); hudLento(dt); hud(); ren.render(escena, cam); }
pintarObj(); $('carga').hidden = true; pantalla('titulo');
let que = null; try { que = sessionStorage.getItem('s19'); sessionStorage.removeItem('s19'); } catch (e) { } if (que === 'seguir' && leer()) $('seguir').textContent = 'Reintentar desde el último punto';
requestAnimationFrame(bucle);
window.S19 = { jugador, guardias, obj, puesto, cuentas, C, ent, avanzar, empezar, saltar, trazo, ruta, nodo, cajas, COSAS, estadoGeneral, get jugando() { return jugando; }, get tiempo() { return tiempo; }, disparar, bengala, lanzarBengala, lanzarGranada, nivelLuz, bajoLuna, MU, Son, ruido, ren, cam, escena, hud, terminar, leer, piedra };
