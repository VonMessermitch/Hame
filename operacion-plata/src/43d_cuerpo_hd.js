/* CUERPO FINO · los soldados argentinos de cerca: malla esculpida de unos 19 mil triángulos con dedos sueltos, relieve y brillo por píxel (tools/forja_soldado.py).
   Usa el mismo cambio por distancia de 23_cercania.js: comparte esqueleto, animaciones, equipo y sombra con el cuerpo liviano. El color sigue siendo la lámina del
   soldado, y el material nace del que lleva puesto, así conserva barro, polvo y tono. HDC.on = 0 lo apaga. */
'use strict';
const HDC = { on: 1, L: { s_Soldier14p: { f: 'arg_infante_1', sk: 301 }, s_Soldier16p: { f: 'arg_infante_2', sk: 302 } } };
LOD.hd = 0;
async function bajaHd() {
  if (LOD.hd || !HDC.on || location.protocol === 'file:') return; LOD.hd = -1;
  try {
    for (const k in HDC.L) {
      const r = await fetch('modelos/' + HDC.L[k].f + '.glb'); if (!r.ok) throw Error('cuerpo fino ' + r.status); const b = await r.arrayBuffer(), h = new DataView(b).getUint32(12, true), G = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, h))), o0 = 28 + h, m = G.meshes[0].primitives, A = m[0].attributes;
      const lee = (i, C) => { const a = G.accessors[i], v = G.bufferViews[a.bufferView]; return new C(b.slice(o0 + v.byteOffset, o0 + v.byteOffset + v.byteLength)); }, img = (n) => { const i = G.images.find((q) => q.name === n), v = G.bufferViews[i.bufferView]; return new Promise((ok, no) => { const im = new Image(), u = URL.createObjectURL(new Blob([new Uint8Array(b, o0 + v.byteOffset, v.byteLength)], { type: i.mimeType })); im.onload = () => { URL.revokeObjectURL(u); const t = new T.Texture(im); t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; ok(t); }; im.onerror = () => no(Error(n)); im.src = u; }); };
      const g = new T.BufferGeometry(), U = lee(A.TEXCOORD_0, Float32Array); for (let i = 1; i < U.length; i += 2) U[i] = 1 - U[i];
      const z = lee(A._ZONA, Uint8Array), n = z.length / 4, c = new Uint8Array(n * 3); for (let i = 0; i < n * 3; i++) c[i] = z[(i / 3 | 0) * 4 + i % 3];
      g.setAttribute('position', new T.BufferAttribute(lee(A.POSITION, Float32Array), 3)); g.setAttribute('normal', new T.BufferAttribute(lee(A.NORMAL, Float32Array), 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setAttribute('color', new T.BufferAttribute(c, 3, true)); g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(lee(A.JOINTS_0, Uint8Array)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(lee(A.WEIGHTS_0, Uint8Array), 4, true));
      const I = m.map((q) => lee(q.indices, G.accessors[q.indices].componentType === 5123 ? Uint16Array : Uint32Array)), J = new I[0].constructor(I[0].length + I[1].length); J.set(I[0]); J.set(I[1], I[0].length); g.setIndex(new T.BufferAttribute(J, 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.9);
      const [re, br] = await Promise.all([img('relieve'), img('brillo')]); LOD.cu[k] = { geo: g, hd: 1, re, br, sk: HDC.L[k].sk, vale: (s) => s.malla.material.map === TEX[HDC.L[k].sk], mat: (s) => matHd(s.liv[1], re, br) };
    }
    LOD.hd = 1;
  } catch (e) { LOD.hd = 0; console.warn(e.message); }   /* sin el archivo sigue el cuerpo de siempre */
}
function sueltaHd() { for (const e of ENT) if (e.g && e.g.liv && LOD.cu[e.g.nom] && LOD.cu[e.g.nom].hd) cuerpoCerca(e.g, 0); for (const k in LOD.cu) { const c = LOD.cu[k]; if (!c.hd) continue; c.geo.dispose(); c.re.dispose(); c.br.dispose(); delete LOD.cu[k]; } LOD.hd = 0; }
/* el mismo material del soldado, con la luz calculada en cada punto */
function matHd(L, re, br) {
  if (L.hd && L.hd.map === L.map) return L.hd; if (L.hd) L.hd.dispose(); const q = L.hd = new T.MeshPhongMaterial({ map: L.map, skinning: true, normalMap: re, specularMap: br, normalScale: new T.Vector2(1, 1), specular: 0x9a9a94, shininess: 20, side: L.side, color: L.color }); q.defines = Object.assign(q.defines || {}, L.defines); q.userData = L.userData; q._sk = L._sk; const f = L.onBeforeCompile;
  q.onBeforeCompile = function (s) {
    f.call(L, s, REN); const F = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('cuerpo fino: falta ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); };
    F('#include <specularmap_fragment>', 'vec2 uHd=vec2(vUv.x,1.-vUv.y);float specularStrength=vBo.x>.5?.93:texture2D(specularMap,uHd).g;specularStrength=clamp((1.-specularStrength)/.78,0.,1.);');
    F('#include <normal_fragment_maps>', 'if(vBo.x<.5){vec3 mHd=texture2D(normalMap,uHd).xyz*2.-1.;mHd.xy*=normalScale;normal=perturbNormal2Arb(-vViewPosition,normal,mHd,faceDirection);}');
    F('#include <lights_phong_fragment>', '#include <lights_phong_fragment>\nmaterial.specularShininess=mix(6.,75.,specularStrength*specularStrength);');
  }; q.customProgramCacheKey = () => L.customProgramCacheKey() + '_hd'; return q;
}
{ const b0 = bajaSkins; bajaSkins = async function (D) { await b0(D); if (D.f === 'skins_arg') bajaHd(); }; const s0 = sueltaSkins; sueltaSkins = function (D) { if (D.f === 'skins_arg') sueltaHd(); return s0(D); }; }
