# Operación Plata: El río se tiñe de acero

FPS de historia alternativa para Android en horizontal. Montevideo, 18 de septiembre de 1938. Se juega con `index.html` solo, sin red. Si al lado está la carpeta `modelos/` y se abre desde un servidor (por ejemplo `python3 -m http.server`), usa los modelos originales con toda su calidad; si no, unas copias livianas.

- **Armar:** `python3 operacion-plata/build.py`
- **Sonidos:** `python3 operacion-plata/tools/audio.py` (necesita ffmpeg; `snd/` no está en git), `python3 -I operacion-plata/tools/animales_audio.py` (galope y relincho), `tools/banco_audio.py` y `tools/banco.py` (banco aparte)
- **Copia con tope de 32 MB por archivo:** `python3 operacion-plata/tools/index_chico.py index.html SALIDA.html`
- **Voces:** `python3 operacion-plata/tools/voces.py CARPETA_KOKORO` (Formosa); `tools/voces_fish.py PREFIJO` (Plata y Andes)
- **Modelos:** `node operacion-plata/tools/hornear.cjs` vuelve a hornear el inventario 3D en `assets/`
- **Exportar lo nuevo:** `node operacion-plata/tools/exportar.cjs` guarda los modelos hechos para el juego como GLB con animaciones (ver `recursos/montevideo/`)
- **Exportar los soldados:** `node operacion-plata/tools/exportar_soldados.cjs`, con esqueleto y movimientos (ver `recursos/soldados/`)
- **Código:** `src/`, en orden numérico. Los nueve capítulos están en `src/90_capitulos.js`; los mapas, en `src/85_mapas.js`.
- **Fichas para Tripo:** `docs/TRIPO.md`
- **Animaciones de captura (lista, uso en cine, licencias):** `docs/ANIMACIONES.md`

Teclado: WASD, ratón, Mayús corre, E usa, R recarga, C agacha, G granada, Q arma, V cámara, P pausa.

## De dónde sale cada cosa
| Parte | Origen |
|---|---|
| Acorazado, destructor, lancha, hidroavión | inventario |
| Tanque, auto blindado, camión, Crossley, Vickers, antitanque, cañones | inventario |
| Caballo, MG 08, fusil, subfusil, pistola, fusil ametrallador, granada | inventario |
| Soldados (FPSC), tres cascos, brazos en primera persona | inventario, repintados por facción |
| Nidos, parapetos, erizos, alambradas, ruinas, palmeras, puente, faro, iglesia, fábrica | inventario |
| Citroën-Kégresse P-28, edificios, tranvías, rambla, estación, Palacio | código (`src/25_arquitectura.js`, `src/85_mapas.js`) |

## Qué está condensado
El documento de diseño pide entre 90 y 110 minutos; esta es una prueba corta de las mismas nueve secuencias. Las armas son las del inventario con nombres de época: el «Mauser» uruguayo usa la malla del Lebel y el «Bergmann» la del Danuvia. El acorazado es un solo modelo para el Rivadavia y el Moreno.

## Créditos
Están en el menú del juego (`CREDITOS`, en `src/80_ui.js`) y en `../docs/CREDITOS_MODELOS.md`.

## Soldados, dotaciones y sonido (segunda tanda)
- **Esqueleto** (`src/40_soldados.js`): 47 huesos (ver la cuarta tanda y «Huesos de forma»): clavículas, dos vértebras, cuello, punta del pie, giro del antebrazo, índice, tres dedos, pulgar y mochila; pies y manos por cinemática inversa. Las piernas y el tronco salen de la captura de movimiento de `Soldier.glb` y `Xbot.glb` (ejemplos de three.js), que hornea `node tools/movimientos.cjs CARPETA_GLTF` en `src/38_movimientos.js`. **Licencia:** esas capturas son de Mixamo; sirven para uso propio, hay que aclararla antes de distribuir el juego.
- **Poses:** cerrojo, recarga, lanzar granada, cuerpo a tierra, encogerse bajo fuego, impacto, seis caídas, embarcado (cinco), apuntador y cargador de mortero, radista, ametralladora montada.
- **Dotaciones** (`src/46_dotaciones.js`): `nidoMG`, `mortero` + `horquilla`, `ponerRadio`, `balcones(n, x, z)`, `embarcar` / `desembarcar`. `apoyoNaval(n)` (capítulo II) está en `src/90_capitulos.js`.
- **Bocas de fuego:** `bocaDe` mide la punta del cañón en la malla; de ahí salen fogonazo y trazadora en soldados, piezas montadas y torretas.
- **Ametralladoras, un sonido por disparo:** P-28, Crossley y Vickers usan `ametralladora` (banco del proyecto); las piezas montadas y los fusiles ametralladora, `mg15`.

## Animaciones del nivel 17, empuñe y coberturas (tercera tanda)
- **Clips** (`src/39_nivel17.js`, generado por `node tools/nivel17.cjs`): 113 animaciones de la infantería del nivel 17 de Aethrion (`recursos/personajes/anim_soldado.js`) para fusil, subfusil, fusil ametrallador y pistola. `src/41_clips.js` las reproduce: `elegir` decide cuál toca y `gesto(e, 'sena_adelante')` lanza una suelta. Andando y corriendo, las piernas siguen siendo de la captura de movimiento.
- **Empuñe:** en cada mano se apoya la palma (`PALM3`) sobre el punto del arma que marca el clip; muñeca y codo salen de ahí. Codo y muñeca se miden en la malla (`brazo3D`).
- **Medidas de las armas** (`ESCA`, en `src/40_soldados.js`): las mismas en primera persona y en los soldados. Mannlicher 1,27 m, Mauser 1,25, Type 99 1,18, subfusil 0,86, C96 0,31, Steyr 0,21.
- **Coberturas:** `cubiertas` marca los puntos de cada obstáculo y sus esquinas; `pasoCub` esconde, asoma o tira a ciegas; `turno` hace avanzar media sección mientras la otra tira (ideas de `v50/src/conquista_v50.js` y `src/v33_ai.js`). El jugador, agachado contra un parapeto, se asoma al apuntar (`cubreJug`, como en `src/v21.js`).

## Armas argentinas (cuarta tanda)
- **Modelos:** la infantería argentina lleva Mannlicher M95, Steyr M1912 y Type 99; el jugador, Mannlicher y Steyr en todos los capítulos. Los uruguayos siguen con Mauser, C96 y BAR. Salen de `assets/models/gai/` con `MESHOPT=… node tools/armas_arg.cjs`, que escribe `assets/armas/`; `build.py` los une al resto. `arma3(k, fac)` elige la variante `_a`.
- **Disparos** (`tools/audio.py`): fusiles, pistolas y Type 99 usan el banco del proyecto (`src/v34_snd_data.js`, `src/v35_snd_data.js` y `assets/audio/processed/armas`), no Western Front. `TIRO.*.sndA` es el sonido argentino.

## Blindados, bayoneta y esqueleto de 34 huesos (cuarta tanda)
- **Sonido:** blindados, piezas navales, silbidos, rebotes, impactos en chapa, avión y carga salen del banco del proyecto. `tools/audio.py` admite mezclas `[(ruta, retraso ms, volumen, velocidad)…]`; el cañón naval es `Flak88Fire1` + `ex_big1` + `ex_far1`. De Western Front quedan cuatro, sin reemplazo en el banco: `galope`, `relincho`, `voces` y `alarma`.
- **Bayoneta** (`bayoneta3`, `tools/armas_arg.cjs`): empuñadura de `assets/models/weapons/bayoneta_cuchillo.glb`; vaina y tahalí por código. Cuelga del cinturón en la cadera izquierda, a plomo, y el muslo la empuja. La llevan `UNI.*.bay` (tropa argentina y uruguaya, no oficiales, médicos, Guardia ni civiles). Se dibuja a menos de 45 m.
- **Esqueleto:** de los 38 huesos del nivel 17 se sumaron once: `r*` giro del antebrazo, `g* f*` tres dedos en dos falanges, `i* j*` índice (el derecho queda estirado y se cierra hacia el gatillo al apuntar), `t*` pulgar y `mo` mochila con resorte. No se trajeron la segunda vértebra lumbar, la segunda falange del pulgar ni el hueso de la bayoneta. `partirManos` subdivide solo la malla de la mano para que los dedos doblen.

## Munición, bayoneta, cápsulas y casco de la lancha (quinta tanda)

- **Munición contada** (`45_ia.js`): `MUNI` es la dotación completa y `QUEDA` lo que le queda a cada rol al empezar el combate, además de lo cargado en el arma: fusilero 0 a 3 peines, médico 0 o 1, subfusil 1 o 2 cargadores (jefes 2 o 3), BAR 4 a 6, Type 99 3 a 5, pistola 1 o 2, ametralladora pesada 2 o 3 cintas. Los compañeros con nombre llevan 40 cartuchos de fusil. `dotar(e, total, lleno)`.
- **Reabastecerse:** el que queda seco va al cajón de su bando si hay uno a menos de 45 m (`MUN.surt`, cinco dotaciones por cajón, los pone `curar`), busca en un caído con la misma arma o recibe de un compañero. Con el último peine tira más espaciado.
- **Sin munición o casi** (`sinBalas`, `previene`, `arrastra`): el fusilero seco cala y carga si hay enemigo a menos de 30 m; con el último peine y el enemigo a menos de 20 m cala antes de quedar en cero; el que carga arrastra hasta tres fusileros cercanos con diez cartuchos o menos. Fusil ametrallador, ametralladora y oficiales sacan la pistola.
- **Combate a la bayoneta** (`ATQ`, `eligeAtq`, `golpea`): estocada, corta, a la cara, al vientre, de abajo hacia arriba, larga, finta, combinación con culatazo, y culatazo horizontal o vertical (al agachado). El que está de frente con fusil puede desviarla y contestar; la finta casi no se desvía. Contra el jugador atacan de a uno, con una pausa entre golpes. Clips del nivel 17 (`tools/nivel17.cjs`, que corrige la altura de las estocadas a la cara y al vientre). El jugador también cala sin munición de fusil, y el disparo pasa a ser la estocada.
- **Cápsulas por hueso** (`CAPSU`, `rayoGente` en `60_jugador.js`): 16 por soldado, con zonas de pierna, torso, cabeza y brazo. Las usan el jugador, la torreta y los NPC.
- **Casco de la lancha** (`CASCO`, `rayoBotes` en `85_mapas.js`): planchas en coordenadas del bote, así siguen el cabeceo. `rebota` (`45_ia.js`) desvía la bala en metal, y en piedra de refilón. La IA ve a través del casco (`ve`), pero no le entran las balas.

## Coberturas y ruinas (sexta tanda)

Diez piezas de una sola generación de Tripo (`assets/plancha/`, hechas con `tools/plancha.py`; originales en `recursos/ruinas/`): escombros, adoquines, carga, carro volcado, bolsas en arco, muebles, erizo, esquina y muro rotos, y silla. Comparten la textura `t42`. En `plancha.json`, `col` son las cajas de choque que siguen la forma y `cub` las coberturas que usa la IA; con `O.mod('r_…', x, y, z, giro, 1, { col: 1, cub: 1 })` se aplican solas. `TIPOR` (`20_mundo.js`) dice de qué material suena cada una. Los puestos de cobertura que quedan dentro de otra pieza se descartan en `hacerNav`.

## P-28 y bolsas de arena (séptima tanda)

`src/52_p28.js`. Las fuentes consultadas confirman los P-28 de la Guardia Metropolitana y el tambor lateral de 150 de la Reibel, pero no dan ficha técnica del vehículo: lo marcado con (e) es estimado.

- **Marcha:** cuatro cambios con pausa al pasar, 40 km/h de máxima (e), 0 a 30 km/h en 7,4 s y a 40 en 13,3 s. Marcha atrás 18 km/h. De 40 km/h frena en 13 m; si se suelta el acelerador rueda unos 34 m.
- **Dirección:** radio de giro (unos 5 m a paso lento, más abierto al ir rápido). No gira parado.
- **Suspensión:** el casco (`P.casco`) cuelga de resortes; ruedas delanteras, bogies y banda siguen el piso. Cabecea al frenar, se inclina en las curvas y se sacude con explosiones y choques.
- **Torreta a mano:** 32° por segundo (e), con arranque y freno: media vuelta en 5,7 s. La apuntan el artillero o el jugador manteniendo FUEGO; el círculo del HUD es la dirección real del cañón.
- **Munición:** tambor de 150, 12 tambores en total (e), 750 disparos por minuto (e), cambio en 5,5 s (e). Los P-28 de la computadora cambian tambor pero no agotan la reserva.
- **Dispersión:** crece con la velocidad, el giro de la torreta, el movimiento del casco y la ráfaga larga.
- **Rutas:** al recibir una ruta nueva, todo vehículo la empieza desde el primer punto (antes podía quedarse quieto).
- **Bolsas:** `r_bolsas` reemplaza todos los `parapeto` y `nido`. `nidoBolsas` arma cada nido con tres muros curvos.

## Equipo argentino (octava tanda)

`src/42_equipo.js`, piezas en `assets/equipo` y recursos en `recursos/equipo_argentino`.

- **Kits:** `KITS` tiene 29 variantes en nueve funciones (fusilero, subfusil, ametrallador, sirviente, dotación, oficial, oficial con subfusil, médico, radista). `ponerKit(e, funcion, variante)`; sin variante las reparte en ronda.
- **Ajuste:** `torsoDe` mide la malla del cuerpo. Las piezas blandas copian el perfil altura por altura y se curvan con la cintura; las rígidas se inclinan hasta apoyar. `AJU` guarda la curva y lo que se hunde cada una.
- **Correas:** se tienden por rayos sobre la tela y toman sus pesos de piel, así doblan con el cuerpo.
- **Huesos:** ocho del soldado y hasta cinco propios (`q0` a `q4`) que cuelgan como péndulos. La mochila va en `mo`.
- **Costo:** una malla por soldado, 1.200 triángulos en promedio a menos de 15 m, 450 más lejos; no se dibuja a más de 80 m.
- **Otros arreglos:** gorra y casco ya no se estiran cuerpo a tierra; en el capítulo 3 el P-28 propio no puede quedar inmovilizado.

## Equipo uruguayo, primera persona, HUD y final (novena tanda)

- **Kits uruguayos** (`src/42_equipo.js`, piezas en `assets/equipo_uru`, recursos en `recursos/equipo_uruguayo`): 38 variantes en doce funciones (`u_…`), también para la Guardia Republicana, la caballería y los tripulantes. `TINTE` guarda el cuero y la lona de cada ejército. `pelar` (`40_soldados.js`) saca al cargar la mochila, las bolsas y la pistolera inglesas que traían modeladas los cuerpos, y el correaje caqui pasa a cuero oscuro.
- **Armas en primera persona** (`src/35_manos.js`): material físico con relieve y metal de los modelos originales (`tools/armas_fp.py` → `assets/armas_fp`, `FPMAT`), reflejo del cielo de cada mapa (`reflejos`), vainas servidas y mangas más finas que dejan libre la mira.
- **Mauser C10/22**: pistola del jugador. Diez tiros, peine por arriba, 34 de daño. La infantería argentina conserva la Steyr.
- **Palacio**: sillas de frente a su escritorio; escritorios con hueco y cajones, mesas con patas.
- **Final** (`src/89_final.js`): el sargento se sienta, deja el subfusil, prende un cigarro y habla. La pose va en `e.es` (modo `escena` de `posar`). Después convida al oficial uruguayo, que trae una silla, se sienta y fuma con él. `tR`/`tL` llevan un punto de la mano a uno del mundo (el filtro a los labios, `BOCA_`; el fósforo a la brasa). Voces `i10` a `i16`; suspiro, fósforo y silla los sintetiza `tools/final_audio.py`.
- **HUD** (`src/80_ui.js`, `src/plantilla.html`): brújula con distancia, cartuchos dibujados, postura y cobertura, mira ligada a la dispersión, botones de 48 px como mínimo, tamaño, opacidad y modo zurdo.

## Originales de cerca, copia liviana de lejos
`src/23_cercania.js`. Los modelos pesados se dibujan enteros cerca de la cámara (26, 38 o 60 m según la calidad, más si son grandes) y pasan a la copia liviana donde ya no se distingue. La sombra la da siempre la copia liviana.

Soldados chilenos: `modelos/soldados_chile.bin` trae la malla completa de Tripo (de 77.000 a 115.000 triángulos por cuerpo) y dos texturas de 2048. La llevan los 1, 2 o 3 más cercanos, según la calidad. Se rehace con `python3 -I tools/soldados_chile.py DIR completo`.

Texturas: en calidad alta entran como vienen; en media y baja, las de más de 1024 se cargan a 1024 (`cabe()` en `src/21_originales.js`). El archivo no cambia.

Los GLB y `assets/originales.json` se rehacen con `python3 -I tools/sketchfab.py DIR originales`, con todos los modelos bajados en DIR.

Para alojarlo donde hay un tope de tamaño, `python3 -I tools/empaqueta.py SALIDA` arma una copia de `modelos/` un 20 % más liviana, con las mismas mallas y las texturas comprimidas sin pérdida. El artefacto usa esa copia, con `--chico`: texturas de hasta 1024 y los mapas de relieve, rugosidad y metal a la mitad.

## Luz, sombras y shaders
Todo en `src/22_luz.js`, sobre los materiales comunes de three r128 y sin pasadas de pantalla completa.

- **Sombras del sol:** un mapa que sigue a la cámara. Baja: sin sombras, solo la mancha bajo los pies. Media: 1024 px, 28 m alrededor, un cuadro por medio. Alta: 2048 px, 40 m, bordes más suaves. Si los cuadros pasan de 38 ms de forma sostenida, se apagan solas; vuelven al tocar «Calidad gráfica» o al reabrir el juego.
- **Bruma:** toma el color del sol si se mira hacia él, y hay una capa baja según la hora (`BRUMA`).
- **Revelado** (`GRADO`, en `src/00_base.js`): contraste, tono de luces y sombras y altas luces, igual para objetos, cielo, mar y humo.
- **Follaje** que se mece, también en su sombra; **agua** de río con ondas, reflejo del cielo y brillo del sol (`matRio`); nubes con volumen.
- Una malla nueva no necesita nada: `marcaLuz` revisa la escena cada 0,4 s. Con `malla.suelo = 1` recibe sombra pero no la da.

## Operación Formosa (segunda campaña)
Seis misiones que se eligen desde el menú. Operación Plata queda como estaba: solo comparten motor, soldados y armas.

- **Datos** (`src/12_formosa_datos.js`): campañas (`CAMPS`), misiones con fecha, protagonista y objetivos secundarios, y diálogos `k1a`…`k6r`.
- **Piezas** (`src/86_formosa_piezas.js`): facciones `gen`, `par` y `dis`; `franja(e)` y `cambiaBando(e, fac)`; árboles, ranchos, muelle, mangrullo, telégrafo, canoas (`canoa`, `subirCanoa`, `bajarCanoa`), tropa sentada en camiones (`subirCamion`, `bajarCamion`), ambulancia y remolque.
- **Mapas** (`src/87_formosa_mapas.js`): `mapaChaco(o)` arma el campo (río, barro, juncal, caminos, trincheras, monte) y `mapaPueblo(o)` las calles. Cada misión carga solo su mapa.
- **Guiones** (`src/91_formosa.js`): `tareas`, `cuida` (derrota si cae alguien), `secu` (objetivo secundario), `asalto` (cruce en canoa), `cierreF` (resumen final).
- **Cambios chicos en el motor:** `MUN.lento` (barro y agua frenan), `MUN.tapa` (el juncal oculta a quien va agachado), `MUN.hondo` (no se camina por el lecho del río) y `esArg` (varias facciones usan el armamento argentino).

- **Vickers paraguaya** (`src/47_vickers.js`, `tools/ametralladora.cjs`): `nidoMG` la usa para `par` y `dis`; los demás bandos siguen con la MG 08. El servidor se arrodilla del lado del cajón y guía la cinta.
- **Lancha de desembarco** (`src/52b_lancha.js`): casco, rampa con cables, timón, motor y afuste hechos por código; reemplaza `CAB.lancha` con las mismas medidas. `superMar(x, z)` da la altura del mar tal como se dibuja; `flotaLancha`, `pasoEstela` y `salpicaLancha` mueven el casco, la estela y los rociones.
- **Reparto de modelos** (`src/97f_reparto.js`): rincones armados (`RINCON`) y en qué mapa va cada uno (`REPARTO`). Si uno no encuentra lugar queda anotado en `MUN.repMal`.
- **Cráteres** (`src/52c_crateres.js`): hunden `MUN.alt` y parten la malla del suelo solo donde hace falta, con su mismo material y textura. Se agregan en `HOYOS[mapa] = [x, z, radio]`; reemplazan a los modelos `q_crater` y `q_crater2`, que quedan en `modelos/`.
- **Pies firmes** (`src/40d_tomas.js`): `zancada` mide el largo real del paso y `clavaPie` sostiene el pie apoyado en su lugar.
- **Camión** (`src/51_camion.js`): arma el modelo al arrancar y reemplaza `CAB.camion`, también en Operación Plata. `v.p.toldo.visible = false` lo deja sin lona.
- **Cañones** (`src/48_canon.js`, `tools/campana.cjs`): `piezaCanon(bando, x, z, yaw, o)` pone la pieza con apuntador, cargador y jefe; `o.pes` elige la pesada, `o.dest` da el blanco y `.tira(blanco, fn)` pide un disparo ya. `sitioCanon` va en el mapa, con bolsas y munición.
- **Alambre y erizos:** `alambre(O, x, z, giro, rollos)` no corta el paso, pero deja avanzar al 38 % (`pua`), a los soldados y al jugador. `erizo(O, x, z)` es cobertura de metal.
- Todos están como recurso en `recursos/formosa/`.

### Qué es histórico y qué no
- **Con fuente:** la Gendarmería de Línea existía en Formosa hasta 1938; el uniforme paraguayo verde ka'a; Mauser y Vickers en manos paraguayas.
- **Ficticio:** la guerra, la crisis política paraguaya, todos los personajes, las posiciones, la franja roja de los disidentes y el trazado de Formosa y Asunción. El palacio de Asunción aparece solo como silueta.
- **Sin confirmar:** qué regimiento de línea tenía a cargo la zona. Por eso el juego no nombra números de regimiento.
- **Aproximado:** las demás armas paraguayas usan los modelos que ya había en el proyecto, no réplicas exactas.

## La guerra de los Andes (tercera campaña, en construcción)
Hechas las misiones I a IV; la III, «Los hombres del fin del mundo» (Punta Arenas, lado chileno), está en `src/94p_magallanes.js`; «La estancia» (`src/94z_estancia.js`) quedó como episodio argentino aparte. Historia, decisiones, investigación con etiquetas y pruebas: `docs/andes/`. Autores de los modelos: `docs/CREDITOS_MODELOS.md`.

- **Código:** `src/13_andes_datos.js`, `src/92_andes_piezas.js`, `src/93_andes_mapas.js` y `src/94_andes.js`.
- **Barco:** queda quieto y se inclina el mar (`MUN.ext`, `MAREA`, `olaM`). `golpeDeMar(voz, fn)` barre la cubierta.
- **Decisiones** que pasan a la misión siguiente: `PROG.and`.

## Huesos de forma, arma blanca y vida de campaña
- **47 huesos** (eran 34): `mn` mandíbula; `s*` hombro, `q*` codo, `n*` cadera y `o*` rodilla, que giran la mitad que su articulación para que el doblez no se aplaste; `v*` y `w*` faldones de adelante y de atrás. Las mallas se subdividen en los dobleces (~2.800 triángulos por cuerpo).
- **188 clips** (eran 127), horneados con `tools/nivel17.cjs`: variantes de recarga, apoyos para apuntar, bípode, abastecimiento de la ametralladora, saltos de parapeto y el juego de sable. `reves`, `hachazo` y `zafra` son propios, escritos ahí mismo (`GOLPES`).
- **Arma blanca** (`src/44_blancas.js`): `arma: 'machete'` (con `brio`, distancia a la que carga), `o.mach` (fusilero con machete al cinto: lo saca cuando se queda seco; uno de cada cuatro fusileros `par` lo trae) y sable automático en los oficiales con pistola. `e.zafra = 1` los pone a cortar monte. `macheteros(n, x, z, va)` arma un grupo.
- **Actos** (`ponActo(e, k, o)` / `quitaActo(e)`): `prismaticos, cava, saco, saluda, fuma, mate, camilla, herido, opera`. Se cortan solos si aparece un enemigo; `mudo: 1` los deja fijos. `camilleros(...)` lleva a un herido y `yacente(...)` lo acuesta en un catre.
- **Mapas** (`src/88_formosa_vida.js`): `vidaF(O, misión)` reparte los doce objetos; `fogon`, `mesa` y `cajonM` (repone munición a los soldados), `ocupada`, `porteador`, `venia`.

## Cinemáticas (`src/83_cine.js`, `src/84_escenas_plata.js`)
- **Cámara:** `CINE.plano({ de, a | via | orbita | sigue, mira, mira2, lente, lente2, seg, curva, pulso, rollo, vaiven })`. `yield* CINE.toma({...})` además espera a que termine.
- **Montaje:** `yield* CINE.escena(guion, alTerminar)` pone franjas y el botón «Saltar escena» (tecla Enter). `alTerminar` deja a cada uno en su lugar, se salte o no. También `CINE.encadena`, `destello`, `rotulo` y `vel` (cámara lenta).
- **Actores:** `actor, mueve, va, gira, mira, habla(e, id, 'explica' | 'firme' | 'duda'), asiente, pitada`.
- **Avance como datos:** `CINE.secuencia([...])`. Ejemplo en `tools/guiones/ejemplo.js`.
- **Video:** `node tools/graba_cine.cjs --cap 3 --hasta 78 --sal blanco.mp4` graba cuadro por cuadro con voces y efectos. No graba los bucles de ambiente (motores, viento, lluvia).
- **Escenas:** prólogo (río, bodega, charla con Molina, alarma), Blanco y el mapa (capítulo III) y Blanco en la calle (capítulo IV). El mapa y el plan de retardo son ficticios.
- **Pose `suelo`:** `e.suelo = 1` con modo `sent` sienta a un herido en el piso.
