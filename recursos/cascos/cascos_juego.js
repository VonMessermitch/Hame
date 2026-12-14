/* =====================================================================================
   cascos_juego · reemplazo de los cascos procedurales por los de CASCOS_GW (Great War helmets)
     · Eisenmark (campamento, fiordo, tropas v50 «std»/«sturm»)  → Stahlhelm 'eisenmark'
     · Veyrn (v32 y v38)                                         → Stahlhelm 'veyrn' (marina: acero naval)
     · Volskaya 1938, casco M22                                  → Adrian 'volskaya' (verde, escarapela)
     · Zheng-Hua, infantería de marina del fiordo (nivel 15)     → Brodie 'zhenghua' (estrella roja)
     · Capítulos I–IX (Nilo), casco «helm» genérico              → Brodie 'nilo' (verdoso)
   Va después de src/v16…v38 y de v50 (envuelve funciones globales). Si el GLB todavía no cargó o falló,
   todo queda como antes: cada envoltura mira CASCOS_GW.listo en el momento de vestir al soldado.
   ===================================================================================== */
(function (g) {
  'use strict';
  const C = g.CASCOS_GW, T = g.THREE; if (!C || !T || g.CASCOS_JUEGO) return;
  const J = g.CASCOS_JUEGO = { n: { eisenmark: 0, veyrn: 0, volskaya: 0, zhenghua: 0, nilo: 0 }, err: null };
  C.cargar();
  const ok = () => C.listo;
  let sd = 1; const semilla = () => (sd = (sd % 4) + 1);          // cuatro variantes de pintura por facción: comparten geometría
  function poner(hd, f, o) {
    try { const m = C.poner(hd, f, Object.assign({ semilla: semilla() }, o || {})); if (m) { m.name = 'cascoGW'; m.userData.cgw = 1; J.n[typeof f === 'string' ? f : f.id || 'otro'] = (J.n[typeof f === 'string' ? f : f.id] || 0) + 1; } return m; }
    catch (e) { J.err = e.message; return null; }
  }
  const pal = (k, base) => base == null ? k : Object.assign({ id: k }, C.PALETAS[k], { base });
  const lv = () => (typeof level !== 'undefined' ? level : 0);
  const has = (n) => typeof g[n] === 'function';
  /* colores de casco de Eisenmark que usa el motor (campamento, marinos del fiordo, v50) */
  const EIS = new Set([0x3a4148]);
  if (typeof NAVY28 !== 'undefined') EIS.add(NAVY28.helm);

  /* ---------- mkSoldier: Nilo (cap. I–IX) y Eisenmark ---------- */
  if (has('mkSoldier')) {
    const o0 = g.mkSoldier;
    g.mkSoldier = function (o) {
      o = o || {};
      let f = null;
      if (ok() && (o.hat || 'helm') === 'helm') {
        if (EIS.has(o.hatC)) f = (typeof NAVY28 !== 'undefined' && o.hatC === NAVY28.helm) ? pal('eisenmark', 0x464e56) : 'eisenmark';
        else if (lv() >= 1 && lv() <= 9) f = 'nilo';
      }
      if (!f) return o0.apply(this, arguments);
      const s = o0.call(this, Object.assign({}, o, { hat: 'none' }));
      const hd = s && s.userData && s.userData.hd;
      if (hd) { poner(hd, f); s.userData.cgw = 1; }
      return s;
    };
  }
  /* gear20 dibuja otra vez el ala del casco cuando recibe helm: en los soldados con casco GW se omite */
  if (has('gear20')) {
    const o0 = g.gear20;
    g.gear20 = function (gg, o) { if (gg && gg.userData && gg.userData.cgw && o && o.helm !== undefined) o = Object.assign({}, o, { helm: undefined }); return o0.call(this, gg, o); };
  }

  /* la gorra de plato del soldado base de sp13 (banda, plato y chapa: cajas sueltas del hd por encima de y=0,3) queda bajo el casco y la chapa asoma */
  function sinGorra(hd) { for (const c of hd.children.slice()) if (c.isMesh && c.geometry && c.geometry.type === 'BoxGeometry' && c.position.y >= .3 && !c.u27) hd.remove(c); }
  /* ---------- Zheng-Hua (nivel 15): el casco u27 de prg13/helm27 pasa a Brodie con estrella ---------- */
  if (has('sp28')) {
    const o0 = g.sp28;
    g.sp28 = function () {
      const e = o0.apply(this, arguments);
      try {
        const hd = ok() && e && e.g && e.g.userData.hd;
        if (hd) {
          const viejos = hd.children.filter((c) => c.isMesh && c.u27);
          if (viejos.length) { for (const c of viejos) hd.remove(c); sinGorra(hd); poner(hd, 'zhenghua'); }
        }
      } catch (er) { J.err = er.message; }
      return e;
    };
  }

  /* ---------- casco naval de v30 (marineHelm30): lo usan los infantes de marina de Eisenmark (ssh29, fiordo y Taikin)
     y los de Zheng-Hua (zhKit30). Dentro de zhKit30 va el Brodie con estrella; fuera, el Stahlhelm naval de Eisenmark
     (con cruz roja en los sanitarios) ---------- */
  let enZH = 0;
  if (has('marineHelm30')) {
    const o0 = g.marineHelm30;
    g.marineHelm30 = function (hd, col, crossOn) {
      if (!ok() || !hd) return o0.apply(this, arguments);
      if (hd.children.some((c) => c.userData && c.userData.cgw)) return;           // ya tiene casco GW
      if (enZH) return poner(hd, 'zhenghua');
      return poner(hd, crossOn ? Object.assign({ id: 'eisenmark' }, C.PALETAS.eisenmark, { base: 0x464e56, insignia: 'cruz', ins: 0xb01e1e, ins2: 0xf2f2ee })
        : pal('eisenmark', 0x464e56));
    };
  }
  if (has('zhKit30')) {
    const o0 = g.zhKit30;
    g.zhKit30 = function (e, kind) {
      const hd = e && e.g && e.g.userData.hd; if (!ok() || !hd) return o0.apply(this, arguments);
      if (kind === 'recon') { for (const c of hd.children.slice()) if (c.userData && c.userData.cgw) hd.remove(c); return o0.apply(this, arguments); }   // el explorador lleva gorra
      sinGorra(hd); const antes = new Set(hd.children); enZH++;
      let r; try { r = o0.apply(this, arguments); } finally { enZH--; }
      /* la estrella vieja (caja roja horneada en una malla VCM aparte, al frente de la copa vieja) sobra: el Brodie trae la suya */
      for (const c of hd.children.slice()) {
        if (antes.has(c) || !c.isMesh || c.userData.cgw || !c.geometry || c.geometry.attributes.position.count > 24) continue;
        c.geometry.computeBoundingBox(); const ce = c.geometry.boundingBox.getCenter(new T.Vector3());
        if (Math.abs(ce.y - .39) < .03 && Math.abs(ce.z - .258) < .03) hd.remove(c);
      }
      return r;
    };
  }

  /* ---------- Veyrn v32: el casco horneado en el hueso hd se reemplaza ---------- */
  if (has('lookEL32') && has('partEL32') && has('veyrn32')) {
    let ultimo = null;
    const l0 = g.lookEL32, p0 = g.partEL32, v0 = g.veyrn32;
    /* L.gw entra en la clave de la caché de bakeL32: las cabezas sin casco no se mezclan con las viejas */
    g.lookEL32 = function () { const L = l0.apply(this, arguments); if (ok() && L.hat === 'helm') L.gw = 1; ultimo = L; return L; };
    g.partEL32 = function (kind, bone, L, D, q) { if (bone === 'hd' && L.gw) return p0.call(this, kind, bone, Object.assign({}, L, { hat: 'none' }), D, q); return p0.apply(this, arguments); };
    g.veyrn32 = function (t, kind) {
      ultimo = null; const r = v0.apply(this, arguments);
      try {
        const L = ultimo, hd = t && t.g && t.g.userData.hd;
        if (L && L.gw && hd) poner(hd, kind === 'naval' ? pal('veyrn', VEYRN32.helmN) : 'veyrn');
      } catch (er) { J.err = er.message; }
      return r;
    };
  }
  /* cascos sueltos (re-vestir solo la cabeza) */
  if (has('helmVeyrn32')) {
    const o0 = g.helmVeyrn32;
    g.helmVeyrn32 = function (hd, c) { if (!ok()) return o0.apply(this, arguments); const m = poner(hd, c ? pal('veyrn', c) : 'veyrn'); if (!m) return o0.apply(this, arguments); m.u27 = 1; m.name = 'helm32'; return m; };
  }

  /* ---------- Veyrn 1938: casco «steel» de los caballeros ---------- */
  if (has('lookE38') && has('partE38') && has('dressE38')) {
    const l0 = g.lookE38, p0 = g.partE38, d0 = g.dressE38;
    g.lookE38 = function () { const L = l0.apply(this, arguments); if (ok() && (L.hat === 'steel' || L.hat === 'helm')) L.gw = L.hat; return L; };
    g.partE38 = function (kind, bone, L, D, q) { if (bone === 'hd' && L.gw) return p0.call(this, kind, bone, Object.assign({}, L, { hat: 'none' }), D, q); return p0.apply(this, arguments); };
    g.dressE38 = function (t) {
      const r = d0.apply(this, arguments);
      try { const L = t && t.v38, hd = t && t.g && t.g.userData.hd; if (L && L.gw && hd) poner(hd, L.gw === 'steel' ? pal('veyrn', 0x3a3e44) : 'veyrn'); } catch (er) { J.err = er.message; }
      return r;
    };
  }

  /* ---------- Volskaya 1938: M22 → Adrian verde con escarapela ---------- */
  if (has('lookV38') && has('partV38') && has('dressV38')) {
    const l0 = g.lookV38, p0 = g.partV38, d0 = g.dressV38;
    g.lookV38 = function () { const L = l0.apply(this, arguments); if (ok() && L.hat === 'm22') L.gw = 1; return L; };
    /* las antiparras del M22 (L.gog) quedan: van sobre el ala */
    g.partV38 = function (kind, bone, L, D, q) {
      if (bone === 'hd' && L.gw) { const r = p0.call(this, kind, bone, Object.assign({}, L, { hat: 'none' }), D, q); if (L.gog && has('gog38')) gog38(q, .27, .29, D, -.2); return r; }
      return p0.apply(this, arguments);
    };
    g.dressV38 = function (t) {
      const r = d0.apply(this, arguments);
      try { const L = t && t.v38, hd = t && t.g && t.g.userData.hd; if (L && L.gw && hd) poner(hd, 'volskaya'); } catch (er) { J.err = er.message; }
      return r;
    };
  }
})(window);
