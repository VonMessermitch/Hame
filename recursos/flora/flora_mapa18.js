/* =========================================================================
   recursos/flora/flora_mapa18.js — FLORA DE AETHRION en el mapa 18 (Varn · bosque de Dravik) y en el catálogo de piezas

   treeGeo18(kind, D) del motor (src/v38_env.js) daba un abeto de conos lisos (0) y un «pino» de tronco y octaedro (1).
   Se reemplaza por las especies de la biblioteca con el mismo tamaño y punto de apoyo:
     kind 0 → abeto_nevado (abeto de Ogmar con nieve por piso, facetado y con variación de color)
     kind 1 → pino_silvestre (pino rojo de Dravik: tronco que se vuelve anaranjado arriba, copa en mesa con escarcha)
   La interfaz no cambia (devuelve BufferGeometry con color por vértice, sin uv): trees18, piezas_v50 (abeto_nevado,
   abedul, bosquecillo) y cualquier otro que llame a treeGeo18 heredan el modelo nuevo. FLORA_OFF = true lo desactiva.
   ========================================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  function hook() {
    if (!window.FLORA || !window.FLORA.geo || typeof window.treeGeo18 !== 'function' || window.treeGeo18._flora) return !!(window.treeGeo18 && window.treeGeo18._flora);
    var orig = window.treeGeo18;
    var nu = function (kind, D) {
      if (window.FLORA_OFF) return orig(kind, D);
      try {
        var g = FLORA.geo(kind === 1 ? 'pino_silvestre' : 'abeto_nevado', 0, D === undefined ? 1 : D);
        if (g) return g.clone();
      } catch (e) { }
      return orig(kind, D);
    };
    nu._flora = 1; nu._orig = orig;
    window.treeGeo18 = nu;
    try { treeGeo18 = nu; } catch (e2) { }
    return true;
  }
  if (!hook()) {
    var n = 0, iv = setInterval(function () { if (hook() || ++n > 80) clearInterval(iv); }, 100);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  }
})();
