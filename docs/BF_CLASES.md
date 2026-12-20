# Battlefield · clases, armas y cargamentos (tanda 8)

Código: `v50/src/conquista_v50.js` (tabla `CLS`, `clsFor`, `loadout`, roles de bots), `v50/src/bfhud_v50.js` (ficha y visor de clase),
`unificado/src/launcher.html` (selector del launcher). Los ids de clase no cambiaron: los guardados (`aethrion_save_v1` → `ops.bf.cls`) y el
menú viejo siguen valiendo. Los nombres nuevos se aceptan como alias.

## 1. Relevamiento: armas jugables del juego

| Arma | Primera persona (jugador) | Tercera persona (bots) | Bando / canon |
|---|---|---|---|
| Fusil de cerrojo | `rifle`: en Volskaya el rig del Berthier (`RfB`); en Veyrn el V98 (`ARMA_V98`) | `G_rifle` = V98 (1,25 m); Volskaya enemigo además con `vgai_npc_rif` (Berthier) | Fusil Volsk M11 (Volskaya) · Fusil Veyrn V98, 9×56 R (Veyrn) |
| Fusil viejo | `gewehr` (rig `RfG`), ranura que crea `rifles_vgai.js` | no tiene modelo propio en armas_3p | Fusil Veyrn G-88, 7,92 (sólo Veyrn) |
| Carabina | Ma. 1909 (`ma1909_v50.js`): rig propio mientras la clase es Zapador | `carb` = V98 al 85 % (1,09 m); la Ma. 1909 procedural sólo en vista previa | carabina de zapadores |
| Subfusil | `smg`: Sten (`STN`) en Volskaya; Sturm V22K en Veyrn | `G_stv` = V22K (0,90 m) | Subfusil Sorvin M21 (Volskaya) · Sturm V22K «Varnholt» (Veyrn) |
| Ametralladora ligera | **ranura nueva `lmg`** (esta tanda): rig Type 99 (`T99`) | `G_bar` = VMG19 (1,21 m) | Ametralladora ligera Volsk LM-21 (Volskaya, nombre provisional) · V-MG 19 «Karsk» (Veyrn) |
| Revólver / pistola | `revolver` (rig `rv`) | `c96` = C10/22 (0,29 m) | Revólver Karsk M95 (Volskaya) · Pistola V-08 (Veyrn) |
| Sable | **ranura `sword`** (esta tanda): `VM32.R.sb` (sable de caballería GLB) | sable + vaina + correas del GLB (MRAE, `ANIMSOLD.sable`) | sable de caballería de oficial |
| Antitanque | `atrifle` (`AT`), vía `WEAPONS_VGAI.giveAtRifle` | `G_bar` estirada ×1,3 en el largo (1,57 m) | Fusil AT-18, 13,2 mm |
| Granada de mano | `P.grenades` | los bots tiran (`tryGrenade`) | — |
| MG 08 Maxim | USAR sobre el afuste del mapa | sirvientes (fuera de PROCSOLD) | pesada, sin clase |

Clases de partida (antes): `assault, support, medic, recon, at, zapador, cabo, teniente, fusilero`. Las ranuras del jugador eran
`rifle, smg, revolver, atrifle`; «Soporte» no tenía ametralladora y «Teniente» no tenía sable.

## 2. Ranuras del jugador

`rifle`, `smg`, `revolver`, `atrifle` (ya estaban) + `lmg`, `sword` y `gewehr` (ahora se pueden elegir). `lmg` se crea al desplegar
(Volskaya 30 tiros, 210 de reserva, 20 de daño, cadencia 0,10 s; Veyrn 26 tiros, 156 de reserva, 24 de daño, 0,13 s; el cargador
de la V-MG 19 es de 26 según `docs/VEYRN_VMG19.md`). `sword` no tiene munición: el tajo lo da el motor (`swordAtk`). Como pasados
los niveles de la campaña (> 12) el motor sólo dibuja la pistola en primera persona, CQ50 envuelve `vmKey32` para mostrar el sable
(`sb`) cuando `P.cur === 'sword'`.

## 3. Clases nuevas por rol y bando

Cada clase tiene uno o dos cargamentos por bando. Se elige en la ficha del visor (chips «cargamento»), en el select de la pantalla
ABATIDO y en el launcher. El texto de la descripción sale de la misma tabla que arma al jugador (`CQ50.clsFor(id, bando, cargamento)`).

| Clase (id) | Rol | Bando | Cargamento 0 | Cargamento 1 | Granadas | Descripción |
|---|---|---|---|---|---|---|
| Fusilero (`fusilero`) | fusil | Volskaya | Fusil Volsk M11 · Revólver Karsk M95 | — | 3 | Infantería de línea: fusil con bayoneta calada y revólver. |
| | | Veyrn | Fusil Veyrn V98 · Pistola V-08 | Reservista: Fusil G-88 · Pistola V-08 | 3 | Infantería de línea: V98 con bayoneta; la reserva usa el G-88 viejo. |
| Asalto (`assault`) | asalto | Volskaya | Subfusil Sorvin M21 · Revólver | Granadero de asalto (mismas armas) | 4 / 6 | Subfusil y granadas para entrar en las posiciones. |
| | | Veyrn | Sturm V22K · Pistola V-08 | Granadero de asalto | 4 / 6 | Tropa de asalto del Imperio, culata plegable. |
| Ametrallador (`support`, antes «Soporte») | apoyo | Volskaya | Ametralladora ligera Volsk LM-21 · Revólver | Apoyo con subfusil (Sorvin M21, reserva 450) | 2 | Apoyo de fuego del pelotón. |
| | | Veyrn | V-MG 19 «Karsk» · Pistola V-08 | Apoyo con subfusil (V22K, reserva 450) | 2 | V-MG 19, fusil ametrallador de cargador de 26. |
| Tirador (`recon`, antes «Reconocimiento») | tirador | Volskaya | Fusil M11 con zoom · Revólver | — | 1 | Fusil de cerrojo con zoom para tirar de lejos. |
| | | Veyrn | V98 con zoom · Pistola V-08 | Tirador con G-88 | 1 | Ídem. |
| Antitanque (`at`) | antitanque | ambos | AT-18 · Revólver / Pistola | AT-18 · Fusil | 2 / 1 | Cazacarros con el AT-18 de 13,2 mm. |
| Zapador (`zapador`) | zapa | ambos | Carabina Ma. 1909 · Revólver / Pistola · pala | Subfusil · Revólver / Pistola · pala | 6 / 4 | Sacos terreros, trinchera, nido de MG (CQ_ZAPADOR). El cargamento 0 es el que ya fijaba `ma1909_v50.js`. |
| Médico (`medic`) | sanidad | ambos | Revólver / Pistola · Subfusil | Revólver / Pistola · Fusil | 2 | Cura aliados cercanos y a vos. |
| Cabo (`cabo`) | cabo | ambos | Fusil · Subfusil | Subfusil · Revólver / Pistola | 3 | Jefe de grupo. |
| Oficial (`teniente`, antes «Teniente») | oficial | Volskaya | Revólver Karsk M95 · **Sable** | Subfusil Sorvin · Revólver · Sable | 2 | Revólver y sable de caballería; el sable se saca en el asalto. |
| | | Veyrn | Pistola V-08 · **Sable** | Sturm V22K · Pistola · Sable | 2 | Ídem. |

Alias de ids: `asalto→assault`, `ametrallador|apoyo→support`, `sanitario|medico|médico→medic`, `tirador|reconocimiento→recon`,
`antitanque→at`, `zapa→zapador`, `oficial→teniente`, `fusil→fusilero` (`CQ50.alias`).

Todas las armas del juego quedan cubiertas por alguna clase: fusil (M11 / V98), G-88, carabina Ma. 1909, subfusil (Sorvin / V22K),
ametralladora ligera (LM-21 / V-MG 19), revólver y pistola V-08, sable, AT-18 y granadas. La MG 08 sigue siendo de afuste (USAR).

## 4. Bots por rol y arma de tercera persona

Cada bot lleva `b.role` (id de clase), `b.W` (BW del tipo + ajuste del rol) y `b.gun`. El tipo (`kind`: rifle, assault, mg, officer) sigue
mandando el comportamiento; el rol toca el arma y las cifras.

| Rol del bot | `kind` | Arma 3P | Ajuste |
|---|---|---|---|
| fusilero | rifle | `G_rifle` (V98) | — |
| tirador (`recon`) | rifle | `G_rifle` (V98) | alcance 110 m, puntería 0,72, cadencia 1,35 s |
| zapador | rifle | `carb` (V98 al 85 %, `mkGun('carb')`) | — |
| antitanque (`at`) | rifle | `G_bar` ×1,3 en el largo (AT-18) | cadencia 2,1 s, daño 52, alcance 95 m, cargador 5; sin bayoneta |
| asalto | assault | `G_stv` (V22K) | — |
| médico | assault | `G_stv`, kit sanitario de Volskaya | cura a un compañero a menos de 7 m (+14 PV cada 1,5 s) |
| ametrallador (`support`) | mg | `G_bar` (VMG19) | — |
| oficial (`teniente`) | officer | pistola `c96` + sable con vaina (PROCSOLD) | los enemigos (que salían con fusil) ahora llevan pistola |

Composición por escuadra: 1 oficial; por cada 5 puestos, 1 de subfusil (asalto / médico) y 1 de ametralladora; el resto de fusil
(fusilero, tirador, zapador, antitanque; el ciclo arranca desplazado según el bando).

Costo de vértices del arma por soldado (GLB liviano de `assets/models/weapons/3p/`, medido en los accesores): V98 3971 (2233 triángulos) ·
V22K 8270 (4844) · VMG19 5853 (3479; el AT-18 reutiliza la misma malla) · C10/22 2742 (2377) · sable con vaina y correas 2765 (2897).
Un oficial con pistola y sable suma 5507 vértices de armas; el fusilero 3971. El cuerpo del soldado procedural lo mide MRAE (no se tocó).

## 5. Límites y avisos

- El nombre de la ametralladora ligera de Volskaya (**LM-21**) no está en el lore: es provisional y hay que confirmarlo.
- En 3P, Volskaya y Veyrn comparten la geometría (V98, V22K, VMG19, C10/22); no se modeló nada nuevo. En 1P, Volskaya conserva sus rigs de V.GAI (Berthier, Sten, Type 99).
- Con el bando de Veyrn la ranura `lmg` se ve en 1P con el rig Type 99 y no con la V-MG 19: `smg_lmg_vgai.js` elige el modelo por nivel (17/18 = Volskaya) y no por bando. Queda anotado, no se tocó.
- Las MG de Volskaya en 3P (`vgai_smg_lmg_slot`) no las toma PROCSOLD («sin arma»): se animan con el esqueleto viejo. Para MRAE: reconocer ese nombre como tipo `mg`.
- `ARMAS3P.REAL` no tiene entrada para el AT-18 estirado; el largo sale de `escArma` (conserva el ×1,3). En los aliados `escArma` perdía el estiramiento al vestir al soldado; CQ50 fija `gun.userData.psKy = 1.3` en el arma del AT para que lo conserve (no se tocó procsold.js).
- Los zapadores bots llevan `carb` y no la Ma. 1909: los kits `sapper`/`eng` le cuelgan la Ma. 1909 procedural, que PROCSOLD rechaza («sin arma»). En el visor y en 1P sí es la Ma. 1909.
- Los oficiales aliados siguen saliendo de `arm13(.., 'p')` y PROCSOLD les pone la C96; los enemigos (que salían con fusil por `sp13`) ahora llevan la C96 en la mano.
- `entregas/` está en `.gitignore`: las capturas `bf_t8_clases_*.png` quedan en disco, no en el commit.
- Falta un perfil de animación de sable en 1P propio para el jugador: se usa el viewmodel `sb` del motor.
