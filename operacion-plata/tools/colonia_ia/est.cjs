// estados de la vigilancia en el potrero (campo abierto, sin guion)
(async()=>{const {p,fin,err}=await require('../base_prueba.cjs')({w:320,h:200});
console.log(await p.evaluate(async()=>{calidad(0);await pideOri(PIDE.col1);iniciar(COLCAP,1);for(let i=0;i<150;i++)paso(1/30);const out=[];const X=-8,Z=-158;
 const limpia=()=>{for(const e of ENT.slice())quitarEnt(e);ENT.length=0;VIG.L.length=0;VIG.vistos.clear();GUI.g=null;GUI.lat=[];COLG.lamp=[];MUN.pastoC=[];};
 const J={x:X+40,z:Z+40,ag:0};const corre=(s,fn)=>{for(let i=0;i<s*30;i++){JUG.st='pie';JUG.hp=100;JUG.x=J.x;JUG.z=J.z;JUG.y=suelo(J.x,J.z);JUG.ag=J.ag;JUG.agOn=J.ag;paso(1/30);if(fn&&fn(i/30))return (i/30).toFixed(1)}return '-'};
 // 1: lo ven un instante y se esconde
 limpia();let v=vigilia(['uru'],[[X,Z],[X,Z+8]],{n:2,farol:0,vel:1.1});v.pau=60;for(const e of v.G)e.yaw=0;corre(.5);J.x=X;J.z=Z+7;corre(.8,()=>v.s>.55);const s0=v.s.toFixed(2),lugar=[J.x,J.z];J.x=X+40;J.z=Z+40;const seq=[v.est];let d_min=1e9,ult=v.est;const t=corre(45,()=>{if(v.est!==ult){ult=v.est;seq.push(v.est)}d_min=Math.min(d_min,hyp(v.G[0].x-lugar[0],v.G[0].z-lugar[1]));return v.est==='ronda'&&seq.length>2});out.push('visto y escondido: s='+s0+' estados '+seq.join('>')+' llega a '+d_min.toFixed(1)+' m del lugar, vuelve en '+t+' s, alarma '+v.al);
 // 2: piedra
 limpia();v=vigilia(['uru'],[[X,Z],[X,Z+8]],{n:2,farol:0});v.pau=60;corre(.5);J.x=X+40;J.z=Z+40;const n=vigRuido(X+9,Z+3,15);const s2=[v.est];ult=v.est;d_min=1e9;const t2=corre(45,()=>{if(v.est!==ult){ult=v.est;s2.push(v.est)}d_min=Math.min(d_min,hyp(v.G[0].x-X-9,v.G[0].z-Z-3));return v.est==='ronda'&&s2.length>2});out.push('piedra: la oyen '+n+' estados '+s2.join('>')+' llega a '+d_min.toFixed(1)+' m, vuelve en '+t2+' s');
 // 3: baja callada con el compañero al lado / patrulla que encuentra un caído
 limpia();v=vigilia(['uru'],[[X,Z],[X,Z+8]],{n:2,farol:0});v.pau=60;corre(.5);const a0=v.al;herir(v.G[1],500,{por:JUG});const a1=v.al;const tk=corre(5,()=>v.al);out.push('matan callado al de al lado: alarma en '+tk+' s '+[a0,a1,v.al,v.golpe?1:0,v.G[1].muerto,v.G[0].hp,VIG.al]);
 limpia();const m=soldado('uru',X,Z+14,{});herir(m,500,{por:JUG});v=vigilia(['uru'],[[X,Z],[X,Z+20]],{n:2,farol:0,pausa:0});const t3=corre(30,()=>v.est==='cuerpo'),dc=hyp(v.G[0].x-m.x,v.G[0].z-m.z).toFixed(1),t4=corre(20,()=>v.al);out.push('ronda encuentra un caído: lo ve a '+dc+' m ('+t3+' s), alarma '+t4+' s después');
 // 4: el grito: cerca, lejos, y callar al que grita
 const tres=()=>{limpia();const a=vigilia(['uru'],[[X,Z],[X,Z+1]],{n:1,fijo:1,farol:0}),b=vigilia(['uru'],[[X+30,Z],[X+30,Z+1]],{n:1,fijo:1,farol:0}),c=vigilia(['uru'],[[X+80,Z],[X+80,Z+1]],{n:1,fijo:1,farol:0});corre(.3);return[a,b,c]};
 let [a,b,c]=tres();vigAlarma(a,{x:X,z:Z+6},{voz:1});let tb=corre(6,()=>b.al);out.push('grito: a 30 m se enteran en '+tb+' s; a 50 m más '+(c.al?'también (cadena)':'no')+'; y luego '+corre(8,()=>c.al));
 [a,b,c]=tres();vigAlarma(a,{x:X,z:Z+6},{voz:1});corre(.3);herir(a.G[0],500,{por:JUG});corre(6);out.push('callado antes de gritar: la de 30 m '+(b.al?'se entera':'no se entera'));
 return out.join('\n')}));console.log('err',err.slice(0,3));await fin()})()
