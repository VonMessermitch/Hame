#!/usr/bin/env node
/* Regresión del unificado con Playwright (Chromium headless, WebGL por software).
   Para cada misión: abre su modo (?m=<id>), espera que la pantalla de carga termine (AE.ready), captura, pulsa CONTINUAR,
   deja correr el juego unos segundos, comprueba que no hay PAGEERROR y que el motor está jugando, y vuelve al launcher
   por Pausa -> Menú principal.
   Uso:  node unificado/tools/regresion.cjs [--url http://127.0.0.1:8765] [--ids 1,2,11,21,21.1,22,bf,bs] [--shots docs/img/unificado] [--shot-ids 1,17,22]
   Sirve unificado/dist con:  python3 -m http.server 8765 --directory unificado/dist */
const path = require('path'), fs = require('fs');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const A = process.argv.slice(2), arg = (n, d) => { const i = A.indexOf('--' + n); return i >= 0 ? A[i + 1] : d; };
const URL = arg('url', 'http://127.0.0.1:8765');
const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'briefings.json'), 'utf8'));
const PAGES = { campana: 'campana.html', xxi: 'xxi.html', c211: 'c211.html', koruna: 'koruna.html', sarmiento: 'sarmiento.html', battlefield: 'battlefield.html', blacksky: 'blacksky.html', auferstehung: 'blacksky.html' };
const ids = (arg('ids', '') ? arg('ids').split(',') : Object.keys(DATA.misiones));
const shotDir = arg('shots', ''), shotIds = (arg('shot-ids', '') || '').split(',').filter(Boolean);
const PLAY_MS = +arg('play', 4000), LOAD_MS = +arg('load', 240000);
if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
const IGNORE = /GL Driver Message|GPU stall|ReadPixels|Autoplay|AudioContext was not allowed|Failed to load resource: the server responded with a status of 404 \(Not Found\)|favicon/i;

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const res = [];
  for (const id of ids) {
    const m = DATA.misiones[id]; if (!m) { res.push({ id, ok: false, why: 'sin misión' }); continue; }
    const ctx = await browser.newContext({ viewport: { width: 960, height: 540 } });
    const page = await ctx.newPage(); const errs = [], warns = [];
    page.on('pageerror', e => errs.push('PAGEERROR ' + e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join(' | ')));
    page.on('console', c => { if (c.type() === 'error' && !IGNORE.test(c.text())) warns.push(c.text().slice(0, 200)); });
    const r = { id, modo: m.modo, nivel: m.nivel }; const t0 = Date.now();
    try {
      const cfg = m.modo === 'battlefield' ? '&cfg=' + encodeURIComponent(JSON.stringify({ map: 17, faction: 'volkskaya', cls: 'assault', size: 8 })) : (m.modo === 'blacksky' || m.modo === 'auferstehung') ? '&cfg=' + encodeURIComponent(JSON.stringify({ n: 6, diff: 'normal' })) : '';
      await page.goto(`${URL}/${PAGES[m.modo]}?m=${encodeURIComponent(id)}${cfg}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
      await page.waitForFunction(() => window.AE && (window.AE.ready || window.AE.err), null, { timeout: LOAD_MS, polling: 500 });
      const st = await page.evaluate(() => ({ ready: AE.ready, err: AE.err, pct: AE.pct, stats: AE.stats, log: AE.log.slice(-6) }));
      r.loadSec = +((Date.now() - t0) / 1000).toFixed(1); r.stats = st.stats; r.aeErr = st.err;
      if (shotDir && shotIds.includes(id)) { await page.waitForTimeout(5200); await page.screenshot({ path: path.join(shotDir, `carga_${id.replace('.', '_')}.png`) }); }
      r.loadOK = !!st.ready;
      if (st.ready) {
        await page.evaluate(() => document.querySelector('#aeLoad .al-go').click());
        await page.waitForTimeout(PLAY_MS);
        r.loadGone = await page.evaluate(() => !document.getElementById('aeLoad'));
        r.play = await page.evaluate(() => { let lv = null, pl = null; try { lv = level; pl = playing } catch (e) { } return { level: lv, playing: pl, hold: window.AE_HOLD, bsOn: window.BSM && BSM.on, cq: window.CQ50 && CQ50.on } });
        if (shotDir && shotIds.includes(id)) await page.screenshot({ path: path.join(shotDir, `juego_${id.replace('.', '_')}.png`) });
        // volver al launcher: pausa -> Menú principal
        await page.evaluate(() => { try { if (typeof pauseGame === 'function') pauseGame(true); } catch (e) { } });
        await page.waitForTimeout(300);
        const hasPause = await page.evaluate(() => { const b = document.getElementById('pmenu'); return !!b && getComputedStyle(document.getElementById('pause')).display !== 'none'; });
        if (hasPause) await page.evaluate(() => document.getElementById('pmenu').click()); else await page.evaluate(() => AE.exit());
        await page.waitForURL(/index\.html/, { timeout: 15000 });
        r.backToMenu = true;
      }
    } catch (e) { r.fail = String(e.message || e).split('\n')[0]; }
    r.errors = errs.concat(warns.filter(w => !/Failed to load|net::ERR/.test(w))).slice(0, 6);
    r.ok = !!(r.loadOK && r.loadGone && r.backToMenu && !errs.length && !r.aeErr);
    res.push(r); console.log((r.ok ? 'OK  ' : 'FALLA ') + id + ' (' + m.modo + ') carga ' + r.loadSec + 's ' + JSON.stringify(r.play || {}) + (r.errors.length ? ' ERRORES: ' + r.errors.join(' || ') : '') + (r.fail ? ' FAIL: ' + r.fail : '') + (r.aeErr ? ' AEERR: ' + String(r.aeErr).slice(0, 200) : ''));
    await ctx.close();
  }
  await browser.close();
  const bad = res.filter(r => !r.ok);
  fs.writeFileSync(path.join(__dirname, '..', 'build', 'regresion.json'), JSON.stringify(res, null, 1));
  console.log(`\n${res.length - bad.length}/${res.length} misiones OK`);
  process.exit(bad.length ? 1 : 0);
})();
