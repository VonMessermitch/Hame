/* ===== v55 · x_enemigos_v55 · mejora aditiva de enemigos (Agente C · Personajes y armas) =====
   Sigue las reglas del agente de modelado:
   - Reutiliza los constructores existentes human()/decorEnemy()/PB/pBox/pa/pbMesh (sin esqueleto nuevo).
   - Material propio por enemigo: clona los materiales compartidos al nacer, así el frenesí
     berserker (que tiñe materiales) ya no cambia a los demás enemigos.
   - Silueta por rol con equipo pegado a las articulaciones y variación anti-clones.
   Capa aditiva: envuelve spawnE. No toca IA, vida, esqueleto ni colisiones. */
(function(){
'use strict';
const G=window;
if(G.__ENEMIGOS_V55__)return;
if(typeof spawnE!=='function'||typeof PB!=='function'||typeof pBox!=='function'||typeof pbMesh!=='function')return;
G.__ENEMIGOS_V55__=true;
const T=G.THREE;
if(!T)return;
const VER={version:'1.0.0',n:0,byType:{},ownMat:0};
const BONE=0xd8d0b0,BONED=0xa89a80,RUST=0x7a4a2a,LEA=0x4a3220,LEAD=0x3a2618,IRON=0x42464a,IRONL=0x555b5d,DARK=0x25282a;
let seq=1;
/* PRNG mulberry32: el estado inicial se mezcla para que dos enemigos seguidos no repitan variante */
function rng(seed){let a=(seed>>>0)||1;a^=a>>>16;a=Math.imul(a,0x7feb352d);a^=a>>>15;a=Math.imul(a,0x846ca68b);a^=a>>>16;return function(){a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function ownMat(e){
 try{
  const g=e.g,u=g.userData;if(u.__en55mat)return;u.__en55mat=1;
  const cache=new Map();
  g.traverse(o=>{
   if(!o.isMesh||!o.material)return;
   if(Array.isArray(o.material)){o.material=o.material.map(m=>{let c=cache.get(m);if(!c){c=m.clone();cache.set(m,c)}return c});return}
   const m=o.material;
   if(!m||m.isMeshBasicMaterial||m.transparent||!m.clone)return;
   let c=cache.get(m);if(!c){c=m.clone();cache.set(m,c)}
   o.material=c;
  });
  if(u.em16&&cache.has(u.em16))u.em16=cache.get(u.em16);
  VER.ownMat++;
 }catch(err){}
}
function emOf(e){const u=e.g.userData;return u.em16||(u.em16=(typeof VCM!=='undefined'&&VCM)?VCM.clone():new T.MeshLambertMaterial({vertexColors:true}))}
function addPB(e,joint,pb){if(!joint||!pb||!pb.L.length)return null;try{const m=pbMesh(pb,joint,emOf(e));if(m)m.userData.en55=1;return m}catch(err){return null}}

/* --- orcoE · escopetero: bandolera con cartuchos, hombrera con pinchos, casco de cuero/hierro, polainas --- */
function gearE(e,u,v){
 const ch=u.ch,hd=u.hd;
 {const q=PB();
  pBox(q,.075,.8,.035,LEAD,0,.36,.24,0,0,-.72);
  for(let i=0;i<6;i++){const t=i/5,x=-.25+.5*t,y=.62-.48*t;
   pBox(q,.045,.095,.045,0xb8402a,x,y,.262,0,0,-.72);
   pBox(q,.03,.02,.03,0xd8b060,x,y-.03,.29,0,0,-.72)}
  pBox(q,.2,.22,.14,LEA,-v.side*.34,.16,.1,0,0,v.side*.08);
  pBox(q,.21,.06,.15,LEAD,-v.side*.34,.26,.1);
  addPB(e,ch,q);}
 {const q=PB(),s=v.side;
  pBox(q,.3,.14,.34,IRONL,s*.5,.72,0,0,0,s*.2);
  pBox(q,.34,.06,.38,RUST,s*.5,.78,0,0,0,s*.2);
  for(let i=0;i<2;i++)pa(q,gCone(.035,.18,5),BONE,s*(.5+.02*i),.9,-.1+i*.18,0,0,s*.15);
  addPB(e,ch,q);}
 if(v.helm===2){const q=PB();
  pBox(q,.46,.16,.46,LEA,0,.44,-.02);pBox(q,.44,.3,.05,LEA,0,.28,-.2);pBox(q,.48,.05,.48,LEAD,0,.37,-.01);
  pBox(q,.06,.07,.05,BONE,v.side*.14,.38,.235);
  addPB(e,hd,q);
 }else{const q=PB();
  pBox(q,.4,.09,.4,IRONL,0,.44,-.02);pBox(q,.44,.04,.44,IRON,0,.39,-.02);
  for(const s of[-1,1])pBox(q,.035,.05,.035,BONE,s*.14,.49,.16);
  addPB(e,hd,q);}
 for(const leg of[u.l1,u.l2]){const q=PB();
  pBox(q,.28,.1,.31,LEAD,0,-.86,0);
  pBox(q,.05,.22,.05,LEA,0,-.74,.15,0,0,.5);
  addPB(e,leg,q);}
 {const q=PB();pBox(q,.22,.09,.25,LEA,0,-.2,0);pa(q,gCone(.03,.13,4),BONE,0,-.2,.14,Math.PI/2);pBox(q,.06,.03,.15,v.paint,0,-.12,.11);pBox(q,.04,.03,.14,v.paint,0,.0,.105);addPB(e,u.aR,q);}
}
/* --- orcoH · hachero: yelmo con cuernos, coraza con tachas, falda de tiras, hombreras dobles --- */
function gearH(e,u,v){
 const ch=u.ch,hd=u.hd,b=u.b;
 {const q=PB();
  pBox(q,.5,.2,.5,IRON,0,.44,-.02);pBox(q,.52,.06,.52,IRONL,0,.36,-.01);
  if(v.helm!==0)pBox(q,.06,.24,.44,RUST,0,.56,-.02);
  else for(let i=0;i<3;i++)pa(q,gCone(.035,.16,4),BONE,0,.55,-.16+i*.16,0,0,0);
  for(const s of[-1,1])pa(q,gCone(.06,.36,6),BONED,s*.27,.56,-.02,0,0,-s*.85);
  if(v.helm===2){for(const s of[-1,1])pBox(q,.05,.24,.24,RUST,s*.27,.3,.02)}
  pBox(q,.2,.1,.05,DARK,0,.22,.24);
  addPB(e,hd,q);}
 {const q=PB();
  pBox(q,.5,.34,.08,IRONL,0,.4,.25);pBox(q,.12,.36,.04,IRON,0,.4,.3);
  for(const s of[-1,1]){pBox(q,.1,.34,.08,IRONL,s*.34,.4,.2,0,0,s*.25);
   for(let i=0;i<3;i++)pBox(q,.035,.035,.03,BONE,s*.12,.28+i*.12,.31)}
  pa(q,gSph(.05,6,5),BONE,0,.2,.3);
  addPB(e,ch,q);}
 {const q=PB();
  for(const s of[-1,1]){pBox(q,.16,.3,.05,LEA,s*.2,-.04,.21,0,0,s*.12);pBox(q,.14,.26,.05,LEAD,s*.26,-.02,-.2,0,0,-s*.12)}
  pBox(q,.28,.12,.32,IRONL,0,.02,0);
  if(v.trophy)pa(q,gSph(.07,6,5),BONED,v.side*.22,.12,.23);
  addPB(e,b,q);}
 {const q=PB();
  for(const s of[-1,1]){pBox(q,.34,.16,.4,IRON,s*.48,.74,0,0,0,s*.2);
   for(let i=0;i<2;i++)pa(q,gCone(.04,.2,5),BONE,s*(.46+(i%2)*.05),.92,-.12+i*.24,0,0,s*.2)}
  addPB(e,ch,q);}
 {const q=PB();pBox(q,.22,.09,.24,RUST,0,-.22,0);pa(q,gCone(.028,.15,4),BONE,0,-.22,.16,Math.PI/2);pBox(q,.06,.03,.15,v.paint,0,-.13,.115);addPB(e,u.aR,q);}
}
/* --- granadero · acorazado: visera de hierro, peto con granadas, cinturón de granadas, hombreras enormes --- */
function gearG(e,u,v){
 const ch=u.ch,hd=u.hd,b=u.b;
 {const q=PB();
  pBox(q,.52,.22,.52,IRON,0,.44,-.02);pBox(q,.54,.07,.54,DARK,0,.35,-.01);
  pBox(q,.34,.12,.06,IRONL,0,.2,.25);
  for(const s of[-1,1])pBox(q,.08,.05,.04,DARK,s*.09,.22,.285);
  if(v.helm!==2)pa(q,gCone(.07,.3,5),RUST,0,.62,-.04);
  addPB(e,hd,q);}
 {const q=PB();
  pBox(q,.56,.36,.09,IRONL,0,.4,.255);pBox(q,.5,.1,.1,RUST,0,.56,.25);pBox(q,.05,.24,.025,v.paint,v.side*.2,.4,.305);
  for(const s of[-1,1]){pa(q,gSph(.075,6,5),0x2e3a1e,s*.16,.3,.31);pBox(q,.03,.04,.03,0x9a9a8a,s*.16,.38,.31)}
  addPB(e,ch,q);}
 {const q=PB();
  for(let i=0;i<4;i++){const x=-.3+i*.2,z=(i%2?.2:-.2);pa(q,gSph(.07,6,5),0x2a3a1e,x,.06,z);pBox(q,.04,.07,.04,0x9a9a8a,x,.14,z)}
  for(const s of[-1,1])pBox(q,.18,.3,.06,IRONL,s*.28,-.04,0,0,0,s*.1);
  addPB(e,b,q);}
 {const q=PB();
  for(const s of[-1,1]){pBox(q,.4,.2,.44,IRON,s*.5,.76,0,0,0,s*.18);pBox(q,.44,.07,.48,RUST,s*.5,.9,0,0,0,s*.18);
   for(let i=0;i<3;i++)pa(q,gCone(.045,.2,5),BONE,s*(.38+i*.1),1.0,0,0,0,s*.1)}
  addPB(e,ch,q);}
 for(const k of[u.k1,u.k2]){const q=PB();pBox(q,.26,.16,.3,IRONL,0,-.14,0);addPB(e,k,q)}
}
const _spawnE=spawnE;
spawnE=function(type,x,z){
 const e=_spawnE.apply(this,arguments);
 try{
  if(e&&e.g&&e.g.userData){
   const t=e.type||type;
   ownMat(e);
   if(t==='orcoE'||t==='orcoH'||t==='granadero'){
    const u=e.g.userData;
    if(!u.__en55){
     u.__en55=1;
     const rn=rng(((Math.floor((x+9000)*131)+Math.floor((z+9000)*577))^(seq++*2654435761))>>>0);rn();rn();
     const v={side:rn()<.5?-1:1,paint:[0x8a1a14,0x2a3a7a,0x1a1a1a,0xd8d0b0][Math.floor(rn()*4)],helm:Math.floor(rn()*3),trophy:rn()<.55};
     u.__en55v=v;
     if(t==='orcoE')gearE(e,u,v);
     else if(t==='orcoH')gearH(e,u,v);
     else gearG(e,u,v);
     VER.n++;VER.byType[t]=(VER.byType[t]||0)+1;
    }
   }
  }
 }catch(err){}
 return e;
};
G.ENEMIGOS55=VER;
})();
