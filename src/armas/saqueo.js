/* ============================================================================================
   SAQUEO · saquear cadáveres (nivel 21: Las Dos Lunas, 21/1 · y panel de botín de Black Sky / Auferstehung)

   1) Panel de botín reutilizable (SAQUEO.abrir): lista de ítems con «TOMAR», «TOMAR TODO» y «CERRAR». Sirve con mouse y con el dedo
      (botones grandes). Black Sky lo usa para las bolsas de los caídos (bs_loot.js, con el inventario de BSAUTH).
   2) Cadáveres de los soldados enemigos del nivel 21 (XXI y 21/1): el motor base los retira a los 4 s (updRag) y no se podía hacer
      nada con ellos. Acá se engancha kill(): el cuerpo queda en el suelo (se saca de `corpses` cuando termina de caer), se le sortea un
      botín (munición del arma que llevaba, granada, vendajes / botiquín) y al acercarse aparece «[E] Saquear» (en táctil, el botón USAR).
      Un brillo ámbar sobre el cuerpo marca los que todavía tienen algo. Máximo 28 cuerpos a la vez; el más viejo y ya saqueado se va primero.
   En Black Sky (BSM.on) el botín de cadáveres lo manejan bs_loot / bs_bots (bolsas atadas al cuerpo): este módulo sólo pone el panel.
   ============================================================================================ */
(function (global) {
  'use strict';
  if (global.SAQUEO) return;
  const T = global.THREE;
  const gv = (n) => { try { return (0, eval)(n); } catch (e) { return undefined; } };   // let/const/function de los otros <script>
  const S = global.SAQUEO = { list: [], on: true, open: null, stats: { muertos: 0, saqueos: 0, tomados: 0 }, max: 28, reach: 2.9 };

  /* ------------------------------------------------------------------ panel (DOM) */
  const CSS = '#sqP{position:fixed;inset:0;z-index:10040;display:none;align-items:center;justify-content:center;background:rgba(6,4,3,.5);font-family:Georgia,serif;color:#f1e4c0;pointer-events:auto;touch-action:manipulation}' +
    '#sqP .c{width:min(430px,94vw);max-height:90vh;overflow:auto;border:2px solid #8a6a2a;background:#17110af2;padding:12px 14px;box-shadow:0 0 30px #000}' +
    '#sqP h2{margin:0 0 2px;font-size:17px;letter-spacing:4px;color:#ffd98a}#sqP .s{font-size:12px;color:#b8a880;margin-bottom:8px}' +
    '#sqP .r{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:15px;padding:5px 0;border-bottom:1px dotted #3a2e18}' +
    '#sqP .r small{color:#b8a880}#sqP .vacio{padding:12px 0;color:#b8a880;font-style:italic}' +
    '#sqP button{font:bold 13px Georgia,serif;letter-spacing:2px;min-height:42px;min-width:84px;padding:6px 12px;background:#3a2a14;color:#f1e4c0;border:1px solid #8a6a2a;border-radius:5px;touch-action:manipulation}' +
    '#sqP button.go{background:#8a6a2a;color:#1c1408}#sqP .b{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}';
  let el = null;
  function mk() {
    if (el) return el;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'sqP';
    el.innerHTML = '<div class="c"><h2></h2><div class="s"></div><div class="l"></div><div class="b"><button type="button" class="go" data-a="all">TOMAR TODO</button><button type="button" data-a="x">CERRAR</button></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      const t = e.target; if (t === el) { S.cerrar(); return; }
      const a = t.getAttribute && t.getAttribute('data-a'); if (!a) return;
      e.preventDefault(); e.stopPropagation();
      const c = S.open; if (!c) return;
      if (a === 'x') S.cerrar();
      else if (a === 'all') { try { c.todo(); } catch (er) { } S.dibujar(); }
      else if (a.charAt(0) === 't') { try { c.tomar(+a.slice(1)); } catch (er) { } S.dibujar(); }
    });
    addEventListener('keydown', (e) => { if (S.open && e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); S.cerrar(); } }, true);
    return el;
  }
  /* cfg: { titulo, sub, filas():[{t,col,nota}], tomar(i), todo(), alCerrar(), x,z (para cerrar al alejarse) } */
  S.abrir = function (cfg) {
    mk(); S.open = cfg; cfg._t0 = performance.now();
    try { const V = gv('V16'); if (V) V.hadLock = false; } catch (e) { }          // sin esto el motor toma la pérdida del puntero como una pausa
    try { if (global.document && document.exitPointerLock && !('ontouchstart' in global)) document.exitPointerLock(); } catch (e) { }
    try { gv('firing') && (0, eval)('firing=false'); } catch (e) { }
    try { const V = global.VM32; if (V) V.use = .7; } catch (e) { }
    S.dibujar(); el.style.display = 'flex';
  };
  S.dibujar = function () {
    const c = S.open; if (!c || !el) return;
    const rows = c.filas() || [];
    el.querySelector('h2').textContent = c.titulo || 'BOTÍN';
    el.querySelector('.s').textContent = c.sub || '';
    let h = '';
    for (let i = 0; i < rows.length; i++) { const r = rows[i]; h += '<div class="r"><span style="color:' + (r.col || '#e8dcc0') + '">' + r.t + (r.nota ? ' <small>· ' + r.nota + '</small>' : '') + '</span><button type="button" data-a="t' + i + '">TOMAR</button></div>'; }
    if (!rows.length) h = '<div class="vacio">No queda nada de valor.</div>';
    el.querySelector('.l').innerHTML = h;
    el.querySelector('[data-a=all]').style.display = rows.length ? '' : 'none';
  };
  S.cerrar = function () {
    const c = S.open; if (!c) return;
    S.open = null; if (el) el.style.display = 'none';
    try { if (c.alCerrar) c.alCerrar(); } catch (e) { }
    try { if (global.rend && rend.domElement && rend.domElement.requestPointerLock && !('ontouchstart' in global) && gv('playing')) rend.domElement.requestPointerLock(); } catch (e) { }
  };
  S.abierto = () => !!S.open;

  /* ------------------------------------------------------------------ cadáveres del nivel 21 (sin Black Sky) */
  const NOMBRE = { sol: 'guardia', rifle: 'fusilero', naval: 'marinero', assault: 'asaltante', officer: 'oficial', mg: 'ametrallador' };
  const MAXRES = { rifle: 90, smg: 320, revolver: 72, lmg: 240 };
  function fresco() { return gv('level') === 21 && !(global.BSM && global.BSM.on) && gv('playing'); }
  function rollear(e) {
    const w = e.wpn || (e.k8 === 'stv' ? 'smg' : e.k8 === 'bar' ? 'lmg' : 'r'), items = [], r = Math.random;
    const slot = w === 'p' ? 'revolver' : w === 'smg' ? 'smg' : w === 'lmg' ? 'lmg' : 'rifle';
    const q = { rifle: [4, 6], smg: [25, 35], revolver: [6, 6], lmg: [30, 30] }[slot];
    if (r() < .82) items.push({ k: 'ammo', slot, n: q[0] + ((r() * q[1]) | 0), t: ({ rifle: 'Cartuchos de fusil', smg: 'Cartuchos de subfusil', revolver: 'Cartuchos de pistola', lmg: 'Cinta de ametralladora' })[slot] });
    if (r() < .34) { const s2 = slot === 'rifle' ? 'revolver' : 'rifle'; items.push({ k: 'ammo', slot: s2, n: s2 === 'rifle' ? 5 : 6, t: s2 === 'rifle' ? 'Cartuchos de fusil' : 'Cartuchos de pistola' }); }
    if (r() < .26) items.push({ k: 'gren', n: 1, t: 'Granada de mano' });
    if (r() < .3) items.push({ k: 'heal', hp: 20, t: 'Vendajes', nota: '+20 PS' });
    else if (r() < .12) items.push({ k: 'heal', hp: 45, t: 'Botiquín', nota: '+45 PS' });
    if (!items.length) items.push({ k: 'ammo', slot: 'rifle', n: 5, t: 'Cartuchos de fusil' });
    return items;
  }
  let gM = null, mM = null;
  function marca() {
    if (!gM) { gM = new T.OctahedronGeometry(.09, 0); mM = new T.MeshBasicMaterial({ color: 0xffc040 }); }
    return new T.Mesh(gM, mM);
  }
  function registrar(e, y0, c) {
    const g = e.g; if (!g) return;
    let nom = e.name || e.k8n || NOMBRE[e.type] || NOMBRE[e.kind] || 'caído';
    nom = String(nom).replace(/^(a|al)\s+(un|una|el|la)?\s*/i, '').replace(/^./, c => c.toLowerCase());     // «a un Infante…» -> «infante…»
    const o = { g, c, e, y0, nom, items: rollear(e), t: 0, w0: performance.now(), fijo: false, m: marca(), visto: false };
    o.m.visible = false; try { gv('scene').add(o.m); } catch (er) { }
    S.list.push(o); S.stats.muertos++;
    if (S.list.length > S.max) {
      let i = S.list.findIndex(q => !q.items.length); if (i < 0) i = 0;
      quitar(S.list[i]); S.list.splice(i, 1);
    }
  }
  function quitar(o) {
    try { const sc = gv('scene'); sc.remove(o.m); if (o.fijo || !o.c) { sc.remove(o.g); try { if (typeof gv('disp16') === 'function') gv('disp16')(o.g); } catch (e) { } } } catch (e) { }
  }
  /* el cuerpo termina de caer: se saca de `corpses` (el motor lo borraría a los 4 s) y queda tendido sobre el suelo */
  function fijar(o) {
    o.fijo = true;
    try { const cs = gv('corpses'), i = cs.indexOf(o.c); if (i >= 0) cs.splice(i, 1); } catch (e) { }
    const p = o.g.position; p.y = Math.max(p.y > 0.05 ? p.y : 0, o.y0) + .04;
    try { o.g.rotation.x = o.c ? o.c.rx || -1.55 : -1.55; } catch (e) { }
  }
  function cercano() {
    const pp = gv('P').g.position; let b = null, bd = S.reach;
    for (const o of S.list) {
      if (!o.items.length || !o.fijo) continue;
      const q = o.g.position, d = Math.hypot(q.x - pp.x, q.z - pp.z);
      if (d < bd && Math.abs(q.y - pp.y) < 2.2) { bd = d; b = o; }
    }
    return b;
  }
  S.cercano = cercano;
  function saquear(o) {
    const P = gv('P'); S.stats.saqueos++;
    S.abrir({
      titulo: 'SAQUEAR · ' + o.nom.toUpperCase(), sub: 'Munición, granadas y curas del caído',
      filas: () => o.items.map(it => ({ t: it.t + (it.n > 1 ? ' ×' + it.n : ''), nota: it.nota, col: it.k === 'heal' ? '#9fe0a0' : it.k === 'gren' ? '#e8c070' : '#e8dcc0' })),
      tomar: (i) => { const it = o.items[i]; if (it && tomar(it)) o.items.splice(i, 1); },
      todo: () => { for (let i = o.items.length - 1; i >= 0; i--) if (tomar(o.items[i])) o.items.splice(i, 1); },
      alCerrar: () => { if (!o.items.length) { o.m.visible = false; } },
      o
    });
  }
  function msg(t) { try { gv('say')(t, 1.8); } catch (e) { } }
  function tomar(it) {
    const P = gv('P');
    if (it.k === 'ammo') {
      const w = P.weapons[it.slot]; if (!w) return true;       // arma que el jugador no tiene: se descarta
      const mx = MAXRES[it.slot] || 120, n = Math.min(it.n, mx - w.reserve);
      if (n <= 0) { msg('Llevás el máximo de ' + it.t.toLowerCase()); return false; }
      w.reserve += n; S.stats.tomados++; try { gv('feed')('Saqueaste ' + n + ' · ' + it.t.toLowerCase()); } catch (e) { } return n >= it.n ? true : (it.n -= n, false);
    }
    if (it.k === 'gren') { if (P.grenades >= 8) { msg('No podés llevar más granadas'); return false; } P.grenades++; S.stats.tomados++; try { gv('feed')('Saqueaste una granada'); } catch (e) { } return true; }
    if (it.k === 'heal') { if (P.hp >= 100) { msg('Estás sano: guardá los ' + it.t.toLowerCase() + ' para después'); return false; } P.hp = Math.min(100, P.hp + it.hp); S.stats.tomados++; try { gv('feed')('Usaste ' + it.t.toLowerCase() + ' (' + it.nota + ')'); } catch (e) { } return true; }
    return true;
  }

  /* ------------------------------------------------------------------ ganchos en el motor */
  let pend = 0;
  function enganchar() {
    if (S.hooked) return; S.hooked = true;
    try {
      (0, eval)('kill=(function(_k){return function(e){var y0=0,g=e&&e.g;try{y0=g.position.y}catch(x){}var r=_k.apply(this,arguments);try{SAQUEO.muerte(e,y0)}catch(x){}return r}})(kill)');
      (0, eval)('interact=(function(_i){return function(){try{if(SAQUEO.usar())return}catch(x){}return _i.apply(this,arguments)}})(interact)');
      (0, eval)('update=(function(_u){return function(dt){var r=_u.apply(this,arguments);try{SAQUEO.tick(dt)}catch(x){}return r}})(update)');
    } catch (e) { S.err = String(e && e.message || e); try { console.warn('[SAQUEO]', S.err); } catch (e2) { } }
  }
  S.muerte = function (e, y0) {
    if (!fresco() || !e || !e.g || e.hp > 0) return;
    let c = null; try { const cs = gv('corpses'); for (let i = cs.length - 1; i >= 0; i--) if (cs[i].g === e.g) { c = cs[i]; break; } } catch (er) { }
    if (S.list.some(q => q.e === e)) return;
    registrar(e, y0, c);
  };
  S.usar = function () {
    if (S.open) { S.cerrar(); return true; }
    if (!fresco()) return false;
    const o = cercano(); if (!o) return false;
    saquear(o); return true;
  };
  let tp = 0;
  S.tick = function (dt) {
    if (!S.list.length && !S.open) return;
    const t = gv('time') || 0, sc = gv('scene');
    for (let i = S.list.length - 1; i >= 0; i--) {
      const o = S.list[i];
      if (!o.g.parent) { try { sc.remove(o.m); } catch (e) { } S.list.splice(i, 1); continue; }     // el motor reinició la fase y retiró el cuerpo
      o.t += dt;
      if (!o.fijo && (!o.c || o.c.t >= 2.3 || o.t > 3.2 || performance.now() - o.w0 > 3000)) fijar(o);
      const mk = o.m, show = o.fijo && o.items.length > 0;
      if (mk.visible !== show) mk.visible = show;
      if (show) { mk.position.set(o.g.position.x, o.g.position.y + .55 + Math.sin(t * 3 + i) * .05, o.g.position.z); mk.rotation.y += dt * 1.8; }
    }
    const P = gv('P'), bs = !!(global.BSM && global.BSM.on);
    if (S.open && S.open.o) { const q = S.open.o.g.position, pp = P.g.position; if (Math.hypot(q.x - pp.x, q.z - pp.z) > S.reach + 1.4 || P.hp <= 0 || (bs && !global.BSM.groundOK())) S.cerrar(); }
    if (!fresco()) { if (S.open && !bs) S.cerrar(); return; }
    tp -= dt; if (tp > 0) return; tp = .1;
    const o = S.open ? null : cercano(), pr = document.getElementById('pr');
    S._hint = o ? '[E] Saquear · ' + o.nom + (o.items.length > 1 ? ' (' + o.items.length + ')' : '') : '';
    if (S._hint && pr && !S.open) { pr.textContent = S._hint; pr.style.display = ''; }
  };
  S.hudHint = () => { const pr = document.getElementById('pr'); if (S._hint && pr && !S.open && pr.textContent !== S._hint) pr.textContent = S._hint; };
  /* update se envuelve una vez; después del motor, el texto de #pr se repone cada cuadro (el motor base lo reescribe) */
  enganchar();
  try { (0, eval)('update=(function(_u){return function(dt){var r=_u.apply(this,arguments);try{SAQUEO.hudHint()}catch(x){}return r}})(update)'); } catch (e) { }
})(typeof window !== 'undefined' ? window : globalThis);
