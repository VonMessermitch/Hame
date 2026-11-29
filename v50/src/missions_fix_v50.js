/* =====================================================================
   missions_fix_v50 · Auditoría de misiones 1–20 (envoltorios; no toca otros módulos)
   - MX50.post: ayudas de objetivo que corren DESPUÉS del tick de cada misión
   - Veyrn (19/20): cuando el orden pide "limpiá / cubrí / mantené" y quedan enemigos
     fuera de la zona marcada, el marcador y el texto apuntan a ellos; bloque de
     blindado en "mantené" explicado; avisos de espera.
   ===================================================================== */
(function(){
'use strict';
const MX=window.MX50=window.MX50||{ver:'v50.1',log:[],on:true};
const HY=Math.hypot;
const $e=id=>document.getElementById(id);
const dlg=(t,o)=>{try{if(window.DLG50&&typeof DLG50.say==='function')return DLG50.say(t,o||{})}catch(e){}try{if(typeof say==='function')say(t,(o&&o.dur)||3)}catch(e){}};
MX.say=dlg;
const once=(k)=>{MX._o=MX._o||{};if(MX._o[k])return false;MX._o[k]=1;return true};
const cooldown=(k,gap)=>{MX._c=MX._c||{};const t=typeof time==='number'?time:0;if(MX._c[k]!==undefined&&t-MX._c[k]<gap)return false;MX._c[k]=t;return true};

/* ---------------------------------------------------------------------
   VEYRN 19/20 · ayuda de orientación cuando queda un resto de enemigos
   --------------------------------------------------------------------- */
const vy=()=>window.VEYRN50&&VEYRN50.on&&VEYRN50.S?VEYRN50:null;
let acc=0,ovr=null,cache=null,qOnly=0;
function foesOf(tag){const o=[];if(!tag)return o;for(const e of enemies)if(e.hp>0&&e.g&&String(e.t13).startsWith(tag))o.push(e);return o}
function queued(S,tag){let n=0;for(const q of S.q||[])if(String(q.o&&q.o.tag).startsWith(tag))n++;return n}
function apply(S,c){S.ot=c.txt;const o=$e('obj');if(o&&o.textContent!==c.txt)o.textContent=c.txt;if(c.mk)L9.obj=c.mk}
function vyPost(dt){
  const V=vy();if(!V||!playing||L9.cine){cache=null;return}const S=V.S,st=S.cur;if(!st||S.st!==0||!S.sx){cache=null;return}
  const key=S.ph+':'+S.si;
  if(cache&&cache.key!==key){cache=null;qOnly=0}
  acc+=dt;
  if(acc<.2){if(cache)apply(S,cache);return}
  acc=0;
  const X=S.X||0,pp=P.g.position,x=S.sx,tag=st.tag,n0=st.n||0;
  let txt=null,mk=null;
  /* hold con blindado: pasado el tiempo, hay que destruirlo; el texto lo dice */
  if(st.k==='hold'&&st.vk){const v=st.vk.map(k=>S[k]).find(q=>q&&q.alive&&q.on);
    if(v&&x.t>=st.t){const d=Math.round(HY(v.g.position.x-pp.x,v.g.position.z-pp.z));txt=S.ot.replace(/ · resist[ií] .*$/,'')+' · tiempo cumplido: falta destruir el blindado enemigo ('+d+' m) · antitanque, granadas o cargas por el flanco';mk=[v.g.position.x,v.g.position.z]}}
  /* pasos con etiqueta: el resto de enemigos puede estar lejos del punto marcado */
  else if(tag&&(st.k==='clear'||st.k==='flank'||st.k==='hold'||st.k==='go'||st.k==='cap')){
    const F=foesOf(tag),qn=queued(S,tag),tot=F.length+qn;
    if(tot>n0){
      const at=st.at,A=at?[X+at[0],at[1]]:null;let cond=false;
      if(st.k==='clear')cond=x.t>6;
      else if(st.k==='flank')cond=x.fl>=st.t;
      else if(st.k==='hold')cond=x.t>=st.t;
      else if(st.k==='go')cond=A&&HY(pp.x-A[0],pp.z-A[1])<at[2];
      else if(st.k==='cap')cond=(S.cap&&S.cap[st.key]||0)/(st.d||10)>=1;
      const base=S.ot.replace(/ · (cubriendo|resist[ií]|quedan|volv[eé]|► faltan|► llegan).*$/,'').replace(/ \[[■□]+\]$/,'');
      if(cond&&F.length){
        qOnly=0;let b=null,bd=1e9;for(const e of F){const d=HY(e.g.position.x-pp.x,e.g.position.z-pp.z);if(d<bd){bd=d;b=e}}
        const far=A?HY(b.g.position.x-A[0],b.g.position.z-A[1]):99;
        /* sólo se reencauza si el enemigo está fuera de la zona que ya muestra la brújula */
        if(st.k!=='clear'||far>28||x.t>40){
          const rest=tot-n0,dirn=bd>60?'se replegaron al '+(b.g.position.z<pp.z?'norte':'sur')+' ('+Math.round(bd)+' m)':'a '+Math.round(bd)+' m';
          txt=base+' · ► faltan '+rest+' enemigo'+(rest>1?'s':'')+' de este sector: el más cercano '+dirn+', marcado en la brújula';
          mk=[b.g.position.x,b.g.position.z]}
      }else if(cond&&!F.length&&qn){
        /* sólo quedan refuerzos en cola (no pudieron entrar sin verse): se avisa y, si tardan, se descartan */
        qOnly+=.2;txt=base+' · ► llegan '+qn+' refuerzo'+(qn>1?'s':'')+' enemigo'+(qn>1?'s':'')+': mantené la posición';
        if(qOnly>35){qOnly=0;S.q=S.q.filter(q=>!String(q.o&&q.o.tag).startsWith(tag));dlg('El resto del enemigo se replegó. Seguí con la orden.',{prio:'normal',dur:3})}}
    }
  }
  cache=txt?{key,txt,mk}:null;
  if(cache){ovr=key;apply(S,cache)}
  else if(ovr===key&&st.at&&tag&&!foesOf(tag).length){ovr=null;L9.obj=[X+st.at[0],st.at[1]]}
}

/* ---------------------------------------------------------------------
   Gancho exterior de update(): se reinstala si otro módulo lo envuelve después
   --------------------------------------------------------------------- */
let depth=0,mine=null;
function post(dt){if(!MX.on||!playing)return;try{vyPost(dt)}catch(e){if(!MX._er){MX._er=1;console.warn('MX50.post',e)}}
  for(const f of MX.posts||[])try{f(dt)}catch(e){}}
MX.posts=MX.posts||[];
function ensure(){
  if(typeof window.update!=='function'||window.update===mine)return;
  const inner=window.update;
  mine=function(dt){depth++;let r;try{r=inner.apply(this,arguments)}finally{depth--}if(depth===0)post(dt);return r};
  mine._mx50=1;window.update=mine}
MX.ensure=ensure;ensure();setInterval(ensure,700);
try{if(typeof rend!=='undefined'&&rend&&!rend._mx50){const _r=rend.render.bind(rend);rend.render=function(){ensure();return _r.apply(this,arguments)};rend._mx50=1}}catch(e){}

/* ---------------------------------------------------------------------
   Cinemáticas (niveles 9–18): se saltan con botón, Intro o Espacio; la repetición de
   tecla o una pulsación sobrante en los primeros 0,7 s no salta la siguiente.
   --------------------------------------------------------------------- */
(function(){let t0=0;
  try{if(typeof cine9==='function'&&!cine9._mx50){const _c=cine9;const f=function(){t0=performance.now();return _c.apply(this,arguments)};f._mx50=1;window.cine9=f}}catch(e){}
  const stale=()=>performance.now()-t0<700;
  addEventListener('keydown',e=>{if(typeof level==='undefined'||level>18||!L9.cine)return;if(e.code!=='Enter'&&e.code!=='Space')return;if(e.repeat||stale()){e.stopImmediatePropagation();e.preventDefault()}},true);
  const sk=$e('skip');if(sk)sk.addEventListener('click',e=>{if(typeof level!=='undefined'&&level<=18&&L9.cine&&stale())e.stopImmediatePropagation()},true);
  MX.cineGuard=()=>({t0,stale:stale()});
})();

/* ---------------------------------------------------------------------
   Pista de orientación (todos los niveles): si el objetivo no cambia en mucho tiempo y el
   jugador sigue lejos del marcador, se le recuerda hacia dónde queda. Aviso espaciado.
   --------------------------------------------------------------------- */
(function(){let key='',since=0,last=0,px=0,pz=0,mv=0;
  const card=(dx,dz)=>{const a=Math.atan2(dx,-dz)*180/Math.PI;const n=['norte','noreste','este','sureste','sur','suroeste','oeste','noroeste'];return n[((Math.round(a/45)%8)+8)%8]};
  MX.posts.push(function(dt){
    if(L9.cine||!L9.obj||!playing||typeof level==='undefined')return;
    since+=dt;mv+=HY(P.g.position.x-px,P.g.position.z-pz);px=P.g.position.x;pz=P.g.position.z;
    const o=$e('obj'),k=level+'|'+(o?o.textContent.replace(/[0-9]+/g,'#').slice(0,60):'');
    if(k!==key){key=k;since=0;mv=0;return}
    if(since<75||mv>40)return;
    const d=HY(L9.obj[0]-P.g.position.x,L9.obj[1]-P.g.position.z);
    if(d<14){since=45;return}
    since=0;mv=0;
    dlg('Seguimos con el mismo objetivo: el marcador queda a '+Math.round(d)+' m hacia el '+card(L9.obj[0]-P.g.position.x,L9.obj[1]-P.g.position.z)+'.',{prio:'low',dur:3.2});
  });
})();

/* ---------------------------------------------------------------------
   XVIII · Cota 214: con la barra de captura completa pero el contraataque aún vivo, el
   texto no decía por qué no avanzaba la misión. Se indica quién falta y dónde.
   --------------------------------------------------------------------- */
(function(){let acc=0;
  MX.posts.push(function(dt){
    if(typeof level==='undefined'||level!==18||typeof N18==='undefined'||!N18.on||L9.cine||typeof foes18!=='function')return;
    acc+=dt;if(acc<.3)return;acc=0;const o=$e('obj');if(!o||!/Asegur[aá] la Cota 214 \[■{10}\]/.test(o.textContent))return;
    const F=foes18('hc'),qn=typeof qN18==='function'?qN18('hc'):0,pp=P.g.position;if(!F.length&&!qn)return;
    let b=null,bd=1e9;for(const e of F){const d=HY(e.g.position.x-pp.x,e.g.position.z-pp.z);if(d<bd){bd=d;b=e}}
    const t='Cota 214 tomada · rechazá el contraataque de Veyrn (quedan '+(F.length+qn)+')'+(b?' · el más cercano a '+Math.round(bd)+' m, marcado':' · refuerzos en camino, mantené la cota');
    o.textContent=t;if(b)L9.obj=[b.g.position.x,b.g.position.z];
  });
})();
/* ---------------------------------------------------------------------
   XVIII · «Entrá en Falkenbrück por la puerta sur»: el marcador y la baliza estaban en z=-548
   pero el disparador del tramo (avenida) es pp.z<-552: el jugador llegaba al marcador 4 m
   antes de que pasara nada. Se alinean con el disparador.
   --------------------------------------------------------------------- */
(function(){const TRG=-552.5;
  MX.posts.push(function(){
    if(typeof level==='undefined'||level!==18||typeof N18==='undefined'||!N18.on||L9.cine||N18.st!==0||!/Entr[aá] en Falkenbr/.test(N18.ot||''))return;
    try{if(L9.obj&&L9.obj[1]>TRG+.01&&L9.obj[1]<-540)L9.obj=[L9.obj[0],TRG];
      for(const b of N18.bc||[])if(b&&b.g&&b.g.position.z>TRG+.01&&b.g.position.z<-540)b.g.position.z=TRG}catch(e){}
  });
})();
})();