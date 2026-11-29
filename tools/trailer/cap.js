// uso: node cap.js shot.json  -> frames en frames/<id>/
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const HTML='/home/user/Hame/Sombras_sobre_el_Nilo_1909_v50.html';
const AP=require('/tmp/claude-0/-home-user-Hame/5d5650fd-a54f-503b-9ccd-dc894a3ecc4e/scratchpad/v50/mis/ap.js');
const shot=JSON.parse(fs.readFileSync(process.argv[2]));
const W=+(process.env.VW||540),H=+(process.env.VH||960),FPS=30;
(async()=>{const out=path.join(__dirname,'frames',shot.id);fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:W,height:H}});const errs=[];
p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+HTML);await p.waitForTimeout(1500);
await p.evaluate(AP);
await p.evaluate(()=>{window.AudioContext=undefined;window.webkitAudioContext=undefined;window.requestAnimationFrame=()=>0;});
await p.evaluate(`(()=>{const s=document.getElementById('lvsel');s.value='${shot.level}';s.dispatchEvent(new Event('change'));const c=document.getElementById('cp${shot.level}');if(c)c.value='${shot.cp||1}';document.getElementById('go').click();AP.hook();})()`);
await p.waitForTimeout(2500);
await p.evaluate(`(()=>{for(let i=0;i<400&&!playing;i++){if(i%20==5){const k=document.getElementById('skip');if(k)k.click()}update(.04)}})()`);
// calentamiento con autopiloto
if(shot.warm)await p.evaluate(`(()=>{for(let i=0;i<${Math.round(shot.warm/0.04)};i++){AP.step(.04)}})()`);
if(shot.setup)console.log("setup:",await p.evaluate(shot.setup));
if(shot.hud===false){await p.evaluate(()=>{rend.domElement.id='mainc'});await p.addStyleTag({content:'body>*:not(canvas){display:none!important}canvas:not(#mainc){display:none!important}'});}
const n=Math.round(shot.dur*FPS);const t0=Date.now();
for(let i=0;i<n;i++){
 await p.evaluate(`(()=>{const t=${i/FPS};${shot.drive||'AP.step(1/30)'};${shot.cam||''};draw();})()`);
 await p.screenshot({path:path.join(out,String(i).padStart(4,'0')+'.jpg'),type:'jpeg',quality:88});
 if(i==10)console.log('10 frames',(Date.now()-t0)/1000,'s');
}
console.log(shot.id,'done',n,'frames',(Date.now()-t0)/1000,'s','errs',[...new Set(errs)].slice(0,3));
await b.close()})();
