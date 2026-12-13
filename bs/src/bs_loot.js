/* =============================================================================
   Aethrion · Operation Black Sky — bs_loot.js · UTILIDADES (BSU) + BOTÍN
   · BSU: helpers compartidos (coordenadas del mapa XXI, LOS rápida sobre la cuadrícula NV, sonido, mensajes).
   · BSLOOT: contenedores (cofres de interior, cajas militares de exterior, bolsas de bajas) sobre los puntos de
     VARESK21.br; recogida con USAR; armas del jugador (P.weapons) sincronizadas con el inventario de BSAUTH.
   Decisión de arranque (documentada): el jugador y los bots aterrizan SOLO con el sable de abordaje (arma blanca).
   Una pistola sin munición es peso muerto y no cambia el ritmo; el sable permite pelear a cuchilladas desde el
   primer segundo y obliga a buscar arma y munición (las armas se cargan completas, la munición va aparte).
   Estructura de datos lista para la fase 4 (calidades, inventario): ítems {id,kind,key,qty,q} en BSAUTH.
   ============================================================================= */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.BSLOOT) return;
  var A = window.BSAUTH;
  var hyp = Math.hypot;

  /* ---------------------------------------------------------------- BSU */
  /* geometría de partida por mapa (XXI por defecto; el adaptador del mapa 18 trae la suya en .bs) */
  var BS21 = { C: [0, -285], lim: [[-520, 520], [-515, -75]], minLen: 560, map: { x0: -560, x1: 560, z0: -545, z1: -20 }, zone: { cx: 0, cz: -290, r: 600 }, name: 'Varesk' };
  var U = window.BSU = {
    X: 0, rnd: Math.random,
    /* adaptador del mapa activo: VARESK21 (mapa XXI) o BSMAP18 (Varnholt) */
    map: function () { return (window.BSMAP18 && BSMAP18.on) ? BSMAP18 : window.VARESK21; },
    geo: function () { var m = U.map(); return (m && m.bs) || BS21; },
    init: function () { var m = U.map(); U.X = m ? (m.X21 != null ? m.X21 : m.X || 0) : 0; },
    gx: function (x) { return U.X + x; },
    lx: function (x) { return x - U.X; },
    terr: function (wx, wz) { try { return U.map().vfl(wx - U.X, wz); } catch (e) { return 0; } },
    landOK: function (wx, wz) { try { return U.map().landOK(wx - U.X, wz); } catch (e) { return true; } },
    blocked: function (x, z, r) { try { return blockedAt(x, z, r); } catch (e) { return false; } },
    feed: function (t) { try { feed(t); } catch (e) { } },
    say: function (t, d) { try { say(t, d || 2.4); } catch (e) { } },
    el: function (id) { return document.getElementById(id); },
    snd: function (n, vol, x, z, o) { try { if (typeof samp34 === 'function') return samp34(n, vol, 1, x, z, o || { reach: 60, max: 600 }); } catch (e) { } return false; },
    tone: function (t, f0, f1, d, g) { try { if (typeof tn18 === 'function') tn18(t, f0, f1, d, g); } catch (e) { } },
    pick: function (arr, rnd) { return arr[Math.floor((rnd || U.rnd)() * arr.length) % arr.length]; },
    /* LOS barata sobre la cuadrícula NV (paso de 1,6 m, sólo cajas altas); losClear base recorre las 2000+ cajas por muestra */
    los: function (ax, ay, az, bx, by, bz) {
      try {
        var dx = bx - ax, dy = by - ay, dz = bz - az, L = hyp(dx, dz);
        if (L < 2) return true;
        var n = Math.min(40, Math.ceil(L / 1.6)), C = NV.cell, M = NV.m;
        for (var i = 1; i < n; i++) {
          var t = i / n, x = ax + dx * t, z = az + dz * t, y = ay + dy * t;
          if (t * L < 1.2 || (1 - t) * L < 1.0) continue;
          var a = M.get(Math.floor(x / C) + ',' + Math.floor(z / C)); if (!a) continue;
          for (var k = 0; k < a.length; k++) {
            var o = a[k];
            if (o.hw === undefined) continue;
            if (o.h > 1.35 && y < o.h && y >= (o.y0 || 0) && Math.abs(x - o.x) < o.hw && Math.abs(z - o.z) < o.hd) return false;
          }
        }
        return true;
      } catch (e) { return true; }
    },
    navDirty: function () { try { NV.sig = ''; } catch (e) { } }
  };

  /* ---------------------------------------------------------------- modelos de contenedor (geometría cacheada) */
  var GEO = {}, MAT = null, LAMP = null;
  function mat() { return MAT || (MAT = (typeof VCM !== 'undefined' ? VCM : new THREE.MeshLambertMaterial({ vertexColors: true }))); }
  function geos(kind) {
    if (GEO[kind]) return GEO[kind];
    var b = PB(), l = PB(), g;
    if (kind === 'cofre') {
      pBox(b, 0.92, 0.42, 0.56, 0x4a3622, 0, 0.21, 0);
      for (var s = -1; s <= 1; s += 2) { pBox(b, 0.07, 0.44, 0.585, 0x25262a, s * 0.31, 0.21, 0); }
      pBox(b, 0.96, 0.05, 0.6, 0x2a2a2c, 0, 0.02, 0);
      pBox(l, 0.94, 0.14, 0.58, 0x5a4430, 0, 0.07, -0.29);
      for (s = -1; s <= 1; s += 2) pBox(l, 0.07, 0.16, 0.6, 0x25262a, s * 0.31, 0.07, -0.29);
      pBox(l, 0.1, 0.1, 0.04, 0xb8943a, 0, -0.02, -0.58);
    } else if (kind === 'caja') {
      pBox(b, 1.12, 0.62, 0.78, 0x56603c, 0, 0.31, 0);
      pBox(b, 1.16, 0.06, 0.82, 0x3a4228, 0, 0.03, 0);
      for (s = -1; s <= 1; s += 2) pBox(b, 0.08, 0.64, 0.8, 0x3a4228, s * 0.45, 0.31, 0);
      pBox(b, 0.5, 0.14, 0.02, 0xd8d0a0, 0, 0.36, 0.4);
      pBox(b, 0.3, 0.05, 0.025, 0x1a1a18, 0, 0.36, 0.41);
      pBox(l, 1.14, 0.12, 0.8, 0x4a5430, 0, 0.06, -0.4);
      pBox(l, 0.14, 0.14, 0.04, 0x8a7a3a, 0, -0.02, -0.8);
      for (s = -1; s <= 1; s += 2) pCyl(l, 0.025, 0.025, 0.2, 0x2a2a28, s * 0.3, 0.16, -0.4, 0, 0, 1.57, 6);
    } else {   /* bolsa de un caído */
      pBox(b, 0.78, 0.26, 0.34, 0x4a3e2a, 0, 0.13, 0);
      pCyl(b, 0.14, 0.14, 0.36, 0x4a3e2a, 0.36, 0.14, 0, 1.5708, 0, 0, 8);
      pCyl(b, 0.14, 0.14, 0.36, 0x4a3e2a, -0.36, 0.14, 0, 1.5708, 0, 0, 8);
      pBox(b, 0.06, 0.04, 0.36, 0x1a1a18, 0, 0.27, 0);
      pBox(b, 0.12, 0.05, 0.05, 0xc0a040, 0, 0.3, 0.18);
    }
    g = { body: pbGeo(b), lid: kind === 'bolsa' ? null : pbGeo(l) };
    return (GEO[kind] = g);
  }
  var LCOL = { comun: 0xffb54a, buena: 0x8fd0ff, oficial: 0xd890ff, bolsa: 0xffb54a }, LMAT = {};
  function lampMesh(tier) {
    if (!LAMP) LAMP = { g: new THREE.BoxGeometry(0.07, 0.07, 0.07), m: new THREE.MeshBasicMaterial({ color: 0xffb54a }) };
    var c = LCOL[tier] || 0xffb54a, m = LMAT[c] || (LMAT[c] = new THREE.MeshBasicMaterial({ color: c }));
    return new THREE.Mesh(LAMP.g, m);
  }
  /* ámbar lunar: brillo propio (sin luces: material básico aditivo) */
  var AMB = null;
  function amberMesh() {
    if (!AMB) AMB = { g: new THREE.OctahedronGeometry(0.11, 0), m: new THREE.MeshBasicMaterial({ color: 0xffc040 }), h: new THREE.SphereGeometry(0.34, 8, 6), hm: new THREE.MeshBasicMaterial({ color: 0xffa020, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }) };
    var g = new THREE.Group(), a = new THREE.Mesh(AMB.g, AMB.m), h = new THREE.Mesh(AMB.h, AMB.hm); g.add(a); g.add(h); return g;
  }
  function hasAmber(items) { for (var i = 0; i < items.length; i++) if (items[i].kind === 'amber') return true; return false; }

  /* ---------------------------------------------------------------- estado del botín */
  var L = window.BSLOOT = {
    list: [], obs: [], on: false, _hint: '', opened: 0, total: 0, stats: { weapons: 0, ammo: 0, heal: 0 },
    names: { cofre: 'cofre', caja: 'caja militar', bolsa: 'bolsa del caído' },
    tierN: { comun: '', buena: ' buena', oficial: ' de oficial' }, glow: []
  };
  var SLOT_OF_AMMO = { pistol: 'revolver', rifle: 'rifle', smg: 'smg', shotgun: 'shotgun', mg: 'lmg' };
  L.SLOT_OF_AMMO = SLOT_OF_AMMO;

  function zoneOf(x, z, zones) {
    var best = null, bd = 1e9;
    for (var i = 0; i < zones.length; i++) { var d = hyp(x - zones[i].cx, z - zones[i].cz) / zones[i].r; if (d < bd) { bd = d; best = zones[i]; } }
    return bd < 1.6 ? best : null;
  }
  var DENS = { fortaleza: 1.7, estacion: 1.7, plaza: 1.5, almacenes: 1.3, pescadores: 1.0, carretera: 0.8 };

  function addObstacle(x, z, hw, hd, h) {
    var o = { x: x, z: z, hw: hw, hd: hd, h: h, bsLoot: 1 };
    obstB.push(o); L.obs.push(o); return o;
  }
  function makeContainer(kind, wx, wy, wz, items, ry, zone, tier) {
    var g = geos(kind), grp = new THREE.Group(), body = new THREE.Mesh(g.body, mat()), lid = null, lamp = lampMesh(kind === 'bolsa' ? 'bolsa' : tier);
    grp.add(body);
    if (g.lid) { lid = new THREE.Group(); lid.position.set(0, kind === 'caja' ? 0.62 : 0.42, kind === 'caja' ? 0.4 : 0.29); var lm = new THREE.Mesh(g.lid, mat()); lid.add(lm); grp.add(lid); }
    lamp.position.set(0, (kind === 'caja' ? 0.8 : kind === 'cofre' ? 0.62 : 0.4), 0); grp.add(lamp);
    if (tier === 'oficial' && kind !== 'bolsa') { var tr = new THREE.Mesh(LAMP.g, LMAT[LCOL.oficial]); tr.scale.set(kind === 'caja' ? 15 : 12.6, 0.6, 0.6); tr.position.set(0, kind === 'caja' ? 0.5 : 0.33, kind === 'caja' ? 0.4 : 0.29); grp.add(tr); }
    grp.position.set(wx, wy, wz); grp.rotation.y = ry || 0; scene.add(grp);
    var c = { id: 'c' + L.list.length, kind: kind, tier: tier || 'comun', x: wx, y: wy, z: wz, items: items, opened: false, grp: grp, lid: lid, lamp: lamp, zone: zone || '', ob: null, t: 0, amb: null };
    if (hasAmber(items)) { c.amb = amberMesh(); c.amb.position.set(0, kind === 'caja' ? 1.05 : 0.85, 0); grp.add(c.amb); L.glow.push(c); }
    if (kind !== 'bolsa') c.ob = addObstacle(wx, wz, kind === 'caja' ? 0.62 : 0.5, kind === 'caja' ? 0.46 : 0.34, kind === 'caja' ? 0.8 : 0.5);
    L.list.push(c); return c;
  }
  /* sitio libre y en tierra cerca de (wx,wz) */
  function freeSite(wx, wz, rmin, rmax) {
    for (var k = 0; k < 14; k++) {
      var a = U.rnd() * 6.283, r = rmin + U.rnd() * (rmax - rmin), x = wx + Math.cos(a) * r, z = wz + Math.sin(a) * r;
      if (!U.blocked(x, z, 0.9) && U.landOK(x, z)) return [x, z];
    }
    return null;
  }

  /* construye todos los contenedores del mapa (una vez por partida) */
  L.build = function (rnd) {
    U.rnd = rnd || Math.random; U.init();
    L.clear();
    var br = U.map().br, X = U.X, zones = br.zones, n = 0, i, s, p, tr;
    /* 1. interiores: un cofre por punto de botín (los de la planta alta también: los bots sólo saquean la baja) */
    for (i = 0; i < br.loot_spawn.length; i++) {
      s = br.loot_spawn[i]; var wx = X + s.x, wz = s.z, z = zoneOf(s.x, s.z, zones), dn = z ? (DENS[z.id] || z.dens || 1) : 1;
      if (U.rnd() > 0.88) continue;
      var y = s.y > 1 ? s.y - 0.1 : 0;
      var pos = wx, posz = wz;
      if (U.blocked(wx, wz, 0.5)) { var f = freeSite(wx, wz, 0.6, 1.6); if (!f) continue; pos = f[0]; posz = f[1]; }
      var kind = U.rnd() < 0.16 * dn ? 'arsenal' : 'cofre'; tr = A.rollTier(U.rnd, dn);
      makeContainer(kind === 'arsenal' ? 'caja' : 'cofre', pos, y, posz, A.rollContainer(U.rnd, kind, dn, tr), U.rnd() * 6.283, z ? z.id : '', tr);
      n++;
    }
    /* 2. exteriores: cajas junto a las coberturas, repartidas por zona con densidad */
    var cov = br.cover.slice().sort(function () { return U.rnd() - 0.5; }), out = 0, want = 78, minD = 24;
    for (i = 0; i < cov.length && out < want; i++) {
      p = cov[i]; var zz = zoneOf(p.x, p.z, zones);
      if (!zz) continue;
      if (U.rnd() > (DENS[zz.id] || 1) / 1.9) continue;
      var ok = true;
      for (var j = 0; j < L.list.length; j++) if (hyp(L.list[j].x - (X + p.x), L.list[j].z - p.z) < minD) { ok = false; break; }
      if (!ok) continue;
      var fs = freeSite(X + p.x, p.z, 1.6, 3.2); if (!fs) continue;
      var dens = DENS[zz.id] || zz.dens || 1, ar = U.rnd() < 0.2 * dens; tr = A.rollTier(U.rnd, dens * 0.92);
      makeContainer('caja', fs[0], U.terr(fs[0], fs[1]), fs[1], A.rollContainer(U.rnd, ar ? 'arsenal' : 'cofre', dens, tr), U.rnd() * 6.283, zz.id, tr);
      out++;
    }
    U.navDirty();
    L.total = L.list.length; L.on = true; L.opened = 0;
    return L.total;
  };

  /* botín de un caído: bolsa atada al cuerpo (ref = bot o engendro; ref.bag apunta a ella). Se saquea con USAR / [E] y se abre el panel. */
  L.dropBag = function (wx, wz, inv, ref, y) {
    var items = A.dropOf(inv); if (!items.length) return null;
    var c = makeContainer('bolsa', wx, y != null ? y : U.terr(wx, wz), wz, items, U.rnd() * 6.283, 'bolsa', 'comun');
    c.bag = true; c.ref = ref || null; c.who = ref ? (ref.name || (ref.K && ref.K.n) || '') : ''; c.t0 = (typeof time === 'number' ? time : 0);
    if (ref) ref.bag = c;
    L.total++; return c;
  };
  /* ¿el cuerpo todavía tiene algo para saquear? (bs_bots / bs_aufer no lo retiran mientras sea así) */
  L.lootable = function (ref) { var c = ref && ref.bag; return !!(c && c.items && c.items.length); };
  L.nearest = function (x, z, maxD, y, filter) {
    var best = null, bd = maxD || 3;
    for (var i = 0; i < L.list.length; i++) {
      var c = L.list[i]; if (!c.items.length) continue;
      if (y != null && Math.abs(c.y - y) > 1.8) continue;
      if (filter && !filter(c)) continue;
      var d = hyp(c.x - x, c.z - z); if (d < bd) { bd = d; best = c; }
    }
    return best;
  };
  function openVisual(c) {
    c.opened = true;
    if (c.lid) c.lid.rotation.x = -1.25;
    if (c.lamp) c.lamp.visible = !!c.items.length;
  }

  /* ---------------------------------------------------------------- jugador */
  var HU = { inv: null, base: null, extras: false };
  L.pinv = function () { return HU.inv; };
  L.startPlayer = function () {
    HU.base = JSON.parse(JSON.stringify(P.weapons));
    HU.inv = A.newInv();
    var ids = Object.keys(A.WEAPONS), i;
    for (i = 0; i < ids.length; i++) {
      var w = A.WEAPONS[ids[i]]; if (!w.ammo) continue;
      P.weapons[w.slot] = { mag: 0, max: w.mag, reserve: 0, cd: w.cd, dmg: w.dmg, reload: w.reload, fov: w.kind === 'rifle' ? 4 : w.kind === 'pistol' ? 4 : 1 };
    }
    HU.extras = true; P.cur = 'sword'; P.rel = 0; P.reloading = null; P.grenades = 0; P.pzf = 0; P.pzfOn = false;
  };
  L.endPlayer = function () {
    if (!HU.base) return;
    try {
      for (var k in P.weapons) if (!HU.base[k]) delete P.weapons[k];
      for (k in HU.base) Object.assign(P.weapons[k], HU.base[k]);
    } catch (e) { }
    HU.base = null; HU.inv = null; HU.extras = false;
  };
  function pIn() {           /* P.weapons -> inv (munición viva) */
    var inv = HU.inv, k;
    for (k in SLOT_OF_AMMO) inv.ammo[k] = P.weapons[SLOT_OF_AMMO[k]].reserve;
    for (k in inv.weapons) if (A.WEAPONS[k].ammo) inv.weapons[k].mag = P.weapons[A.WEAPONS[k].slot].mag;
  }
  function pOut() {
    var inv = HU.inv, k;
    for (k in SLOT_OF_AMMO) P.weapons[SLOT_OF_AMMO[k]].reserve = inv.ammo[k];
  }
  L.owned = function (id) { return !!(HU.inv && HU.inv.weapons[id]); };
  L.ownedList = function () { var o = [], ord = ['rifle', 'lmg', 'smg', 'shotgun', 'revolver', 'sword']; for (var i = 0; i < ord.length; i++) if (HU.inv && HU.inv.weapons[ord[i]]) o.push(ord[i]); return o; };
  L.giveItem = function (it) {
    pIn();
    var r = A.pickItem(HU.inv, it);
    if (r.ok && it.kind === 'weapon' && r.equip) {
      var w = A.WEAPONS[it.key], pw = P.weapons[w.slot];
      pw.mag = w.mag; pw.max = w.mag;
      HU.inv.weapons[it.key].mag = w.mag;
      if (P.cur === 'sword' || !L.owned(P.cur)) { P.cur = w.slot; P.rel = 0; P.reloading = null; }
    }
    pOut();
    if (r.ok) {
      if (it.kind === 'weapon') L.stats.weapons++; else if (it.kind === 'ammo') L.stats.ammo++; else if (it.kind === 'armor') L.stats.armor = (L.stats.armor || 0) + 1;
      else if (it.kind === 'amber') { L.stats.amber = (L.stats.amber || 0) + r.amber; try { score += A.AMBER.pts * r.amber; } catch (e) { } U.tone('sine', 880, 1320, 0.3, 0.05); }
      else L.stats.heal++;
    }
    return r;
  };
  /* USAR sobre un contenedor cercano; devuelve true si lo consumió */
  L.usePlayer = function () {
    if (window.SAQUEO && SAQUEO.abierto()) { SAQUEO.cerrar(); return true; }
    var pp = P.g.position, c = L.nearest(pp.x, pp.z, 2.7, pp.y);
    if (!c) {
      var h = HU.inv && HU.inv.heal;
      if (h && P.hp < 100 && (h.botiquin > 0 || h.venda > 0)) { return L.healPlayer(); }
      return false;
    }
    try { if (window.VM32) VM32.use = 0.7; } catch (e0) { }
    if (c.bag && window.SAQUEO) { L.saquear(c); return true; }
    L.takeAll(c);
    if (L.invOn) L.drawInv();
    return true;
  };
  /* toma todo lo que entre de un contenedor (cofres y cajas) */
  L.takeAll = function (c) {
    var msgs = [], left = [], i;
    openVisual(c); if (!c.counted) { c.counted = 1; L.opened++; }
    for (i = 0; i < c.items.length; i++) {
      var r = L.giveItem(c.items[i]);
      if (r.ok) { msgs.push(r.msg); if (r.old && r.old.dur > 1) { var oi = A.mkItem('armor', r.armor, 1, r.old.q); oi.dur = r.old.dur; left.push(oi); } } else left.push(c.items[i]);
    }
    c.items = left;
    if (c.lamp) c.lamp.visible = !!left.length;
    if (c.amb && !hasAmber(left)) { c.grp.remove(c.amb); c.amb = null; }
    if (msgs.length) { U.feed('Recogido' + (c.tier && c.tier !== 'comun' ? ' (' + L.tierN[c.tier].trim() + ')' : '') + ': ' + msgs.join(' · ')); U.tone('square', 520, 420, 0.06, 0.04); }
    else if (left.length) U.say('No podés llevar más de eso.', 1.8);
    if (c.bag && !left.length) c.grp.visible = false;
    return msgs.length;
  };
  /* panel de saqueo de una bolsa de caído: cada ítem con TOMAR, TOMAR TODO y CERRAR */
  L.saquear = function (c) {
    openVisual(c); if (!c.counted) { c.counted = 1; L.opened++; }
    L.looting = c; L.stats.loots = (L.stats.loots || 0) + 1;
    SAQUEO.abrir({
      titulo: 'SAQUEAR · ' + (c.who || 'caído').toUpperCase(), sub: 'Armas, munición, curas y blindaje · lo que no te entra queda acá',
      filas: function () {
        return c.items.map(function (it) {
          var q = it.q && it.q !== 'comun' ? A.qName(it.q) : '';
          return { t: A.itemName(it), col: it.kind === 'weapon' || it.kind === 'armor' ? (A.QCOL[it.q] || '#e8dcc0') : it.kind === 'heal' ? '#9fe0a0' : it.kind === 'amber' ? '#f2b640' : '#e8dcc0', nota: it.kind === 'weapon' && L.owned(it.key) ? 'ya la tenés' : '' };
        });
      },
      tomar: function (i) { takeOne(c, i); },
      todo: function () { L.takeAll(c); if (!c.items.length) { U.tone('square', 520, 420, 0.06, 0.04); } },
      alCerrar: function () { L.looting = null; if (c.lamp) c.lamp.visible = !!c.items.length; if (!c.items.length) c.grp.visible = false; if (L.invOn) L.drawInv(); },
      o: { g: { position: { x: c.x, z: c.z } } }
    });
  };
  function takeOne(c, i) {
    var it = c.items[i]; if (!it) return;
    var r = L.giveItem(it);
    if (r.ok) {
      c.items.splice(i, 1);
      if (r.old && r.old.dur > 1) { var oi = A.mkItem('armor', r.armor, 1, r.old.q); oi.dur = r.old.dur; c.items.push(oi); }
      U.feed('Saqueaste: ' + r.msg); U.tone('square', 520, 420, 0.06, 0.04);
    } else U.say(r.msg || 'No podés llevar más de eso.', 1.6);
    if (c.lamp) c.lamp.visible = !!c.items.length;
  }
  /* curación con tiempo de uso: venda 2,4 s, botiquín 5 s; disparar o recibir daño la interrumpe */
  L.heal = null;
  L.healPlayer = function (pref) {
    if (L.heal) { L.cancelHeal('Curación cancelada'); return true; }
    var h = HU.inv.heal, key = pref && h[pref] > 0 ? pref : (P.hp <= 60 && h.botiquin > 0) ? 'botiquin' : h.venda > 0 ? 'venda' : h.botiquin > 0 ? 'botiquin' : null;
    if (!key || P.hp >= 100) return false;
    L.heal = { key: key, t: 0, T: A.HEAL[key].t };
    U.tone('triangle', 300, 340, 0.2, 0.03); U.say((key === 'venda' ? 'Vendándote…' : 'Usando el botiquín…'), 1.2);
    healBar(true);
    return true;
  };
  L.cancelHeal = function (why) {
    if (!L.heal) return; L.heal = null; healBar(false); if (why) U.say(why, 1.2);
  };
  function healDone() {
    var key = L.heal.key, h = HU.inv.heal; L.heal = null; healBar(false);
    if (!(h[key] > 0)) return;
    h[key]--; P.hp = Math.min(100, P.hp + A.HEAL[key].hp);
    U.feed('Usaste ' + A.HEAL[key].n.toLowerCase() + ' (+' + A.HEAL[key].hp + ' PS)'); U.tone('sine', 380, 640, 0.25, 0.05);
    if (L.invOn) L.drawInv();
  }
  function healBar(on) {
    var e = U.el('bsHeal');
    if (!e && on) { e = document.createElement('div'); e.id = 'bsHeal'; e.style.cssText = 'position:fixed;left:50%;top:62%;transform:translateX(-50%);width:220px;z-index:30;pointer-events:none;font:13px Georgia,serif;letter-spacing:2px;color:#f3e6c4;text-align:center;text-shadow:0 2px 4px #000'; e.innerHTML = '<div id="bsHealT"></div><div style="height:7px;border:1px solid #c8a860;background:#0008;margin-top:4px"><div id="bsHealF" style="height:100%;width:0;background:linear-gradient(90deg,#8ad07a,#e8e090)"></div></div>'; document.body.appendChild(e); }
    if (e) e.style.display = on ? 'block' : 'none';
  }

  /* ---------------------------------------------------------------- tick: prompt y lámparas */
  var pt = 0, gt = 0;
  L.tick = function (dt, showPrompt) {
    if (!L.on) return;
    if (L.heal) {
      if (!showPrompt || P.hp <= 0) L.cancelHeal(null);
      else {
        L.heal.t += dt; var f = Math.min(1, L.heal.t / L.heal.T), fe = U.el('bsHealF'), te = U.el('bsHealT');
        if (fe) fe.style.width = Math.round(f * 100) + '%';
        if (te) { var tt = (L.heal.key === 'venda' ? 'VENDAJES ' : 'BOTIQUÍN ') + (L.heal.T - L.heal.t).toFixed(1) + ' s'; if (te.textContent !== tt) te.textContent = tt; }
        if (f >= 1) healDone();
      }
    }
    gt += dt;
    for (var gi = 0; gi < L.glow.length; gi++) { var gc = L.glow[gi]; if (gc.amb) { gc.amb.rotation.y += dt * 1.6; gc.amb.children[1].scale.setScalar(1 + Math.sin(gt * 3 + gi) * 0.18); } }
    pt -= dt;
    if (pt <= 0) {
      pt = 0.12;
      var pp = P.g.position, txt = '';
      if (showPrompt && !L.looting) {
        var c = L.nearest(pp.x, pp.z, 2.7, pp.y);
        if (c && c.bag) txt = '[E] Saquear' + (c.who ? ' · ' + c.who : '') + ' (' + c.items.length + ')';
        else if (c) txt = '[E] USAR · ' + (c.items.length ? 'abrir ' : 'vacío: ') + L.names[c.kind] + (c.kind !== 'bolsa' ? L.tierN[c.tier] || '' : '') + (c.amb ? ' · ámbar' : '');
        else if (L.heal) txt = '[E] cancelar la curación';
        else if (HU.inv && P.hp < 100 && (HU.inv.heal.botiquin || HU.inv.heal.venda)) txt = '[E] USAR · curarte (' + (HU.inv.heal.botiquin + HU.inv.heal.venda) + ')';
        if (!txt && L.extraHint) txt = L.extraHint;
      }
      L._hint = txt;
    }
    var el = U.el('pr'); if (el && el.textContent !== L._hint) el.textContent = L._hint;   /* el motor base lo reescribe en cada cuadro */
  };
  L.hudAmmo = function () {
    var el = U.el('ammo'); if (!el || !HU.inv) return;
    var cur = P.cur, w = P.weapons[cur], def = A.WEAPONS[cur], txt;
    if (cur === 'sword' || !w) txt = 'SABLE DE ABORDAJE';
    else txt = def.n.toUpperCase() + (L.wq(cur) !== 'comun' ? ' ' + A.qName(L.wq(cur)).toUpperCase() : '') + (P.rel > 0 ? ' · RECARGANDO' : ' · ' + w.mag + ' / ' + w.reserve);
    var hh = HU.inv.heal, ar = HU.inv.arm; txt += ' · GRAN ' + (P.grenades | 0) + (hh.botiquin + hh.venda ? ' · MED ' + (hh.botiquin + hh.venda) : '');
    if (ar && (ar.casco || ar.chaleco)) txt += ' · BLIND ' + (ar.casco ? Math.round(ar.casco.dur) : '–') + '/' + (ar.chaleco ? Math.round(ar.chaleco.dur) : '–');
    if (HU.inv.amber) txt += ' · ÁMBAR ' + HU.inv.amber;
    if (el.textContent !== txt) el.textContent = txt;
    var gc = U.el('gc'); if (gc) gc.textContent = 'GRANADAS · ' + (P.grenades | 0);
  };

  L.clear = function () {
    L.cancelHeal(null); L.closeInv(); L.glow.length = 0; L.extraHint = ''; L.looting = null; try { if (window.SAQUEO && SAQUEO.abierto()) SAQUEO.cerrar(); } catch (e0) { }
    for (var i = 0; i < L.list.length; i++) { var c = L.list[i]; try { scene.remove(c.grp); } catch (e) { } }
    for (i = 0; i < L.obs.length; i++) { var k = obstB.indexOf(L.obs[i]); if (k >= 0) obstB.splice(k, 1); }
    L.list.length = 0; L.obs.length = 0; L.on = false; L.total = 0; L.opened = 0; L._hint = '';
    L.stats = { weapons: 0, ammo: 0, heal: 0 };
    U.navDirty();
  };
  /* ---------------------------------------------------------------- calidad del arma del jugador */
  L.wq = function (wid) { var w = HU.inv && HU.inv.weapons[wid]; return w ? w.q || 'comun' : 'comun'; };
  L.amber = function () { return HU.inv ? HU.inv.amber || 0 : 0; };

  /* ---------------------------------------------------------------- MOCHILA (panel de inventario)
     Botón «MOCHILA» en el HUD y teclas I / Tab. No pausa la partida: es un battle royale. */
  var ICSS = '#bsInvB{position:fixed;left:16px;top:388px;z-index:26;display:none;padding:9px 14px;font:bold 13px Georgia,serif;letter-spacing:3px;color:#1c1408;background:linear-gradient(#e8c060,#b8862a);border:2px solid #fff0b8;border-radius:7px;box-shadow:0 0 12px #000a;touch-action:none;pointer-events:auto}' +
    '#bsInv{position:fixed;inset:0;z-index:10030;display:none;align-items:center;justify-content:center;background:rgba(6,4,3,.55);font-family:Georgia,serif;color:#f1e4c0;pointer-events:auto}' +
    '#bsInv .c{width:min(860px,96vw);max-height:92vh;overflow:auto;border:2px solid #8a6a2a;background:#17110aee;padding:14px 18px;box-shadow:0 0 30px #000;display:grid;grid-template-columns:1fr 250px;gap:14px}' +
    '#bsInv h2{margin:0 0 6px;font-size:18px;letter-spacing:4px;color:#ffd98a}#bsInv h3{margin:10px 0 4px;font-size:13px;letter-spacing:3px;color:#c8a860;border-bottom:1px solid #4a3a1a}' +
    '#bsInv .r{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:14px;padding:3px 0;border-bottom:1px dotted #3a2e18}' +
    '#bsInv .r small{color:#b8a880}#bsInv button{font:bold 12px Georgia,serif;letter-spacing:2px;padding:6px 10px;background:#3a2a14;color:#f1e4c0;border:1px solid #8a6a2a;border-radius:4px}' +
    '#bsInv button.on{background:#8a6a2a;color:#1c1408}#bsInv .bar{height:6px;width:110px;background:#0008;border:1px solid #6a5a3a}#bsInv .bar i{display:block;height:100%;background:#9ab8d0}' +
    '#bsInv canvas{position:static!important;inset:auto!important;width:100%!important;height:auto!important;display:block;border:2px solid #7a5a2a;border-radius:4px;background:#c9b98e}#bsInv .x{position:absolute;right:8px;top:6px}' +
    '@media (max-width:640px){#bsInv .c{grid-template-columns:1fr}}';
  function mkInv() {
    if (U.el('bsInv')) return;
    var st = document.createElement('style'); st.textContent = ICSS; document.head.appendChild(st);
    var b = document.createElement('button'); b.id = 'bsInvB'; b.type = 'button'; b.textContent = 'MOCHILA'; document.body.appendChild(b);
    var f = function (e) { e.preventDefault(); e.stopPropagation(); L.toggleInv(); };
    b.addEventListener('click', f); b.addEventListener('touchstart', f, { passive: false });
    var d = document.createElement('div'); d.id = 'bsInv'; d.innerHTML = '<div class="c" style="position:relative"><div id="bsInvL"></div><div><h2>MAPA</h2><canvas id="bsInvM" width="250" height="250"></canvas><div id="bsInvMs" style="font-size:12px;color:#c8b890;margin-top:4px"></div></div></div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) {
      var t = e.target; if (t === d) { L.closeInv(); return; }
      var a = t.getAttribute && t.getAttribute('data-a'); if (!a) return;
      e.preventDefault(); e.stopPropagation();
      if (a === 'close') L.closeInv();
      else if (a.indexOf('w:') === 0) { var wid = a.slice(2); if (L.owned(wid) && window.BSM && BSM.groundOK()) { P.cur = wid; P.rel = 0; P.reloading = null; U.say(A.WEAPONS[wid].n, 1.2); } L.drawInv(); }
      else if (a.indexOf('h:') === 0) { if (window.BSM && BSM.groundOK()) { if (L.heal) L.cancelHeal('Curación cancelada'); else if (!L.healPlayer(a.slice(2))) U.say('No hace falta.', 1); } L.drawInv(); }
    });
    addEventListener('keydown', function (e) {
      if (!window.BSM || !BSM.on) return;
      if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); L.toggleInv(); }
      else if (e.code === 'Escape' && L.invOn) { L.closeInv(); }
    });
  }
  L.invOn = false;
  L.showInvButton = function (on) { mkInv(); var b = U.el('bsInvB'); if (b) b.style.display = on ? 'block' : 'none'; if (!on && L.invOn) L.closeInv(); };
  L.toggleInv = function () { if (L.invOn) L.closeInv(); else L.openInv(); };
  L.openInv = function () {
    if (!HU.inv || !window.BSM || !BSM.on) return;
    mkInv(); L.invOn = true; U.el('bsInv').style.display = 'flex'; L.drawInv();
    try { if (typeof V16 !== 'undefined') V16.hadLock = false; document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
    try { firing = false; } catch (e2) { }
  };
  L.closeInv = function () {
    if (!L.invOn) return; L.invOn = false; var d = U.el('bsInv'); if (d) d.style.display = 'none';
    try { if (window.BSM && BSM.on && rend && rend.domElement && rend.domElement.requestPointerLock && !('ontouchstart' in window)) rend.domElement.requestPointerLock(); } catch (e) { }
  };
  function bar(v, mx, col) { return '<span class="bar"><i style="width:' + Math.round(100 * Math.max(0, Math.min(1, v / mx))) + '%;background:' + (col || '#9ab8d0') + '"></i></span>'; }
  L.drawInv = function () {
    var el = U.el('bsInvL'); if (!el || !HU.inv) return;
    var inv = HU.inv, h = '', k, i;
    pIn();
    h += '<button class="x" data-a="close" type="button">CERRAR ✕</button><h2>MOCHILA</h2>';
    h += '<div class="r"><span>Salud</span><span>' + bar(P.hp, 100, '#c85a4a') + ' ' + Math.round(P.hp) + '</span></div>';
    h += '<h3>ARMAS</h3>';
    var ord = ['rifle', 'lmg', 'smg', 'shotgun', 'revolver', 'sword'];
    for (i = 0; i < ord.length; i++) {
      k = ord[i]; var w = inv.weapons[k]; if (!w) continue;
      var d = A.WEAPONS[k], q = w.q || 'comun', pw = P.weapons[d.slot];
      h += '<div class="r"><span style="color:' + A.QCOL[q] + '">' + d.n + ' <small>· ' + A.qName(q) + (q !== 'comun' ? ' (+' + Math.round((A.QUALITY[q].dmgMul - 1) * 100) + '% daño)' : '') + '</small></span><span><small>' + (d.ammo ? (pw ? pw.mag : 0) + ' / ' + (pw ? pw.reserve : 0) : 'cuerpo a cuerpo') + '</small> <button type="button" data-a="w:' + k + '" class="' + (P.cur === k ? 'on' : '') + '">' + (P.cur === k ? 'EN MANO' : 'EMPUÑAR') + '</button></span></div>';
    }
    h += '<h3>BLINDAJE</h3>';
    for (k in A.ARMOR) {
      var a = inv.arm && inv.arm[k];
      h += '<div class="r"><span' + (a ? ' style="color:' + A.QCOL[a.q] + '"' : '') + '>' + A.ARMOR[k].n + (a ? ' <small>· ' + A.qName(a.q) + ' · absorbe ' + Math.round(A.ARMOR[k].red * 100) + '%' + (k === 'casco' ? ' en la cabeza' : ' en el cuerpo') + '</small>' : ' <small>· sin pieza</small>') + '</span><span>' + (a ? bar(a.dur, a.max) + ' ' + Math.round(a.dur) : '') + '</span></div>';
    }
    h += '<h3>CURACIÓN</h3>';
    for (k in A.HEAL) {
      var n = inv.heal[k] || 0;
      h += '<div class="r"><span>' + A.HEAL[k].n + ' ×' + n + ' <small>· +' + A.HEAL[k].hp + ' PS en ' + A.HEAL[k].t + ' s</small></span><span>' + (n ? '<button type="button" data-a="h:' + k + '">' + (L.heal && L.heal.key === k ? 'CANCELAR' : 'USAR') + '</button>' : '') + '</span></div>';
    }
    h += '<h3>MUNICIÓN</h3>';
    for (k in A.AMMO) h += '<div class="r"><span>' + A.AMMO[k].n + '</span><span>' + (inv.ammo[k] || 0) + ' <small>/ ' + A.AMMO[k].max + '</small></span></div>';
    h += '<h3>ÁMBAR LUNAR</h3><div class="r"><span style="color:#f2b640">' + (inv.amber || 0) + ' piezas <small>· ' + (inv.amber || 0) * A.AMBER.pts + ' puntos · brilla y atrae a los engendros</small></span></div>';
    if (L.invExtra) { try { h += L.invExtra(); } catch (e) { } }
    el.innerHTML = h;
    drawInvMap();
  };
  function drawInvMap() {
    var cv = U.el('bsInvM'); if (!cv) return;
    var c = cv.getContext('2d'), W = cv.width, H = cv.height, G = U.geo(), mp = G.map, m = U.map(), br = m && m.br, i;
    var sx = W / (mp.x1 - mp.x0), sz = H / (mp.z1 - mp.z0), s = Math.min(sx, sz);
    var X = function (x) { return (x - mp.x0) * s + (W - (mp.x1 - mp.x0) * s) / 2; }, Y = function (z) { return (z - mp.z0) * s + (H - (mp.z1 - mp.z0) * s) / 2; };
    c.fillStyle = '#c9b98e'; c.fillRect(0, 0, W, H);
    try {
      if (br.bounds.coast && br.bounds.coast.length) { var co = br.bounds.coast; c.fillStyle = '#6f8aa0'; c.beginPath(); c.moveTo(0, H); c.lineTo(X(co[0][0]), Y(co[0][1])); for (i = 1; i < co.length; i++) c.lineTo(X(co[i][0]), Y(co[i][1])); c.lineTo(W, Y(co[co.length - 1][1])); c.lineTo(W, H); c.closePath(); c.fill(); }
      var cn = br.bounds.canal; if (cn && cn.x0 < 1e8) { c.fillStyle = '#6f8aa0'; c.fillRect(X(cn.x0), Y(cn.z0), (cn.x1 - cn.x0) * s, (cn.z1 - cn.z0) * s); }
      if (br.bounds.river) { var rv = br.bounds.river; c.fillStyle = '#6f8aa0'; c.fillRect(X(rv.x0), Y(rv.z0), (rv.x1 - rv.x0) * s, (rv.z1 - rv.z0) * s); }
      c.font = '9px Georgia'; c.textAlign = 'center';
      for (i = 0; i < br.zones.length; i++) { var zz = br.zones[i]; c.fillStyle = '#7a5a2a55'; c.beginPath(); c.arc(X(zz.cx), Y(zz.cz), zz.r * s, 0, 6.283); c.fill(); c.fillStyle = '#2a1a08'; c.fillText(zz.short || zz.name, X(zz.cx), Y(zz.cz) + 3); }
    } catch (e) { }
    var F = window.BSFR && BSFR.on ? BSFR : null, Bz = window.BSBOT ? BSBOT.zone : null;
    if (F) {
      c.fillStyle = 'rgba(90,30,120,.35)'; c.beginPath(); c.rect(0, 0, W, H); c.arc(X(F.cur.cx), Y(F.cur.cz), Math.max(1, F.cur.r * s), 0, 6.283, true); c.fill();
      c.strokeStyle = '#a040e0'; c.lineWidth = 2; c.beginPath(); c.arc(X(F.cur.cx), Y(F.cur.cz), Math.max(1, F.cur.r * s), 0, 6.283); c.stroke();
      c.strokeStyle = '#ffffff'; c.setLineDash([4, 3]); c.lineWidth = 1.5; c.beginPath(); c.arc(X(F.next.cx), Y(F.next.cz), Math.max(1, F.next.r * s), 0, 6.283); c.stroke(); c.setLineDash([]);
    } else if (Bz) { c.strokeStyle = '#a040e0'; c.lineWidth = 2; c.beginPath(); c.arc(X(Bz.cx), Y(Bz.cz), Bz.r * s, 0, 6.283); c.stroke(); }
    if (L.mapExtra) { try { L.mapExtra(c, X, Y, s); } catch (e2) { } }
    var pp = P.g.position, px = X(pp.x - U.X), py = Y(pp.z);
    c.save(); c.translate(px, py); c.rotate(-yaw); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.beginPath(); c.moveTo(0, -7); c.lineTo(5, 5); c.lineTo(-5, 5); c.closePath(); c.fill(); c.stroke(); c.restore();
    c.strokeStyle = '#5a3a14'; c.lineWidth = 2; c.strokeRect(0, 0, W, H);
    var ms = U.el('bsInvMs'); if (ms) ms.textContent = F ? F.status() : '';
  }
  L.disposeGeo = function () { /* geometrías cacheadas: se reutilizan entre partidas */ };
})();
