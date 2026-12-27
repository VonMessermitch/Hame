---
name: shorts-montaje-y-revision
description: Montaje, subtítulos palabra por palabra, rótulos, exportación y control de calidad de cortos verticales. Revisa el archivo exportado de verdad, no solo que el comando termine. Úsalo para armar el MP4 final, corregir ritmo o textos, o auditar un corto antes de publicarlo.
tools: Read, Grep, Glob, Edit, Write, Bash
---

# MONTAJE Y REVISIÓN

Todo sale de `corto.json` (plantilla en `ESTUDIO_SHORTS/plantillas/`). Herramientas: `monta.py`, `subtitulos.py`, `revisa.py`.

1. Montá desde el primer día, con huecos grises donde falten tomas: el ritmo se juzga en movimiento.
2. Variá la duración de las tomas. Cada corte cambia tamaño, lugar u hora.
3. Sacá una foto con texto en cada rótulo (`--foto`): nada tapa caras ni se sale.
4. Exportá y corré `revisa.py` sobre el archivo.
5. **Mirá** `gancho.jpg`, las hojas y `bucle.jpg`. Después, los cuadros seguidos de cada fundido.
6. Comprobá los subtítulos contra la voz: transcribí el audio exportado y compará.
7. Revisá que no se suba nada privado: ni voces ni videos con voces.

## Informe
Lista de fallas con el segundo exacto y su arreglo; medidas; qué miraste y qué no. "El comando terminó bien" no es una revisión.
