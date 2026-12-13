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

/* ===========================================================================
   FASE 2 · las 9 estaciones. Cada una usa EIS50.mod.<módulo> si existe y, si no, un respaldo propio
   (EIS50.fb.<estación> = true cuando se usó el respaldo). Escenario del respaldo: se construye al entrar.
   =========================================================================== */
const Mo = n => E.mod[n] || null, FB = E.fb = {};
const BLD = E.built_ = {};                      /* escenario permanente ya construido */
const nm = s => String(s || '');
/* campo ya construyó los edificios (coordenadas absolutas en campo.pos): el respaldo propio solo se usa si falta */
const CB = () => { const C = Mo('campo'); return !!(C && C.built); };
const cpos = (n, d) => { const C = Mo('campo'); return (C && C.pos && C.pos[n]) || d; };
const pp_ = () => P.g.position;
const rel = (x, z) => [X + x, z];
const stat = fn => { sBegin(); try { fn(); } finally { scene.updateMatrixWorld(true); sEnd(); } };
const ctex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return new T.CanvasTexture(c); };
const plate = (txt, bg, fg, w, h) => ctex(w || 256, h || 128, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = fg; c.lineWidth = 6; c.strokeRect(4, 4, W - 8, H - 8); c.fillStyle = fg; c.font = 'bold ' + Math.round(H * .24) + 'px serif'; c.textAlign = 'center'; const L = txt.split('\n'); L.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (L.length - 1) / 2) * H * .3 + H * .08)); });
const track = (c, o) => { (c.s.objs = c.s.objs || []).push(o); return o; };
const rmObj = o => { if (o && o.parent) o.parent.remove(o); };
const obAdd = (c, o) => { obstB.push(o); track(c, { _ob: o }); return o; };
const cleanup = c => { for (const o of c.s.objs || []) { if (o._ob) { const i = obstB.indexOf(o._ob); if (i >= 0) obstB.splice(i, 1); } else if (o._npc) { const i = NPC11.indexOf(o._npc); if (i >= 0) NPC11.splice(i, 1); rmObj(o._npc.g); } else if (o._fn) { try { o._fn(); } catch (e) {} } else rmObj(o); } c.s.objs = []; };
const idle = () => !DLG.q.length && DLG.t <= 0;
const look = (n, k) => { if (n) n.look = [pp_().x, pp_().z]; };
const ui = (id, html, css) => { let e = document.getElementById(id); if (!e) { e = document.createElement('div'); e.id = id; document.body.appendChild(e); } e.style.cssText = 'position:fixed;z-index:30;display:none;font:bold 14px sans-serif;color:#f3e6c4;' + (css || ''); if (html !== undefined) e.innerHTML = html; return e; };
const press = (e, fn) => { e.onclick = fn; e.ontouchstart = ev => { ev.preventDefault(); fn(); }; };
const bonus = E.bonus = {};
/* instructores: EIS50.mod.tropas.named(id) o un npc11 propio */
const NAMES = { reuss: 'Hauptmann Reuss', halm: 'Sanitätsfeldwebel Halm', hartwig: 'Feldwebel Hartwig', lindner: 'Cabo Lindner', kovac: 'Oberleutnant Kovač', funker: 'Funker', roth: 'Feldwebel Roth', varga: 'Rittmeister Varga', adler: 'Oberleutnant Adler' };
const KITS = {
  reuss: { officer: true, peak: 0x2e3440, monocle: true, mapcase: true, hat: 'cap', rank: 3 }, halm: { armband: true, medbag: true, hat: 'helm', hatC: CAMP.helm },
  hartwig: { hat: 'helm', hatC: CAMP.helm, tools: true, rank: 2 }, lindner: { hat: 'helm', hatC: CAMP.helm, rank: 1, pack: true }, kovac: { officer: true, peak: 0x2e3440, hat: 'cap', rank: 3 },
  funker: { hat: 'cap', pack: true }, roth: { hat: 'cap', peak: 0x1c1e22, coat: 0x2a3038, rank: 2 }, varga: { officer: true, peak: 0x3a2a14, hat: 'cap', rank: 3, coat: 0x4a4636 },
  adler: { officer: true, peak: 0x2a3a50, hat: 'cap', rank: 3, coat: 0x4a5a70 }
};
function inst(c, id, rx, rz, o) {
  let n = null; const T_ = Mo('tropas');
  if (T_ && T_.named) { try { n = T_.named(id); if (n && n.g) n.g.position.set(X + rx, 0, rz); } catch (e) { n = null; } }
  if (!n || !n.g) { FB[c.id] = true; n = npc11(X + rx, rz, Object.assign({ name: NAMES[id] || id, act: 'idle', f: 0 }, KITS[id] || {}, o || {})); }
  n.keep = 1; n.eis = 1; track(c, { _npc: n }); return n;
}
const goal = (c, txt, rx, rz) => E.obj(txt, X + rx, rz);
const sayIds = ids => E.say(ids);
const heal = () => { P.hp = 100; };
const sfx = (n, ...a) => { try { if (window.EIS50 && EIS50.snd && EIS50.snd[n]) EIS50.snd[n](...a); } catch (e) {} };
function bigBeep(x, z) { try { if (E.snd && E.snd.whistle) sfx('whistle', x === undefined ? pp_().x : x, z === undefined ? pp_().z : z); else whistle11(); } catch (e) {} }

/* ---------------------------------------------------------------- recorte por distancia (NPC11 y escenario)
   Los NPC de fondo a > 110 m se ocultan (cada 0,5 s). Nunca durante cinemáticas ni a Koller / instructores. */
E.cullR = 110; E.cullList = []; const cul = { t: 0, hid: new Set() };
const cullRestore = () => { for (const n of cul.hid) n.g.visible = true; cul.hid.clear(); };
E.cullStat = () => ({ hidden: cul.hid.size, npc: NPC11.length, vis: NPC11.filter(n => n.g.visible).length });
E.sub('frame', dt => {
  cul.t -= dt; if (cul.t > 0) return; cul.t = .5;
  if (L9.cine) { cullRestore(); return; }
  const p = pp_(), R2 = E.cullR * E.cullR;
  for (const n of NPC11) {
    if (n === KOL || n.keep || n.lv !== level) continue;
    const q = n.g.position, d = (q.x - p.x) * (q.x - p.x) + (q.z - p.z) * (q.z - p.z);
    if (d > R2) { if (n.g.visible) { n.g.visible = false; cul.hid.add(n); } } else if (cul.hid.has(n)) { n.g.visible = true; cul.hid.delete(n); }
  }
  for (const o of E.cullList) { const q = o.g.position, d = HY(q.x - p.x, q.z - p.z); o.g.visible = d < (o.r || 120); }
  lodNpc(p);
});
/* LOD de soldados (v50.13): a > 22 m se ocultan las piezas sueltas de 24 vértices (correaje, bolsas, charreteras: ~30 mallas de
   ~70 por soldado). Se restauran a < 18 m. Recorre una lista cacheada por NPC cada 0,5 s (no por cuadro). */
E.lod = { far: 22, near: 18, hid: 0, on: true };
function lodNpc(p) {
  let hid = 0; const F2 = E.lod.far * E.lod.far, N2 = E.lod.near * E.lod.near;
  for (const n of NPC11) {
    if (n.lv !== level || !n.g.visible) continue;
    const q = n.g.position, d = (q.x - p.x) * (q.x - p.x) + (q.z - p.z) * (q.z - p.z);
    if (!n._lm) { n._lm = []; n.g.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes.position.count <= 24 && !o.material.map && !o.userData.k50 && o.parent !== n.g) { let dd = 0, a = o; while (a !== n.g && a) { dd++; a = a.parent; } if (dd >= 3) n._lm.push(o); } }); n._lodH = false; }
    if (!E.lod.on) { if (n._lodH) { for (const o of n._lm) o.visible = true; n._lodH = false; } continue; }
    if (d > F2 && !n._lodH) { for (const o of n._lm) o.visible = false; n._lodH = true; } else if (d < N2 && n._lodH) { for (const o of n._lm) o.visible = true; n._lodH = false; }
    if (n._lodH) hid += n._lm.length;
  }
  E.lod.hid = hid;
}
{ const _c9 = cine9; cine9 = function () { cullRestore(); return _c9.apply(this, arguments); }; }
E.sub('reset', () => { cul.hid.clear(); E.cullList.length = 0; for (const k in BLD) delete BLD[k]; for (const k in bonus) delete bonus[k]; PN.n = 0; PN.nest = 0; PN.pala = 0; PN.segs = []; });
/* bonus de la estación sanitaria: un botiquín al empezar la fase VIII */
E.sub('frame', () => { if (bonus.medkit && L11.ph === 8 && L11.st === 0 && !bonus.medDone) { bonus.medDone = 1; spawnMedkit20(X + 38, -158); feed('★ Botiquín extra en el Sector Norte'); } });

/* ================================================================ IIa · Truppenschau */
const ROLES = [
  /* fila A · Tier I */ ['linie', 'Linieninfanterie', 'fusilero de línea · Ew-R9', { gun: 'r', hat: 'helm', pack: true }],
  ['grenadier', 'Grenadiergruppe', 'granadero · granadas de palo y MP', { gun: 'r', hat: 'helm', pack: true, coat: 0x4a5560 }],
  ['jaeger', 'Jägergruppe', 'tirador de precisión · capa de camuflaje', { gun: 'r', hat: 'cap', coat: 0x3a4a3e }],
  ['sturm', 'Sturmtrupp', 'asalto · MP 22 de tambor', { gun: 'r', hat: 'helm', hatC: 0x2a2e34 }],
  ['pionier', 'Pioniergruppe', 'zapador · pala y cargas', { tools: true, hat: 'helm', tab: 0x1c1e22 }],
  ['sani_feld', 'Feldsanitäter', 'sanitario de campaña · vendajes', { armband: true, medbag: true, hat: 'helm', tab: 0x5a7aa0 }],
  ['nachricht', 'Nachrichtenpatrouille', 'patrulla de transmisiones · radio', { hat: 'cap', pack: true, tab: 0x4a6a8a }],
  ['offizier', 'Offiziersgruppe', 'oficial · pistola C10', { officer: true, peak: 0x2e3440, monocle: true, mapcase: true, hat: 'cap', rank: 3 }],
  /* fila B · Tier II */ ['mg_schuetze', 'MG-Trupp · tirador', 'ametralladora MG 08', { gun: 'mg', hat: 'helm' }],
  ['mg_assistent', 'MG-Trupp · asistente', 'cinta y cargador', { pack: true, tools: true, hat: 'helm' }],
  ['mg_munition', 'MG-Trupp · municionador', 'cajas de munición', { pack: true, hat: 'helm' }],
  ['moerser', 'Mörsergruppe', 'servidor de mortero', { hat: 'helm', tab: 0x9a3a22 }],
  ['geschuetz', 'Feldgeschütz', 'servidor de cañón de campaña', { hat: 'cap', tab: 0x9a3a22 }],
  ['panzerabwehr', 'Panzerabwehr', 'antitanque · Panzerfaust', { gun: 'r', hat: 'helm' }],
  ['scharfschuetze', 'Scharfschützen', 'francotirador · visor', { gun: 'r', hat: 'cap', coat: 0x3a4a3e }],
  ['sanitaet', 'Sanität', 'camillero', { armband: true, medbag: true, hat: 'cap', tab: 0x5a7aa0 }],
  ['funker', 'Funker', 'radio de campaña', { pack: true, hat: 'cap', tab: 0x4a6a8a }],
  ['bauleitung', 'Bauleitung', 'jefe de obras · planos', { tools: true, mapcase: true, hat: 'cap', tab: 0x1c1e22 }],
  /* fila C · especiales */ ['flieger', 'Flieger', 'aviador · Lugy', { hat: 'cap', hatC: 0x3a2414, coat: 0x4a5a70 }],
  ['drachenjaeger', 'Drachenjäger', 'cazador de dracos · antiaérea', { gun: 'mg', hat: 'helm', tab: 0xc9a23a }],
  ['panzerfahrer', 'Panzerfahrer', 'tripulante de blindado', { hat: 'cap', hatC: 0x3a2414, coat: 0x1c1e22 }]
];
function mkFig(role, x, z) {
  const o = role[3], hc = o.hatC || (o.hat === 'helm' ? CAMP.helm : CAMP.cap);
  const g = mkSoldier({ coat: o.coat || CAMP.coat, pants: CAMP.pants, hat: o.hat || 'helm', hatC: hc, tab: o.tab || GARNET, rank: o.rank || 0, pack: !!o.pack, officer: !!o.officer, puttee: 0x3a3a36 });
  gear20(g, { helm: o.hat === 'helm' ? hc : undefined, web: true, boots: true, peak: o.peak, monocle: o.monocle, mapcase: o.mapcase, armband: o.armband, medbag: o.medbag, tools: o.tools });
  if (o.gun) g.userData.mR.add(o.gun === 'mg' ? mkEwMG12() : mkEwR9(false));
  const u = g.userData; u.aR.rotation.x = -.15; u.aL.rotation.x = -.15; u.eR.rotation.x = -.2; u.eL.rotation.x = -.2; u.b.position.y = .8;
  g.position.set(x, 0, z); g.rotation.y = 0; g.updateMatrixWorld(true);
  const b = E.bake(g, { flat: true }); b.position.set(x, 0, z); scene.add(b); b.userData.role = role[0]; b.userData.lbl = role[1]; b.userData.gl = role[2]; return b;
}
const GAL = { figs: [], cnt: 0 };
function slotsEhrenhof() {
  const C = Mo('campo'); if (C && C.ehrenhofSlots) { try { const s = C.ehrenhofSlots(); if (s && s.length) return s; } catch (e) {} }
  const S = [], rows = [[-27, 8, 3.6], [-33, 10, 3.2], [-39, 3, 4.5]]; let k = 0;
  for (const [z, n, sp] of rows) for (let i = 0; i < n; i++) S.push({ role: ROLES[k++][0], x: 30 + (i - (n - 1) / 2) * sp, z, ry: 0 });
  return S;
}
function buildGallery() {
  if (BLD.gallery) return; BLD.gallery = 1;
  const T_ = Mo('tropas'), tg = T_ && T_.gallery;
  if (tg) { try { const r = tg(); if (r) { GAL.figs = (Array.isArray(r) ? r : r.figs || []).map(g => g.g || g); } } catch (e) { E.err.n++; E.err.last = 'gallery: ' + e.message; } }
  if (!GAL.figs.length) {
    FB.truppen = true;
    if (!CB()) stat(() => { box(32, .1, 20, 0x8a8070, X + 30, .05, -34); for (const z of [-27, -33, -39]) box(31, .2, 1.6, 0x5a5448, X + 30, .1, z); });
    for (const s of slotsEhrenhof()) { const r = ROLES.find(q => q[0] === s.role); if (!r) continue; GAL.figs.push(mkFig(r, X + s.x, s.z)); }
    if (!CB()) stat(() => { for (const sx of [14, 46]) { cp(.08, .1, 7, 0x6a6a6a, X + sx, 3.5, -43); box(2, 1.3, .06, 0x7a1a24, X + sx + 1.05, 6.2, -43); const hx = mesh(new T.CylinderGeometry(.45, .45, .05, 6), 0x26292c, X + sx + 1.05, 6.2, -42.96); hx.rotation.x = 1.5708; box(.5, .5, .05, 0xc9a23a, X + sx + 1.05, 6.2, -42.92).rotation.z = .785; } });
    for (const g of GAL.figs) obst.push({ x: g.position.x, z: g.position.z, r: .45 });
  }
  for (const g of GAL.figs) { if (!g.userData.eis && g.userData.role) g.userData.eis = { kind: 'troop', role: g.userData.role }; E.cullList.push({ g, r: 60 }); }
  const el = ui('eis-ficha', '', 'left:50%;top:92px;transform:translateX(-50%);padding:6px 12px;background:rgba(20,20,24,.78);border:1px solid #a77b35;border-radius:6px;max-width:80vw;text-align:center;pointer-events:none');
}
E.reg({ id: 'truppen',
  enter(c) {
    buildGallery(); c.s.seen = c.s.seen || new Set(); c.s.stops = [[30, -24.5, 'k02'], [30, -30, 'k03'], [30, -36, 'k04']]; c.s.i = 0; c.s.ft = 0;
    sayIds(['eis_k01']); goal(c, 'IIa · Truppenschau: recorré las tres filas', 30, -24.5);
  },
  tick(c, dt) {
    const p = pp_(), el = document.getElementById('eis-ficha');
    c.s.ft -= dt; if (c.s.ft <= 0) {
      c.s.ft = .25; cam.getWorldDirection(dv); let best = null, bd = 0;
      for (const g of GAL.figs) { const vx = g.position.x - p.x, vz = g.position.z - p.z, d = HY(vx, vz); if (d > 9 || d < .5) continue; const dot = (dv.x * vx + dv.z * vz) / d; if (dot > .93 && dot > bd) { bd = dot; best = g; } }
      if (el && Mo('hud')) el.style.display = 'none';
      if (el && !Mo('hud')) { if (best) { el.style.display = 'block'; el.innerHTML = '<span style="color:#e0b050">' + nm(best.userData.lbl) + '</span> · ' + nm(best.userData.gl); c.s.seen.add(best.userData.role); } else el.style.display = 'none'; }
    }
    const s = c.s.stops[c.s.i];
    if (!s) { if (c.st === 0) { c.step(1); sayIds(['eis_k05']); } else if (c.st === 1 && idle()) { c.step(2); sayIds(['eis_k06']); } else if (c.st === 2 && idle()) { if (c.s.seen.size >= 12 && !bonus.conoce) { bonus.conoce = 1; feed('★ Conocés a la Marca (12 figuras vistas)'); } E.stats(c).sec = c.s.seen.size >= 12; c.finish(); } return; }
    goal(c, 'IIa · Truppenschau: fila ' + 'ABC'[c.s.i] + ' (' + (c.s.i + 1) + '/3)', s[0], s[1]);
    if (E.near(X + s[0], s[1], 4.5) && idle()) { sayIds(['eis_' + s[2]]); c.s.i++; }
  },
  leave(c) { const el = document.getElementById('eis-ficha'); if (el) el.style.display = 'none'; cleanup(c); }
});

/* ================================================================ IIb · Offiziersschule: elección de doctrina */
const DOCS = [['stahlwall', 'STAHLWALL', 'Muro de acero\nfuego y cobertura', '#5a6068', -38], ['sturmfaust', 'STURMFAUST', 'Puño de asalto\nasalto y concentración', '#7a1a24', -34], ['eisenbewegung', 'EISENBEWEGUNG', 'Acero en movimiento\nmaniobra y flanqueo', '#8a6a24', -30]];
function buildSchule() {
  if (BLD.schule) return; BLD.schule = 1;
  if (!CB()) FB.doktrin = true;
  if (!CB()) stat(() => {
    shack(X - 34, -33, 12, 8, 3.4, 0x8a8070); box(12.6, .3, 3.6, 0x3a3028, X - 34, 3.2, -27.4);
    for (const sx of [-39.5, -28.5]) cp(.12, .12, 3.2, 0x4a3018, X + sx, 1.6, -26);
    box(3.2, .12, 1.1, 0x6a4a2a, X - 34, .9, -28.2, 0, 0, woodTex); for (const sx of [-35.4, -32.6]) cp(.05, .05, .9, 0x3a2a1a, X + sx, .45, -28.2);
    box(8, .05, .5, 0x4a3a2a, X - 34, 2.35, -29.05); box(5, 1, .06, 0xc9a23a, X - 34, 3.7, -29.1).material.map = plate('OFFIZIERSSCHULE\nEscuela de oficiales', '#2a2e34', '#c9a23a', 512, 128);
  });
  for (const [k, nmz, sub, col, rx] of DOCS) {
    const m = new T.Mesh(new T.BoxGeometry(1.7, 1.25, .08), new T.MeshLambertMaterial({ map: plate(nmz + '\n' + sub, col, '#f3e6c4', 320, 200) }));
    m.position.set(X + rx, 1.35, -26.4); scene.add(m); cp(.05, .05, .8, 0x3a2a1a, X + rx, .4, -26.4);
  }
}
let docClick = null;
function docPanel(on, cb) {
  const H = Mo('hud'); if (H && H.doctrinePanel) { try { if (on) H.doctrinePanel(cb); else if (H.doctrinePanelHide) H.doctrinePanelHide(); return; } catch (e) {} }
  const el = ui('eis-doc', '', 'left:50%;bottom:150px;transform:translateX(-50%);display:' + (on ? 'flex' : 'none') + ';gap:8px;flex-wrap:wrap;justify-content:center;max-width:92vw');
  if (!on) { el.style.display = 'none'; return; }
  el.innerHTML = ''; for (const [k, nmz, sub, col] of DOCS) { const b = document.createElement('div'); b.style.cssText = 'min-width:140px;padding:12px 10px;background:' + col + ';border:2px solid #f3e6c4;border-radius:8px;text-align:center;font-size:15px;touch-action:manipulation'; b.innerHTML = nmz + '<br><span style="font-weight:normal;font-size:12px">' + sub.split('\n')[1] + '</span>' + (E.docKey === k ? '<br>(actual)' : ''); press(b, () => cb(k)); el.appendChild(b); }
}
E.reg({ id: 'doktrin',
  enter(c) { buildSchule(); c.s.reuss = inst(c, 'reuss', -34, -24.5); goal(c, 'IIb · Offiziersschule: presentate en el porche', -34, -25.5); },
  tick(c, dt) {
    look(c.s.reuss);
    if (c.st === 0) { if (E.near(X - 34, -25.5, 5)) { c.step(1); sayIds(['eis_r01', 'eis_r02', 'eis_r03', 'eis_r04']); } }
    else if (c.st === 1) { if (idle()) { c.step(2); goal(c, 'IIb · Elegí tu doctrina (placas con USAR o el panel)', -34, -26); docPanel(true, k => choose(c, k)); } }
    else if (c.st === 3) { if (idle()) c.finish(); }
  },
  works(c) { if (c.st < 1 || c.st > 2) return []; return DOCS.map(([k, nmz, , , rx]) => ({ x: X + rx, z: -26, r: 2.1, dur: .5, lbl: 'Elegir ' + nmz, fn: () => choose(c, k) })); },
  leave(c) { docPanel(false); cleanup(c); }
});
function choose(c, k) { if (c.st === 3 || E.cur !== c) return; E.doctrine(k); docPanel(false); c.step(3); feed('★ Doctrina: ' + E.DOC[k].nom); sayIds(['eis_r05', 'eis_r06']); }

/* ================================================================ IVa · Verbandplatz */
function buildVerband() {
  if (BLD.verband) return; BLD.verband = 1; if (CB()) return; FB.verband = true;
  stat(() => {
    for (const [sx, sz] of [[-32.5, -65], [-23.5, -65], [-32.5, -59], [-23.5, -59]]) cp(.08, .08, 2.6, 0x4a3018, X + sx, 1.3, sz);
    box(10, .1, 7.4, 0xc8b898, X - 28, 2.65, -62).rotation.x = .08; box(2.2, .5, .9, 0x6a5a3a, X - 28, .25, -62); box(2.2, .06, .9, 0xe0e0d8, X - 28, .53, -62);
    box(1.6, .06, .5, 0xc02020, X - 28, 2.58, -58.4); box(.5, .06, 1.6, 0xc02020, X - 28, 2.58, -58.4);
    box(1.2, .8, .6, 0x6a5a3a, X - 24.6, .4, -63.6); box(1.2, .05, .6, 0xe0e0e0, X - 24.6, .82, -63.6);
  });
}
const MGLV = { on: false };
E.reg({ id: 'verband',
  enter(c) {
    buildVerband(); c.s.halm = inst(c, 'halm', -24, -64); c.s.hurt = npc11(X - 12, -80, { name: 'Herido', act: 'faint', f: 1, hat: 'helm', hatC: CAMP.helm });
    c.s.hurt.keep = 1; track(c, { _npc: c.s.hurt });
    if (hasT()) { try { const T_ = Mo('tropas'), o = c.s.hurt; const w = T_.wounded(X - 12, -80); if (w) { const i = NPC11.indexOf(o); if (i >= 0) NPC11.splice(i, 1); rmObj(o.g); c.s.hurt = w; c.s.tw = true; track(c, { _npc: w }); c.s.str = T_.stretcher(X - 28, -60.8, { ry: 1.5708 }); track(c, c.s.str.g); } } catch (e) { c.s.tw = false; } }
    c.s.hp0 = P.hp; c.s.hit = 0; c.s.carry = false; c.s.px = null;
    sayIds(['eis_b01']); goal(c, 'IVa · Verbandplatz: llegá hasta el herido (cruzando el fogueo)', -12, -80);
    Object.assign(MGL11, { on: true, x: X - 20, z: -100, axis: 'x', x0: X - 34, x1: X - 6, z0: -70, lx0: X - 34, lx1: X - 6, lz0: -73.5, lz1: -66.5, slow: true, msg: '¡Fogueo! ¡AL SUELO para cruzar!' }); c.s.mgl = 1;
  },
  tick(c, dt) {
    const p = pp_(), h = c.s.hurt; look(c.s.halm);
    if (P.hp < c.s.hp0 && !c.s.carryHit) { c.s.hit = 1; } c.s.hp0 = Math.min(c.s.hp0, P.hp) === P.hp ? P.hp : c.s.hp0;
    if (c.s.carry) {
      if (c.s.px) { p.x -= (p.x - c.s.px) * .35; p.z -= (p.z - c.s.pz) * .35; } c.s.px = p.x; c.s.pz = p.z;
      if (!c.s.tw) { h.g.position.set(p.x + Math.sin(yaw) * .8, .95, p.z + Math.cos(yaw) * .8); h.g.rotation.y = yaw; h.act = 'faint'; }
      if (P.hp < 30) { MGL11.on = false; E.retry('Se te cayó el herido, recluta. ¡Otra vez!'); return; }
    }
    if (c.st === 0) { goal(c, 'IVa · Llegá hasta el herido', -12, -80); if (E.near(X - 12, -80, 5) && idle()) { c.step(1); sayIds(['eis_b02']); } }
    else if (c.st === 1) { goal(c, 'IVa · Vendá al herido (mantené USAR)', -12, -80); if (c.s.tw && L11.work && /Vendar/.test(L11.work.lbl)) h.bandage(L11.work.t / L11.work.dur); }
    else if (c.st === 2) { goal(c, 'IVa · Cargá al herido (USAR)', -12, -80); }
    else if (c.st === 3) goal(c, 'IVa · Llevalo a la camilla del Verbandplatz (cruzá el fogueo agachado)', -28, -62);
    else if (c.st === 4 && idle()) { MGL11.on = false; heal(); if (!c.s.hit) { bonus.medkit = 1; E.stats(c).sec = true; feed('★ Sin heridas: botiquín extra para la fase VIII'); } c.finish(); }
  },
  works(c) {
    const h = c.s.hurt; if (!h) return [];
    if (c.st === 1) return [{ x: h.g.position.x, z: h.g.position.z, r: 3, dur: 3, lbl: 'Vendar al herido', fn: () => { if (c.s.tw) h.bandage(1); c.step(2); feed('Hemorragia detenida'); } }];
    if (c.st === 2) return [{ x: h.g.position.x, z: h.g.position.z, r: 3, dur: .8, lbl: 'Cargar al herido', fn: () => { c.s.carry = true; c.s.px = null; if (c.s.tw) h.carry(true); c.step(3); sayIds(['eis_b03']); } }];
    if (c.st === 3) return [{ x: X - 28, z: -62, r: 3.4, dur: .8, lbl: 'Dejar en la camilla', fn: () => { c.s.carry = false; MGL11.on = false; if (c.s.tw) { h.carry(false); c.s.str.load(h); } else { h.g.position.set(X - 28, .7, -62); h.g.rotation.y = 1.5708; } c.step(4); sayIds(['eis_b04', 'eis_k07']); } }];
    return [];
  },
  leave(c) { MGL11.on = false; cleanup(c); }
});

/* ================================================================ IVb · Pioniere */
const hasT = () => { const T_ = Mo('tropas'); return !!(T_ && T_.wounded && T_.stretcher); };
const hasH = () => { const H = Mo('herr'); return !!(H && H.place && H.equip); };
const hasK = () => { const K = Mo('caballos'); return !!(K && K.ready && K.practiceDraco && K.flak); };
const hasB = () => { const B = Mo('blindados'); return !!(B && B.list && B.on); };
const PN = { n: 0, nest: 0, pala: 0, segs: [], list: [] };
const SLOTS = [81, 87, 93];
const PALA = () => cpos('pala', [X + 54, -15]);
function buildDepot() {
  if (BLD.depot) return; BLD.depot = 1; if (CB()) return; FB.pionier = true;
  stat(() => {
    box(10, 3, 8, 0x8a7a5a, X + 54, 1.5, -20, 0, 0, woodTex); box(11, .3, 9, 0x4a3a2a, X + 54, 3.1, -20); box(1.4, 2.2, .1, 0x3a2818, X + 54, 1.1, -15.95);
    box(4.5, .9, .08, 0xc9a23a, X + 54, 3.6, -15.9).material.map = plate('PIONIERDEPOT\nBefestigungsamt', '#2a2e34', '#c9a23a', 512, 128);
    for (let i = 0; i < 3; i++) box(.06, 1.2, .06, 0x5a3a20, X + 50.5 + i * .5, 1.2, -15.85); for (let i = 0; i < 6; i++) { box(1.1, .35, .5, 0xd8ccb0, X + 59.5 + (i % 3) * 1.2, .2 + Math.floor(i / 3) * .35, -17.5 - 0, 0, 0, sackT); }
  });
  obstB.push({ x: X + 54, z: -20, hw: 5, hd: 4, h: 3.2 });
}
function mkSeg(slot, c) {
  const x = X + slot, z = -30, s = PN.segs.length;
  const C = Mo('campo'); let seg = null; if (C && C.segment) { try { seg = C.segment(x, z, Math.PI, { estado: 0 }); if (seg && seg.set) seg.set(3); } catch (e) { seg = null; } }
  if (!seg) {
    FB.pionier = true; const a = box(6, .05, 2.2, 0x6a4a2a, x, .04, z, 0, 0, woodTex), b = box(6, .02, 2.6, 0x1e1a14, x, .02, z);
    sb9(x, z - 1.6, 6, .8, 1.1); sb9(x, z + 1.6, 6, .8, 1.1); seg = { g: a };
  }
  if (E.perk.sacos && s === 0) { sb9(X + 78, z, .8, 2.4, 1.0); sb9(X + 96, z, .8, 2.4, 1.0); }
  PN.segs.push(seg); PN.n++;
  burst(x, .5, z, 0x6a5a3a, 14, .6, 4); sfx('sack', x, z);
}
function mkNest() {
  if (PN.nest) return; PN.nest = 1; const x = X + 100, z = -30; PN.nestPos = [x, z];
  if (Mo('campo') && Mo('campo').nest) { try { Mo('campo').nest(x, z, Math.PI, { estado: 3, mg: true }); return; } catch (e) {} }
  FB.pionier = true; sb9(x - 2.2, z, .8, 3.2, 1.0); sb9(x + 2.2, z, .8, 3.2, 1.0); sb9(x, z - 2, 3.6, .8, 1.0); sb9(x, z + 2, 3.6, .8, .8);
  PN.mg = mkMG08(x, z, 0, 11); PN.mg.g.rotation.y = Math.PI;
}
E.reg({ id: 'pionier',
  enter(c) {
    buildDepot(); c.s.t0 = time; c.s.hart = inst(c, 'hartwig', 52, -14.5);
    c.s.ghost = new T.Mesh(new T.BoxGeometry(6, .7, 2.6), new T.MeshBasicMaterial({ color: 0x40ff60, transparent: true, opacity: .35, depthWrite: false })); c.s.ghost.visible = false; scene.add(c.s.ghost); track(c, c.s.ghost);
    sayIds(PN.n || PN.pala ? [] : ['eis_h01']); c.step(PN.nest ? 9 : PN.n >= 3 ? 3 : PN.pala ? 2 : 0);
    if (c.st === 0) goal(c, 'IVb · Retirá la pala en el Pionierdepot', PALA()[0] - X, PALA()[1]);
  },
  tick(c, dt) {
    look(c.s.hart); const g = c.s.ghost; g.visible = false;
    if (PN.pala) $('ammo').textContent = 'PALA DE ZAPADOR · ' + PN.n + '/3 segmentos' + (PN.nest ? ' · nido listo' : '');
    if (c.st === 0) { goal(c, 'IVb · Retirá la pala en el Pionierdepot (USAR)', PALA()[0] - X, PALA()[1]); }
    else if (c.st === 1) { c.step(2); sayIds(['eis_h02']); }
    else if (c.st === 2) {
      const sl = SLOTS[PN.n]; if (sl === undefined) { c.step(3); sayIds(['eis_h03']); return; }
      goal(c, 'IVb · Cavá el segmento ' + (PN.n + 1) + '/3 sobre el fantasma (USAR)', sl, -30);
      g.position.set(X + sl, .35, -30); g.visible = true; const ok = E.near(X + sl, -30, 8.5); g.material.color.setHex(ok ? 0x40ff60 : 0xff4040);
      if (L11.work && /Cavar/.test(L11.work.lbl)) { c.s.dg = (c.s.dg || 0) - dt; if (c.s.dg <= 0) { c.s.dg = .45; burst(X + sl, .3, -30, 0x6a5a3a, 5, .5, 3); if (E.snd && E.snd.shovel) sfx('shovel', X + sl, -30); else snd(180, .08, 'square', .03); } }
    }
    else if (c.st === 3) { c.step(4); sayIds(['eis_h04']); }
    else if (c.st === 4) { goal(c, 'IVb · Construí el MG-Nest al final de la línea (USAR)', 100, -30); g.position.set(X + 100, .35, -30); g.scale.set(.7, 1, 1.3); g.visible = true; g.material.color.setHex(E.near(X + 100, -30, 8.5) ? 0x40ff60 : 0xff4040); }
    else if (c.st === 5 && idle()) { if (time - c.s.t0 < 120) { bonus.cinta = 1; E.stats(c).sec = true; feed('★ Nido en menos de 2 min: cinta extra para la MG'); } c.finish(); }
    else if (c.st === 9) { sayIds(['eis_h05']); c.step(5); }
  },
  works(c) {
    if (c.st === 0) return [{ x: PALA()[0], z: PALA()[1], r: 3.4, dur: .8, lbl: 'Retirar la pala', fn: () => { PN.pala = 1; c.step(1); feed('Pala de zapador equipada'); const H = Mo('herr'); if (H && H.equip) try { H.equip('pala'); } catch (e) {} } }];
    if (c.st === 2 && SLOTS[PN.n] !== undefined) { const sl = SLOTS[PN.n]; return [{ x: X + sl, z: -30, r: 8.5, dur: 4, lbl: 'Cavar el segmento ' + (PN.n + 1) + '/3', fn: () => { mkSeg(sl, c); } }]; }
    if (c.st === 4) return [{ x: X + 100, z: -30, r: 8.5, dur: 5, lbl: 'Construir el MG-Nest', fn: () => { mkNest(); c.step(9); } }];
    return [];
  },
  leave(c) { cleanup(c); $('ammo').textContent = ''; }
});

/* ================================================================ Va · MG-Trupp */
/* mkMG08 puede dejar dos registros en MGS en el mismo punto: «montada» = curMG a < 1 m de la MG de la estación */
const mgOn = M => !!(M && P.mg && typeof curMG !== 'undefined' && curMG && HY(curMG.x - M.x, curMG.z - M.z) < 1);
const SEC = [['izquierdo', 90], ['central', 105], ['derecho', 120]];
E.reg({ id: 'mg',
  enter(c) {
    mkNest(); const M = c.s.M = PN.mg || (typeof MGS !== 'undefined' ? MGS.filter(m => m.lv === 11).map(m => [m, HY(m.x - (PN.nestPos || [X + 100, -30])[0], m.z - (PN.nestPos || [X + 100, -30])[1])]).filter(q => q[1] < 9).sort((a, b) => a[1] - b[1]).map(q => q[0])[0] : null);
    c.s.lind = inst(c, 'lindner', 96.2, -27); c.s.asst = npc11(X + 98.4, -26.6, { name: 'Asistente de cinta', act: 'crouch', hat: 'helm', hatC: CAMP.helm, pack: true }); c.s.asst.keep = 1; c.s.asst.look = [X + 100, -30]; track(c, { _npc: c.s.asst });
    if (M && window.MG50 && MG50.crew) { try { MG50.crew(M, c.s.asst, 'ld'); } catch (e) {} }
    c.s.tg = SEC.map(([, x]) => [-3, 0, 3].map(dx => { const t = tgt11(X + x + dx, -92 - (dx ? 2 : 0), { col: 0x8a7a5a }); tgtDown(t); return t; }));
    c.s.w = 0; c.s.pause = 0; c.s.rl = 0; c.s.belt0 = 0; c.s.oh = 0;
    track(c, { _fn: () => { for (const a of c.s.tg) for (const t of a) tgtDown(t); if (P.mg) { P.mg = false; curMG = null; } } });
    sayIds(['eis_w01', 'eis_w02']); goal(c, 'Va · Montá la MG 08 del nido (USAR)', 100, -29);
  },
  tick(c, dt) {
    const M = c.s.M; look(c.s.lind); if (!M) { E.retry('MG no disponible'); return; }
    const mounted = mgOn(M), CM = mounted ? curMG : M;
    if (CM.rl > 0 || (CM.rlT > 0)) c.s.rl = 1;
    if (CM.oh > 0) c.s.oh = 1;
    if (c.st === 0) { if (mounted) { c.step(1); c.s.pause = 6; sayIds(['eis_w03']); } return; }
    if (c.st >= 2) return;
    if (!mounted) { goal(c, 'Va · Volvé a montar la MG 08 (USAR)', 100, -29); return; }
    if (c.s.pause > 0) { c.s.pause -= dt; goal(c, 'Va · Sector ' + SEC[c.s.w][0] + ' en ' + Math.ceil(c.s.pause) + ' s', SEC[c.s.w][1], -92); if (c.s.pause <= 2 && !c.s.warn) { c.s.warn = 1; bigBeep(); say('¡Sector ' + SEC[c.s.w][0] + '!', 1.8); } if (c.s.pause <= 0) { c.s.warn = 0; for (const t of c.s.tg[c.s.w]) tgtUp(t); if (c.s.w === 1) { CM.belt = 45; CM.heat = 0; } } return; }
    const left = c.s.tg[c.s.w].filter(t => t.up).length; goal(c, 'Va · Sector ' + SEC[c.s.w][0] + ': ráfagas cortas (' + (3 - left) + '/3)' + (c.s.w === 1 ? ' · se te va a acabar la cinta' : ''), SEC[c.s.w][1], -92);
    if (c.s.w === 1 && CM.belt <= 5 && !c.s.l4) { c.s.l4 = 1; sayIds(['eis_w04']); }
    c.s.tt = (c.s.tt || 0) + dt; if (c.s.tt > 70) { c.s.tt = 0; say('Cabo Lindner: «Ráfagas cortas. Apuntá al muñeco, no al paisaje.»', 2.5); }
    if (!left) { c.s.w++; c.s.tt = 0; if (c.s.w >= 3) { if (!c.s.rl) { CM.belt = 0; CM.rl = 3.2; c.s.rl = 1; } c.step(2); sayIds(['eis_w05', 'eis_w06']); } else c.s.pause = 6; }
    if (c.st === 2) { }
  },
  post() { },
  leave(c) { cleanup(c); }
});
E.sub('tick', (c, dt) => { if (c.id !== 'mg' || c.st !== 2) return; if (idle()) { if (!c.s.oh) { bonus.cinta2 = 1; E.stats(c).sec = true; feed('★ Sin recalentar: cinta extra para el cap. XI'); } c.finish(); } });

/* ================================================================ Vb · Mörsergruppe con observador */
const TGT = [140, -120];
const OPC = () => { const q = cpos('beobachtung', null); return q ? [q[0], q[1]] : [X + 132, -67]; };
function buildOP() {
  if (BLD.op) return; BLD.op = 1; const cb = CB(); if (!cb) FB.moerser = true;
  if (!cb) {
    stat(() => {
      box(5, 1.4, 5, 0x6a4a2a, X + 132, .7, -67, 0, 0, woodTex); box(5.4, .12, 5.4, 0x4a3a2a, X + 132, 1.45, -67);
      box(5, .45, 1, 0x6a4a2a, X + 132, .22, -63); box(5, .9, 1, 0x6a4a2a, X + 132, .45, -64);
      for (const sx of [-2.3, 2.3]) cp(.08, .08, 2, 0x4a3018, X + 132 + sx, 2.5, -69.3); box(5.2, .08, 1.4, 0x3a3028, X + 132, 3.6, -69.2);
      box(3.4, .9, .08, 0xc9a23a, X + 132, 1.9, -69.5).material.map = plate('BEOBACHTUNGSPOSTEN', '#2a2e34', '#c9a23a', 512, 128);
      const r = mesh(new T.RingGeometry(1.7, 2.3, 10), 0x4a3a2a, X + 116, .06, -34); r.rotation.x = -1.5708;
    });
    obstB.push({ x: X + 132, z: -67, hw: 2.5, hd: 2.5, h: 1.4, step: true }, { x: X + 132, z: -64, hw: 2.5, hd: .5, h: .9, step: true }, { x: X + 132, z: -63, hw: 2.5, hd: .5, h: .45, step: true });
  }
  stat(() => {   /* zona de impacto (siempre nuestra) */
    const ring = mesh(new T.RingGeometry(8, 9.4, 24), 0xc02020, X + TGT[0], .08, TGT[1]); ring.rotation.x = -1.5708;
    for (const a of [0, 1.57, 3.14, 4.71]) { cp(.05, .05, 3, 0x6a6a6a, X + TGT[0] + Math.cos(a) * 9, 1.5, TGT[1] + Math.sin(a) * 9); box(.9, .6, .04, 0xc02020, X + TGT[0] + Math.cos(a) * 9 + .5, 2.8, TGT[1] + Math.sin(a) * 9); }
  });
}
E.reg({ id: 'moerser',
  enter(c) {
    buildOP(); const mp = cpos('mortero', [X + 116, -34]), op = OPC(); c.s.mp = mp; c.s.op = op;
    if (CB()) c.s.pit = { position: { x: mp[0], z: mp[1] } }; else { c.s.pit = mkMortar(); c.s.pit.position.set(mp[0], 0, mp[1]); c.s.pit.rotation.y = Math.PI; scene.add(c.s.pit); track(c, c.s.pit); }
    for (const [dx, dz] of [[-1.4, 0], [1.4, .3]]) { const n = npc11(mp[0] + dx, mp[1] + dz, { act: 'crouch', hat: 'helm', hatC: CAMP.helm, tab: 0x9a3a22 }); n.keep = 1; n.look = [mp[0], mp[1] - 26]; track(c, { _npc: n }); }
    c.s.kov = inst(c, 'kovac', op[0] - X - 2.4, op[1] + 2.5); c.s.fun = inst(c, 'funker', op[0] - X + 2.4, op[1] + 2); c.s.fun.look = [op[0], op[1] + 3];
    c.s.shots = 0; c.s.bias = [0, (R() < .5 ? -1 : 1) * 42]; c.s.corr = 0; c.s.zoom = false;
    const b = ui('eis-bino', 'PRISMÁTICOS', 'right:150px;bottom:230px;padding:14px 12px;background:rgba(40,40,44,.85);border:2px solid #c9a23a;border-radius:10px;touch-action:manipulation'); press(b, () => { c.s.zoom = !c.s.zoom; });
    const r = ui('eis-ret', '', 'left:50%;top:50%;width:150px;height:150px;margin:-75px 0 0 -75px;border:2px solid rgba(240,230,190,.7);border-radius:50%;pointer-events:none');
    sayIds(['eis_m01']); goal(c, 'Vb · Subí al Beobachtungsposten', op[0] - X, op[1] + 3);
  },
  tick(c, dt) {
    look(c.s.kov); const near = E.near(c.s.op[0], c.s.op[1], 5), b = document.getElementById('eis-bino'), r = document.getElementById('eis-ret');
    if (b) b.style.display = near ? 'block' : 'none'; const z = c.s.zoom && near; if (r) r.style.display = z ? 'block' : 'none';
    const f = z ? 24 : 65; if (Math.abs(cam.fov - f) > .2 && (z || c.s.zoomed)) { cam.fov += (f - cam.fov) * Math.min(1, dt * 8); cam.updateProjectionMatrix(); } c.s.zoomed = z || Math.abs(cam.fov - 65) > .5;
    if (c.st === 0) { if (near) { c.step(1); sayIds(['eis_m02']); } }
    else if (c.st === 1) { goal(c, 'Vb · Marcá el blanco (anillo rojo): USAR mirándolo' + (c.s.shots ? ' · corregí' : ''), TGT[0], TGT[1]); c.s.tt = (c.s.tt || 0) + dt; if (c.s.tt > 120) { c.s.tt = 0; sayIds(['eis_m02']); } }
    else if (c.st === 3 && idle()) { if (c.s.corr <= 2) { bonus.gran = 1; E.stats(c).sec = true; P.grenades += 1; feed('★ ≤ 2 correcciones: +1 granada'); } c.finish(); }
  },
  works(c) {
    if (c.st !== 1 || !E.near(c.s.op[0], c.s.op[1], 5)) return [];
    return [{ x: pp_().x, z: pp_().z, r: 9, dur: .6, lbl: 'Marcar el blanco', fn: () => mark(c) }];
  },
  leave(c) { cam.fov = 65; cam.updateProjectionMatrix(); for (const id of ['eis-bino', 'eis-ret']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } cleanup(c); }
});
function mark(c) {
  cam.getWorldDirection(dv); if (dv.y > -.02) { say('Mirá hacia el suelo, al blanco.', 1.8); return; }
  const t = -cam.position.y / dv.y, mx = cam.position.x + dv.x * t, mz = cam.position.z + dv.z * t;
  markAt(c, mx, mz);
}
function markAt(c, mx, mz) {
  if (HY(mx - (X + TGT[0]), mz - TGT[1]) > 28) { say('Ese no es el blanco: buscá el anillo rojo.', 2); return; }
  c.step(2); sayIds(c.s.shots ? [] : ['eis_m03']);
  const ix = mx + c.s.bias[0], iz = mz + c.s.bias[1]; c.s.shots++; if (c.s.shots > 1) c.s.corr++;
  later11(3, () => {
    if (level !== 11 || E.cur !== c) return; const pit = c.s.pit.position; burst(pit.x, 1.4, pit.z, 0xffcc66, 10, .25, 8); smoke(pit.x, 1.4, pit.z, 2, 2, 0x9a9a90, .8, .5); expSnd(pit.x, pit.z, .4);
    sfx('mortar', { from: [pit.x, pit.z], to: [ix, iz], flight: .9, far: false }); shell9(ix, iz, 1); later11(1.6, () => {
      if (level !== 11 || E.cur !== c) return; const err = HY(ix - (X + TGT[0]), iz - TGT[1]);
      if (err < 12) { sayIds(['eis_m06']); for (let i = 0; i < 3; i++) later11(.9 + i * .9, () => { if (level === 11) shell9(X + TGT[0] + (R() - .5) * 8, TGT[1] + (R() - .5) * 8, 1); }); later11(4, () => { if (E.cur === c) c.step(3); }); }
      else { sayIds([iz < TGT[1] ? 'eis_m04' : 'eis_m05']); c.s.bias = [c.s.bias[0] * .25, c.s.bias[1] * .25]; c.step(1); }
    });
  });
}

/* ================================================================ Vc · Panzerpark */
const BAYS = [['E1', -10, 'Panzerwagen E-1', 'blindado ligero de ruedas · MG', 'eis_p02'], ['E2', -25, 'Kampfwagen E-2', 'orugas · cañón de apoyo', 'eis_p03'], ['E3', -41, 'Stahlpanzer E-3', 'carro medio · cañón largo', 'eis_p04'], ['E4', -58, 'Belagerungspanzer E-4', 'carro de asedio · mortero pesado', 'eis_p05']];
const PZ = { v: {}, mock: null };
/* los vehículos los estaciona eis_blindados (park); se buscan en cada uso porque el módulo los recrea tras clearStage */
const vg = id => { const B = Mo('blindados'); let h = null; try { h = B && B.list && B.list().find(q => q.id === id); } catch (e) {} return (h && h.v && h.v.g) || PZ.v[id] || null; };
function makeVeh(id, z) {
  const B = Mo('blindados'); let g = null;
  if (B && B.make) { try { const r = B.make(id, { x: X + 171, z, ry: -1.5708 }); g = r && (r.g || r); } catch (e) { g = null; } }
  if (!g) {
    FB.panzer = true;
    if (id === 'E1') g = mkTankette('rec', 0x46505a); else if (id === 'E2') g = mkTankette('sup', 0x3e4650);
    else if (id === 'E3') g = mkTank16('hero'); else { g = mkTank16('hero'); g.scale.setScalar(1.35); const q = PB(); pCyl(q, .42, .5, 1.6, 0x26292c, 0, 3.0, 1.6, 1.5708, 0, 0, 10); pBox(q, 3, .5, 4.2, 0x2e3238, 0, 2.5, -.5); pbMesh(q, g, VCM); }
    g.position.set(X + 171, 0, z); g.rotation.y = -1.5708; scene.add(g);
  }
  PZ.v[id] = g; E.cullList.push({ g, r: 100 }); return g;
}
function buildPanzer() {
  if (BLD.panzer) return; BLD.panzer = 1;
  if (!CB()) stat(() => {
    box(26, .06, 60, 0x6a6050, X + 171, .03, -34); box(8, .04, 38, 0x7a7060, X + 160, .03, 15);
    box(.5, 6.5, 50, 0x4a4e52, X + 198.5, 3.25, -34); box(14, .3, 52, 0x3a3e42, X + 192, 6.6, -34); for (const sz of [-8, -34, -60]) cp(.18, .18, 6.5, 0x4a4e52, X + 185.5, 3.25, sz);
    box(4.5, .9, .08, 0xc9a23a, X + 160, 3.2, -7).material.map = plate('PANZERPARK\nPanzerwerk · acero', '#2a2e34', '#c9a23a', 512, 128); cp(.08, .08, 3, 0x4a3018, X + 160, 1.5, -7);
    box(20, .02, 6, 0x14110e, X + 171, .035, -79); box(20.4, .12, .4, 0x6a5a3a, X + 171, .1, -82.2); box(20.4, .12, .4, 0x6a5a3a, X + 171, .1, -75.8);
    box(3, 2, .3, 0x6a4a2a, X + 118, 1, -41, 0, 0, woodTex);
  });
  PZ.mock = mesh(new T.BoxGeometry(3.2, 2.2, .35), 0x7a5a3a, X + 118, 1.1, -41); PZ.mock.userData.ok = 1;
  { const r = mesh(new T.CircleGeometry(.8, 14), 0xc02020, X + 118.2, 1.4, -40.8); }
}
E.reg({ id: 'panzer',
  enter(c) {
    buildPanzer(); c.s.roth = inst(c, 'roth', 161, -3); c.s.i = 0; c.s.shot = false; c.s.seen = {}; c.s.cine = false;
    for (const [id, z] of BAYS) if (!vg(id)) makeVeh(id, z);
    sayIds(['eis_p01']); goal(c, 'Vc · Panzerpark: inspeccioná el E-1', 164, -10);
  },
  tick(c, dt) {
    look(c.s.roth); const b = BAYS[c.s.i];
    if (!b) { if (!c.s.shot) { goal(c, 'Vc · Subí al E-3 y disparale al blanco de madera (apuntá y USAR)', 166, -41); } else if (c.st === 0) { c.step(1); sayIds(['eis_p06']); } else if (c.st === 1 && idle()) c.finish(); return; }
    goal(c, 'Vc · Inspeccioná el ' + b[2] + ' (' + (c.s.i + 1) + '/4)', 164, b[1]);
    if (E.near(X + 164, b[1], 6.5) && idle()) {
      if (b[0] === 'E4' && !c.s.cine) { c.s.cine = true; const v = vg('E4').position; E.cine([{ d: 2.6, a: [v.x - 12, 3, v.z + 7], b: [v.x - 9, 3.2, v.z + 3], la: [v.x, 1.8, v.z], txt: 'Belagerungspanzer E-4: el carro de asedio arranca motores.' }, { d: 2.4, a: [v.x - 6, 1.4, v.z - 6], b: [v.x - 8, 1.8, v.z - 2], la: [v.x, 2.2, v.z] }], () => { c.s.i++; sayIds([b[4]]); }, [{ t: .2, fn: () => { for (let k = 0; k < 6; k++) smoke(v.x + 3.4, 3.2, v.z, 1, 2, 0x2a2a2a, 1, .5); snd(70, 1.2, 'sawtooth', .05); } }]); return; }
      if (b[0] !== 'E4') { sayIds([b[4]]); c.s.i++; }
    }
  },
  works(c) { if (c.s.i < 3 || c.s.shot) return []; return [{ x: X + 166, z: -41, r: 6.5, dur: 1.2, lbl: 'Disparar el cañón del E-3', fn: () => fireE3(c) }]; },
  leave(c) { cleanup(c); }
});
function fireE3(c) {
  const g = vg('E3'), u = g.userData; cam.getWorldDirection(dv); let t = 8; for (; t < 140; t += 2) { if (cam.position.y + dv.y * t < .2) break; }
  const x = cam.position.x + dv.x * t, z = cam.position.z + dv.z * t; if (u && u.tur) u.tur.rotation.y = Math.atan2(x - g.position.x, z - g.position.z) - g.rotation.y;
  if (u && u.muz) { u.muz.getWorldPosition(_tv); burst(_tv.x, _tv.y, _tv.z, 0xffcc66, 10, .25, 8); } if (u) u.rec = 1; npcShot('big', g.position.x, g.position.z);
  later11(.4, () => { if (level !== 11) return; boom9(x, z, 1, false); if (HY(x - (X + 118), z + 41) < 8) { c.s.shot = true; PZ.mock.rotation.z = .5; PZ.mock.position.y = .6; feed('★ ¡Blanco destruido con el E-3!'); } else say('Roth: «Eso fue al paisaje. Apuntá al blanco de madera, al oeste.»', 2.6); });
}

/* ================================================================ VIb · Reiterhof */
const RC = [-130, -12], RRX = 14, RRZ = 10;
const gaitK = { idle: 0, walk: 2.2, trot: 5, canter: 9 };
function horseAnim(h, dt, v) {
  h.t = (h.t || 0) + dt * (1.2 + v * .55); const ph = h.t * 2.4, gal = Math.min(1, v / 9), tr = v > .5 ? 1 : 0;
  h.legs.forEach((l, i) => { const o = [0, .5, 1.6, 2.1][i]; l[0].rotation.x = tr * Math.sin(ph + o) * (.35 + gal * .4); l[1].rotation.x = tr * Math.max(0, Math.sin(ph + o + 1.2)) * (.6 + gal * .4); });
  h.body.position.y = 1.5 + tr * Math.abs(Math.sin(ph)) * .08 * (1 + gal); h.body.rotation.x = tr * Math.sin(ph) * .05 * gal; h.neck.rotation.x = -.55 + tr * Math.sin(ph + .5) * .12; h.head.rotation.x = .75 - gal * .15;
}
function mkRider() {
  const r = mkSoldier({ coat: CAMP.coat, pants: 0x3a3028, hat: 'helm', hatC: CAMP.helm, tab: 0xc9a23a, pack: false, puttee: 0x1a1410, leather: 0x2a1a0e, scale: 1 });
  r.children.forEach(ch => { if (ch.geometry === shG) ch.visible = false; });
  const u = r.userData; u.l1.rotation.set(-.55, 0, -.45); u.l2.rotation.set(-.55, 0, .45); u.k1.rotation.x = u.k2.rotation.x = .9; u.aR.rotation.x = -.9; u.aL.rotation.x = -.9; u.eR.rotation.x = -.5; u.eL.rotation.x = -.5;
  r.position.set(0, 1.25, .05); return r;
}
function mkHorseRider(coat, rider) {
  const h = mkHorse9(coat, 0x3a4450); h.sh = null;
  if (rider) { const r = mkRider(); h.g.add(r); h.g.updateMatrixWorld(true); const b = E.bake(r, { flat: true }); h.g.remove(r); b.position.copy(r.position); h.g.add(b); h.rider = b; }
  scene.add(h.g); return h;
}
const RD = { ph: 0, riders: [], mount: null, built: false };
function buildPicadero() {
  if (BLD.pic) return; BLD.pic = 1; if (CB()) return; FB.reiter = true;
  stat(() => {
    const cx = X + RC[0], cz = RC[1], W = 36, D = 30;
    for (const s of [-1, 1]) { for (const rail of [.5, 1.0]) { box(W, .08, .1, 0x6a4a2a, cx, rail, cz + s * D / 2); } }
    for (const s of [-1, 1]) for (const rail of [.5, 1.0]) { if (s < 0) { box(.1, .08, D / 2 - 2, 0x6a4a2a, cx + s * W / 2, rail, cz - D / 4 - 1); box(.1, .08, D / 2 - 2, 0x6a4a2a, cx + s * W / 2, rail, cz + D / 4 + 1); } else { box(.1, .08, D / 2 - 2, 0x6a4a2a, cx + s * W / 2, rail, cz - D / 4 - 1); box(.1, .08, D / 2 - 2, 0x6a4a2a, cx + s * W / 2, rail, cz + D / 4 + 1); } }
    for (let i = 0; i <= 9; i++) { for (const s of [-1, 1]) cp(.06, .06, 1.2, 0x4a3018, cx - W / 2 + i * W / 9, .6, cz + s * D / 2); }
    for (const s of [-1, 1]) for (let i = 0; i <= 5; i++) cp(.06, .06, 1.2, 0x4a3018, cx + s * W / 2, .6, cz - D / 2 + i * D / 5);
    box(34, .02, 28, 0x8a7448, cx, .02, cz);
    box(4, .9, .08, 0xc9a23a, cx + W / 2 + .2, 2.2, cz - 11).material.map = plate('REITERHOF\nCaballería', '#2a2e34', '#c9a23a', 512, 128);
  });
  const cx = X + RC[0], cz = RC[1], W = 36, D = 30;
  obstB.push({ x: cx, z: cz - D / 2, hw: W / 2, hd: .1, h: 1.2 }, { x: cx, z: cz + D / 2, hw: W / 2, hd: .1, h: 1.2 }, { x: cx - W / 2, z: cz - D / 4 - 1, hw: .1, hd: D / 4 - 1, h: 1.2 }, { x: cx - W / 2, z: cz + D / 4 + 1, hw: .1, hd: D / 4 - 1, h: 1.2 }, { x: cx + W / 2, z: cz - D / 4 - 1, hw: .1, hd: D / 4 - 1, h: 1.2 }, { x: cx + W / 2, z: cz + D / 4 + 1, hw: .1, hd: D / 4 - 1, h: 1.2 });
}
function ovalPos(a) { return [X + RC[0] + Math.cos(a) * RRX, RC[1] + Math.sin(a) * RRZ]; }
function ovalStep(h, dt, v) { h.a += v / 12 * dt; const p = ovalPos(h.a), q = ovalPos(h.a + .05); h.g.position.set(p[0], 0, p[1]); h.g.rotation.y = Math.atan2(q[0] - p[0], q[1] - p[1]); horseAnim(h, dt, v); }
const GATES = [[-8, -2], [0, 6], [8, -2]];
E.reg({ id: 'reiter',
  enter(c) {
    buildPicadero(); c.s.varga = inst(c, 'varga', -112, -10); c.s.gi = 0; c.s.hits = 0; c.s.riding = false;
    RD.riders = [0, 1, 2, 3, 4].map(i => { const h = mkHorseRider([0x5a3a22, 0x3a2618, 0x6a5a4a, 0x2a2220, 0x8a6a4a][i], true); h.a = i * 1.25; h.v = 1.5 + i * .3; track(c, h.g); E.cullList.push({ g: h.g, r: 110 }); return h; });
    c.s.mh = mkHorseRider(0x6a4a2a, false); c.s.mh.g.position.set(X - 118.5, 0, -12); c.s.mh.g.rotation.y = 1.5708; track(c, c.s.mh.g);
    c.s.poles = []; for (const [gx, gz] of GATES) for (const s of [-1.6, 1.6]) { const p = cp(.07, .07, 1.5, 0xd8d0c0, X + RC[0] + gx + s, .75, gz + RC[1]); const bol = cp(.2, .2, .15, 0xc02020, X + RC[0] + gx + s, 1.55, gz + RC[1]); track(c, p); track(c, bol); c.s.poles.push([X + RC[0] + gx + s, gz + RC[1]]); }
    const b = ui('eis-carga', 'VER LA CARGA', 'right:150px;bottom:230px;padding:14px 12px;background:rgba(40,40,44,.85);border:2px solid #c9a23a;border-radius:10px;touch-action:manipulation'); press(b, () => carga(c));
    sayIds(['eis_v01', 'eis_v02']); goal(c, 'VIb · Montá el caballo (USAR) o tocá «VER LA CARGA»', -118.5, -12);
  },
  tick(c, dt) {
    look(c.s.varga); const b = document.getElementById('eis-carga'); if (b) b.style.display = (c.st < 2 && !L9.cine) ? 'block' : 'none';
    for (const h of RD.riders) { if (!L9.cine) ovalStep(h, dt, h.v); }
    const mh = c.s.mh;
    if (c.s.riding) {
      const p = pp_(), mx = P.mvx || 0, mz = P.mvz || 0, m = Math.min(9, Math.hypot(mx, mz)), g = mh.g;
      if (m > .8) { g.rotation.y = angL(g.rotation.y, Math.atan2(mx, mz), Math.min(1, dt * 2.2)); } const sp = m < .8 ? 0 : m < 3.2 ? 2.2 : m < 6 ? 5 : 9; c.s.sp = (c.s.sp || 0) + (sp - (c.s.sp || 0)) * Math.min(1, dt * 2);
      g.position.x += Math.sin(g.rotation.y) * c.s.sp * dt; g.position.z += Math.cos(g.rotation.y) * c.s.sp * dt; resolve(g.position, 1.2); horseAnim(mh, dt, c.s.sp);
      p.set(g.position.x, 1.35, g.position.z); P.vy = 0; P.mvx = P.mvz = 0;
      for (const q of c.s.poles) if (HY(q[0] - g.position.x, q[1] - g.position.z) < .6 && !c.s.hitT) { c.s.hits++; c.s.hitT = 1; feed('Baliza tocada'); later11(1.5, () => { c.s.hitT = 0; }); }
      const gt = GATES[c.s.gi]; if (gt) { const gx = X + RC[0] + gt[0], gz = gt[1] + RC[1]; goal(c, 'VIb · Puerta ' + (c.s.gi + 1) + '/3 (' + (c.s.sp < 2.5 ? 'paso' : c.s.sp < 6 ? 'trote' : 'galope') + ')', gt[0] + RC[0], gt[1] + RC[1]); if (HY(g.position.x - gx, g.position.z - gz) < 1.7) { c.s.gi++; snd(880, .06, 'sine', .04); } }
      else if (c.st === 0) { c.step(2); sayIds(['eis_v05']); if (!c.s.hits) { E.stats(c).sec = true; feed('★ Sin tocar balizas: elogio de Varga'); } }
    } else horseAnim(mh, dt, 0);
    if (c.st === 2 && idle()) { if (c.s.riding) dismount(c); c.finish(); }
  },
  works(c) {
    if (c.st > 0) return []; const mh = c.s.mh;
    if (c.s.riding) return [{ x: pp_().x, z: pp_().z, r: 99, dur: .4, lbl: 'Desmontar', fn: () => dismount(c) }];
    return [{ x: mh.g.position.x, z: mh.g.position.z, r: 3.2, dur: .6, lbl: 'Montar el caballo', fn: () => mount(c) }];
  },
  leave(c) { if (c.s.riding) dismount(c); const b = document.getElementById('eis-carga'); if (b) b.style.display = 'none'; RD.riders = []; cleanup(c); }
});
function mount(c) { c.s.riding = true; c.s.sp = 0; sayIds(['eis_v03']); P.pr = false; coverExit(); }
function dismount(c) { if (!c.s.riding) return; c.s.riding = false; const g = c.s.mh.g; pp_().set(g.position.x + 2, 0, g.position.z); P.vy = 0; }
function carga(c) {
  if (c.s.riding) dismount(c); c.step(1); sayIds(['eis_v04']);
  const cx = X + RC[0], cz = RC[1]; let t0 = 0;
  L9.tick = dt => { for (const h of RD.riders) ovalStep(h, dt, 9); t0 += dt; };
  E.cine([{ d: 3.6, a: [cx - 18, 3, cz + 14], b: [cx - 10, 2.2, cz + 17], la: [cx, 1.5, cz], txt: 'Reiterhof: la carga del escuadrón.' }, { d: 3.4, a: [cx + 6, 1.1, cz + 9], b: [cx + 2, 1.3, cz + 8], la: () => [RD.riders[0].g.position.x, 1.6, RD.riders[0].g.position.z] }], () => { c.step(2); sayIds(['eis_v05']); }, [{ t: .1, fn: () => { if (E.snd && E.snd.charge) sfx('charge', cx, cz); else snd(90, 3, 'sawtooth', .04); } }]);
}

/* ================================================================ VIc · Drachenjäger */
const NEST = [-150, -100], CEN = [-150, -122], FLY = 16;
const DK = { d: null };
function mkPracticeDraco() {
  const B = Mo('caballos'); if (B && B.practiceDraco) { try { const r = B.practiceDraco({}); if (r && r.g) return r; } catch (e) {} }
  FB.draken = true; const D = mkDraco10('rastreo', 0x7a6a4a, 0x2a2a20); const q = PB(); for (const s of [-1, 1]) { pBox(q, 3.2, .06, 1.3, 0x4a4030, s * 1.9, .9, .2); } const wg = new T.Group(); wg.position.y = 0; D.bd.add(wg); const wl = new T.Group(), wr = new T.Group(); wl.position.set(-.5, .9, .2); wr.position.set(.5, .9, .2); wg.add(wl, wr);
  const qa = PB(); pBox(qa, 3.2, .06, 1.3, 0x4a4030, -1.6, 0, 0); pbMesh(qa, wl, VCM); const qb = PB(); pBox(qb, 3.2, .06, 1.3, 0x4a4030, 1.6, 0, 0); pbMesh(qb, wr, VCM); D.wl = wl; D.wr = wr;
  for (const [x, y, z] of [[-3.3, .9, .2], [3.3, .9, .2], [0, .4, 2.8]]) { const bm = new T.Mesh(new T.SphereGeometry(.22, 6, 5), new T.MeshBasicMaterial({ color: 0xff3020 })); bm.position.set(x, y, z); (x ? (x < 0 ? wl : wr) : D.bd).add(bm); if (x) bm.position.x = x < 0 ? -3.1 : 3.1; }
  return D;
}
function buildFlak() {
  if (BLD.flak) return; BLD.flak = 1; if (CB()) return; FB.draken = true;
  stat(() => {
    box(16, 3.2, 12, 0x8a8a7a, X - 165, 1.6, -60, 0, 0, woodTex); box(17, .4, 13, 0x3a4048, X - 165, 3.4, -60); box(5, 2.4, .2, 0x2a2e34, X - 165, 1.2, -53.9); cp(.07, .07, 8, 0x6a6a6a, X - 153, 4, -60);
    box(3.6, .8, .08, 0xc9a23a, X - 165, 3.2, -53.8).material.map = plate('LUFTSTÜTZPUNKT\nDrachenhorst', '#2a2e34', '#c9a23a', 512, 128);
    const nest = mesh(new T.CylinderGeometry(5, 6, .8, 10), 0x4a4030, X + NEST[0], .4, NEST[1]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; box(1.4, .9, .5, 0x5a5040, X + NEST[0] + Math.cos(a) * 5, .9, NEST[1] + Math.sin(a) * 5).rotation.y = -a; }
    for (let i = 0; i < 5; i++) mesh(new T.ConeGeometry(.12, .5, 4), 0xd8c890, X + NEST[0] - 2 + i * .8, .98, NEST[1] + 1);
    for (const sx of [-1.4, 1.4]) cp(.05, .05, 1.8, 0x4a3018, X - 132 + sx, .9, -92 - 3);
    for (let i = 0; i < 6; i++) box(1.1, .35, .5, 0xd8ccb0, X - 132 + (i % 3 - 1) * 1.1, .2 + Math.floor(i / 3) * .35, -89.6, 0, 0, sackT);
  });
  obstB.push({ x: X - 165, z: -60, hw: 8, hd: 6, h: 3.3 });
}
E.reg({ id: 'draken',
  enter(c) {
    buildFlak(); c.s.adl = inst(c, 'adler', -128, -90);
    c.s.M = mkMG08(X - 132, -92, 0, 11); c.s.M.g.rotation.y = Math.PI; track(c, { _fn: () => { const i = MGS.indexOf(c.s.M); if (i >= 0) MGS.splice(i, 1); rmObj(c.s.M.g); } });
    if (c.s.M.mg50) { c.s.M.mg50.elUp = 1.25; c.s.M.mg50.lim = 3.2; }
    const D = c.s.D = mkPracticeDraco(); D.g.position.set(X + NEST[0], .4, NEST[1]); D.g.rotation.y = 0; if (D.g.parent !== scene) scene.add(D.g); track(c, D.g);
    c.s.hit = { x: () => D.g.position.x, z: () => D.g.position.z, y0: 0, y1: 6, r: 2.6, ok: () => level === 11 && c.s.fly > 0, dmg: () => { if (time - (c.s.lh || 0) > .35) { c.s.lh = time; c.s.hits++; burst(D.g.position.x, D.g.position.y + 1, D.g.position.z, 0xffd890, 6, .4, 4); if (E.snd && E.snd.flak) sfx('flak', D.g.position.x, D.g.position.z); else snd(700, .08, 'square', .04); } } };
    HIT9.push(c.s.hit); track(c, { _fn: () => { const i = HIT9.indexOf(c.s.hit); if (i >= 0) HIT9.splice(i, 1); } });
    c.s.pass = 0; c.s.fly = 0; c.s.pause = 6; c.s.hits = 0; c.s.pk = 0; c.s.nohit = 0; c.s.tot = 0; c.s.fail = 0; c.s.best = 0;
    track(c, { _fn: () => { if (P.mg) { P.mg = false; curMG = null; } } });
    sayIds(['eis_a01', 'eis_a02']); goal(c, 'VIc · Montá la ametralladora antiaérea (USAR)', -132, -91);
  },
  tick(c, dt) {
    look(c.s.adl); const M = c.s.M, D = c.s.D, mounted = mgOn(M);
    if (c.st === 0) { if (mounted) { c.step(1); sayIds(['eis_a03']); } return; }
    c.s.tot += dt; if (c.s.tot > 150 + c.s.pass * 40 && c.s.pass === 0 || c.s.fail >= 6) { E.retry('Adler: «Otra vez desde el principio. Seguilo con la mira.»'); return; }
    if (!mounted) { goal(c, 'VIc · Volvé a montar la antiaérea (USAR)', -132, -91); }
    if (c.s.fly <= 0) {
      c.s.pause -= dt; D.g.position.set(X + NEST[0], .4, NEST[1]); D.g.position.y = .4; goal(c, 'VIc · Pasada ' + (c.s.pass + 1) + '/3 en ' + Math.max(0, Math.ceil(c.s.pause)) + ' s', NEST[0], NEST[1]);
      if (c.s.pause <= 3 && !c.s.warn) { c.s.warn = 1; sfx('siren'); bigBeep(X + NEST[0], NEST[1]); say('¡Pasada!', 2); }
      if (c.s.pause <= 0) { c.s.warn = 0; c.s.fly = .001; c.s.hits = 0; sfx('draco', X + NEST[0], NEST[1]); }
      return;
    }
    c.s.fly += dt; const u = Math.min(1, c.s.fly / FLY), a = Math.PI / 2 + u * 6.2832, alt = 20 * Math.min(1, u * 6) * Math.min(1, (1 - u) * 6) * (.85 + .15 * Math.sin(u * 12));
    const px = X + CEN[0] + Math.cos(a) * 30, pz = CEN[1] + Math.sin(a) * 22, nx = X + CEN[0] + Math.cos(a + .05) * 30, nz = CEN[1] + Math.sin(a + .05) * 22;
    D.g.position.set(px, .4 + alt, pz); D.g.rotation.y = Math.atan2(nx - px, nz - pz); D.g.rotation.z = Math.sin(a) * .25 * Math.min(1, alt / 4); if (D.wl) { D.wl.rotation.z = Math.sin(c.s.fly * 7) * .5; D.wr.rotation.z = -Math.sin(c.s.fly * 7) * .5; }
    c.s.hit.y0 = D.g.position.y - 1; c.s.hit.y1 = D.g.position.y + 4;
    goal(c, 'VIc · Pasada ' + (c.s.pass + 1) + '/3: impactos ' + Math.min(3, c.s.hits) + '/3 (adelantate al vuelo)', px - X, pz);
    if (u >= 1) {
      c.s.fly = 0; c.s.pause = 8; D.g.position.set(X + NEST[0], .4, NEST[1]);
      if (c.s.hits >= 3) { c.s.pass++; c.s.best = Math.max(c.s.best, c.s.hits); feed('★ Pasada ' + c.s.pass + '/3 acertada'); if (c.s.pass >= 3) { c.step(2); sayIds(['eis_a04', 'eis_k10']); } } else { c.s.fail++; say('Adler: «Sin impactos suficientes. Otra pasada.»', 2); }
    }
  },
  leave(c) { cleanup(c); }
});
E.sub('tick', (c, dt) => { if (c.id === 'draken' && c.st === 2 && idle()) { if (c.s.best >= 5) { bonus.aa = 1; E.stats(c).sec = true; feed('★ ≥ 5 impactos en una pasada: munición AA'); } c.finish(); } });

/* ===========================================================================
   FASE 3 · integración con los módulos reales. Cada estación elige en enter() el modo 'n' (módulo real) o 'o'
   (respaldo propio de arriba) según lo que haya publicado EIS50.mod. Un solo modo por pasada, sin versiones duplicadas.
   =========================================================================== */
const hud = () => Mo('hud');
function dual(id, N) {
  const O = { enter: E.S[id].enter, tick: E.S[id].tick, works: E.S[id].works, leave: E.S[id].leave };
  const pick = c => (c.s.m === 'n' ? N : O);
  E.reg({ id,
    enter(c) { c.s.m = N.ok() ? 'n' : 'o'; E.rep[id] = E.rep[id] || {}; E.stats(c).mode = c.s.m; const r = pick(c).enter(c, O); return r; },
    tick(c, dt) { return pick(c).tick && pick(c).tick(c, dt, O); },
    works(c) { const f = pick(c).works; return f ? f(c, O) : []; },
    leave(c) { const f = pick(c).leave; if (f) f(c, O); } });
}
/* ---- pionier: herr.place (fantasma verde/rojo, cava 4 s, campo.segment / campo.nest) ---- */
E.sub('herr:placed', o => {
  const c = E.cur; if (!c || c.id !== 'pionier' || c.s.m !== 'n') return;
  try { if (o.obj && o.obj.set) o.obj.set(3); } catch (e) {}
  if (o.kind === 'graben') { PN.n++; } else if (o.kind === 'nest') { PN.nest = 1; PN.nestPos = [o.x, o.z]; PN.mg = (o.obj && o.obj.mg) || null; }
});
dual('pionier', {
  ok: hasH,
  enter(c) {
    buildDepot(); c.s.t0 = time; c.s.hart = inst(c, 'hartwig', 52, -14.5);
    sayIds(PN.n || PN.pala ? [] : ['eis_h01']); c.step(PN.nest ? 9 : PN.n >= 3 ? 3 : PN.pala ? 2 : 0);
  },
  tick(c, dt) {
    look(c.s.hart); const H = Mo('herr'), ps = PALA();
    const hu = hud(); if (hu && hu.set) try { hu.set('graben', { segs: PN.n, nest: PN.nest ? 1 : 0 }); } catch (e) {}
    if (c.st === 0) goal(c, 'IVb · Retirá la pala en el Pionierdepot (USAR)', ps[0] - X, ps[1]);
    else if (c.st === 2) {
      if (!H.place.active || !c.s.pk) { c.s.pk = 'graben'; H.equip('pala'); H.place.start('graben', { zone: { x: X + 78, z: -30, r: 24 }, repeat: true }); sayIds(['eis_h02']); }
      goal(c, 'IVb · Segmento ' + Math.min(3, PN.n + 1) + '/3: apuntá (fantasma verde) y FUEGO para cavar', 78, -30);
      if (PN.n >= 3) { H.place.cancel(true); c.s.pk = null; c.step(3); sayIds(['eis_h03']); }
    }
    else if (c.st === 3 && idle()) { c.step(4); sayIds(['eis_h04']); }
    else if (c.st === 4) {
      if (!H.place.active || c.s.pk !== 'nest') { c.s.pk = 'nest'; H.place.start('nest', { zone: { x: X + 99, z: -30, r: 14 } }); }
      goal(c, 'IVb · Construí el MG-Nest al final de la línea: FUEGO sobre el fantasma', 99, -30);
      if (PN.nest) { H.place.cancel(true); c.step(9); }
    }
    else if (c.st === 9) { sayIds(['eis_h05']); c.step(5); }
    else if (c.st === 5 && idle()) { if (time - c.s.t0 < 150) { bonus.cinta = 1; E.stats(c).sec = true; feed('★ Línea terminada a tiempo: cinta extra para la MG'); } c.finish(); }
  },
  works(c) {
    if (c.st !== 0) return [];
    const ps = PALA(); return [{ x: ps[0], z: ps[1], r: 3.4, dur: .8, lbl: 'Retirar la pala', fn: () => { PN.pala = 1; try { Mo('herr').equip('pala'); } catch (e) {} feed('Pala de zapador equipada'); c.step(2); } }];
  },
  leave(c) { try { const H = Mo('herr'); H.place.cancel(true); H.equip(null); const hu = hud(); if (hu && hu.placeBar) hu.placeBar(false); if (hu && hu.clear) hu.clear('graben'); } catch (e) {} cleanup(c); }
});
/* ---- moerser: herr.equip('prismaticos') + binoc.mark() / evento herr:mark ---- */
E.sub('herr:mark', o => { const c = E.cur; if (c && c.id === 'moerser' && c.s.m === 'n' && c.st === 1 && o) markAt(c, o.x, o.z); });
dual('moerser', {
  ok: hasH,
  enter(c, O) { O.enter(c); c.s.zoom = false; },
  tick(c, dt, O) {
    O.tick(c, dt);
    for (const id of ['eis-bino', 'eis-ret']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    const H = Mo('herr'), near = c.s.op && E.near(c.s.op[0], c.s.op[1], 5);
    if (c.st === 1 && near && H.current() !== 'prismaticos') { H.equip('prismaticos'); feed('Prismáticos: FUEGO marca el blanco · REC cambia el zoom'); }
    if (c.st >= 2 && H.current() === 'prismaticos') H.equip(null);
  },
  works(c) { return []; },
  leave(c, O) { try { Mo('herr').equip(null); Mo('herr').binoc.clear(); } catch (e) {} O.leave(c); }
});
/* ---- panzer: blindados.list() + board('E3') y on('hit') ---- */
let pzHook = false;
dual('panzer', {
  ok: hasB,
  enter(c, O) {
    O.enter(c); const B = Mo('blindados');
    for (const [id] of BAYS) { const g = vg(id); if (g) g.userData.vid = id; }
    if (PZ.mock) PZ.mock.visible = false;
    if (!pzHook && B.on) { pzHook = true; B.on('hit', () => { const k = E.cur; if (k && k.id === 'panzer' && k.s.m === 'n' && k.s.i >= 3) k.s.shot = true; }); }
  },
  tick(c, dt, O) {
    O.tick(c, dt); if (c.s.i >= 3 && !c.s.shot) { goal(c, 'Vc · Subí al Stahlpanzer E-3 (USAR) y dispará al blanco (FUEGO)', 166, -41); }
    for (const [id] of BAYS) { const g = vg(id); if (g && g.userData.vid !== id) g.userData.vid = id; }
  },
  works() { return []; },
  leave(c, O) { try { const B = Mo('blindados'); if (B.driving && B.driving()) B.exit(); } catch (e) {} O.leave(c); }
});
/* ---- reiter: caballos (sección del picadero, montar, carga de 6) ---- */
const RG = [[-117, -20], [-124, -25.5], [-134, -25.5]];
E.sub('mount', h => { const c = E.cur; if (c && c.id === 'reiter' && c.s.m === 'n') sayIds(['eis_v03']); });
dual('reiter', {
  ok: hasK,
  enter(c) {
    const K = Mo('caballos'); c.s.K = K; K.allow = true; c.s.varga = inst(c, 'varga', -112, -10); c.s.gi = 0; c.s.hits = 0; c.s.poles = [];
    for (const [gx, gz] of RG) for (const sx of [-1.6, 1.6]) { const p = cp(.07, .07, 1.5, 0xd8d0c0, X + gx + sx, .75, gz), b = cp(.2, .2, .15, 0xc02020, X + gx + sx, 1.55, gz); track(c, p); track(c, b); c.s.poles.push([X + gx + sx, gz]); }
    const b = ui('eis-carga', 'VER LA CARGA', 'right:150px;bottom:230px;padding:14px 12px;background:rgba(40,40,44,.85);border:2px solid #c9a23a;border-radius:10px;touch-action:manipulation'); press(b, () => carga2(c));
    sayIds(['eis_v01', 'eis_v02']);
  },
  tick(c, dt) {
    look(c.s.varga); const K = c.s.K, b = document.getElementById('eis-carga'); if (b) b.style.display = (c.st === 0 && !L9.cine) ? 'block' : 'none';
    const riding = P.veh && P.veh.kind === 'horse';
    if (c.st === 0) {
      if (riding) {
        const g = P.veh.h.g.position; for (const q of c.s.poles) if (HY(q[0] - g.x, q[1] - g.z) < .6 && !c.s.hitT) { c.s.hits++; c.s.hitT = 1; feed('Baliza tocada'); later11(1.5, () => { c.s.hitT = 0; }); }
        const gt = RG[c.s.gi];
        if (gt) { goal(c, 'VIb · Puerta ' + (c.s.gi + 1) + '/3 (paso, trote, galope)', gt[0], gt[1]); if (HY(g.x - (X + gt[0]), g.z - gt[1]) < 1.7) { c.s.gi++; snd(880, .06, 'sine', .04); } }
        else { K.dismount(); c.step(2); sayIds(['eis_v05']); if (!c.s.hits) { E.stats(c).sec = true; feed('★ Sin tocar balizas: elogio de Varga'); } }
      } else { const h = K.nearest(500); if (h) goal(c, 'VIb · Montá el caballo (USAR) o tocá «VER LA CARGA»', h.g.position.x - X, h.g.position.z); else goal(c, 'VIb · Acercate al caballo del picadero', -118, -5); }
    }
    if (c.st === 2 && idle()) c.finish();
  },
  works() { return []; },
  leave(c) { const K = c.s.K; try { if (P.veh && P.veh.kind === 'horse') K.dismount(); K.stopCharge(); } catch (e) {} const b = document.getElementById('eis-carga'); if (b) b.style.display = 'none'; cleanup(c); }
});
function carga2(c) {
  const K = c.s.K; if (c.st !== 0) return; if (P.veh && P.veh.kind === 'horse') K.dismount(); c.step(1); sayIds(['eis_v04']);
  const S = K.charge({ n: 6, quick: true, lead: 'schwere_reiter' }), cx = X - 130, cz = -12, lead = () => (S.ag && S.ag[0] ? S.ag[0].h.g.position : { x: cx, z: cz });
  E.cine([{ d: 3.6, a: [cx - 18, 3, cz + 14], b: [cx - 10, 2.2, cz + 17], la: () => [lead().x, 1.6, lead().z], txt: 'Reiterhof: la carga del escuadrón.' }, { d: 3.4, a: [cx + 6, 1.4, cz + 10], b: [cx + 2, 1.5, cz + 9], la: () => [lead().x, 1.6, lead().z] }], () => { try { K.stopCharge(); } catch (e) {} c.step(2); sayIds(['eis_v05']); }, []);
}
/* ---- draken: caballos.practiceDraco (pasadas con zonas de impacto) + caballos.flak ---- */
dual('draken', {
  ok: hasK,
  enter(c) {
    const K = Mo('caballos'); c.s.K = K; const f = c.s.f = K.flak(); c.s.M = f.mg; const D = c.s.D = K.practiceDraco({ auto: false, short: true }); D.auto = false; D.gap = 2; try { D.stop(); } catch (e) {}
    c.s.adl = inst(c, 'adler', -128, -90); c.s.pass = 0; c.s.cur = 0; c.s.fail = 0; c.s.best = 0; c.s.tot = 0; c.s.was = D.st; c.s.go = 0;
    if (f.addAmmo) f.addAmmo(250);
    sayIds(['eis_a01', 'eis_a02']); goal(c, 'VIc · Montá la ametralladora antiaérea (USAR)', f.x - X, f.z + 1);
  },
  tick(c, dt) {
    look(c.s.adl); const D = c.s.D, mounted = mgOn(c.s.M), hu = hud();
    if (c.st === 0) { if (mounted) { c.step(1); sayIds(['eis_a03']); D.begin(0); D.run = true; D.cd = 3; } return; }
    if (c.st >= 2) return;
    c.s.tot += dt; if (c.s.tot > 300 || c.s.fail >= 6) { E.retry('Adler: «Otra vez desde el principio. Seguilo con la mira.»'); return; }
    if (!mounted) goal(c, 'VIc · Volvé a montar la antiaérea (USAR)', c.s.f.x - X, c.s.f.z + 1);
    else if (D.st === 'fly') { const p = D.A.root.position; goal(c, 'VIc · Pasada ' + (c.s.pass + 1) + '/3: impactos ' + Math.min(2, D.passHits) + '/2 (adelantate al vuelo)', p.x - X, p.z); }
    else if (D.st === 'away') goal(c, 'VIc · Pasada ' + (c.s.pass + 1) + '/3: atento al aviso del observador', c.s.f.x - X, c.s.f.z + 1);
    if (D.st === 'fly') c.s.cur = Math.max(c.s.cur, D.passHits); else if (D.st === 'fall') c.s.cur = Math.max(c.s.cur, 3);
    const was = c.s.was; c.s.was = D.st;
    if ((was === 'fly' && D.st === 'away') || (was === 'fall' && D.st === 'wreck')) {
      if (c.s.cur >= 2) { c.s.pass++; c.s.best = Math.max(c.s.best, c.s.cur); feed('★ Pasada ' + c.s.pass + '/3 acertada'); if (c.s.pass >= 3) { c.step(2); try { D.stop(); } catch (e) {} sayIds(['eis_a04', 'eis_k10']); } }
      else { c.s.fail++; say('Adler: «Sin impactos suficientes. Otra pasada.»', 2); }
      c.s.cur = 0;
    }
  },
  works() { return []; },
  leave(c) { const D = c.s.D; try { if (D) { if (D.opt) D.opt.short = false; D.stop(); D.run = false; if (D.st === 'fly' || D.st === 'fall' || D.st === 'wreck') { D.st = 'away'; D.A.root.visible = false; D.reset(); D.cd = 8; } } } catch (e) {} if (P.mg) { P.mg = false; curMG = null; } cleanup(c); }
});
E.sub('reset', () => { pzHook = false; });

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
  if (go && g0) go.onclick = function () { try { if ($e('lvsel').value === '11') sessionStorage.setItem('eis50sel', $e('ex11').value); } catch (e) {} return g0.apply(this, arguments); };
  const k = sessionStorage.getItem('eis50sel'); const ex = $e('ex11'); if (ex) ex.addEventListener('change', () => { try { sessionStorage.setItem('eis50sel', ex.value); } catch (e) {} }); if (k) { E.syncMenu(); const s = $e('ex11'); if (s && [...s.options].some(o => o.value === k)) s.value = k; }
  setTimeout(() => { relabel(); E.syncMenu(); }, 0);
} catch (e) {}
E.sub('doctrine', relabel);
})();
