/* =====================================================================
   muralla_ia.js · IA de murallas (escaleras + adarve + parapetos)
   Reutilizable para cualquier mapa que exponga el contrato (coordenadas LOCALES, x real = ox + x):
     VARN18 = { escaleras:[{id,pie:[x,z],cima:[x,y,z],muro}], adarve:[{a:[x,y,z],b:[x,y,z]}],
                parapetos:[{x,y,z,f,lado:'ext'|'int'}] }          (y = cota de los pies; f = rumbo atan2(dx,dz))
   API global MURALLA_IA:
     use(adaptador)        registra el adaptador del nivel (ver mkN18 abajo)
     assign(u,'ally'|'foe',{ref,lado,maxD})   reserva un parapeto y manda a la unidad (pie de escalera -> cola ->
                                              sube -> adarve -> parapeto). Devuelve false si no hay contrato/parapeto libre.
     recall(u)             la unidad baja y vuelve a su IA normal
     drop(u,motivo) / clear()   libera reservas (muerte, cambio de fase)
     update(dt)            un paso por cuadro (barato: solo mueve/clava; decisiones cada 0,3 s y 1,5 s)
     qa()                  estado para pruebas   ·   dbg: contadores y ms de lógica
   Un adaptador implementa: active() ox() contract() ground(x,z) pos(u) valid(u,side) paused(u,side)
     ref(u,side) threat(u,side) goto(u,side,x,z,sp) stop(u,side) take(u,side) give(u,side) fire(u,dt) face(u,f) pose(u,a)
     vis(x,z) maxUnits
   Estados de la unidad (u.mur.st): go -> queue -> up -> walk -> post -> (back -> down -> fin)
   ===================================================================== */
(function(){
if(window.MURALLA_IA)return;
const hyp=Math.hypot,rnd=Math.random;
const M=window.MURALLA_IA={version:'1.0',AD:null,units:[],G:null,T:0,cl:0,
 cfg:{climb:2.1,down:2.5,walk:2.7,gap:2.3,maxOcc:3,maxD:150,slow:.3,chk:1.5,flankT:6,dropWait:70},
 dbg:{assign:0,fail:0,posts:0,climbs:0,descents:0,released:0,drops:0,dead:0,tele:0,reloc:0,ms:0,msMax:0,n:0,routes:0}};
M.use=function(ad){M.AD=ad;M.G=null};
/* ------------------------------ geometría ------------------------------ */
function build(){const AD=M.AD;if(!AD)return null;const C=AD.contract();if(!C||!C.escaleras||!C.parapetos||!C.escaleras.length||!C.parapetos.length)return null;
 const sig=C.escaleras.length+'|'+C.parapetos.length+'|'+(C.adarve?C.adarve.length:0);if(M.G&&M.G.C===C&&M.G.sig===sig)return M.G;
 const ox=AD.ox(),dy=AD.postDY||0,G={C,sig,ox,stairs:[],par:[],nodes:[],adj:[],seg:[],rc:new Map()};
 for(const e of C.escaleras){if(!e||!e.pie||!e.cima)continue;const fx=e.pie[0]+ox,fz=e.pie[1],fy=AD.ground(fx,fz),cx=e.cima[0]+ox,cy=e.cima[1],cz=e.cima[2],dx=cx-fx,dz=cz-fz,dh=hyp(dx,dz)||1;
  G.stairs.push({id:e.id,muro:e.muro,fx,fz,fy,cx,cy,cz,dx:dx/dh,dz:dz/dh,L:hyp(dx,cy-fy,dz)||1,occ:[],q:[],hold:'',holdT:-99})}
 C.parapetos.forEach((p,i)=>G.par.push({i,x:p.x+ox,y:p.y+dy,z:p.z,f:p.f||0,lado:p.lado,res:null}));
 const nd=(x,y,z)=>{for(let i=0;i<G.nodes.length;i++){const n=G.nodes[i];if(Math.abs(n[0]-x)<1.2&&Math.abs(n[2]-z)<1.2&&Math.abs(n[1]-y)<1.5)return i}G.nodes.push([x,y,z]);G.adj.push([]);return G.nodes.length-1};
 for(const s of C.adarve||[]){const a=s&&s.a,b=s&&s.b;if(!a||!b)continue;const ia=nd(a[0]+ox,a[1],a[2]),ib=nd(b[0]+ox,b[1],b[2]);G.seg.push({ax:a[0]+ox,ay:a[1],az:a[2],bx:b[0]+ox,by:b[1],bz:b[2],ia,ib});
  if(ia!==ib){const w=hyp(a[0]-b[0],a[1]-b[1],a[2]-b[2]);G.adj[ia].push([ib,w]);G.adj[ib].push([ia,w])}}
 M.G=G;return G}
function nearSeg(G,x,y,z){let best=null,bd=1e18;for(const s of G.seg){const abx=s.bx-s.ax,aby=s.by-s.ay,abz=s.bz-s.az,L2=abx*abx+aby*aby+abz*abz||1e-6;let t=((x-s.ax)*abx+(y-s.ay)*aby+(z-s.az)*abz)/L2;t=t<0?0:t>1?1:t;
  const px=s.ax+abx*t,py=s.ay+aby*t,pz=s.az+abz*t,d=(px-x)*(px-x)+(py-y)*(py-y)*4+(pz-z)*(pz-z);if(d<bd){bd=d;best={s,x:px,y:py,z:pz,d:Math.sqrt(d)}}}return best}
const d3=(p,q)=>hyp(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
/* ruta a pie por el adarve entre dos puntos 3D (Dijkstra sobre un grafo chico; se cachea por par escalera-parapeto) */
function route(G,a,b){M.dbg.routes++;if(!G.seg.length)return[a,b];const A=nearSeg(G,a[0],a[1],a[2]),B=nearSeg(G,b[0],b[1],b[2]);if(!A||!B||A.d>14||B.d>14)return null;
 const out=[a,[A.x,A.y,A.z]];
 if(A.s===B.s){out.push([B.x,B.y,B.z],b);return out}
 const V=G.nodes.length,D=new Array(V).fill(1e18),pv=new Array(V).fill(-1),dn=new Array(V).fill(false),ap=[A.x,A.y,A.z],bp=[B.x,B.y,B.z];
 D[A.s.ia]=d3(ap,G.nodes[A.s.ia]);D[A.s.ib]=Math.min(D[A.s.ib],d3(ap,G.nodes[A.s.ib]));
 for(;;){let u=-1,bd=1e18;for(let i=0;i<V;i++)if(!dn[i]&&D[i]<bd){bd=D[i];u=i}if(u<0)break;dn[u]=true;for(const w of G.adj[u])if(D[u]+w[1]<D[w[0]]){D[w[0]]=D[u]+w[1];pv[w[0]]=u}}
 let be=-1,bc=1e18;for(const k of[B.s.ia,B.s.ib]){const c=D[k]+d3(G.nodes[k],bp);if(c<bc){bc=c;be=k}}if(be<0||bc>=1e17)return null;
 const path=[];for(let k=be;k>=0;k=pv[k])path.push(G.nodes[k]);path.reverse();for(const n of path)out.push(n);out.push(bp,b);
 const r=[out[0]];for(let i=1;i<out.length;i++)if(d3(out[i],r[r.length-1])>.25)r.push(out[i]);if(r.length<2)r.push(b);return r}
const rlen=r=>{let s=0;for(let i=1;i<r.length;i++)s+=d3(r[i-1],r[i]);return s};
function stairRoute(G,si,par){const k=si+'|'+par.i;if(G.rc.has(k))return G.rc.get(k);const S=G.stairs[si],r=route(G,[S.cx,S.cy,S.cz],[par.x,par.y,par.z]);G.rc.set(k,r);return r}
/* ------------------------------ elección de parapeto ------------------------------ */
function pick(u,side,o){const G=M.G||build();if(!G)return null;const AD=M.AD,p=AD.pos(u),ref=o.ref||AD.ref(u,side)||[p.x,p.z-40],cand=[];
 for(const q of G.par){if(q.res&&q.res!==u)continue;if(o.lado&&q.lado!==o.lado)continue;const dx=ref[0]-q.x,dz=ref[1]-q.z,d=hyp(dx,dz)||1;if(d>(o.maxD||M.cfg.maxD))continue;
  const fd=(dx*Math.sin(q.f)+dz*Math.cos(q.f))/d;if(fd<(o.minDot===undefined?-.1:o.minDot))continue;
  cand.push({q,sc:d*.3-fd*45+(o.near?hyp(p.x-q.x,p.z-q.z)*.6:0)+rnd()*10+(d<10?30:0)})}
 cand.sort((a,b)=>a.sc-b.sc);let best=null;
 for(const c of cand.slice(0,4)){
  if(o.near){const r=route(G,[p.x,p.y,p.z],[c.q.x,c.q.y,c.q.z]);if(r){const sc=c.sc+rlen(r)*.2;if(!best||sc<best.sc)best={q:c.q,si:-1,route:r,sc}}continue}
  const sts=G.stairs.map((s,i)=>({i,e:hyp(p.x-s.fx,p.z-s.fz)+hyp(s.cx-c.q.x,s.cz-c.q.z)+Math.abs(s.cy-c.q.y)})).sort((a,b)=>a.e-b.e).slice(0,2);
  for(const t of sts){const r=stairRoute(G,t.i,c.q);if(!r)continue;const sc=c.sc+(t.e+rlen(r))*.18;if(!best||sc<best.sc)best={q:c.q,si:t.i,route:r,sc}}}
 return best}
/* ------------------------------ asignación ------------------------------ */
M.assign=function(u,side,o){o=o||{};const AD=M.AD;if(!AD||!AD.active||!u||(u.mur&&u.mur.st))return false;const G=build();if(!G){M.dbg.fail++;return false}
 if(M.units.length>=(AD.maxUnits||14)){M.dbg.fail++;return false}
 const b=pick(u,side,o);if(!b){M.dbg.fail++;return false}
 b.q.res=u;const S=G.stairs[b.si];u.mur={side,pi:b.q.i,si:b.si,st:'go',wt:0,goT:0,gt:0,ct:rnd()*1.5,route:b.route,ri:1,s:0,ph:'duck',pt:.6+rnd(),flank:0,idle:0,seen:0,slot:-1,t0:M.T};
 M.units.push(u);AD.take(u,side);M.dbg.assign++;return true};
function release(G,u,m){if(m.pi>=0&&G.par[m.pi]&&G.par[m.pi].res===u)G.par[m.pi].res=null;m.pi=-1;const S=G.stairs[m.si];if(S){let i=S.q.indexOf(u);if(i>=0)S.q.splice(i,1);i=S.occ.indexOf(u);if(i>=0)S.occ.splice(i,1)}}
M.drop=function(u,why){const G=M.G;if(!u||!u.mur)return;const m=u.mur;if(G)release(G,u,m);const i=M.units.indexOf(u);if(i>=0)M.units.splice(i,1);
 if(why!=='dead'&&why!=='gone'&&M.AD){try{M.AD.give(u,m.side)}catch(e){}M.dbg.released++}else if(why==='dead')M.dbg.dead++;else M.dbg.drops++;m.st='';u.mur=null};
M.clear=function(){for(const u of M.units.slice())M.drop(u,'gone');M.units.length=0;M.G=null;M.dbg.n=0};
M.recall=function(u){const m=u&&u.mur;if(!m||m.st==='back'||m.st==='down')return false;return recall(u,m,'ext',null)};
/* ------------------------------ escaleras (turnos) ------------------------------ */
function canEnter(S,dir){if(S.hold&&S.hold!==dir&&M.T-S.holdT<12)return false;if(S.occ.length>=M.cfg.maxOcc)return false;
 for(const o of S.occ){const om=o.mur;if(!om||om.st!==dir)return false;if(dir==='up'?om.s<M.cfg.gap:S.L-om.s<M.cfg.gap)return false}return true}
function stairPos(S,s,out){if(s<0){out[0]=S.fx+S.dx*s;out[1]=S.fy;out[2]=S.fz+S.dz*s;return out}const f=Math.min(1,s/S.L);out[0]=S.fx+(S.cx-S.fx)*f;out[1]=S.fy+(S.cy-S.fy)*f;out[2]=S.fz+(S.cz-S.fz)*f;return out}
const TMP=[0,0,0];
/* ------------------------------ paso por unidad ------------------------------ */
function move3(u,p,tx,ty,tz,sp,dt){const dx=tx-p.x,dy=ty-p.y,dz=tz-p.z,d=hyp(dx,dy,dz);if(d<1e-4)return 0;const st=sp*dt;const k=d<=st?1:st/d;p.x+=dx*k;p.y+=dy*k;p.z+=dz*k;const h=hyp(dx,dz);if(h>.05){const yw=Math.atan2(dx,dz);u.g.rotation.y=yw;u.f=yw;u.vx=dx/h*sp*(h/d);u.vz=dz/h*sp*(h/d)}return d-st}
function step(u,m,dt,slow,chk){const AD=M.AD,G=M.G,S=G.stairs[m.si],par=m.pi>=0?G.par[m.pi]:null,p=AD.pos(u),side=m.side;
 if(AD.paused(u,side)){/* herido: libera la cola y la escalera para que no bloquee a los demás */if(!m.pz){m.pz=1;const i=S.q.indexOf(u);if(i>=0)S.q.splice(i,1);const j=S.occ.indexOf(u);if(j>=0)S.occ.splice(j,1)}return}
 if(m.pz){m.pz=0;if(m.st==='queue')m.st='go';else if(m.st==='up'||m.st==='down'||m.st==='waitdown'){if(m.st!=='waitdown')S.occ.push(u)}}
 const hold=()=>{AD.hold(u,side,p)};
 switch(m.st){
 case'go':{m.goT+=dt;m.gt-=dt;const k=S.q.length,sx=S.fx-S.dx*(1.7+1.1*k),sz=S.fz-S.dz*(1.7+1.1*k);
  if(m.gt<=0){m.gt=1.2;AD.goto(u,side,sx,sz,5.2)}
  const g=AD.ground(p.x,p.z);p.y+=(g-p.y)*Math.min(1,dt*8);
  if(hyp(p.x-S.fx,p.z-S.fz)<3.4||hyp(p.x-sx,p.z-sz)<1.7){AD.stop(u,side);S.q.push(u);m.st='queue';m.wt=0;m.gt=0;break}
  if(m.goT>35&&slow){if(!AD.vis(p.x,p.z)){p.set(S.fx-S.dx*2.2,AD.ground(S.fx,S.fz),S.fz-S.dz*2.2);AD.stop(u,side);M.dbg.tele++;m.goT=0}else if(m.goT>80)M.drop(u,'timeout')}
  break}
 case'queue':{m.wt+=dt;m.gt-=dt;const k=S.q.indexOf(u);if(k<0){m.st='go';break}
  const sx=S.fx-S.dx*(1.7+1.1*k),sz=S.fz-S.dz*(1.7+1.1*k),d=hyp(p.x-sx,p.z-sz);const g=AD.ground(p.x,p.z);p.y+=(g-p.y)*Math.min(1,dt*8);
  if(d>.9){if(m.gt<=0){m.gt=1;AD.goto(u,side,sx,sz,3.4)}}else{AD.stop(u,side);const yw=Math.atan2(S.dx,S.dz);u.g.rotation.y=yw;u.f=yw;hold()}
  if(k===0&&hyp(p.x-S.fx,p.z-S.fz)<4.2){if(canEnter(S,'up')){S.q.shift();S.occ.push(u);m.st='up';m.s=-Math.min(3,hyp(p.x-S.fx,p.z-S.fz));m.wt=0;M.dbg.climbs++}else if(m.wt>6){S.hold='up';S.holdT=M.T}}
  if(m.wt>M.cfg.dropWait&&slow)M.drop(u,'timeout');
  break}
 case'up':{m.s+=M.cfg.climb*dt;stairPos(S,m.s,TMP);p.set(TMP[0],TMP[1],TMP[2]);const yw=Math.atan2(S.dx,S.dz);u.g.rotation.y=yw;u.f=yw;AD.walk(u,side,Math.sin(yw)*M.cfg.climb,Math.cos(yw)*M.cfg.climb);
  if(m.s>=S.L){const i=S.occ.indexOf(u);if(i>=0)S.occ.splice(i,1);m.st='walk';m.ri=1;if(!m.route)m.route=[[S.cx,S.cy,S.cz],[par.x,par.y,par.z]]}break}
 case'walk':case'back':{const r=m.route,w=r[Math.min(m.ri,r.length-1)];const rem=move3(u,p,w[0],w[1],w[2],M.cfg.walk,dt);const yw=u.f;AD.walk(u,side,Math.sin(yw)*M.cfg.walk,Math.cos(yw)*M.cfg.walk);
  if(rem<=.02&&hyp(p.x-w[0],p.y-w[1],p.z-w[2])<.1){if(m.ri>=r.length-1){
    if(m.st==='walk'){if(par){p.set(par.x,par.y,par.z);m.st='post';m.pt=.4+rnd();m.ph='duck';M.dbg.posts++;AD.stop(u,side);AD.face(u,par.f,true)}else M.drop(u,'nopar')}
    else{m.st='waitdown';m.wt=0;AD.stop(u,side)}}else m.ri++}
  hold();break}
 case'waitdown':{m.wt+=dt;AD.walk(u,side,0,0);hold();if(canEnter(S,'down')){S.occ.push(u);m.st='down';m.s=S.L;m.wt=0;M.dbg.descents++}else if(m.wt>5){S.hold='down';S.holdT=M.T}break}
 case'down':{m.s-=M.cfg.down*dt;stairPos(S,m.s,TMP);p.set(TMP[0],TMP[1],TMP[2]);const yw=Math.atan2(-S.dx,-S.dz);u.g.rotation.y=yw;u.f=yw;AD.walk(u,side,Math.sin(yw)*M.cfg.down,Math.cos(yw)*M.cfg.down);hold();
  if(m.s<=0){M.drop(u,'fin')}break}
 case'post':{p.set(par.x,par.y,par.z);AD.hold(u,side,p);AD.walk(u,side,0,0);
  /* agacharse / asomarse: asoma 2-3,5 s (dispara), se cubre 0,8-1,6 s */
  m.pt-=dt;if(m.pt<=0){if(m.ph==='duck'){m.ph='peek';m.pt=2+rnd()*1.5}else{m.ph='duck';m.pt=.8+rnd()*.8}}
  if(m.ph==='peek'){if(!AD.fire(u,dt)){AD.pose(u,'crouch');AD.face(u,par.f,false)}}else{AD.pose(u,'crouch');AD.face(u,par.f,false)}
  if(chk){const th=AD.threat(u,side);
   if(th){m.idle=0;const dx=th[0]-par.x,dz=th[1]-par.z,d=hyp(dx,dz)||1,dot=(dx*Math.sin(par.f)+dz*Math.cos(par.f))/d;
    if(d<90&&dot<-.2)m.flank+=M.cfg.chk;else m.flank=Math.max(0,m.flank-M.cfg.chk);
    if(m.flank>=M.cfg.flankT){m.flank=0;recall(u,m,'flank',th)}}
   else{m.flank=0;m.idle+=M.cfg.chk;if(m.idle>=(AD.idleMax?AD.idleMax(side):45))recall(u,m,'idle',null)}}
  break}}}
/* flanqueado o sin objetivo: busca otro parapeto por el adarve; si no hay, baja y se reincorpora */
function recall(u,m,why,th){const G=M.G,AD=M.AD,p=AD.pos(u);
 if(why==='flank'&&th&&m.st==='post'){const b=pick(u,m.side,{ref:th,near:true,minDot:.25,maxD:150});
  if(b&&b.q.i!==m.pi&&hyp(b.q.x-p.x,b.q.z-p.z)<60){const old=G.par[m.pi];if(old&&old.res===u)old.res=null;b.q.res=u;m.pi=b.q.i;m.route=b.route;m.ri=1;m.st='walk';M.dbg.reloc++;return true}}
 let bs=-1,br=null,bl=1e9;G.stairs.forEach((S,i)=>{const e=hyp(p.x-S.cx,p.z-S.cz);if(e>bl*1.5+30)return;const r=route(G,[p.x,p.y,p.z],[S.cx,S.cy,S.cz]);if(!r)return;const l=rlen(r);if(l<bl){bl=l;bs=i;br=r}});
 const old=G.par[m.pi];if(old&&old.res===u)old.res=null;m.pi=-1;
 if(bs<0){M.drop(u,'noroute');return false}
 m.si=bs;m.route=br;m.ri=1;m.st='back';return true}
/* ------------------------------ bucle ------------------------------ */
M.update=function(dt){const AD=M.AD;if(!AD)return;const t0=performance.now();let ran=false;
 try{if(AD.active()){M.T+=dt;M.cl+=dt;const slow=M.cl>=M.cfg.slow;let chk=false;if(slow){M.cl=0;M.cc=(M.cc||0)+M.cfg.slow;if(M.cc>=M.cfg.chk){M.cc=0;chk=true}}
  if(M.units.length&&M.G){ran=true;for(let i=M.units.length-1;i>=0;i--){const u=M.units[i];if(!u)continue;const m=u.mur;if(!m){M.units.splice(i,1);continue}
   if(!u.g||!u.g.parent){M.drop(u,'gone');continue}
   if(AD.leave&&AD.leave(u,m.side)){M.drop(u,'ret');continue}
   if(slow&&!AD.valid(u,m.side)){M.drop(u,AD.dead(u,m.side)?'dead':'gone');continue}
   step(u,m,dt,slow,chk&&((i+(M.T*1|0))%2===0||m.st==='post'))}}
  if(AD.tick)AD.tick(dt,M)}}catch(e){if(!M.err){M.err=String(e&&e.stack||e);console.warn('MURALLA_IA',e)}}
 const ms=performance.now()-t0;if(ran||AD.tick){M.dbg.ms+=ms;M.dbg.n++;if(ms>M.dbg.msMax)M.dbg.msMax=ms}};
M.qa=function(){const G=M.G;return{units:M.units.map(u=>{const m=u.mur,p=u.g.position;return{n:u.name||u.k8n||'?',side:m.side,st:m.st,par:m.pi,stair:m.si,ph:m.ph,x:+(p.x-(G?G.ox:0)).toFixed(1),y:+p.y.toFixed(2),z:+p.z.toFixed(1)}}),
  res:G?G.par.filter(q=>q.res).length:0,par:G?G.par.length:0,stairs:G?G.stairs.map(s=>({id:s.id,q:s.q.length,occ:s.occ.length})):[],dbg:M.dbg,err:M.err||null}};
M.stairsNear=function(x,z,r){const G=M.G||build();if(!G)return[];return G.stairs.filter(s=>hyp(s.fx-x,s.fz-z)<r).sort((a,b)=>hyp(a.fx-x,a.fz-z)-hyp(b.fx-x,b.fz-z))};
M.ready=function(){return !!build()};
/* =====================================================================
   ADAPTADOR · NIVEL 18 (Varnholt / Falkenbrück). Solo actúa con level===18.
   ===================================================================== */
function mkN18(){
 const E=()=>typeof enemies!=='undefined'?enemies:[];
 const AD={name:'n18',maxUnits:14,postDY:0,
  active(){return typeof N18!=='undefined'&&typeof level!=='undefined'&&level===18&&N18.on&&typeof playing!=='undefined'&&playing&&!(typeof L9!=='undefined'&&L9.cine)},
  ox(){return X18},contract(){return window.VARN18||null},ground(x,z){return typeof floor18==='function'?(floor18(x-X18,z)||0):0},
  pos(u){return u.g.position},leave(u,side){return side==='foe'&&!!u.ret17},
  valid(u,side){if(side==='ally')return u.lv===18&&!u.dead17;return u.hp>0&&E().indexOf(u)>=0&&!u.ret17},
  dead(u,side){return side==='ally'?!!u.dead17:u.hp<=0},
  paused(u,side){return side==='ally'&&!!u.down17},
  ref(u,side){const pp=P.g.position;if(side==='foe')return[pp.x,pp.z];const t=AD.threat(u,'ally');return t||[pp.x,pp.z-50]},
  threat(u,side){const p=u.g.position;if(side==='foe'){const pp=P.g.position;let b=null,bd=hyp(pp.x-p.x,pp.z-p.z);if(bd>230)bd=1e9;else b=[pp.x,pp.z];
    for(const n of N18.all){if(!n.g.visible||n.down17||n.dead17)continue;const d=hyp(n.g.position.x-p.x,n.g.position.z-p.z);if(d<bd&&d<120){bd=d;b=[n.g.position.x,n.g.position.z]}}return b}
   let b=null,bd=150;for(const e of E()){if(e.hp<=0||e.unaware)continue;const d=hyp(e.g.position.x-p.x,e.g.position.z-p.z);if(d<bd){bd=d;b=[e.g.position.x,e.g.position.z]}}return b},
  goto(u,side,x,z,sp){if(side==='ally'){u.tgt=[x,z];u.sp=sp;u.act='run'}else{u.hold=null;u.cv={x,z};u.st='cover';u.alert=Math.max(u.alert||0,.3)}},
  stop(u,side){if(side==='ally'){u.tgt=null;u.vx=u.vz=0}},
  take(u,side){u.murM18=1;if(side==='ally'){u.on=false;u.lock=true;u.route18=null;u.post18=null;u.heal18=null;u.tgt=null;if(u.sq18)u.wasSq18=1}},
  give(u,side){u.murM18=0;const p=u.g.position;if(side==='ally'){u.act='idle';if(u.wasSq18){u.on=true;u.lock=false}else{u.post18=[p.x,p.z];u.pose18='crouch'}}else{u.hold=null;u.st='hide'}},
  hold(u,side,p){if(side==='foe'){u.hold=[p.x,p.y,p.z];u.vx=u.vz=0}},
  walk(u,side,vx,vz){u.vx=vx;u.vz=vz;if(side==='ally')u.act='idle';else{const p=u.g.position,h=u.hold||(u.hold=[0,0,0]);h[0]=p.x;h[1]=p.y;h[2]=p.z}},
  fire(u,dt){if(u.mur.side==='foe')return true;return shoot18(u,dt)},
  face(u,f,snap){if(u.mur.side==='ally'){u.f=f;if(snap)u.g.rotation.y=f}},
  pose(u,a){if(u.mur.side==='ally')u.act=a},
  vis(x,z){return typeof vis18==='function'?vis18(x,z):false},
  idleMax(side){return side==='foe'?50:70},
  tick(dt,Mx){n18tick(dt)}};
 return AD}
/* --- pegamento de misión: defensores enemigos y sección aliada de cobertura --- */
const NMW=['Ilyin','Sorokin','Popov','Vasko','Tarasov','Zhukov'];
let wt=0;
function n18stairs(x,z,r){return M.stairsNear(x,z,r)}
function n18defenders(ph){const G=build();if(!G||typeof q18!=='function')return 0;const c=CPS18[ph]||[0,-540],cx=WG18(c[0]),cz=c[1],L=n18stairs(cx,cz,175).slice(0,3);if(!L.length)return 0;
 const n=Math.max(2,Math.round(DK18(3,4,4)));let k=0;
 for(let i=0;i<n;i++){const cands=L.map(s=>[s.fx-X18-s.dx*3.5+(i%2?1.2:-1.2),s.fz-s.dz*3.5]);const mg=i===0;
  q18(mg?'bar':i%2?'stv':'mosin',cands,{tag:'mur',kind:mg?'mg':i%2?'storm':'rifle',mur:'foe',fb:22+i*3});k++}
 return k}
function n18allies(ph){const G=build();if(!G||typeof ally18!=='function')return false;const pp=P.g.position,L=n18stairs(pp.x,pp.z,135);if(!L.length)return false;const s=L[0];
 if(!N18.dispW)N18.dispW=0;if(N18.vis!==undefined){}
 const n=Math.max(2,Math.round(DK18(3,4,4)));let ok=0;
 for(let i=0;i<n;i++){const a=ally18(s.fx-X18-s.dx*(3.2+i*1.1)+(i%2?.9:-.9),s.fz-s.dz*(3.2+i*1.1),{name:'Fusilero de muralla '+NMW[(i+ph*2)%NMW.length],w:i===0?'lmg':i===1?'smg':'r',look:{hat:'m22'}});a.murM18=1;a.on=false;a.lock=true;
  if(M.assign(a,'ally',{maxD:150}))ok++;else{scene.remove(a.g);a.dead17=1;a.lv=-1;const j=NPC11.indexOf(a);if(j>=0)NPC11.splice(j,1)}}
 if(ok){feed('★ Una sección del 12.º sube a la muralla para cubrir el avance');talk([[NM18.orlov,'¡Fusileros a la muralla! ¡Cúbrannos desde los parapetos!',2.6]])}return ok>0}
function n18tick(dt){wt-=dt;if(wt>0)return;wt=1;if(!M.G)build();if(!M.G)return;
 const ph=N18.ph,st=N18.st;
 if((ph===1&&st>=1||ph===4&&st>=1)&&!N18.ev['mur'+ph]){/* esperar a que el punto de aparición no esté a la vista (o 20 s) */
  const pp=P.g.position,L=n18stairs(pp.x,pp.z,135);if(L.length){N18.mwait=(N18.mwait||0)+1;const s=L[0];if(!vis18(s.fx,s.fz)||N18.mwait>20){N18.ev['mur'+ph]=1;N18.mwait=0;n18allies(ph)}}}
 N18.dbg.mur={u:M.units.length,ms:+M.dbg.ms.toFixed(1),n:M.dbg.n,max:+M.dbg.msMax.toFixed(2)}}
M.n18={phase(ph,jump){if(!M.AD||M.AD.name!=='n18')return;N18.mwait=0;if(ph===4)n18defenders(ph)},allies:n18allies,defenders:n18defenders};
/* --- muerte en altura: el cuerpo queda en el adarve --- */
if(typeof kill==='function'){const _k=kill;kill=function(e){const y=e&&e.g?e.g.position.y:0,had=e&&e.mur;const r=_k.apply(this,arguments);
  if(had)M.drop(e,'dead');
  if(y>1.2&&e&&e.g&&typeof corpses!=='undefined'){const c=corpses[corpses.length-1];if(c&&c.g===e.g){c.gy=y;c.vx*=.12;c.vz*=.12;c.vy=1.3}}return r}}
if(typeof updRag==='function'){const _r=updRag;updRag=function(dt){_r(dt);if(typeof corpses!=='undefined')for(let i=0;i<corpses.length;i++){const c=corpses[i];if(c.gy)c.g.position.y+=c.gy}}}
if(typeof N18!=='undefined'&&typeof X18!=='undefined')M.use(mkN18());
})();
