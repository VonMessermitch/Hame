# Pruebas

Hechas con un jugador automático y capturas, en Chromium.

## Misión 1
| Prueba | Resultado |
|---|---|
| Fases 1 a 5, por tramos | llega al final |
| Elegir a Bazán / elegir la escotilla / no llegar | las tres guardan su resultado |
| No tocar el telégrafo | falla y ofrece repetir |
| Dejar llegar la mina | falla y ofrece repetir |
| Resumen final y vuelta al menú | bien |
| Errores de programa | ninguno |

## Regresión de las otras dos campañas
- Los quince capítulos arrancan y corren sin errores de programa.
- Trece llegaron al final en la primera pasada. Otro lo completó al repetir su último tramo.
- **«Pocitos» (Operación Plata), segundo tramo:** el jugador automático muere muchas veces. Con esta versión lo pasó 2 de 11 veces; con la anterior, 3 de 6. Se traba en el mismo lugar en ambas y los cambios no tocan ese combate, pero con tan pocas pruebas no se puede descartar una diferencia.

## Sin probar
- Un teléfono Android real.
- El sonido de oído.
- Una persona jugando la misión de corrido.

## Misión 4 y segunda regresión
- Bot: las seis fases y las tres decisiones terminan, sin errores de programa. Duración simulada sin leer ni explorar: unos 5 a 7 minutos.
- Misión 1 completa con las hamacas nuevas; roce de cuerpo y tela, 0 (holgura mínima 2,2 cm).
- Las 15 misiones de Plata y Formosa: sin errores. En tres de Formosa el bot no llegó al final en la primera pasada y sí al repetir la fase.
- Sin probar: teléfono real, voces de oído, dificultad con una persona.

## Misión 2 y tercera regresión
- Bot: las cinco fases terminan con las dos decisiones y sus dos variantes, sin errores de programa. También con las copias livianas (fases 0 y 2).
- Los 18 capítulos corren sin errores. En las misiones I y IV el bot general se queda esperando en el mismo punto que con la versión anterior; sus demás fases se probaron arrancando desde cada una.
- Carga real por HTTP: baja, cambia de fase y suelta. Sin red: usa las copias livianas.
- Partidas guardadas viejas: la misión IV pasa del lugar 16 al 17.
- Error encontrado y corregido: una función nueva pisaba a otra del mismo nombre y rompía el prólogo de Plata.
- Sin probar: teléfono real, voces de oído, dificultad con una persona.

## Misión 3 y cuarta regresión
- Bot: las cinco fases terminan, con Mateo sano y con Mateo herido, y con las dos decisiones finales. Sin errores de programa.
- Los 19 capítulos corren sin errores. En las misiones I y II de los Andes el bot se queda esperando una decisión en el mismo punto que con la versión anterior.
- Abierta como archivo suelto (`file://`): las fases 3 y 4 corren con las copias livianas.
- Partidas guardadas: formato 3. La misión IV pasa del lugar 17 al 18, también desde los formatos viejos.
- Sin probar: teléfono real, voces de oído, dificultad con una persona.

## Punta Arenas y skins de marina
Un bot que camina por la malla de navegación recorrió la misión III de la fase 0 a la 4 y llegó al cierre por las dos ramas del depósito, con diálogos y sin las cinemáticas largas. Encontró una puerta demasiado angosta y un marcador mal puesto, ya corregidos. Tiene vida infinita y no apunta: no mide la dificultad. Las 20 misiones corren un tramo sin errores ni NaN. Sin probar en un teléfono.

## Misión IV con la columna
El bot la jugó entera, con la escena de Moro, y llegó al cierre del trineo. Las dos decisiones por Moro se probaron por separado. Los cascos resbalan unos 3 mm por cuadro al apoyar. La toma más cargada dibuja unos 375.000 triángulos: falta medirla en un teléfono.

## Misión VIII y el cuerpo nuevo
- Bot: las cinco fases terminan con las dos decisiones, con y sin los objetivos optativos. Encontró tres puertas demasiado angostas para la navegación y dos marcadores mal puestos, ya corregidos. Tiene vida infinita y no apunta: no dice nada de la dificultad.
- Las órdenes de escuadra se probaron sin que el bot tocara a los del hotel: con las dos dadas, el hotel se vacía en unos 30 segundos.
- Los 21 capítulos corren sin errores en las fases 0 y 1.
- Partidas guardadas: formato 5. La estancia pasa del lugar 19 al 20.
- Brazos contra cuerpo y equipo: queda un roce de hasta 3 cm en el 9 % de los cuadros de la recarga del soldado chileno; en las demás poses medidas de esta pasada no se pasa el umbral de 1,2 cm.
- Error grave encontrado y corregido: una subida anterior repetía un nombre global y el juego no arrancaba.
- Sin probar: teléfono real, voces de oído, dificultad con una persona.
