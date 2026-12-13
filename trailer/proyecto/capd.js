// director: node capd.js shot.json   (shot: level,cp,warm,dist,dur,mode,slow,fov)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const HTML='/home/user/Hame/Sombras_sobre_el_Nilo_1909_v50.html';
const AP=require('/tmp/claude-0/-home-user-Hame/5d5650fd-a54f-503b-9ccd-dc894a3ecc4e/scratchpad/v50/mis/ap.js');
const DIR=fs.readFileSync(path.join(__dirname,'dir.js'),'utf8');
const shot=JSON.parse(fs.readFileSync(process.argv[2]));
const W=+(process.env.VW||540),H=+(process.env.VH||960),FPS=30;
(async()=>{const out=path.join(__dirname,'frames',shot.id);fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:W,height:H}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+HTML);await p.waitForTimeout(1500);await p.evaluate(AP);await p.evaluate(DIR);
await p.evaluate(()=>{window.AudioContext=undefined;window.webkitAudioContext=undefined;window.requestAnimationFrame=()=>0;});
await p.evaluate(`(()=>{const s=document.getElementById('lvsel');s.value='${shot.level}';s.dispatchEvent(new Event('change'));const c=document.getElementById('cp${shot.level}');if(c)c.value='${shot.cp||1}';document.getElementById('go').click();AP.hook();})()`);
await p.waitForTimeout(2500);
await p.evaluate(`(()=>{for(let i=0;i<400&&!playing;i++){if(i%20==5){const k=document.getElementById('skip');if(k)k.click()}update(.04)}})()`);
if(shot.warm)await p.evaluate(`(()=>{for(let i=0;i<${Math.round(shot.warm/0.04)};i++){AP.step(.04)}})()`);
await p.evaluate(()=>{rend.domElement.id='mainc'});
if(shot.hud==='lite')await p.addStyleTag({content:'#tc,#jz,#jb,#js,#tl,#bf,#br,#bro,#bm,#bg,#bw,#bj,#bv,#bi,#sub,#story,#skip,#feed,#obj,#arrow,#score,#combo,#style,#menu,#pause,#fpsc,#inter,#bars,#phase,#st,#stw,#plant,#gar,button,.ctl{display:none!important}'});
else await p.addStyleTag({content:'body>*:not(canvas){display:none!important}canvas:not(#mainc){display:none!important}'});
if(shot.stageP)console.log('stageP',await p.evaluate(`DIR.stageP(${shot.stageP},${shot.yaw===undefined?'undefined':shot.yaw})`));if(shot.stage)console.log('stage',await p.evaluate(`DIR.stage(${shot.stage})`));if(shot.dist!==0)console.log('tele',await p.evaluate(`DIR.tele(${shot.dist||40})`));
if(shot.fov)await p.evaluate(`cam.fov=${shot.fov};cam.updateProjectionMatrix()`);
const n=Math.round(shot.dur*FPS),sl=shot.slow||1,t0=Date.now();
for(let i=0;i<n;i++){
 const bm=(shot.boom&&i%shot.boom===shot.boom-1)?'{const e=DIR.tgt;if(e)boom(e.g.position)}':'';
 await p.evaluate(`(()=>{const t=${i/FPS};${shot.nogun?'':'DIR.gun();'}${shot.walk?'DIR.walk('+shot.walk+','+(1/FPS/sl)+');':''}AP.step(${1/FPS/sl});${bm};${shot.gren&&i===shot.gren?'P.grenades=3;P.gcd=0;throwG();':''}blurV=Math.min(blurV,.06);if(typeof shake!=='undefined')shake=Math.min(shake,.35);DIR.cam('${shot.modes?shot.modes[Math.floor(i/(n/shot.modes.length))]:(shot.mode||'fp')}',t%${shot.seg||shot.dur},${shot.seg||shot.dur});draw();})()`);
 await p.screenshot({path:path.join(out,String(i).padStart(4,'0')+'.jpg'),type:'jpeg',quality:88});
}
console.log(shot.id,'done',n,(Date.now()-t0)/1000,'s',[...new Set(errs)].slice(0,3),await p.evaluate('DIR.en().length'));
await b.close()})();
