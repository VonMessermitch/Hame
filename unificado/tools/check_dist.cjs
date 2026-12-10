#!/usr/bin/env node
/* Comprobación estática de unificado/dist: referencias rotas y duplicados de nombres.
   · cada <script src> de cada HTML existe, y cada script se parsea (acorn, script clásico);
   · NO hay const/let/class repetidos entre scripts de un mismo modo (sería un SyntaxError en el navegador);
   · se informan las funciones/var repetidas (las 4 conocidas del motor base: mkVeh, addRiders, botsUpd, upd12) y se falla si aparece una NUEVA;
   · cada voz de VOZ40.files existe como archivo; cada misión apunta a un modo registrado cuya página existe; el mapa cae dentro del atlas;
   · los recursos assets/… que nombran los JS del launcher y de la pantalla de carga existen.
   Uso: node unificado/tools/check_dist.cjs */
const fs = require('fs'), path = require('path');
let acorn; for (const p of ['acorn', '/opt/node-tools/node_modules/acorn', '/opt/node22/lib/node_modules/eslint/node_modules/acorn']) { try { acorn = require(p); break; } catch (e) { } }
const DIST = path.join(__dirname, '..', 'dist');
const KNOWN = new Set(['mkVeh', 'addRiders', 'botsUpd', 'upd12']);
let fails = 0; const bad = m => { console.log('FALLA ' + m); fails++; }, good = m => console.log('OK    ' + m);
if (!acorn) { console.log('AVISO: sin acorn, solo se comprueban referencias'); }
const modes = fs.readdirSync(DIST).filter(f => f.endsWith('.html') && f !== 'index.html');
for (const html of modes) {
  const h = fs.readFileSync(path.join(DIST, html), 'utf8'), srcs = [...h.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map(m => m[1]);
  let miss = 0, parseErr = 0; const decl = {}; const newDup = [], lexDup = [];
  srcs.forEach((s, i) => {
    const f = path.join(DIST, s); if (!fs.existsSync(f)) { miss++; bad(html + ': falta ' + s); return; }
    if (!acorn) return;
    let ast; try { ast = acorn.parse(fs.readFileSync(f, 'utf8'), { ecmaVersion: 2022, sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true }); } catch (e) { parseErr++; bad(html + ': ' + s + ' no parsea: ' + e.message); return; }
    const add = (kind, name) => { (decl[name] = decl[name] || []).push([i, kind]); };
    const col = (kind, x) => { if (!x) return; if (x.type === 'Identifier') add(kind, x.name); else if (x.type === 'ObjectPattern') x.properties.forEach(p => col(kind, p.value || p.argument)); else if (x.type === 'ArrayPattern') x.elements.forEach(e => col(kind, e)); else if (x.type === 'AssignmentPattern') col(kind, x.left); else if (x.type === 'RestElement') col(kind, x.argument); };
    for (const n of ast.body) { if (n.type === 'FunctionDeclaration') add('fn', n.id.name); else if (n.type === 'ClassDeclaration') add('class', n.id.name); else if (n.type === 'VariableDeclaration') n.declarations.forEach(d => col(n.kind, d.id)); }
  });
  for (const [name, v] of Object.entries(decl)) if (v.length > 1) {
    if (v.some(x => x[1] === 'const' || x[1] === 'let' || x[1] === 'class')) lexDup.push(name + ' ' + JSON.stringify(v));
    else if (!KNOWN.has(name)) newDup.push(name + ' ' + JSON.stringify(v.map(x => srcs[x[0]].split('/').pop())));
  }
  lexDup.forEach(x => bad(html + ': const/let/class repetido entre scripts: ' + x));
  newDup.forEach(x => bad(html + ': función/var repetida NUEVA: ' + x));
  if (!miss && !parseErr && !lexDup.length && !newDup.length) good(`${html}: ${srcs.length} scripts existen y parsean; sin const/let/class duplicados; sin funciones repetidas nuevas (conocidas: ${Object.keys(decl).filter(k => decl[k].length > 1 && KNOWN.has(k)).join(', ') || 'ninguna'})`);
  // referencias a voces
  const files = {}; for (const s of srcs) { const f = path.join(DIST, s); if (!fs.existsSync(f)) continue; const t = fs.readFileSync(f, 'utf8'); const m = t.match(/V\.files=Object\.assign\(V\.files\|\|\{\},(\{[^}]*\})\)/); if (m) Object.assign(files, JSON.parse(m[1])); }
  let vm = 0; for (const [id, u] of Object.entries(files)) if (!fs.existsSync(path.join(DIST, u))) { vm++; bad(html + ': voz ' + id + ' -> falta ' + u); }
  if (Object.keys(files).length && !vm) good(`${html}: ${Object.keys(files).length} voces con archivo (voz/*.mp3)`);
  if (/data:audio\/|[A-Za-z0-9+\/]{4000,}/.test(h)) bad(html + ': quedó base64 grande dentro del HTML');
}
// datos de misiones
const D = JSON.parse(fs.readFileSync(path.join(DIST, 'data', 'briefings.json'), 'utf8'));
const mm = fs.readFileSync(path.join(DIST, 'js', 'ae_modes.js'), 'utf8'), pages = [...mm.matchAll(/id: '(\w+)', nombre: '[^']*', pagina: '([\w.]+)'/g)].map(m => [m[1], m[2]]);
const reg = Object.fromEntries(pages);
let mk = 0;
for (const [id, m] of Object.entries(D.misiones)) {
  if (!reg[m.modo]) { bad('misión ' + id + ': modo no registrado ' + m.modo); mk++; } else if (!fs.existsSync(path.join(DIST, reg[m.modo]))) { bad('misión ' + id + ': falta la página ' + reg[m.modo]); mk++; }
  const p = m.mapa; if (!p || !(p.x > 0 && p.x < D.mapas.atlas.ancho && p.y > 0 && p.y < D.mapas.atlas.alto)) { bad('misión ' + id + ': marcador fuera del atlas'); mk++; }
  if (!m.titulo || !m.fecha || !m.lugar || !m.faccion || !(m.texto && m.texto.length)) { bad('misión ' + id + ': faltan campos'); mk++; }
}
const inActs = new Set(D.actos.flatMap(a => a.misiones).concat(D.operaciones)); for (const id of Object.keys(D.misiones)) if (!inActs.has(id)) { bad('misión ' + id + ' no está en ningún acto'); mk++; }
for (const a of D.actos) for (const id of a.misiones) if (!D.misiones[id]) { bad('acto ' + a.id + ': misión inexistente ' + id); mk++; }
for (const k of Object.values(D.mapas)) if (!fs.existsSync(path.join(DIST, k.archivo))) { bad('falta el mapa ' + k.archivo); mk++; }
if (!mk) good(`briefings.json: ${Object.keys(D.misiones).length} misiones, ${D.actos.length} actos; todos los modos/páginas/mapas existen y los marcadores caen dentro del atlas`);
for (const f of ['assets/audio/manifest.json', 'assets/catalog/model_catalog.json', 'index.html']) if (!fs.existsSync(path.join(DIST, f))) bad('falta ' + f); else good('existe ' + f);
console.log(fails ? `\n${fails} problemas` : '\nDist: sin referencias rotas ni duplicados nuevos'); process.exit(fails ? 1 : 0);
