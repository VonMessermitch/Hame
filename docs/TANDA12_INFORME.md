# Tanda 12 · Armas, empuñe, artilleros, disparos y cinemáticas del nivel 17

Informe técnico del «prompt maestro» de la tanda 12, adaptado a este motor (HTML5 + Three.js r128).
La parte de rigging (escala, empuñe, primera persona y la API de sirvientes) está en detalle en
`docs/MRAE.md`, sección «Tanda 12». Este documento es el resumen de integración.

## 1. Registro de cambios

| Archivo | Cambio |
|---|---|
| `recursos/personajes/procsold.js` | `BOCA3P(ent)`: boca del arma visible de la mano en mundo. `BOCAFP()`: boca del arma de primera persona proyectada desde la escena VM13. Las balas, trazadoras, fogonazos y la luz del disparo salen de ahí (enemigos, aliados, jugador). Nambu `n14` para Volskaya. `PROCSOLD.manos(e, modo)` con `'mano' / 'espalda' / 'nada'` (fusil terciado a la espalda o sin arma). Estados de la guarnición del 17 (`gwatch`, `gwalk`, `gcrun`, `gcaim`, `gsaim`, `gpeek`, `ghide`, `greload`…) traducidos a estados de ANIMSOLD (`ACT_ALIAS`). Sirvientes de MG y de cañón AT con `ANIMSOLD.servir`. La dotación AT pasa a ser soldado procedural. |
| `recursos/personajes/anim_soldado.js` (MRAE) | `servir`, `puntosMG`, `puntosAT`, `puestoMG`, `puestoAT`, `boca`, perfil propio de la Nambu (`PF_K3.n14`), anclas de pistolete (`GX`), apoyo de palma en modelos con mapa. |
| `recursos/armas/armas_3p.js` | Nambu Type 14 (`n14`) y escalas reales. |
| `assets/models/weapons/3p/type14_nambu_3p.glb` + `tools/armas/convertir_t12.py` | Nambu 3P (3008 triángulos), del GLB ya acreditado en `docs/CREDITOS_MODELOS.md`. |
| `src/v32_golfo.js` | Tiros de la guarnición, ametralladora y cañón AT desde la boca (`BOCA3P`, `muz0`). El AT del jugador: el rayo de impacto sigue saliendo de la cámara (mira), y el fogonazo, el humo, el sonido y la trazadora salen de la boca. El cargador del AT se cubre detrás del escudo en lugar de tirar con el fusil. |
| `src/v30.js`, `src/v33_ally.js`, `v50/src/conquista_v50.js` | Aliados y bots de Battlefield disparan desde la boca. |
| `v50/src/mg08_v50.js` | La IK vieja del servidor de MG (rig viejo) ya no toca al soldado procedural, ni le pone la pistolera y la pistola de cajas. |
| `vGAI/src/nambu_vgai.js`, `ifd/src/nagant_glb.js` | La Nambu en primera persona en el 17 y en Battlefield con Volskaya. El Nagant ya no la pisa. |
| `vGAI/src/smg_lmg_vgai.js` | En Battlefield el arma 3P sigue al bando del bot, no al mapa: los bots de Veyrn en el mapa 17 ya no salen con Sten o Type 99. |
| `src/v17.js` | Sin mira (`#cr`) durante las cinemáticas. |
| `v50/src/lab_v50.js` | Sin el texto «CARGA … kg» durante las cinemáticas. |
| `v50/src/v50.js` | Plano del tanque del «Contraataque de hierro»: la cámara sigue al tanque a 11 m. Antes el tanque se le metía encima. |

## 2. Escala de armas 3P (meta ±10 % del real)

| Arma | Medido | Real | Desvío |
|---|---|---|---|
| V98 (fusil) | 1,25 m | 1,25 m | 0 % |
| Sten Mk5 | 0,76 m | 0,76 m | 0 % |
| Type 99 | 1,17–1,18 m | 1,18 m | −1 % |
| AT-18 | 1,69 m | 1,69 m | 0 % |
| C96 | 0,29 m | 0,29 m | 0 % |
| Nambu Type 14 | 0,212 m | 0,229 m | −7 % |
| Sable | 0,99–1,00 m | 1,00 m | 0 % |
| VMG19 / V22K (bots de Veyrn en BF) | Ahora usan su propio GLB. Antes medían 0,89 y 0,62 m porque salían con el modelo de Volskaya. | — | corregido en vGAI, sin volver a medir |
| MG08 montada (`M.bar`) | 1,557 m | 1,175 m | **+32 %** (pendiente, ver riesgos) |

## 3. Empuñe 3P (distancia palma ↔ arma)

| Caso | Antes | Después |
|---|---|---|
| Pistolete (mg, VMG19, Type 99, AT-18, V22K) | −1,5 cm (metida) | 0,0–0,1 cm |
| Palma izquierda V22K | 5,6–7,3 cm | 1,7–2,5 cm |
| Palma izquierda VMG19 | 2,4 cm | 1,1–1,6 cm |
| Sten en idle | 6,4 cm | 2,6 cm |
| Penetración en el torso (todos los estados) | — | ≤ 0,1 cm |
| Tirador de MG (Type 99, `servir`) | IK vieja: manos a la altura de la cara | error medido en juego 7,5 cm (0 en el banco de MRAE) |
| Dotación AT (`servir`) | figuras viejas, sin agarre | error medido en juego 3,4–4,6 cm |

El índice está fuera del gatillo en reposo, salvo con `tiro > 0` en `servir`.

## 4. Primera persona (meta ≤ 35 % de la pantalla en reposo)

| Arma | Pantalla |
|---|---|
| Berthier | 3,0 % |
| Sten | 3,5 % |
| Nambu | 1,6 % |
| Gewehr | 8,9 % |
| AT-18 | 5,7 % |

## 5. Nambu de Volskaya

- **3P:** la pistola de los oficiales de Volskaya es `n14`, con su perfil propio de boca y empuñe; la C96 queda para Veyrn. Se midió en Battlefield (1 Nambu visible del lado Volskaya, 2 C96 del de Veyrn).
- **FP:** en el 17 y en Battlefield con Volskaya el arma es `N14` y el HUD dice «PISTOLA VOLSK P-14». Antes se veía el Nagant de Iron Front.
- **Cinemáticas:** las tres del 17 son de cámara y en ninguna aparece un oficial con la pistola en mano.
- **Disparo:** sale de la boca de la Nambu (`BOCAFP`).
- **Capturas:** `fp17_disparo.png` y `fpbf_volsk_rifle_disparo.png`.

## 6. Artilleros

- **Cañón AT, apuntador:** es soldado procedural, con el fusil de facción terciado a la espalda (copia del GLB, 1,25 m) y las manos en los volantes de puntería (`puntosAT`). Al tirar vuelve a la pieza.
- **Cañón AT, cargador:** es soldado procedural, sin fusil (`'nada'`) y con las manos en la recámara. Si el enemigo llega a la pieza, se cubre tras el escudo.
- **Origen de los tiros del cañón:** salen del nodo `muz0`, la boca del cañón.
- **MG, tirador:** con `mg50on` no tiene arma en la mano. Va de pie detrás de la Type 99, con la derecha en el pistolete y la izquierda en la culata (`puntosMG`, `puestoMG`). Al dejar el puesto (`releaseOp`) vuelve el arma.
- **Lo que vio el usuario:** el tirador quedaba con la IK del rig viejo sobre el cuerpo nuevo y la guarnición en pausa con las poses `ACT17` del rig viejo, o sea brazos viejos sobre el modelo nuevo. Se corrigió en los dos casos.

## 7. Origen de los disparos (todos desde la boca)

| Quién | Antes | Ahora |
|---|---|---|
| Guarnición del 17 (`gShot17`, `gSup17`) | pecho, 1,0 m de media de la boca | `BOCA3P`, 0 m (0,17 m contra la esquina de la bayoneta) |
| Enemigos AI33 (`shootSol` → `eshoot`) | cuerpo a 1,4 m | boca, si está a menos de 2,5 m; dirección re-apuntada al blanco |
| Aliados (`fire30`) | mano −0,5 | `BOCA3P` |
| Bots de Battlefield (`botShoot`) | cuerpo +0,7 m | `BOCA3P` (< 120 m de la cámara) |
| MG montada (`mgCrew17`) | 1,25 m de alto, 1,9 m adelante | boca de la Type 99 (1,48 m de alto) |
| Cañón AT de la guarnición | centro del cañón | `muz0` |
| Jugador FP (`fire`) | cuerpo a 1,4 m | boca del arma de la VM proyectada; la bala nace con la cola en la boca y apunta a lo que marca la mira |
| Jugador, cañón AT | cámara | rayo desde la mira; efectos desde `muz0` |

## 8. Cinemáticas del nivel 17

| Cinemática | Duración | Planos | Propósito | Arreglos |
|---|---|---|---|---|
| Intro «Golfo de Karskaya» | 15 s | 3 × 5 s | Establecer el faro, el bombardeo naval y el puesto de Karsk | Sin mira en pantalla |
| «IV · Contraataque de hierro» | 21,5 s | 5 (4–4,5 s) | Llegada del 11.º regimiento, los camiones y el tanque aliado | Plano del tanque: la cámara quedaba dentro del tanque (0,09 m), ahora lo sigue a 11 m |
| Final «Puente de Orlov» | 20 s | 6 + 6 + 8 s | Cierre de la misión y paso al informe | Sin texto de carga |

- **Clipping:** se midió con rayos de 0,6 m en 6 direcciones y un rayo hacia el encuadre, en 3 instantes por plano. Después del arreglo no queda ningún contacto.
- **Salida:** en las tres la salida es limpia: barras ocultas, HUD y controles de vuelta, objetivo puesto. En el final aparece el informe del frente.
- **Narrativa:** no se tocaron los textos, el orden ni las voces.

## 9. Lista de aceptación

- [x] Disparos de enemigos, aliados, bots y jugador desde la boca (proyectil, trazadora, fogonazo, luz).
- [x] La Nambu de Volskaya en 3P y FP.
- [x] Apuntador AT con el fusil a la espalda y manos en la pieza; cargador sin fusil; tiros desde la boca del cañón.
- [x] El tirador de la MG sin arma en la mano, con las manos en las empuñaduras, y el arma de vuelta al salir.
- [x] Sin brazos del rig viejo sobre el soldado nuevo (guarnición, MG).
- [x] Cinemáticas sin clipping, sin mira y con salida limpia.
- [x] Escala dentro de ±10 % en las armas medidas, salvo la MG08.
- [x] Primera persona ≤ 35 %.
- [ ] Empuñe < 1 cm en todos los estados (ver riesgos).

## 10. Riesgos residuales

- **MG08 montada:** queda 32 % más larga que la real (`v50/src/mg08_v50.js`). En el 17 no se ve, porque va vestida de Type 99; en otros niveles sí. Cambiarla afecta la primera persona de la MG del jugador.
- **Palma izquierda, sin llegar a < 1 cm:**
  - Type 99: queda a 7 cm en idle y a 5,7 cm en recarga.
  - V22K y Sten: al caminar se desliza 9,5 cm hasta el cajón.
  - AT-18: al apuntar se desliza 11 cm.
- **Sirvientes, error de palma en juego:** 3–7,5 cm. Es por el acomodo suave al puesto mientras la lógica vieja mueve la figura.
- **Volantes del cañón AT:** no existen en el modelo; son puntos virtuales al costado de la cuna.
- **Gestos de los oficiales del 17:** `spoint`, `sadv` y `sfire` se mapean a estados de ANIMSOLD y se pierde la seña con el brazo; quedan las de la doctrina.
- **Muerte en el 17:** con `dead17` se sigue pausando ANIMSOLD y entra la pose `gdead` vieja.
- **Bloque gris del AT-18 en FP:** sigue, y la causa está pendiente.
- **Precisión:** el nivel 17 está en x ≈ 160 000, lo que con float32 da 1–2 cm de precisión y puede sumar temblor.
