/* ===========================================================================
   v50 · eis_hud_v50 · HUD y controles Android de EISENMARK (nivel 11, Campamento Tokovsky)
   API: window.EIS50.mod.hud
     placeBar(show, {kind})      barra táctil de colocación (TIPO / GIRAR / COLOCAR / CANCELAR); Q/E/R/X en PC
     doctrinePanel(cb)           panel de 3 tarjetas; al elegir llama EIS50.doctrine(k) y luego cb(k)
     ficha(role|{de,es,rol,arma,doc}|null)   ficha flotante; se muestra sola al mirar figuras registradas
     track(obj3d|{x,z}, info)    registra una figura o blindado «mirable» (o usar g.userData.eis = {kind,role|id})
     aviso(txt, seg)             barra de aviso con cuenta regresiva (oleadas de la MG, etc.)
     set(kind, datos) / clear(kind)   indicadores de estación: graben, mg, moerser, verband, reiter, draken
     orders.open()/close()/pick(o)    paleta de órdenes con nombre alemán (Halten!, Stellung beziehen, Sturmangriff, Sammeln)
     vet.add(n) / vet.rank()     veteranía de la escuadra (Rekrut → Soldat 8 → Veteran 20), guardada en localStorage
   Solo DOM, ≤ 12 nodos permanentes, sin canvas. Sin nivel 11 no hace nada, salvo las tarjetas de doctrina del menú Opciones.
   Los botones llaman a la versión ACTUAL de cada función global (sqOrder11, EIS50.doctrine, herr.place.*) en el momento del toque.
   =========================================================================== */
(function () {
'use strict';
if (typeof T === 'undefined' || !window.EIS50) return;
const E = window.EIS50;
if (E.mod && E.mod.hud) return;
E.mod = E.mod || {};
const HY = Math.hypot, $ = id => document.getElementById(id);
const lv11 = () => typeof level !== 'undefined' && (level === 11 || !!(window.LAB50 && window.LAB50.on));
const play = () => typeof playing !== 'undefined' && !!playing;
const cine = () => typeof L9 !== 'undefined' && !!L9.cine;
const h37 = () => (typeof H37 !== 'undefined' ? H37 : null);
const touch = () => { const h = h37(); return h ? !!h.touch : (('ontouchstart' in window) || (navigator.maxTouchPoints | 0) > 0); };
const fix1 = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
const fix2 = v => String(+(+v).toFixed(2)).replace('.', ',');
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* unidad de escala: la misma que usa el HUD táctil (vmin/100 con tope y factor del usuario); sin v37, vmin/100 */
const U = () => { const h = h37(); if (h && h.u) return h.u; return Math.min(Math.min(innerWidth, innerHeight) / 100, 6.4); };

/* ---------------------------------------------------------------- datos del canon */
const DK = ['stahlwall', 'sturmfaust', 'eisenbewegung'];
const DTXT = {
  stahlwall:     { de: 'Stahlwall',     es: 'Defensa y fortificación', d: 'El muro de acero: resistir, cavar y cobrar caro cada metro.',        eq: 'Pala y fusil' },
  sturmfaust:    { de: 'Sturmfaust',    es: 'Asalto y concentración',  d: 'El puño de asalto: entrar primero y fuerte.',                       eq: 'MP 22 y granadas' },
  eisenbewegung: { de: 'Eisenbewegung', es: 'Maniobra y armas combinadas', d: 'El acero en movimiento: flanquear con motores y caballos.',   eq: 'Pistola y prismáticos' }
};
const eff = k => {   /* efectos FPS: los números salen de EIS50.DOC[k].perk (un solo lugar para balancear) */
  const p = (E.DOC && E.DOC[k] && E.DOC[k].perk) || {}, o = [];
  if (k === 'stahlwall') {
    o.push('+' + (p.sacos != null ? p.sacos : 2) + ' segmentos de sacos gratis (Pioniere)');
    o.push('Coberturas ×' + fix2(p.cobertura || 1.25) + ' de aguante');
    o.push('La escuadra prioriza CUBRIR');
  } else if (k === 'sturmfaust') {
    o.push('+' + (p.granadas != null ? p.granadas : 2) + ' granadas');
    o.push(p.smgTemprano === 0 ? 'Subfusil MP 22 más tarde' : 'Subfusil MP 22 desde el principio');
    o.push('La escuadra prioriza ASALTAR · Sturmangriff enfría más rápido');
  } else {
    o.push('+' + Math.round(((p.sprint || 1.15) - 1) * 100) + ' % de aguante al correr');
    o.push('La escuadra prioriza el flanqueo');
    o.push(p.blindados === 0 ? 'Blindados E-1/E-2 bloqueados' : 'Blindados E-1/E-2 para conducir');
  }
  o.push('Equipo: ' + DTXT[k].eq);
  return o;
};
const DOCN = { stahlwall: 'Stahlwall', sturmfaust: 'Sturmfaust', eisenbewegung: 'Eisenbewegung', todas: 'Todas las doctrinas' };
/* tropas (canon §4) · de, es, rol, arma, doctrina afín */
const RO = {
  linie:        ['Linieninfanterie', 'Infantería de línea', 'Fusilero: sostiene la línea', 'Fusil Ew-R9, bayoneta S 98/05, pala', 'stahlwall'],
  grenadier:    ['Grenadiergruppe', 'Granaderos', 'Abre brechas con granadas', 'Granadas de palo, MP', 'sturmfaust'],
  jaeger:       ['Jägergruppe', 'Cazadores', 'Observa y tira a larga distancia', 'Ew-R9 con visor, capa de camuflaje', 'eisenbewegung'],
  sturm:        ['Sturmtrupp', 'Tropa de asalto', 'Entra primero en el combate cerrado', 'MP 22 de tambor', 'sturmfaust'],
  pionier:      ['Pioniergruppe', 'Zapadores', 'Fortifica y abre paso', 'Cortaalambres, cargas, pala', 'stahlwall'],
  sani_feld:    ['Feldsanitäter', 'Sanitario de campaña', 'Atiende y evacúa heridos', 'Bolsa de vendajes', 'todas'],
  nachricht:    ['Nachrichtenpatrouille', 'Patrulla de transmisiones', 'Enlace por radio', 'Radio a la espalda', 'eisenbewegung'],
  offizier:     ['Offiziersgruppe', 'Oficiales', 'Manda la sección', 'Pistola C10, portamapas', 'todas'],
  mg_schuetze:  ['MG-Schütze', 'Tirador de ametralladora', 'Sirve la MG 08', 'MG 08 en afuste con escudo', 'stahlwall'],
  mg_assistent: ['MG-Assistent', 'Asistente de cinta', 'Engancha la cinta nueva', 'Cinta y pistola', 'stahlwall'],
  mg_munition:  ['MG-Munition', 'Municionador', 'Lleva cajas de cinta', 'Cajas de munición', 'stahlwall'],
  moerser:      ['Mörsergruppe', 'Grupo de mortero', 'Fuego indirecto sobre el blanco que ve el observador', 'Mortero y prismáticos', 'stahlwall'],
  geschuetz:    ['Feldgeschütz', 'Cañón de campaña', 'Apoyo de artillería', 'Cañón Krupp', 'stahlwall'],
  panzerabwehr: ['Panzerabwehr', 'Antitanque', 'Detiene blindados', 'Panzerfaust', 'eisenbewegung'],
  scharfschuetze: ['Scharfschütze', 'Francotirador', 'Elimina blancos de valor', 'Ew-R9 con visor', 'eisenbewegung'],
  sanitaet:     ['Sanität', 'Sanidad', 'Camilla y evacuación', 'Camilla, brazalete', 'todas'],
  funker:       ['Funker', 'Radiotelegrafista', 'Pide fuego y coordina', 'Radio de campaña', 'todas'],
  bauleitung:   ['Bauleitung', 'Dirección de obra', 'Planea la fortificación', 'Planos, pala, cuerda', 'stahlwall'],
  reiter:       ['Reitergruppe', 'Jinetes', 'Caballería de línea', 'Carabina y sable', 'eisenbewegung'],
  dragoner:     ['Dragoner', 'Dragones', 'Combate montado o a pie', 'Fusil', 'eisenbewegung'],
  kav_aufklaerer: ['Kavallerie-Aufklärer', 'Exploradores de caballería', 'Reconocimiento ligero', 'Carabina, prismáticos', 'eisenbewegung'],
  schwere_reiter: ['Schwere Reiter', 'Caballería pesada (catafractos)', 'Carga de choque', 'Lanza eléctrica', 'sturmfaust'],
  flieger:      ['Flieger', 'Aviador', 'Fuerza Aérea (cepelines y Falke)', 'Pistola Lugy 7,65 mm', 'eisenbewegung'],
  drachenjaeger: ['Drachenjäger', 'Cazador de dracos', 'Derriba dracos con fuego antiaéreo', 'Ametralladora de campaña elevable', 'eisenbewegung'],
  panzerfahrer: ['Panzerfahrer', 'Tripulante de blindado', 'Conduce y sirve el carro', 'Pistola Lugy, mono carbón', 'eisenbewegung']
};
const VE = {   /* blindados (canon §5) */
  E1: ['Panzerwagen E-1', 'Blindado ligero de ruedas', 'Reconocimiento rápido, poco blindaje', 'MG de torreta', 'eisenbewegung'],
  E2: ['Kampfwagen E-2', 'Tanqueta de orugas', 'Acompaña a la infantería y rompe nidos', 'Cañón de apoyo y MG', 'eisenbewegung'],
  E3: ['Stahlpanzer E-3', 'Carro medio', 'Sostiene el frente', 'Cañón largo, coraza pesada', 'stahlwall'],
  E4: ['Belagerungspanzer E-4', 'Carro de asedio', 'Lento y enorme: revienta líneas fortificadas', 'Mortero de asedio', 'sturmfaust']
};
const ORDS = [
  { o: 'mantener', de: 'Halten!',           es: 'MANTENER', sh: 'HALTEN!',  ic: 'M7 5h10v14H7z' },
  { o: 'cubrir',   de: 'Stellung beziehen', es: 'CUBRIR',   sh: 'STELLUNG', ic: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z' },
  { o: 'asaltar',  de: 'Sturmangriff',      es: 'ASALTAR',  sh: 'STURM',    ic: 'M12 3l7 9h-4v9H9v-9H5z' },
  { o: 'seguir',   de: 'Sammeln',           es: 'SEGUIR',   sh: 'SAMMELN',  ic: 'M5 12h11M12 6l6 6-6 6' }
];
const ordOf = o => ORDS.find(x => x.o === o);
const VRANK = [['Rekrut', 0], ['Soldat', 8], ['Veteran', 20]];
const KINDS = [['graben', 'SEGMENTO'], ['sacos', 'SACOS'], ['nest', 'NIDO MG']];

/* ---------------------------------------------------------------- insignia y emblemas (geométricos, sin aves) */
const HEX = '<polygon points="24,2 43,13 43,35 24,46 5,35 5,13" fill="#1c1e22" stroke="#8a96a3" stroke-width="2"/>';
const GLY = {
  stahlwall: '<g fill="#7a1a24" stroke="#c9a23a" stroke-width="1"><rect x="12" y="13" width="11" height="7"/><rect x="25" y="13" width="11" height="7"/><rect x="12" y="21" width="5" height="7"/><rect x="19" y="21" width="12" height="7"/><rect x="33" y="21" width="3" height="7"/><rect x="12" y="29" width="11" height="7"/><rect x="25" y="29" width="11" height="7"/></g>',
  sturmfaust: '<path d="M24 8 L35 24 L29 24 L29 38 L19 38 L19 24 L13 24 Z" fill="#7a1a24" stroke="#c9a23a" stroke-width="1.4" stroke-linejoin="miter"/><path d="M24 14 L29 21 L19 21 Z" fill="#c9a23a"/>',
  eisenbewegung: '<path d="M10 14 L22 24 L10 34 L16 34 L28 24 L16 14Z" fill="#7a1a24" stroke="#c9a23a" stroke-width="1.2"/><path d="M21 14 L33 24 L21 34 L27 34 L39 24 L27 14Z" fill="#7a1a24" stroke="#c9a23a" stroke-width="1.2"/>',
  dragon: '<g fill="#c9a23a" stroke="#1c1e22" stroke-width=".8"><polygon points="12,29 25,18 32,26"/><polygon points="25,18 27,10 30,19"/><polygon points="30,19 33,12 35,21"/><polygon points="35,22 39,16 38,26"/><polygon points="32,26 41,35 29,35"/><polygon points="29,35 36,41 22,38"/></g><circle cx="19" cy="25" r="1.3" fill="#7a1a24"/>'
};
const emb = (k, cls) => '<svg class="' + (cls || 'eh-em') + '" viewBox="0 0 48 48" aria-hidden="true">' + HEX + (GLY[k] || GLY.dragon) + '</svg>';

/* ---------------------------------------------------------------- estilos */
document.head.insertAdjacentHTML('beforeend', '<style id="eishud">' +
':root{--eu:4px}' +
'.eh{position:fixed;left:0;top:0;z-index:7;pointer-events:none;box-sizing:border-box;font-family:Georgia,"Times New Roman",serif;color:#f3e6c4;will-change:transform;display:none}' +
'.eh.on{display:block}.eh *{box-sizing:border-box}' +
/* barra de botones (colocación y órdenes) */
'#eh-b{display:none;grid-gap:max(6px,calc(var(--eu)*.9))}#eh-b.on{display:grid}' +
'#eh-b button{pointer-events:auto;touch-action:none;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;margin:0;padding:0 4px;border-radius:calc(var(--eu)*1.6);border:calc(var(--eu)*.4) solid #8a6a35;background:radial-gradient(circle at 50% 30%,rgba(66,50,30,.9),rgba(20,14,8,.9));color:#f3e6c4;font:bold max(10px,calc(var(--eu)*2.3)) Georgia,serif;letter-spacing:.06em;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;line-height:1.05;min-width:48px;min-height:48px;opacity:.94;text-transform:uppercase}' +
'#eh-b button svg{width:calc(var(--eu)*3.8);height:calc(var(--eu)*3.8);min-width:16px;min-height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}' +
'#eh-b button span,#eh-b button small{pointer-events:none;white-space:nowrap}#eh-b button small{font-size:max(9px,calc(var(--eu)*1.9));letter-spacing:.04em;font-weight:normal;color:#cbb37a}' +
'#eh-b button.ok{border-color:#c9a23a;background:radial-gradient(circle at 50% 30%,rgba(120,26,36,.95),rgba(44,10,14,.95));color:#ffe9a8}' +
'#eh-b button.no{border-color:#6f7d8c;background:radial-gradient(circle at 50% 30%,rgba(70,78,88,.9),rgba(22,26,30,.92))}' +
'#eh-b button.cur{border-color:#ffd27a;box-shadow:0 0 0 calc(var(--eu)*.5) rgba(255,210,122,.4)}' +
'#eh-b button.dn{border-color:#ffd27a;background:radial-gradient(circle at 50% 40%,rgba(150,120,60,.85),rgba(40,32,16,.92));transform:scale(.95)}' +
/* tarjeta flotante / indicadores / avisos */
'.eh-card{max-width:calc(var(--eu)*46);min-width:calc(var(--eu)*30);padding:calc(var(--eu)*1.3) calc(var(--eu)*1.8);border:1px solid #8a6a35;border-left:calc(var(--eu)*.9) solid #7a1a24;border-radius:calc(var(--eu)*.8);background:rgba(16,11,7,.84);font-size:max(11px,calc(var(--eu)*2.5));line-height:1.25}' +
'#eh-fi{display:none}#eh-fi.on{display:block}#eh-fi b{display:block;font-size:max(13px,calc(var(--eu)*3.2));letter-spacing:.06em;color:#e8c878}#eh-fi i{display:block;font-style:normal;color:#cbb37a}#eh-fi em{display:block;font-style:normal;color:#9fb0c0;margin-top:2px}#eh-fi s{text-decoration:none;color:#d38a92}' +
'#eh-in{display:none;padding:calc(var(--eu)*.9) calc(var(--eu)*1.6);border:1px solid #6a5028;border-radius:calc(var(--eu)*.8);background:rgba(16,11,7,.78);font-size:max(10px,calc(var(--eu)*2.3));letter-spacing:.06em;white-space:nowrap;line-height:1.5}#eh-in.on{display:block}' +
'#eh-in div{display:flex;align-items:center;gap:calc(var(--eu)*1)}#eh-in u{text-decoration:none;color:#c9a23a;font-weight:bold}#eh-in .w{color:#ff8a6a;font-weight:bold}#eh-in .g{color:#9fd49a}' +
'.eh-bar{display:inline-block;width:calc(var(--eu)*10);height:calc(var(--eu)*1.5);min-height:5px;border:1px solid #8a6a35;background:#120d08;vertical-align:middle}.eh-bar i{display:block;height:100%;background:#c9a23a}.eh-bar.h i{background:#c0532a}' +
'.eh-sg{display:inline-block;width:calc(var(--eu)*2.1);height:calc(var(--eu)*2.1);min-width:8px;min-height:8px;margin-right:2px;border:1px solid #8a96a3;background:#120d08;vertical-align:middle}.eh-sg.on{background:#7a1a24;border-color:#c9a23a}' +
'#eh-av{display:none;padding:calc(var(--eu)*1) calc(var(--eu)*2.4);border:1px solid #c9a23a;border-radius:calc(var(--eu)*.8);background:linear-gradient(rgba(122,26,36,.92),rgba(60,12,18,.92));font-size:max(12px,calc(var(--eu)*3.1));letter-spacing:.08em;text-align:center;white-space:nowrap;color:#ffe9a8;max-width:94vw;overflow:hidden;text-overflow:ellipsis}#eh-av.on{display:block}#eh-av.t{background:rgba(16,11,7,.84);border-color:#8a6a35;font-size:max(11px,calc(var(--eu)*2.6))}#eh-av i{display:block;height:3px;margin-top:3px;background:#c9a23a;transform-origin:left}' +
'#eh-vg{position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 50%,transparent 45%,rgba(90,10,16,.55) 100%)}' +
/* paneles grandes */
'.eh-ov{position:fixed;inset:0;z-index:30;background:rgba(10,7,4,.92);font-family:Georgia,"Times New Roman",serif;color:#e8dcc0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:max(6px,calc(var(--eu)*1.6));padding:max(8px,calc(var(--eu)*2)) max(10px,calc(var(--eu)*3));overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;overscroll-behavior:contain}' +
'.eh-ov h2{margin:0;font-weight:normal;letter-spacing:.2em;font-size:max(15px,calc(var(--eu)*4.2));color:#e8c878;text-shadow:0 2px 0 #000;display:flex;align-items:center;gap:10px}.eh-ov h2 svg{width:calc(var(--eu)*6);height:calc(var(--eu)*6);min-width:26px;min-height:26px}.eh-ov p.s{margin:0;font-size:max(11px,calc(var(--eu)*2.5));color:#a89878;letter-spacing:.08em;text-align:center}' +
'.eh-cs{display:flex;gap:max(8px,calc(var(--eu)*1.6));width:100%;max-width:1100px;align-items:stretch}' +
'.eh-c{flex:1 1 0;min-width:0;border:1px solid #6a5028;border-top:calc(var(--eu)*.8) solid #7a1a24;border-radius:6px;background:linear-gradient(#2a1d12,#171009);padding:max(8px,calc(var(--eu)*1.6));cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;text-align:left;color:inherit;font:inherit;display:flex;flex-direction:column;gap:4px}' +
'.eh-c.sel{border-color:#ffd27a;box-shadow:0 0 0 2px rgba(255,210,122,.45),0 0 18px rgba(200,140,40,.3)}' +
'.eh-c .eh-e{align-self:center}.eh-em{width:calc(var(--eu)*10);height:calc(var(--eu)*10);min-width:44px;min-height:44px;max-width:76px;max-height:76px}' +
'.eh-c b{display:block;font-size:max(14px,calc(var(--eu)*3.8));letter-spacing:.08em;color:#e8c878;font-weight:normal}.eh-c i{display:block;font-style:normal;font-size:max(11px,calc(var(--eu)*2.4));color:#a8b4c0;letter-spacing:.04em}.eh-c p{margin:2px 0;font-size:max(11px,calc(var(--eu)*2.5));line-height:1.3;color:#e8dcc0}' +
'.eh-c ul{margin:2px 0 0;padding:0 0 0 1.1em;font-size:max(11px,calc(var(--eu)*2.4));line-height:1.3;color:#cbb37a}.eh-c li{margin:1px 0}' +
'.eh-bt{display:flex;gap:10px}.eh-bt button{min-width:max(120px,calc(var(--eu)*26));min-height:48px;padding:6px 14px;border:1px solid #a77b35;border-radius:5px;background:#302417;color:#f3e6c4;font:bold max(13px,calc(var(--eu)*3)) Georgia,serif;letter-spacing:.1em;touch-action:manipulation}.eh-bt button.ok{background:#7a1a24;border-color:#c9a23a;color:#ffe9a8}.eh-bt button[disabled]{opacity:.4}' +
'@media (orientation:portrait){.eh-cs{flex-direction:column}.eh-c{flex-direction:row;align-items:center;gap:12px}.eh-c .eh-e{align-self:center;flex:none}.eh-c .eh-x{flex:1;min-width:0}}' +
'@media (max-height:440px){.eh-ov{gap:5px;padding:6px 10px;justify-content:flex-start}.eh-c{gap:2px;padding:6px 8px}.eh-em{min-width:34px;min-height:34px}.eh-c p{display:none}}' +
/* tarjetas en Opciones del menú */
'#eh-md{margin:10px 0 4px;font-family:Georgia,serif}#eh-md .eh-t{font-size:12px;letter-spacing:.14em;color:#a89878;margin:0 0 6px;display:flex;align-items:center;gap:8px}#eh-md .eh-t svg{width:22px;height:22px}' +
'#eh-md .eh-cs{max-width:none;flex-wrap:wrap}#eh-md .eh-c{flex:1 1 100%;flex-direction:row;gap:10px;align-items:flex-start}#eh-md .eh-c .eh-e{align-self:flex-start}#eh-md .eh-em{width:44px;height:44px;min-width:44px;min-height:44px}#eh-md .eh-c b{font-size:16px}#eh-md .eh-c i{font-size:12px}#eh-md .eh-c p{display:block;font-size:12px}#eh-md .eh-c ul{font-size:12px}' +
'</style>');

/* ---------------------------------------------------------------- nodos permanentes (≤ 12) */
const N = {};
function mk() {
  if (N.b) return;
  const add = (id, cls, html) => { const d = document.createElement('div'); d.id = id; d.className = cls; if (html) d.innerHTML = html; document.body.appendChild(d); return d; };
  N.b = add('eh-b', 'eh', '<button type="button" data-i="0"></button><button type="button" data-i="1"></button><button type="button" data-i="2"></button><button type="button" data-i="3"></button>');
  N.fi = add('eh-fi', 'eh eh-card'); N.in = add('eh-in', 'eh'); N.av = add('eh-av', 'eh'); N.vg = add('eh-vg', '');
  N.bt = [...N.b.children];
}

/* ---------------------------------------------------------------- motor de ubicación (sin solapes con el HUD existente) */
const R = { sig: '', lay: {} };   /* R.lay[id] = {x,y,w,h,s} */
const ov = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const HUDIDS = ['obj', 'cp27', 'arrow', 'mm27', 'dist27', 'gar', 'score', 'combo', 'style', 'feed', 'ai20', 'hl37', 'sn37', 'am37', 'sub', 'pr', 't13', 'bb', 'plant', 'hpw'];
function obstacles(skip) {
  const W = innerWidth, H = innerHeight, u = U(), o = [], h = h37(), ed = $('ed37');
  /* mira: nunca se tapa */
  o.push({ x: W / 2 - 8 * u, y: H / 2 - 8 * u, w: 16 * u, h: 16 * u, wt: 20 });
  if (h && h.touch && h.L) {
    const L = h.L;
    for (const k in L) {
      const q = L[k]; if (!q) continue;
      if (k === 'joy') { const r = (h.R || 14 * u) * 1.2; o.push({ x: q.x - r, y: q.y - r - 5 * u, w: 2 * r, h: 2 * r + 5 * u, wt: 1 }); continue; }
      const el = $(k); if (!el || el.classList.contains('x37')) continue;
      o.push({ x: q.x - q.s / 2, y: q.y - q.s / 2, w: q.s, h: q.s, wt: 1 });
    }
    /* zona de arranque del joystick flotante (peso blando) */
    o.push(+((typeof S37 !== 'undefined' && S37.lefty) || 0) ? { x: W * .58, y: H * .3, w: W * .42, h: H * .7, wt: .1 } : { x: 0, y: H * .3, w: W * .42, h: H * .7, wt: .1 });
  }
  for (const id of HUDIDS) {
    const el = $(id); if (!el) continue;
    if (!el.getClientRects().length) continue;
    if ((id === 'obj' || id === 'pr' || id === 'sub' || id === 'gar' || id === 'feed') && !(el.textContent || '').trim()) continue;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    if (parseFloat(getComputedStyle(el).opacity) < .05) continue;
    o.push({ x: r.left, y: r.top, w: r.width, h: r.height, wt: 1 });
  }
  for (const id in R.lay) { if (id === skip || !R.lay[id].s) continue; const q = R.lay[id]; o.push({ x: q.x, y: q.y, w: q.w, h: q.h, wt: 1 }); }
  return o;
}
/* devuelve {x,y,i} del mejor candidato; cands = [[x,y],…] ya recortados; luego, rejilla */
function fit(w, h, cands, obs, cur) {
  const W = innerWidth, H = innerHeight, u = U(), hh = h37() || {};
  const sl = (hh.sl || 0) + u, sr = (hh.sr || 0) + u, st = (hh.st || 0) + u * .5, sb = (hh.sb || 0) + u * .5;
  const cl = (x, y) => [Math.max(sl, Math.min(W - sr - w, x)), Math.max(st, Math.min(H - sb - h, y))];
  const score = (x, y) => { let hard = 0, soft = 0; const r = { x, y, w, h }; for (const b of obs) { const a = ov(r, b); if (!a) continue; if (b.wt >= 1) hard += a * b.wt; else soft += a * b.wt; } return [hard > 4 ? hard : 0, soft]; };
  let best = null;
  const tryp = (x, y, i, pen) => { const c = cl(x, y), s = score(c[0], c[1]), k = s[0] * 1e3 + s[1] * .01 + i + (pen || 0); if (!best || k < best.k) best = { x: c[0], y: c[1], k, hard: s[0], i }; return s; };
  if (cur) { const s = score(cur.x, cur.y); if (s[0] === 0 && s[1] < 200) return { x: cur.x, y: cur.y, hard: 0, i: -1 }; }
  cands.forEach((p, i) => tryp(p[0], p[1], i));
  if (best.hard > 0) {
    const a = cands[0], step = Math.max(8, u * 1.5);
    for (let y = st; y <= H - sb - h; y += step) for (let x = sl; x <= W - sr - w; x += step) tryp(x, y, 50, HY(x - a[0], y - a[1]) * .05);
  }
  return best;
}
/* candidatos por tipo: A derecha del centro, B izquierda del centro, C franja inferior central, D arriba al centro, E columna derecha */
function candsFor(kind, w, h) {
  const W = innerWidth, H = innerHeight, u = U(), hh = h37() || {}, lf = typeof S37 !== 'undefined' && +S37.lefty ? 1 : 0, st = (hh.st || 0), sb = (hh.sb || 0), sl = hh.sl || 0, sr = hh.sr || 0;
  const A = [W / 2 + 10 * u, H * .46 - h / 2], B = [W / 2 - 10 * u - w, H * .46 - h / 2], C = [W / 2 - w / 2, H - sb - 15 * u - h], D = [W / 2 - w / 2, st + 16.5 * u], E_ = [W - sr - 2 * u - w, H * .28];
  const Au = [A[0], H * .26], Bu = [B[0], H * .26];
  if (kind === 'bar') return lf ? [B, A, E_, C] : [A, B, E_, C];
  if (kind === 'ficha') return lf ? [Bu, Au, E_] : [Au, Bu, E_];
  if (kind === 'ind') return [D, [sl + 2 * u, st + 38 * u], [W - sr - 2 * u - w, st + 24 * u]];
  if (kind === 'av') return [[W / 2 - w / 2, st + 16.5 * u], [W / 2 - w / 2, st + 24 * u]];
  return [A];
}
function place(id, el, kind, w, h, extra) {
  const obs = obstacles(id), cur = R.lay[id] && R.lay[id].s ? R.lay[id] : null;
  const p = fit(w, h, candsFor(kind, w, h), obs, cur);
  const q = R.lay[id] = { x: p.x, y: p.y, w, h, s: 1, hard: p.hard, i: p.i };
  if (extra) Object.assign(q, extra);
  el.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0)';
  return q;
}
const unplace = id => { if (R.lay[id]) R.lay[id].s = 0; };

/* ---------------------------------------------------------------- barra de botones: colocación y órdenes */
const B = { mode: null, kind: 0, until: 0, pid: new Map(), shape: '' };
const ICO = { kind: '<path d="M3 17h18M3 12h18M5 7h14"/>', rot: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>', ok: '<path d="M5 12l5 5 9-10"/>', no: '<path d="M6 6l12 12M18 6L6 18"/>' };
const herr = () => E.mod.herr && E.mod.herr.place;
function placeAct(a) {
  const pl = herr(), K = KINDS[B.kind][0];
  try {
    if (a === 'ok') { if (pl && pl.confirm) pl.confirm(); else E.emit('hud:place', { act: 'confirm', kind: K }); }
    else if (a === 'no') { if (pl && pl.cancel) pl.cancel(); else E.emit('hud:place', { act: 'cancel' }); placeBar(false); }
    else if (a === 'rot') { const s = Math.PI / 2; if (pl && pl.rotate) pl.rotate(s); else if (pl && pl.rot) pl.rot(s); else E.emit('hud:place', { act: 'rotate', step: s }); }
    else if (a === 'kind') { B.kind = (B.kind + 1) % KINDS.length; const k = KINDS[B.kind][0]; if (pl && pl.setKind) pl.setKind(k); else if (pl && pl.start) pl.start(k); else E.emit('hud:place', { act: 'kind', kind: k }); B.sig = ''; }
  } catch (e) { E.err.n++; E.err.last = 'hud.place: ' + e.message; }
}
function ordAct(i) {
  const o = ORDS[i]; if (!o) return;
  try { if (typeof sqOrder11 === 'function') sqOrder11(o.o); else if (typeof L11 !== 'undefined') L11.ord = o.o; } catch (e) { E.err.n++; E.err.last = 'hud.ord: ' + e.message; }
  B.until = performance.now() + 5000; B.sig = '';
}
const BTN = {   /* orden visual: fila 1 = TIPO, GIRAR; fila 2 = COLOCAR, CANCELAR */
  place: [['kind', 'TIPO', ''], ['rot', 'GIRAR', ''], ['ok', 'COLOCAR', 'ok'], ['no', 'CANCELAR', 'no']]
};
function paintBar() {
  const sig = B.mode + ':' + B.kind + ':' + (lv11() && typeof L11 !== 'undefined' ? L11.ord : '');
  if (sig === B.sig) return; B.sig = sig;
  if (B.mode === 'place') {
    BTN.place.forEach((b, i) => { const el = N.bt[i]; el.className = b[2]; el.dataset.a = b[0]; el.innerHTML = '<svg viewBox="0 0 24 24">' + ICO[b[0]] + '</svg><span>' + (b[0] === 'kind' ? KINDS[B.kind][1] : b[1]) + '</span>'; });
  } else if (B.mode === 'ord') {
    ORDS.forEach((o, i) => { const el = N.bt[i], c = typeof L11 !== 'undefined' && L11.ord === o.o; el.className = c ? 'cur ok' : ''; el.dataset.a = 'o' + i; el.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + o.ic + '"/></svg><span>' + o.de + '</span><small>' + o.es + '</small>'; });
  }
}
function layBar() {
  if (!B.mode) { N.b.classList.remove('on'); unplace('b'); return; }
  const u = U(), W = innerWidth, H = innerHeight, ord = B.mode === 'ord';
  const s = Math.round(Math.max(48, Math.min(76, 10.5 * u))), g = Math.max(6, Math.round(.9 * u)), bw = ord ? Math.round(Math.max(s * 1.9, 24 * u)) : Math.round(Math.max(s * 1.45, 15 * u)), bh = ord ? Math.max(48, Math.round(9.5 * u)) : s;
  const shapes = [[2, 2], [4, 1], [1, 4]], obs = obstacles('b'), cur = R.lay.b && R.lay.b.s ? R.lay.b : null;
  let best = null;
  for (const sh of shapes) {
    const w = sh[0] * bw + (sh[0] - 1) * g, h = sh[1] * bh + (sh[1] - 1) * g;
    if (w > W - 8 || h > H - 8) continue;
    const p = fit(w, h, candsFor('bar', w, h), obs, cur && cur.sh === sh.join('x') ? cur : null);
    if (!best || p.hard < best.p.hard - 4) best = { p, sh, w, h };
  }
  if (!best) { const w = bw * 4 + g * 3, h = bh; best = { p: fit(w, h, candsFor('bar', w, h), obs, null), sh: [4, 1], w, h }; }
  const k = best.sh.join('x');
  N.b.style.gridTemplateColumns = 'repeat(' + best.sh[0] + ',' + bw + 'px)'; N.b.style.gridAutoRows = bh + 'px';
  N.b.style.width = best.w + 'px'; N.b.style.height = best.h + 'px';
  R.lay.b = { x: best.p.x, y: best.p.y, w: best.w, h: best.h, s: 1, hard: best.p.hard, sh: k };
  N.b.style.transform = 'translate3d(' + best.p.x.toFixed(1) + 'px,' + best.p.y.toFixed(1) + 'px,0)'; N.b.classList.add('on');
}
function placeBar(show, o) {
  mk();
  if (o && o.kind) { const i = KINDS.findIndex(k => k[0] === o.kind); if (i >= 0) B.kind = i; }
  if (show) { B.mode = 'place'; B.sig = ''; if (!touch()) hint('Q colocar · E girar · R cancelar · X tipo (' + KINDS[B.kind][1] + ')'); }
  else if (B.mode === 'place') { B.mode = null; B.sig = ''; releaseAll(); hint(null); }
  dirty(); return !!B.mode;
}
function openOrders() { if (!touch() || !lv11() || typeof L11 === 'undefined' || !L11.sq || !L11.sq.length || B.mode === 'place') return; mk(); B.mode = 'ord'; B.until = performance.now() + 5000; B.sig = ''; dirty(); }
function closeOrders() { if (B.mode === 'ord') { B.mode = null; B.sig = ''; releaseAll(); dirty(); } }
/* multitáctil robusto: cada botón sigue SU puntero; la acción corre al soltar dentro del botón; todo se suelta en cancel/blur/oculto */
function releaseAll() { for (const [id, b] of B.pid) { b.classList.remove('dn'); } B.pid.clear(); if (N.bt) for (const b of N.bt) b.classList.remove('dn'); }
function bindBar() {
  mk();
  for (const b of N.bt) {
    b.addEventListener('pointerdown', e => { if (B.pid.has(e.pointerId)) return; e.preventDefault(); e.stopPropagation(); B.pid.set(e.pointerId, b); b._t = performance.now(); b.classList.add('dn'); try { b.setPointerCapture(e.pointerId); } catch (_) {} });
    const up = (e, ok) => {
      if (B.pid.get(e.pointerId) !== b) return; B.pid.delete(e.pointerId); b.classList.remove('dn'); try { b.releasePointerCapture(e.pointerId); } catch (_) {}
      if (!ok) return; const r = b.getBoundingClientRect(); if (e.clientX < r.left - 10 || e.clientX > r.right + 10 || e.clientY < r.top - 10 || e.clientY > r.bottom + 10) return;
      const a = b.dataset.a; if (!a) return; if (a[0] === 'o' && a.length === 2) ordAct(+a[1]); else placeAct(a);
    };
    b.addEventListener('pointerup', e => { e.preventDefault(); up(e, true); });
    b.addEventListener('pointercancel', e => up(e, false)); b.addEventListener('lostpointercapture', e => up(e, false));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  addEventListener('blur', releaseAll); addEventListener('pagehide', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
  addEventListener('touchcancel', e => { if (B.pid.size && !e.touches.length) releaseAll(); }, { passive: true });
  /* PC: Q = colocar, E = girar, R = cancelar, X = tipo (solo con la barra de colocación abierta) */
  addEventListener('keydown', e => {
    if (B.mode !== 'place' || !lv11() || e.repeat) return;
    const m = { KeyQ: 'ok', KeyE: 'rot', KeyR: 'no', KeyX: 'kind' }[e.code]; if (!m) return;
    e.preventDefault(); e.stopImmediatePropagation(); placeAct(m);
  }, true);
}

/* ---------------------------------------------------------------- avisos */
const A = { until: 0, dur: 0, txt: '', wave: false, sig: '' };
function aviso(txt, seg, o) {
  mk(); const now = performance.now(), toast = !!(o && o.toast);
  if (toast && A.wave && now < A.until) return;
  A.txt = String(txt || ''); A.dur = Math.max(.5, seg || 3) * 1000; A.until = now + A.dur; A.wave = !toast; A.cd = !toast && seg > 0; A.sig = ''; N.av.classList.toggle('t', toast); dirty();
}
function paintAv(now) {
  if (!A.txt || now >= A.until) { if (N.av.classList.contains('on')) { N.av.classList.remove('on'); unplace('av'); A.txt = ''; } return; }
  const left = (A.until - now) / 1000, sig = A.txt + '|' + (A.cd ? Math.ceil(left * 5) : 0);
  if (sig !== A.sig) { A.sig = sig; N.av.innerHTML = esc(A.txt) + (A.cd ? ' · ' + fix1(Math.ceil(left * 10) / 10) + ' s<i style="transform:scaleX(' + (left * 1000 / A.dur).toFixed(2) + ')"></i>' : ''); }
  if (!N.av.classList.contains('on')) { N.av.classList.add('on'); layAv(); }
}
function layAv() { const r = N.av.getBoundingClientRect(); place('av', N.av, 'av', r.width || 200, r.height || 30); }
function hint(t) { if (t) aviso(t, 3600, { toast: true }); else if (A.txt && !A.wave) A.until = 0; }

/* ---------------------------------------------------------------- veteranía de la escuadra */
const V = { k: 0 };
try { V.k = Math.max(0, +(JSON.parse(localStorage.getItem('eis50_vet') || '{}').k) || 0); } catch (e) {}
const vetRank = () => { let i = 0; for (let j = 0; j < VRANK.length; j++) if (V.k >= VRANK[j][1]) i = j; const nx = VRANK[i + 1]; return { i, name: VRANK[i][0], n: V.k, next: nx ? nx[1] : null, nextName: nx ? nx[0] : null, base: VRANK[i][1] }; };
function vetAdd(n) {
  const a = vetRank().i; V.k += n == null ? 1 : n; try { localStorage.setItem('eis50_vet', JSON.stringify({ k: V.k })); } catch (e) {}
  const b = vetRank(); if (b.i > a) { aviso('La escuadra asciende a ' + b.name.toUpperCase(), 3.5, { toast: true }); E.emit('vet', b); } return b;
}
if (typeof hurt === 'function') {   /* bajas del nivel 11 (enemigos que mueren) suben la veteranía */
  const _h = hurt;
  hurt = function (e) { const r = _h.apply(this, arguments); try { if (lv11() && e && e.hp <= 0 && !e._ehv) { e._ehv = 1; vetAdd(1); } } catch (_) {} return r; };
}

/* #gar (HUD de mando) en el nivel 11: nombre alemán, subtítulo y veteranía; reescribe el texto que ya arma v21 (sin escrituras extra) */
function garXf(v) {
  if (!lv11() || typeof v !== 'string') return v;
  const m = /ESCUADRA DE INSTRUCCI[ÓO]N <b>([^<]*)<\/b>\s*·\s*ORDEN:\s*<b>([^<]*)<\/b>/.exec(v); if (!m) return v;
  const o = ORDS.find(x => x.es === m[2].toUpperCase()); if (!o) return v; const r = vetRank();
  return '<b>' + m[1] + '</b> · <b>' + o.de.toUpperCase() + '</b> <small style="color:#cbb37a">' + o.es + '</small>';
}
(function () {
  const gar = $('gar'); if (!gar) return;
  const d = Object.getOwnPropertyDescriptor(gar, 'innerHTML') || Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'); if (!d) return;
  Object.defineProperty(gar, 'innerHTML', { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, garXf(v)); } });
})();
/* botón ORD: etiqueta con la orden vigente en alemán (solo nivel 11 con escuadra); el resto de los niveles queda como estaba */
const OR = { sig: '' };
function ordBtn() {
  const bo = $('bo'); if (!bo) return; const sp = bo.querySelector('span'); if (!sp) return;
  const on = lv11() && typeof L11 !== 'undefined' && L11.sq && L11.sq.length, o = on ? ordOf(L11.ord) : null, sig = o ? o.o : '';
  if (sig === OR.sig) return; OR.sig = sig;
  if (o) { sp.textContent = o.sh; bo.title = o.de + ' · ' + o.es; } else { sp.textContent = 'ORD'; bo.title = ''; }
  if (o && OR.prev !== undefined && OR.prev !== o.o) aviso(o.de + ' · ' + o.es, 2, { toast: true });
  OR.prev = o ? o.o : undefined;
}
(function () { const bo = $('bo'); if (bo) bo.addEventListener('touchstart', () => setTimeout(openOrders, 40), { passive: true }); })();

/* ---------------------------------------------------------------- panel de doctrina */
let DP = null;
function cardHTML(k, sel) {
  const t = DTXT[k], ef = eff(k);
  return '<button type="button" class="eh-c' + (sel ? ' sel' : '') + '" data-k="' + k + '"><span class="eh-e">' + emb(k) + '</span><span class="eh-x"><b>' + t.de + '</b><i>' + t.es + '</i><p>' + esc(t.d) + '</p><ul>' + ef.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></span></button>';
}
function curDoc() { if (E.docKey) return E.docKey; const s = $('doctrine'); return s ? ({ swiss: 'stahlwall', soviet: 'sturmfaust', milan: 'eisenbewegung' })[s.value] : null; }
function applyDoc(k) {
  const d = E.DOC && E.DOC[k]; if (!d) return false;
  if (lv11() && play()) return E.doctrine(k);                /* en el campamento: perks reales (granadas, MP 22…) */
  E.docKey = k; E.perk = Object.assign({}, d.perk);            /* en el menú: solo la elección, sin entregar armas */
  try { doctrine = d.key; } catch (e) {} const s = $('doctrine'); if (s) { s.value = d.key; s.dispatchEvent(new Event('change', { bubbles: true })); }
  return true;
}
function doctrinePanel(cb) {
  if (DP) closeDoc();
  const h = h37(), pl = document.pointerLockElement; try { if (pl) { if (typeof V16 !== 'undefined') V16.hadLock = false; document.exitPointerLock(); } } catch (e) {}
  try { if (typeof reset37 === 'function') reset37(); } catch (e) {}
  const root = document.createElement('div'); root.className = 'eh-ov'; root.id = 'eh-dp';
  let sel = curDoc();
  root.innerHTML = '<h2>' + emb('dragon', 'eh-em') + 'OFFIZIERSSCHULE</h2><p class="s">Elegí tu doctrina, recluta. Tocá una tarjeta y confirmá.</p><div class="eh-cs">' + DK.map(k => cardHTML(k, k === sel)).join('') + '</div><div class="eh-bt"><button type="button" class="ok" data-a="ok"' + (sel ? '' : ' disabled') + '>CONFIRMAR</button><button type="button" data-a="x">CERRAR</button></div>';
  document.body.appendChild(root); updScale();
  const okb = root.querySelector('[data-a=ok]');
  const choose = k => { sel = k; root.querySelectorAll('.eh-c').forEach(c => c.classList.toggle('sel', c.dataset.k === k)); okb.disabled = false; okb.textContent = 'CONFIRMAR · ' + DTXT[k].de.toUpperCase(); };
  if (sel) choose(sel);
  root.addEventListener('click', e => {
    const c = e.target.closest('.eh-c'), b = e.target.closest('button[data-a]');
    if (c) choose(c.dataset.k);
    else if (b && b.dataset.a === 'ok' && sel) { const k = sel; closeDoc(); applyDoc(k); try { if (typeof cb === 'function') cb(k); } catch (er) { E.err.n++; E.err.last = 'hud.doctrinePanel cb: ' + er.message; } }
    else if (b && b.dataset.a === 'x') closeDoc();
  });
  const key = e => { const i = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code]; if (i != null) { choose(DK[i]); e.stopImmediatePropagation(); e.preventDefault(); } else if (e.code === 'Enter' && sel) { e.stopImmediatePropagation(); e.preventDefault(); okb.click(); } else if (e.code === 'Escape') { e.stopImmediatePropagation(); closeDoc(); } };
  addEventListener('keydown', key, true);
  DP = { root, key }; E.mod.hud.modal = true; return { close: closeDoc };
}
function closeDoc() { if (!DP) return; removeEventListener('keydown', DP.key, true); DP.root.remove(); DP = null; E.mod.hud.modal = false; }

/* tarjetas en el menú de Opciones (#cpO): mismas tarjetas, sincronizadas con #doctrine */
function menuCards() {
  const s = $('doctrine'), O = $('cpO'); if (!s || !O || $('eh-md')) return;
  const lab = s.closest('label') || s, box = document.createElement('div'); box.id = 'eh-md';
  lab.insertAdjacentElement('afterend', box);
  const paint = () => {
    const l = $('lvsel'), v = l ? +l.value : 11, on = v >= 10 && v <= 16; box.style.display = on ? '' : 'none'; if (!on) return;
    const k = curDoc(), sig = k + '|' + JSON.stringify(E.DOC); if (box._sig === sig) return; box._sig = sig;
    box.innerHTML = '<div class="eh-t">' + emb('dragon', '') + 'DOCTRINA DE EISENMARK · tocá una tarjeta</div><div class="eh-cs">' + DK.map(x => cardHTML(x, x === k)).join('') + '</div>';
  };
  box.addEventListener('click', e => { const c = e.target.closest('.eh-c'); if (!c) return; applyDoc(c.dataset.k); box._sig = ''; paint(); });
  s.addEventListener('change', () => { box._sig = ''; paint(); });
  const l = $('lvsel'); if (l) l.addEventListener('change', () => { box._sig = ''; paint(); });
  E.sub('doctrine', () => { box._sig = ''; paint(); });
  paint(); setTimeout(paint, 300);
}

/* ---------------------------------------------------------------- ficha al mirar figuras y blindados */
const LK = { list: [], t: 0, scan: 0, cur: null, hold: 0, seen: new Set(), sig: '' };
function info(it) {
  if (it.info) return it.info;
  if (it.kind === 'veh' || VE[it.id]) { const v = VE[it.id]; if (v) return { de: v[0], es: v[1], rol: v[2], arma: v[3], doc: v[4], key: it.id }; }
  const tr = E.mod.tropas, r = it.role, f = RO[r]; let lb = null;
  try { if (tr && typeof tr.label === 'function') lb = tr.label(r); } catch (e) {}
  if (!f && !lb) return null;
  return { de: (lb && lb.de) || f[0], es: (lb && lb.es) || f[1], rol: f ? f[2] : '', arma: (lb && lb.arma) || (f && f[3]) || '', doc: f ? f[4] : 'todas', key: r };
}
function track(o, inf) {
  if (!o) return null; const it = { inf: inf || null };
  if (o.isObject3D) { it.g = o; it.id = inf && inf.id; it.role = inf && inf.role; } else { it.x = o.x; it.z = o.z; it.id = o.id; it.role = o.role; }
  if (inf) { it.info = inf.de ? { de: inf.de, es: inf.es, rol: inf.rol, arma: inf.arma, doc: inf.doc || 'todas', key: inf.id || inf.role || inf.de } : null; it.kind = inf.kind; if (!it.id) it.id = inf.id; if (!it.role) it.role = inf.role; }
  LK.list.push(it); return it;
}
function collect() {   /* registra solo lo nuevo: userData.eis o userData.role de las figuras de la galería y los blindados */
  const known = new Set(LK.list.map(i => i.g).filter(Boolean)), sc = typeof scene !== 'undefined' ? scene : null; if (!sc) return;
  const ad = (g, u) => { if (known.has(g)) return; known.add(g); const e = u.eis || {}, role = e.role || u.role, id = e.id || u.vid; if (e.kind === 'veh' || (id && VE[id])) LK.list.push({ g, id, kind: 'veh', yo: 1.6, r: 3 }); else if (role && RO[role]) LK.list.push({ g, role, kind: 'tropa', yo: 1.1, r: .9 }); };
  const walk = (g, d) => { if (!g || !g.userData) return; const u = g.userData; if (u.eis || (u.role && RO[u.role]) || (u.vid && VE[u.vid])) { ad(g, u); return; } if (d > 0) for (const c of g.children) walk(c, d - 1); };
  for (const c of sc.children) walk(c, 2);
  const tr = E.mod.tropas, bl = E.mod.blindados;   /* contenedores conocidos de los otros módulos (best effort) */
  const arr = x => Array.isArray(x) ? x : x && typeof x === 'object' ? Object.values(x) : [];
  if (tr && tr.gallery) for (const f of arr(tr.gallery.figs || tr.gallery.list || tr.gallery.items || tr.gallery.figures)) { const g = f && (f.isObject3D ? f : f.g), role = f && (f.role || (g && g.userData && g.userData.role)); if (g && g.isObject3D && role && RO[role] && !known.has(g)) { known.add(g); LK.list.push({ g, role, kind: 'tropa', yo: 1.1, r: .9 }); } }
  if (bl) for (const v of arr(bl.list || bl.units || bl.all || bl.vehs || bl.park)) { const g = v && (v.isObject3D ? v : v.g), id = v && (v.id || v.key || (g && g.userData && g.userData.vid)); if (g && g.isObject3D && id && VE[id] && !known.has(g)) { known.add(g); const f = v.ficha && typeof v.ficha === 'object' ? v.ficha : null; LK.list.push({ g, id, kind: 'veh', yo: 1.6, r: 3, info: f && f.de ? { de: f.de, es: f.es, rol: f.rol, arma: f.arma, doc: f.doc || VE[id][4], key: id } : null }); } }
}
function showFicha(inf, key) {
  mk(); if (!inf) { if (N.fi.classList.contains('on')) { N.fi.classList.remove('on'); unplace('fi'); } LK.cur = null; return; }
  const sig = key || inf.de; if (LK.sig !== sig) {
    LK.sig = sig; const d = inf.doc, dn = DOCN[d] || d;
    N.fi.innerHTML = '<b>' + esc(inf.de) + '</b><i>' + esc(inf.es) + (inf.rol ? ' · ' + esc(inf.rol) : '') + '</i>' + (inf.arma ? '<em>' + esc(inf.arma) + '</em>' : '') + (dn ? '<em><s>Doctrina:</s> ' + esc(dn) + '</em>' : '');
    if (!LK.seen.has(sig)) { LK.seen.add(sig); E.emit('ficha', inf, sig); }
    N.fi.classList.add('on'); const r = N.fi.getBoundingClientRect(); place('fi', N.fi, 'ficha', r.width, r.height);
  } else if (!N.fi.classList.contains('on')) N.fi.classList.add('on');
}
function ficha(x) {
  if (x == null) { LK.hold = 0; showFicha(null); return; }
  let inf = null; if (typeof x === 'string') inf = info({ role: x, kind: VE[x] ? 'veh' : 'tropa', id: x }); else inf = x;
  if (inf) { LK.hold = performance.now() + 4000; showFicha(inf, inf.key || inf.de); }
}
function look(now) {
  if (!lv11() || typeof cam === 'undefined' || !cam) return;
  if (now - LK.scan > 2500) { LK.scan = now; const a = E.pt && E.pt('ehrenhof'), b = E.pt && E.pt('panzerpark'), p = P.g.position; if ((a && HY(p.x - a[0], p.z - a[1]) < 70) || (b && HY(p.x - b[0], p.z - b[1]) < 70)) collect(); }
  if (!LK.list.length) { if (LK.hold < now && LK.cur) { LK.cur = null; showFicha(null); } return; }
  const cp = cam.position; cam.getWorldDirection(LKV);
  let best = null, ba = 9;
  for (const it of LK.list) {
    let x, y, z;
    if (it.g) { if (it.g.visible === false) continue; const m = it.g.matrixWorld.elements; x = m[12]; y = m[13] + (it.yo || 1.1); z = m[14]; } else { x = it.x; z = it.z; y = it.yo || 1.1; }
    const dx = x - cp.x, dy = y - cp.y, dz = z - cp.z, d = HY(dx, dy, dz), mx = it.kind === 'veh' ? 40 : 16; if (d > mx || d < .5) continue;
    const ang = Math.acos(Math.max(-1, Math.min(1, (dx * LKV.x + dy * LKV.y + dz * LKV.z) / d))), lim = Math.max(.1, Math.atan((it.r || .9) / d));
    if (ang < lim && ang < ba) { ba = ang; best = it; }
  }
  if (best) { const inf = info(best); if (inf) { LK.hold = now + 700; LK.cur = best; showFicha(inf, inf.key); } }
  else if (LK.hold < now && N.fi && N.fi.classList.contains('on')) showFicha(null);
}
const LKV = new T.Vector3();

/* ---------------------------------------------------------------- indicadores de estación */
const ST = {};
const set = (k, d) => { ST[k] = Object.assign(ST[k] || {}, d); ST[k]._t = performance.now(); };
const clear = k => { if (k) delete ST[k]; else for (const q in ST) delete ST[q]; };
const bar = (f, hot) => '<span class="eh-bar' + (hot ? ' h' : '') + '"><i style="width:' + Math.round(Math.max(0, Math.min(1, f)) * 100) + '%"></i></span>';
const segs = (n, t) => { let s = ''; for (let i = 0; i < t; i++) s += '<span class="eh-sg' + (i < n ? ' on' : '') + '"></span>'; return s; };
const arrow = ang => '↑↗→↘↓↙←↖'[((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8];
const cid = () => E.cur && E.cur.id;
const num = (a, ...ks) => { for (const k of ks) if (a && typeof a[k] === 'number') return a[k]; return null; };
let vx = { x: 0, z: 0, v: 0, t: 0 };
function lines() {
  const out = [], p = P.g.position, now = performance.now();
  const fresh = k => ST[k] && (!ST[k].ttl || now - ST[k]._t < ST[k].ttl);
  /* veteranía de la escuadra (HUD de mando) */
  if (typeof L11 !== 'undefined' && L11.sq && L11.sq.length) { const r = vetRank(); out.push('<u>GRUPPE</u> ' + r.name.toUpperCase() + ' ' + (r.next ? segs(Math.min(3, Math.floor((r.n - r.base) / (r.next - r.base) * 3)), 3) + ' ' + r.n + '/' + r.next + ' bajas' : '★ ' + r.n + ' bajas')); }
  /* trinchera por segmentos */
  if (cid() === 'pionier' || fresh('graben')) {
    let d = fresh('graben') ? ST.graben : null;
    if (!d) { const hr = E.mod.herr; let c = null; try { c = hr && typeof hr.count === 'function' ? hr.count() : null; } catch (e) {} if (c != null) d = typeof c === 'number' ? { segs: c } : { segs: num(c, 'segs', 'segmentos', 'graben', 'segments'), sacos: num(c, 'sacos', 'bags'), nest: num(c, 'nest', 'nido') }; }
    if (d) { const tS = d.totSegs || 3, tB = d.totSacos || 6; out.push('<u>TRINCHERA</u> ' + segs(d.segs || 0, tS) + ' ' + (d.segs || 0) + '/' + tS + (d.sacos != null ? ' · <u>SACOS</u> ' + d.sacos + '/' + tB : '') + (d.nest != null ? ' · <u>NIDO</u> <span class="' + (d.nest ? 'g' : '') + '">' + (d.nest ? 'listo' : '—') + '</span>' : '')); }
  }
  /* MG 08: cinta y calor */
  if (typeof curMG !== 'undefined' && curMG && P.mg) {
    const M = curMG, nb = M.nb || 250, belt = Math.max(0, M.belt == null ? nb : M.belt), heat = Math.max(0, Math.min(1, M.heat || 0)), hot = heat > .6 || M.oh > 0;
    out.push('<u>MG 08</u> CINTA ' + bar(belt / nb) + ' <span class="' + (belt < 40 ? 'w' : '') + '">' + belt + '</span> · CALOR ' + bar(heat, 1) + (M.oh > 0 ? ' <span class="w">SOBRECALENTADA</span>' : M.rl > 0 ? ' <span class="w">RECARGANDO</span>' : hot ? ' <span class="w">CALIENTE</span>' : ''));
  }
  /* mortero: corrección en milésimas */
  if (fresh('moerser')) {
    const d = ST.moerser; let az = d.az, al = d.alc;
    if (az == null && d.dx != null && d.range) { az = d.dx / d.range * 1000; al = (d.dz || 0) / d.range * 1000; }
    const f = v => v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(Math.round(v));
    out.push('<u>MORTERO</u> DIR <b>' + f(az) + '</b> · ALC <b>' + f(al) + '</b> mil' + (d.sh != null ? ' · GRANADAS ' + d.sh + '/' + (d.tot || 3) : ''));
  }
  /* herido: estabilizar y evacuar */
  if (fresh('verband')) {
    const d = ST.verband, a = Math.max(0, Math.min(1, d.stab || 0)), e = Math.max(0, Math.min(1, d.evac || 0));
    out.push('<u>HERIDO</u> ESTABILIZAR ' + bar(a) + (a >= 1 ? ' <span class="g">listo</span>' : '') + ' · EVACUAR ' + bar(e) + (e >= 1 ? ' <span class="g">listo</span>' : ''));
  }
  /* caballo: paso, trote, galope (con la velocidad medida entre lecturas) */
  if (typeof P !== 'undefined' && P.veh && (P.veh.kind === 'horse' || P.veh.h)) {
    const dt = (now - vx.t) / 1000; if (dt > .08) { const v = HY(p.x - vx.x, p.z - vx.z) / dt; vx.v = vx.v * .6 + Math.min(14, v) * .4; vx.x = p.x; vx.z = p.z; vx.t = now; }
    const h = P.veh.h || {}, gt = h.gait || h.gt, v = vx.v, g = gt === 'canter' || gt === 'gallop' ? 3 : gt === 'trot' ? 2 : gt === 'walk' ? 1 : gt === 'idle' ? 0 : v < 1 ? 0 : v < 3.6 ? 1 : v < 7 ? 2 : 3;
    out.push('<u>CABALLO</u> ' + ['PARADO', 'PASO', 'TROTE', 'GALOPE'][g] + ' ' + segs(g, 3) + ' ' + fix1(v) + ' m/s');
  } else vx.t = 0;
  /* draco de práctica: distancia y rumbo relativo */
  if (cid() === 'draken' || fresh('draken')) {
    const d = ST.draken || {}, cb = E.mod.caballos || {}; let o = d.obj || (cb.draco && (cb.draco.g || cb.draco)) || (cb.practice && (cb.practice.g || cb.practice)) || (E.cur && E.cur.s && (E.cur.s.draco && (E.cur.s.draco.g || E.cur.s.draco)));
    let x = d.x, z = d.z, y = d.y; if (o && o.position) { x = o.position.x; y = o.position.y; z = o.position.z; }
    if (x != null) { const dx = x - p.x, dz = z - p.z, dd = HY(dx, dz, (y || 0) - 1.7), rel = Math.atan2(dx, -dz) + yaw; out.push('<u>DRACO</u> ' + Math.round(dd) + ' m ' + arrow(rel) + (d.pass != null ? ' · PASADAS ' + d.pass + '/' + (d.tot || 3) : '')); }
  }
  return out;
}
function paintIn() {
  const ln = lines().slice(0, 4), sig = ln.join('\n');
  if (!ln.length) { if (N.in.classList.contains('on')) { N.in.classList.remove('on'); unplace('in'); N.in._s = ''; } return false; }
  if (sig === N.in._s && N.in.classList.contains('on')) return false;
  N.in._s = sig; N.in.innerHTML = ln.map(l => '<div>' + l + '</div>').join(''); N.in.classList.add('on'); const r = N.in.getBoundingClientRect(); place('in', N.in, 'ind', r.width, r.height); return true;
}

/* ---------------------------------------------------------------- supresión: viñeta y temblor de mira */
const SU = { s: 0, tr: 0, last: 0 };
function suppress(dt) {
  let hit = 0;
  if (typeof ebul !== 'undefined' && ebul.length && P.g) { const p = P.g.position; for (let i = 0; i < ebul.length; i++) { const b = ebul[i]; if (!b || !b.m) continue; const q = b.m.position, d = HY(q.x - p.x, q.z - p.z); if (d < 4 && Math.abs(q.y - 1.3) < 2) { hit = Math.max(hit, 1 - d / 4); } } }
  const s = SU.s = Math.max(hit * .9, SU.s - dt * .7); if (s > .02 || SU.vis) { const o = s.toFixed(2); if (o !== SU.o) { SU.o = o; N.vg.style.opacity = o; SU.vis = s > .02; } }
  const t = SU.t = (SU.t || 0) + dt; if (t > .08) { SU.t = 0; const cr = $('cr'); if (cr) { if (s > .25) { const a = s * 1.6 * U(); cr.style.translate = ((Math.random() - .5) * a).toFixed(1) + 'px ' + ((Math.random() - .5) * a).toFixed(1) + 'px'; SU.tr = 1; } else if (SU.tr) { cr.style.translate = ''; SU.tr = 0; } } }
}

/* ---------------------------------------------------------------- bucle, escala y limpieza */
let _dirty = 1, _lay = 0, accT = 0;
const dirty = () => { _dirty = 1; };
function updScale() { document.documentElement.style.setProperty('--eu', U().toFixed(2) + 'px'); }
function anyVis() { return !!(B.mode || (N.fi && N.fi.classList.contains('on')) || (N.in && N.in.classList.contains('on')) || (N.av && N.av.classList.contains('on'))); }
function hideAll() {
  if (!N.b) return; if (B.mode === 'ord') B.mode = null; N.b.classList.remove('on'); for (const k of ['fi', 'in', 'av']) N[k].classList.remove('on'); N.vg.style.opacity = 0;
  for (const id in R.lay) R.lay[id].s = 0; releaseAll(); if (LK.cur) { LK.cur = null; LK.sig = ''; }
}
function slow(dt) {
  mk(); const now = performance.now(), gated = !play() || cine() || ($('ed37') && $('ed37').style.display === 'block') || (typeof V16 !== 'undefined' && V16.paused);
  if (gated) { if (N.b.style.visibility !== 'hidden') for (const k of ['b', 'fi', 'in', 'av']) N[k].style.visibility = 'hidden'; return; }
  if (N.b.style.visibility === 'hidden') { for (const k of ['b', 'fi', 'in', 'av']) N[k].style.visibility = ''; dirty(); }
  ordBtn();
  if (B.mode === 'ord' && now > B.until) closeOrders();
  const pl = herr(); if (pl && typeof pl.active === 'boolean' && B.mode !== 'ord') { if (pl.active && B.mode !== 'place') placeBar(true); else if (!pl.active && B.mode === 'place') placeBar(false); }
  if (B.mode) paintBar();
  if (paintIn()) dirty();
  look(now); paintAv(now);
  if (now - _lay > 500 || _dirty) { _lay = now; _dirty = 0; if (B.mode) layBar(); else if (N.b.classList.contains('on')) layBar(); if (N.in.classList.contains('on')) { const r = N.in.getBoundingClientRect(); place('in', N.in, 'ind', r.width, r.height); } if (N.fi.classList.contains('on')) { const r = N.fi.getBoundingClientRect(); place('fi', N.fi, 'ficha', r.width, r.height); } if (N.av.classList.contains('on')) layAv(); }
}
E.sub('frame', dt => { if (!N.b) mk(); suppress(dt); accT += dt; if (accT < .12) return; const d = accT; accT = 0; slow(d); });
E.sub('leave', () => { clear(); dirty(); });
E.sub('reset', () => { clear(); B.mode = null; B.sig = ''; closeDoc(); hideAll(); });
setInterval(() => { if (!N.b) return; if (!lv11() || !play()) { if (anyVis() || DP) { closeDoc(); hideAll(); } } }, 700);
let rT = 0; const onRs = () => { clearTimeout(rT); rT = setTimeout(() => { updScale(); dirty(); }, 150); };
addEventListener('resize', onRs); addEventListener('orientationchange', onRs);
updScale(); mk(); bindBar();
if ($('doctrine')) menuCards(); else setTimeout(menuCards, 500);
setTimeout(menuCards, 1500);

E.mod.hud = {
  v: 1, placeBar, doctrinePanel, ficha, track, aviso, set, clear, collect, lines,
  orders: { open: openOrders, close: closeOrders, pick: ordAct, list: ORDS },
  vet: { add: vetAdd, rank: vetRank },
  modal: false, emblem: emb, effects: eff,
  dbg: () => ({ mode: B.mode, kind: KINDS[B.kind][0], lay: JSON.parse(JSON.stringify(R.lay)), nodes: document.querySelectorAll('#eh-b,#eh-b button,#eh-fi,#eh-in,#eh-av,#eh-vg').length, look: LK.list.length, seen: [...LK.seen], supp: SU.s, vet: vetRank() })
};
})();
