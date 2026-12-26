// node sonda.cjs FASE 'expresión evaluada con el mapa armado'
(async()=>{const [f,ex]=process.argv.slice(2);const {p,err,fin}=await require('../base_prueba.cjs')({w:800,h:360});
const r=await p.evaluate(async([f,ex])=>{await CAPTURAS.listo;calidad(1);await pideOri(PIDE.col1);iniciar(COLCAP,+f);for(let i=0;i<60;i++)paso(1/30);
window.mapaTxt=(x0,x1,z0,z1,d,r)=>{let s='';for(let z=z0;z<=z1;z+=d){let l=z.toFixed(1).padStart(7)+' ';for(let x=x0;x<=x1;x+=d){const o={x,z,y:suelo(x,z)};empuja(o,r||.34,1.5);const libre=hyp(o.x-x,o.z-z)<.02,n=MUN.nav.C[navK(x,z)];l+=libre?(n?'n':'.'):(n?'#':'x')}s+=l+'\n'}return 'x '+x0+'..'+x1+' paso '+d+'\n'+s};return eval(ex)},[f,ex]);console.log(r);console.log(err);await fin()})()
