// node tools/vickers_prueba.cjs PREFIJO : arranque y ráfaga del Vickers, con fotos y estado del sonido
(async()=>{const pre=process.argv[2],{p,err,fin}=await require('./base_prueba.cjs')({w:900,h:460});
console.log(JSON.stringify(await p.evaluate(async()=>{await CAPTURAS.listo;calidad(2);await pideOri(PIDE.p6);JUEGO.rapido=1;iniciar(6,1);SON.abrir();window.og=SON.en;window.pe={};SON.en=(n,...a)=>{pe[n]=(pe[n]||0)+1;return og(n,...a)};
 for(let i=0;i<60;i++)paso(1/30);window.dbg=[JUEGO.on,GUI.obj&&GUI.obj.t,CINE.vel,JUG.my,VEH.length,UI.enPausa];window.vqV=JUG.veh||VEH.find(v=>v.tipo==='vk34');for(const e of ENT)if(enemigo(e.b,vqV.b))e.fuera=1;
 const t=performance.now();while(performance.now()-t<15000&&!['vk_ral','vk_marcha','vk_oruga','mg_vk1'].every(SON.hay))await new Promise(r=>setTimeout(r,250));
 window.vqCam=(dx,dy,dz,hx,hy,hz,f)=>{const s=Math.sin(vqV.yaw),c=Math.cos(vqV.yaw);CAM.position.set(vqV.x+c*dx+s*dz,vqV.y+dy,vqV.z-s*dx+c*dz);CAM.fov=f;CAM.updateProjectionMatrix();CAM.lookAt(vqV.x+c*hx+s*hz,vqV.y+hy,vqV.z-s*hx+c*hz)};
 window.vqAnda=(n,o)=>{for(let i=0;i<n;i++){JUG.hp=100;vqV.hp=vqV.D.hp;JUG.st='veh';JUG.my=o.my||0;JUG.mx=0;JUG.fuego=!!o.f;JUG.vista=0;paso(1/30)}};
 return {dbg,ahora:[JUEGO.on,CINE.vel,!!CAB.vk_casco],st:JUG.st,veh:!!JUG.veh,listo:['vk_ral','vk_marcha','vk_oruga','vk_acel','mg_vk1','mg_vk8'].map(SON.hay)}})));
const foto=async(n,c)=>{await p.evaluate(c=>{pasoLuz(1/30);vqCam(...c);const h=FP.g&&FP.g.visible;REN.render(ESC,CAM)},c);await p.screenshot({path:pre+n+'.jpg',type:'jpeg',quality:86})};
const est=async(q)=>console.log(q,await p.evaluate(()=>JSON.stringify({v:+vqV.v.toFixed(2),gas:+(vqV.gas||0).toFixed(2),b:vqV.tam.b,vainas:VKV.va.filter(o=>o&&o.t<26).length,enCasco:VKV.va.filter(o=>o&&o.v).length,suelo:VKV.va.filter(o=>o&&o.quieta).length,ej:VKV.va.slice(0,3).map(o=>o&&[o.x-vqV.x,o.y-vqV.y,o.z-vqV.z].map(n=>+n.toFixed(2))),capas:Object.fromEntries(Object.entries(VKV.L).map(([k,h])=>[k,[+h.g.gain.value.toFixed(3),+h.s.playbackRate.value.toFixed(2)]])),pe})));
const LADO=[4.6,1.7,4.2,0,1,.3,40],CERCA=[1.5,2.0,1.9,.2,1.3,.45,30];
await p.evaluate(()=>vqAnda(45,{}));await p.waitForTimeout(600);await est('quieto');await foto(0,LADO);
await p.evaluate(()=>vqAnda(12,{my:1}));await foto(1,LADO);await p.evaluate(()=>vqAnda(60,{my:1}));await p.waitForTimeout(500);await est('anda');await foto(2,LADO);
await p.evaluate(()=>vqAnda(90,{}));for(let i=3;i<7;i++){await p.evaluate(i=>vqAnda(i==3?5:14,{f:1}),i);await foto(i,CERCA)}await est('tira');
await p.evaluate(()=>vqAnda(60,{}));await foto(7,[3.2,1.6,3,.6,.7,.3,40]);await est('después');console.log(err);await fin()})()
