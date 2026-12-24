/* TEXTURAS A MANO · reemplazan el dibujo de los lienzos por las pintadas aparte (modelos/tex_*.jpg, tools/texturas_mano.py), a tamaño completo.
   Se cambian sobre la misma textura, así vale para todo lo que ya está en escena. Si no se pueden bajar, sigue el lienzo de siempre.
   k: brillo. El juego multiplica la textura por el color de cada pieza; las que vienen más oscuras que el lienzo se compensan en el material, sin tocar la imagen. */
'use strict';
const MANO = { fachada: 1.14, adoquin: 1.12, chapa: 1.75, rota: 1.75 }, MANO_F = { chapa: 'chapa_sana', rota: 'chapa' };   /* rota: con agujeros, para blindados y lanchas; chapa: sana, para barcos por dentro, techos y galpones */
function aclara(m) { if (!m._mano && m.map && m.map.mano) { m._mano = 1; m.color.multiplyScalar(m.map.mano); } return m; }
{ const l0 = lienzos; lienzos = function () { l0(); { const a = LIENZO.chapa.image; lienzo('rota', a.width, a.height, (x) => x.drawImage(a, 0, 0)); } if (location.protocol === 'file:') return; /* como archivo suelto, WebGL no las deja usar */
  for (const n in MANO) { const i = new Image(), t = LIENZO[n]; i.onload = () => { t.image = i; t.anisotropy = 8; t.needsUpdate = true; t.mano = MANO[n]; for (const id in MAT) aclara(MAT[id]); }; i.src = 'modelos/tex_' + (MANO_F[n] || n) + '.jpg'; } };
  const m0 = mat; mat = function (k, tono) { return aclara(m0(k, tono)); }; }
