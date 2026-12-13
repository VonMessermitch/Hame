const run=n=>`(()=>{for(let i=0;i<${n};i++){update(.033);if(P.hp<40)P.hp=100}return 1})();`;
const meas=(x,z,yw)=>`(()=>{P.g.position.set(X11+${x},0,${z});yaw=${yw||0};for(let i=0;i<3;i++)update(.033);rend.info.reset&&rend.info.reset();rend.render(scene,cam);return JSON.stringify({at:[${x},${z}],calls:rend.info.render.calls,tris:rend.info.render.triangles,geo:rend.info.memory.geometries})})()`;
const cnt=`(()=>{let m=0;KOL.g.traverse(o=>{if(o.isMesh)m++});let v=0;KOL.g.traverse(o=>{if(o.isMesh)v+=o.geometry.attributes.position.count});const h=L11.horse.g;let hm=0,hv=0;h.traverse(o=>{if(o.isMesh){hm++;hv+=o.geometry.attributes.position.count}});const d=L11.draco.g;let dm=0,dv=0;d.traverse(o=>{if(o.isMesh){dm++;dv+=o.geometry.attributes.position.count}});const n=NPC11.length;return JSON.stringify({kollerMeshes:m,kollerVerts:v,horse:[hm,hv],draco:[dm,dv],npc11:n,scene:scene.children.length,obstB:obstB.length,obst:obst.length,push:PUSH22.length})})()`;
const ovl=`(()=>{const out=[],A=EIS50.A,X=X11;const keys=Object.keys(A).filter(k=>!A[k].ex);const box=k=>{const a=A[k];return{k,x0:X+a.x-a.w/2,x1:X+a.x+a.w/2,z0:a.z-a.d/2,z1:a.z+a.d/2}};
const mg=1.0;for(const k of keys){const b=box(k);for(const o of obstB){if(o.hw===undefined||o.hd===undefined)continue;if(Math.abs(o.x-(b.x0+b.x1)/2)<o.hw+(b.x1-b.x0)/2+mg&&Math.abs(o.z-(b.z0+b.z1)/2)<o.hd+(b.z1-b.z0)/2+mg){out.push([k,'obstB',+(o.x-X).toFixed(1),+o.z.toFixed(1),o.hw,o.hd])}}
for(const o of obst){if(o.x===undefined)continue;const r=o.r||1;if(o.x>b.x0-r-mg&&o.x<b.x1+r+mg&&o.z>b.z0-r-mg&&o.z<b.z1+r+mg)out.push([k,'obst',+(o.x-X).toFixed(1),+o.z.toFixed(1),r])}
for(const o of PUSH22){const p=o.g.position;if(p.x>b.x0-1&&p.x<b.x1+1&&p.z>b.z0-1&&p.z<b.z1+1)out.push([k,'push',+(p.x-X).toFixed(1),+p.z.toFixed(1)])}
for(const k2 of keys){if(k2<=k)continue;const c=box(k2);if(b.x0<c.x1&&b.x1>c.x0&&b.z0<c.z1&&b.z1>c.z0)out.push([k,'x',k2])}
const R_=Math.hypot(X+A[k].x-(X+20),A[k].z+90)+Math.max(A[k].w,A[k].d)/2;if(R_>205)out.push([k,'fuera_r205',+R_.toFixed(0)])}
return JSON.stringify(out)})()`;
module.exports=[{eval:'window.AudioContext=undefined;window.webkitAudioContext=undefined;1'},
{eval:"document.getElementById('lvsel').value='11';document.getElementById('ex11').value='9';document.getElementById('go').click();'ok'",wait:1500},
{eval:run(30)+cnt},{eval:ovl},
{eval:meas(0,0,0)},{eval:meas(0,0,Math.PI)},{eval:meas(-40,40,Math.PI/2)},{eval:meas(100,30,0)},{eval:meas(60,-40,Math.PI)},{eval:meas(172,-30,Math.PI/2)},{eval:meas(-130,-12,Math.PI/2)},{eval:meas(30,-34,Math.PI),shot:'g.png'}];
