/* Mide la IA de los blindados uruguayos en partidas automáticas (sin dibujar), con y sin IABL.
   Uso: NODE_PATH=$(npm root -g) node mide_ia.cjs [capitulos=2,3,4] [semillas=1,2,3] [modos=0,1] [maxSeg=600]
   El bot no dispara: camina al objetivo, usa lo que haya y, si el guion lleva mucho parado, voltea al enemigo más cercano. */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const D = path.resolve(__dirname, '../..'), [, , CS = '2,3,4', SS = '1,2,3', MS = '0,1', MAX = '600'] = process.argv;
function enPagina([cap, on, maxSeg]) {
  return (async () => {
    await CAPTURAS.listo; JUEGO.manual = 1; window.requestAnimationFrame = () => 0; calidad(0); JUEGO.rapido = 1; if (typeof IABL !== 'undefined') IABL.on = on;
    const id = CAPS[cap].id || 'p' + cap; if (PIDE[id]) await pideOri(PIDE[id].flat()); iniciar(cap, 0);
    const M = { cap: CAPS[cap].h, on, fin: 0, seg: 0, fase: 0, tiros: 0, blancos: 0, bajas: 0, amigos: 0, propias: 0, danoVeh: 0, perdidos: 0, vehEne: 0, alJug: 0, quietoExp: 0, movExp: 0, activo: 0, dup: 0, con2: 0, vehCuadros: 0, ms: 0 };
    const ia = (v) => v && v.b === 'U' && v.tipo === 'p28' && !(JUG.veh === v && JUG.st === 'veh');
    let CUR = null, ms = 0; const vistos = new Set();
    { const f0 = tiroNPC; tiroNPC = function (e, ...a) { if (ia(e)) { M.tiros++; const bl = a[9]; if (bl) vistos.add(bl); } return f0(e, ...a); }; }
    { const h0 = herir; herir = function (e, d, o) { const vivo = !e.muerto, hp = e.hp; h0(e, d, o); if (vivo && o && ia(o.por) && e.hp < hp && !enemigo(e.b, o.por.b)) { M.amigos++; (M.am = M.am || []).push([e.b, e.uni, !!e.muerto, Math.round(hyp(e.x - o.por.x, e.z - o.por.z)), Math.round(o.por.v * 10) / 10, o.cab === undefined ? "atropello/otro" : "bala", o.por.obj && o.por.obj.uni]); } if (vivo && e.muerto) { if (o && ia(o.por) && enemigo(e.b, o.por.b)) M.bajas++; else if (e.b === 'U') M.propias++; } }; }
    { const j0 = danoJug; danoJug = function (d, x, z, por) { if (ia(por) && enemigo(por.b, JUG.b)) M.alJug += d; return j0(d, x, z, por); }; }
    { const d0 = danoVeh; danoVeh = function (v, ...a) { const h = v.hp; d0(v, ...a); if (v.b === 'U' && v.tipo === 'p28' && v.hp < h) { M.danoVeh += h - v.hp; if (v.hp <= 0) M.perdidos++; } else if (v.b === 'A' && h > 0 && v.hp <= 0) M.vehEne++; }; }
    const cron = (n) => { const f = eval(n); return function (...a) { const t = performance.now(), r = f(...a); ms += performance.now() - t; return r; }; };
    buscaBlanco = cron('buscaBlanco'); torretaP28 = cron('torretaP28'); if (typeof iablPaso === 'function') iablPaso = cron('iablPaso');
    const dt = 1 / 30; let t = 0, ult = '', tUlt = 0, tK = 0, tM = 0, tU = 0, casa = 0, tA = 0, ax = 0, az = 0, cap0 = JUEGO.cap;
    while (t < maxSeg) {
      JUG.inv = 1; const G = GUI.obj;
      /* trabado contra una pared: salta al objetivo */
      if (JUG.st === 'pie' && G && t > tA) { tA = t + 5; if (hyp(G.x - JUG.x, G.z - JUG.z) > 3 && hyp(JUG.x - ax, JUG.z - az) < 2) ponerJug(G.x, G.z + 1, JUG.yaw, 'pie'); ax = JUG.x; az = JUG.z; }
      if (JUG.st !== 'cine' && G) { const X = G.e ? G.e.x : G.x, Z = G.e ? G.e.z : G.z, d = hyp(X - JUG.x, Z - JUG.z); if (d > 1.5) { const v = JUG.st === 'veh' && JUG.veh, k = Math.min(1, (v ? 5 : 3.5) * dt / d); if (v) { if (v.est === 'ok') { v.yaw = Math.atan2(X - v.x, Z - v.z); v.x += (X - v.x) * k; v.z += (Z - v.z) * k; v.v = 0; JUG.x = v.x; JUG.z = v.z; } } else if (JUG.st === 'pie') { JUG.x += (X - JUG.x) * k; JUG.z += (Z - JUG.z) * k; JUG.y = suelo(JUG.x, JUG.z, JUG.y); } } }
      if (RELOJ > tU && JUG.st !== 'cine') { tU = RELOJ + 2; for (const u of USOS.slice()) { const X = u.e ? u.e.x : u.x, Z = u.e ? u.e.z : u.z; if (hyp(X - JUG.x, Z - JUG.z) < u.r + 1) { quitarUso(u); u.fn(u); break; } } }
      /* la casa de la esquina del V hay que pisarla */
      if (/casa de la esquina/.test($('#obj').textContent) && !casa && JUG.st === 'pie') { casa = 1; ponerJug(12.4, -36.7, 0, "pie"); }
      const txt = ($('#obj').textContent || '') + JUEGO.fase; if (txt !== ult) { ult = txt; tUlt = t; }
      if (t - tUlt > 45 && t > tK) { tK = t + 3; const X = G ? G.x : JUG.x, Z = G ? G.z : JUG.z; let m = null, md = 80; for (const e of ENT) if (!e.muerto && !e.fuera && enemigo(JUG.b, e.b)) { const d = hyp(e.x - X, e.z - Z); if (d < md) { md = d; m = e; } } if (m) herir(m, 999, { expl: 1 }); }
      if (t - tUlt > 20 && t > tM && /Neutraliz/.test(txt)) { tM = t + 4; const c = VEH.find((v) => v.b === 'U' && v.tipo === 'p28'); if (c) danoVeh(c, 30, 'expl', c.x + 1, c.y, c.z, JUG); }
      paso(dt); t += dt;
      const A = VEH.filter((v) => ia(v) && v.est !== 'abandonado' && v.hp > 0); M.vehCuadros += A.length;
      if ((t / dt | 0) % 15 === 0 && JUG.st !== 'cine') { const obj = [];
        for (const v of A) { if (v.obj && !v.obj.memo && !v.obj.mira && RELOJ - v.objT < 2.5) obj.push(v.obj);
          let exp = 0; for (const e of ENT) if (!e.muerto && !e.fuera && enemigo(v.b, e.b) && hyp(e.x - v.x, e.z - v.z) < 70 && veV(v, v.y + 1.8, e.x, pecho(e), e.z, e.caja)) { exp = 1; break; }
          if (exp) { if (Math.abs(v.v) < .3) M.quietoExp += .5; else M.movExp += .5; } M.activo += .5; }
        if (obj.length > 1) { M.con2++; if (new Set(obj).size < obj.length) M.dup++; } }
      if (JUEGO.cap !== cap0 || !JUEGO.on) { M.fin = 1; break; }
      if ((t / dt | 0) % 900 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    if (!M.fin) M.dbg = [+JUG.x.toFixed(1), +JUG.z.toFixed(1), JUG.st, GUI.obj && [GUI.obj.x, GUI.obj.z], quedan('U', [-32, -90, 26]), Math.round(RELOJ - GUI.t), GUI.lat.length, !!GUI.g];
    M.seg = Math.round(t); M.fase = JUEGO.cap === cap0 ? JUEGO.fase : 9; M.obj = M.fin ? '' : ult.slice(0, 60); M.blancos = vistos.size; M.ms = M.vehCuadros ? +(ms / M.vehCuadros).toFixed(4) : 0; M.msCuadro = +(ms / (t / dt)).toFixed(4);
    if (typeof IABL !== 'undefined') M.n = Object.values(IABL.n).join('/');
    for (const k of ['danoVeh', 'alJug', 'quietoExp', 'movExp', 'activo']) M[k] = Math.round(M[k]); delete M.vehCuadros; return M;
  })();
}
(async () => {
  const s = http.createServer((q, r) => fs.readFile(path.join(D, decodeURIComponent(q.url.split('?')[0])), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': q.url.includes('.html') ? 'text/html' : 'application/octet-stream' }); r.end(b || ''); })); await new Promise((k) => s.listen(0, '127.0.0.1', k));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-background-timer-throttling'] });
  for (const c of CS.split(',')) for (const sem of SS.split(',')) for (const on of MS.split(',')) {
    const p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.addInitScript((n) => { let s = n * 7919; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; try { localStorage.clear(); } catch (e) { } }, +sem);
    await p.goto('http://127.0.0.1:' + s.address().port + '/index.html?d'); await p.waitForFunction('typeof JUEGO!=="undefined"&&JUEGO.listo', null, { timeout: 90000 });
    const t0 = Date.now(), m = await p.evaluate(enPagina, [+c, +on, +MAX]); m.sem = +sem; m.reloj = Math.round((Date.now() - t0) / 1000); console.log(JSON.stringify(m)); await p.close();
  }
  await b.close(); s.close();
})();
