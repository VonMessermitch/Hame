# Pathfinder: Colonia del Sacramento, 03:33

Capítulo `col1`. Está al final de `CAPS` para no correr el progreso guardado, y `capsDe()` lo muestra primero en la campaña del Plata. Al terminarlo empieza el prólogo.

## Actos
0. **El descenso.** Cabina del Ju 52, arnés de Nievas, salto con cámara libre, caída y búsqueda del fusil.
1. **La periferia.** Camino con patrullas y faroles; opcional: Cufré en el galpón y don Anselmo.
2. **El antiguo puesto.** Barrionuevo, los guardias civiles y el plano (dibujado con la misma planta del mapa).
3. **Colonia.** Central de teléfonos: se corta Montevideo y queda Rosario por una parturienta (ahí hay punto intermedio: si caés después, se retoma desde la central). Después, el faro, por uno de dos caminos: la plaza (corto, con un control en la calle Real que se rodea por lo oscuro o se distrae con una piedra) o el puerto (largo, pasa por el cuartel: secundario de contar los camiones). El control y la distracción son inventados (aproximación).
4. **Pathfinder.** Tres faroles, defensa del potrero, retirada ordenada del Batallón N.º 11 y final abierto. Lo hecho pesa: con alarma en la ciudad vienen más y por el este; sin alarma, menos; Cufré atendido pelea en la pirca; con los camiones contados se sabe dónde bajan. Entrando directo, sin partida previa, es la versión intermedia.

## Archivos
| Archivo | Qué tiene |
|---|---|
| `src/12c_colonia_osm.js` | Planta (OSM simplificado) |
| `src/14_colonia_datos.js` | Personajes y 58 líneas |
| `src/38c_colonia_anim.js` | Biblioteca de animaciones (`ANIMACIONES_COLONIA.md`) |
| `src/43u_uruguay.js` | Ejército uruguayo: unidades por capítulo y uniformes |
| `src/45v_vigilia.js` | Vigilancia: vista, luz, pasto alto, ruido, búsqueda y alarma |
| `src/45w_colonia_ia.js` | Nievas, visión nocturna, escuadras del potrero y la piedra |
| `src/43x_colonia_tropa.js` | Vestuario del capítulo: paracaidistas, variación de la tropa, guardia civil, marinero y civiles (`COL_GENTE`). Láminas: `tools/lamina_tropa.cjs` |
| `src/87d_colonia_ciudad.js` | Ciudad y campo |
| `src/87e_colonia_pasos.js` | Zaguanes, patios, casa de paso, cables, cuartel y dibujo por distancia |
| `src/86c_flora_platense.js` | Flora de la costa (`FLORA_COLONIA.md`) |
| `src/95z_colonia_mision.js` | Estado entre fases (`PROG.col`), control, marcas secundarias, oleadas y cierre |
| `src/86d_colonia_utileria.js` | Utilería: central, óptica del faro, cajón de armas, aljibe, rejas, muelle y señales |
| `src/95z_colonia_veh.js` | Camiones de noche (faros, marcha, bajada, daño), preparativos del cuartel y botes del muelle. Disciplina de luces y carga: aproximación |
| `src/95v_colonia_director.js` | Dirección: señas y cuidados de Nievas y del potrero, ritmo (perro, farol, nube, niebla, campana), vecinos y rendidos, escena de llegada al potrero y cierre. Pruebas en `tools/colonia_dir/`. Todo invención (aproximación) |
| `src/95y_colonia.js`, `src/99p_colonia_menu.js` | Guion, cabina y orden de la campaña |
| `tools/texturas_colonia.py`, `tools/junkers_piel.py` | Láminas de frentes y pintura del avión |

## Reglas de la vigilancia
Ser visto llena un medidor; al llenarse hay alarma y combate, no un fracaso. Agacharse, el pasto alto, las pircas y la sombra lo frenan; los faroles lo aceleran. A más de 2,5 m nunca tarda menos de 1,1 s (normal).

Estados de la ronda: camina, frena y mira, busca en pareja el último lugar visto u oído, vuelve a su recorrido. Encuentra caídos. La alarma corre por tiro, grito o silbato (el grito tarda 0,9 s y se puede evitar). Agachado cerca de una ronda aparece «Tirar una piedra».

## IA propia del capítulo (`src/45w_colonia_ia.js`)
Nievas sigue atrás y al costado; de noche se ve unos 36 m (más junto a un farol o por un fogonazo); en el potrero las escuadras uruguayas fijan, flanquean y se repliegan por mitades. Pruebas en `tools/colonia_ia/` (se corren desde la raíz, después de `build.py`).

## Límites conocidos
- La planta es la de hoy, sin cotejar con el plano de 1927.
- Las casas no tienen interior, salvo la central, el puesto, el galpón, la estancia y la casa de zaguán que cruza la manzana del este.
- Hay tres cruces de manzana por zaguanes y patios (`src/87e_colonia_pasos.js`). Son aproximación: ni los pasos ni la casa ni el cuartel están documentados.
- La vista más cargada medida es la avenida, con 267 llamadas de dibujo. No se probó en un teléfono.

## Sonido (`src/98t_sonido_colonia.js`)
Solo grabaciones que ya estaban en `snd/`, `banco/` y `recursos/`. Se mide con `tools/mide_colonia.cjs`.

| Qué se oye | Muestra |
|---|---|
| Cabina: segundo motor y puerta | `m_motor`, `w_viento2` |
| Caída: apertura, viento, arnés, suelo que se acerca | `papel_b`, `equipo_b`, `w_viento`, `cr_madera1-2`, `grillos_b`, `ranas_b`, `a_perro*` |
| Río, ranas, grillos, perros | `w_agua`, `olas`, `ranas_b`, `grillos_b`, `a_perro1-4` |
| Faro / central | `d_cadena`, `tecla_b` / `m_motor` grave, `tecla_m0-2`, `d_telefono` |
| Brasero, bandera, ropa, cuartel | `fuego`, `papel_b-c`, `m_motor` |
| Pasos: pasto, tierra, adoquín, baldosa, madera | `pasto*`+`blando*`, `tierra1-7`, `piedra1-3`, `piedra4-5`, `madera1-6` |
| Vigilancia: duda, búsqueda, vuelta, alarma | `fz_toma`+`equipo_c`, `cerrojo1`, `fz_baja`+`equipo_b`, `cerrojo2-3`+`silbato` |
| Campana de la alarma | `campana_barco`, `campana_lejos` |
| Camión y aviones que se acercan | `m_motor` |
Aire (aproximación, sin documentación): cabina del Ju 52, salida escalonada, apertura y aterrizaje, y los animales, en `src/95zz_colonia_aire.js`.
