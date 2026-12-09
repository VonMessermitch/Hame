# Uniformes de Praga, 1922 (kd_uniforme.js)

Biblioteca `PRAGA_UNIFORME` (`kd/src/kd_uniforme.js`, sólo THREE r128). Canon: amarillo corona `0xc8a030` y plata; el granate `0x7a1a24` está prohibido (`checkCanon()` lo verifica, pasa). Regiones: Vltara, Sedmá, Bosque Norte, Marca Fronteriza, Cuatro Coronas.

## Uniformes

| id | Nombre | Región | Notas de silueta |
|---|---|---|---|
| `kordek` | Oficial de Exploración vz.21 «Vltara» | Vltara | gorra de plato, bufanda carbón con franja amarilla, cinturón y Sam Browne |
| `keller` | Sargento Alpino vz.20 «Zvon» | Sedmá | casco, galones, radio con antena a la espalda |
| `kryger` | Zapador de Fortificación vz.20 «Durn» | Marca | pala, pico, alambre y carga, cizalla, polainas de lona |
| `vetr` | Tirador de Frontera vz.21 «Bosque Norte» | Bosque Norte | funda de casco más oscura y pesada, manta y tiras de camuflaje |
| `fusilero` | Fusilero de Línea vz.19 «Sedmá» | Sedmá | mochila, cartucheras, bayoneta |
| `milicia` | Milicia Territorial vz.14 «Valle» | Vltara | gorra de lana, manta en bandolera, sin casco |
| `montado` | Fusilero Montado vz.19 «Marca» | Marca | botas altas, espuelas |
| `estadomayor` | Oficial de Estado Mayor vz.21 «Hrad» | Cuatro Coronas | gorra de plato, pestañas de cuello con corona |

Anti-clones: bucket de geometría por semilla (3), tinte por instancia y semilla de casco. Cada soldado tiene sus propios materiales (`own:true`).

## API

`make({rol, region, seed, detail})`, `dress(rig, opts)`, `upgradeMk(g, {rol, region, seed, detail, own})`, `setDetail(0|1|2)`, `setHandPose(u, 'der'|'izq', pose)` (poses `fist, grip, relax, open, point`), `alignGrip(u, arma)`, `sockets(u)`, `bandera(region, opts)`, `stats()`, `checkCanon()`, `dispose()`, `adaptar(escena, opts)` (ver `MODELOS_SOLDADOS_IMPORTAR.md`).

## Manos y muñeca

Mano propia (palma, cuatro dedos, pulgar) bajo `mR`/`mL`. `U.applyPose` acepta `WRX/WRY/WRZ/WLX/WLY/WLZ` (por defecto 0). El arma sigue a la muñeca; en la ruta propia el fusil lleva flexión de muñeca -0.99 rad y pronación en el cerrojo.

## Vértices por soldado (cuerpo sin casco, ambas manos incluidas; medición en node antes de los últimos ajustes menores)

| id | hi | mid | lo |
|---|---|---|---|
| kordek | 9 970 | 4 168 | 1 724 |
| keller | 11 932 | 4 296 | 1 752 |
| kryger | 11 384 | 4 073 | 1 897 |
| vetr | 10 113 | 3 703 | 1 637 |
| fusilero | 10 784 | 3 843 | 1 741 |
| milicia | 9 811 | 3 382 | 1 704 |
| montado | 10 822 | 4 055 | 1 771 |
| estadomayor | 10 133 | 4 980 | 1 731 |

Casco (`PRAGA_CASCO`, aparte): ~5.2 k hi / 0.9 k mid / 148 lo (funda 6.5 k / 1.3 k / 226).
