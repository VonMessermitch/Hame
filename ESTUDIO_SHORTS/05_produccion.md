# Producción: números y recetas que funcionaron

## Imagen
- 1080×1920, 24 cuadros. Filmar a **810×1440**, pasar el filtro de pintura y ampliar a 1080×1920: comparado lado a lado con filmar a tamaño completo, casi no hay diferencia, y tarda bastante menos.
- **8 cuadros de sobra** por toma para los fundidos.
- Todo movimiento sale del tiempo (`paso(t)`), sin azar suelto: cualquier cuadro se puede repetir idéntico.
- Filtro `pincel.c`: `gcc -O3 -march=native -ffast-math -fopenmp pincel.c -o pincel -lm`; radio 4,6 para 810×1440 y 3,2 para 540×960.

## Texto (medidas en un lienzo de 1080 de ancho)
- Gancho: Oswald Bold 130 a 170. Lugares: Cinzel 60 a 74, y debajo la fecha en Oswald 50.
- Subtítulos: Oswald Bold 86, hasta 27 letras por grupo, palabra dicha en dorado. Un renglón no termina en "de", "un", "que"…
- Alto útil: de y = 190 a y = 1500. Más abajo y a la derecha la aplicación pone botones y descripción. Es un margen nuestro, no una medida oficial.
- Rótulo arriba, subtítulo abajo, **la cara en el medio y libre**.

## Sonido
- Orden de volumen: voz, efecto que cuenta algo, música, ambiente.
- Final a **-14 LUFS**, pico real por debajo de **-1 dB**. Voz unos 9 dB sobre el resto mientras habla.
- La música baja 120 ms antes de la palabra y vuelve despacio; además se le abre un hueco entre 900 y 3800 Hz.
- El aire o el golpe empieza **antes** del corte (0,2 a 0,4 s).
- Medir la afinación de las muestras libres antes de componer: dos bancos venían corridos, uno hasta una octava (`WOJTEK_SHORT/editing/afinacion.py`).

## Voz
- Varias tomas por frase; se elige por transcripción fiel y parecido (`WOJTEK_SHORT/editing/voces.py`).
- Unas 2,5 palabras por segundo de habla. Wojtek: 164 palabras en 74,75 s.
- Dos voces: una abre y cierra, la otra acompaña. Cambian con el capítulo, no en cada frase.

## Exportar
H.264, `yuv420p`, bt709, CRF 17 con tope de 16 Mb/s, AAC 256k a 48 kHz, `+faststart`. Hasta 3 minutos en vertical o cuadrado entra como Short ([ayuda de YouTube](https://support.google.com/youtube/answer/15424877?hl=es)).

La ayuda de YouTube pide avisar cuando el contenido realista está alterado o generado, y pone la animación claramente irreal como caso que no lo necesita ([detalle](https://support.google.com/youtube/answer/14328491?hl=es)). Una voz clonada de una persona real merece revisarse aparte: ante la duda, avisar.

## Errores que ya pagamos

| Qué pasó | Por qué | Cómo se evita |
|---|---|---|
| La cara del soldado se deformaba | Pesos del esqueleto en la cabeza | Cabeza rígida |
| La boca del oso mostraba un bloque | Modelo sin interior de boca | No abrirla |
| Rendija en el cuello al agachar la cabeza | Suavizar pesos cerca de la unión | Dejar esa franja sin tocar; mirar la pose extrema de cerca |
| Edificio flotando en la cima | La base recta no sigue la ladera | Aplanar el terreno debajo |
| Escombros que parecían cubos | Cajas grandes y pocas | Miles de piedras chicas de forma irregular |
| Emblema ilegible | Figura descentrada y objeto suelto | Mirarlo en miniatura: ¿se entiende a 200 px? |
| Rótulo sobre las orejas | Cuerpo de letra fijo | Sacar fotos con texto en cada rótulo |
| Zoom fuera de la foto durante el fundido | Los cuadros de sobra pasan el final | Límite en 1 (ya está en `monta.py`) |
| Mar Caspio dibujado como tierra | Huecos de los polígonos | Respetar la orientación |
| Subtítulos huérfanos | Cortar por cantidad de letras | Repartir parejo |
| La boca del cachorro se abría cada vez más | El mezclador de three.js no reescribe los huesos que no se mueven en el clip: el giro agregado se acumulaba en cada cuadro | Guardar y devolver el hueso antes de cada pose (ya está en `Oso.pose`) |
| Una comprobación dijo "todo bien" y no era cierto | Umbral más fino que el error de cálculo | Probar primero el detector con una falla conocida |
| El primer cuadro estaba vacío | El oso entraba caminando a los 0,85 s | Adelantar la toma; el tramo salteado pasó al final y cierra el bucle |
| Renglón que termina en "un" o "de" | Cortar solo por largo | Lista de palabras sueltas (ya está en `monta.py`) |
| «Olvidaremos» no se entendía en la mezcla | Un acorde fuerte caía sobre la palabra | El golpe va **después** de la frase; transcribir el archivo final y comparar (así se descubrió) |
| El MP4 pesaba 149 MB | El grano de la pintura cuesta mucho | Original aparte; al repositorio, copia a 8,5 Mb/s (GitHub no acepta más de 100 MB) |
