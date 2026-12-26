// fp_secuencia.cjs PREFIJO 'js de preparación' '[[cuadros, "js antes (opcional)"], ...]' : secuencia en primera persona jugando col1 (cwd = copia, después de build)
// En la preparación hay: fpCorre(n), fpHasta(cond, seg), fpUsa(/texto/) (aprieta usar), fpVa(x, z, yaw, pit).
(async()=>{const [pre,js,L]=[process.argv[2],process.argv[3],JSON.parse(process.argv[4])];const {p,fin,err}=await require(process.env.BASE||'./base_prueba.cjs')({w:+process.env.W||900,h:+process.env.H||430});
console.log(await p.evaluate(async js=>{await CAPTURAS.listo;calidad(2);await pideOri(PIDE.col1);
window.fpCorre=(n)=>{for(let i=0;i<n;i++){JUG.hp=100;paso(1/30)}};
window.fpHasta=(c,s)=>{for(let i=0;i<(s||60)*30;i++){if(c())return 1;fpCorre(1)}return 0};
window.fpUsa=(re,s)=>{let u;if(!fpHasta(()=>(u=USOS.find(q=>re.test(q.txt))),s))return 0;JUG.x=u.x;JUG.z=u.z+.3;fpCorre(2);usar();return 1};
window.fpVa=(x,z,yaw,pit)=>{JUG.x=x;JUG.z=z;JUG.y=suelo(x,z);if(yaw!==undefined)JUG.yaw=yaw;if(pit!==undefined)JUG.pit=pit;};
try{return String(await (new Function('return (async()=>{'+js+'})()'))())}catch(e){return 'FALLA '+e.stack.slice(0,600)}},js));
let i=0;for(const [n,antes] of L){const info=await p.evaluate(([n,antes])=>{try{if(antes)(0,eval)(antes);fpCorre(n);pasoLuz(1/30);REN.info.reset();REN.render(ESC,CAM);return JUG.st+' '+(window.COLG_&&COLG_.on||'')+' '+REN.info.render.calls}catch(e){return 'FALLA '+e.stack.slice(0,500)}},[n,antes||'']);console.log(i,info);await p.screenshot({path:pre+String(i++).padStart(2,'0')+'.jpg',type:'jpeg',quality:84})}
console.log('err',err.slice(0,4));await fin()})()
