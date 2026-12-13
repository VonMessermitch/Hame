const run=n=>`(()=>{for(let i=0;i<${n};i++){update(.033);if(P.hp<40)P.hp=100}return 1})();`;
const skip=`(()=>{for(let k=0;k<6&&L9.cine;k++){L9.skip=1;update(.033)}return 1})();`;
const st="JSON.stringify({lv:level,ph:L11.ph,st:L11.st,cur:EIS50.cur&&EIS50.cur.id,cine:L9.cine,obj:document.getElementById('obj').textContent.slice(0,60),p:[Math.round(P.g.position.x-X11),Math.round(P.g.position.z)],cp:L11.cp&&[Math.round(L11.cp[0]-X11),Math.round(L11.cp[1])],err:EIS50.err,done:Object.keys(EIS50.done),calls:rend.info.render.calls,tris:rend.info.render.triangles})";
module.exports=[{eval:'window.AudioContext=undefined;window.webkitAudioContext=undefined;JSON.stringify({v:EIS50.v,ver:EIS50.ver,stations:EIS50.list.map(s=>s.id+(s.stub?"(stub)":s.off?"(off)":"")).join(),opts:[...document.getElementById("ex11").options].map(o=>o.value).join(),dc:[...document.getElementById("doctrine").options].map(o=>o.text).join("|")})'},
{eval:"document.getElementById('lvsel').value='11';document.getElementById('ex11').value='2';document.getElementById('go').click();'ok'",wait:1500},
{eval:run(10)+st,shot:'a0.png'},
{eval:"EIS50.debug=true;EIS50.list.forEach(s=>{if(s.dummy)s.off=false});go11(3);"+run(3)+st},
{eval:"P.g.position.set(X11+30,0,-34);"+run(5)+st},
{eval:"P.g.position.set(X11-38,0,-34);"+run(5)+st},
{eval:run(5)+st+";"},
{eval:"EIS50.report()"},
{eval:"calls"==0?'':"JSON.stringify(Object.keys(EIS50.rep))"}];
