# COLONIA_1938_ANIMATION_LIBRARY

Fichas con nombre propio, fuera de la misión (`src/38c_colonia_anim.js`). Cualquier capítulo las usa con `animCol(e, id, opciones)`. Casi todas apuntan a clips que ya estaban en el juego; la pose nueva es la del paracaidista colgado (`cuelga`). No se borró ni reemplazó ninguna animación.

| Ficha | Uso | Tipo | Clip de base | Categoría |
|---|---|---|---|---|
| `plane_seated_idle` | Sentado en el avión | pose | 'sent' | transporte |
| `harness_check` | Revisión del correaje | toma | 'arregla' | transporte |
| `stand_up_transport` | Ponerse de pie en la cabina | toma | 'se_para' | transporte |
| `canopy_hang` | Colgado de las cintas | pose | 'cuelga' | descenso |
| `landing_recovery` | Incorporarse después de caer | toma | 'se_incorpora' | descenso |
| `disoriented_look` | Mirar alrededor, desorientado | toma | 'q_mira_arriba' | descenso |
| `companion_call` | Llamar a un compañero | gesto | 'sena_ami' | senas |
| `regroup_signal` | Señal de reunirse | gesto | 'conmigo' | senas |
| `point_direction` | Señalar una dirección | gesto | 'sena_adelante' | senas |
| `map_inspection` | Mirar el plano sobre la mesa | toma | 'apoyado_codo' | mando |
| `crouch_cautious` | Avanzar agachado | toma | 'agachado_anda' | sigilo |
| `wall_cover_transition` | Pegarse a la pared | gesto | 'cub_alto_i' | sigilo |
| `window_observe` | Mirar por la ventana | acto | 'prismaticos' | sigilo |
| `door_interaction` | Golpear o abrir una puerta | toma | 'toca' | uso |
| `look_up_aircraft` | Mirar pasar un avión | toma | 'q_mira_arriba' | escena |
| `exhausted_idle` | Agotado, de pie | toma | 'sin_aire' | reposo |
| `relief_reaction` | Alivio | toma | 'q_abatido' | escena |
| `officer_idle` | Jefe en espera | toma | 'q_manos_atras' | reposo |
| `guard_idle` | Guardia en su puesto | toma | 'q_neutro' | reposo |
| `civilian_fear_reaction` | Civil asustado | pose | 'manos' | civiles |
| `wounded_recovery` | Herido que se incorpora | toma | 'despierta_lento' | heridos |
| `horse_idle` | Caballo quieto | pose | 'caballo' | animales |
| `equipment_adjustment` | Acomodarse el equipo | toma | 'arregla' | reposo |

## Cuerpos en las escenas

Sentados, arnés, señas, miedo de civiles, vuelo bajo la tela y caída se resuelven por código en `src/41v_asientos.js` y `src/41w_escenas.js`; el detalle y las medidas están en `docs/RIGGING.md`. `animCol(e, 'point_direction', { a: [x, y, z] })` apunta el brazo a un lugar.
