# Soldados de Operación Plata

Veinticuatro soldados de los cinco uniformes del juego, con esqueleto, equipo, arma y dieciséis movimientos adentro de cada archivo. GLB en `assets/models/soldados/`, en metros (1,80 m), frente hacia +Z, pies en y = 0. Las fichas están en `soldados.json`.

![Vista previa](vista_previa.jpg)

| Archivo | Quién es | Triángulos | Huesos | Peso |
|---|---|---|---|---|
| `arg_enfermero.glb` | Enfermero argentino | 4.230 | 47 | 1753 KB |
| `arg_oficial.glb` | Oficial argentino | 4.462 | 47 | 1780 KB |
| `arg_soldado_1.glb` | Soldado argentino 1 | 6.049 | 47 | 1964 KB |
| `arg_soldado_2.glb` | Soldado argentino 2 | 5.615 | 47 | 1844 KB |
| `chi_ametrallador.glb` | Ametrallador chileno | 4.615 | 47 | 2392 KB |
| `chi_enfermero.glb` | Enfermero chileno | 3.448 | 47 | 1169 KB |
| `chi_oficial.glb` | Oficial chileno | 3.248 | 47 | 1126 KB |
| `chi_soldado_1.glb` | Soldado chileno | 3.615 | 47 | 1828 KB |
| `chi_soldado_2.glb` | Soldado chileno 2 | 3.615 | 47 | 1800 KB |
| `gen_gendarme.glb` | Gendarme argentino | 5.163 | 47 | 1720 KB |
| `mar_marinero_1.glb` | Marinero argentino 1 | 3.609 | 47 | 952 KB |
| `mar_marinero_2.glb` | Marinero argentino 2 | 3.651 | 47 | 955 KB |
| `mar_oficial.glb` | Oficial de Marina argentino | 3.536 | 47 | 931 KB |
| `par_disidente.glb` | Paraguayo disidente, franja roja | 5.449 | 47 | 1813 KB |
| `par_oficial.glb` | Oficial paraguayo | 4.164 | 47 | 1639 KB |
| `par_soldado_1.glb` | Soldado paraguayo con casco | 6.028 | 47 | 1837 KB |
| `par_soldado_2.glb` | Soldado paraguayo con gorra | 4.851 | 47 | 1737 KB |
| `uru_enfermero.glb` | Enfermero uruguayo | 5.385 | 47 | 1744 KB |
| `uru_guardia.glb` | Guardia Metropolitana | 4.335 | 47 | 1670 KB |
| `uru_guardia_oficial.glb` | Oficial de la Guardia Metropolitana | 4.164 | 47 | 1640 KB |
| `uru_oficial.glb` | Oficial uruguayo | 4.142 | 47 | 1643 KB |
| `uru_soldado_1.glb` | Soldado uruguayo 1 | 6.602 | 47 | 1909 KB |
| `uru_soldado_2.glb` | Soldado uruguayo 2 | 5.840 | 47 | 1816 KB |
| `uru_tripulante.glb` | Tripulante de blindado | 4.512 | 47 | 1628 KB |

## Movimientos

| Clip | Se repite |
|---|---|
| `quieto`, `apuntar`, `apuntar_rodilla`, `cuerpo_a_tierra` | sí |
| `caminar`, `caminar_relajado`, `agachado`, `correr`, `carga` (velocidades del juego: 1,3 · 1,3 · 1,2 · 3,4 · 4,9 m/s; avanzan en el lugar) | sí |
| `granada`, `golpe_pecho`, `golpe_cabeza` | una vez |
| `muerte_desploma`, `muerte_empuje`, `muerte_boca_abajo`, `muerte_explosion` | una vez, y queda en el último cuadro |

## Nodos

`uniforme` es el cuerpo y `equipo` el correaje (se puede ocultar). `casco` cuelga de `cabeza`. `arma` cuelga de la raíz y viene animada con cada clip: para cambiarla, ocultarla y poner otra en ese nodo. Los huesos llevan nombre en español con `_D` (derecha) o `_I` (izquierda): `cadera`, `cintura`, `pecho`, `cuello`, `cabeza`, `mandibula`, `clavicula`, `brazo`, `antebrazo`, `mano`, `muslo`, `pierna`, `pie`, `punta`, dedos, faldón y los que redondean hombros, codos, glúteos y rodillas.

La bayoneta no está: su licencia no permite repartirla suelta. Los chilenos van en la versión liviana del juego; la plancha entera está en `recursos/equipo_chileno/`.

Se rehacen con `node operacion-plata/tools/exportar_soldados.cjs` y después `node operacion-plata/tools/exportar_soldados.cjs junta`.

## Créditos que hay que mostrar

| Parte | Origen | Licencia |
|---|---|---|
| Cuerpos (todos menos los chilenos) | «Character models from FPS Creator Classic», Blush Bunny Girl, modificados | CC BY 4.0 |
| Chilenos y equipo de campaña | Tripo Studio, para este proyecto | propio |
| Casco Adrian | «Great War helmets», Volmet | CC BY 4.0 |
| Fusil y pistola argentinos, Type 99 | «Mannlicher M95» de Vasikle, «Steyr Hahn M1912» de MatthewZhiginas, «Nambu Type 99 Machine Gun» de Alexander Kirby | CC BY 4.0 |
| Fusil, subfusil y BAR uruguayos y paraguayos; Kar98K y Madsen chilenos | «Low-Poly Lebel M1886», «Low-Poly Danuvia 43M», «Low-Poly BAR 1918», «Low-Poly Kar98K», «Low-Poly Madsen Machine gun», de TastyTony | CC BY 4.0 |
| Pistola C96 | «C96 pistol», luka.macurov | CC BY 4.0 |
| Paso relajado, agachado, golpes, dos muertes y granada | «Universal Animation Library» 1 y 2, Quaternius | CC0 |
