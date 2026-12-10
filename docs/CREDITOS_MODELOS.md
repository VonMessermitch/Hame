# Créditos de modelos 3D de terceros

Todo modelo externo que entre al repo se registra acá (autor, licencia, fuente, qué se le hizo). Las licencias CC-BY exigen
mostrar el crédito: el juego debe incluirlos en su pantalla de créditos.

| Activo en el repo | Modelo original | Autor | Licencia | Fuente | Modificaciones |
|---|---|---|---|---|---|
| `assets/models/weapons/eisenmark_c10_22.glb` (pistola reglamentaria **C10/22** de Eisenmark) | «C96 pistol» | **luka.macurov** (https://sketchfab.com/luka.macurov) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/c96-pistol-8cff1263f74a42cabde6cd4f77470f90 | Escalado a metros reales, ejes del juego, re-jerarquizado como esqueleto de arma (cuerpo, cañón, cerrojo, martillo, gatillo, seguro...), boca del cañón ensanchada (calibre 9,6), grabados nuevos en las texturas («9» en las cachas y dragón de hierro de Eisenmark en el armazón), albedo aclarado, rugosidad remapeada y texturas recomprimidas (JPEG). Script: `tools/armas/convertir_c10_22.py`. |
| `assets/models/weapons/veyrn_sturm_v22k.glb` (subfusil **Sturm V22K «Varnholt»** de Veyrn) | «Low-Poly Danuvia 43M» | **TastyTony** (https://sketchfab.com/TastyTony) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/low-poly-danuvia-43m-4e8cf61ec46b42d89911340cab8a0dc4 | Escala a 953 mm, ejes del juego, esqueleto en español (cuerpo, cerrojo, cargador, culata plegable, seguro), texturas procedurales PBR nuevas, atributo de desgaste de cantos. Script: `tools/armas/convertir_sturm_v22k.py`. |
| `assets/models/weapons/veyrn_v98.glb` (fusil **Veyrn V98**) | «Low-Poly Lebel M1886» | **TastyTony** (https://sketchfab.com/TastyTony) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/low-poly-lebel-m1886-0515c4d0454c430ab7f9a93f1671428c | Escala a 1307 mm, ejes del juego, esqueleto (cuerpo, cerrojo, percutor, elevador), texturas procedurales, anclas de boca/miras/expulsión. Bayoneta y cartuchos son procedurales. Script: `tools/armas/convertir_v98.py`. |
| `assets/models/weapons/veyrn_vmg19.glb` (fusil ametrallador **V-MG 19 «Karsk»**) | «Low-Poly BAR 1918» | **TastyTony** (https://sketchfab.com/TastyTony) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/low-poly-bar-1918-e63c69174f15414ba14aeed9f3219191 | Escala a 1214 mm, ejes del juego, cargador alargado un 30 % y curvado para 26 cartuchos, esqueleto (cerrojo, manija de carga, selector, cargador), texturas procedurales. Bípode procedural. Script: `tools/armas/convertir_vmg19.py`. |

Texto de crédito sugerido para la pantalla de créditos del juego:

> Pistola C10/22: basada en «C96 pistol» de luka.macurov (Sketchfab), licencia CC BY 4.0, modificada.

El archivo fuente sin modificar queda en `assets/models/weapons/fuente/eisenmark_c10_22_pistola_fuente.glb`.

> Subfusil Sturm V22K: basado en «Low-Poly Danuvia 43M» de TastyTony (Sketchfab), CC BY 4.0, modificado.
> Fusil Veyrn V98: basado en «Low-Poly Lebel M1886» de TastyTony (Sketchfab), CC BY 4.0, modificado.
> Fusil ametrallador V-MG 19: basado en «Low-Poly BAR 1918» de TastyTony (Sketchfab), CC BY 4.0, modificado.

Fuentes sin modificar en `assets/models/weapons/fuente/`: `veyrn_sturm_v22k_subfusil_fuente.glb`, `veyrn_v98_fusil_fuente.glb`, `veyrn_ametralladora_fuente.glb`.
