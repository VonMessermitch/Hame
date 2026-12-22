/* SHADOWS OF 1919 · modelos GLB y muestras de Hame. Los archivos van embebidos en window.S19_DATOS {ruta: base64}. */
const DATOS = window.S19_DATOS;
const cargarGLB = u => new Promise(ok => new T.GLTFLoader().load(u, g => ok(g.scene), null, () => ok(null)));
const PROPIAS = { m95: ['rifle', 'fusil_m95', 1.27, [0, .02, .35]], berthier: ['rifle', 'fusil_berthier', 1.3, [0, .045, .27]], m12: ['c96', 'pistola_m12', .216, [0, -.028, .065]] };
for (const k in PROPIAS) { const [ref, f, largo, grip] = PROPIAS[k]; ARMAS3P.EXTRA[k] = { u: 'shadows1919/modelos/' + f + '.glb', ref, largo, grip, pts: {} }; }
await Promise.all([ARMAS3P.cargar(), CASCOS_GW.cargar()]); await Promise.all(['m95', 'berthier', 'm12', 'at18'].map(k => ARMAS3P.extra(k)));
for (const k in ARMAS3P.geo) for (const m of ARMAS3P.geo[k].M) { if (m.map) { m.map.encoding = T.sRGBEncoding; m.needsUpdate = true; } }
/* arma en la mano: geometría propia con las medidas y la animación del arma de referencia */
function arma(k) { const p = PROPIAS[k], ref = p ? p[0] : k, m = ARMAS3P.crear(ref), R = ARMAS3P.geo[k]; if (!m || !R) return null; m.geometry = R.G; m.material = R.M; m.scale.setScalar(ARMAS3P.REALSP[ref] || .7); return m; }
/* arma suelta a tamaño real: d = dónde apunta la boca */
function armaSuelta(k, x, y, z, rx, ry, rz) { const p = PROPIAS[k], R = ARMAS3P.geo[k]; if (!R) return; const m = new T.Mesh(R.G, R.M), L = { sable: 1, at18: 1.69, mg: 1.21, rifle: 1.25 }[k] || p[2]; R.G.computeBoundingBox(); m.scale.setScalar(L / (R.G.boundingBox.max.y - R.G.boundingBox.min.y)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz, 'YXZ'); escena.add(m); return m; }
let granadaG = null; const S19_AVISOS = window.S19_AVISOS = []; escena.updateMatrixWorld(true);
await (async () => {
  const [via, gra] = await Promise.all(['via', 'granada'].map(n => cargarGLB('shadows1919/modelos/' + n + '.glb')));
  const uno = s => { let m = null; if (s) { s.updateMatrixWorld(true); s.traverse(o => { if (o.isMesh && !m) m = o; }); } if (!m) return null; const g = m.geometry.clone().applyMatrix4(m.matrixWorld); return new T.Mesh(g, new T.MeshLambertMaterial({ map: m.material.map })); };
  const v = uno(via); if (v) { const I = new T.InstancedMesh(v.geometry, v.material, 8), q = new T.Matrix4().makeRotationY(PI / 2); for (let i = 0; i < 8; i++) { q.setPosition(9.6 + i * 7.2, .1, -12); I.setMatrixAt(i, q); } I.frustumCulled = false; I.name = 'suelo'; escena.add(I); }
  granadaG = uno(gra);
  /* armero del cuartel, mesa de capturas y pared de la comandancia */
  for (let i = 0; i < 4; i++) armaSuelta('m95', 31.9, .52, 3.6 + i * .32, PI - .13, PI / 2, 0);
  const cajon = (x, z, w, h, d, c, y) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color: c })); m.position.set(x, (y || 0) + h / 2, z); escena.add(m); return m; };
  cajon(32.4, 4.1, .25, .85, 1.7, 0x4a3420); caja(32.4, 4.1, .5, 1.7, 1.2); cajon(30, 3.1, 1.6, .75, .8, 0x5a4028); caja(30, 3.1, 1.6, .8, .8); armaSuelta('at18', 30.3, .86, 3.05, 0, 0, PI / 2);
  armaSuelta('mg', 4.4, .92, -33, 0, 0, PI / 2); armaSuelta('sable', -6.6, 2.2, -34.68, 0, 0, PI / 2 + .3);
  cajon(17.6, -8, .9, .4, .6, 0x4c4a34, .4); if (granadaG) for (let i = 0; i < 4; i++) { const g = granadaG.clone(); g.position.set(17.3 + i * .2, .87, -8); g.rotation.set(0, i * .3, 0); escena.add(g); }
  /* carteles de propaganda de Eisenmark */
  const D = window.POSTERS_DATA && POSTERS_DATA.fuer_die_heimat, src = D && (typeof D === 'string' ? D : D.src || D.img || D.data || D.url); if (src) { const tx = new T.TextureLoader().load(src); tx.encoding = T.sRGBEncoding; const mt = new T.MeshLambertMaterial({ map: tx }), ge = new T.PlaneGeometry(.93, 1.4); for (const [x, z, r] of [[-1.6, -24.94, 0], [-22.94, 4.2, PI / 2], [-22.94, -.2, PI / 2], [17.94, 8.6, -PI / 2], [7.6, 18.77, PI], [-9, 11.56, 0]]) { const n = new T.Vector3(Math.sin(r), 0, Math.cos(r)), h = new T.Raycaster(new T.Vector3(x, 1.75, z).addScaledVector(n, 3), n.clone().negate(), 0, 6).intersectObjects(escena.children, true).filter(o => o.object.isMesh && !o.object.isInstancedMesh && [].concat(o.object.material)[0].type !== 'MeshBasicMaterial')[0]; if (!h) { S19_AVISOS.push('cartel sin pared ' + x + ',' + z); continue; } const m = new T.Mesh(ge, mt); m.name = 'cartel'; m.position.copy(h.point).addScaledVector(n, .02); m.rotation.y = r; escena.add(m); } }
})();
/* quién proyecta sombra: todo lo sólido; el disco pintado bajo los soldados se quita */
function sombrear(o) { o.traverse(m => { if (!m.isMesh) return; const q = [].concat(m.material)[0]; if (q.isMeshBasicMaterial || q.transparent && !q.alphaTest) { if (o !== escena && q.transparent) m.visible = false; return; } m.receiveShadow = true; m.castShadow = m.name !== 'suelo'; }); }
sombrear(escena);
/* borde de luna en las figuras: se leen a contraluz sin aclarar la sombra */
function borde(m) { if (!m || m.userData.borde || !m.isMeshLambertMaterial) return; m.userData.borde = 1; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBorde;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvBorde = pow(1. - abs(dot(normalize(transformedNormal), normalize(-mvPosition.xyz))), 3.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBorde;').replace('#include <envmap_fragment>', '#include <envmap_fragment>\noutgoingLight += vBorde * vec3(.13, .18, .3);'); }; m.needsUpdate = true; }

/* ---- muestras: «Western Front Sound Sampler» (Turkraft Games) y puertas de Hame; si alguna falla queda el sonido sintetizado ---- */
const MU = {}; const abrir0 = Son.abrir; Son.abrir = function () { const nuevo = !this.ctx; abrir0.call(this); if (!nuevo || !this.ctx) return; for (const u in DATOS) if (/ogg$/.test(u)) { const b = atob(DATOS[u]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); const n = u.split('/').pop().replace(/(_01)?\.ogg$/, ''); this.ctx.decodeAudioData(a.buffer, d => { MU[n] = d; if (n === 'campamento') this.campamento(); }, () => { }); } };
Son.m = function (n, v, p, o) { const b = MU[n], c = this.ctx; if (!c || !b) return false; if (v < .006) return true; o = o || {}; const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = b; s.playbackRate.value = (o.r || 1) * (.96 + Math.random() * .08); f.type = 'lowpass'; f.frequency.value = p ? clamp(16000 / (1 + hyp(p.x - cam.position.x, p.z - cam.position.z) / 16), 900, 16000) : 16000; g.gain.value = v; s.connect(f).connect(g); this.pan(g, p); s.start(c.currentTime + (o.en || 0)); return true; };
Son.campamento = function () { const c = this.ctx, s = c.createBufferSource(), g = this.gCamp = c.createGain(); s.buffer = MU.campamento; s.loop = true; g.gain.value = 0; s.connect(g).connect(this.out); s.start(); };
const Syn = {}; for (const k of ['tiro', 'estalla', 'gong', 'piedra']) Syn[k] = Son[k];
Son.tiro = function (p, pist) { this.m(pist ? 'pistol_near' : 'rifle_lebel_near', 1.1 * this.d(p, 45), p) || Syn.tiro.call(this, p); };
Son.estalla = function (p) { const d = Math.max(.5, this.d(p, 60)); if (!this.m('shell_heavy_near', 1.5 * d, p)) return Syn.estalla.call(this, p); this.tono(.8 * d, 80, 24, 1.6, 'sine'); this.m('building_collapse_near', .8 * d, p, { en: .35 }); this.m('debris_falling', .7 * d, p, { en: 1.1 }); };
Son.granada = function (p) { const d = this.d(p, 45); this.m('shell_small_near', 1.4 * d, p) || Syn.estalla.call(this, p); this.m('debris_falling', .5 * d, p, { en: .3 }); };
Son.gong = function (n) { const p = { x: -27, z: 2 }; if (!this.m('gas_alarm_gong', .8, p)) return Syn.gong.call(this, n); this.m('gas_alarm_gong', .7, p, { en: 2 }); this.m('field_telephone_alert', .6 * this.d(p, 20), p, { en: .4 }); };
Son.piedra = function (p) { Syn.piedra.call(this, p); };
Son.silba = function (p) { Math.random() < .5 && this.m('ricochet', .5, p) || this.m('cracks_overhead', .55) || this.ruido(.16, 6000, .1, 'highpass', p); };
Son.impacto = function (p, metal) { this.m(metal ? 'bullet_on_armour' : 'impact_sandbag', .7 * this.d(p, 25), p); };
Son.vivo = function () { if (this.gCamp) this.gCamp.gain.value = estadoGeneral() === 'NORMAL' && jugando ? .5 * this.d({ x: 24, z: 6 }, 14) : 0; };

/* ---- bengala: el oficial ilumina el campo; mientras cae, casi no hay sombra donde esconderse ---- */
const bengala = { t: 0, x: 0, z: 0, y: 0, prox: 0, luz: new T.PointLight(0xffe0d0, 0, 70, 1.1), m: new T.Mesh(chG, new T.MeshBasicMaterial({ color: 0xffece0, fog: false })) }; bengala.m.scale.setScalar(.22); bengala.m.visible = false; escena.add(bengala.luz, bengala.m);
function lanzarBengala(x, z) { if (bengala.t > 0 || tiempo < bengala.prox) return; bengala.prox = tiempo + 75; Object.assign(bengala, { t: 24, x, z }); Son.m('flare_launch', .9, { x, z }) || Son.ruido(.3, 3000, .8, 'bandpass', { x, z }); aviso('El oficial lanza una bengala: busca techo o espera a que caiga'); }
function tickBengala(t, dt) { const b = bengala; if (b.t <= 0) return; b.t -= dt; const e = 24 - b.t; b.y = e < 2 ? 2 + e * 12 : 26 - (e - 2) * .95; b.luz.position.set(b.x, b.y, b.z); b.m.position.copy(b.luz.position); b.m.visible = b.t > 0; b.luz.intensity = b.t > 0 ? Math.min(1, b.t / 3) * (2.1 + Math.sin(t * 23) * .2) : 0; if (Math.random() < dt * 14) chispa(b.x, b.y, b.z, { c: 0xffd8c0, s: .07, T: .8, g: 3 }); }

/* ---- huellas en la nieve ---- */
const HN = 160, huellas = new T.InstancedMesh(new T.CircleGeometry(.13, 7).rotateX(-PI / 2).scale(.62, 1, 1.25), new T.MeshBasicMaterial({ color: 0x2c3448, transparent: true, opacity: .38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), HN); huellas.frustumCulled = false; { const o = new T.Matrix4().makeTranslation(0, -9, 0); for (let i = 0; i < HN; i++) huellas.setMatrixAt(i, o); } escena.add(huellas); let hI = 0; const mH = new T.Matrix4();
function huella(o) { if (bajoTecho(o)) return; const s = hI % 2 ? .11 : -.11; mH.makeRotationY(o.yaw); mH.setPosition(o.x + Math.cos(o.yaw) * s, .018, o.z - Math.sin(o.yaw) * s); huellas.setMatrixAt(hI++ % HN, mH); huellas.instanceMatrix.needsUpdate = true; }
