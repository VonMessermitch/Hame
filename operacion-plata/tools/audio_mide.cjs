// Mide la mezcla real del juego. El AudioContext se reemplaza por uno fuera de línea que avanza paso a paso con el juego: la captura es exacta y no depende de la placa de sonido.
// Desde operacion-plata, después de build:   node tools/audio_mide.cjs SALIDA_DIR escena [escena...]
// Escenas: m2 m3 f3 a1 col tanque dialogo cerca ciclo. Deja SALIDA_DIR/<escena>.f32 (salida L,R, efectos, voz, música, antes del limitador) y <escena>.json.
// Con AUDIO_HTML=ruta mide otro index.html (para comparar antes y después).
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const SR = 48000, SEG = +(process.env.AUDIO_SEG || 40);
const TAP = ([SR, SEG]) => {
  const M = window.MED = { src: new Set(), tot: 0, secos: [], lazos: {}, comp: [], tipos: {}, pan: 0 };
  const OAC = window.OfflineAudioContext, P = BaseAudioContext.prototype;
  window.AudioContext = window.webkitAudioContext = function () {
    const C = new OAC(8, SR * (SEG + 2), SR); M.C = C; M.suspende = C.suspend.bind(C); M.sigue = C.resume.bind(C);
    Object.defineProperty(C, 'state', { get: () => M.estado || 'running' }); C.suspend = () => { M.estado = 'suspended'; return Promise.resolve(); }; C.resume = () => { M.estado = 'running'; return Promise.resolve(); };
    return C;
  };
  for (const n of ['createGain', 'createBiquadFilter', 'createStereoPanner', 'createPanner', 'createConvolver', 'createDynamicsCompressor', 'createBufferSource', 'createDelay']) { const f = P[n]; if (!f) continue; P[n] = function (...a) { const o = f.apply(this, a); M.tipos[n] = (M.tipos[n] || 0) + 1; if (n === 'createDynamicsCompressor') M.comp.push(o); return o; }; }
  const con = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...a) { if (d instanceof AudioNode) (this._a || (this._a = [])).push(d); return con.call(this, d, ...a); };
  const st = AudioBufferSourceNode.prototype.start, sp = AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.start = function (...a) { M.tot++; M.src.add(this); this.addEventListener('ended', () => M.src.delete(this)); if (this.loop) M.lazos[this.buffer && this.buffer._n || '?'] = 1; this._t0 = this.context.currentTime + 0; return st.apply(this, a); };
  /* corte en seco: se para una fuente que todavía suena con la ganancia abierta */
  AudioBufferSourceNode.prototype.stop = function (w) { const t = this.context.currentTime; if (M.src.has(this) && (w === undefined || w <= t + .004)) { let n = this, g = 1, i = 0; while (n && i++ < 6) { if (n.gain && n instanceof GainNode) g *= n.gain.value; n = n._a && n._a[0]; if (n === M.bus) break; } if (g > .02) M.secos.push([+t.toFixed(2), +g.toFixed(2), this.loop ? 'bucle' : 'una vez', String(new Error().stack).split('\n').slice(2, 4).join(' ').replace(/http:\S+?\?d/g, '').trim()]); } return w === undefined ? sp.call(this) : sp.call(this, w); };
};
(async () => {
  const [dir, ...escenas] = process.argv.slice(2), D = process.cwd(); fs.mkdirSync(dir, { recursive: true });
  const s = http.createServer((q, r) => { if (q.method === 'PUT') { const w = fs.createWriteStream(path.join(dir, path.basename(q.url))); q.pipe(w); w.on('finish', () => r.end('ok')); return; } let f = path.join(D, decodeURIComponent(q.url.split('?')[0])); if (process.env.AUDIO_HTML && f.endsWith('index.html')) f = process.env.AUDIO_HTML; fs.stat(f, (e, st) => { if (e || !st.isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-length': st.size, 'content-type': f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); }); await new Promise((k) => s.listen(0, '127.0.0.1', k));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const esc of escenas) {
    const p = await b.newPage({ viewport: { width: 640, height: 300 } }), err = []; p.on('pageerror', (e) => err.push(e.message));
    try {
      await p.addInitScript(TAP, [SR, SEG]); await p.goto('http://127.0.0.1:' + s.address().port + '/index.html?d'); await p.waitForFunction('typeof JUEGO!=="undefined"&&JUEGO.listo', null, { timeout: 90000 });
      const R = await p.evaluate(async ([esc, SEG]) => {
        const esp = (ms) => new Promise((r) => setTimeout(r, ms)); JUEGO.manual = 1; window.requestAnimationFrame = () => 0; calidad(1); SON.abrir(); const B = SON.buses(), C = B.C; SON.menu(false);
        const t0 = Date.now(); while (!SON.banco && Date.now() - t0 < 20000) await esp(100);
        /* nombre de cada buffer, para saber qué se repite en bucle */ const mu = SON.muestra; const NOMBRES = window.NOMBRES_SON || [];
        const m = C.createChannelMerger(8), mono = (n, k) => { const g = C.createGain(); g.channelCount = 1; g.channelCountMode = 'explicit'; n.connect(g); g.connect(m, 0, k); }; mono(B.E, 2); mono(B.VZ, 3); mono(B.MU || B.VZ, 4); if (B.banda) mono(B.banda, 6); mono(B.M, 5); m.connect(C.destination); MED.bus = B.E;
        const C_ = { m2: ['m2', 1], m3: ['m3', 0], f3: ['f3', 0], a1: ['a1', 0], col: ['col1', 3], tanque: ['m2', 1], dialogo: ['m2', 1], cerca: ['f3', 0], ciclo: ['f3', 0] }[esc];
        const cap = CAPS.findIndex((c) => c.id === C_[0]);
        JUEGO.rapido = 1; iniciar(cap, C_[1]);
        for (let i = 0; i < (esc === 'col' ? 420 : esc === 'cerca' ? 0 : 240); i++) { JUG.hp = 100; paso(1 / 30); if (i % 40 === 0) await esp(5); }
        let v = null; if (esc === 'tanque') { v = vehiculo('tanque', JUG.x + 8, JUG.z - 6, 0, { b: JUG.b }); }
        JUEGO.rapido = 0; await esp(1500);
        const comp = [], voces = [], VOC = Object.keys(VOCES); let decires = 0; const cerca = {};
        const paso_ = (k) => {
          JUG.hp = 100; if (esc === 'cerca') return; try { paso(1 / 30); } catch (e) { MED.errores = MED.errores || e.message; }
          if (k % 45 === 20 && JUG.st === 'pie' && !JUG.desarmado) try { JUG.bal[JUG.arma] = 5; JUG.tiroT = 0; JUG.recarga = 0; disparar(); } catch (e) { MED.errores = MED.errores || e.message; }
          if (k % 240 === 60 && esc !== 'm3') { const id = VOC[(cap * 7 + decires * 3) % VOC.length]; decir(id); decires++; }
          if (esc === 'm2' || esc === 'm3' || esc === 'tanque') { if (k % 120 === 90) explota(JUG.x + 9, JUG.y, JUG.z - 7, 5, 0, null, 'x', {}); }
          if (v && k % 30 === 0) v.v = 2.5;
        };
        const marca = {};
        if (esc === 'cerca') { SON.callar(); SON.ambiente({}); SON.hay('fz_tope'); await esp(1500); }
        if (esc === 'ciclo') marca.ciclo = 1;
        /* avanza el audio de a un cuadro del juego */
        const paso_s = 1 / 30, N = Math.round(SEG / paso_s); let k = 0; const posiciones = [];
        const dist = [1, 3, 10, 30, 80], lados = [['frente', 0], ['derecha', PI / 2], ['atrás', PI], ['izquierda', -PI / 2]];
        const prueba = []; for (const d of dist) for (const [l, a] of lados) prueba.push([d, l, a]);
        const fin = new Promise((ok) => { C.startRendering && null; ok(); });
        const tick = () => { const t = (k + 1) * paso_s; MED.suspende(t).then(async () => {
          k++;
          if (esc === 'cerca') { const i = (k - 1) / 30 | 0; if ((k - 1) % 30 === 0 && i < prueba.length) { const [d, l, a] = prueba[i]; const Y = CAM.rotation.y, ang = -Y + a, x = CAM.position.x + Math.sin(ang) * d, z = CAM.position.z - Math.cos(ang) * d; SON.tapa = null; SON.lugar('campo'); SON.en('fz_tope', x, CAM.position.y, z, 1, 0); posiciones.push([C.currentTime, d, l]); } }
          else if (esc === 'ciclo' && k === 600) { SON.pausa(true); marca.pausa = C.currentTime; }
          else if (esc === 'ciclo' && k === 690) { SON.pausa(false); marca.sigue = C.currentTime; paso_(k); }
          else if (esc === 'ciclo' && k === 900) { SON.callar(); marca.callar = C.currentTime; }
          else if (esc === 'ciclo' && k > 900) { }
          else paso_(k);
          if (k % 3 === 0) { comp.push(Math.min(0, ...MED.comp.map((c) => c.reduction))); voces.push(MED.src.size); }
          await esp(esc === 'dialogo' ? 8 : 0);
          if (k < N - 1) tick(); MED.sigue(); }); };
        tick(); const o = await C.startRendering();
        const n = Math.round(SEG * C.sampleRate), F = new Float32Array(n * 6); for (let c = 0; c < 6; c++) { const x = o.getChannelData(c); for (let i = 0; i < n; i++) F[i * 6 + c] = x[i]; }
        await fetch('/' + esc + '.f32', { method: 'PUT', body: F.buffer });
        const ord = (L) => [...L].sort((a, b) => a - b);
        return { escena: esc, comp_media: +(comp.reduce((a, b) => a + b, 0) / comp.length).toFixed(1), comp_max: +Math.min(...comp).toFixed(1), voces_p95: ord(voces)[voces.length * .95 | 0], voces_max: Math.max(...voces), fuentes_total: MED.tot, vivas_al_final: MED.src.size, cortes_secos: MED.secos.length, cortes: MED.secos.slice(0, 8), tipos: MED.tipos, decires, posiciones, marca, cuenta: SON.cuenta || null, sala: SON.sala, errores: MED.errores || null, lazos: Object.keys(MED.lazos).length, seg_real: (Date.now() - t0) / 1000 };
      }, [esc, SEG]);
      R.err = err; fs.writeFileSync(path.join(dir, esc + '.json'), JSON.stringify(R)); console.log(JSON.stringify(Object.assign({}, R, { posiciones: undefined })));
    } catch (e) { console.log(esc, 'FALLA', e.message.slice(0, 300), err.slice(0, 3)); }
    await p.close();
  }
  await b.close(); s.close();
})();
