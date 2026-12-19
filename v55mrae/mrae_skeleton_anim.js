/* =====================================================================
   v55mrae · MRAE — RECURSO INDEPENDIENTE DE ESQUELETO Y ANIMACIÓN
   Master Rigging & Animation Engineer · versión 2.0.0

   Este archivo es autónomo: solo depende de THREE (window.THREE) y de un
   esqueleto compatible con mkSoldier (userData con l1,k1,l2,k2,b,ch,hd,
   aR,aL,eR,eL,mR,mL). NO conoce niveles, NPC, armas ni la primera persona.
   Expone window.MRAE para que la capa de juego (v55/src/x_mrae_v55.js) o
   Claude lo integren cuando quieran.

   Módulos (15):
     Core · Skeleton · Rigging · IK · Skinning · ProceduralAnimation
     Locomotion · FirstPerson · NPC · Combat · Weapons · Facial · Physics
     Diagnostics · DebugTools
   ===================================================================== */
(function(){
'use strict';
const T=window.THREE;
if(!T){if(window.console)console.warn('[MRAE] falta THREE');return;}
if(window.MRAE&&window.MRAE.version==='2.0.0')return;

const V3=T.Vector3,Q4=T.Quaternion;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const num=(v,d)=>typeof v==='number'&&isFinite(v)?v:d;
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(dt,rate)=>1-Math.exp(-Math.max(0,dt)*rate);

/* ------------------------------------------------------------------ */
/* ESPECIFICACIÓN DEL ESQUELETO HUMANOIDE                             */
/* ------------------------------------------------------------------ */
const BONES={
 root:'g',pelvis:'b',spine:'ch',head:'hd',
 thighR:'l1',shinR:'k1',thighL:'l2',shinL:'k2',
 upperArmR:'aR',forearmR:'eR',handR:'mR',
 upperArmL:'aL',forearmL:'eL',handL:'mL'
};
/* longitudes reales de mkSoldier (metros de escena): muslo .40, pierna .42,
   brazo .36, antebrazo .42, mano-palma ≈ .075, pie .16 */
const LENGTHS={thigh:.4,shin:.42,upperArm:.36,forearm:.42,hand:.075,foot:.16};
/* jerarquía esperada: hijo -> padre (base). Se aceptan pivotes intermedios
   de v42 (sp1/sp2/nk/cvR/cvL/sh1/sh2) como padres válidos. */
const PARENTS={k1:'l1',k2:'l2',b:'g',ch:'b',hd:'ch',aR:'ch',eR:'aR',mR:'eR',aL:'ch',eL:'aL',mL:'eL'};
/* límites articulares anatómicos (radianes) */
const LIMITS={
 k1:{min:-.06,max:2.45},k2:{min:-.06,max:2.45},
 eR:{min:-2.5,max:.12},eL:{min:-2.5,max:.12},
 l1:{min:-1.9,max:.9},l2:{min:-1.9,max:.9},
 aR:{min:-3.15,max:.6},aL:{min:-3.15,max:.6},
 hd:{min:-.8,max:.8},ch:{min:-.6,max:.6}
};
/* perfiles reutilizables: mismo esqueleto, proporciones declaradas */
const PROFILES={
 soldier:{scale:1,thigh:1,shin:1,arm:1},
 officer:{scale:1.06,thigh:1,shin:1,arm:1},
 sailor:{scale:1,thigh:1,shin:1,arm:1},
 civilian:{scale:.97,thigh:1,shin:1,arm:1}
};
const CANON={
 root:'g',pelvis:'b',spine:'ch',chest:'ch',neck:'nk',head:'hd',
 clavicleR:'cvR',shoulderR:'aR',forearmR:'eR',wristR:'mR',
 clavicleL:'cvL',shoulderL:'aL',forearmL:'eL',wristL:'mL',
 thighR:'l1',kneeR:'k1',ankleR:'mrae_ikAnkR',footR:'mrae_toeR',
 thighL:'l2',kneeL:'k2',ankleL:'mrae_ikAnkL',footL:'mrae_toeL'
};
const FINGER_NAMES=['thumb','index','middle','ring','pinky'];
const FINGER_LEN={thumb:[.032,.028,.024],index:[.036,.03,.022],middle:[.039,.033,.024],ring:[.036,.03,.022],pinky:[.03,.025,.02]};
const FINGER_X={thumb:-.056,index:-.028,middle:0,ring:.028,pinky:.056};

/* ------------------------------------------------------------------ */
/* DEBUG TOOLS                                                        */
/* ------------------------------------------------------------------ */
const DEBUG={overlays:[],on:false};
function debugOverlay(n,opts){
 const g=resolveGroup(n); if(!g)return null;
 const pair=[['l1','k1'],['l2','k2'],['b','ch'],['ch','hd'],['aR','eR'],['eR','mR'],['aL','eL'],['eL','mL'],['ch','aR'],['ch','aL'],['b','l1'],['b','l2']];
 const geo=new T.BufferGeometry();
 const pos=new Float32Array(pair.length*6);
 geo.setAttribute('position',new T.BufferAttribute(pos,3));
 const mat=new T.LineBasicMaterial({color:(opts&&opts.color)||0x54e8ff,depthTest:false,transparent:true,opacity:.9});
 const lines=new T.LineSegments(geo,mat);lines.frustumCulled=false;lines.renderOrder=999;
 if(typeof scene!=='undefined'&&scene)scene.add(lines);
 const ov={g,lines,geo,mat,pair};DEBUG.overlays.push(ov);DEBUG.on=true;return ov;
}
function debugUpdate(){
 if(!DEBUG.overlays.length)return;
 const A=new V3(),B=new V3();
 for(const ov of DEBUG.overlays){
  if(!ov.g||!ov.g.userData){continue}
  const o=ov.g.userData,arr=ov.geo.attributes.position.array;let k=0;
  for(const [a,b] of ov.pair){
   const ja=o[a],jb=o[b];
   if(!ja||!jb){arr[k++]=0;arr[k++]=-999;arr[k++]=0;arr[k++]=0;arr[k++]=-999;arr[k++]=0;continue}
   ja.getWorldPosition(A);jb.getWorldPosition(B);
   arr[k++]=A.x;arr[k++]=A.y;arr[k++]=A.z;arr[k++]=B.x;arr[k++]=B.y;arr[k++]=B.z;
  }
  ov.geo.attributes.position.needsUpdate=true;
 }
}
function debugClear(){for(const ov of DEBUG.overlays){if(ov.lines.parent)ov.lines.parent.remove(ov.lines);ov.geo.dispose();ov.mat.dispose()}DEBUG.overlays.length=0}

/* ------------------------------------------------------------------ */
/* CORE                                                               */
/* ------------------------------------------------------------------ */
const CORE={version:'2.0.0',build:'v55mrae',config:{autoAttach:false,visibleFingers:false,breath:false,maxAudit:500}};
const REGISTRY=[];

/* ------------------------------------------------------------------ */
/* RIGGING: nodos auxiliares, dedos, pie, pose de reposo              */
/* ------------------------------------------------------------------ */
function resolveGroup(x){
 if(!x)return null;
 if(x.userData&&(x.userData.aR||x.userData.mrae))return x;
 if(x.g&&x.g.userData&&(x.g.userData.aR||x.g.userData.mrae))return x.g;
 if(x.isObject3D&&x.parent===undefined)return x;
 return null;
}
function get(x){
 const g=resolveGroup(x);
 return g&&g.userData?g.userData.mrae||null:null;
}
function mkAux(name,parent,x,y,z){
 const o=new T.Object3D();o.name=name;o.position.set(x,y,z);parent.add(o);return o;
}
function buildFingers(m,side){
 const out=[],names=[];
 const dir=side==='R'?1:-1;
 const XR={thumb:.056,index:.028,middle:0,ring:-.028,pinky:-.056};
 for(const fn of FINGER_NAMES){
  let parent=m;const chain=[];let x=XR[fn]*dir;
  /* el pulgar mira hacia dentro de la palma y arranca más atrás */
  const isThumb=fn==='thumb';
  for(let j=0;j<3;j++){
   const g=new T.Object3D();g.name='mrae_'+side+'_'+fn+j;
   if(j===0)g.position.set(x,isThumb?-.035:-.075,isThumb?.02:0);
   else g.position.set(0,-FINGER_LEN[fn][j-1],0);
   if(j===0)g.rotation.z=isThumb?dir*.55:0;
   g.userData.mraeFinger=fn;g.userData.mraeSide=side;g.userData.mraeJoint=j;
   parent.add(g);chain.push(g);parent=g;
  }
  out.push(chain);names.push(fn);
 }
 return {bones:out,names,side};
}
function attach(soldier,profile){
 const g=resolveGroup(soldier);if(!g)return null;
 const u=g.userData;
 if(u.mrae&&u.mrae.attached)return u.mrae;
 if(!u.aR||!u.eR||!u.mR||!u.l1||!u.k1||!u.ch||!u.hd)return null;
 /* pivotes anatómicos heredados (v42) o auxiliares propios */
 const clavR=u.cvR||mkAux('mrae_clavR',u.ch,-.1,.5,.1);
 const clavL=u.cvL||mkAux('mrae_clavL',u.ch,.1,.5,.1);
 /* tobillo (contacto con el suelo, compatible con v55.1) y puntera */
 const ankR=mkAux('mrae_ikAnkR',u.k1,0,-LENGTHS.shin,.04);
 const ankL=mkAux('mrae_ikAnkL',u.k2,0,-LENGTHS.shin,.04);
 const toeR=mkAux('mrae_toeR',ankR,0,-.03,.15);
 const toeL=mkAux('mrae_toeL',ankL,0,-.03,.15);
 /* esqueleto anatómico completo */
 const anat={
  spine1:u.sp1||null,spine2:u.sp2||null,neck:u.nk||null,
  clavR,clavL,thighR:u.sh1||null,thighL:u.sh2||null,
  ankleR:ankR,ankleL:ankL,toeR,toeL
 };
 /* dedos en ambas manos */
 const fR=buildFingers(u.mR,'R'),fL=buildFingers(u.mL,'L');
 /* pose de reposo para reset */
 const rest={};
 const JN=['l1','l2','k1','k2','b','ch','hd','aR','aL','eR','eL','mR','mL'];
 for(const k of JN){
  const j=u[k];if(!j)continue;
  rest[k]={x:j.rotation.x,y:j.rotation.y,z:j.rotation.z,ox:j.rotation.order,px:j.position.x,py:j.position.y,pz:j.position.z};
  if(j.rotation.order!=='YXZ')j.rotation.order='YXZ';
 }
 const mrae={
  attached:true,profile:profile||'soldier',rest,anat,
  aux:{ankR,ankL,clavR,clavL,toeR,toeL},
  ik:{legR:[u.l1,u.k1,ankR],legL:[u.l2,u.k2,ankL],armR:[u.aR,u.eR,u.mR],armL:[u.aL,u.eL,u.mL]},
  fingers:{R:fR,L:fL},
  layers:[],combat:null,loco:null,
  spring:{p:0,v:0},bob:{p:0,v:0},
  look:{oy:0,ox:0,active:false},
  aim:{cy:0,hy:0,hx:0,cx:0,w:0,active:false},
  breathOff:{ch:0,hd:0},
  last:{},audit:null
 };
 u.mrae=mrae;
 if(!REGISTRY.includes(g))REGISTRY.push(g);
 return mrae;
}
function unregister(soldier){
 const g=resolveGroup(soldier);const i=REGISTRY.indexOf(g);if(i>=0)REGISTRY.splice(i,1);
 return i>=0;
}
function reset(soldier){
 const g=resolveGroup(soldier); const mrae=get(g);if(!mrae)return false;
 const u=g.userData;
 /* quitar offsets de columna (v42) antes de restaurar la pose */
 if(mrae.anat&&mrae.anat.spine1&&mrae.anat.spine2){
  const a=mrae.aim;
  mrae.anat.spine1.rotation.y-=(a._s1||0);mrae.anat.spine2.rotation.y-=(a._s2||0);
  mrae.anat.spine1.rotation.x-=(a._s1x||0);mrae.anat.spine2.rotation.x-=(a._s2x||0);
 }
 for(const k in mrae.rest){
  const j=u[k],r=mrae.rest[k];if(!j)continue;
  j.rotation.set(r.x,r.y,r.z);j.position.set(r.px,r.py,r.pz);
 }
 for(const sd of ['R','L'])setFingerCurl(mrae,sd,0);
 mrae.combat=null;mrae.spring.p=0;mrae.spring.v=0;mrae.bob.p=0;mrae.bob.v=0;
 mrae.look.oy=mrae.look.ox=0;mrae.look._ay=mrae.look._ax=0;mrae.look.active=false;
 mrae.aim.cy=mrae.aim.hy=mrae.aim.hx=mrae.aim.cx=mrae.aim.w=0;mrae.aim.active=false;
 mrae.aim._cy=mrae.aim._hy=mrae.aim._hx=mrae.aim._cx=mrae.aim._chY=mrae.aim._cxCH=mrae.aim._hy_=mrae.aim._hx_=mrae.aim._sr=mrae.aim._sl=mrae.aim._s1=mrae.aim._s2=mrae.aim._s1x=mrae.aim._s2x=0;
 mrae.breathOff.ch=mrae.breathOff.hd=0;
 if(mrae.loco){mrae.loco.phase=0;mrae.loco.speed=0;mrae.loco.amp=0}
 return true;
}
function setFingerCurl(mrae,side,curl){
 if(!mrae||!mrae.fingers)return;
 const F=mrae.fingers[side];if(!F)return;
 for(let i=0;i<F.bones.length;i++){
  const name=F.names[i],c=typeof curl==='number'?curl:(curl&&curl[name]!==undefined?curl[name]:.6);
  const chain=F.bones[i];
  for(let j=0;j<chain.length;j++)chain[j].rotation.x=-(j===2?c*.8:c*1.05);
 }
}
/* medición real de longitudes en mundo (m) */
function measure(soldier){
 const g=resolveGroup(soldier);if(!g)return null;
 const u=g.userData,m=get(g);if(!m)return null;
 g.updateMatrixWorld(true);
 const A=new V3(),B=new V3();
 const dist=(a,b)=>{if(!a||!b)return 0;a.getWorldPosition(A);b.getWorldPosition(B);return A.distanceTo(B)};
 return {
  thighR:dist(u.l1,u.k1),shinR:dist(u.k1,m.ik.legR[2]),
  thighL:dist(u.l2,u.k2),shinL:dist(u.k2,m.ik.legL[2]),
  upperArmR:dist(u.aR,u.eR),forearmR:dist(u.eR,u.mR),
  upperArmL:dist(u.aL,u.eL),forearmL:dist(u.eL,u.mL),
  torso:dist(u.b,u.ch),neck:dist(u.ch,u.hd)
 };
}

/* ------------------------------------------------------------------ */
/* IK ANALÍTICA DE 2 HUESOS + LOOK-AT / AIM                           */
/* ------------------------------------------------------------------ */
function rotJointWorld(joint,qWorld){
 const qp=new Q4();if(joint.parent)joint.parent.getWorldQuaternion(qp);else qp.identity();
 const qw=new Q4();joint.getWorldQuaternion(qw);
 qw.premultiply(qWorld);
 joint.quaternion.copy(qp.invert().multiply(qw));
 joint.updateWorldMatrix(false,true);
}
function solve2Bone(root,mid,end,targetWorld,poleWorld){
 if(!root||!mid||!end)return false;
 const A=new V3(),B=new V3(),C=new V3();
 root.getWorldPosition(A);mid.getWorldPosition(B);end.getWorldPosition(C);
 const L1=A.distanceTo(B),L2=B.distanceTo(C);
 if(!(L1>1e-5&&L2>1e-5))return false;
 const toT=new V3().subVectors(targetWorld,A);
 let d=toT.length();if(!(d>1e-5))return false;
 const dir=toT.clone().multiplyScalar(1/d);
 const dc=clamp(d,Math.abs(L1-L2)+1e-3,L1+L2-1e-3);
 const bend=new V3();
 if(poleWorld)bend.subVectors(poleWorld,A);
 else bend.set(A.x,A.y,A.z-1);
 bend.addScaledVector(dir,-bend.dot(dir));
 if(bend.lengthSq()<1e-6){bend.set(0,0,-1).addScaledVector(dir,-dir.z);if(bend.lengthSq()<1e-6)bend.set(1,0,0)}
 bend.normalize();
 const cosA=clamp((L1*L1+dc*dc-L2*L2)/(2*L1*dc),-1,1);
 const angA=Math.acos(cosA);
 const upperDir=dir.clone().multiplyScalar(Math.cos(angA)).addScaledVector(bend,Math.sin(angA)).normalize();
 const curUpper=new V3().subVectors(B,A).normalize();
 rotJointWorld(root,new Q4().setFromUnitVectors(curUpper,upperDir));
 mid.getWorldPosition(B);end.getWorldPosition(C);
 root.getWorldPosition(A);
 const pEnd=A.clone().addScaledVector(dir,dc);
 const curLower=new V3().subVectors(C,B);
 if(curLower.lengthSq()<1e-8)return false;
 curLower.normalize();
 const wantLower=new V3().subVectors(pEnd,B);
 if(wantLower.lengthSq()<1e-8)return false;
 wantLower.normalize();
 rotJointWorld(mid,new Q4().setFromUnitVectors(curLower,wantLower));
 return true;
}
function ikLeg(soldier,side,targetWorld,poleWorld){
 const g=resolveGroup(soldier);const mrae=get(g)||attach(g);if(!mrae)return false;
 const c=(side==='R'||side==='r')?mrae.ik.legR:mrae.ik.legL;
 return solve2Bone(c[0],c[1],c[2],targetWorld,poleWorld);
}
function ikArm(soldier,side,targetWorld,poleWorld){
 const g=resolveGroup(soldier);const mrae=get(g)||attach(g);if(!mrae)return false;
 const c=(side==='R'||side==='r')?mrae.ik.armR:mrae.ik.armL;
 return solve2Bone(c[0],c[1],c[2],targetWorld,poleWorld);
}
function ikFoot(soldier,side,targetWorld,poleWorld){
 const g=resolveGroup(soldier);const mrae=get(g)||attach(g);if(!mrae)return false;
 const pole=poleWorld||new V3(targetWorld.x,targetWorld.y-.2,targetWorld.z-1);
 return ikLeg(g,side,targetWorld,pole);
}
/* look-at: solo cabeza, aditivo y con seguimiento suave */
function lookAt(soldier,target,weight,dt){
 const g=resolveGroup(soldier);const mrae=get(g);if(!mrae||!target)return false;
 const u=g.userData;if(!u.hd)return false;
 dt=num(dt,.016);
 const w=clamp(weight===undefined?1:weight,0,1);
 const local=new V3().copy(target);g.worldToLocal(local);
 const hp=new V3();u.hd.getWorldPosition(hp);g.worldToLocal(hp);
 const dx=local.x-hp.x,dy=local.y-hp.y,dz=local.z-hp.z;
 const yaw=clamp(Math.atan2(dx,Math.max(.05,Math.abs(dz))),-.95,.95);
 const pitch=Math.atan2(dy,Math.hypot(dx,dz));
 const wantY=yaw*w,wantX=-clamp(pitch,-.55,.55)*w;
 const k=smooth(dt,10);
 const L=mrae.look;
 L.oy=lerp(L.oy,wantY,k);L.ox=lerp(L.ox,wantX,k);L.active=true;
 u.hd.rotation.y+=L.oy-(L._ay||0);u.hd.rotation.x+=L.ox-(L._ax||0);
 L._ay=L.oy;L._ax=L.ox;
 return true;
}
/* aim: torso + cuello/cabeza + hombros coordinados hacia un blanco.
   Es aditivo: resta el offset anterior y suma el nuevo, así compone con
   cualquier pose de npcAnim11 / pose54 / animaciones del jugador. */
function aim(soldier,target,weight,dt){
 const g=resolveGroup(soldier);const mrae=get(g);if(!mrae||!target)return false;
 const u=g.userData;if(!u.ch||!u.hd)return false;
 dt=num(dt,.016);
 const w=clamp(weight===undefined?1:weight,0,1);
 const local=new V3().copy(target);g.worldToLocal(local);
 const hp=new V3();u.hd.getWorldPosition(hp);g.worldToLocal(hp);
 const dx=local.x-hp.x,dy=local.y-hp.y,dz=local.z-hp.z;
 let yaw=Math.atan2(dx,dz);
 /* si el blanco está a la espalda no se fuerza el cuello */
 if(yaw>2.2)yaw=2.2;else if(yaw<-2.2)yaw=-2.2;
 const pitch=Math.atan2(dy,Math.max(.15,Math.hypot(dx,dz)));
 const cy=clamp(yaw*.55,-.75,.75)*w;
 const hy=clamp(yaw-cy,-1.0,1.0)*w;
 const cx=-clamp(pitch*.28,-.22,.22)*w;
 const hx=clamp(-pitch-cx,-.6,.6)*w;
 const k=smooth(dt,9);
 const A=mrae.aim;
 A.cy=lerp(A.cy,cy,k);A.hy=lerp(A.hy,hy,k);A.hx=lerp(A.hx,hx,k);A.cx=lerp(A.cx,cx,k);A.w=w;A.active=true;
 const dhy=A.hy-(A._hy||0),dhx=A.hx-(A._hx||0);
 /* el giro se reparte: columna (v42) si existe, si no todo en el torso */
 const hasSpine=!!(mrae.anat.spine1&&mrae.anat.spine2);
 const chY=hasSpine?A.cy*.25:A.cy;
 u.ch.rotation.y+=(chY-(A._chY||0));A._chY=chY;
 const chX=hasSpine?A.cx*.6:A.cx;
 u.ch.rotation.x+=(chX-(A._cxCH||0));A._cxCH=chX;
 if(hasSpine){
  const s1y=A.cy*.45,s2y=A.cy*.30,s1x=A.cx*.2,s2x=A.cx*.2;
  mrae.anat.spine1.rotation.y+=(s1y-(A._s1||0));mrae.anat.spine2.rotation.y+=(s2y-(A._s2||0));
  mrae.anat.spine1.rotation.x+=(s1x-(A._s1x||0));mrae.anat.spine2.rotation.x+=(s2x-(A._s2x||0));
  A._s1=s1y;A._s2=s2y;A._s1x=s1x;A._s2x=s2x;
 }
 u.hd.rotation.y+=dhy-(A._hy_||0);A._hy_=dhy;
 u.hd.rotation.x+=dhx-(A._hx_||0);A._hx_=dhx;
 /* hombros: suben un poco al apuntar */
 const sh=w*.06;
 u.aR.rotation.z+=(sh-(A._sr||0));A._sr=sh;
 u.aL.rotation.z+=(-sh-(A._sl||0));A._sl=-sh;
 A._cy=A.cy;A._hy=A.hy;A._hx=A.hx;A._cx=A.cx;
 return true;
}
function aimClear(soldier){
 const g=resolveGroup(soldier);const m=get(g);if(!m)return;
 const A=m.aim,u=g.userData;
 if(A._chY&&u.ch)u.ch.rotation.y-=A._chY;
 if(A._cxCH&&u.ch)u.ch.rotation.x-=A._cxCH;
 if(A._hy_&&u.hd)u.hd.rotation.y-=A._hy_;
 if(A._hx_&&u.hd)u.hd.rotation.x-=A._hx_;
 if(A._sr&&u.aR)u.aR.rotation.z-=A._sr;
 if(A._sl&&u.aL)u.aL.rotation.z-=A._sl;
 if(m.anat&&m.anat.spine1&&m.anat.spine2){
  m.anat.spine1.rotation.y-=(A._s1||0);m.anat.spine2.rotation.y-=(A._s2||0);
  m.anat.spine1.rotation.x-=(A._s1x||0);m.anat.spine2.rotation.x-=(A._s2x||0);
 }
 A.cy=A.hy=A.hx=A.cx=0;A._cy=A._hy=A._hx=A._cx=A._chY=A._cxCH=A._hy_=A._hx_=A._sr=A._sl=A._s1=A._s2=A._s1x=A._s2x=0;A.active=false;
}

/* ------------------------------------------------------------------ */
/* PROCEDURAL ANIMATION: poses, capas, respiración, compensación      */
/* ------------------------------------------------------------------ */
const POSE_JOINTS={
 L1:['l1','x'],L2:['l2','x'],K1:['k1','x'],K2:['k2','x'],
 AR:['aR','x'],AL:['aL','x'],ARY:['aR','y'],ALY:['aL','y'],
 ER:['eR','x'],EL:['eL','x'],BY:['b','y'],BX:['b','x'],BZ:['b','z'],
 HX:['hd','x'],HY:['hd','y'],CY:['ch','y'],CX:['ch','x'],CZ:['ch','z']
};
function blendPose(a,b,t){
 const o={};
 for(const k in POSE_JOINTS){
  const av=a&&a[k]!==undefined?a[k]:0,bv=b&&b[k]!==undefined?b[k]:0;
  o[k]=av+(bv-av)*t;
 }
 return o;
}
function applyPose(soldier,pose,dt,speed){
 const g=resolveGroup(soldier);if(!g||!pose)return;
 const u=g.userData;if(!u||!u.aR)return;
 dt=num(dt,.016);
 const k=Math.min(1,dt*(speed||8));
 const bl=(a,b)=>a+(b-a)*k;
 for(const key in POSE_JOINTS){
  if(pose[key]===undefined)continue;
  const pj=POSE_JOINTS[key],j=u[pj[0]];if(!j)continue;
  if(key==='BY')j.position.y=bl(j.position.y,num(pose.BY,.8));
  else if(key==='BZ')j.position.z=bl(j.position.z,num(pose.BZ,0));
  else j.rotation[pj[1]]=bl(j.rotation[pj[1]],num(pose[key],0));
 }
 /* compensación de hombros: si un brazo sube, el otro hombro acompaña */
 if(pose.AR!==undefined&&u.aL){
  const comp=clamp((-num(pose.AR,-.2)-1.2)*.12,-.15,.15);
  u.aL.rotation.z=bl(u.aL.rotation.z,comp);
 }
 const mrae=get(g);
 if(mrae){
  /* respiración aditiva sin deriva: resta el offset anterior */
  if(mrae.breath&&mrae.breathOn!==false){
   const t=num(mrae.breathT,0)+dt;mrae.breathT=t;
   const s=Math.sin(t*1.45)*.012;
   if(u.ch)u.ch.rotation.x+=(s-(mrae.breathOff.ch||0));mrae.breathOff.ch=s;
   if(u.hd)u.hd.rotation.x+=(s*.5-(mrae.breathOff.hd||0));mrae.breathOff.hd=s*.5;
  }
  mrae.last.pose=pose;mrae.last.dt=dt;
  if(pose.grip)setFingerCurl(mrae,pose.grip==='L'?'L':'R',pose.curl||.6);
  if(u.b){u.b.position.x=(u.b.position.x||0)}
 }
}
function setBreath(soldier,on){const m=get(soldier);if(m){m.breath=!!on;m.breathOn=!!on;m.breathT=m.breathT||0}}
function addLayer(soldier,layer){const m=get(soldier)||attach(soldier);if(!m)return null;m.layers.push(layer);return layer}
function updateLayers(soldier,dt){
 const m=get(soldier);if(!m)return;
 for(const L of m.layers)try{L(soldier,dt)}catch(e){}
}

/* ------------------------------------------------------------------ */
/* LOCOMOTION: zancada sincronizada con el desplazamiento real        */
/* ------------------------------------------------------------------ */
const LOCO={walkStep:.72,runStep:1.37,walkSpeed:1.6,runSpeed:6,runBand:4.4,cadenceMin:0,cadenceMax:4.2,strideScale:1};
/* longitud de paso crece con la velocidad: 0.72 m a 1.6 m/s → 1.37 m a 6 m/s */
function gaitParams(speed){
 const s=Math.max(0,speed);
 const step=LOCO.walkStep+clamp((s-LOCO.walkSpeed)/LOCO.runBand,0,1)*(LOCO.runStep-LOCO.walkStep);
 const stride=step*2*LOCO.strideScale;       /* avance por ciclo completo (2 pasos) */
 const cadence=clamp(s/stride,LOCO.cadenceMin,LOCO.cadenceMax);
 const amp=clamp((s-.15)/1.25,0,1);
 return {step,stride,cadence,amp};
}
function locoInit(n){
 const g=resolveGroup(n)||(n&&n.g);if(!g)return null;
 const m=get(g)||attach(g);if(!m)return null;
 if(!m.loco)m.loco={phase:0,lastX:g.position.x,lastZ:g.position.z,slip:0,lastSlip:0,speed:0,amp:0,cadence:0,step:0,stride:0,bob:0,stepCount:0,heel:0};
 return m.loco;
}
function locoCount(soldier,dt){
 const g=resolveGroup(soldier)||(soldier&&soldier.g);if(!g)return null;
 const L=locoInit(g);if(!L)return null;
 dt=dt||.016;
 const dx=g.position.x-L.lastX,dz=g.position.z-L.lastZ;
 const dist=Math.hypot(dx,dz);
 let speed=dist/Math.max(dt,1e-4);
 if(speed>9){speed=0;L.lastX=g.position.x;L.lastZ=g.position.z}
 L.lastX=g.position.x;L.lastZ=g.position.z;
 const gp=gaitParams(speed);
 L.speed=speed;L.cadence=gp.cadence;L.amp=gp.amp;L.step=gp.step;L.stride=gp.stride;
 const dPhase=gp.cadence*dt*6.283185;
 const prev=L.phase;
 L.phase+=dPhase;
 /* cuenta apoyos (cruce de pi) para sonido/eventos */
 if(Math.floor(L.phase/Math.PI)>Math.floor(prev/Math.PI))L.stepCount++;
 /* deslizamiento: distancia que las piernas recorren vs avance real */
 const visual=gp.stride*gp.cadence*dt;
 L.slip=Math.abs(visual-dist);
 L.lastSlip=L.slip;
 return L;
}
/* aplica marcha completa (piernas, rodillas, brazos, cadera). Devuelve true si tocó. */
function locoApply(soldier,dt,opts){
 opts=opts||{};
 const g=resolveGroup(soldier)||(soldier&&soldier.g);if(!g)return false;
 const L=locoCount(g,dt);if(!L)return false;
 const u=g.userData;if(!u||!u.l1)return false;
 const amp=L.amp||0;if(amp<.02)return false;
 const w=opts.weight===undefined?1:clamp(opts.weight,0,1);
 const ph=L.phase,sw=Math.sin(ph),cw=Math.cos(ph);
 const k=Math.min(1,(dt||.016)*16*w);
 const bl=(j,ax,v)=>{if(j)j.rotation[ax]+= (v-j.rotation[ax])*k};
 const A=amp*w*(opts.ampScale||1);
 const hip=.58*A,knee=1.0*A,arm=.42*A,crouch=opts.crouch||0;
 bl(u.l1,'x',sw*hip-crouch*1.25);
 bl(u.l2,'x',-sw*hip-(crouch?crouch*.35:0));
 bl(u.k1,'x',(Math.max(0,Math.sin(ph+1.15))*.95+.05)*A+crouch*1.55);
 bl(u.k2,'x',(Math.max(0,Math.sin(ph+1.15+Math.PI))*.95+.05)*A+crouch*1.55);
 if(opts.arms!==false){
  bl(u.aR,'x',-.15-sw*arm);
  bl(u.aL,'x',-.15+sw*arm);
  bl(u.eR,'x',-.25-Math.max(0,-sw)*.4*A);
  bl(u.eL,'x',-.25-Math.max(0,sw)*.4*A);
 }
 /* cadera: rebote vertical aditivo (se resta el anterior para no derivar) */
 if(u.b){
  const bob=(-(1-Math.abs(cw))*.028)*A;
  u.b.position.y+=(bob-(L.bob||0));L.bob=bob;
  u.b.rotation.z+=(sw*.045*A-(L.roll||0));L.roll=sw*.045*A;
 }
 return true;
}
function locoReset(soldier){
 const g=resolveGroup(soldier)||(soldier&&soldier.g);if(!g)return;
 const m=get(g);if(!m||!m.loco)return;
 const L=m.loco,u=g.userData;
 if(u.b){u.b.position.y-=(L.bob||0);u.b.rotation.z-=(L.roll||0)}
 L.bob=0;L.roll=0;L.phase=0;L.lastX=g.position.x;L.lastZ=g.position.z;L.speed=0;L.amp=0;
}

/* ------------------------------------------------------------------ */
/* COMBAT: melee con anticipación, impacto y recuperación             */
/* ------------------------------------------------------------------ */
const T_DEF={
 light:{dur:.55,impact:.2},heavy:{dur:.9,impact:.38},horizontal:{dur:.6,impact:.24},
 vertical:{dur:.68,impact:.3},thrust:{dur:.58,impact:.22},uppercut:{dur:.72,impact:.3},
 block:{dur:.4,impact:.08},parry:{dur:.45,impact:.1},dodge:{dur:.5,impact:.16},
 hit:{dur:.4,impact:.06},stagger:{dur:.75,impact:.08},knockback:{dur:.9,impact:.1},
 finisher:{dur:1.3,impact:.55},death:{dur:1.1,impact:.3}
};
const MELEE_POSE={
 light:[{AR:-.3,AL:-.3,ER:-.4,EL:-.4,CY:0,BX:0},{AR:-1.9,AL:-.4,ER:-1.6,EL:-.6,CY:-.35,BX:-.05,L1:-.1,L2:.08},{AR:-1.2,AL:-.2,ER:-.25,EL:-.5,CY:.5,BX:.12,HX:.06,L1:.14,L2:-.1},{AR:-.3,AL:-.3,ER:-.4,EL:-.4,CY:.05,BX:0}],
 heavy:[{AR:-.3,AL:-.3,ER:-.4,EL:-.4,CY:0,BX:0},{AR:-2.5,AL:-.7,ER:-1.9,EL:-.9,CY:-.6,BX:-.16,BY:.74,L1:-.22,L2:.14},{AR:-.9,AL:-.3,ER:-.2,EL:-.4,CY:.75,BX:.28,BY:.68,HX:.12,L1:.28,L2:-.2,K1:.22,K2:.16},{AR:-.3,AL:-.3,ER:-.4,EL:-.4,CY:.08,BX:.02}],
 horizontal:[{AR:-.4,AL:-.4,ER:-.6,EL:-.6,CY:0,BX:0},{AR:-1.5,AL:-.5,ER:-1.5,EL:-.8,CY:-.9,BX:-.04},{AR:-1.2,AL:-.6,ER:-.3,EL:-.6,CY:1.0,BX:.1},{AR:-.4,AL:-.4,ER:-.6,EL:-.6,CY:.1,BX:0}],
 vertical:[{AR:-.4,AL:-.4,ER:-.5,EL:-.5,CY:0,BX:0},{AR:-2.7,AL:-.5,ER:-1.7,EL:-.7,CY:-.1,BX:-.18,BY:.76},{AR:-.8,AL:-.3,ER:-.15,EL:-.4,CY:.05,BX:.3,BY:.68,HX:.15},{AR:-.4,AL:-.4,ER:-.5,EL:-.5,CY:0,BX:0}],
 thrust:[{AR:-.4,AL:-.4,ER:-.8,EL:-.8,CY:0,BX:0},{AR:-1.1,AL:-.7,ER:-1.6,EL:-1.0,CY:-.3,BX:.05,BZ:-.05,L1:-.14,L2:.1},{AR:-1.55,AL:-.5,ER:-.08,EL:-.3,CY:.3,BX:.18,BZ:.12,L1:.22,L2:-.16,K1:.18,K2:.12},{AR:-.4,AL:-.4,ER:-.8,EL:-.8,CY:0,BX:0}],
 uppercut:[{AR:-.4,AL:-.4,ER:-.7,EL:-.7,CY:0,BX:0},{AR:-.5,AL:-.4,ER:-1.8,EL:-.7,CY:-.4,BX:.4,BY:.68,K1:.35,K2:.3,L1:-.3,L2:-.25},{AR:-2.5,AL:-.4,ER:-.6,EL:-.5,CY:.5,BX:-.1,BY:.74,HX:-.08},{AR:-.4,AL:-.4,ER:-.7,EL:-.7,CY:0,BX:0}],
 block:[{AR:-1.2,AL:-1.2,ER:-1.4,EL:-1.4,CY:.2,BX:.05},{AR:-1.35,AL:-1.35,ER:-1.7,EL:-1.7,CY:.25,BX:.12},{AR:-1.3,AL:-1.3,ER:-1.6,EL:-1.6,CY:.22,BX:.1},{AR:-1.2,AL:-1.2,ER:-1.4,EL:-1.4,CY:.2,BX:.05}],
 parry:[{AR:-1.1,AL:-1.1,ER:-1.3,EL:-1.3,CY:0,BX:.04},{AR:-1.3,AL:-1.0,ER:-1.5,EL:-1.2,CY:.5,BX:.06},{AR:-1.4,AL:-1.2,ER:-.8,EL:-1.4,CY:-.6,BX:.1},{AR:-1.1,AL:-1.1,ER:-1.3,EL:-1.3,CY:0,BX:.04}],
 dodge:[{L1:0,L2:0,K1:0,K2:0,AR:-.3,AL:-.3,ER:-.5,EL:-.5,BX:0,BY:.8},{L1:-.35,L2:.2,K1:.4,K2:.3,BX:.35,BY:.68,AR:-.6,AL:-.6,ER:-.9,EL:-.9},{L1:-.1,L2:-.2,K1:.2,K2:.4,BX:-.2,BY:.74,AR:-.4,AL:-.4,ER:-.6,EL:-.6},{L1:0,L2:0,K1:0,K2:0,AR:-.3,AL:-.3,ER:-.5,EL:-.5,BX:0,BY:.8}],
 hit:[{AR:-.25,AL:-.25,ER:-.4,EL:-.4,BX:0,BY:.8,CY:0},{AR:-.1,AL:-.1,ER:-.7,EL:-.7,BX:-.25,BY:.78,CY:.2,HX:-.2,L1:-.12,L2:.1},{AR:-.3,AL:-.3,ER:-.5,EL:-.5,BX:-.08,BY:.8,CY:.1},{AR:-.25,AL:-.25,ER:-.4,EL:-.4,BX:0,BY:.8,CY:0}],
 stagger:[{AR:-.25,AL:-.25,ER:-.4,EL:-.4,BX:0,BY:.8},{AR:-.5,AL:-.8,ER:-1.0,EL:-.9,BX:-.45,BY:.72,CY:.5,L1:-.25,L2:.3,K1:.35,K2:.2},{AR:-.4,AL:-.5,ER:-.8,EL:-.7,BX:-.22,BY:.76,CY:.25,L1:-.1,L2:.12,K1:.15,K2:.1},{AR:-.25,AL:-.25,ER:-.4,EL:-.4,BX:0,BY:.8}],
 knockback:[{AR:-.25,AL:-.25,ER:-.4,EL:-.4,BX:0,BY:.8},{AR:-1.2,AL:-1.2,ER:-.8,EL:-.8,BX:-.7,BY:.7,BZ:-.2,L1:-.4,L2:-.2,K1:.3,K2:.35},{AR:-.6,AL:-.6,ER:-.9,EL:-.9,BX:-.3,BY:.74,BZ:-.12},{AR:-.25,AL:-.25,ER:-.4,EL:-.4,BX:0,BY:.8,BZ:0}],
 finisher:[{AR:-.4,AL:-.5,ER:-.6,EL:-.7,CY:0,BX:0},{AR:-2.8,AL:-1.3,ER:-2.0,EL:-1.4,CY:-.5,BX:-.2,BY:.72,L1:-.2,L2:.2,K1:.3,K2:.2},{AR:-.8,AL:-.5,ER:-.15,EL:-.5,CY:.7,BX:.38,BY:.64,HX:.15,L1:.3,L2:-.2,K1:.25},{AR:-.4,AL:-.5,ER:-.6,EL:-.7,CY:.1,BX:.02}],
 death:[{AR:-.25,AL:-.25,ER:-.3,EL:-.3,BX:0,BY:.8},{AR:-.5,AL:-.5,ER:-.8,EL:-.8,BX:-.5,BY:.7,L1:-.3,L2:.2,K1:.5,K2:.3},{AR:-.3,AL:-.2,ER:-.4,EL:-.3,BX:-1.3,BY:.25,L1:-1.4,L2:-.4,K1:1.5,K2:1.2,HX:.4},{AR:-.2,AL:-.2,ER:-.2,EL:-.2,BX:-1.5,BY:.2,L1:-1.45,L2:-.5,K1:1.55,K2:1.3,HX:.3}]
};
function sampleKeyframes(kf,t){
 const n=kf.length,x=clamp(t,0,.9999)*(n-1),i=Math.floor(x),f=x-i;
 return blendPose(kf[i],kf[Math.min(n-1,i+1)],f);
}
function playMelee(soldier,kind,opts){
 opts=opts||{};
 const g=resolveGroup(soldier);const mrae=get(g)||attach(g);if(!mrae)return null;
 const def=T_DEF[kind]||T_DEF.light,kf=MELEE_POSE[kind]||MELEE_POSE.light;
 const sp=opts.speed||1;
 const c={kind,t:0,dur:def.dur/sp,impactAt:def.impact/sp,hit:false,done:false,
  onImpact:opts.onImpact||null,onDone:opts.onDone||null,pose:kf};
 mrae.combat=c;
 return c;
}
function combatUpdate(soldier,dt){
 const g=resolveGroup(soldier);const mrae=get(g);if(!mrae||!mrae.combat)return null;
 const c=mrae.combat;c.t+=dt;
 const u=g.userData,kf=c.pose,x=c.t/c.dur;
 let pose;
 if(x<.25)pose=blendPose(kf[0],kf[1],x/.25);
 else if(x<.5)pose=blendPose(kf[1],kf[2],(x-.25)/.25);
 else if(x<1)pose=blendPose(kf[2],kf[3],(x-.5)/.5);
 else pose=kf[3];
 for(const key in pose){
  const pj=POSE_JOINTS[key];if(!pj)continue;
  const j=u[pj[0]];if(!j)continue;
  if(key==='BY')j.position.y=pose[key];
  else if(key==='BZ')j.position.z=pose[key];
  else j.rotation[pj[1]]=pose[key];
 }
 /* reacción física breve en el golpe */
 if(!c.hit&&c.t>=c.impactAt){
  c.hit=true;mrae.spring.v+=.8;
  if(typeof c.onImpact==='function')try{c.onImpact(soldier)}catch(e){}
 }
 if(c.t>=c.dur){c.done=true;mrae.combat=null;if(typeof c.onDone==='function')try{c.onDone(soldier)}catch(e){}}
 return c;
}

/* ------------------------------------------------------------------ */
/* WEAPONS: perfiles de agarre                                        */
/* ------------------------------------------------------------------ */
const WEAPONS={
 rifle:{twoHanded:true,trigger:'index',curl:{thumb:.35,index:.65,middle:.85,ring:.9,pinky:.95},supportCurl:{thumb:.5,index:.9,middle:1.0,ring:1.0,pinky:1.0}},
 smg:{twoHanded:true,trigger:'index',curl:{thumb:.4,index:.7,middle:.9,ring:.95,pinky:1.0},supportCurl:{thumb:.45,index:.85,middle:1.0,ring:1.0,pinky:1.0}},
 pistol:{twoHanded:false,trigger:'index',curl:{thumb:.45,index:.68,middle:.95,ring:1.0,pinky:1.0},supportCurl:{thumb:.2,index:.5,middle:.7,ring:.8,pinky:.85}},
 lmg:{twoHanded:true,trigger:'index',curl:{thumb:.35,index:.6,middle:.85,ring:.95,pinky:1.0},supportCurl:{thumb:.4,index:.9,middle:1.0,ring:1.0,pinky:1.0}},
 sabre:{twoHanded:false,trigger:null,curl:{thumb:.7,index:1.0,middle:1.1,ring:1.1,pinky:1.1},supportCurl:null},
 none:{twoHanded:false,trigger:null,curl:null,supportCurl:null}
};
function grip(soldier,weapon){
 const g=resolveGroup(soldier);const mrae=get(g)||attach(g);if(!mrae)return false;
 const prof=WEAPONS[weapon]||WEAPONS.none;
 setFingerCurl(mrae,'R',prof.curl||0);
 setFingerCurl(mrae,'L',prof.supportCurl||0);
 return true;
}
/* auditoría de armas en primera persona (VM32.R / VM13) */
function firstPersonAudit(){
 const out={available:false,rigs:[],issues:[]};
 try{
  const src=(typeof VM32!=='undefined'&&VM32&&VM32.R&&Object.keys(VM32.R).length)?VM32.R:(typeof VM13!=='undefined'&&VM13?{P:VM13.P,Rf:VM13.Rf,Sm:VM13.Sm}:null);
  if(!src)return out;
  out.available=true;
  for(const k in src){
   const w=src[k];if(!w||typeof w!=='object')continue;
   const root=w.root||w;
   const info={key:k,kind:w.k||null,hasRoot:!!root,anchors:[]};
   for(const a of ['gun','muzzle','kick','piv','bolt','mag','nmag','slide','belt','rh','lh','fx','bay']){
    if(w[a]!==undefined)info.anchors.push(a);
   }
   let gunNode=w.gun||null;
   if(!gunNode&&root&&root.traverse)root.traverse(o=>{if(!gunNode&&o.name==='gun')gunNode=o});
   info.hasGun=!!gunNode;
   if(!info.anchors.includes('gun'))info.anchors.push('gun');
   if(!info.hasGun)out.issues.push({rig:k,type:'missing_anchor',detail:'sin nodo gun (empuñadura/boca)'});
   out.rigs.push(info);
  }
 }catch(e){out.error=String(e&&e.message||e)}
 return out;
}

/* ------------------------------------------------------------------ */
/* SKINNING: auditoría de deformación (mallas fusionadas)             */
/* ------------------------------------------------------------------ */
function skinningAudit(soldier){
 const g=resolveGroup(soldier);if(!g||!g.userData)return null;
 const u=g.userData;
 const info={fused:!!u.mg16,meshes:0,skinned:0,joints:0,issues:[]};
 for(const k of ['l1','l2','k1','k2','b','ch','hd','aR','aL','eR','eL','mR','mL'])if(u[k])info.joints++;
 let count=0;
 g.traverse(o=>{if(!o.isMesh)return;count++;if(o.isSkinnedMesh)info.skinned++});
 info.meshes=count;
 info.technique=info.skinned>0?'skinned':'rigid-fused-joints';
 if(info.technique==='rigid-fused-joints'){
  info.notes='Mallas rígidas fusionadas por articulación (mergeHuman/PB). Sin pesos de vértice: dual quaternion y correctivos no aplican sin rehacer geometría.';
 }
 return info;
}

/* ------------------------------------------------------------------ */
/* PHYSICS: resortes amortiguados (retroceso, inercia, balanceo)      */
/* ------------------------------------------------------------------ */
function springStep(s,target,dt,stiff,damp){
 const k=num(stiff,90),d=num(damp,12);dt=dt||.016;
 s.v+=((target-s.p)*k-s.v*d)*dt;s.p+=s.v*dt;return s.p;
}
function recoil(soldier,amt){
 const m=get(soldier);if(!m)return 0;
 m.spring.v+=num(amt,.5);return m.spring.p;
}
function inertia(soldier,dx,dy,dt){
 const m=get(soldier);if(!m)return;
 dt=dt||.016;
 m.inertia=m.inertia||{x:0,y:0,vx:0,vy:0};
 const I=m.inertia;
 I.vx+=num(dx,0)*9;I.vy+=num(dy,0)*9;
 for(let i=0;i<2;i++){const h=dt/2;I.vx+=(-80*I.x-11*I.vx)*h;I.x+=I.vx*h;I.vy+=(-80*I.y-11*I.vy)*h;I.y+=I.vy*h}
}

/* ------------------------------------------------------------------ */
/* DIAGNOSTICS                                                        */
/* ------------------------------------------------------------------ */
function soldierList(){
 const L=[];
 const push=(n)=>{const g=resolveGroup(n);if(g&&g.userData&&!L.includes(g))L.push(g)};
 for(const g of REGISTRY)push(g);
 try{if(typeof NPC11!=='undefined')for(let i=0;i<NPC11.length&&L.length<CORE.config.maxAudit;i++)push(NPC11[i].g)}catch(e){}
 try{if(typeof GAR!=='undefined')for(let i=0;i<GAR.length&&L.length<CORE.config.maxAudit;i++)push(GAR[i].g)}catch(e){}
 try{if(typeof L29!=='undefined'&&L29&&L29.mg)for(const m of L29.mg)for(const n of[m.gun,m.ld])push(n)}catch(e){}
 try{if(typeof L28!=='undefined'&&L28&&L28.ships)for(const s of L28.ships)if(s.crewZh)for(const n of s.crewZh.L)push(n.g)}catch(e){}
 return L;
}
function isAncestor(a,b){let p=b&&b.parent;while(p){if(p===a)return true;p=p.parent}return false}
function auditOne(soldier){
 const g=resolveGroup(soldier);const issues=[],u=g&&g.userData;if(!u)return{issues};
 const mrae=u.mrae;
 const name=g.name||(mrae&&mrae.profile)||'soldado';
 for(const k in BONES){const jn=BONES[k];if(jn==='g')continue;if(!u[jn])issues.push({type:'missing_bone',bone:jn,severity:'high'})}
 /* jerarquía: se aceptan pivotes intermedios anatómicos (v42 y auxiliares MRAE) */
 for(const child in PARENTS){
  const parent=PARENTS[child];
  if(!u[child]||!u[parent])continue;
  if(u[child].parent===u[parent])continue;
  const ok=(child==='aR'||child==='aL')&&((u[child].parent&&u[child].parent.parent===u.ch)||isAncestor(u.ch,u[child]));
  const okSpine=(child==='ch')&&isAncestor(u.b,u.ch);
  const okNeck=(child==='hd')&&isAncestor(u.ch,u.hd);
  const okLeg=((child==='k1'||child==='k2')&&isAncestor(u[parent],u[child]));
  if(!(ok||okSpine||okNeck||okLeg))issues.push({type:'bad_hierarchy',bone:child,expectedParent:parent,actual:u[child].parent?(u[child].parent.name||'?'):'null',severity:'high'});
 }
 /* NaN y límites articulares */
 for(const jn in LIMITS){
  const j=u[jn];if(!j)continue;
  for(const ax of ['x','y','z'])if(!isFinite(j.rotation[ax]))issues.push({type:'nan_rotation',bone:jn,axis:ax,severity:'high'});
  const lim=LIMITS[jn];
  const v=jn==='hd'||jn==='ch'?j.rotation.y:j.rotation.x;
  if(v<lim.min-.02||v>lim.max+.02)issues.push({type:'joint_limit',bone:jn,value:+v.toFixed(3),range:[lim.min,lim.max],severity:'medium'});
 }
 if(mrae){
  if(!mrae.fingers||!mrae.fingers.R||mrae.fingers.R.bones.length!==5||!mrae.fingers.L||mrae.fingers.L.bones.length!==5)issues.push({type:'missing_fingers',severity:'medium'});
  if(!mrae.anat||!mrae.anat.ankleR||!mrae.anat.ankleL)issues.push({type:'missing_ankles',severity:'medium'});
  if(mrae.combat&&!mrae.combat.done&&mrae.combat.t>mrae.combat.dur+1)issues.push({type:'stuck_combat_state',severity:'high'});
  for(const k of ['cy','hy','hx','cx'])if(mrae.aim&&!isFinite(mrae.aim[k]))issues.push({type:'nan_aim',severity:'high'});
 }
 return {name,issues,attached:!!mrae};
}
function audit(){
 const list=soldierList(),report={version:CORE.version,checked:0,ok:true,issues:[],byType:{}};
 for(const g of list){
  let r;try{r=auditOne(g)}catch(e){r={issues:[{type:'audit_error',detail:String(e&&e.message||e),severity:'high'}]}}
  report.checked++;
  for(const it of r.issues||[]){
   report.issues.push(Object.assign({who:r.name},it));
   report.byType[it.type]=(report.byType[it.type]||0)+1;
  }
 }
 report.ok=report.issues.filter(i=>i.severity==='high').length===0;
 return report;
}
/* autocomprobación sintética: no toca personajes en escena */
function selfTest(){
 const out={version:CORE.version,checks:{},pass:true};
 const check=(name,ok,detail)=>{out.checks[name]={ok:!!ok,detail:detail||''};if(!ok)out.pass=false};
 let g=null;
 try{
  const canBuild=typeof mkSoldier==='function';
  check('mkSoldier_disponible',canBuild);
  if(canBuild){
   g=mkSoldier({scale:1});g.position.set(0,-500,0);
   if(typeof scene!=='undefined'&&scene)scene.add(g);
   const mrae=attach(g);
   check('attach_rig',!!mrae&&!!mrae.fingers&&!!mrae.fingers.R&&mrae.fingers.R.bones.length===5&&!!mrae.fingers.L&&mrae.fingers.L.bones.length===5);
   const u=g.userData;
   check('anatomia_completa',!!mrae&&!!mrae.anat.ankleR&&!!mrae.anat.ankleL&&!!mrae.anat.toeR&&!!mrae.anat.clavR);
   check('jerarquia_base',isAncestor(u.l1,u.k1)&&isAncestor(u.l2,u.k2)&&isAncestor(u.b,u.ch)&&isAncestor(u.ch,u.hd)&&isAncestor(u.ch,u.aR)&&isAncestor(u.aR,u.eR)&&isAncestor(u.eR,u.mR));
   /* IK de brazo */
   g.updateMatrixWorld(true);
   const shoulder=new V3();u.aR.getWorldPosition(shoulder);
   const tgt=shoulder.clone().add(new V3(.15,-.42,.28));
   const okArm=ikArm(g,'R',tgt,shoulder.clone().add(new V3(0,-.5,-.5)));
   const wrist=new V3();mrae.ik.armR[2].getWorldPosition(wrist);
   const err=wrist.distanceTo(tgt);
   check('ik_brazo',okArm&&err<.02,'error='+err.toFixed(4));
   /* IK de pierna y pie */
   const hip=new V3();u.l1.getWorldPosition(hip);
   const footTgt=hip.clone().add(new V3(0,-.66,.12));
   const okLeg=ikLeg(g,'R',footTgt,hip.clone().add(new V3(0,-.1,1)));
   const ankle=new V3();mrae.ik.legR[2].getWorldPosition(ankle);
   const errL=ankle.distanceTo(footTgt);
   check('ik_pierna',okLeg&&errL<.02,'error='+errL.toFixed(4));
   const okFoot=ikFoot(g,'L',hip.clone().add(new V3(0,-.62,-.05)));
   check('ik_pie',okFoot);
   /* agarre de dedos */
   grip(g,'rifle');
   const fin=mrae.fingers.R.bones[1][2];
   check('agarre_dedos',Math.abs(fin.rotation.x)>.1,'index distal='+fin.rotation.x.toFixed(3));
   /* pose */
   applyPose(g,{AR:-1.3,AL:-1.2,ER:-.5,EL:-.6,BY:.7},.2,10);
   check('pose_aplicada',Math.abs(u.aR.rotation.x+1.3)<.2);
   /* melee: impacto una sola vez y fin */
   let hits=0;const c=playMelee(g,'light',{onImpact:()=>hits++});
   for(let i=0;i<80;i++)combatUpdate(g,.016);
   check('melee_timeline',!!c&&hits===1&&c.done===true,'hits='+hits);
   /* locomoción: sin deslizamiento en avance recto y marcha aplicada */
   reset(g);locoInit(g);const L=locoInit(g);g.position.set(0,-500,0);L.lastX=0;L.lastZ=0;
   const sp=1.5,dt=.05;let slip=0,l1peak=0;
   for(let i=0;i<20;i++){g.position.z+=sp*dt;locoApply(g,dt,{});slip+=L.slip;l1peak=Math.max(l1peak,Math.abs(u.l1.rotation.x))}
   check('locomocion_zancada',slip<.01,'slip total='+slip.toFixed(4));
   check('locomocion_aplicada',l1peak>.3,'|l1.x| pico='+l1peak.toFixed(3)+' amp='+(L.amp||0).toFixed(2));
   locoReset(g);
   /* apuntado: el torso/cabeza gira hacia el blanco */
   const tz=g.position.clone().add(new V3(6,1.5,3));
   for(let i=0;i<30;i++)aim(g,tz,1,.05);
   const yawAim=u.hd.rotation.y+u.ch.rotation.y;
   check('apuntado',yawAim>.25,'yaw='+yawAim.toFixed(3));
   aimClear(g);
   /* reset */
   reset(g);check('reset_pose',Math.abs(u.aR.rotation.x)<.01);
   /* skinning */
   const sk=skinningAudit(g);check('skinning_audit',!!sk&&sk.meshes>0,sk?sk.technique:'');
   /* auditoría del propio soldado */
   const au=auditOne(g);check('auditoria_soldado',au.issues.filter(i=>i.severity==='high').length===0,'issues='+au.issues.length);
  }
 }catch(e){out.error=String(e&&e.stack||e);out.pass=false}
 try{if(g){if(g.parent)g.parent.remove(g);if(typeof disp16==='function')disp16(g)}}catch(e){}
 unregister(g);
 return out;
}

/* ------------------------------------------------------------------ */
/* RUNTIME                                                            */
/* ------------------------------------------------------------------ */
const RUNTIME={lastAudit:null,ticks:0};
function update(dt){
 dt=dt||.016;
 for(const g of REGISTRY){if(!g||!g.userData)continue;if(g.userData.mrae&&g.userData.mrae.combat)combatUpdate(g,dt)}
 if(DEBUG.on)debugUpdate();
 RUNTIME.ticks++;
}

/* ------------------------------------------------------------------ */
/* API PÚBLICA                                                        */
/* ------------------------------------------------------------------ */
window.MRAE={
 version:CORE.version,build:CORE.build,
 Core:CORE,
 Skeleton:{bones:BONES,lengths:LENGTHS,parents:PARENTS,limits:LIMITS,profiles:PROFILES,canon:CANON,validate:auditOne,measure},
 Rigging:{
  attach,adopt:attach,get,reset,unregister,forget:unregister,setFingerCurl,resolve:resolveGroup,
  fingers:(s)=>{const m=get(s);return m?m.fingers:null},
  rest:(s)=>{const m=get(s);return m?m.rest:null},
  anatomy:(s)=>{const m=get(s);return m?m.anat:null}
 },
 IK:{solve:solve2Bone,solve2Bone,leg:ikLeg,arm:ikArm,foot:ikFoot,support:(s,t,p)=>ikArm(s,'L',t,p),lookAt,aim,aimClear},
 Skinning:{audit:skinningAudit},
 ProceduralAnimation:{
  apply:applyPose,blend:blendPose,setBreath,addLayer,updateLayers,breath:setBreath,
  joints:POSE_JOINTS
 },
 Locomotion:{params:gaitParams,init:locoInit,count:locoCount,apply:locoApply,reset:locoReset,cfg:LOCO},
 FirstPerson:{audit:firstPersonAudit,rigReport:firstPersonAudit},
 NPC:{aim,lookAt,aimClear},
 Combat:{play:playMelee,update:combatUpdate,timeline:T_DEF,poses:MELEE_POSE,sample:sampleKeyframes},
 Weapons:{grip,profiles:WEAPONS,audit:firstPersonAudit},
 Facial:{lookAt,track:lookAt},
 Physics:{
  spring:springStep,recoil,inertia,
  reset:(s)=>{const m=get(s);if(m){m.spring.p=m.spring.v=0;if(m.inertia){m.inertia.x=m.inertia.y=m.inertia.vx=m.inertia.vy=0}}}
 },
 Diagnostics:{audit,selfTest,list:soldierList,one:auditOne},
 DebugTools:{overlay:debugOverlay,update:debugUpdate,clear:debugClear,get overlays(){return DEBUG.overlays}},
 Runtime:RUNTIME,update,
 updateLayers:(s,dt)=>updateLayers(s,dt)
};
})();
