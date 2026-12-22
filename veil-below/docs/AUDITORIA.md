# Auditoría de reutilización · The Veil Below (Fase 1)

A = se usa tal cual · B = se usa adaptado · C = sirve de referencia · D = no sirve para este juego · X = no se usa por licencia, canon o duda.

| Repositorio | Pieza | Clase | Uso o motivo |
|---|---|---|---|
| Hame | `vendor/three.r128`, `GLTFLoader.r128` | A | Motor de dibujo |
| Hame | `kd/src/kd_orun_arq.js` | A | Columnas, arcadas, estatuas, braseros, relieves, puertas |
| Hame | `kd/src/kd_bestias.js` | A | Vigía, Durmiente, Remanente, Drakhar y sus poses |
| Hame | `kd/src/kd_modelos.js` | A | Adaptador de soldados al esqueleto común |
| Hame | `recursos/flora/flora_aethrion.js` | A | Helecho de Ogmar en la Caverna Pálida |
| Hame | `soldiers/drunvak`, `praga_*` y sus equipos | B | Simplificados al 42-50 %. Sin radio ni casco vz. 20 (posteriores a 1889) |
| Hame | `helmets/great_war_helmets.glb` + `recursos/cascos/cascos_gw.js` | A | Los tres cascos con su forma original, medidos sobre el cráneo de cada compañero. CC BY 4.0 |
| Hame | `weapons/brazos_fp.glb` | B | Agarre, dedos y codo nuevos. CC BY 4.0, con crédito |
| Hame | `kd/src/kd_criaturas.js` | B/C | Tiempos de ataque y poses como punto de partida; la IA es nueva porque dependía del motor de Kor-Draun |
| Hame | Audio propio `frente/`, `doors/` | A | Derrumbe, disparo, puertas |
| Hame | Audio `armas/`, `items/`, `dialogos/`, fuego y agua | X | Licencia sin confirmar |
| Hame | `assets/lore`, `docs/LORE_*` | C | Tono, nombres y límites de canon |
| yuka-aethrion- | `Graph`, `AStar`, `MemorySystem`, `FuzzyModule` | A | Rutas, memoria de enemigos, moral |
| three.js-mix-aethrion | Copia de three.js moderna | D | Hame trabaja con r128; mezclar versiones rompe los kits |
| openmohaasandbox | Motor C++ GPL | C | Otro lenguaje y otra licencia: no se copió código |
| MOHRS-XBERecomp | Recompilación de un juego comercial | X | Propiedad de terceros: no se copió nada |

**Nuevo:** dos planchas Tripo (10 piezas de equipo y 13 de entorno), mapa, luz horneada, combate, Grieta, botín, campaña, interfaz, 24 líneas de voz (Kokoro, Apache 2.0) y sonido sintetizado.

## Agregado: empuñes, armas y animación
- `src/35_manos.js` reemplaza los brazos con cierre fijo. Cada agarre declara centro, eje, radio y gatillo; los dedos se cierran hasta tocar.
- `src/32_animacion.js` reemplaza las poses directas por resortes y claves de ataque. Sigue usando `B.pose` y la IK de `PRAGA_MODELOS`.
- `src/55_drakhar.js` reemplaza el movimiento del Drakhar. La malla es la misma de `kd_bestias.js`.
- `assets/armas_fuego.glb` sale de `tools/armas_fuego.cjs`, con mallas ya presentes en el repositorio. La ballesta de la plancha era un arco sin cureña; se reemplazó por una procedural.
- Las muestras de la Sten del repositorio no tienen licencia confirmada: el disparo usa la muestra de pistola propia y los mecanismos son sintetizados.
- `reserva/gorros_generados.js`: sombrero, boina y casco de minero hechos por código. Guardados a pedido del creador, fuera del juego.
- Los cuerpos de bestia traían la mano soldada al antebrazo: `33_cuerpo.js` la separa y agrega rótulas de codo y muñeca.
