/* ARRANQUE Y BUCLE */
'use strict';
let ESC, CAM, REN, _ult = 0, _err = 0, _med = 0, _mn = 0;
function aplicarCalidad() { REN.setPixelRatio(Math.min(window.devicePixelRatio || 1, CAL.px)); REN.shadowMap.enabled = CAL.sombra; ESC.fog.far = CAL.lejos; CAM.far = CAL.lejos + 4; ajustar(); ESC.traverse((o) => { if (o.material && o.material.needsUpdate !== undefined) o.material.needsUpdate = true; }); }
function ajustar() { const w = innerWidth, h = innerHeight; REN.setSize(w, h); CAM.aspect = w / h; CAM.fov = CAM_FOV = w / h > 1.9 ? 62 : w / h < 1 ? 82 : 68; CAM.updateProjectionMatrix(); document.body.classList.toggle('vert', h > w); }
function recortar() { const v = dirVista(), L = CAL.lejos + CH * .75; for (const k in M.sec) { const s = M.sec[k], dx = s.x - JUG.x, dz = s.z - JUG.z, d = hyp(dx, dz); s.g.visible = d < L && (d < CH * 1.25 || dx * v.x + dz * v.z > -CH * .8); } for (const o of OBJ.sueltos) o.visible = hyp(o.position.x - JUG.x, o.position.z - JUG.z) < CAL.lejos && (o.userData.v !== 0); }
function cuadro(t) {
  requestAnimationFrame(cuadro); t /= 1000; let dt = Math.min(.05, t - _ult || .016); const real = t - _ult; _ult = t; CUADRO++; if (!ESC || document.hidden) return;
  try { if (EXP.activa || EXP.fin && !UI.campamento) { if (!UI.abierto()) { if (FRENO > 0) { FRENO -= dt; dt *= .12; } RELOJ += dt; paso(dt); } } else if (UI.campamento) { CAM.position.set(60 + Math.sin(t * .07) * 1.6, 1.9, 124); CAM.rotation.set(-.02, Math.sin(t * .05) * .1 + .0, 0, 'YXZ'); JUG.x = 60; JUG.z = 124; JUG.y = 0; JUG.yaw = 0; } pasoLuces(dt, t); M.llamas.forEach((s, i) => { s.scale.setScalar(1.35 + Math.sin(t * 9 + i * 7) * .12); }); if (CUADRO % 6 === 0) recortar(); M.rayo.material.opacity = .09 + Math.sin(t * .4) * .015; SON.cuadro(dt); REN.render(ESC, CAM); } catch (e) { if (_err++ < 5) console.error(e); }
  /* si el equipo no llega, baja la resolución sola */ if (EXP.activa && !UI.abierto() && real < .5) { _med += real; if (++_mn >= 90) { const m = _med / 90; if (m > .04 && REN.getPixelRatio() > .62) { REN.setPixelRatio(REN.getPixelRatio() * .85); REN.setSize(innerWidth, innerHeight); } _med = _mn = 0; } }
}
function paso(dt) { pasoJugador(dt, CAM); pasoEntes(dt); PROY.paso(dt); FX.paso(dt, RELOJ); pasoExpedicion(dt, RELOJ); UI.cuadro(dt); }
function bajar(sel) { UI.entrar(); empezarExpedicion(sel); UI.arma(); recortar(); UI.lugar('Mina Santa Alda, 1889'); }
async function arrancar() {
  const av = (k, t) => { $('#bar i').style.width = k * 100 + '%'; if (t) $('#est').textContent = t; return new Promise((r) => setTimeout(r, 0)); };
  try {
    cargarPartida(); calidad(CAMP.cal); if (!CAMP.exped && !CAMP.equipo.a1) { CAMP.equipo.a1 = nuevo('hacha_mina', 2); CAMP.hechos.armeria = 1; CAMP.equipo.a2 = nuevo('revolver', 2); CAMP.alijo.push(nuevo('pistola', 1)); CAMP.mun = Object.assign(MUN0(), { bala: 2, rev: 14 }); JUG.saco.push(nuevo('venda', 2), nuevo('venda', 2), nuevo('aceite', 2)); }
    REN = new T.WebGLRenderer({ canvas: $('#c'), antialias: CAL.v > 0, powerPreference: 'high-performance' }); REN.outputEncoding = T.LinearEncoding; REN.shadowMap.type = T.PCFSoftShadowMap; ESC = new T.Scene(); ESC.background = new T.Color(0x07090c); ESC.fog = new T.Fog(0x07090c, 5, CAL.lejos); CAM = new T.PerspectiveCamera(68, 2, .05, 76); ESC.add(CAM); ESC.add(new T.HemisphereLight(0x3a4452, 0x14100c, .16)); TXS = texRad('rgba(0,0,0,.85)', 'rgba(0,0,0,0)'); TXG = texRad('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
    const G = ['plancha_equipo', 'plancha_entorno', 'drunvak_equipo', 'praga_equipo', 'drunvak', 'praga_kryger', 'praga_vetr', 'praga_keller', 'brazos_fp', 'armas_fuego']; for (let i = 0; i < G.length; i++) { await av(.05 + i / G.length * .35, 'Bajando el equipo'); await cargarGLB(G[i]); }
    registrar('plancha_equipo'); registrar('plancha_entorno'); registrar('drunvak_equipo', ['martillo', 'pistola']); registrar('praga_equipo', ['cuerda', 'cantimplora', 'mochila']); await CASCOS_GW.desdeBuffer(await bytes('cascos')); registrar('armas_fuego'); piezasPropias(); piezasFuego(); ESC.add(M.grupo); hacerLuces(ESC, CAM); hacerFP(CAM); FX.iniciar(ESC);
    await construirMundo((k) => av(.4 + k * .58, 'Abriendo la galería')); aplicarCalidad(); entrada(); addEventListener('resize', ajustar); document.addEventListener('visibilitychange', () => { SON.pausa(document.hidden); if (document.hidden && EXP.activa && !UI.abierto()) UI.pausa(); }); await av(1); $('#carga0').classList.add('fin'); setTimeout(() => $('#carga0').remove(), 900); UI.camp(); requestAnimationFrame(cuadro); window.VELO_LISTO = true;
  } catch (e) { console.error(e); $('#est').textContent = 'No se pudo abrir la mina: ' + e.message; }
}
arrancar();
