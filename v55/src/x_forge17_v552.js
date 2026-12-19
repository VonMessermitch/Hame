/* ===== v55.2 · x_forge17_v552 · AETHRION 3D FORGE aplicado al nivel 17 (Golfo de Hierro) =====
   Capa aditiva sobre v55.1. Ejecuta al agente AETHRION 3D FORGE sobre el nivel 17:
     · 5 kits Medium Poly nuevos (toolkit FORGE compartido: Extrude con bisel, Lathe,
       Tube, Torus, color por vértice, 2 materiales, geometría fusionada y cacheada):
         f17_puesto_mando  → puesto de mando de campaña (mesa de mapas, teléfono, radio, farol, banquetas)
         f17_nido_mg       → puesto de munición de ametralladora (sacos, caja con cintas, latas, cañón de repuesto)
         f17_estacion      → andén de estación (poste de señal, tambores, cajones, cable, banco)
         f17_andamio       → muelle (bolardo con cabo, cajas, barril, poste con farol, gancho)
         f17_caja_municion → detalle de las cajas de munición del nivel 17 (crate17)
         veh_truck13       → kit de camión mkTruck13 (antena, repuesto, bidones, pala, cable, lona)
     · Colocación de piezas en el nivel 17 (coordenadas locales del nivel, X17):
         Puesto de Karsk (patio), Tres Cruces (3 cruces), estación/depósito, Drovna,
         puerto (3), puente de Orlov, orilla norte y final.
     · Reutiliza las piezas del catálogo PIEZAS50 creadas en v55.1
       (forja_puesto_municion, forja_barricada_madera, forja_garita_madera).
   No toca IA, vida, esqueleto ni colisiones existentes: los obstáculos nuevos van a obstB
   igual que cualquier pieza del nivel. Todo va en try/catch. */
(function(){
'use strict';
const W=window;
const F=W.AETHRION_FORGE;
if(!F||!F._||F.n17)return;
const T=W.THREE;if(!T)return;
F.n17=true;
const I=F._;
const K=I.K,C=I.C,mats=I.mats,kitGeo=I.kitGeo,tris=I.tris,bump=I.bump,VER=I.VER;

const R17={version:'1.0.0',build:'v55.2',kits:0,tris:0,placed:[],errs:[],built:false};
F.nivel17=R17;
function err(where,e){R17.errs.push(where+': '+((e&&e.message)||e))}
function XL(){try{return typeof X17!=='undefined'?X17:160000}catch(e){return 160000}}

/* ------------------------------------------------------------ perfiles */
const LAMP=[[0,0],[.07,0],[.085,.02],[.08,.1],[.06,.16],[.035,.19],[.03,.22],[0,.22]];
const BARRIL=[[0,0],[.2,0],[.25,.03],[.29,.14],[.3,.32],[.29,.5],[.25,.61],[.2,.64],[0,.64]];
const BOLARDO=[[0,0],[.2,0],[.2,.06],[.14,.1],[.12,.2],[.12,.4],[.15,.44],[.15,.5],[.1,.52],[0,.52]];

/* ------------------------------------------------------------ KIT 1 · puesto de mando de campaña */
function buildPuestoMando(){
  const k=K();
  /* mesa de mapas */
  k.rbox(1.7,.07,.95,C.WOOD,0,.78,0,0,0,0,.95,.025);
  for(const sx of[-.72,.72])for(const sz of[-.34,.34])k.rbox(.085,.76,.085,C.WOODD,sx,.39,sz,0,0,0,.93,.02);
  k.rbox(1.74,.05,.2,C.WOODD,0,.5,-.34,0,0,0,.9,.015);
  /* mapa y regla */
  k.rbox(.72,.012,.5,0xd8d0b0,-.22,.822,.02,0,.14,0,.97,.008);
  k.rbox(.2,.014,.03,C.BRASS,.25,.828,.18,0,-.5,0,.9,.006);
  k.cyl(.018,.018,.05,C.STEELD,-.5,.85,-.22,0,0,0,7,.9);
  /* teléfono de campaña */
  k.rbox(.28,.13,.2,C.STEELD,.5,.87,-.06,0,.1,0,.92,.02);
  k.tube([[-.61,.89,-.06],[-.52,.945,-.01],[-.43,.945,-.01],[-.37,.89,-.06]],.016,C.DARK,0,0,0,8,5,.95);
  k.cyl(.014,.014,.09,C.STEEL,.5,.87,-.06,0,0,1.5708,7);
  k.tor(.022,.007,C.STEEL,.63,.87,-.075,1.5708,0,0,4,8,.9);
  /* caja con estación de radio */
  k.rbox(.56,.36,.42,C.OLIVE,.48,.18,-.62,0,0,0,.94,.025);
  k.rbox(.6,.05,.46,C.WOODD,.48,.38,-.62,0,0,0,.9,.015);
  k.rbox(.42,.26,.28,C.DARK,.48,.52,-.62,0,0,0,.94,.02);
  for(const dx of[-.12,0,.12])k.cyl(.022,.022,.03,C.BRASS,.48+dx,.56,-.472,1.5708,0,0,7,.95);
  k.rbox(.18,.05,.01,C.GLAS,.54,.48,-.474,0,0,0,.9,.004);
  k.cyl(.007,.009,.9,C.STEELD,.66,.5,-.64,0,0,0,5,.9);
  k.cyl(.007,.009,.9,C.STEELD,.67,1.4,-.64,0,0,.05,5,.9);
  k.cyl(.03,.035,.05,C.DARK,.48,.68,-.62,0,0,0,7,.9);
  /* farol de campaña */
  k.cyl(.09,.1,.05,C.STEELD,-.72,.025,.5,0,0,0,10,.92);
  k.lathe(LAMP,9,C.GLAS,-.72,.05,.5,0,0,0,.95);
  k.cyl(.075,.085,.03,C.STEELD,-.72,.29,.5,0,0,0,9,.9);
  k.tor(.08,.01,C.STEELD,-.72,.32,.5,1.5708,0,0,4,10,.9);
  /* dos banquetas plegables */
  for(const [bx,bz,br] of[[.45,.62,.3],[-.5,.7,-.4]]){
    k.cyl(.17,.17,.04,C.WOOD,bx,.46,bz,0,br,0,10,.94);
    for(let i=0;i<3;i++){const a=br+i*2.094;k.rbox(.035,.45,.035,C.WOODD,bx+Math.sin(a)*.1,.23,bz+Math.cos(a)*.1,Math.cos(a)*.12,0,-Math.sin(a)*.12,.9,.012)}
  }
  /* caja de munición junto a la mesa */
  k.rbox(.44,.22,.26,C.OLIVE,-.52,.11,.2,0,.3,0,.93,.02);
  k.rbox(.46,.035,.28,C.WOODD,-.52,.23,.2,0,.3,0,.88,.012);
  k.rbox(.1,.02,.03,C.BRASS,-.52,.25,.09,0,.3,0,.9,.006);
  return k.build();
}

/* ------------------------------------------------------------ KIT 2 · puesto de munición de ametralladora */
function buildNidoMg(){
  const k=K();
  /* parapeto de sacos en L */
  for(let i=0;i<3;i++)k.rbox(.52,.2,.3,C.KHAKI,-.56+i*.52,.1,-.35,0,0,0,.96,.09);
  for(let i=0;i<2;i++)k.rbox(.5,.2,.3,C.CANV,-.3+i*.52,.3,-.35,0,.04,0,.94,.09);
  k.rbox(.46,.2,.3,C.KHAKI,-.05,.5,-.35,0,-.03,0,.93,.09);
  for(let i=0;i<2;i++)k.rbox(.34,.2,.5,C.CANV,.72-i*.04,.1+i*.2,-.1+i*.12,0,.15,0,.93,.09);
  /* caja de munición abierta con cartuchos */
  k.rbox(.5,.24,.3,C.OLIVE,-.42,.12,.18,0,.12,0,.94,.02);
  k.rbox(.5,.05,.3,C.WOODD,-.42,.25,.18,0,.12,0,.9,.014);
  k.rbox(.52,.03,.32,C.OLIVE,-.42,.42,-.1,-1.0,.12,0,.92,.014);
  for(let i=0;i<6;i++){const x=-.6+i*.072;k.cyl(.017,.017,.11,C.BRASS,x,.31,.17,0,0,0,6,.95);k.cone(.017,.05,C.STEELD,x,.39,.17,0,0,0,6,.92)}
  /* cinta de cartuchos colgando */
  k.tube([[-.36,.3,.3],[-.3,.22,.33],[-.22,.16,.34],[-.12,.12,.35]],.02,C.BRASS,0,0,0,8,5,.95);
  /* latas de agua y refrigerante */
  k.cyl(.13,.13,.4,C.OLIVE,.55,.2,.36,0,0,0,10,.93);
  k.cyl(.05,.05,.04,C.STEELD,.55,.42,.36,0,0,0,8,.9);
  k.tor(.07,.012,C.STEELD,.55,.44,.3,0,0,0,4,10,.9);
  k.cyl(.09,.09,.3,C.STEEL,.8,.15,.42,0,0,0,9,.9);
  k.cyl(.035,.035,.04,C.BRASS,.8,.32,.42,0,0,0,7,.92);
  /* cañón de repuesto sobre la caja */
  k.tube([[-.75,.27,.4],[-.35,.3,.44],[.05,.27,.42],[.34,.24,.4]],.032,C.STEEL,0,0,0,10,6,.92);
  /* vainas servidas */
  for(const [cx,cz,cr] of[[-.72,.02,.4],[-.66,-.06,1.1],[-.78,-.1,2.0],[-.25,.02,.7]])k.cyl(.018,.018,.075,C.BRASS,cx,.038,cz,1.5708,cr,0,6,.95);
  return k.build();
}

/* ------------------------------------------------------------ KIT 3 · andén de estación / depósito */
function buildEstacion(){
  const k=K();
  /* poste de señal */
  k.rbox(.34,.14,.34,C.STEELD,-.15,.07,0,0,0,0,.92,.02);
  k.cyl(.035,.045,2.1,C.IRON,-.15,1.15,0,0,0,0,8,.92);
  k.rbox(.9,.07,.07,C.IRON,.28,2.12,0,0,0,0,.9,.015);
  k.rbox(.62,.17,.04,C.RED,.5,1.98,0,0,0,.42,.94,.015);
  k.rbox(.24,.26,.24,C.DARK,-.15,2.32,0,0,0,0,.94,.02);
  k.rbox(.18,.18,.02,C.GLAS,-.15,2.32,.125,0,0,0,.95,.006);
  k.rbox(.18,.18,.02,C.GLAS,-.15,2.32,-.125,0,0,0,.95,.006);
  k.rbox(.02,.18,.18,C.GLAS,-.275,2.32,0,0,0,0,.95,.006);
  k.rbox(.02,.18,.18,C.GLAS,-.025,2.32,0,0,0,0,.95,.006);
  k.cone(.2,.16,C.IRON,-.15,2.53,0,0,.7854,0,4,.9);
  /* tambores de aceite */
  for(const [dx,dz,col] of[[.55,.28,C.OLIVE],[.52,.78,C.DARK]]){
    k.lathe(BARRIL,10,col,dx,0,dz,0,0,0,.95);
    k.tor(.295,.014,C.STEELD,dx,.2,dz,0,0,0,4,12,.9);
    k.tor(.295,.014,C.STEELD,dx,.44,dz,0,0,0,4,12,.9);
    k.cyl(.04,.04,.03,C.STEELD,dx,.66,dz,0,0,0,7,.9);
  }
  /* cajones de carga */
  k.rbox(.9,.5,.62,C.WOOD,0,.25,-.55,0,.14,0,.95,.025);
  k.rbox(.94,.06,.66,C.WOODD,0,.53,-.55,0,.14,0,.9,.015);
  k.rbox(.6,.38,.44,C.CANVD,-.02,.74,-.56,0,-.2,0,.94,.02);
  k.rbox(.62,.05,.46,C.WOODD,-.02,.95,-.56,0,-.2,0,.9,.014);
  for(const sx of[-.3,.3])k.rbox(.07,.1,.02,C.BRASS,sx,.33,-.21,0,.14,0,.88,.006);
  /* rollo de cable telefónico */
  k.tor(.2,.05,C.ROPE,.25,.06,.55,1.5708,0,0,5,14,.93);
  k.tor(.2,.05,C.ROPE,.25,.14,.55,1.5708,0,0,5,14,.9);
  k.tor(.18,.045,C.ROPE,.25,.21,.55,1.5708,0,.3,5,12,.86);
  /* banco de andén */
  k.rbox(1.15,.07,.32,C.WOOD,.35,.44,1.05,0,.06,0,.94,.02);
  for(const sx of[-.22,.22])k.rbox(.08,.42,.3,C.WOODD,.35+sx,.22,1.05,0,.06,0,.9,.015);
  return k.build();
}

/* ------------------------------------------------------------ KIT 4 · muelle */
function buildAndamio(){
  const k=K();
  /* bolardo con cabo enrollado */
  k.lathe(BOLARDO,10,C.IRON,0,0,0,0,0,0,.95);
  k.tor(.3,.05,C.ROPE,0,.08,0,1.5708,0,0,5,14,.92);
  k.tor(.3,.05,C.ROPE,0,.16,0,1.5708,0,.2,5,14,.9);
  k.tor(.27,.045,C.ROPE,0,.23,0,1.5708,0,.4,5,12,.86);
  /* cajas de carga */
  k.rbox(.8,.3,.5,C.CANV,-.65,.15,.42,0,.2,0,.94,.02);
  k.rbox(.84,.05,.54,C.WOODD,-.65,.32,.42,0,.2,0,.9,.015);
  k.rbox(.74,.28,.46,C.WOOD,-.62,.62,.44,0,-.12,0,.94,.02);
  k.rbox(.78,.05,.5,C.WOODD,-.62,.78,.44,0,-.12,0,.9,.015);
  for(const sx of[-.35,.35])k.rbox(.08,.06,.04,C.BRASS,-.62+sx,.66,.44+.24,0,-.12,0,.88,.006);
  /* barril de madera */
  k.lathe(BARRIL,10,C.WOODD,.62,0,.5,0,0,0,1);
  k.tor(.3,.016,C.IRON,.62,.14,.5,0,0,0,4,12,.9);
  k.tor(.305,.016,C.IRON,.62,.46,.5,0,0,0,4,12,.9);
  k.cyl(.24,.24,.03,C.WOOD,.62,.65,.5,0,0,0,10,.93);
  /* poste con farol */
  k.cyl(.032,.042,1.75,C.WOODD,-.95,.87,-.15,0,0,0,8,.93);
  k.rbox(.4,.05,.05,C.WOODD,-.78,1.7,-.15,0,0,0,.9,.015);
  k.cyl(.012,.012,.12,C.IRON,-.6,1.62,-.15,0,0,0,5,.9);
  k.cyl(.07,.08,.03,C.STEELD,-.6,1.55,-.15,0,0,0,9,.9);
  k.lathe(LAMP,8,C.GLAS,-.6,1.4,-.15,0,0,0,.72);
  k.cyl(.06,.065,.025,C.STEELD,-.6,1.4,-.15,0,0,0,8,.9);
  k.tor(.045,.008,C.STEELD,-.6,1.585,-.15,1.5708,0,0,4,8,.9);
  /* gancho de estiba */
  k.tube([[.35,.03,.25],[.48,.05,.38],[.62,.08,.36],[.72,.14,.28],[.68,.2,.22]],.02,C.STEELD,0,0,0,10,5,.92);
  return k.build();
}

/* ------------------------------------------------------------ KIT 5 · caja de munición (crate17) */
function buildCajaMunicion(){
  const k=K();
  k.rbox(.52,.26,.32,C.OLIVE,0,.13,0,0,0,0,.94,.02);
  k.rbox(.54,.05,.34,C.WOODD,0,.28,0,0,0,0,.9,.014);
  k.rbox(.56,.03,.34,C.OLIVE,0,.46,-.2,-1.05,0,0,.92,.014);
  k.rbox(.1,.04,.03,C.BRASS,0,.31,.17,0,0,0,.9,.008);
  k.rbox(.1,.04,.03,C.BRASS,-.2,.31,-.16,0,0,0,.9,.008);
  for(let i=0;i<4;i++){const x=-.18+i*.12;k.cyl(.02,.02,.12,C.BRASS,x,.31,.02,0,0,0,6,.95);k.cone(.02,.05,C.STEELD,x,.395,.02,0,0,0,6,.92)}
  k.cyl(.09,.09,.14,C.BRASS,.36,.07,.12,0,0,0,9,.9);
  k.cyl(.085,.085,.02,C.STEELD,.36,.15,.12,0,0,0,9,.88);
  k.rbox(.6,.02,.05,C.LEA,0,.24,.19,0,0,0,.9,.006);
  return k.build();
}

/* ------------------------------------------------------------ KIT 6 · camión mkTruck13 (espacio del vehículo: +Z adelante) */
function buildTruck13Kit(){
  const k=K();
  /* antena */
  k.cyl(.012,.016,.09,C.DARK,.55,2.47,.9,0,0,0,6,.9);
  k.cyl(.007,.01,1.6,C.DARK,.55,3.3,.9,0,0,.05,5,.9);
  /* rueda de repuesto trasera */
  k.cyl(.4,.4,.2,C.DARK,0,1.85,-3.44,1.5708,0,0,14,.95);
  k.cyl(.13,.13,.22,C.IRON,0,1.85,-3.44,1.5708,0,0,10,.9);
  /* bidones en estribos */
  for(const s of[-1,1]){
    k.rbox(.16,.36,.3,C.OLIVE,s*1.03,1.22,2.75,0,0,0,.94,.02);
    k.cyl(.028,.028,.04,C.STEELD,s*1.03,1.42,2.75,0,0,0,6,.9);
    k.rbox(.035,.035,.2,C.STEELD,s*1.03,1.42,2.75,0,0,0,.9,.01);
  }
  /* caja de estiba en el estribo derecho */
  k.rbox(.3,.3,.75,C.OLIVE,1.03,1.2,.8,0,0,0,.94,.025);
  k.rbox(.31,.04,.77,C.WOODD,1.03,1.36,.8,0,0,0,.88,.012);
  /* pala al costado izquierdo */
  k.rbox(.045,.045,1.15,C.WOOD,-1.1,1.42,-.1,0,0,0,.94,.015);
  k.rbox(.2,.28,.035,C.STEEL,-1.1,1.42,-.76,0,0,0,.9,.02);
  /* cable de remolque */
  k.tube([[-1.02,1.05,-3.0],[-1.07,1.0,-1.2],[-1.07,1.0,.6],[-1.02,1.05,1.5]],.02,C.STEELD,0,0,0,12,5,.9);
  /* lona enrollada sobre la capota */
  k.rbox(1.4,.15,.24,C.CANVD,0,2.6,-1.6,0,0,0,.94,.05);
  k.tor(.13,.012,C.LEAD,-.5,2.6,-1.6,0,0,1.5708,4,12,.9);
  k.tor(.13,.012,C.LEAD,.5,2.6,-1.6,0,0,1.5708,4,12,.9);
  return k.build();
}

const KITS={
  f17_puesto_mando:buildPuestoMando,
  f17_nido_mg:buildNidoMg,
  f17_estacion:buildEstacion,
  f17_andamio:buildAndamio,
  f17_caja_municion:buildCajaMunicion,
  veh_truck13:buildTruck13Kit
};

/* ------------------------------------------------------------ colocación */
function placeKit(key,localX,z,ry,y){
  const geo=kitGeo(key,KITS[key]);
  const m=new T.Mesh(geo,mats().c);
  m.name='fg_'+key;m.userData.forge=1;m.userData.forgeKit=key;m.userData.v552=1;
  m.position.set(XL()+localX,y||0,z);m.rotation.y=ry||0;
  scene.add(m);
  const t=tris(geo);
  R17.kits++;R17.tris+=t;VER.kits++;bump('arquitectura',t);
  R17.placed.push(key+'@'+localX+','+z);
  return m;
}
function placePiece(id,localX,z,ry,opts){
  const PZ=W.PIEZAS50&&W.PIEZAS50.byId;
  const p=PZ&&PZ[id];
  if(!p||typeof p.crear!=='function')return null;
  const r=p.crear(XL()+localX,z,ry||0,opts||{});
  R17.placed.push(id+'@'+localX+','+z);
  return r;
}

/* [tipo, id, x local, z, giro] — coordenadas locales del nivel 17 (X17 + x) */
const PLAN=[
  /* I · Puesto de Karsk: patio de la barraca y portón norte */
  ['k','f17_puesto_mando',30.5,13.6,.12],
  ['p','forja_puesto_municion',36.8,13.4,-.22],
  ['p','forja_garita_madera',24.3,2.6,.05],
  ['p','forja_barricada_madera',38.2,8.0,.06],
  /* III · Las Tres Cruces: nido de ametralladora, puesto de munición y cajas (cruce 1, 2 y 3) */
  ['k','f17_nido_mg',2.3,-259.2,-.35],
  ['p','forja_puesto_municion',-4.8,-257.6,.4],
  ['k','f17_nido_mg',-77.7,-254.4,.25],
  ['p','forja_puesto_municion',-85.5,-254.0,-.3],
  ['k','f17_nido_mg',72.3,-254.4,-.2],
  ['p','forja_puesto_municion',65.5,-254.0,.35],
  /* IV · Estación / depósito y control de vía */
  ['k','f17_estacion',-43.5,-487.0,.15],
  ['k','f17_estacion',-20.5,-466.5,-.4],
  ['p','forja_puesto_municion',-41.5,-482.0,1.4],
  /* V · Complejo Drovna (talleres) */
  ['k','f17_estacion',-57.4,-609.5,.2],
  ['p','forja_puesto_municion',-57.5,-594.5,.1],
  ['p','forja_barricada_madera',-57.2,-626.5,.04],
  /* V · Puerto de Karsk (tres puestos de muelle en tierra) */
  ['k','f17_andamio',145.2,-646.5,-1.25],
  ['k','f17_andamio',144.6,-700.5,-.9],
  ['k','f17_andamio',147.8,-672.0,-1.5],
  /* VI · Puente de Orlov: cabeceras sur */
  ['p','forja_garita_madera',-30.3,-751.6,.12],
  ['p','forja_puesto_municion',-9.6,-751.4,-.25],
  /* VI · Orilla norte: retaguardia de trinchera y puesto final */
  ['p','forja_garita_madera',-11.0,-827.0,.1],
  ['p','forja_puesto_municion',-30.0,-832.0,.3],
  ['k','f17_nido_mg',-57.0,-832.5,.2],
  ['k','f17_puesto_mando',-8.5,-916.0,-.5]
];

function forjarNivel17(){
  if(R17.built)return;
  R17.built=true;
  for(const it of PLAN){
    try{
      if(it[0]==='k')placeKit(it[1],it[2],it[3],it[4]);
      else placePiece(it[1],it[2],it[3],it[4]);
    }catch(e){err(it[0]+':'+it[1],e)}
  }
}

/* ------------------------------------------------------------ ganchos del nivel 17 */
/* cajas de munición propias del nivel (crate17): cada caja recibe detalle FORGE al lado */
try{
  if(typeof crate17==='function'){
    const _cr=crate17;
    crate17=function(x,z){
      const r=_cr.apply(this,arguments);
      try{placeKit('f17_caja_municion',(+x)+.95,z+.5,.15)}catch(e){err('crate17',e)}
      return r;
    };
  }
}catch(e){err('hook crate17',e)}

/* camiones mkTruck13 (nivel 17 y otros): kit FORGE colgado del grupo del vehículo */
try{
  if(typeof mkTruck13==='function'){
    const _tr=mkTruck13;
    mkTruck13=function(){
      const g=_tr.apply(this,arguments);
      try{
        if(g&&g.isObject3D&&g.userData&&!g.userData.__fgT13){
          g.userData.__fgT13=1;
          const geo=kitGeo('veh_truck13',buildTruck13Kit);
          const m=new T.Mesh(geo,mats().c);
          m.name='fg_veh_truck13';m.userData.forge=1;m.userData.forgeKit='veh_truck13';m.userData.v552=1;
          g.add(m);
          const t=tris(geo);
          R17.kits++;R17.tris+=t;VER.kits++;bump('vehiculo',t);
          R17.placed.push('veh_truck13');
        }
      }catch(e){err('mkTruck13',e)}
      return g;
    };
  }
}catch(e){err('hook mkTruck13',e)}

/* el entorno del nivel 17 se arma en env17(): después de buildKarsk17 + props17 se coloca FORGE */
try{
  if(typeof env17==='function'){
    const _env=env17;
    let done=false;
    env17=function(){
      const r=_env.apply(this,arguments);
      if(!done){done=true;try{forjarNivel17()}catch(e){err('env17',e)}}
      return r;
    };
  }
}catch(e){err('hook env17',e)}

/* ------------------------------------------------------------ verificación */
function checkGeo(key,geo){
  const ok={name:key,tris:Math.round(tris(geo)),verts:geo.attributes.position?geo.attributes.position.count:0,ok:false,why:''};
  const A=geo.attributes;
  if(!A.position||!A.normal||!A.uv||!A.color){ok.why='atributos';return ok}
  const P=A.position.array,N=A.normal.array;let bad=0;
  for(let i=0;i<P.length;i++)if(!isFinite(P[i]))bad++;
  for(let i=0;i<N.length;i++)if(!isFinite(N[i]))bad++;
  if(bad){ok.why='NaN';return ok}
  const bb=geo.boundingBox;if(!bb){geo.computeBoundingBox()}
  const b2=geo.boundingBox;
  const sx=b2.max.x-b2.min.x,sy=b2.max.y-b2.min.y,sz=b2.max.z-b2.min.z;
  if(!(isFinite(sx)&&isFinite(sy)&&isFinite(sz))||sx+sy+sz<.05){ok.why='bbox';return ok}
  ok.dims=[+sx.toFixed(2),+sy.toFixed(2),+sz.toFixed(2)];
  ok.tris>=12&&(ok.ok=true);
  return ok;
}
F.selfTest17=function(){
  mats();
  const checks=[],lines=[];let pass=true;
  for(const key in KITS){
    let geo=null,er='';
    try{geo=kitGeo(key,KITS[key])}catch(e){er=String((e&&e.message)||e)}
    if(!geo){checks.push({name:key,ok:false,why:er});pass=false;lines.push('FAIL '+key+' '+er);continue}
    const c=checkGeo(key,geo);checks.push(c);if(!c.ok)pass=false;
    lines.push((c.ok?'OK ':'FAIL ')+key+' tris='+c.tris+' verts='+c.verts+(c.dims?' dims='+c.dims.join('x'):'')+(c.why?' ('+c.why+')':''));
  }
  return {pass:pass,total:checks.length,failed:checks.filter(c=>!c.ok).length,checks:checks,lines:lines};
};
F.audit17=function(){
  let sceneForge=0,bad=0;
  try{
    scene.traverse(o=>{
      if(o.isMesh&&o.userData&&o.userData.forge===1){
        sceneForge++;
        const P=o.geometry&&o.geometry.attributes&&o.geometry.attributes.position;
        if(P){for(let i=0;i<P.array.length;i+=97)if(!isFinite(P.array[i])){bad++;break}}
      }
    });
  }catch(e){}
  const lines=[
    'AETHRION 3D FORGE · NIVEL 17 (build '+R17.build+')',
    'colocado: '+R17.built+' | piezas/kits FORGE nivel 17: '+R17.kits+' | tris: '+Math.round(R17.tris),
    'ubicaciones: '+R17.placed.length+(R17.placed.length?' → '+R17.placed.slice(0,8).join(' ; ')+(R17.placed.length>8?' …':''):''),
    'mallas forge en escena: '+sceneForge+' | NaN: '+bad,
    'errores nivel 17: '+R17.errs.length+(R17.errs.length?' → '+R17.errs.join(' ; '):'')
  ];
  return {ok:bad===0&&R17.errs.length===0,lines:lines,value:{version:R17.version,build:R17.build,built:R17.built,kits:R17.kits,tris:Math.round(R17.tris),placed:R17.placed.slice(),sceneForge:sceneForge,bad:bad,errs:R17.errs.slice()}};
};

/* consola: forge17 / forge17test */
try{
  const MC=W.MRAE&&W.MRAE.Console;
  if(MC&&typeof MC.exec==='function'&&!MC.__forge17Hook){
    const _ex=MC.exec;
    MC.exec=function(line){
      const s=String(line||'').trim(),cmd=s.split(/\s+/)[0].toLowerCase();
      if(cmd==='forge17'||cmd==='forgeaudit17'){const a=F.audit17();return {ok:a.ok,lines:a.lines,value:a.value}}
      if(cmd==='forge17test'){const r=F.selfTest17();return {ok:r.pass,lines:r.lines,value:r}}
      return _ex.apply(this,arguments);
    };
    MC.__forge17Hook=1;
  }
}catch(e){}
})();
