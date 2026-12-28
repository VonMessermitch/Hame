# Bote de remos y plantas del agua

## Qué es y qué no
El casco (`tools/bote_remos.py`, `assets/bote38/`) es una **reconstrucción de tipo**: bote de servicio de tingladillo, 5,20 m de eslora, de fines de los años 30. No apareció ningún plano ni medida de un bote de la Prefectura General Marítima de 1939. El archivo de la institución tiene al menos una foto de prensa de 1932 (un marinero remando un bote de la Subprefectura San Isidro), pero su sitio no respondió desde acá y no se la pudo mirar. Las letras del casco y el nombre son licencia nuestra.

Lo que sí sale de fuentes es la geometría de la boga:

| Medida | Acá | Fuente |
|---|---|---|
| Entre horquillas | 1,50 m | banda exterior de la manga; el ideal para asiento fijo es 1,12 a 1,22 m y nunca menos que la manga ([Angus](https://angusrowboats.com/blogs/news/fixed-seat-rowing-geometry)) |
| Horquilla sobre la bancada | 24 cm | 20 a 29 cm (Angus) |
| Horquilla detrás del canto de la bancada | 33 cm | 33 cm (Angus) |
| Pedalín | 66 cm del canto | 66 cm (Angus) |
| Remo | 2,70 m, 25 % adentro | 28 % adentro, regla de Shaw & Tenney; largo según [CLC](https://clcboats.com/blogs/life-of-boats/geometry-of-rowing) |
| Tipo de casco | tingladillo, timón y patrón a popa | [Montagu whaler](https://en.wikipedia.org/wiki/Montagu_whaler) |

La velocidad (2,3 m/s sostenidos, unos 4,5 nudos) y las 34 paladas por minuto están ajustadas para jugar: son una boga fuerte.

## Archivos
- `src/61g_bote_remos.js`: `boteRemos()`, gente a bordo, palada, física y mando (`mandoBote`). Sirve para cualquier misión; sin `RIO` no hay orilla ni corriente.
- `src/94s2_plantas_agua.js`: plantas que ceden.
- `src/26b_bote38_mat.js`: material (relieve y brillo). Detalle del modelo en `recursos/bote38/LEEME.md`.
- `src/40_soldados.js`: `e.codo = { R, L }` deja pedir hacia dónde van los codos cuando las manos las lleva `e.manT`.

## La boga
Benítez y Ledesma miran a popa, un remo por mano. Una sola cuenta (`brazo38`) da el ángulo del remo, si está hundido y si va chato; de ahí salen manos, tronco, cadera, espuma, sonido y **empuje**. Fogel va a popa con el timón y Hensse vigía a proa.

## El mando
| Gesto | Qué hace |
|---|---|
| Adelante | boga; la proa sigue la mirada |
| Adelante y al costado | timón, y afloja la banda de adentro. La vista acompaña |
| Al costado, sin avanzar | ciaboga: una banda boga y la otra cía |
| Atrás | cía |
| Soltar | el bote sigue por inercia y pierde camino de a poco |

Masa 520 kg con la gente, resistencia que crece con el cuadrado de la velocidad, quilla que frena la deriva, timón que solo sirve con camino, corriente de hasta 20 cm/s y choque por punta contra la barranca. Números en `BR`.

## Plantas que ceden
- **Juncos, pirí, repollitos y camalotes arraigados:** los corre el sombreador. Cada cuerpo (casco, canoa enemiga, pala hundida, persona en el agua) es una elipse; la planta sale hacia el lado de su propia raíz y baja un poco. Hasta 16 cuerpos, solo a menos de 26 m.
- **Vuelta:** detrás del casco queda una estela de elipses que se apaga oscilando en unos 3 s.
- **Balsas sueltas:** tienen masa, se corren, giran y frenan. El bote recibe el mismo golpe al revés.
- **Roce:** la mata tupida frena, nunca clava. Suena con las muestras de pasto que ya estaban.
