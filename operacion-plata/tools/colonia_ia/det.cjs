// tiempos de detección: una patrulla quieta mirando al jugador en campo abierto. cwd = copia del juego
(async()=>{const {p,fin,err}=await require('../base_prueba.cjs')({w:320,h:200});
console.log(await p.evaluate(async()=>{calidad(0);await pideOri(PIDE.col1);iniciar(COLCAP,1);for(let i=0;i<150;i++)paso(1/30);
 const out=[];const X=-8,Z=-158;
 const prueba=(d,ag,luz,pasto,vel,ang)=>{let S=[0,0,0];const N=5;for(let r=0;r<N;r++){for(const e of ENT.slice())quitarEnt(e);ENT.length=0;VIG.L.length=0;GUI.g=null;GUI.lat=[];COLG.lamp=[];MUN.pastoC=[];
   const v=vigilia(['uru'],[[X,Z],[X,Z+1]],{n:1,fijo:1,farol:0});const e=v.G[0];e.yaw=0;const z=Z+d;if(luz)COLG.lamp.push({x:X,z,y:2,r:8});if(pasto)MUN.pastoC.push([X,z,4]);
   let t5=0,ta=0;for(let i=0;i<30*20;i++){JUG.st='pie';JUG.hp=100;JUG.x=X;JUG.z=z;JUG.y=suelo(X,z);JUG.ag=ag;JUG.vx=vel;JUG.vz=0;e.yaw=ang||0;e.x=X;e.z=Z;paso(1/30);const t=(i+1)/30;if(!t5&&v.s>=.5)t5=t;if(v.al){ta=t;break}}S[0]+=t5||99;S[1]+=ta||99;S[2]+=ta?1:0}
   return 'd'+d+(ag?' agachado':' de pie')+(luz?' farol':' oscuro')+(pasto?' pasto':'')+(vel>4?' corre':vel?' camina':' quieto')+(ang?' de costado':'')+': aviso '+(S[0]/N<50?(S[0]/N).toFixed(2):'-')+' s, alarma '+(S[1]/N<50?(S[1]/N).toFixed(2):'nunca')};
 for(const d of [3,6,10,14,18,24])for(const [ag,luz,pa] of [[0,0,0],[1,0,0],[0,1,0],[1,0,1]])out.push(prueba(d,ag,luz,pa,0));
 out.push(prueba(10,0,0,0,1.5),prueba(10,0,0,0,5),prueba(10,0,0,0,0,1));return out.join('\n')}));
console.log('err',err.slice(0,3));await fin()})()
