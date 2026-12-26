/* EJÉRCITO URUGUAYO, 1938 · quién es cada unidad de la campaña, con qué se viste y con qué pelea. Marco: decreto-ley 9.079 (18 de agosto de 1933): regiones militares, cinco armas y servicios.
   «grado» dice cuánto se sabe: C confirmado · P probable · A aproximación artística · F ficción deliberada. Las fuentes están en HISTORICAL_AUDIT.md. No hay nombres de jefes reales. */
'use strict';
const EJ_UY = {
  p1: { region: 1, unidad: 'Tropas de la guarnición de Montevideo', grado: 'F' }, p2: { region: 1, unidad: 'Tropas de la guarnición de Montevideo', grado: 'F' }, p3: { region: 1, unidad: 'Destacamento motorizado y Guardia Republicana', grado: 'F' }, p4: { region: 1, unidad: 'Destacamento de caballería', grado: 'F' }, p5: { region: 1, unidad: 'Tropas de la guarnición de Montevideo', grado: 'F' },
  p6: { region: 3, unidad: 'Batallón de infantería de Paysandú', grado: 'P' }, p7: { region: 1, unidad: 'Tropas de la guarnición de Montevideo y reservistas', grado: 'F' }, p8: { region: 1, unidad: 'Tropas de la guarnición de Montevideo y reservistas', grado: 'F' },
  col1: { region: 2, unidad: 'Batallón de Infantería N.º 11 y guardias civiles de Colonia', grado: 'F' } };
const REGION_UY = { 1: ['Región Militar N.º 1 (Sur)', 'Montevideo'], 2: ['Región Militar N.º 2 (Oeste)', 'San José'], 3: ['Región Militar N.º 3 (Norte)', 'Paso de los Toros'], 4: ['Región Militar N.º 4 (Este)', 'Batlle y Ordóñez'] };
/* uniformes que faltaban. El fusilero (uru) y el oficial (uru_of) siguen como estaban */
Object.assign(UNI, {
  uru_so: { bay: 1, c: ['s_TommyU2'], t: 0x86845c, k: .82, h: 'adrian', hc: 0x4a4b34, sk: SKU },          /* suboficial: el de la tropa con galones de brazo */
  uru_sv: { c: ['s_Soldier3'], t: 0x7d7a5c, k: .8 },                                                        /* servicios: cuartel, telefonistas, choferes, sanidad */
  uru_re: { c: ['s_Soldier3'], t: 0x776a4c, k: .6 },                               /* reservista: paño viejo de depósito y gorra, sin casco de acero */
  gua_c: { c: ['s_Soldier3'], t: 0x323c4c, k: .92 } });                                                    /* guardia civil del interior: azul oscuro */
/* galones de brazo: ángulos sobre la cara de afuera de la manga. n: cuántos */
function plGalon(e, n) { for (const s of ['L', 'R']) { const q = plManga(e, s, -.16), k = s === 'L' ? 1 : -1, X = q.x + k * (q.a + .003); plPon(e, 'a' + s, Array.from({ length: n * 2 }, (_, i) => [gB, 0xb89a4a, X, -.15 - (i >> 1) * .022, q.z + (i % 2 ? 1 : -1) * .019, (i % 2 ? 1 : -1) * .62, 0, 0, .006, .01, .046]), 40); } }
{ const f0 = plFuncion; plFuncion = function (e, D) { f0(e, D); if (e.uni === 'uru_so') plGalon(e, 3); else if (e.uni === 'uru_re') plBrazal(e, 'L', -.15, .08, 0x3a5a92); };
  const k0 = kitPara; kitPara = function (e) { return e.uni === 'uru_sv' || e.uni === 'gua_c' ? 'u_guardia' : k0(e); };
  /* caballería, servicios y guardias civiles llevan la carabina o el fusil corto: el mismo Mauser, ocho por ciento más chico */
  const s0 = soldado; soldado = function (uni, x, z, o) { const e = s0(uni, x, z, o); if (/^(uru_cab|uru_sv|gua_c)$/.test(uni) && e.arma === 'fusil' && e.arma3) e.arma3.scale.multiplyScalar(.92); return e; }; }
/* qué dice la ficha de la misión del menú: la unidad y la región, con su grado de certeza */
const fichaUY = (cap) => { const c = CAPS[cap], u = c && EJ_UY[c.id || 'p' + cap]; return u ? u.unidad + '. ' + REGION_UY[u.region][0] + ', comando en ' + REGION_UY[u.region][1] : ''; };
