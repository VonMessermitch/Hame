# Agentes de Aethrion — copia utilizable

Esta carpeta convierte la **Biblioteca de agentes** de [`docs/agentes.txt`](../agentes.txt)
en archivos de agente listos para usar (un archivo por agente, con frontmatter).
`docs/agentes.txt` sigue siendo la fuente original: si cambiás la biblioteca, cambiá
también el archivo correspondiente de acá.

| Archivo | Agente | Se ocupa de |
|---|---|---|
| [`00-ingeniero-principal.md`](00-ingeniero-principal.md) | Ingeniero principal / coordinador | Reglas del proyecto, reparto de trabajo, integración, entregas |
| [`01-arquitecto-integrador.md`](01-arquitecto-integrador.md) | A · Arquitecto / integrador | Dependencias, choques de nombres, build y regresión |
| [`02-entornos-mapas.md`](02-entornos-mapas.md) | B · Entornos y mapas | Sectores fusionados, edificios transitables, clima, LOD |
| [`03-personajes-armas.md`](03-personajes-armas.md) | C · Personajes y armas | Uniformes, siluetas, equipo, variación anti-clones |
| [`04-vehiculos-blindados.md`](04-vehiculos-blindados.md) | D · Vehículos y blindados | Modelos cacheados, IA vehicular, dotaciones |
| [`05-aviacion-criaturas.md`](05-aviacion-criaturas.md) | E · Aviación y criaturas | Aviones, dracos, pasadas de ataque |
| [`06-ia-combate.md`](06-ia-combate.md) | F · IA de combate | Percepción, coberturas, escuadras, aliados |
| [`07-diseno-mision.md`](07-diseno-mision.md) | G · Diseño de misión | Fases, checkpoints, objetivos, cinemáticas |
| [`08-primera-persona.md`](08-primera-persona.md) | H · Primera persona | Manos, armas, cerrojo, recargas |
| [`09-sonido.md`](09-sonido.md) | I · Sonido | Muestras, mezcla, ambiente, voces |
| [`10-hud-android.md`](10-hud-android.md) | J · HUD y controles Android | Doble pulgar, arrastre, ajustes |
| [`11-qa-limpieza.md`](11-qa-limpieza.md) | K · QA y limpieza | Congelados, flotantes, atascos, regresión |
| [`aethrion-mrae.md`](aethrion-mrae.md) | MRAE · Rigging, esqueletos y animación | Director técnico de personajes: esqueletos, IK, piel, locomoción, FP, melee; runtime `recursos/mrae/` y `docs/MRAE.md` |
| [`apex-graficos.md`](apex-graficos.md) | APEX · Gráficos en tiempo real | Luz, sombras, agua, niebla, humo, tela, materiales, memoria de video y rendimiento; detecta el motor y mide antes y después |
| [`aethrion-auce-black-sky.md`](aethrion-auce-black-sky.md) | AUCE · Black Sky Director | Modo Battle Royale PvPvE «Operation Black Sky» (fusión de G + F + lore); memoria en `docs/BLACK_SKY_BIBLIA.md` |

## Cómo usarlos

- **Claude Code:** los agentes de `.claude/agents/*.md` tienen el mismo contenido y se
  cargan solos; se invocan como subagentes y pueden correr en paralelo con archivos
  propios. Los de esta carpeta (`docs/agentes/`) sirven para cualquier otra
  herramienta: pegá el archivo como *system prompt* del subagente o como fase.
- **Cualquier chat sin subagentes:** pegá `00-ingeniero-principal.md` y después el
  bloque del agente que toque, en orden (primero assets, después misión, al final QA).
- **Máximo 5 en paralelo**, cada uno con archivos propios y una SPEC común con
  coordenadas, nombres exactos de funciones y reglas.
- **Los agentes no hacen commit.** Integra, prueba y hace commit el coordinador.

## Estudio de shorts

Agentes para cortos verticales. Guías, plantillas y herramientas en [`ESTUDIO_SHORTS/`](../../ESTUDIO_SHORTS/README.md).

| Agente | Se ocupa de |
|---|---|
| `creador-de-shorts` | El corto entero, del tema al archivo revisado |
| `shorts-investigador` | Fuentes: hecho, testimonio, discutido, leyenda |
| `shorts-guion-y-ganchos` | Promesa, ganchos, guion con tiempos, atención saludable |
| `shorts-direccion-visual` | Láminas, tomas en 3D, cámara, luz, continuidad |
| `shorts-sonido` | Voz con permiso, música original, efectos, mezcla |
| `shorts-montaje-y-revision` | Montaje, subtítulos, exportación y revisión real |
