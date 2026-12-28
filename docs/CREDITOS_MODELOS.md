# Créditos de modelos 3D de terceros

Todo modelo externo que entre al repo se registra acá (autor, licencia, fuente, qué se le hizo). Las licencias CC-BY exigen
mostrar el crédito: el juego debe incluirlos en su pantalla de créditos.

| Activo en el repo | Modelo original | Autor | Licencia | Fuente | Modificaciones |
|---|---|---|---|---|---|
| `assets/models/weapons/eisenmark_c10_22.glb` (pistola reglamentaria **C10/22** de Eisenmark) | «C96 pistol» | **luka.macurov** (https://sketchfab.com/luka.macurov) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/c96-pistol-8cff1263f74a42cabde6cd4f77470f90 | Escalado a metros reales, ejes del juego, re-jerarquizado como esqueleto de arma (cuerpo, cañón, cerrojo, martillo, gatillo, seguro...), boca del cañón ensanchada (calibre 9,6), grabados nuevos en las texturas («9» en las cachas y dragón de hierro de Eisenmark en el armazón), albedo aclarado, rugosidad remapeada y texturas recomprimidas (JPEG). Script: `tools/armas/convertir_c10_22.py`. |
| `assets/models/weapons/veyrn_sturm_v22k.glb` (subfusil **Sturm V22K «Varnholt»** de Veyrn) | «Low-Poly Danuvia 43M» | **TastyTony** (https://sketchfab.com/TastyTony) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/low-poly-danuvia-43m-4e8cf61ec46b42d89911340cab8a0dc4 | Escala a 953 mm, ejes del juego, esqueleto en español (cuerpo, cerrojo, cargador, culata plegable, seguro), texturas procedurales PBR nuevas, atributo de desgaste de cantos. Script: `tools/armas/convertir_sturm_v22k.py`. |
| `assets/models/weapons/veyrn_v98.glb` (fusil **Veyrn V98**) | «Low-Poly Lebel M1886» | **TastyTony** (https://sketchfab.com/TastyTony) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/low-poly-lebel-m1886-0515c4d0454c430ab7f9a93f1671428c | Escala a 1307 mm, ejes del juego, esqueleto (cuerpo, cerrojo, percutor, elevador), texturas procedurales, anclas de boca/miras/expulsión. Bayoneta y cartuchos son procedurales. Script: `tools/armas/convertir_v98.py`. |
| `assets/models/weapons/veyrn_vmg19.glb` (fusil ametrallador **V-MG 19 «Karsk»**) | «Low-Poly BAR 1918» | **TastyTony** (https://sketchfab.com/TastyTony) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/low-poly-bar-1918-e63c69174f15414ba14aeed9f3219191 | Escala a 1214 mm, ejes del juego, cargador alargado un 30 % y curvado para 26 cartuchos, esqueleto (cerrojo, manija de carga, selector, cargador), texturas procedurales. Bípode procedural. Script: `tools/armas/convertir_vmg19.py`. |
| `assets/models/weapons/sable_caballeria.glb` (sable de caballería y su vaina: primera persona, jugador, NPC con sable y tropas de UNIFORMES) | «Cavalry Saber - WW1 Sabre Sword» | **Janovich** (https://sketchfab.com/janovich3D) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/cavalry-saber-ww1-sabre-sword-94ba67d2f393457e8ee9d2d1fb2d7178 | Ejes del juego (puño en el origen, hoja +Y), punta a 0,93 m, separado en tres nodos alineados: sable, vaina y correas (desde 2026-12-20 se usan también los tiros de cuero «Straps» y las presillas «Clips» del modelo original, como nodo propio que cuelga la vaina del cinturón del oficial; teñidos con el cuero del oficial en el juego, geometría sin cambios), texturas reducidas (512/256 px) y materiales Phong en el juego. También `assets/models/weapons/3p/sable_caballeria_3p.glb` (versión liviana para tercera persona, mismos tres nodos). Script: `tools/armas/convertir_sable_caballeria.py` (paso `3p` para separar las correas en el liviano). |
| `assets/models/weapons/brazos_fp.glb` + `brazos_fp_mascara.png` (brazos y manos de primera persona, todos los rigs de VM32; skins por facción) | «First Person arms» | **DJMaesen** (https://sketchfab.com/bumstrum) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) (autor y licencia vienen en `asset.extras` del GLB subido) | https://sketchfab.com/3d-models/first-person-arms-e3c42c05b22944e5839deb8e003f0987 | Partido en brazo derecho e izquierdo (3620 triángulos y 19 huesos cada uno), metros y ejes del juego (adelante −Z), sin tangentes ni segunda UV, textura de color en gris neutro para teñirla por facción (manga/guante; la piel queda) más máscara de zonas, normal a 512 px JPEG, sin oclusión ni metal/rugosidad. Script: `tools/armas/convertir_brazos_fp.py`. Código: `src/armas/brazos_fp_glb.js`. |
| `assets/models/artillery/flak88_rig.glb` (cañón antiaéreo **Flak 18/36 de 88 mm**: Taikin, fiordo de Kaltfjord y muralla de Zarmentis) | «Flak 18-36 88mm Anti-Aircraft cannon» | **bear17** (https://sketchfab.com/bear17) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) | https://sketchfab.com/3d-models/flak-18-36-88mm-anti-aircraft-cannon-95b1335520714a78b83f67a1c04a75da | Escala ×1,75 a medidas reales, ejes del juego (cañón +Z), partido en esqueleto base / giro (`f88_yaw`) / cuna (`f88_pitch`) / tubo (`f88_barrel`) con pivotes en el eje del pedestal y en los muñones, reducido de 46 k a 14,7 k triángulos, materiales especular-brillo pasados a metal/rugosidad y texturas a JPEG de 512 px (8,9 MB → 1,2 MB). Script: `tools/artilleria/convertir_flak88.mjs`. Código: `recursos/artilleria/flak88_glb.js`. |
| `assets/models/formosa/vickers_303.glb` y `operacion-plata/assets/ametralladora/` (ametralladora **Vickers .303** paraguaya de Operación Formosa) | «Vicker's Machine gun (ww1)» | **Janovich** (https://sketchfab.com/janovich3D) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) (autor y licencia vienen en `asset.extras` del GLB subido) | https://sketchfab.com/3d-models/vickers-machine-gun-ww1-fd9943363a5b47128e8a99777d7e70b7 | Escala real, piezas unidas, simplificada de 28.916 a 7.000 triángulos, textura a 512 px con otro tono; trípode, cinta y cajones agregados por código. Original en `assets/models/weapons/fuente/vickers_ww1_fuente.glb` |
| `assets/models/formosa/canon_campana.glb`, `canon_pesado.glb` y `operacion-plata/assets/campana/` (**cañones** de las dos campañas) | «WW1 Artillery» | **Lukas Bobor** (https://sketchfab.com/LukasBobor) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) (autor y licencia vienen en `asset.extras` del GLB subido) | https://sketchfab.com/3d-models/ww1-artillery-4ee955fda8db4a2ea9e6a5fe7beded21 | Separados en dos modelos con ruedas, cuna y tubo móviles; simplificados; texturas a 512 px, de verde vivo a oliva. Original en `assets/models/artillery/fuente/artilleria_ww1_fuente.glb` |
| `assets/models/formosa/erizo_acero.glb` y `operacion-plata/assets/campana/` (**erizo antitanque**) | «Tank Trap» | **Killian_Delias** (https://sketchfab.com/Killian_Delias) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) (autor y licencia vienen en `asset.extras` del GLB subido) | https://sketchfab.com/3d-models/tank-trap-483a5b9634b541c18180936ef434a522 | Escala real, piezas unidas, de 7.948 a 1.074 triángulos, textura a 512 px más oscura y oxidada. Original en `assets/models/environment/fuente/erizo_acero_fuente.glb` |
| `assets/models/formosa/alambre_puas.glb` y `operacion-plata/assets/campana/` (**alambre de púas**) | «Barbed Wire» | **CliffUnderside** (https://sketchfab.com/CliffUnderside) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) (autor y licencia vienen en `asset.extras` del GLB subido) | https://sketchfab.com/3d-models/barbed-wire-55ecdba178e94003856fb2aad45d7a31 | Rehecho sobre la línea central y las púas del original, de 244.636 a 2.412 triángulos; estacas e hilos tendidos agregados. Original en `assets/models/environment/fuente/alambre_puas_fuente.glb` |
| `assets/models/formosa/sable_oficial.glb`, `vaina_sable.glb` y `operacion-plata/assets/sable/` | «Cavalry Saber - WW1 Sabre Sword» | **Janovich** (https://sketchfab.com/janovich3D) | **CC-BY 4.0** (http://creativecommons.org/licenses/by/4.0/) | la misma del sable de caballería de esta tabla | Versión en tercera persona del repo, sin cambios de forma, con textura aparte |

Texto de crédito sugerido para la pantalla de créditos del juego:

> Pistola C10/22: basada en «C96 pistol» de luka.macurov (Sketchfab), licencia CC BY 4.0, modificada.

El archivo fuente sin modificar queda en `assets/models/weapons/fuente/eisenmark_c10_22_pistola_fuente.glb`.

> Subfusil Sturm V22K: basado en «Low-Poly Danuvia 43M» de TastyTony (Sketchfab), CC BY 4.0, modificado.
> Fusil Veyrn V98: basado en «Low-Poly Lebel M1886» de TastyTony (Sketchfab), CC BY 4.0, modificado.
> Fusil ametrallador V-MG 19: basado en «Low-Poly BAR 1918» de TastyTony (Sketchfab), CC BY 4.0, modificado.
> Sable de caballería: basado en «Cavalry Saber - WW1 Sabre Sword» de Janovich (Sketchfab), CC BY 4.0, modificado.
> Ametralladora Vickers: basada en «Vicker's Machine gun (ww1)» de Janovich (Sketchfab), CC BY 4.0, modificada.
> Cañones: basados en «WW1 Artillery» de Lukas Bobor (Sketchfab), CC BY 4.0, modificados.
> Erizo antitanque: basado en «Tank Trap» de Killian_Delias (Sketchfab), CC BY 4.0, modificado.
> Alambre de púas: basado en «Barbed Wire» de CliffUnderside (Sketchfab), CC BY 4.0, modificado.
> Brazos y manos de primera persona: basados en «First Person arms» de DJMaesen (Sketchfab), CC BY 4.0, modificado.
> Flak 18/36 de 88 mm: basado en «Flak 18-36 88mm Anti-Aircraft cannon» de bear17 (Sketchfab), CC BY 4.0, modificado.

Fuentes sin modificar en `assets/models/weapons/fuente/`: `veyrn_sturm_v22k_subfusil_fuente.glb`, `veyrn_v98_fusil_fuente.glb`, `veyrn_ametralladora_fuente.glb`, `sable_caballeria_fuente.glb`, `brazos_fp_fuente.glb`.

## Armas y vía férrea de V.GAI (`assets/models/gai/`)

| Archivo | Modelo | Autor | Licencia |
|---|---|---|---|
| `free_french_berthier_rifle_ww1-ww2_weapon.glb` | [FREE French Berthier Rifle WW1-WW2 Weapon](https://sketchfab.com/3d-models/free-french-berthier-rifle-ww1-ww2-weapon-0c9c743d81f647b6999571aec2e4c3d3) | remidoes3d | CC-BY-4.0 |
| `gleisabschnitt__wwii_railway.glb` | [Gleisabschnitt | WWII Railway](https://sketchfab.com/3d-models/gleisabschnitt-wwii-railway-b8a23bf1330e4741be2e3732b9bd9372) | Alexandr Kovbasa | CC-BY-4.0 |
| `mannlicher_m95_infanterie_repetier-gewehr_m.95.glb` | [Mannlicher M95 (Infanterie Repetier-Gewehr M.95)](https://sketchfab.com/3d-models/mannlicher-m95-infanterie-repetier-gewehr-m95-a5387036a8e84edf88fdcc96c7c88f61) | Vasikle | CC-BY-4.0 |
| `nambu_type_99_machine_gun.glb` | [Nambu Type 99 Machine Gun](https://sketchfab.com/3d-models/nambu-type-99-machine-gun-82365dfca7d7420bb05fde249c62d44b) | Alexander Kirby | CC-BY-4.0 |
| `p08_luger_stsndard.glb` | [P08 Luger Stsndard](https://sketchfab.com/3d-models/p08-luger-stsndard-a6911ae4e07947f492e177396aae7979) | ARIA | CC-BY-4.0 |
| `sten_mk5.glb` | [STEN Mk5](https://sketchfab.com/3d-models/sten-mk5-746a00d1a1bd4278927839fdc903dff6) | Alexander Kirby | CC-BY-4.0 |
| `steyr_hahn_m1912_m12_hand_gun.glb` | [Steyr Hahn M1912 M12 hand gun](https://sketchfab.com/3d-models/steyr-hahn-m1912-m12-hand-gun-beec1c8451fc459591410a3cc002c549) | MatthewZhiginas | CC-BY-4.0 |
| `stielhandgranate_-_german_grenade.glb` | [Stielhandgranate - German Grenade](https://sketchfab.com/3d-models/stielhandgranate-german-grenade-c49ce26939d64641afac1175a8d62338) | Janovich | CC-BY-4.0 |
| `suomi_kp-31.glb` | [Suomi KP-31](https://sketchfab.com/3d-models/suomi-kp-31-7e5a00199276485b96b4749f68a0a9a0) | soidev | CC-BY-4.0 |
| `type_14_nambu_pistol.glb` | [Type 14 Nambu Pistol](https://sketchfab.com/3d-models/type-14-nambu-pistol-0388cd97cae54d9eb5ec3a10ad37e8cd) | slogan2380 | SKETCHFAB Standard |

## Cascos de la Gran Guerra (`assets/models/helmets/`)

| Archivo | Modelo | Autor | Licencia |
|---|---|---|---|
| `great_war_helmets.glb` | [Great War helmets](https://sketchfab.com/3d-models/great-war-helmets-bbb1f1743a144b9791ba8622485f59f1) (Brodie, Adrian, Stahlhelm) | Volmet | CC-BY-4.0 |

Se usa a través de `recursos/cascos/cascos_gw.js`: las mallas se reorientan, se ajustan a la cabeza del motor y se pintan por vértice con la paleta de cada facción (la textura original, de un solo color, no se usa).

## Soldados FPSC (`assets/models/soldiers/`)

| Archivo | Modelo original | Autor | Licencia |
|---|---|---|---|
| `soldados_fpsc.glb` | [Character models from FPS Creator Classic](https://sketchfab.com/3d-models/character-models-from-fps-creator-classic-9d0fd232775a44ccaff45eee24439701) | [Blush Bunny Girl](https://sketchfab.com/Blush_Bunny_Girl) | CC-BY-4.0 |

`assets/models/montevideo/estatua_ecuestre.glb` (el jinete) deriva de este mismo modelo y pide el mismo crédito.

Convertido con `tools/personajes/convertir_fpsc.mjs` (centrado, escala, texturas 512 px; sin la calavera voladora). Se piela en tiempo de carga sobre el esqueleto de `mkSoldier` con `recursos/personajes/soldados_fpsc.js`.

## Armas en tercera persona (`assets/models/weapons/3p/`)

Versiones livianas (`tools/armas/convertir_armas_3p.mjs`) de los GLB de primera persona ya acreditados arriba (V98, C10/22, VMG19, Sturm V22k, sable de caballería); mismos autores y licencias. Se usan en los NPC con `recursos/armas/armas_3p.js`.

## Bayoneta, fusil antitanque y portacareta (tanda 11)

| Archivo | Modelo | Autor | Licencia |
|---|---|---|---|
| `bayoneta_cuchillo.glb` (+ `3p/bayoneta_cuchillo_3p.glb`) | «Knife Bayonet for Mosin-Nagant Rifle 1927» (Sketchfab) | J_W (https://sketchfab.com/Jack_W) | SKETCHFAB Standard |
| `t_gewehr.glb` (+ `3p/t_gewehr_3p.glb`) | «Low-Poly T-Gewehr» (Sketchfab) | TastyTony | CC-BY-4.0 |
| `canister_gas.glb` (+ `3p/canister_gas_3p.glb`) | «German Gasmask canister (ww2)» (Sketchfab) | Janovich | CC-BY-4.0 |

Fuentes sin tocar en `assets/models/weapons/fuente/` (`bayoneta_cuchillo_fuente.glb`, `t_gewehr_fuente.glb`, `canister_gas_fuente.glb`).
Convertidos con `tools/armas/convertir_t11.py` (más `tools/armas/simplificar.mjs` para la versión liviana). Cambios:
- **Bayoneta.** Reorientada (origen en la guarda, hoja hacia -Y) y llevada a 0,40 m de largo, con la hoja de ~0,30 m. Texturas a 512 px; la versión 3p tiene 800 triángulos (de 1778) y sólo el color a 256 px. Es la bayoneta general de los fusiles en tercera persona (`recursos/personajes/anim_soldado.js`).
- **T-Gewehr.** Pasa a ser el modelo del fusil antitanque AT-18. Reorientado a los ejes de las armas del juego (-Z boca, +Y arriba, origen en la empuñadura) y llevado a 1,69 m. Sin cambios de geometría (2474 triángulos, sin texturas). En el juego se convierten los colores a sRGB. Se usa en los bots antitanque (`recursos/armas/armas_3p.js` 'at18', `v50/src/conquista_v50.js`) y en la primera persona del AT-18 (VM32.R.AT).
- **Portacareta.** Reorientado (eje largo +Y, tapa arriba) y llevado a 0,26 m. La versión 3p tiene 1374 triángulos (de 7874) y la textura de color a 256 px. En el soldado de Veyrn se tiñe levemente con tres tonos de su paleta, sin cambiar la geometría.

## Referencias de modelado (no incluidas en el repositorio)

- **«Russian soldier»** de **Chernov-Egor** (Sketchfab, CC-BY-4.0):
  https://sketchfab.com/3d-models/russian-soldier-16037daadcfe4715a4ebce0f2fc6f675
  Sólo se usó como referencia de proporciones, corte del uniforme y equipo para el soldado
  procedural (`recursos/personajes/soldado_proc.js`). No se copió su malla ni sus texturas.

## Personajes de Koruna IV

- `assets/models/soldiers/praga_vetr.glb`, `praga_kryger.glb`, `praga_keller.glb`, `praga_equipo.glb`, `drunvak.glb`, `drunvak_equipo.glb`: generados con Tripo Studio (texto a 3D, HD v3.1) desde la cuenta del autor del proyecto. Esqueleto, pesos, retoques de textura y separación del equipo hechos en el repo con `tools/personajes/`.
- `assets/models/formosa/` `mate`, `catre_campana`, `machete`, `carreta`, `radio_campana`, `horno_barro`, `tinaja`, `camilla`, `mesa_campana`, `sacos`, `cajon_abierto`, `fogon` y `operacion-plata/assets/plancha_formosa/`: una generación de Tripo Studio (imagen a 3D) desde la cuenta del autor del proyecto; separados y simplificados con `operacion-plata/tools/plancha.py`.
- `assets/models/soldados/`: soldados de Operación Plata con esqueleto y movimientos. Autores y licencias de cada parte en `recursos/soldados/README.md`.

## FPS Creator Classic completo (`recursos/fps_creator_classic/`)

133 modelos de [Blush Bunny Girl](https://sketchfab.com/Blush_Bunny_Girl), CC-BY-4.0, extraídos de FPS Creator Classic (TheGameCreators). Enlace de cada uno y condiciones en `recursos/fps_creator_classic/LEEME.md`.
