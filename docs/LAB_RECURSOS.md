# LAB50 · recursos del campamento Tokovsky como laboratorio

El nivel 11 «Campamento Tokovsky» (Eisenmark, 1922) es **tutorial y laboratorio de pruebas**. Todo lo que se construyó para él está registrado en `window.LAB50` (`v50/src/lab_v50.js`) y se puede usar desde **cualquier nivel**, desde la **consola** y desde el **editor de mapas** (categoría «Laboratorio»).

## Uso rápido

```js
LAB50.open()                          // Banco de pruebas (paleta táctil); botón LAB siempre visible en el nivel 11 y mesa del Prüfstand (USAR)
LAB50.list('blindados')               // definiciones de una categoría (sin argumento: las 146)
LAB50.spawn('blindado:E3', x, z, {ry}) // crea el recurso (x,z absolutas; sin x,z: 7 m delante del jugador). Devuelve un handle {g, remove(), ...}
LAB50.demo('montar:caballo')          // muestra la mecánica delante del jugador
LAB50.clear()                         // quita todo lo creado por el laboratorio
LAB50.report()                        // HTML «aprendido / probado» (se suma a la pantalla final del nivel 11)
LAB50.stat()                          // {made, npcs, tried, total, learned, err, on}
https://…/juego.html?lab=1            // abre el banco al arrancar cualquier nivel
```

## Cómo funciona fuera del nivel 11
- `LAB50.spawn` pone `LAB50.on = true` si el nivel no es 11. Con `LAB50.on`, los módulos `eis_herr`, `eis_caballos`, `eis_hud` y `eis_blindados` aceptan el nivel actual (antes exigían `level===11`).
- Un gancho sobre `update` (solo con `LAB50.on` y `level!==11`) anima los NPC sueltos (`npcAnim11`), emite el evento `EIS50 'frame'` y ejecuta `caballos.tick`. Nada por cuadro cuando el laboratorio está apagado.
- `LAB50.clear()` apaga el modo al terminar.
- En el editor, cada recurso con `spawn` y sin `noPieza` se registra como pieza `lab_<id>` (`PIEZAS50.reg`), con `crear(x,z,ry,opts)` y `quitar()`. No se duplican las piezas que ya tenía el catálogo (p. ej. `ma1909_carabina` se reutiliza).
- **Límites**: los edificios grandes (Ehrenhof, Offiziersschule, Panzerwerk, Reiterhof…) están anclados al sector de X11 y solo existen en el nivel 11; fuera de él se pueden crear trincheras, nidos, carteles y alambradas. El draco de práctica y la antiaérea vinculada vuelan sobre el nido del campamento (en otros niveles use `flak` + MG). Las órdenes con nombre alemán necesitan una escuadra (`L11.sq`, fase VII).

## Banco de pruebas (Prüfstand)
Panel táctil (botones ≥ 44 px) a la derecha: pestañas por categoría, un botón por recurso (✓ = ya probado), pie con **Limpiar**, **Cerebro** (enciende/apaga BRAIN50) y **Postura** (de pie → agachado → tumbado). Arriba de la lista, una línea en vivo con miedo, moral y dudas del soldado de prueba de la categoría «Cerebro Aethrion» (spawnear `ia:soldado`, luego `ia:miedo`, `ia:rendir`, `ia:toggle`).

## Tabla completa de recursos

### Tropas de Eisenmark (roles de ROLES + 9 instructores)

| id | nombre | qué es | cómo se usa | editor |
|---|---|---|---|---|
| `tropa:linie` | Linieninfanterie | Infantería de línea · Fusil Ew-R9 · bayoneta S 98/05 | `LAB50.spawn('tropa:linie')` | sí |
| `tropa:uffz` | Unteroffizier | Suboficial de línea · Pistola C10 · silbato | `LAB50.spawn('tropa:uffz')` | sí |
| `tropa:grenadier` | Grenadiergruppe | Granadero · granadas de palo · Granadas de palo · bolsas · MP | `LAB50.spawn('tropa:grenadier')` | sí |
| `tropa:jaeger` | Jägergruppe | Jäger · tirador de campo · Ew-R9 · capa de camuflaje · prismáticos | `LAB50.spawn('tropa:jaeger')` | sí |
| `tropa:sturm` | Sturmtrupp | Tropa de asalto · MP 22 de tambor · granadas · casco de asalto | `LAB50.spawn('tropa:sturm')` | sí |
| `tropa:pionier` | Pioniere | Zapador · Pala · pico · mochila de herramientas | `LAB50.spawn('tropa:pionier')` | sí |
| `tropa:sani_feld` | Feldsanitäter | Sanitario de campaña · Brazalete · bolsa médica · vendajes | `LAB50.spawn('tropa:sani_feld')` | sí |
| `tropa:nachricht` | Nachrichtenpatrouille | Patrulla de transmisiones · Radio de campaña · antena · carrete | `LAB50.spawn('tropa:nachricht')` | sí |
| `tropa:offizier` | Offiziersgruppe | Oficial · capote · Sable · pistola C10 · prismáticos | `LAB50.spawn('tropa:offizier')` | sí |
| `tropa:mg_schuetze` | MG-Trupp · Schütze | Tirador de MG 08 · MG 08 en afuste · pistola enfundada | `LAB50.spawn('tropa:mg_schuetze')` | sí |
| `tropa:mg_assistent` | MG-Trupp · Gurtzieher | Asistente de cinta · Cinta de 250 · pistola enfundada | `LAB50.spawn('tropa:mg_assistent')` | sí |
| `tropa:mg_munition` | MG-Trupp · Munitionsträger | Municionador · Cajas de cinta · bidón de agua | `LAB50.spawn('tropa:mg_munition')` | sí |
| `tropa:moerser` | Mörsergruppe | Servidor de mortero · Mortero · granadas de mortero | `LAB50.spawn('tropa:moerser')` | sí |
| `tropa:geschuetz` | Feldgeschütz | Artillero de campaña · Cañón de campaña · cordel de disparo | `LAB50.spawn('tropa:geschuetz')` | sí |
| `tropa:panzerabwehr` | Panzerabwehr | Antitanque · Panzerfaust · granadas de carga hueca | `LAB50.spawn('tropa:panzerabwehr')` | sí |
| `tropa:scharfschuetze` | Scharfschützen | Francotirador · Ew-R9 con visor · capucha de camuflaje | `LAB50.spawn('tropa:scharfschuetze')` | sí |
| `tropa:sanitaet` | Sanität | Camillero · Camilla de lona · brazalete | `LAB50.spawn('tropa:sanitaet')` | sí |
| `tropa:funker` | Funker | Radiotelegrafista · Radio de campaña · auriculares | `LAB50.spawn('tropa:funker')` | sí |
| `tropa:bauleitung` | Bauleitung | Jefe de obras · Planos · pala · cuerda | `LAB50.spawn('tropa:bauleitung')` | sí |
| `tropa:flieger` | Flieger | Aviador · Pistola Lugy · chaqueta de cuero | `LAB50.spawn('tropa:flieger')` | sí |
| `tropa:drachenjaeger` | Drachenjäger | Cazador de dracos · Ew-MG12 antiaérea · escama en la manga | `LAB50.spawn('tropa:drachenjaeger')` | sí |
| `tropa:panzerfahrer` | Panzerfahrer | Tripulante de blindado · Mono carbón · casco de cuero · Lugy | `LAB50.spawn('tropa:panzerfahrer')` | sí |
| `tropa:reiter` | Reitergruppe | Jinete de caballería · Carabina y sable · casco de caballería | `LAB50.spawn('tropa:reiter')` | sí |
| `tropa:dragoner` | Dragoner | Dragón (desmonta) · Fusil Ew-R9 · sable | `LAB50.spawn('tropa:dragoner')` | sí |
| `tropa:kav_aufklaerer` | Kavallerie-Aufklärer | Explorador a caballo · Carabina · prismáticos | `LAB50.spawn('tropa:kav_aufklaerer')` | sí |
| `tropa:schwere_reiter` | Schwere Reiter | Jinete pesado (catafracto) · Lanza eléctrica · coraza · sable | `LAB50.spawn('tropa:schwere_reiter')` | sí |
| `tropa:verwundet` | Verwundeter | Herido · Maniquí de la Verbandplatz | `LAB50.spawn('tropa:verwundet')` | sí |
| `named:reuss` | Instructor reuss | personaje con nombre del campamento | `LAB50.spawn('named:reuss')` | sí |
| `named:halm` | Instructor halm | personaje con nombre del campamento | `LAB50.spawn('named:halm')` | sí |
| `named:hartwig` | Instructor hartwig | personaje con nombre del campamento | `LAB50.spawn('named:hartwig')` | sí |
| `named:lindner` | Instructor lindner | personaje con nombre del campamento | `LAB50.spawn('named:lindner')` | sí |
| `named:kovac` | Instructor kovac | personaje con nombre del campamento | `LAB50.spawn('named:kovac')` | sí |
| `named:roth` | Instructor roth | personaje con nombre del campamento | `LAB50.spawn('named:roth')` | sí |
| `named:varga` | Instructor varga | personaje con nombre del campamento | `LAB50.spawn('named:varga')` | sí |
| `named:adler` | Instructor adler | personaje con nombre del campamento | `LAB50.spawn('named:adler')` | sí |
| `named:funker` | Instructor funker | personaje con nombre del campamento | `LAB50.spawn('named:funker')` | sí |

### Soldados por facción

| id | nombre | qué es | cómo se usa | editor |
|---|---|---|---|---|
| `fac:imperio:rifle` | Imperio (base) · rifle | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:imperio:rifle')` | sí |
| `fac:imperio:mg` | Imperio (base) · mg | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:imperio:mg')` | sí |
| `fac:imperio:officer` | Imperio (base) · officer | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:imperio:officer')` | sí |
| `fac:imperio:medic` | Imperio (base) · medic | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:imperio:medic')` | sí |
| `fac:imperio:sapper` | Imperio (base) · sapper | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:imperio:sapper')` | sí |
| `fac:volsk:rifle` | Volskaya · rifle | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:volsk:rifle')` | sí |
| `fac:volsk:mg` | Volskaya · mg | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:volsk:mg')` | sí |
| `fac:volsk:officer` | Volskaya · officer | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:volsk:officer')` | sí |
| `fac:volsk:medic` | Volskaya · medic | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:volsk:medic')` | sí |
| `fac:volsk:sapper` | Volskaya · sapper | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:volsk:sapper')` | sí |
| `fac:veyrn:rifle` | Veyrn · rifle | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:veyrn:rifle')` | sí |
| `fac:veyrn:mg` | Veyrn · mg | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:veyrn:mg')` | sí |
| `fac:veyrn:officer` | Veyrn · officer | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:veyrn:officer')` | sí |
| `fac:veyrn:medic` | Veyrn · medic | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:veyrn:medic')` | sí |
| `fac:veyrn:sapper` | Veyrn · sapper | soldado vestido por facción (gear_v50 + vestidor de la facción) | `LAB50.spawn('fac:veyrn:sapper')` | sí |
| `fac:eisen:linie` | Eisenmark · línea | fusilero hechtgrau (tropas.make) | `LAB50.spawn('fac:eisen:linie')` | sí |

### Blindados E-1…E-4

| id | nombre | qué es | cómo se usa | editor |
|---|---|---|---|---|
| `blindado:E1` | Panzerwagen E-1 | Blindado ligero de ruedas | `LAB50.spawn('blindado:E1')` | sí |
| `blindado:E2` | Kampfwagen E-2 | Carro ligero de apoyo | `LAB50.spawn('blindado:E2')` | sí |
| `blindado:E3` | Stahlpanzer E-3 | Carro medio | `LAB50.spawn('blindado:E3')` | sí |
| `blindado:E4` | Belagerungspanzer E-4 | Carro de asedio experimental | `LAB50.spawn('blindado:E4')` | sí |

### Caballos, jinetes y draco

| id | nombre | qué es | cómo se usa | editor |
|---|---|---|---|---|
| `caballo:bay` | Caballo Alazán | mkHorse con ciclos idle/paso/trote/galope; se monta con USAR | `LAB50.spawn('caballo:bay')` | sí |
| `caballo:dark` | Caballo Oscuro | mkHorse con ciclos idle/paso/trote/galope; se monta con USAR | `LAB50.spawn('caballo:dark')` | sí |
| `caballo:grey` | Caballo Tordo | mkHorse con ciclos idle/paso/trote/galope; se monta con USAR | `LAB50.spawn('caballo:grey')` | sí |
| `caballo:roan` | Caballo Roano | mkHorse con ciclos idle/paso/trote/galope; se monta con USAR | `LAB50.spawn('caballo:roan')` | sí |
| `jinete:reiter` | Jinete reiter | caballo con jinete congelado salvo brazos | `LAB50.spawn('jinete:reiter')` | sí |
| `jinete:dragoner` | Jinete dragoner | caballo con jinete congelado salvo brazos | `LAB50.spawn('jinete:dragoner')` | sí |
| `jinete:aufklaerer` | Jinete aufklaerer | caballo con jinete congelado salvo brazos | `LAB50.spawn('jinete:aufklaerer')` | sí |
| `jinete:schwer` | Jinete schwer | caballo con jinete congelado salvo brazos | `LAB50.spawn('jinete:schwer')` | sí |
| `draco:practica` | Draco de práctica | draco con 3 zonas de impacto; vuela una curva de 8 sobre el campamento (solo ahí) | `LAB50.spawn('draco:practica')` | sí |

### Armas y puestos

| id | nombre | qué es | cómo se usa | editor |
|---|---|---|---|---|
| `mg08` | MG 08 Maxim | ametralladora en pedestal con escudo; USAR para montar | `LAB50.spawn('mg08')` | sí |
| `flak` | Puesto antiaéreo | MG 08 con elevación hasta 70° | `LAB50.spawn('flak')` | sí |
| `ma1909` | Carabina Ma. 1909 | carabina de cerrojo de los zapadores (pieza del editor «ma1909_carabina») | `LAB50.spawn('ma1909')` | sí |
| `granada` | Granada de palo | lanza una granada hacia delante (sin daño al jugador a > 6 m) | `LAB50.demo('granada')` |  |

### Edificios y trinchera

| id | nombre | qué es | cómo se usa | editor |
|---|---|---|---|---|
| `trinchera` | Segmento de trinchera | 6 m con parapeto y sacos (campo.segment); registra colisión y cobertura | `LAB50.spawn('trinchera')` | sí |
| `nido` | Nido de MG | trinchera con MG 08 en el centro (campo.nest) | `LAB50.spawn('nido')` | sí |
| `cartel` | Cartel bilingüe | cartel de madera con texto alemán/castellano (campo.sign) | `LAB50.spawn('cartel')` | sí |
| `alambrada` | Alambrada | campo.wire(x,z,w,d) | `LAB50.spawn('alambrada')` | sí |
| `campo:edificios` | Campamento completo (edificios) | Ehrenhof, Offiziersschule, Verbandplatz, Pionierdepot, Panzerwerk, Reiterhof, Flakstand… Está construido en el nivel 11 (EIS50.mod.campo.pos). | `LAB50.demo('campo:edificios')` |  |

### Herramientas (primera persona)

| id | nombre | qué es | cómo se usa | editor |
|---|---|---|---|---|
| `herr:pala` | Pala | primera persona (herr.equip); FUEGO/RECARGAR = acción primaria/secundaria; null guarda | `LAB50.demo('herr:pala')` |  |
| `herr:sacos` | Sacos de arena | primera persona (herr.equip); FUEGO/RECARGAR = acción primaria/secundaria; null guarda | `LAB50.demo('herr:sacos')` |  |
| `herr:prismaticos` | Prismáticos | primera persona (herr.equip); FUEGO/RECARGAR = acción primaria/secundaria; null guarda | `LAB50.demo('herr:prismaticos')` |  |

### Animaciones

| id | nombre | qué es | cómo se usa | editor |
|---|---|---|---|---|
| `anim:idle` | Acción · idle | npcAnim11 acción «idle» en un soldado de Eisenmark | `LAB50.spawn('anim:idle')` |  |
| `anim:march` | Acción · march | npcAnim11 acción «march» en un soldado de Eisenmark | `LAB50.spawn('anim:march')` |  |
| `anim:aim` | Acción · aim | npcAnim11 acción «aim» en un soldado de Eisenmark | `LAB50.spawn('anim:aim')` |  |
| `anim:crouch` | Acción · crouch | npcAnim11 acción «crouch» en un soldado de Eisenmark | `LAB50.spawn('anim:crouch')` |  |
| `anim:sit` | Acción · sit | npcAnim11 acción «sit» en un soldado de Eisenmark | `LAB50.spawn('anim:sit')` |  |
| `anim:faint` | Acción · faint | npcAnim11 acción «faint» en un soldado de Eisenmark | `LAB50.spawn('anim:faint')` |  |
| `anim:smoke` | Acción · smoke | npcAnim11 acción «smoke» en un soldado de Eisenmark | `LAB50.spawn('anim:smoke')` |  |
| `anim:run` | Acción · run | npcAnim11 acción «run» en un soldado de Eisenmark | `LAB50.spawn('anim:run')` |  |
| `anim:dig` | Acción · dig | npcAnim11 acción «dig» en un soldado de Eisenmark | `LAB50.spawn('anim:dig')` |  |
| `anim:sacks` | Acción · sacks | npcAnim11 acción «sacks» en un soldado de Eisenmark | `LAB50.spawn('anim:sacks')` |  |
| `anim:sacks2` | Acción · sacks2 | npcAnim11 acción «sacks2» en un soldado de Eisenmark | `LAB50.spawn('anim:sacks2')` |  |
| `anim:saludo` | Acción · saludo | npcAnim11 acción «saludo» en un soldado de Eisenmark | `LAB50.spawn('anim:saludo')` |  |
| `anim:present` | Acción · present | npcAnim11 acción «present» en un soldado de Eisenmark | `LAB50.spawn('anim:present')` |  |
| `anim:tend` | Acción · tend | npcAnim11 acción «tend» en un soldado de Eisenmark | `LAB50.spawn('anim:tend')` |  |
| `anim:carry` | Acción · carry | npcAnim11 acción «carry» en un soldado de Eisenmark | `LAB50.spawn('anim:carry')` |  |
| `anim:stretch` | Acción · stretch | npcAnim11 acción «stretch» en un soldado de Eisenmark | `LAB50.spawn('anim:stretch')` |  |
| `anim:binoc` | Acción · binoc | npcAnim11 acción «binoc» en un soldado de Eisenmark | `LAB50.spawn('anim:binoc')` |  |
| `anim:radio` | Acción · radio | npcAnim11 acción «radio» en un soldado de Eisenmark | `LAB50.spawn('anim:radio')` |  |
| `anim:serve` | Acción · serve | npcAnim11 acción «serve» en un soldado de Eisenmark | `LAB50.spawn('anim:serve')` |  |
| `anim:feed` | Acción · feed | npcAnim11 acción «feed» en un soldado de Eisenmark | `LAB50.spawn('anim:feed')` |  |
| `anim:wounded` | Acción · wounded | npcAnim11 acción «wounded» en un soldado de Eisenmark | `LAB50.spawn('anim:wounded')` |  |
| `anim:carryw` | Acción · carryw | npcAnim11 acción «carryw» en un soldado de Eisenmark | `LAB50.spawn('anim:carryw')` |  |
| `anim:atease` | Acción · atease | npcAnim11 acción «atease» en un soldado de Eisenmark | `LAB50.spawn('anim:atease')` |  |
| `anim:whistle` | Acción · whistle | npcAnim11 acción «whistle» en un soldado de Eisenmark | `LAB50.spawn('anim:whistle')` |  |
| `anim:throw` | Acción · throw | npcAnim11 acción «throw» en un soldado de Eisenmark | `LAB50.spawn('anim:throw')` |  |
| `anim:ready` | Acción · ready | npcAnim11 acción «ready» en un soldado de Eisenmark | `LAB50.spawn('anim:ready')` |  |
| `anim:pzf` | Acción · pzf | npcAnim11 acción «pzf» en un soldado de Eisenmark | `LAB50.spawn('anim:pzf')` |  |
| `anim:mgaim` | Acción · mgaim | npcAnim11 acción «mgaim» en un soldado de Eisenmark | `LAB50.spawn('anim:mgaim')` |  |
| `anim:haul` | Acción · haul | npcAnim11 acción «haul» en un soldado de Eisenmark | `LAB50.spawn('anim:haul')` |  |
| `anim:pull` | Acción · pull | npcAnim11 acción «pull» en un soldado de Eisenmark | `LAB50.spawn('anim:pull')` |  |
| `anim:plans` | Acción · plans | npcAnim11 acción «plans» en un soldado de Eisenmark | `LAB50.spawn('anim:plans')` |  |
| `anim:aa` | Acción · aa | npcAnim11 acción «aa» en un soldado de Eisenmark | `LAB50.spawn('anim:aa')` |  |
| `anim:carryroll` | Acción · carryroll | npcAnim11 acción «carryroll» en un soldado de Eisenmark | `LAB50.spawn('anim:carryroll')` |  |
| `anim:point2` | Acción · point2 | npcAnim11 acción «point2» en un soldado de Eisenmark | `LAB50.spawn('anim:point2')` |  |
| `anim:cavar` | Acción · cavar | npcAnim11 acción «cavar» en un soldado de Eisenmark | `LAB50.spawn('anim:cavar')` |  |
| `anim:sacos` | Acción · sacos | npcAnim11 acción «sacos» en un soldado de Eisenmark | `LAB50.spawn('anim:sacos')` |  |
| `anim:saludo2` | Acción · saludo2 | npcAnim11 acción «saludo2» en un soldado de Eisenmark | `LAB50.spawn('anim:saludo2')` |  |
| `anim:presentar` | Acción · presentar | npcAnim11 acción «presentar» en un soldado de Eisenmark | `LAB50.spawn('anim:presentar')` |  |
| `anim:atender` | Acción · atender | npcAnim11 acción «atender» en un soldado de Eisenmark | `LAB50.spawn('anim:atender')` |  |
| `anim:camilla` | Acción · camilla | npcAnim11 acción «camilla» en un soldado de Eisenmark | `LAB50.spawn('anim:camilla')` |  |
| `anim:prismaticos` | Acción · prismaticos | npcAnim11 acción «prismaticos» en un soldado de Eisenmark | `LAB50.spawn('anim:prismaticos')` |  |
| `anim:cargar` | Acción · cargar | npcAnim11 acción «cargar» en un soldado de Eisenmark | `LAB50.spawn('anim:cargar')` |  |
| `anim:caballo_walk` | Ciclo de caballo · walk | ciclo de patas y cola a 2.2 m/s | `LAB50.spawn('anim:caballo_walk')` |  |
| `anim:caballo_trot` | Ciclo de caballo · trot | ciclo de patas y cola a 5 m/s | `LAB50.spawn('anim:caballo_trot')` |  |
| `anim:caballo_canter` | Ciclo de caballo · canter | ciclo de patas y cola a 7 m/s | `LAB50.spawn('anim:caballo_canter')` |  |
| `anim:caballo_gallop` | Ciclo de caballo · gallop | ciclo de patas y cola a 9 m/s | `LAB50.spawn('anim:caballo_gallop')` |  |

### Mecánicas

| id | nombre | qué es | cómo se usa | editor |
|---|---|---|---|---|
| `postura:de_pie` | Postura · de pie | jugador de pie | `LAB50.demo('postura:de_pie')` |  |
| `postura:agachado` | Postura · agachado | jugador agachado (AGACHAR) | `LAB50.demo('postura:agachado')` |  |
| `postura:tumbado` | Postura · cuerpo a tierra | jugador tumbado (TUMBARSE) | `LAB50.demo('postura:tumbado')` |  |
| `postura:cobertura` | Cobertura · pegarse | LOCO2: pegado al obstáculo más cercano (CUB) | `LAB50.demo('postura:cobertura')` |  |
| `postura:npc_cobertura` | Soldado en cobertura (LOCO2) | LOCO2.force con pared: asoma/se esconde | `LAB50.spawn('postura:npc_cobertura')` |  |
| `peso:marcha` | Marcha con peso de equipo | GEAR50.weight(kg) y LOCO2: paso corto, inclinación y menos velocidad. Dos soldados: ligero y cargado. | `LAB50.spawn('peso:marcha')` |  |
| `colocar:graben` | Colocar · trinchera | fantasma verde/rojo con la pala; COLOCAR/GIRAR/CANCELAR (Q/E/R) | `LAB50.demo('colocar:graben')` |  |
| `colocar:sacos` | Colocar · sacos | fantasma verde/rojo con la pala; COLOCAR/GIRAR/CANCELAR (Q/E/R) | `LAB50.demo('colocar:sacos')` |  |
| `colocar:nest` | Colocar · nido de MG | fantasma verde/rojo con la pala; COLOCAR/GIRAR/CANCELAR (Q/E/R) | `LAB50.demo('colocar:nest')` |  |
| `montar:caballo` | Montar caballo | spawnea un caballo a 3 m y monta (USAR desmonta) | `LAB50.demo('montar:caballo')` |  |
| `conducir:blindado` | Conducir / artillar blindado | spawnea el E-3 y sube de artillero (FUEGO: obús) | `LAB50.demo('conducir:blindado')` |  |
| `mortero:observador` | Mortero con observador | prismáticos + marca; el mortero cae 1,5 s después en la marca | `LAB50.demo('mortero:observador')` |  |
| `herido:camilla` | Herido y camilla | herido que se arrastra con USAR y se carga en la camilla | `LAB50.spawn('herido:camilla')` |  |
| `doctrina:stahlwall` | Doctrina · Stahlwall | EIS50.doctrine('stahlwall'): bonificaciones de la doctrina | `LAB50.demo('doctrina:stahlwall')` |  |
| `doctrina:sturmfaust` | Doctrina · Sturmfaust | EIS50.doctrine('sturmfaust'): bonificaciones de la doctrina | `LAB50.demo('doctrina:sturmfaust')` |  |
| `doctrina:eisenbewegung` | Doctrina · Eisenbewegung | EIS50.doctrine('eisenbewegung'): bonificaciones de la doctrina | `LAB50.demo('doctrina:eisenbewegung')` |  |
| `ordenes:aleman` | Órdenes con nombre alemán | MANTENER (Halten!) · CUBRIR (Stellung beziehen) · ASALTAR (Sturmangriff) · SEGUIR (Sammeln) | `LAB50.demo('ordenes:aleman')` |  |
| `veteranía:+1` | Veteranía · +1 baja | suma una baja al contador de veteranía (rango sube cada 3) | `LAB50.demo('veteranía:+1')` |  |
| `hud:oleada` | Aviso de oleada | barra superior con cuenta regresiva (hud.aviso) | `LAB50.demo('hud:oleada')` |  |

### Cerebro Aethrion

| id | nombre | qué es | cómo se usa | editor |
|---|---|---|---|---|
| `ia:soldado` | Soldado de prueba con cerebro | enemigo real (AI33 + BRAIN50) a 25 m; el panel muestra miedo, moral y dudas | `LAB50.spawn('ia:soldado')` |  |
| `ia:miedo` | Meter miedo al soldado de prueba | BRAIN50.qa.fear(e, 0.9) | `LAB50.demo('ia:miedo')` |  |
| `ia:rendir` | Hacerlo rendirse | BRAIN50.qa.surrender(e) | `LAB50.demo('ia:rendir')` |  |
| `ia:toggle` | Encender / apagar el cerebro | BRAIN50.setOn(!on) | `LAB50.demo('ia:toggle')` |  |

## APIs que respalda cada recurso
`EIS50.mod.tropas` (`ROLES`, `make`, `named`, `acts`, `wounded`, `stretcher`), `EIS50.mod.blindados` (`make`, `board`, `shell`), `EIS50.mod.caballos` (`horse`, `rider`, `mount`, `practiceDraco`, `flak`, `charge`), `EIS50.mod.herr` (`equip`, `place`, `binoc`), `EIS50.mod.campo` (`segment`, `nest`, `sign`, `wire`), `EIS50.mod.hud` (`placeBar`, `doctrinePanel`, `orders`, `vet`, `aviso`), `GEAR50`, `LOCO2.force`, `BRAIN50.qa`, `MG50`, `MA1909`, `PIEZAS50.reg`.
