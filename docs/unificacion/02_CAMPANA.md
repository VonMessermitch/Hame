# 02 · CAMPAÑA UNIFICADA DE AETHRION — Fase 0 (solo lectura)

Estado: diagnóstico y propuesta. No se tocó código, HTML ni docs de canon. No se hizo commit.

**Cómo leer las marcas**
- **[V]** verificado leyendo código o documentación del repo (cito archivo).
- **[I]** inferido: hipótesis razonada que hay que confirmar jugando o con una prueba.
- **[P]** propuesta de diseño mía; no es canon hasta que lo apruebes.
- **[canon]** ya está fijado en README §4/§8 o en `docs/*.md`.

**Alcance real de la verificación:** leí README (§1–§8 y el historial v16→v52), `docs/AETHRION_BESTIARIO_BIBLIA_MILITAR.md`, `EISENMARK_FACCION.md`, `EISENMARK_TOKOVSKY_SPEC.md`, `PRAGA_KORUNA_IV.md`, `BLACK_SKY_BIBLIA.md`, `CAPITULO_21-1_FASE_I/II.md`, `DOCUMENTATION/*.md` y los fragmentos de código citados. **No ejecuté el juego ni las pruebas**: los estados de «prueba» son los que declaran los documentos.

**Hallazgo previo importante:** en el repo no existe un mapa del mundo ni un documento de continentes. Lo que hay son biomas/regiones (`iron-v1-demo/ai/environment/climate.js`: varend, orm, cordillera de las Cuatro Coronas, serevan, eirhama, namar), etnias (`culture.js`) y las naciones de la biblia §13. «Continente de Vardenia» no es un término del canon: Vardenia es una **nación-federación** (§13.8). Ver §4.

---

## 1. Tabla de todos los niveles y misiones existentes

`id` = valor interno de `level` / `<option value>` del menú. El menú numera en romanos y **salta el XVI** (el id 16 es «XV», el id 17 es «XVII») [V `Sombras…V.GAI.1.0.html`, opciones del selector].

| id | Título en el menú | Jugás como | Año | Lugar | Mecánicas principales | Estado |
|---|---|---|---|---|---|---|
| 1 | I · La Grieta de Tebas | Oberleutnant Kovač, Jäger de la Corona; Funker Adler; «8.º de Eisenmark» [V original_v15.html, IST] | 1909 | Campamento avanzado y cámara del portal, Tebas | Arcade: melé, puntuación, doble salto y «flotar» disparando en el aire, portal, obeliscos, teniente y escuadra de 3 | Original v15, sin cambios. Cinemática de 14 s con textos de 1909 [V] |
| 2 | II · La Trinchera + Jefe | ídem | 1909 | Trinchera | 3 oleadas de «orcos», jefe MECHA-ORCO Gorgrim | Original [V] |
| 3 | III · Mazmorra de Stalingrado | ídem | 1909 | Puestos y plaza | 3 puestos, jefe MECHA-VERDUGO | Original [V] |
| 4 | IV · Puerto Oriental (MG 08) | ídem | 1909 | Puerto | 3 oleadas, MG 08 fija | Original [V] |
| 5 | V · La Casa Pávlov | ídem | 1909 | Casa fortificada | Radio y bombarderos, MG 08 en ventana, 3 oleadas | Original [V] |
| 6 | VI · La Encrucijada (pelotón) | ídem | 1909 | Cruce de caminos | 3 emboscadas en barricadas, asedio final | Original; el texto de cierre dice «Fin de la campaña» [V original_v15.html:926] |
| 7 | VII · La Ruta Verde | ídem | 1909 | Ruta selvática | Convoy y saurio («T-Rex») | Mejorado en v18 [V README v18] |
| 8 | VIII · Qal'at al-Nasr | ídem + Teniente Hollenstein, capitán Slando, cmdte. Reinhardt | 1909 | Fuerte | Guarnición viva con muerte permanente, búnkeres, cañones Krupp, polvorín, detonación, avance blindado, cinemáticas | Rehecho en v16; el más completo del bloque Nilo [V README v16] |
| 9 | IX · Operación Tres Coronas — El Cerco de Vargenkreuz | Kovač + Hollenstein [V v17.js:466] | El menú lo agrupa en «Nilo 1909»; v20 le pone uniformes de 1922 [V v26.js:481; README v20] | Trincheras San Gregor → Granja Kessel → Llanura de Argentum → Bosque de Tannen → Puente del Cuervo → Estación Vargenkreuz → Fortaleza de las Tres Coronas → Ruinas | 6 fases con checkpoint, húsares Argentum, cañón de campaña, ariete y torre de asedio, resonadores y jefe Coloso; objetivos estilo LX | Probado en v39 (`nf.js`); no reprobado en V.GAI [V README §5] |
| 10 | X · Crónicas de Hierro — El incendio de Alejandría (Op. Tridente de Acero) | Gefreiter Kasimir Wolff, Sturmtruppe de Eisenmark; Hauptmann Reuss; Sanitäter Brenner | 1922 | Costa → trincheras → desierto → minas de Khazrul → explanada → refinería y puerto | Infiltración con detección, trincheras, mecanizados, minas con mecanismos, carga de catafractos, refinería con jefe Guardián | Probado en v39 (`nf.js`) [V README §5, v19] |
| 11 («0») | 0 · Campamento Tokovsky — Instrucción | Recluta Kasimir Wolff; sargento Koller | 1922 | Distrito militar de Tokovsky | 8 ejercicios + 9 estaciones v50 (truppen, doktrin, verband, pionier, mg, moerser, panzer, reiter, draken), cuerpo a tierra, coberturas, tanqueta, caballos, escuadra con órdenes | Completo, con recorrido real declarado en v50.13; ver problemas P1–P3 [V EISENMARK_TOKOVSKY_SPEC.md] |
| 12 | XI · Operación Cielo de Acero | Sgto. Brandner, Hauptmann Adler, Weiss (aviadores del cepelín «Kaiser») | 1922 | Base de Falkenhorst → cielo → ciudad industrial | Cepelín caminable de 44 m, torretas MG 08, cazas, dracos y dragón de guerra, bombardeo por suelo de cristal, derribo, caída en paracaídas | Completo (v23/v24) [V] |
| 13 | XII · Los que quedaron atrás | Los mismos aviadores, solo con pistola Lugy | 1922 | Territorio del Principado de Praga | Sigilo en bosque, granero, asalto a granja, armas enemigas, puente y búnkeres, demolición con cronómetro, interrogatorio y huida en camión | Completo; mejorado en v27 [V] |
| 14 | XIII · El último bastión | Fritz Hell, artillero, 3.er Rgto. de Infantería Blindada; Brenner, Otto, Keller; teniente Arnim | 1922 | Ciudad bombardeada → Palacio Real | Tanque conducible con cañón y MG, antitanques, emboscada, dragón, abandonar vehículo, urbano a pie en 3 sectores, palacio, izar bandera | Completo; interiores arreglados en v50 [V] |
| 15 | XIV · El fiordo de los condenados | Matthias Kern, marinero de 2.ª, torpedera B-17 «Wolfszahn» | 1922 | Kaltfjord, Frente Septentrional | Naval: puestos 1–5, daños por componente, incendio e inundación, torpedos, Flak, acorazado ZH-01 de 12 sectores, rescates | Completo; ampliado en v29/v30 [V] |
| 16 | XV · Operación Nachtfall | Fuerzas Aerotransportadas de Eisenmark | 1922 | Base de cepelines → salto → Taikin (Zheng-Hua) | Salto interactivo, reagrupar paracaidistas, sigilo con reflectores, 3 antiaéreas, segunda ola, ciudad | Completo [V] |
| 17 | XVII · Golfo de Hierro — El viento no lleva nombres | 2.º Rgto. de Infantería Fronteriza de Volskaya; teniente Varsk | 18-sep-1922 | Golfo de Karskaya, Karsk → Orlov | 6 fases con checkpoint, guarnición de 22 en las Tres Cruces, antitanque AT-18, 9 oleadas, tanques | Completo; v50.2–50.7 [V] |
| 18 | XVIII · Operación Martillo de Nieve | 12.º Rgto. de Infantería de Campo y FRUST (Volskaya) | 22-ene-1923 | Varnholt / Falkenbrück | 7 actos, tractores con obuses, V-19 contra grifos, ciudad | Recorrido 7/7 verificado con Playwright; queda cola de oleadas `N18.q` y arnés que solo mide flujo [V README §5–§6] |
| 19 | XIX · Operación Rompeolas | Oberleutnant Brandt, 4.º Sturmregiment; Gral. Hanno Varrek (Veyrn) | 1922 | Karsk (mismo mapa que 17, al revés) | 6 fases estilo CoD1 sin escuadra controlable, órdenes de oficial, «¡Al suelo!» real, 2 secundarios | Escrita; recorrido completo declarado pendiente en v50 [V DOCUMENTATION/LEVEL_MISSION_AUDIT.md, v50/README.md] |
| 20 | XX · Bastión de Hierro | Hauptmann Lindemann; Gral. León Belnóvar (Veyrn) | 1923 | Varnholt (mismo mapa que 18) | 6 fases defensivas con grifos aliados, 2 secundarios | Ídem 19 [V] |
| 21 | XXI · Operación Las Dos Lunas — El Último Muelle | Infantes de marina de Veyrn, sgto. Hallmann [V varesk_two_moons_vgai.js, cabecera] | 1922 | Puerto de Varesk | 8 actos, bayoneta, Panzerfaust propio, morteros por radio, extracción en camión, evento aéreo | 26/26 en `varesk_recorrido.mjs` (sandbox); interior no recorrido a pie [V TEST_RESULTS §6] |
| 21/1 | Capítulo 21/1 · Varesk sitiada | Ídem | 1922 | Varesk | Ciudad viva: 16 documentos, civiles que huyen, puesto de socorro, 4 sucesos mayores, secundarios con consecuencia | Fase I y II entregadas; faltan 13 sonidos [V CAPITULO_21-1_*.md, C211_AUDIO_FALTANTE.md] |
| 22 | Operación Koruna IV — El reino bajo la corona | Teniente Tomáš Kordek, cuatro comandos alpinos de Praga | 1922 | Cordillera de las Cuatro Coronas, Kor-Draun | 9 sectores, incursión y extracción en cavernas, percepción por vibración, constructos, Drakhar, Mariscal en 4 fases, cuaderno, 3 finales | Final A probado; finales B y C y fase 3 del jefe sin probar; plano de G y de la retirada con errores [V PRAGA_KORUNA_IV.md §6] |
| modo | Battlefield / Conquista (`CQ50`) | Volskaya o Veyrn | 1922–23 | Mapas de 17 y 18 | Banderas A–E, tickets, dos ejércitos de bots, vehículos VEH32, clases, reaparición | v50.9; no re-ejecutado en la ronda 2 [V conquista_v50.js, TOKOVSKY_SPEC] |
| modo | Operation Black Sky | Bots individuales (hasta 30), 16 por defecto | noche de la evacuación, 1922 | Mapa de Varesk | Battle royale: zepelín, salto, paracaídas, cerco (La Fractura), botín mínimo | Fases 0–2 hechas; 3–10 pendientes (criaturas, ámbar, resurgimiento, tranvía, caballos, extracción) [V BLACK_SKY_BIBLIA.md §7] |
| build | V.C.1.0 (`vc/`) | — | — | — | Solo filtra el menú: Tokovsky + Battlefield | Edición liviana [V vc_menu.js] |
| demo | Iron Front, Iron v1, Las Dos Lunas (demo), v52 | — | — | — | Demos de armas, del motor cognitivo y del nivel XXI | Fuera de la campaña |

---

## 2. Orden de campaña unificado propuesto

**Principio:** una sola línea de Okrim que se rompe y se recompone. Cada misión mantiene su protagonista (estructura tipo CoD1/MOHAA: soldados distintos, un hilo común). Las fechas se muestran en cada tarjeta de misión; el orden es **narrativo, no cronológico** (la memoria de Okrim no es lineal: ver §3). Esto evita tocar canon de fechas (Varesk 1922, Martillo 1923, Koruna IV 1922).

### Reglas transversales para todas las misiones (del encargo «G»)
- Cada fase se repite sola; si falla, se reintenta la fase, no la misión [V ya vigente en IX, X, XI, 21 y EIS50 `retry`].
- Cinemáticas cortas (≤ 8 s por plano agrupado), saltables con botón, Intro o Espacio; la pulsación sobrante no salta la siguiente [V v16 README; `missions_fix_v50` ignora repeticiones y los primeros 0,7 s].
- Sin teletransportes: sectores unidos por accesos físicos (alambrada, brecha, puerta, boca de mina, puente). El único salto declarado es el selector EJERCICIO del menú de Tokovsky [V TOKOVSKY_SPEC §3].
- Objetivo siempre con marcador en brújula. Hoy hay **cinco canales** de objetivo (ver P2); unificar en uno.
- Final con estadísticas: bajas propias/causadas, tiempo, secundarios, reintentos. Ya existe en 21 y en `EIS50.report()`; falta en 1–8 y 17–20.

### Actos

| Acto | Misiones (ids) | Protagonista | Fecha en pantalla | Idea del acto |
|---|---|---|---|---|
| **0 · PRÓLOGO — Memorias de Okrim** | P1–P9 = ids 1–9 | Okrim (en la memoria: «Kovač») | 1909–1910 | Arcade reencuadrado como recuerdo roto. Ver §3 |
| **I · La Marca** | M0 id 11, M1 id 10 | Recluta/Gefreiter Wolff | otoño 1922 | De la instrucción al primer fuego |
| **II · El cielo y el hierro** | id 12, 13, 14 | Aviadores del Kaiser; luego Hell | 1922 | Eisenmark contra Praga: aire, tras las líneas, tanques, urbano |
| **III · El frente del norte** | id 15, 16 | Kern; aerotransportados | 1922 | Eisenmark contra Zheng-Hua: naval y asalto aéreo |
| **IV · Volskaya y Veyrn, dos caras** | 17 → 19 → 18 → 20 | Volskaya / Veyrn alternados | sep-1922 y ene-1923 | Cada mapa se juega desde los dos bandos |
| **V · El último muelle** | 21 + 21/1 | Veyrn, Hallmann | 1922 | La Fractura abre el cielo |
| **VI · La cuarta corona** | 22 | Kordek | 1922 | Orun, el Aether y por qué se rasga el cielo |
| **Operaciones libres** | Battlefield, Black Sky | Cualquiera | — | Se desbloquean al terminar el acto VI |

### Puentes narrativos y qué reescribir de cada misión

Cada puente es una **pantalla de Okrim de ≤ 15 s** (texto + voz, el jugador conserva el menú) y la tarjeta de fecha/lugar. «Reescribir» = lo mínimo para que cuadre con el canon.

| De → a | Puente (voz de Okrim, idea) | Qué hay que reescribir |
|---|---|---|
| Inicio → P1 (id 1) | «Escribo esto cuando el cielo ya se abrió otra vez. Para entender hay que volver a la primera grieta.» | Reemplazar la cinemática IST de 5 textos (`original_v15.html:594`) por la versión de §3. Cambiar nombres reales: Tebas, Heliópolis, Egipto, Jedivato, «Imperio Austrohúngaro/Dampfpanzer» según §4. Mantener «8.º de Eisenmark» (ya está en el texto original) |
| P1 → P2 | «No recuerdo la marcha. Un corte, y ya estaba en la trinchera.» | Convertir el «salto de la nada» en desgarro explícito; **orco → ghârn** (id `orcoH` = ghârn guerrero, `orcoE` = ghârn veterano, `trasgo` = kirrik; biblia §17.1). Los ids de código no se tocan, solo el texto al jugador. MECHA-ORCO Gorgrim → «Gorgrim, ghârn en armazón de vapor» (ingeniería drunvak, biblia §5.2) |
| P2 → P3 | «Bajo tierra la memoria se parte en capas.» | Retitular «Mazmorra de Stalingrado» (nombre real). MECHA-VERDUGO igual que arriba. Puestos de «orcos» → ghârn y drunvak |
| P3 → P4 | «Salimos por el agua. El agua recuerda mejor que yo.» | Retitular «Puerto Oriental» con topónimo del río (§4). Mantener la MG 08 |
| P4 → P5 | «Una casa. Una radio. Los aviones llegaron de noche.» | Retitular «Casa Pávlov» (nombre real). Los bombarderos son de la Coalición o de los Hierofantes: decidir (ver P11) |
| P5 → P6 | «Éramos veinte. En el cruce contamos once.» | Cambiar el cierre «Fin de la campaña» (`original_v15.html:926`) por «El recuerdo sigue» y encadenar al 7 |
| P6 → P7 | «La selva no distingue banderas.» | Saurio «T-Rex» → saurio relicto (RP en la Clave de Nerath). Encaja con la selva de Vardenia |
| P7 → P8 | «Qal'at al-Nasr. Aquí el recuerdo es de piedra y no se corrige.» | Conservar el nombre del fuerte [canon]. Es la misión mejor construida: tocar solo textos |
| P8 → P9 | «Detonamos el polvorín y el velo se movió. Volvimos al norte.» | Resolver P11 (uniformes 1922 en el IX). El Coloso y los resonadores pasan a ser un **eco de Orun** (constructo CO): se paga en el acto VI |
| P9 → M0 | «Nueve años. Después el barro de Tokovsky: un recluta con mi mismo apellido de papeles.» | Quitar «PRÓLOGO · EISENMARK 1922» del menú (el prólogo pasa a ser el Acto 0). Tokovsky queda como «0 · Instrucción» |
| M0 → M1 (id 10) | «Wolff salió de Tokovsky sabiendo marchar. No sabía nada más.» | Retitular «El incendio de Alejandría» (nombre real) y ubicar la refinería en un puerto ultramarino de Vardenia ocupado por la Coalición (§4). Verificar que `NMX` (renombra Kovač→Wolff en niveles 10–11, `v19.js:259`) no choque con la nueva voz |
| M1 → id 12 | «Del desierto al cielo: un cepelín que llaman Kaiser.» | Ninguno mayor. Tomar «Kaiser» solo como clase de cepelín [canon EISENMARK §14.3] |
| 12 → 13 → 14 | Continuidad ya escrita: el menú deja seleccionada la 13 al terminar la 12 [V README v25] | XIII: «Palacio Real», «bandera» y «Pragendorf» chocan con canon de Praga (ver P12) |
| 14 → 15 | «Otro frente, otro mar. Tres días después.» | Ninguno: Zheng-Hua ya es canon enemigo de la Marca |
| 15 → 16 | El XV parte de la base de cepelines del XI [V v30]. Puente corto | Ninguno |
| 16 → 17 | «Mientras Eisenmark saltaba sobre Taikin, otro ejército se desangraba en un golfo.» | Asegurar que el 17 muestra fecha (18-sep-1922) y bloque (Volskaya, asociada, no integrante de la Alianza) |
| 17 → 19 | «Del otro lado de la niebla, los que desembarcaron.» | Rompeolas debe arrancar donde termina Golfo (mismo mapa). Sin escuadra controlable (ya) |
| 19 → 18 → 20 | «Enero. La nieve cubre lo que no quise recordar.» | Martillo/Bastión: fecha 1923 en tarjeta; ya es [canon] |
| 20 → 21 | «Y la noche que se abrió el cielo.» | **Fecha de Varesk fuera de orden** (1922): se justifica con la memoria no lineal de Okrim, sin cambiar canon |
| 21 ↔ 21/1 | Un solo capítulo en dos capas | Convertir 21/1 en la versión por defecto del 21 (hoy son HTML separados) |
| 21 → 22 | «Supe por qué después, bajo una montaña.» | Koruna IV: sin cambios de canon; añadir que el Corazón de Orun resuena con los desgarros [abierto en la biblia §11.2, hay que aprobarlo] |
| 22 → modos | Epílogo: Okrim escribe la última página | Battlefield y Black Sky pasan a «Operaciones libres»; Black Sky ya parte de «la noche de la Fractura» [V BLACK_SKY_BIBLIA §2] |

**Ajustes de «Continuar campaña»** (necesarios): la función `next()` del menú solo conoce `tokovsky21 → cielo23 → quedaron25 → bastion26 → fiordo28 → nachtfall30 → golfo32 → '18'`; no incluye 19, 20, 21, 22 ni el prólogo [V v26.js:485]. Además cada misión guarda su propia clave en `localStorage` (tokovsky21, cielo23, doslunas21, etc.): conviene un único esquema `aethrion.campana.v1` con acto, misión, fase y secundarios.

---

## 3. El prólogo de Okrim

### Qué es
Los capítulos del Nilo (ids 1–9) son **las memorias de Okrim**, soldado y luego cronista, escritas más tarde. No son «el pasado del juego»: son un testimonio dañado. Los **desgarros del velo** (el Cisma del Velo del texto original [V original_v15.html:54]) son los momentos en que el relato se corta, se contradice o se corrige solo.

### Identidad [P, decisión tuya]
- **Opción A (recomendada):** Okrim es el nombre real; «Kovač» es el nombre de los papeles del Ejército. El juego ya hace reemplazos de nombre por nivel con `NMX` (`v19.js:259`), así que cambiar «Oberleutnant Kovač» → «Okrim» en el Acto 0 es una función de pocas líneas. En Tokovsky el oficial «Oberleutnant Kovač» (estación `moerser`) sería el mismo hombre trece años después, ya veterano.
- Opción B: Okrim es otro soldado de la compañía de Kovač que cuenta lo que vio. Cuesta menos canon, pierde el eje del arco.

### Estructura (9 memorias = ids 1–9)
Cada memoria abre con una **página de Okrim** (≤ 12 s, saltable), se juega la misión, y cierra con **una línea que contradice lo jugado**. Los desgarros se muestran en el juego con tres efectos baratos, que ya existen en el motor: viñeta y aberración en el post-proceso (efectos de pantalla de v39), corte del audio (`nz18`/filtro lowpass de la cinemática del tren) y cambio breve del texto del HUD.

| Memoria | Mapa | Función narrativa | Desgarro tipo |
|---|---|---|---|
| P1 La grieta | id 1 | El comienzo, demasiado nítido | El nombre del lugar cambia a media frase |
| P2 La trinchera | id 2 | «No recuerdo cómo llegué» | Salto de continuidad: el jugador aparece ya en el parapeto |
| P3 Bajo tierra | id 3 | Capas | El pasillo se repite una vez |
| P4 El agua | id 4 | Okrim recuerda mejor lo que huele que lo que ve | El audio se hunde |
| P5 La casa | id 5 | Asedio íntimo | Un compañero con dos nombres |
| P6 El cruce | id 6 | Contabilidad de muertos | El conteo del HUD no cuadra con la voz |
| P7 La ruta verde | id 7 | Selva y saurio | Okrim admite que «inventó» al animal |
| P8 Qal'at al-Nasr | id 8 | El recuerdo de piedra | Único tramo sin desgarros: lo que se vio es verdad |
| P9 Vargenkreuz | id 9 | Retirada al norte | El Coloso hace sonar algo que Okrim oirá en Koruna |

### Voz (estilo del narrador de Metro 2033, en rioplatense)
- Primera persona, presente y pasado mezclados cuando el recuerdo se quiebra.
- Introspectiva: cada escena termina en una duda moral o sensorial, no en un chiste.
- Frases cortas, olor y sonido antes que descripción. Los números (muertos, metros, horas) aparecen y se corrigen.
- Los desgarros se marcan con `[ … ]`, repeticiones y tachados. Nunca explican; confirman o contradicen.
- Vocabulario de Aethrion: dos soles (Aster, Eiren), dos lunas (Auralis, Veyra), Era del Hacedor, santos (Ogmar, Corvus, Vesna), ghârn/kirrik, **sin** «Dios», «Jesucristo» (el Hijo es Crist) ni países reales salvo lo que el propio Okrim diga mal.
- Cuidado con las voces: Kokoro ya está integrado; las páginas se pueden pasar por `tools/voz/guion.json`.

### Fragmentos de ejemplo (texto de juego, listos para pulir)

**1 · Apertura de P1 (la grieta)**
> Me llamo Okrim. Eso creo.
> En los papeles dice Kovač, Oberleutnant, Jäger de la Corona. Los papeles también decían que el Nilo es un río. Hoy sé que ese nombre no existe, que lo trajeron los mapas del Imperio y que nadie lo corrigió porque nadie volvió para hacerlo.
> Había dos soles sobre la grieta. Uno rojo, uno blanco. Lo recuerdo bien porque me ardieron los ojos. [ … ] No: era de noche. Era de noche y había dos lunas, y la grieta las partía por la mitad.
> Adler me dijo por radio: «Enciendan los obeliscos». Yo dije que sí. Todavía no sé si dije que sí.

**2 · P2, la trinchera «de la nada»**
> Hay una trinchera. Hay barro hasta la rodilla y un cabo que me dice «ya están llegando». No hay camino hasta ella. Busco el camino en la cabeza y no lo encuentro: hay una costura, una raya blanca, y del otro lado ya estoy ahí, con el fusil caliente.
> Vienen los ghârn. [ … ] En ese momento yo decía orcos. Todos los decíamos. Hacía falta una palabra corta para lo que se nos acercaba a la alambrada con un canto que no era grito. Hoy sé que cantaban a sus muertos, y que nosotros éramos el motivo.
> Después apareció el armazón de vapor con Gorgrim adentro. Me acuerdo del ruido: una olla gigante hirviendo con un hombre llorando por dentro.

**3 · Un desgarro puro (entre P7 y P8; el río recupera su nombre)**
> Dije «Nilo». ━━ DESGARRO ━━
> El Karanwa. Se llama Karanwa. Corre desde la selva hasta el mar por una tierra que el Imperio llamó desierto porque nunca le preguntó a la lluvia. Los de las riberas lo llaman «el que no olvida». Yo lo cruzé de noche en una barcaza con tres muertos que ya no tenían nombre, y se los di al agua.
> [ … ] Si el río no olvida, ¿por qué yo sí?
> Adler dice que seguimos. Yo miro la orilla: hay un fuerte, hay un portal, y hay otra orilla detrás con el mismo fuerte y el mismo portal. Elijo la primera. Es la que duele menos.

### Cómo adaptar «la primera misión y su cinemática» a Eisenmark sin romper canon
La cinemática original (5 textos IST, 14 s, `original_v15.html:594`) dice: «Imperio Austrohúngaro … Dampfpanzer … Hechtgrau … Jäger de la Corona y el 8.º de Eisenmark». El canon está en tensión consigo mismo [V]:
- README §4 y biblia §15: la Crónica del Nilo 1909 es **Austria-Hungría contra los Hierofantes** [canon].
- `EISENMARK_FACCION.md` línea 10: «La Marca no combate en el Nilo de 1909» [canon].
- El texto original y los assets (`uniform_hechtgrau_1909`) ya meten a Eisenmark en 1909 [V].

**Salida [P]:** el 8.º Regimiento de la Marca está **adscripto** a un cuerpo expedicionario del Imperio (la Marca como Estado no declara la guerra; un regimiento prestado sí aparece en el frente). La memoria de Okrim «tiñe» todo de hechtgrau por contaminación del desgarro, y la cinemática nueva muestra a los dos: águila bicéfala en el estandarte, uniforme gris azulado en la tropa. Esto requiere **una línea de edición** en `EISENMARK_FACCION.md` §0 (no la hice, es canon): «La Marca no combate **como Estado** en el Nilo; el 8.º Regimiento fue adscripto al cuerpo expedicionario».

---

## 4. El Nilo reubicado

### Propuesta [P]
- **Río:** **el Karanwa** («el que no olvida» en la lengua de las riberas).
- **Región:** **Riberas ultramarinas de Vardenia**, bajo el protectorado del **Rajato de Karanwa**. Reemplaza a «Egipto» y «Jedivato».
- **Tebas** → **Tembara**; **Heliópolis** → **Heliora**; **Alejandría** (misión X) → **Alhemara**; **Qal'at al-Nasr** se queda (es [canon] y aparece en README §4 y biblia §11.2).
- **«Nilo»** sobrevive como **exónimo**: es el nombre que dan los mapas del Imperio austrohúngaro. Así «Crónica del Nilo» y «Sombras sobre el Nilo» siguen siendo canon (título), y Okrim lo corrige en el desgarro.

### Justificación
1. **El canon dice que Vardenia tiene la parte fluvial.** Biblia §13.8: federación de tres naciones: selva varendi (núcleo), **riberas** (flota fluvial y comercio de especias) y **costa** (marina oceánica y colonias). `culture.js`: «madera, especias, navegación fluvial» [V]. Un río grande que atraviesa países pertenece al bloque «riberas».
2. **Vardenia es neutral en 1922 porque «su guerra está en ultramar»** (biblia §13.8). Eso permite ubicar un territorio **ultramarino** y árido sin cambiar el bioma varend (selva tropical). El clima de `climate.js` no tiene desierto [V: seis biomas, ninguno árido]; es mejor **no inventar un bioma nuevo** y declarar que el valle seco es colonial/ultramarino.
3. **La selva está al lado.** El saurio de la Ruta Verde (VII) y los dragones forestales de la fauna varend [V `climate.js`] encajan en la cabecera del río.
4. **Mantiene la neutralidad.** En 1909 es un territorio protegido invadido por un imperio; en 1922 (misión X) es un puerto vardenio **ocupado por la Coalición** (refinería de aetherita), y Eisenmark lo ataca. No hay que declarar a Vardenia beligerante.
5. **Cuadra con la gente.** Hay costumbres de `culture.js` que sirven tal cual: «mercados flotantes», «respeto al río», «culto a los antepasados dentro de la Fe». Las etnias namarí/varendi dan los nombres locales.

**Límites honestos:** (a) no hay mapa del mundo en el repo, así que «continente de Vardenia» queda sin respaldo; propongo **no inventarlo** y hablar de «ultramar de Vardenia» [P]; (b) la geografía fina (distancias, fronteras) la tenés que aprobar vos; (c) las arquitecturas en el código son de adobe, cúpulas, palmeras y mezquita (`casa_nilo`, `palmera_datilera`, `mezquita` en `CATALOGO_PIEZAS.md`); la Fe del Hacedor no es islam, así que la «mezquita» pasa a ser **templo del Hacedor de cúpula** [V/P].

---

## 5. Problemas de diseño y propuestas

### Errores que vio el usuario como jugador

**P1 · Choques de NPC en la estación al bajar del tren (campamento de entrenamiento)**
- Qué sé [V `src/v21.js`]: el andén es una losa de 70×6 m con `step:true` (x −50…20, z 39…45) con la estación de 10×5 m pegada al norte (x −43…−33, z 33,5…38,5); en la cinemática `cineIntro11` se crean **6 reclutas** a z=44–45, y a los 3,2 s se les da `tgt` hacia (X−8+i·2,6, 39,5) con `navMove`. A la vez Koller recibe `tgt=[X−17, 38.4]` y el jugador está en `(X−15, 38.5)`: **el objetivo de Koller está a 2 m del jugador y los reclutas convergen sobre esa misma franja de 6 m**. Al final de la cinemática, los 6 reclutas reciben un nuevo `tgt` hacia (X−40…−25, −30…−28) y tienen que rodear la estación.
- `navMove` solo hace `resolve(p,.45)` contra obstáculos; la separación entre NPC existe en v22 (`sepList22`) pero **solo para `GAR/allies/officer/MED`**, no para `NPC11` (verificar `v22.js:26`). El antiatasco de v22 `npcUpd11` solo corre si hay `n.tgt`.
- Causa probable [I]: congestión por tres factores: (1) 6 reclutas + Koller + oficial (`AMB11.off` en (X−30,40), dentro de la franja del andén) + jugador en una franja de 6 m, (2) puntos de destino casi coincidentes, (3) puerta de `doors_vgai` `l11_sta_door` en (X−38, 38.6) justo en la cara sur de la estación, por donde pasan los reclutas: el módulo `v50/doors_all_v50.js:506` además recorre `NPC11` para abrir/cerrar puertas. Las 5 puertas de vGAI en el nivel 11 **no coinciden con edificios reales** según el propio TOKOVSKY_SPEC §1 (nota sobre `l11_bunk_door`).
- Solución [P]: (a) dar a cada recluta un destino único con 3 m de separación y esperar a que el jugador despeje la franja; (b) mover `AMB11.off` y la puerta `l11_sta_door` fuera del eje de paso; (c) sumar `NPC11` a `sepList22`; (d) prueba de regresión: 20 repeticiones de `cineIntro11` y contar atascos de `n.sk` > 2,4 s. Hay que **reproducirlo** primero: no lo corrí.

**P2 · Es difícil encontrar los objetivos y cumplirlos**
Hay **cinco canales distintos** de objetivo y la brújula elige entre ellos con un orden fijo [V `hud_compass_vgai.js:131–160`]:
1. `L9.obj` (lo escriben `obj9`, `obj11`, `obj21`, KD `obj`), 2. `N19.obj`, 3. `N20.obj`, 4. la lista `OB` (el objetivo no completado más cercano), 5. **el enemigo vivo más cercano**.
- Consecuencia [V + I]: si un módulo no escribe `L9.obj` (por ejemplo un interludio de EIS50 con `L11.ph=100+n` o una estación sin `objA`), la brújula muestra «OBJ» apuntando a un enemigo cualquiera. El jugador ve un marcador que no es un objetivo.
- El HUD está documentado «niveles 1–20» [V HUD_COMPASS_AUDIT.md]; el nivel 22 usa su propio HUD y el 21 cae en el camino `L9`.
- El texto del objetivo (`#obj`) lo escribe cada módulo con su propio formato («I · Seguí al sargento Koller», «OBJ · 120 m · 45° NE»).
- Las estaciones v50 sumaron 15–18 minutos de ejercicios secundarios entre las fases originales, así que el hilo se pierde [V TOKOVSKY_SPEC].
- Solución [P]: un único `OBJ.set({id, texto, punto, tipo, secundario})` y un solo lector en la brújula; **eliminar el fallback al enemigo más cercano** (mostrar «sin objetivo» o la última orden); badge «PRINCIPAL/SECUNDARIO»; resumen de objetivos en pausa; icono de «aquí es» que se enciende al entrar en el radio.

**P3 · «Todo lo de Eisenmark en el campamento»**
- Qué sé [V]: el campamento acumula el tutorial original (8 fases), **9 estaciones** nuevas, ~30 edificios en `EIS50.A`, 28 NPC fijos, un laboratorio `LAB50` con **146 recursos** (`LAB_RECURSOS.md`), el Prüfstand, un editor de mapas con 72 piezas «Laboratorio» y la edición V.C.1.0 que solo muestra el campamento y Battlefield [V `vc_menu.js`]. Y el menú lo etiqueta «PRÓLOGO · EISENMARK 1922» [V v26.js:481].
- Es decir: el campamento hace de tutorial, de **museo de Eisenmark** y de **laboratorio**.
- Solución [P]: (1) Tokovsky queda como **Misión 0** de 8 fases (≈40 min originales; hoy +15–18) con las 9 estaciones como **opcionales de «instrucción avanzada»** con recompensa en el informe (ya hay consecuencias previstas: cinta extra, granada, elogio); (2) el contenido que enseña doctrina/orden de batalla (Ehrenhof, Offiziersschule, Panzerpark, Drachenhorst) pasa a ser **«Museo de la Marca»** accesible desde el menú, no en el camino principal; (3) `LAB50` sale del juego principal y queda como herramienta (`?lab=1`); (4) las referencias a Eisenmark en otras misiones (uniformes, tropas, EIS50.mod.tropas) se mantienen: Eisenmark se **gana** en el campo, no se enseña en el campamento.

### Misiones rotas, incompletas o pendientes
| # | Problema | Verificado | Propuesta |
|---|---|---|---|
| P4 | «Continuar campaña» no conoce 19, 20, 21, 22 ni prólogo | [V v26.js:485] | Un solo esquema de guardado y `next()` generado de la tabla de §2 |
| P5 | Numeración romana salta el XVI (16 = «XV», 17 = «XVII») | [V] | Renumerar con la tabla de actos: Acto + número de misión |
| P6 | Briefs de 1–8 son genéricos: «Egipto · 1909 · Austria-Hungría contra los Hierofantes del Sol» | [V v26.js:481] | Un brief por memoria con voz de Okrim |
| P7 | `LX(level)` solo cubre 9–18, así que objetivos y Panzerfaust v18 no aplican a 19–22 (el 21 trae su propia copia) | [V v16.js:7; README §8] | Reemplazar `LX` por una tabla de capacidades por misión |
| P8 | Nivel 18: la cola de oleadas `N18.q` puede retener enemigos hasta el descarte de 90 s | [V README §6] | Bajar el descarte o forzar spawn en 8–10 s |
| P9 | Niveles 19 y 20: recorrido completo pendiente | [V v50/README.md; LEVEL_MISSION_AUDIT] | Escribir `nivel19_recorrido.mjs` y `nivel20_recorrido.mjs` al estilo `nivel18_recorrido.mjs` |
| P10 | Koruna IV: finales B/C, fase 3 del jefe, plano de G y de la retirada sin probar/arreglar; ciudad oscura y plana | [V PRAGA_KORUNA_IV §6] | Cerrar antes de integrar como Acto VI |
| P11 | Black Sky: fases 3–10 pendientes; botín mínimo; sin extracción custodiada ni resurgimiento | [V BLACK_SKY_BIBLIA §7] | Dejarlo en «Operaciones libres» y marcarlo «en desarrollo» |
| P12 | XIII usa «Palacio Real», izar bandera y «Pragendorf»: Praga es un **Principado** con capital Hrad-Koruna; Eisenmark lo llama Pragendorf | [V README v26; EISENMARK_FACCION; PRAGA_KORUNA_IV corrección 6] | Declarar que la ciudad del XIII es una sede provincial (p. ej. «Palacio del Margrave de …»), no la capital: así Praga sigue en pie para Koruna IV |
| P13 | Builds paralelos (`V.GAI`, v52, XXI, 21/1, Black Sky, Koruna IV, VC) con conjuntos de niveles distintos y tres cadenas de construcción | [V README §2 y §6] | Un único build de campaña. Esto es técnico: lo decide la Fase 1 |
| P14 | Varesk (21) en el README dice «Eisenmark»; en el código el jugador es **Veyrn** y el enemigo, Eisenmark + Volskaya | [V cabecera de `varesk_two_moons_vgai.js`; `x21_ia_v52.js:37–45`] | Corregir README §8 (el canon de la biblia —Volskaya vs Veyrn— se respeta); la Alianza ataca, la Coalición evacúa |
| P15 | Faltan 13 sonidos en 21/1 (campanas, perros, gritos, multitud…) y las voces «sin voz» listadas en TOKOVSKY_SPEC | [V C211_AUDIO_FALTANTE.md] | Lista de encargos de audio en la Fase 2 |

### Incoherencias de canon
| # | Incoherencia | Verificado | Propuesta |
|---|---|---|---|
| P16 | **Nombres reales** en el texto del jugador: Egipto, Tebas, Heliópolis, Alejandría, Nilo, Jedivato, **Stalingrado**, **Pávlov**, Krupp, Mosin, **cosacos y lituanos** («¡Lituanos, orcos y cosacos se suman al asalto!»), T-Rex, doctrinas «Suiza, Milanesa, Soviética» | [V original_v15.html:1437; README v16; EISENMARK_FACCION §14.12] | Tabla de reemplazo en §4 + `NMX` extendido. Las doctrinas del menú ya tienen mapeo: Stahlwall/Sturmfaust/Eisenbewegung |
| P17 | «Orco» como nombre de enemigo en 1–10 y en Black Sky; la biblia manda ghârn/kirrik/drunvak/bharûk/seklag | [V biblia §17.1] | Los ids no cambian; cambian los textos del jugador y los carteles del jefe. Los soldados pueden seguir diciendo «orco» (exónimo) [canon biblia §19.17] |
| P18 | El mundo del Nilo (1909) y la crónica 1922 se tocan sin explicación: Wolff es «recluta» en el 0 y «Gefreiter» en el 10; Kovač aparece en 1909 y como instructor en 1922; Hollenstein/Adler/Reinhardt reaparecen con roles distintos | [V v19.js:259; v50 estaciones] | Dar una sola tabla de personajes en la Fase 1 (puede salir de §3 Opción A) |
| P19 | **El IX** está agrupado en «Nilo 1909» pero v20 le puso uniformes de 1922 («Technische Infanterie 1922», caps. IX y X) | [V v26.js:481; README v20] | Decisión tuya: P9 como 1909–1910 con uniformes Hechtgrau antiguos (recomendada) o mover el IX al Acto I |
| P20 | El Nilo 1909 y La Fractura 1922 se parecen (grieta, ámbar) pero el canon lo deja **[abierto]** | [V biblia §11.2] | Mi propuesta (la Fractura continúa al Velo) es un **cierre de lo abierto**: no rompe canon, pero necesita tu aprobación |
| P21 | «Eisenmark» en 1909: el canon dice que la Marca no combate allí | [V EISENMARK_FACCION línea 10] | Solución en §3 (regimiento adscripto) y una línea de edición en el doc |
| P22 | Mecánicas arcade (doble salto, «flotar» disparando, puntuación, combos) en el prólogo vs tono realista del resto | [V original_v15.html:56] | Mantener como **estilo de memoria exagerada**: se apagan en los desgarros curados (P8) y en el acto I en adelante; la puntuación se convierte en «claridad del recuerdo» (afecta el texto final de Okrim) [P] |
| P23 | Un mismo «Kaiser» como cepelín: canon lo limita a clase de nave | [V EISENMARK_FACCION §14.3] | Mantener |
| P24 | Fechas: Varesk 1922 aparece después de Martillo (ene-1923) en el orden narrativo | [V] | Resuelto con la memoria no lineal; poner fechas en tarjetas |

### Lo que NO verifiqué
- Que P1 se reproduzca como lo describo (no corrí el juego; las causas son lecturas de código).
- Que los tests (`vgai_tests.mjs`, `nivel18_recorrido.mjs`, `varesk_recorrido.mjs`) sigan pasando hoy: cito sus resultados declarados.
- Quién es el enemigo de la misión X dentro del código (solo el texto menciona «costa de Alejandría», no la facción): la idea de la Coalición en un puerto vardenio es **propuesta**.
- Si el texto «PRÓLOGO · EISENMARK 1922» está duplicado en otros HTML de la raíz (revisé el menú de V.GAI y `v26.js`).

---

## 6. Siguientes pasos (Fase 1 y 2 sugeridas)
1. Decisiones tuyas: Okrim = Kovač (A/B); IX dentro o fuera del prólogo (P19); la línea del canon de Eisenmark (P21); ultramar de Vardenia y los nombres Karanwa / Tembara / Heliora / Alhemara.
2. Fase 1 (diseño): tabla de personajes, guion de las 9 memorias, canal único de objetivos, esquema de guardado.
3. Fase 2 (implementación, en este orden): canal de objetivos y brújula → Tokovsky (P1–P3) → reemplazos de texto y cinemática de P1 → puentes → `next()` y menú.
