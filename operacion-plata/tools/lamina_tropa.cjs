/* LÁMINA DE TROPA · varios soldados en fila, con el equipo del capítulo de Colonia puesto (plata() activo), de día o de noche.
   Uso, desde la carpeta del juego:  node tools/lamina_tropa.cjs SALIDA.jpg '[{"v":"frente","noche":0,"sep":1.1,"sol":[{"uni":"arg","id":1,"arma":"fusil","ag":0,"vel":0,"anim":null,"n":"","civ":null,"modo":null,"para":0}]}]'
   Cada elemento de la lista es una fila de la lámina. Imprime vértices y llamadas por soldado. */
const http = require('http'), fs = require('fs'), path = require('path'); const { chromium } = require('playwright'); const D = process.cwd(), [sal, js, W0, H0, C0] = process.argv.slice(2), L = JSON.parse(js);
(async () => {
  const s = http.createServer((q, r) => { const f = path.join(D, decodeURIComponent(q.url.split('?')[0])); fs.stat(f, (e, st) => { if (e || !st.isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-length': st.size, 'content-type': f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); }); await new Promise((k) => s.listen(0, '127.0.0.1', k));
  const W = +W0 || 1400, H = +H0 || 520, CO = +C0 || 1, FI = Math.ceil(L.length / CO), b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W * CO, height: H * FI } }); p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.addInitScript(() => { let s = 777; Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }); await p.goto('http://127.0.0.1:' + s.address().port + '/index.html?d'); await p.waitForFunction('typeof JUEGO!=="undefined"&&JUEGO.listo', null, { timeout: 60000 });
  await p.addScriptTag({ path: path.join(D, 'tools/rig/mide.js') });
  const inf = await p.evaluate(async ([L, W, H, CO, FI]) => {
    JUEGO.manual = 1; window.requestAnimationFrame = () => 0; await CAPTURAS.listo; calidad(2); await pideOri(PIDE.col1); JUEGO.cap = COLCAP; redim();
    document.querySelectorAll('body>*').forEach((e) => { if (!e.querySelector('canvas') && e.tagName !== 'CANVAS') e.style.visibility = 'hidden'; }); JUG.st = 'cine'; FP.g.visible = false;
    REN.setPixelRatio(1); REN.setSize(W * CO, H * FI, false); REN.autoClear = false; REN.setScissorTest(true); REN.shadowMap.enabled = false; const inf = [];
    for (let f = 0; f < L.length; f++) {
      const F = L[f]; vaciar(); MUN.alt = () => 0; ENT.length = 0; const n = F.sol.length, sep = F.sep || 1.1, E = [];
      F.sol.forEach((o, i) => { RELOJ = 100; _id = o.id === undefined ? i : o.id; const e = soldado(o.uni, (i - (n - 1) / 2) * sep, 0, Object.assign({ arma: o.arma === undefined ? (o.uni === 'civ' ? null : 'fusil') : o.arma, y: 0, n: o.n, civ: o.civ, modo: o.modo, siempre: o.modo ? 1 : 0 }, o.o || {})); e.x = (i - (n - 1) / 2) * sep; e.z = 0; e.y = 0; e.lej = 5; e.pisa = 1; e.yaw = o.yaw || 0; e.t0 = 3; e.fase = o.fase === undefined ? .1 + i * .17 : o.fase; e.g.position.set(e.x, 0, 0); E.push([e, o]); });
      for (const [e, o] of E) { e.ag = o.ag || 0; e.ap = o.ap || 0; if (o.para) cuelga(e); if (o.anim) animCol(e, o.anim, { quieto: 1, seg: 1e9 }); }
      for (let k = 0; k < (F.pasos || 60); k++) for (const [e, o] of E) { const x = e.x, z = e.z; if (o.para) e.sinSom = 1; rigPaso(e, 1 / 30, o.vel || 0); e.x = x; e.z = z; e.g.position.set(x, o.para ? .35 : 0, z); }
      if (F.fn) (0, eval)(F.fn)(E.map((q) => q[0]));
      const E2 = new T.Scene(); E2.background = new T.Color(F.noche ? 0x141b2c : 0x8d9298);
      E2.add(new T.HemisphereLight(F.noche ? 0x5a6c94 : 0xffffff, F.noche ? 0x1c2028 : 0x606870, F.noche ? .5 : .9)); const l = new T.DirectionalLight(F.noche ? 0x9cb0dc : 0xffffff, F.noche ? .4 : .7); l.position.set(-2, 4, F.v === 'atras' ? -3 : 3); E2.add(l); E2.add(new T.GridHelper(12, 24, 0x555555, 0x666666));
      for (const [e] of E) { MUN.g.remove(e.g); E2.add(e.g); e.g.traverse((m) => { if (m.isMesh) m.frustumCulled = false; }); }
      const asp = W / H, cam = new T.PerspectiveCamera(F.fov || 22, asp, .1, 200), alto = F.alto || 2.3, ancho = n * sep + .2, t = Math.tan((F.fov || 22) * PI / 360), dist = Math.max(alto / 2 / t, ancho / 2 / t / asp), c = F.cy === undefined ? .98 : F.cy, v = F.v || 'frente';
      const a = { frente: 0, tres: .65, lado: HP, atras: PI, trestras: PI - .65 }[v]; /* se gira cada soldado, no la cámara: así la fila sigue de frente */
      for (const [e] of E) e.g.rotation.y += -a;
      cam.position.set(0, c + (F.pic || .25), dist); cam.lookAt(0, c, 0);
      /* primer plano: {"foco":{"h":"hd","dy":.08,"d":.6}} mira ese hueso del primer soldado desde d metros */
      if (F.foco) { const q = F.foco; E2.updateMatrixWorld(true); const p = E[0][0].g.H[q.h].getWorldPosition(new T.Vector3()); p.y += q.dy || 0; cam.near = .03; cam.fov = q.fov || 36; cam.updateProjectionMatrix(); cam.position.set(p.x + (q.x || 0), p.y + (q.y || 0), p.z + q.d); cam.lookAt(p); }
      const vx = W * (f % CO), vy = H * (FI - 1 - (f / CO | 0)); REN.setViewport(vx, vy, W, H); REN.setScissor(vx, vy, W, H); REN.clear(); REN.info.reset(); REN.render(E2, cam);
      for (const [e, o] of E) { let vt = 0, mc = 0, tri = 0; e.g.traverse((m) => { if (!m.isMesh) return; let q = m, ok = 1; while (q && q !== e.g) { if (!q.visible) ok = 0; q = q.parent; } if (!ok) return; const g = m.geometry; vt += g.attributes.position.count; tri += (g.index ? g.index.count : g.attributes.position.count) / 3; mc++; }); inf.push([f, o.uni, o.id, o.n || '', vt, tri | 0, mc]); }
    }
    return inf;
  }, [L, W, H, CO, FI]);
  await p.screenshot({ path: sal, type: 'jpeg', quality: 86 }); for (const q of inf) console.log('fila', q[0], q[1], 'id', q[2], q[3], 'vert', q[4], 'tri', q[5], 'mallas', q[6]); await b.close(); s.close();
})();
