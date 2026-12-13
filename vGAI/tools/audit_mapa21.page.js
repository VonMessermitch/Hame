/* Auditoría geométrica del mapa XXI «Las Dos Lunas» (se ejecuta DENTRO de la página, ver run_audit_mapa21.js).
   Requiere window.__V21_AUDIT = true ANTES de construir el nivel (merge21 vuelca las piezas en V.audit).
   Devuelve un resumen con conteos y muestras:
     floating   · componentes de piezas conectados entre sí que no tocan el suelo (flotantes)
     coplanar   · pares de caras paralelas del mismo sentido, a < 4 mm y solapadas (z-fighting)
     bldOverlap · colisiones de edificios/props que se pisan (solape en planta > 0,25 m2)
     routeBlock · puntos de las rutas/calles/puntos de control bloqueados por colisiones
     spawnIn    · apariciones (enemigos/escuadra) dentro de una colisión
   Cada pieza: [clave sector|mat|r/c, tipo, p1, p2, p3, x, y, z, rx, ry, rz, sx, sy, sz] */
function auditMapa21(opts) {
  opts = opts || {};
  var A = VARESK21.V.audit || [], N = A.length, i, j, k;
  var P = { n: N };
  var eul = new T.Euler(), mm = new T.Matrix4();
  /* ---- OBB por pieza ---- */
  var cx = new Float64Array(N * 3), ax = new Float64Array(N * 9), hf = new Float64Array(N * 3), mn = new Float64Array(N * 3), mx = new Float64Array(N * 3);
  var isPl = new Uint8Array(N), big = new Uint8Array(N);
  for (i = 0; i < N; i++) {
    var a = A[i], t = a[1], hx, hy, hz, oy = 0;
    if (t === 'BoxGeometry') { hx = a[2] * a[11] / 2; hy = a[3] * a[12] / 2; hz = a[4] * a[13] / 2; }
    else if (t === 'CylinderGeometry') { var rr = Math.max(a[2], a[4]); hx = rr * a[11]; hy = a[3] * a[12] / 2; hz = rr * a[13]; }
    else if (t === 'PlaneGeometry') { hx = 0.5 * a[11]; hy = 0.5 * a[12]; hz = 0.001; isPl[i] = 1; }
    else if (t === 'BufferGeometry') { hx = 0.5 * a[11]; hy = 0.5 * a[12]; hz = 0.5 * a[13]; oy = 0.5 * a[12]; }
    else { var r0 = a[2] || 0.5; hx = r0 * a[11]; hy = (a[3] ? a[3] / 2 : r0) * a[12]; hz = r0 * a[13]; }
    eul.set(a[8], a[9], a[10], 'YXZ'); mm.makeRotationFromEuler(eul);
    var e = mm.elements;
    for (k = 0; k < 3; k++) { ax[i * 9 + k * 3] = e[k * 4]; ax[i * 9 + k * 3 + 1] = e[k * 4 + 1]; ax[i * 9 + k * 3 + 2] = e[k * 4 + 2]; }
    cx[i * 3] = a[5] + ax[i * 9 + 3] * oy; cx[i * 3 + 1] = a[6] + ax[i * 9 + 4] * oy; cx[i * 3 + 2] = a[7] + ax[i * 9 + 5] * oy;
    hf[i * 3] = hx; hf[i * 3 + 1] = hy; hf[i * 3 + 2] = hz;
    for (j = 0; j < 3; j++) {
      var ex = Math.abs(ax[i * 9] * 1) * 0; /* placeholder */
      var s = Math.abs(ax[i * 9 + j]) * hx + Math.abs(ax[i * 9 + 3 + j]) * hy + Math.abs(ax[i * 9 + 6 + j]) * hz;
      mn[i * 3 + j] = cx[i * 3 + j] - s; mx[i * 3 + j] = cx[i * 3 + j] + s;
    }
    if (mx[i * 3] - mn[i * 3] > 70 || mx[i * 3 + 2] - mn[i * 3 + 2] > 70) big[i] = 1;
  }
  /* ---- rejilla espacial ---- */
  var CS = 4, grid = {};
  function cell(x, z) { return Math.floor(x / CS) + ',' + Math.floor(z / CS); }
  for (i = 0; i < N; i++) {
    if (big[i]) continue;
    for (var gx = Math.floor(mn[i * 3] / CS); gx <= Math.floor(mx[i * 3] / CS); gx++)
      for (var gz = Math.floor(mn[i * 3 + 2] / CS); gz <= Math.floor(mx[i * 3 + 2] / CS); gz++) {
        var key = gx + ',' + gz; (grid[key] || (grid[key] = [])).push(i);
      }
  }
  /* SAT OBB-OBB con margen */
  var Ra = [0, 0, 0, 0, 0, 0, 0, 0, 0], AR = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  function sat(p, q, eps) {
    var d0 = cx[q * 3] - cx[p * 3], d1 = cx[q * 3 + 1] - cx[p * 3 + 1], d2 = cx[q * 3 + 2] - cx[p * 3 + 2], a, b, c, ra, rb, t;
    for (a = 0; a < 3; a++) for (b = 0; b < 3; b++) {
      Ra[a * 3 + b] = ax[p * 9 + a * 3] * ax[q * 9 + b * 3] + ax[p * 9 + a * 3 + 1] * ax[q * 9 + b * 3 + 1] + ax[p * 9 + a * 3 + 2] * ax[q * 9 + b * 3 + 2];
      AR[a * 3 + b] = Math.abs(Ra[a * 3 + b]) + 1e-9;
    }
    var tt = [d0 * ax[p * 9] + d1 * ax[p * 9 + 1] + d2 * ax[p * 9 + 2], d0 * ax[p * 9 + 3] + d1 * ax[p * 9 + 4] + d2 * ax[p * 9 + 5], d0 * ax[p * 9 + 6] + d1 * ax[p * 9 + 7] + d2 * ax[p * 9 + 8]];
    var A_ = [hf[p * 3], hf[p * 3 + 1], hf[p * 3 + 2]], B_ = [hf[q * 3], hf[q * 3 + 1], hf[q * 3 + 2]];
    for (a = 0; a < 3; a++) { ra = A_[a]; rb = B_[0] * AR[a * 3] + B_[1] * AR[a * 3 + 1] + B_[2] * AR[a * 3 + 2]; if (Math.abs(tt[a]) > ra + rb + eps) return false; }
    for (b = 0; b < 3; b++) {
      ra = A_[0] * AR[b] + A_[1] * AR[3 + b] + A_[2] * AR[6 + b]; rb = B_[b];
      t = Math.abs(tt[0] * Ra[b] + tt[1] * Ra[3 + b] + tt[2] * Ra[6 + b]); if (t > ra + rb + eps) return false;
    }
    for (a = 0; a < 3; a++) for (b = 0; b < 3; b++) {
      var a1 = (a + 1) % 3, a2 = (a + 2) % 3, b1 = (b + 1) % 3, b2 = (b + 2) % 3;
      ra = A_[a1] * AR[a2 * 3 + b] + A_[a2] * AR[a1 * 3 + b]; rb = B_[b1] * AR[a * 3 + b2] + B_[b2] * AR[a * 3 + b1];
      t = Math.abs(tt[a2] * Ra[a1 * 3 + b] - tt[a1] * Ra[a2 * 3 + b]); if (t > ra + rb + eps) return false;
    }
    return true;
  }
  /* ---- vecinos únicos ---- */
  var pairs = [], seen = {};
  for (var gk in grid) {
    var L = grid[gk];
    for (i = 0; i < L.length; i++) for (j = i + 1; j < L.length; j++) {
      var p = L[i], q = L[j]; if (p > q) { var tmp = p; p = q; q = tmp; }
      var pk = p * 1000003 + q; if (seen[pk]) continue; seen[pk] = 1;
      if (mn[p * 3] > mx[q * 3] + 0.06 || mn[q * 3] > mx[p * 3] + 0.06 || mn[p * 3 + 1] > mx[q * 3 + 1] + 0.06 || mn[q * 3 + 1] > mx[p * 3 + 1] + 0.06 || mn[p * 3 + 2] > mx[q * 3 + 2] + 0.06 || mn[q * 3 + 2] > mx[p * 3 + 2] + 0.06) continue;
      pairs.push(p, q);
    }
  }
  P.pairs = pairs.length / 2;
  /* ---- 1. flotantes ---- */
  var par = new Int32Array(N); for (i = 0; i < N; i++) par[i] = i;
  function find(x) { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }
  var touch = [];
  for (i = 0; i < pairs.length; i += 2) {
    if (sat(pairs[i], pairs[i + 1], 0.06)) { var ra_ = find(pairs[i]), rb_ = find(pairs[i + 1]); if (ra_ !== rb_) par[ra_] = rb_; touch.push(pairs[i], pairs[i + 1]); }
  }
  var comp = {}, grounded = {};
  for (i = 0; i < N; i++) {
    if (big[i]) continue;
    var r = find(i), c = comp[r] || (comp[r] = { n: 0, mn: [1e9, 1e9, 1e9], mx: [-1e9, -1e9, -1e9], key: A[i][0], thin: 0 });
    c.n++;
    for (j = 0; j < 3; j++) { c.mn[j] = Math.min(c.mn[j], mn[i * 3 + j]); c.mx[j] = Math.max(c.mx[j], mx[i * 3 + j]); }
    if (Math.min(hf[i * 3], hf[i * 3 + 1], hf[i * 3 + 2]) < 0.06) c.thin++;
    if (mn[i * 3 + 1] <= 0.35 + (VARESK21.vfl ? Math.max(0, VARESK21.vfl(A[i][5], A[i][7])) : 0)) grounded[r] = 1;
  }
  var fl = [], flN = 0, cab = 0;
  for (var cr in comp) {
    if (grounded[cr]) continue;
    var cc = comp[cr];
    var span = Math.max(cc.mx[0] - cc.mn[0], cc.mx[2] - cc.mn[2]);
    /* cables/hilos tendidos entre postes: finos y largos */
    if (cc.thin === cc.n && span > 1.5 && cc.n <= 40) { cab++; continue; }
    flN += cc.n;
    fl.push({ id: cr, n: cc.n, key: cc.key, at: [Math.round((cc.mn[0] + cc.mx[0]) / 2), +cc.mn[1].toFixed(1), Math.round((cc.mn[2] + cc.mx[2]) / 2)], size: [+(cc.mx[0] - cc.mn[0]).toFixed(1), +(cc.mx[1] - cc.mn[1]).toFixed(1), +(cc.mx[2] - cc.mn[2]).toFixed(1)] });
  }
  fl.sort(function (a, b) { return b.n - a.n; });
  fl.slice(0, opts.top || 25).forEach(function (f) {
    f.piezas = [];
    for (var z = 0; z < N && f.piezas.length < 8; z++) if (!big[z] && find(z) === +f.id) f.piezas.push([A[z][1].replace('Geometry', ''), A[z][2], A[z][3], A[z][4], +cx[z * 3].toFixed(1), +cx[z * 3 + 1].toFixed(1), +cx[z * 3 + 2].toFixed(1), +A[z][9].toFixed(2), +A[z][11].toFixed(2), +A[z][12].toFixed(2), +A[z][13].toFixed(2)].map(function (q) { return typeof q === 'number' ? +q.toFixed(2) : q; }));
  });
  P.floating = { componentes: fl.length, piezas: flN, cables_ignorados: cab, muestras: fl.slice(0, opts.top || 25) };
  /* ---- 2. caras coplanares (z-fighting) ---- */
  function faces(p) {
    var out = [];
    for (var a = 0; a < 3; a++) for (var s = -1; s <= 1; s += 2) {
      if (isPl[p] && !(a === 2 && s === 1)) continue;
      var n = [s * ax[p * 9 + a * 3], s * ax[p * 9 + a * 3 + 1], s * ax[p * 9 + a * 3 + 2]], hh = hf[p * 3 + a];
      out.push({ n: n, d: n[0] * cx[p * 3] + n[1] * cx[p * 3 + 1] + n[2] * cx[p * 3 + 2] + hh, a: a, p: p });
    }
    return out;
  }
  var cop = [], copN = 0, copHid = 0, copByKey = {}, copS = {};
  for (i = 0; i < pairs.length; i += 2) {
    var p1 = pairs[i], q1 = pairs[i + 1];
    var f1 = faces(p1), f2 = faces(q1);
    for (var u = 0; u < f1.length; u++) for (var v = 0; v < f2.length; v++) {
      var A1 = f1[u], B1 = f2[v];
      var dot = A1.n[0] * B1.n[0] + A1.n[1] * B1.n[1] + A1.n[2] * B1.n[2];
      if (dot < 0.9995 || Math.abs(A1.d - B1.d) > 0.004) continue;
      /* solape de los rectángulos en el plano (aprox. por cajas alineadas al primero) */
      var a1 = (A1.a + 1) % 3, a2 = (A1.a + 2) % 3, ux = [ax[p1 * 9 + a1 * 3], ax[p1 * 9 + a1 * 3 + 1], ax[p1 * 9 + a1 * 3 + 2]], vx = [ax[p1 * 9 + a2 * 3], ax[p1 * 9 + a2 * 3 + 1], ax[p1 * 9 + a2 * 3 + 2]];
      var cu = (cx[q1 * 3] - cx[p1 * 3]) * ux[0] + (cx[q1 * 3 + 1] - cx[p1 * 3 + 1]) * ux[1] + (cx[q1 * 3 + 2] - cx[p1 * 3 + 2]) * ux[2];
      var cv = (cx[q1 * 3] - cx[p1 * 3]) * vx[0] + (cx[q1 * 3 + 1] - cx[p1 * 3 + 1]) * vx[1] + (cx[q1 * 3 + 2] - cx[p1 * 3 + 2]) * vx[2];
      var hu = hf[p1 * 3 + a1], hv = hf[p1 * 3 + a2], b1 = (B1.a + 1) % 3, b2 = (B1.a + 2) % 3, ex = 0, ey = 0, m;
      for (m = 0; m < 3; m++) {
        var bu = ax[q1 * 9 + b1 * 3 + m], bv = ax[q1 * 9 + b2 * 3 + m];
        ex += Math.abs(bu * ux[m]) * hf[q1 * 3 + b1] + Math.abs(bv * ux[m]) * hf[q1 * 3 + b2];
        ey += Math.abs(bu * vx[m]) * hf[q1 * 3 + b1] + Math.abs(bv * vx[m]) * hf[q1 * 3 + b2];
      }
      var ox = Math.min(hu, cu + ex) - Math.max(-hu, cu - ex), oy2 = Math.min(hv, cv + ey) - Math.max(-hv, cv - ey);
      if (ox > 0.02 && oy2 > 0.02 && ox * oy2 > 0.05) {
        /* cara oculta: el centro del solape (0,03 m hacia fuera) está dentro de otra pieza */
        var qx = cx[p1 * 3] + ux[0] * (Math.max(-hu, cu - ex) + Math.min(hu, cu + ex)) / 2 + vx[0] * (Math.max(-hv, cv - ey) + Math.min(hv, cv + ey)) / 2 + A1.n[0] * (A1.d - (A1.n[0] * cx[p1 * 3] + A1.n[1] * cx[p1 * 3 + 1] + A1.n[2] * cx[p1 * 3 + 2]) + 0.03);
        var qy = cx[p1 * 3 + 1] + ux[1] * (Math.max(-hu, cu - ex) + Math.min(hu, cu + ex)) / 2 + vx[1] * (Math.max(-hv, cv - ey) + Math.min(hv, cv + ey)) / 2 + A1.n[1] * (A1.d - (A1.n[0] * cx[p1 * 3] + A1.n[1] * cx[p1 * 3 + 1] + A1.n[2] * cx[p1 * 3 + 2]) + 0.03);
        var qz = cx[p1 * 3 + 2] + ux[2] * (Math.max(-hu, cu - ex) + Math.min(hu, cu + ex)) / 2 + vx[2] * (Math.max(-hv, cv - ey) + Math.min(hv, cv + ey)) / 2 + A1.n[2] * (A1.d - (A1.n[0] * cx[p1 * 3] + A1.n[1] * cx[p1 * 3 + 1] + A1.n[2] * cx[p1 * 3 + 2]) + 0.03);
        var buried = false, cl2 = grid[cell(qx, qz)] || [];
        for (m = 0; m < cl2.length && !buried; m++) {
          var w2 = cl2[m]; if (w2 === p1 || w2 === q1 || isPl[w2]) continue;
          var dx_ = qx - cx[w2 * 3], dy_ = qy - cx[w2 * 3 + 1], dz_ = qz - cx[w2 * 3 + 2];
          if (Math.abs(dx_ * ax[w2 * 9] + dy_ * ax[w2 * 9 + 1] + dz_ * ax[w2 * 9 + 2]) < hf[w2 * 3] && Math.abs(dx_ * ax[w2 * 9 + 3] + dy_ * ax[w2 * 9 + 4] + dz_ * ax[w2 * 9 + 5]) < hf[w2 * 3 + 1] && Math.abs(dx_ * ax[w2 * 9 + 6] + dy_ * ax[w2 * 9 + 7] + dz_ * ax[w2 * 9 + 8]) < hf[w2 * 3 + 2]) buried = true;
        }
        if (buried || (A1.n[1] < -0.9 && qy < 0.2)) { copHid++; continue; }   /* oculta, o cara inferior apoyada en el suelo */
        copN++;
        var ck = A[p1][0].split('|')[1] + '/' + A[q1][0].split('|')[1];
        copByKey[ck] = (copByKey[ck] || 0) + 1;
        if ((copS[ck] = (copS[ck] || 0) + 1) <= 3) cop.push({ k: ck, a: A[p1][1] + '/' + A[q1][1], b: [A[p1][2], A[p1][3], A[p1][4], A[q1][2], A[q1][3], A[q1][4]].map(function (z) { return +z.toFixed(2); }), at: [Math.round(cx[p1 * 3]), +cx[p1 * 3 + 1].toFixed(1), Math.round(cx[p1 * 3 + 2])], area: +(ox * oy2).toFixed(2), n: A1.n.map(function (z) { return +z.toFixed(1); }) });
      }
    }
  }
  /* una caja "big" (calles/suelo) contra las demás se omite */
  P.coplanar = { pares: copN, ocultas_ignoradas: copHid, porMaterial: copByKey, muestras: cop.slice(0, 400) };
  /* ---- 3. solapes de colisiones ---- */
  var gates = {}; (VARESK21.V.gates || []).forEach(function (g) { gates[obstB.indexOf(g.ob)] = 1; });
  var ob = [];
  for (i = 0; i < obstB.length; i++) { var b = obstB[i]; if (b.step || b.h < 0.5 || (b.y0 || 0) >= 1.6 || b === undefined) continue; if ((VARESK21.V.gates || []).some(function (g) { return g.ob === b; })) continue; ob.push(b); }
  var ov = [], ovN = { edificio_edificio: 0, prop_en_edificio: 0, prop_prop: 0 };
  var OG = {};
  ob.forEach(function (b, ix) { for (var gx = Math.floor((b.x - b.hw) / 8); gx <= Math.floor((b.x + b.hw) / 8); gx++) for (var gz = Math.floor((b.z - b.hd) / 8); gz <= Math.floor((b.z + b.hd) / 8); gz++) (OG[gx + ',' + gz] || (OG[gx + ',' + gz] = [])).push(ix); });
  var oseen = {};
  for (var og in OG) {
    var OL = OG[og];
    for (i = 0; i < OL.length; i++) for (j = i + 1; j < OL.length; j++) {
      var pa = OL[i], pb = OL[j]; var ok = pa * 100003 + pb; if (oseen[ok]) continue; oseen[ok] = 1;
      var b1_ = ob[pa], b2_ = ob[pb];
      if (b1_.bid && b1_.bid === b2_.bid) continue;
      var ox2 = Math.min(b1_.x + b1_.hw, b2_.x + b2_.hw) - Math.max(b1_.x - b1_.hw, b2_.x - b2_.hw), oz = Math.min(b1_.z + b1_.hd, b2_.z + b2_.hd) - Math.max(b1_.z - b1_.hd, b2_.z - b2_.hd);
      if (ox2 <= 0.15 || oz <= 0.15 || ox2 * oz < 0.25) continue;
      var oyv = Math.min(b1_.h, b2_.h) - Math.max(b1_.y0 || 0, b2_.y0 || 0);
      if (oyv < 0.5) continue;
      var kind = (b1_.bid && b2_.bid) ? 'edificio_edificio' : (b1_.bid || b2_.bid) ? 'prop_en_edificio' : 'prop_prop';
      ovN[kind]++;
      if (ov.length < 60) ov.push({ k: kind, at: [Math.round(b1_.x - VARESK21.X21), Math.round(b1_.z)], a: [+(b1_.hw * 2).toFixed(1), +(b1_.hd * 2).toFixed(1), +b1_.h.toFixed(1)], b: [+(b2_.hw * 2).toFixed(1), +(b2_.hd * 2).toFixed(1), +b2_.h.toFixed(1)], solape: +(ox2 * oz).toFixed(1) });
    }
  }
  P.bldOverlap = { total: ovN.edificio_edificio + ovN.prop_en_edificio + ovN.prop_prop, porTipo: ovN, muestras: ov.filter(function (z) { return z.k !== 'prop_prop'; }).slice(0, opts.top || 25) };
  /* ---- 4. bloqueos de rutas / calles / puntos de control ---- */
  function hit(x, z, rad) {
    for (var q = 0; q < ob.length; q++) { var b = ob[q]; if (Math.abs(x - b.x) < b.hw + rad && Math.abs(z - b.z) < b.hd + rad) return b; }
    return null;
  }
  var X = VARESK21.X21, M = VARESK21.map, blocked = [], rbN = 0, rbTot = 0, rbFull = 0;
  function walk(pts, rad, tag) {
    for (var s = 0; s + 1 < pts.length; s++) {
      var x0 = pts[s][0], z0 = pts[s][1], x1 = pts[s + 1][0], z1 = pts[s + 1][1], len = Math.hypot(x1 - x0, z1 - z0), nn = Math.max(1, Math.round(len / 1.5));
      for (var t2 = 0; t2 <= nn; t2++) {
        var x = x0 + (x1 - x0) * t2 / nn, z = z0 + (z1 - z0) * t2 / nn; rbTot++;
        var hb = hit(X + x, z, rad);
        if (hb) {
          rbN++;
          /* ¿hay paso lateral (>= 1,6 m libres) a menos de 6 m del eje? */
          var nx2 = -(z1 - z0) / (len || 1), nz2 = (x1 - x0) / (len || 1), run2 = 0, best2 = 0;
          for (var of2 = -6; of2 <= 6; of2 += 0.4) { if (hit(X + x + nx2 * of2, z + nz2 * of2, 0.35)) run2 = 0; else { run2 += 0.4; if (run2 > best2) best2 = run2; } }
          if (best2 < 1.6) { rbFull++; if (blocked.length < 40) blocked.push({ ruta: tag, at: [Math.round(x), Math.round(z)], libre: +best2.toFixed(1), h: [+(hb.hw * 2).toFixed(1), +(hb.hd * 2).toFixed(1), +hb.h.toFixed(1)] }); }
        }
      }
    }
  }
  var rt = VARESK21.routes;
  for (var rk in rt) for (var sk in rt[rk]) walk(rt[rk][sk], 0.5, rk + '.' + sk);
  P.rutas = { muestreos: rbTot, eje_ocupado: rbN, sin_paso_lateral: rbFull, muestras: blocked.slice(0, opts.top || 25) };
  /* anchura libre de calles: en cada tramo se mide el ancho continuo más grande libre */
  var stN = 0, stTot = 0, stS = [];
  (M.roads || []).forEach(function (rd, ri) {
    var len = Math.hypot(rd[2] - rd[0], rd[3] - rd[1]), nx = -(rd[3] - rd[1]) / len, nz = (rd[2] - rd[0]) / len;
    for (var d2 = 2; d2 < len - 1; d2 += 3) {
      var bx = rd[0] + (rd[2] - rd[0]) * d2 / len, bz = rd[1] + (rd[3] - rd[1]) * d2 / len, run = 0, best = 0;
      for (var off = -rd[4] / 2; off <= rd[4] / 2; off += 0.4) { if (hit(X + bx + nx * off, bz + nz * off, 0.35)) run = 0; else { run += 0.4; if (run > best) best = run; } }
      stTot++;
      if (best < Math.min(2.0, rd[4] * 0.5)) { stN++; if (stS.length < 25) stS.push({ calle: ri, at: [Math.round(bx), Math.round(bz)], libre: +best.toFixed(1) }); }
    }
  });
  P.calles = { secciones: stTot, estrechas: stN, muestras: stS };
  var cpB = [];
  (VARESK21.CPS21 || []).forEach(function (c, ci) { var hb2 = hit(X + c[0], c[1], 0.8); if (hb2) cpB.push({ cp: ci, at: c, h: [+(hb2.hw * 2).toFixed(1), +(hb2.hd * 2).toFixed(1)] }); });
  P.puntosControl = { total: (VARESK21.CPS21 || []).length, bloqueados: cpB.length, muestras: cpB };
  /* vallas: cualquier colisión de edificio/prop que se meta en la huella de una valla */
  var gB = [];
  (VARESK21.V.gates || []).forEach(function (g, gi) {
    var q = g.ob;
    for (var z = 0; z < ob.length; z++) { var b = ob[z]; if (Math.abs(b.x - q.x) < b.hw + q.hw && Math.abs(b.z - q.z) < b.hd + q.hd) gB.push({ valla: gi, at: [Math.round(q.x - X), Math.round(q.z)], con: [+(b.hw * 2).toFixed(1), +(b.hd * 2).toFixed(1)] }); }
  });
  P.vallas = { total: (VARESK21.V.gates || []).length, solapadas: gB.length, muestras: gB.slice(0, 15) };
  return P;
}
