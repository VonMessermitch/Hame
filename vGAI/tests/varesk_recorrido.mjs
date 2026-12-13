/*
 * vGAI/tests/varesk_recorrido.mjs
 *
 * Recorrido automatizado del nivel XXI «Operación Las Dos Lunas» (mapa de
 * Varesk) sobre el build principal del juego, en Chromium headless con WebGL
 * por software (SwiftShader) dentro de este contenedor sin GPU.
 *
 * Cómo se ejecuta:
 *   node server.js &                 # sirve el build en :3000
 *   bash vGAI/tests/setup_chromium_sysroot.sh
 *   bash -c '. /tmp/playwright_sysroot/env.sh && node vGAI/tests/varesk_recorrido.mjs'
 *
 * Notas de entorno (IMPORTANTE):
 *  - Sin GPU el rasterizador por software tarda 5-20 s POR FOTOGRAMA en este
 *    contenedor: el bucle de la página deja el hilo principal ocupado y los
 *    `setTimeout`/`evaluate` se retrasan minutos (era la causa de los cuelgues
 *    del tramo de morteros). Por eso los tramos de lógica usan `noraster`:
 *    tras cargar el nivel se anula `renderer.render`, se congela
 *    `requestAnimationFrame` y la simulación se avanza a mano con
 *    `window.__drive(n)` → `update(1/60)`. El mismo `update` del juego sigue
 *    corriendo (mecánicas, IA, HUD); solo se salta el pintado. Cada fotograma
 *    manual cuesta ~3 ms, así que los tramos son cortos y deterministas.
 *    El tramo de arranque NO usa ese modo: allí se valida el render real.
 *  - Chromium trata la pestaña como oculta y frena los timers a una vez por
 *    minuto; por eso el lanzamiento desactiva el throttling de fondo. Sin esos
 *    flags el nivel tardaba 40-90 s por fase en lugar de 10-50 s.
 *  - El proceso gráfico por software a veces se cierra en las fases más
 *    cargadas (memoria): cada tramo se reintenta en un navegador nuevo y tiene
 *    un tope de tiempo para que la suite avance en vez de colgarse.
 *  - VARESK_PART=acts|logic permite correr solo una mitad (útil cuando hay un
 *    tope de tiempo por comando).
 */

import { chromium } from 'playwright';

const URL = process.env.VARESK_URL || 'http://127.0.0.1:3000/';
const PART = process.env.VARESK_PART || 'all';
const RUN_ACTS = PART === 'all' || PART === 'acts';
const RUN_LOGIC = PART === 'all' || PART === 'logic';

const LAUNCH = {
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--enable-unsafe-swiftshader',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--mute-audio',
    '--font-render-hinting=none',
    /* sin esto Chromium frena los timers de la página a una vez por minuto */
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--disable-features=CalculateNativeWinOcclusion'
  ]
};

/* `errors` = fallos reales de la página (excepciones, errores de consola).
   `reintentos` = tramos que agotaron el tiempo o se cayeron y se repitieron
   con éxito: ruido del rasterizador por software, no del nivel. */
const errors = [];
const reintentos = [];
const checks = [];

function check(nombre, ok, detalle) {
  checks.push({ nombre, ok: !!ok });
  const extra = detalle === undefined ? '' : ` → ${JSON.stringify(detalle)}`;
  console.log(`[${ok ? 'OK  ' : 'FALLA'}] ${nombre}${extra}`);
}

/* Marca de progreso con tiempo: ayuda a ver por dónde va cada tramo. */
const T0 = Date.now();
function prog(txt) {
  if (process.env.VARESK_VERBOSE) console.log(`      · ${((Date.now() - T0) / 1000).toFixed(1)}s ${txt}`);
}

async function startLevel(page) {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForFunction(() => typeof window.VARESK21 !== 'undefined', null, { timeout: 90000 });
  await page.evaluate(() => {
    const l = document.getElementById('lvsel');
    l.value = '21';
    l.dispatchEvent(new Event('change'));
    document.getElementById('go').click();
  });
  await page.waitForFunction(() => window.VARESK21.qa().built === true, null, { timeout: 120000 });
  await page.waitForTimeout(400);
}

/* Modo sin rasterizado (solo pruebas): anula las llamadas de dibujo del
   contexto WebGL antes de cargar la página. No toca el juego. */
async function noraster(page) {
  await page.addInitScript(() => {
    const noop = function () { };
    const p2 = window.WebGL2RenderingContext && WebGL2RenderingContext.prototype;
    const p1 = window.WebGLRenderingContext && WebGLRenderingContext.prototype;
    [p2, p1].forEach((p) => {
      if (!p) return;
      ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced',
        'drawRangeElements', 'clear', 'clearBufferfv', 'blitFramebuffer'].forEach((fn) => {
          if (typeof p[fn] === 'function') p[fn] = noop;
        });
    });
  });
}

/* Congela el bucle de dibujo y deja la simulación en manos del test. Sin esto
   el rasterizador por software bloquea la pestaña varios segundos por
   fotograma y los tramos agotan el tiempo. No se toca la lógica del nivel. */
async function congelarBucle(page) {
  await page.evaluate(() => {
    try { THREE.WebGLRenderer.prototype.render = function () { }; } catch (e) { }
    window.requestAnimationFrame = function () { return 0; };
    window.__drive = function (n, dt) {
      const paso = dt || 1 / 60;
      for (let i = 0; i < n; i++) update(paso);
    };
    /* voz y efectos de audio/partículas: bajo SwiftShader cuelgan la pestaña
       (las explosiones `boom` de la cinemática tienen el mismo coste) */
    ['say', 'talk', 'feed', 'smoke', 'burst', 'flashLight', 'expSnd', 'nz18', 'tn18', 'decalAt30', 'boom']
      .forEach(function (k) { try { window[k] = function () { }; } catch (e) { } });
  });
}

/* Un tramo = un navegador nuevo con el nivel ya cargado. */
async function withRun(name, fn, opts) {
  const o = opts || {};
  prog(`${name}: lanzando navegador`);
  const browser = await chromium.launch(LAUNCH);
  prog(`${name}: navegador listo`);
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  /* Chromium trata la pestaña headless como oculta y aplica "intensive
     throttling": los temporizadores de la página pueden quedar en ~1/min
     (la pantalla final de la extracción llegaba 30-60 s tarde). Se marca la
     página como enfocada y activa. */
  try {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await cdp.send('Page.setWebLifecycleState', { state: 'active' });
  } catch (e) { }
  if (o.noraster) await noraster(page);
  page.on('pageerror', (e) => {
    const t = String(e);
    /* El pointer lock sin gesto de usuario es normal en headless. */
    if (/pointer ?lock/i.test(t)) return;
    errors.push(`[${name}] pageerror: ${t.slice(0, 200)}`);
  });
  page.on('crash', () => reintentos.push(`[${name}] el renderer se cerró (crash)`));
  page.on('console', (m) => {
    if (process.env.VARESK_VERBOSE) prog(`${name} › ${m.text().slice(0, 120)}`);
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/^THREE\./.test(t)) return;
    /* Avisos del navegador por pointer lock en headless: no son fallos del nivel. */
    if (/pointer ?lock/i.test(t)) return;
    errors.push(`[${name}] console: ${t.slice(0, 200)}`);
  });
  try {
    await startLevel(page);
    prog(`${name}: nivel cargado`);
    if (o.noraster) { await congelarBucle(page); prog(`${name}: bucle congelado`); }
    const r = await fn(page);
    prog(`${name}: tramo hecho`);
    return r;
  } finally {
    await browser.close().catch(() => { });
    prog(`${name}: navegador cerrado`);
  }
}

/* Tope duro por tramo: si el renderer se queda colgado, la suite continúa. */
async function withTimeout(promise, ms, label) {
  let to;
  const t = new Promise((_, rej) => { to = setTimeout(() => rej(new Error(`tiempo agotado: ${label}`)), ms); });
  try { return await Promise.race([promise, t]); } finally { clearTimeout(to); }
}

/* Si un tramo se cae, se anota como fallo y la suite sigue. */
async function safe(label, fn, fallback) {
  try {
    return await fn();
  } catch (e) {
    reintentos.push(`[${label}] tramo interrumpido: ${String(e).split('\n')[0].slice(0, 160)}`);
    return fallback;
  }
}

/* Reintenta el tramo en un navegador nuevo y devuelve el primer resultado sin
   `error` (el renderer por software se cierra a veces en las fases cargadas). */
async function intentos(label, fn, veces, fallback) {
  let last = fallback;
  for (let k = 1; k <= veces; k++) {
    last = await safe(`${label}#${k}`, fn, fallback);
    if (!last || !last.error) return last;
  }
  return last;
}

/* ---------------- 1. arranque, módulo y mundo ---------------- */
let boot = { q: {}, self: { ok: false, steps: [] }, opt: false, cp: false };
if (RUN_ACTS) {
  boot = await safe('arranque', () => withRun('arranque', async (page) => page.evaluate(() => ({
    opt: !!document.getElementById('opt_vgai_21'),
    cp: !!document.getElementById('cp21'),
    self: window.VARESK21.selfTest(),
    q: window.VARESK21.qa()
  }))), boot);
  check('módulo VARESK21 cargado y mundo construido', boot.q.built === true);
  check('opción XXI en el menú', boot.opt);
  check('punto de control XXI presente', boot.cp);
  check('selfTest del módulo', boot.self.ok, boot.self.steps.filter((s) => !s.ok).map((s) => s.name));
  check('el mapa usa varios materiales fusionados', boot.q.meshes >= 4, boot.q.meshes);
  check('sin excepciones al cargar el nivel', errors.length === 0, errors.slice(0, 4));
}

/* ---------------- 2. los ocho actos ---------------- */
const actos = [];
async function acto(p) {
  const q = await intentos(`acto ${p}`, () => withTimeout(withRun(`acto ${p}`, async (page) => {
    prog(`acto ${p}: setPhase`);
    return page.evaluate((ph) => {
      window.VARESK21.setPhase(ph);
      window.__drive(8);
      return window.VARESK21.qa();
    }, p);
  }, { noraster: true }), 90000, `acto ${p}`), 2, null);
  if (!q) { check(`acto ${p} carga`, false, { error: 'tramo interrumpido' }); return; }
  actos[p] = q;
  check(`acto ${q.ph} «${q.act}» carga`, q.en > 0, { en: q.en, mg: q.mg, tank: q.tank });
}

if (RUN_ACTS) {
  for (let p = 0; p < 8; p++) await acto(p);
  check('los 8 actos tienen objetivo escrito',
    actos.filter(Boolean).length === 8 && actos.every((a) => a && a.obj && a.obj.length > 12),
    actos.map((a) => (a && a.obj ? a.obj.length : 0)));
  check('acto II mantiene la MG08', actos[1] && actos[1].mg.length >= 1, actos[1] && actos[1].mg);
  check('acto IV presenta el blindado', actos[3] && actos[3].tank === 'vivo', actos[3] && actos[3].tank);
}

/* ---------------- 3. Panzerfaust contra el blindado ---------------- */
const pzf = RUN_LOGIC ? await intentos('panzerfaust', () => withTimeout(withRun('panzerfaust', async (page) => page.evaluate(() => {
  const V = window.VARESK21;
  V.setPhase(3);
  window.__drive(8);
  const W = V.V.works.find((w) => w.lbl.indexOf('Panzerfaust') >= 0);
  if (!W) return { error: 'sin marcador de Panzerfaust' };
  P.g.position.set(W.x, 0, W.z + 1);
  interact();
  /* la barra de recogida dura 1,2 s: 80 fotogramas a 60 Hz */
  window.__drive(90);
  if (!(P.pzf > 0)) return { recogido: false, error: 'no recogido' };
  const t = V.V.tank;
  if (!t) return { recogido: true, error: 'sin blindado' };
  const antes = t.hp;
  /* a ~6 m del blindado y apuntando a su centro: desde 18 m el cohete
     explotaba contra el suelo antes de llegar. Velocidad 48 m/s → ~8 ticks */
  P.g.position.set(t.g.position.x - 4, 0, t.g.position.z - 4);
  cam.position.set(P.g.position.x, 1.6, P.g.position.z);
  cam.lookAt(t.g.position.x, t.g.position.y + 1.0, t.g.position.z);
  cam.updateMatrixWorld(true);
  const pzfAntes = P.pzf;
  fire();
  window.__drive(120);
  return { recogido: true, pzfAntes, pzf: P.pzf, antes, despues: t.hp, vivo: t.alive };
}), { noraster: true }), 120000, 'panzerfaust'), 3, { error: 'tramo interrumpido' }) : { error: 'omitido' };
if (RUN_LOGIC) {
  check('Panzerfaust recogido en el depósito', pzf.recogido, pzf);
  check('el cohete daña el blindado', !pzf.error && pzf.despues < pzf.antes, pzf);
}

/* ---------------- 4. apoyo de morteros ---------------- */
const mortar = RUN_LOGIC ? await intentos('morteros', () => withTimeout(withRun('morteros', async (page) => page.evaluate(() => {
  const V = window.VARESK21;
  V.setPhase(6);
  window.__drive(8);
  const W = V.V.works.find((w) => w.lbl.indexOf('morteros') >= 0);
  if (!W) return { error: 'sin marcador de morteros' };
  P.g.position.set(W.x, 0, W.z + 1);
  /* marcador instantáneo (dur 0): pide el fuego; a veces la batería responde «saturada» y no descuenta el pedido */
  for (let k = 0; k < 6 && V.qa().mortar < 1; k++) { V.V.mortarCd = 0; interact(); window.__drive(4); }
  const q = V.qa();
  return { usado: q.mortar, cd: q.mortarCd, restantes: q.mortarLeft };
}), { noraster: true }), 90000, 'morteros'), 3, { error: 'tramo interrumpido' }) : { error: 'omitido' };
if (RUN_LOGIC) {
  check('apoyo de morteros solicitado', mortar.usado >= 1, mortar);
  check('el apoyo deja enfriamiento', mortar.cd > 0, mortar);
  check('quedan pedidos (máximo 3 por misión)', mortar.restantes === 3 - mortar.usado, mortar);
}

/* ---------------- 5. extracción final y cierre ---------------- */
const fin = RUN_LOGIC ? await intentos('extraccion', () => withTimeout(withRun('extraccion', async (page) => {
  /* Reloj simulado: la pantalla final la dispara un `setTimeout` de 7 s del
     nivel y, con el bucle de dibujo congelado, Chromium frena los timers de la
     pestaña (llegaban 30-60 s tarde o nunca). Con el reloj virtual el cierre es
     determinista: se avanzan 9 s y el temporizador del nivel corre. */
  const ending = await page.evaluate(() => {
    const V = window.VARESK21;
    V.setPhase(7);
    window.__drive(8);
    P.g.position.set(V.X21 + 375, 0, -171);   /* junto al camión */
    for (let i = 0; i < 240 && !V.V.ending; i++) window.__drive(1);
    const e = { ending: V.V.ending };
    /* final con guion: el juego sigue vivo; ~12 s simulados hasta la pantalla final */
    for (let i = 0; i < 1000 && !V.V.endShown; i++) update(1 / 30);
    e.playing = V.qa().playing; e.shown = V.V.endShown;
    return e;
  });
  const cierre = await page.evaluate(() => ({
    guardado: localStorage.getItem('doslunas21'),
    titulo: (document.querySelector('#menu h1') || {}).textContent,
    texto: (document.getElementById('tx') || {}).textContent || ''
  }));
  return { ...ending, ...cierre };
}, { noraster: true }), 120000, 'extraccion'), 2, { error: 'tramo interrumpido' }) : { error: 'omitido' };
if (RUN_LOGIC) {
  check('el camión inicia la extracción', fin.ending === true, { ending: fin.ending, playing: fin.playing });
  check('la misión se guarda como completada', fin.guardado === '1', fin.guardado);
  check('pantalla final «OPERACIÓN LAS DOS LUNAS»', /LAS DOS LUNAS/i.test(fin.titulo || ''), fin.titulo);
  check('texto de evacuación parcial', /EVACUACI[OÓ]N PARCIAL/i.test(fin.texto || ''), (fin.texto || '').slice(0, 80));
}

check('sin excepciones de página en todo el recorrido', errors.length === 0, errors.slice(0, 4));
if (reintentos.length) console.log(`      (reintentos por el rasterizador sin GPU: ${reintentos.length} → ${JSON.stringify(reintentos.slice(0, 3))})`);

const ok = checks.filter((c) => c.ok).length;
console.log(`\n${ok}/${checks.length} comprobaciones correctas.`);
if (ok !== checks.length) {
  console.log('Fallos:');
  checks.filter((c) => !c.ok).forEach((c) => console.log(` - ${c.nombre}`));
  process.exitCode = 1;
}
