# Capítulo 21/1 · Flora de Varesk (universo Aethrion)

El lore canónico (README §4) no describía flora. Estas especies se inventaron dentro del canon de Aethrion:
Varesk es un puerto norteño de Veyrn, a fines de octubre. El año tiene 410 días, hay dos soles y dos lunas,
y la religión es la Fe del Hacedor con sus santos y patronazgos canónicos de `iron-v1-demo/ai/culture/culture.js`: Bran (herreros y máquinas), Corvus (soldados y heridos), Ogmar (mineros y derrumbes), Alda (sanación y partos), Nerea (marineros y ahogados), etc.
Las colinas de Veyrn quedan al norte y la costa es eirhama.

| Especie | Dónde | Aspecto | Nota de lore |
|---|---|---|---|
| Tilo de San Bran | Plaza de la Aduana, ribera norte, avenida de la Estación | Copa redonda ocre (otoño) y hojas caídas al pie | San Bran es patrono de herreros y máquinas: bajo los tilos de la plaza se armaban las fraguas de feria. |
| Sauce de Santa Nerea | Orillas del canal y borde del puerto | Copa gris verdosa con ramas colgantes | Santa Nerea, patrona de marineros y ahogados: las viudas de pescadores atan cintas a sus ramas. |
| Pino de Ogmar | Colinas del norte y borde oeste del barrio de pescadores | Pino oscuro en pisos cónicos | San Ogmar, patrono de mineros y derrumbes: con su madera se apuntalan las galerías. |
| Brezo lunar | Solares y escombros de toda la ciudad | Mata baja de flor violácea pálida | Abre de noche bajo las dos lunas; se dice que «guarda la luz» de la Ámbar. |
| Cardo de Corvus | Escombros y bordes quemados | Tallo alto con cabeza negra-morada | San Corvus, patrono de soldados y heridos: «crece donde cayó un soldado». |
| Hiedra del Hacedor | Fachadas de edificios macizos | Placas verdes y, en parte, rojas de otoño | «Lo que el Hacedor sostiene, la hiedra lo abraza». |
| Junco eirhama | Costa y orilla del canal | Juncal de tallos pajizos con espigas | Los eirhama trenzan con él cestos y techos. |
| Geranio de Santa Alda | Macetas y jardineras junto a las puertas | Flores rojas y blancas | Santa Alda, patrona de la sanación y los partos: sus hojas se usan en cataplasmas. Don Ruwen «riega las macetas». |

## Técnica
- Módulo: `c211/src/c211_flora.js`, `C211.flora.n` (conteo por especie) y `C211.flora.ms` (tiempo de armado).
- Las piezas van a los lotes por sector (`K.sec` + `K.mt('gr')`), así que se dibujan en pocas llamadas.
- Solo los troncos de los árboles tienen colisión (`K.ob`, alrededor de 0,35 m).
- Se evita poner flora sobre edificios, rutas y utilería ya colocada (`C.okF`, `C.okLooseF`, `C.freeMineF`).
- Con `G.detail 0` se coloca la mitad.
- Medido: unas 260 piezas en 29 ms de armado (8 especies).
