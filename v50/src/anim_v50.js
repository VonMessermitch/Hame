/* ===========================================================================
   anim_v50 · v51 · ANIMACIÓN Y BAYONETA  (LOCO50 + BAY50)
   - Se monta SOBRE el rig real (mkSoldier / human(): l1 l2 k1 k2 b ch hd aR aL eR eL mR mL).
   - LOCO50: locomoción con pies anclados al suelo (sin deslizamiento), estados idle / walk / run /
     march / underfire / aim / fire / reload / charge con mezcla suave, variación por soldado,
     fusil empuñado con pseudo-IK (mano izquierda bajo el guardamano, culata al hombro).
   - BAY50: bayoneta por facción, vaina en el correaje (cadera izquierda), enfundada por defecto,
     desenfundar / acoplar / desacoplar / enfundar / estocada con recuperación.
   Rendimiento: geometrías cacheadas, sin asignaciones por cuadro, LOD por distancia y
   actualización escalonada. Todo con guardas: si algo falta, el juego sigue como antes.
   =========================================================================== */
(function(){
'use strict';
if(typeof T==='undefined'||typeof mkSoldier!=='function'||typeof PB!=='function'||typeof animE!=='function'||typeof pbGeo!=='function')return;
if(window.LOCO50&&window.LOCO50.v)return;

/* ------------------------------------------------------------------ utilidades */
const PI=Math.PI,asin=Math.asin,sin=Math.sin,cos=Math.cos,sqrt=Math.sqrt,atan2=Math.atan2,abs=Math.abs,hyp=Math.hypot,exp=Math.exp,acos=Math.acos,min=Math.min,max=Math.max;
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sst=t=>{t=t<0?0:t>1?1:t;return t*t*(3-2*t)};
const damp=(c,t,r,dt)=>c+(t-c)*(1-exp(-r*dt));
const acl=x=>acos(x<-1?-1:x>1?1:x);
const rnd=Math.random;
const CFG={nearD:48,midD:100,farD:175,onG:true};   /* LOD por distancia (unidades del mundo) */
const ST={ms:0,calls:0,errs:0,err:'',frame:0,tm:-1,drv:0};

/* ------------------------------------------------------------------ armas: perfiles */
const GS=.72;                         /* escala del fusil empuñado (el modelo original es más largo que los brazos) */
const WP={ /* puntos en coordenadas locales del arma: culata, empuñadura, guardamano, boca */
 gun:{butt:[0,.82,-.08],wrist:[0,.40,-.005],guard:[0,-.46,-.07],muzzleY:-1.21,mz:-.045},
 carb:{butt:[0,.80,-.08],wrist:[0,.40,-.005],guard:[0,-.30,-.07],muzzleY:-.99,mz:-.045},
 r9:{butt:[0,.85,-.07],wrist:[0,.36,-.01],guard:[0,-.42,-.07],muzzleY:-1.28,mz:-.04},
 mk8:{butt:[0,.86,-.09],wrist:[0,.40,-.03],guard:[0,-.45,-.05],muzzleY:-1.27,mz:-.045}};
const WGC50={};                      /* geometrías propias (fusil sin bayoneta fija) */
function gunNoBayGeo(k){ /* igual que mkGun('rifle'/'carb') pero SIN la hoja de bayoneta fija */
 if(WGC50[k])return WGC50[k];const q=PB(),wd=0x6a4226,st=0x2a2d30,dk=0x151515,L=k==='rifle'?1:.82;
 pCyl(q,.024,.024,1.1*L,st,0,-.66*L,0,0,0,0,6);pBox(q,.08,.62*L,.075,wd,0,-.38*L,-.02);pBox(q,.085,.13,.11,st,0,.1,0);pBox(q,.03,.12,.03,st,.06,.18,.02);pBox(q,.075,.42,.11,wd,0,.42,-.05);pBox(q,.08,.18,.15,wd,0,.66,-.07);pBox(q,.085,.06,.16,dk,0,.77,-.08);pBox(q,.1,.025,.11,0x9a9a90,0,-.6*L,0);pBox(q,.075,.24,.15,st,0,-.06,-.15);pBox(q,.08,.03,.16,dk,0,-.19,-.15);
 return WGC50[k]=pbGeo(q)}
function gunKind(o){ /* tipo de fusil de cerrojo reconocible, o '' */
 if(!o)return'';const ud=o.userData;if(ud&&ud.g50)return ud.g50;
 if(ud&&ud.bay&&ud.bolt)return'mk8';
 if(o.isMesh){const g=o.geometry;if(g===WGC.rifle||g===WGC50.rifle)return'gun';if(g===WGC.carb||g===WGC50.carb)return'carb';if(typeof WG20!=='undefined'&&(g===WG20.r9||g===WG20.r9s))return'r9'}
 return''}

/* ------------------------------------------------------------------ geometrías de bayoneta por facción */
const FACS=['austro','hiero','eisen','praga','zheng','volsk','veyrn'];
const FAC_NAME={austro:'Austria-Hungría (M95)',hiero:'Hierofantes del Sol',eisen:'Eisenmark (S98/05)',praga:'Principado de Praga',zheng:'Zheng-Hua (Tipo 30)',volsk:'Volskaya (espiga cruciforme)',veyrn:'Veyrn (yatagán)'};
const ST_=0xc9ced2,STD=0x3a3d40,BRS=0xb8943a,LEA=0x3a2414,WOD=0x4a2e18,BLK=0x1a1a1c;
function bw(q,w,h,d,c,x,y,z,rx,ry,rz){pBox(q,w,h,d,c,x,y,z,rx||0,ry||0,rz||0,0)}
function bc(q,r1,r2,h,c,x,y,z,rx,ry,rz,s){pCyl(q,r1,r2,h,c,x,y,z,rx||0,ry||0,rz||0,s||8)}
/* hoja curva: n tramos, la curva va hacia +z (o −z con k<0) */
function arc(q,len,w,th,k,c,n,y0,z0,tip){let a=0,y=y0||0,z=z0||0;const l=len/n;for(let i=0;i<n;i++){a+=k/n;const cy=-cos(a)*l*.5,cz=sin(a)*l*.5;bw(q,th,l*1.04,w*(1-.55*(i/n)*(tip?1:.35)),c,0,y+cy,z+cz,-a,0,0);y+=-cos(a)*l;z+=sin(a)*l}return y}
/* Cada modelo: origen en la cruz (guardia); +y = empuñadura/pomo, −y = hoja. Devuelve {blade, len, ring} */
const BAYB={
 austro(q){ /* M95 Mannlicher: cuchillo corto, acanaladura, empuñadura de nogal, anilla al cañón */
  bw(q,.011,.30,.044,ST_,0,-.15,0);bw(q,.0125,.26,.012,0x9aa0a6,.004,-.14,.012);bw(q,.012,.05,.03,ST_,0,-.325,.006,0,0,0);
  bw(q,.05,.02,.07,STD,0,.006,0);bw(q,.016,.015,.12,STD,0,.004,.07);bc(q,.034,.034,.012,STD,0,.02,0,0,0,0,10);
  bw(q,.034,.13,.05,WOD,0,.085,0);bc(q,.026,.026,.02,STD,0,.16,0,0,0,0,8);bw(q,.01,.1,.01,0x2a1a0c,.0,.085,.027);
  return .30},
 eisen(q){ /* S 98/05 Eisenmark: hoja ancha con contrafilo, cachas de baquelita, ranura de enganche */
  bw(q,.013,.35,.05,ST_,0,-.175,0);bw(q,.014,.3,.012,0x8e949a,.004,-.17,.014);bw(q,.012,.07,.034,ST_,0,-.385,.008);bw(q,.013,.1,.02,0x2c2f31,0,-.34,-.026);
  bw(q,.05,.022,.075,STD,0,.008,0);bc(q,.036,.036,.012,STD,0,.026,0,0,0,0,10);bw(q,.016,.015,.13,STD,0,.006,-.075);
  bw(q,.036,.14,.052,BLK,0,.096,0);for(let i=0;i<4;i++)bw(q,.039,.012,.054,0x2a2a2c,0,.05+i*.03,0);bc(q,.028,.028,.025,STD,0,.18,0,0,0,0,8);bw(q,.012,.012,.02,STD,0,.205,0);
  return .38},
 praga(q){ /* Praga: hoja en hoja de laurel, guardia con muescas y pomo de acero con estrella */
  bw(q,.012,.1,.05,ST_,0,-.05,0);bw(q,.012,.1,.058,ST_,0,-.15,0,0,0,0);bw(q,.012,.1,.044,ST_,0,-.24,0);bw(q,.012,.07,.02,ST_,0,-.31,0);bw(q,.0135,.28,.012,0x8e949a,.004,-.15,.01);
  bw(q,.056,.02,.08,STD,0,.006,0);bw(q,.012,.04,.09,STD,0,-.012,0);bc(q,.034,.034,.012,STD,0,.02,0,0,0,0,10);
  bw(q,.032,.12,.05,0x45484a,0,.08,0);for(let i=0;i<5;i++)bw(q,.035,.006,.052,0x1c1d1e,0,.04+i*.022,0);bc(q,.03,.03,.03,STD,0,.16,0,0,0,0,6);bw(q,.01,.02,.04,0xb02a2a,0,.185,0);
  return .32},
 zheng(q){ /* Tipo 30: larga, de un filo, guardia con gancho (quillón), cachas de madera con cordón rojo */
  bw(q,.012,.5,.036,ST_,0,-.25,0);bw(q,.0125,.44,.01,0x8e949a,.004,-.24,.012);bw(q,.011,.08,.02,ST_,0,-.54,.012,0,0,0);
  bw(q,.045,.02,.07,BRS,0,.008,0);bw(q,.014,.016,.14,BRS,0,.006,.06);bw(q,.014,.06,.016,BRS,0,.036,.12);bc(q,.03,.03,.012,BRS,0,.024,0,0,0,0,8);
  bw(q,.032,.15,.044,WOD,0,.1,0);bw(q,.033,.016,.046,0xa02a2a,0,.07,0);bw(q,.033,.016,.046,0xa02a2a,0,.12,0);bc(q,.024,.03,.026,BRS,0,.19,0,0,0,0,8);bw(q,.008,.07,.008,0xa02a2a,.03,.12,.03);
  return .54},
 volsk(q){ /* Volskaya: espiga cruciforme (cuatro aristas), cubo con muesca y ranura en L */
  bc(q,.026,.026,.12,STD,0,.06,0,0,0,0,8);bc(q,.032,.032,.02,STD,0,.1,0,0,0,0,8);bc(q,.019,.019,.014,STD,0,.02,0,0,0,0,8);bw(q,.012,.03,.02,0x1c1c1e,.03,.07,0);
  bw(q,.014,.5,.012,ST_,0,-.25,0);bw(q,.012,.5,.014,ST_,0,-.25,0);bw(q,.01,.44,.01,0x8e949a,0,-.24,0,0,0,.78);bw(q,.012,.07,.012,ST_,0,-.53,0);
  bw(q,.04,.012,.012,STD,0,.12,0);
  return .56},
 veyrn(q){ /* Veyrn: yatagán — hoja curva hacia delante, guardia de nudillos y pomo con orejas */
  const e=arc(q,.5,.05,.012,.55,ST_,5,0,0,true);void e;bw(q,.016,.02,.02,ST_,0,-.1,.015);
  bw(q,.05,.02,.07,BLK,0,.008,0);bw(q,.012,.012,.1,BLK,0,.006,.06);bc(q,.034,.034,.012,STD,0,.02,0,0,0,0,10);
  bw(q,.034,.13,.05,0x24262a,0,.09,0);for(let i=0;i<3;i++)bw(q,.037,.008,.052,0x3a3d40,0,.05+i*.04,0);
  bw(q,.03,.03,.06,STD,0,.17,0);bw(q,.014,.05,.04,STD,.028,.185,0,0,0,.4);bw(q,.014,.05,.04,STD,-.028,.185,0,0,0,-.4);
  return .50},
 hiero(q){ /* Hierofantes del Sol: hoz-cuchilla curva (jopesh), empuñadura de oro con disco solar */
  const e=arc(q,.46,.046,.012,-.9,0xd8c88a,5,0,0,false);void e;bw(q,.012,.02,.03,BRS,0,-.05,-.02);
  bw(q,.05,.02,.07,BRS,0,.008,0);bw(q,.012,.012,.1,BRS,0,.006,.06);bc(q,.034,.034,.012,BRS,0,.02,0,0,0,0,10);
  bw(q,.034,.12,.05,0x6a1c14,0,.085,0);bw(q,.036,.014,.052,BRS,0,.06,0);bw(q,.036,.014,.052,BRS,0,.11,0);bc(q,.04,.04,.012,BRS,0,.16,0,1.5708,0,0,12);bc(q,.016,.016,.016,0xe03020,0,.16,0,1.5708,0,0,8);
  return .46}};
const SHE={ /* vaina: tubo/escabarda + portabayoneta de cuero; punto de agarre en y>0 */
 austro:{c:STD,l:.34,w:.05,d:.07,tip:BRS,leather:LEA},eisen:{c:BLK,l:.4,w:.052,d:.07,tip:STD,leather:0x24160c},praga:{c:0x45484a,l:.36,w:.052,d:.07,tip:0xb02a2a,leather:0x3a2a1c},
 zheng:{c:0x2a2018,l:.58,w:.044,d:.06,tip:BRS,leather:0x5a2a1a},volsk:{c:0x3a2e22,l:.6,w:.048,d:.048,tip:STD,leather:0x2e2214},veyrn:{c:0x1a1a1c,l:.54,w:.054,d:.07,tip:STD,leather:0x1c1a18},hiero:{c:0x6a1c14,l:.5,w:.056,d:.07,tip:BRS,leather:0x7a5a30}};
const BGC={};   /* cachés: hoja y vaina */
function bayGeo(f){const c=BGC['b'+f];if(c)return c;const q=PB();const len=BAYB[f](q);const g=pbGeo(q);g.userData={len};BGC['b'+f]=g;return g}
function sheGeo(f){const c=BGC['s'+f];if(c)return c;const S=SHE[f],q=PB();
 /* QA v50: las hojas curvas (veyrn, hiero) asomaban de la vaina recta → vaina curva con la misma directriz que la hoja y más ancha */
 if(f==='veyrn'||f==='hiero'){const bl=f==='veyrn'?.5:.46,kk=f==='veyrn'?.55:-.9;arc(q,bl+.035,S.d+.03,S.w-.004,kk*(bl+.035)/bl,S.c,6,.03,-.002*Math.sign(kk),false);arc(q,.05,S.d+.036,S.w+.008,kk*.05/bl,S.tip,1,.03,-.002*Math.sign(kk),false);bw(q,S.w+.012,.025,S.d+.012,S.tip,0,.02,0)}
 else{bw(q,S.w,S.l,S.d,S.c,0,-S.l/2+.02,0);bw(q,S.w+.01,.04,S.d+.01,S.tip,0,-S.l+.03,0);bw(q,S.w+.012,.025,S.d+.012,S.tip,0,.02,0)}
 bw(q,.07,.1,.02,S.leather,-.002,.07,-.006);bw(q,.02,.2,.012,S.leather,-.03,.22,-.03,0,0,.18);bw(q,.05,.04,.03,STD,0,.05,.02);
 if(f==='volsk')bc(q,.028,.028,S.l,S.c,0,-S.l/2+.02,0,0,0,0,8);
 const g=pbGeo(q);BGC['s'+f]=g;return g}
let BLADE_MAT=null;function bladeMat(){return BLADE_MAT||(BLADE_MAT=new T.MeshPhongMaterial({vertexColors:true,shininess:70,specular:0x555555,map:null}))}
function vcount(g){return g&&g.attributes&&g.attributes.position?g.attributes.position.count:0}
/* clip de cartuchos (recarga) */
let CLIPG=null;function clipGeo(){if(CLIPG)return CLIPG;const q=PB();bw(q,.034,.2,.012,0xb8943a,0,0,0);for(let i=0;i<5;i++)bc(q,.011,.009,.04,0xd0a860,(i-2)*.0,.08-i*.038,.012,0,0,0,6);return CLIPG=pbGeo(q)}

/* ------------------------------------------------------------------ facción y fusilero */
function lvlNow(){return typeof level==='number'?level:0}
function faction(e){
 if(!e)return'austro';if(e.fac50&&BAYB[e.fac50])return e.fac50;
 const k=e.v32k;if(k){if(k.charAt(0)==='V')return'volsk';if(k.charAt(0)==='E')return'veyrn'}
 if(e.zk||(e.k8n&&/Zheng/.test(e.k8n)))return'zheng';
 const L=lvlNow(),foe=e.hp!==undefined&&e.max!==undefined&&typeof enemies!=='undefined'&&enemies.indexOf(e)>=0;
 if(L>=17)return foe?'veyrn':'volsk';
 if(e.k8||e.t13||(foe&&L>=10))return'praga';
 if(L>=10)return foe?'praga':'eisen';
 return foe?'hiero':'austro'}
function rigOf(e){const u=e&&(e.g&&e.g.userData||e.u);return u&&u.l1&&u.l2&&u.k1&&u.k2&&u.b&&u.ch&&u.hd&&u.aR&&u.aL&&u.eR&&u.eL&&u.mR&&u.mL?u:null}
const NOTR=/officer|medic|mortar|observer|mg|sapper|eng|crew|naval|cav|gren|assault|scout/;
function isRifleman(e){
 if(!e)return false;if(e.rif50===false)return false;if(e.rif50===true)return true;
 const u=rigOf(e);if(!u)return false;const s=u.l50;
 if(e.k8&&e.k8!=='mosin')return false;if(e.role==='off'||e.zk==='support'||e.zk==='vanguard')return false;
 if(e.v32k&&NOTR.test(e.v32k))return false;
 if(e.wpn&&e.wpn!=='r'&&e.wpn!=='rifle')return false;
 if(e.type&&e.type!=='sol')return false;
 const gp=s&&s.gun?s.gun:findGun(u);return !!gp}
function findGun(u){for(const h of[u.mR,u.mL]){for(let i=0;i<h.children.length;i++){const c=h.children[i];if(c.visible!==false&&gunKind(c))return c}}return null}

/* ------------------------------------------------------------------ estado por soldado */
function hashId(x){x=(x*2654435761)>>>0;x^=x>>>15;x=Math.imul(x,2246822519)>>>0;x^=x>>>13;return(x>>>0)/4294967296}
function mkS(e,u){
 const g=e.g||u.g||null,id=g?g.id:(rnd()*1e6|0),r=k=>hashId(id*31+k);
 const s={e,u,g,id,ok:true,own:false,tk:1,cap:null,gap:0,
  px:g?g.position.x:0,pz:g?g.position.z:0,init:false,vx:0,vz:0,v:0,vf:0,t:r(1)*40,
  /* variación por soldado */
  vr:{stride:.9+r(2)*.2,cad:.92+r(3)*.16,lean:(r(4)-.5)*.07,slouch:r(5)*.05,react:.12+r(6)*.38,idle:r(7)*4|0,swayA:.6+r(8)*.8,sp:.94+r(9)*.12,hand:r(10)},
  /* pies */
  f:[{x:0,z:0,sw:0,u:0,x0:0,z0:0,tx:0,tz:0,lf:0},{x:0,z:0,sw:0,u:0,x0:0,z0:0,tx:0,tz:0,lf:0}],feetInit:false,h:.8,tL:[0,0,0,0,0,0],
  /* intención */
  exp:null,expT:0,fireT:0,rc:0,mode:'idle',pend:'idle',pendT:0,cr:0,
  rl:null,rlT:0,rlDur:2.7,th:null,
  /* agarre del fusil */
  gun:null,gk:'',car:'R',H:new Float64Array(16),hp:null,hpInit:false,
  bay:null,sg:null,bm:null,fac:'',prepared:false,clip:null,
  idl:{t:3+r(11)*6,k:0,d:0,u:0},yawP:0,turn:0,clock:0,acc:0,lod:0,lastFr:-9};
 s.H.set([-.3,.3,.12,.3,.5,.81,0,.4,-.45,-.2,0,0,0,0,0,0]);
 return s}
function getS(e,create){const u=rigOf(e);if(!u)return null;let s=u.l50;if(!s&&create!==false){s=u.l50=mkS(e,u)}if(s&&s.e!==e)s.e=e;return s}

/* ------------------------------------------------------------------ parámetros de postura por modo */
/* [Bx,By,Bz, dx,dy,dz, roll, gR,gL, tw, lean, crouch, cheek] — espacio del torso (ch): +x = izquierda del soldado, +z = adelante */
const MP={
 idle:   [-.20,.30,.12,  .62,.55,.62,  .0,  .40,-.32,  -.20, .00, 0,   0],
 walk:   [-.20,.36,.14,  .70,.25,.70,  .0,  .40,-.32,  -.22, .03, 0,   0],
 march:  [-.26,.50,.14,  .75,.35,.72,  .0,  .40,-.36,  -.45, .08, .14, 0],
 run:    [-.22,.31,.11,  .60,.50,.70,  .0,  .40,-.30,  -.10, .20, 0,   0],
 underfire:[-.30,.50,.12,.80,.20,.70,  .0,  .40,-.36,  -.55, .20, .52, 0],
 aim:    [-.36,.62,.09,  .88,.10,.70,  .0,  .40,-.40,  -.95, .03, 0,   1],
 charge: [-.24,.32,.10,  .55,.28,.90,  .0,  .40,-.34,  -.30, .26, 0,   0],
 fixp:   [-.30,-.80,.32, .20,.95,.24,  .0, -.62,-.5,   -.18, .10, 0,   0],
 reload: [-.26,.36,.16,  .60,.38,.70,  .0,  .40, .04,  -.35, .06, 0,   0]};
const MODES={idle:1,walk:1,march:1,run:1,underfire:1,aim:1,fire:1,reload:1,charge:1,crouch:1};
const SPD={walk:1.5,march:2.3,run:6.2};

/* ------------------------------------------------------------------ IK de brazo y pierna (sin asignaciones) */
let oPsi=0,oTa=0,oTe=0,oHx=0,oHy=0,oHz=0,oReach=0,oTh=0,oK=0;
function armIK(sx,sy,sz,tx,ty,tz,L1,L2,psi0){
 const dx=tx-sx,dy=ty-sy,dz=tz-sz,rho=hyp(dx,dz);let psi=rho>.07?atan2(dx,dz):psi0;
 let r=hyp(rho,dy);const rmax=L1+L2-.004;oReach=r-rmax;if(r>rmax)r=rmax;if(r<.14)r=.14;
 const al=atan2(rho,-dy),d1=acl((L1*L1+r*r-L2*L2)/(2*L1*r)),d2=acl((L2*L2+r*r-L1*L1)/(2*L2*r)),fa=al-d1,ff=al+d2;
 oPsi=psi;oTa=-fa;oTe=-(ff-fa);const rh=L1*sin(fa)+L2*sin(ff);oHy=sy-(L1*cos(fa)+L2*cos(ff));oHx=sx+sin(psi)*rh;oHz=sz+cos(psi)*rh}
function legIK(lx,lz,dy,a,b){ /* pie respecto a la cadera: lx lateral, lz adelante, dy hacia abajo (>0). Sale oTh (muslo, + hacia atrás), oK (rodilla), oRz (abducción) */
 let d=sqrt(lx*lx+lz*lz+dy*dy);const dm=a+b-.003;const tt=atan2(-lz,dy);oRz=asin(clamp(lx/(d||1),-.7,.7));if(d>dm)d=dm;if(d<.25)d=.25;
 const dl=acl((a*a+d*d-b*b)/(2*a*d)),ga=acl((a*a+b*b-d*d)/(2*a*b));oTh=tt-dl;oK=PI-ga}
let oRz=0;
/* ------------------------------------------------------------------ marco del arma (espacio del torso) */
const GX=new Float64Array(9);   /* columnas X,Y,Z del arma en espacio ch */
let gOx=0,gOy=0,gOz=0;
function gunFrame(B,d,roll){ /* eje largo: Y local = −f (hacia la culata); Z local = arriba (miras) */
 let fx=d[0],fy=d[1],fz=d[2];const fl=hyp(fx,fy,fz)||1;fx/=fl;fy/=fl;fz/=fl;
 let ux=0,uy=1,uz=0;const dp=fy;ux-=fx*dp;uy-=fy*dp;uz-=fz*dp;let ul=hyp(ux,uy,uz);if(ul<.05){ux=0;uy=0;uz=1;ul=1}ux/=ul;uy/=ul;uz/=ul;
 if(roll){const c=cos(roll),sn=sin(roll),cx=fy*uz-fz*uy,cy=fz*ux-fx*uz,cz=fx*uy-fy*ux;const nx=ux*c+cx*sn,ny=uy*c+cy*sn,nz=uz*c+cz*sn;ux=nx;uy=ny;uz=nz}
 const yx=-fx,yy=-fy,yz=-fz;/* X = Y × Z */
 GX[0]=yy*uz-yz*uy;GX[1]=yz*ux-yx*uz;GX[2]=yx*uy-yy*ux;GX[3]=yx;GX[4]=yy;GX[5]=yz;GX[6]=ux;GX[7]=uy;GX[8]=uz;
 const wp=s_wp,bt=wp.butt;/* O = B − gs·(X·bx + Y·by + Z·bz) */
 gOx=B[0]-GS*(GX[0]*bt[0]+GX[3]*bt[1]+GX[6]*bt[2]);gOy=B[1]-GS*(GX[1]*bt[0]+GX[4]*bt[1]+GX[7]*bt[2]);gOz=B[2]-GS*(GX[2]*bt[0]+GX[5]*bt[1]+GX[8]*bt[2])}
let s_wp=WP.gun;
let pX=0,pY=0,pZ=0;
function gunPt(x,y,z){ /* punto local del arma → espacio ch (con el marco actual y origen gO) */
 pX=gOx+GS*(GX[0]*x+GX[3]*y+GX[6]*z);pY=gOy+GS*(GX[1]*x+GX[4]*y+GX[7]*z);pZ=gOz+GS*(GX[2]*x+GX[5]*y+GX[8]*z)}
const QT=new T.Quaternion();
function mat2q(m,out){ /* m: 9 valores por filas */
 const t=m[0]+m[4]+m[8];let x,y,z,w;
 if(t>0){const S=sqrt(t+1)*2;w=.25*S;x=(m[7]-m[5])/S;y=(m[2]-m[6])/S;z=(m[3]-m[1])/S}
 else if(m[0]>m[4]&&m[0]>m[8]){const S=sqrt(1+m[0]-m[4]-m[8])*2;w=(m[7]-m[5])/S;x=.25*S;y=(m[1]+m[3])/S;z=(m[2]+m[6])/S}
 else if(m[4]>m[8]){const S=sqrt(1+m[4]-m[0]-m[8])*2;w=(m[2]-m[6])/S;x=(m[1]+m[3])/S;y=.25*S;z=(m[5]+m[7])/S}
 else{const S=sqrt(1+m[8]-m[0]-m[4])*2;w=(m[3]-m[1])/S;x=(m[2]+m[6])/S;y=(m[5]+m[7])/S;z=.25*S}
 out.set(x,y,z,w)}
const MM=new Float64Array(9);

/* ------------------------------------------------------------------ preparar fusil / vaina / hoja */
function prep(s){
 if(s.prepared)return s.prepared;const u=s.u,e=s.e;
 const gun=findGun(u);if(!gun){s.gun=null;return false}
 s.gun=gun;s.gk=gunKind(gun);gun.userData.g50=s.gk;
 s.rif=isRifleman(e);
 if(s.rif&&!s.sg){ /* quitar bayoneta fija del fusil NPC: solo FUSILERO ESTÁNDAR usa el sistema */
  if(s.gk==='mk8'&&gun.userData.bay)gun.userData.bay.visible=false;
  else if(gun.isMesh&&(s.gk==='gun'||s.gk==='carb')&&gun.geometry===WGC[s.gk==='gun'?'rifle':'carb'])gun.geometry=gunNoBayGeo(s.gk==='gun'?'rifle':'carb');
  s.fac=faction(e);
  const bg=bayGeo(s.fac),sgG=sheGeo(s.fac);
  const sg=new T.Group();sg.position.set(.305,.14,.045);sg.rotation.set(-.07,0,.07);u.b.add(sg);
  const sm=new T.Mesh(sgG,VCM);sm.userData.sheath50=1;sg.add(sm);
  const bm=new T.Mesh(bg,bladeMat());bm.userData.bay50=1;bm.matrixAutoUpdate=true;sg.add(bm);bm.position.set(0,.025,0);
  s.sg=sg;s.bm=bm;s.bay={st:'sheathed',t:0,cb:null,dur:0,sl:0};
  s.bLen=bg.userData.len}
 gun.scale.setScalar(GS);gun.matrixAutoUpdate=true;
 s.prepared=true;return true}

/* ------------------------------------------------------------------ BAY50: estados y animaciones */
const BD={drawing:.6,fixing:1.0,unfixing:.5,returning:.65};
/* v53: si el NPC no se anima (lejos, oculto o LOD 3) la bayoneta y la estocada avanzan igual por reloj real:
   antes quedaban trabadas en 'drawing'/'fixing' o con s.th vivo y el NPC no volvía a atacar nunca */
function catchUp(s){if(!s)return;const now=performance.now();if(!s.lastSt){s.lastSt=now;return}let dt=(now-s.lastSt)/1000;if(dt<.3)return;s.lastSt=now;dt=min(dt,6);
 if(s.th){s.th.t+=dt;if(s.th.t>=TH.dur)s.th=null}
 const b=s.bay;if(!b)return;let k=0;while(dt>0&&k++<6&&b.st!=='sheathed'&&b.st!=='fixed'){const r=max(.001,(b.dur||0)-b.t+.001),d=min(dt,r);bayStep(s,d);dt-=d}bW=0;bTy=0}
function bayTo(s,st,cb){const b=s.bay;b.st=st;b.t=0;b.dur=BD[st]||0;b.ph=0;if(cb!==undefined)b.cb=cb}
function bmParent(s,p,x,y,z){const bm=s.bm;if(bm.parent!==p){if(bm.parent)bm.parent.remove(bm);p.add(bm)}bm.position.set(x,y,z);bm.rotation.set(0,0,0);bm.scale.setScalar(p===s.gun?1/GS:1)}
let bW=0,bTy=0,bK=0;   /* peso de la mano izquierda, tipo de objetivo (1 vaina, 2 transporte, 3 boca) y parámetro */
function near(s){const g=s.g,c=typeof cam!=='undefined'?cam.position:null;if(!c||!g)return false;const dx=g.position.x-c.x,dz=g.position.z-c.z;return dx*dx+dz*dz<1600}
function bayDone(s,st){const b=s.bay;b.st=st;b.t=0;b.ph=0;bW=0;bTy=0;
 /* QA v50: BAY50.fix pedido durante unfixing/returning → al enfundar se consume b.after y se vuelve a desenfundar (el cb se mantiene hasta quedar acoplada) */
 if(b.after==='fix'){b.after=null;if(st==='sheathed'){bayTo(s,'drawing');return}}
 const cb=b.cb;b.cb=null;if(cb)try{cb(s.e)}catch(er){}}
function bayStep(s,dt){
 const b=s.bay;if(!b||b.st==='sheathed'||b.st==='fixed'){bW=0;bTy=0;return false}
 b.t+=dt;const f=min(1,b.t/b.dur),mzY=WP[s.gk].muzzleY+.06,mzZ=WP[s.gk].mz;
 if(b.st==='drawing'){
  if(f<.5){bW=sst(f/.45);bTy=1;bK=0}
  else{bW=1;bTy=1;bK=sst((f-.5)/.5);s.bm.position.y=.025+.2*bK}
  if(f>=1){bmParent(s,s.u.mL,0,-.08,0);bayTo(s,'fixing');b.ph=1;bK=0;bTy=2}}
 else if(b.st==='fixing'){
  bW=1;
  if(f<.5){bTy=2;bK=sst(f/.5)}
  else{
   if(b.ph!==2){b.ph=2;bmParent(s,s.gun,0,mzY+.22,mzZ);if(typeof snd==='function'&&near(s))snd(520,.04,'square',.04)}
   const sl=sst((f-.5)/.3);s.bm.position.y=mzY+.22-.22*sl;bTy=3;bK=s.bm.position.y;if(f>.8)bW=1-sst((f-.8)/.2)}
  if(f>=1){bmParent(s,s.gun,0,mzY,mzZ);bayDone(s,'fixed');return false}}
 else if(b.st==='unfixing'){
  bTy=3;bW=sst(f/.4);
  if(f<.45){bK=mzY}else{const k=sst((f-.45)/.55);s.bm.position.y=mzY-.0+.22*k*0;bK=mzY}
  if(f>=.5){const k=sst((f-.5)/.5);s.bm.position.y=mzY+.22*k;bK=s.bm.position.y}
  if(f>=1){bmParent(s,s.u.mL,0,-.08,0);bayTo(s,'returning');bTy=2;bK=1;b.ph=1}}
 else if(b.st==='returning'){
  bW=1;
  if(f<.55){bTy=2;bK=1-sst(f/.55)}
  else{if(b.ph!==2){b.ph=2;bmParent(s,s.sg,0,.225,0);if(typeof snd==='function'&&near(s))snd(380,.05,'square',.03)}
   bTy=1;const k=sst((f-.55)/.35);bK=1-k;s.bm.position.y=.025+.2*(1-k);if(f>.9)bW=1-sst((f-.9)/.1)}
  if(f>=1){bmParent(s,s.sg,0,.025,0);bayDone(s,'sheathed');return false}}
 return true}
const V3a=new T.Vector3();let blx=0,bly=0,blz=0;
function chPoint(s,o,x,y,z){V3a.set(x,y,z);o.localToWorld(V3a);s.u.ch.worldToLocal(V3a);blx=V3a.x;bly=V3a.y;blz=V3a.z}
/* destino de la mano izquierda durante las fases de bayoneta (requiere el marco del arma ya calculado) */
function bayTarget(s){
 const wp=WP[s.gk],mzY=wp.muzzleY+.06,mzZ=wp.mz;
 if(bTy===1){chPoint(s,s.sg,0,.115+.2*bK,0)}
 else if(bTy===3){gunPt(0,bK+.03,mzZ);blx=pX;bly=pY;blz=pZ}
 else{ /* transporte vaina ↔ boca, con arco */
  chPoint(s,s.sg,0,.115+.2,0);const ax=blx,ay=bly,az=blz;
  gunPt(0,mzY+.22+.03,mzZ);const bx=pX,by=pY,bz=pZ;
  const k=s.bay.st==='fixing'?bK:1-bK;blx=lerp(ax,bx,k);bly=lerp(ay,by,k)+sin(k*PI)*.08;blz=lerp(az,bz,k)}}

/* estocada */
const TH={dur:.8};
let thS=0,thLn=0,thBz=0;
function thrustStep(s,dt){
 const th=s.th;if(!th){thS=thLn=thBz=0;return false}th.t+=dt;const f=th.t/TH.dur;
 if(f>=1){s.th=null;thS=thLn=thBz=0;return false}
 /* 0-.24 armado, .24-.40 golpe, .40-.50 pausa, .50-1 recuperación */
 if(f<.24){const k=sst(f/.24);thS=-.12*k;thLn=-.08*k;thBz=-.06*k}
 else if(f<.40){const k=sst((f-.24)/.16);thS=lerp(-.12,.36,k);thLn=lerp(-.08,.22,k);thBz=lerp(-.06,.24,k)}
 else if(f<.50){thS=.36;thLn=.22;thBz=.24}
 else{const k=sst((f-.5)/.5);thS=lerp(.36,0,k);thLn=lerp(.22,0,k);thBz=lerp(.24,0,k)}
 return true}

/* ------------------------------------------------------------------ recarga de fusil de cerrojo con clip */
let rlCar=0,rlRW=0,rlSt=0,rlK=0,rlBolt=0,rlClip=0,rlHead=0,rlPose=0;
function rlOff(){rlCar=0;rlRW=0;rlSt=0;rlK=0;rlBolt=0;rlClip=0;rlHead=0;rlPose=0}
function reloadStep(s,dt){
 const r=s.rl;if(!r){rlOff();return false}r.t+=dt;const f=r.t/s.rlDur;
 if(f>=1){s.rl=null;if(s.clip)s.clip.visible=false;boltSet(s,0);rlOff();return false}
 rlCar=(f>.10&&f<.90)?1:0;rlPose=sst(f/.12)*(1-sst((f-.88)/.12));rlHead=sst(f/.15)*(1-sst((f-.9)/.1))*.45;
 rlClip=0;rlBolt=0;rlRW=1;rlK=0;
 if(f<.20){rlRW=0;rlSt=0}
 else if(f<.28){rlSt=1;rlK=sst((f-.2)/.08);rlBolt=0}
 else if(f<.36){rlSt=2;rlK=sst((f-.28)/.08);rlBolt=rlK}
 else if(f<.48){rlSt=3;rlK=sst((f-.36)/.12);rlBolt=1;rlClip=rlK>.7?1:0}
 else if(f<.64){rlSt=4;rlK=sst((f-.48)/.16);rlBolt=1;rlClip=1}
 else if(f<.70){rlSt=5;rlK=sst((f-.64)/.06);rlBolt=1;rlClip=rlK<.6?1:0}
 else if(f<.82){rlSt=6;rlK=sst((f-.70)/.12);rlBolt=1-sst((f-.76)/.06)}
 else{rlSt=7;rlK=sst((f-.82)/.12);rlRW=1-rlK;rlBolt=0}
 boltSet(s,rlBolt);
 if(!r.s1&&f>.30){r.s1=1;if(typeof snd==='function'&&near(s))snd(300,.06,'square',.05)}
 if(!r.s2&&f>.66){r.s2=1;if(typeof snd==='function'&&near(s))snd(240,.05,'square',.05)}
 if(!r.s3&&f>.80){r.s3=1;if(typeof snd==='function'&&near(s))snd(420,.06,'square',.05)}
 return true}
function boltSet(s,k){const bo=s.gun&&s.gun.userData&&s.gun.userData.bolt;if(!bo)return;if(bo.userData.y0===undefined)bo.userData.y0=bo.position.y;bo.position.y=bo.userData.y0+k*.12}
let rlX=0,rlY=0,rlZ=0;
function rlTarget(s,gR){ /* objetivo de la mano derecha según la etapa (requiere marco del arma) */
 const wp=WP[s.gk];
 const grip=()=>0;void grip;
 let ax,ay,az,bx,by,bz,k=rlK;
 gunPt(wp.wrist[0],gR,wp.wrist[2]);const gx=pX,gy=pY,gz=pZ;
 gunPt(.1,.18,.0);const ox=pX,oy=pY,oz=pZ;                 /* manija del cerrojo */
 gunPt(0,.14,.07);const wx=pX,wy=pY,wz=pZ;                 /* boca del cargador */
 const px=-.17,py=.05,pz=.22;                              /* cartuchera derecha */
 switch(rlSt){
  case 1:ax=gx;ay=gy;az=gz;bx=ox;by=oy+.03;bz=oz;break;
  case 2:ax=ox;ay=oy+.03;az=oz;bx=ox;by=oy;bz=oz;break;
  case 3:ax=ox;ay=oy;az=oz;bx=px;by=py;bz=pz;break;
  case 4:ax=px;ay=py;az=pz;bx=wx;by=wy+.06;bz=wz;break;
  case 5:ax=wx;ay=wy+.06;az=wz;bx=wx;by=wy-.01;bz=wz;break;
  case 6:ax=wx;ay=wy-.01;az=wz;bx=ox;by=oy;bz=oz;break;
  default:ax=ox;ay=oy;az=oz;bx=gx;by=gy;bz=gz}
 rlX=lerp(ax,bx,k);rlY=lerp(ay,by,k)+((rlSt===3||rlSt===4)?sin(k*PI)*.05:0);rlZ=lerp(az,bz,k);
 if(rlSt===0){rlX=gx;rlY=gy;rlZ=gz}}

/* ------------------------------------------------------------------ resolución de intención */
function inferMode(s,v,ctx){
 const e=s.e;let m='idle';
 if(ctx.act==='aim'||ctx.act==='crouchaim')m='aim';
 else if(ctx.aim)m='aim';
 else if(v>3.6)m='run';
 else if(v>.35)m=(ctx.alert&&v>1.9)?'march':(ctx.alert?'march':'walk');
 if(ctx.crouch&&m!=='aim'&&v>.2)m='underfire';
 return m}
/* ------------------------------------------------------------------ solver principal */
const H_=new Float64Array(13),B3=new Float64Array(3),D3=new Float64Array(3);
const out={};
const hs={lpx:0,lpy:0,lpz:0,car:0};
function lodOf(s){const g=s.g,c=typeof cam!=='undefined'?cam.position:null;if(!c)return 0;const dx=g.position.x-c.x,dz=g.position.z-c.z,d2=dx*dx+dz*dz;return d2<CFG.nearD*CFG.nearD?0:d2<CFG.midD*CFG.midD?1:d2<CFG.farD*CFG.farD?2:3}

function solve(s,dt,ctx){s.lastSt=performance.now();
 const u=s.u,g=s.g,vr=s.vr,sc=g.scale.x||1,PX=g.position.x,PZ=g.position.z;s.clock+=dt;
 /* ---- medir el movimiento real (de ahí sale la cadencia: nada de patinar) */
 let tele=false;
 if(!s.init){s.init=true;s.px=PX;s.pz=PZ}
 else{const dx=PX-s.px,dz=PZ-s.pz,dd=hyp(dx,dz);if(dd>2.8+dt*20)tele=true;else{s.vx=damp(s.vx,dx/dt,16,dt);s.vz=damp(s.vz,dz/dt,16,dt)}s.px=PX;s.pz=PZ}
 if(tele){s.vx=s.vz=0}
 const vS=hyp(s.vx,s.vz);s.v=vS;
 const yaw=g.rotation.y,cy=cos(yaw),sy=sin(yaw);
 const vlx=s.vx*cy-s.vz*sy,vlz=s.vx*sy+s.vz*cy,vv=hyp(vlx,vlz),dirx=vv>.05?vlx/vv:0,dirz=vv>.05?vlz/vv:1;
 /* ---- intención y tiempo de reacción */
 let want=s.exp&&s.exp!=='auto'?s.exp:inferMode(s,vS,ctx);
 if(want==='fire')want='aim';if(want==='crouch')want='underfire';
 if(want!==s.pend){s.pend=want;s.pendT=0}else s.pendT+=dt;
 const ra=(s.pend==='aim'||s.pend==='underfire')?vr.react*.55:vr.react;
 if(s.pend!==s.mode&&s.pendT>=ra)s.mode=s.pend;
 const mode=s.mode;
 /* ---- acciones puntuales */
 const bayOn=bayStep(s,dt),thOn=thrustStep(s,dt),rlOn=reloadStep(s,dt);
 if(s.fireT>0)s.fireT-=dt;
 let tgt=MP[mode]||MP.idle;
 if(s.bay&&s.bay.st==='fixed'&&mode==='run')tgt=MP.charge;
 if(rlOn)tgt=MP.reload;
 for(let i=0;i<13;i++)H_[i]=tgt[i];
 if(ctx.crouch){H_[11]=max(H_[11],.5);H_[10]+=.08}
 if(bayOn&&bW>0){for(let i=0;i<13;i++)H_[i]=lerp(H_[i],MP.fixp[i],bW)}
 const H=s.H,rate=mode==='aim'?9:(mode==='run'?7:6);
 for(let i=0;i<13;i++)H[i]=damp(H[i],H_[i],i===11?5:rate,dt);
 const cr=H[11],tw=H[9];
 /* ---- parámetros de marcha */
 let D=clamp(.13+.105*vv*vr.stride,0,.5)*(1-.5*cr);if(vv<.2)D=0;
 const runF=vv>3.9,Ts=lerp(.34,.19,sst((vv-1)/4.5))/vr.cad;
 const hStand=.79-.05*clamp(vv/5,0,1)-.34*cr-vr.slouch*.4;
 const hx0=u.l1.position.x,hx1=u.l2.position.x;
 const RR=.4+.43-.01,bodyZ=thOn?thBz:0;
 const stag=clamp(.04+.10*sst((-tw-.2)/.5),0,.2),sz0=-stag*.9,sz1=stag*1.1;
 const F0=s.f[0],F1=s.f[1];
 if(!s.feetInit||tele){s.feetInit=true;for(let i=0;i<2;i++){const f=s.f[i],lx=(i?hx1:hx0)*sc,lz=(i?sz1:sz0)*sc;f.x=PX+lx*cy+lz*sy;f.z=PZ-lx*sy+lz*cy;f.sw=0;f.u=0}}
 for(let i=0;i<2;i++){
  const f=s.f[i],o=s.f[1-i],hxi=i?hx1:hx0,szi=i?sz1:sz0;
  let dx=f.x-PX,dz=f.z-PZ,lx=(dx*cy-dz*sy)/sc-hxi,lz=(dx*sy+dz*cy)/sc-bodyZ;
  if(f.sw===0){
   let trig=false;
   if(vv>.3){const along=lx*dirx+lz*dirz;if(along<-D*.98&&(o.sw===0||runF))trig=true}
   else{if(hyp(lx,lz-szi)>.2&&o.sw===0)trig=true}
   if(hyp(lx,lz)>RR*1.02)trig=true;
   if(trig){f.sw=1;f.u=0;f.x0=f.x;f.z0=f.z;f.lf=.07+.032*clamp(vv,0,5.5)}}
  if(f.sw===1){
   f.u+=dt/Ts;const rem=max(0,1-f.u)*Ts;
   let tlx,tlz;if(vv>.3){tlx=hxi+dirx*D;tlz=dirz*D}else{tlx=hxi;tlz=szi}
   const fx=PX+s.vx*rem+(tlx*sc)*cy+(tlz*sc)*sy,fz=PZ+s.vz*rem-(tlx*sc)*sy+(tlz*sc)*cy;
   const e=f.u>=1?1:sst(f.u);f.x=lerp(f.x0,fx,e);f.z=lerp(f.z0,fz,e);if(f.u>=1){f.sw=0;f.x=fx;f.z=fz}
   dx=f.x-PX;dz=f.z-PZ;lx=(dx*cy-dz*sy)/sc-hxi;lz=(dx*sy+dz*cy)/sc-bodyZ}
  f.lx=lx;f.lz=lz}
 /* altura de cadera: la que alcanzan los pies apoyados (rebote natural) */
 let hCap=hStand;
 for(let i=0;i<2;i++){const f=s.f[i];if(f.sw===0){const ll=hyp(f.lx,f.lz),c2=RR*RR-ll*ll,hh=c2>0?sqrt(c2)*.995:.3;if(hh<hCap)hCap=hh}}
 const bob=(F0.sw===1&&F1.sw===1)?.035*clamp(vv/5,0,1):0;
 s.h=damp(s.h,hCap+bob,40,dt);const h=s.h;
 const aT=abs(u.k1.position.y)||.4;
 for(let i=0;i<2;i++){const f=s.f[i];let lift=0;if(f.sw===1){const q=sin(clamp(f.u,0,1)*PI);lift=f.lf*q*(1+.25*q)}
  const drop=h-lift;legIK(f.lx,f.lz,drop,aT,.43);const L=s.tL;L[i*3]=oTh;L[i*3+1]=oK;L[i*3+2]=oRz}
 /* ---- tronco, respiración, ajustes de reposo */
 const stepD=clamp((F1.lz-F0.lz)/(2*max(D,.2)),-1,1),gaitW=sst((vv-.15)/1.2),still=1-gaitW;
 const lw=H[10]+vr.lean+vr.slouch+cr*.18,hipYaw=-.09*stepD*gaitW,bank=-.025*stepD*gaitW;
 const br=sin(s.clock*(1.55+vr.swayA*.25)+s.id)*.5;
 let idleHy=0,idleB=0,idleGz=0,shr=0;
 if(vv<.2&&!bayOn&&!rlOn&&!thOn&&mode!=='aim'){const I=s.idl;I.t-=dt;if(I.k===0&&I.t<=0){I.k=1+((rnd()*3)|0);I.d=I.k===1?1.5:I.k===2?2.2:1.6;I.u=0}
  if(I.k){I.u+=dt;const p=I.u/I.d;if(p>=1){I.k=0;I.t=4+rnd()*9}else{const w=sin(p*PI);if(I.k===1)idleHy=w*.55*(vr.hand<.5?1:-1);else if(I.k===2){idleB=w*.035;idleGz=w}else{idleGz=w*.7;shr=w}}}}
 else if(s.idl.k){s.idl.k=0;s.idl.t=3+rnd()*5}
 s.rc=max(0,s.rc-dt*7.5);const rc=s.rc;
 /* ---- pose del fusil */
 const B=B3,d=D3;B[0]=H[0];B[1]=H[1];B[2]=H[2];d[0]=H[3];d[1]=H[4];d[2]=H[5];
 B[1]+=(h-hStand)*.6+br*.006*still+idleB;B[0]+=.012*stepD*gaitW;d[1]+=.02*sin(s.clock*9)*gaitW*clamp(vv/6,0,1);
 if(rc>0){const dl=hyp(d[0],d[1],d[2])||1;B[0]-=d[0]/dl*.085*rc;B[1]-=d[1]/dl*.085*rc;B[2]-=d[2]/dl*.085*rc;d[1]+=.14*rc}
 if(thOn){const dl=hyp(d[0],d[1],d[2])||1;B[0]+=d[0]/dl*thS;B[1]+=d[1]/dl*thS;B[2]+=d[2]/dl*thS}
 if(idleGz){B[1]+=idleGz*.05;d[1]+=idleGz*.1}
 const tHipY=tw*.46+hipYaw,tChY=tw*.54-hipYaw*.7;
 const bx=lw*.5+(thOn?thLn*.4:0)-rc*.03,chx=lw*.5+(thOn?thLn*.6:0)-rc*.04+br*.012*still+rlHead;
 if(s.tk<1&&s.cap===null)captureS(s);
 const A=out,L=s.tL;
 A.l1x=L[0];A.k1x=L[1];A.l1z=L[2];A.l2x=L[3];A.k2x=L[4];A.l2z=L[5];
 A.by=h;A.bz=bodyZ;A.brx=bx;A.bry=tHipY;A.brz=bank+idleGz*.02;
 A.chx=chx;A.chy=tChY;A.chz=-bank*.6;
 let hy=-(tHipY+tChY)+idleHy;hy=mode==='aim'?clamp(hy+.06,-1.1,1.1):clamp(hy*.55+idleHy,-.8,.8);
 A.hdx=-(bx+chx)*.7+(mode==='aim'?.05:0)+rlHead*1.2;A.hdy=hy;A.hdz=mode==='aim'?-.1*clamp(H[12],0,1):0;
 let haveArms=false;
 if(s.gun){haveArms=true;holdArms(s,B,d,H,rlOn,bayOn,shr)}
 return finish(s,dt,haveArms,s.tk)}
function captureS(s){const u=s.u,c=s.cap=s.cap||{};
 c.l1x=u.l1.rotation.x;c.l2x=u.l2.rotation.x;c.k1x=u.k1.rotation.x;c.k2x=u.k2.rotation.x;c.l1z=u.l1.rotation.z;c.l2z=u.l2.rotation.z;
 c.by=u.b.position.y;c.brx=u.b.rotation.x;c.bry=u.b.rotation.y;c.brz=u.b.rotation.z;c.chx=u.ch.rotation.x;c.chy=u.ch.rotation.y;c.chz=u.ch.rotation.z;
 c.hdx=u.hd.rotation.x;c.hdy=u.hd.rotation.y;c.hdz=u.hd.rotation.z;
 c.arx=u.aR.rotation.x;c.ary=u.aR.rotation.y;c.alx=u.aL.rotation.x;c.aly=u.aL.rotation.y;c.erx=u.eR.rotation.x;c.elx=u.eL.rotation.x;
 if(s.gun){c.gp=c.gp||new T.Vector3();c.gq=c.gq||new T.Quaternion();c.gp.copy(s.gun.position);c.gq.copy(s.gun.quaternion)}}

/* agarre izquierdo: el punto más adelantado del guardamano que el brazo realmente alcanza */
const RMAXL=.69;
function reachG(wp,gPref,sx,sy,sz){
 gunPt(wp.guard[0],gPref,wp.guard[2]);const dx=pX-sx,dy=pY-sy,dz=pZ-sz,c=dx*dx+dy*dy+dz*dz-RMAXL*RMAXL;if(c<=0)return gPref;
 const wx=GS*GX[3],wy=GS*GX[4],wz=GS*GX[5],a=wx*wx+wy*wy+wz*wz,bq=2*(dx*wx+dy*wy+dz*wz),disc=bq*bq-4*a*c;
 let t=disc<0?-bq/(2*a):(-bq-sqrt(disc))/(2*a);if(t<0)t=0;if(t>1.2)t=1.2;return gPref+t}
/* brazos: IK hacia los puntos del arma; deja el arma colocada en la mano portadora */
function holdArms(s,B,d,H,rlOn,bayOn,shr){
 const u=s.u,wp=WP[s.gk]||WP.gun;s_wp=wp;
 const sR=u.aR.position,sL=u.aL.position,L1=abs(u.eR.position.y)||.36,L2=abs(u.mR.position.y)||.42;
 const car=(rlOn&&rlCar>0)?1:0,gR=H[7];
 gunFrame(B,d,H[6]);
 const gL=bayOn&&bW>.5?H[8]:reachG(wp,H[8],sL.x,sL.y,sL.z);s.gLe=gL;
 let tx,ty,tz;
 if(!car){gunPt(wp.wrist[0],gR,wp.wrist[2]);armIK(sR.x,sR.y,sR.z,pX,pY,pZ,L1,L2,.1)}
 else{gunPt(wp.guard[0],gL,wp.guard[2]);tx=pX;ty=pY+shr*.04;tz=pZ;if(bayOn&&bW>0){bayTarget(s);tx=lerp(tx,blx,bW);ty=lerp(ty,bly,bW);tz=lerp(tz,blz,bW)}armIK(sL.x,sL.y,sL.z,tx,ty,tz,L1,L2,-.1)}
 if(!car){out.arx=oTa;out.ary=oPsi;out.erx=oTe;out.reachR=oReach}else{out.alx=oTa;out.aly=oPsi;out.elx=oTe;out.reachL=oReach}
 /* mano real portadora → reencuadrar el arma para que el punto de agarre coincida con ella */
 const hx=oHx,hy=oHy,hz=oHz,th=oTa+oTe,c=cos(th),sn=sin(th),cp=cos(oPsi),sp=sin(oPsi);
 const hX0=cp,hX1=0,hX2=-sp,hY0=sp*sn,hY1=c,hY2=cp*sn,hZ0=sp*c,hZ1=-sn,hZ2=cp*c;
 const gp=car?wp.guard:wp.wrist,gy=car?gL:gR;
 gOx=hx-GS*(GX[0]*gp[0]+GX[3]*gy+GX[6]*gp[2]);gOy=hy-GS*(GX[1]*gp[0]+GX[4]*gy+GX[7]*gp[2]);gOz=hz-GS*(GX[2]*gp[0]+GX[5]*gy+GX[8]*gp[2]);
 const gx=gOx-hx,gy2=gOy-hy,gz2=gOz-hz;
 hs.lpx=hX0*gx+hX1*gy2+hX2*gz2;hs.lpy=hY0*gx+hY1*gy2+hY2*gz2;hs.lpz=hZ0*gx+hZ1*gy2+hZ2*gz2;hs.car=car;
 MM[0]=hX0*GX[0]+hX1*GX[1]+hX2*GX[2];MM[1]=hX0*GX[3]+hX1*GX[4]+hX2*GX[5];MM[2]=hX0*GX[6]+hX1*GX[7]+hX2*GX[8];
 MM[3]=hY0*GX[0]+hY1*GX[1]+hY2*GX[2];MM[4]=hY0*GX[3]+hY1*GX[4]+hY2*GX[5];MM[5]=hY0*GX[6]+hY1*GX[7]+hY2*GX[8];
 MM[6]=hZ0*GX[0]+hZ1*GX[1]+hZ2*GX[2];MM[7]=hZ0*GX[3]+hZ1*GX[4]+hZ2*GX[5];MM[8]=hZ0*GX[6]+hZ1*GX[7]+hZ2*GX[8];
 mat2q(MM,QT);
 /* mano libre */
 if(!car){gunPt(wp.guard[0],gL,wp.guard[2]);tx=pX;ty=pY+shr*.04;tz=pZ;
  if(bayOn&&bW>0){bayTarget(s);tx=lerp(tx,blx,bW);ty=lerp(ty,bly,bW);tz=lerp(tz,blz,bW)}
  armIK(sL.x,sL.y,sL.z,tx,ty,tz,L1,L2,-.1);out.alx=oTa;out.aly=oPsi;out.elx=oTe;out.reachL=oReach}
 else{gunPt(wp.wrist[0],gR,wp.wrist[2]);tx=pX;ty=pY;tz=pZ;
  if(rlRW>0){rlTarget(s,gR);tx=lerp(tx,rlX,rlRW);ty=lerp(ty,rlY,rlRW);tz=lerp(tz,rlZ,rlRW)}
  armIK(sR.x,sR.y,sR.z,tx,ty,tz,L1,L2,.1);out.arx=oTa;out.ary=oPsi;out.erx=oTe;out.reachR=oReach}}

/* aplica A a las articulaciones con mezcla */
function finish(s,dt,haveArms,tk){
 const u=s.u,A=out,c=s.cap,w=tk<1?sst(tk):1,mx=(a,b)=>c&&tk<1?lerp(a,b,w):b;
 u.l1.rotation.x=mx(c&&c.l1x,A.l1x);u.l2.rotation.x=mx(c&&c.l2x,A.l2x);u.k1.rotation.x=mx(c&&c.k1x,A.k1x);u.k2.rotation.x=mx(c&&c.k2x,A.k2x);
 u.l1.rotation.z=mx(c&&c.l1z,A.l1z);u.l2.rotation.z=mx(c&&c.l2z,A.l2z);
 u.l1.position.y=u.l2.position.y=A.by;u.l1.position.z=u.l2.position.z=A.bz;
 u.b.position.y=mx(c&&c.by,A.by);u.b.position.z=A.bz;u.b.rotation.x=mx(c&&c.brx,A.brx);u.b.rotation.y=mx(c&&c.bry,A.bry);u.b.rotation.z=mx(c&&c.brz,A.brz);
 u.ch.rotation.x=mx(c&&c.chx,A.chx);u.ch.rotation.y=mx(c&&c.chy,A.chy);u.ch.rotation.z=mx(c&&c.chz,A.chz);
 u.hd.rotation.x=mx(c&&c.hdx,A.hdx);u.hd.rotation.y=mx(c&&c.hdy,A.hdy);u.hd.rotation.z=mx(c&&c.hdz,A.hdz);
 if(haveArms){
  u.aR.rotation.z=0;u.aL.rotation.z=0;
  u.aR.rotation.x=mx(c&&c.arx,A.arx);u.aR.rotation.y=mx(c&&c.ary,A.ary);u.eR.rotation.x=mx(c&&c.erx,A.erx);
  u.aL.rotation.x=mx(c&&c.alx,A.alx);u.aL.rotation.y=mx(c&&c.aly,A.aly);u.eL.rotation.x=mx(c&&c.elx,A.elx);
  /* arma en la mano portadora */
  const gun=s.gun,par=hs.car?u.mL:u.mR;if(gun.parent!==par){par.add(gun)}
  gun.position.set(hs.lpx,hs.lpy,hs.lpz);
  if(c&&tk<1&&c.gp){gun.position.lerpVectors(c.gp,gun.position,w);gun.quaternion.copy(c.gq).slerp(QT,w)}else gun.quaternion.copy(QT);
  if(s.clip){const cl=s.clip;cl.visible=rlClip>0&&hs.car===1}
 }
 if(tk<1)s.tk=min(1,tk+dt/.28);
 return true}

/* ------------------------------------------------------------------ API pública */
function ensure(e){const s=getS(e,true);if(!s)return null;if(!s.prepared)prep(s);return s}
const BAY50={
 v:1,faction,
 isRifleman:function(e){return isRifleman(e)},
 mark:function(e,on){if(e)e.rif50=on===undefined?true:!!on;const s=getS(e,false);if(s&&s.prepared&&on===false)BAY50._strip(s)},
 state:function(e){const s=getS(e,false);catchUp(s);return s&&s.bay?s.bay.st:'sheathed'},
 fix:function(e,cb){const s=ensure(e);catchUp(s);if(!s||!s.bm||!s.bay){if(cb)try{cb(e)}catch(er){}return false}
  const b=s.bay;if(b.st==='fixed'){if(cb)try{cb(e)}catch(er){}return true}
  if(b.st==='sheathed'){bayTo(s,'drawing',cb||null)}
  else if(b.st==='returning'||b.st==='unfixing'){b.cb=cb||null;b.after='fix'}
  else if(cb)b.cb=cb;return true},
 unfix:function(e,cb){const s=ensure(e);catchUp(s);if(!s||!s.bm||!s.bay){if(cb)try{cb(e)}catch(er){}return false}
  const b=s.bay;if(b.st==='sheathed'){if(cb)try{cb(e)}catch(er){}return true}
  s.th=null;
  if(b.st==='fixed'){bayTo(s,'unfixing',cb||null)}
  else if(b.st==='fixing'&&b.ph===2){bayTo(s,'unfixing',cb||null)}
  else if(b.st==='drawing'&&s.bm.parent===s.sg){bmParent(s,s.sg,0,.025,0);b.st='sheathed';b.t=0;bW=0;bTy=0;if(cb)try{cb(e)}catch(er){}}
  else if(b.st==='fixing'||b.st==='drawing'){bmParent(s,s.u.mL,0,-.08,0);bayTo(s,'returning',cb||null);b.ph=1;bK=1}
  else{b.after=null;if(cb)b.cb=cb}return true},
 /* estocada con recuperación: true si conectó (el daño lo aplica FUSILEROS) */
 /* v53: también sin calar (culatazo) o sin vaina BAY50 (fusil con hoja fija u otra arma larga); no a mitad de calar/envainar */
 thrust:function(e,target){const s=ensure(e);catchUp(s);if(!s||s.th||s.rl||!s.gun)return false;if(s.bay&&s.bm&&s.bay.st!=='fixed'&&s.bay.st!=='sheathed')return false;
  const tp=target&&(target.g?target.g.position:target.position||target);let hit=false;
  if(tp){const p=s.g.position,dx=tp.x-p.x,dz=tp.z-p.z,d=hyp(dx,dz);hit=d<=3.3;s.thF=atan2(dx,dz);s.thFace=d<6.5;}
  s.th={t:0};s.mode='charge';s.pend='charge';s.pendT=0;s.thAt=s.clock;
  if(typeof snd==='function'&&near(s))snd(180,.07,'sawtooth',.05);return hit},
 hasBayonet:function(e){const s=getS(e,false);return !!(s&&s.bm)},
 _strip:function(s){},
 cost:function(e){const s=getS(e,false)||ensure(e);if(!s)return null;const r={base:0,sheath:0,blade:0,extra:0};e.g.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position){const n=o.geometry.attributes.position.count;if(o.userData.sheath50)r.sheath+=n;else if(o.userData.bay50)r.blade+=n;else r.base+=n}});return r},
 costTable:function(){const t={};for(const f of FACS)t[f]={blade:vcount(bayGeo(f)),sheath:vcount(sheGeo(f))};t.clip=vcount(clipGeo());t.gunNoBay=vcount(gunNoBayGeo('rifle'));return t},
 names:FAC_NAME,facs:FACS};
const LOCO50={
 v:1,MODES:Object.keys(MODES),CFG,ST,MP,
 setMode:function(e,mode,o){const s=getS(e,true);if(!s)return false;if(mode==='auto'||mode==null||mode===''){s.exp=null;return true}
  if(!MODES[mode])return false;
  if(mode==='fire'){s.fireT=.35;s.rc=1;if(!s.exp)s.exp=null;if(s.mode!=='aim'){s.mode='aim';s.pend='aim'}return true}
  if(mode==='reload'){if(!prep(s)&&!s.prepared){} startReload(s,o&&o.dur);return true}
  s.exp=mode;return true},
 fired:function(e){const s=getS(e,true);if(s){s.rc=1;s.fireT=.35}},
 mode:function(e){const s=getS(e,false);return s?s.mode:'idle'},
 isReloading:function(e){const s=getS(e,false);return !!(s&&s.rl)},
 state:function(e){return getS(e,false)},
 dbg:function(e){const s=getS(e,false);if(!s)return null;return{mode:s.mode,v:s.v,h:s.h,reachR:out.reachR,reachL:out.reachL,gun:s.gk,bay:s.bay&&s.bay.st,feet:s.f.map(f=>({sw:f.sw,lz:f.lz})),lod:s.lod}}};
function startReload(s,dur){if(s.rl||!s.prepared&&!prep(s))return;if(!s.gun)return;s.rl={t:0};s.rlDur=(dur||2.7)*(.92+s.vr.hand*.16);
 if(!s.clip){const m=new T.Mesh(clipGeo(),VCM);m.position.set(0,-.05,.02);m.rotation.set(.3,0,0);m.visible=false;s.u.mR.add(m);s.clip=m}}

/* ------------------------------------------------------------------ enganches en el juego */
/* pose cacheada: en los cuadros que el LOD salta, el animador original ya pisó el rig; se reaplica la última pose resuelta
   para que no parpadee entre dos poses (brazo «roto», mano lejos del arma). arms=0: solo piernas/tronco (legsOnly). */
const PJ=['l1','l2','k1','k2','b','ch','hd'],PA=['aR','aL','eR','eL'];
function savePose(s,arms){const u=s.u,n=(PJ.length+(arms?PA.length:0))*3+6;let a=s.lp;if(!a||a.length!==n)a=s.lp=new Float32Array(n);let i=0;
 for(const k of PJ){const r=u[k].rotation;a[i++]=r.x;a[i++]=r.y;a[i++]=r.z}
 if(arms)for(const k of PA){const r=u[k].rotation;a[i++]=r.x;a[i++]=r.y;a[i++]=r.z}
 a[i++]=u.b.position.y;a[i++]=u.b.position.z;a[i++]=u.l1.position.y;a[i++]=u.l1.position.z;a[i++]=u.l2.position.y;a[i++]=u.l2.position.z;s.lpA=arms?1:0}
function restorePose(s){const a=s.lp;if(!a)return;const u=s.u;let i=0;
 for(const k of PJ){u[k].rotation.set(a[i],a[i+1],a[i+2]);i+=3}
 if(s.lpA)for(const k of PA){u[k].rotation.set(a[i],a[i+1],a[i+2]);i+=3}
 u.b.position.y=a[i++];u.b.position.z=a[i++];u.l1.position.y=a[i++];u.l1.position.z=a[i++];u.l2.position.y=a[i++];u.l2.position.z=a[i++]}
const GAIT_ACTS={idle:1,walk:1,run:1,aim:1,crouch:1,crouchaim:1};
function drive(e,u,dt,ctx){
 const t0=performance.now();
 let s=u.l50;if(!s)s=u.l50=mkS(e,u);if(s.e!==e)s.e=e;
 if(s.bad){return false}
 /* cambio de arma (bots de Black Sky: hold() oculta la anterior y deja otra visible): el solver agarraba el arma oculta */
 if(s.gun&&(s.gun.visible===false||(s.gun.parent!==u.mR&&s.gun.parent!==u.mL))){if(s.gun.visible===false&&s.gun.parent!==u.mR)u.mR.add(s.gun);s.gun=null;s.prepared=false;s.pf=0}
 if(!s.gun&&s.pf&&((s.fc|0)&15)===0&&findGun(u)){s.prepared=false;s.pf=0}
 if(!s.prepared&&!s.pf){s.pf=1;prep(s)}
 /* LOD + escalonado */
 const lod=lodOf(s);s.lod=lod;if(lod===3){s.gap=9;return false}
 s.acc+=dt;const every=lod===0?1:lod===1?2:4;
 s.fc=(s.fc|0)+1;if(every>1&&((s.fc+s.id)%every)!==0&&s.own){restorePose(s);return true}
 const ddt=s.acc;s.acc=0;if(ddt<=0)return true;
 if(s.gap>.35||!s.own){s.own=true;s.tk=0;s.cap=null;if(s.gap>.35)s.init=false}s.gap=0;
 try{
  ctx.crouch=ctx.crouch||false;
  solve(s,min(ddt,.1),ctx);ST.drv++;savePose(s,!!s.gun);
  if(s.th&&s.thFace&&s.th.t<.3){const g=s.g,da=((s.thF-g.rotation.y+PI*3)%(2*PI))-PI;g.rotation.y+=da*min(1,ddt*12)}
 }catch(er){ST.errs++;ST.err=String(er&&er.stack||er).slice(0,300);s.bad=(s.errN=(s.errN||0)+1)>4}
 ST.ms+=performance.now()-t0;ST.calls++;return true}
const CTX={act:'',aim:false,crouch:false,alert:false};
/* enemigos: animE */
const _animE=animE;
animE=function(e,ax,az,dt,crouch){
 _animE(e,ax,az,dt,crouch);
 if(!CFG.onG||!e||e.type!=='sol'||e.stun>0||!e.g||!e.g.visible||e.hp<=0)return;
 const u=rigOf(e);if(!u)return;
 if(typeof L9!=='undefined'&&L9&&L9.cine&&0)return;
 if(ST.tm!==time){ST.tm=time;ST.frame++}
 let cr=!!crouch;
 if(e.a33&&typeof AI33!=='undefined'&&AI33.on&&!e.unaware&&e.a33.cr&&!(ax||az))cr=true;
 CTX.act='';CTX.aim=e.aim>0||(e.st==='peek');CTX.crouch=cr;CTX.alert=!e.unaware&&(e.alert<90||e.active);
 drive(e,u,dt,CTX)};
/* NPC / aliados: npcAnim11 */
const _npcAnim=npcAnim11;
npcAnim11=function(n,dt){
 const a=n.act;
 if(!CFG.onG||!GAIT_ACTS[a]||!n.u||!n.g.visible||n.lv===undefined&&0){return _npcAnim(n,dt)}
 const u=rigOf(n);if(!u)return _npcAnim(n,dt);
 /* solo si el NPC lleva fusil u otra arma de infantería gestionable; los demás (civiles, oficiales sin arma) también ganan marcha */
 if(ST.tm!==time){ST.tm=time;ST.frame++}
 n.t+=dt;
 CTX.act=a;CTX.aim=a==='aim'||a==='crouchaim';CTX.crouch=a==='crouch'||a==='crouchaim';CTX.alert=!!(n.tg||n.tgt||n.cov);
 const s=u.l50;
 if(s&&!s.gun&&s.pf&&!findGun(u)){/* sin fusil: poses originales + piernas propias */}
 /* sin fusil el original gestiona los brazos; luego se pisan las piernas */
 if(!findGun(u)){_npcAnim(n,dt);n.t-=dt;if(a==='walk'||a==='run'||a==='idle'||a==='crouch')legsOnly(n,u,dt,CTX);return}
 n.t-=dt;
 /* con fusil: el solver es dueño de la postura */
 n.t+=0;drive(n,u,dt,CTX)};
/* piernas propias para NPC sin fusil (brazos del original) */
function legsOnly(n,u,dt,ctx){
 let s=u.l50;if(!s)s=u.l50=mkS(n,u);s.e=n;if(s.bad)return;
 const lod=lodOf(s);if(lod===3)return;
 const every=lod===0?1:lod===1?2:4;s.acc+=dt;s.fc=(s.fc|0)+1;if(every>1&&((s.fc+s.id)%every)!==0&&s.own){restorePose(s);return}const ddt=s.acc;s.acc=0;
 if(s.gap>.35||!s.own){s.own=true;s.tk=0;s.cap=null}s.gap=0;
 try{solveLegs(s,min(ddt,.1),ctx);savePose(s,0)}catch(er){ST.errs++;ST.err=String(er&&er.stack||er).slice(0,300);s.bad=(s.errN=(s.errN||0)+1)>4}}
function solveLegs(s,dt,ctx){
 /* igual que solve() pero sin tocar brazos/arma: se reutiliza con un gun nulo */
 const g0=s.gun;s.gun=null;try{solve(s,dt,ctx)}finally{s.gun=g0}}
/* disparos: marcar retroceso */
{const _ss=shootSol;shootSol=function(e,p){const n0=typeof ebul!=='undefined'?ebul.length:0;const r=_ss(e,p);if(e&&e.g&&e.g.userData&&e.g.userData.l50&&(typeof ebul==='undefined'||ebul.length>n0)){const s=e.g.userData.l50;s.rc=1;s.fireT=.35}return r}}
if(typeof fire30==='function'){const _f=fire30;fire30=function(n,e,d,dt){const m0=n.mag;const r=_f(n,e,d,dt);if(n.mag<m0&&n.g&&n.g.userData&&n.g.userData.l50){const s=n.g.userData.l50;s.rc=1;s.fireT=.35}return r}}
/* aliados clásicos (array allies) y cuadro de reloj */
const _update=update;
update=function(dt){_update(dt);
 if(!CFG.onG||typeof allies==='undefined')return;
 if(ST.tm!==time){ST.tm=time;ST.frame++}
 for(let i=0;i<allies.length;i++){const a=allies[i];if(!a||!a.g||!a.g.visible||a.hp<=0&&a.hp!==undefined)continue;const u=rigOf(a);if(!u)continue;
  CTX.act='';CTX.aim=a.aim>0;CTX.crouch=false;CTX.alert=a.aim>0;
  if(!u.l50&&!findGun(u)){legsOnly(a,u,dt,CTX);continue}
  drive(a,u,dt,CTX)}};

window.LOCO50=LOCO50;window.BAY50=BAY50;
})();
