const run=n=>`(()=>{for(let i=0;i<${n};i++){update(.033)}return 1})();`;
const ovl=require('./s2.js')[3].eval.replace("const R_=Math.hypot(X+A[k].x-(X+20),A[k].z+90)+Math.max(A[k].w,A[k].d)/2;","let R_=0;for(const sx of[-1,1])for(const sz of[-1,1])R_=Math.max(R_,Math.hypot(A[k].x+sx*A[k].w/2-20,A[k].z+sz*A[k].d/2+90));");
module.exports=[{eval:'window.AudioContext=undefined;window.webkitAudioContext=undefined;1'},
{eval:"document.getElementById('lvsel').value='11';document.getElementById('ex11').value='9';document.getElementById('go').click();'ok'",wait:1500},
{eval:run(10)+ovl},
{eval:"(()=>{const n=npc11(X11+5,5,{name:'t',hat:'helm',hatC:CAMP.helm,gun:'r'});const b=EIS50.bake(n.g,{flat:true});scene.add(b);b.position.set(X11+8,0,5);let m=0,v=0;b.traverse(o=>{if(o.isMesh){m++;v+=o.geometry.attributes.position.count}});let m0=0;n.g.traverse(o=>{if(o.isMesh)m0++});return JSON.stringify({orig:m0,baked:m,verts:v,vc:b.children.map(c=>!!c.geometry.attributes.color)})})()",shot:'bk.png'},
{eval:"(()=>{const n=NPC11[NPC11.length-1];cam.position.set(X11+8,1.6,9);cam.lookAt(X11+8,1.2,5);rend.render(scene,cam);return 1})()",shot:'bk2.png'}];
