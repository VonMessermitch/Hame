/* =====================================================================
   v54 · «EL FIORDO DE LOS CONDENADOS» — capa aditiva sobre la v53
   1) Nidos de MG-15: utilería nueva (plataforma, cajas de cinta, cañón
      de repuesto, red de camuflaje, farol, nieve) y casquillos servidos
      que quedan en el suelo.
   2) Dotación de la MG-15: tirador y servidor propios, con estados de
      vigilancia, alerta, puntería, ráfagas, cambio de cañón y recarga.
      La animación ya no depende de npcUpd11 (que solo anima a 90 m).
   3) Marinos de Zheng-Hua en sus embarcaciones: timonel, vigía, tirador
      y marinería en patrulleras, destructor, acorazado y barcazas.
   4) Las poses quedan como recurso reutilizable en window.ANIM54.
   Nada de esto redefine lo anterior: envuelve, agrega y no borra.
   ===================================================================== */
const F54={built:false,props:false,mg:[],zh:0};

/* ---------------------------------------------------------------- */
/* POSES REUTILIZABLES                                               */
/* ---------------------------------------------------------------- */
const MG54={
 gun:{
  watch:{L1:-1.45,L2:.1,K1:1.45,K2:1.7,BY:.5,AR:-1.08,AL:-1.2,ARY:.1,ALY:-.12,ER:-1.15,EL:-1.05,BX:.18,HX:.1,CY:.06},
  alert:{L1:-1.4,L2:.12,K1:1.4,K2:1.66,BY:.46,AR:-1.32,AL:-1.3,ARY:.04,ALY:-.08,ER:-.7,EL:-.76,BX:.3,HX:.24,CY:.12},
  aim:{L1:-1.5,L2:.15,K1:1.5,K2:1.62,BY:.44,AR:-1.36,AL:-1.33,ARY:.02,ALY:-.06,ER:-.62,EL:-.7,BX:.3,HX:.22,CY:.16},
  fire:{L1:-1.52,L2:.16,K1:1.52,K2:1.6,BY:.48,AR:-1.28,AL:-1.26,ARY:0,ALY:-.04,ER:-.86,EL:-.88,BX:.12,HX:.1,CY:.1},
  load:{L1:-1.2,L2:.2,K1:1.2,K2:1.5,BY:.62,AR:-1.02,AL:-1.38,ARY:.14,ALY:-.2,ER:-1.05,EL:-.92,BX:.08,HX:.3,CY:.3}
 },
 ld:{
  watch:{L1:-1.32,L2:-.18,K1:1.28,K2:1.46,BY:.55,AR:-.68,AL:-.58,ARY:.12,ALY:-.1,ER:-.9,EL:-.8,BX:.1,HX:.04,CY:-.3},
  ready:{L1:-1.4,L2:.05,K1:1.45,K2:1.6,BY:.5,AR:-1.02,AL:-.95,ARY:.25,ALY:-.25,ER:-1.05,EL:-.95,BX:.3,HX:.16,CY:-.16},
  feed:{L1:-1.42,L2:.08,K1:1.48,K2:1.62,BY:.48,AR:-1.2,AL:-1.0,ARY:.3,ALY:-.28,ER:-.68,EL:-.86,BX:.46,HX:.3,CY:-.1},
  duck:{L1:-1.3,L2:-.1,K1:1.26,K2:1.4,BY:.64,AR:-.36,AL:-.42,ARY:.1,ALY:-.08,ER:-1.0,EL:-1.0,BX:.55,HX:.5,CY:-.2},
  fetch:{L1:-1.35,L2:-.2,K1:1.3,K2:1.5,BY:.58,AR:-.4,AL:-.32,ARY:-.3,ALY:.2,ER:-.38,EL:-.5,BX:.66,HX:.34,CY:-.6},
  tap:{L1:-1.4,L2:.05,K1:1.45,K2:1.6,BY:.5,AR:-1.15,AL:-.9,ARY:.24,ALY:-.2,ER:-.58,EL:-.92,BX:.34,HX:.26,CY:-.12}
 }
};
const ZH54={
 stand:{L1:0,L2:0,K1:0,K2:0,AR:-.2,AL:-.2,ER:-.28,EL:-.28,BY:.8,BX:.02,HX:.02},
 helm:{L1:-.12,L2:.12,K1:.06,K2:0,AR:-1.16,AL:-1.16,ARY:.16,ALY:-.16,ER:-.84,EL:-.84,BY:.78,BX:.08,HX:-.04},
 lookout:{L1:0,L2:0,K1:0,K2:0,AR:-1.56,AL:-1.52,ARY:.06,ALY:-.06,ER:-1.5,EL:-1.5,BY:.8,BX:.05,HX:-.12},
 gunner:{L1:-.16,L2:.16,K1:.1,K2:0,AR:-1.34,AL:-1.24,ARY:.16,ALY:-.16,ER:-.42,EL:-.52,BY:.78,BX:.12,HX:-.02},
 deck:{L1:-.08,L2:.08,K1:.05,K2:0,AR:-.88,AL:-.66,ARY:.2,ALY:-.1,ER:-.6,EL:-.5,BY:.8,BX:.2,HX:.16},
 officer:{L1:0,L2:0,K1:0,K2:0,AR:-1.5,AL:-.35,ARY:.04,ALY:-.3,ER:-1.42,EL:-.5,BY:.8,BX:.04,HX:-.1}
};
/* aplica una pose a un soldado de mkSoldier; campos opcionales CY (giro
   del torso) y BZ (desplazamiento del cuerpo sobre z) */
function pose54(n,P_,dt,speed){const u=n&&n.u;if(!u||!u.aR||!P_)return;
 const k=Math.min(1,(dt||.016)*(speed||7)),bl=(a,b)=>a+(b-a)*k,g=v=>(v===undefined?0:v);
 u.l1.rotation.x=bl(u.l1.rotation.x,g(P_.L1));u.l2.rotation.x=bl(u.l2.rotation.x,g(P_.L2));
 u.k1.rotation.x=bl(u.k1.rotation.x,g(P_.K1));u.k2.rotation.x=bl(u.k2.rotation.x,g(P_.K2));
 u.aR.rotation.x=bl(u.aR.rotation.x,g(P_.AR));u.aL.rotation.x=bl(u.aL.rotation.x,g(P_.AL));
 u.aR.rotation.y=bl(u.aR.rotation.y,g(P_.ARY));u.aL.rotation.y=bl(u.aL.rotation.y,g(P_.ALY));
 u.eR.rotation.x=bl(u.eR.rotation.x,g(P_.ER));u.eL.rotation.x=bl(u.eL.rotation.x,g(P_.EL));
 u.b.position.y=bl(u.b.position.y,P_.BY===undefined?.8:P_.BY);
 u.b.rotation.x=bl(u.b.rotation.x,g(P_.BX));
 u.b.position.z=bl(u.b.position.z,g(P_.BZ));
 u.ch.rotation.y=bl(u.ch.rotation.y,g(P_.CY));
 if(u.hd){u.hd.rotation.x=bl(u.hd.rotation.x,g(P_.HX));u.hd.rotation.y=bl(u.hd.rotation.y,g(P_.HY))}}

/* ---------------------------------------------------------------- */
/* 1 · UTILERÍA DEL NIDO DE MG-15                                    */
/* ---------------------------------------------------------------- */
function brass54(n){if(n.brass54)return n.brass54;
 const geo=new T.CylinderGeometry(.019,.025,.07,5),mat=new T.MeshLambertMaterial({color:0xc8a24a});
 const im=new T.InstancedMesh(geo,mat,28),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(0,-99,0),S0=new T.Vector3(0,0,0),S=new T.Vector3(1,1,1);
 for(let i=0;i<28;i++){M.compose(V,Q,S0);im.setMatrixAt(i,M)}
 im.instanceMatrix.needsUpdate=true;im.frustumCulled=false;scene.add(im);
 return n.brass54={im,i:0,M,Q,E,V,S}};
function brassDrop54(n,x,z){const B=brass54(n);B.i=(B.i+1)%28;
 B.V.set(x,.045,z);B.E.set(1.5708,R()*6.283,R()*6.283);B.Q.setFromEuler(B.E);B.S.set(1,1,1);
 B.M.compose(B.V,B.Q,B.S);B.im.setMatrixAt(B.i,B.M);B.im.instanceMatrix.needsUpdate=true}
function mgNest54(n){
 const q=PB(),X=X15,x=n.x,z=n.z;
 /* plataforma de tierra apisonada, tabla de asiento y borde de troncos */
 pBox(q,4.6,.09,3.4,0x6e6a5c,X+x,.045,z+.1);
 for(const s of[-1,1])pCyl(q,.09,.1,3.4,0x4a3c2a,X+x+s*2.25,.09,z+.1,1.5708,0,0,6);
 /* caja de cinta, caja de repuestos y bidón, corridos para no tapar la pieza */
 pBox(q,.86,.46,.56,0x4a5238,X+x-2.15,.23,z+1.7);pBox(q,.88,.06,.58,0x3a402c,X+x-2.15,.49,z+1.7);
 pBox(q,.16,.1,.16,0xc8a040,X+x-2.15,.56,z+1.7);
 pa(q,gTor(.23,.06,4,12),0x8a7a48,X+x-2.15,.58,z+1.7,1.5708,0,0);
 pCyl(q,.16,.16,.62,0x55604a,X+x-2.05,.31,z+.55,0,0,0,10);pCyl(q,.17,.17,.05,0x3a4030,X+x-2.05,.65,z+.55,0,0,0,10);
 /* cañón de repuesto sobre dos horquillas */
 for(const s of[-1,1])pBox(q,.08,.5,.08,0x3a3a32,X+x+1.65,.25,z+1.1+s*.42);
 pCyl(q,.032,.032,1.1,0x2a2c2e,X+x+1.65,.55,z+1.35,0,0,1.5708,8);
 /* red de camuflaje enrollada y dos estacas: sin pérgola sobre la pieza */
 pa(q,gCyl(.22,.22,2.4,8),0x565a42,X+x+2.0,.25,z-1.15,0,0,1.5708);
 for(let i=0;i<3;i++)pa(q,gTor(.23,.03,4,10),0x4e523c,X+x+.7+i*.6,.25,z-1.15,1.5708,.2,0);
 for(const s of[-1,1])pCyl(q,.04,.05,.9,0x4a4030,X+x+2.9,.45,z-1.15+s*.5,0,0,.2,5);
 /* nieve sobre la herradura de sacos (misma traza que v29) */
 for(let i=0;i<11;i++){const a=(i/10-.5)*2.7,r=2.2;pBox(q,.92,.07,.5,0xe8f0f4,X+x+Math.sin(a)*r,1.05,z-Math.cos(a)*r,0,-a+1.5708,0)}
 /* farol de campaña */
 pCyl(q,.05,.07,1.5,0x2a2a2a,X+x+1.95,.75,z-1.35,0,0,0,6);
 pBox(q,.26,.3,.26,0x22221e,X+x+1.95,1.62,z-1.35);
 const l=new T.Mesh(gSph(.1,6,5),new T.MeshBasicMaterial({color:0xffd489}));
 l.position.set(X+x+1.95,1.66,z-1.35);scene.add(l);
 ENV15.lights.push([X+x+1.95,1.66,z-1.35]);
 /* teléfono de campaña y su cable hacia el puesto de mando */
 pBox(q,.42,.28,.24,0x3a4034,X+x+1.9,.14,z-.9);pBox(q,.2,.03,.16,0x1c1c1a,X+x+1.9,.3,z-.9);
 pCyl(q,.03,.05,.7,0x2a2a26,X+x+1.6,.35,z-.6,0,0,.4,5);
 /* huellas y manchas de aceite */
 for(let i=0;i<8;i++)pBox(q,.24,.012,.3,0x4a4a42,X+x+(R()-.5)*3.4,.1,z+.1+(R()-.5)*2.6,0,R()*3,0);
 pbMesh(q,scene,VCV);
 brass54(n);
}
function mgProps54(){if(F54.props)return;F54.props=true;
 for(const m of L29.mg||[])try{mgNest54(m)}catch(e){}
}

/* ---------------------------------------------------------------- */
/* 2 · DOTACIÓN PROPIA DE LA MG-15                                   */
/* ---------------------------------------------------------------- */
function mgCrewPrep54(){
 for(const m of L29.mg||[]){
  if(!m.gun||!m.ld)continue;
  /* la dotación sale de npcUpd11 (que solo anima a 90 m y pisaría la pose) */
  m.gun.lv=0;m.ld.lv=0;m.gun.lock=true;m.ld.lock=true;
  m.gun.home=m.gun.g.position.clone();m.ld.home=m.ld.g.position.clone();
  m.mg54={st:'watch',t:0,heat:0,line:0,kick:0,lt:0};
  F54.mg.push(m);
 }
}
function mgLine54(m,who,txt,cd){if(m.mg54.lt>0)return;m.mg54.lt=cd||5;talk([[who,txt,1.9]])}
function mgCrewUpd54(m,dt){if(!m||!m.gun||!m.ld)return;const S=m.mg54=m.mg54||{st:'watch',t:0,heat:0,line:0,kick:0,lt:0};
 const D=typeof dif28==='function'?dif28():{rate:1,acc:1},alive=n=>n&&!n.down29&&n.g.visible;
 let gn=alive(m.gun)?m.gun:alive(m.ld)?m.ld:null;
 S.lt=Math.max(0,(S.lt||0)-dt);
 if(!gn){ /* los dos fuera de combate: la pieza queda muda */
  for(const n of[m.gun,m.ld])if(n&&n.g){n.g.rotation.z=Math.min(1.5708,n.g.rotation.z+dt*2.2);n.g.position.y=.18}
  if(m.bar)m.bar.position.z=0;return}
 const ld=gn===m.gun&&alive(m.ld)?m.ld:null;
 if(gn===m.ld&&!m.swap){m.swap=1;talk([[m.ld.name,'¡Cayó el tirador! ¡Tomo la ametralladora!',2]]);
  m.ld.g.position.set(X15+m.x,0,m.z+.8);m.ld.home=m.ld.g.position.clone()}
 if(m.swap&&ld===null&&alive(m.gun)){m.swap=0}
 /* blanco: infantería aliada en tierra, el más cercano */
 let tg=null,bd=110;for(const e of alive28('land')){const dx=e.g.position.x-(X15+m.x),dz=e.g.position.z-m.z,d=Math.hypot(dx,dz);if(d>bd)continue;bd=d;tg=e}
 /* estado */
 if(!tg){if(S.st!=='watch'){S.st='watch';S.t=0}}
 else if(S.st==='watch'){S.st='alert';S.t=0;mgLine54(m,gn.name,'¡Ametralladora! ¡Blancos en la orilla!',7)}
 if(tg){const a=Math.atan2(tg.g.position.x-(X15+m.x),tg.g.position.z-m.z)-Math.PI;
  if(m.bar){m.bar.rotation.y=TT28(m.bar.rotation.y,AD28(0,a),dt*2.6);m.bar.rotation.x=-.03}
 }
 if(S.st==='alert'){S.t+=dt;pose54(gn,MG54.gun.alert,dt,8);pose54(ld||gn,MG54.ld.ready,dt,8);
  if(S.t>.55){S.st='fire';S.t=0;S.burst=S.burst||0;S.cd=0}}
 else if(S.st==='fire'||S.st==='watch'){
  if(S.st==='watch'){pose54(gn,MG54.gun.watch,dt,6);pose54(ld||gn,MG54.ld.watch,dt,6);S.heat=Math.max(0,S.heat-dt)}
  else{
   S.cd=(S.cd===undefined?0:S.cd)-dt;S.burst=S.burst||0;
   if(!tg){S.st='watch'}
   else if(S.burst>=18||m.belt<=0){S.burst=0;S.cd=ld?.55:.85}
   else if(S.cd<=0){S.cd=ld?.062:.085;S.burst++;
    if(m.belt>0)m.belt--;
    const o=new T.Vector3();if(m.mz)m.mz.getWorldPosition(o);else m.g.getWorldPosition(o);
    fb12(o.x,o.y,o.z,.75,.06,0);S.kick=1;S.heat=Math.min(12,S.heat+1);
    if(m.belt%3===0){const t=tg.g.position.clone();t.y=1.1+(R()-.5)*.6;t.x+=(R()-.5)*1.6;t.z+=(R()-.5)*1.6;trc16(o.clone(),t,0xffe0a0)}
    if(m.belt%2===0)npcShot('mg',o.x,o.z);
    if(m.belt%3===0)brassDrop54(m,o.x+.4,o.z);
    if(R()<.12*(ld?1.1:.8))hurt(tg,20,'b',{name:gn.name});
    if(S.heat>8&&R()<.25)smoke(o.x,o.y+.15,o.z,.25,.5,0xb8b4aa,.5,.4);
   }
   if(tg)pose54(gn,MG54.gun.fire,dt,14);else pose54(gn,MG54.gun.aim,dt,7);
   if(ld)pose54(ld,tg?MG54.ld.feed:MG54.ld.watch,dt,10);
  }
  if(m.belt<=4&&S.st!=='reload'){S.st='reload';S.t=0;if(ld)mgLine54(m,ld.name,'¡Se acabó la cinta! ¡Cinta nueva!',8)}
 }
 if(S.st==='reload'){S.t+=dt;
  const ph=S.t/2.8;
  pose54(gn,MG54.gun.load,dt,7);
  if(ld){if(ph<.38)pose54(ld,MG54.ld.fetch,dt,8);else if(ph<.75)pose54(ld,MG54.ld.feed,dt,12);else pose54(ld,MG54.ld.tap,dt,9)}
  if(S.t>=2.8){S.st=tg?'fire':'watch';S.t=0;m.belt=60;S.burst=0;S.cd=.3;if(ld)mgLine54(m,ld.name,'¡Cinta puesta!',6)}
 }
 /* retroceso del arma y enfriamiento */
 if(S.kick>0){S.kick=Math.max(0,S.kick-dt*7);if(m.bar)m.bar.position.z=-S.kick*.055}
 else if(m.bar&&m.bar.position.z!==0)m.bar.position.z=0;
 S.heat=Math.max(0,S.heat-dt*.9);
}
/* fuera de la fase de desembarco: pieza vigilando, servidor descansando */
function mgIdle54(m,dt){if(!m||!m.gun||!m.ld)return;const S=m.mg54=m.mg54||{st:'watch',t:0,heat:0,line:0,kick:0,lt:0};
 if(m.gun.down29||!m.gun.g.visible)return;S.lt=Math.max(0,(S.lt||0)-dt);
 pose54(m.gun,MG54.gun.watch,dt,6);
 pose54(m.ld,MG54.ld.watch,dt,6);
 if(m.bar){m.bar.rotation.y=TT28(m.bar.rotation.y,Math.sin(time*.35)*.22,dt*.5);m.bar.rotation.x=-.03}
}

/* ---------------------------------------------------------------- */
/* 3 · MARINOS DE ZHENG-HUA EN SUS EMBARCACIONES                     */
/* ---------------------------------------------------------------- */
function mkZh54(role){
 const off=role==='officer',gunner=role==='gunner',deck=role==='deck';
 const coat=off?0x3a4438:gunner?0x4e5446:deck?0x59604f:0xd6d4c4;
 const g=mkSoldier({coat:coat,pants:off?0x23282a:0x2a3230,hat:gunner?'helm':'cap',hatC:gunner?0x3a4238:0x1e2226,
  tab:0x8a1212,officer:off,pack:false,puttee:0x1c1c1c,face:(R()*5|0)});
 const n={g,u:g.userData,role54:role,t54:0,ph:R()*6.283};
 const q=PB();pBox(q,.3,.13,.02,0x8a1212,0,.52,.203);pBox(q,.09,.09,.024,0xc8a040,0,.52,.205);
 pBox(q,.5,.05,.03,0x2a2418,0,.04,.203);pBox(q,.05,.05,.03,0xc8a040,0,.04,.203);
 if(deck)pBox(q,.32,.2,.03,0x6a6250,0,.36,.2);
 pbMesh(q,n.u.ch,VCM);
 return n;
}
function zhCrewInit54(s){if(!s||s.crewZh||s.side!=='e')return;
 const sc=s.sc||1,L=[];
 const add=(role,x,y,z,ry,par)=>{const n=mkZh54(role);n.g.position.set(x,y,z);n.g.rotation.y=ry||0;
  n.g.scale.setScalar(1/sc);(par||s.g).add(n.g);L.push(n);return n};
 if(s.k==='pat'){add('helm',-1.02,1.02,-.2,-.55);add('lookout',.9,2.95,1.55,-.35);
  add('gunner',.42,1.03,4.55,0);add('gunner',-.42,1.02,-5.9,Math.PI)}
 else if(s.k==='des'){add('officer',-2.15,6.96,13.05,-1.0);add('helm',2.2,6.96,13.55,1.0);
  add('gunner',1.05,4.0,-6.25,.45);add('deck',-1.55,2.61,-9.1,Math.PI)}
 else if(s.k==='bb'){const br=s.u.bridge;
  if(br){add('officer',-5.9,9.72,1.0,0,br);add('officer',5.9,9.72,1.15,0,br)}
  add('gunner',5.55,10.5,8.4,-.6);add('deck',1.2,5.02,-33.6,Math.PI)}
 else if(s.k==='lc'){add('helm',1.0,.42,-4.45,Math.PI);add('gunner',-1.0,.42,-4.4,Math.PI)}
 if(L.length)s.crewZh={L};
 F54.zh+=L.length;
}
function poseZh54(n,dt){const t=(n.t54+=dt)+n.ph,r=n.role54;let P_;
 if(r==='helm'){const w=Math.sin(t*.55)*.12;P_=Object.assign({},ZH54.helm,{ARY:.16+w,ALY:-.16+w,HY:Math.sin(t*.3)*.25})}
 else if(r==='lookout'){P_=Object.assign({},ZH54.lookout,{HY:Math.sin(t*.33)*.5,HX:-.12+Math.sin(t*.21)*.05})}
 else if(r==='officer'){P_=Object.assign({},ZH54.officer,{HY:Math.sin(t*.27)*.4})}
 else if(r==='gunner'){const rec=Math.max(0,Math.sin(t*1.3))*Math.max(0,Math.sin(t*.23));
  P_=Object.assign({},ZH54.gunner,{BX:.12+rec*.12,ER:-.42+rec*.3,EL:-.52+rec*.3,ARY:.16+Math.sin(t*.6)*.1})}
 else if(r==='deck'){P_=Object.assign({},ZH54.deck,{BX:.2+Math.sin(t*.8)*.08,AR:-.88+Math.sin(t*1.1)*.14,AL:-.66-Math.sin(t*1.1)*.12,HY:Math.sin(t*.4)*.2})}
 else P_=Object.assign({},ZH54.stand,{BX:.02+Math.sin(t*.9)*.015,HY:Math.sin(t*.3)*.15});
 pose54(n,P_,dt,6);
}
function zhCrewUpd54(s,dt){const C=s.crewZh;if(!C)return;
 if(s.gone){for(const n of C.L)n.g.visible=false;return}
 if(cam.position.distanceTo(s.g.position)>300)return;
 for(const n of C.L)if(n.g.visible)poseZh54(n,dt);
}

/* ---------------------------------------------------------------- */
/* ENGANCHE                                                          */
/* ---------------------------------------------------------------- */
{const _s=ship28;ship28=function(k,side,x,z,hd,o){const s=_s(k,side,x,z,hd,o);try{zhCrewInit54(s)}catch(e){}return s}}
{const _sh=shipUpd28;shipUpd28=function(s,dt){_sh(s,dt);try{if(s.crewZh)zhCrewUpd54(s,dt)}catch(e){}}}
{const _b=build28;build28=function(){const was=L28.built;_b();if(was||F54.built)return;F54.built=true;
 try{mgProps54();mgCrewPrep54()}catch(err){if(window.console)console.warn('[v54 fiordo]',err)}}
 const _u=updT28;updT28=function(dt){_u(dt);
  if(level!==15||!F54.built||L9.cine)return;
  try{if(L28.ph!==3)for(const m of F54.mg)mgIdle54(m,dt||0)}catch(err){}}
 const _r=resetBase29;resetBase29=function(){_r();
  for(const m of L29.mg||[])if(m.mg54){m.mg54.st='watch';m.mg54.t=0;m.mg54.belt=60;m.mg54.burst=0;m.mg54.kick=0;if(m.bar)m.bar.position.z=0}}
}
/* la MG usa la dotación nueva en la fase de desembarco */
mgUpd29=function(m,dt){try{mgCrewUpd54(m,dt)}catch(e){}}
/* ---------------------------------------------------------------- */
/* RECURSOS: poses y aplicadores reutilizables en otros niveles      */
/* ---------------------------------------------------------------- */
window.ANIM54={
 version:'v54',
 poses:{mg:MG54,zh:ZH54,flak:(typeof FLAK53!=='undefined'?FLAK53:null)},
 apply:pose54,
 mgCrew:{prep:mgCrewPrep54,update:mgCrewUpd54,idle:mgIdle54},
 zhCrew:{soldier:mkZh54,init:zhCrewInit54,update:zhCrewUpd54,pose:poseZh54},
 props:{mgNest:mgNest54,brass:brassDrop54}
};
window.REC54=window.ANIM54;
