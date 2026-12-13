// cap2.js shot.json  -> frames/<id>/NNNN.jpg  (24 fps, VW x VH)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const SP='/tmp/claude-0/-home-user-Hame/5d5650fd-a54f-503b-9ccd-dc894a3ecc4e/scratchpad';
const HTML='/home/user/Hame/Sombras_sobre_el_Nilo_1909_v50.html';
const AP=require(SP+'/v50/mis/ap.js');
const LIB=fs.readFileSync(__dirname+'/lib.js','utf8');const DIR=fs.readFileSync(SP+'/trailer/dir.js','utf8');
const shot=JSON.parse(fs.readFileSync(process.argv[2]));
const W=+(process.env.VW||960),H=+(process.env.VH||402),FPS=24;
(async()=>{const out=path.join(__dirname,'frames',shot.id);fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:W,height:H}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+HTML);await p.waitForTimeout(1200);await p.evaluate(AP);await p.evaluate(DIR);await p.evaluate(LIB);
await p.evaluate(()=>{window.AudioContext=undefined;window.webkitAudioContext=undefined;window.requestAnimationFrame=()=>0;});
await p.evaluate(`(()=>{const s=document.getElementById('lvsel');s.value='${shot.level}';s.dispatchEvent(new Event('change'));const c=document.getElementById('cp${shot.level}');if(c)c.value='${shot.cp||1}';document.getElementById('go').click();AP.hook();})()`);
await p.waitForTimeout(2000);
await p.evaluate(`(()=>{for(let i=0;i<400&&!playing;i++){if(i%20==5){const k=document.getElementById('skip');if(k)k.click()}update(.04)}})()`);
if(shot.warm)await p.evaluate(`(()=>{for(let i=0;i<${Math.round(shot.warm/0.04)};i++){AP.step(.04)}})()`);
await p.evaluate(()=>{rend.domElement.id='mainc'});
await p.addStyleTag({content:'body>*:not(canvas){display:none!important}canvas:not(#mainc){display:none!important}'});
await p.evaluate('DC.wrap()');if(shot.setup){try{console.log('setup:',JSON.stringify(await p.evaluate(shot.setup)).slice(0,1500))}catch(e){console.log('SETUPERR',e.message.slice(0,300))}}
const n=Math.round(shot.dur*FPS),sl=shot.slow||1,t0=Date.now();
for(let i=0;i<n;i++){
 const t=i/FPS,u=i/Math.max(1,n-1);
 try{await p.evaluate(`(()=>{FR=${i};const t=${t},u=${u},dur=${shot.dur};${shot.pre||''};if(!${shot.freeze?1:0}){const sub=${shot.sub||1};for(let k=0;k<sub;k++)AP.step(${1/FPS/sl}/sub)};if(typeof blurV!=='undefined')blurV=0;${shot.fp?'':'DC.hide();'}if(typeof shake!=='undefined')shake=Math.min(shake,.3);${shot.cam||''};draw();})()`)}catch(e){console.log('ERR',i,e.message.slice(0,200));break}
 await p.screenshot({path:path.join(out,String(i).padStart(4,'0')+'.jpg'),type:'jpeg',quality:90});
}
fs.writeFileSync(path.join(out,'ev.json'),JSON.stringify(await p.evaluate('EV')));console.log(shot.id,'done',n,(Date.now()-t0)/1000,'s',[...new Set(errs)].slice(0,3));
await b.close()})();
