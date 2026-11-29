# Plan de trabajo · OpenMoHAA → Aethrion

Estado: **plan y biblioteca de referencia creados. Ningún ítem implementado todavía.**
Cómo pedirlo: «haz el ítem N», «haz la fase N» o «haz los ítems 1, 3 y 5».

## Reglas (de `/CLAUDE.md`, resumen)
Base = el HTML existente · no reconstruir ni eliminar sistemas · mantener controles táctiles Android · optimizar memoria/rendimiento (**cero asignaciones por fotograma en bucles calientes**) · probar tras cada cambio · entregar el HTML completo y funcional.

## Qué ya tiene `vGAI` (no duplicar)
| Capacidad | Dónde |
|---|---|
| Visión por cono (foveal/periférico), postura, niebla, línea de visión — **instantánea** | `core_vgai.js:205 computePerception` |
| Memoria de última posición conocida con decaimiento | `core_vgai.js:250 decayMemory` |
| Oído por radio (despierta a todos en radio, confianza 0,55) | `ai_tactical_vgai.js ~148 AI33.hearE33` |
| Emoción/miedo/pánico, agresión | `core_vgai.js computeEmotionPersonality` |
| Reparto de cobertura sin solapes, comprobación de interposición | `core_vgai.js:286 allocateCoverSlots` |
| Fuego amigo | `core_vgai.js:330 hasFriendlyFireRisk` |
| Recarga a cubierto como parche | `ai_tactical_vgai.js` (dentro de `thinkE33`) |

## Procedimiento por ítem (siempre igual)
1. Leer la ficha en `REF_*.md`; si el ítem figura como «no leído / solo estructura», **leer antes el código original**.
2. Leer el código de Aethrion que se va a tocar (nombres arriba).
3. Crear módulo nuevo en `vGAI/src/<nombre>_vgai.js` (patrón actual: IIFE, expone `window.X_VGAI`, envuelve `AI33.*` sin romper el original).
4. Registrar en `vGAI/tools/build_vgai.py` (`MODULES`) y en `vGAI/tests/vgai_unit.test.mjs` (`ALL_MODULES`).
5. Funciones puras nuevas en `CORE_VGAI` (testeables con `node --test vGAI/tests/vgai_unit.test.mjs`) + prueba nueva.
6. Compilar (`python3 vGAI/tools/build_vgai.py`), ejecutar `vGAI/tests/*`, humo en navegador sin cabeza (Playwright) cargando un nivel y comprobando que no hay errores de consola.
7. Actualizar la columna Estado de abajo y `DOCUMENTATION/CHANGELOG.md`; commit en la rama de trabajo.

## Fases

### Fase 1 · Percepción (ítems 1, 2) — nuevo `senses_vgai.js`
- **1 Visibilidad acumulativa.** Acumulador por pareja observador→objetivo, alimentado por `computePerception`; sube `e.sus`; al llegar a 1 pasa `e.unaware=false`. Parámetros: `noticeScale`, `stealth` del jugador (postura, velocidad, disparo reciente).
- **2 Amenaza.** `CORE_VGAI.scoreThreat` + `pickTarget`; contador `attackerCount`; marca de blanco inalcanzable (5 s).
- *Aceptación:* un soldado de espaldas no te ve a 10 m; agachado y quieto tardas más en ser visto que corriendo; con 3 aliados, no todos disparan al mismo blanco.

### Fase 2 · Eventos y reacciones (ítems 3, 4, 5) — nuevo `events_vgai.js`
- **3 Sonidos.** Bus de eventos `{tipo,x,z,fuerza,fuente}`; probabilidad por distancia; subida de alerta; estado «investigar» con *leash*; filtro de pasos/voces.
- **4 Alarma.** `notifyDeath(victima, asesino)` por vista/proximidad; nodos de alarma por nivel.
- **5 Badplace.** Registro de zonas; estado `flee` con retroceso disparando.
- *Aceptación:* un disparo lejano hace que 1–2 soldados investiguen y vuelvan; ver caer a un compañero alerta al grupo cercano; nadie se queda en una granada o zona de artillería.
- *Dependencia:* ítem 5 antes que 6.

### Fase 3 · Granadas y cobertura (ítems 6, 7) — `grenades_vgai.js`, ampliar `ai_tactical_vgai.js`
- **6** predicción de caída, aviso a escuadra, trayectoria validada en 3 tramos, rodar vs lanzar.
- **7** reserva/liberación de coberturas, rechazo de rutas hacia el enemigo, tiempo de escondite, salida si me ven.
- *Leer antes:* `CalcThrowVelocity`, `PriorityForEventType`, resto de `actor_cover.cpp`.

### Fase 4 · Comportamientos nuevos (ítems 8, 9, 10)
- **8 Infiltración** (`disguise_vgai.js`; piloto: puesto de control del nivel 19), **9a** avance disparando, **9b** ametrallador con arco de tiro y abandono, **9c** soldado sin arma, **10** perro (`dogs_vgai.js`, reusa `mkDog13`).
- Diseño detallado en `REF_06_fusion_ia_8_9_10.md`. *Leer antes:* `actor_turret.cpp`, `actor_balcony.cpp`, `PassesTransitionConditions_Disguise`.

### Fase 5 · Mundo (ítems 11, 12, 13)
- **11** vehículos (acelerador gradual, torreta independiente) con el agente `aethrion-vehiculos`.
- **12** navegación (opción ligera sobre la rejilla `NV`), **13** barriles/explosiones.
- *Leer antes:* todos los archivos citados en `REF_04`.

### Fase 5b · Visión y ambiente (ítems 16, 21) — encaja tras la Fase 1
- **16 Humo** (`CORE_VGAI.smokeObfuscation`, granada de humo) y **21** sacudida con radio/decaimiento. Ver `REF_07`.

### Fase 7 · Exportar a MoHAA (ítem 23) — `tools/export_mohaa_map.js`
- Prueba mínima de compilación con `ommap`, exportador de cajas a `.map`, `.scr` de misión, nivel 19 como piloto. Ver `REF_08`.
- Usar desde el principio en `vGAI` los **mismos nombres de parámetros** que MoHAA (`sight`, `fov`, `noticescale`, `sound_awareness`, `gren_awareness`, `leash`, `mindist`, `maxdist`…).

### Fase 6 · Cuerpo y misiones (ítems 14, 15)
- **14** cajas de impacto por hueso, IK de brazos, desplazamiento de raíz, LOD.
- **15** ejecutor de misión por hilos; piloto en el nivel 19.

## Orden recomendado
1 → 16 → 3 → 5 → 6 → 2 → 4 → 7 → 15 → 14 → 8 → 9 → 10 → 21 → 23 → 11 → 13 → 12.
(Los primeros cuatro dan el mayor cambio perceptible con menor riesgo.)

## Riesgos conocidos
- `Sombras_sobre_el_Nilo_1909_v50.html` pesa ~8,5 MB: editar los módulos fuente y recompilar; no editar el HTML a mano.
- La compilación de `build_vgai.py` parte de `v41.html`, no de `v50.html`. **Hay que aclarar con el usuario cuál es la base viva antes de la primera integración.**
- Pruebas heredadas de `iron-v1-demo` y `v40` se ejecutan con `vGAI/tests/run_legacy_tests.cjs`.

## Estado
| # | Ítem | Fase | Estado |
|---|---|---|---|
| 1 | Visibilidad acumulativa | 1 | pendiente |
| 2 | Prioridad de blancos | 1 | pendiente |
| 3 | Reacción a sonidos | 2 | pendiente |
| 4 | Alarma / aviso de escuadra | 2 | pendiente |
| 5 | Badplace | 2 | pendiente |
| 6 | Granadas | 3 | pendiente |
| 7 | Cobertura avanzada | 3 | pendiente |
| 8 | Disfraz / infiltración | 4 | pendiente |
| 9 | Estados de combate extra | 4 | pendiente |
| 10 | Perro | 4 | pendiente |
| 11 | Vehículos | 5 | pendiente |
| 12 | Navegación | 5 | pendiente |
| 13 | Barriles y explosiones | 5 | pendiente |
| 14 | Esqueleto (cajas, IK, raíz, LOD) | 6 | pendiente |
| 15 | Misiones por hilos | 6 | pendiente |
| 16 | Humo que bloquea la visión | 5b | pendiente |
| 17 | Pistas de granada | 3 | pendiente (leer `grenadehint.cpp`) |
| 18 | Generador de oleadas | — | por leer |
| 19 | Cámaras por spline | — | por leer |
| 20 | Daño por estados | — | por leer |
| 21 | Sacudida con radio y decaimiento | 5b | pendiente |
| 22 | Movimiento de aliados (bots) | — | por leer |
| 23 | Exportar a MoHAA | 7 | pendiente (probar `ommap` primero) |
