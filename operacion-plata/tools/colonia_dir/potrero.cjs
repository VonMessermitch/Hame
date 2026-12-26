// potrero.cjs [herido] : juega la defensa (abatiendo de a uno) y lista las acotaciones del director; con «herido», DeLara se queda en 35 de vida.
(async()=>{const her=process.argv[2]==='herido',base=require(process.env.BASE||'../base_prueba.cjs'),{p,err,fin}=await base({w:900,h:420});
await p.evaluate(async()=>{await CAPTURAS.listo;calidad(1);await pideOri(PIDE.col1);PROG.col={al:1,cu:1,cuart:1};iniciar(COLCAP,4)});
let r;for(let t=0;t<40;t++){r=await p.evaluate(her=>{try{for(let i=0;i<450;i++){if(!JUEGO.on||JUEGO.cap!==COLCAP)return 'fin';JUG.hp=her?35:100;
 for(const u of USOS.slice())if(!/urar/.test(u.txt)&&!u.h_){u.h_=1;JUG.x=u.x;JUG.z=u.z;u.fn&&u.fn(u);quitarUso(u)}
 if(GUI.obj&&/Volvé/.test($('#obj').textContent)){JUG.x=24;JUG.z=-128}
 if(CUADRO%75==0){const e=ENT.find(q=>q.b==='U'&&!q.muerto&&!q.fuera&&!q.mudo&&!q.en&&!q.rend);if(e)herir(e,300,{dx:0,dz:1,por:JUG});const a=ESQ&&ESQ.a;if(a&&!a.hecho_&&quedan('U')>3){a.hecho_=1;a.hp-=40}}
 paso(1/30)}return 'sigue '+RELOJ.toFixed(0)+' U'+quedan('U')}catch(e){return 'FALLA '+e.stack.slice(0,500)}},her);if(!/sigue/.test(r))break}
console.log(r);for(const l of await p.evaluate(()=>DIRC.log))console.log(l.join(' | '));console.log('err',err.slice(0,4));await fin()})()
