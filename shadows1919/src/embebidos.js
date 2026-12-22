/* Va justo después de GLTFLoader: los kits piden sus GLB apenas se cargan, y se los servimos desde S19_DATOS {ruta: base64} sin red. */
window.createImageBitmap = undefined;                       // GLTFLoader usa entonces <img>, que no necesita fetch
THREE.GLTFLoader.prototype.load = function (u, ok, _p, mal) {
  const b = window.S19_DATOS[u], falla = e => { if (mal) mal(e); };
  if (!b) return setTimeout(() => falla(new Error('no incluido: ' + u)), 0);
  const s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  try { this.parse(a.buffer, '', ok, falla); } catch (e) { falla(e); }
};
