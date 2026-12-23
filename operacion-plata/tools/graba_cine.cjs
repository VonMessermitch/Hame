/* GRABADOR DE CINEMÁTICAS · saca un mp4 del propio juego, cuadro por cuadro (no depende de la velocidad de la máquina).
   node tools/graba_cine.cjs --cap 3 --hasta 75 --sal /ruta/blanco.mp4 [--fase 0] [--desde 0] [--fps 24] [--ancho 960] [--alto 540] [--partes 4] [--guion lista.js] [--musica 0.2]
   --guion: archivo que devuelve la lista de CINE.secuencia, para armar un avance. Reparte el tramo en «partes» navegadores a la vez.
   Sonido: voces y efectos sueltos en su segundo exacto. Los bucles de ambiente (motor, viento, lluvia) no se graban. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const N = (k, d) => A[k] === undefined ? d : +A[k], cap = N('cap', 0), fase = N('fase', 0), desde = N('desde', 0), hasta = N('hasta', 60), fps = N('fps', 24), W = N('ancho', 960), H = N('alto', 540), partes = Math.min(4, N('partes', 4));
const R0 = path.join(__dirname, '..'), html = path.join(R0, 'index.html'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cine-')), sal = path.resolve(A.sal || 'cine.mp4');
const ff = (a) => { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...a], { encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status) throw Error('ffmpeg: ' + r.stderr.slice(-1500)); };
/* sonidos: salen del mismo index.html que se graba */
const crudo = {}; for (const m of fs.readFileSync(html, 'utf8').matchAll(/<script[^>]*data-snd="([^"]+)"[^>]*>([^<]*)</g)) crudo[m[1]] = m[2].trim();
const arch = {}, mp3 = (n) => arch[n] || (crudo[n] ? (fs.writeFileSync(path.join(dir, n + '.snd'), Buffer.from(crudo[n], 'base64')), arch[n] = path.join(dir, n + '.snd')) : null);
const dur = {}; for (const n in crudo) if (n.startsWith('v_')) dur[n.slice(2)] = +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3(n)], { encoding: 'utf8' }).stdout || 0;
async function parte(k, a, b) {
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await br.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', (e) => console.log('ERROR', e.message));
  /* azar con semilla, puesto antes de que el juego lo lea: todos los tramos sortean lo mismo */ await p.addInitScript(() => { window.AZ_ = 7; Math.random = () => (AZ_ = (AZ_ * 16807) % 2147483647) / 2147483647; });
  await p.goto('file://' + html + '?d'); await p.waitForFunction('typeof JUEGO!=="undefined"&&JUEGO.listo', null, { timeout: 60000 });
  await p.evaluate(({ cap, fase, dur, guion }) => {
    JUEGO.manual = 1; window.requestAnimationFrame = () => 0; AZ_ = 7; RELOJ = 0; CUADRO = 0; const EV = window.EV_ = [], en = (n, v, o) => EV.push(Object.assign({ t: window.TG_ || 0, n, v }, o));
    SON.voz = (id, fn) => { if (dur[id]) en('v_' + id, 1.1, { voz: 1, sordo: SON.sordo ? 1 : 0 }); fn(dur[id] || 0); }; SON.callar = () => EV.push({ t: window.TG_ || 0, corta: 1 });
    SON.en = (n, x, y, z, v) => { const d = hyp(x - CAM.position.x, y - CAM.position.y, z - CAM.position.z), g = (v || 1) / (1 + d / 16); if (g > .012) en(n, g * .8); }; SON.ui = (n, v) => en(n, (v === undefined ? .6 : v) * .8);
    const c = document.createElement('style'); c.textContent = '#hud,#salta,#gira{display:none!important}'; document.head.append(c); iniciar(cap, fase); if (guion) { GUI.lat = []; GUI.g = { esp: 0, g: (function* () { cineOn(); yield* CINE.secuencia((0, eval)('(' + guion + ')')); })() }; NEG.style.opacity = 0; }
    window.cuadro_ = (g, ver) => { paso(g); window.TG_ = (window.TG_ || 0) + g; for (const q of document.getAnimations()) { q.pause(); q.t_ = (q.t_ || 0) + g * 1000; const f = q.effect.getComputedTiming().endTime; if (q.t_ >= f) q.finish(); else q.currentTime = q.t_; } if (ver) { LUZ.ya = 1; pasoLuz(1); REN.render(ESC, CAM); } CINE.copia(); };
  }, { cap, fase, dur, guion: A.guion ? fs.readFileSync(A.guion, 'utf8') : '' });
  const g = 1 / fps; await p.evaluate(([n, g]) => { for (let i = 0; i < n; i++) cuadro_(g, 0); }, [a, g]); const az0 = await p.evaluate(() => AZ_);
  for (let i = a; i < b; i++) { await p.evaluate((g) => cuadro_(g, 1), g); await p.screenshot({ path: path.join(dir, 'c' + String(i - n0).padStart(6, '0') + '.jpg'), type: 'jpeg', quality: 93 }); }
  const EV = await p.evaluate(() => EV_); const az1 = await p.evaluate(() => AZ_); await br.close(); return { EV, az0, az1 };
}
const n0 = Math.round(desde * fps), n1 = Math.round(hasta * fps);
(async () => {
  const L = []; for (let k = 0; k < partes; k++) L.push(parte(k, n0 + Math.round((n1 - n0) * k / partes), n0 + Math.round((n1 - n0) * (k + 1) / partes))); const Q = await Promise.all(L), EV = Q[Q.length - 1].EV; for (let k = 1; k < Q.length; k++) if (Q[k].az0 !== Q[k - 1].az1) console.log('AVISO: el tramo ' + (k + 1) + ' sorteó distinto (puede cambiar humo o polvo en el corte); con --partes 1 no pasa'); const dura = (n1 - n0) / fps;
  const cortes = EV.filter((e) => e.corta).map((e) => e.t), S = EV.filter((e) => e.n && mp3(e.n) && e.t >= desde && e.t < hasta).slice(0, 400), ent = [], fil = [];
  S.forEach((e, i) => { ent.push('-i', mp3(e.n)); const c = cortes.find((t) => t > e.t), f = [`volume=${e.v.toFixed(3)}`]; if (e.voz && c) f.push(`atrim=0:${(c - e.t).toFixed(3)}`); if (e.sordo) f.push('lowpass=f=900'); f.push('aresample=44100', 'aformat=channel_layouts=stereo', `adelay=${Math.round((e.t - desde) * 1000)}:all=1`); fil.push(`[${i}:a]${f.join(',')}[a${i}]`); });
  let n = S.length; if (N('musica', 0) && mp3('musica')) { ent.push('-i', mp3('musica')); fil.push(`[${n}:a]volume=${N('musica', 0)},aresample=44100,aformat=channel_layouts=stereo[a${n}]`); n++; }
  const wav = path.join(dir, 'son.wav'); if (n) ff([...ent, '-filter_complex', fil.join(';') + ';' + Array.from({ length: n }, (_, i) => `[a${i}]`).join('') + `amix=inputs=${n}:normalize=0:dropout_transition=0,alimiter=limit=.9,apad[o]`, '-map', '[o]', '-t', String(dura), wav]);
  ff(['-framerate', String(fps), '-i', path.join(dir, 'c%06d.jpg'), ...(n ? ['-i', wav] : []), '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', ...(n ? ['-c:a', 'aac', '-b:a', '160k'] : []), '-t', String(dura), '-movflags', '+faststart', sal]);
  fs.rmSync(dir, { recursive: true, force: true }); console.log(sal, dura.toFixed(1) + ' s', n1 - n0 + ' cuadros', S.length + ' sonidos', (fs.statSync(sal).size / 1e6).toFixed(1) + ' MB');
})().catch((e) => { console.error(e); process.exit(1); });
