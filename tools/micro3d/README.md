# MICRO3D STUDIO (herramienta de assets 3D de Aethrion 1922)

Estudio liviano para hacer modelos 3D a partir de fotos o dibujos y dejarlos listos para el juego.

## Puesta en marcha
```bash
cd tools/micro3d
npm install
npm run dev            # http://127.0.0.1:3000 (solo en la máquina local)
npm run build && npm start   # versión compilada
```
El servidor escucha solo en `127.0.0.1`, porque reenvía imágenes a servicios externos. Para abrirlo desde el celular en la misma red: `MICRO3D_HOST=0.0.0.0 npm run dev`, solo en una red de confianza.

## Qué hace
- **Sin conexión** (modo principal):
  - imagen → 3D por silueta y relieve;
  - 4 caras (casco visual);
  - fotogrametría liviana;
  - suavizado Taubin, relleno de agujeros, aristas duras y suaves, LOD0/1/2.
- **Exportación:** GLB, OBJ, PLY y STL.
- **Importación:** GLB, OBJ, PLY, STL y XMODEL_EXPORT. Este último sirve solo para modelos propios: no metas al juego assets extraídos de otros juegos.
- **Complementos en la nube, opcionales:**
  - piden autorización explícita antes de enviar una imagen;
  - se ven en *Motor / Plugins*.

  | Complemento | Uso | Licencia |
  |---|---|---|
  | TRELLIS.1 / TRELLIS.2 (Spaces de Hugging Face) | Imagen → GLB con textura, la mejor calidad gratuita | MIT |
  | Poly Haven | Texturas | CC0 |

  - TRELLIS tiene cola y cuota diaria; si falla, el motor local sigue funcionando.

## Del modelo al juego: `npm run aethrion`
El comando `cli/aethrion.ts` convierte cualquier GLB/OBJ/PLY/STL al formato que usa el motor (Three.js r128, Moto G84):
- lo orienta con Y arriba y el frente hacia +Z, apoya la base en y=0 y lo centra en XZ;
- lo escala a metros reales (`--alto` o `--ancho`);
- recorta triángulos por colapso de aristas hasta `--tris`;
- **hornea la textura a color por vértice**, con una oclusión barata, y la descarta. Así queda un material único y compartido, igual que en `recursos/cascos`.
- escribe un GLB mínimo (POSITION + NORMAL + COLOR_0) en `assets/models/<categoria>/`;
- registra el crédito en `docs/CREDITOS_MODELOS.md` cuando se le pasa `--licencia`.

```bash
npm run aethrion -- modelo.glb --nombre cantimplora_eis --categoria props \
  --alto 0.25 --tris 600 --frente +x --autor "Autor" --licencia CC-BY-4.0 --fuente https://...
```
`--zarriba` sirve para GLB que vienen con Z arriba, como Blender sin convertir o el de cascos de Volmet. `--color #rrggbb` pinta un color plano.

En el juego se carga con `GLTFLoader` y `new THREE.MeshLambertMaterial({vertexColors: true})`. El patrón completo, con caché, paletas por facción y montaje en el hueso, está en `recursos/cascos/cascos_gw.js`.

### Presupuestos orientativos (Moto G84)
| Tipo | Triángulos |
|---|---|
| Casco, gorra o accesorio de cabeza | 600–1.500 |
| Arma de NPC en tercera persona | 800–2.000 |
| Prop chico (cajón, cantimplora, radio) | 200–800 |
| Prop grande (carro, pieza de artillería) | 2.000–6.000 |

## Personaje desde dos fotos en T-pose: `cli/inflar_tpose.py`

Arma una malla cerrada a partir de una foto de frente y otra de espalda (fondo de estudio liso) por «inflado» de
silueta: el grosor de cada punto sale de su distancia al borde, así brazos, piernas y cabeza quedan como tubos
redondeados. Necesita Python con numpy, scipy y Pillow.

```bash
# alta (color por vértice, ~200k triángulos)
python3 cli/inflar_tpose.py frente.jpg espalda.jpg soldado.glb --alto 1.8
# low-poly para el juego (~5.500 triángulos, atlas frente|espalda de 512 px, ~170 KB)
python3 cli/inflar_tpose.py frente.jpg espalda.jpg soldado_lp.glb --paso 12 --textura 512
```

Opciones: `--paso` (px por celda), `--k` (achatado de la sección), `--suavizado`, `--contorno` (suavizado del
borde), `--borde` (px del borde que toman el color del interior, saca el halo del fondo y la luz de recorte).
En el juego, al cargar el GLB con textura, poner `map.encoding = THREE.LinearEncoding` (el motor trabaja en lineal;
con sRGB se ve oscuro).

Límite: es 2,5D. Lo que ninguna de las dos fotos ve (costados, entre brazo y torso, debajo del ala del casco) se
inventa como un perfil redondeado; cartucheras y cantimplora quedan pegadas al cuerpo; no tiene esqueleto. Sirve
para NPC lejanos o como base de modelado, no como personaje AAA.

`npm run aethrion` conserva ahora el color por vértice (COLOR_0) de un GLB sin textura, por vecino más cercano.

## Flujo recomendado
1. Foto del objeto sobre un fondo liso, o 4 vistas (frente, lado, atrás, arriba).
2. En la app:
   - *Imagen → 3D*, para algo rápido y sin conexión; o
   - *Motor / Plugins → TRELLIS.2*, para más calidad, autorizando el envío.
3. Revisar en la vista y ajustar las medidas en cm. Después *Exportar Modelo → GLB*.
4. Pasarlo por `npm run aethrion` con el presupuesto y la licencia correctos.
5. Cargarlo en el juego, siguiendo el patrón de `recursos/cascos/cascos_gw.js`.

## Cambios respecto del original
- Se quitaron Gemini (apuntaba a un modelo inexistente y no hace falta), Depth Anything (el motor local ya estima el relieve) y el paquete C++ para Windows 7.
- `esbuild` pasó a ^0.27 (chocaba con vite 8) y se sacó `@google/genai`. `tsc --noEmit` queda limpio.
- El servidor escucha solo en `127.0.0.1` y el User-Agent ya no apunta a un sitio ajeno.
- Se corrigió la barra superior: el texto de autoguardado tapaba el botón «Nuevo».
- Se agregó el comando `aethrion` (dependencias: `jpeg-js` y `pngjs`, en JS puro).
