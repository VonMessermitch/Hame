# Capítulo 21/1 · Varesk sitiada · FASE I — informe

Archivo jugable: `Aethrion_Capitulo_21-1.html` (build: `python3 c211/tools/build_c211.py`).
El nivel XXI original (`Aethrion_XXI_Las_Dos_Lunas.html`) sigue existiendo y no cambia de comportamiento.

## Archivos modificados
- `vGAI/src/varesk_two_moons_vgai.js`: **solo agregados**, un punto de extensión (`VARESK21.ext`, `VARESK21.kit`)
  llamado en `buildVaresk21` (después de `props21`, antes de `coverPass21`), en `load21`, en el tick y en `leave21`.
  Si nadie registra una extensión, no hace nada.
- Builds regenerados con ese cambio: `Sombras_sobre_el_Nilo_1909_V.GAI.1.0.html` (+ `V.GAI.1.0/`),
  `Aethrion_XXI_Las_Dos_Lunas.html`, `Sombras_sobre_el_Nilo_1909_v52.html`.

## Archivos nuevos
- `c211/src/c211_datos.js`: 16 documentos de 1922, diálogos, zonas de sonido y lista de audio faltante.
- `c211/src/c211_ciudad.js`: densidad urbana, puerto, interiores, botín, documentos, interacción.
- `c211/src/c211_vida.js`: civiles, camilleros, puesto de socorro, prisioneros, escenas.
- `c211/src/c211_sonido.js`: ambiente por zonas.
- `c211/tools/build_c211.py`, `Aethrion_Capitulo_21-1.html`, `docs/C211_AUDIO_FALTANTE.md`, este informe.

## Sistemas reutilizados
Lotes por sector (`bx21`/`cy21` → `merge21`), colisiones (`obstB` vía `ob21`), coberturas (`covers`), registro de
edificios `BLD21` y sus puntos de botín, `K.hollow` (edificios huecos con interior caminable), `freeSpot`/`landOK`/`coastZ`,
cuerpos `mkSoldier` + `mkGun` + `mkStretcher29`, subtítulos `say`, prompt `#pr` e `interact`, motor de audio `samp34`
(caída por distancia, paso bajo, tope de voces por muestra), checkpoints y actos del nivel (`V.ph`).

## Sistemas nuevos
- **Ciudad sitiada** (≈700 props en lotes): autos y carros volcados, barricadas de muebles, tranvías, escombros, vidrios,
  charcos, cráteres, papeles, sacas de correo, ropa tendida, postes inclinados con cables, puestos de guardia, sacos terreros,
  fachadas quemadas, ~170 marcas de impactos, carteles y restos de carteles.
- **Puerto**: norays y cadenas, 2 grúas, redes, cajones, barriles, barcos amarrados, faroles de muelle y el vapor
  «Santa Orsola» frente al Muelle 8.
- **Puesto de socorro** con bandera de la Cruz Roja que flamea, catres, médico arrodillado, enfermera, heridos.
- **Interiores nuevos**: Farmacia del Muelle, Hospital de Sangre, Puesto de Mando (más los 10 edificios huecos que ya
  existían). Cada uno da un suministro en planta baja (munición, botiquín +50, vendas +25, 2 granadas) y un documento
  arriba si hay planta alta.
- **Documentos**: 16 en total (≈10 en interiores, el resto en escenas), lector en pantalla, progreso guardado.
- **Vida civil**: columnas de 2–8 civiles hacia el Muelle 8 según el acto (5 rutas), con niños, ancianos con bastón,
  valijas y bultos. Ante disparos, enemigos cerca o explosiones corren al portal/cobertura más cercano y se agachan;
  retoman la marcha al calmarse.
- **Escenas fijas** con diálogo ([E/USAR]): prisioneros de Eisenmark con guardia (Aduana, tras la radio), marineros de
  Volskaya y el capitán Orlev (Fortaleza), vecinos que no se van (don Ruwen y doña Selka), alférez del puerto con una
  familia, heridos de la estación, multitud de evacuación en el Muelle 8; camilleros que van y vuelven del puesto.
- **Sonido por zonas**: ver abajo.

## Audio encontrado y usado (solo muestras ya embebidas)
Calles: `ex_far1-3`, `ametralladora`, `mg15`, `rifle`, `amb_wind`, `civil_01`.
Puerto: `amb_wave` (puntual + bucle cerca de la costa), `amb_river`, `boat`, `fs_metal1/3` y `ld_metal` (grave, como metal/cadenas), `ex_water`.
Militar: `tk_idle`, `tr_idle`, `mort_launch`, `ex_mort2`, `fs_dirt1/3`, `g_pin`.
Interior: `amb_wind` apagado, `fs_wood1/3` grave (crujidos), `gb_stone1`, explosiones lejanas apagadas.
Emisores a distancia e intervalos aleatorios, −45 % por cada pared atravesada (hasta 3), −50 % y tono más bajo si el
jugador está dentro, máx. 3 sonidos ambientales a la vez además del tope por muestra del motor.

## Audio faltante
13 sonidos, no generados: ver `docs/C211_AUDIO_FALTANTE.md` (campanas, perros, gritos, multitud, radio, cristales,
madera, gaviotas, sirena de barco, cadenas, campana de barco, órdenes de oficiales, motor de barco cercano).

## Rendimiento (Moto G84)
- Props estáticos en los lotes del sector (no suman draw calls por objeto); geometrías compartidas para objetos sueltos.
- Fondo fijo de 16 cuerpos civiles (9 con detalle bajo) que se reutilizan; escenas creadas la primera vez que el jugador
  se acerca, una por fotograma, y ocultas a más de 85 m (60 m en detalle bajo); animación completa a menos de 45 m y a
  1/3 de frecuencia más lejos; peligro evaluado 3 veces por segundo.
- Construcción extra: ≈150–170 ms al cargar el nivel. Tick medio medido: 0,3–0,7 ms por fotograma.
- Colisiones: cajas simples (`obstB`) solo para lo que tapa el paso.

## Problemas posibles / no verificado
- Crear una escena con muchos cuerpos puede dar un tirón puntual de ~15–35 ms (una sola vez por escena).
- Los civiles no tienen colisión con el jugador ni esquivan props: caminan por rutas fijas por la calzada.
- Las balas no dañan a civiles ni prisioneros (decisión deliberada: no hay sistema de bajas civiles).
- No se probó en un Moto G84 real (solo Chromium de escritorio con render por software) ni el sonido con audio real
  (las pruebas corren sin AudioContext).
- En el modo Black Sky la extensión no se ejecuta (tick omitido).
- Solo se aprovechan los edificios sin rotación para portales y fachadas.

## Correcciones y animaciones (segunda entrega)
- **Civiles**: ahora huyen corriendo (zancada larga, brazos doblados que bombean, torso adelantado, miradas por
  encima del hombro). Cada uno va a su velocidad (adultos 3,0–4,1 m/s, niños 3,1, ancianos 1,9–2,2 encorvados), así
  que la columna se estira en vez de pasear en bloque. Al esconderse también corren.
- **Escaleras en primera persona** (nivel 21, todos los builds): el motor dejaba la cámara a 1,7 m absolutos y el
  nivel XXI no le sumaba la altura del jugador; al subir, la vista se quedaba abajo. Ahora sigue la altura (también en lomas).
- **Aduana / edificios huecos**: la escuadra se ubicaba fija 3,6 m al sur del jugador (en la Aduana, justo en la
  puerta) y además no podía cruzar ninguna puerta porque su colisión ignoraba la altura y chocaba con la viga sobre el
  vano. Ahora va en formación detrás del jugador según hacia dónde mira, se aparta si queda delante o en un vano, entra
  y sale por la puerta, y su colisión usa su altura real.
- **Sargento Hallmann (mando de la escuadra)**: lleva pistola C96 en la mano (antes no tenía arma y, como `fire30`
  dispara desde `n.pis`, nunca disparaba). Animación propia: puntería a una mano con la otra apoyando, retroceso y
  fogonazo, giro hacia el blanco; gestos de mando: «¡adelante!» (barrido con el brazo al correr), «¡alto!» (puño en
  alto al detenerse) y señalar al enemigo al verlo (con una voz corta, máx. una cada 22 s).
- **Toda la escuadra**: retroceso de brazos, hombro y cabeza al disparar, distinto por arma.
- Estos arreglos están en `vGAI/src/varesk_two_moons_vgai.js`, así que también llegan al XXI y a la v52.
