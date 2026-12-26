# Pathfinder: Colonia del Sacramento, 03:33

Capítulo `col1`. Está al final de `CAPS` para no correr el progreso guardado, y `capsDe()` lo muestra primero en la campaña del Plata. Al terminarlo empieza el prólogo.

## Actos
0. **El descenso.** Cabina del Ju 52, arnés de Nievas, salto con cámara libre, caída y búsqueda del fusil.
1. **La periferia.** Camino con patrullas y faroles; opcional: Cufré en el galpón y don Anselmo.
2. **El antiguo puesto.** Barrionuevo, los guardias civiles y el plano (dibujado con la misma planta del mapa).
3. **Colonia.** Central de teléfonos: se corta Montevideo y queda Rosario por una parturienta. Después, el faro. Opcional: mirar el cuartel; no dar la alarma.
4. **Pathfinder.** Tres faroles, defensa del potrero, retirada ordenada del Batallón N.º 11 y final abierto.

## Archivos
| Archivo | Qué tiene |
|---|---|
| `src/12c_colonia_osm.js` | Planta (OSM simplificado) |
| `src/14_colonia_datos.js` | Personajes y 58 líneas |
| `src/38c_colonia_anim.js` | Biblioteca de animaciones (`ANIMACIONES_COLONIA.md`) |
| `src/43u_uruguay.js` | Ejército uruguayo: unidades por capítulo y uniformes |
| `src/45v_vigilia.js` | Vigilancia: vista, luz, pasto alto, ruido y alarma |
| `src/87d_colonia_ciudad.js` | Ciudad y campo |
| `src/86c_flora_platense.js` | Flora de la costa (`FLORA_COLONIA.md`) |
| `src/95y_colonia.js`, `src/99p_colonia_menu.js` | Guion, cabina y orden de la campaña |
| `tools/texturas_colonia.py`, `tools/junkers_piel.py` | Láminas de frentes y pintura del avión |

## Reglas de la vigilancia
Ser visto llena un medidor; al llenarse hay alarma y combate, no un fracaso. Agacharse, el pasto alto, las pircas y la sombra lo frenan; los faroles lo aceleran.

## Límites conocidos
- La planta es la de hoy, sin cotejar con el plano de 1927.
- Las casas no tienen interior, salvo la central, el puesto, el galpón y la estancia.
- La vista más cargada es la avenida, con unas 700 llamadas de dibujo. No se probó en un teléfono.
