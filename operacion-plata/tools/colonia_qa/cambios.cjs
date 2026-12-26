// cambiar de capítulo y salir al menú a mitad de cada parte de col1: ¿quedan restos?
(async()=>{const {p,err,fin}=await require('../base_prueba.cjs')({w:800,h:360});
const r=await p.evaluate(async()=>{await CAPTURAS.listo;calidad(1);JUEGO.rapido=0;await pideOri(PIDE.col1);
const anda=async s=>{for(let i=0;i<s*30;i++){JUG.inv=1;paso(1/30);if(i%90===0)await new Promise(k=>setTimeout(k,0))}};
const resto=()=>({uso:USOS.map(u=>u.txt),vig:VIG.L.length,vigi:[...document.querySelectorAll('#vigi,#vigi2,.meta2,#salta,.opc')].filter(e=>!e.hidden&&getComputedStyle(e).display!=='none'&&e.offsetParent!==null).map(e=>(e.id||e.className)),gm:GM.on?GM.n:0,cine:CINE.esc?1:0,neg:+NEG.style.opacity,colm:typeof COLM!=='undefined'?COLM.L.length:0,animales:COLAI.animales.length,st:JUG.st,anc:!!JUG.ancla,inv:!!JUG.inv,armas:JUG.armas.join(),des:!!JUG.desarmado,veh:VEH.length,ent:ENT.length});
const out=[];
for(const [f,seg,nom] of [[0,30,'cabina'],[0,62,'caida'],[1,40,'periferia'],[2,20,'puesto'],[3,40,'ciudad'],[4,70,'potrero']]){
 iniciar(COLCAP,f);await anda(seg);if(nom==='caida'){for(let i=0;i<60&&JUG.st!=='lancha';i++){const u=USOS[0];if(u){JUG.x=u.x;JUG.z=u.z;await anda(.3);JUG.usoA&&accion('usar',1)}else{if(/puerta/.test($('#obj').textContent)){JUG.x=-.4;JUG.z=1.74}}await anda(2)}out.push('caida st='+JUG.st)}
 iniciar(0,0);await anda(12);out.push(nom+' -> cap0: '+JSON.stringify(resto()));
 iniciar(COLCAP,f);await anda(seg/2);salirMenu();await anda(3);out.push(nom+' -> menu: '+JSON.stringify(resto()));}
return out.join('\n')});console.log(r);console.log(err);await fin()})()
