/* =====================================================================
   v53 · «EL FIORDO DE LOS CONDENADOS» — capa aditiva sobre la v52
   1) Colisiones: grúa de pórtico, pretiles, cañerías, barandas del
      muelle de acero, cajas del muelle y guardia de orilla (el jugador
      ya no camina sobre el agua ni se cuela por las rampas).
   2) Arquitectura: asentamientos de las baterías costeras, puesto de
      guardia, escalas y norays del muelle, cartel de la base.
   3) Utilería: carbón, madera, redes, bidones, postes de telégrafo,
      témpanos en la orilla y bancos de nieve (instanciados).
   4) Servidores del Flak de la base: jefe de pieza, tirador y dos
      cargadores por batería, con animación de orden de fuego, puntería,
      disparo y recarga. Usan los modelos de soldado de v29.
   Nada de esto redefine lo anterior: envuelve, agrega y no borra.
   ===================================================================== */
const F53={built:false,batt:[],crew:[],safe:null,t:0,ev:{},props:false};

/* ---------------------------------------------------------------- */
/* 1 · COLISIONES                                                    */
/* ---------------------------------------------------------------- */
function colFix53(){const E=ENV15;if(!E.base)return;
 /* grúa de pórtico: era un bloque macizo de 9×5 m y no se podía pasar por
    debajo. Se quita y quedan las cuatro patas como obstáculo. */
 for(let i=E.obs.length-1;i>=0;i--){const o=E.obs[i];if(Math.abs(o.x-(X15+41))<.4&&Math.abs(o.z+30)<.4&&o.hw>4)unob15(o)}
 for(const sx of[-1,1])for(const sz of[-1,1])ob15(41+sx*4,-30+sz*2,.8,.8,13);
 /* pretil del parque de combustible y cañería del muelle: eran decorado puro */
 ob15(101,37,15.2,.22,1.05);ob15(101,52,15.2,.3,.95);
 /* barandas del muelle de acero: el jugador se caía al agua caminando de costado */
 for(const s of[-1,1])ob15(41+s*4.9,-23.5,.14,21.8,1.1);
 /* cajas y bidones del muelle de madera y del muelle de acero */
 for(let i=0;i<4;i++)ob15(-1.6,-14-i*1.1,.62,.46,1);
 ob15(37.7,-14.6,.8,.6,1);ob15(44.4,-15.4,.8,.6,1);
 /* topes de las rampas de desembarco: 40 cm de piedra, no un borde invisible */
 for(const x of[-100,-40,70])ob15(x,-7.4,5,.25,.45);
}
/* superficie caminable: plataforma de la base y muelles/rampas */
function deck53(x,z){if(x>-160&&x<160&&z>-1.2&&z<150)return true;
 if(x>-3.3&&x<3.3&&z>-50.2&&z<0)return true;
 if(x>35.6&&x<46.4&&z>-45.3&&z<0)return true;
 for(const bx of[-100,-40,70])if(Math.abs(x-bx)<5.2&&z>-8.2&&z<0)return true;
 return false}
function shore53(p){const x=p.x-X15,z=p.z;if(deck53(x,z)){F53.safe=[p.x,p.z];return}
 const h=land15(x,z);if(h>WY15+.05){F53.safe=[p.x,p.z];return}
 if(F53.safe){p.x=F53.safe[0];p.z=F53.safe[1]}}
/* ---------------------------------------------------------------- */
/* 2 · ARQUITECTURA Y 3 · UTILERÍA                                   */
/* ---------------------------------------------------------------- */
function signs53(tex,row,w,h,x,y,z,ry){const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
 const v0=1-(row+1)/16,v1=1-row/16;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)<.5?v0:v1);
 const m=new T.Mesh(g,F53.signMat||(F53.signMat=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide})));
 m.position.set(x,y,z);m.rotation.y=ry||0;scene.add(m);return m}
function emplacement53(bx,bz,b){const q=PB(),X=X15;
 /* explanada de hormigón, gárgolas y zócalo */
 pCyl(q,7.8,8.2,.16,0x9a9a92,X+bx,.08,bz,0,0,0,22);
 pCyl(q,7.4,7.6,.1,0x7e7e78,X+bx,.2,bz,0,0,0,22);
 /* parapeto de sacos terreros hacia el mar ( -z ), con nieve encima */
 for(let i=0;i<18;i++){const a=(i/17-.5)*2.8,r=7.1;for(let k=0;k<3;k++)
  pBox(q,1.1,.34,.62,k===2?0xd8dee2:k===1?0x7e7a6a:0x6e6a5c,X+bx+Math.sin(a)*r,.28+k*.36,bz-Math.cos(a)*r,0,-a+1.5708,(i%2?.03:-.03))}
 /* caja de munición, banco de espoletas y estante de proyectiles listos */
 pBox(q,1.9,1.15,.8,0x4a5238,X+bx+5.6,1.75,bz+3.4);pBox(q,2,.12,.86,0x3a402c,X+bx+5.6,2.36,bz+3.4);
 pBox(q,1.5,.7,.7,0x3a3a32,X+bx+5.4,.55,bz+3.4);
 pBox(q,.24,.16,.24,0xc8a040,X+bx+5.6,2.46,bz+3.4);
 for(let i=0;i<4;i++){pCyl(q,.13,.13,1.15,0x6a6a58,X+bx-4.9,1.28,bz+3.1-i*.42,1.5708,0,.2,10);
  pa(q,gCone(.13,.34,10),0x3a3a30,X+bx-4.9,1.28,bz+3.1-i*.42+.62,1.5708,0,0)}
 ob15(bx+5.6,bz+3.4,1.05,.45,2.5);
 /* enmascarado: cuatro postes y la lona recogida sobre dos de ellos */
 for(const sx of[-1,1])for(const sz of[-1,1])pCyl(q,.07,.09,4.4,0x4a4030,X+bx+sx*6.4,2.2,bz+sz*6.4,0,0,0,6);
 pBox(q,2.6,.22,.22,0x5e5c46,X+bx+5.2,2.5,bz+6.4);pBox(q,2.6,.22,.22,0x5e5c46,X+bx-5.2,2.5,bz+6.4);
 /* tablero de cotas y viento */
 pBox(q,1.7,.9,.06,0xe8e4d4,X+bx+6.9,1.8,bz-2.4,0,-.4,0);
 pBox(q,1.7,.9,.06,0x2a2a26,X+bx+6.9,1.8,bz-2.47,0,-.4,0);
 pbMesh(q,scene,VCV);b.crewY=1.28;b.crewF=[[0,3.9,-Math.PI],[-1.9,-1.1,-.9],[1.9,-.6,.9],[2.9,2.7,-2.3]];
 /* reflectores de la pieza */
 const l=new T.Mesh(gSph(.16,6,5),new T.MeshBasicMaterial({color:0xffe0a0}));l.position.set(X+bx-6.6,2.3,bz+3.2);scene.add(l);
 ENV15.lights.push([X+bx-6.6,2.3,bz+3.2]);};
function detail53(){if(F53.props)return;F53.props=true;const q=PB(),X=X15,m4=new T.Matrix4(),q4=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),sc=new T.Vector3();
 /* norays del muelle con cabo enrollado */
 const bol=[],rope=[];
 for(let x=-150;x<=150;x+=12){if(Math.abs(x)<4||Math.abs(x-41)<7||Math.abs(x+100)<7||Math.abs(x+40)<7||Math.abs(x-70)<7)continue;bol.push([x,-.35]);}
 for(const [x,z] of bol){pCyl(q,.22,.28,.55,0x2a2a2c,X+x,.28,z,0,0,0,10);pCyl(q,.3,.24,.1,0x1a1a1a,X+x,.58,z,0,0,0,10);rope.push([x,z])}
 /* escalas de gato en el muelle */
 for(const x of[-72,18,112])for(const s of[-1,1]){pCyl(q,.05,.05,3.4,0x6a6a62,X+x,1.5,-.9,0,0,.12,6);for(let y=.4;y<3;y+=.42)pBox(q,.5,.05,.05,0x6a6a62,X+x,y,-.9)}
 /* escalas y pasamanos en el muelle de acero */
 for(const z of[-8,-22,-38])pCyl(q,.06,.06,3.6,0x8a8a7a,X+35.4,.6,z,0,0,0,6);
 /* ancla vieja, cabo y cadenas junto al rompehielos */
 pBox(q,.16,1.9,.16,0x2a2a2c,X+47,.95,-8,0,0,.5);pBox(q,.16,1.9,.16,0x2a2a2c,X+47.7,.95,-8,0,0,-.5);
 pCyl(q,.24,.24,.9,0x3a3a3c,X+47.35,.35,-8,0,0,1.5708,8);
 for(let i=0;i<6;i++)pa(q,new T.TorusGeometry(.11,.035,4,8),0x4a4a4a,X+46.4-i*.2,.28,-8,1.5708,0,0);
 /* carbón, madera y redes: el puerto trabaja */
 for(let i=0;i<34;i++){const a=R()*6.283,r=Math.sqrt(R())*2.4;pa(q,new T.IcosahedronGeometry(.42,0),i%3?0x161618:0x24242a,X+88+Math.cos(a)*r,.12+(1-r/2.4)*.5,52+Math.sin(a)*r*.7)}
 for(let i=0;i<7;i++)for(let k=0;k<3;k++)pBox(q,3.6,.22,.34,k%2?0x6a5236:0x5a4630,X+24,.22+k*.22,66+i*.4,0,.04*(i%2?1:-1),0);
 for(let i=0;i<5;i++){pBox(q,.14,2.2,.14,0x4a4030,X+58+i*1.6,1.1,70);pBox(q,.14,2.2,.14,0x4a4030,X+58+i*1.6,1.1,72.4);for(let y=.5;y<2.2;y+=.35)pBox(q,1.6,.03,.03,0x3a3a32,X+58+i*1.6,y,71.2)}
 /* postes de telégrafo y sus cables */
 const pol=[[-130,120],[-90,120],[-50,120],[-10,122],[30,122],[70,122],[110,122]];
 for(const [x,z] of pol){pCyl(q,.13,.17,8,0x4a3a2a,X+x,4,z,0,0,0,6);pBox(q,1.6,.1,.1,0x4a3a2a,X+x,7.6,z);for(const s of[-1,1])pBox(q,.1,.1,.1,0x8a8a80,X+x+s*.8,7.65,z)}
 for(let i=1;i<pol.length;i++){const a=pol[i-1],c=pol[i];for(const s of[-.8,.8]){const L=Math.hypot(c[0]-a[0],c[1]-a[1]);
  pBox(q,L,.035,.035,0x1a1a1a,X+(a[0]+c[0])/2,7.45+s*.03,(a[1]+c[1])/2+0,0,Math.atan2(-(c[1]-a[1]),c[0]-a[0]),0)}}
 /* cartel de la base sobre el muelle, mirando al agua */
 signs53(TX15.sign,0,11,1.4,X,3.4,-1.3,Math.PI);
 signs53(TX15.sign,14,7,.9,X+34,3.1,-1.3,Math.PI);
 /* garita de guardia en la entrada del muelle */
 box(3.4,2.6,2.8,0xd8d6d0,X+118,1.3,1.6,scene,0,rt_(TX15.conc,2,1));
 pBox(q,3.8,.22,3.2,0x3a3a36,X+118,2.7,1.6);pBox(q,3.6,.12,3,0xeef2f4,X+118,2.86,1.6);
 pBox(q,3.4,.9,.06,0x1e2428,X+118,1.85,-.05);pBox(q,1.1,2.1,.08,0x3a2a1c,X+117,1.05,-.02);
 ob15(118,1.6,1.7,1.5,2.9);
 /* bancos de nieve al pie de los muros */
 for(let i=0;i<130;i++){const x=(R()-.5)*300,z=4+R()*140;let ok=free53(x,z,1.2);if(ok){const s=.7+R()*1.9;pa(q,new T.IcosahedronGeometry(1,0),0xe8eef2,X+x,.1,z,0,R()*3,0,s*.9,s*.22,s*.7)}}
 /* témpanos varados en la orilla */
 for(let i=0;i<40;i++){const x=(R()-.5)*300,z=-5-R()*16;if(land15(x,z)>WY15-.3)continue;
  const s=1+R()*3.2;pa(q,new T.CylinderGeometry(1,1,.5,7),0xd8e8f0,X+x,WY15-.1,z,0,R()*3,0,s,.7,s*(.5+R()*.5))}
 pbMesh(q,scene,VCV);
 /* norays instanciados + cabos */
 const bm=new T.InstancedMesh(new T.CylinderGeometry(.24,.3,.62,10),new T.MeshLambertMaterial({color:0x2a2a2c}),bol.length);
 const rm=new T.InstancedMesh(new T.TorusGeometry(.34,.07,5,12),new T.MeshLambertMaterial({color:0xb8a888}),rope.length);
 bol.forEach((b,i)=>{v.set(X+b[0],.3,b[1]);e.set(0,0,0);q4.setFromEuler(e);sc.set(1,1,1);m4.compose(v,q4,sc);bm.setMatrixAt(i,m4);
  v.set(X+b[0],.68,b[1]);e.set(1.5708,R()*6.283,0);q4.setFromEuler(e);m4.compose(v,q4,sc);rm.setMatrixAt(i,m4)});
 bm.instanceMatrix.needsUpdate=rm.instanceMatrix.needsUpdate=true;scene.add(bm);scene.add(rm);
 /* flotadores, cabos y salvavidas junto al agua */
 for(const [x,z] of[[-14,-1.1],[21,-1.1],[62,-1.1],[96,-1.1]]){pBox(q,.1,1.9,.1,0x5a5a52,X+x,1.05,z);pBox(q,.1,.1,1.1,0x5a5a52,X+x,1.95,z-.5);
  pa(q,new T.TorusGeometry(.42,.12,5,12),0xd84a1a,X+x,1.15,z-.55,1.5708,0,0);}
}
function free53(x,z,m){m=m===undefined?1.4:m;for(const o of ENV15.obs){if(Math.abs(x-(o.x-X15))<o.hw+m&&Math.abs(z-o.z)<o.hd+m)return false}
 for(const f of ENV15.foot){if(Math.abs(x-f[0])<f[2]/2+m&&Math.abs(z-f[1])<f[3]/2+m)return false}return true}
/* ---------------------------------------------------------------- */
/* 4 · SERVIDORES DEL FLAK                                           */
/* ---------------------------------------------------------------- */
const FLAK53={
 order:{L1:0,L2:0,K1:0,K2:0,AR:-2.62,AL:.3,ARY:.25,ALY:-.3,ER:-.12,EL:-.65,BY:.82,BX:-.04,HX:-.1},
 aim:{L1:-.34,L2:.14,K1:.92,K2:.62,AR:-1.26,AL:-1.16,ARY:-.05,ALY:.05,ER:-.42,EL:-.48,BY:.62,BX:.12,HX:-.14},
 fire:{L1:-.34,L2:.14,K1:.92,K2:.62,AR:-1.02,AL:-.96,ARY:0,ALY:0,ER:-.28,EL:-.34,BY:.58,BX:-.1,HX:-.02},
 load:{L1:-.5,L2:-.22,K1:1.18,K2:1.05,AR:-1.5,AL:-1.5,ARY:.1,ALY:-.1,ER:-.75,EL:-.75,BY:.54,BX:.5,HX:.22},
 carry:{L1:0,L2:0,K1:0,K2:0,AR:-1.32,AL:-1.32,ARY:.12,ALY:-.12,ER:-1.45,EL:-1.45,BY:.8,BX:.06,HX:-.05},
 idle:{L1:0,L2:0,K1:0,K2:0,AR:-.18,AL:-.18,ARY:0,ALY:0,ER:-.22,EL:-.22,BY:.8,BX:0,HX:0},
 scan:{L1:0,L2:0,K1:0,K2:0,AR:.4,AL:.4,ARY:-.3,ALY:.3,ER:-1.15,EL:-1.15,BY:.8,BX:0,HX:-.16},
 down:{L1:0,L2:0,K1:0,K2:0,AR:.1,AL:.1,ARY:0,ALY:0,ER:-.2,EL:-.2,BY:.8,BX:0,HX:0}};
function pose53(n,P_,dt){const u=n.u;if(!u||!u.aR)return;const k=Math.min(1,dt*7),bl=(a,b)=>a+(b-a)*k;
 u.l1.rotation.x=bl(u.l1.rotation.x,P_.L1);u.l2.rotation.x=bl(u.l2.rotation.x,P_.L2);
 u.k1.rotation.x=bl(u.k1.rotation.x,P_.K1);u.k2.rotation.x=bl(u.k2.rotation.x,P_.K2);
 u.aR.rotation.x=bl(u.aR.rotation.x,P_.AR);u.aL.rotation.x=bl(u.aL.rotation.x,P_.AL);
 u.aR.rotation.y=bl(u.aR.rotation.y,P_.ARY);u.aL.rotation.y=bl(u.aL.rotation.y,P_.ALY);
 u.eR.rotation.x=bl(u.eR.rotation.x,P_.ER);u.eL.rotation.x=bl(u.eL.rotation.x,P_.EL);
 u.b.position.y=bl(u.b.position.y,P_.BY);u.b.rotation.x=bl(u.b.rotation.x,P_.BX);
 if(u.hd){u.hd.rotation.x=bl(u.hd.rotation.x,P_.HX)}}
function mkCrew53(b,i){const bx=b.x,bz=b.z,X=X15;
 const names=[['Sargento Vogt','Cabo Reiner','Marinero Prinz','Marinero Ost'],['Sargento Kroll','Cabo Wenzel','Marinero Stoll','Marinero Bahr']][i]||['Sargento','Tirador','Cargador','Cargador'];
 const pos=b.crewF||[[0,3.9,-Math.PI],[-1.9,-1.1,-.9],[1.9,-.6,.9],[2.9,2.7,-2.3]];
 const men=[];
 const jefe=marinero29(0,0,{name:names[0],officer:true,cap:true,vest:true});
 const tir=infante29(0,0,{name:names[1]});
 const c1=marinero29(0,0,{name:names[2],vest:true,cap:true});
 const c2=marinero29(0,0,{name:names[3],vest:true});
 for(const [n,role,p] of [[jefe,'jefe',pos[0]],[tir,'tir',pos[1]],[c1,'c1',pos[2]],[c2,'c2',pos[3]]]){
  n.g.position.set(X+bx+p[0],b.crewY||1.28,bz+(p[1]||0));n.g.rotation.y=p[2]||0;n.f=p[2]||0;
  n.lv=0;n.lock=true;n.on=false;n.act='idle';n.role53=role;n.g.visible=true;
  n.home=n.g.position.clone();n.homeF=n.g.rotation.y;n.rif=null;men.push(n);F53.crew.push(n);}
 return {jefe:men[0],tir:men[1],c1:men[2],c2:men[3],all:men};
}
function flakCrew53(){const E=ENV15;if(!E.batts)return;F53.batt=[];
 E.batts.forEach((bt,i)=>{if(!bt||!bt.G)return;
  const b={x:0,z:0,G:bt.G,m88:bt.m88,bat:bt,i:i,st:'idle',t:0,ord:0,cd:2+R()*3,shot:0,volley:0,ammo:8,reload:0,aimYaw:0,aimPitch:0,held:false,crew:null,kills:0};
  bt.G.getWorldPosition(new T.Vector3());b.x=(bt.G.position.x-X15);b.z=bt.G.position.z;
  b.crewY=1.28;b.crewF=[[3.9,2.4,-2.5],[-2.3,-.9,-.8],[2.5,-.4,.85],[-3.4,2.3,2.3]];
  const c=mkCrew53(b,i);b.crew=c;F53.batt.push(b)});
}
function flakCrewUpd53(b,dt){const D=dif28?dif28():{rate:1,acc:1};const u=b.m88&&b.m88.userData;if(!u||!b.bat||b.bat.dest.done){
  if(b.st!=='dead'){b.st='dead';for(const n of b.crew?b.crew.all:[])if(n){n.down53=true}
   if(b.crew&&b.crew.jefe)talk([[b.crew.jefe.name,'¡Nos dieron! ¡Abandonen la pieza!',2.2]]);}
  for(const n of b.crew?b.crew.all:[])if(n&&n.g){n.g.rotation.z=Math.min(1.5708,n.g.rotation.z+dt*2.2);n.g.position.y=.18;pose53(n,FLAK53.down,dt)}
  if(typeof gunKick30==='function')gunKick30(b.m88,dt);return}
 /* blanco: el hidroavión más cercano con vida */
 let tg=null,bd=980;const mp=new T.Vector3();b.m88.getWorldPosition(mp);
 for(const a of L28.planes){if(a.st==='down'||a.st==='gone')continue;const d=mp.distanceTo(a.p);if(d<bd){bd=d;tg=a}}
 b.t+=dt;b.cd-=dt*D.rate;
 const aiming=tg&&(b.st==='aim'||b.st==='fire'||b.st==='reload'||b.st==='order');
 if(tg&&b.st==='idle'){b.st='order';b.ord=0;const j=b.crew.jefe;
  talk([[j.name,'¡Pieza a la orden! ¡Avión enemigo a la vista!',2.2]]);
  tn18&&tn18('sine',1750,1300,.16,.05);}
 if(b.st==='order'){b.ord+=dt;pose53(b.crew.jefe,FLAK53.order,dt);pose53(b.crew.tir,FLAK53.aim,dt);
  pose53(b.crew.c1,FLAK53.carry,dt);pose53(b.crew.c2,FLAK53.carry,dt);
  if(b.ord>1.35){b.st='aim';b.ord=0;const j=b.crew.jefe;talk([[j.name,'¡Fuego!',1.2]]);b.volley=4;b.shot=0}}
 if(b.st==='idle'||b.st==='aim'||b.st==='fire'){
  if(b.st!=='aim'&&b.st!=='fire')b.st=tg?'aim':'idle';
  pose53(b.crew.jefe,tg?FLAK53.scan:FLAK53.idle,dt);
  if(tg){const lead=tg.p.clone().addScaledVector(tg.vel||new T.Vector3(),bd/420);
   const G=b.G;const dx=lead.x-mp.x,dz=lead.z-mp.z,dy=lead.y-mp.y,hd=Math.hypot(dx,dz);
   let yaw=Math.atan2(dx,dz)-Math.PI-G.rotation.y;/* m88 mira a -z: giro local */
   while(yaw>Math.PI)yaw-=6.2832;while(yaw<-Math.PI)yaw+=6.2832;
   const el=Math.max(-.04,Math.min(1.42,Math.atan2(dy,hd)));
   u.yaw.rotation.y+=Math.max(-2.1*dt,Math.min(2.1*dt,yaw-u.yaw.rotation.y));
   u.pitch.rotation.x+=Math.max(-1.6*dt,Math.min(1.6*dt,-el-u.pitch.rotation.x));
   b.aimYaw=Math.abs(yaw-u.yaw.rotation.y);b.aimPitch=Math.abs(-el-u.pitch.rotation.x);
   const face=Math.atan2(lead.x-b.crew.tir.g.position.x,lead.z-b.crew.tir.g.position.z);
   b.crew.tir.f=face;b.crew.tir.g.rotation.y+=Math.max(-2.4*dt,Math.min(2.4*dt,((face-b.crew.tir.g.rotation.y+9.4248)%6.2832)-3.1416));
   b.crew.c1.f=Math.atan2(b.x-b.crew.c1.g.position.x,b.z-b.crew.c1.g.position.z);
   b.crew.c2.f=Math.atan2(b.x-b.crew.c2.g.position.x,b.z-b.crew.c2.g.position.z);
   if(b.ammo<=0&&b.st!=='reload'){b.st='reload';b.reload=0;talk([[b.crew.c1.name,'¡Sin munición! ¡De la santabárbara!',2]])}
   if(b.st==='aim'&&b.volley<=0&&b.cd<=0&&b.ammo>0){b.volley=4;b.shot=0}
   if(b.st==='aim'&&b.volley>0&&b.aimYaw<.16&&b.aimPitch<.2){b.shot-=dt;
    if(b.shot<=0){b.shot=.13;b.volley--;b.ammo--;flakShot53(b,tg);
     if(b.volley<=0){b.st='aim';b.cd=2.6+R()*1.6}}}
   if(b.st==='fire')b.st='aim';
  }else{b.st='idle';u.yaw.rotation.y*=.97}
  pose53(b.crew.tir,tg?FLAK53.aim:FLAK53.idle,dt);
  pose53(b.crew.c1,b.st==='aim'&&b.volley>0?FLAK53.load:FLAK53.idle,dt);
  pose53(b.crew.c2,FLAK53.idle,dt)}
 if(b.st==='reload'){b.reload+=dt;
  const ph=b.reload%3.2,k=ph/3.2;
  pose53(b.crew.c1,ph<1.1?FLAK53.carry:k<2.1?FLAK53.load:FLAK53.carry,dt);
  pose53(b.crew.c2,k<.5?FLAK53.load:FLAK53.carry,dt);
  pose53(b.crew.tir,FLAK53.idle,dt);pose53(b.crew.jefe,FLAK53.scan,dt);
  if(b.reload>6.4){b.reload=0;b.ammo=8;b.st=tg?'aim':'idle';talk([[b.crew.c2.name,'¡Ocho proyectiles listos!',1.6]])}}
 if(typeof gunKick30==='function')gunKick30(b.m88,dt);
}
function flakShot53(b,tg){const u=b.m88.userData,mz=(u.muzzles||[u.barrel])[0],o=new T.Vector3();
 if(mz.getWorldPosition)mz.getWorldPosition(o);else b.m88.getWorldPosition(o);
 const lead=tg.p.clone().addScaledVector(tg.vel||new T.Vector3(),o.distanceTo(tg.p)/420);
 const v=aimV28(o,lead,tg.vel,420,.8,2);
 shell28({p:o,v:v,k:'flak',dmg:34,by:'a',fuse:Math.min(3,o.distanceTo(tg.p)/420+.2),g:2});
 fb12(o.x,o.y,o.z,2.2,.1,0);smoke(o.x,o.y,o.z,1.6,1.1,0x9a9690,.7,.5);
 if(typeof flashLight==='function')flashLight(o.x,o.y,o.z,2,.1,0xffc070);
 tn18&&tn18('sine',90,45,.4,.16);nz18&&nz18(0,.45,'lowpass',900,180,.12);
 u.kick=1;pose53(b.crew.tir,FLAK53.fire,1);b.st='fire';
 for(let i=0;i<3;i++)burst(o.x+(R()-.5)*.3,o.y,o.z+(R()-.5)*.3,0xd8b040,2,.3,3);
}
/* ---------------------------------------------------------------- */
/* ENGANCHE                                                          */
/* ---------------------------------------------------------------- */
{const _b=build28;build28=function(){const was=L28.built;_b();if(was||F53.built)return;F53.built=true;
 try{colFix53();detail53();
  for(const bt of ENV15.batts||[])emplacement53(bt.G.position.x-X15,bt.G.position.z,{});
  flakCrew53();}catch(err){if(window.console)console.warn('[v53 fiordo]',err)}}
 const _u=updT28;updT28=function(dt){_u(dt);
  if(level!==15||!F53.built||L9.cine)return;
  try{for(const b of F53.batt)flakCrewUpd53(b,dt||0)}catch(err){}}
 const _r=resolve;resolve=function(p,r,py){_r(p,r,py);
  if(level!==15||L28.onBoat||!F53.built)return;if(p!==P.g.position)return;
  try{shore53(p)}catch(err){}};
}
