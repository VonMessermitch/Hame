# Rendimiento de la misión 1

Tope acordado: 450 llamadas de dibujo y 350.000 triángulos.

| Lugar | Llamadas | Triángulos |
|---|---|---|
| Sollado | 64 | 62.000 |
| Cubierta de noche | 40 | 52.000 |
| Puente | 47 | 64.000 |
| Amanecer, destructores a la vista | 42 | 53.000 |

El cálculo del juego llegó a 3,8 ms por paso en el peor bloque medido de esta misión.

El archivo completo pesa 18,2 MB. **Medido en un contenedor sin placa gráfica; falta un teléfono real.**

## Misión 4 y mapas con modelos nuevos
Medido al empezar cada misión, calidad alta, llamadas y triángulos en el cuadro que rehace las sombras: Andes 1, 34 y 44.116; Andes 4, 136 y 228.971; Montevideo (índice 3), 246 y 148.074; puente (6), 387 y 268.632; Formosa (12), 409 y 361.703, un 3 % arriba del tope de 350.000 solo en ese cuadro (238.753 en los otros). Sin medir en un teléfono.

## Misión 2 y modelos originales
- Misión 2: hasta 132 llamadas de dibujo y 328 mil triángulos en las capturas.
- Los modelos nuevos no se redujeron. Los objetos chicos no se dibujan a más de 65 m y no hacen sombra a más de 35 m; el auto, 130 m.
- Medición a los 14 s de empezar, con sombras (antes → ahora): «Pocitos» 303/276 mil → 313/303 mil; plaza 174/207 mil → 208/366 mil; Formosa II 473/474 mil → 488/498 mil; Formosa III 644/467 mil → 652/477 mil.
- Formosa II y III ya pasaban el tope de 450 llamadas y 350 mil triángulos antes de esto, y siguen pasándolo.
- Descarga: cada misión baja solo lo suyo y suelta lo anterior.
- Sin medir en un teléfono real.

## Misión 3
Calidad media, a los 10 s de cada fase, llamadas y triángulos en el peor de cuatro rumbos: 193/305 mil, 161/440 mil, 158/522 mil, 197/486 mil y 199/450 mil. Los triángulos pasan el tope de 350 mil cuando hay soldados chilenos cerca, porque llevan la malla original; sin ese detalle, hasta 297 mil. La misión 4 mide 452 mil con el mismo método. Memoria de texturas estimada: 583 a 629 MB (misión 4: 706 a 769). Sin medir en un teléfono real.
