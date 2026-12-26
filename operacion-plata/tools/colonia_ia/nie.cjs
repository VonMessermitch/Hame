// Nievas: el jugador recorre la periferia o la ciudad a paso de marcha. argv: fase
(async()=>{const {p,fin,err}=await require('../base_prueba.cjs')({w:320,h:200});
await p.evaluate(async f=>{calidad(0);await pideOri(PIDE.col1);iniciar(COLCAP,f);for(let i=0;i<120;i++){JUG.hp=100;paso(1/30)}
 const P=f===1?[[54,140],[30,95],[20,55],[24,18],[12,-56],[20,-72]]:[[COL_.desde[0],COL_.desde[1]],[COL_.central[0],COL_.central[1]+8],[56,-146],[-36,-22],[COL_.faro[0]+10,COL_.faro[1]-12]];
 window.M={n:0,del:0,lejos:0,atas:0,dentro:0,apun:0,dmax:0,ds:0,tp:0};let path=[],wi=1;let ant=null,qx=0,qz=0;JUG.x=P[0][0];JUG.z=P[0][1];
 window.medir_=(seg)=>{const n=ESQ.nievas;for(let i=0;i<seg*30;i++){JUG.hp=100;if(!path.length){if(wi>=P.length)break;path=ruta(JUG.x,JUG.z,P[wi][0],P[wi][1])||[P[wi]];wi++}
   const w=path[0];let dx=w[0]-JUG.x,dz=w[1]-JUG.z,d=hyp(dx,dz);if(d<.9){path.shift();continue}if(i%60===30){if(window.J_&&hyp(JUG.x-J_[0],JUG.z-J_[1])<1){JUG.x=w[0];JUG.z=w[1];M.salto=(M.salto||0)+1}window.J_=[JUG.x,JUG.z]}dx/=d;dz/=d;JUG.st='pie';JUG.x+=dx*2.2/30;JUG.z+=dz*2.2/30;JUG.y=suelo(JUG.x,JUG.z,JUG.y+.5);JUG.yaw=Math.atan2(-dx,-dz);
   const x0=n.x,z0=n.z;paso(1/30);for(const v of VIG.L){v.s=0;v.al=0;v.o.ciega=1}
   if(hyp(n.x-x0,n.z-z0)>3)M.tp++;const D=hyp(n.x-JUG.x,n.z-JUG.z),a=(n.x-JUG.x)*dx+(n.z-JUG.z)*dz;M.n++;M.ds+=D;M.dmax=Math.max(M.dmax,D);if(a>1)M.del++;if(D>12)M.lejos++;
   if(i%60===0){if(ant&&D>6&&hyp(n.x-ant[0],n.z-ant[1])<.5)M.atas++;ant=[n.x,n.z]}
   if(i%10===0){for(const b of enCel(n.x,n.z)){if(b.mov||b.pasa||b.y1<=n.y+.6||b.y0>=n.y+1.6)continue;const X=n.x-b.x,Z=n.z-b.z;if(Math.abs(X*b.c-Z*b.s)<b.hw&&Math.abs(X*b.s+Z*b.c)<b.hd){M.dentro++;break}}
     for(const v of VIG.L)for(const e of v.G)if(!e.muerto&&e.obj===n)M.apun++}}
  return 'fase '+f+' muestras '+M.n+' adelante '+(100*M.del/M.n).toFixed(0)+'% dist media '+(M.ds/M.n).toFixed(1)+' max '+M.dmax.toFixed(0)+' >12m '+(100*M.lejos/M.n).toFixed(0)+'% atascos '+M.atas+' dentroDePared '+M.dentro+' apuntadaPorPatrulla '+M.apun+' reubicada '+M.tp+' tramo '+wi+'/'+P.length+' saltosJug '+(M.salto||0)+' en '+JUG.x.toFixed(0)+','+JUG.z.toFixed(0)}},+process.argv[2]);
for(let t=0;t<+(process.argv[3]||200);t+=40){console.log(await p.evaluate(()=>{try{return medir_(40)}catch(e){return 'FALLA '+e.stack}}))}
console.log('err',err.slice(0,3));await fin()})()
