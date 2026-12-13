/* v50 · vehfix_v50 — correcciones de ensamblado de vehículos
   - Sokol (tank_light de Volskaya): la torreta flotaba ~0,13 m sobre la cubierta del casco y las
     escotillas del conductor quedaban suspendidas. Ahora hay anillo de torre (r .58-.62) entre casco y
     torre, la torre baja a y=1.52 y las escotillas apoyan en la cubierta. */
(function () {
  'use strict';
  if (typeof vhTplLight32 !== 'function') return;
  const T = THREE;
function vhTplLight50(side){const C=vhVC32[side],A=C.a,B=C.b,Cc=C.c,MT=C.m,DK=0x161614,D=vhDet32(),g=new T.Group(),q=PB(),W=[];
 /* bastidores de oruga laterales que envuelven el tren de rodaje */
 for(const s of[-1,1]){const X=s*.78;pBox(q,.1,.62,3.9,B,X+s*.17,.62,.15);pBox(q,.1,.5,3.9,shade(B,.85),X-s*.17,.6,.15);pBox(q,.42,.08,3.9,B,X,.95,.15);
  pBox(q,.1,.5,.9,B,X+s*.17,.95,2.3,.55);vhRiv32(q,X+s*.23,.86,-1.7,X+s*.23,.86,2.0,16,shade(B,.7));vhRiv32(q,X+s*.23,.38,-1.7,X+s*.23,.38,2.0,16,shade(B,.7));
  for(let i=0;i<3;i++)pBox(q,.04,.34,.5,DK,X+s*.23,.55,-1.2+i*1.25);/* aberturas de barro */
  pCyl(q,.06,.06,.4,MT,X,.62,2.35,0,0,1.5708,6)}
 /* casco central, frente alto del conductor con doble escotilla, cubierta del motor */
 pBox(q,1.14,.86,3.5,A,0,1.0,.05);pBox(q,1.14,.1,1.1,shade(A,.9),0,1.5,1.5,.45);pBox(q,1.1,.6,.1,A,0,1.18,2.0,-.25);
 pBox(q,.9,.08,.55,shade(A,.85),0,1.5,1.5,.2);for(const s of[-1,1])pBox(q,.42,.05,.5,shade(A,.8),s*.22,1.56,1.58,.3,0,s*.05);pCyl(q,.58,.62,.2,shade(A,.78),0,1.48,.42,0,0,0,12);pBox(q,.5,.06,.04,DK,0,1.5,1.92);
 pBox(q,1.14,.36,1.7,shade(A,.95),0,1.42,-.9);if(D)for(let i=0;i<6;i++)pBox(q,.8,.03,.08,DK,0,1.61,-.3-i*.22);pBox(q,1.0,.5,.1,A,0,1.0,-1.72,.3);
 vhRiv32(q,-.58,1.42,1.9,-.58,1.42,-1.7,14,shade(A,.7));vhRiv32(q,.58,1.42,1.9,.58,1.42,-1.7,14,shade(A,.7));
 /* cola anti-zanjas */for(const s of[-1,1]){pBox(q,.08,.1,1.4,MT,s*.42,.95,-2.35,-.35);pBox(q,.08,.5,.08,MT,s*.42,.75,-2.95)}pBox(q,.92,.08,.08,MT,0,.55,-3.0);
 /* escape y silenciador, herramientas */pCyl(q,.05,.05,1.7,0x2a2420,-.72,1.42,-.6,1.5708,0,0,6);pCyl(q,.1,.1,.6,0x2a2420,-.74,1.42,-1.6,1.5708,0,0,8);
 if(D){pBox(q,.06,.06,1.1,0x5a3a20,.62,1.6,-.6);pBox(q,.04,.2,.26,0x555550,.62,1.6,-1.25);pa(q,gTor(.14,.025,4,10),0x3a3a36,-.4,1.62,-1.4,1.5708,0,0)}
 for(const s of[-1,1])vhMark32(q,s*.66,1.08,-.2,'x',.5,side);
 pbMesh(q,g,VCV);
 /* orugas */const pts=[[.06,-1.75],[.06,1.6],[.42,2.42],[.95,2.42],[1.04,1.9],[1.04,-1.55],[.7,-2.05],[.3,-2.0],[.06,-1.75]];for(const s of[-1,1])vhTrackRun32(g,s*.78,.34,pts,'trk');
 const rg=vhRoad32(.22,C.tk);for(const s of[-1,1]){for(let i=0;i<5;i++)vhWheel32(g,rg,s*.78,.26,-1.35+i*.68,.22,W);vhWheel32(g,vhWSpoke32(.48,.3,8,0x1e1e1c,B,shade(B,.8)),s*.78,.66,2.12,.48,W);const sp=vhWheel32(g,sprocketGeo(C.tk),s*.78,.55,-1.78,.4,W);sp.scale.setScalar(.8)}
 /* torre hexagonal con cúpula hongo y 37 mm corto */
 const M=vhMount32(g,'0',0,1.52,.42),tq=PB();pa(tq,gCyl(.58,.62,.78,6),Cc,0,.39,0,0,.5236);pa(tq,gCyl(.5,.58,.1,6),shade(Cc,.9),0,.83,0,0,.5236);pCyl(tq,.17,.2,.18,shade(Cc,.85),0,.97,-.05,0,0,0,10);pa(tq,gSph(.24,10,4,0,1.2),shade(Cc,.85),0,1.0,-.05,0,0,0,1,.5,1);
 for(let i=0;i<6;i++){const a=i/6*6.2832+.5236;pBox(tq,.12,.03,.02,DK,Math.sin(a)*.57,.62,Math.cos(a)*.57,0,a,0)}pBox(tq,.5,.5,.06,shade(Cc,.8),0,.38,-.58);
 vhRiv32(tq,-.3,.74,.5,.3,.74,.5,7,shade(Cc,.6));vhMark32(tq,.6,.42,0,'x',.36,side);vhMark32(tq,-.6,.42,0,'x',.36,side);pbMesh(tq,M.y);
 M.p.position.set(0,.4,.5);const gq=PB();pa(gq,gSph(.22,10,6),shade(Cc,.85),0,0,0,0,0,0,1,1,.6);pCyl(gq,.05,.055,.9,0x2a2c28,0,0,.5,1.5708,0,0,8);pCyl(gq,.07,.07,.08,0x2a2c28,0,0,.94,1.5708,0,0,8);pBox(gq,.04,.05,.2,DK,.15,.12,.12);pbMesh(gq,M.p);M.m.position.set(0,0,1.0);
 return{g,spec:{type:'tank',name:'el carro ligero Sokol',hp:1400,armB:.03,armX:.38,vmax:5.2,turn:.65,acc:1.4,hw:.98,hd:1.95,h:2.4,cz:-.1,zf:2.6,zb:-3.0,
  mounts:[{n:'0',kind:'gun',cal:.8,rng:180,yr:.9,arc:9,cd:5.5,dmg:75,r:4.5,vs:'both'}]}}}
/* --- carro medio veyrno «Vrak» (casco en caja, barbetas laterales con ametralladora, cañón corto 57 mm) --- */
  const _prev = vhTplLight32; // incluye el escalado V.GAI
  vhTplLight32 = function (side) {
    const r = vhTplLight50(side);
    // reaplicar el escalado que hacía el wrapper original (misma API)
    try { if (window.VEHICLES_AT_VGAI && VEHICLES_AT_VGAI.applyScaleToTemplate) return VEHICLES_AT_VGAI.applyScaleToTemplate(r, VEHICLES_AT_VGAI.tankScale); } catch (e) {}
    return r;
  };
  if (typeof VEH32 !== 'undefined' && VEH32.tpl) for (const k in VEH32.tpl) if (k.indexOf('tank_light|volsk') === 0) delete VEH32.tpl[k];
})();

/* =============================================================================
   v50.7 · Tanquista ametrallador de Veyrn (tank_medium Vrak)
   - Medio cuerpo fuera de la cúpula: cadera dentro del casco de la torre (la torre opaca oculta
     piernas y cintura, sin atravesarla), aro de escotilla y tapa abierta; torso y brazos afuera
     con las dos manos en la MG pesada sobre pivote. Gira con la torre, apunta al objetivo de la
     montura '1' (sustituye a la MG de barbeta derecha: 360°), cabecea y retrocede al disparar.
   - Efectos: fogonazo breve en la boca real del arma, humo tenue, casquillos de latón,
     trazadora sutil (1 de cada 3, fina y tenue), sonido mg15 con ráfagas de largo y ritmo variables.
   ============================================================================= */
(function () {
  'use strict';
  if (typeof VEH32 === 'undefined' || typeof vehSpawn32 !== 'function' || typeof mkSoldier !== 'function') return;
  const T = THREE, v3 = new T.Vector3(), v4 = new T.Vector3(), v5 = new T.Vector3();
  /* textura del fogonazo: estrella de 4 puntas con núcleo cálido */
  let flashTex = null;
  function mkFlashTex() {
    if (flashTex) return flashTex;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 24); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(.25, 'rgba(255,200,110,.8)'); g.addColorStop(1, 'rgba(255,140,40,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    x.fillStyle = 'rgba(255,220,150,.75)'; x.beginPath(); x.moveTo(32, 8); x.lineTo(35, 32); x.lineTo(32, 56); x.lineTo(29, 32); x.fill(); x.beginPath(); x.moveTo(8, 32); x.lineTo(32, 29); x.lineTo(56, 32); x.lineTo(32, 35); x.fill();
    return flashTex = new T.CanvasTexture(c);
  }
  /* casquillos: pool compartido */
  const CAS = []; let casI = 0;
  function casPool() {
    if (CAS.length) return;
    const geo = new T.BoxGeometry(.028, .028, .075), mat = new T.MeshLambertMaterial({ color: 0xb8923a });
    for (let i = 0; i < 28; i++) { const m = new T.Mesh(geo, mat); m.visible = false; scene.add(m); CAS.push({ m, t: 0, vx: 0, vy: 0, vz: 0, gy: 0, on: false }); }
  }
  function eject(G, v) {
    casPool(); const c = CAS[casI]; casI = (casI + 1) % CAS.length;
    G.port.getWorldPosition(v3); G.mg.getWorldQuaternion(G.q); v4.set(1, 0, 0).applyQuaternion(G.q); v5.set(0, 1, 0);
    c.m.position.copy(v3); c.vx = v4.x * (1.6 + Math.random() * 1.2) + (Math.random() - .5) * .6; c.vz = v4.z * (1.6 + Math.random() * 1.2) + (Math.random() - .5) * .6; c.vy = 1.4 + Math.random() * 1.3;
    c.gy = v.g.position.y + .05; c.t = 0; c.on = true; c.m.visible = true; c.m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); c.sp = 8 + Math.random() * 10;
  }
  function build(v) {
    const m0 = v.mounts[0], m1 = v.mounts[1]; if (!m0 || !m1 || !m0.y) return;
    const M = m0.y;
    /* sacar el comandante-cabeza genérico de la cúpula: lo reemplaza el ametrallador */
    for (const c of M.children.slice()) if (c.name === 'crew') { M.remove(c); const i = v.crew.indexOf(c); if (i >= 0) v.crew.splice(i, 1); }
    const sc = v.g.scale.x || 1, k = .97 / sc;
    const o = { g: mkSoldier({ coat: 0x3a3e46, hat: 'helm', scale: 1 }) }; if (typeof veyrn32 === 'function') try { veyrn32(o, 'crew'); } catch (e) {}
    const g = o.g, u = g.userData; g.scale.setScalar(k);
    for (const l of [u.l1, u.l2]) if (l) l.visible = false;           // piernas dentro de la torre: no se dibujan
    const CX = .3, CZ = -.3, HIP = .98;                                   // cúpula de la torre
    g.position.set(CX, HIP - .8 * k, CZ); g.name = 'gunner50';
    /* aro de escotilla y tapa abierta, en el color de la torre */
    const rq = PB(); const Cc = (typeof vhVC32 !== 'undefined' && vhVC32.veyrn) ? vhVC32.veyrn.c : 0x5e636a;
    pCyl(rq, .36, .38, .1, shade(Cc, .8), CX, 1.12, CZ, 0, 0, 0, 12); pCyl(rq, .33, .33, .03, 0x15171a, CX, 1.17, CZ, 0, 0, 0, 12);
    pbMesh(rq, M, VCV);
    /* pivote (nivel de empuñadura) y MG pesada */
    const pv = new T.Group(); pv.position.set(0, 1.32, .8); g.add(pv);
    const mg = new T.Group(); pv.add(mg);
    const q = PB(), K = 0x2a2c2e;
    pBox(q, .14, .16, .5, K, 0, 0, .15); pCyl(q, .07, .07, .62, 0x30332f, 0, .02, .66, 1.5708, 0, 0, 10);
    for (let i = 0; i < 4; i++) pBox(q, .15, .012, .02, 0x15171a, 0, .02, .46 + i * .12);
    pCyl(q, .022, .022, .32, K, 0, .02, 1.15, 1.5708, 0, 0, 6); pCyl(q, .042, .042, .08, 0x15171a, 0, .02, 1.34, 1.5708, 0, 0, 8);
    pBox(q, .5, .34, .03, shade(K, 1.15), 0, .1, .98); pBox(q, .62, .04, .05, K, 0, 0, -.02); pBox(q, .05, .13, .05, K, .27, 0, -.02); pBox(q, .05, .13, .05, K, -.27, 0, -.02);
    pBox(q, .15, .2, .32, 0x3a3c32, -.18, -.14, .34); pBox(q, .03, .1, .03, K, 0, .13, .3);
    pbMesh(q, mg, VCV);
    const post = PB(); pBox(post, .06, .84, .06, K, 0, -.42, .45); pBox(post, .3, .04, .3, K, 0, -.84, .45); pbMesh(post, pv, VCV);   // pivote hasta el techo
    const muz = new T.Object3D(); muz.position.set(0, .02, 1.4); mg.add(muz);
    const port = new T.Object3D(); port.position.set(.09, .03, .3); mg.add(port);
    const fl = new T.Sprite(new T.SpriteMaterial({ map: mkFlashTex(), color: 0xffe0a0, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: .65 })); fl.visible = false; fl.position.set(0, 0, .12); muz.add(fl);
    for (const a of [u.aR, u.aL]) if (a) { a.rotation.x = -1.3; a.rotation.y = -Math.sign(a.position.x || 1) * .18; }
    M.add(g);
    /* la montura 1 pasa a ser el arma del tanquista: boca real, 360° */
    if (m1.p) m1.p.visible = false; if (m1.y !== m1.p) m1.y.visible = false;
    m1.m = muz; m1.base = 0; m1.arc = 3.3; m1.yr = 1.8; m1.cd0 = 1.4; m1.y.rotation.y = 0;
    v.gun50x = { g, mg, pv, muz, port, fl, m1, m0, u, rec: 0, flash: 0, yaw: 0, q: new T.Quaternion(), shots: 0, wisp: 0, wt: 0, inB: false, bl: 0, arms: [u.aR, u.aL] };
  }
  const _s = vehSpawn32;
  vehSpawn32 = function (v) {
    const r = _s.apply(this, arguments);
    try { if (v && v.kind === 'tank_medium' && v.side === 'veyrn' && !v.gun50x) build(v); } catch (e) { console.warn('v50 gunner', e); }
    return r;
  };
  /* disparo: efectos propios, sin el fogonazo genérico ni el sonido de NPC */
  let mine = null, skipTrc = false;
  if (typeof trc16 === 'function') {
    const _t = trc16;
    trc16 = function () {
      if (!mine) return _t.apply(this, arguments);
      if (skipTrc) return;
      const r = _t.apply(this, arguments);
      try { const t = TRC[(trI - 1 + TRC.length) % TRC.length]; t.m.material.color.setHex(0xe6c47a); t.m.material.opacity = .45; t.m.scale.x = .55; t.m.scale.y = .55; t.m.scale.z = Math.min(3, t.m.scale.z * .6); } catch (e) {}
      return r;
    };
  }
  if (typeof npcShot === 'function') { const _n = npcShot; npcShot = function () { if (mine) return; return _n.apply(this, arguments); }; }
  if (typeof vhFireMG32 === 'function') {
    const _f = vhFireMG32;
    vhFireMG32 = function (v, m) {
      const G = v && v.gun50x; if (!G || m !== G.m1) return _f.apply(this, arguments);
      /* ráfaga de largo variable */
      if (!G.inB) { G.inB = true; G.bl = [3, 4, 5, 6, 8, 10][Math.random() * 6 | 0]; G.shots = 0; m.burst = Math.min(m.burst, G.bl - 1); }
      G.shots++;
      skipTrc = (G.shots % 3) !== 1; mine = G;
      try { _f.apply(this, arguments); } finally { mine = null; skipTrc = false; }
      m.bt = .07 + Math.random() * .06;                     // ritmo irregular
      if (m.burst <= 0) { G.inB = false; G.wisp = .9; m.cd = Math.max(m.cd, 1.0 + Math.random() * 1.6); }
      G.rec = 1; G.flash = .045 + Math.random() * .02; G.fl.material.rotation = Math.random() * 6.28; G.fl.scale.setScalar(.1 + Math.random() * .09); G.fl.visible = true;
      G.muz.getWorldPosition(v3);
      if (G.shots % 2) smoke(v3.x, v3.y, v3.z, .42 + Math.random() * .2, 1.0 + Math.random() * .5, 0xa9a9a4, .22, .1);
      if (G.shots % 2 === 0 || Math.random() < .3) eject(G, v);
      if (typeof samp34 === 'function') samp34('mg15', .55 + Math.random() * .3, .94 + Math.random() * .12, v3.x, v3.z, { reach: 28, max: 240 });
    };
  }
  const _u = update;
  update = function (dt) {
    const r = _u(dt);
    if (VEH32.list) for (const v of VEH32.list) {
      const G = v.gun50x; if (!G) continue;
      if (!v.alive) { if (G.g.visible) { G.g.visible = false; G.fl.visible = false; } continue; }
      const m1 = G.m1;
      let want = 0, pit = 0;
      if (m1.tgt) { want = m1.y.rotation.y - G.m0.y.rotation.y; want = Math.atan2(Math.sin(want), Math.cos(want)); pit = m1.pit || 0; }
      const d = Math.atan2(Math.sin(want - G.yaw), Math.cos(want - G.yaw)); G.yaw += d * Math.min(1, dt * 8);
      G.g.rotation.y = G.yaw;
      G.rec = Math.max(0, G.rec - dt * 12);
      G.mg.position.z = -G.rec * .07; G.pv.rotation.x = -pit * .9 - G.rec * .02;
      G.g.position.z = -.3 - G.rec * .02;
      for (const a of G.arms) if (a) a.rotation.x = -1.3 - pit * .7 + G.rec * .06;
      if (G.flash > 0) { G.flash -= dt; if (G.flash <= 0) G.fl.visible = false; }
      if (G.wisp > 0 && !G.inB) { G.wisp -= dt; G.wt -= dt; if (G.wt <= 0) { G.wt = .14; G.muz.getWorldPosition(v3); smoke(v3.x, v3.y, v3.z, .3, 1.2, 0xb4b4b0, .18, .07); } }
    }
    for (const c of CAS) if (c.on) {
      c.t += dt; c.vy -= 9.8 * dt; const p = c.m.position; p.x += c.vx * dt; p.y += c.vy * dt; p.z += c.vz * dt; c.m.rotation.x += c.sp * dt;
      if (p.y <= c.gy) { p.y = c.gy; c.vy = c.vy < -1 ? -c.vy * .3 : 0; c.vx *= .5; c.vz *= .5; c.sp *= .3; }
      if (c.t > 1.8) { c.on = false; c.m.visible = false; }
    }
    return r;
  };
})();
