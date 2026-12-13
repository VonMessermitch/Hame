window.EV=[];window.FR=0;
window.DC={
 wrap(){if(this.w)return;this.w=1;const W=(n,k)=>{try{const f=eval(n);if(typeof f!=='function')return;eval(n+'=function(){EV.push([FR,"'+k+'"]);return f.apply(this,arguments)}')}catch(e){}};W('boom9','boom');W('boom14','boom');W('fire','fire');W('atFire17','at');W('swordAtk','sword');W('throwG','gren');W('mgFire','mg')},
 boom(x,z,k){boom9(x,z,k||1.2)},
 veh(i){const l=(VEH32.list||[]).filter(v=>v.g&&v.g.position&&v.alive!==false);return i===undefined?l:l[i]},
 vehNear(p){let b=null,bd=1e9;for(const v of this.veh()){const d=v.g.position.distanceTo(p);if(d<bd){bd=d;b=v}}return b},
 en(){return enemies.filter(e=>e.g&&e.hp>0)},
 enNear(p){let b=null,bd=1e9;for(const e of this.en()){const d=e.g.position.distanceTo(p);if(d<bd){bd=d;b=e}}return b},
 orbit(c,r,a,h,ly){cam.position.set(c.x+Math.sin(a)*r,c.y+h,c.z+Math.cos(a)*r);cam.lookAt(c.x,c.y+(ly===undefined?1.3:ly),c.z)},
 at(px,py,pz,lx,ly,lz,roll){cam.position.set(px,py,pz);cam.lookAt(lx,ly,lz);if(roll)cam.rotation.z+=roll},
 fov(f){if(cam.fov!==f){cam.fov=f;cam.updateProjectionMatrix()}},
 hide(){if(typeof VM13!=="undefined"&&VM13.scene)VM13.scene.visible=false;P.g.visible=false},
 L(a,b,u){return a+(b-a)*u},
 ease(u){return u*u*(3-2*u)},
 // posicion local a nivel con desplazamiento X
 gnd(x,z){try{return floorAt(x,z)}catch(e){return 0}}
};1
