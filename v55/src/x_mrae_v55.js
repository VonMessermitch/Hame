/* =====================================================================
   v55 · MRAE INTEGRACIÓN EN EL JUEGO (capa aditiva sobre v54)
   Usa el recurso independiente v55mrae/mrae_skeleton_anim.js (window.MRAE)
   y lo conecta al juego sin redefinir nada anterior:

   1) mkSoldier: adjunta el rig MRAE y agrega manos visibles con dedos.
   2) NPC11 (npcAnim11): locomoción MRAE sincronizada con el desplazamiento
      real y apuntado coordinado de torso/cabeza para tiradores.
   3) Guarnición/vanguardia (garPose): locomoción sincronizada y apuntado
      del torso/cabeza hacia el blanco (los brazos siguen con aimPose22).
   4) Dotación MG-15 del fiordo (pose54): apuntado del tirador/servidor.
   5) Primera persona: agrega el nodo gun + boca (muzzle) al rig MG.
   6) Runtime MRAE (melee, overlays) y auto-adjunto de soldados vivos.
   ===================================================================== */
(function(){
'use strict';
const G=window;
const MRAE=G.MRAE;
if(!MRAE){if(G.console)console.warn('[v55 MRAE] falta el recurso v55mrae/mrae_skeleton_anim.js');return;}
if(G.__MRAE_GAME_V55__)return;
G.__MRAE_GAME_V55__=true;
const T=G.THREE;
const V3=T.Vector3;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const tmpV=new V3(),tmpV2=new V3();
const GAME={
 version:'2.0.0',build:'v55',
 hooks:[],
 npc:{calls:0,animated:0,moving:0,aiming:0},
 guards:{calls:0,aiming:0,moving:0},
 mg:{fixed:false,aimCalls:0},
 fingers:{enabled:false},
 hands:{enabled:false,meshes:0,replaced:0,model:'mano-v1'}
};
MRAE.Core.config.autoAttach=true;
MRAE.Core.config.visibleFingers=(typeof G!=='undefined'&&typeof G.detail!=='undefined')?G.detail>0:true;
MRAE.Core.config.breath=true;

/* ------------------------------------------------------------------ */
/* MANOS MODELADAS (reemplazan el bloque de la vieja mano)             */
/* Muñeca + palma + eminencia tenar + 5 dedos de 3 falanges + uñas.    */
/* Una malla fusionada por mano, colgada de la muñeca mR/mL. El cubo   */
/* .15×.15×.15 del antebrazo se recorta de la malla fusionada y los    */
/* bloques de guante sueltos (v50) se quitan; su color pasa a la mano. */
/* ------------------------------------------------------------------ */
const HGEO={};
const HAND_SKIN_FALLBACK=0xc49468;
function rgbHex(a,o){return ((a[o]*255|0)<<16)|((a[o+1]*255|0)<<8)|(a[o+2]*255|0)}
function handGeo(side,col){
 const key=side+'|'+col;if(HGEO[key])return HGEO[key];
 if(typeof PB!=='function'||typeof pBox!=='function'||typeof pbGeo!=='function'||typeof pa!=='function'||typeof shade!=='function')return null;
 const q=PB(),d=side==='R'?1:-1;
 const skin=col,skinD=shade(col,.86),skinL=shade(col,1.07);
 const nail=(typeof mixC==='function')?mixC(col,0xd9b79c,.4):skinL;
 const hasSph=typeof gSph==='function';
 const S=(r,x,y,z,c)=>{if(hasSph)pa(q,gSph(r,6,4),c||skinD,x,y,z)};
 /* muñeca: entra en la manga y empalma con el dorso sin hueco */
 pBox(q,.062,.046,.052,skinD,0,.062,0,0,0,0,.03);
 pBox(q,.07,.052,.058,skin,0,.022,0,0,0,0,.03);
 /* dorso de la mano: estrecho en la muñeca, ancho en los nudillos */
 pBox(q,.072,.05,.038,skin,0,-.006,.004,0,0,0,.04);
 pBox(q,.086,.056,.036,skin,0,-.053,.004,0,0,0,.04);
 pBox(q,.078,.058,.04,skinD,0,-.03,-.001,0,0,0,.03);
 /* eminencia tenar (pulgar) e hipotenar (meñique) */
 pBox(q,.034,.054,.036,skin,.034*d,-.03,-.004,0,0,-.22*d,.03);
 S(.017,.038*d,-.03,-.004);S(.017,.036*d,-.052,-.006);
 pBox(q,.024,.052,.03,skinD,-.032*d,-.036,-.002,0,0,-.1*d,.03);
 /* arco de nudillos y cuatro nudillos */
 pBox(q,.088,.018,.04,skin,0,-.078,.003,0,0,0,.03);
 for(const kx of [.031,.0105,-.0105,-.031])S(.0095,kx*d,-.074,.012,skin);
 /* índice, medio, anular, meñique: 3 falanges, flexión relajada hacia la palma (-z) */
 const F=[
  {x:.031,z:.002,L:[.040,.026,.021],w:.0182,rx:[.22,.48,.30],rz:.06},
  {x:.0105,z:.003,L:[.044,.028,.022],w:.0186,rx:[.26,.50,.32],rz:.015},
  {x:-.0105,z:.002,L:[.040,.027,.021],w:.0178,rx:[.30,.52,.34],rz:-.035},
  {x:-.031,z:.001,L:[.032,.022,.018],w:.0162,rx:[.34,.54,.36],rz:-.10}
 ];
 for(const f of F){
  let px=f.x*d,py=-.074,pz=f.z,w=f.w;
  const rz=f.rz*d;
  S(w*.5,px,py,pz);
  for(let j=0;j<3;j++){
   const L=f.L[j],a=f.rx[j],wc=w*(j===0?1:j===1?.9:.8),th=wc*.95;
   const vx=Math.sin(rz),vy=-Math.cos(rz)*Math.cos(a),vz=-Math.cos(rz)*Math.sin(a);
   const cx=px+vx*L/2,cy=py+vy*L/2,cz=pz+vz*L/2;
   pBox(q,wc,L*1.07,th,(j===2?skinD:skin),cx,cy,cz,a,0,rz,.03);
   if(j<2)S(wc*.5,px+vx*L,py+vy*L,pz+vz*L);
   else{
    S(wc*.42,px+vx*L*.92,py+vy*L*.92,pz+vz*L*.92);
    pBox(q,wc*.62,L*.5,.005,nail,cx,cy-Math.sin(a)*th*.42,cz+Math.cos(a)*th*.42,a,0,rz,.01);
   }
   px+=vx*L;py+=vy*L;pz+=vz*L;w=wc;
  }
 }
 /* pulgar: sale de la base de la eminencia tenar y se opone a los dedos */
 {
  let px=.039*d,py=-.02,pz=-.008,w=.0225;
  const rz=-.5*d,TH=[.036,.029,.023],TA=[.34,.5,.42];
  S(.019,.04*d,-.026,-.004);
  for(let j=0;j<3;j++){
   const L=TH[j],a=TA[j],wc=w*(j===0?1:j===1?.88:.78),th=wc*.95;
   const vx=Math.sin(rz),vy=-Math.cos(rz)*Math.cos(a),vz=-Math.cos(rz)*Math.sin(a);
   const cx=px+vx*L/2,cy=py+vy*L/2,cz=pz+vz*L/2;
   pBox(q,wc,L*1.07,th,(j===2?skinD:skin),cx,cy,cz,a,0,rz,.03);
   if(j<2)S(wc*.52,px+vx*L,py+vy*L,pz+vz*L);
   else{
    S(wc*.42,px+vx*L*.9,py+vy*L*.9,pz+vz*L*.9);
    pBox(q,wc*.6,L*.5,.005,nail,cx,cy-Math.sin(a)*th*.42,cz+Math.cos(a)*th*.42,a,0,rz,.01);
   }
   px+=vx*L;py+=vy*L;pz+=vz*L;w=wc;
  }
 }
 const geo=pbGeo(q);geo.scale(1.16,1.16,1.16);HGEO[key]=geo;return geo;
}
/* recorta el bloque de la mano vieja de la malla del antebrazo (e) y quita
   bloques de guante sueltos. Devuelve triángulos quitados y color hallado. */
function stripOldHand(g,side){
 const u=g&&g.userData;if(!u)return {cut:0,col:null};
 const e=u[side==='R'?'eR':'eL'];if(!e)return {cut:0,col:null};
 let cut=0,col=null;
 for(const c of e.children.slice()){
  if(!c||!c.isMesh||!c.geometry||!c.geometry.attributes||!c.geometry.attributes.position)continue;
  if(c.userData&&c.userData.mraePart)continue;
  const geo=c.geometry,pos=geo.attributes.position;
  geo.computeBoundingBox();const bb=geo.boundingBox;if(!bb)continue;
  if(bb.min.y>=-.345)continue;
  const cAttr=geo.attributes.color;
  if(bb.max.y>=-.25){
   /* malla fusionada del antebrazo: se quitan los triángulos del cubo mano */
   const idx=geo.index?geo.index.array:null;if(!idx)continue;
   const keep=[];let localCut=0;
   for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],d=idx[i+2];
    if(pos.getY(a)<-.338&&pos.getY(b)<-.338&&pos.getY(d)<-.338){
     if(col===null&&cAttr)col=rgbHex(cAttr.array,a*3);
     localCut++;continue;
    }
    keep.push(a,b,d);
   }
   if(localCut>0){
    const ng=new T.BufferGeometry();
    for(const k in geo.attributes)ng.setAttribute(k,geo.attributes[k]);
    ng.setIndex(new T.BufferAttribute(keep.length>65000?new Uint32Array(keep):new Uint16Array(keep),1));
    ng.computeBoundingSphere();ng.computeBoundingBox();
    c.geometry=ng;cut+=localCut;
   }
  }else{
   /* bloque de guante suelto: se quita entero */
   if(col===null&&cAttr&&cAttr.array.length>=3)col=rgbHex(cAttr.array,0);
   if(c.parent)c.parent.remove(c);cut++;
  }
 }
 return {cut,col};
}
function meshHasHandBlock(geo){
 try{
  if(!geo||!geo.index)return false;const p=geo.attributes.position,ix=geo.index.array;
  for(let i=0;i<ix.length;i+=3){if(p.getY(ix[i])<-.338&&p.getY(ix[i+1])<-.338&&p.getY(ix[i+2])<-.338)return true}
 }catch(e){}
 return false;
}
function cleanHandBlocks(g){
 const u=g&&g.userData;if(!u)return;
 for(const side of ['R','L']){
  const e=u[side==='R'?'eR':'eL'],m=u[side==='R'?'mR':'mL'];if(!e||!m)continue;
  for(const c of e.children.slice()){
   if(!c||!c.isMesh||!c.geometry||(c.userData&&c.userData.mraePart))continue;
   const geo=c.geometry;if(!geo.attributes||!geo.attributes.position)continue;
   geo.computeBoundingBox();const bb=geo.boundingBox;if(!bb)continue;
   if(bb.min.y<-0.30&&bb.max.y<-0.20&&c.parent)e.remove(c);
  }
  for(const c of m.children.slice())if(c.name==='mrae_fingers'+side)m.remove(c);
 }
}
function handInfo(g){
 const u=g&&g.userData,out={};
 for(const side of ['R','L']){
  const m=u&&u[side==='R'?'mR':'mL'],e=u&&u[side==='R'?'eR':'eL'];
  let mesh=null;
  if(m)for(const c of m.children)if(c.userData&&c.userData.mraeHandMesh===side){mesh=c;break}
  const gx=mesh&&mesh.geometry;
  const tris=gx&&gx.index?gx.index.count/3:(gx&&gx.attributes?gx.attributes.position.count/3:0);
  let old=false;
  if(e)for(const c of e.children){if(!c.isMesh||!c.geometry||(c.userData&&c.userData.mraePart))continue;if(meshHasHandBlock(c.geometry)){old=true;break}}
  out[side]={mesh:!!mesh,tris:Math.round(tris),oldBlock:old};
 }
 return out;
}
function addVisibleHand(g){
 try{
  const u=g&&g.userData;if(!u||u.__mraeHands)return;
  if(!MRAE.Core.config.visibleFingers)return;
  if(!u.mR||!u.mL||!u.eR||!u.eL)return;
  if(typeof VCM==='undefined')return;
  cleanHandBlocks(g);
  for(const side of ['R','L']){
   const h=u[side==='R'?'mR':'mL'];
   const info=stripOldHand(g,side);
   const col=info.col!==null&&info.col!==undefined?info.col:HAND_SKIN_FALLBACK;
   const geo=handGeo(side,col);if(!geo)continue;
   const m=new T.Mesh(geo,VCM);m.name='mrae_hand'+side;m.userData.mraeHandMesh=side;m.userData.mraePart=1;
   h.add(m);u.__mraeHands=(u.__mraeHands||0)+1;
   if(info.cut)GAME.hands.replaced+=info.cut;
  }
  if(u.__mraeHands){u.__mraeFingersMesh=1;GAME.hands.meshes+=u.__mraeHands;GAME.hands.enabled=true;GAME.fingers.enabled=true}
 }catch(e){}
}
const addVisibleFingers=addVisibleHand; /* compatibilidad con el nombre anterior */

/* ------------------------------------------------------------------ */
/* 1 · mkSoldier: rig MRAE automático + manos visibles                 */
/* ------------------------------------------------------------------ */
try{
 const _mk=G.mkSoldier;
 if(typeof _mk==='function'&&!_mk.__mrae55){
  G.mkSoldier=function(o){
   const g=_mk.apply(this,arguments);
   try{
    if(g&&g.userData&&g.userData.aR){
     /* cerrar hueco entre antebrazo y muñeca para que la mano solape el cubo viejo */
     if(g.userData.mR)g.userData.mR.position.y=-.36;
     if(g.userData.mL)g.userData.mL.position.y=-.36;
     if(MRAE.Rigging.attach(g))addVisibleFingers(g);
    }
   }catch(e){}
   return g;
  };
  G.mkSoldier.__mrae55=1;G.mkSoldier.__original55=_mk;
  GAME.hooks.push('mkSoldier');
 }
}catch(e){}

/* ------------------------------------------------------------------ */
/* OBJETIVOS DE APUNTADO                                               */
/* ------------------------------------------------------------------ */
function nearestLandEnemy(x,z,maxD){
 let best=null,bd=maxD||90;
 try{
  if(typeof alive28==='function'){
   for(const e of alive28('land')){
    if(!e||!e.g||!e.g.visible)continue;
    const p=e.g.position,d=Math.hypot(p.x-x,p.z-z);
    if(d<bd){bd=d;best=p}
   }
  }
 }catch(e){}
 if(best)return best;
 try{
  if(typeof enemies!=='undefined'&&enemies){
   for(const e of enemies){
    if(!e||!e.active||!e.g)continue;
    const p=e.g.position,d=Math.hypot(p.x-x,p.z-z);
    if(d<bd){bd=d;best=p}
   }
  }
 }catch(e){}
 return best;
}
function resolveNpcTarget(n,act){
 try{
  if(n.tg){
   const t=n.tg;
   if(t.g&&t.g.position)return tmpV.set(t.g.position.x,t.g.position.y+1.25*(t.g.userData&&t.g.userData.s||1),t.g.position.z);
   if(typeof t.x==='number')return tmpV.set(t.x,(typeof t.y==='number'?t.y:1.3),t.z);
  }
  const g=n.g,p=g.position;
  if(act==='crouchaim'||act==='mgfire'||act==='mgload'){
   const e=nearestLandEnemy(p.x,p.z,85);
   if(e)return tmpV.set(e.x,e.y+1.25,e.z);
  }
  if(act==='aim'){
   if(typeof P!=='undefined'&&P&&P.g){const q=P.g.position;return tmpV.set(q.x,q.y+1.35,q.z)}
  }
  /* sin blanco: mirar al frente del personaje */
  g.getWorldDirection(tmpV2);
  return tmpV.copy(p).addScaledVector(tmpV2,12).setY(p.y+1.4);
 }catch(e){return null}
}

/* ------------------------------------------------------------------ */
/* 2 · NPC11: locomoción sincronizada y apuntado de tiradores          */
/* ------------------------------------------------------------------ */
const LOCO_ACTS={walk:1,run:1,march:1,idle:1,behind:1,point:1,carry:1,argue:1,crouchaim:1};
const NO_ARMS={march:1,carry:1,crouchaim:1};
function npcTick(n,dt){
 try{
  const g=n&&n.g;if(!g||!g.visible||!g.userData)return;
  let m=MRAE.Rigging.get(g);
  if(!m){m=MRAE.Rigging.attach(g);if(m)addVisibleFingers(g)}
  if(!m)return;
  const u=g.userData,act=n.act;
  GAME.npc.calls++;
  /* locomoción: la fase sale del desplazamiento real del grupo */
  if(LOCO_ACTS[act]){
   const before=MRAE.Locomotion.init(g);
   const moved=MRAE.Locomotion.apply(g,dt,{arms:!NO_ARMS[act],crouch:act==='crouchaim',weight:1});
   if(moved){
    GAME.npc.animated++;
    if(before&&before.speed>.35)GAME.npc.moving++;
   }
  }
  /* apuntado de tiradores: torso, columna, hombros y cabeza hacia el blanco */
  if(act==='aim'||act==='crouchaim'||act==='mgfire'||act==='mgload'){
   const tgt=resolveNpcTarget(n,act);
   if(tgt){
    const w=act==='mgload'?.35:1;
    if(MRAE.NPC.aim(g,tgt,w,dt))GAME.npc.aiming++;
   }else if(m.aim&&m.aim.active)MRAE.NPC.aimClear(g);
  }else if(m.aim&&m.aim.active){
   MRAE.NPC.aimClear(g);
  }
 }catch(e){}
}
try{
 const _na=G.npcAnim11;
 if(typeof _na==='function'&&!_na.__mrae55){
  G.npcAnim11=function(n,dt){
   const r=_na.apply(this,arguments);
   npcTick(n,dt||.016);
   return r;
  };
  G.npcAnim11.__mrae55=1;G.npcAnim11.__original55=_na;
  GAME.hooks.push('npcAnim11');
 }
}catch(e){}

/* ------------------------------------------------------------------ */
/* 3 · GUARNICIÓN / VANGUARDIA: garPose                                */
/* ------------------------------------------------------------------ */
function guardTick(s,dt){
 const g=s&&s.g,u=g&&g.userData;
 if(!u||!(s.alive!==false)||s.down>0||s.up>0)return;
 let m=MRAE.Rigging.get(g);
 if(!m){m=MRAE.Rigging.attach(g);if(!m)return;addVisibleFingers(g)}
 GAME.guards.calls++;
 /* piernas sincronizadas; brazos los sigue manejando garPose/aimPose22 */
 const moved=MRAE.Locomotion.apply(g,dt,{arms:false,weight:1});
 if(moved&&m.loco&&m.loco.speed>.4)GAME.guards.moving++;
 /* torso/cabeza hacia el blanco cuando apunta o tiene objetivo */
 const aiming=s.aim>0||s.peek>0||!!s.tg;
 if(aiming&&s.tg&&s.tg.g){
  const t=s.tg.g.position;
  tmpV.set(t.x,t.y+1.25*((s.tg.g.userData&&s.tg.g.userData.s)||s.tg.s||1),t.z);
  if(MRAE.NPC.aim(g,tmpV,1,dt))GAME.guards.aiming++;
 }else if(m.aim&&m.aim.active){
  MRAE.NPC.aimClear(g);
 }
}
try{
 const _gp=G.garPose;
 if(typeof _gp==='function'&&!_gp.__mrae55){
  G.garPose=function(s,dt){
   const r=_gp.apply(this,arguments);
   try{guardTick(s,dt||.016)}catch(e){}
   return r;
  };
  G.garPose.__mrae55=1;G.garPose.__original55=_gp;
  GAME.hooks.push('garPose');
 }
}catch(e){}

/* ------------------------------------------------------------------ */
/* 4 · DOTACIÓN MG-15 (v54): apuntado con pose54                       */
/* ------------------------------------------------------------------ */
function mg54Aim(n,pose,dt){
 if(typeof L29==='undefined'||!L29||!L29.mg||typeof MG54==='undefined')return;
 let m=null;for(const q of L29.mg){if(q&&(q.gun===n||q.ld===n)){m=q;break}}
 if(!m)return;
 const g=n.g,mm=MRAE.Rigging.get(g)||MRAE.Rigging.attach(g);
 if(!mm)return;
 const aiming=pose===MG54.gun.fire||pose===MG54.gun.aim||pose===MG54.gun.alert;
 if(!aiming){if(mm.aim&&mm.aim.active)MRAE.NPC.aimClear(g);return}
 const p=g.position;
 const e=nearestLandEnemy(p.x,p.z,110);
 if(e)tmpV.set(e.x,e.y+1.25,e.z);
 else{
  /* sin blanco: hacia donde apunta la pieza */
  if(m.bar){m.bar.getWorldDirection(tmpV2);tmpV.copy(p).addScaledVector(tmpV2,14).setY(p.y+1.5)}
  else return;
 }
 const w=pose===MG54.gun.alert?.7:1;
 if(MRAE.NPC.aim(g,tmpV,w,dt))GAME.mg.aimCalls++;
}
try{
 const _p54=G.pose54;
 if(typeof _p54==='function'&&!_p54.__mrae55){
  G.pose54=function(n,pose,dt,speed){
   const r=_p54.apply(this,arguments);
   try{mg54Aim(n,pose,dt||.016)}catch(e){}
   return r;
  };
  G.pose54.__mrae55=1;G.pose54.__original55=_p54;
  GAME.hooks.push('pose54');
 }
}catch(e){}

/* ------------------------------------------------------------------ */
/* 5 · PRIMERA PERSONA: rig MG sin nodo gun (corrección real)         */
/* ------------------------------------------------------------------ */
function vmRigs(){
 try{if(typeof VM32!=='undefined'&&VM32&&VM32.R)return VM32.R}catch(e){}
 try{if(G.VM32&&G.VM32.R)return G.VM32.R}catch(e){}
 return null;
}
function fixMGRig(){
 try{
  const R=vmRigs();if(!R)return false;
  const MG=R.MG;if(!MG)return false;
  if(MG.gun)return true;
  const piv=MG.piv||MG.root;if(!piv||!piv.add)return false;
  const gun=new T.Group();gun.name='gun';
  /* el modelo de la MG pasa a colgar del nodo gun (misma posición local) */
  for(const c of piv.children.slice()){piv.remove(c);gun.add(c)}
  piv.add(gun);
  if(!piv.name)piv.name='piv';
  if(!MG.root.name)MG.root.name='MG';
  const muzzle=new T.Object3D();muzzle.name='muzzle';muzzle.position.set(0,.005,-1.09);gun.add(muzzle);
  const gripR=new T.Object3D();gripR.name='gripR';gripR.position.set(.055,-.04,.21);gun.add(gripR);
  const gripL=new T.Object3D();gripL.name='gripL';gripL.position.set(-.055,-.04,.21);gun.add(gripL);
  MG.gun=gun;MG.muzzle=muzzle;MG.mz=new V3(0,.005,-1.09);MG.grips={R:gripR,L:gripL};
  if(!MG.hip)MG.hip=[0,-.14,-.32];
  if(!MG.aim)MG.aim=[0,-.14,-.32];
  GAME.mg.fixed=true;
  return true;
 }catch(e){return false}
}
/* Rig AT (fusil antitanque): tambi\u00e9n necesita nodo gun y anclas */
function fixATRig(){
 try{
  const R=vmRigs();if(!R)return false;
  const A=R.AT;if(!A)return false;
  if(A.gun)return true;
  const piv=A.piv||A.root;if(!piv||!piv.add)return false;
  const gun=new T.Group();gun.name='gun';
  for(const c of piv.children.slice()){piv.remove(c);gun.add(c)}
  piv.add(gun);
  if(!piv.name)piv.name='piv';
  if(A.root&&!A.root.name)A.root.name='AT';
  const muzzle=new T.Object3D();muzzle.name='muzzle';muzzle.position.set(0,.006,-1.27);gun.add(muzzle);
  const gripR=new T.Object3D();gripR.name='gripR';gripR.position.set(.02,-.10,.10);gun.add(gripR);
  const gripL=new T.Object3D();gripL.name='gripL';gripL.position.set(-.02,-.08,.12);gun.add(gripL);
  A.gun=gun;A.muzzle=muzzle;A.mz=new V3(0,.006,-1.27);A.grips={R:gripR,L:gripL};
  return true;
 }catch(e){return false}
}
/* auditar siempre con los rigs MG y AT ya reparados */
try{
 const fa=MRAE.FirstPerson&&MRAE.FirstPerson.audit;
 if(typeof fa==='function'){
  const auditFP=function(){fixMGRig();fixATRig();return fa.call(MRAE.FirstPerson||MRAE)};
  MRAE.FirstPerson.audit=auditFP;MRAE.FirstPerson.rigReport=auditFP;
 }
}catch(e){}

/* ------------------------------------------------------------------ */
/* 6 · RUNTIME, AUTO-ADJUNTO Y ENGANCHES ADITIVOS                      */
/* ------------------------------------------------------------------ */
const RUNTIME={ticks:0,attachedAuto:0};
function autoAttachAll(){
 try{
  const L=MRAE.Diagnostics.list();
  for(const g of L){
   if(!g||!g.userData)continue;
   if(!g.userData.mrae){if(MRAE.Rigging.attach(g))addVisibleHand(g)}
   else if(!g.userData.__mraeHands){addVisibleHand(g)}
   else cleanHandBlocks(g);
  }
  RUNTIME.attachedAuto=L.length;
 }catch(e){}
}
function update(dt){
 dt=dt||.016;
 try{MRAE.update(dt)}catch(e){}
 fixMGRig();fixATRig();
 if(++RUNTIME.ticks%30===0)autoAttachAll();
}
try{
 const _nu=G.npcUpd11;
 if(typeof _nu==='function'&&!_nu.__mrae55){
  G.npcUpd11=function(dt){
   const r=_nu.apply(this,arguments);
   try{update(dt||.016)}catch(e){}
   return r;
  };
  G.npcUpd11.__mrae55=1;GAME.hooks.push('npcUpd11');
 }
}catch(e){}
try{
 const _ut=G.updT28;
 if(typeof _ut==='function'&&!_ut.__mrae55){
  G.updT28=function(dt){
   const r=_ut.apply(this,arguments);
   try{
    if(typeof level!=='undefined'&&level===15&&typeof F54!=='undefined'&&F54&&F54.built)autoAttachAll();
    update(dt||.016);
   }catch(e){}
   return r;
  };
  G.updT28.__mrae55=1;GAME.hooks.push('updT28');
 }
}catch(e){}

/* ------------------------------------------------------------------ */
/* DIAGNÓSTICO DE INTEGRACIÓN                                          */
/* ------------------------------------------------------------------ */
function gameTest(){
 const out={version:GAME.version,checks:{},pass:true};
 const check=(name,ok,detail)=>{out.checks[name]={ok:!!ok,detail:detail||''};if(!ok)out.pass=false};
 let g=null,g2=null;
 try{
  /* rig MG de primera persona */
  const R=vmRigs();
  if(R&&R.MG){
   fixMGRig();
   check('mg_gun_node',!!(R.MG.gun&&R.MG.muzzle),'hijos piv='+(R.MG.piv?R.MG.piv.children.length:0));
  }else check('mg_gun_node',true,'VM32.R.MG aún no construido');
  if(R&&R.AT){
   fixATRig();
   check('at_gun_node',!!(R.AT.gun&&R.AT.muzzle),'hijos piv='+(R.AT.piv?R.AT.piv.children.length:0));
  }else check('at_gun_node',true,'VM32.R.AT aún no construido');
  /* manos visibles en mkSoldier */
  if(typeof G.mkSoldier==='function'){
   g=G.mkSoldier({scale:1});g.position.set(0,-500,0);
   if(typeof scene!=='undefined'&&scene)scene.add(g);
   const hi=handInfo(g);
   check('manos_modeladas',!MRAE.Core.config.visibleFingers||(hi.R.mesh&&hi.L.mesh&&hi.R.tris>300&&hi.L.tris>300&&!hi.R.oldBlock&&!hi.L.oldBlock),'tris R/L='+hi.R.tris+'/'+hi.L.tris+' bloque_viejo='+(hi.R.oldBlock||hi.L.oldBlock));
   check('dedos_visibles',!MRAE.Core.config.visibleFingers||(hi.R.mesh&&hi.L.mesh),'manos='+(hi.R.mesh&&hi.L.mesh));
   /* NPC caminando: locomoción sincronizada por npcAnim11 */
   const n={g,u:g.userData,act:'walk',t:0,lv:(typeof level!=='undefined'?level:0),f:0,vx:0,vz:1.5};
   const L=MRAE.Locomotion.init(g);
   let moved=0;
   for(let i=0;i<30;i++){g.position.z+=1.5*.04;if(typeof G.npcAnim11==='function')G.npcAnim11(n,.04);if(Math.abs(g.userData.l1.rotation.x)>.12)moved++}
   check('npc_locomocion',moved>8&&L.speed>1,'frames con pierna='+moved+' speed='+(L.speed||0).toFixed(2));
   /* NPC tirador: apuntado del torso/cabeza */
   n.act='aim';n.tg={x:g.position.x+6,y:g.position.y+1.4,z:g.position.z+3};
   g.userData.hd.rotation.y=0;g.userData.ch.rotation.y=0;
   for(let i=0;i<35;i++)G.npcAnim11(n,.04);
   const yaw=g.userData.hd.rotation.y+g.userData.ch.rotation.y;
   check('npc_apuntado',yaw>.2,'yaw='+yaw.toFixed(3));
   n.act='idle';n.tg=null;G.npcAnim11(n,.04);
   /* guarnición: garPose envuelto */
   g2=G.mkSoldier({scale:1});g2.position.set(0,-500,3);
   if(typeof scene!=='undefined'&&scene)scene.add(g2);
   const s={g:g2,u:g2.userData,alive:true,kind:'rifle',t:0,vx:0,vz:0,crouch:0,down:0,up:0,rel:0,melee:0,recoil:0,aim:.3,peek:0,i:1,tg:null,hitT:0,aw:0};
   let gm=0;
   for(let i=0;i<30;i++){g2.position.z+=1.4*.04;if(typeof G.garPose==='function')G.garPose(s,.04);if(Math.abs(g2.userData.l1.rotation.x)>.12)gm++}
   check('guardia_locomocion',gm>8,'frames con pierna='+gm);
   check('hooks',GAME.hooks.includes('mkSoldier')&&GAME.hooks.includes('npcAnim11')&&GAME.hooks.includes('garPose'),GAME.hooks.join(','));
  }
 }catch(e){out.error=String(e&&e.stack||e);out.pass=false}
 try{
  for(const q of [g,g2]){if(q){if(q.parent)q.parent.remove(q);if(typeof MRAE.Rigging.unregister==='function')MRAE.Rigging.unregister(q);if(typeof disp16==='function')disp16(q)}}
 }catch(e){}
 return out;
}
MRAE.Game=GAME;
MRAE.Diagnostics.gameTest=gameTest;
MRAE.Diagnostics.game=()=>({version:GAME.version,hooks:GAME.hooks.slice(),npc:GAME.npc,guards:GAME.guards,mg:GAME.mg,fingers:GAME.fingers,hands:GAME.hands,ticks:RUNTIME.ticks,attached:RUNTIME.attachedAuto});
MRAE.Runtime.ticks=0;
MRAE.Runtime.update=update;
MRAE.Runtime.fixMGRig=fixMGRig;
MRAE.Runtime.fixATRig=fixATRig;
GAME.handInfo=handInfo;
MRAE.Game.handInfo=handInfo;
MRAE.Game.cleanHands=()=>{try{const L=MRAE.Diagnostics.list();for(const g of L)cleanHandBlocks(g)}catch(e){}};

/* auto-adjunto inicial de lo que ya exista */
try{autoAttachAll()}catch(e){}
})();
