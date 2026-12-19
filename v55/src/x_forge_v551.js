/* ===== v55.1 · x_forge_v551 · AETHRION 3D FORGE =====
   Capa aditiva sobre v55 (MRAE + nivel 2 + enemigos + consola).
   Ejecuta al agente AETHRION 3D FORGE (Medium Poly / PS2-era) sobre los
   constructores que comparten TODOS los niveles:
     · mkSoldier  → cinturón de equipamiento (cantimplora, cartucheras, bayoneta,
                    pala, rollo de manta, bolsa) por rol, con variación anti-clones.
     · spawnE     → equipo de los tipos que v55 no vistió (sol, plaga, custodio,
                    mago, trasgo, jefe, mecha). Material del kit clonado por enemigo.
     · mkRifle / mkSMG / mkShotgun / mkGun → boca de cañón, cantonera, abrazadera,
                    portafusil (TubeGeometry).
     · mkVeh / mkTruck16 / mkTank16 / mkSdKfz250 → antidisturbios: antena, rueda
                    de repuesto, cable de remolque, herramientas, cajas, bidones.
     · PIEZAS50  → 3 piezas nuevas de arquitectura/utilería (puesto de munición,
                    barricada de tablones y sacos, garita de centinela), colocadas
                    en el nivel 2.
   Toolkit propio: ExtrudeGeometry con bisel, LatheGeometry, TubeGeometry,
   TorusGeometry y fusión a una sola BufferGeometry con color por vértice y
   material estándar compartido (2 materiales para todo FORGE). Las geometrías
   de kit se cachean y se comparten entre instancias.
   No toca IA, vida, esqueleto ni colisiones existentes. Todo va en try/catch. */
(function(){
'use strict';
const W=window;
if(W.__AETHRION_FORGE__)return;
const T=W.THREE;if(!T)return;
W.__AETHRION_FORGE__=true;

const VER={version:'1.0.0',build:'v55.1',kits:0,tris:0,geoCache:0,mats:0,errors:0,errs:[],hooks:[],miss:[],
  byFam:{soldado:0,enemigo:0,arma:0,vehiculo:0,arquitectura:0},trisFam:{soldado:0,enemigo:0,arma:0,vehiculo:0,arquitectura:0}};
const F=W.AETHRION_FORGE={version:'1.0.0',build:'v55.1',VER:VER,piezas:[]};
function bump(fam,tris){VER.tris+=tris;VER.byFam[fam]=(VER.byFam[fam]||0)+1;VER.trisFam[fam]=(VER.trisFam[fam]||0)+tris;}

/* ------------------------------------------------------------ PRNG */
function rng(seed){let a=(seed>>>0)||1;a^=a>>>16;a=Math.imul(a,0x7feb352d);a^=a>>>15;a=Math.imul(a,0x846ca68b);a^=a>>>16;
  return function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};}
let seq=1;

/* ------------------------------------------------------------ toolkit de geometría (cacheado) */
const GC=new Map();
function gc(k,fn){let g=GC.get(k);if(!g){g=fn();GC.set(k,g);VER.geoCache=GC.size}return g}
function gbox(w,h,d){return gc('b'+w+'|'+h+'|'+d,()=>new T.BoxGeometry(w,h,d))}
function gcyl(rt,rb,h,s){return gc('c'+rt+'|'+rb+'|'+h+'|'+s,()=>new T.CylinderGeometry(rt,rb,h,s||8))}
function gsph(r,ws,hs){return gc('s'+r+'|'+ws+'|'+hs,()=>new T.SphereGeometry(r,ws,hs))}
function gcone(r,h,s){return gc('k'+r+'|'+h+'|'+s,()=>new T.ConeGeometry(r,h,s))}
function gtor(r,t,rs,ts){return gc('t'+r+'|'+t+'|'+rs+'|'+ts,()=>new T.TorusGeometry(r,t,rs,ts))}
function glathe(pts,seg){return gc('l'+JSON.stringify(pts)+'|'+seg,()=>new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),seg))}
function gtube(pts,r,ts,rs){return gc('u'+JSON.stringify(pts)+'|'+r+'|'+ts+'|'+rs,()=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],p[2]))),ts,r,rs,false))}
function rbox(w,h,d,r){
  const rr=Math.min(r===undefined?.012:r,w*.45,h*.45);
  return gc('r'+w+'|'+h+'|'+d+'|'+rr,()=>{
    const sh=new T.Shape(),x=w/2,y=h/2;
    sh.moveTo(-x+rr,-y);sh.lineTo(x-rr,-y);sh.quadraticCurveTo(x,-y,x,-y+rr);
    sh.lineTo(x,y-rr);sh.quadraticCurveTo(x,y,x-rr,y);
    sh.lineTo(-x+rr,y);sh.quadraticCurveTo(-x,y,-x,y-rr);
    sh.lineTo(-x,-y+rr);sh.quadraticCurveTo(-x,-y,-x+rr,-y);
    const bt=Math.min(.008,d*.18),bz=Math.min(.006,rr*.5),dz=Math.max(.002,d-2*bt);
    const g=new T.ExtrudeGeometry(sh,{depth:dz,bevelEnabled:true,bevelThickness:bt,bevelSize:bz,bevelSegments:1,curveSegments:3});
    g.translate(0,0,-dz/2);
    return g;
  });
}

/* ------------------------------------------------------------ materiales (2 para todo FORGE) */
const M={};
function mats(){
  if(M.c)return M;
  M.c=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:.03,name:'forge_cuerpo'});
  M.m=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.35,name:'forge_metal'});
  VER.mats=2;return M;
}

/* ------------------------------------------------------------ ensamblador de piezas */
function K(){
  const L=[];
  const a={
    raw(geo,col,x,y,z,rx,ry,rz,sx,sy,sz,sh){
      let s;
      if(sx===undefined)s=[1,1,1];else if(Array.isArray(sx))s=sx;else s=[sx,sy===undefined?sx:sy,sz===undefined?sx:sz];
      L.push({g:geo,c:col,p:[x||0,y||0,z||0],r:[rx||0,ry||0,rz||0],s:s,sh:sh===undefined?1:sh});return a;
    },
    rbox(w,h,d,col,x,y,z,rx,ry,rz,sh,r){return a.raw(rbox(w,h,d,r),col,x,y,z,rx,ry,rz,1,1,1,sh)},
    box(w,h,d,col,x,y,z,rx,ry,rz,sh){return a.raw(gbox(w,h,d),col,x,y,z,rx,ry,rz,1,1,1,sh)},
    cyl(rt,rb,h,col,x,y,z,rx,ry,rz,seg,sh){return a.raw(gcyl(rt,rb,h,seg||8),col,x,y,z,rx,ry,rz,1,1,1,sh)},
    sph(r,col,x,y,z,rx,ry,rz,sx,sy,sz,sh){return a.raw(gsph(r,8,6),col,x,y,z,rx,ry,rz,sx===undefined?1:sx,sy,sz,sh)},
    cone(r,h,col,x,y,z,rx,ry,rz,seg,sh){return a.raw(gcone(r,h,seg||6),col,x,y,z,rx,ry,rz,1,1,1,sh)},
    tor(r,t,col,x,y,z,rx,ry,rz,rs,ts,sh){return a.raw(gtor(r,t,rs||5,ts||12),col,x,y,z,rx,ry,rz,1,1,1,sh)},
    lathe(pts,seg,col,x,y,z,rx,ry,rz,sh){return a.raw(glathe(pts,seg),col,x,y,z,rx,ry,rz,1,1,1,sh)},
    tube(pts,r,col,x,y,z,ts,rs,sh){return a.raw(gtube(pts,r,ts||10,rs||5),col,x,y,z,0,0,0,1,1,1,sh)},
    build(){return L}
  };
  return a;
}

const NI=new WeakMap();
function nonIdx(geo){let g=NI.get(geo);if(!g){g=geo.index?geo.toNonIndexed():geo;NI.set(geo,g)}return g}

/* fusiona todas las piezas en UNA BufferGeometry con color por vértice */
function mergeParts(parts){
  const list=[];let nv=0;
  for(const p of parts){const g=nonIdx(p.g);const n=g.attributes.position.count;list.push({g:g,p:p,n:n});nv+=n}
  const pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),uv=new Float32Array(nv*2),col=new Float32Array(nv*3);
  const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),sv=new T.Vector3(),tv=new T.Vector3();
  const v=new T.Vector3(),nm=new T.Matrix3(),c=new T.Color();
  let o=0;
  for(const it of list){
    const p=it.p,g=it.g;
    e.set(p.r[0],p.r[1],p.r[2]);q.setFromEuler(e);
    sv.set(p.s[0],p.s[1],p.s[2]);tv.set(p.p[0],p.p[1],p.p[2]);
    m.compose(tv,q,sv);nm.getNormalMatrix(m);
    c.setHex(p.c);const sh=p.sh;
    const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;
    for(let i=0;i<it.n;i++){
      v.fromBufferAttribute(P,i).applyMatrix4(m);
      pos[(o+i)*3]=v.x;pos[(o+i)*3+1]=v.y;pos[(o+i)*3+2]=v.z;
      if(N){v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();nor[(o+i)*3]=v.x;nor[(o+i)*3+1]=v.y;nor[(o+i)*3+2]=v.z}else{nor[(o+i)*3+1]=1}
      if(U){uv[(o+i)*2]=U.getX(i);uv[(o+i)*2+1]=U.getY(i)}
      col[(o+i)*3]=c.r*sh;col[(o+i)*3+1]=c.g*sh;col[(o+i)*3+2]=c.b*sh;
    }
    o+=it.n;
  }
  const out=new T.BufferGeometry();
  out.setAttribute('position',new T.BufferAttribute(pos,3));
  out.setAttribute('normal',new T.BufferAttribute(nor,3));
  out.setAttribute('uv',new T.BufferAttribute(uv,2));
  out.setAttribute('color',new T.BufferAttribute(col,3));
  out.computeBoundingBox();out.computeBoundingSphere();
  return out;
}
function tris(g){return (g.index?g.index.count:g.attributes.position.count)/3}
/* geometría de kit cacheada: una por kit (se comparte entre todas las instancias) */
const KG=new Map();
function kitGeo(key,fn){
  let g=KG.get(key);
  if(!g){g=mergeParts(fn());g.userData.forgeKit=key;KG.set(key,g);VER.geoCache=GC.size+KG.size}
  return g;
}
function kitMesh(key,fn,matKey,parent){
  const g=kitGeo(key,fn);
  const m=new T.Mesh(g,mats()[matKey||'c']);
  m.name='fg_'+key;m.userData.forge=1;m.userData.forgeKit=key;VER.kits++;
  if(parent)parent.add(m);
  return m;
}

/* ------------------------------------------------------------ paleta */
const C={LEA:0x4a3420,LEAD:0x2c2016,CANV:0x82714e,CANVD:0x65573a,STEEL:0x6a6e74,STEELD:0x383c40,
  BRASS:0xb08c3a,WOOD:0x7c5834,WOODD:0x553a22,ROPE:0xa8946a,OLIVE:0x565e42,KHAKI:0x8f7f58,
  IRON:0x3a3d40,DARK:0x1a1a18,GOLD:0xc9a23a,BONE:0xd8d0b0,PURP:0x4a2c66,RED:0x8a2a22,GREEN:0x5a7a3a,
  GREENK:0x3a4a22,GREEND:0x2e3a1c,SKIN:0x5a7a3a,GLAS:0xd8c070,CRUST:0xa0783a};

/* perfiles reutilizables */
const CANT=[ [0,0],[.02,0],[.06,.004],[.082,.024],[.086,.08],[.076,.132],[.05,.156],[.024,.16],[.024,.172],[.03,.176],[.03,.19] ];
const CROWN=[ [.018,0],[.03,.012],[.034,.04],[.03,.062],[.02,.072],[.02,.078] ];
const CROWN2=[ [.02,0],[.036,.014],[.042,.05],[.036,.08],[.025,.094],[.025,.1] ];
const LAMP=[ [0,0],[.07,0],[.085,.02],[.08,.1],[.06,.16],[.035,.19],[.03,.22],[0,.22] ];

function canteen(k,x,y,z,col){
  k.lathe(CANT,8,col||C.KHAKI,x,y,z,0,0,0,.95);
  k.cyl(.028,.03,.026,C.STEELD,x,y+.198,z,0,0,0,8);
  k.tor(.024,.007,C.LEAD,x,y+.228,z,0,0,0,4,8);
}
function pouch(k,x,y,z,w,h,d,ry,col){
  k.rbox(w,h,d,col||C.LEA,x,y,z,0,ry||0,0,.94,.016);
  k.rbox(w*1.03,h*.36,d*.34,col||C.LEA,x,y+h*.3,z+d*.44,0,ry||0,0,.86,.008);
  k.cyl(.011,.011,.012,C.BRASS,x,y+h*.24,z+d*.62,1.5708,0,0,6);
}
function bayonet(k,x,y,z,rz){
  k.rbox(.046,.4,.028,C.LEAD,x,y-.16,z,0,0,rz||0,.95,.01);
  k.cone(.022,.07,C.STEELD,x,y-.4,z,Math.PI,0,rz||0,5);
  k.rbox(.08,.022,.034,C.STEEL,x,y+.06,z,0,0,rz||0,.95,.01);
  k.cyl(.017,.02,.11,C.WOODD,x,y+.13,z,0,0,rz||0,7);
}

/* ------------------------------------------------------------ FAMILIA SOLDADOS (mkSoldier) */
/* kit en el espacio de la pelvis (b): delante +Z, cinturón en y .17 */
function buildSoldierBelt(v){
  const k=K();
  if(v===0){ /* fusilero */
    k.rbox(.27,.24,.12,C.CANV,.02,.08,-.325,0,0,0,.96,.03);
    k.rbox(.28,.1,.13,C.CANVD,.02,.16,-.325,0,0,0,.92,.02);
    k.rbox(.05,.05,.02,C.BRASS,.02,.13,-.262,0,0,0,.9,.008);
    canteen(k,-.24,.0,-.22,C.KHAKI);
    bayonet(k,-.305,-.03,.04,.06);
    pouch(k,.3,.1,.02,.13,.16,.075,1.5,C.LEA);
  }else if(v===1){ /* zapador */
    canteen(k,.24,.0,-.23,C.OLIVE);
    k.cyl(.017,.019,.32,C.WOOD,-.305,.03,-.03,0,0,.05,7);
    k.rbox(.12,.15,.018,C.STEELD,-.31,-.19,-.03,0,0,.05,.9,.02);
    k.rbox(.125,.025,.024,C.STEEL,-.31,-.11,-.03,0,0,.05,.85,.01);
    k.tor(.09,.02,C.ROPE,-.08,.1,-.33,0,0,0,5,14);
    k.tor(.085,.018,C.ROPE,-.08,.1,-.365,0,0,0,5,14);
    k.rbox(.05,.05,.03,C.LEAD,-.08,.2,-.345,0,0,0,.9,.01);
    pouch(k,.3,.1,.02,.13,.17,.075,1.5,C.LEA);
  }else{ /* explorador */
    k.cyl(.07,.07,.46,C.CANV,0,.34,-.3,0,0,1.5708,9,.96);
    k.tor(.076,.011,C.LEAD,-.15,.34,-.3,0,1.5708,0,4,10);
    k.tor(.076,.011,C.LEAD,.15,.34,-.3,0,1.5708,0,4,10);
    canteen(k,0,.02,-.33,C.KHAKI);
    pouch(k,.27,.1,.06,.12,.15,.07,.5,C.LEA);
    pouch(k,-.27,.1,.06,.12,.15,.07,-.5,C.LEA);
    k.rbox(.16,.12,.05,C.CANVD,0,.07,.215,0,0,0,.9,.02);
  }
  return k.build();
}

/* ------------------------------------------------------------ FAMILIA ENEMIGOS (spawnE) */
/* espacio de la pelvis (b); se cuelga de ch con y=-.15 */
function buildEnemyKit(type){
  const k=K();
  if(type==='sol'){ /* Guardia del Jedive */
    canteen(k,.24,.0,-.22,C.KHAKI);
    pouch(k,.1,.1,.2,.13,.15,.07,0,C.LEA);
    pouch(k,-.28,.1,.05,.13,.16,.075,-1.4,C.LEA);
    bayonet(k,-.31,-.03,0,.05);
    k.rbox(.05,.74,.022,C.LEA,0,.5,.213,0,0,.62,.92,.01);
    k.rbox(.05,.74,.022,C.LEA,0,.5,-.213,0,0,-.62,.92,.01);
  }else if(type==='plaga'){ /* Corrupto */
    k.cone(.055,.26,C.BONE,-.36,.68,0,0,0,.95,5,.95);
    k.cone(.055,.26,C.BONE,.36,.68,0,0,0,-.95,5,.95);
    for(const y of[.28,.46,.64])k.cone(.05,.18,C.BONE,0,y,-.21,-1.5708,0,0,5,.9);
    for(const x of[-.13,0,.13])k.rbox(.08,.28,.028,C.GREENK,x,-.06,.2,0,0,x*.9,.9,.01);
    k.rbox(.5,.07,.07,C.GREEND,-.44,.58,0,0,0,.15,.9,.02);
    k.rbox(.5,.07,.07,C.GREEND,.44,.58,0,0,0,-.15,.9,.02);
  }else if(type==='custodio'){ /* Custodio de Horus */
    for(const s of[-1,1]){
      k.rbox(.3,.17,.4,C.IRON,s*.45,.64,0,0,0,s*.22,.94,.035);
      k.rbox(.32,.05,.42,C.GOLD,s*.45,.74,0,0,0,s*.22,.85,.015);
      k.rbox(.16,.28,.05,C.IRON,s*.2,-.05,.19,0,0,-s*.08,.92,.02);
    }
    k.rbox(.52,.36,.07,C.STEELD,0,.42,.225,0,0,0,.94,.03);
    k.rbox(.3,.06,.08,C.GOLD,0,.55,.23,0,0,0,.85,.02);
    k.rbox(.05,.17,.42,C.RED,0,.5,-.02,0,0,0,.9,.02);
  }else if(type==='mago'){ /* Mago del velo */
    k.cyl(.17,.36,.15,C.PURP,0,.69,0,0,0,0,9,.92);
    k.tor(.05,.012,C.GOLD,0,.56,.228,0,0,0,4,10);
    k.sph(.026,0xc04070,0,.56,.245,0,0,0,1,1,.6);
    k.cyl(.035,.035,.3,C.CANV,-.22,-.02,-.22,0,0,.2,7);
    k.cyl(.04,.04,.03,C.LEAD,-.22,-.16,-.24,0,0,.2,7);
    pouch(k,.22,.09,.13,.12,.14,.07,.3,C.PURP);
  }else if(type==='trasgo'){ /* Trasgo */
    k.cyl(.05,.055,.34,C.LEA,.2,.42,-.27,.15,0,-.15,7);
    for(const dx of[-.025,0,.025])k.cyl(.007,.007,.2,C.WOODD,.2+dx,.63,-.3,.15,0,-.15,5);
    k.rbox(.05,.05,.03,C.CANV,.2,.72,-.315,.15,0,-.15,.9,.01);
    pouch(k,.21,.09,.14,.13,.14,.07,.3,C.LEA);
    pouch(k,-.25,.09,-.03,.11,.13,.07,-1.2,C.LEAD);
  }else if(type==='boss'){ /* Hierofante */
    k.tor(.21,.028,C.GOLD,0,1.0,-.02,1.5708,0,0,5,14,.95);
    for(let i=0;i<5;i++){const a=-1.1+i*.55;k.cone(.035,.2,C.GOLD,Math.sin(a)*.2,1.14,-.02+Math.cos(a)*.15,0,0,-a*.25,5,.95)}
    k.cyl(.34,.24,.09,C.GOLD,0,.72,0,0,0,0,10,.92);
    k.rbox(.36,.2,.05,C.GOLD,0,.56,.226,0,0,0,.94,.02);
    k.sph(.04,0x50c0d0,0,.56,.255,0,0,0,1,1,.6);
    k.rbox(.5,.12,.05,C.PURP,0,.36,.22,0,0,0,.9,.02);
  }else if(type==='mecha'){ /* MECHA-ORCO */
    for(const s of[-1,1]){
      k.cyl(.055,.06,.55,C.IRON,s*.32,.52,-.3,.12,0,0,8,.92);
      k.cyl(.07,.07,.05,C.DARK,s*.32,.8,-.32,.12,0,0,8,.9);
      k.sph(.035,C.STEEL,s*.52,.74,.28,0,0,0,1,1,1,.95);
      k.sph(.035,C.STEEL,s*.52,.74,-.28,0,0,0,1,1,1,.95);
    }
    k.rbox(.44,.1,.1,C.STEELD,0,.7,.24,0,0,0,.92,.02);
  }
  return k.build();
}
function ownMats(g){
  const cache=new Map();
  g.traverse(o=>{
    if(!o.isMesh||!o.material)return;
    if(Array.isArray(o.material)){o.material=o.material.map(m=>{let c=cache.get(m);if(!c){c=m.clone();cache.set(m,c)}return c});return}
    const m=o.material;
    if(!m||m.isMeshBasicMaterial||m.transparent||!m.clone)return;
    let c=cache.get(m);if(!c){c=m.clone();cache.set(m,c)}o.material=c;
  });
}

/* ------------------------------------------------------------ FAMILIA ARMAS */
/* eje del arma: boca hacia -Y, culata hacia +Y */
function buildWeaponKit(kind){
  const k=K();
  if(kind==='rifle'){
    k.lathe(CROWN,8,C.STEELD,0,-1.3,0,0,0,0,.95);
    k.tor(.034,.009,C.STEEL,0,-.92,0,1.5708,0,0,5,12,.92);
    k.tor(.034,.009,C.STEEL,0,-.62,0,1.5708,0,0,5,12,.92);
    k.tube([[-.058,-.5,-.02],[-.13,-.15,-.08],[-.12,.2,-.08],[-.06,.74,-.03]],.011,C.LEA,0,0,0,10,5,.9);
    k.rbox(.096,.036,.19,C.STEELD,0,.93,-.085,0,0,0,.9,.018);
    k.sph(.022,C.STEEL,.095,.26,.02,0,0,0,1,1,1,.95);
  }else if(kind==='smg'){
    k.lathe(CROWN2,8,C.STEELD,0,-1.15,0,0,0,0,.95);
    k.tube([[-.055,-.82,0],[-.14,-.4,-.03],[-.13,0,-.03],[-.07,.3,-.02]],.011,C.LEA,0,0,0,10,5,.9);
    k.rbox(.105,.034,.17,C.STEELD,0,1.075,-.03,0,0,0,.9,.018);
    k.tor(.072,.01,C.STEEL,0,.055,0,1.5708,0,0,5,14,.9);
  }else if(kind==='shotgun'){
    k.tor(.078,.012,C.STEELD,0,-.92,0,1.5708,0,0,5,12,.9);
    k.tube([[-.07,-.82,0],[-.12,-.4,-.03],[-.11,.05,-.03],[-.08,.35,-.04]],.011,C.LEA,0,0,0,10,5,.9);
    k.rbox(.092,.034,.165,C.STEELD,0,.78,-.07,0,0,0,.9,.018);
  }else if(kind==='gun_rifle'){
    k.lathe(CROWN,8,C.STEELD,0,-1.23,0,0,0,0,.95);
    k.tube([[-.05,-.5,-.02],[-.11,-.15,-.06],[-.1,.25,-.06],[-.05,.66,-.03]],.01,C.LEA,0,0,0,10,5,.9);
    k.rbox(.094,.034,.17,C.STEELD,0,.86,-.08,0,0,0,.9,.018);
  }else if(kind==='gun_carb'){
    k.lathe(CROWN,8,C.STEELD,0,-1.05,0,0,0,0,.95);
    k.tube([[-.05,-.42,-.02],[-.1,-.1,-.06],[-.09,.25,-.06],[-.05,.62,-.03]],.01,C.LEA,0,0,0,10,5,.9);
    k.rbox(.094,.034,.17,C.STEELD,0,.86,-.08,0,0,0,.9,.018);
  }else if(kind==='gun_mg'){
    k.lathe(CROWN2,8,C.STEELD,0,-1.25,0,0,0,0,.95);
    k.tube([[-.08,-.5,.02],[-.14,-.1,.05],[-.14,.3,.05],[-.1,.65,.02]],.013,C.LEA,0,0,0,10,5,.9);
  }else if(kind==='gun_c96'){
    k.tor(.026,.007,C.STEEL,0,.17,-.08,0,0,0,4,10,.92);
    k.rbox(.05,.03,.06,C.STEELD,0,.06,-.2,0,0,0,.9,.012);
  }
  return k.build();
}

/* ------------------------------------------------------------ FAMILIA VEHÍCULOS */
/* espacio local del vehículo: +Z adelante, origen en el suelo */
function buildVehicleKit(kind){
  const k=K();
  if(kind==='veh_tank'){
    k.cyl(.012,.016,.09,C.DARK,.7,2.14,-.9,0,0,0,6,.9);
    k.cyl(.007,.01,1.7,C.DARK,.7,2.98,-.9,0,0,.06,5,.9);
    for(let i=0;i<5;i++)k.rbox(.22,.16,.05,0x3a3d38,-1.0+i*.24,.98,-2.535,0,0,0,.92,.02);
    k.rbox(.16,.32,.34,C.OLIVE,1.3,1.34,-1.9,0,0,0,.95,.03);
    k.cyl(.035,.035,.04,C.STEEL,1.3,1.52,-1.9,0,0,0,7);
    k.rbox(.6,.24,.75,0x4c503c,0,1.48,-2.12,0,0,0,.95,.03);
    k.rbox(.62,.03,.77,C.LEAD,0,1.48,-2.12,0,0,0,.9,.01);
    k.tube([[-1.52,1.16,-2.2],[-1.56,1.02,-1.0],[-1.56,1.02,.6],[-1.5,1.1,1.9]],.022,C.STEELD,0,0,0,12,5,.9);
    k.rbox(.045,.045,1.1,C.WOOD,1.54,1.17,-.55,0,0,0,.95,.018);
    k.rbox(.05,.22,.28,C.STEEL,1.54,1.17,.12,0,0,0,.92,.025);
  }else if(kind==='veh_truck'){
    k.cyl(.48,.48,.22,C.DARK,0,1.1,-2.86,1.5708,0,0,14,.95);
    k.cyl(.17,.17,.24,C.IRON,0,1.1,-2.86,1.5708,0,0,10);
    k.cyl(.14,.14,2.2,C.CANV,0,2.62,-.2,0,0,1.5708,10,.95);
    k.tor(.145,.012,C.LEAD,-.6,2.62,-.2,0,1.5708,0,4,12);
    k.tor(.145,.012,C.LEAD,.6,2.62,-.2,0,1.5708,0,4,12);
    k.cyl(.012,.016,.08,C.DARK,-.95,2.34,1.2,0,0,0,6,.9);
    k.cyl(.008,.011,1.5,C.DARK,-.95,3.1,1.2,0,0,.05,5,.9);
    k.rbox(.7,.5,.7,C.WOOD,-.5,2.7,-1.5,0,.12,0,.95,.03);
    k.rbox(.5,.4,.6,C.WOODD,.55,2.65,-2.0,0,.3,0,.94,.03);
    k.rbox(.16,.34,.3,C.OLIVE,1.28,1.32,.3,0,0,0,.95,.02);
  }else{ /* veh_armored */
    k.cyl(.012,.016,.08,C.DARK,.85,2.04,1.0,0,0,0,6,.9);
    k.cyl(.008,.011,1.5,C.DARK,.85,2.8,1.0,0,0,.05,5,.9);
    k.cyl(.42,.42,.2,C.DARK,0,1.05,-2.44,1.5708,0,0,14,.95);
    k.cyl(.16,.16,.22,C.IRON,0,1.05,-2.44,1.5708,0,0,10);
    k.rbox(.5,.2,.6,0x565a44,0,1.45,-2.2,0,0,0,.95,.03);
    k.rbox(.16,.32,.3,C.OLIVE,-1.05,1.3,-.6,0,0,0,.95,.02);
  }
  return k.build();
}
function buildTruck16Kit(){
  const k=K();
  k.rbox(.8,.5,.8,C.WOOD,-.5,1.76,-1.2,0,.1,0,.96,.03);
  k.rbox(.6,.45,.7,C.WOODD,.55,1.73,-2.6,0,.3,0,.94,.03);
  k.rbox(.5,.5,.5,C.OLIVE,-.6,1.76,-3.0,0,.2,0,.95,.03);
  k.cyl(.16,.16,2.3,C.CANV,0,1.62,-.45,0,0,1.5708,10,.95);
  k.tor(.165,.012,C.LEAD,-.55,1.62,-.45,0,1.5708,0,4,12);
  k.tor(.165,.012,C.LEAD,.55,1.62,-.45,0,1.5708,0,4,12);
  k.cyl(.012,.016,.09,C.DARK,-1.0,3.26,1.9,0,0,0,6,.9);
  k.cyl(.008,.011,1.4,C.DARK,-1.0,3.95,1.9,0,0,.05,5,.9);
  k.rbox(.045,.045,1.2,C.WOOD,-1.36,1.16,.4,0,0,0,.95,.018);
  k.rbox(.05,.2,.26,C.STEELD,-1.36,1.16,1.1,0,0,0,.92,.025);
  k.cyl(.5,.5,.24,C.DARK,0,.95,-4.35,1.5708,0,0,14,.95);
  k.cyl(.18,.18,.26,C.IRON,0,.95,-4.35,1.5708,0,0,10);
  k.tor(.16,.03,C.STEELD,1.25,1.3,2.6,0,0,0,5,12);
  k.tor(.15,.028,C.STEELD,1.25,1.3,2.52,0,0,0,5,12);
  return k.build();
}
function buildTank16Kit(){
  const k=K();
  for(let i=0;i<5;i++)k.rbox(.05,.18,.3,0x3a3d38,-1.19,1.35,-2.0+i*.34,0,0,0,.92,.02);
  k.rbox(.045,.045,1.1,C.WOOD,1.19,1.5,-1.6,0,0,0,.95,.018);
  k.rbox(.05,.2,.26,C.STEEL,1.19,1.5,-.9,0,0,0,.92,.025);
  k.tube([[1.2,1.0,-2.8],[1.25,1.25,-1.2],[1.25,1.25,.4],[1.2,1.15,2.2]],.022,C.STEELD,0,0,0,12,5,.9);
  k.rbox(.9,.26,.34,0x4a4a3a,0,1.4,-3.4,0,0,0,.95,.03);
  k.cyl(.012,.016,.09,C.DARK,-.95,1.55,-3.15,0,0,0,6,.9);
  k.cyl(.008,.011,1.7,C.DARK,-.95,2.42,-3.15,0,0,.05,5,.9);
  k.rbox(.12,.32,.3,C.OLIVE,1.56,2.0,-1.4,0,0,0,.95,.02);
  return k.build();
}
function build250Kit(){
  const k=K();
  k.cyl(.012,.016,.08,C.DARK,.7,2.06,-1.6,0,0,0,6,.9);
  k.cyl(.007,.01,1.5,C.DARK,.7,2.84,-1.6,0,0,.05,5,.9);
  k.cyl(.36,.36,.18,C.DARK,-1.0,1.15,-1.2,0,0,1.5708,12,.95);
  k.cyl(.13,.13,.2,C.IRON,-1.0,1.15,-1.2,0,0,1.5708,9);
  k.rbox(.7,.24,.3,0x4a4a30,0,1.25,-2.35,0,0,0,.95,.03);
  return k.build();
}

/* ------------------------------------------------------------ FAMILIA ARQUITECTURA / UTILERÍA */
function buildPiece(id){
  const k=K();
  if(id==='forja_puesto_municion'){
    /* caja abierta con munición */
    k.rbox(1.2,.07,.7,C.WOOD,0,.07,0,0,0,0,.95,.02);
    k.rbox(1.2,.34,.05,C.WOODD,0,.26,.33,0,0,0,.95,.015);
    k.rbox(1.2,.34,.05,C.WOODD,0,.26,-.33,0,0,0,.95,.015);
    k.rbox(.05,.34,.7,C.WOODD,-.58,.26,0,0,0,0,.95,.015);
    k.rbox(.05,.34,.7,C.WOODD,.58,.26,0,0,0,0,.95,.015);
    k.rbox(1.24,.05,.72,C.WOOD,0,.48,-.4,-1.15,0,0,.9,.02);
    for(let i=0;i<8;i++){const x=-.42+(i%4)*.28,z=i<4?-.15:.13;k.cyl(.028,.028,.2,C.BRASS,x,.22,z,0,0,0,7,.95);k.cone(.028,.07,C.STEELD,x,.355,z,0,0,0,6,.9)}
    /* caja cerrada */
    k.rbox(.9,.5,.6,C.WOOD,1.25,.27,.15,0,.25,0,.95,.03);
    for(const z of[-.15,.15])k.rbox(.92,.05,.06,C.WOODD,1.25,.5,.15+z,0,.25,0,.85,.012);
    k.rbox(.92,.07,.62,C.WOODD,1.25,.47,.15,0,.25,0,.9,.015);
    /* farol */
    k.cyl(.09,.1,.05,C.STEELD,-.98,.05,.22,0,0,0,10,.92);
    k.lathe(LAMP,9,C.GLAS,-.98,.06,.22,0,0,0,.95);
    k.cyl(.075,.085,.03,C.STEELD,-.98,.305,.22,0,0,0,9,.9);
    k.tor(.075,.012,C.STEELD,-.98,.34,.22,1.5708,0,0,4,10,.9);
  }else if(id==='forja_barricada_madera'){
    /* caballetes en X */
    for(const x of[-1.1,1.1]){
      k.rbox(.09,1.15,.09,C.WOOD,x,.52,.12,0,0,.32,.95,.015);
      k.rbox(.09,1.15,.09,C.WOODD,x,.52,-.12,0,0,-.32,.95,.015);
      k.rbox(.95,.09,.12,C.WOODD,x,1.0,0,0,0,0,.93,.015);
      k.rbox(.06,.06,.42,C.STEELD,x,.02,0,0,0,0,.9,.01);
    }
    /* tablones cruzados */
    k.rbox(3.25,.24,.06,C.WOOD,0,.55,.13,0,0,.07,.94,.02);
    k.rbox(3.25,.22,.06,C.WOODD,0,.92,-.13,0,0,-.09,.93,.02);
    k.rbox(3.1,.18,.05,C.WOOD,0,.2,.14,0,0,.03,.9,.02);
    for(const x of[-1.3,-.6,.6,1.3])k.sph(.022,C.STEELD,x,.55,.17,0,0,0,1,1,.5,.9);
    /* sacos de arena */
    for(const x of[-.85,0,.85]){k.rbox(.5,.2,.32,C.KHAKI,x,.1,.3,0,0,0,.95,.09);k.rbox(.46,.18,.3,C.CANV,x+.05,.28,.3,0,.08,0,.93,.09)}
    k.rbox(.48,.18,.3,C.KHAKI,.45,.45,.3,0,-.06,0,.93,.09);
  }else if(id==='forja_garita_madera'){
    k.rbox(1.6,.14,1.6,C.WOODD,0,.07,0,0,0,0,.95,.03);
    for(const x of[-.68,.68])for(const z of[-.68,.68])k.rbox(.1,2.2,.1,C.WOOD,x,1.18,z,0,0,0,.95,.02);
    for(const z of[-.69,.69]){for(let i=0;i<5;i++)k.rbox(1.3,.3,.06,i%2?C.WOOD:C.CANV,0,.36+i*.32,z,0,0,0,.94,.02)}
    for(const x of[-.69,.69]){for(let i=0;i<5;i++)k.rbox(.06,.3,1.3,i%2?C.CANV:C.WOOD,x,.36+i*.32,0,0,0,0,.94,.02)}
    /* puerta entreabierta y tronera */
    k.rbox(.62,1.15,.06,C.WOODD,.3,.7,.74,0,.35,0,.94,.02);
    k.rbox(.98,.06,.08,C.WOODD,0,1.32,.72,0,0,0,.9,.02);
    /* techo a cuatro aguas */
    k.cone(1.3,.72,C.CANV,0,2.62,0,0,0.7854,0,4,.95);
    k.sph(.06,C.STEELD,0,3.02,0,0,0,0,1,1,1,.9);
    /* farol interior */
    k.cyl(.06,.07,.04,C.STEELD,0,1.7,-.2,0,0,0,8,.9);
    k.lathe(LAMP,8,C.GLAS,0,1.72,-.2,0,0,0,.8);
  }
  return k.build();
}

/* ------------------------------------------------------------ piezas PIEZAS50 */
function regPiece(id,nombre,cat,hw,hd,h){
  if(!W.PIEZAS50||typeof W.PIEZAS50.reg!=='function')return;
  const p={id:id,nombre:nombre,cat:cat,origen:'v55.1 · AETHRION 3D FORGE (procedural)',
    params:{variante:[0],escala:[.8,1.3]},
    crear:function(x,z,ry,opts){
      opts=opts||{};ry=ry||0;
      const s=opts.escala>0?+opts.escala:1,y=opts.y||0;
      const g=new T.Group();g.name='forge_'+id;
      const geo=kitGeo('pz_'+id,()=>buildPiece(id));
      const m=new T.Mesh(geo,mats().c);m.name='fg_pz_'+id;m.userData.forge=1;g.add(m);
      g.position.set(x,y,z);g.rotation.y=ry;g.scale.setScalar(s);scene.add(g);
      const c=Math.cos(ry),sn=Math.sin(ry);
      const o={x:x,z:z,hw:(Math.abs(c)*hw+Math.abs(sn)*hd)*s,hd:(Math.abs(sn)*hw+Math.abs(c)*hd)*s,h:h*s};
      const ob=[o];
      try{obstB.push(o)}catch(e){}
      bump('arquitectura',tris(geo));VER.kits++;
      const r={id:id,g:g,ob:ob,cov:[],doors:[],x:x,z:z,ry:ry,escala:s,quitar:function(){
        if(g.parent)g.parent.remove(g);
        for(const q of ob){try{const i=obstB?obstB.indexOf(q):-1;if(i>=0)obstB.splice(i,1)}catch(e){}}
      }};
      return r;
    }};
  try{W.PIEZAS50.reg(p);F.piezas.push(id)}catch(e){}
}
[['forja_puesto_municion','Puesto de munición de campaña','utileria',1.15,.5,.6],
 ['forja_barricada_madera','Barricada de tablones y sacos','fortif',1.65,.36,1.15],
 ['forja_garita_madera','Garita de centinela','fortif',.85,.85,2.4]].forEach(function(a){regPiece(a[0],a[1],a[2],a[3],a[4],a[5])});

/* ------------------------------------------------------------ ganchos sobre los constructores globales */
function hook(name,after){
  let orig;
  try{orig=W[name]}catch(e){}
  if(typeof orig!=='function'){VER.miss.push(name);return false}
  const w=function(){
    const r=orig.apply(this,arguments);
    try{after(r,arguments,this)}catch(e){VER.errors++;if(VER.errs.length<6)VER.errs.push(name+': '+(e&&e.message||e))}
    return r;
  };
  w.__forge=1;
  try{W[name]=w}catch(e){VER.miss.push(name);return false}
  VER.hooks.push(name);
  return true;
}

/* --- soldados --- */
hook('mkSoldier',function(g,args){
  const o=args[0]||{};
  if(!g||!g.userData||!g.userData.b||!g.userData.ch)return;
  if(g.userData.__fgSold||o.noForge)return;
  g.userData.__fgSold=1;
  const rn=rng((seq++*2654435761^((o.coat||0)*31)^((o.hatC||0)*17))>>>0);rn();
  const v=o.officer?0:Math.floor(rn()*3);
  const m=kitMesh('sold_belt_'+v,()=>buildSoldierBelt(v),'c',g.userData.b);
  bump('soldado',tris(m.geometry));
});

/* --- enemigos que v55 no vistió --- */
const EN_FORGE={sol:1,plaga:1,custodio:1,mago:1,trasgo:1,boss:1,mecha:1};
hook('spawnE',function(e,args){
  const t=(e&&e.type)||args[0];
  if(!e||!e.g||!e.g.userData||!e.g.userData.ch||!EN_FORGE[t])return;
  const u=e.g.userData;
  if(u.__fgE)return;
  u.__fgE=1;
  ownMats(e.g);
  const m=kitMesh('en_'+t,()=>buildEnemyKit(t),'c',u.ch);
  m.position.y=-.15;
  /* material propio del kit para que el tinte de ira no se propague a otros enemigos */
  try{m.material=m.material.clone();m.material.name='forge_en_'+t}catch(err){}
  bump('enemigo',tris(m.geometry));
});

/* --- armas de mundo --- */
hook('mkRifle',function(w){if(!w||!w.isObject3D||w.userData.__fg)return;w.userData.__fg=1;const m=kitMesh('arma_rifle',()=>buildWeaponKit('rifle'),'m',w);bump('arma',tris(m.geometry))});
hook('mkSMG',function(w){if(!w||!w.isObject3D||w.userData.__fg)return;w.userData.__fg=1;const m=kitMesh('arma_smg',()=>buildWeaponKit('smg'),'m',w);bump('arma',tris(m.geometry))});
hook('mkShotgun',function(w){if(!w||!w.isObject3D||w.userData.__fg)return;w.userData.__fg=1;const m=kitMesh('arma_shotgun',()=>buildWeaponKit('shotgun'),'m',w);bump('arma',tris(m.geometry))});
hook('mkGun',function(m,args){
  if(!m||!m.isObject3D||m.userData.__fg)return;
  const kind=String(args[0]||'rifle').toLowerCase();
  const map={rifle:'gun_rifle',carb:'gun_carb',mg:'gun_mg',c96:'gun_c96'};
  const k=map[kind];if(!k)return;
  m.userData.__fg=1;
  const d=kitMesh('arma_'+k,()=>buildWeaponKit(k),'m',m);
  bump('arma',tris(d.geometry));
});

/* --- vehículos --- */
hook('mkVeh',function(g,args){
  if(!g||!g.isObject3D||g.userData.__fg)return;g.userData.__fg=1;
  const k='veh_'+(String(args[0]==='tank'?'tank':args[0]==='truck'?'truck':'armored'));
  const m=kitMesh(k,()=>buildVehicleKit(k),'c',g);bump('vehiculo',tris(m.geometry));
});
hook('mkTruck16',function(g){if(!g||!g.isObject3D||g.userData.__fg)return;g.userData.__fg=1;const m=kitMesh('veh_truck16',buildTruck16Kit,'c',g);bump('vehiculo',tris(m.geometry))});
hook('mkTank16',function(g){if(!g||!g.isObject3D||g.userData.__fg)return;g.userData.__fg=1;const m=kitMesh('veh_tank16',buildTank16Kit,'c',g);bump('vehiculo',tris(m.geometry))});
hook('mkSdKfz250',function(g){if(!g||!g.isObject3D||g.userData.__fg)return;g.userData.__fg=1;const m=kitMesh('veh_sdkfz250',build250Kit,'c',g);bump('vehiculo',tris(m.geometry))});

/* --- nivel 2: piezas nuevas del catálogo --- */
try{
  if(typeof W.buildL2==='function'){
    const _b2=W.buildL2;let put=false;
    W.buildL2=function(){
      _b2.apply(this,arguments);
      if(put)return;put=true;
      try{
        const X=2000,PZ=W.PIEZAS50&&W.PIEZAS50.byId;
        if(!PZ)return;
        if(PZ.forja_puesto_municion)PZ.forja_puesto_municion.crear(X-9,4.5,.35,{});
        if(PZ.forja_garita_madera)PZ.forja_garita_madera.crear(X+10,6.5,-.45,{});
        if(PZ.forja_barricada_madera)PZ.forja_barricada_madera.crear(X+4.5,7.5,-.12,{});
      }catch(e){VER.errors++;VER.errs.push('buildL2: '+(e&&e.message||e))}
    };
  }
}catch(e){}

/* ------------------------------------------------------------ verificación: selfTest y audit */
function checkGeo(key,geo){
  const ok={name:key,tris:Math.round(tris(geo)),verts:geo.attributes.position?geo.attributes.position.count:0,ok:false,why:''};
  const A=geo.attributes;
  if(!A.position||!A.normal||!A.uv||!A.color){ok.why='atributos';return ok}
  const P=A.position.array,N=A.normal.array;
  let bad=0;
  for(let i=0;i<P.length;i++)if(!isFinite(P[i]))bad++;
  for(let i=0;i<N.length;i++)if(!isFinite(N[i]))bad++;
  if(bad){ok.why='NaN';return ok}
  const bb=geo.boundingBox;
  const sx=bb.max.x-bb.min.x,sy=bb.max.y-bb.min.y,sz=bb.max.z-bb.min.z;
  if(!(isFinite(sx)&&isFinite(sy)&&isFinite(sz))||sx+sy+sz<.05){ok.why='bbox';return ok}
  ok.dims=[+sx.toFixed(2),+sy.toFixed(2),+sz.toFixed(2)];
  ok.tris>=12&&(ok.ok=true);
  return ok;
}
F.selfTest=function(){
  mats();
  const items=[
    ['sold_belt_0',()=>buildSoldierBelt(0)],['sold_belt_1',()=>buildSoldierBelt(1)],['sold_belt_2',()=>buildSoldierBelt(2)],
    ['en_sol',()=>buildEnemyKit('sol')],['en_plaga',()=>buildEnemyKit('plaga')],['en_custodio',()=>buildEnemyKit('custodio')],
    ['en_mago',()=>buildEnemyKit('mago')],['en_trasgo',()=>buildEnemyKit('trasgo')],['en_boss',()=>buildEnemyKit('boss')],['en_mecha',()=>buildEnemyKit('mecha')],
    ['arma_rifle',()=>buildWeaponKit('rifle')],['arma_smg',()=>buildWeaponKit('smg')],['arma_shotgun',()=>buildWeaponKit('shotgun')],
    ['arma_gun_rifle',()=>buildWeaponKit('gun_rifle')],['arma_gun_carb',()=>buildWeaponKit('gun_carb')],['arma_gun_mg',()=>buildWeaponKit('gun_mg')],
    ['veh_tank',()=>buildVehicleKit('veh_tank')],['veh_truck',()=>buildVehicleKit('veh_truck')],['veh_armored',()=>buildVehicleKit('veh_armored')],
    ['veh_truck16',buildTruck16Kit],['veh_tank16',buildTank16Kit],['veh_sdkfz250',build250Kit],
    ['pz_forja_puesto_municion',()=>buildPiece('forja_puesto_municion')],['pz_forja_barricada_madera',()=>buildPiece('forja_barricada_madera')],['pz_forja_garita_madera',()=>buildPiece('forja_garita_madera')]
  ];
  const checks=[],lines=[];let pass=true;
  for(const it of items){
    let geo=null,err='';
    try{geo=kitGeo(it[0],it[1])}catch(e){err=String(e&&e.message||e)}
    if(!geo){checks.push({name:it[0],ok:false,why:err});pass=false;lines.push('FAIL '+it[0]+' '+err);continue}
    const c=checkGeo(it[0],geo);checks.push(c);
    if(!c.ok)pass=false;
    lines.push((c.ok?'OK ':'FAIL ')+it[0]+' tris='+c.tris+' verts='+c.verts+(c.dims?' dims='+c.dims.join('x'):'')+(c.why?' ('+c.why+')':''));
  }
  return {pass:pass,total:checks.length,failed:checks.filter(c=>!c.ok).length,checks:checks,lines:lines};
};
F.audit=function(){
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
    'AETHRION 3D FORGE '+VER.version+' (build '+VER.build+')',
    'ganchos: '+(VER.hooks.length?VER.hooks.join(', '):'(ninguno)')+(VER.miss.length?' | faltan: '+VER.miss.join(', '):''),
    'kits colocados: '+VER.kits+' | tris agregados: '+Math.round(VER.tris),
    'por familia: soldado '+(VER.byFam.soldado||0)+' ('+Math.round(VER.trisFam.soldado||0)+' tris) · enemigo '+(VER.byFam.enemigo||0)+' ('+Math.round(VER.trisFam.enemigo||0)+') · arma '+(VER.byFam.arma||0)+' ('+Math.round(VER.trisFam.arma||0)+') · vehiculo '+(VER.byFam.vehiculo||0)+' ('+Math.round(VER.trisFam.vehiculo||0)+') · arquitectura '+(VER.byFam.arquitectura||0)+' ('+Math.round(VER.trisFam.arquitectura||0)+')',
    'materiales FORGE: '+VER.mats+' | geometrias cacheadas: '+GC.size+'+'+KG.size,
    'mallas forge en escena: '+sceneForge+' | NaN: '+bad,
    'errores: '+VER.errors+(VER.errs.length?' → '+VER.errs.join(' ; '):''),
    'piezas PIEZAS50: '+(F.piezas.length?F.piezas.join(', '):'(ninguna)')
  ];
  return {ok:bad===0&&VER.errors===0&&VER.miss.length===0,lines:lines,value:{version:VER.version,hooks:VER.hooks.slice(),miss:VER.miss.slice(),kits:VER.kits,tris:Math.round(VER.tris),byFam:VER.byFam,trisFam:VER.trisFam,sceneForge:sceneForge,bad:bad,errors:VER.errors,errs:VER.errs.slice(),geoMet:GC.size,geoKit:KG.size,mats:VER.mats,piezas:F.piezas.slice()}};
};

/* ------------------------------------------------------------ consola MRAE: forge / forgeaudit / forgetest */
try{
  const MC=W.MRAE&&W.MRAE.Console;
  if(MC&&typeof MC.exec==='function'&&!MC.__forgeHook){
    const _ex=MC.exec;
    MC.exec=function(line){
      const s=String(line||'').trim(),cmd=s.split(/\s+/)[0].toLowerCase();
      if(cmd==='forge'||cmd==='forgeaudit'){
        const a=F.audit();return {ok:a.ok,lines:a.lines,value:a.value};
      }
      if(cmd==='forgetest'){
        const r=F.selfTest();return {ok:r.pass,lines:r.lines,value:r};
      }
      return _ex.apply(this,arguments);
    };
    MC.__forgeHook=1;
  }
}catch(e){}

/* ------------------------------------------------------------ API interna para capas posteriores (v55.2 · nivel 17) */
F._={K:K,kitGeo:kitGeo,kitMesh:kitMesh,mats:mats,C:C,tris:tris,bump:bump,VER:VER,rbox:rbox,gbox:gbox,gcyl:gcyl,gsph:gsph,gcone:gcone,gtor:gtor,glathe:glathe,gtube:gtube,nonIdx:nonIdx};
})();
