# Análisis de recursos del juego (2026-11-29)

## 1. Qué hay

| Recurso | Cantidad / tamaño | Dónde | Uso actual |
|---|---|---|---|
| Código del juego | unos 4,4 MB de JavaScript en módulos (`src/`, `v40/src`, `vGAI/src`, `v50/src`) | ver README | Todo el juego: 20 misiones y sus sistemas. |
| Motor 3D | Three.js r128 embebido; GLTFLoader r128 en `vendor/` | `vendor/` | Funciona sin internet; el GLB se puede cargar con respaldo procedural. |
| Modelos | Procedurales (código), sin límite de detalle; 16 fichas JSON en `assets/models/` | `src/*`, `v38_lib`, `v32_lib`, `v40/modelos_v40` | Soldados de 7+ facciones, 15+ vehículos, aviones, grifos, dragones, edificios con interiores, puertas 3D. |
| Texturas | 9 de soldado y equipo (64 px), texturas de lienzo generadas en código | `assets/textures`, `src/v36*` | Detalle de uniformes, equipo, tablones. |
| Sonido de juego | 61 mp3 + 53 ogg + 44 wav (≈25 MB), 53 clips normalizados a −16 LUFS | `assets/audio/` | Armas, explosiones, pasos, motores, ambiente, puertas. |
| Voces y efectos de voz | 78 mp3 + 88 wav (≈29 MB): 77 líneas Kokoro (v40 + v50), órdenes alemanas (dialogos), carga de infantería y silbato, ítems (cantimplora, botiquín, bangalore…), subfusiles (Beretta, MP40, PPSh, Sten, Thompson), vehículos, agua y fuego | `assets/voz/` | Las voces Kokoro y algunos efectos están en uso. **Sin usar todavía: silbato y carga de infantería, ítems, subfusiles, órdenes de combate grabadas.** |
| Pipeline de voz | Kokoro-82M local, gratis, en español (`em_alex`, `em_santa`, `ef_dora`) | `tools/voz/` | Se pueden generar voces para todas las misiones sin costo. |
| Pipeline 3D por IA | Space TRELLIS.2 (imagen → GLB PBR), script de catálogo | `hf-space/`, `tools/assets/` | Necesita token de Hugging Face; sin probar en el juego con un GLB real. |
| Cerebro Aethrion | Motor cognitivo completo (genética, emociones, memoria, GOAP, cultura) | `iron-v1-demo/ai/` | Parcial en el combate (miedo, moral, dudas, órdenes). Demo de 28 habitantes. |
| Agentes | 12 agentes del proyecto | `.claude/agents/` | Usados en v50/v51. |
| Referencias | renders (MG 08, muralla, fusil 1909, SMG), fotos de ejemplo | `assets_graphics/renderes`, `hf-space/assets/ejemplos` | Insumo para TRELLIS o Meshy. |

## 2. Qué se puede hacer con lo que hay (sin comprar nada)

1. **Carga con bayoneta con sonido:** usar `charge/silbato.wav` y `carga de infanteria.wav` cuando el oficial ordena «¡A la bayoneta!» (RIF50 ya tiene la orden).
2. **Subfusiles con sonido propio:** asignar MP40, PPSh, Sten, Thompson y Beretta a las armas automáticas de cada facción, en lugar del clip genérico.
3. **Botiquín, cantimplora y bangalore:** objetos curables y un torpedo bangalore para abrir alambradas (Tres Cruces, Muro de Varn).
4. **Órdenes de combate habladas** para los oficiales de Veyrn y Praga con los clips de `dialogos/`, y voces Kokoro para todas las líneas de las misiones 13–18 (hoy solo tienen voz el 19 y el 20, más 8 líneas sueltas).
5. **Civiles con vida propia** en Falkenbrück y Karsk con el cerebro de Iron v1 (necesidades, rutinas, miedo al bombardeo), sin modelos nuevos.
6. **Modelos GLB** de armas y vehículos con TRELLIS.2 (solo falta el token de Hugging Face), con el respaldo procedural que ya existe.
7. **Soldados con esqueleto real** a partir de modelos en pose T (Meshy, rigging automático), con retargeting sobre las articulaciones que ya usan LOCO50 y BAY50.
8. **Extender RIF50 y BAY50** a ametralladores, oficiales, zapadores y médicos: la arquitectura ya es modular por clase.
9. **Tráiler** grabando el juego con Playwright (cámaras de `cine9`) y montándolo con Adobe Express o Canva.
