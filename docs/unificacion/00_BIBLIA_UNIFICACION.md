# Biblia de unificación de Aethrion (fase 0)

Resumen de las tres auditorías. El detalle está en:
- [01_TECNICA.md](01_TECNICA.md): builds, motor, arquitectura, editor y pruebas.
- [02_CAMPANA.md](02_CAMPANA.md): niveles, orden de campaña, prólogo de Okrim, río Karanwa y problemas de diseño P1–P24.
- [03_MECANICAS_MUNDO.md](03_MECANICAS_MUNDO.md): matriz de mecánicas, esqueletos, lore en el motor, brecha visual y modelos.

Marcas usadas en esos documentos: [V] verificado en el código, [D] tomado de un documento del repo, [I] inferido.

## 1. Diagnóstico
1. **Hay un solo motor.** La cadena es v15 → v16…v39 → v40/41 → V.GAI → v50 → v51 → v52. Koruna IV, Black Sky, V.C. (Battlefield), Cap. 21/1, el XXI e Iron Front son esa misma base con otro menú y otros módulos al final. Unificar es reordenar, no portar.
2. **El riesgo real son los envoltorios.** `update()` está envuelta por 21 módulos; `fire` e `interact`, por 9. Hay 4 funciones declaradas dos veces y unas 3000 globales.
3. **No hay registro de niveles ni guardado común.**
   - Cada build oculta el menú de las otras con CSS.
   - El guardado son unas 30 claves de `localStorage` sin versión.
   - «Continuar campaña» no conoce los niveles 19 a 22.
4. **Builds desactualizadas.** Black Sky y V.C. se compilaron antes del último cambio de sus módulos base.
5. **Mecánicas encerradas en un nivel.** Las siguientes viven atadas a un nivel concreto:
   - construcción de defensas (nivel 11);
   - caballos (11);
   - morteros (5 versiones, en 10, 11, 17 y 21);
   - vehículos que maneja el jugador (3 esquemas);
   - médico (6 sistemas).

   Generalizarlas significa quitar las guardas `level===N` y las coordenadas fijas, y exponerlas como API. `LAB50` ya va en esa dirección.
6. **Esqueleto.** Todos los humanoides comparten los mismos 13 pivotes, pero hay 4 constructores de cuerpo y más de 10 animadores. El adaptador GLB para pose T ya existe (`PRAGA_MODELOS.adaptar`).
7. **El lore no está en pantalla.** Los dos soles, las dos lunas y el día de 25 h existen como datos (`AETH.astronomy`), pero ningún nivel los dibuja. Ghârn, kirrik y murgal siguen como ids viejos.
8. **Brecha visual.**
   - **Qué hace hoy el motor:** no usa sRGB ni tone mapping, no tiene sombras reales, usa Lambert con color por vértice y las cabezas son cajas.
   - **Prioridades de arreglo, en orden:**
     1. color ACES;
     2. sombras del sol que siguen al jugador;
     3. niebla exponencial;
     4. post: viñeta, grano, LUT y bloom;
     5. materiales PBR;
     6. caras y manos;
     7. soldados GLB.
9. **Cerebro autónomo.** Tiene tres capas a medio hacer:
   - **cerebro GOAP de iron-v1:** hoy solo modula miedo y moral;
   - **`brain_v50`:** borrador sin pruebas;
   - **Ollama:** solo genera frases.
10. **Editor.** `EDIT50` + `PIEZAS50` + `LAB50` es una base buena: tiene deshacer, presupuesto de triángulos, guardado y botón PROBAR. Le faltan disparadores, objetivos, rutas, consola, API y terrenos propios.
11. **Campaña: errores que viste como jugador.**
    - **Choques en la estación de Tokovsky:** en `cineIntro11` entran 9 NPC en un andén de 6 m, sin separación entre ellos y con una puerta mal ubicada. Es inferido; falta reproducirlo jugando.
    - **Objetivos difíciles de encontrar:** hay cinco canales de objetivo, y la brújula apunta al enemigo más cercano cuando la misión no le marcó un objetivo.
    - **Nombres del mundo real que quedan en los textos:** Stalingrado, Pávlov, Krupp, Mosin.

## 2. Arquitectura acordada
- **Launcher.** Un menú principal registra cada modo con `MODES.register` y cada modo carga su propio módulo, con una recarga de página por modo. Así no se pisan los envoltorios ni la memoria.
- **Guardado.** Un guardado único con versión, que migra las claves viejas.
- **Recursos.** GLB, texturas y voces van como archivos sueltos en `assets/` dentro del APK. Se sirven por `WebViewAssetLoader`, sin base64.
- **Editor.** Solo para PC y fuera del APK. Usa Level JSON v2, una API `AE.*` documentada, una consola JS y un modo por URL para que lo maneje un agente.
- **Online.** Queda en pausa hasta que exista el servidor. Va a ser para 4 jugadores y se prueba con 3.

## 3. Campaña unificada (propuesta de 02_CAMPANA.md)

| Acto | Contenido |
|---|---|
| **0 · Prólogo «Memorias de Okrim»** | Capítulos arcade de 1909 (ids 1–9), narrados como recuerdos rotos por desgarros del velo, al estilo de Metro 2033. El Nilo pasa a ser el río **Karanwa** («el que no olvida»), en el ultramar de Vardenia. Tebas pasa a **Tembara**, Heliópolis a **Heliora** y Alejandría a **Alhemara**. |
| **I · La Marca** | Campamento Tokovsky (aligerado) y nivel 10 |
| **II** | 11–13 |
| **III** | 14–15 |
| **IV** | 17 → 19 → 18 → 20 |
| **V** | 21 Las Dos Lunas y 21/1 |
| **VI** | Koruna IV (incursión y extracción) |
| **Operaciones libres** | Battlefield, Black Sky y los demás modos |

## 4. Decisiones del usuario (2026-12-09)
1. **Okrim es el protagonista de todas las misiones de Eisenmark.** Los nombres de papeles («Kovač», «Wolff» vía `NMX`) se unifican en Okrim, y el prólogo son sus memorias.
2. **El capítulo IX va en el prólogo.**
3. **Expedición del Karanwa en 1888 (E. H.).** Eisenmark mandó un **cuerpo expedicionario** al ultramar de Vardenia. Por eso el prólogo transcurre en 1888, no en 1909: el Okrim de 1922 es un veterano que recuerda su juventud. Hay que revisar los textos con «1909» del Acto 0.
4. **Nombres aprobados:** Karanwa, Tembara, Heliora y Alhemara.
5. **Mapas de referencia:**
   - `docs/img/mapas/aethrion_atlas_militar_1922.jpg`, el principal. Muestra a Veyrn, Prava, Zheng-Hua, Volskaya, Milan y Eisenmark en el continente central, la Cordillera de las Cuatro Coronas, **Vardenia** como tierra aparte al sudoeste, **Argentum** al sur y Cenova al norte.
   - `docs/img/mapas/aethrion_mapa_fantasia.jpg`, de estilo.

   El Karanwa se ubica en Vardenia.
6. **Base del núcleo:** a criterio técnico. Se toma **v52 + modos** (ver 01_TECNICA §6).
7. **Rendimiento:** «optimizar sin miedo».
8. **Pantallas de carga estilo CoD1** con la descripción de cada misión, y precarga del juego durante la carga.

## 5. Orden de trabajo propuesto
Se hace después de aprobar este documento.
1. **Línea base.** Correr todas las pruebas existentes sobre las builds actuales, antes de mover nada.
2. **Núcleo y menú.** Crear `unificado/` con launcher, `MODES.register`, guardado único y un APK con todo. En esta etapa cada modo sigue siendo su propio HTML.
3. **Editor.** Level JSON v2, `AE.*` y consola. No depende del resto.
4. **Campaña.**
   - Prólogo de Okrim.
   - Primera misión pasada a Eisenmark.
   - Trinchera con ghârn.
   - Arreglos de Tokovsky, de la brújula y de «Continuar».
   - Limpieza de nombres del mundo real.
5. **Mecánicas.** Generalizar defensas, morteros, caballos, vehículos, médico y cielo de guerra, y aplicar un esqueleto y un set de clips únicos.
6. **Mundo.** Módulo `AETH_MUNDO` con dos soles, dos lunas, reloj de 25 h, clima, fauna y flora, y las razas como proporciones sobre el mismo esqueleto.
7. **Visual.** ACES, sombras, niebla, post y PBR. Después, modelos: armas del usuario (la primera es la **C10/22**), modelos gratis y soldados de Meshy o Tripo.
8. **Online y servidor** (en pausa).
9. **Regresión completa y APK final.**
