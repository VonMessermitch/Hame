#!/usr/bin/env node
/* v50 · genera docs/CATALOGO_PIEZAS.md y la tabla de costos horneados a partir del JSON de test_piezas_v50.cjs
   Uso: node v50/tools/gen_catalogo_piezas.cjs <piezas_test.json> [docs/CATALOGO_PIEZAS.md] */
const fs = require('fs'), path = require('path');
const J = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), A = J.A;
const OUT = process.argv[3] || path.join(__dirname, '..', '..', 'docs', 'CATALOGO_PIEZAS.md');

/* piezas que conviene mejorar en un repaso posterior: id -> [prioridad A/M/B, motivo] */
const MEJORAR = {
  palacio_real: ['A', 'pesada (≈23 000 tris, 5 dibujos) y de 100 m de huella; partir en jardín / muralla / edificio y darle LOD'],
  granja_completa: ['M', 'conjunto de 90 × 80 m con cerca; conviene separarla en casa, galpón, corral y cerca'],
  casa_nilo: ['M', '8–10 dibujos por pieza (una textura por tamaño); unificar en un atlas; maciza, sin interior'],
  mezquita: ['M', '10 dibujos y 2 900 tris; unificar texturas; sin interior'],
  bunker_nilo: ['A', 'se construye en el lugar (sin giro libre ni escala), 25 dibujos, la puerta depende de un gancho de update; fusionar y volverlo plantilla'],
  drahtverhau_eis: ['B', 'delegada a la API del campamento: sin giro ni escala'],
  canon_krupp: ['B', 'ruedas y afuste fusionados: no se puede animar el retroceso'],
  casamata_hormigon: ['M', 'hoja blindada dibujada abierta (no interactiva); convertirla en puerta funcional'],
  refugio_enterrado: ['B', 'puerta fija (abierta o cerrada)'],
  torre_vigia_patas: ['M', 'la escalera de mano es decorativa: no se puede subir (usar torre_vigia_madera)'],
  torre_vigia_madera: ['B', 'rehecha: escalera larga (12 m para 6 m de altura); añadir variante en espiral / zigzag'],
  muralla_adarve: ['M', 'rehecha: verificar con IA (sendToWall22) y añadir rampa para vehículos; sin torre de enlace'],
  muralla_tramo: ['B', 'solo recto; faltan variantes con contrafuertes y con troneras'],
  puente_celosia: ['M', 'sin estribos ni pilas (se apoya en el suelo): agregar estribos de piedra como en Orlov'],
  loma_escalonada: ['M', 'escalones de colisión cuadrados contra una loma redonda; los bordes se sienten «en escalera»'],
  monticulo_arena: ['M', 'colisión en elipses escalonadas (cajas); se nota el escalón; mejorar con rampa suave'],
  diente_dragon: ['M', 'diseño nuevo: revisar proporciones y añadir variante con hierros'],
  caballo_frisa: ['B', 'rehecha: añadir alambre entre unidades continuas'],
  carpa_hospital: ['B', 'rehecha: sin cierre de los extremos ni puertas laterales'],
  tienda_campana: ['B', 'sólida (no se entra); añadir variante con interior'],
  tienda_conica: ['B', 'sobreexpuesta bajo la luz (material canvasT con emisivo del original)'],
  casa_sin_techo: ['M', 'rehecha: tejado inexistente; falta forjado intermedio y escalera interior'],
  casa_ruinas: ['B', 'rehecha: aleatoriedad fija por variante; añadir más piezas de escombro'],
  edificio_urbano_ruina: ['M', 'rehecha: macizo (sin interior); un interior caminable existe en edificio_apartamentos'],
  edificio_apartamentos: ['M', 'puerta trasera cerrada (decorativa); los puestos de tirador del nivel 14 no se incluyen'],
  catedral_ruinas: ['M', 'extraída tal cual: el interior del nivel 14 usa decoraciones por separado (cathDeco_31_14) que no se capturan'],
  granero_dos_plantas: ['B', 'puerta decorativa; el henil no tiene baranda'],
  barraca_karsk: ['B', 'interior copiado; sin luz'],
  palmera_datilera: ['B', 'las tres variantes son casi idénticas (misma semilla de forma)'],
  abeto_nevado: ['B', 'copa sin colisión; añadir tronco caído y variante sin nieve'],
  matorral: ['B', 'rehecha: pocas variantes'],
  pila_cajas: ['B', 'solapa con «cajas» del editor'],
  parapeto_sacos: ['B', 'solapa con «sacos» del editor'],
  fogata: ['B', 'llama estática y sin luz'],
  pozo_piedra: ['B', 'tejadillo texturizado con material propio (4 dibujos)'],
  casa_dos_plantas: ['M', 'el interior solo abarca la planta baja; faltan forjado y escalera'],
  muralla_portal: ['B', 'sin hojas de portón (vano libre)'],
  torre_celosia: ['B', 'el cuerpo en celosía es atravesable (solo las patas tienen colisión)'],
  grua_portico: ['B', 'sin animación de pluma'],
  hull_varado: ['B', 'rehecho el apoyo sobre calzos; colisión de una sola caja'],
  tranvia_volcado: ['B', 'colisión recortada respecto al original (sobredimensionada 1,3 m)'],
  escombros: ['B', 'rehecha: colisión de montículo en una sola caja'],
  plataforma_escalera: ['B', 'rehecha: macizo debajo; añadir variante hueca con acceso por debajo'],
  campo_crateres: ['B', 'sin hundimiento real del terreno (decoración plana)'],
};
const NOEXTRAIDAS = [
  ['Terreno de Karsk (costa, acantilados, mar, río, mesetas) y hierba de estepa instanciada', 'nivel 17 · hT17 / buildKarsk17', 'fusionados con la función de altura del terreno y con instancias del nivel'],
  ['Foso antitanque con un solo paso', 'nivel 18 · Muro de Varn', 'depende de hT18 (hundimiento del terreno)'],
  ['Iglesia con torre transitable, cuartel, fábrica de municiones, estación, talleres, ciudadela con túnel, torre de comunicaciones', 'nivel 18 · buildVarn18', 'en línea y entrelazados con collapse18 / towerDmg18; extracción parcial en casa_dos_plantas, muralla_* y torre_celosia'],
  ['Bastidores de tuberías, cargadero, refinería (calderas), muelles y agua del puerto', 'nivel 17 · Complejo Drovna / Puerto', 'listas K17.* y colisión de agua acopladas al nivel; se extrajeron tanque_deposito, grua_portico, vagon_estatico, hull_varado'],
  ['Edificios del campamento (Kuartel, Pionier, Panzer, Stahl, Kohle, Reiter, Luft)', 'nivel 11 · eis_campo_v50', 'sectores sellados dentro de un IIFE con constructor propio; los segmentos de trinchera y nidos ya están en EIS50.mod.campo (los registra el editor); la Drahtverhau se envuelve como drahtverhau_eis'],
  ['Murallas del fuerte con adarve y rutas de la IA', 'nivel 9 · fortWalls22 / WALL22', 'acoplado al estado WALL22 y a sendToWall22; la pieza muralla_adarve es una versión rehecha'],
  ['Ciudad del cepelín (tiles, edificios, base aérea)', 'nivel 12 · buildCity12 / buildBase12', 'mosaico de tiles instanciados por zona'],
  ['Puerto y fiordo (glaciares, hielo flotante, buques)', 'nivel 15 · buildFjord15 / nvDef15', 'modelos de buques y hielo son vehículos/escenario con estado propio'],
  ['Complejo de Taikin completo, lámparas con luz, reflectores, nidos AA', 'nivel 16 · buildTaikin16 / aaSite16 / lamp16', 'incluyen luces y estados (N16.lamps, N16.srch); se extrajeron gable16, block16, factory16, church31, ruin31'],
  ['Vehículos, cepelines, trenes animados, torres de asedio y arietes', 'niveles 9–12 y 17–20', 'los registra el editor (vehículos) o tienen animación y estado propios (mkTrain22, mkZep12, mkSiegeTower, mkRam9)'],
];

const cats = {}, est = { 'extraída': 0, 'rehecha': 0, 'no extraída': 0 };
A.meta.forEach(m => { cats[m.cat] = (cats[m.cat] || 0) + 1; est[m.estado] = (est[m.estado] || 0) + 1; });
const rng = (id, D, k) => { const c = A.cost[id] || {}; const v = Object.keys(c).filter(x => x.endsWith('|' + D)).map(x => c[x][k]); if (!v.length) return '–'; const a = Math.min.apply(null, v), b = Math.max.apply(null, v); return a === b ? '' + a : a + '–' + b; };
const totVar = A.meta.reduce((n, m) => n + m.variantes.length, 0);
const L = [];
L.push('# Catálogo de piezas (v50) — entornos y mapas');
L.push('');
L.push('Generado por `v50/tools/gen_catalogo_piezas.cjs` a partir de `v50/tools/test_piezas_v50.cjs` (' + J.fecha.slice(0, 10) + '). Código: `v50/src/piezas_v50.js` (se carga antes de `editor_v50.js`).');
L.push('');
L.push('**' + A.meta.length + ' piezas**, **' + totVar + ' variantes**: ' + Object.keys(est).filter(k => est[k]).map(k => est[k] + ' ' + k + (est[k] > 1 && k !== 'rehecha' ? 's' : (k === 'rehecha' && est[k] > 1 ? 's' : ''))).join(', ') + ' (más ' + NOEXTRAIDAS.length + ' grupos no extraídos, abajo).');
L.push('');
L.push('## Uso');
L.push('');
L.push('```js');
L.push('const p = PIEZAS50.byId.casa_aldea;                // o PIEZAS50.list.filter(q => q.cat === "casa")');
L.push('const r = p.crear(x, z, ry, { variante: "piedra gris · interior", escala: 1.2, y: 0 });  // x,z ABSOLUTOS');
L.push('r.g        // THREE.Group (1 malla por textura, geometría compartida y cacheada por pieza+variante+G.detail)');
L.push('r.ob       // colisiones agregadas (obstB y obst); r.cov coberturas; r.doors puertas funcionales');
L.push('r.quitar()  // saca malla, colisiones, coberturas y puertas; idempotente; NV.sig se invalida');
L.push('```');
L.push('');
L.push('- `variante`: índice o nombre (`p.params.variante`). `escala`: uniforme, rango sugerido en `p.params.escala`. `y`: elevación.');
L.push('- Giro: cualquier `ry` (las colisiones se transforman; en ángulos no ortogonales las cajas largas se dividen en tramos para no inflar el AABB). Con múltiplos de 90° la colisión es exacta.');
L.push('- Piezas **directas** (`directa:true`: `bunker_nilo`, `drahtverhau_eis`): se construyen en su sitio; `g` está en el origen con los nodos en coordenadas de mundo; sin escala y con giro limitado.');
L.push('- `p.costo = {tris, draws}` y `p.costoD[detail] = {tris, draws, verts, obs}` se rellenan al crear la primera instancia (valores medidos en la tabla de abajo).');
L.push('- Convención de suelos pisables del juego (la misma que `slab18`/`stairT18`): una caja `{h}` se pisa a `h+0,45`; las piezas de plataforma usan `h = F−0,45`, `y0 = F−0,4` y los peldaños `step:true`.');
L.push('- Puertas: las variantes «· interior» de las casas tienen pared hueca y puertas funcionales ([E], apertura de la IA, autocierre) integradas a `DOORS_ALL_V50.list`; al quitar la pieza se retiran. Los candidatos de puertas que generan los constructores originales se descartan (no se dejan puertas colgando en el origen).');
L.push('');
L.push('## Resumen por categoría');
L.push('');
L.push('| categoría | piezas | variantes |');
L.push('|---|---:|---:|');
Object.keys(cats).sort().forEach(c => { const ms = A.meta.filter(m => m.cat === c); L.push('| ' + c + ' | ' + ms.length + ' | ' + ms.reduce((n, m) => n + m.variantes.length, 0) + ' |'); });
L.push('| **total** | **' + A.meta.length + '** | **' + totVar + '** |');
L.push('');
L.push('Las categorías `soldado`, `vehiculo` (vehículos del juego), `bandera` y las piezas con función propia (MG 08, trincheras de EIS50.mod.campo, sacos, cajas, caballos y árboles simples) las registra el editor; aquí no se duplican. `vehiculo` incluye solo escenografía (vagones, cascos, restos).');
L.push('');
L.push('## Tabla');
L.push('');
L.push('Costo medido con `G.detail` 0 / 1 / 2 (tris y llamadas de dibujo por instancia; rango entre variantes). Vértices y colisiones por variante están en el JSON del test. «Mejorar» = A (alta) / M (media) / B (baja).');
L.push('');
L.push('| id | nombre | cat. | origen | variantes | tris D0/D1/D2 | draws D0/D1/D2 | vért. D1 | col. | estado | mejorar | notas de calidad |');
L.push('|---|---|---|---|---:|---|---|---:|---:|---|---|---|');
const order = ['muralla', 'casa', 'tienda', 'trinchera', 'fortif', 'vehiculo', 'arma', 'utileria', 'vegetacion', 'terreno'];
A.meta.slice().sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat)).forEach(m => {
  const mj = MEJORAR[m.id];
  L.push('| `' + m.id + '` | ' + m.nombre + ' | ' + m.cat + ' | ' + m.origen + ' | ' + m.variantes.length + ' | ' + [0, 1, 2].map(D => rng(m.id, D, 0)).join(' / ') + ' | ' + [0, 1, 2].map(D => rng(m.id, D, 1)).join(' / ') + ' | ' + rng(m.id, 1, 2) + ' | ' + rng(m.id, 1, 3) + ' | ' + m.estado + ' | ' + (mj ? mj[0] : '') + ' | ' + ((m.notas ? m.notas + '. ' : '') + (mj ? 'Mejorar: ' + mj[1] + '.' : '')).replace(/\|/g, '/') + ' |');
});
L.push('');
const pesadas = A.meta.filter(m => { const c = A.cost[m.id] || {}; return Object.keys(c).some(k => k.endsWith('|1') && (c[k][0] > 2500 || c[k][1] > 8)); }).map(m => '`' + m.id + '` (' + rng(m.id, 1, 0) + ' tris, ' + rng(m.id, 1, 1) + ' dibujos)');
L.push('Presupuesto de referencia (Moto G84 / Adreno 619, el editor admite ≈50 000 tris y 80 dibujos en total): la mayoría de las piezas cuesta < 1 500 tris y 1–2 dibujos con detail 1. Pesadas (> 2 500 tris o > 8 dibujos con detail 1): ' + (pesadas.join(', ') || 'ninguna') + '.');
L.push('');
L.push('### Variantes');
L.push('');
A.meta.slice().sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat)).forEach(m => L.push('- `' + m.id + '`: ' + m.variantes.join(' · ') + ' (escala ' + m.escala[0] + '–' + m.escala[1] + ')'));
L.push('');
L.push('## No extraídas');
L.push('');
L.push('| qué | dónde | por qué |');
L.push('|---|---|---|');
NOEXTRAIDAS.forEach(r => L.push('| ' + r.join(' | ') + ' |'));
L.push('');
L.push('## Pruebas (' + J.fecha.slice(0, 10) + ')');
L.push('');
L.push('- `node v50/tools/test_piezas_v50.cjs <html>` (playwright): en el nivel 17 crea y quita cada pieza y variante con G.detail 0/1/2 → **errores ' + A.errs.length + ', fugas de obstB/obst/covers/escena/puertas/candidatos ' + A.leak.length + '**; piezas flotantes ' + A.float.length + '; colisión fuera del contorno visual ' + A.outside.length + '; escala/giro/elevación con colisión no finita ' + A.scale.length + '.');
L.push('- Puertas funcionales: ' + JSON.stringify(A.doors) + '.');
const lv = Object.keys(J.B || {});
if (lv.length) L.push('- Niveles ' + lv[0] + '–' + lv[lv.length - 1] + ': PAGEERROR totales **' + lv.reduce((n, k) => n + J.B[k].pageerrors.length, 0) + '**; todas las piezas se crean y quitan sin errores ni fugas en ' + lv.filter(k => J.B[k].piezas && !J.B[k].piezas.errs.length && !J.B[k].piezas.leak).length + ' de ' + lv.length + ' niveles.');
L.push('- `node v50/tools/grid_piezas_v50.cjs <html> <carpeta> [categoría]` genera las capturas en grilla por categoría.');
L.push('- Caminata verificada con `floorAt`/`resolve` del juego: `torre_vigia_madera` (3 y 6 m), `plataforma_escalera` (1,5 / 3 / 4,5 m) y `muralla_adarve` se suben hasta la cota esperada; puerta de casa cerrada bloquea y abierta deja pasar; el vano de `casa_sin_techo` es transitable; `bunker_nilo` abre su puerta fuera del nivel 8.');
L.push('');
L.push('## Recomendaciones para el repaso');
L.push('');
L.push('1. Fusionar las piezas heredadas con muchos dibujos (`bunker_nilo` 25, `casa_nilo` 8–10, `mezquita` 10) con el mismo bake de vértices que usan las demás (`fuseNodes`), o llevarlas a atlas.');
L.push('2. Partir `palacio_real` y `granja_completa` en piezas colocables; el palacio no es apto para Android sin LOD.');
L.push('3. Convertir las puertas fijas de `casamata_hormigon` y `refugio_enterrado` en puertas funcionales (hay ya un generador en `mkDoor`).');
L.push('4. Añadir variantes de murallas (contrafuertes, troneras, rampa de vehículos) y de puentes (estribos de piedra).');
L.push('5. Interiores: forjado y escalera interior para `casa_dos_plantas` y `casa_sin_techo`; el único interior de varias plantas disponible es `edificio_apartamentos`.');
L.push('6. Escoger una ruta de rotación libre para las piezas directas (`bunker_nilo`, `drahtverhau_eis`).');
fs.writeFileSync(OUT, L.join('\n') + '\n');

/* costos horneados para piezas_v50.js (G.detail 1) */
const baked = {}; A.meta.forEach(m => { const c = A.cost[m.id]; if (!c) return; const k = Object.keys(c).filter(x => x.endsWith('|1')); if (!k.length) return; const t = Math.max.apply(null, k.map(x => c[x][0])), d = Math.max.apply(null, k.map(x => c[x][1])); baked[m.id] = [t, d]; });
fs.writeFileSync(path.join(path.dirname(process.argv[2]), 'costos_horneados.json'), JSON.stringify(baked));
console.log('→', OUT, A.meta.length, 'piezas', totVar, 'variantes');
