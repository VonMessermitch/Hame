/* Recorrido automatizado del nivel 18 «Operación Martillo de Nieve» (7 actos).
 *
 * Entra al nivel por el menú, salta a cada punto de control, conduce al jugador
 * por la ruta del acto, ejecuta los trabajos (USAR), despeja infantería, grifos
 * y blindados enemigos, y comprueba que cada acto encadena con el siguiente y
 * que el nivel termina (pantalla final y localStorage.martillo38 === '1').
 * El estado se lee con qa18(), que ya existe en el propio nivel.
 *
 * No es una partida humana: es una prueba de flujo. Verifica arranque, creación
 * de vehículos FRUST, encadenado de fases, cinemáticas saltadas por código y
 * ausencia de excepciones. No valida puntería, dificultad ni rendimiento real.
 *
 * Uso:
 *   npm start &                                  # sirve el HTML en :3000
 *   node vGAI/tests/nivel18_recorrido.mjs [--url http://127.0.0.1:3000/]
 *                                        [--act N] [--max-seconds 120] [--headful]
 *
 * Requiere Playwright con Chromium y sus librerías de sistema. En un entorno sin
 * root (por ejemplo, sin libglib) hay que ejecutar la misma secuencia con un
 * navegador ya provisto: el conductor está aislado en `conducirActo`.
 */
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const arg = (name, def) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : def;
};
const URL = arg('url', 'http://127.0.0.1:3000/');
const ONLY_ACT = arg('act', null) === null ? null : Number(arg('act', null));
const MAX_SECONDS = Number(arg('max-seconds', 120));
const HEADFUL = args.includes('--headful');

const ACTS = [
  ['I', 'ANTES DEL AMANECER'],
  ['II', 'EL MURO DE VARN'],
  ['III', 'LAS SOMBRAS DEL CIELO'],
  ['IV', 'CUERVOS DEL NORTE'],
  ['V', 'FALKENBRÜCK'],
  ['VI', 'FRUST'],
  ['VII', 'LA BANDERA SOBRE FALKENBRÜCK'],
];

/* Ruta de respaldo para los actos que no dejan baliza en algún tramo
 * (coordenadas locales del nivel; el mundo está en X18 = 200000). */
const RUTAS = {
  4: [[0, -556], [0, -600], [-85, -604], [-85, -648], [-24, -650], [0, -650], [0, -665]],
  5: [[-125, -690], [-125, -712], [-118, -700], [-125, -730]],
  6: [[0, -768], [25, -795], [-20, -792]],
};

/* Conductor: se instala en la página. Las variables del juego son globales
 * léxicas del script clásico, así que se usan como identificadores sueltos
 * (no cuelgan de window). */
const CONDUCTOR = () => {
  const orig = rend.render;
  rend.render = () => {};
  let ii = 0;

  window.__recorrido = {
    async acto(ph, maxSec) {
      const errors = [];
      ii = 0;
      go18(ph, true);
      let steps = 0;
      for (; steps * 0.05 < maxSec; steps++) {
        try {
          P.hp = 100;
          if (steps % 10 === 0) yaw = (yaw + 0.7) % 6.2832; // mira alrededor: deja aparecer las oleadas
          const b = N18.bc.length ? N18.bc[N18.bc.length - 1] : null;
          let tx = b && b.g ? b.g.position.x : null;
          let tz = b && b.g ? b.g.position.z - 7 : null;
          if (tx === null) {
            const wp = (window.__recorrido.rutas[ph] || []);
            const p = wp[Math.min(ii, wp.length - 1)];
            if (p) {
              tx = WG18(p[0]); tz = p[1];
              if (Math.hypot(P.g.position.x - tx, P.g.position.z - tz) < 9) ii++;
            }
          }
          if (tx !== null && steps % 20 === 0) {
            P.g.position.set(tx, floor18(tx - X18, tz) || 0, tz);
            P.vy = 0;
          }
          const ws = works18().filter((w) => tx === null || Math.hypot(w.x - tx, w.z - tz) < 28);
          if (ws.length) {
            const w = ws[0];
            P.g.position.set(w.x, floor18(w.x - X18, w.z) || 0, w.z);
            const full = works18().find((q) => q.x === w.x && q.z === w.z);
            if (full) N18.work = Object.assign({}, full, { t: 0, src: full });
          }
          for (const e of enemies) {
            if (e.hp > 0 && Math.hypot(e.g.position.x - P.g.position.x, e.g.position.z - P.g.position.z) < 130) {
              try { kill(e); } catch (_) { e.hp = 0; }
            }
          }
          if (typeof AIR38 !== 'undefined') {
            for (const a of AIR38.list) if (a.alive && a.side === 'veyrn') { try { airDmg38(a, 9999, 'p', 'a'); } catch (_) {} }
          }
          for (const v of vehs18()) if (v.side === 'veyrn' && v.alive) { try { dmgV18(v, 9000, 'x'); } catch (_) {} }
          update(0.05);
        } catch (e) { errors.push(String((e && e.stack) || e)); break; }
        if (N18.ph !== ph) break;
      }
      await new Promise((r) => setTimeout(r, 3000));
      const q = qa18();
      return {
        steps, ph: N18.ph, st: N18.st, T: +N18.T.toFixed(1), obj: q.obj, en: q.en, q: q.q,
        veh: vehs18().map((v) => v.kind + ':' + v.side), errors,
      };
    },
    rutas: window.__rutas,
    restore() { rend.render = orig; },
  };
};

const browser = await chromium.launch({
  headless: !HEADFUL,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

const pageErrors = [];
const consoleErrors = [];
page.on('pageerror', (e) => pageErrors.push(String((e && e.stack) || e)));
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 300)); });

const failures = [];
const log = (...a) => console.log(...a);

await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => typeof window.startLevel18 === 'function', null, { timeout: 60000 });

await page.evaluate(() => {
  const sel = document.querySelector('#lvsel');
  sel.value = '18';
  sel.dispatchEvent(new Event('change'));
  document.querySelector('#go').click();
});
await page.waitForFunction(() => { try { return N18 && N18.built && playing === true; } catch (e) { return false; } }, null, { timeout: 120000 });

await page.evaluate((rutas) => { window.__rutas = rutas; }, RUTAS);
await page.evaluate(CONDUCTOR);

const boot = await page.evaluate(() => ({ ph: qa18().ph, veh: vehs18().map((v) => v.kind + ':' + v.side) }));
log(`▶ ${URL} · arranque en acto ${boot.ph} · vehículos ${boot.veh.join(', ')}`);

const report = [];
for (let ph = 0; ph < ACTS.length; ph++) {
  if (ONLY_ACT !== null && ph !== ONLY_ACT) continue;
  const [num, name] = ACTS[ph];
  const t0 = Date.now();
  const r = await page.evaluate(({ p, s }) => window.__recorrido.acto(p, s), { p: ph, s: MAX_SECONDS });
  const secs = +((Date.now() - t0) / 1000).toFixed(1);
  const ok = r.ph !== ph && r.errors.length === 0;
  report.push({ acto: num, nombre: name, ok, segundos: secs, fin: { ph: r.ph, st: r.st, T: r.T, obj: r.obj } });
  log(`${ok ? '✔' : '✖'} ACTO ${num} ${name}: ${ok ? 'encadenó' : 'no encadenó'} (${secs}s · st=${r.st} · T=${r.T})`);
  if (r.veh.length) log(`    vehículos: ${r.veh.join(', ')}`);
  if (r.errors.length) log(`    excepciones: ${r.errors[0]}`);
  if (!ok) failures.push(`acto ${num}: ph=${r.ph} st=${r.st} en ${secs}s`);
}

/* Cierre: el último acto necesita la cinemática final completa. */
for (let i = 0; i < 60; i++) {
  const done = await page.evaluate(() => {
    for (let k = 0; k < 50; k++) { try { P.hp = 100; update(0.05); } catch (e) { return { err: String(e) }; } }
    return { playing, saved: localStorage.getItem('martillo38'), menu: document.querySelector('#menu h1').textContent };
  });
  if (done.err) { failures.push('cierre: ' + done.err); break; }
  if (done.playing === false) break;
}
const end = await page.evaluate(() => ({
  saved: localStorage.getItem('martillo38'),
  menu: document.querySelector('#menu h1').textContent,
  tx: (document.querySelector('#tx').textContent || '').slice(0, 120),
  playing,
}));
await page.evaluate(() => window.__recorrido.restore());

log('\n=== resumen ===');
log(JSON.stringify({ report, end, pageErrors, consoleErrors: [...new Set(consoleErrors)].slice(0, 10) }, null, 2));

if (end.saved !== '1') failures.push('el nivel no quedó registrado como completado (localStorage.martillo38)');
if (pageErrors.length) failures.push(`${pageErrors.length} excepción(es) de página`);

await browser.close();
if (failures.length) {
  console.error('\nFALLOS:\n- ' + failures.join('\n- '));
  process.exit(1);
}
log('\nRecorrido del nivel 18 completo, sin fallos.');
