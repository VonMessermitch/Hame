/* ESTUDIO · motor de las escenas del corto. Todo sale del tiempo: pinta(t) da siempre el mismo cuadro para el mismo t.
   Soldado: malla de un autor de Sketchfab (sin huesos) a la que se le calcula aquí un esqueleto de 21 huesos; se mueve con las capturas libres del juego (100STYLE CC BY 4.0 y Quaternius CC0).
   Oso: un solo modelo con sus 81 animaciones para todas las edades; cambia la escala y la proporción de la cabeza, no el pelaje ni la cara. */
'use strict';
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), Q_ = () => new T.Quaternion(), PI = Math.PI, G = PI / 180;
/* los colores escritos en hexadecimal son sRGB; la luz se calcula en lineal */
{ const h = T.Color.prototype.setHex; T.Color.prototype.setHex = function (v) { h.call(this, v); return this.convertSRGBToLinear(); }; }
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, sua = (v, a = 0, b = 1) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const azar = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const ru = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sua(x - i), v = sua(y - j); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fbm = (x, y, n = 4) => { let a = 0, k = .5, s = 0; for (let i = 0; i < n; i++) { a += ru(x, y) * k; s += k; k *= .5; x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; } return a / s; };
const REN = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); REN.outputEncoding = T.sRGBEncoding; REN.toneMapping = T.ACESFilmicToneMapping; REN.shadowMap.enabled = true; REN.shadowMap.type = T.PCFSoftShadowMap;
const PM = new T.PMREMGenerator(REN), LG = new T.GLTFLoader(), LT = new T.TextureLoader(), MO = '/WOJTEK_SHORT/editing/modelos/', JU = '/operacion-plata/';
const _c = {}, guarda = (k, f) => _c[k] || (_c[k] = f());
const glb = (u) => guarda(u, () => new Promise((ok, no) => LG.load(u, ok, undefined, () => no(Error('falta ' + u))))), tex = (u, rep, lin) => guarda(u + rep + lin, () => new Promise((ok, no) => LT.load(u, (t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (!lin) t.encoding = T.sRGBEncoding; if (rep) t.repeat.set(rep, rep); ok(t); }, undefined, () => no(Error('falta ' + u)))));
const ph = (n) => glb(MO + 'ph/' + n + '/' + n + '.gltf');
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
/* cielo de Poly Haven (CC0): fondo y luz de ambiente */
/* lector de .hdr (RGBE con compresión por líneas) a media precisión */
async function leeHdr(u) {
  const b = new Uint8Array(await (await fetch(u)).arrayBuffer()); let i = 0, l = '', W = 0, H = 0; while (i < b.length) { const c = b[i++]; if (c === 10) { const m = l.match(/^-Y (\d+) \+X (\d+)/); if (m) { H = +m[1]; W = +m[2]; break; } l = ''; } else l += String.fromCharCode(c); }
  const o = new Uint16Array(W * H * 4), f = new Uint8Array(W * 4), me = T.DataUtils.toHalfFloat; for (let y = 0; y < H; y++) { i += 4; for (let c = 0; c < 4; c++) { let x = 0; while (x < W) { let n = b[i++]; if (n > 128) { n -= 128; const v = b[i++]; while (n--) f[c * W + x++] = v; } else while (n--) f[c * W + x++] = b[i++]; } } const q = (H - 1 - y) * W * 4; for (let x = 0; x < W; x++) { const e = Math.pow(2, f[3 * W + x] - 136); for (let c = 0; c < 3; c++) o[q + x * 4 + c] = me(Math.min(f[c * W + x] * e, 900)); o[q + x * 4 + 3] = 15360; } }
  const t = new T.DataTexture(o, W, H, T.RGBAFormat, T.HalfFloatType); t.mapping = T.EquirectangularReflectionMapping; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true; return t;
}
const cielo = (n) => guarda('cielo' + n, async () => { const t = await leeHdr(MO + 'cielo/' + n + '.hdr'); return { t, env: PM.fromEquirectangular(t).texture }; });

