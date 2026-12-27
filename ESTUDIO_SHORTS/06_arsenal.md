# Arsenal reutilizable

Todo está en el repositorio. Licencias y autores: [`WOJTEK_SHORT/research/creditos.md`](../WOJTEK_SHORT/research/creditos.md). **Los modelos CC BY necesitan el crédito en la descripción de cada video.**

| Quiero… | Está en | Cómo se usa |
|---|---|---|
| Montar un corto desde un archivo | `herramientas/monta.py` | Ver `plantillas/corto.json` |
| Volver pintura un video o una foto | `herramientas/pincel.c`, `pinta.sh` | `PINCEL=./pincel ./pinta.sh foto.jpg sale.jpg 4.6` |
| Música de cámara propia | `herramientas/orquesta.py` | Violonchelo, violín, piano, arpa, acordeón, bombo y caja |
| Efectos sin licencias | `herramientas/sonidos.py` | Viento, pasos, cañón, fuego, aire, olas, motor, metal, animal |
| Mezclar con la voz al frente | `herramientas/mezcla.py` | Lee `corto.json` |
| Tiempos por palabra | `herramientas/palabras.py` | Respeta el texto del guion |
| Revisar el archivo final | `herramientas/revisa.py` | Informe y láminas |
| Láminas de contacto | `herramientas/hoja.py` | `hoja.py sale.jpg columnas ancho fotos…` |
| Soldado con manos, prendas y poses | `WOJTEK_SHORT/editing/estudio.js` | `soldado(e, i, { prenda: 'gorra' })` |
| Oso, de cachorro a adulto | `WOJTEK_SHORT/editing/estudio.js` | `oso(e)`, `ergue`, `enPatas` |
| Gorra polaca caqui o con camuflaje puma | `WOJTEK_SHORT/editing/gorra/` | GLB y generador |
| Suelos, pasto, humo, lluvia, brasas, camión, cañón | `WOJTEK_SHORT/editing/lugares.js` | Funciones que devuelven objetos de three.js |
| 28 escenas de ejemplo | `WOJTEK_SHORT/editing/tomas.js` | `node filma.cjs t13 carpeta --fotos 1,2` |
| Mapa de viaje animado | `WOJTEK_SHORT/editing/mapa.py` | Costas de dominio público |
| Relieve real | `WOJTEK_SHORT/editing/dem.py` | Alturas de cualquier lugar |
| Modelos, texturas y cielos | `WOJTEK_SHORT/editing/modelos/` | GLB, JPG y HDR |
| Más personajes y animaciones | `operacion-plata/` | Ver sus propios documentos |

Las voces no están ni van a estar aquí: son de personas reales.
