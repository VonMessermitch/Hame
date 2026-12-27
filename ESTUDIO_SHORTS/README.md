# Estudio de shorts

Todo lo aprendido haciendo el corto de Wojtek, listo para el próximo.

| Documento | Para qué |
|---|---|
| [01 · Flujo de trabajo](01_flujo_de_trabajo.md) | Los nueve pasos y los comandos |
| [02 · Dopamina y atención](02_estudio_de_atencion.md) | Qué dice la ciencia, qué hacemos con eso y dónde está el límite |
| [03 · Ganchos](03_ganchos.md) | Receta, diez moldes y cómo descartar uno malo |
| [04 · Dirección](04_direccion.md) | Imagen, cámara vertical, luz, actuación, verdad |
| [05 · Producción](05_produccion.md) | Números, recetas y errores ya pagados |
| [06 · Arsenal](06_arsenal.md) | Qué se puede volver a usar y dónde está |
| [`plantillas/`](plantillas/) | Guion, investigación, créditos, publicación, `corto.json` |
| [`herramientas/`](herramientas/) | Montaje, mezcla, orquesta, efectos, pintura, subtítulos, revisión |
| [`ejemplo/`](ejemplo/) | Corto de 10 s hecho con tres fotos: `python3 hazlo.py` |
| [`WOJTEK_SHORT/`](../WOJTEK_SHORT/) | El caso completo |

## Agentes

Funcionan desde `.claude/agents/`; en [`agentes/`](agentes/) hay una copia para usarlos en cualquier otra herramienta. Alcanza con pedir: *"Usá el agente creador-de-shorts para hacer un corto sobre …"*

| Agente | Hace |
|---|---|
| `creador-de-shorts` | Dirige el proyecto entero, del tema al archivo revisado |
| `shorts-investigador` | Fuentes, y separa hecho, testimonio y leyenda |
| `shorts-guion-y-ganchos` | Promesa, ganchos, guion con tiempos, curva de interés |
| `shorts-direccion-visual` | Láminas, tomas en 3D, luz, cámara, continuidad |
| `shorts-sonido` | Voz con permiso, música original, efectos y mezcla |
| `shorts-montaje-y-revision` | Montaje, subtítulos, exportación y revisión real |
