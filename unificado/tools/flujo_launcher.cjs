#!/usr/bin/env node
/* Flujo real de usuario sobre el launcher (Playwright): menú -> elegir misión con el mouse -> pantalla de carga -> CONTINUAR ->
   jugar unos segundos -> Pausa -> Menú principal -> vuelta al launcher (con la misión marcada) -> «Continuar campaña» recuerda lo hecho.
   Uso: node unificado/tools/flujo_launcher.cjs [--url http://127.0.0.1:8765] [--shots docs/img/unificado] */
const path = require('path'), fs = require('fs');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
const A = process.argv.slice(2), arg = (n, d) => { const i = A.indexOf('--' + n); return i >= 0 ? A[i + 1] : d; };
const URL = arg('url', 'http://127.0.0.1:8765'), SH = arg('shots', '');
if (SH) fs.mkdirSync(SH, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FALLA ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL + '/index.html', { waitUntil: 'load' });
  ok(await p.evaluate(() => AE_SAVE.next() === '1' && /Comenzar/.test(document.querySelector('nav button.pri small').textContent)), 'menú: «Continuar campaña» ofrece el prólogo en una instalación nueva');
  if (SH) await p.screenshot({ path: path.join(SH, 'menu_principal.png') });
  // 1. campaña: Tokovsky (misión 11) con el mouse
  await p.evaluate(() => document.querySelector('.mis[data-id="11"]').click());
  ok(await p.evaluate(() => /Tokovsky/.test(document.querySelector('#card h3').textContent)), 'tarjeta de misión: Campamento Tokovsky');
  if (SH) await p.screenshot({ path: path.join(SH, 'menu_campana.png') });
  await Promise.all([p.waitForURL(/campana\.html\?m=11/, { timeout: 30000 }), p.evaluate(() => document.querySelector('#card .go').click())]);
  await p.waitForFunction(() => window.AE && (AE.ready || AE.err), null, { timeout: 240000, polling: 500 });
  ok(await p.evaluate(() => AE.ready && !AE.err), 'pantalla de carga: termina (barra al 100 %, botón CONTINUAR)');
  await p.evaluate(() => document.querySelector('#aeLoad .al-go').click()); await p.waitForTimeout(4000);
  ok(await p.evaluate(() => level === 11 && !AE_HOLD), 'el nivel 11 arrancó directo (sin menú viejo)');
  await p.evaluate(() => { pauseGame(true) }); await p.waitForTimeout(300);
  await Promise.all([p.waitForURL(/index\.html\?r=11/, { timeout: 15000 }), p.evaluate(() => document.getElementById('pmenu').click())]);
  ok(true, 'Pausa -> Menú principal vuelve al launcher');
  await p.waitForTimeout(500);
  ok(await p.evaluate(() => document.querySelector('.mis.on') && document.querySelector('.mis.on').dataset.id === '11'), 'el launcher vuelve con la misión 11 marcada');
  // 2. terminar una misión (simulado) -> «Continuar campaña» avanza
  await p.evaluate(() => { AE_SAVE.complete('1'); AE_LAUNCHER.nav(); });
  ok(await p.evaluate(() => /La trinchera/.test(document.querySelector('nav button.pri small').textContent)), '«Continuar campaña» pasa a la misión 2 tras terminar la 1');
  // 3. Battlefield desde Operaciones
  await p.evaluate(() => document.querySelector('nav button[data-t=ops]').click());
  if (SH) await p.screenshot({ path: path.join(SH, 'menu_operaciones.png') });
  await Promise.all([p.waitForURL(/battlefield\.html\?m=bf/, { timeout: 30000 }), p.evaluate(() => document.getElementById('bfgo').click())]);
  await p.waitForFunction(() => window.AE && (AE.ready || AE.err), null, { timeout: 240000, polling: 500 });
  ok(await p.evaluate(() => AE.ready && !AE.err), 'Battlefield: pantalla de carga termina');
  await p.evaluate(() => document.querySelector('#aeLoad .al-go').click()); await p.waitForTimeout(4000);
  ok(await p.evaluate(() => !!(window.CQ50 && CQ50.on)), 'Battlefield: la partida de Conquista está en marcha');
  await Promise.all([p.waitForURL(/index\.html/, { timeout: 15000 }), p.evaluate(() => AE.exit())]);
  ok(true, 'Battlefield: salida al launcher');
  ok(errs.length === 0, 'sin PAGEERROR en todo el flujo' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fails ? `\n${fails} fallas` : '\nFlujo del launcher: todo OK'); process.exit(fails ? 1 : 0);
})();
