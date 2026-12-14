/* =====================================================================================
   aethrion · deja un modelo (GLB/OBJ/PLY/STL, p. ej. el que devuelve TRELLIS o el exportado
   por MICRO3D STUDIO) listo para «Aethrion 1922» en el Moto G84:
     · un solo objeto, Y arriba, el frente mirando a +Z (convención de mkSoldier y del motor)
     · base en y=0 y centrado en XZ; escala a metros reales (--alto o --ancho)
     · recorte de triángulos por colapso de aristas (SimplifyModifier) hasta el presupuesto
     · la textura se hornea a COLOR POR VÉRTICE (sin imágenes: un solo material compartido,
       como recursos/cascos) con un sombreado de oclusión barato; o un color plano (--color)
     · GLB mínimo: POSITION + NORMAL + COLOR_0, material sin textura, vertexColors
     · registra el crédito en docs/CREDITOS_MODELOS.md (--autor, --licencia, --fuente)

   Uso:
     npm run aethrion -- entrada.glb --nombre casco_x --categoria helmets --alto 0.18 \
        --tris 1500 --frente -x --autor "Nombre" --licencia CC-BY-4.0 --fuente https://...
   Opciones:
     --nombre N        nombre del archivo de salida (sin extensión)       [obligatorio]
     --categoria C     carpeta en assets/models/ (props, helmets, weapons…) [props]
     --alto M | --ancho M  tamaño real en metros (por defecto se deja la escala original)
     --tris T          presupuesto de triángulos                            [1500]
     --frente E        eje hacia donde mira el frente en el original: +z -z +x -x [+z]
     --zarriba         el original viene con Z arriba (Blender sin convertir)
     --color #rrggbb   ignora la textura y pinta un color plano
     --oclusion K      fuerza del oscurecido de partes bajas/huecas 0..1     [0.35]
     --salida DIR      raíz del repo (por defecto ../.. desde tools/micro3d)
     --autor/--licencia/--fuente   datos del crédito (si falta --licencia no se registra)
     --sin-credito     no tocar CREDITOS_MODELOS.md
   ===================================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {SimplifyModifier} from 'three/examples/jsm/modifiers/SimplifyModifier.js';
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import jpeg from 'jpeg-js';
import {PNG} from 'pngjs';
import {parseImportedModel} from '../src/engine/meshExporters';

type Opts = Record<string, string | boolean>;
function args(argv: string[]): {file: string; o: Opts} {
  const o: Opts = {};
  let file = '';
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2), v = argv[i + 1];
      if (v === undefined || v.startsWith('--')) o[k] = true;
      else { o[k] = v; i++; }
    } else if (!file) file = a;
  }
  return {file, o};
}
const num = (v: unknown, d: number) => (typeof v === 'string' && Number.isFinite(Number(v)) ? Number(v) : d);
const fallo = (m: string): never => { console.error('ERROR: ' + m); process.exit(1); };

/* ---------- textura ---------- */
interface Img { w: number; h: number; d: Uint8Array | Buffer }
function decodificar(dataUrl?: string): Img | null {
  if (!dataUrl) return null;
  const m = dataUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
  if (!m) return null;
  const buf = Buffer.from(m[2], 'base64');
  try {
    if (/png/i.test(m[1])) { const p = PNG.sync.read(buf); return {w: p.width, h: p.height, d: p.data}; }
    if (/jpe?g/i.test(m[1])) { const j = jpeg.decode(buf, {useTArray: true, formatAsRGBA: true}); return {w: j.width, h: j.height, d: j.data}; }
  } catch (e) { console.warn('AVISO: no se pudo leer la textura (' + (e as Error).message + '), se usa color plano'); }
  return null;
}
/* muestreo promediado (caja de r texeles): la textura se reduce a un color por vértice, conviene suavizarla */
function muestrear(img: Img, u: number, v: number, r: number, out: number[]) {
  u = u - Math.floor(u); v = v - Math.floor(v);
  const cx = Math.round(u * (img.w - 1)), cy = Math.round((1 - v) * (img.h - 1));
  let R = 0, G = 0, B = 0, n = 0;
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    const xx = Math.min(img.w - 1, Math.max(0, x)), yy = Math.min(img.h - 1, Math.max(0, y)), i = (yy * img.w + xx) * 4;
    R += img.d[i]; G += img.d[i + 1]; B += img.d[i + 2]; n++;
  }
  out[0] = R / n / 255; out[1] = G / n / 255; out[2] = B / n / 255;
}

/* ---------- GLB mínimo con color por vértice ---------- */
function escribirGLB(geo: THREE.BufferGeometry, nombre: string): Buffer {
  const pos = geo.getAttribute('position') as THREE.BufferAttribute, nor = geo.getAttribute('normal') as THREE.BufferAttribute, col = geo.getAttribute('color') as THREE.BufferAttribute;
  const idx = geo.getIndex()!; const n = pos.count;
  const big = n > 65535; const I = big ? new Uint32Array(idx.array as ArrayLike<number>) : new Uint16Array(idx.array as ArrayLike<number>);
  const P = new Float32Array(pos.array as ArrayLike<number>), N = new Float32Array(nor.array as ArrayLike<number>);
  const C = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { C[i * 4] = Math.round(col.getX(i) * 255); C[i * 4 + 1] = Math.round(col.getY(i) * 255); C[i * 4 + 2] = Math.round(col.getZ(i) * 255); C[i * 4 + 3] = 255; }
  const partes = [P, N, C, I].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength));
  const views: object[] = []; let off = 0; const bins: Buffer[] = [];
  partes.forEach((b, k) => { const pad = (4 - (off % 4)) % 4; if (pad) { bins.push(Buffer.alloc(pad)); off += pad; } views.push({buffer: 0, byteOffset: off, byteLength: b.length, target: k === 3 ? 34963 : 34962}); bins.push(b); off += b.length; });
  geo.computeBoundingBox(); const bb = geo.boundingBox!;
  const json = {
    asset: {version: '2.0', generator: 'MICRO3D STUDIO · aethrion'},
    scene: 0, scenes: [{nodes: [0]}], nodes: [{mesh: 0, name: nombre}],
    meshes: [{name: nombre, primitives: [{attributes: {POSITION: 0, NORMAL: 1, COLOR_0: 2}, indices: 3, material: 0}]}],
    materials: [{name: nombre + '_vc', pbrMetallicRoughness: {baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 1}}],
    accessors: [
      {bufferView: 0, componentType: 5126, count: n, type: 'VEC3', min: bb.min.toArray(), max: bb.max.toArray()},
      {bufferView: 1, componentType: 5126, count: n, type: 'VEC3'},
      {bufferView: 2, componentType: 5121, normalized: true, count: n, type: 'VEC4'},
      {bufferView: 3, componentType: big ? 5125 : 5123, count: I.length, type: 'SCALAR'},
    ],
    bufferViews: views, buffers: [{byteLength: off}],
  };
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  let bin = Buffer.concat(bins); bin = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const cj = Buffer.alloc(8); cj.writeUInt32LE(js.length, 0); cj.writeUInt32LE(0x4e4f534a, 4);
  const cb = Buffer.alloc(8); cb.writeUInt32LE(bin.length, 0); cb.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([head, cj, js, cb, bin]);
}

/* colores por vértice que ya trae un GLB (COLOR_0 del primer primitivo que lo tenga); null si no hay */
function leerColoresGLB(buf: Buffer): {p: Float32Array; c: Float32Array} | null {
  if (buf.length < 20 || buf.readUInt32LE(0) !== 0x46546c67) return null;
  const jl = buf.readUInt32LE(12); const js = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8'));
  const bin = buf.subarray(20 + jl + 8);
  const prim = (js.meshes || []).flatMap((m: any) => m.primitives).find((q: any) => q.attributes && q.attributes.COLOR_0 != null);
  if (!prim) return null;
  const leer = (ai: number, comps: number) => {
    const a = js.accessors[ai], bv = js.bufferViews[a.bufferView], off = (bv.byteOffset || 0) + (a.byteOffset || 0);
    const nc = a.type === 'VEC4' ? 4 : a.type === 'VEC3' ? 3 : 2, st = bv.byteStride || 0, out = new Float32Array(a.count * comps);
    const tam = a.componentType === 5126 ? 4 : a.componentType === 5123 ? 2 : 1, paso = st || nc * tam;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < comps; k++) {
      const o = off + i * paso + k * tam;
      out[i * comps + k] = a.componentType === 5126 ? bin.readFloatLE(o) : a.componentType === 5123 ? bin.readUInt16LE(o) / 65535 : bin.readUInt8(o) / 255;
    }
    return out;
  };
  return {p: leer(prim.attributes.POSITION, 3), c: leer(prim.attributes.COLOR_0, 3)};
}

/* ---------- proceso ---------- */
async function main() {
  const {file, o} = args(process.argv.slice(2));
  if (!file || o.ayuda || o.help) { console.log(fs.readFileSync(new URL(import.meta.url)).toString().split('*/')[0]); process.exit(file ? 0 : 1); }
  const nombre = typeof o.nombre === 'string' ? o.nombre.replace(/[^a-zA-Z0-9_-]/g, '_') : fallo('falta --nombre');
  const cat = typeof o.categoria === 'string' ? o.categoria.replace(/[^a-zA-Z0-9_-]/g, '_') : 'props';
  const raiz = path.resolve(typeof o.salida === 'string' ? o.salida : path.join(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..'));
  const buf = fs.readFileSync(file);
  const em = parseImportedModel(path.basename(file), buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  if (!em.faces.length) fallo('el modelo no tiene triángulos');

  /* EditableMesh → BufferGeometry indexada */
  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(em.vertices.flat(), 3));
  const tieneUV = em.uvs.length === em.vertices.length;
  if (tieneUV) geo.setAttribute('uv', new THREE.Float32BufferAttribute(em.uvs.flat(), 2));
  geo.setIndex(em.faces.flat());
  const tri0 = em.faces.length;

  /* orientación */
  if (o.zarriba) geo.rotateX(-Math.PI / 2);
  const giro: Record<string, number> = {'+z': 0, '-z': Math.PI, '+x': -Math.PI / 2, '-x': Math.PI / 2};
  const fr = typeof o.frente === 'string' ? o.frente : '+z';
  if (!(fr in giro)) fallo('--frente debe ser +z, -z, +x o -x');
  geo.rotateY(giro[fr]);
  /* si el GLB trae color por vértice y no hay textura, se guarda para pasarlo a la malla recortada */
  let vc: {p: Float32Array; c: Float32Array} | null = null;
  if (!em.material.textureDataUrl && typeof o.color !== 'string' && /\.glb$/i.test(file)) {
    vc = leerColoresGLB(buf);
    if (vc) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(vc.p, 3));
      if (o.zarriba) g.rotateX(-Math.PI / 2); g.rotateY(giro[fr]); vc.p = (g.getAttribute('position') as THREE.BufferAttribute).array as Float32Array; }
  }

  /* recorte: SimplifyModifier fusiona por posición y colapsa aristas; conserva uv */
  const tris = Math.max(12, Math.round(num(o.tris, 1500)));
  geo.deleteAttribute('normal');
  geo = mergeVertices(geo, 1e-5);
  const triActual = () => (geo.getIndex() ? geo.getIndex()!.count : geo.getAttribute('position').count) / 3;
  if (triActual() > tris) {
    const mod = new SimplifyModifier();
    for (let paso = 0; paso < 6 && triActual() > tris * 1.03; paso++) {
      const nv = geo.getAttribute('position').count;
      const quitar = Math.floor(nv * (1 - (tris / triActual()))) + 1;
      const g2 = await mod.modify(geo, Math.min(nv - 4, Math.max(1, quitar)));
      if (!g2.getIndex()) g2.setIndex([...Array(g2.getAttribute('position').count).keys()]);
      if ((g2.getIndex()!.count / 3) >= triActual()) break;
      geo = g2;
    }
  }

  /* color heredado: vecino más cercano en una grilla hash (el recorte conserva posiciones originales) */
  let heredado: Float32Array | null = null;
  if (vc) {
    geo.computeBoundingBox(); const t = Math.max(...geo.boundingBox!.getSize(new THREE.Vector3()).toArray()) / 200 || 1e-3;
    const celda = new Map<string, number[]>(), kk = (x: number, y: number, z: number) => Math.floor(x / t) + ',' + Math.floor(y / t) + ',' + Math.floor(z / t);
    for (let i = 0; i < vc.p.length / 3; i++) { const q = kk(vc.p[i * 3], vc.p[i * 3 + 1], vc.p[i * 3 + 2]); (celda.get(q) || celda.set(q, []).get(q)!).push(i); }
    const P = geo.getAttribute('position'); heredado = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let best = -1, bd = Infinity;
      const cx = Math.floor(x / t), cy = Math.floor(y / t), cz = Math.floor(z / t);
      for (let r = 1; r <= 4 && best < 0; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c2 = -r; c2 <= r; c2++)
        for (const j of celda.get((cx + a) + ',' + (cy + b) + ',' + (cz + c2)) || []) {
          const dd = (vc.p[j * 3] - x) ** 2 + (vc.p[j * 3 + 1] - y) ** 2 + (vc.p[j * 3 + 2] - z) ** 2; if (dd < bd) { bd = dd; best = j; }
        }
      if (best >= 0) heredado.set(vc.c.subarray(best * 3, best * 3 + 3), i * 3);
    }
  }

  /* escala y apoyo */
  geo.computeBoundingBox(); let bb = geo.boundingBox!; const sz = bb.getSize(new THREE.Vector3()), ce = bb.getCenter(new THREE.Vector3());
  geo.translate(-ce.x, -bb.min.y, -ce.z);
  let k = 1; if (typeof o.alto === 'string') k = num(o.alto, sz.y) / Math.max(sz.y, 1e-6); else if (typeof o.ancho === 'string') k = num(o.ancho, sz.x) / Math.max(sz.x, sz.z, 1e-6);
  geo.scale(k, k, k);
  geo.computeVertexNormals(); geo.computeBoundingBox(); bb = geo.boundingBox!;

  /* color por vértice */
  const img = typeof o.color === 'string' ? null : decodificar(em.material.textureDataUrl);
  const base = new THREE.Color(typeof o.color === 'string' ? o.color : em.material.color || '#8a8a80');
  const pos = geo.getAttribute('position'), nor = geo.getAttribute('normal'), uv = geo.getAttribute('uv');
  const H = Math.max(bb.max.y, 1e-6), ao = Math.min(1, Math.max(0, num(o.oclusion, .35)));
  const col = new Float32Array(pos.count * 3), c = [0, 0, 0];
  const r = img ? Math.max(1, Math.round(Math.min(img.w, img.h) / 256)) : 0;
  for (let i = 0; i < pos.count; i++) {
    if (heredado) { c[0] = heredado[i * 3]; c[1] = heredado[i * 3 + 1]; c[2] = heredado[i * 3 + 2]; }
    else if (img && uv) muestrear(img, uv.getX(i), uv.getY(i), r, c); else { c[0] = base.r; c[1] = base.g; c[2] = base.b; }
    /* oclusión barata: más oscuro abajo y en caras que miran al suelo */
    const yy = pos.getY(i) / H, ny = nor.getY(i);
    const sombra = 1 - ao * (.55 * (1 - Math.min(1, yy * 1.6)) + .45 * Math.max(0, -ny));
    col[i * 3] = c[0] * sombra; col[i * 3 + 1] = c[1] * sombra; col[i * 3 + 2] = c[2] * sombra;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (uv) geo.deleteAttribute('uv');

  /* salida */
  const dir = path.join(raiz, 'assets', 'models', cat); fs.mkdirSync(dir, {recursive: true});
  const out = path.join(dir, nombre + '.glb');
  const glb = escribirGLB(geo, nombre); fs.writeFileSync(out, glb);
  const triF = geo.getIndex()!.count / 3; const s = bb.getSize(new THREE.Vector3());
  console.log(`OK ${path.relative(raiz, out)} · ${tri0} → ${triF} triángulos · ${pos.count} vértices · ${(glb.length / 1024).toFixed(1)} KB · ` +
    `tamaño ${s.x.toFixed(3)} × ${s.y.toFixed(3)} × ${s.z.toFixed(3)} m · color ${heredado ? 'heredado del GLB (COLOR_0)' : img ? 'horneado de la textura ' + img.w + '×' + img.h : 'plano'}`);

  /* crédito */
  if (!o['sin-credito']) {
    if (typeof o.licencia !== 'string') console.log('AVISO: sin --licencia no se registra el crédito; agregalo a mano en docs/CREDITOS_MODELOS.md si el modelo no es propio.');
    else {
      const cred = path.join(raiz, 'docs', 'CREDITOS_MODELOS.md');
      const linea = `\n- \`assets/models/${cat}/${nombre}.glb\` — ${typeof o.autor === 'string' ? o.autor : 'autor sin indicar'} · ${o.licencia}` +
        `${typeof o.fuente === 'string' ? ' · ' + o.fuente : ''} · convertido con MICRO3D STUDIO (aethrion): ${triF} triángulos, color por vértice.\n`;
      const prev = fs.existsSync(cred) ? fs.readFileSync(cred, 'utf8') : '# Créditos de modelos\n';
      if (prev.indexOf(`assets/models/${cat}/${nombre}.glb`) < 0) {
        const tit = '\n## Convertidos con MICRO3D STUDIO\n';
        fs.writeFileSync(cred, prev.indexOf(tit) >= 0 ? prev.replace(tit, tit + linea.trimEnd() + '\n') : prev.trimEnd() + '\n' + tit + linea);
        console.log('Crédito registrado en docs/CREDITOS_MODELOS.md');
      }
    }
  }
}
main().catch((e) => fallo(e instanceof Error ? e.message : String(e)));
