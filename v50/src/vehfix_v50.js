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
