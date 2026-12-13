# AETHRION · OPERATION BLACK SKY — Biblia del modo

Memoria permanente del modo. AUCE (`.claude/agents/aethrion-auce-black-sky.md`) la lee
antes de cada fase y actualiza **Estado** al terminar.

## 1. Decisiones confirmadas por el usuario
| Tema | Decisión |
|---|---|
| Red | Bots locales; arquitectura separada (autoridad / simulación) lista para servidor futuro. Nunca presentarlo como online. |
| Participantes | **Bots individuales** (todos contra todos, estilo PUBG). Escuadras de 1-3 quedan para el futuro online. |
| Cantidad | Configurable **hasta 30**, **16 por defecto**. |
| Aspecto de bots | Al azar entre **todos** los modelos de soldado del juego (Veyrn, marina de Veyrn, Volskaya, Eisenmark, tropas de otros niveles), con casco/equipo/cara variables. |
| Victoria | **Último en pie**, o **extracción** en puntos de difícil acceso (el camión del muelle y otros), custodiados por escuadras enemigas y mini bosses. |
| Duración | ~**18 minutos**. |
| Mapa | Mapa del nivel XXI (Varesk). No reemplazarlo. |
| Inserción | Zepelín de la misión XXI; salto manual o expulsión automática; caída libre y paracaídas. |
| Criaturas | Usar y **mejorar** orcos y trasgos existentes, mezclados con dos arquetipos nuevos propios (inspirados en criaturas de corrupción subterránea, sin copiar). |
| Vehículos | **Tranvía eléctrico blindado** con varios recorridos (en lugar de tren); **caballos** montables en algunos lugares. |
| Botín | Equilibrado: cofres, munición, armas, medicina, blindaje; calidades Común → Militar → Superior → Excepcional → Reliquia. |
| Calidad | Versión final AAA, sin maquetas; entregas por bloques probables en el Moto G84. |
| Agentes | AUCE solo para fases pesadas; el resto lo hace el coordinador directamente. |

## 2. Lore
- **Varesk, la noche siguiente a la evacuación.** Al ponerse la luna Ámbar se abrió
  sobre el puerto **La Fractura**: una grieta en el cielo que escupe ceniza violácea,
  interfiere la radio y corrompe a hombres y criaturas.
- Desertores, saqueadores y soldados perdidos de todos los bandos entran a la ciudad
  por lo que quedó: arsenales, **ámbar lunar** (fragmentos caídos de la Fractura,
  material de las armas Reliquia) y los transportes de extracción.
- El zepelín de la misión XXI es ahora un **transporte mercenario** que suelta a los
  combatientes sobre Varesk y sigue orbitando (resurgimiento en paracaídas).
- Nadie es aliado de nadie.

### Amenazas (capa biológica)
- **Engendros de la Fractura**
  - *Rastreros*: bajos, anchos, armadura de chatarra, ballesta; salen de alcantarillas y túneles.
  - *Brutos*: altos, encorvados, hacha y escudo de puerta arrancada.
  - *Orcos de guerra corrompidos*: orcos/trasgos existentes (`spawnE` v16) mejorados con venas negras, ojos brillantes y ceniza.
  - Cuanto más se cierra la Fractura, más engendros nacen en su borde.
- **Dracos**: ceniciento (rápido), acorazado (lento, territorial), explorador (alerta a otros). Nidos, retirada herido, atacan a cualquiera.
- **Mini bosses**: el Domador de Dracos (con dos dracos), el Carnicero de las Ruinas, el Vigía del Subsuelo (túnel de la estación), el Capitán Desertor (guardia pesada con máscara antigás).
- **Bandas**: con jefe, ocupan sectores (bastión en Almacenes, guarida en el túnel de la estación).

### Capa militar
Bots, armas, zepelín, tranvía blindado, caballos, suministros aéreos, estaciones de radio, resurgimiento.
Las dos capas interactúan: el ruido de un combate atrae engendros y terceros.

## 3. Ambiente (dirección de arte y sonido)
- **Jin-Roh**: paleta desaturada, llovizna, niebla baja, faroles de luz anaranjada, charcos; megáfonos con avisos de toque de queda distorsionados; guardia pesada con máscara antigás (inspiración de tono, no copia).
- **PUBG**: silencio tenso; disparos lejanos con dirección y eco; densidad de botín por zona (Fortaleza, Estación, Aduana = alto; Pescadores = mucho y bajo).
- **Corrupción / Fractura**: ceniza violácea, venas negras, distorsión, estática en la radio.
- **Mordheim**: ciudad maldita, bandas con jefe, ámbar lunar que brilla y atrae engendros.
- **Interfaz diegética de 1922**: brújula de latón, mapa de papel, placa de identificación, radio con estática.

## 4. Reglas de partida (valores iniciales, ajustables)
- Duración ~18 min; La Fractura en 5-6 fases (espera → cierre), daño creciente fuera.
- Resurgimiento: activo en las primeras fases (reaparición en paracaídas desde el zepelín; las estaciones de radio la adelantan); la placa queda en el suelo; desactivado en la última fase.
- Extracción: 2-3 puntos de difícil acceso (camión del Último Muelle + otros), se abren a mitad de partida, con guardia y mini boss.

## 5. Arquitectura
- Código del modo: `bs/src/*.js`; build: `bs/tools/build_bs.py` → `Aethrion_Black_Sky.html`
  (sobre la base de la versión XXI-only: `v51/tools/build_xxi.py`).
- Módulos actuales: `bs_auth`, `bs_loot`, `bs_bots`, `bs_zep`, `bs_fractura`, `bs_map18`, `bs_aufer`, `bs_extract`, `bs_match` (en ese orden en `build_bs.py` y `build_unificado.py`).
- Módulos previstos (originales): `bs_match` (MatchManager + BattleRoyaleManager), `bs_zep` (ZeppelinDeployment),
  `bs_zone` (La Fractura), `bs_loot` (Loot + inventario), `bs_bots` (bots individuales),
  `bs_res` (Resurgence), `bs_pve` (engendros, bandas, dracos), `bs_boss` (mini bosses),
  `bs_events` (eventos dinámicos), `bs_tram` (tranvía blindado), `bs_horse` (caballos),
  `bs_hud` (interfaz diegética), `bs_auth` (funciones puras de autoridad para un servidor futuro).
- Arnés de pruebas: `node <scratchpad>/t/run.js <html> <steps.js> <outdir>` (Playwright,
  pasos `{eval, wait, shot}`); en modo sin dibujo `__drive(n)` corre `update(1/60)`.
  Ejemplos en `<scratchpad>/w21c/` y `<scratchpad>/w21/reg.js` (regresión de niveles).

## 6. Plan por fases
0. Base: botón «Operation Black Sky» en el menú, build propio, agente AUCE y biblia.
1. Embarque en el zepelín, salto (manual/automático), caída libre, paracaídas, aterrizaje.
2. Bots individuales (16 por defecto, hasta 30) con aspecto al azar, saqueo, desplazamiento y combate; victoria por último en pie; estadísticas.
3. La Fractura (fases, daño, ceniza, distorsión, radio).
4. Botín e inventario con calidades; cofres, armas, munición, medicina, blindaje.
5. Resurgimiento (placas, estaciones de radio, reaparición en paracaídas, límites).
6. Engendros de la Fractura y dracos (IA y modelos nuevos/mejorados).
7. Mini bosses y extracción custodiada.
8. Tranvía eléctrico blindado con recorridos, caballos, eventos dinámicos.
9. Interfaz diegética y ambiente (Jin-Roh).
10. Rendimiento en Moto G84, QA y balance.

## 7. Estado
| Fase | Estado | Notas |
|---|---|---|
| 0 | hecha | `bs/tools/build_bs.py` -> `Aethrion_Black_Sky.html`; botón «OPERATION BLACK SKY» en el menú + pantalla de preparación (bots 1-30, 16 por defecto; dificultad). Modo `VARESK21.start({mode:'bs'})`: mapa XXI sin misión (sin actos, vallas, escuadra, enemigos guionados ni diálogos); cielo, zepelín y dragón vivos; `X21IA` inactiva. Misión normal intacta (`selfTest()` OK, niveles 1-21 sin PAGEERROR). |
| 1 | hecha | Embarque en el zepelín (cubierta, soldados en espera, sonido de motor/viento, vibración), ruta recta con dirección al azar dibujada en minimapa/mapa con distancia restante, salto manual (ESPACIO/E/botón SALTAR) o expulsión automática al final, caída libre con altímetro, paracaídas manual/automático (100 m), aterrizaje sin teletransporte con cámara animada. Bots saltan repartidos por la ruta hacia POIs ponderados. |
| 2 | hecha | Todos contra todos (bots individuales, uniformes al azar de todos los modelos), IA por niveles (<75 m, <180 m, resto), botín mínimo (cofres/cajas/bolsas en los puntos `VARESK21.br`), contador de vivos, parte de bajas, pantalla de resultado, espectador del asesino, victoria, limpieza al volver al menú. Cerco que se cierra (daño fuera de la zona) y rastreo tardío para garantizar final. Autoridad pura en `bs/src/bs_auth.js`. |
| 3 | hecha | `bs_fractura.js` (`BSFR`): 6 fases espera/cierre (95/55 … 24/28 s; radio ×.70 … 0; daño fuera 1→12 /s), centro siguiente dentro del actual y en tierra; muro violeta, ceniza violeta fuera del perímetro, viñeta y grano leve sólo en tierra, temblor de cámara, estática de radio, zumbido junto al muro; megáfono distorsionado (sirena + sílabas) en inicio, aviso de 20 s, cierre, fase nueva y final. Reemplaza el cerco viejo. |
| 4 | hecha | Calidades común→reliquia; cofres por zona en tres rangos (común / buena / de oficial, lámpara de color, ribete violeta en los de oficial) con densidad por zona; casco y chaleco que absorben y se desgastan; venda (2,4 s) y botiquín (5 s) con tiempo de uso cancelable; ámbar lunar (puntos, brilla, atrae engendros); MOCHILA (I/Tab o botón) con armas, blindaje, curas, munición, ámbar y mapa de la Fractura. |
| 5-6 | hecha (modo aparte) | **Black Auferstehung** (`bs_aufer.js`, `BSAUF`, misión `ba`): resurgimiento en fases I-III (placa en el suelo, 30 s base, estaciones de radio −8 s, mínimo 10 s, vuelta en paracaídas desde una nueva pasada del zepelín; «RESURGIMIENTO CLAUSURADO» desde la fase IV); engendros (orcos y trasgos corrompidos, rastreros con ballesta que salen de las alcantarillas, brutos con puerta-escudo) y dracos (ceniciento con aliento de ceniza, acorazado con carga, explorador que chilla y convoca); el ruido y el ámbar los atraen y atacan a jugador y bots por igual. |
| Mapas | hecha | Mapa XXI (Varesk) o mapa 18 (Varnholt, `bs_map18.js`: 14 zonas con densidad, río/acequia/lago, interiores como puntos de botín) elegibles en Black Sky y en Black Auferstehung. |
| 7 | hecha | **Extracción custodiada** (`bs_extract.js`, `BSEXT`): desde la fase III se abren 2 camiones de extracción dentro del próximo círculo (muelle/puerto/ciudadela preferidos, ≥110 m entre sí), anunciados por megáfono y marcados en minimapa (EXT, en el borde si están lejos), mapa de la mochila y mapa del zepelín. Cada uno lo guarda un **mini boss** con escolta: en Black Sky el **Coraza** (1700 PV, blindaje 38 %, ráfagas de ametralladora) + 3 guardias de la Autoridad; en Auferstehung el **Bruto Mayor** (1600 PV, puerta-escudo, golpe de área) + orco y 2 rastreros. Atados a su sitio (correa), vuelven si se los aleja. Abatido el jefe, el anillo pasa a verde: 12 s dentro del anillo → «EXTRAÍDO / A SALVO» (+1500). Si la Fractura deja el camión afuera, se pierde. Botín de jefe: nivel de oficial, chaleco reliquia, casco superior, botiquines y ámbar. Alcantarillas y radios también en minimapa/mapas. |
| 8-10 | pendiente | tranvía, caballos, eventos, interfaz diegética, rendimiento |

Decisión de inicio (fase 2): se aterriza **sólo con sable de abordaje**; fusil, subfusil, pistola, escopeta y ametralladora ligera, munición y vendas están en cofres/cajas.
Pruebas (headless): 16 bots y 30 bots, todos saltan y aterrizan fuera de colisiones, 14-29 bajas entre bots, partida termina con ganador en 340-630 s simulados; ~0.2-0.3 ms por cuadro (lógica nueva, media). Sin fugas tras 3 partidas (scene/obstB/enemigos/NPC/balas estables).
