/* Situaciones armadas para la IA del P-28, en la avenida del III sin guion. Uso: NODE_PATH=$(npm root -g) node escenas_ia.cjs */
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const D = path.resolve(__dirname, '../..');
(async () => {
  const s = http.createServer((q, r) => fs.readFile(path.join(D, decodeURIComponent(q.url.split('?')[0])), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': q.url.includes('.html') ? 'text/html' : 'application/octet-stream' }); r.end(b || ''); })); await new Promise((k) => s.listen(0, '127.0.0.1', k));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:' + s.address().port + '/index.html?d'); await p.waitForFunction('typeof JUEGO!=="undefined"&&JUEGO.listo', null, { timeout: 90000 });
  const R_ = await p.evaluate(async () => {
    await CAPTURAS.listo; JUEGO.manual = 1; window.requestAnimationFrame = () => 0; calidad(0); JUEGO.rapido = 1; await pideOri((PIDE.p3 || []).flat()); iniciar(3, 1); for (let i = 0; i < 90; i++) paso(1 / 30);
    let tiros = 0; { const f0 = tiroNPC; tiroNPC = function (e, ...a) { if (e && e.tipo === 'p28') tiros++; return f0(e, ...a); }; }
    const corre = (seg, f) => { for (let i = 0; i < seg * 30; i++) { JUG.inv = 1; paso(1 / 30); if (f) f(); } };
    const limpia = () => { GUI.g = null; GUI.lat = []; for (const e of ENT.slice()) quitarEnt(e); ENT.length = 0; for (const v of VEH.slice()) quitarVeh(v); tiros = 0; ponerJug(40, -120, 0, 'pie'); };
    const carro = (o) => vehiculo('p28', 0, -100, 0, Object.assign({ b: 'U', num: 2, minHp: 100 }, o));
    const quieto = (x, z, o) => soldado('arg', x, z, Object.assign({ yaw: PI, modo: 'quieto', inm: 1, hp: 999, mudo: 1 }, o));
    const out = {};
    for (const on of [0, 1]) {
      IABL.on = on; const r = out['on' + on] = {};
      /* 1. demora en ver: enemigo adelante y enemigo a la espalda */
      for (const [n, z] of [['frente', -70], ['atras', -130]]) { limpia(); const v = carro(); quieto(.5, z); let t = 0; const t0 = RELOJ; corre(3, () => { if (!t && v.obj && v.obj.g) t = RELOJ - t0; }); r['ve_' + n + '_s'] = t ? +t.toFixed(2) : null; }
      /* 2. detrás de la barricada de cajas no se tira: una pared entre los dos */
      limpia(); { const v = carro(); const c = caja(0, -85, 12, 1, 0, 5, 0, { tipo: 'muro' }); quieto(0, -70); corre(6); r.tiros_tras_pared = tiros; quitarCaja(c); }
      /* 3. se esconde: fuego sobre el último lugar visto */
      limpia(); { const v = carro(); const e = quieto(0, -70); corre(3); e.x = 30; e.z = -20; tiros = 0; corre(4); r.tiros_tras_perderlo = tiros; }
      /* 4. golpe desde atrás sin ver a nadie: gira la torreta (grados) */
      limpia(); { const v = carro(); v.turY = 0; danoVeh(v, 40, 'expl', v.x, v.y + 1, v.z - 2, { x: v.x, z: v.z - 30 }); corre(3); r.torreta_tras_golpe = Math.round(Math.abs(v.turY) * 180 / PI); }
      /* 5. en marcha con un blanco a la vista: ¿frena, y llega igual? */
      limpia(); { const v = carro({ via: [[0, -68]], vk: .4 }); quieto(1, -58); let t = 0, par = 0; const t0 = RELOJ; corre(60, () => { if (!t && v.vi >= 1) t = RELOJ - t0; if (!t && Math.abs(v.v) < .2 && RELOJ - t0 > 2) par += 1 / 30; }); r.llega_s = t ? +t.toFixed(1) : null; r.parado_s = +par.toFixed(1); r.destrabes = v.nAt || 0; }
      /* 6. en marcha y le explota algo: retrocede por su huella y después llega */
      limpia(); { const v = carro({ via: [[0, -62]], vk: .5 }); corre(4); quieto(1, -56); let z0 = v.z, zm = 0; danoVeh(v, 30, 'expl', v.x, v.y + 1, v.z + 2, null); corre(8, () => { z0 = Math.max(z0, v.z); zm = Math.max(zm, z0 - v.z); }); let t = 0; corre(60, () => { if (!t && v.vi >= 1) t = 1; }); r.retrocede_m = +zm.toFixed(1); r.llega_despues = t; }
    }
    out.cuenta = IABL.n; return out;
  });
  console.log(JSON.stringify(R_, null, 1)); await b.close(); s.close();
})();
