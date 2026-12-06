/* =============================================================================
   Aethrion · Operation Black Sky — bs_auth.js · AUTORIDAD (funciones puras)
   Daño, muerte, botín y estado de partida. Sin THREE, sin DOM, sin globales del juego: sólo datos
   en, datos fuera (y un generador de azar inyectable). El resto del modo (bs_bots, bs_loot, bs_match,
   bs_zep) llama SIEMPRE a estas funciones; un servidor futuro puede ejecutar este mismo archivo.
   Bots locales: nunca presentar como online.
   API: window.BSAUTH
   ============================================================================= */
(function (root) {
  'use strict';
  var A = { version: 'bs.auth.1' };

  /* ---------------------------------------------------------------- armas (tabla única)
     slot = clave de P.weapons del jugador (el motor base sólo conoce rifle/smg/revolver/sword;
     shotgun y lmg se agregan en bs_loot). model = clave de modelo en mano (bs_bots).
     ammo = tipo de munición. range = alcance útil (m). spread = dispersión en radianes.
     Calidades (fase 4): dmgMul por calidad ya previsto; hoy todo es 'comun'. */
  A.QUALITY = {
    comun:      { n: 'Común',       dmgMul: 1.00 },
    militar:    { n: 'Militar',     dmgMul: 1.08 },
    superior:   { n: 'Superior',    dmgMul: 1.16 },
    excepcional:{ n: 'Excepcional', dmgMul: 1.26 },
    reliquia:   { n: 'Reliquia',    dmgMul: 1.40 }
  };
  A.WEAPONS = {
    sword:    { id: 'sword',    n: 'Sable de abordaje',      kind: 'melee',   slot: 'sword',    model: 'sword',   ammo: null,      dmg: 48, cd: 0.62, mag: 0,  reload: 0,   range: 2.6,  spread: 0,     pellets: 1, snd: null },
    revolver: { id: 'revolver', n: 'Pistola de reglamento',  kind: 'pistol',  slot: 'revolver', model: 'pistol',  ammo: 'pistol',  dmg: 27, cd: 0.34, mag: 8,  reload: 1.9, range: 45,   spread: 0.035, pellets: 1, snd: 'pistola' },
    rifle:    { id: 'rifle',    n: 'Fusil de cerrojo',       kind: 'rifle',   slot: 'rifle',    model: 'mosin',   ammo: 'rifle',   dmg: 56, cd: 0.78, mag: 5,  reload: 2.5, range: 110,  spread: 0.010, pellets: 1, snd: 'rifle' },
    smg:      { id: 'smg',      n: 'Subfusil de asalto',     kind: 'smg',     slot: 'smg',      model: 'stv',     ammo: 'smg',     dmg: 17, cd: 0.095, mag: 32, reload: 2.2, range: 60,   spread: 0.055, pellets: 1, snd: 'pistola' },
    shotgun:  { id: 'shotgun',  n: 'Escopeta de dos cañones', kind: 'shotgun', slot: 'shotgun',  model: 'shotgun', ammo: 'shotgun', dmg: 13, cd: 0.95, mag: 2,  reload: 2.6, range: 28,   spread: 0.085, pellets: 7, snd: 'escopeta' },
    lmg:      { id: 'lmg',      n: 'Ametralladora ligera',   kind: 'lmg',     slot: 'lmg',      model: 'bar',     ammo: 'mg',      dmg: 21, cd: 0.115, mag: 30, reload: 3.4, range: 90,   spread: 0.045, pellets: 1, snd: 'ametralladora' }
  };
  /* orden de prioridad de un bot al elegir arma (mejor primero) según distancia se refina en bs_bots */
  A.WEAPON_ORDER = ['rifle', 'lmg', 'smg', 'shotgun', 'revolver', 'sword'];
  A.AMMO = {
    pistol:  { n: 'Cartuchos de pistola',  box: 16, max: 64 },
    rifle:   { n: 'Cartuchos de fusil',    box: 10, max: 50 },
    smg:     { n: 'Cartuchos de subfusil', box: 40, max: 160 },
    shotgun: { n: 'Cartuchos de escopeta', box: 6,  max: 24 },
    mg:      { n: 'Cinta de ametralladora', box: 30, max: 120 }
  };
  A.HEAL = { botiquin: { n: 'Botiquín', hp: 45 }, venda: { n: 'Vendajes', hp: 20 } };
  A.START_HP = 100;
  A.HEAD_MUL = 2.0;
  A.BODY = { head: 1.55, h: 1.9, r: 0.42 };      /* cilindro del cuerpo para impactos (m) */

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  A.clamp = clamp;

  /* ---------------------------------------------------------------- RNG inyectable */
  A.rng = function (seed) {
    var s = (seed >>> 0) || 1;
    return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };

  /* ---------------------------------------------------------------- daño
     shot: { wid, dist, head, q, by }  ·  tgt: { hp, armor? } → { dmg, head } (no muta) */
  A.shotDamage = function (shot, rnd) {
    var w = A.WEAPONS[shot.wid]; if (!w) return { dmg: 0, head: false };
    var d = shot.dist || 0, fall = 1;
    if (w.kind !== 'melee') {
      var r = w.range;
      fall = d <= r * 0.55 ? 1 : clamp(1 - (d - r * 0.55) / (r * 1.1), 0.35, 1);
    }
    var qm = (A.QUALITY[shot.q || 'comun'] || A.QUALITY.comun).dmgMul;
    var head = !!shot.head;
    var dmg = w.dmg * fall * qm * (head ? A.HEAD_MUL : 1);
    return { dmg: dmg, head: head };
  };
  /* probabilidad de acierto de un bot (0..1) */
  A.hitChance = function (wid, dist, o) {
    o = o || {};
    var w = A.WEAPONS[wid]; if (!w || w.kind === 'melee') return 0.9;
    var base = 0.92 - dist / (w.range * 1.35);
    if (o.moving) base -= 0.14;
    if (o.targetMoving) base -= 0.10;
    if (o.cover) base -= 0.06;
    base *= (o.skill == null ? 0.8 : o.skill);
    if (w.kind === 'shotgun') base += 0.12 * (1 - dist / w.range);
    return clamp(base, 0.03, 0.95);
  };

  /* aplica daño a una entidad {hp,alive,armor?}; devuelve {hp, dead, dealt} y MUTA e.hp/e.alive */
  A.applyDamage = function (e, dmg, by, wid) {
    if (!e || e.alive === false || e.hp <= 0) return { hp: e ? e.hp : 0, dead: false, dealt: 0 };
    var a = e.armor || 0, red = a > 0 ? Math.min(0.5, a * 0.01) : 0;
    var real = Math.max(0, dmg * (1 - red));
    e.hp -= real; e.lastBy = by; e.lastW = wid; e.lastHit = true;
    var dead = e.hp <= 0;
    if (dead) { e.hp = 0; e.alive = false; }
    return { hp: e.hp, dead: dead, dealt: real };
  };
  A.heal = function (e, hp) { if (!e || e.alive === false) return 0; var o = e.hp; e.hp = Math.min(A.START_HP, e.hp + hp); return e.hp - o; };

  /* ---------------------------------------------------------------- inventario mínimo (fase 4 lo amplía)
     inv = { weapons:{id:{mag,q}}, ammo:{type:n}, heal:{key:n}, cur } */
  A.newInv = function () { return { weapons: { sword: { mag: 0, q: 'comun' } }, ammo: { pistol: 0, rifle: 0, smg: 0, shotgun: 0, mg: 0 }, heal: { botiquin: 0, venda: 0 }, cur: 'sword', armor: 0 }; };
  /* un ítem: { id, kind:'weapon'|'ammo'|'heal', key, qty, q } */
  A.mkItem = function (kind, key, qty, q) { return { id: kind + ':' + key, kind: kind, key: key, qty: qty || 1, q: q || 'comun' }; };
  /* recoge un ítem en inv → { ok, msg, swapped } */
  A.pickItem = function (inv, it) {
    var w, t;
    if (it.kind === 'weapon') {
      w = A.WEAPONS[it.key]; if (!w) return { ok: false, msg: '' };
      if (inv.weapons[it.key]) {            /* ya la tenía: se queda con la munición del cargador */
        t = A.AMMO[w.ammo]; if (!t) return { ok: false, msg: 'Ya tenés ' + w.n };
        var add = Math.min(w.mag, t.max - inv.ammo[w.ammo]); if (add <= 0) return { ok: false, msg: 'Munición llena' };
        inv.ammo[w.ammo] += add; return { ok: true, msg: '+' + add + ' ' + t.n.toLowerCase() };
      }
      inv.weapons[it.key] = { mag: w.mag, q: it.q || 'comun' };
      return { ok: true, msg: w.n, equip: it.key };
    }
    if (it.kind === 'ammo') {
      t = A.AMMO[it.key]; if (!t) return { ok: false, msg: '' };
      var n = Math.min(it.qty, t.max - inv.ammo[it.key]); if (n <= 0) return { ok: false, msg: t.n + ': llevás el máximo' };
      inv.ammo[it.key] += n; return { ok: true, msg: '+' + n + ' ' + t.n.toLowerCase() };
    }
    if (it.kind === 'heal') {
      var h = A.HEAL[it.key]; if (!h) return { ok: false, msg: '' };
      inv.heal[it.key] = (inv.heal[it.key] || 0) + (it.qty || 1); return { ok: true, msg: h.n };
    }
    return { ok: false, msg: '' };
  };

  /* ---------------------------------------------------------------- botín
     tablas por zona (densidad: 1 normal, 2 alta). Devuelve lista de ítems de un contenedor.
     Garantía de equilibrio: pesos de arma (fusil y pistola frecuentes, ametralladora rara). */
  A.LOOT_W = [['rifle', 20], ['smg', 14], ['revolver', 22], ['shotgun', 14], ['lmg', 5]];
  A.AMMO_W = [['rifle', 25], ['smg', 20], ['pistol', 25], ['shotgun', 15], ['mg', 8]];
  function pickW(tbl, rnd) { var t = 0, i; for (i = 0; i < tbl.length; i++) t += tbl[i][1]; var r = rnd() * t; for (i = 0; i < tbl.length; i++) { r -= tbl[i][1]; if (r <= 0) return tbl[i][0]; } return tbl[0][0]; }
  A.pickWeighted = pickW;
  A.rollContainer = function (rnd, kind, dens) {
    dens = dens || 1; var out = [], r = rnd(), wk, ak;
    if (kind === 'bolsa') return out;                          /* las bolsas de bajas se arman con A.dropOf */
    if (kind === 'arsenal') {                                  /* caja militar: arma + munición */
      wk = pickW(A.LOOT_W, rnd); out.push(A.mkItem('weapon', wk, 1));
      out.push(A.mkItem('ammo', A.WEAPONS[wk].ammo, A.AMMO[A.WEAPONS[wk].ammo].box));
      if (rnd() < 0.35 * dens) out.push(A.mkItem('heal', 'venda', 1));
      return out;
    }
    /* cofre común */
    if (r < 0.48) { wk = pickW(A.LOOT_W, rnd); out.push(A.mkItem('weapon', wk, 1)); if (rnd() < 0.6) out.push(A.mkItem('ammo', A.WEAPONS[wk].ammo, A.AMMO[A.WEAPONS[wk].ammo].box)); }
    else if (r < 0.82) { ak = pickW(A.AMMO_W, rnd); out.push(A.mkItem('ammo', ak, A.AMMO[ak].box)); if (rnd() < 0.3) { ak = pickW(A.AMMO_W, rnd); out.push(A.mkItem('ammo', ak, A.AMMO[ak].box)); } }
    else if (r < 0.93) out.push(A.mkItem('heal', rnd() < 0.4 ? 'botiquin' : 'venda', 1));
    else { wk = pickW(A.LOOT_W, rnd); out.push(A.mkItem('weapon', wk, 1)); out.push(A.mkItem('ammo', A.WEAPONS[wk].ammo, A.AMMO[A.WEAPONS[wk].ammo].box)); }
    return out;
  };
  /* lo que suelta un caído: sus armas (salvo sable), su munición y vendajes */
  A.dropOf = function (inv) {
    var out = [], k;
    for (k in inv.weapons) if (k !== 'sword') out.push(A.mkItem('weapon', k, 1, inv.weapons[k].q));
    for (k in inv.ammo) if (inv.ammo[k] > 0) out.push(A.mkItem('ammo', k, inv.ammo[k]));
    for (k in inv.heal) if (inv.heal[k] > 0) out.push(A.mkItem('heal', k, inv.heal[k]));
    return out;
  };

  /* ---------------------------------------------------------------- partida (estado puro)
     m = { n, t, over, ents:{id:{id,name,human,alive,kills,place,by,t}}, order:[ids], feed:[], winner } */
  A.newMatch = function (n, names, humanId) {
    var m = { n: n, t: 0, over: false, winner: null, ents: {}, order: [], feed: [], alive: n, startedAt: 0 };
    for (var i = 0; i < n; i++) {
      var id = i === 0 ? humanId || 'P' : 'B' + i;
      m.ents[id] = { id: id, name: names[i] || id, human: i === 0, alive: true, kills: 0, place: 0, by: null, byW: null, diedAt: 0 };
      m.order.push(id);
    }
    return m;
  };
  A.aliveCount = function (m) { var c = 0; for (var i = 0; i < m.order.length; i++) if (m.ents[m.order[i]].alive) c++; return c; };
  /* registra una muerte (killer puede ser null: caída, zona…). Devuelve {text, over, winner, place} */
  A.registerDeath = function (m, victimId, killerId, wid, t) {
    var v = m.ents[victimId]; if (!v || !v.alive) return null;
    v.alive = false; v.diedAt = t == null ? m.t : t; v.by = killerId || null; v.byW = wid || null;
    v.place = A.aliveCount(m) + 1;                            /* quedan N vivos => murió en el puesto N+1 */
    var k = killerId && m.ents[killerId];
    if (k && killerId !== victimId) k.kills++;
    var wn = wid && A.WEAPONS[wid] ? A.WEAPONS[wid].n : '';
    var text = k && killerId !== victimId ? k.name + ' abatió a ' + v.name + (wn ? ' · ' + wn : '') : v.name + ' cayó' + (wn ? ' · ' + wn : '');
    m.feed.push({ t: m.t, text: text, killer: killerId, victim: victimId });
    if (m.feed.length > 40) m.feed.shift();
    var left = A.aliveCount(m);
    if (left <= 1 && !m.over) {
      m.over = true;
      for (var i = 0; i < m.order.length; i++) { var e = m.ents[m.order[i]]; if (e.alive) { m.winner = e.id; e.place = 1; } }
    }
    return { text: text, over: m.over, winner: m.winner, place: v.place, left: left };
  };
  A.standings = function (m) {
    var a = m.order.map(function (id) { return m.ents[id]; });
    a.sort(function (x, y) { return (x.place || 99) - (y.place || 99) || y.kills - x.kills; });
    return a;
  };

  root.BSAUTH = A;
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
