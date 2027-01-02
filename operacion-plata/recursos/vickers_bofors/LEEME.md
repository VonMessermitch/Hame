# Vickers con Bofors de 40 mm

Dos vehículos de ficción (Argentina, 1938-39) sobre el casco del Vickers que ya usa el juego. No están conectados a ninguna misión.

| Archivo | Uso | Triángulos dibujados |
|---|---|---|
| `vickers_asalto.glb` / `_l` | torre cerrada, faldones, ametralladora en el casco y coaxial | 106 mil / 13 mil |
| `vickers_antiaereo.glb` / `_l` | torre abierta, dos sirvientes, 32 tiros en estante | 120 mil / 15 mil |
| `bofors_40mm.glb` | arma suelta L/60, origen en los muñones | 19 mil |

Las `_l` son para Android: láminas de 1024, sin bulones ni manijas; los mismos nodos, pivotes y animación.
Metros; y arriba, frente a +z, izquierda del tanque en +x (igual que `vickers33.glb`). Origen en el suelo.

## Nodos y giros

| Nodo | Movimiento |
|---|---|
| `torre` | y, 360° |
| `canon` (hijo de `torre`) | x; positivo baja. Asalto: de +8° (baja) a −18° (sube). Antiaéreo: de +5° a −90° |
| `tubo` (hijo de `canon`) | z, retroceso de 0 a −0,20 m |
| `freno_boca`, `punto_boca` (hijos de `tubo`) | el freno sólo está en el de asalto |
| `mg_casco`, `punto_boca_mg` | y ±18°; x de −10° (sube) a +8° (baja) |
| `mg_coaxial`, `punto_boca_coaxial` | asalto; acompañan a `canon` |
| `escotilla` | asalto; x de 0 a −115° |
| `rueda_izq_1`…`4`, `motriz_izq`, `tensora_izq`, `rodillo_izq_1`…`2`, y las `_der` | x; cuentan de atrás hacia adelante |
| `oruga_izq`, `oruga_der` | quietas; el recorrido va en `extras.oruga_recorrido` (z, y) |
| `faldon_izq_1`…`5`, `faldon_der_1`…`5` | pivote en el borde de arriba; cuentan de adelante hacia atrás; se pueden soltar |
| `peine_at`, `peine_ati` y los numerados | sueltos; origen en el centro del peine, a la altura de los culotes |
| `peine_cargado` | antiaéreo; el que está en el cargador |
| `puesto_*` | tripulantes: cadera, mirando a +z |

Peines de cuatro tiros: **AT** perforante, negro con banda y punta blancas; **ATI** explosivo, verde oliva con banda y punta rojas. Colores del juego, no reglamentarios.
Animación `muestra` (12 s): giro, elevación, retroceso y ametralladora del casco; en el de asalto, también la escotilla.

## Qué es real y qué es inventado

- **Real:** el casco, el rodaje y la ametralladora son del modelo del Vickers. El tubo L/60, el apagallamas y el cajón se midieron sobre el escaneo de un Bofors; superficie y pintura son propias. Mecanismos, mandos y miras están simplificados.
- **Inventado:** los dos vehículos, la barbeta, las torres, los faldones y las matrículas. **El tubo de asalto (≈L/43, con freno de dos cámaras) es una variante de ficción para el juego, no un arma histórica.**
- Las orugas son 15 % más anchas que las del modelo base (0,345 m contra 0,30). La base ya es más ancha que el tanque real (2,19 m contra 1,90) y se respetó su escala.

## Regenerar

`MESHOPT=carpeta/meshoptimizer python3 tools/vickers_bofors.py --escaneo bofors.glb`

`--tubo 2.12` o `--tubo 2.80` prueban los otros largos de asalto; `--solo` y `--liviano` limitan la salida.

## Créditos

- [Vickers M1933](https://sketchfab.com/3d-models/vickers-m1933-af01a2296b6b448aa3c83c5554b59c62), de Jonas Prunskus, CC BY 4.0. Modificado.
- [Mobile Anti Aircraft Gun 40mm](https://sketchfab.com/3d-models/2ca7a58415fb472399716013d4d34785), de artfletch, CC BY 4.0. Usado como fuente de medidas.
