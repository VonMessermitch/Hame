/* INTEGRACIÓN · lo que cruza varias entregas: memoria que se libera al cambiar de mapa */
'use strict';
/* lo que se crea de nuevo en cada mapa y no cuelga de `propia`: se anota al crearlo, porque quitarVeh() puede sacarlo de la escena antes del cambio */
const DESECHO = new Set();
{ const l0 = limpiarMundo; limpiarMundo = function () { for (const q of DESECHO) q.dispose(); DESECHO.clear(); /* la textura de huesos de cada soldado del mapa anterior quedaba en la placa; three la rehace sola si alguien vuelve a usar ese esqueleto */ if (MUN.g) MUN.g.traverse((m) => { if (m.isSkinnedMesh && m.skeleton.dispose) m.skeleton.dispose(); }); l0(); }; }
/* cada P-28 arma solo su número, las texturas de sus dos bandas y sus tandas de ruedas y tacos; lo compartido (piezas de 52e, piezas base, lentes, interior, faros y lienzos) no se toca */
{ const h0 = hacerP28; hacerP28 = function (num) { const G = h0(num), base = new Set([gB, gC, gC6, gCh, gK, gS, gS2, gT, gQ, _p28L]); G.traverse((m) => { if (!m.isMesh) return; if (m.isInstancedMesh) DESECHO.add(m); if (!base.has(m.geometry) && !m.geometry.comun) DESECHO.add(m.geometry); const M = m.material; if (M.blindado || M === _p28I || M === _p28F || !M.map || Object.values(LIENZO).includes(M.map)) return; DESECHO.add(M.map); DESECHO.add(M); }); return G; }; }
{ const v0 = vesteP28; vesteP28 = function (G) { v0(G); const q = G.p.mo2; if (!q) return; DESECHO.add(q); G.traverse((m) => { if (m.isMesh && m.material.map === q) DESECHO.add(m.material); }); }; }
/* morteros, granadas y radios arman su pieza con unir() y nadie la soltaba. dispose() no rompe nada: si era una pieza guardada, three la vuelve a subir sola */
{ const u0 = unir; unir = function (L) { const G = u0(L); DESECHO.add(G); return G; }; }
/* los interiores de la Forja son siempre iguales (van con semilla) y eran lo más caro del armado: III, IV, V y VII comparten la avenida y el Palacio se rearma en cada reintento.
   Se arman una vez: se guardan sus mallas y sus cajas de colisión y después solo se vuelven a poner. */
const FJ_MEMO = new Map();
function fjMemo(k, fn) {
  let q = FJ_MEMO.get(k);
  if (q) { for (const a of q.cajas) caja(...a.slice(0, 7), Object.assign({}, a[7])); for (const [g, b, v] of q.g) { const h = g.clone(); h.visible = true; h.tri = g.tri; h.children.forEach((m) => { m._lz = 1; }); MUN.g.add(h); if (v) { if (MUN.fjG !== MUN.g) { MUN.fjG = MUN.g; MUN.fjL = []; } MUN.fjL.push({ g: h, b, v }); } } return q.r; }
  const c0 = caja, n0 = MUN.g.children.length; q = { cajas: [], g: [] }; caja = function (...a) { q.cajas.push(a.length > 7 ? [...a.slice(0, 7), Object.assign({}, a[7])] : a); return c0(...a); };
  try { q.r = fn(); } finally { caja = c0; }
  if (!q.r) return q.r; for (const g of MUN.g.children.slice(n0)) { const L = MUN.fjG === MUN.g && MUN.fjL.find((x) => x.g === g); g.traverse((m) => { if (m.geometry) { m.geometry.propia = 0; DESECHO.delete(m.geometry); } }); q.g.push([g, L && L.b, L && L.v]); }
  FJ_MEMO.set(k, q); return q.r;
}
{ const c0 = fjCasa; fjCasa = function (x, y0, z, w, d, ry, H, o) { return FJK === 'ciudad' && d >= 9 ? fjMemo([CAL.v, x, y0, z, w, d, ry, H, o.roto, o.pf, o.pt, o.pm].join(), () => c0(x, y0, z, w, d, ry, H, o)) : c0(x, y0, z, w, d, ry, H, o); };
  const p0 = fjPalacio; fjPalacio = function () { fjMemo(['pal', CAL.v, PAL.f, PAL.a].join(), () => { p0(); return 1; }); }; }
/* los motores y galopes son bucles que cuelgan de cada vehículo y caballo: al cambiar de mapa la lista se vaciaba y quedaban sonando (mudos) para siempre, uno más por reintento */
{ const v0 = vaciar; vaciar = function (...a) { for (const q of [VEH, CAB_]) for (const v of q) if (v.lz) { SON.para(v.lz); v.lz = null; } return v0(...a); }; }
/* capítulo VI nuevo (95s): lo que baja, ya sin lo del mapa viejo. Va acá porque las tandas de 96 y 97 le suman cosas a todos */
PIDE.p6 = ['c_cajon', 'c_barril', 'c_botiquin', 'c_pesquero', 'q_helecho', 'q_camion', 'q_camion_r', 'q_ford', 'q_ford_r', 'q_poste', 'q_iglesia', 'q_deposito', 'q_alamo', 'q_mata', 'q_casamata', 'k_farola', 'k_pindo', 'q_farol', ...['arma', 'casco', 'torre', 'casco_l', 'torre_l', 'eslabon', 'lejos', 'lejos_t', ...['motriz', 'tensora'].flatMap((n) => [n + '00', n + '01']), ...[0, 1].flatMap((i) => ['rodillo' + i + 0, 'rodillo' + i + 1]), ...[0, 1, 2, 3].flatMap((i) => ['rueda' + i + 0, 'rueda' + i + 1])].map((n) => 'vk_' + n)];

/* armamento uruguayo de época (Mauser 1908 y ZB vz. 30) en toda la campaña del Plata; la carabina de la caballería argentina, en el capítulo VI */
for (const k in PIDE) if (/^p\d$/.test(k)) PIDE[k] = Array.isArray(PIDE[k][0]) ? PIDE[k].map((x) => [...new Set([...x, 'm_mau08', 'm_zb30', 'skins_uru', 'skins_arg'])]) : [...new Set([...PIDE[k], 'm_mau08', 'm_zb30', 'skins_uru', 'skins_arg'])];
PIDE.p6.push('mauser3', 'k_caballo');
