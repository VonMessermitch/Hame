#!/usr/bin/env node
/* Puntos de control por misión en el launcher (Playwright).
   A. La tabla MODES.CPS (ae_modes.js) coincide con los <select id="cpNN"> reales de cada modo (valores y orden).
   B. Launcher: el selector aparece sólo en misiones con puntos de control, «desde el principio» es el default, recuerda la
      última elección (campaign.cp) y al lanzar la misión el nivel arranca de verdad en ese punto (12, 17, 18 y 23 fase «fuertes»).
   Uso: node unificado/tools/test_cps.cjs [--url http://127.0.0.1:8765] [--solo A|B] */
const fs = require('fs'), path = require('path'), vm = require('vm');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const A = process.argv.slice(2), arg = (n, d) => { const i = A.indexOf('--' + n); return i >= 0 ? A[i + 1] : d; };
const URL = arg('url', 'http://127.0.0.1:8765'), SOLO = arg('solo', '');
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) fails++; };
const win = { window: null }; win.window = win; vm.createContext(win);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', 'ae_modes.js'), 'utf8'), win);
const CPS = win.MODES.CPS;
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'];
(async () => {
  const b = await chromium.launch({ args: ARGS });
  if (SOLO !== 'B') {
    /* misión -> [página, id del select] */
    const MAP = { '11': ['campana', 'ex11'], '12': ['campana', 'cp12'], '13': ['campana', 'cp13'], '14': ['campana', 'cp14'], '15': ['campana', 'cp15'], '16': ['campana', 'cp16'], '17': ['campana', 'cp17'], '18': ['campana', 'cp18'], '19': ['campana', 'cp19'], '20': ['campana', 'cp20'], '21': ['xxi', 'cp21'], '21.1': ['c211', 'cp21'], '22': ['koruna', 'cp22'], '23': ['sarmiento', 'cp23'] };
    const live = {};
    for (const pg of ['campana', 'xxi', 'c211', 'koruna', 'sarmiento']) {
      const p = await b.newPage(); await p.goto(URL + '/' + pg + '.html', { waitUntil: 'load' }); await p.waitForTimeout(6000);
      live[pg] = await p.evaluate(() => { const o = {}; document.querySelectorAll('select[id^=cp],select#ex11').forEach(s => { o[s.id] = [...s.options].map(x => [x.value, x.textContent]); }); return o; });
      await p.close();
    }
    for (const id in MAP) { const [pg, sid] = MAP[id], l = live[pg][sid], t = CPS[id] && CPS[id].o; ok(!!l && !!t && JSON.stringify(l) === JSON.stringify(t), 'tabla MODES.CPS[' + id + '] = #' + sid + ' de ' + pg + '.html (' + (t ? t.length : 0) + ' opciones)'); }
    for (const id of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']) ok(!CPS[id], 'misión ' + id + ' sin puntos de control: no figura en la tabla');
  }
  if (SOLO !== 'A') {
    const ctx = await b.newContext({ viewport: { width: 915, height: 412 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL + '/index.html', { waitUntil: 'load' });
    const pick = id => p.evaluate(i => { document.querySelector('.mis[data-id="' + i + '"]').click(); const s = document.getElementById('cpsel'); return s ? { n: s.options.length, v: s.value, i: s.selectedIndex, t: s.options[0].textContent, lab: document.querySelector('.cpbox label').textContent } : null; }, id);
    ok(await pick('1') === null, 'misión 1 (sin checkpoints): no se muestra el selector');
    ok(await pick('10') === null, 'misión 10 (sin checkpoints): no se muestra el selector');
    let r = await pick('12'); ok(r && r.i === 0 && /^Desde el principio/.test(r.t) && r.n === 7, 'misión 12: selector con 7 opciones y «Desde el principio» por defecto (' + (r && r.t) + ')');
    const h = await p.evaluate(() => { const s = document.getElementById('cpsel'), b = s.getBoundingClientRect(); return { h: b.height, w: b.width, fs: parseFloat(getComputedStyle(s).fontSize) }; });
    ok(h.h >= 44 && h.fs >= 16, 'selector táctil: alto ' + Math.round(h.h) + ' px, letra ' + h.fs + ' px');
    await p.screenshot({ path: process.env.SHOT_DIR ? path.join(process.env.SHOT_DIR, 'launcher_cp_12.png') : '/dev/null' }).catch(() => { });
    /* elegir y recordar */
    await p.selectOption('#cpsel', '3');
    ok(await p.evaluate(() => AE_SAVE.data.campaign.cp['12'] === '3' && AE_SAVE.cp('12') === '3'), 'elegir un punto lo guarda en campaign.cp');
    await p.reload({ waitUntil: 'load' });
    r = await pick('12'); ok(r && r.v === '3', 'recuerda el último punto elegido tras recargar el launcher');
    await pick('17'); ok(await p.evaluate(() => document.getElementById('cpsel').selectedIndex === 0), 'otra misión conserva su propio default («desde el principio»)');
    await p.selectOption('#cpsel', '0'); ok(await p.evaluate(() => !('17' in AE_SAVE.data.campaign.cp)), 'volver a «Desde el principio» borra la elección');
    ok(await p.evaluate(() => { document.querySelector('.mis[data-id="23"]').click(); const s = document.getElementById('cpsel'); return [...s.options].map(o => o.value).join() === 'muralla,dragones,fuertes,reino,martin,corredor' && /SM\.CPS|PUNTO/.test(document.querySelector('.cpbox label').textContent); }), 'misión 23: seis fases (muralla…corredor)');
    /* lanzar de verdad */
    const CASES = [['12', '3', () => ({ ph: L12.ph, lv: level }), r => r.lv === 12 && r.ph >= 3], ['17', '2', () => ({ ph: N17.cpPh, lv: level }), r => r.lv === 17 && r.ph === 2], ['18', '2', () => ({ ph: N18.cpPh, lv: level }), r => r.lv === 18 && r.ph === 2], ['23', 'fuertes', () => ({ ph: SM.M.phase, lv: level }), r => r.lv === 23 && r.ph === 'fuertes']];
    const PAGE = { 12: 'campana', 17: 'campana', 18: 'campana', 23: 'sarmiento' };
    for (const [id, cp, probe, test] of CASES) {
      await p.goto(URL + '/index.html', { waitUntil: 'load' });
      await p.evaluate(i => document.querySelector('.mis[data-id="' + i + '"]').click(), id);
      await p.selectOption('#cpsel', cp);
      await Promise.all([p.waitForURL(new RegExp(PAGE[id] + '\\.html\\?m=' + id.replace('.', '\\.') + '&cfg='), { timeout: 30000 }), p.evaluate(() => document.querySelector('#card .go').click())]);
      ok(decodeURIComponent(p.url()).includes('"cp":"' + cp + '"'), 'misión ' + id + ': la URL lleva cfg.cp=' + cp);
      await p.waitForFunction(() => window.AE && (AE.ready || AE.err), null, { timeout: 240000, polling: 500 });
      await p.evaluate(() => document.querySelector('#aeLoad .al-go') && document.querySelector('#aeLoad .al-go').click()); await p.waitForTimeout(3000);
      const st = await p.evaluate(probe); ok(test(st), 'misión ' + id + ': el nivel arrancó en el punto de control ' + cp + ' → ' + JSON.stringify(st));
    }
    /* sin elección: arranca desde el principio (sin cfg) */
    await p.goto(URL + '/index.html', { waitUntil: 'load' });
    await p.evaluate(() => { AE_SAVE.cp('12', ''); document.querySelector('.mis[data-id="12"]').click(); });
    await Promise.all([p.waitForURL(/campana\.html\?m=12$/, { timeout: 30000 }), p.evaluate(() => document.querySelector('#card .go').click())]);
    ok(true, 'misión 12 sin elección: la URL no lleva cfg (desde el principio)');
    ok(errs.length === 0, 'sin PAGEERROR en el launcher' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    await ctx.close();
  }
  await b.close(); console.log(fails ? `\n${fails} fallas` : '\nPuntos de control: todo OK'); process.exit(fails ? 1 : 0);
})();
