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
  var U = window.BSU = {
    X: 0, rnd: Math.random,
    init: function () { U.X = window.VARESK21 ? VARESK21.X21 : 0; },
    gx: function (x) { return U.X + x; },
    lx: function (x) { return x - U.X; },
    terr: function (wx, wz) { try { return VARESK21.vfl(wx - U.X, wz); } catch (e) { return 0; } },
    landOK: function (wx, wz) { try { return VARESK21.landOK(wx - U.X, wz); } catch (e) { return true; } },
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
  function lampMesh() {
    if (!LAMP) LAMP = { g: new THREE.BoxGeometry(0.07, 0.07, 0.07), m: new THREE.MeshBasicMaterial({ color: 0xffb54a }) };
    return new THREE.Mesh(LAMP.g, LAMP.m);
  }

  /* ---------------------------------------------------------------- estado del botín */
  var L = window.BSLOOT = {
    list: [], obs: [], on: false, _hint: '', opened: 0, total: 0, stats: { weapons: 0, ammo: 0, heal: 0 },
    names: { cofre: 'cofre', caja: 'caja militar', bolsa: 'bolsa del caído' }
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
  function makeContainer(kind, wx, wy, wz, items, ry, zone) {
    var g = geos(kind), grp = new THREE.Group(), body = new THREE.Mesh(g.body, mat()), lid = null, lamp = lampMesh();
    grp.add(body);
    if (g.lid) { lid = new THREE.Group(); lid.position.set(0, kind === 'caja' ? 0.62 : 0.42, kind === 'caja' ? 0.4 : 0.29); var lm = new THREE.Mesh(g.lid, mat()); lid.add(lm); grp.add(lid); }
    lamp.position.set(0, (kind === 'caja' ? 0.8 : kind === 'cofre' ? 0.62 : 0.4), 0); grp.add(lamp);
    grp.position.set(wx, wy, wz); grp.rotation.y = ry || 0; scene.add(grp);
    var c = { id: 'c' + L.list.length, kind: kind, x: wx, y: wy, z: wz, items: items, opened: false, grp: grp, lid: lid, lamp: lamp, zone: zone || '', ob: null, t: 0 };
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
    var br = VARESK21.br, X = U.X, zones = br.zones, n = 0, i, s, p;
    /* 1. interiores: un cofre por punto de botín (los de la planta alta también: los bots sólo saquean la baja) */
    for (i = 0; i < br.loot_spawn.length; i++) {
      s = br.loot_spawn[i]; var wx = X + s.x, wz = s.z, z = zoneOf(s.x, s.z, zones), dn = z ? (DENS[z.id] || 1) : 1;
      if (U.rnd() > 0.88) continue;
      var y = s.y > 1 ? s.y - 0.1 : 0;
      var pos = wx, posz = wz;
      if (U.blocked(wx, wz, 0.5)) { var f = freeSite(wx, wz, 0.6, 1.6); if (!f) continue; pos = f[0]; posz = f[1]; }
      var kind = U.rnd() < 0.16 * dn ? 'arsenal' : 'cofre';
      makeContainer(kind === 'arsenal' ? 'caja' : 'cofre', pos, y, posz, A.rollContainer(U.rnd, kind, dn), U.rnd() * 6.283, z ? z.id : '');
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
      var dens = DENS[zz.id] || 1, ar = U.rnd() < 0.2 * dens;
      makeContainer('caja', fs[0], U.terr(fs[0], fs[1]), fs[1], A.rollContainer(U.rnd, ar ? 'arsenal' : 'cofre', dens), U.rnd() * 6.283, zz.id);
      out++;
    }
    U.navDirty();
    L.total = L.list.length; L.on = true; L.opened = 0;
    return L.total;
  };

  /* bolsa que suelta un caído */
  L.dropBag = function (wx, wz, inv) {
    var items = A.dropOf(inv); if (!items.length) return null;
    var c = makeContainer('bolsa', wx, U.terr(wx, wz), wz, items, U.rnd() * 6.283, 'bolsa');
    c.bag = true; L.total++; return c;
  };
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
    if (r.ok) { if (it.kind === 'weapon') L.stats.weapons++; else if (it.kind === 'ammo') L.stats.ammo++; else L.stats.heal++; }
    return r;
  };
  /* USAR sobre un contenedor cercano; devuelve true si lo consumió */
  L.usePlayer = function () {
    var pp = P.g.position, c = L.nearest(pp.x, pp.z, 2.7, pp.y);
    if (!c) {
      var h = HU.inv && HU.inv.heal;
      if (h && P.hp < 100 && (h.botiquin > 0 || h.venda > 0)) { return L.healPlayer(); }
      return false;
    }
    var msgs = [], left = [], i;
    openVisual(c); if (!c.counted) { c.counted = 1; L.opened++; }
    for (i = 0; i < c.items.length; i++) {
      var r = L.giveItem(c.items[i]);
      if (r.ok) msgs.push(r.msg); else left.push(c.items[i]);
    }
    c.items = left;
    if (c.lamp) c.lamp.visible = !!left.length;
    if (msgs.length) { U.feed('Recogido: ' + msgs.join(' · ')); U.tone('square', 520, 420, 0.06, 0.04); }
    else if (left.length) U.say('No podés llevar más de eso.', 1.8);
    return true;
  };
  L.healPlayer = function () {
    var h = HU.inv.heal, key = h.botiquin > 0 ? 'botiquin' : h.venda > 0 ? 'venda' : null;
    if (!key) return false;
    h[key]--; P.hp = Math.min(100, P.hp + A.HEAL[key].hp);
    U.feed('Usaste ' + A.HEAL[key].n.toLowerCase() + ' (+' + A.HEAL[key].hp + ' PS)'); U.tone('sine', 380, 640, 0.25, 0.05);
    return true;
  };

  /* ---------------------------------------------------------------- tick: prompt y lámparas */
  var pt = 0;
  L.tick = function (dt, showPrompt) {
    if (!L.on) return;
    pt -= dt;
    if (pt <= 0) {
      pt = 0.12;
      var pp = P.g.position, txt = '';
      if (showPrompt) {
        var c = L.nearest(pp.x, pp.z, 2.7, pp.y);
        if (c) txt = '[E] USAR · ' + (c.items.length ? 'abrir ' : 'vacío: ') + L.names[c.kind];
        else if (HU.inv && P.hp < 100 && (HU.inv.heal.botiquin || HU.inv.heal.venda)) txt = '[E] USAR · curarte (' + (HU.inv.heal.botiquin + HU.inv.heal.venda) + ')';
      }
      L._hint = txt;
    }
    var el = U.el('pr'); if (el && el.textContent !== L._hint) el.textContent = L._hint;   /* el motor base lo reescribe en cada cuadro */
  };
  L.hudAmmo = function () {
    var el = U.el('ammo'); if (!el || !HU.inv) return;
    var cur = P.cur, w = P.weapons[cur], def = A.WEAPONS[cur], txt;
    if (cur === 'sword' || !w) txt = 'SABLE DE ABORDAJE';
    else txt = def.n.toUpperCase() + (P.rel > 0 ? ' · RECARGANDO' : ' · ' + w.mag + ' / ' + w.reserve);
    var hh = HU.inv.heal; txt += ' · GRAN ' + (P.grenades | 0) + (hh.botiquin + hh.venda ? ' · MED ' + (hh.botiquin + hh.venda) : '');
    if (el.textContent !== txt) el.textContent = txt;
    var gc = U.el('gc'); if (gc) gc.textContent = 'GRANADAS · ' + (P.grenades | 0);
  };

  L.clear = function () {
    for (var i = 0; i < L.list.length; i++) { var c = L.list[i]; try { scene.remove(c.grp); } catch (e) { } }
    for (i = 0; i < L.obs.length; i++) { var k = obstB.indexOf(L.obs[i]); if (k >= 0) obstB.splice(k, 1); }
    L.list.length = 0; L.obs.length = 0; L.on = false; L.total = 0; L.opened = 0; L._hint = '';
    L.stats = { weapons: 0, ammo: 0, heal: 0 };
    U.navDirty();
  };
  L.disposeGeo = function () { /* geometrías cacheadas: se reutilizan entre partidas */ };
})();
