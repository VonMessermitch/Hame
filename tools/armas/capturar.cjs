/* Capturas con Playwright headless (deviceScaleFactor 1) de los visores de armas.
   Uso:  NODE_PATH=/usr/local/lib/node_modules_global node tools/armas/capturar.cjs <lista.json>
   lista.json = [{ "url": "src/armas/visor_x.html?cam=orb&az=90", "out": "docs/img/armas/x.png", "w": 960, "h": 600 }, ...]
   o una sola captura:  node tools/armas/capturar.cjs "<url relativa a la raíz>" <salida.png> [w] [h] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const RAIZ = path.resolve(__dirname, '..', '..');
(async () => {
  let lista;
  if (process.argv[2].endsWith('.json')) lista = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  else lista = [{ url: process.argv[2], out: process.argv[3], w: +(process.argv[4] || 960), h: +(process.argv[5] || 600) }];
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (const it of lista) {
    const pg = await br.newPage({ viewport: { width: it.w || 960, height: it.h || 600 }, deviceScaleFactor: 1 });
    pg.on('pageerror', e => console.log('  ERROR de página:', e.message));
    pg.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && !/GL Driver/.test(m.text()))) console.log('  [' + m.type() + ']', m.text().slice(0, 200)); });
    const [ruta, q] = it.url.split('?');
    await pg.goto('file://' + path.resolve(RAIZ, ruta) + (q ? '?' + q : ''));
    await pg.waitForFunction('window.DONE===true', null, { timeout: 60000 });
    await pg.waitForTimeout(300);
    fs.mkdirSync(path.dirname(path.resolve(RAIZ, it.out)), { recursive: true });
    await pg.screenshot({ path: path.resolve(RAIZ, it.out) });
    console.log('ok', it.out);
    await pg.close();
  }
  await br.close();
})();
