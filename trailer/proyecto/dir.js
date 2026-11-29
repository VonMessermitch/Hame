window.DIR={
 stageP(d0,yw){if(yw!==undefined)yaw=yw;const p=P.g.position,ee=this.en();const dx=-Math.sin(yaw),dz=-Math.cos(yaw);this.vp=p.clone();this.dir={x:dx,z:dz};ee.forEach((e,i)=>{const side=((i%7)-3)*3.5,fw=d0+(i%4)*5;e.g.position.set(p.x+dx*fw-dz*side,p.y,p.z+dz*fw+dx*side);e.g.rotation.y=Math.atan2(dx,dz)});return 'stagedP '+ee.length},
 walk(spd,dt){const p=P.g.position;p.x+=-Math.sin(yaw)*spd*dt;p.z+=-Math.cos(yaw)*spd*dt},t:0,n:0,sm:null,tgt:null,vp:null,dir:null,
 stage(d0){const p=P.g.position;const vs=(VEH32.list||[]).filter(v=>v.g&&v.g.position&&v.alive!==false);let v=null,bd=1e9;for(const x of vs){const d=x.g.position.distanceTo(p);if(d<bd){bd=d;v=x}}if(!v)return 'novehicle';const ee=this.en();if(!ee.length)return 'noen';const vp=v.g.position;let cx=0,cz=0;for(const e of ee){cx+=e.g.position.x;cz+=e.g.position.z}cx/=ee.length;cz/=ee.length;let dx=cx-vp.x,dz=cz-vp.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;this.vp=vp;this.dir={x:dx,z:dz};ee.forEach((e,i)=>{const side=((i%7)-3)*3.2,fw=(d0||26)+(i%4)*4;e.g.position.set(vp.x+dx*fw-dz*side,vp.y,vp.z+dz*fw+dx*side);e.g.rotation.y=Math.atan2(-dx,-dz)});p.set(vp.x-dx*4,vp.y,vp.z-dz*4);yaw=Math.atan2(-dx,-dz);return 'staged '+ee.length+' '+v.cls},
 en(){return enemies.filter(e=>e.alive!==false&&e.g&&(e.hp===undefined||e.hp>0))},
 near(pos,max){let b=null,bd=max||1e9;for(const e of this.en()){const d=e.g.position.distanceTo(pos);if(d<bd){bd=d;b=e}}return b},
 tele(dist){const p=P.g.position;const e=this.near(p);if(!e)return 'none';const q=e.g.position;let dx=p.x-q.x,dz=p.z-q.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;p.x=q.x+dx*dist;p.z=q.z+dz*dist;p.y=q.y;yaw=Math.atan2(-(q.x-p.x),-(q.z-p.z));return 'ok '+this.en().length},
 gun(){const p=P.g.position,e=this.near(p,90);P.hp=100;if(P.lives!==undefined)P.lives=3;if(!e)return;this.tgt=e;const q=e.g.position,dx=q.x-p.x,dz=q.z-p.z,h=Math.hypot(dx,dz);const ty=Math.atan2(-dx,-dz),tp=Math.atan2((q.y+1.1)-(p.y+1.6),h);let dy=ty-yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));yaw+=dy*.5;pitch+=(tp-pitch)*.5;const w=P.weapons&&P.weapons[P.cur];if(w){for(const k in w){if(typeof w[k]==='number'&&/mag|res|ammo|clip/i.test(k))w[k]=Math.max(w[k],30)}}P.cd=0;P.reloading=0;try{fire()}catch(e){}},
 cam(mode,t,dur){const p=P.g.position;const e=this.tgt&&this.tgt.alive!==false?this.tgt:this.near(p);const q=e?e.g.position:new T.Vector3(p.x-Math.sin(yaw)*20,p.y,p.z-Math.cos(yaw)*20);
  const f=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),r=new T.Vector3(f.z*-1,0,f.x);const u=t/dur;let pos,look;
  if(mode==='fp'){cam.rotation.z+=Math.sin(t*2.3)*.01;return}
  P.g.visible=false;
  if(mode==='shoulder'){pos=p.clone().addScaledVector(f,-3.2).addScaledVector(r,1.0);pos.y=p.y+2.0;look=p.clone().addScaledVector(f,18);look.y=p.y+1.4}
  else if(mode==='low'){pos=p.clone().addScaledVector(f,3+u*6).addScaledVector(r,-1.2);pos.y=p.y+.35;look=p.clone().addScaledVector(f,30);look.y=p.y+2.4}
  else if(mode==='crane'){pos=p.clone().addScaledVector(f,-10).addScaledVector(r,5);pos.y=p.y+2+u*14;look=p.clone().addScaledVector(f,20);look.y=p.y+1}
  else if(mode==='orbit'){const a=u*2.2;pos=q.clone();pos.x+=Math.sin(a)*9;pos.z+=Math.cos(a)*9;pos.y=q.y+2.2;look=q.clone();look.y+=1.3}
  else if(mode==='dolly'){pos=p.clone().addScaledVector(f,6-u*10).addScaledVector(r,2.2);pos.y=p.y+1.4;look=q.clone();look.y+=1.4}
  else if(mode==='vorbit'||mode==='vlow'||mode==='vside'){const vs=(VEH32.list||[]).filter(v=>v.g&&v.g.position&&v.alive!==false);let v=null,bd=1e9;for(const x of vs){const d=x.g.position.distanceTo(p);if(d<bd){bd=d;v=x}}const vp=v?v.g.position:q;
    if(mode==='vorbit'){const a=u*1.8+.6;pos=vp.clone();pos.x+=Math.sin(a)*13;pos.z+=Math.cos(a)*13;pos.y=vp.y+2.6;look=vp.clone();look.y+=1.5}
    else if(mode==='vlow'){const a=.9;pos=vp.clone();pos.x+=Math.sin(a)*(9-u*3);pos.z+=Math.cos(a)*(9-u*3);pos.y=vp.y+.5;look=vp.clone();look.y+=2.2}
    else{const a=Math.PI/2+u*.5;pos=vp.clone();pos.x+=Math.sin(a)*(7+u*4);pos.z+=Math.cos(a)*(7+u*4);pos.y=vp.y+1.7;look=vp.clone();look.y+=1.4}}
  else if(mode==='battle'){const ee=this.en();let cx=0,cz=0;for(const x of ee){cx+=x.g.position.x;cz+=x.g.position.z}const n=ee.length||1;cx/=n;cz/=n;const cen=new T.Vector3(cx,p.y,cz);const dir=cen.clone().sub(p).setY(0).normalize();pos=p.clone().addScaledVector(dir,25+u*10);pos.y=p.y+1.1+u*1.5;pos.x+=dir.z*6;pos.z-=dir.x*6;look=cen.clone().addScaledVector(dir,-8);look.y=p.y+2}
  else if(mode==='vbattle'){const d=this.dir||{x:0,z:-1},vp=this.vp||p;pos=new T.Vector3(vp.x-d.x*(9-u*3)-d.z*3.5,vp.y+1.6+u*.6,vp.z-d.z*(9-u*3)+d.x*3.5);look=new T.Vector3(vp.x+d.x*22,vp.y+1.4,vp.z+d.z*22)}
  else if(mode==='vfront'){const d=this.dir||{x:0,z:-1},vp=this.vp||p;pos=new T.Vector3(vp.x+d.x*(12-u*4)+d.z*4,vp.y+.7,vp.z+d.z*(12-u*4)-d.x*4);look=new T.Vector3(vp.x,vp.y+1.8,vp.z)}
  else if(mode==='enemy'){pos=q.clone().addScaledVector(f,6).addScaledVector(r,-1.5);pos.y=q.y+1.5;look=q.clone();look.y+=1.3}
  cam.position.copy(pos);cam.lookAt(look);cam.rotation.z+=Math.sin(t*3)*.008}
};1
