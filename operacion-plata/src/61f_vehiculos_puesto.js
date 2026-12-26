/* VEHÍCULOS DEL PUESTO · solo el capítulo 9 (id f1): los dos camiones de Ledesma, las canoas del cruce y los caballos.
   No repite la física: camiones, canoas y caballos siguen andando con pasoVeh, pasoCan, pasoCab y pasoMula; acá se les da peso, gente y detalle,
   envolviendo las funciones que los crean. En los demás capítulos todo pasa de largo. */
'use strict';
const VPU = { T: [], C: null, tex: {}, sust: null };
const vpuEn = () => !!(CAPS[JUEGO.cap] && CAPS[JUEGO.cap].id === 'f1' && GUION[JUEGO.cap]);
const vpuMundo = (v, lx, lz, o) => { const s = Math.sin(v.yaw), c = Math.cos(v.yaw); return o.set(v.x + c * lx + s * lz, o.y, v.z - s * lx + c * lz); };
const _vpu = new T.Vector3(), _vpuM = new T.Matrix4(), _vpuF = new T.Frustum(), _vpuS = new T.Sphere(new T.Vector3(), 3);
/* manchas suaves para faros y estela: se dibujan una vez y sirven para todo */
function vpuTex(k) {
  if (VPU.tex[k]) return VPU.tex[k]; const c = document.createElement('canvas'), x = (c.width = 64, c.height = 128, c.getContext('2d'));
  if (k === 'haz') { /* dos óvalos de luz en el piso, más fuertes cerca del camión */ for (const [cx, cy, rx, ry, a] of [[22, 84, 20, 44, .8], [42, 84, 20, 44, .8], [32, 52, 30, 48, .6]]) { x.save(); x.translate(cx, cy); x.scale(rx, ry); const G = x.createRadialGradient(0, 0, 0, 0, 0, 1); G.addColorStop(0, 'rgba(255,226,170,' + a + ')'); G.addColorStop(1, 'rgba(255,226,170,0)'); x.fillStyle = G; x.fillRect(-1, -1, 2, 2); x.restore(); } }
  else if (k === 'halo') { const G = x.createRadialGradient(32, 64, 0, 32, 64, 32); G.addColorStop(0, '#fff'); G.addColorStop(.16, 'rgba(255,240,200,.85)'); G.addColorStop(.4, 'rgba(255,214,140,.22)'); G.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = G; x.fillRect(0, 32, 64, 64); }
  else { /* estela: dos labios de espuma que se abren y un reguero en el medio; arriba es la popa */ for (let y = 0; y < 128; y++) { const u = y / 127, a = (1 - u) * Math.min(1, u * 9), w = 5 + u * 25; for (const s of [-1, 0, 1]) for (let i = 0; i < (s ? 3 : 2); i++) { x.fillStyle = 'rgba(222,230,228,' + (a * (s ? .55 : .28) * (.4 + R() * .6)) + ')'; x.fillRect(32 + s * w + (R() - .5) * (s ? 4 : w) - 1.5, y, 2 + R() * 3, 1); } } }
  return (VPU.tex[k] = new T.CanvasTexture(c));
}
const vpuMat = (k, o) => new T.MeshBasicMaterial(Object.assign({ map: vpuTex(k), transparent: true, depthWrite: false }, o));
/* planos sueltos en una sola malla: [x,y,z,ancho,alto,acostado,color,u0,v0,u1,v1] */
function vpuPlanos(L) {
  const P = [], U = [], C = [], I = [], c = new T.Color(); L.forEach(([x, y, z, w, h, ac, col, u0, v0, u1, v1], n) => { c.setHex(col); for (const [a, b, i, j] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { P.push(x + a * w / 2, ac ? y : y + b * h / 2, ac ? z + b * h / 2 : z); U.push(i, j); C.push(c.r, c.g, c.b); } const k = n * 4; I.push(k, k + 1, k + 2, k, k + 2, k + 3); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.propia = 1; return g;
}

/* ================================================================== CAMIONES ================================================================== */
/* el camino real del mapa (entre postes), no la recta del guion: por ahí el primero atravesaba el poste de x 4 z 90 */
const VPU_CAM = [[6, 150], [2.3, 130], [-2.9, 104], [-3.6, 93], [-.4, 76], [2.6, 61], [3.9, 52], [6, 40]];
const vpuX = (z) => { for (let i = 1; i < VPU_CAM.length; i++) { const [a, b] = VPU_CAM[i - 1], [c, d] = VPU_CAM[i]; if (z <= b && z >= d) return lerp(a, c, (b - z) / (b - d)); } return 6; };
function vpuCamion(v) {
  if (v.pue) return; const fin = v.via[v.via.length - 1][1];
  v.via = VPU_CAM.filter((p) => p[1] > fin + 7 && p[1] < v.z - 4).concat([[vpuX(fin), fin]]);
  const P = v.pue = { fin, odo: ra(0, 9), by: 0, bv: 0, para: 0, sal: [], cola: null, t: 0, chof: null, acom: null, pol: 0 };
  /* faros: vidrio encendido y halo delante de cada uno, piloto rojo atrás y el charco de luz en el camino: dos llamadas por camión, sin luces de verdad */
  P.faro = new T.Mesh(vpuPlanos([[-.6, 1.3, 2.86, .24, .24, 0, 0xfff4d0, .42, .46, .58, .54], [.6, 1.3, 2.86, .24, .24, 0, 0xfff4d0, .42, .46, .58, .54], [-.6, 1.3, 2.88, 1.05, 1.05, 0, 0xffe4b0, 0, .25, 1, .75], [.6, 1.3, 2.88, 1.05, 1.05, 0, 0xffe4b0, 0, .25, 1, .75], [-.92, .9, -3.6, .34, .34, 0, 0xff2a18, 0, .25, 1, .75], [.92, .9, -3.6, .34, .34, 0, 0xff2a18, 0, .25, 1, .75]]), vpuMat('halo', { vertexColors: true, blending: T.AdditiveBlending, fog: false, side: T.DoubleSide }));
  P.faro.renderOrder = 3; v.g.add(P.faro);
  P.haz = new T.Mesh(vpuPlanos([[0, 0, 0, 6.4, 12, 1, 0xffffff, 0, 1, 1, 0]]), vpuMat('haz', { blending: T.AdditiveBlending, fog: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); P.haz.renderOrder = 2; MUN.g.add(P.haz);
  /* chofer al volante (a la derecha, como se manejaba) y, en el primero, el teniente al lado */
  P.chof = vpuSentado('arg', v); if (!VPU.T.length) P.acom = vpuSentado('arg_of', v);
  VPU.T.push(v);
}
function vpuSentado(uni, v) { const e = soldado(uni, v.x, v.z, { yaw: v.yaw, arma: null, inm: 1, hp: 999 }); e.en = v; e.modo = 'banco'; e.mudo = 1; e.sinSom = 1; if (e.som) e.som.visible = false; return e; }
function vpuPone(e, v, lx, y, lz, a) { _vpu.set(lx, y, lz).applyMatrix4(v.g.matrixWorld); e.x = _vpu.x; e.y = _vpu.y; e.z = _vpu.z; e.yaw = v.yaw + a; e.g.position.copy(_vpu); e.g.rotation.y = e.yaw; }
/* velocidad: frena de lejos y entra al final despacio. Solo se toca vk: el que anda sigue siendo pasoVeh */
function vpuMarcha(v) {
  const P = v.pue; if (!v.via || v.vi >= v.via.length) return; const w = v.via[v.via.length - 1], falta = Math.abs(v.z - w[1]); let u = Math.min(8.6, 1.1 + Math.sqrt(3 * Math.max(0, falta - 2.4)));
  /* gente propia adelante: levanta el pie antes de llegarle (frenar del todo ya lo hace pasoVeh) */
  const s = Math.sin(v.yaw), c = Math.cos(v.yaw); const mira = (o) => { const x = o.x - v.x, z = o.z - v.z, f = x * s + z * c; if (f > 3 && f < 17 && Math.abs(x * c - z * s) < 2.4) u = Math.min(u, 1 + (f - 3) * .4); };
  for (let i = 0; i < ENT.length; i++) { const e = ENT[i]; if (!e.muerto && !e.fuera && !e.en && e.b === 'A') mira(e); } if (JUG.st === 'pie') mira(JUG);
  v.vk = u / v.D.v * (v.vi === v.via.length - 1 && hyp(w[0] - v.x, w[1] - v.z) < 8 ? 2 : 1);   /* pasoVeh parte al medio el acelerador en los últimos 8 m */
}
/* peso: después de pasoVeh, sobre lo que él ya puso: bache, cabeceo de frenada, rebote al clavarse y al bajar cada hombre */
function vpuPeso(v, dt) {
  const P = v.pue, g = v.g, av = Math.abs(v.v), h = Math.min(dt, .04); P.odo += av * dt;
  P.bv += (-P.by * 95 - P.bv * 6.5) * h; P.by += P.bv * h;
  if (av > 2.5) P.para = 1; else if (P.para && av < .25) { P.para = 0; if (v.sp) v.sp.vp += .42; P.bv -= .22; SON.en('cruje1', v.x, v.y + 1, v.z, .7); for (let i = 0; i < 8; i++) polvareda(v.x + ra(-1, 1), v.y, v.z + ra(-2.6, 2.6), .9, 0, ra(-.6, .6), -1.6); }
  const k = cl(av / 5, 0, 1), bache = (Math.sin(P.odo * 2.3) * Math.sin(P.odo * .71 + 1) * .03 + Math.sin(P.odo * 5.7) * .008) * k, frena = P.para && v.vi >= v.via.length - 1 ? cl(av / 3, 0, 1) * .016 : 0;
  g.position.y += bache + P.by; g.rotation.x += frena + Math.sin(P.odo * 1.9) * .006 * k; g.rotation.z += Math.sin(P.odo * 1.27) * Math.sin(P.odo * .33) * .014 * k;
  g.updateMatrixWorld(true);
  /* polvo largo que queda atrás, además del que levanta vidaVeh */
  if ((P.pol -= dt) < 0 && av > 2) { P.pol = [.2, .12, .08][CAL.v] * (1 + 4 / av); const s = Math.sin(v.yaw), c = Math.cos(v.yaw), l = R() < .5 ? -.95 : .95; polvareda(v.x + c * l - s * 3.2, v.y, v.z - s * l - c * 3.2, .7 + av * .09, 0, -s * .7, -c * .7); }
  if (P.haz) { const osc = cl(1.15 - (PUE_E.k || 0) * 1.05, .2, 1); P.faro.material.opacity = .35 + .65 * osc; P.haz.material.opacity = .75 * osc * osc + .12; const s = Math.sin(v.yaw), c = Math.cos(v.yaw); P.haz.position.set(v.x + s * 9.4, suelo(v.x + s * 9, v.z + c * 9, v.y) + .1, v.z + c * 9.4); P.haz.rotation.y = v.yaw; }
}
/* chofer, acompañante, tropa que baja por la culata y el teniente que baja de la cabina */
function vpuGente(v, dt) {
  const P = v.pue; if (P.chof) vpuPone(P.chof, v, -.4, .8, .4, 0);
  const L = ESQ && ESQ.ledesma;
  if (P.acom && L && !P.tte) { quitarEnt(P.acom); const i = ENT.indexOf(P.acom); if (i >= 0) ENT.splice(i, 1); P.acom = null; P.tte = { e: L, t: -1 }; L.en = v; L.modo = 'banco'; L.sinSom = 1; if (L.som) L.som.visible = false; }
  if (P.acom) vpuPone(P.acom, v, .4, .8, .4, 0);
  /* dentro de la cabina, de lejos no se distinguen: no se dibujan */
  if (P.chof && P.chof.lej > 38) P.chof.g.visible = false; if (P.acom && P.acom.lej > 38) P.acom.g.visible = false;
  const q = P.tte;
  if (q && q.t < 1) { const e = q.e; if (q.t < 0) { vpuPone(e, v, .4, .8, .4, 0); if (Math.abs(v.v) < .1) q.t += dt / .8; if (q.t >= 0) { q.t = 0; e.modo = null; SON.en('cruje1', v.x, v.y + 1, v.z, .5); } } else { q.t = Math.min(1, q.t + dt / 1.1); const k = q.t; vpuPone(e, v, lerp(.55, 1.75, k), lerp(.8, 0, tramo(k, .2, .8)), lerp(.6, .9, k), HP); e.vf = 1.2; if (k >= 1) { e.en = null; e.sinSom = 0; if (e.som) e.som.visible = true; e.y = suelo(e.x, e.z, v.y); e.g.position.y = e.y; e.ruta = null; e.dx = undefined; } } }
  /* culata: de a uno, el más cercano a la compuerta primero; camina por la caja, salta y recién ahí es infantería */
  if (P.cola && Math.abs(v.v) < .1 && !P.para) {
    P.t -= dt; if (P.t <= 0 && v.gente.length) { let n = 0; for (let i = 1; i < v.gente.length; i++) if (v.gente[i].z < v.gente[n].z) n = i; const p = v.gente.splice(n, 1)[0]; if (!p.e.muerto) { p.e.modo = null; P.sal.push({ e: p.e, x0: p.x, z0: p.z, a0: p.a, t: 0, i: P.cola.i++ }); P.t = .55; } }
    for (let j = P.sal.length - 1; j >= 0; j--) {
      const s = P.sal[j], e = s.e; if (e.muerto) { e.en = null; P.sal.splice(j, 1); continue; } s.t += dt; const lado = s.x0 < 0 ? -1 : 1, A = .55 + Math.max(0, s.z0 + 3.2) * .35;
      if (s.t < A) { const k = s.t / A; vpuPone(e, v, lerp(s.x0, lado * .3, k), 1.02, lerp(s.z0, -3.3, k), lerp(s.a0, PI, tramo(k, 0, .4))); e.vf = 1.4; e.ag = 1; }
      else { const k = Math.min(1, (s.t - A) / .6), lx = lado * lerp(.3, .85 + (s.i % 3) * .35, k), lz = lerp(-3.3, -4.5 - (s.i % 2) * .45, k); vpuMundo(v, lx, lz, _vpu); const yg = suelo(_vpu.x, _vpu.z, v.y), ym = v.y + 1.02; vpuPone(e, v, lx, 0, lz, PI); e.y = lerp(ym, yg, k * k) + Math.sin(k * PI) * .28; e.g.position.y = e.y; e.ag = k < .75 ? 1 : 0; e.vf = 1;
        if (k >= 1) { P.sal.splice(j, 1); e.en = null; e.mudo = 0; e.sinSom = 0; if (e.som) e.som.visible = true; e.ag = 0; e.y = yg; e.dx = undefined; e.ruta = null; P.bv += .2; if (v.sp) v.sp.vp -= .09; polvareda(e.x, yg, e.z, .7); SON.en('tierra1', e.x, yg, e.z, .45); if (P.cola.fn) P.cola.fn(e, s.i); } }
    }
    if (!v.gente.length && !P.sal.length) P.cola = null;
  }
}
/* antes que la animación de la tropa sentada (que copia la matriz del camión): por eso va al principio de la lista */
function vpuPasoCamiones(t, dt) { for (let i = 0; i < VPU.T.length; i++) { const v = VPU.T[i]; if (v.fuera) continue; vpuMarcha(v); vpuPeso(v, dt); vpuGente(v, dt); } }
{ const s0 = subirCamion; subirCamion = function (v, uni, n, o) { const r = s0(v, uni, n, o); if (vpuEn() && v.via) vpuCamion(v); return r; };
  const b0 = bajarCamion; bajarCamion = function (v, fn) { if (!v.pue) return b0(v, fn); v.pue.cola = { fn, i: 0 }; v.pue.t = .5; }; }

/* ================================================================== CANOAS ================================================================== */
/* dónde toca fondo la proa yendo en esa dirección: ahí termina la remada */
function vpuOrilla(x, z, sx, sz) { for (let d = -5; d < 12; d += .2) if (MUN.alt(x + sx * (d + 2.55), z + sz * (d + 2.55)) > MUN.nivel) return [x + sx * d, z + sz * d]; return [x, z]; }
function vpuCanoa(c) {
  c.pue = { k: 0, pre: 0, lado: R() < .5 ? -1 : 1, baja: null, toco: 0, ult: 0 };
  if (c.via) { const w = c.via[c.via.length - 1], d = hyp(w[0] - c.x, w[1] - c.z) || 1; c.via[c.via.length - 1] = vpuOrilla(w[0], w[1], (w[0] - c.x) / d, (w[1] - c.z) / d); }
  const m = c.pue.est = new T.Mesh(vpuPlanos([[0, 0, -5, 4.6, 8, 1, 0xffffff, 0, 1, 1, 0]]), vpuMat('estela', { opacity: 0, side: T.DoubleSide })); m.renderOrder = 1; m.visible = false; MUN.g.add(m);
  /* las que esperan en la otra orilla: desde la meseta la barranca las tapa, y dibujar cinco canoas con veinte hombres costaba más de cien llamadas. Corre después de pasoEnt, que es quien prende a cada uno */
  let tapada = false; MUN.anim.push(() => { const t = !c.lleg && !c.via && c.z < -95 && CAM.position.z > -30 && CAM.position.y < 5; if (t) { c.g.visible = false; for (let i = 0; i < c.gente.length; i++) c.gente[i].e.g.visible = false; } else if (tapada) c.g.visible = true; tapada = t; });
}
/* sobre lo que dejó pasoCan: carga, remada, estela y, al llegar, la proa arriba y ladeada contra la barranca */
function vpuPasoCanoa(c, t, dt) {
  const P = c.pue, g = c.g, s = Math.sin(c.yaw), k = Math.cos(c.yaw); let n = 0, peso = 0; for (let i = 0; i < c.gente.length; i++) { const e = c.gente[i].e; n++; if (e.muerto) peso += i % 2 ? 1 : -1; }
  if (c.lleg && !P.toco) { P.toco = 1; SON.en('cruje1', c.x + s * 3, g.position.y, c.z + k * 3, .9); SON.en('tierra3', c.x + s * 3, g.position.y, c.z + k * 3, .5); for (let i = 0; i < 9; i++) FX.h.pon(c.x + s * 3.1 + ra(-.6, .6), MUN.nivel + .1, c.z + k * 3.1 + ra(-.6, .6), ra(-.7, .7), ra(.7, 1.5), ra(-.7, .7), ra(.3, .6), .08, ra(.3, .6), 0xc8d0cc, .4, -5); }
  if (c.lleg) P.k = Math.min(1, P.k + dt * 1.6);
  const a = cl(c.v / 1.4, 0, 1) * (1 - P.k), f = t * 2.6 + c.f, boga = Math.sin(f);
  if (c.lleg) { if (P.y0 === undefined) P.y0 = g.position.y; g.position.y = lerp(P.y0, MUN.nivel + .15, P.k); g.rotation.x = -.065 * P.k; g.rotation.z = P.lado * .12 * P.k * (1 - n * .08) + Math.sin(t * .8 + c.f) * .004; }
  else { g.position.y += .03 - n * .024 + Math.abs(boga) * .02 * a; g.rotation.x += Math.sin(f * 2) * .014 * a - .01 * a; g.rotation.z += boga * .028 * a + peso * .035; }
  g.updateMatrixWorld(true);
  for (let i = 0; i < c.gente.length; i++) { const p = c.gente[i], e = p.e; _vpu.set(p.x || 0, .3, p.z).applyMatrix4(g.matrixWorld); e.x = _vpu.x; e.z = _vpu.z; e.y = _vpu.y - .42; e.g.position.set(e.x, e.y, e.z); e.g.rotation.order = 'YXZ'; e.g.rotation.x = 0; }
  /* los remos: cuando ya no hay boga se cruzan acostados adentro, no quedan clavados a través del casco */
  if (c.rem && P.k > .5) for (let i = 0; i < c.rem.length; i++) { const p = c.rem[i]; p.rotation.set(HP, i % 2 ? .08 : -.1, 0); p.position.x = i % 2 ? .12 : -.12; p.position.y = .37; }
  const m = P.est; if (c.v > .15 && !c.lleg) { m.visible = true; m.position.set(c.x, MUN.nivel + .09, c.z); m.rotation.y = c.yaw; m.material.opacity = cl(c.v / 1.8, 0, 1) * .75; } else if (m.visible) { m.material.opacity -= dt * .25; if (m.material.opacity <= 0) m.visible = false; }
  if (a > .5) { /* la pala entra al agua: salpicón de los dos lados */ const q = Math.floor(f / PI); if (q !== P.ult) { P.ult = q; const l = q % 2 ? .72 : -.72; for (let i = 0; i < [1, 2, 3][CAL.v]; i++) FX.h.pon(c.x + k * l + s * ra(-1.5, 2), MUN.nivel + .08, c.z - s * l + k * ra(-1.5, 2), ra(-.3, .3), ra(.5, 1), ra(-.3, .3), ra(.25, .45), .05, ra(.2, .4), 0xc8d0cc, .4, -4); }
    if (R() < dt * 9) FX.h.pon(c.x + s * 3.4, MUN.nivel + .08, c.z + k * 3.4, ra(-.5, .5), .35, ra(-.5, .5), .6, .08, .55, 0xbfc8c4, .35, -1); }
  vpuDesembarco(c, dt);
}
/* bajan por la proa, de a uno y agachados, y saltan al barro donde antes aparecían */
function vpuDesembarco(c, dt) {
  const B = c.pue.baja; if (!B) return; const s = Math.sin(c.yaw), k = Math.cos(c.yaw);
  if (Math.abs(c.v) < .2 && (B.t -= dt) <= 0 && c.gente.length) { let n = -1, z = -99; for (let i = 0; i < c.gente.length; i++) { const p = c.gente[i]; if (!p.e.muerto && p.z > z) { z = p.z; n = i; } } if (n >= 0) { const p = c.gente.splice(n, 1)[0]; dejaRemo(p.e) /* 41f: suelta el remo, recoge el fusil y deja la postura de remero */; p.e.incl = 0; p.e.modo = null; p.e.g.rotation.x = 0; B.L.push({ e: p.e, z0: p.z, t: 0, i: B.i++ }); B.t = .6; } }
  for (let j = B.L.length - 1; j >= 0; j--) { const q = B.L[j], e = q.e; if (e.muerto) { e.en = null; B.L.splice(j, 1); continue; } /* el que cae bajando queda donde está */ q.t += dt; const A = .25 + (2.8 - q.z0) * .22, l = q.i % 2 ? .7 : -.7;
    if (q.t < A) { _vpu.set(0, .02, lerp(q.z0, 2.8, q.t / A)).applyMatrix4(c.g.matrixWorld); e.x = _vpu.x; e.y = _vpu.y; e.z = _vpu.z; e.vf = 1.2; e.ag = 1; }
    else { const u = Math.min(1, (q.t - A) / .55), x1 = c.x + s * 3.9 + k * l, z1 = c.z + k * 3.9 - s * l, y1 = suelo(x1, z1); _vpu.set(0, .02, 2.8).applyMatrix4(c.g.matrixWorld); e.x = lerp(_vpu.x, x1, u); e.z = lerp(_vpu.z, z1, u); e.y = lerp(_vpu.y, y1, u) + Math.sin(u * PI) * .35; e.vf = 1.2; e.ag = 1;
      if (u >= 1) { B.L.splice(j, 1); e.en = null; e.mudo = 0; e.sinSom = 0; e.ag = 0; e.y = y1; e.dx = undefined; e.ruta = null; SON.en('tierra2', x1, y1, z1, .45); if (B.fn) B.fn(e, q.i, B.n); } }
    e.yaw = c.yaw; e.g.position.set(e.x, e.y, e.z); e.g.rotation.y = e.yaw; }
  if (!B.L.length && !c.gente.some((p) => !p.e.muerto)) c.pue.baja = null;
}
{ const c0 = canoa; canoa = function (x, z, yaw, o) { const c = c0(x, z, yaw, o); if (vpuEn()) vpuCanoa(c); return c; };
  const p0 = pasoCan; pasoCan = function (t, dt) { p0(t, dt); for (let i = 0; i < CANS.length; i++) if (CANS[i].pue) vpuPasoCanoa(CANS[i], t, dt); };
  const b0 = bajarCanoa; bajarCanoa = function (c, fn) { if (!c.pue) return b0(c, fn); c.pue.baja = { fn, L: [], i: 0, t: .5, n: c.gente.length }; }; }
/* si se retoma desde la defensa, las canoas del cruce están donde quedaron encalladas */
function vpuVaradas() {
  for (const [x0, z0, x1, z1] of [[-24, -114, -20, -82.5], [-3, -116, -5, -82], [16, -113, 14, -82.5], [-34, -112, -27.2, -82], [24, -112, 19.2, -82]]) {
    const d = hyp(x1 - x0, z1 - z0), [x, z] = vpuOrilla(x1, z1, (x1 - x0) / d, (z1 - z0) / d), c = canoa(x, z, Math.atan2(x1 - x0, z1 - z0), {}); c.lleg = 1; c.pue.toco = 1; c.pue.k = 1;
    for (let i = 0; i < 2; i++) { const p = meshU([[gC6, 0x9a7c58, 0, 0, 0, 0, 0, 0, .035, 1.6, .035], [gB, 0x8a6c4c, 0, -.86, 0, 0, 0, 0, .16, .42, .025]]); c.g.add(p); (c.rem = c.rem || []).push(p); }
  }
}

/* ================================================================== CABALLOS ================================================================== */
/* los sueltos llevan el mismo cuerpo que la caballería del Plata (monturaReal); los atados del corral eran una pieza fija y ahora respiran y se mueven */
function vpuCaballo(h, o) {
  const m = h.real || h; const q = { h, m, x0: h.x, z0: h.z, y0: h.yaw, mie: 0, paso: 0, rel: 0, baja: .34, ...o }; VPU.C.push(q);
  if (h.real && typeof BVOZ !== 'undefined') BVOZ.L = BVOZ.L.filter((b) => b.g !== m.g);   /* una sola voz por animal */
  if (!VPU.animC) { VPU.animC = 1; MUN.anim.push(vpuPasoCaballos); } return h;
}
function vpuTiro(x, z, f) { if (!VPU.C || !vpuEn()) return; for (let i = 0; i < VPU.C.length; i++) { const q = VPU.C[i], d = hyp(q.h.x - x, q.h.z - z); if (d < 95) q.mie = Math.min(1.6, q.mie + f * (1 - d / 110)); } }
const vpuLibreC = (x, z) => { if (hyp(x - JUG.x, z - JUG.z) < 2.6) return false; for (let i = 0; i < ENT.length; i++) { const e = ENT[i]; if (!e.muerto && !e.fuera && !e.en && Math.abs(e.x - x) < 1.7 && Math.abs(e.z - z) < 1.7) return false; } for (let i = 0; i < VEH.length; i++) if (hyp(VEH[i].x - x, VEH[i].z - z) < 6) return false; return true; };
function vpuPasoCaballos(t, dt) {
  /* la malla con huesos no se recorta sola y el caballo grande pesa: se dibuja solo si entra en cuadro, y da sombra solo de cerca */
  _vpuM.multiplyMatrices(CAM.projectionMatrix, CAM.matrixWorldInverse); _vpuF.setFromProjectionMatrix(_vpuM);
  for (let i = 0; i < VPU.C.length; i++) { const q = VPU.C[i], m = q.m; if (!q.mallas) { q.mallas = []; m.g.traverse((o) => { if (o.isMesh) q.mallas.push(o); }); } _vpuS.center.set(q.h.x, q.h.y + 1.1, q.h.z); const d = _vpuS.center.distanceTo(CAM.position); m.g.visible = d < 8 || d < [55, 80, 110][CAL.v] && _vpuF.intersectsSphere(_vpuS); const so = d < 26; if (so !== q.so) { q.so = so; for (let j = 0; j < q.mallas.length; j++) q.mallas[j].castShadow = so; } }
  for (let i = 0; i < VPU.C.length; i++) {
    const q = VPU.C[i], h = q.h, m = q.m; q.mie *= Math.exp(-dt * .12); const k = cl(q.mie, 0, 1); q.paso -= dt; q.rel -= dt;
    /* quieto pasta; inquieto levanta la cabeza, gira, escarba y da vueltas cortas sin irse lejos */
    const bm = k > .15 ? -.5 * k : .34 + Math.max(0, Math.sin(t * .23 + i * 2)) ** 8 * .35; q.baja += (bm - q.baja) * Math.min(1, dt * 3); m.baja = q.baja + (k > .3 ? Math.max(0, Math.sin(t * 7 + i)) * .12 * k : 0);
    if (k > .25 && q.paso <= 0) { q.paso = ra(.9, 2.6) * (1.4 - k);
      if (q.atado) q.gira = q.y0 + ra(-.55, .55) * k;
      else { const a = ra(0, 6.28), r = ra(1, 2.8) * k, x = q.x0 + Math.sin(a) * r, z = q.z0 + Math.cos(a) * r; if (vpuLibreC(x, z)) { h.via = [[x, z]]; h.vi = 0; h.vm = 1.2 + k * 1.6; } }
      if (q.rel <= 0 && R() < .35 && hyp(h.x - CAM.position.x, h.z - CAM.position.z) < 55) { q.rel = ra(5, 11); SON.en(R() < .5 ? 'relincho' : 'a_bufa' + (1 + (R() * 5 | 0)), h.x, h.y + 1.6, h.z, .55, .05); } }
    if (q.atado) { if (q.gira !== undefined) m.yaw += cl(angD(m.yaw, q.gira), -dt * 1.1, dt * 1.1); }
    /* se encabrita: el respingo de las explosiones (h.sus, de 85b) o su propio susto */
    if (h.sus > 0) q.res = Math.sin(cl(1 - h.sus / h.susT, 0, 1) * PI) * (q.atado ? .2 : .42);
    else { if (q.rt === undefined && k > .65 && R() < dt * .12 * k) q.rt = 0; if (q.rt !== undefined) { q.rt += dt / 1.2; q.res = Math.sin(Math.min(1, q.rt) * PI) * (q.atado ? .2 : .36); if (q.rt >= 1) q.rt = undefined; } else q.res = 0; }
    if (q.res && m.g !== h.g || q.res && q.atado) { m.g.rotation.order = 'YXZ'; m.g.rotation.x -= q.res; const s = Math.sin(m.yaw), c = Math.cos(m.yaw), L = .7; /* gira sobre las patas traseras */ m.g.position.y += Math.sin(q.res) * L; m.g.position.x -= s * (1 - Math.cos(q.res)) * L; m.g.position.z -= c * (1 - Math.cos(q.res)) * L; }
  }
}
{ const c0 = caballo; caballo = function (x, z, yaw, uni, o) { const h = c0(x, z, yaw, uni, o); if (VPU.C && !uni && !o && !VPU.atando && vpuEn() && ORI.on.k_caballo) { monturaReal(h, [[1, 1, 1], [.62, .5, .42], [1.12, .9, .66]][VPU.C.length % 3]); if (h.real) vpuCaballo(h); } return h; };
  const e0 = estallido; estallido = function (x, y, z, r, tipo) { e0(x, y, z, r, tipo); if (y < 40) vpuTiro(x, z, .8); };
  const m0 = mapaPuesto; mapaPuesto = function () {
    VPU.T.length = 0; VPU.C = []; VPU.animC = 0;
    /* los dos atados pasan a ser animales vivos si el caballo grande está cargado; si no, queda la pieza de siempre */
    const L = DECO.puesto, vivo = ORI.on.k_caballo && ORI.f.caballo; if (vivo) DECO.puesto = L.filter((q) => q[0] !== 'k_caballo');
    try { m0.apply(this, arguments); } finally { DECO.puesto = L; }
    MUN.anim.unshift(vpuPasoCamiones);
    if (!VPU.oye) { VPU.oye = 1; const t0 = PELEA.tiro; PELEA.tiro = (x, z) => { t0(x, z); vpuTiro(x, z, .09); }; }
    if (vivo) for (const [n, x, z, r] of L) if (n === 'k_caballo') { VPU.atando = 1; const h = mula(x, z, r, { pelo: VPU.C.length ? [.55, .45, .4] : [.85, .78, .7], baja: .34 }); VPU.atando = 0; vpuCaballo(h, { atado: 1 }); caja(x, z, .7, 1.9, h.y, h.y + 1.6, r, { cub: 1, piso: 0, tipo: 'tela' }); }
    let hecho = 0; MUN.anim.push(() => { if (hecho) return; hecho = 1; if (JUEGO.fase >= 3 && !CANS.length) vpuVaradas(); });
  };
}
/* lo del mapa anterior se suelta al cambiar de mapa: camiones y caballos retenían el mapa viejo entero, y las voces de animales (97c) se iban sumando en cada reintento */
{ const v0 = vaciar; vaciar = function (...a) { VPU.T.length = 0; if (VPU.C) VPU.C.length = 0; BVOZ.L.length = 0; return v0.apply(this, a); }; }
