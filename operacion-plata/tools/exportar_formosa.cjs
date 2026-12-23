/* Guarda como GLB con animaciones los modelos nuevos de Operación Formosa: camión (con lona, sin lona, ambulancia) y Vickers en su trípode.
   Usa el mismo escritor que exportar.cjs. Uso: python3 operacion-plata/build.py && node operacion-plata/tools/exportar_formosa.cjs → assets/models/formosa/ */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), A = path.dirname(__dirname), S = path.join(A, '..', 'assets', 'models', 'formosa');
const X = fs.readFileSync(path.join(__dirname, 'exportar.cjs'), 'utf8'), base = X.slice(X.indexOf('  JUEGO.manual = 1'), X.indexOf('  iniciar(4, 0)'));
function modelos() {
  const V = 2 * Math.PI * .5 * 2, camion = (n, nom, nota, f, tono) => { const g = nombra(modelo('camion', tono), n), W = Object.keys(g.p).filter((k) => /^w0/.test(k)), st = Object.keys(g.p).filter((k) => /^steer/.test(k)); if (f) f(g); saca(n, { nombre: nom, grupo: 'formosa', nota, vel: +(V / 2.4).toFixed(2) }, g, [{ n: 'rodar', k: W.map((q) => rueda(q, 2, 2.4)) }, { n: 'direccion', k: st.map((d) => gira(d, 'y', [[0, 0], [.6, .45], [1.8, -.45], [2.4, 0]])) }]); };
  camion('camion_tropa', 'Camión de tropa 1,5 t', 'Ocho lugares en bancos enfrentados; toldo en pieza aparte');
  camion('camion_descubierto', 'Camión de tropa sin lona', 'Solo los arcos', (g) => { g.p.toldo.visible = false; });
  camion('camion_ambulancia', 'Ambulancia', 'Cruces en la lona', (g) => { const v = ambulancia(0, 0, 0); v.g.children.filter((m) => m.isMesh && m.material.map === LIENZO.cruz).forEach((m) => g.add(m)); quitarVeh(v); }, 0xe0dccc);
  { const g = nombra(hacerVickers(), 'vickers_303'), b = new T.Group(); b.position.set(0, .063, .89); b.name = 'boca'; g.p.g0.name = 'arma'; delete g.p; g.children.forEach((c) => { if (c.isGroup) { c.name = 'arma'; c.add(b); } else c.name = 'tripode'; }); const c = g.children.find((q) => q.name === 'arma'); saca('vickers_303', { nombre: 'Vickers .303 en trípode', grupo: 'formosa', nota: 'Arma de Janovich (CC BY 4.0), modificada. «boca» marca la punta del cañón' }, g, [{ n: 'barrido', k: [gira('arma', 'y', [[0, 0], [1.5, .6], [4.5, -.6], [6, 0]])] }, { n: 'elevacion', k: [gira('arma', 'x', [[0, 0], [1, -.25], [2.4, .15], [3.2, 0]])] }, { n: 'disparo', k: [rafaga(c, .012, 12)] }]); }
  window.SAL_ = SAL; return Object.keys(SAL);
}
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 400, height: 200 } }); p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.goto('file://' + path.join(A, 'index.html')); await p.waitForFunction('typeof JUEGO!=="undefined"&&JUEGO.listo', null, { timeout: 60000 });
  const L = await p.evaluate('(() => {' + base + 'iniciar(4,0);for(let i=0;i<5;i++)paso(1/30);vaciar();MUN.alt=()=>0;' + modelos.toString().replace(/^function modelos\(\) \{/, '').replace(/\}$/, '') + '})()'); fs.mkdirSync(S, { recursive: true }); const I = {};
  for (const n of L) { const r = await p.evaluate((n) => SAL_[n], n), u = Buffer.from(r.b64, 'base64'); fs.writeFileSync(path.join(S, n + '.glb'), u); I[n] = Object.assign(r.info, { kb: Math.round(u.length / 1024) }); console.log(n, I[n].tri, 'tri', I[n].kb, 'KB', I[n].medida.join(' × '), I[n].clips.join(',')); }
  fs.writeFileSync(path.join(S, 'formosa.json'), JSON.stringify(I, null, 1) + '\n'); await b.close();
})();
