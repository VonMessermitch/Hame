/* SHADOWS OF 1919 · guarnición. Percepción con YUKA.Vision y YUKA.MemorySystem, siete estados con YUKA.StateMachine.
   Ningún guardia lee la posición del jugador para decidir: sólo usa lo que vio, oyó o le contaron (g.pista). */
const COL = { NORMAL: '#9fb0c8', SOSPECHA: '#e8d27a', INVESTIGACION: '#f0b04a', ALARMA: '#ff7a3a', COMBATE: '#ff4030', BUSQUEDA: '#ff9a50', REORGANIZACION: '#8fc0a0' };
const NOMBRE = { NORMAL: 'Normal', SOSPECHA: 'Sospecha', INVESTIGACION: 'Investigación', ALARMA: 'Alarma', COMBATE: 'Combate', BUSQUEDA: 'Búsqueda', REORGANIZACION: 'Reorganización' };
const obstaculo = { lineOfSightTest(r, out) { const L = 60, o = r.origin, d = r.direction, k = trazo(o.x, o.y, o.z, o.x + d.x * L, o.y + d.y * L, o.z + d.z * L); if (k >= 1) return null; return out.set(o.x + d.x * L * k, o.y + d.y * L * k, o.z + d.z * L * k); } };
const guardias = [], puesto = { telegrafo: true, via: true, pedido: 0, llegaron: false, alerta: 0, vigilancia: 1 };
const Jpos = new Y.Vector3(), Jcab = new Y.Vector3();

window.S19_arma = arma;
function vestirSoldado(o, arma) {
  const g = UNIFORMES.crear('eis_observador_1899', { seed: o.seed || 1, lod: false, arma: false, nieve: false }); SOLDPROC.vestir(g, o);
  if (arma !== false) { const w = window.S19_arma(arma || 'm95') || UNIFORMES.arma('fusil_arg'); g.userData.mR.add(w); g.userData.gun = w; } sombrear(g); g.traverse(m => { if (m.isSkinnedMesh) { [].concat(m.material).forEach(borde); m.frustumCulled = false; } }); escena.add(g); return g;
}
const E = {};                                             // estados
function est(n, o) { E[n] = Object.assign(new Y.State(), { n }, o); }
class Guardia {
  constructor(d, i) {
    Object.assign(this, { id: i, x: d.p[0][0], z: d.p[0][1], yaw: d.a || 0, ronda: d.p.map(p => ({ x: p[0], z: p[1], a: p[2] })), oficial: !!d.of, vida: d.of ? 120 : 100, vivo: true, ko: false, sosp: 0, k: 0, espera: i % 3, camino: [], pista: null, tVer: 99, ve: false, tDisp: 1, balas: 5, marca: 0, tP: i * .013, est: 'idle', vel: 0, radio: 0 });
    this.m = vestirSoldado({ fac: 'eisenmark', seed: 11 + i * 7, officer: this.oficial, hat: this.oficial ? 'cap' : 'stahl', hatC: this.oficial ? 0x2e343c : undefined, pack: !this.oficial && i % 3 === 0 }, this.oficial ? 'm12' : 'm95');
    this.e = new Y.GameEntity(); this.vista = new Y.Vision(this.e); this.vista.range = 40; this.vista.fieldOfView = 2.05; this.vista.addObstacle(obstaculo);
    this.mem = new Y.MemorySystem(this.e); this.mem.memorySpan = 25;
    this.fsm = new Y.StateMachine(this); for (const n in E) this.fsm.add(n, E[n]); this.fsm.changeTo('NORMAL'); guardias.push(this); this.colocar();
  }
  get en() { return this.fsm.currentState ? this.fsm.currentState.n : 'NORMAL'; }
  pasar(n) { if (this.vivo && this.en !== n) this.fsm.changeTo(n); }
  colocar() { this.m.position.set(this.x, 0, this.z); this.m.rotation.y = this.yaw; this.e.position.set(this.x, 1.58, this.z); this.e.rotation.fromEuler(0, this.yaw, 0); }
  dist(p) { return hyp(p.x - this.x, p.z - this.z); }
  girar(p, dt, v) { const d = angDif(Math.atan2(p.x - this.x, p.z - this.z), this.yaw); this.yaw += clamp(d, -(v || 5) * dt, (v || 5) * dt); return Math.abs(d); }
  ir(p) { this.camino = ruta(this, p); this.atasco = 0; }
  andar(dt, v) {                                           // devuelve true al llegar
    const p = this.camino[0]; if (!p) { this.vel = 0; return true; }
    const d = this.dist(p); if (d < .35) { this.camino.shift(); return !this.camino.length; }
    const a = this.girar(p, dt, 6), k = a > 1.2 ? .15 : 1; const ox = this.x, oz = this.z; this.x += (p.x - this.x) / d * v * k * dt; this.z += (p.z - this.z) / d * v * k * dt; empujar(this, .3, 1.7);
    const r = hyp(this.x - ox, this.z - oz) / dt; this.vel = lerp(this.vel, r, .2); this.atasco = r < v * .12 && k === 1 ? this.atasco + dt : 0; if (this.atasco > 1.2) { const f = this.camino[this.camino.length - 1]; this.ir(f); } return false;
  }
  decir(t, s) { this.voz = t; this.tVoz = s || 2.4; }
  percibir(dt) {
    const J = jugador; let ve = false, vis = 0;
    if (J.vida > 0 && jugando) {
      Jpos.set(J.x, J.altoPecho, J.z); Jcab.set(J.x, J.altoCab, J.z); const d = this.dist(J), pelea = this.en === 'COMBATE' || this.en === 'ALARMA'; this.vista.fieldOfView = pelea ? 2.8 : 2.05;
      vis = J.visible; if (pelea) vis = Math.max(vis, J.enMata ? .2 : .55);
      if (J.disfraz && !pelea && !J.delata && !(this.oficial && d < 9) && d > 2.2) vis *= .1;
      const alc = 2 + 36 * vis;
      if (d < alc && (this.vista.visible(Jpos) || this.vista.visible(Jcab))) { ve = true; const r = (.3 + 2.1 * (1 - d / alc)) * (d < 4 ? 2.2 : 1) * puesto.vigilancia; this.sosp = Math.min(1, this.sosp + r * dt * DIF.ojo); this.pista = { x: J.x, z: J.z, t: tiempo, visto: true }; }
      else if (d < .95 && !J.disfraz && J.vel > 1.7) { this.sosp = Math.min(1, this.sosp + 1.5 * dt); this.pista = { x: J.x, z: J.z, t: tiempo }; }
    }
    if (!ve) this.sosp = Math.max(0, this.sosp - dt * (this.en === 'NORMAL' ? .16 : .05));
    /* memoria: cuándo y dónde lo vio por última vez */
    if (ve) { if (!this.mem.hasRecord(jugador)) this.mem.createRecord(jugador); const r = this.mem.getRecord(jugador); r.visible = true; r.timeLastSensed = tiempo; r.lastSensedPosition.set(J.x, 0, J.z); } else if (this.mem.hasRecord(jugador)) this.mem.getRecord(jugador).visible = false;
    this.ve = ve; this.tVer = ve ? 0 : this.tVer + dt;
    /* cuerpos y compañeros caídos */
    if (this.en !== 'COMBATE') for (const c of guardias) if (!c.vivo && !c.hallado && !c.oculto && this.dist(c) < 17) { Jcab.set(c.x, .35, c.z); if (this.vista.visible(Jcab)) { c.hallado = true; cuentas.cuerpos++; this.decir(c.ko ? '¡Un hombre en el suelo!' : '¡Han matado a uno de los nuestros!', 3); this.pista = { x: c.x, z: c.z, t: tiempo }; if (c.ko) c.despierta = tiempo + 4; this.pasar('ALARMA'); } }
    if (ve && this.sosp >= 1 && !['COMBATE', 'ALARMA'].includes(this.en)) { this.pasar('ALARMA'); }
  }
  oir(ev) {
    if (!this.vivo) return; let r = ev.r; const d = this.dist(ev); if (d > r) return; if (trazo(this.x, 1.5, this.z, ev.x, 1, ev.z) < 1) r *= .62; if (d > r) return;
    const er = ev.t === 'tiro' ? d * .18 : d * .08; const p = { x: ev.x + (Math.random() - .5) * er * 2, z: ev.z + (Math.random() - .5) * er * 2, t: tiempo };
    if (this.en === 'COMBATE' && this.tVer < 2) return; this.pista = p;
    if (ev.t === 'tiro' || ev.t === 'explosion') { if (!['COMBATE', 'ALARMA'].includes(this.en)) this.pasar('ALARMA'); } else if (ev.t === 'aviso') { if (!['COMBATE', 'ALARMA'].includes(this.en)) this.pasar('BUSQUEDA'); else this.tVer = Math.min(this.tVer, 1); }
    else if (['NORMAL', 'REORGANIZACION'].includes(this.en)) { this.sosp = Math.max(this.sosp, .4); this.pasar('SOSPECHA'); } else if (this.en === 'SOSPECHA' || this.en === 'INVESTIGACION') { this.sosp = Math.max(this.sosp, .7); this.fsm.changeTo('INVESTIGACION'); }
  }
  avisar(r) { this.radio = 1; for (const g of guardias) if (g !== this && g.vivo && this.dist(g) < r) { g.pista = this.pista && Object.assign({}, this.pista); g.oir({ x: this.pista ? this.pista.x : this.x, z: this.pista ? this.pista.z : this.z, r: 999, t: 'aviso' }); } }
  disparar() {
    const J = jugador, d = this.dist(J); this.balas--; this.tDisp = 1.7 + Math.random() * .9; this.tiroT = .5; Son.tiro(this, this.oficial); const fx = this.x + Math.sin(this.yaw) * 1.1, fz = this.z + Math.cos(this.yaw) * 1.1; chispa(fx, 1.45, fz, { c: 0xffd070, s: .16, k: 1.5, T: .07 });
    let p = .74 - d * .013; if (J.pose === 1) p *= .72; if (J.pose === 2) p *= .5; if (J.vel > 3) p *= .6; p *= clamp(J.visible + .35, .4, 1) * DIF.punt; if (this.tVer > .3 || trazo(fx, 1.45, fz, J.x, J.altoPecho, J.z) < 1) p = 0;
    if (Math.random() < p) J.herir(DIF.dano * (.8 + Math.random() * .5), this); else { Son.silba(this); if (Math.random() < .5) chispa(J.x + Math.random() * 2 - 1, .1, J.z + Math.random() * 2 - 1, { c: 0xd8e0ee, s: .1, k: 1, T: .4, v: [0, 1.5, 0], g: 5 }); }
    if (!this.balas) this.tRec = 3;
  }
  caer(ko, desde) {
    if (!this.vivo) return; const era = this.en; this.vivo = false; this.ko = !!ko; this.preso = false; this.voz = null; this.camino = []; this.tCae = 0; this.m.userData.gun && (this.m.userData.gun.visible = false); ANIMSOLD.poner(this.m, 'idle', 0, {}); if (ko) { this.despierta = tiempo + DIF.sueno; cuentas.ko++; } else cuentas.muertos++;
    if (this.oficial) { aviso('El oficial está fuera de combate: la búsqueda pierde coordinación'); }
    return era;
  }
  herir(n, cab) { this.vida -= n; chispa(this.x, cab ? 1.6 : 1.2, this.z, { c: 0x7a1010, s: .09, k: .8, T: .35, g: 4 }); if (this.vida <= 0) this.caer(false); else { this.pista = { x: jugador.x + Math.random() * 6 - 3, z: jugador.z + Math.random() * 6 - 3, t: tiempo }; this.pasar('ALARMA'); } }
  tick(dt) {
    if (this.tVoz > 0 && (this.tVoz -= dt) <= 0) this.voz = null; if (this.marca > 0) this.marca -= dt;
    if (!this.vivo) {
      this.tCae = Math.min(1, this.tCae + dt * 2.2); const k = this.tCae * this.tCae; this.m.rotation.set(-PI / 2 * k, this.yaw, 0, 'YXZ'); this.m.position.set(this.x, .17 * k, this.z); this.oculto = jugador.carga !== this && (arbustos.some(a => hyp(a.x - this.x, a.z - this.z) < a.r + .2));
      if (this.ko && tiempo > this.despierta && jugador.carga !== this) { this.vivo = true; this.ko = false; this.hallado = false; this.vida = 70; this.m.rotation.set(0, this.yaw, 0); this.m.userData.gun.visible = true; this.pista = { x: this.x, z: this.z, t: tiempo }; this.decir('¡Hay un intruso! ¡Me golpeó!', 3); this.fsm.changeTo('ALARMA'); } return;
    }
    if (this.preso) { this.vel = 0; this.animar(dt); return; }
    this.tP -= dt; if (this.tP <= 0) { this.percibir(.1 - this.tP > .3 ? .3 : .1); this.tP = .1; } if (!this.vivo) return;
    this.vel *= .8; this.apunta = false; this.fsm.update();
    for (const g of guardias) if (g !== this && g.vivo) { const d = this.dist(g); if (d < .7 && d > .01) { this.x += (this.x - g.x) / d * dt; this.z += (this.z - g.z) / d * dt; } }
    if (this.tRec > 0 && (this.tRec -= dt) <= 0) this.balas = 5; if (this.tiroT > 0) this.tiroT -= dt; this.colocar(); this.animar(dt);
    if (this.vel > .5) { this.pasoD = (this.pasoD || 0) + this.vel * dt; if (this.pasoD > .8) { this.pasoD = 0; huella(this); Son.paso(this, this.vel > 2.5 ? 1.3 : .8); } }
  }
  animar(dt) {
    const d = hyp(this.x - cam.position.x, this.z - cam.position.z); this.aAc = (this.aAc || 0) + dt; if (d > 55 && this.aAc < .2 || d > 28 && this.aAc < .066 || d > 14 && this.aAc < .033) return;
    const s = this.tRec > 0 ? 'recarga' : this.vel > 2.3 ? 'trotar' : this.vel > .25 ? 'caminar' : this.apunta ? 'apuntar' : 'idle'; ANIMSOLD.actualizar(this.m, s, Math.min(this.aAc, .2), { vel: Math.max(.6, this.vel), lod: d > 30 ? 2 : 0, tipo: this.oficial ? 'pistola' : undefined }); this.aAc = 0;
  }
}
let DT = .016;
est('NORMAL', { enter(g) { g.camino = []; }, execute(g) {
  if (g.sosp > .35 && g.pista) return g.pasar('SOSPECHA'); const p = g.ronda[g.k];
  if (g.espera > 0) { g.espera -= DT; const a = p.a !== undefined ? p.a : g.yawB === undefined ? (g.yawB = g.yaw) : g.yawB; g.yaw += clamp(angDif(a + Math.sin(tiempo * .6 + g.id) * .6, g.yaw), -1.6 * DT, 1.6 * DT); if (g.espera <= 0) { g.k = (g.k + 1) % g.ronda.length; g.yawB = undefined; if (g.ronda.length > 1) g.ir(g.ronda[g.k]); } return; }
  if (!g.camino.length && g.dist(p) > 1.6) g.ir(p); if (g.andar(DT, 1.3)) { g.espera = g.ronda.length > 1 ? 2.5 + Math.random() * 3 : 8; } } });
est('SOSPECHA', { enter(g) { g.t = 0; g.camino = []; g.decir(['¿Qué ha sido eso?', '¿Quién anda ahí?', '¿Mm? Algo se movió…'][Math.random() * 3 | 0]); Son.duda(g); }, execute(g) {
  g.t += DT; if (g.pista) g.girar(g.pista, DT, 3); if (g.sosp > .68 || g.t > 2.6 && g.sosp > .25) return g.pasar('INVESTIGACION'); if (g.t > 3.5) g.pasar('REORGANIZACION'); } });
est('INVESTIGACION', { enter(g) { g.t = 0; g.obj = g.pista; if (g.pista) g.ir(g.pista); g.decir('Voy a mirar.'); }, execute(g) {
  if (g.pista && g.obj && hyp(g.pista.x - g.obj.x, g.pista.z - g.obj.z) > 3) { g.obj = g.pista; g.ir(g.pista); g.t = 0; }
  if (g.andar(DT, 1.65)) { g.t += DT; g.yaw += Math.sin(g.t * 1.5) * 1.7 * DT; if (g.t > 5) { g.decir('Nada. Sería el viento.'); g.sosp = 0; g.pasar('REORGANIZACION'); } } } });
est('ALARMA', { enter(g) { g.t = 0; g.camino = []; if (g.ve) { g.decir('¡Intruso! ¡Alarma!', 2.5); cuentas.alarmas++; Son.alarma(); } puesto.alerta = Math.max(puesto.alerta, 1); }, execute(g) {
  g.t += DT; g.apunta = true; if (g.pista) g.girar(g.pista, DT, 6); if (g.t > 1 / DIF.ojo) { g.avisar(24); g.pasar(g.tVer < 3 ? 'COMBATE' : 'BUSQUEDA'); } } });
est('COMBATE', { enter(g) { g.t = 0; g.tDisp = .5 + Math.random() * .8; g.rol = guardias.filter(o => o.vivo && o !== g && o.en === 'COMBATE').length % 3; g.tPed = 0; g.tCam = 0; }, execute(g) {
  g.t += DT; g.tCam -= DT; g.tPed += DT; g.sosp = 1; const p = g.pista; if (!p) return g.pasar('BUSQUEDA');
  if (g.tPed > 3 && g.ve) { g.tPed = -5; g.avisar(24); if (jugadorCoord() && !bajoTecho(p)) lanzarBengala(p.x, p.z); if (puesto.telegrafo && !puesto.pedido) { puesto.pedido = tiempo; Son.gong(7); aviso(puesto.via ? 'El telégrafo pide refuerzos por la vía' : 'Alarma general: la vía está cortada, no llegarán refuerzos'); for (const o of guardias) if (o.vivo && o !== g) o.oir({ x: p.x, z: p.z, r: 999, t: 'aviso' }); } }
  if (g.ve) { g.camino = g.rol === 1 && g.camino.length ? g.camino : []; if (g.rol === 1 && g.tCam <= 0 && jugadorCoord()) { g.tCam = 7; const a = Math.atan2(g.x - p.x, g.z - p.z) + (g.id % 2 ? 1.1 : -1.1); g.ir({ x: p.x + Math.sin(a) * 9, z: p.z + Math.cos(a) * 9 }); }
    if (g.camino.length) { g.andar(DT, 3.2); return; } g.apunta = true; const a = g.girar(p, DT, 6); g.tDisp -= DT; if (g.tDisp <= 0 && a < .12 && !(g.tRec > 0) && g.balas > 0) g.disparar(); if (g.dist(p) > 24 && g.tCam <= 0) { g.tCam = 3; g.ir(p); } return; }
  if (g.tVer > 5 + (g.id % 3)) return g.pasar('BUSQUEDA'); if (g.rol === 2 && g.tVer < 4) { g.apunta = true; g.girar(p, DT, 5); return; }
  if (g.tCam <= 0) { g.tCam = 2.5; g.ir(p); } g.andar(DT, 3); } });
const jugadorCoord = () => guardias.some(g => g.oficial && g.vivo);         // sin oficial no hay flanqueo ni reparto
est('BUSQUEDA', { enter(g) { g.t = 0; g.n = 0; g.camino = []; g.sosp = Math.max(g.sosp, .5); g.dur = 32 + Math.random() * 14; if (Math.random() < .5) g.decir(jugadorCoord() ? 'Desplegaos. No ha podido ir lejos.' : '¿Por dónde fue? ¿Quién está al mando?'); }, execute(g) {
  g.t += DT; if (g.ve && g.sosp >= .95) return g.pasar('ALARMA'); const c = g.pista || g; if (g.t > g.dur) { g.sosp = 0; return g.pasar('REORGANIZACION'); }
  if (g.andar(DT, 2.1)) { g.pa = (g.pa || 0) - DT; g.yaw += Math.sin(g.t * 2) * 2 * DT; if (g.pa <= 0) { g.pa = 1.6; g.n++; const co = jugadorCoord(), a = co ? g.id * 2.4 + g.n * 1.3 : Math.random() * 6.28, r = g.n === 1 && g.id % 3 === 0 ? 0 : (co ? 5 + g.n * 3 : 3 + Math.random() * 6); g.ir({ x: clamp(c.x + Math.sin(a) * r, -44, 55), z: clamp(c.z + Math.cos(a) * r, -40, 55) }); } } } });
est('REORGANIZACION', { enter(g) { g.camino = []; if (puesto.alerta && !g.reorg) { g.reorg = 1; puesto.vigilancia = 1.2; if (g.ronda.length > 1) { g.ronda.reverse(); const o = g.pista; if (o) { const n = nodo(o.x, o.z); g.ronda.push({ x: cx(n % NX), z: cz(n / NX | 0) }); } } else { const p = g.ronda[0], n = nodo(p.x + 5, p.z + 4); g.ronda.push({ x: cx(n % NX), z: cz(n / NX | 0) }); } } g.k = 0; g.ir(g.ronda[0]); }, execute(g) {
  if (g.sosp > .35 && g.ve) return g.pasar('SOSPECHA'); if (g.andar(DT, 1.4)) { g.espera = 1; g.pasar('NORMAL'); } } });

function ruido(x, z, r, t) { for (const g of guardias) g.oir({ x, z, r, t }); }
const GUARNICION = [
  { p: [[-3, 23], [-20, 23.5], [-3, 23]], a: 0 }, { p: [[3, 17.3, 0]], a: 0 }, { p: [[14, 1], [5, -6], [-12, -12], [2, 2]] },
  { p: [[-20, 5], [-20, -6], [-33, -6], [-34, 9]] }, { p: [[22, -7], [38, -7], [38, -17], [20, -16]] }, { p: [[-22, -27, PI / 2]], a: PI / 2 },
  { p: [[8, -20], [-10, -22], [-11, -38], [11, -38]] }, { p: [[30, 0], [41, 6], [42, 15], [15, 13]] }, { p: [[3, -29], [-4, -30.8, PI], [3, -23]], of: 1 }, { p: [[33, -8, PI]], a: PI }, { p: [[6, 34], [16, 44], [-4, 41]] }];
function refuerzos() { if (!puesto.pedido || puesto.llegaron || tiempo - puesto.pedido < 22) return; puesto.llegaron = true; if (!puesto.via) return; aviso('Llegan refuerzos por la vía del este'); for (let i = 0; i < 3; i++) { const g = new Guardia({ p: [[54 - i * 1.5, -9], [30 - i * 4, -6], [10, 0], [-10, -14]] }, guardias.length); g.pista = ultimaPista(); g.pasar('BUSQUEDA'); } }
function ultimaPista() { let m = null; for (const g of guardias) if (g.pista && (!m || g.pista.t > m.t)) m = g.pista; return m && Object.assign({}, m); }
function estadoGeneral() { const v = guardias.filter(g => g.vivo).map(g => g.en); for (const n of ['COMBATE', 'ALARMA', 'BUSQUEDA', 'INVESTIGACION', 'SOSPECHA', 'REORGANIZACION']) if (v.includes(n)) return n; return 'NORMAL'; }
