# Créditos de modelos 3D de terceros

Todo modelo externo que entre al repo se registra acá (autor, licencia, fuente, qué se le hizo). Las licencias CC-BY exigen
mostrar el crédito: el juego debe incluirlos en su pantalla de créditos.

| Activo en el repo | Modelo original | Autor | Licencia | Fuente | Modificaciones |
|---|---|---|---|---|---|
| `assets/models/weapons/eisenmark_c10_22.glb` (pistola reglamentaria **C10/22** de Eisenmark) | «C96 pistol» | **luka.macurov** (https://sketchfab.com/luka.macurov) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/c96-pistol-8cff1263f74a42cabde6cd4f77470f90 | Escalado a metros reales, ejes del juego, re-jerarquizado como esqueleto de arma (cuerpo, cañón, cerrojo, martillo, gatillo, seguro...), boca del cañón ensanchada (calibre 9,6), grabados nuevos en las texturas («9» en las cachas y dragón de hierro de Eisenmark en el armazón), albedo aclarado, rugosidad remapeada y texturas recomprimidas (JPEG). Script: `tools/armas/convertir_c10_22.py`. |

Texto de crédito sugerido para la pantalla de créditos del juego:

> Pistola C10/22: basada en «C96 pistol» de luka.macurov (Sketchfab), licencia CC BY 4.0, modificada.

El archivo fuente sin modificar queda en `assets/models/weapons/fuente/eisenmark_c10_22_pistola_fuente.glb`.
