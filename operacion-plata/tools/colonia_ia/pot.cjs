// defensa del potrero: el jugador quieto e invulnerable tras la pirca. argv: segundos [semilla]
(async()=>{const {p,fin,err}=await require('../base_prueba.cjs')({w:320,h:200});
await p.evaluate(async()=>{calidad(0);await pideOri(PIDE.col1);iniciar(COLCAP,4);
 const pi0=IA.piensa;IA.piensa=(e,a,b)=>{const n=IA.n.trabado;const q=pi0(e,a,b);if(IA.n.trabado>n)M.tr&&M.tr.push([e.b+e.id,e.x.toFixed(1),e.z.toFixed(1),(e.dX||0).toFixed(1),(e.dZ||0).toFixed(1),e.vig?'v':'',(RELOJ-M.t0).toFixed(0)].join(' '));return q};
 window.M={tr:[],t0:0,ft:0,fdU:0,fdA:0,tiros:{U:0,A:0},dist:[],atas:0,atN:{},ciegos:0,flancoT:{},ms:[],gra:0};
 const d0=dispara;dispara=function(e,bl){const b=e.balas;d0(e,bl);if(e.balas!==b&&e.b!==undefined){M.tiros[e.b]++;const d=hyp(bl.x-e.x,bl.z-e.z);if(e.b==='U'){M.dist.push(d);if(!M.ft)M.ft=RELOJ-M.t0}}};
 const g0=granadaNPC;granadaNPC=function(e,x,z){M.gra++;return g0(e,x,z)};
 window.medir_=(seg)=>{for(let i=0;i<seg*30;i++){M.dmg=(M.dmg||0)+100-JUG.hp;JUG.hp=100;if(JUG.st==='pie'){for(const u of USOS.slice())if(/farol/.test(u.txt)){u.fn(u);quitarUso(u)} if(GUI.obj&&/pirca|farol/.test(document.querySelector('#hud').textContent||'')){} JUG.x=26;JUG.z=-128.6;JUG.y=suelo(26,-128.6);}
   const t=performance.now();paso(1/30);M.ms.push(performance.now()-t);
   const U=ENT.filter(e=>e.b==='U'&&!e.muerto&&!e.fuera&&!e.en&&!e.mudo);if(U.length&&!M.t0)M.t0=RELOJ;
   if(i%90===0)for(const e of U){const q=M.atN[e.id];if(q&&e.ruta&&q.r&&hyp(e.x-q.x,e.z-q.z)<.6&&hyp(e.dx-e.x,e.dz-e.z)>1.5)M.atas++;M.atN[e.id]={x:e.x,z:e.z,r:!!e.ruta};if(e.flanco>RELOJ)M.flancoT[e.id]=1}
   /* bajas lentas: el jugador no tira; una cada 8 s */ if(i%240===239&&U.length)herir(U[0],300,{dx:0,dz:1,por:JUG})}
  const D=M.dist.slice().sort((a,b)=>a-b),ms=M.ms.slice().sort((a,b)=>a-b);
  return ' dano '+(M.dmg||0).toFixed(0)+' flancoIA '+IA.n.flanco+' t '+(RELOJ-M.t0).toFixed(0)+' primerTiroU '+M.ft.toFixed(1)+' tirosU '+M.tiros.U+' tirosA '+M.tiros.A+' dist med '+(D[D.length>>1]||0).toFixed(0)+' max '+(D[D.length-1]||0).toFixed(0)+' atascos '+M.atas+' flanqueadores '+Object.keys(M.flancoT).length+' granadas '+M.gra+' '+' vivosU '+quedan('U')+' paso ms med '+ms[ms.length>>1].toFixed(1)+' p95 '+ms[ms.length*.95|0].toFixed(1)+' '+JUG.st}});
for(let t=0;t<+process.argv[2];t+=20){console.log(await p.evaluate(()=>{try{return medir_(20)}catch(e){return 'FALLA '+e.stack}}))}
console.log('err',err.slice(0,3));await fin()})()
