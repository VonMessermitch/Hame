#!/usr/bin/env node
/* v50 · prueba del catálogo de piezas (v50/src/piezas_v50.js)
   Uso:  node v50/tools/test_piezas_v50.cjs <html> [--out=resultado.json] [--levels=1-20] [--solo17]
   Requiere playwright (NODE_PATH si no está en el repo) y el HTML generado con build_v50.py.
   Fases:
     A) nivel 17: crea cada pieza (todas las variantes) y la quita; comprueba fugas de obstB/obst/covers/escena/puertas/candidatos de
        puertas; mide tris / dibujos / vértices con G.detail 0, 1 y 2; busca piezas flotantes (borde inferior > 0,35 m) y
        colisiones fuera del contorno visual; prueba escala, giro y elevación; verifica puertas funcionales.
     B) niveles 1–20: carga cada nivel, corre 60 fotogramas, crea y quita todas las piezas y cuenta PAGEERROR. */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const file = path.resolve(process.argv[2] || '');
const arg = k => (process.argv.find(a => a.startsWith('--' + k + '=')) || '').split('=')[1];
const OUT = arg('out') || path.join(path.dirname(file), 'piezas_test.json');
const LV = (arg('levels') || '1-20').split('-').map(Number);
const SOLO17 = process.argv.includes('--solo17');

function suite() {
  const P = PIEZAS50, mine = P.list.filter(q => q.plantilla), res = { n: mine.length, errs: [], leak: [], cost: {}, float: [], outside: [], scale: [], doors: [], tot: {} };
  const snap = () => [obstB.length, obst.length, covers.length, scene.children.length, DOORS_ALL_V50 ? DOORS_ALL_V50.list.length : 0, DOORS_ALL_V50 ? DOORS_ALL_V50.cand.length : 0, typeof BK !== 'undefined' ? BK.length : 0];
  const bx = (typeof level !== 'undefined' && level === 17 ? X17 : 0) + 34, bz = 23;
  const D0 = G.detail;
  for (const D of [1, 0, 2]) {
    G.detail = D;
    for (const p of mine) {
      const nv = p.params.variante.length;
      for (let vi = 0; vi < nv; vi++) {
        const a = snap();
        try {
          const r = p.crear(bx, bz, 0.3 * vi, { variante: vi, escala: 1 });
          const t = p.plantilla ? p._cache[vi + '|' + D] : null;
          if (t) {
            (res.cost[p.id] = res.cost[p.id] || {})[vi + '|' + D] = [Math.round(t.tris), t.draws + t.doors.length, t.verts, t.obs.length + t.circ.length, t.doors.length];
            if (D === 1) {
              if (t.bb[5] > 0.35 && t.bb[5] < 1e8) res.float.push(p.id + ':' + vi + ' minY=' + t.bb[5].toFixed(2));
              const vb = (() => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const bb = new THREE.Box3(); r.g.updateMatrixWorld(true); bb.setFromObject(r.g); return [bb.min.x, bb.min.z, bb.max.x, bb.max.z]; })();
              if (!p.directa) for (const o of r.ob) { if (o.hw === undefined) continue; if (o.x - o.hw < vb[0] - 1.2 || o.x + o.hw > vb[2] + 1.2 || o.z - o.hd < vb[1] - 1.2 || o.z + o.hd > vb[3] + 1.2) { res.outside.push(p.id + ':' + vi); break; } }
            }
          }
          r.quitar(); r.quitar();
          const b = snap();
          if (a.some((v, i) => v !== b[i])) res.leak.push(p.id + ':' + vi + ' D' + D + ' ' + a + ' -> ' + b);
        } catch (e) { res.errs.push(p.id + ':' + vi + ' D' + D + ' ' + (e && e.message || e)); }
      }
    }
  }
  G.detail = D0;
  /* escala + giro + elevación: colisiones transformadas y fuga cero */
  for (const p of mine.slice(0, 400)) {
    const a = snap();
    try { const r = p.crear(bx + 5, bz + 5, 0.7, { variante: 0, escala: p.directa ? 1 : 1.3, y: p.directa ? 0 : 0.5 }); const ok = r.ob.every(o => isFinite(o.x) && isFinite(o.z) && (o.hw === undefined || (isFinite(o.hw) && isFinite(o.hd) && isFinite(o.h)))); if (!ok) res.scale.push(p.id + ' colisión no finita'); r.quitar(); } catch (e) { res.scale.push(p.id + ' ' + (e && e.message)); }
    const b = snap(); if (a.some((v, i) => v !== b[i])) res.scale.push(p.id + ' fuga ' + a + '->' + b);
  }
  /* puertas funcionales */
  try {
    const p = P.byId.casa_aldea, vi = p.params.variante.findIndex(v => /interior/.test(v)), r = p.crear(bx + 60, bz, 0, { variante: vi });
    const d = r.doors[0], DA = DOORS_ALL_V50;
    res.doors.push({ n: r.doors.length, enLista: DA.list.includes(d), colEnObstB: obstB.includes(d.collider) });
    DA.setOpen(d, true, false); update(.05); update(.05);
    res.doors.push({ abierta: d.open, colisionAbierta: obstB.includes(d.collider) });
    DA.setOpen(d, false, false); update(.05);
    res.doors.push({ cerrada: !d.open, colisionCerrada: obstB.includes(d.collider) });
    r.quitar(); res.doors.push({ tras_quitar: DA.list.includes(d), col: obstB.includes(d.collider) });
  } catch (e) { res.doors.push('ERR ' + (e && e.message)); }
  res.errlist = P.errores || [];
  res.meta = mine.map(p => ({ id: p.id, nombre: p.nombre, cat: p.cat, origen: p.origen, estado: p.estado, variantes: p.params.variante, escala: p.params.escala, notas: p.notas || '', directa: !!p.directa }));
  res.otros = P.list.filter(q => !q.plantilla).map(q => q.id + ' (' + q.cat + ')');
  return res;
}
function allOnce() {
  const P = PIEZAS50, mine = P.list.filter(q => q.plantilla), errs = []; const bx = (level === 17 ? X17 : 0) + 34;
  const a = [obstB.length, obst.length, covers.length, scene.children.length];
  for (const p of mine) for (let vi = 0; vi < p.params.variante.length; vi++) { try { const r = p.crear(bx, 23, 0, { variante: vi }); r.quitar(); } catch (e) { errs.push(p.id + ':' + vi + ' ' + (e && e.message)); } }
  const b = [obstB.length, obst.length, covers.length, scene.children.length];
  return { n: mine.length, errs: errs.slice(0, 8), leak: a.some((v, i) => v !== b[i]) ? a + '->' + b : null };
}

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const out = { file, fecha: new Date().toISOString(), A: null, B: {} };
  const openLevel = async lv => {
    const p = await b.newPage({ viewport: { width: 960, height: 540 } }); const errs = [];
    p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message));
    await p.goto('file://' + file); await p.waitForTimeout(1200);
    await p.evaluate(l => { window.AudioContext = undefined; window.webkitAudioContext = undefined; document.getElementById('lvsel').value = String(l); document.getElementById('go').click(); }, lv);
    await p.waitForTimeout(3200); return { p, errs };
  };
  { const { p, errs } = await openLevel(17); out.A = await p.evaluate(suite); out.A.pageerrors = errs.slice(); await p.close(); }
  if (!SOLO17) for (let lv = LV[0]; lv <= LV[1]; lv++) {
    const { p, errs } = await openLevel(lv);
    let r = null; try { await p.evaluate(() => { for (let i = 0; i < 60; i++) { if (!playing) break; update(.033); } }); r = await p.evaluate(allOnce); } catch (e) { errs.push('EVAL: ' + e.message); }
    out.B[lv] = { pageerrors: errs.filter(e => /PAGEERROR/.test(e)), otros: errs.filter(e => !/PAGEERROR/.test(e) && !/Fetch API|GL Driver/.test(e)).slice(0, 3), piezas: r };
    console.log('nivel', lv, 'PAGEERROR=' + out.B[lv].pageerrors.length, JSON.stringify(r && { n: r.n, errs: r.errs.length, leak: r.leak }));
    await p.close();
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  const A = out.A;
  console.log('A · piezas', A.n, '· errores', A.errs.length, '· fugas', A.leak.length, '· flotantes', A.float.length, '· colisión fuera', A.outside.length, '· escala', A.scale.length, '· puertas', JSON.stringify(A.doors), '· PAGEERROR', A.pageerrors.length);
  console.log('→', OUT);
  await b.close();
})();
