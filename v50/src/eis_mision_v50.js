/* ===========================================================================
   v50 · eis_mision_v50 · «EISENMARK en Tokovsky» — flujo y estaciones (ESQUELETO)
   Diseño de misión del Campamento Tokovsky ampliado (nivel interno 11). Aquí vive el
   namespace window.EIS50, el registro de estaciones y el secuenciador. Los demás agentes
   (campo, tropas, caballos, blindados, herramientas, HUD, voces) solo se enganchan:
   ver docs/EISENMARK_TOKOVSKY_SPEC.md.

   Idea: las estaciones nuevas son INTERLUDIOS. Cuando la misión original llama a go11(n),
   el secuenciador corre antes las estaciones registradas con before===n (con L11.ph=100+n
   para que ninguna upd11_x original corra) y al terminar llama al go11(n) original. Si no
   hay estaciones implementadas (todas «stub»), el flujo es idéntico al de v21: cero cambios.
   Solo actúa con level===11. No toca src/ ni los demás módulos de v50.

   API (todas con guardas): EIS50.reg(def) · .sub(evt,fn) · .emit(evt,...) · .abs(ancla) ·
   .say(id) · .doctrine(k) · .cine(sh,fin,ev) · .retry(motivo) · .finish() · .report()
   Eventos: build, frame, enter, leave, retry, finish, doctrine, reset.
   =========================================================================== */
(function () {
'use strict';
if (typeof T === 'undefined' || typeof L11 === 'undefined' || typeof go11 !== 'function' || typeof updT11 !== 'function' ||
    typeof works11 !== 'function' || typeof startLevel11 !== 'function' || typeof build11 !== 'function') return;
if (window.EIS50 && window.EIS50.v) return;
const X = X11, HY = Math.hypot, $e = id => document.getElementById(id);
const E = window.EIS50 = {
  v: 1, ver: '0.1-esqueleto', on: true, X,
  debug: /[?&]eis=test/.test(location.search),   /* activa las estaciones de autoprueba */
  S: {}, list: [], cur: null, only: null, q: [], ph: 0, done: {}, mod: {}, perk: {}, docKey: null,
  built: false, err: { n: 0, last: '' }, rep: {}, _h: {}
};

/* ---------------------------------------------------------------- eventos */
E.sub = (evt, fn) => { (E._h[evt] = E._h[evt] || []).push(fn); return fn; };
E.emit = (evt, a, b) => { for (const f of E._h[evt] || []) { try { f(a, b); } catch (e) { E.err.n++; E.err.last = evt + ': ' + e.message; if (E.err.n < 4) console.warn('EIS50.' + evt, e); } } };

/* ---------------------------------------------------------------- anclas de layout
   Coordenadas RELATIVAS a X11 (x este+, z sur+ → el norte es z negativo). w×d = huella en metros.
   ex:1 = ya existe en build11 (se reutiliza o se rotula); sin ex = nuevo (no pisa nada, ver spec §3). */
E.A = {
  /* existentes */
  hq:            { x: 0,    z: -28, w: 18, d: 9,  ex: 1, n: 'Hauptquartier (cuartel de build11)' },
  kaserne1:      { x: -55,  z: 12,  w: 26, d: 8,  ex: 1, n: 'Kaserne I' },
  kaserne2:      { x: -55,  z: -4,  w: 26, d: 8,  ex: 1, n: 'Kaserne II' },
  kaserne3:      { x: -55,  z: -20, w: 26, d: 8,  ex: 1, n: 'Kaserne III' },
  kaserne4:      { x: 32,   z: 18,  w: 20, d: 8,  ex: 1, n: 'Kaserne IV' },
  sanstation:    { x: 25,   z: 28,  w: 14, d: 9,  ex: 1, n: 'Sanitätsstation (enfermería de build11)' },
  establos:      { x: -100, z: -10, w: 8,  d: 18, ex: 1, n: 'Reiterhof: establos (caballos y draco)' },
  waffentische:  { x: 80,   z: -46, w: 64, d: 3,  ex: 1, n: 'Waffenmeisterei: mesas de armas' },
  fahrzeugpark:  { x: 110,  z: 28,  w: 70, d: 24, ex: 1, n: 'Feldwerkstatt / parque de vehículos' },
  /* nuevos: edificios del campamento */
  ehrenhof:        { x: 30,   z: -34, w: 32, d: 20, n: 'Truppenschau (galería de tropas)' },
  offiziersschule: { x: -34,  z: -33, w: 12, d: 8,  n: 'Offiziersschule (elección de doctrina)' },
  nachrichtenhaus: { x: 6,    z: -45, w: 8,  d: 6,  n: 'Nachrichtenhaus (mástil de radio)' },
  verbandplatz:    { x: -28,  z: -62, w: 10, d: 7,  n: 'Verbandplatz (puesto de socorro)' },
  pionierdepot:    { x: 54,   z: -20, w: 10, d: 8,  n: 'Pionierdepot / Befestigungsamt' },
  graben:          { x: 77,   z: -30, w: 38, d: 10, n: 'Übungsgraben (6 segmentos de 6 m, z=-30, x 60..96)' },
  mgnest:          { x: 100,  z: -30, w: 6,  d: 6,  n: 'MG-Nest (final de la trinchera)' },
  mgsektor:        { x: 105,  z: -92, w: 44, d: 10, n: 'Sectores de la MG 08 (izq/centro/der)' },
  artilleriehof:   { x: 128,  z: -20, w: 14, d: 8,  n: 'Artilleriehof' },
  munitionsdepot:  { x: 146,  z: -20, w: 8,  d: 6,  n: 'Munitionsdepot (con berma)' },
  moertergrube:    { x: 116,  z: -34, w: 6,  d: 6,  n: 'Mörsergruppe: foso del mortero' },
  beobachtung:     { x: 132,  z: -66, w: 4,  d: 4,  n: 'Beobachtungsposten (torre de 4 m)' },
  moerserziel:     { x: 140,  z: -120, w: 20, d: 20, n: 'Zona de impacto del mortero' },
  panzerstrasse:   { x: 160,  z: 15,  w: 8,  d: 38, n: 'Camino al Panzerpark (z 34..-4)' },
  panzerpark:      { x: 171,  z: -34, w: 26, d: 60, n: 'Panzerpark: explanada E-1…E-4' },
  panzerwerk:      { x: 192,  z: -34, w: 14, d: 60, n: 'Panzerwerk (nave abierta al oeste)' },
  panzergraben:    { x: 171,  z: -79, w: 20, d: 6,  n: 'Panzergraben (zanja antitanque de demostración)' },
  stahlwerk:       { x: 100,  z: 74,  w: 36, d: 20, n: 'Stahlwerk (nave, chimenea h=38 en x118,z70)' },
  kohlenlager:     { x: -84,  z: 35,  w: 34, d: 10, n: 'Kohlenlager (parva de carbón + vía de apartadero z=43.5)' },
  luftstuetzpunkt: { x: -165, z: -60, w: 16, d: 12, n: 'Luftstützpunkt (hangar, manga de viento)' },
  drachenhorst:    { x: -150, z: -100, w: 14, d: 14, n: 'Drachenhorst (nido de práctica) / Drachenforschungsstelle' },
  flakstand:       { x: -132, z: -92, w: 6,  d: 6,  n: 'Puesto antiaéreo (MG de campaña)' },
  picadero:        { x: -130, z: -12, w: 36, d: 30, n: 'Reiterhof: picadero vallado' }
};
E.abs = n => { const a = E.A[n]; return a ? { x: X + a.x, z: a.z, w: a.w, d: a.d, ry: a.ry || 0 } : null; };
E.pt = n => { const a = E.A[n]; return a ? [X + a.x, a.z] : null; };

/* ---------------------------------------------------------------- guion de voces (generado; fuente: v50/data/guion_eis_v50.json)
   texto EXACTO = clip de Kokoro (VOZ40.porTexto). Formato: id: [hablante, texto] */
const GU = /*GUION:BEGIN*/{
  "eis_k01": ["Koller", "Hasta ahora aprendiste a caminar, recluta. Ahora mirá a quién vas a acompañar: el ejército de la Marca de Eisenmark."],
  "eis_k02": ["Koller", "Tres filas. La primera es la infantería: la línea aguanta, el granadero abre, el jäger ve, el Sturmtrupp entra."],
  "eis_k03": ["Koller", "Segunda fila, el apoyo: ametralladora, mortero, cañón, antitanque, francotirador, sanidad, radio y obras."],
  "eis_k04": ["Koller", "Tercera fila: los que miran desde el aire y los que cazan dracos. Los jinetes y el acero los vemos más adelante."],
  "eis_k05": ["Koller", "¿Ves el escudo del hombro? Un dragón de hierro, de líneas rectas. Lo llevás vos también. No lo manches."],
  "eis_k06": ["Koller", "Bien. Ahora a la escuela de oficiales: el Hauptmann Reuss quiere hablarte de doctrina."],
  "eis_r01": ["Reuss", "Recluta Wolff. Todo ejército tiene una manera de pelear. La nuestra tiene tres. Elegí la tuya."],
  "eis_r02": ["Reuss", "Stahlwall, el muro de acero: resistir, cavar y cobrar caro cada metro. Más sacos, más cobertura, la escuadra se afirma."],
  "eis_r03": ["Reuss", "Sturmfaust, el puño de asalto: entrar primero y fuerte. Más granadas, subfusil desde el principio, la escuadra ataca."],
  "eis_r04": ["Reuss", "Eisenbewegung, el acero en movimiento: flanquear con motores y caballos. Más aguante al correr, la escuadra maniobra."],
  "eis_r05": ["Reuss", "Anotado. Una doctrina no te vuelve mejor tirador. Solo te dice qué hacer cuando todo sale mal."],
  "eis_r06": ["Reuss", "Y acordate: las órdenes se dan con la voz clara. Detenerse, cubrirse, atacar, reagrupar. Cuatro verbos y un ejército entero."],
  "eis_b01": ["Halm", "Sanitätsfeldwebel Halm. Al frente se llega con las botas puestas, o en camilla. Este muñeco perdió sangre. Vení."],
  "eis_b02": ["Halm", "Primero, cortá la hemorragia: apretá con el vendaje. Mantené USAR hasta que deje de gotear."],
  "eis_b03": ["Halm", "Ahora arrastralo hasta la camilla, agachado. El fogueo no distingue entre camilleros y blancos."],
  "eis_b04": ["Halm", "Bien. Un herido bien atendido vuelve a pelear. Uno mal atendido vuelve a casa en una caja."],
  "eis_k07": ["Koller", "Ahora a la trinchera de Hartwig. Tiene palas de sobra y paciencia de menos."],
  "eis_h01": ["Hartwig", "Feldwebel Hartwig, Pioniere. Una trinchera se cava de a segmentos, y cada segmento te salva la vida una vez."],
  "eis_h02": ["Hartwig", "Tomá la pala del depósito. Elegí el lugar con el fantasma verde. Si está rojo, ahí no se cava."],
  "eis_h03": ["Hartwig", "Colocá tres segmentos de trinchera, uno junto al otro. Cada uno lleva su parapeto de sacos."],
  "eis_h04": ["Hartwig", "Ahora el nido de ametralladora, al final de la línea. Un segmento reforzado, con sacos hasta el pecho."],
  "eis_h05": ["Hartwig", "Línea terminada. No es bonita, pero aguanta. Y eso, en la Marca, es lo más bonito que hay."],
  "eis_k08": ["Koller", "Ahora lo que de verdad hace ruido. Exposición de armas, recluta, y esta vez no te distraigas."],
  "eis_w01": ["Lindner", "Cabo Lindner, MG-Trupp. Una MG 08 son tres hombres: el tirador, el asistente de cinta y el municionador."],
  "eis_w02": ["Lindner", "Hoy sos el tirador. Montala en el nido de tu trinchera: USAR frente al afuste."],
  "eis_w03": ["Lindner", "Ráfagas cortas. Barré el sector izquierdo, después el centro, después el derecho."],
  "eis_w04": ["Lindner", "¡Se acabó la cinta! Recargá con REC y esperá que el asistente enganche la nueva."],
  "eis_w05": ["Lindner", "Si la tenés que quemar, quemala en ráfagas. El agua del manguito también se cansa."],
  "eis_w06": ["Lindner", "Tres sectores limpios. Así se defiende una línea: con paciencia y con cinta."],
  "eis_m01": ["Kovač", "Oberleutnant Kovač, artillería. El mortero no ve el blanco. Vos sí. Sos los ojos de la batería."],
  "eis_m02": ["Kovač", "Subí al puesto de observación y mirá por los prismáticos. Marcá el blanco con USAR."],
  "eis_m03": ["Funker", "Funker a batería: blanco marcado a seiscientos metros. Esperando corrección."],
  "eis_m04": ["Kovač", "Largo. Pedí cuarenta metros menos."],
  "eis_m05": ["Kovač", "Corto. Pedí cuarenta metros más."],
  "eis_m06": ["Kovač", "¡Sobre el blanco! Fuego de eficacia: tres granadas. Así se pelea sin ver al enemigo."],
  "eis_k09": ["Koller", "Ahora al parque de blindados. El Feldwebel Roth lo cuida más que a su madre."],
  "eis_p01": ["Roth", "Feldwebel Roth, Panzerführer. El acero no se pasea: se usa. Acá están los cuatro modelos de la Marca."],
  "eis_p02": ["Roth", "Panzerwagen E-1: blindado ligero de ruedas. Rápido, explora y no aguanta nada. Subí y mirá el campo."],
  "eis_p03": ["Roth", "Kampfwagen E-2: carro de orugas con cañón. Acompaña a la infantería y rompe nidos."],
  "eis_p04": ["Roth", "Stahlpanzer E-3: carro medio, cañón largo y coraza seria. El que sostiene el frente."],
  "eis_p05": ["Roth", "Belagerungspanzer E-4: carro de asedio. Lento, enorme, hecho para reventar líneas fortificadas."],
  "eis_p06": ["Roth", "Y recordá: un blindado sin infantería es una lata cara. Y una infantería sin blindados, también."],
  "eis_v01": ["Varga", "Rittmeister Varga, caballería. En terreno abierto un jinete vale tres infantes. En barro, uno mal pagado."],
  "eis_v02": ["Varga", "Acercate al caballo y montá con USAR. Se monta por la izquierda y sin gritos."],
  "eis_v03": ["Varga", "Paso, trote, galope. Pasá por las tres puertas sin tirar una sola baliza."],
  "eis_v04": ["Varga", "Mirá cómo carga un escuadrón. Cuando bajan las lanzas, la tierra avisa antes que el oído."],
  "eis_v05": ["Varga", "Bien. Desmontá: el caballo no es un taxi."],
  "eis_a01": ["Adler", "Oberleutnant Adler, Luftstützpunkt. Un draco no se esquiva: se derriba. Esto es la Drachenjäger."],
  "eis_a02": ["Adler", "Ese es un draco de práctica, con balizas. Seguilo con la ametralladora antiaérea y mantené el fuego."],
  "eis_a03": ["Adler", "Adelantate al vuelo. Se dispara donde va a estar, no donde está."],
  "eis_a04": ["Adler", "Tres pasadas acertadas. En uno de verdad, apuntá al ala y al cuello: la coraza de escamas es más gruesa en el lomo."],
  "eis_k10": ["Koller", "Fin de las exhibiciones. Ahora vas a trabajar con gente de verdad. Bueno, con reclutas."],
  "eis_k11": ["Koller", "¡Otra vez, recluta! Y esta vez con ganas."],
  "eis_k12": ["Koller", "Eso no era un sector. Era el paisaje."],
  "eis_k13": ["Koller", "Un ejército son cuatro cosas: infantería, apoyo, caballos y acero. Ahora sabés con quién te vas a pelear. Y con quién morir."]
}/*GUION:END*/;
E.L = GU;
E.say = (ids, extra) => { const a = (Array.isArray(ids) ? ids : [ids]).map(i => E.L[i]).filter(Boolean); if (a.length && typeof talk === 'function') talk(a); if (extra && typeof talk === 'function') talk(extra); return a.length; };

/* ---------------------------------------------------------------- doctrinas (mapa al menú #doctrine existente) */
E.DOC = {
  stahlwall:     { key: 'swiss',  nom: 'Stahlwall',     sub: 'fuego y cobertura',   perk: { sacos: 2, cobertura: 1.25 } },
  sturmfaust:    { key: 'soviet', nom: 'Sturmfaust',    sub: 'asalto y concentración', perk: { granadas: 2, smgTemprano: 1 } },
  eisenbewegung: { key: 'milan',  nom: 'Eisenbewegung', sub: 'maniobra y flanqueo', perk: { sprint: 1.15, blindados: 1 } }
};
E.doctrine = k => {
  const d = E.DOC[k]; if (!d) return false;
  E.docKey = k; E.perk = Object.assign({}, d.perk);
  try { doctrine = d.key; const s = $e('doctrine'); if (s) s.value = d.key; } catch (e) {}
  try { if (E.perk.smgTemprano && typeof giveArm11 === 'function') giveArm11('smg'); if (E.perk.granadas && typeof P !== 'undefined') P.grenades = Math.max(P.grenades, 2 + E.perk.granadas); } catch (e) {}
  E.emit('doctrine', k, d); return true;
};
/* rótulos del menú: en los niveles de Eisenmark (10–16) las doctrinas se llaman como en el canon */
function relabel() {
  const s = $e('doctrine'), l = $e('lvsel'); if (!s || !l) return;
  const lv = +l.value, eis = lv >= 10 && lv <= 16, map = { swiss: 'stahlwall', soviet: 'sturmfaust', milan: 'eisenbewegung' };
  for (const o of s.options) { if (o._eis0 === undefined) o._eis0 = o.text; const d = E.DOC[map[o.value]]; o.text = eis && d ? d.nom + ' · ' + d.sub : o._eis0; }
}

/* ---------------------------------------------------------------- registro de estaciones */
E.reg = d => {
  if (!d || !d.id) throw new Error('EIS50.reg: falta id');
  const prev = E.S[d.id], o = prev || { ord: 0, before: 0 };
  Object.assign(o, d); o.stub = typeof o.enter !== 'function';
  if (o.dummy) o.off = !E.debug;
  if (!prev) E.list.push(o); E.S[o.id] = o; E.list.sort((a, b) => a.ord - b.ord); return o;
};
/* Estaciones del plano (spec §4). before = fase original que sigue; ord = orden dentro del mismo before. */
[
  { id: 'truppen', tag: 'IIa', name: 'Truppenschau · el ejército de la Marca',      before: 3, ord: 31, anchor: 'ehrenhof',        owner: 'tropas+campo' },
  { id: 'doktrin', tag: 'IIb', name: 'Offiziersschule · elegí tu doctrina',          before: 3, ord: 32, anchor: 'offiziersschule', owner: 'hud' },
  { id: 'verband', tag: 'IVa', name: 'Verbandplatz · atender a un herido',           before: 5, ord: 51, anchor: 'verbandplatz',    owner: 'tropas' },
  { id: 'pionier', tag: 'IVb', name: 'Pioniere · trinchera por segmentos y sacos',   before: 5, ord: 52, anchor: 'pionierdepot',    owner: 'herr+campo' },
  { id: 'mg',      tag: 'Va',  name: 'MG-Trupp · MG 08: montar, cinta y sector',     before: 6, ord: 61, anchor: 'mgnest',          owner: 'mision+herr' },
  { id: 'moerser', tag: 'Vb',  name: 'Mörsergruppe · observador de artillería',      before: 6, ord: 62, anchor: 'beobachtung',     owner: 'herr+campo' },
  { id: 'panzer',  tag: 'Vc',  name: 'Panzerpark · E-1, E-2, E-3 y E-4',             before: 6, ord: 63, anchor: 'panzerpark',      owner: 'blindados' },
  { id: 'reiter',  tag: 'VIb', name: 'Reiterhof · caballos y carga',                 before: 7, ord: 71, anchor: 'picadero',        owner: 'caballos' },
  { id: 'draken',  tag: 'VIc', name: 'Drachenjäger · antiaérea contra un draco',     before: 7, ord: 72, anchor: 'flakstand',       owner: 'caballos' }
].forEach(E.reg);

/* autoprueba del secuenciador (solo con ?eis=test o EIS50.debug=true antes de empezar) */
E.reg({ id: 'selftest_a', tag: 'T1', name: 'Autoprueba A', before: 3, ord: 1, dummy: true, anchor: 'ehrenhof',
  enter(c) { c.s.n = 0; E.objA('Autoprueba A: llegá al Ehrenhof', 'ehrenhof'); },
  tick(c, dt) { const p = E.pt('ehrenhof'); if (HY(P.g.position.x - p[0], P.g.position.z - p[1]) < 5) { E.stats(c).ok = 1; c.finish(); } } });
E.reg({ id: 'selftest_b', tag: 'T2', name: 'Autoprueba B', before: 3, ord: 2, dummy: true, anchor: 'offiziersschule',
  enter(c) { E.objA('Autoprueba B: llegá a la Offiziersschule', 'offiziersschule'); },
  tick(c, dt) { const p = E.pt('offiziersschule'); if (HY(P.g.position.x - p[0], P.g.position.z - p[1]) < 5) c.finish(); } });

/* ---------------------------------------------------------------- utilidades para las estaciones */
E.obj = (t, x, z) => { try { obj11(t, x, z); } catch (e) {} };
E.objA = (t, anchor) => { const p = E.pt(anchor); E.obj(t, p ? p[0] : undefined, p ? p[1] : undefined); };
E.near = (x, z, r) => HY(P.g.position.x - x, P.g.position.z - z) < r;
E.nearA = (anchor, r) => { const p = E.pt(anchor); return !!p && E.near(p[0], p[1], r); };
E.stats = c => (E.rep[(c || E.cur).id] = E.rep[(c || E.cur).id] || { t: 0, tries: 0, fails: 0, ok: 0 });
/* cinemática corta: máx. 8 s en total, saltable (botón, Intro, Espacio) — la protección contra la
   pulsación sobrante la pone missions_fix_v50 sobre cine9 (<0,7 s tras empezar). Nunca bloquea el movimiento fuera de ella. */
E.cine = (sh, fin, ev) => {
  if (typeof cine9 !== 'function') { if (fin) fin(); return; }
  let tot = 0; for (const s of sh) tot += s.d || 0;
  if (tot > 8.5 && E.debug) console.warn('EIS50.cine: más de 8 s (' + tot.toFixed(1) + ')');
  cine9(sh, fin, ev);
};

/* Congela un grupo animado (soldado, caballo…) en pocas mallas: fusiona por material, deja la pose actual y devuelve
   un Group estático (≈1–4 draw calls en vez de ~70). Para figuras de galería y vitrinas. Conserva color de vértice. */
E.bake = (src, o) => {
  const flat = !!(o && o.flat) && typeof VCM !== 'undefined';   /* flat: TODO el grupo en 1 malla con color de vértice (pierde mapas de textura) */
  src.updateMatrixWorld(true);
  const by = new Map(), v = new T.Vector3(), nm = new T.Matrix3();
  src.traverse(m => { if (m.isMesh && m.visible && m.geometry && m.geometry.attributes.position) { const k = flat ? VCM : m.material; let a = by.get(k); if (!a) by.set(k, a = []); a.push(m); } });
  const out = new T.Group(), inv = new T.Matrix4().copy(src.matrixWorld).invert();
  for (const [mat, ms] of by) {
    let nv = 0, ni = 0, col = true; for (const m of ms) { const g = m.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; if (!g.attributes.color && !flat) col = false; }
    if (flat) col = true;
    const cm = new T.Color(), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), cl = col ? new Float32Array(nv * 3) : null, idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let vo = 0, io = 0;
    for (const m of ms) {
      const g = m.geometry, pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, ca = g.attributes.color, mx = new T.Matrix4().multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(mx);
      for (let i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i).applyMatrix4(mx); pos[(vo + i) * 3] = v.x; pos[(vo + i) * 3 + 1] = v.y; pos[(vo + i) * 3 + 2] = v.z;
        if (na) { v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); nor[(vo + i) * 3] = v.x; nor[(vo + i) * 3 + 1] = v.y; nor[(vo + i) * 3 + 2] = v.z; }
        if (ua) { uv[(vo + i) * 2] = ua.getX(i); uv[(vo + i) * 2 + 1] = ua.getY(i); }
        if (cl) { if (ca) { cl[(vo + i) * 3] = ca.getX(i); cl[(vo + i) * 3 + 1] = ca.getY(i); cl[(vo + i) * 3 + 2] = ca.getZ(i); } else { const mc = m.material.color || cm.set(0x808080); cl[(vo + i) * 3] = mc.r; cl[(vo + i) * 3 + 1] = mc.g; cl[(vo + i) * 3 + 2] = mc.b; } }
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.getX(i) + vo; else for (let i = 0; i < pa.count; i++) idx[io++] = vo + i;
      vo += pa.count;
    }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(pos, 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); G.setAttribute('uv', new T.BufferAttribute(uv, 2));
    if (cl) G.setAttribute('color', new T.BufferAttribute(cl, 3)); G.setIndex(new T.BufferAttribute(idx, 1)); G.computeBoundingSphere();
    out.add(new T.Mesh(G, mat));
  }
  out.position.copy(src.position); out.rotation.copy(src.rotation); out.scale.copy(src.scale); out.userData.baked = true; return out;
};

/* ---------------------------------------------------------------- secuenciador */
const _go = go11;
const usable = s => E.on && !s.stub && !s.off && !s.skip && (E.only ? s.id === E.only : true);
function ctxFor(s) {
  const c = {
    id: s.id, def: s, st: 0, t: 0, s: {},
    step(n) { c.st = n; c.t = 0; },
    finish() { E.finish(); },
    fail(msg) { E.retry(msg || 'fallo'); },
    obj: E.obj, objA: E.objA, say: E.say, near: E.near, nearA: E.nearA
  };
  return c;
}
function start(s) {
  const c = ctxFor(s); E.cur = c; L11.ph = 100 + s.before; L11.st = 0; L11.t = 0; L11.sub = 0;
  try { if (typeof MGL11 !== 'undefined') MGL11.on = false; } catch (e) {}
  const st = E.stats(c); st.tries++; c.t0 = (typeof time === 'number' ? time : 0);
  const a = E.A[s.anchor], sp = s.start || (a ? [a.x, a.z + (a.d || 0) / 2 + 6] : null);
  L11.cp = s.cp || (sp ? [X + sp[0], sp[1]] : L11.cp);
  if (E.only && !E.placed && sp) { P.g.position.set(X + sp[0], 0, sp[1]); E.placed = true; try { if (KOL) KOL.g.position.set(X + sp[0] - 2, 0, sp[1] - 2); } catch (e) {} }
  E.emit('enter', c, s);
  try { s.enter(c); } catch (e) { E.err.n++; E.err.last = s.id + '.enter: ' + e.message; console.warn('EIS50 ' + s.id, e); E.finish(true); }
}
function next() {
  const s = E.q.shift();
  if (s) { start(s); return; }
  E.cur = null; _go.call(null, E.ph);
}
E.finish = function (err) {
  const c = E.cur; if (!c) return;
  const st = E.stats(c); st.t += (typeof time === 'number' ? time : 0) - (c.t0 || 0); if (!err) E.done[c.id] = true;
  try { if (c.def.leave) c.def.leave(c); } catch (e) {} E.emit('leave', c); E.emit('finish', c);
  E.cur = null; next();
};
E.retry = function (why) {
  const c = E.cur; if (!c) return;
  const s = c.def, st = E.stats(c); st.fails++;
  try { if (s.leave) s.leave(c); } catch (e) {} E.emit('retry', c, why);
  if (why && typeof say === 'function') say(why, 2);
  E.placed = true; const n = ctxFor(s); n.s = {}; E.cur = n; n.t0 = (typeof time === 'number' ? time : 0);
  if (L11.cp) { P.g.position.set(L11.cp[0], 0, L11.cp[1]); }
  try { s.enter(n); } catch (e) { E.err.n++; E.err.last = s.id + '.retry: ' + e.message; E.finish(true); }
};
go11 = function (ph) {
  if (level === 11 && E.on && !E.cur) {
    const q = E.list.filter(s => s.before === ph && usable(s));
    if (q.length) { E.q = q; E.ph = ph; E.placed = false; next(); return; }
  }
  return _go.apply(this, arguments);
};
E.skipStation = id => { const s = E.S[id]; if (s) s.skip = true; if (E.cur && E.cur.id === id) E.finish(); };

/* tick + works + build + respawn + fin de misión */
const _u = updT11;
updT11 = function (dt) {
  _u(dt);
  if (level !== 11) return;
  E.emit('frame', dt);
  const c = E.cur; if (!c || L9.cine) return;
  c.t += dt;
  try { if (c.def.tick) c.def.tick(c, dt); } catch (e) { E.err.n++; E.err.last = c.id + '.tick: ' + e.message; if (E.err.n < 4) console.warn('EIS50 tick', e); }
  E.emit('tick', c, dt);
};
const _w = works11;
works11 = function () {
  const W = _w(), c = E.cur;
  if (level === 11 && c && c.def.works) { try { const a = c.def.works(c); if (a) for (const w of a) W.push(w); } catch (e) { E.err.n++; E.err.last = c.id + '.works: ' + e.message; } }
  return W;
};
const _b = build11;
build11 = function () {
  const first = !L11.built; _b.apply(this, arguments);
  if (first && L11.built && !E.built) { E.built = true; E.emit('build', X); }
};
const _rp = respawnP;
respawnP = function () {
  _rp.apply(this, arguments);
  if (level === 11 && E.cur && E.cur.def.retryOnDeath !== false) {
    const c = E.cur, s = c.def; E.stats(c).fails++;
    try { if (s.leave) s.leave(c); } catch (e) {} E.emit('retry', c, 'muerte');
    const n = ctxFor(s); E.cur = n; n.t0 = (typeof time === 'number' ? time : 0);
    try { s.enter(n); } catch (e) { E.err.n++; E.err.last = s.id + '.respawn: ' + e.message; E.finish(true); }
  }
};
/* arranque: ejercicio suelto desde el menú (#ex11 → «E:id») y limpieza */
const _sl = startLevel11;
startLevel11 = function () {
  const sel = $e('ex11'); let v = sel ? String(sel.value) : '';
  E.only = null; E.cur = null; E.q = []; E.done = {}; E.rep = {}; E.placed = false;
  if (E.debug) for (const s of E.list) if (s.dummy) s.off = false;
  if (v.indexOf('E:') === 0 && E.S[v.slice(2)]) { const s = E.S[v.slice(2)]; E.only = s.id; sel.value = String(s.before); }
  E.emit('reset');
  return _sl.apply(this, arguments);
};
/* estadísticas al final de la misión (se suman al texto de v21) */
E.report = () => {
  const rows = E.list.filter(s => E.rep[s.id] && !s.dummy).map(s => { const r = E.rep[s.id]; return '• ' + s.tag + ' ' + s.name + ': <b>' + (E.done[s.id] ? 'completada' : 'sin completar') + '</b> · ' + Math.round(r.t) + ' s · ' + r.fails + ' reintento(s)'; });
  const d = E.docKey ? '<br>• Doctrina: <b>' + E.DOC[E.docKey].nom + '</b>' : '';
  return rows.length || d ? '<br><br><span style="color:#c9a23a">EJÉRCITO DE EISENMARK — estaciones</span><br>' + rows.join('<br>') + d : '';
};
const _end = end;
end = function (w) { _end.apply(this, arguments); if (level === 11 && w) { try { const t = $e('tx'); if (t) t.innerHTML += E.report(); } catch (e) {} } };

/* ---------------------------------------------------------------- menú: opciones de ejercicio por estación implementada */
E.syncMenu = () => {
  const sel = $e('ex11'); if (!sel) return;
  for (const o of [...sel.options]) if (o.value.indexOf('E:') === 0) o.remove();
  const nine = [...sel.options].find(o => o.value === '9');
  for (const s of E.list) {
    if (s.stub || s.off) continue;
    const o = document.createElement('option'); o.value = 'E:' + s.id; o.textContent = s.tag + ' · ' + s.name; sel.insertBefore(o, nine || null);
  }
};
try {
  const l = $e('lvsel'); if (l) l.addEventListener('change', () => { relabel(); E.syncMenu(); });
  const go = $e('go'), g0 = go && go.onclick;
  if (go && g0) go.onclick = function () { try { if ($e('lvsel').value === '11' && L11.built) sessionStorage.setItem('eis50sel', $e('ex11').value); } catch (e) {} return g0.apply(this, arguments); };
  const k = sessionStorage.getItem('eis50sel'); if (k) { sessionStorage.removeItem('eis50sel'); E.syncMenu(); const s = $e('ex11'); if (s && [...s.options].some(o => o.value === k)) s.value = k; }
  setTimeout(() => { relabel(); E.syncMenu(); }, 0);
} catch (e) {}
E.sub('doctrine', relabel);
})();
