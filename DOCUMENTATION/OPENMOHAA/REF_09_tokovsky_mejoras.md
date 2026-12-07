# REF 09 · Campamento Tokovsky (misión «21» = `tokovsky21`, nivel interno 11) · mejoras con OpenMoHAA

Interpretación: «misión 21/1» = el campamento de instrucción **Tokovsky** (`src/v21.js`, `X11=27000`, `L11`, `build11/go11/updT11/works11`), ampliado en `v50/src/eis_*.js` y `docs/EISENMARK_TOKOVSKY_SPEC.md` (la clave de guardado es `localStorage.tokovsky21`). **Confirmar con el usuario si se refería a otra.**

Revisado: especificación completa (§0–§3), estructura de `v21.js`, `eis_mision_v50.js` (904 l.; 9 estaciones registradas con `enter` + 2 autopruebas). **No se ejecutó el nivel** (ni `#ex11` ni `?eis=test`).

Mapa: 520×460 m, plano hasta r=205 m; 8 fases originales (llegada, circuito, formación, tiro, trinchera, armas, vehículos, escuadra, última prueba) + 9 estaciones nuevas (`truppen, doktrin, verband, pionier, mg, moerser, panzer, reiter, draken`).

## Propuestas (ordenadas por encaje y bajo riesgo)
| # | Ítem OpenMoHAA | Dónde en Tokovsky | Qué aporta |
|---|---|---|---|
| T1 | 16 Humo que bloquea visión | Fase IV: carril de fogueo (x 30…46, z −58…−102, `MGL11`); estación `verband` | Lección de cortina de humo: el MG de fogueo falla si hay humo; cruzar con humo |
| T2 | 5 Badplace + 21 Sacudida con radio | Fase V (mortero), estación `moerser`, círculos de granada (IV) | Zonas marcadas que los NPC evitan; temblor de pantalla según distancia al impacto |
| T3 | 3 Sonidos + 4 Alarma | Fase VIII «última prueba» (hoy sirena fija `L11.siren`) | Guardias que reaccionan a disparos; alarma con nodo y hilo; aviso por compañero caído |
| T4 | 10 Perro | Estación nueva `hund` (Hundeführer) + perros de perímetro | Reusa `mkDog13` (`src/v25.js`, hoy solo cinemática del nivel 13); ladrido = evento de sonido |
| T5 | 8 Disfraz / papeles | Estación nueva `kontrolle` (puesto de control) | Entrenamiento sin castigo; encaja con la doctrina y el tema de papeles |
| T6 | 1 Visibilidad acumulativa + 2 Amenaza | Fase VIII, fase VII (escuadra de 4) | Lección de sigilo; objetivos que no se atacan todos a la vez |
| T7 | 9b Arco de tiro del ametrallador | Estación `mg` (MG 08, sectores izq/centro/der) | La MG solo dispara dentro de su arco; recalentamiento coherente |
| T8 | 9a Avance disparando + 7 Cobertura | Fase VII (órdenes ORD/T de la escuadra), sacos z −56 | Escuadra que avanza disparando y reserva su cobertura |
| T9 | 15 Hilos (generadores) | Solo estaciones **nuevas** | Menos código de estado; **no reescribir** las 9 existentes |
| T10 | 19 Cámaras por spline | Las 3 cinemáticas (carga, E-4, draco), ≤ 8 s | Trayectorias suaves |
| T11 | 11 Vehículos (acelerador con rampa) | Fase VI, estación `panzer` | Manejo más creíble de camión, tanqueta y E-1 |

## Mapa para exportar a MoHAA (ítem 23)
Tokovsky es un **mejor piloto de exportación que el nivel 19**: terreno plano, edificios de cajas alineadas, anclas documentadas en `EIS50.A` (`eis_mision_v50.js`) y tablas de coordenadas en la especificación. Conversión: 520 m ≈ 20 500 unidades; ⚠ comprobar el límite de coordenadas de OpenMoHAA antes de generar el `.map`. Precondición: compilar una sala mínima con `ommap`.

## Sin leer todavía
`lodthing.cpp` (LOD de entidades; la especificación §Rendimiento pide recorte de `NPC11` a 110 m), `spawners.cpp` (oleadas de la fase VIII), `PassesTransitionConditions_*`.
