#!/usr/bin/env node
/* v50 · capturas en grilla de las piezas (v50/src/piezas_v50.js), por categoría.
   Uso: node v50/tools/grid_piezas_v50.cjs <html> <carpeta_salida> [cat1,cat2|@id1+id2] [máx_por_imagen=10]
   Carga el nivel 17 (LV=n para otro), oculta el mapa, pone un suelo liso y dispone las piezas en filas. */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const file = path.resolve(process.argv[2]), out = process.argv[3] || 'grid', cats = (process.argv[4] || '').split(',').filter(Boolean), MAXP = +(process.argv[5] || 10), LV = process.env.LV || '17';
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
  await p.goto('file://' + file); await p.waitForTimeout(1500);
  await p.evaluate(l => { window.AudioContext = undefined; window.webkitAudioContext = undefined; document.getElementById('lvsel').value = l; document.getElementById('go').click(); }, LV);
  await p.waitForTimeout(3500);
  await p.evaluate(() => {
    const st = document.createElement('style'); st.textContent = 'body>*:not(canvas){visibility:hidden!important} canvas{visibility:visible!important}'; document.head.appendChild(st); window.__pzCur = [];
    window.__pzPlan = cat => { const items = [], ids = cat && cat[0] === '@' ? cat.slice(1).split('+') : null; for (const q of PIEZAS50.list.filter(q => q.plantilla && (ids ? ids.includes(q.id) : (!cat || q.cat === cat)))) for (let vi = 0; vi < q.params.variante.length; vi++) items.push([q.id, vi]); return items; };
    window.__pzStage = items => {
      (window.__pzCur || []).forEach(r => r.quitar()); window.__pzCur = [];
      const base = (typeof X17 !== 'undefined' && level === 17 ? X17 : 0), x0 = base, z0 = 60, W = 52; let x = 0, z = 0, rowD = 0, maxx = 0, maxz = 0; const placed = [];
      for (const [id, vi] of items) {
        const q = PIEZAS50.byId[id], t = q.plantilla(vi), w = Math.max(4, t.bb[2] - t.bb[0]) + 5, d = Math.max(4, t.bb[3] - t.bb[1]) + 5;
        if (x + w > W && x > 0) { x = 0; z += rowD; rowD = 0; }
        const cx = x + w / 2, cz = z + d / 2, ox = cx - (t.bb[0] + t.bb[2]) / 2, oz = cz - (t.bb[1] + t.bb[3]) / 2;
        const r = q.crear(r_(q, x0 + ox), z0 + oz, 0, { variante: vi }); window.__pzCur.push(r); placed.push([id, vi, Math.round(t.tris), t.draws]); x += w; rowD = Math.max(rowD, d); maxx = Math.max(maxx, x); maxz = Math.max(maxz, z + rowD);
      }
      function r_(q, v) { return v; }
      if (!window.__pzPlane) { const m = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshLambertMaterial({ color: 0x6a6e60 })); m.rotation.x = -Math.PI / 2; scene.add(m); window.__pzPlane = m; }
      window.__pzPlane.position.set(x0 + maxx / 2, -.4, z0 + maxz / 2);
      if (!window.__pzHid) { window.__pzHid = 1; const keep = new Set(window.__pzCur.map(r => r.g)); scene.children.forEach(c => { if (!c.isLight && c !== window.__pzPlane && !keep.has(c) && !/^pz50/.test(c.name)) c.visible = false; }); }
      if (!window.__pzHL) { window.__pzHL = new T.HemisphereLight(0xffffff, 0x9a9a8a, .35); scene.add(window.__pzHL); const dl = new T.DirectionalLight(0xfff4e0, .25); dl.position.set(60, 100, 80); scene.add(dl); }
      scene.fog = null; playing = false;
      const cx = x0 + maxx / 2, cz = z0 + maxz / 2, R = Math.max(maxx * .55, maxz, 16); cam.fov = 55; cam.far = 700; cam.near = 1; cam.updateProjectionMatrix(); cam.position.set(cx, R * .42 + 3, cz + R * .55 + 2); cam.lookAt(cx, 0, cz - maxz * .05);
      return placed;
    };
  });
  const cl = await p.evaluate(() => [...new Set(PIEZAS50.list.filter(q => q.plantilla).map(q => q.cat))]);
  for (const cat of (cats.length ? cats : cl)) {
    const plan = await p.evaluate(c => window.__pzPlan(c), cat);
    for (let k = 0, n = 1; k < plan.length; k += MAXP, n++) { const placed = await p.evaluate(it => window.__pzStage(it), plan.slice(k, k + MAXP)); await p.waitForTimeout(500); const f = cat.replace(/[^a-z0-9_+]/gi, '') + '_' + n + '.png'; await p.screenshot({ path: path.join(out, f) }); console.log(f, placed.length, 'piezas'); }
  }
  console.log('errores de página:', [...new Set(errs)].filter(e => !/Fetch API|GL Driver/.test(e)).join(' | ') || 'ninguno');
  await b.close();
})();
