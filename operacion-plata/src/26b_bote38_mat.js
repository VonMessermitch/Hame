/* BOTE DE REMOS DE SERVICIO (1939) · materiales. Modelo y láminas: tools/bote_remos.py (assets/bote38/). t350 color, t351 relieve, t352: brillo en rojo, aspereza en verde, metal en azul.
   En el mundo va con brillo y relieve; en primera persona, si alguna vez se usa con modeloFP, con el material de las armas. */
'use strict';
{ const m0 = mat; mat = function (k, tono) {
  if (k !== 't350' || !TEX[351]) return m0(k, tono); const id = 't350' + (tono || ''); if (MAT[id]) return MAT[id];
  const o = { vertexColors: true, map: TEX[350], normalMap: TEX[351], normalScale: new T.Vector2(.9, .9), specularMap: TEX[352], specular: 0x7c7c74, shininess: 24 }; if (tono) o.color = tono; TEX[350].anisotropy = 8; return MAT[id] = new T.MeshPhongMaterial(o);
}; }
