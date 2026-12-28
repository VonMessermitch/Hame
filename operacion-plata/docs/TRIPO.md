# Fichas para Tripo: una plancha y seis soldados

No se gastó ningún crédito. Son textos listos para pegar, en inglés porque Tripo los sigue mejor. Todos entran en su límite de 2000 caracteres.

## Cómo lo haría
1. **Imagen antes que malla.** Cada soldado sale primero como imagen de cuatro vistas (frente, izquierda, espalda, derecha). Se corrige ahí, donde es barato, y recién después se pasa a 3D con *multiview to model*.
2. **Cuerpo sin arma, sin casco y sin correaje suelto.** El casco va aparte: así no se deforma con la cabeza y se puede cambiar o hacer caer. Las armas ya las tenemos.
3. **Pose en A, brazos a 40°, dedos juntos, piernas separadas.** Es lo que mejor se enlaza al esqueleto de 13 articulaciones que ya usa el juego.
4. **Malla:** HD v3.1, textura 2K y reducción a 6000 triángulos. En el repo se baja la textura a 512 px y se hace una versión lejana de 1500.
5. **Esqueleto:** probar primero el nuestro, que ya tiene todas las animaciones. El de Tripo queda como plan B.
6. **Un solo soldado de prueba.** Si el primero entra bien en el juego, se hacen los otros cinco.

### Costo estimado
Según la tabla de referencia del repo; hay que confirmarlo en Tripo Studio.

| Pieza | Cuenta | Créditos |
|---|---|---|
| Plancha | HD v3.1 (15) + textura 2K (10) | 25 |
| Un soldado | 15 + 10 + reducción inteligente (35) | 60 |
| Seis soldados | 6 × 60 | 360 |
| Esqueleto de Tripo, opcional | 20 por soldado | 120 |
| **Total sin esqueleto / con esqueleto** | | **385 / 505** |

La reducción se puede hacer acá sin costo. En ese caso el total baja a 175. Las imágenes de vistas no están en la tabla de referencia: consultar su precio antes de generarlas.

## Plancha: «Montevideo 1938»
Doce piezas separadas en una sola malla. Se cortan acá por piezas sueltas, sin pagar la segmentación. Elegí lo que hoy falta o está hecho con cajas; no repite nada del inventario.

| # | Pieza | Medida real | Triángulos | Dónde se usa |
|---|---|---|---|---|
| 1 | Farola de fundición de la rambla, tres globos | 4,2 m | 600 | II, VIII |
| 2 | Banco de plaza de hierro y listones | 1,8 m | 350 | V, VIII |
| 3 | Kiosco de diarios octogonal | 2,8 m | 900 | V, VII |
| 4 | Buzón de columna | 1,5 m | 250 | V, VII |
| 5 | Surtidor de nafta de época | 2,3 m | 450 | IV, V |
| 6 | Carro lechero de dos ruedas | 2,6 m | 700 | V |
| 7 | Barricada de muebles, adoquines y puertas | 3,5 m | 1100 | IV, V, VII |
| 8 | Escritorio presidencial | 2,2 m | 500 | VIII |
| 9 | Teléfono de baquelita y lámpara | 0,4 m | 300 | VIII |
| 10 | Archivero abierto con papeles | 1,4 m | 350 | VIII |
| 11 | Radio de campaña con auricular | 0,5 m | 400 | I, III, VI |
| 12 | Camilla con manta | 2,1 m | 300 | II, IV, V |

```text
Game asset kit sheet, 12 separate objects laid out in a clean 4 by 3 grid on an invisible ground, wide empty gaps between them, no object touching another, no base plate. Montevideo, Uruguay, 1938, realistic WW2-era shooter props, medium poly, crisp silhouettes, worn painted metal, wood and stone, hand-painted diffuse texture with soft baked occlusion, neutral lighting. Row 1: cast iron promenade lamp post with three round glass globes; iron and wooden slat park bench; octagonal wooden newspaper kiosk with small domed roof; cylindrical cast iron street mailbox. Row 2: tall 1930s gasoline pump with glass top; two-wheeled wooden milk cart with metal churns, no horse; street barricade made of doors, chairs, a wardrobe and cobblestones; heavy carved presidential desk in dark wood. Row 3: black bakelite telephone beside a brass desk lamp; open wooden filing cabinet with papers sticking out; military field radio in a wooden case with handset; canvas stretcher with folded grey blanket. Every object complete on all sides, closed geometry, upright, similar visual size. No text, no logos, no flags, no people.
```

Las piezas salen de tamaño parecido a propósito, para que las chicas no pierdan detalle. La medida real se aplica al cortarlas.

## Seis soldados: dos por facción
Los tres bandos tienen que distinguirse a 40 metros por **color y silueta**, no por insignias.

| Facción | Color | Silueta |
|---|---|---|
| Ejército Argentino | verde oliva pardo | casco de ala corta, polainas, chaquetilla ceñida |
| Ejército Uruguayo | gris azulado | casco con cresta, capote con faldones recogidos |
| Guardia Metropolitana | gris muy claro | casco liso, botas altas, guerrera larga de policía |

Son interpretaciones para una historia alternativa. No verifiqué cada prenda contra reglamentos de 1938; si buscás rigor, conviene hacerlo antes de generar.

### 1. Argentino A: fusilero de desembarco
```text
Full body character, Argentine Army infantryman, 1938, alternate history landing at Montevideo. Man about 22, lean, sunburnt, short dark hair, clean shaven, tired determined face. Fitted olive-brown wool tunic with stand-and-fall collar, four pockets, five plain buttons, matching breeches, wrapped cloth puttees, worn brown ankle boots. Brown leather belt with six rifle cartridge pouches fitted tight to the body, slim suspenders, small canteen on the right hip, all modeled close to the torso. Trouser legs wet and sandy up to the knee. Bare head, no helmet, no weapon. Strict A-pose, arms 40 degrees from the body, palms down, fingers together, legs slightly apart, facing forward, symmetrical. Realistic proportions, medium poly game character, clean topology around shoulders, elbows and knees, diffuse texture with soft baked shading, neutral light. No text, no flags, no base.
```

### 2. Argentino B: ametralladorista veterano
```text
Full body character, Argentine Army light machine gunner, 1938, alternate history. Broad heavy man about 32, thick neck, dark moustache, stubble, broken nose. Olive-brown wool tunic with rolled sleeves showing strong forearms, open collar over undershirt, matching breeches, wrapped puttees, brown ankle boots. Leather belt with two large rectangular magazine pouches at the front, wide cross straps, small tool pouch on the back, folded shelter cloth rolled flat across the upper back, all fitted close to the body. Dust and gun oil stains. Bare head, no helmet, no weapon. Strict A-pose, arms 40 degrees from the body, palms down, fingers together, legs slightly apart, facing forward, symmetrical. Realistic proportions, medium poly game character, clean topology around shoulders, elbows and knees, diffuse texture with soft baked shading, neutral light. No text, no flags, no base.
```

### 3. Uruguayo A: infante de la rambla
```text
Full body character, Uruguayan Army infantryman, 1938, alternate history defense of Montevideo. Man about 25, medium build, light brown hair, freckles, worried alert face. Blue-grey wool greatcoat reaching the knees, front skirts folded and buttoned back leaving the legs free, high collar, single row of dull metal buttons, blue-grey trousers tucked into dark leather gaiters, black boots. Black leather belt with three cartridge pouches, bread bag flat on the left hip. Coat skirts short and split at front and back so the legs can bend. Brick dust on the shoulders. Bare head, no helmet, no weapon. Strict A-pose, arms 40 degrees from the body, palms down, fingers together, legs slightly apart, facing forward, symmetrical. Realistic proportions, medium poly game character, clean topology around shoulders, elbows and knees, diffuse texture with soft baked shading, neutral light. No text, no flags, no base.
```

### 4. Uruguayo B: jinete del Litoral
```text
Full body character, Uruguayan cavalry trooper from the Litoral countryside, 1938, alternate history. Wiry man about 35, weathered tanned skin, grey at the temples, thick moustache, deep eye wrinkles. Short blue-grey cavalry tunic ending at the hip, plain neckerchief tied at the throat, wide riding breeches with leather reinforcement inside the thighs, tall brown riding boots with small spurs. Brown leather bandolier with cartridge pockets lying flat across the chest, simple belt with a sheathed knife at the lower back. Road dust. Bare head, no hat, no weapon in hands. Strict A-pose, arms 40 degrees from the body, palms down, fingers together, legs slightly apart, facing forward, symmetrical. Realistic proportions, medium poly game character, clean topology around shoulders, hips and knees, diffuse texture with soft baked shading, neutral light. No text, no flags, no base.
```

### 5. Guardia Metropolitana A: agente con subfusil
```text
Full body character, Montevideo Metropolitan Guard police officer, 1938, alternate history. Fit man about 28, square jaw, neatly combed black hair, clean shaven, composed face. Very light grey police uniform: long buttoned tunic with closed collar and two chest pockets, straight breeches, tall polished black boots. Black leather Sam Browne belt with one diagonal strap, holster closed on the right hip, two long submachine gun magazine pouches on the left, white gloves tucked in the belt. Clean urban police look, soot only on cuffs and knees. Bare head, no helmet, no weapon. Strict A-pose, arms 40 degrees from the body, palms down, fingers together, legs slightly apart, facing forward, symmetrical. Realistic proportions, medium poly game character, clean topology around shoulders, elbows and knees, diffuse texture with soft baked shading, neutral light. No text, no badges with letters, no flags, no base.
```

### 6. Guardia Metropolitana B: conductor del P-28
```text
Full body character, armored car driver of the Montevideo Metropolitan Guard, 1938, alternate history. Slim man about 24, narrow face, dark circles under the eyes, short brown hair flattened by a cap, grease on one cheek. Light grey one-piece mechanic coverall over a grey shirt and dark tie, sleeves buttoned, black leather belt with small pistol holster, short black leather gloves, black ankle boots. Round driving goggles hanging around the neck, modeled close to the chest. Oil stains on chest and thighs. Bare head, no helmet, no weapon. Strict A-pose, arms 40 degrees from the body, palms down, fingers together, legs slightly apart, facing forward, symmetrical. Realistic proportions, medium poly game character, clean topology around shoulders, elbows and knees, diffuse texture with soft baked shading, neutral light. No text, no flags, no base.
```

### Qué cascos llevarían
Los tres del repo, aparte y repintados: Stahlhelm oliva para los argentinos, Adrian gris azulado para los uruguayos y Stahlhelm gris claro para la Guardia. Hoy los argentinos y la Guardia usan el casco que ya trae fundido el soldado FPSC. Con cuerpos nuevos sin casco, los tres bandos podrían perderlo al caer.

## Control antes de aceptar un modelo
- Hombro, codo y rodilla con al menos tres anillos de malla.
- Manos separadas de los muslos y dedos sin fundir.
- Correaje pegado al torso: nada colgando que se estire al correr.
- Altura de 1,75 m, pies en y = 0 y mirando a +Z.
- Prueba en el juego: apuntar, agacharse, recargar y caer.

## Plancha «Ciudad 1938»
Una sola generación, nueve objetos en 3×3: horno de barro, pozo con arco de hierro, buzón, surtidor a manivela, sulky, moto militar con sidecar, zorra de vía, carrete de cable telefónico y armón de artillería. Tarea `01a2b043-09ea-7c2b-ad11-6498a4b32162`, modelo `01a2b044-5d82-73e1-954c-831b347e4d9a`.
Exportada, separada y corregida: `modelos/tripo_ciudad.glb` (original) y `assets/plancha_ciudad/` (copia liviana), con `tools/corrige_ciudad.py`. La moto salió sin sidecar. Los objetos por código de `CALLE` quedan de reserva.
Se reparten en `src/97fa_calle38.js`: Montevideo, Plaza Independencia, Formosa, Asunción y Colonia. Fuente y vista previa en `recursos/calle_1938/`.

## Plancha de civiles
Joven, señora, nene y obrero: `modelos/tripo_civiles.glb`, con `tools/tripo_civiles.py` (caras en `tools/tripo_caras.py`). Son figuras quietas de `DESFILE` (`src/46_desfile.js`): respiran y siguen con la cabeza al jugador. Fuente en `recursos/civiles_1938/`.

## Campamento y gente de campo
Dos generaciones HD v3.5 con textura de 2K, 28/12/2026. Campamento: tarea `01a2bb1d-1937-7aef-9f01-2dc47eaef833`, modelo `01a2bb1e-23d0-7738-a80f-c9f5db455f77`. Gente: tarea `01a2bb1d-39b0-7a92-82af-e74623ff767a`, modelo `01a2bb1e-5050-72dc-80f4-a302d06d4226`.
Se separan y corrigen con `tools/tripo_campo.py` (`modelos/tripo_campamento.glb`, `modelos/tripo_campo.glb`) y se reparten en `src/97fb_campamento.js`: Formosa, Andes y Miriñay. La fogata reemplaza a la anterior en todos los fogones de `fogon()`. Fuentes en `recursos/campamento_1938/` y `recursos/campo_1939/`.
