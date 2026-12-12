/* =====================================================================
   v30 · OPERACIÓN NACHTFALL — El salto sobre Taikin (nivel 16)
   Eisenmark · Fuerzas Aerotransportadas · 03:33
   Reutiliza: base y cepelín del cap. XI (v23), edificios urbanos (bld14),
   tren (mkTrain22), camión (mkTruck13), sigilo y patrullas (v25),
   IA aliada v30, biblioteca v30_lib (paracaidista, AA híbrido, 88 mm, baliza)
   ===================================================================== */
const X16=120000;
const N16={built:false,on:false,ph:0,T:0,ev:{},st:0,cpPh:0,ot:'',sq:[],surv:[],aa:[],srch:[],lamps:[],paras:[],zeps:[],flares:2,foot:false,desc:null,work:null,arm:['smg','revolver'],rally:{x:40,z:-150},beacon:null,flare:null,kills:0,fl:[]};
const once16=(k,t)=>{if(N16.ev[k]||N16.T<(t||0))return false;N16.ev[k]=1;return true};
function obj16(t,x,z){obj9(t,x===undefined?undefined:X16+x,z);N16.ot=t}
function setPh16(ph){N16.ph=ph;N16.T=0;N16.ev={};N16.st=0;try{localStorage.setItem('nachtfall30cp',String(Math.max(ph,+(localStorage.getItem('nachtfall30cp')||0))))}catch(e){}}
function ob16(x,z,hw,hd,h,y0){const o={x:X16+x,z,hw,hd,h};if(y0!==undefined)o.y0=y0;obstB.push(o);return o}
function sp16(k,x,z,o){o=Object.assign({tag:'t'},o||{});if(level===16&&N16.foot&&SAFE37(o.tag)){const r=safeSpot37(x,z,o.pat);x=r[0];z=r[1]}if(o.pat)o.pat=o.pat.map(p=>[p[0]+X16-X13,p[1]]);const e=sp13(k,x+X16-X13,z,o);e.t13=o.tag;
 const M={};M[PRG.coat]=ZH28.coat;M[PRG.pants]=ZH28.pants;M[PRG.bad]=ZH28.bad;e.g.traverse(m=>{if(!m.isMesh||!m.material||!m.material.color||m.material.vertexColors)return;const h=m.material.color.getHex();if(M[h]!==undefined)m.material=mc30(M[h])});zhKit30(e,o.kind||(k==='bar'?'support':'line'));if(o.y)e.g.position.y=o.y;return e}
const alive16=tag=>enemies.filter(e=>e.t13===tag&&e.hp>0);
/* =====================================================================
   TAIKIN: periferia agrícola (zona de salto), perímetro, patio ferroviario,
   canal con puentes, barrios residenciales, fábricas y complejo militar
   ===================================================================== */
function gable16(q,x,z,w,d,h,col,roof){const X=X16;pBox(q,w,h,d,col,X+x,h/2,z);const rh=Math.min(w,d)*.42;for(const s of[-1,1]){pBox(q,w+.6,.22,d*.6,roof,X+x,h+rh/2,z+s*d*.25,s*.62,0,0);pBox(q,w+.62,.08,d*.5,0x2a2a30,X+x,h+rh/2+.14,z+s*d*.24,s*.62,0,0)}for(let i=0;i<5;i++){const k=1-i/5;pBox(q,.2,rh/5,d*k,col,X+x-w/2,h+rh/10+i*rh/5,z);pBox(q,.2,rh/5,d*k,col,X+x+w/2,h+rh/10+i*rh/5,z)}
 for(let i=0;i<Math.floor(w/2.6);i++)for(const s of[-1,1]){const wx=X+x-w/2+1.3+i*2.6;pBox(q,1,1.2,.08,R()<.25?0xd8a050:0x161820,wx,h*.55,z+s*(d/2+.04));pBox(q,.08,h,.06,0x3a2a1a,wx+1.3,h/2,z+s*(d/2+.05))}pBox(q,w+.1,.14,d+.1,0x3a2a1a,X+x,h*.5,z);ob16(x,z,w/2,d/2,h+rh)}
function block16(q,x,z,w,d,fl,col){const X=X16,H=fl*3.1;pBox(q,w,H,d,col,X+x,H/2,z);pBox(q,w+.4,.5,d+.4,shade(col,.7),X+x,H+.25,z);for(let f=0;f<fl;f++)for(let i=0;i<Math.floor(w/3);i++)for(const s of[-1,1]){const lit=R()<.26;pBox(q,1.2,1.5,.08,lit?0xffd080:0x1e2028,X+x-w/2+1.5+i*3,1.6+f*3.1,z+s*(d/2+.03))}for(let f=1;f<fl;f++)pBox(q,w+.12,.12,d+.12,shade(col,.85),X+x,f*3.1,z);ob16(x,z,w/2,d/2,H+.5)}
function factory16(q,x,z,w,d,o){const X=X16,H=9;pBox(q,w,H,d,0x5a4a40,X+x,H/2,z);for(let i=0;i<Math.floor(w/6);i++){const xx=X+x-w/2+3+i*6;pBox(q,6,.25,d*.6,0x3a3a3c,xx-1.2,H+1.4,z,0,0,.45);pBox(q,.2,2.6,d*.6,0x8a9aa0,xx+1.6,H+1.2,z)}for(let i=0;i<Math.floor(w/4);i++)pBox(q,2,3,.08,R()<.5?0xffb050:0x1a1a1e,X+x-w/2+2+i*4,4,z+d/2+.04);
 const chimneys=o&&o.ch||1;for(let c=0;c<chimneys;c++){const cx=X+x+w*(c/(chimneys)-.35),cz=z-d/2+3;pCyl(q,1.1,1.6,30,0x6a3a2a,cx,15,cz,0,0,0,10);for(let k=0;k<4;k++)pCyl(q,1.25-k*.02,1.25,.4,0x3a2a22,cx,6+k*7,cz,0,0,0,10);N16.smk.push([cx,31,cz])}ob16(x,z,w/2,d/2,H+2)}
function lattice16(q,x,z,H,w){for(const a of[-1,1])for(const b of[-1,1])beam15(q,0x3a3a36,X16+x+a*w,0,z+b*w,X16+x+a*w*.6,H,z+b*w*.6,.25);for(let y=3;y<H;y+=3)for(const a of[-1,1]){beam15(q,0x3a3a36,X16+x-w*.8,y,z+a*w*.8,X16+x+w*.8,y+2.6,z+a*w*.8,.1);beam15(q,0x3a3a36,X16+x+a*w*.8,y,z-w*.8,X16+x+a*w*.8,y+2.6,z+w*.8,.1)}}
function tower16(q,x,z){lattice16(q,x,z,9,1.8);const X=X16;pBox(q,3.6,.25,3.6,0x4a3a2a,X+x,9,z);for(const s of[-1,1]){pBox(q,3.6,1,.1,0x4a3a2a,X+x,9.6,z+s*1.75);pBox(q,.1,1,3.6,0x4a3a2a,X+x+s*1.75,9.6,z)}pBox(q,4,.2,4,0x2a2622,X+x,11.6,z);for(const a of[-1,1])for(const b of[-1,1])pBox(q,.12,2.4,.12,0x2a2622,X+x+a*1.7,10.4,z+b*1.7);ob16(x,z,1.9,1.9,9);srch16(x,11,z,1.5)}
function srch16(x,y,z,sp){const c=new T.Mesh(gc30('sc16',()=>{const g=new T.ConeGeometry(5,70,12,1,true);g.translate(0,-35,0);return g}),new T.MeshBasicMaterial({color:0xfff2c8,transparent:true,opacity:.07,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));c.position.set(X16+x,y,z);scene.add(c);const L={m:c,x:X16+x,y,z,t:R()*6,sp:sp||1,sky:y<3};N16.srch.push(L);return L}
function lamp16(x,z,h){const q=PB();pCyl(q,.08,.12,h||4,0x2a2a2a,X16+x,(h||4)/2,z,0,0,0,6);pBox(q,.6,.08,.1,0x2a2a2a,X16+x+.3,(h||4),z);pbMesh(q,scene,VCV);const l=new T.Mesh(gSph(.14,6,5),new T.MeshBasicMaterial({color:0xffd890}));l.position.set(X16+x+.55,(h||4)-.15,z);scene.add(l);const hl=new T.Mesh(gc30('hl16',()=>new T.SphereGeometry(1.8,8,6)),gc30('hlm16',()=>new T.MeshBasicMaterial({color:0xffc870,transparent:true,opacity:.13,depthWrite:false,blending:T.AdditiveBlending})));hl.position.copy(l.position);scene.add(hl);N16.lamps.push([X16+x+.55,z])}
function buildTaikin16(){if(N16.built)return;N16.built=true;N16.smk=[];const X=X16,q=PB();
 /* suelo: tierra, barro, grava, campos y calles con variación de color */{const N=90,g=new T.PlaneGeometry(1600,1600,N,N);g.rotateX(-1.5708);const pos=g.attributes.position,col=new Float32Array(pos.count*3),c=new T.Color();for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i)-100;let h;if(z>90)h=((Math.floor(x/14)+Math.floor(z/40))%3===0)?0x5a5a3a:(Math.floor(x/9)%2?0x50542f:0x46482e);else if(z>-40)h=x>-10?0x5a554c:0x50503e;else h=x>10?0x58524a:0x4c4c48;c.setHex(h).lerp(new T.Color(0x3a3628),R()*.3);col.set([c.r,c.g,c.b],i*3);if(Math.abs(x)>500||z>400||z<-500)pos.setY(i,(Math.abs(x)>500?(Math.abs(x)-500)*.15:0)+(z>400?(z-400)*.12:0)+(z<-500?(-500-z)*.12:0))}
  g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();const t=groundTex30();t.repeat.set(140,140);const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,map:t}));m.position.set(X,0,100);scene.add(m)}
 /* calles adoquinadas */for(const [x0,z0,x1,z1,w] of[[0,300,0,-320,10],[-320,-90,300,-90,9],[-320,-200,300,-200,9],[-260,120,240,120,7],[-200,-40,-200,-320,8],[120,-40,120,-320,8]]){const L=Math.hypot(x1-x0,z1-z0),a=Math.atan2(x1-x0,z1-z0);pBox(q,w,.04,L,0x2a2a2c,X+(x0+x1)/2,.02,(z0+z1)/2,0,a,0)}
 /* canal con muros y tres puentes */pBox(q,840,.05,14,0x0a1218,X,-.6,-40);for(const s of[-1,1])pBox(q,840,1.4,.8,0x5a5a56,X,.3,-40+s*7.4);const gaps=[-150,0,140];let x0=-420;for(const gx of gaps){const a=x0,b=gx-6;ob16((a+b)/2,-40,(b-a)/2,7.6,1.3);x0=gx+6}ob16((x0+420)/2,-40,(420-x0)/2,7.6,1.3);
 for(const gx of gaps){pBox(q,12,.4,16,0x5a5650,X+gx,.1,-40);for(const s of[-1,1]){pBox(q,.3,1.1,16,0x3a3a36,X+gx+s*5.8,.65,-40);ob16(gx+s*6.1,-40,.3,8,1.2)}}lattice16(q,0,-40,0,0);for(const s of[-1,1])for(let i=0;i<5;i++)beam15(q,0x3a3e42,X+s*5.6,.2,-48+i*4,X+s*5.6,4.2,-46+i*4,.2);pBox(q,12,.3,16,0x3a3e42,X,4.4,-40);
 /* ZONA DE SALTO: campos, setos, cobertizos, granero, almiares y árboles */
 for(let i=0;i<14;i++){const z=150+i*14;pBox(q,300,.5,1.2,0x1e2a18,X-80,.25,z)}for(const [x,z] of[[-120,205],[-200,160],[40,175],[-60,250]])gable16(q,x,z,8,6,3.2,0x4a3a2a,0x2a2420);gable16(q,-125,190,14,10,5,0x5a3a2a,0x2a2420);
 for(let i=0;i<20;i++)pCyl(q,1.4,1.8,1.6,0x6a5a2a,X-250+R()*300,.8,140+R()*150,0,0,0,8);
 {const tg=new T.ConeGeometry(2.2,7,7),tm=new T.MeshLambertMaterial({color:0x1a2a1a}),N=70,im=new T.InstancedMesh(tg,tm,N),M=new T.Matrix4();for(let i=0;i<N;i++){const x=-300+R()*560,z=i<40?140+R()*170:-280+R()*40;M.makeTranslation(X+x,3.5,z);im.setMatrixAt(i,M)}scene.add(im)}
 /* PERÍMETRO: trinchera, alambradas, torres de vigilancia y puesto de control */for(let x=-300;x<260;x+=4){if(Math.abs(x)<8)continue;pBox(q,4,.06,2.2,0x1a1612,X+x,.03,72);if(x%8===0){pBox(q,.1,1.2,.1,0x2a2a2a,X+x,.6,76);pBox(q,4,.03,.03,0x6a6a62,X+x+2,.9,76);pBox(q,4,.03,.03,0x6a6a62,X+x+2,.5,76)}}for(let x=-296;x<260;x+=24){if(Math.abs(x)<16)continue;ob16(x+8,76,10,.3,1.2)}
 for(const x of[-180,-40,110])tower16(q,x,66);pBox(q,.2,1,.2,0x3a3a3a,X+6,.5,74);{const bar=new T.Group();bar.position.set(X+6,1,74);const qq=PB();pBox(qq,.12,.12,12,0xd8d0c0,0,0,-6,0,1.5708,0);for(let i=0;i<5;i++)pBox(qq,.13,.13,.9,0xb02a2a,-1-i*2.2,0,0,0,1.5708,0);pbMesh(qq,bar,VCV);bar.rotation.y=0;scene.add(bar)}gable16(q,12,64,4,4,2.6,0x4a4a40,0x2a2a2a);for(let i=0;i<6;i++)pBox(q,1.2,.8,.7,0xa8986e,X-8+i*1.3,.4,78);
 {const tr=mkTruck13({col:0x3a4038});tr.position.set(X+16,0,82);tr.rotation.y=-.2;ob16(16,82,1.6,4.2,3)}
 /* PATIO FERROVIARIO: vías, trenes, almacenes, depósito de agua, grúas, carbón */for(const z of[6,14,22]){for(const s of[-.75,.75])pBox(q,360,.14,.12,0x6a6a6a,X+80,.12,z+s);for(let x=-100;x<260;x+=1.2)pBox(q,.25,.08,2.6,0x2a1e14,X+x,.05,z)}
 {const t=mkTrain22();t.g.position.set(X+60,.18,14);t.g.rotation.y=-1.5708;ob16(60,14,40,1.6,4)}for(let i=0;i<6;i++){pBox(q,9,3.2,2.8,[0x5a3a2a,0x3a4a3a,0x4a4440][i%3],X+140+i*10,1.9,22);ob16(140+i*10,22,4.5,1.4,3.6)}
 for(const [x,z,w] of[[30,44,28],[70,46,22],[110,44,26],[170,46,30]]){pBox(q,w,7,14,0x4a4440,X+x,3.5,z);pBox(q,w+1,.3,15,0x2a2a2c,X+x,7.2,z,0,0,0);pBox(q,5,5,.1,0x141414,X+x,2.5,z-7.05);ob16(x,z,w/2,7,7.4)}
 lattice16(q,215,30,10,2);pCyl(q,4,4,4,0x5a4a3a,X+215,12,30,0,0,0,12);for(let i=0;i<4;i++)pa(q,gCone(6,4,8),0x141414,X+90+i*14,2,-14,0,0,0);
 /* BARRIOS: bloques estilo Leningrado y casas bávaras de entramado */for(const [x,z,w,d,f] of[[-240,-70,40,16,5],[-180,-70,30,16,4],[-120,-70,36,16,5],[-60,-70,30,16,4],[-240,-130,30,30,5],[-150,-130,40,30,5],[-60,-130,36,30,4],[-240,-240,40,26,5],[-140,-240,30,26,4],[-60,-240,36,26,5]])block16(q,x,z,w,d,f,[0x6a5e52,0x5e5a54,0x726658,0x5a5248][(x+z+4000)%4|0]);
 for(const [x,z] of[[-260,-170],[-230,-170],[-200,-170],[-110,-170],[-80,-170],[-40,-168],[-250,-290],[-200,-290],[-150,-290]])gable16(q,x,z,10,9,6,[0xd8cfb8,0xc8b898,0xb8a888][(x+3000)%3|0],0x5a2a22);
 /* FÁBRICAS */factory16(q,60,-120,60,34,{ch:2});factory16(q,200,-110,50,30,{ch:1});factory16(q,220,-180,40,30,{ch:1});for(let i=0;i<3;i++){pCyl(q,6,6,10,0x5a5e60,X+60+i*16,5,-175,0,0,0,14);ob16(60+i*16,-175,6,6,10)}pCyl(q,.8,.8,60,0x4a4a4a,X+90,6,-155,0,0,1.5708,8);
 /* COMPLEJO MILITAR (AA-3): murallas, puerta, búnkeres, cuarteles */{const cx=150,cz=-250;for(const [x,z,w,d] of[[cx,cz+32,70,1.2],[cx,cz-32,70,1.2],[cx-35,cz,1.2,64],[cx+35,cz,1.2,64]]){if(w>10){pBox(q,(w-10)/2,4,d,0x5a5a56,X+x-w/4-2.5,2,z);pBox(q,(w-10)/2,4,d,0x5a5a56,X+x+w/4+2.5,2,z);ob16(x-w/4-2.5,z,(w-10)/4,d/2,4);ob16(x+w/4+2.5,z,(w-10)/4,d/2,4)}else{pBox(q,w,4,d,0x5a5a56,X+x,2,z);ob16(x,z,w/2,d/2,4)}}
  for(const [x,z] of[[cx-20,cz+10],[cx+20,cz+10]]){pBox(q,8,2.6,6,0x6a6a62,X+x,1.3,z);pBox(q,4,.4,.1,0x0a0a0a,X+x,1.8,z+3.05);ob16(x,z,4,3,2.8)}block16(q,cx-18,cz-20,20,10,2,0x5a5248);block16(q,cx+18,cz-20,20,10,2,0x5a5248);tower16(q,cx-33,cz+30);tower16(q,cx+33,cz+30)}
 /* farolas, carteles y barricadas */for(const [x,z] of[[6,100],[6,40],[-6,-20],[6,-60],[-6,-110],[6,-160],[-200,-100],[120,-100],[-120,-90],[60,-90],[40,-150],[-6,-210]])lamp16(x,z,4.2);
 for(const [x,z,r] of[[0,-100,0],[-200,-200,1.57],[120,-60,0]]){for(let i=0;i<5;i++)pBox(q,1.2,.8,.7,0xa8986e,X+x-3+i*1.4,.4,z);ob16(x,z,3.6,.5,1)}
for(const [x,z] of[[60,-100],[200,-92],[220,-163],[90,-14]])mkFire(X+x,z,1.4,0);
 pbMesh(q,scene,VCV);
 /* humos de chimeneas, cráteres y huellas */scatter30(X-60,200,140,[['mud',18,3,7],['tracks',0,4,5]]);scatter30(X+80,30,110,[['oil',10,2,5],['gravel',18,3,8],['crater',4,3,6]]);scatter30(X-100,-150,140,[['crater',8,3,6],['scorch',8,3,7],['mud',10,3,6]]);trackLine30(X,300,X,80);trackLine30(X+6,60,X+6,-80);
 /* POSICIONES ANTIAÉREAS */N16.aa=[aaSite16('AA-1 · posición periférica',-200,20,1),aaSite16('AA-2 · patio ferroviario',120,30,2),aaSite16('AA-3 · complejo militar',150,-250,3)];
 /* reflectores antiaéreos en tierra */for(const [x,z] of[[-210,30],[110,40],[160,-240],[-60,-140]])srch16(x,1,z,.6);}
/* posición antiaérea: anillo de sacos, cañón(es) híbrido(s), munición, reflector y guarnición latente */
function aaSite16(name,x,z,k){const X=X16,q=PB();for(let i=0;i<22;i++){const a=i/22*6.283;if(k!==3&&i>=20)continue;pBox(q,1.2,.8,.7,0xa8986e,X+x+Math.cos(a)*7,.4,z+Math.sin(a)*7,0,-a+1.57,0);if(k===3)pBox(q,1.2,.8,.7,0xa8986e,X+x+Math.cos(a)*7,1.2,z+Math.sin(a)*7,0,-a+1.57,0)}for(let i=0;i<6;i++)pBox(q,.8,.5,.5,0x5a5a36,X+x+5+(i%2)*.9,.25+(i>>1)*.5,z-3);pbMesh(q,scene,VCV);
 const guns=[];for(let i=0;i<(k===3?2:1);i++){const g=aaHybrid30({wheels:k!==3});g.position.set(X+x+(i?4:-(k===3?4:0)),0,z);g.rotation.y=R()*6;scene.add(g);guns.push(g);ob16(x+(i?4:-(k===3?4:0)),z,1.6,1.6,2)}
 let f88=null;if(k===3){f88=flak88_30({});f88.position.set(X+x-16,0,z+6);scene.add(f88);ob16(x-16,z+6,2,2,2.5)}
 return{name,x,z,k,guns,f88,alive:true,spawned:false,cd:2,charge:null}}
/* =====================================================================
   ACTUALIZACIÓN AMBIENTAL: fuego antiaéreo al cielo, reflectores, humos
   ===================================================================== */
function sky16(dt){const act=N16.aa.filter(a=>a.alive);flak37(dt);
 for(const s of N16.srch){s.t+=dt*s.sp;if(s.sky){s.m.rotation.set(Math.PI-.45+Math.sin(s.t*.7)*.3,0,Math.sin(s.t)*.5)}else{s.m.rotation.set(.6+Math.sin(s.t*.5)*.15,s.t*.6,0)}}
 N16.sk=(N16.sk||0)-dt;if(N16.sk<=0){N16.sk=.3;const p=N16.smk[R()*N16.smk.length|0];if(p)smoke(p[0],p[1],p[2],6,9,0x2a2826,2.6,.55)}
 /* destellos lejanos de fuego antiaéreo en el horizonte según la actividad que queda */N16.hz=(N16.hz||0)-dt;if(N16.hz<=0){N16.hz=(4-act.length)*1.5+1.2+R()*2;if(act.length){const x=X16+(R()-.5)*700,z=-200-R()*300;fb12(x,90+R()*60,z,6,.3,0);smoke(x,100+R()*40,z,8,4,0x121212,.2,.7)}}}
/* reflectores que barren el suelo: si iluminan al jugador, alertan a los guardias cercanos */
function srchDet16(dt){if(!N16.foot||!L13.sneak)return;const pp=P.g.position;for(const s of N16.srch){if(s.sky)continue;const dir=new T.Vector3(0,-1,0).applyEuler(s.m.rotation);if(dir.y>-.1)continue;const t=(s.y)/-dir.y,hx=s.x+dir.x*t,hz=s.z+dir.z*t;if(Math.hypot(hx-pp.x,hz-pp.z)<5&&!P.cr){N16.lit=(N16.lit||0)+dt;if(N16.lit>.8){N16.lit=0;let k=0;for(const e of enemies)if(e.hp>0&&e.unaware&&Math.hypot(e.g.position.x-pp.x,e.g.position.z-pp.z)<60&&k++<4)alert13(e);say('¡Un reflector te encontró!',1.6)}}}}
/* =====================================================================
   INTRO EN LA BASE DE CEPELINES (mapa del cap. XI, de noche)
   ===================================================================== */
function night16(dense){setSky([[0,'#03050a'],[.34,'#0c1222'],[.46,'#262636'],[.5,'#4a3426'],[.53,'#1c1e28'],[1,'#141824']]);scene.fog.color.setHex(dense?0x1a2030:0x1c2436);scene.fog.near=dense?10:24;scene.fog.far=dense?220:420;L9.fog=null;hemi.color.setHex(0x8a9ac8);hemi.groundColor.setHex(0x2a2a24);hemi.intensity=1.25;sunL.color.setHex(0xaab8e0);sunL.intensity=.78;sunL.position.set(-60,90,40)}
function zepGroup16(){if(!ZEP12)buildWorld12();if(!L12.zp){const ZP=new T.Group();ZP.position.set(X12,22,0);scene.add(ZP);ZP.add(ZEP12.Z);ZEP12.Z.position.set(-X12,-22,0);L12.zp=ZP}return L12.zp}
function base16(){const X=X12;if(N16.baseNPC)return;N16.baseNPC=[];const add=(n,line)=>{n.line=line;n.g.visible=true;n.lv=16;N16.baseNPC.push(n);return n};
 const P_=(x,z,o)=>para30(X+x,z,Object.assign({lv:16},o));
 add(P_(16,20,{name:'Jäger Hauser',act:'clean',f:2.4}),'¿Sabés por qué la operación se llama Nachtfall? Porque «Nos van a matar a todos» no entraba en el cartel.');
 add(P_(18,22.4,{name:'Jäger Pohl',act:'clean',f:-.6}),'Revisá dos veces el paracaídas. La tercera la revisás cayendo.');
 add(P_(12,28,{name:'Jäger Weiland',act:'coat',mask:true,f:1.2}),'Esta máscara huele a la última persona que la usó. Y a la anterior.');
 add(P_(10.6,29.4,{name:'Jäger Stolz',act:'idle',f:-2}),'Entonces huele a miedo. Acostumbrate, vas a oler igual en una hora.');
 add(P_(22,8,{name:'Feldwebel Ostermann',act:'point',f:-1,rank:2}),'Reiss, si te enredás en un árbol, no grites. Los árboles no ayudan y el enemigo sí escucha.');
 const off=npc11(X+5,6,{name:'Hauptmann Lindqvist',hat:'cap',hatC:0x1a1a1c,officer:true,coat:0x3a3e30,act:'argue',f:0});off.lv=16;add(off,'Nachtfall despega en diez minutos. Lo que no revisen ahora, lo revisan cayendo.');
 const mec=npc11(X-4,-14,{name:'Mecánico Ott',hat:'cap',hatC:0x3a3a36,coat:0x4a4a3a,act:'crouch',f:1.5,tools:true});mec.lv=16;add(mec,'El motor tres tose, pero llega. Probablemente. Bueno… casi seguro.');
 for(let i=0;i<4;i++){const n=P_(24+i*1.2,14+(i%2),{name:'Paracaidista',act:'idle',f:-2.2,mask:i===2});n.g.visible=true;n.lv=16;N16.baseNPC.push(n)}}
function cineBoard16(){const ZP=zepGroup16(),X=X12;const S=N16.baseNPC.filter(n=>n.name.startsWith('Jäger')||n.name==='Paracaidista'||n.name.startsWith('Feldwebel'));S.forEach((n,i)=>{n.path=[[X+8.5,16-i*.4],[X+8.5,8],[X+1,4]];n.pi=0;n.sp=2.2;n.act='walk'});
 cine9([{d:5,a:[X+20,2.6,24],la:[X+8.5,2,10],txt:'BASE DE FALKENHORST · 03:12 · OPERACIÓN NACHTFALL'},{d:4,a:[X+28,6,-30],la:[X,8,0]},{d:6,a:[X+60,40,80],b:[X+30,60,140],la:()=>[ZP.position.x,ZP.position.y,ZP.position.z],fn:()=>{}}],
  ()=>{cineFlight16()},[{t:.3,fn:()=>sayN13('Hauptmann Lindqvist','¡A bordo! ¡Arriba, arriba, que la noche no espera a nadie!',2.4)},{t:3,fn:()=>sayN13('Jäger Pohl','Si me muero, mi navaja es para Hauser. Las deudas, también.',2.6)},{t:9.2,fn:()=>{tn18('sawtooth',60,90,3,.06);nz18(0,3,'lowpass',260,120,.06)}}]);
 L9.tick=dt=>{npcUpd11(dt);if(CIN9.t>9){ZP.position.y+=dt*5;for(const n of S)n.g.visible=false}}}
/* vuelo nocturno sobre Taikin, impacto del 88 mm y salto de emergencia */
function cineFlight16(){const ZP=zepGroup16();if(WORLD12)WORLD12.visible=false;buildTaikin16();night16(false);ZP.position.set(X16-620,240,520);ZP.rotation.set(0,-.785,0);N16.zepT=ZP.position;const fwd=()=>new T.Vector3(Math.sin(ZP.rotation.y-Math.PI),0,Math.cos(ZP.rotation.y-Math.PI));
 const eng=new T.Vector3(14,-6,-28);let hit=false;cam.far=4200;cam.updateProjectionMatrix();
 L9.tick=dt=>{const t=CIN9.t,f=fwd();ZP.position.addScaledVector(f,dt*(hit?9:14));if(hit){ZP.rotation.z+=(.12-ZP.rotation.z)*dt*.4;ZP.position.y-=dt*2.4;if(R()<dt*14){const w=ZP.localToWorld(eng.clone());smoke(w.x,w.y,w.z,6,6,0x1a1a1a,1,.8);if(R()<.4)fb12(w.x,w.y,w.z,4,.3,1)}}sky16(dt);npcUpd11(dt)};
 cine9([{d:5,a:()=>{const p=ZP.position;return[p.x+60,p.y+20,p.z+90]},la:()=>[ZP.position.x,ZP.position.y-5,ZP.position.z],txt:'03:33 · SOBRE LA COSTA DE ZHENG-HUA'},
  {d:6,a:()=>{const p=ZP.position;return[p.x-6,p.y-24,p.z-4]},la:()=>[X16,10,-120],txt:'TAIKIN'},
  {d:6,a:()=>{const p=ZP.position;return[p.x+90,p.y-30,p.z-40]},la:()=>[ZP.position.x,ZP.position.y-8,ZP.position.z]},
  {d:5,a:()=>{const p=ZP.position;return[p.x-30,p.y-14,p.z+50]},la:()=>{const w=ZP.localToWorld(eng.clone());return[w.x,w.y,w.z]}},
  {d:5,a:()=>{const p=ZP.position;return[p.x+4,p.y-22,p.z+6]},la:()=>[ZP.position.x+20,ZP.position.y-200,ZP.position.z-40]}],
  ()=>{L9.tick=null;startDescent16()},
  [{t:.3,fn:()=>radio28('Nachtfall','A todas las secciones: cruzamos la costa. Taikin a doce minutos.',2.6)},{t:5.5,fn:()=>sayN13('Gefreiter Reiss','Mirá esas luces… parece una feria.',1.8)},{t:7.6,fn:()=>sayN13('Feldwebel Ostermann','Una feria donde los premios son de ochenta y ocho milímetros.',2.6)},{t:11.4,fn:()=>sayN13('Vigía','¡Reflectores! ¡Fuego antiaéreo a babor!',2)},
   {t:17.2,fn:()=>{hit=true;const w=ZP.localToWorld(eng.clone());bx12(w.x,w.y,w.z,1.4);shake=2.4;expSnd(cam.position.x,cam.position.z,2);sayN13('Vigía','¡Impacto en el motor dos! ¡Fuego en la góndola de motores!',2.4);N16.alarm=true},must:true},
   {t:19.8,fn:()=>sayN13('Hauptmann Lindqvist','¡Perdemos altura! ¡Salto de emergencia! ¡Todos fuera, ya!',2.4)},{t:22.4,fn:()=>sayN13('Feldwebel Ostermann','¡Lejos de la zona prevista o muertos en la prevista! ¡Elijan rápido!',2.4)}]);
 L9.tick=L9.tick}
/* =====================================================================
   SALTO INTERACTIVO: caída libre, apertura, dirección, aterrizaje y rescate
   ===================================================================== */
function startDescent16(){const ZP=zepGroup16();setPh16(2);WC.x=X16;WC.z=-60;WC.r=700;N16.zepT=null;N16.foot=false;const p=P.g.position;p.set(X16-250,200,250);P.vy=0;yaw=Math.PI*.85;pitch=-.4;fpv=true;P.g.visible=false;
 N16.desc={open:false,vy:-26,vx:0,vz:0,can:canopy30(0x7a7a5c),mask:true};N16.desc.can.visible=false;scene.add(N16.desc.can);$('mask16').style.display='block';
 obj16('SALTO · ESPACIO / USAR abre el paracaídas · WASD o joystick para dirigir · aterrizá lejos de las luces');$('tc').style.display='block';
 /* la escuadra cae dispersa por los campos */N16.paras=[];const spots=[[-120,200],[-30,232],[-200,158],[40,180],[-80,262],[-150,240]];spots.forEach((s,i)=>{const n=para30(X16+s[0]+(R()-.5)*20,s[1]+(R()-.5)*20,{name:['Feldwebel Ostermann','Gefreiter Lutz','Jäger Brandt','Jäger Nowak','Jäger Hauser','Jäger Weiland'][i],w:i===0?'smg':i===3?'lmg':'r',mask:true,lv:16,rank:i===0?2:0});n.g.position.y=150+R()*60;n.desc=1;n.can=canopy30(0x6a6a50);scene.add(n.can);n.lock=true;n.land=s;N16.paras.push(n)});
 ZP.position.set(X16-200,180,180)}
function descentUpd16(dt){const d=N16.desc,p=P.g.position;if(!d)return;let f=(keys.KeyW?1:0)-(keys.KeyS?1:0),r=(keys.KeyD?1:0)-(keys.KeyA?1:0);if(typeof tmOn!=='undefined'&&tmOn){f=-tm.y;r=tm.x}
 const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);const hs=d.open?5:7;d.vx+=((fx*f+rx*r)*hs-d.vx)*Math.min(1,dt*(d.open?1.2:2));d.vz+=((fz*f+rz*r)*hs-d.vz)*Math.min(1,dt*(d.open?1.2:2));
 if(!d.open&&(keys.Space||keys.KeyE||d.req||p.y<110)){d.open=true;d.can.visible=true;tn18('sawtooth',300,80,.6,.08);nz18(0,.8,'bandpass',600,300,.12);shake=1.2;say('¡Paracaídas abierto!',1.2)}
 const tv=d.open?(p.y<8&&f>0?-3.4:-5.4):-30;d.vy+=(tv-d.vy)*Math.min(1,dt*(d.open?2.4:.8));p.x+=(d.vx+.8)*dt;p.z+=d.vz*dt;p.y+=d.vy*dt;
 if(d.can.visible){d.can.position.set(p.x,p.y+.2,p.z);d.can.rotation.set(Math.sin(time*1.3)*.05-d.vz*.01,yaw,Math.sin(time*.9)*.05+d.vx*.01)}
 cam.position.set(p.x,p.y+1.6,p.z);cam.rotation.order='YXZ';cam.rotation.set(pitch,yaw,Math.sin(time*1.7)*.03*(d.open?1:2));if(!d.open){cam.position.x+=(R()-.5)*.05;cam.position.y+=(R()-.5)*.05}
 N16.wt=(N16.wt||0)-dt;if(N16.wt<=0){N16.wt=d.open?1.4:.35;nz18(0,d.open?1.4:.5,'bandpass',d.open?400:900,200,d.open?.03:.07)}
 $('pr').textContent=d.open?'ALTURA '+Math.max(0,Math.round(p.y))+' m · tirá hacia adelante para frenar al aterrizar':'CAÍDA LIBRE · '+Math.round(p.y)+' m · ESPACIO / USAR: ¡abrí el paracaídas!';
 for(const n of N16.paras){if(!n.desc)continue;const g=n.g.position;g.y-=dt*(g.y>100?14:5.2);g.x+=(X16+n.land[0]-g.x)*dt*.15;g.z+=(n.land[1]-g.z)*dt*.15;n.can.position.set(g.x,g.y+.2,g.z);n.act='climb';if(g.y<=0){g.y=0;n.desc=0;scene.remove(n.can);n.act='crouch'}}
 if(p.y<=0){land16()}}
function land16(){const d=N16.desc,p=P.g.position;p.y=0;let x=p.x,z=p.z,bad=false;const inObs=(x,z)=>obstB.some(o=>Math.abs(x-o.x)<o.hw+.3&&Math.abs(z-o.z)<o.hd+.3&&o.h>1.2);if(inObs(x,z)||Math.abs(z+40)<8||Math.hypot(x-X16,z+100)>650){bad=true;for(let r=3;r<80;r+=3){let ok=false;for(let a=0;a<6.28;a+=.5){const nx=x+Math.cos(a)*r,nz=z+Math.sin(a)*r;if(!inObs(nx,nz)&&Math.abs(nz+40)>9&&Math.hypot(nx-X16,nz+100)<640){x=nx;z=nz;ok=true;break}}if(ok)break}}
 p.set(x,0,z);if(bad)say('Aterrizaje complicado… te soltás del arnés y llegás a terreno firme.',2.4);else say('¡Tocás tierra! Rodás y soltás el arnés.',1.8);shake=1;nz18(0,.4,'lowpass',300,100,.15);
 scene.remove(d.can);N16.desc=null;$('mask16').style.display='none';$('pr').textContent='';N16.foot=true;P.g.visible=true;P.vy=0;fpv=true;yaw=Math.PI*.9;pitch=0;go16(3)}
/* =====================================================================
   FASES DE LA MISIÓN
   ===================================================================== */
function go16(ph,jump){setPh16(ph);if([3,5,6].includes(ph))N16.cpPh=ph;L9.tick=null;$('fade12').style.opacity=0;
 if(jump){WC.x=X16;WC.z=-60;WC.r=700;buildTaikin16();night16(false);if(WORLD12)WORLD12.visible=false;for(const e of[...enemies])kill(e);N16.foot=true;P.g.visible=true;$('mask16').style.display='none';const S={3:[-150,215],5:[-150,80],6:[30,-120]}[ph]||[-150,215];P.g.position.set(X16+S[0],0,S[1]);P.vy=0;yaw=Math.PI;pitch=0;
  if(!N16.paras.length){const SP=[[-120,200],[-30,232],[-200,158],[40,180]];N16.paras=[0,1,2,3].map(i=>{const n=para30(X16+SP[i][0],SP[i][1],{name:['Feldwebel Ostermann','Gefreiter Lutz','Jäger Brandt','Jäger Nowak'][i],w:i===0?'smg':i===3?'lmg':'r',lv:16,rank:i===0?2:0});n.land=SP[i];return n})}if(ph>=5){for(const n of N16.paras){n.lock=false;n.desc=0;n.g.position.set(P.g.position.x+(R()-.5)*6,0,P.g.position.z+4+R()*3);n.found=1}N16.sq=N16.paras.slice(0,4);L13.sq=N16.sq;for(const n of N16.sq){n.on=true;n.g.visible=true}}
  if(ph>=6)for(const a of N16.aa)if(a.alive)aaBoom16(a,true)}
 L13.loud=false;L13.sneak=true;L13.ev=L13.ev||{};
 if(ph===3){night16(false);radio28('Ostermann','Reiss… ¿me oís? Aquí Ostermann. Estamos desperdigados por todo el campo. Juntá a los que puedas.',3);N16.paras.forEach((n,i)=>{n.lock=true;n.on=false;n.found=0;n.g.visible=true;n.role=['fight','wounded','hiding','waiting','fight','waiting'][i]||'waiting';if(n.role==='wounded'){n.act='lie';n.g.rotation.order='YXZ';n.g.rotation.x=-1.5708;n.g.position.y=.18}else n.act=n.role==='hiding'?'crouch':n.role==='fight'?'crouchaim':'idle';if(n.mask)n.mask.visible=R()<.5});
  /* patrullas en la zona de salto (con linternas) y el enemigo que acosa al sargento */const o=N16.paras[0];for(let i=0;i<3;i++){const e=sp16(i?'mosin':'stv',o.land[0]+12+i*3,o.land[1]-10-i*2,{tag:'lz',kind:'recon'});e.unaware=false;e.active=true;e.alert=.4}
  sp16('mosin',-60,150,{tag:'lzp',un:true,lamp:true,pat:[[-60,150],[20,150],[20,210],[-60,210]],kind:'line'});sp16('mosin',-58,151,{tag:'lzp',un:true,pat:[[-58,151],[22,151],[22,211],[-58,211]],kind:'line'});sp16('stv',-230,200,{tag:'lzp',un:true,lamp:true,pat:[[-230,200],[-230,130],[-150,130]],kind:'recon'});
  obj16('REAGRUPARSE · Encontrá a los paracaidistas dispersos (0/4) · evitá las zonas iluminadas',o.land[0],o.land[1])}
 if(ph===4){obj16('INFILTRARSE EN TAIKIN · Cruzá el perímetro industrial (trinchera, torres y puesto de control)',0,70);talk([['Ostermann','Las antiaéreas están en la periferia, en el patio ferroviario y en el complejo militar. Sin ellas, la segunda ola no puede saltar.',4],['Ostermann','Hay un puesto de control en la carretera y torres con reflectores. Elegí: sigilo por los campos o a los tiros por la ruta.',4]]);
  for(const x of[-180,-40,110])sp16('mosin',x,66,{tag:'per',y:9,hold:true,un:true,f:0,kind:'line'});for(const [x,z] of[[4,80],[10,79],[14,70]])sp16(x===14?'bar':'mosin',x,z,{tag:'per',un:true,hold:true,f:0,kind:'line'});sp16('mosin',-120,80,{tag:'per',un:true,lamp:true,pat:[[-120,80],[-250,80]],kind:'recon'});sp16('mosin',60,82,{tag:'per',un:true,lamp:true,pat:[[60,82],[200,82]],kind:'recon'})}
 if(ph===5){obj16('DESTRUIR LAS DEFENSAS ANTIAÉREAS · AA-1 · AA-2 · AA-3 (colocá una carga en cada cañón)');radio28('Nachtfall dos','Tierra, aquí Nachtfall dos. No podemos saltar con esa artillería encendida. Apáguenla.',3)}
 if(ph===6){const R_=N16.rally;obj16('SOLICITAR REFUERZOS · Lanzá una bengala (GRA) o instalá la baliza en la plaza de la Fundición (USAR)',R_.x,R_.z);talk([['Ostermann','¡Cielo despejado! Marquemos la plaza para la segunda ola. Bengala o baliza, como te guste más.',3.4]])}
 if(ph===7){reinf16()}
 if(ph===8){cineEnd16()}}
function upd16(dt){const ph=N16.ph,pp=P.g.position;N16.T+=dt;
 if(ph===3){for(const n of N16.paras){if(n.found)continue;const d=Math.hypot(n.g.position.x-pp.x,n.g.position.z-pp.z);if(n.role==='fight'&&alive16('lz').length&&n===N16.paras[0]){const L=alive16('lz');let e=L[0],bd=1e9;for(const q of L){const dd=n.g.position.distanceTo(q.g.position);if(dd<bd){bd=dd;e=q}}n.f=Math.atan2(e.g.position.x-n.g.position.x,e.g.position.z-n.g.position.z);n.g.rotation.y=n.f;n.act='crouchaim';fire30(n,e,bd,dt);continue}
   if(d<5&&n.role!=='wounded'){join16(n)}}
  const f=N16.paras.filter(n=>n.found).length;N16.ot='REAGRUPARSE · Encontrá a los paracaidistas dispersos ('+f+'/4)'+(alive16('lz').length?' · ¡Ostermann está bajo fuego junto al granero!':'');const nx=N16.paras.find(n=>!n.found);if(nx)L9.obj=[nx.g.position.x,nx.g.position.z];
  if(!N16.ev.sup){const s=N16.sup||(N16.sup=supply16(-80,170));}
  if(f>=4||(f>=3&&N16.T>200)){if(once16('ok')){talk([['Ostermann','Somos los que somos. Alcanza para arruinarles la noche.',2.6]]);later13(2.5,()=>{if(N16.ph===3)go16(4)})}}}
 else if(ph===4){if(pp.z<58&&once16('in')){feed('★ Perímetro cruzado');go16(5)}}
 else if(ph===5){aaSpawn16();const left=N16.aa.filter(a=>a.alive);N16.ot='DESTRUIR LAS DEFENSAS ANTIAÉREAS · '+N16.aa.map(a=>(a.alive?'✖ ':'✔ ')+a.name.split(' · ')[0]).join(' · ');if(left.length){let b=left[0],bd=1e9;for(const a of left){const d=Math.hypot(X16+a.x-pp.x,a.z-pp.z);if(d<bd){bd=d;b=a}}L9.obj=[X16+b.x,b.z]}else if(once16('ok')){radio28('Nachtfall dos','¡Las antiaéreas de Taikin callaron! ¡Marquen la zona de salto!',2.6);later13(2,()=>{if(N16.ph===5)go16(6)})}
  for(const a of N16.aa)if(a.charge){a.charge.t-=dt;if(a.charge.t<=0){aaBoom16(a);a.charge=null}else if(R()<dt*6)tn18('square',1200,1200,.03,.02)}}
 else if(ph===6){if(N16.flare&&N16.flare.land||N16.beacon){if(once16('sig')){radio28('Nachtfall dos','Vemos su señal, tierra. Saltamos en un minuto. Que nadie les dispare a los nuestros.',3);later13(4,()=>{if(N16.ph===6)go16(7)})}}}
 else if(ph===7){reinfUpd16(dt);const foes=alive16('ca').length;N16.ot='DEFENDER LA ZONA DE SALTO · Refuerzos en el suelo: '+N16.sq.filter(n=>n.on).length+' · Contraataque de Zheng-Hua: '+foes;if(N16.T>20&&!N16.ev.ca1){N16.ev.ca1=1;counter16(0)}if(N16.T>45&&!N16.ev.ca2){N16.ev.ca2=1;counter16(1)}if(N16.ev.ca2&&N16.T>55&&foes===0&&once16('win')){later13(3,()=>{if(N16.ph===7)go16(8)})}}
 /* bengalas y baliza persistentes */for(const f of N16.fl){if(!f.land){f.v.y-=9.8*dt;f.m.position.addScaledVector(f.v,dt);if(f.m.position.y<=.1){f.m.position.y=.1;f.land=true;f.v.set(0,0,0)}}f.t+=dt;f.L.intensity=2.4+Math.sin(time*30)*.6;if(R()<dt*8)smoke(f.m.position.x,f.m.position.y+.4,f.m.position.z,1.2,3,0xc84030,1.4,.45)}
 if(N16.beacon){const u=N16.beacon.userData,on=Math.sin(time*6)>0;u.lamp.visible=on;u.halo.material.opacity=on?.3:.05}}
function join16(n){if(n.found)return;n.found=1;n.lock=false;n.on=true;n.g.rotation.x=0;n.g.position.y=0;if(n.mask)n.mask.visible=false;N16.sq.push(n);L13.sq=N16.sq;feed('★ '+n.name+' se une a la escuadra');const L={fight:'¡Reiss! ¡Llegaste justo para la parte divertida!',wounded:'Gracias… ya puedo caminar. Correr, todavía no.',hiding:'No me estaba escondiendo. Estaba… evaluando la situación.',waiting:'Esperaba órdenes. O un milagro. Me sirve cualquiera.'};talk([[n.name,L[n.role]||'¡Con vos, Reiss!',2.4]])}
/* contenedor de suministros lanzado: munición, granadas y bengalas */
function supply16(x,z){const g=new T.Group(),q=PB();pCyl(q,.4,.4,1.8,0x4a5040,0,.4,0,0,0,1.5708,10);for(const s of[-1,1])pCyl(q,.42,.42,.08,0x2a2a2a,s*.7,.4,0,0,0,1.5708,10);pbMesh(q,g,VCV);g.position.set(X16+x,0,z);scene.add(g);const can=canopy30(0x6a6a50);can.scale.setScalar(.6);can.rotation.z=1.4;can.position.set(X16+x+3,-1.6,z);scene.add(can);return{g,x,z,taken:false}}
function works16(){const W=[];const pp=P.g.position;if(N16.ph===3){const w=N16.paras.find(n=>n.role==='wounded'&&!n.found);if(w)W.push({x:w.g.position.x,z:w.g.position.z,r:2.2,dur:2.2,lbl:'Vendar a '+w.name,fn:()=>join16(w)});if(N16.sup&&!N16.sup.taken)W.push({x:X16+N16.sup.x,z:N16.sup.z,r:2,dur:1.4,lbl:'Abrir el contenedor de suministros',fn:()=>{N16.sup.taken=true;P.weapons.smg.reserve+=96;P.grenades+=2;N16.flares+=1;feed('Contenedor: +96 cartuchos, +2 granadas, +1 bengala')}})}
 if(N16.ph===5)for(const a of N16.aa)if(a.alive&&!a.charge)W.push({x:X16+a.x,z:a.z,r:5,dur:3,lbl:'Colocar una carga en '+a.name.split(' · ')[0],fn:()=>{a.charge={t:6};feed('Carga colocada en '+a.name.split(' · ')[0]+' · ¡seis segundos!');say('¡Carga puesta! ¡Aléjense!',1.6)}});
 if(N16.ph===6&&!N16.beacon){const R_=N16.rally;W.push({x:X16+R_.x,z:R_.z,r:4,dur:3,lbl:'Instalar la baliza de lanzamiento',fn:()=>{const b=beacon30();b.position.set(X16+R_.x,0,R_.z);scene.add(b);N16.beacon=b;feed('★ Baliza activada');tn18('square',800,800,.2,.04);tn18('square',1200,1200,.2,.04,.3)}})}return W}
function workUpd16(dt){const pp=P.g.position,w=N16.work;if(w){if(Math.hypot(pp.x-w.x,pp.z-w.z)>w.r+1.5||L9.cine){N16.work=null;return}w.t+=dt;$('pr').textContent=w.lbl+'… '+bar10(w.t/w.dur);if(w.t>=w.dur){N16.work=null;w.fn()}return}if(L9.cine)return;for(const c of works16())if(Math.hypot(pp.x-c.x,pp.z-c.z)<c.r){$('pr').textContent='[E / USAR] '+c.lbl;return}$('pr').textContent=N16.ph===6&&N16.flares>0?'GRA: lanzar una bengala roja ('+N16.flares+')':''}
/* activación inteligente: la guarnición de cada antiaérea aparece al acercarse */
function aaSpawn16(){const pp=P.g.position;for(const a of N16.aa){if(a.spawned||!a.alive)continue;if(Math.hypot(X16+a.x-pp.x,a.z-pp.z)>150)continue;a.spawned=true;const tag='aa'+a.k,n=a.k===3?9:a.k===2?7:5;for(let i=0;i<n;i++){const ang=i/n*6.283,r=9+R()*6;const kind=a.k===3&&i<3?'vanguard':i%4===3?'support':i%3===0?'recon':'line';sp16(kind==='support'?'bar':kind==='vanguard'?'stv':'mosin',a.x+Math.cos(ang)*r,a.z+Math.sin(ang)*r,{tag,un:true,lamp:i%3===0,kind,pat:i%2?[[a.x+Math.cos(ang)*r,a.z+Math.sin(ang)*r],[a.x+Math.cos(ang+1)*r,a.z+Math.sin(ang+1)*r]]:undefined,hold:kind==='support'})}}}
function aaBoom16(a,quiet){a.alive=false;for(const g of a.guns){const w=new T.Vector3();g.getWorldPosition(w);if(!quiet){bx12(w.x,1,w.z,1.2);decalAt30('crater',w.x,w.z,6)}g.userData.pitch.rotation.x=.35;g.userData.yaw.rotation.z=.3;g.position.y=-.3;N16.smk.push([w.x,2,w.z]);mkFire(w.x,w.z,1.6,.5)}if(a.f88&&!quiet){const w=a.f88.position;bx12(w.x,1,w.z,1);a.f88.userData.pitch.rotation.x=.3}
 if(!quiet){const left=N16.aa.filter(q=>q.alive).length;feed('★ '+a.name+' destruida · quedan '+left);talk([['Ostermann',['¡Una menos! Las otras ya saben que estamos acá.','¡Dos! ¡El cielo empieza a respirar!','¡La última! ¡Taikin quedó sorda y ciega!'][2-left]||'¡Fuera!',2.4]]);for(const e of enemies)if(e.hp>0&&e.unaware&&Math.hypot(e.g.position.x-X16-a.x,e.g.position.z-a.z)<90)alert13(e);L13.loud=true}}
/* bengala roja lanzada a mano */
function flare16(){if(N16.flares<=0){say('No te quedan bengalas',1.2);return}N16.flares--;const m=new T.Mesh(gSph(.12,6,5),new T.MeshBasicMaterial({color:0xff3a20}));const o=cam.position.clone();const d=new T.Vector3();cam.getWorldDirection(d);m.position.copy(o).addScaledVector(d,.8);scene.add(m);const L=new T.PointLight(0xff3a20,2.4,45);m.add(L);N16.fl.push({m,L,v:d.multiplyScalar(14).add(new T.Vector3(0,5,0)),t:0,land:false});if(N16.ph===6&&!N16.flare)N16.flare=N16.fl[N16.fl.length-1];tn18('sawtooth',500,1200,.4,.05);feed('BENGALA ROJA lanzada')}
/* segunda ola: cepelines y paracaidistas que caen sobre la señal */
function reinf16(){const sig=N16.beacon?N16.beacon.position:N16.flare?N16.flare.m.position:new T.Vector3(X16+N16.rally.x,0,N16.rally.z);N16.sig=sig.clone();const ZP=zepGroup16();ZP.visible=true;ZP.rotation.set(0,Math.PI,0);ZP.position.set(sig.x-40,190,sig.z+500);N16.zeps=[ZP];
 const z2=ZEP12.Z.clone();const g2=new T.Group();g2.add(z2);z2.position.copy(ZEP12.Z.position);g2.position.set(sig.x+80,210,sig.z+620);g2.rotation.y=Math.PI;scene.add(g2);N16.zeps.push(g2);N16.rf=[];N16.rfT=0;radio28('Nachtfall dos','¡Luz verde! ¡Salten, salten!',2);
 obj16('DEFENDER LA ZONA DE SALTO · los refuerzos caen sobre la señal',sig.x-X16,sig.z)}
function reinfUpd16(dt){N16.rfT+=dt;for(const z of N16.zeps){z.position.z-=dt*13;z.position.x+=Math.sin(time*.2)*.01}if(N16.rfT>3&&N16.rf.length<8&&R()<dt*2.2){const zp=N16.zeps[N16.rf.length%2].position;const n=para30(zp.x+(R()-.5)*10,zp.z,{name:['Oberleutnant Marek','Jäger Kühn','Jäger Dorn','Gefreiter Falk','Jäger Lenz','Jäger Sauer','Jäger Bauer','Jäger Roth'][N16.rf.length],w:N16.rf.length%4===3?'lmg':'smg',mask:true,lv:16});n.g.position.y=zp.y-20;n.desc=1;n.can=canopy30(0x6a6a50);scene.add(n.can);n.lock=true;n.land=[N16.sig.x-X16+(R()-.5)*50,N16.sig.z+(R()-.5)*40];N16.rf.push(n)}
 for(const n of N16.rf){if(!n.desc)continue;const g=n.g.position;g.y-=dt*(g.y>60?12:5.4);g.x+=(X16+n.land[0]-g.x)*dt*.25;g.z+=(n.land[1]-g.z)*dt*.25;n.can.position.set(g.x,g.y+.2,g.z);n.act='climb';if(g.y<=0){g.y=0;n.desc=0;scene.remove(n.can);n.lock=false;n.on=true;if(n.mask)n.mask.visible=false;N16.sq.push(n);L13.sq=N16.sq;if(N16.rf.filter(q=>!q.desc).length===1)talk([['Oberleutnant Marek','¡Segunda ola en tierra! ¿Dónde quieren que peguemos?',2.4]])}}}
function counter16(i){const s=N16.sig;radio28('Ostermann',i?'¡Más por el este! ¡Traen tropas de choque!':'¡Contraataque por el norte! ¡A cubierto!',2);L13.loud=true;for(let k=0;k<(i?7:6);k++){const kind=i&&k<3?'vanguard':k%3===2?'support':'line';const e=sp16(kind==='support'?'bar':kind==='vanguard'?'stv':'mosin',s.x-X16+(i?70:(k-3)*6)+(R()-.5)*8,s.z+(i?(k-3)*5:-70)+(R()-.5)*8,{tag:'ca',kind});e.unaware=false;e.active=true;e.alert=.3+R()*.5}}
function cineEnd16(){const s=N16.sig||new T.Vector3(X16+N16.rally.x,0,N16.rally.z),fd=$('fade12');setSky([[0,'#1a1e2e'],[.4,'#3a3a4a'],[.48,'#8a6a5a'],[.52,'#c88a5a'],[1,'#2a2a30']]);scene.fog.color.setHex(0x4a4448);scene.fog.far=320;hemi.intensity=1.1;
 cine9([{d:6,a:[s.x+10,2,s.z+12],la:[s.x,1.6,s.z],txt:'TAIKIN · 05:41'},{d:7,a:[s.x-8,2.2,s.z-6],la:[s.x+2,1.5,s.z+2]},{d:9,a:[s.x+60,50,s.z+80],b:[s.x+20,90,s.z+160],la:[s.x,0,s.z-80],txt:'MISIÓN COMPLETADA · OPERACIÓN NACHTFALL'}],()=>{fd.style.opacity=1;setTimeout(()=>{if(level===16)end(true)},900)},
  [{t:.5,fn:()=>sayN13('Oberleutnant Marek','¿Ustedes solos hicieron todo esto?',2)},{t:2.8,fn:()=>sayN13('Feldwebel Ostermann','Solos no. Con mucho miedo y poca munición.',2.4)},{t:6,fn:()=>radio28('Nachtfall','Taikin: cielo despejado. La Segunda Flota Aérea pasa en veinte minutos.',3)},{t:10,fn:()=>sayN13('Feldwebel Ostermann','Bienvenidos a Taikin. No toquen nada que haga tic-tac.',2.6)},{t:17.5,fn:()=>{fd.style.transition='opacity 3s';fd.style.opacity=1}}])}
/* =====================================================================
   BUCLE, ARRANQUE, INTEGRACIÓN Y MENÚ
   ===================================================================== */
document.body.insertAdjacentHTML('beforeend','<div id="mask16" style="position:fixed;inset:0;pointer-events:none;z-index:3;display:none"><div style="position:absolute;left:0;top:0;width:50%;height:100%;background:radial-gradient(circle at 66% 50%,rgba(0,0,0,0) 0,rgba(0,0,0,0) 30vmin,rgba(18,22,20,.6) 33vmin,rgba(6,8,8,.97) 38vmin)"></div><div style="position:absolute;right:0;top:0;width:50%;height:100%;background:radial-gradient(circle at 34% 50%,rgba(0,0,0,0) 0,rgba(0,0,0,0) 30vmin,rgba(18,22,20,.6) 33vmin,rgba(6,8,8,.97) 38vmin)"></div></div>');
function fx16(dt,cine){if(L13.tq.length){for(const q of L13.tq)q.t-=dt;const due=L13.tq.filter(q=>q.t<=0);L13.tq=L13.tq.filter(q=>q.t>0);for(const q of due)q.f()}skyMesh.position.copy(cam.position);if(cine){updParts(dt);updRag(dt)}smokeUpd(dt);tracerUpd(dt);fireUpd(dt);lightsUpd(dt);fbUpd12(dt);if(L9.tick)L9.tick(dt);else npcUpd11(dt);if(!cine)dlgUpd(dt);if(N16.built&&(!cine||N16.ph>=2))sky16(dt);if(N16.ph>=2&&N16.ph<=4&&L12.zp&&L12.zp.visible&&!N16.zeps.length){const z=L12.zp;z.position.x+=dt*7;z.position.z-=dt*6;z.position.y-=dt*1.6;z.rotation.z=Math.min(.35,z.rotation.z+dt*.01);if(R()<dt*8)smoke(z.position.x+14,z.position.y-6,z.position.z,9,7,0x161616,1.4,.7);if(z.position.y<20)z.visible=false}if(N16.alarm){N16.alT=(N16.alT||0)-dt;if(N16.alT<=0){N16.alT=1.1;tn18('square',880,660,.5,.03)}if(N16.ph>=2)N16.alarm=false}}
function updT16(dt){fx16(dt,false);if(N16.foot){stealth13(dt);compUpd13(dt,N16.sq);workUpd16(dt);srchDet16(dt);const w=P.weapons[P.cur],nm={smg:'SUBFUSIL MP 22 DE EISENMARK',revolver:'PISTOLA LUGY 7,65 mm'}[P.cur];if(nm&&w)$('ammo').textContent=nm+(P.rel>0?' · RECARGANDO':' · '+w.mag+' / '+w.reserve)+' · BENGALAS '+N16.flares}
 upd16(dt);if(N16.ot&&!L9.cine)$('obj').textContent=N16.ot;const el=$('gar'),S=(N16.sq||[]).filter(n=>n.on);if(S.length&&!L9.cine){el.style.display='block';el.innerHTML='ESCUADRA <b>'+S.length+'</b> · ORDEN: '+({follow:'SEGUIR',advance:'AVANZAR',hold:'MANTENER'}[AI30.ord])+' (T/ORD)'}else el.style.display='none';ambUpd(dt,.7)}
function startLevel16(){level=16;clearStage();WC.x=X16;WC.z=-60;WC.r=700;mobs.forEach(m=>scene.remove(m.g));mobs=[];convoy.forEach(v=>scene.remove(v.g));convoy=[];npcs.forEach(n=>scene.remove(n.g));npcs=[];lightsInit();for(const p of LT.pts)p.on=false;searchSet(false);
 for(const s of GAR)scene.remove(s.g);GAR.length=0;for(const c of CAV)if(c.g)scene.remove(c.g);CAV.length=0;CAVS.st='off';L9.tgts=[];L9.def=false;L9.obj=null;L9.cine=0;if(L10.eis)eisOff();if(L12.skin)leave12();if(L13.on)leave13();if(L14.on)leave14();if(typeof L28!=='undefined'&&L28.on)leave28();
 allies.forEach(a=>{if(a.name)a.g.visible=false});if(officer)officer.g.visible=false;if(MED)MED.g.visible=false;vmInit13();fbInit12();
 if(!N16.w0)N16.w0=JSON.parse(JSON.stringify(P.weapons));refill(3);Object.assign(P.weapons.smg,{mag:32,max:32,reserve:160,cd:.09,dmg:17,reload:2.2});Object.assign(P.weapons.revolver,{mag:8,max:8,reserve:32,cd:.24,dmg:30,reload:1.7,fov:4});P.cur='smg';P.grenades=3;
 N16.fpv0=fpv;fpv=true;cam.far=1800;cam.updateProjectionMatrix();L9.fog=null;$('tc').style.display='block';playing=true;ambStart();N16.on=true;$('fade12').style.opacity=0;L13.tq=[];L13.ev={};AI30.ord='follow';
 const cp=+(($('cp16')||{}).value||0);if(cp===0){setPh16(0);WC.x=X12;WC.z=0;WC.r=420;zepGroup16();if(WORLD12)WORLD12.visible=true;night16(true);base16();P.g.position.set(X12+20,0,30);P.vy=0;yaw=.57;pitch=.05;N16.foot=true;P.g.visible=true;obj16('Revisión de equipo antes de embarcar: paracaídas, máscara, munición y presentarse al Hauptmann');N16.kit=false;N16.chk={}}else if(cp===2){buildTaikin16();night16(false);startDescent16()}else go16(cp,true)}
function leave16(){N16.on=false;if(N16.w0)for(const k in N16.w0)Object.assign(P.weapons[k],N16.w0[k]);if(N16.fpv0!==undefined)fpv=N16.fpv0;$('mask16').style.display='none';cam.far=500;cam.updateProjectionMatrix();if(WORLD12)WORLD12.visible=true}
/* fase 0: equiparse en la base y subir */
function base16Upd(dt){const pp=P.g.position,X=X12;for(const n of N16.baseNPC||[])if(n.line&&!n.said&&Math.hypot(n.g.position.x-pp.x,n.g.position.z-pp.z)<4.5){n.said=1;talk([[n.name,n.line,3]])}
 /* v52 · revisión de equipo en cuatro pasos, cada uno con marcador en la brújula, aviso [USAR] y respuesta; el embarque se habilita al terminar */
 if(!N16.kit){const S=steps16(),C=N16.chk||(N16.chk={});if(!N16.kitM){N16.kitM=1;const q=PB(),cx=X+14,cz=24;for(let i=0;i<4;i++)pBox(q,.9,.5,.6,0x4a5040,cx+(i%2)*1,.25+(i>>1)*.5,cz);pBox(q,1.9,.05,.7,0xd8d0b0,cx+.5,1.03,cz+.02);
  pBox(q,2,.08,.9,0x5a4630,X+15,.8,31);for(const a of[-1,1])for(const b of[-1,1])pBox(q,.07,.8,.07,0x3a2a1a,X+15+a*.9,.4,31+b*.38);for(let k=0;k<3;k++){pBox(q,.26,.3,.2,0x3a3e34,X+14.4+k*.6,.99,31);pCyl(q,.07,.07,.12,0x5a5e54,X+14.4+k*.6,.92,30.86,1.57,0,0,8);pBox(q,.1,.1,.03,0x9ab0b8,X+14.34+k*.6,1.04,30.9);pBox(q,.1,.1,.03,0x9ab0b8,X+14.46+k*.6,1.04,30.9)}
  for(let k=0;k<3;k++){const bx=X+19.4+k*.95;pBox(q,.85,.5,.55,0x4a5232,bx,.25,10.5);pBox(q,.87,.06,.57,0x3a4026,bx,.52,10.5);pBox(q,.3,.12,.02,0xc9a23a,bx,.3,10.22)}pBox(q,.85,.5,.55,0x4a5232,X+20.3,.75,10.5);pBox(q,.2,.08,.02,0xb02020,X+20.3,.85,10.22);
  pbMesh(q,scene,VCV);obstB.push({x:X+14.5,z:24,hw:1,hd:.35,h:1},{x:X+15,z:31,hw:1,hd:.45,h:.85},{x:X+20.35,z:10.5,hw:1.4,hd:.3,h:1})}
  let n=0;for(const st of S)if(C[st.k])n++;const nx=S.find(st=>!C[st.k]);
  let near=null;for(const st of S)if(!C[st.k]&&Math.hypot(pp.x-st.x,pp.z-st.z)<2.6){near=st;break}$('pr').textContent=near?'[E / USAR] '+near.p:'';
  if(nx){const t='Revisión de equipo ('+n+'/4) · '+(near?'[USAR] '+near.p:nx.o);obj9(t,nx.x,nx.z);N16.ot=t}}
 else{obj9('Subí al cepelín por la rampa',X+8.5,12);N16.ot='Subí al cepelín por la rampa';if(Math.hypot(pp.x-X-8.5,pp.z-12)<6&&once16('board')){setPh16(1);cineBoard16()}}}
function steps16(){const X=X12;return[{k:'para',x:X+14.5,z:24,p:'Revisar el paracaídas (correas, anilla y reserva)',f:'★ Paracaídas revisado: correas, anilla y reserva',o:'Revisá el paracaídas en la caja de equipo'},
 {k:'mask',x:X+15,z:31,p:'Probar la máscara de gas (ajuste y filtro)',f:'★ Máscara de gas ajustada y filtro nuevo',o:'Probá la máscara de gas en la mesa del hangar'},
 {k:'ammo',x:X+20.3,z:10.5,p:'Cargar munición y granadas',f:'★ Cargadores completos y granadas en el correaje',o:'Cargá munición en las cajas junto al Feldwebel Ostermann'},
 {k:'cap',x:X+5,z:6,p:'Presentarse al Hauptmann Lindqvist',f:'★ Presentado al Hauptmann Lindqvist',o:'Presentate al Hauptmann Lindqvist'}]}
function kitDo16(st){const C=N16.chk||(N16.chk={});C[st.k]=1;feed(st.f);try{snd(220,.12,'square',.03)}catch(e){}
 if(st.k==='para')talk([['Jäger Pohl','Correas, anilla, reserva. Si falla una, rezás. Si fallan las tres, rezás más rápido.',2.6]]);
 else if(st.k==='mask'){const m=$('mask16');if(m){m.style.display='block';setTimeout(()=>{if(N16.ph===0)m.style.display='none'},1600)}talk([['Jäger Weiland','¿Respirás? Entonces está bien puesta. Sacátela antes de que te acostumbres.',2.4]])}
 else if(st.k==='ammo'){try{refill(2)}catch(e){}talk([['Feldwebel Ostermann','Cargadores llenos y dos granadas. Contalas: allá abajo nadie te presta.',2.4]])}
 else talk([['Hauptmann Lindqvist','Reiss. Saltás tercero. Si el verde se enciende y dudás, te empujo yo.',2.6]]);
 if(steps16().every(s=>C[s.k])){N16.kit=true;setTimeout(()=>{feed('★ Equipo revisado: embarque autorizado');talk([['Feldwebel Ostermann','Bien. Ahora a la rampa, que el cepelín no espera a los prolijos.',2.4]])},2700)}}
AMBL[16]=['wind','wind','arty','wind','dog'];
{const _au=allyUpdate;allyUpdate=function(dt){if(level===16){for(const a of allies)if(a.name)a.g.visible=false;if(officer)officer.g.visible=false;return}return _au(dt)}}
{const _mu=medUpd;medUpd=function(dt){if(level===16){if(MED)MED.g.visible=false;return}return _mu(dt)}}
{const _ai=aiTick20;aiTick20=function(dt){if(level===16)return;return _ai(dt)}}
{const _hp=hitP;hitP=function(d){if(level===16){if(!N16.foot&&!N16.fk)return;VM13.hit=1;d*=.8}_hp(d)}}
{const _sw=swap;swap=function(){if(level===16&&playing){if(L9.cine||!N16.foot||VM13.seq)return;const A=N16.arm;P.cur=A[(A.indexOf(P.cur)+1)%A.length];P.rel=0;P.reloading=null;VM13.lift=0;return}_sw()}}
{const _fi=fire;fire=function(){if(level===16&&playing){if(L9.cine||!N16.foot)return;if(!N16.arm.includes(P.cur))P.cur=N16.arm[0];const n=bullets.length;_fi();if(bullets.length>n){VM13.k=1;VM13.sl=1;vmShell13();L13.loud=true}return}return _fi()}}
{const _in=interact;interact=function(){if(level===16&&playing&&!L9.cine){if(N16.desc){N16.desc.req=true;return}if(N16.ph===0&&!N16.kit){const pp=P.g.position;for(const st of steps16())if(!(N16.chk||{})[st.k]&&Math.hypot(pp.x-st.x,pp.z-st.z)<2.6){kitDo16(st);break}return}if(N16.work){N16.work=null;return}const pp=P.g.position;for(const c of works16())if(Math.hypot(pp.x-c.x,pp.z-c.z)<c.r){N16.work=Object.assign({},c,{t:0});return}return}return _in()}}
{const _tg=throwG;throwG=function(){if(level===16&&playing){if(!N16.foot)return;if(N16.ph===6||(N16.flares>0&&N16.ph>=6)){flare16();return}}_tg()}}
{const _rp=respawnP;respawnP=function(){_rp();if(level!==16)return;P.pr=false;P.cover=null;N16.work=null;go16(N16.cpPh||3,true);say('Punto de control.',1.6)}}
{const _en=end;end=function(w){if(level===16&&w){_en(w);playing=false;$('fade12').style.opacity=0;$('gar').style.display='none';$('mask16').style.display='none';$('menu').querySelector('h1').textContent='OPERACIÓN NACHTFALL';const S=(N16.sq||[]).filter(n=>n.on).length;
  $('tx').innerHTML='<b style="font-size:19px;color:#e0b050">FIN DE MISIÓN · EL CIELO DE TAIKIN ESTÁ ABIERTO</b><br><br>• Defensas antiaéreas destruidas: <b>'+N16.aa.filter(a=>!a.alive).length+' / 3</b><br>• Paracaidistas reagrupados: <b>'+N16.paras.filter(n=>n.found).length+'</b><br>• Segunda ola en tierra: <b>'+(N16.rf||[]).filter(n=>!n.desc).length+'</b> · escuadra final: <b>'+S+'</b><br>• Señal usada: <b>'+(N16.beacon?'baliza de lanzamiento':'bengala roja')+'</b><br><br><i>«Bienvenidos a Taikin. No toquen nada que haga tic-tac.»</i><br><br><b style="font-size:20px;color:#e0b050">PUNTUACIÓN: '+score+'</b>';try{localStorage.setItem('nachtfall30','1')}catch(e){}if(window.codShow)codShow('cpM');return}const r=_en(w);if(level===15&&w){try{$('lvsel').value='16';$('lvsel').dispatchEvent(new Event('change'))}catch(e){}}return r}}
{const _up=update;update=function(dt){if(level===16&&playing&&(L9.cine||N16.desc)){V16.dt=dt;time+=dt;if(L9.cine)cine9Upd(dt);else descentUpd16(dt);fx16(dt,L9.cine);if(N16.desc&&N16.built)srchDet16&&0;vmUpd13(dt);try{mm27(dt)}catch(e){}return}
 if(level!==16&&N16.on)leave16();_up(dt);if(!playing||level!==16)return;{const p=P.g.position;if(!isFinite(p.x)||!isFinite(p.z)){p.set(X16-150,0,215);P.vy=0}}if(!fpv)fpv=true;if(N16.ph===0)base16Upd(dt);updT16(dt);cam.position.y+=P.g.position.y;vmUpd13(dt)}}
{const done=(()=>{try{return localStorage.getItem('nachtfall30')==='1'}catch(e){return false}})();$('lvsel').insertAdjacentHTML('beforeend','<option value="16">XV · OPERACIÓN NACHTFALL — El salto sobre Taikin '+(done?'✔ completada':'(nuevo)')+'</option>');
 const S='background:#302417;color:#f3e6c4;padding:10px;border:1px solid #a77b35';$('lvsel').parentElement.insertAdjacentHTML('afterend','<label id="cp16l">PUNTO DE CONTROL <select id="cp16" style="'+S+'"><option value="0">Base de cepelines (misión completa)</option><option value="2">El salto de emergencia</option><option value="3">Reagrupar la escuadra</option><option value="5">Las tres antiaéreas</option><option value="6">Solicitar refuerzos</option></select></label>');const sx=()=>{$('cp16l').style.display=$('lvsel').value==='16'?'':'none'};$('lvsel').addEventListener('change',sx);sx();const cm=$('cmCP');if(cm)cm.appendChild($('cp16l'))}
try{if(sessionStorage.getItem('sel16')){const v=sessionStorage.getItem('sel16');sessionStorage.removeItem('sel16');$('lvsel').value='16';$('cp16').value=v;$('lvsel').dispatchEvent(new Event('change'))}}catch(e){}
{const _g=$('go').onclick;$('go').onclick=function(){if($('lvsel').value!=='16')return _g.apply(this,arguments);if(N16.built||(typeof L12!=='undefined'&&L12.built)){try{sessionStorage.setItem('sel16',$('cp16').value)}catch(e){}if(N16.on||L12.built){location.reload();return}}V20.ps2=$('ps2fog').value;difficulty=$('difficulty').value;try{ac=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();startMusic()}catch(e){}$('menu').style.display='none';P.g.visible=true;cam.fov=65;cam.updateProjectionMatrix();startLevel16();try{rend.domElement.requestPointerLock()}catch(e){}}}
/* =====================================================================
   v37 · AIRE (nivel 16 «Nachtfall»): dotaciones visibles en las antiaéreas
   (apuntar, girar, cargar, disparar, retroceso), paso coherente de la dotación
   a infantería cuando las atacan, flak con calentamiento, seguimiento,
   anticipación y ráfagas peligrosas en vuelo y descenso, y más patrullas con
   rutas, investigación de ruidos y coordinación con los guardias fijos
   ===================================================================== */
const AA37={sh:0,bu:0,near:0,dmg:0,crew:0,dis:0,inv:0,co:0,pat:0,unsafe:0,moved:0,t0:0,ph:{}};
const W37a=new T.Vector3(),W37b=new T.Vector3(),W37c=new T.Vector3(),W37d=new T.Vector3();
const SAFE37=t=>t==='pat'||t==='rx'||/^p37/.test(t||'');
const inObs37=(wx,wz)=>obstB.some(o=>!(o.y0>2)&&Math.abs(wx-o.x)<o.hw+.6&&Math.abs(wz-o.z)<o.hd+.6);
/* ¿el punto (mundo) está a la vista del jugador o encima de él? */
function seen37(wx,wz){const pp=P.g.position,d=Math.hypot(wx-pp.x,wz-pp.z);if(d<45)return true;if(d>180)return false;cam.updateMatrixWorld();W37c.set(wx,1.4,wz).project(cam);if(W37c.z<1&&Math.abs(W37c.x)<1.15&&Math.abs(W37c.y)<1.15)return losClear(pp.x,1.6,pp.z,wx,1.4,wz);return false}
/* punto de aparición seguro (coordenadas relativas a X16): un punto de la ruta fuera de vista, o alejado del jugador */
function safeSpot37(x,z,pat){if(!seen37(X16+x,z))return[x,z];AA37.moved++;
 if(pat){const n=pat.length,i0=R()*n|0;for(let k=0;k<n;k++){const w=pat[(i0+k)%n];if(!seen37(X16+w[0],w[1])&&!inObs37(X16+w[0],w[1]))return[w[0],w[1]]}}
 const pp=P.g.position;let dx=X16+x-pp.x,dz=z-pp.z;const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;
 for(let r=70;r<=190;r+=20)for(const a of[0,.5,-.5,1,-1]){const c=Math.cos(a),s=Math.sin(a),ux=dx*c-dz*s,uz=dx*s+dz*c,nx=pp.x+ux*r,nz=pp.z+uz*r;if(!seen37(nx,nz)&&!inObs37(nx,nz))return[nx-X16,nz]}
 AA37.unsafe++;return[x,z]}
/* ---------- dotaciones de las antiaéreas ---------- */
let SHELL37=null,CLIP37=null,RACK37=null;
function prop37(e,kind){const u=e.g.userData;if(!e.prop37){if(!CLIP37){CLIP37=new T.Mesh(new T.BoxGeometry(.14,.22,.36),new T.MeshLambertMaterial({color:0x3a3a30}));SHELL37=new T.Mesh(new T.CylinderGeometry(.06,.06,.75,8),new T.MeshLambertMaterial({color:0xb08a40}))}e.prop37=(kind==='shell'?SHELL37:CLIP37).clone();e.prop37.position.set(0,-.62,.18);if(kind==='shell')e.prop37.rotation.x=1.3;u.aR.add(e.prop37)}e.prop37.visible=true}
function rack37(a){if(a.rack)return;const q=PB(),x=X16+a.x+3.2,z=a.z+4.2;pBox(q,1.3,.08,.3,0x4a3a28,x,1.15,z-.1);for(let i=0;i<4;i++){pBox(q,.06,1.25,.07,0x3a2a1a,x-.45+i*.3,.62,z+.05,-.18,0,0);pBox(q,.035,.5,.04,0x2a2a2a,x-.45+i*.3,1.2,z-.06,-.18,0,0)}pbMesh(q,scene,VCV);a.rack={x,z:z+.8}}
function crewSpawn37(){if(N16.crew37||!N16.built)return;N16.crew37=true;
 for(const a of N16.aa){a.crew=[];for(const g of a.guns)g.userData.crew37=[];if(a.f88)a.f88.userData.crew37=[];if(!a.alive)continue;rack37(a);
  const add=(g,role,lx,lz)=>{g.updateMatrixWorld(true);const u=g.userData;u.yaw.localToWorld(W37a.set(lx,0,lz));const e=sp16(role==='load'||role==='load88'?'mosin':R()<.5?'stv':'mosin',W37a.x-X16,W37a.z,{tag:'aac'+a.k,un:true,hold:true,kind:'line'});
   e.aaC={a,g,role,st:'op',t:R()*3,cy:R()*6,lx,lz,ls:'idle',lt:1+R()*2};e.g.userData.mR.visible=false;a.crew.push(e);u.crew37.push(e);AA37.crew++;return e};
  a.guns.forEach((g,i)=>{add(g,'gun',-1.15,-.35);if(i===0)add(g,'aim',1.15,-.35);add(g,'load',1.95,.5)});
  if(a.f88){add(a.f88,'lay',-.95,-.4);add(a.f88,'load88',.9,-2.1)}}}
const SEATED37={gun:1,aim:1,lay:1};
function crewOK37(u){const C=u.crew37;if(!C||!C.length)return !N16.crew37;for(const e of C)if(e.hp>0&&e.aaC&&e.aaC.st==='op'&&SEATED37[e.aaC.role])return true;return false}
function crewAlarm37(a,why){let n=0;for(const e of a.crew){const C=e.aaC;if(!C||C.st!=='op'||e.hp<=0)continue;C.st='alarm';C.t=0;C.dl=.35+n*.25+R()*.5;n++}
 if(n&&(!a.sh37||time-a.sh37>8)){a.sh37=time;const L={baja:['«¡Le dieron a Wen! ¡Abajo del cañón!»','«¡Cayó el apuntador! ¡A cubierto!»'],carga:['«¡Una carga en el cañón! ¡Fuera de ahí!»'],ataque:['«¡Nos atacan! ¡Dejen la pieza, tomen los fusiles!»','«¡Paracaidistas! ¡Todos abajo, a los fusiles!»']}[why]||['«¡Alarma en la batería!»'];
  const pp=P.g.position;if(Math.hypot(X16+a.x-pp.x,a.z-pp.z)<120)say(L[R()*L.length|0],1.8)}}
/* la dotación solo abandona la pieza si la amenaza está cerca de SU posición (no por una alarma general lejana) */
function near37(a){const pp=P.g.position,x=X16+a.x;if(Math.hypot(x-pp.x,a.z-pp.z)<160)return true;for(const n of(N16.sq||[]))if(n.g&&Math.hypot(x-n.g.position.x,a.z-n.g.position.z)<70)return true;return false}
{const _al=alert13;alert13=function(e,grp){if(e&&e.aaC&&e.aaC.st!=='free'){if(e.aaC.st==='op'){e.sus=0;if(near37(e.aaC.a))crewAlarm37(e.aaC.a,'ataque')}return}return _al(e,grp)};var AL37=_al}
function pose37(e,sit,ar,al,er,el){const u=e.g.userData;u.l1.position.y=u.l2.position.y=.8;u.l1.rotation.x=u.l2.rotation.x=-1.45*sit;u.k1.rotation.x=u.k2.rotation.x=1.45*sit;u.aR.rotation.x=ar;u.aL.rotation.x=al;if(u.eR)u.eR.rotation.x=er;if(u.eL)u.eL.rotation.x=el}
function place37(e,x,y,z,f){const p=e.g.position;p.set(x,y,z);if(e.hold){e.hold[0]=x;e.hold[1]=y;e.hold[2]=z}else e.hold=[x,y,z];e.ph13=f;e.g.rotation.y=f;e.vx=e.vz=0}
function walk37(e,tx,tz,sp,dt){const p=e.g.position,dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(d<.15)return true;const k=Math.min(d,sp*dt)/d;place37(e,p.x+dx*k,0,p.z+dz*k,Math.atan2(dx,dz));animE(e,1,0,dt,false);return d<.3}
function crewUpd37(dt){if(!N16.crew37)return;const pp=P.g.position;
 for(const a of N16.aa){if(!a.crew||!a.crew.length)continue;let lost=false;
  for(const e of a.crew){const C=e.aaC;if(!C)continue;if(e.hp<=0||!enemies.includes(e)){if(!C.dead){C.dead=1;if(C.st!=='free')lost=true;if(e.prop37)e.prop37.visible=false}continue}
   if(C.st==='free')continue;C.t+=dt;const g=C.g,u=g.userData,F=u.fk||{},kick=u.kick||0,eu=e.g.userData;
   if(C.st==='op'){if(e.hp<e.max-.5||!a.alive||a.charge){e.unaware=true;crewAlarm37(a,a.charge?'carga':'ataque')}else if(!e.unaware){e.unaware=true;if(near37(a))crewAlarm37(a,'ataque')}}
   const wy=g.rotation.y+u.yaw.rotation.y;
   if(SEATED37[C.role]&&(C.st==='op'||C.st==='alarm')){/* sentado en la pieza: manivelas, mira, retroceso */g.updateMatrixWorld(true);u.yaw.localToWorld(W37a.set(C.lx,.5,C.lz));place37(e,W37a.x,W37a.y-.75,W37a.z,wy);
    const op=C.st==='op',rate=op?(C.role==='aim'?Math.abs(F.pr||0)*3:Math.abs(F.yr||0)*2.5):0;C.cy+=dt*(2+rate*9);const cr=op?Math.sin(C.cy)*(.12+Math.min(.45,rate*.6)):0;
    pose37(e,1,-1.15+cr,-1.15-cr,-.5,-.5);eu.ch.rotation.x=-.14*kick;eu.hd.rotation.x=op?(C.role==='aim'?-.45:-.3)+u.pitch.rotation.x*.25:0;
    if(!op){const f=Math.atan2(pp.x-e.g.position.x,pp.z-e.g.position.z);eu.hd.rotation.y=CL30(AD30(wy,f),-1.1,1.1)*Math.min(1,C.t*3)}else eu.hd.rotation.y=0;
    if(C.st==='alarm'&&C.t>C.dl){C.st='climb';C.t=0;C.p0=e.g.position.clone();u.yaw.localToWorld(W37b.set(C.lx*1.9,0,C.lz-.6));C.p1=new T.Vector3(W37b.x,0,W37b.z);eu.hd.rotation.y=0}}
   else if(C.st==='climb'){/* baja de la pieza: se levanta, pasa la pierna, salta al suelo */const k=Math.min(1,C.t/.9),s=k*k*(3-2*k);W37a.copy(C.p0).lerp(C.p1,s);W37a.y=C.p0.y*(1-s)+Math.sin(s*Math.PI)*.25;place37(e,W37a.x,W37a.y,W37a.z,wy+s*1.2*Math.sign(C.lx||1));pose37(e,1-s,-.6-s*.3,-.6,-.4,-.4);eu.ch.rotation.x=.25*Math.sin(s*Math.PI);if(k>=1){eu.ch.rotation.x=0;C.st='grab';C.t=0}}
   else if(C.st==='op'&&(C.role==='load'||C.role==='load88')){/* cargador: busca munición en las cajas y alimenta la pieza */const big=C.role==='load88';g.updateMatrixWorld(true);u.yaw.localToWorld(W37a.set(C.lx,0,C.lz));const gx=W37a.x,gz=W37a.z,ax=X16+a.x+5.4,az=a.z-3.9;
    if(C.ls==='idle'){const f=Math.atan2(g.position.x-gx,g.position.z-gz);place37(e,gx,0,gz,f);pose37(e,0,-.35+Math.sin(time*1.3+C.cy)*.05,-.3,-.3,-.3);eu.ch.rotation.x=0;C.lt-=dt;if(C.lt<=0&&(F.bl||0)>=(big?1:2)){C.ls='fetch';F.bl=0;if(big)F.ready=false}else if(C.lt<=0)C.lt=.8}
    else if(C.ls==='fetch'){if(walk37(e,ax,az,2.2,dt)){C.ls='pick';C.lt=.9}eu.ch.rotation.x=0}
    else if(C.ls==='pick'){C.lt-=dt;animE(e,0,0,dt,true);pose37(e,0,-1.6,-1.6,-.2,-.2);eu.ch.rotation.x=.5;if(C.lt<=0){prop37(e,big?'shell':'clip');C.ls='ret';eu.ch.rotation.x=0;tn18('square',300,200,.05,.02)}}
    else if(C.ls==='ret'){if(walk37(e,gx,gz,1.8,dt)){C.ls='ins';C.lt=.8}pose37(e,0,-1.25,-1.25,-.5,-.5)}
    else if(C.ls==='ins'){C.lt-=dt;const f=Math.atan2(g.position.x-gx,g.position.z-gz);place37(e,gx,0,gz,f);const k=1-C.lt/.8;pose37(e,0,big?-1.5:-2.5+k*.4,big?-1.5:-2.5+k*.4,-.2,-.2);eu.ch.rotation.x=big?.15*Math.sin(k*Math.PI):-.1;if(C.lt<=0){if(e.prop37)e.prop37.visible=false;C.ls='idle';C.lt=.6+R();if(big)F.ready=true;tn18('square',big?260:420,big?160:300,.08,.04);if(u.fk)u.fk.ready=true}}}
   else if(C.st==='alarm'){/* cargador en el suelo: suelta lo que lleva y mira al atacante */if(e.prop37)e.prop37.visible=false;const p=e.g.position;place37(e,p.x,0,p.z,Math.atan2(pp.x-p.x,pp.z-p.z));pose37(e,0,-.4,-.4,-.3,-.3);if(C.t>C.dl){C.st='grab';C.t=0}}
   if(C.st==='grab'){/* corre al armero de la posición */const R_=a.rack,tx=R_.x+(a.crew.indexOf(e)%4-1.5)*.4,tz=R_.z;if(walk37(e,tx,tz,3,dt)||C.t>5){C.st='arm';C.t=0}}
   else if(C.st==='arm'){/* toma el fusil, lo carga y se pone a cubierto */animE(e,0,0,dt,true);pose37(e,.3,-1.2,-1.4,-.4,-.4);if(C.t>.35&&!eu.mR.visible){eu.mR.visible=true;tn18('square',1500,900,.04,.03)}
    if(C.t>.8){C.st='free';delete e.hold;e.unaware=true;AL37(e);e.alert=.15+R()*.3;AA37.dis++;eu.ch.rotation.x=0;eu.hd.rotation.set(0,0,0);if(e.a33&&typeof findCover==='function'){try{findCover(e)}catch(_){}}}}}
  if(lost)crewAlarm37(a,'baja')}}
/* ---------- flak: calentamiento, seguimiento, giro limitado, anticipación y ráfagas de tiempo ---------- */
function aaTg37(){const L=[];if(L9.cine&&N16.zepT)L.push({p:N16.zepT,k:'zep'});
 if(N16.desc&&!L9.cine&&P.g.position.y>16)L.push({p:P.g.position,k:'pl'});
 if(N16.ph>=2&&N16.ph<=3)for(const n of N16.paras)if(n.desc&&n.g.position.y>25)L.push({p:n.g.position,k:'para'});
 if(!L9.cine&&L12.zp&&L12.zp.visible&&N16.ph>=2&&N16.ph<=4&&L12.zp.position.y>40)L.push({p:L12.zp.position,k:'zep'});return L}
function flak37(dt){N16.ftT=(N16.ftT||0)-dt;if(N16.ftT<=0){N16.ftT=.25;N16.ftL=aaTg37()}const L=N16.ftL||[];
 for(const a of N16.aa){const G=a.f88?[...a.guns,a.f88]:a.guns;for(const g of G){gunKick30(g,dt);if(!a.alive)continue;const u=g.userData,is88=g===a.f88;
  const F=u.fk||(u.fk={tg:null,acq:0,cd:1+R()*2,bl:0,bi:0,lp:new T.Vector3(),vel:new T.Vector3(),wp:null,ready:true,yr:0,pr:0});
  if(!F.wp){g.updateMatrixWorld(true);F.wp=new T.Vector3();u.pitch.getWorldPosition(F.wp)}
  const man=crewOK37(u),rg=is88?2400:1000;let tg=null,bd=rg;if(man)for(const t of L){const d=t.p.distanceTo(F.wp);const w=t.k==='pl'?d*.8:d;if(w<bd){bd=w;tg=t}}if(tg)bd=tg.p.distanceTo(F.wp);
  if(!tg||!F.tg||tg.p!==F.tg.p){F.tg=tg;F.acq=0;if(tg){F.lp.copy(tg.p);F.vel.set(0,0,0)}}
  let ty,tp;if(tg){F.vel.lerp(W37a.copy(tg.p).sub(F.lp).divideScalar(Math.max(dt,1e-3)),Math.min(1,dt*2.5));F.lp.copy(tg.p);const tof=bd/(is88?650:560);W37b.copy(tg.p).addScaledVector(F.vel,tof);F.aim=F.aim||new T.Vector3();F.aim.copy(W37b);
   const dx=W37b.x-F.wp.x,dy=W37b.y-F.wp.y,dz=W37b.z-F.wp.z;ty=AD30(0,Math.atan2(dx,dz)-g.rotation.y);tp=CL30(-Math.atan2(dy,Math.hypot(dx,dz)),-1.4,-.08)}
  else{ty=AD30(0,time*.18*a.k+(is88?1.2:0)+(a.guns.indexOf(g)*.8));tp=-.9-.3*Math.sin(time*.3+a.k)}
  if(!man){u.pitch.rotation.x+=(-.15-u.pitch.rotation.x)*Math.min(1,dt*.5);F.yr=F.pr=0;continue}
  const ys=(is88?.42:1.05)*dt,ps=(is88?.32:.85)*dt,y0=u.yaw.rotation.y,p0=u.pitch.rotation.x;u.yaw.rotation.y=TT28(y0,ty,ys);u.pitch.rotation.x=p0+CL30(tp-p0,-ps,ps);F.yr=(u.yaw.rotation.y-y0)/Math.max(dt,1e-3);F.pr=(u.pitch.rotation.x-p0)/Math.max(dt,1e-3);
  const err=Math.abs(AD30(u.yaw.rotation.y,ty))+Math.abs(tp-u.pitch.rotation.x);F.cd-=dt;
  if(tg){if(err<.12)F.acq+=dt;else F.acq=Math.max(0,F.acq-dt*.6);
   if(F.cd<=0&&err<.12&&F.acq>(is88?3:1.6)&&(!is88||F.ready!==false)){const spr=bd*(is88?.05:.06)*Math.max(.45,1.5-F.acq/8),aim=F.aim.clone();
    if(is88){F.cd=3.2+R()*.8;F.bl++;shot37(g,F,true,aim,spr,1);if(!(typeof gun88_34==='function'&&gun88_34(F.wp.x,F.wp.z)))expSnd(F.wp.x,F.wp.z,.9)}
    else{F.cd=1.05+R()*.7;F.bl++;const n=5+(R()*3|0);for(let i=0;i<n;i++)later13(i*.1,()=>{if(a.alive&&crewOK37(u))shot37(g,F,false,aim,spr,i%3===1?1:0)});if(!(typeof aaQuad34==='function'&&aaQuad34(F.wp.x,F.wp.z)))tn18('square',150,70,.12,.05*CL30(1-cam.position.distanceTo(F.wp)/300,0,1))}}}
  else if(F.cd<=0&&N16.ph>=2&&N16.ph<=5){/* fuego de barrera al azar mientras no hay blanco: mantiene vivo el cielo */F.cd=(is88?7:2.6)+R()*3;if(is88&&F.ready===false)continue;F.bl++;const mz=u.muzzles[0];mz.getWorldPosition(W37a);mz.getWorldDirection(W37b);const aim=W37a.clone().addScaledVector(W37b,300+R()*200);
   if(is88){shot37(g,F,true,aim,30,1);typeof gun88_34==='function'&&gun88_34(F.wp.x,F.wp.z)}else{for(let i=0;i<4;i++)later13(i*.11,()=>{if(a.alive&&crewOK37(u))shot37(g,F,false,aim,25,i===2?1:0)});typeof aaQuad34==='function'&&aaQuad34(F.wp.x,F.wp.z)}}}}}
function shot37(g,F,is88,aim,spr,fuse){const u=g.userData,mz=u.muzzles[(F.bi++)%u.muzzles.length];mz.getWorldPosition(W37a);u.kick=1;AA37.sh++;
 const b=aim.clone();b.x+=(R()+R()-1)*spr;b.y+=(R()+R()-1)*spr;b.z+=(R()+R()-1)*spr;fb12(W37a.x,W37a.y,W37a.z,is88?2.6:.9,.06,0);if(is88)smoke(W37a.x,W37a.y,W37a.z,2,2,0x4a4a4a,.5,.5);
 const end=fuse?b:W37d.copy(b).sub(W37a).multiplyScalar(1.4).add(W37a).clone();trc16(W37a.clone(),end,is88?0xffd090:0xffb060);
 if(fuse){const tof=Math.min(2.6,W37a.distanceTo(b)/(is88?650:560));later13(tof,()=>burst37(b,is88))}}
function burst37(b,is88){AA37.bu++;AA37.lb=b;smoke(b.x,b.y,b.z,is88?12:6,3,0x262422,is88?.6:.35,is88?1.2:.9);burst(b.x,b.y,b.z,0xffc060,is88?10:6,.3,9);flashLight(b.x,b.y,b.z,is88?3.4:2,.14,0xffc070);fb12(b.x,b.y,b.z,is88?10:4.5,is88?.4:.22,0);
 const dc=cam.position.distanceTo(b);if(dc<300&&(is88||R()<.5))expSnd(b.x,b.z,is88?.8:.35);
 if(N16.desc&&!L9.cine){const p=P.g.position,d=Math.hypot(p.x-b.x,p.y+1-b.y,p.z-b.z),Rl=is88?14:6.5;if(d<Rl*2.4){AA37.near++;shake=Math.max(shake,(is88?1.8:.9)*(1-d/(Rl*2.4)))}
  if(d<Rl){let dm=(is88?30:12)*Math.pow(1-d/Rl,.7)*({easy:.6,normal:1,hard:1.3}[difficulty]||1);dm=Math.min(dm,Math.max(0,P.hp-12));if(dm>.5){N16.fk=1;try{hitP(dm)}finally{N16.fk=0}AA37.dmg+=dm;if(!N16.fkS||time-N16.fkS>5){N16.fkS=time;say(['¡Esquirlas! ¡Maniobrá con el paracaídas para salir del fuego!','¡Flak encima! ¡Cambiá de rumbo!','¡Te están siguiendo con la cuádruple! ¡Zigzagueá!'][R()*3|0],2)}}}}}
/* ---------- más patrullas: rutas por caminos y calles, investigación y coordinación ---------- */
const PR37={3:[['p37a',[[-250,120],[-150,118],[-40,122],[60,120]],2],['p37b',[[-110,130],[-110,200],[-110,270]],2],['p37c',[[40,150],[92,170],[100,250],[40,272]],2,true]],
 4:[['p37d',[[-230,96],[-120,98],[0,100],[120,98],[230,96]],2]],
 5:[['p37e',[[-150,30],[-150,-30],[-150,-110]],3],['p37f',[[4,25],[4,-60],[4,-95],[8,-104],[8,-125],[4,-200]],3],['p37g',[[60,-205],[110,-205],[200,-205]],2]]};
const PTAG37=t=>t==='pat'||t==='lzp'||t==='rx'||/^p37/.test(t||'');
function patSpawn37(ph){const L=PR37[ph];if(!L||N16['pr37_'+ph])return;N16['pr37_'+ph]=1;
 for(const [tag,path,n,loop] of L){const pp=loop?path:path.concat(path.slice(1,-1).reverse());for(let k=0;k<n;k++){const off=k*1.5;const e=sp16(k===2?'bar':k===1?'stv':'mosin',pp[0][0]+off,pp[0][1]+off*.5,{tag,un:true,lamp:k===0,kind:k===0?'recon':'line',pat:pp.map(p=>[p[0]+off,p[1]+off*.5])});e.grp37=tag;AA37.pat++}}}
function patUpd37(dt){N16.pt37=(N16.pt37||0)-dt;const pp=P.g.position;
 /* desplazamiento extra al investigar (stealth13 camina a 1,3 m/s) */for(const e of enemies){const I=e.inv37;if(!I||!e.unaware||e.hp<=0)continue;const p=e.g.position,dx=I.x-p.x,dz=I.z-p.z,d=Math.hypot(dx,dz);if(d>1.5){p.x+=dx/d*1.1*dt;p.z+=dz/d*1.1*dt}}
 if(N16.pt37>0)return;N16.pt37=.25;
 /* ruidos nuevos: disparos del jugador o de su escuadra y explosiones */const NS=[];if(typeof AI33!=='undefined'&&AI33.N){for(const q of AI33.N)if(q.t>(N16.nT37||0)&&(q.src==='player'||q.src==='ally'||q.src==='boom')&&q.r>=30)NS.push(q);if(AI33.N.length)N16.nT37=Math.max(N16.nT37||0,AI33.N[AI33.N.length-1].t)}else if(firing&&P.cd>0)NS.push({x:pp.x,z:pp.z,r:75});
 for(const e of enemies){if(e.hp<=0)continue;const p=e.g.position;
  /* coordinación: el que se alerta avisa a los cercanos (patrullas, guardias fijos, dotaciones) */
  if(e.wasU37&&!e.unaware&&(e.co37||0)<2&&(PTAG37(e.t13)||e.hold||/^(per|aa\d|aac|lz)/.test(e.t13||''))){AA37.co++;const dep=(e.co37||0)+1;if(!N16.coS||time-N16.coS>5){N16.coS=time;say(['«¡Alarma! ¡Paracaidistas en el sector!»','«¡Por acá! ¡Refuerzos, rápido!»','«¡Contacto! ¡Avisen al puesto!»'][R()*3|0],1.6)}
   for(const q of enemies){if(q===e||!q.unaware||q.hp<=0)continue;const d=q.g.position.distanceTo(p);if(d<48)later13(.4+d/40+R()*.6,()=>{if(q.hp>0&&q.unaware&&enemies.includes(q)){q.sus=1;q.co37=dep;alert13(q)}})}}
  e.wasU37=e.unaware;if(!e.unaware||!e.pat||e.aaC)continue;
  const I=e.inv37;if(I){I.t+=.25;const d=Math.hypot(I.x-p.x,I.z-p.z);if(d<2.2){I.w+=.25;e.ph13+=Math.sin(time*1.7+e.t)*.25}if(I.w>5||I.t>30){e.pat=I.pat;e.pi=I.pi;e.inv37=null}continue}
  for(const n of NS){const d=Math.hypot(n.x-p.x,n.z-p.z);if(d>10&&d<n.r*1.6){const ix=n.x+(R()-.5)*10,iz=n.z+(R()-.5)*10;e.inv37={x:ix,z:iz,t:0,w:0,pat:e.pat,pi:e.pi};e.pat=[[ix,iz]];e.pi=0;e.sus=Math.max(e.sus||0,.45);AA37.inv++;if(!N16.ivS||time-N16.ivS>6){N16.ivS=time;if(d<90)say(['«¿Oyeron eso? Vamos a mirar.»','«Disparos hacia allá… ¡en línea, despacio!»'][R()*2|0],1.6)}break}}}}
/* ---------- enganches ---------- */
{const _g=go16;go16=function(ph,jump){if(jump){N16.crew37=false;for(const k of[3,4,5])N16['pr37_'+k]=0}_g(ph,jump);if(level!==16)return;if(ph<=5)crewSpawn37();if(ph>=3&&ph<=5)patSpawn37(ph)}}
{const _c=cineFlight16;cineFlight16=function(){_c();crewSpawn37()}}
{const _s=startDescent16;startDescent16=function(){crewSpawn37();AA37.t0=time;AA37.sh0=AA37.sh;_s()}}
{const _st=startLevel16;startLevel16=function(){N16.crew37=false;for(const k of[3,4,5])N16['pr37_'+k]=0;Object.assign(AA37,{sh:0,bu:0,near:0,dmg:0,crew:0,dis:0,inv:0,co:0,pat:0,unsafe:0,moved:0});return _st.apply(this,arguments)}}
{const _u=update;update=function(dt){const r=_u(dt);if(level===16&&N16.built&&playing){try{crewUpd37(dt);if(N16.foot&&!L9.cine)patUpd37(dt)}catch(err){if(!AA37.err){AA37.err=String(err);console.warn('v37 aa',err)}}}return r}}
