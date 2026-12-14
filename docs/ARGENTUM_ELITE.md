# Argentum · Guardia Embozada «Sol de Hierro» (tropas de élite)

Guía de estilo creada a partir de cuatro óleos aportados por el creador (`recursos/referencias/argentum_elite/01–04`). Las imágenes son **referencia fuera del mundo**: no se empaquetan en el APK. De ellas se toma la silueta y los materiales, no los emblemas: las águilas, escudos y textos de los parches se sustituyen por el canon de Argentum (sol de ocho rayos, sin águilas).

## 1. Lo que se conserva de las referencias
| Rasgo | Ref. | Cómo queda en Argentum |
|---|---|---|
| Embozo de paño negro hasta los ojos | 01, 02, 04 | `embozo` en negro de caballería `negroCab 0x15161a` |
| Casco de acero tipo Stahlhelm con guardanuca | 02, 03, 04 | `stahl` pavonado `0x1c2230` con **sol de ocho rayos** de latón al frente |
| Coraza laminar (negra en 01, cuero en 04) | 01, 04 | `lamelar_arg`: hileras de cuero `cuero 0x6a3c20` (asalto) o negras (sable) con cordón de oro y sol en el pecho |
| Faja azul anudada con caída | 01, 03 | `faja_celeste`: celeste de Argentum `0x4f86c6`, nudo a la izquierda |
| Vivos naranja/rojo en cuello y puños | 02, 04 | Vivo **oro** `0xc8a030` (el naranja de la referencia se lleva al oro del Estado Mayor) |
| Alamares dorados en el pecho | 03 | `alamares_oro` solo para el capitán |
| Bandera azul y blanca | 03 | Se usa la bandera de Argentum existente (`UNIFORMES.bandera({pais:'arg'})`) |
| Sable/katana y revólver | 01, 02 | `cinto_sable` + `pistolera` (arma blanca de Argentum, no katana) |

## 2. Paleta fusionada
Base **estuario oscurecido** (`shade(estuario 0x27384d, .72)`), pantalón más oscuro (`.6`), guantes negros `0x141418`, cuero de cartucheras `0x6a3c20`, metales latón `0xb08a3a` y oro `0xc8a030`, faja celeste `0x4f86c6`. Es la paleta del Estado Mayor (estuario/oro) llevada a casi negro: se distingue de la línea verde a 100 m y no se confunde con la artillería (noche/rojo) ni con la caballería «Santo Jorge» (negro/plata).

## 3. Implementación (ya en el repo)
- `recursos/uniformes/uniformes_aethrion.js`: arma `UN.ARMAS.elite`; uniformes `arg_elite` (fusil), `arg_elite_sable` (sable + revólver, CQB) y `arg_elite_oficial` (capitán, sin embozo, alamares de oro, pantalón celeste). Equipo nuevo: `lamelar_arg`, `faja_celeste`, `alamares_oro` y el embozo (dentro de la cabeza, LOD con 3 niveles).
- `sm/src/sm_tropas.js`: roles `arg:elite`, `arg:elite_sable`, `arg:elite_oficial` (HP 90/85/110).
- Vista previa: `recursos/uniformes/galeria.html?id=arg_elite&D=2` y la lámina `recursos/referencias/argentum_elite/00_adaptacion_juego.jpg`.

## 4. Cómo se aplica en el juego
1. **Uso escaso**: pelotón de 4–6 (1 capitán, 1–2 de sable, resto fusil) como sorpresa de misión o defensa de objetivo clave; nunca como relleno.
2. **Campaña**: `SM.TR.enemy('arg:elite', x, z)` o `SM.TR.ally('arg:elite', x, z)` en Sarmiento 1899 y Varnholt para escoltas, asaltos nocturnos o la guardia del Hijo, Crist.
3. **Battlefield / Black Sky**: pelotón élite opcional en Argentum (1 por bando), con más HP y CQB. En Black Sky puede ser un *mini boss* con escolta.
4. **Comportamiento**: los de sable cierran distancia por cobertura y usan melee; los de fusil fijan; el capitán da la orden de asalto (pelotón de la IA de combate).
5. **Rendimiento**: mismo coste que un uniforme de catálogo (geometría congelada y cacheada por clave), LOD 0–2; el embozo y la coraza se simplifican en detalle bajo.
