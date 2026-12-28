# Bote de remos de servicio, tipo 1939

Bote del puesto de la Prefectura General Marítima en la campaña del Miriñay. Reemplaza al salvavidas de barco (`n_bote`), que estaba mal para ese papel.

**Es una reconstrucción de tipo.** No encontramos plano ni foto de un bote de la Prefectura de 1939. Las proporciones salen de fuentes generales sobre botes de remo de banco fijo y botes de servicio de tingladillo. Los colores, «P. G. M.» en las amuras y «MIRIÑAY» en el espejo son licencia nuestra: ningún documento los respalda.

| Modelo | Qué es | Triángulos |
|---|---|---|
| `m_bote38` | Casco completo. Partes: `raiz` y cuatro horquillas `horqPb`, `horqPe`, `horqRb`, `horqRe` (P popa, R proa; b en +x, e en −x), que giran sobre su propio origen | 12 316 |
| `m_bote38_3` | Casco lejano, un solo dibujo | 1 192 |
| `m_remo38` | Remo de 2,70 m; origen en la chumacera, pala hacia +z | 644 |
| `m_timon38` | Timón con herrajes y caña; origen en el eje de giro | 624 |
| `m_bichero38` | Bichero de 2,10 m, origen al centro | 232 |
| `m_achic38` | Cabo adujado, rezón y achicador; apoya en y=0 | 1 220 |

## Medidas (metros; x costado, y arriba, z a proa; y=0 en la flotación)

| | |
|---|---|
| Eslora de roda a espejo | 5,18. Con argolla de proa y herrajes del timón, 5,22 |
| Manga | 1,56 |
| Calado del casco | 0,18 (el timón baja a 0,24) |
| Francobordo | 0,36 al medio; cerca de 0,58 en proa y 0,46 en popa |
| Bancadas de los remeros | tapa a 0,16; centros en z −0,25 y +0,85 |
| Horquillas | x ±0,75, y 0,40, z −0,70 y +0,40 |
| Pedalines | y 0; z −1,03 y +0,07 |
| Cámara de popa | tapa a 0,17, de z −2,30 a −1,62, con brazos hasta −1,46 |
| Panas | a −0,10, de z −1,95 a +1,75, más angostas en las puntas |

Construcción: ocho tracas por banda con el escalón de cada tabla, cuadernas cada 0,30, sobrequilla, durmientes, curvas de bancada y de espejo, buzarda y quillote de popa.

## Fuentes de proporciones
- [Angus Rowboats, geometría de remo con banco fijo](https://angusrowboats.com/blogs/news/fixed-seat-rowing-geometry): 44 a 48 pulgadas entre horquillas, horquilla 13 pulgadas a popa del canto de la bancada, pedalín a 26 y horquilla de 8 a 11,5 sobre el asiento. Acá la separación es de 1,50 m (59 pulgadas), mayor que esa recomendación, porque la manga es de bote de servicio.
- [CLC Boats, largo del remo](https://clcboats.com/blogs/life-of-boats/geometry-of-rowing).
- [Montagu whaler](https://en.wikipedia.org/wiki/Montagu_whaler), bote de servicio de tingladillo.

## Láminas
`t350` color (2048 × 2048), `t351` relieve y `t352` brillo, aspereza y metal (1024 × 1024). Las pinta el programa, sin fotos. Material: `src/26b_bote38_mat.js`.

Se rehace con `python3 tools/bote_remos.py` y después `python3 build.py`. Con `python3 tools/bote_remos.py malla` no se repintan las láminas.
