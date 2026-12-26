/* SKINS · texturas de uniforme pintadas aparte (modelos/skin_*.jpg), con el mismo desplegado que la textura del cuerpo. Mientras no llegan, o si no se pueden bajar,
   el cuerpo sigue con la suya teñida. El material es siempre el mismo: solo cambia de textura, así vale para los que ya están en escena. */
'use strict';
ORI_T.skins_arg = { f: 'skins_arg', skins: { 301: 'skin_arg_1', 302: 'skin_arg_2', 303: 'skin_arg_of', 310: 'skin_arg_cabo' } };
ORI_T.skins_mar = { f: 'skins_mar', skins: { 304: 'skin_mar_1', 305: 'skin_mar_2', 306: 'skin_mar_of' } };
ORI_T.skins_uru = { f: 'skins_uru', skins: { 307: 'skin_uru_1', 308: 'skin_uru_2', 309: 'skin_uru_med' } };
function ponSkin(q) { const t = TEX[q._sk.n]; q.map = t || q._sk.m; q._sk.u.value = t ? 1 : 0; }
function cambiaSkins() { for (const id in PIEL) if (PIEL[id]._sk && PIEL[id]._sk.n) ponSkin(PIEL[id]); }
async function bajaSkins(D) {
  if (location.protocol === 'file:') throw Error('skins: abierto como archivo suelto, el navegador no deja usarlas en WebGL');   /* si no, quedan negras: sigue la textura propia */
  let mem = 0; await Promise.all(Object.keys(D.skins).map((k) => TEX[k] ? 0 : new Promise((ok, no) => { const i = new Image(); i.onload = () => { /* siempre al tamaño en que vienen: la cara es lo primero que se nota */ const m = i; const t = new T.Texture(m); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; TEX[k] = t; mem += m.width * m.height * 5.34; ok(); }; i.onerror = () => no(Error(D.skins[k])); i.src = 'modelos/' + D.skins[k] + '.jpg'; })));
  if (mem) ORI.mem[D.f] = mem; ORI.f[D.f] = ORI.f[D.f] || {}; cambiaSkins();
}
function sueltaSkins(D) { const L = Object.keys(D.skins).map((k) => { const t = TEX[k]; delete TEX[k]; return t; }); cambiaSkins(); for (const t of L) t && t.dispose(); }
