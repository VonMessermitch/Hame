/* =========================================================================
   recursos/taikin/taikin_kit.js — KIT URBANO-MILITAR DE TAIKIN · window.TAIKINKIT
   Three.js r128 (global THREE / T). Extraído de src/v30_taikin.js (nivel 16) y mejorado según FORGE.

   CONVENCIONES
     · Las funciones "de lote" reciben q = PB() (acumulador del motor, src/v16.js) y coordenadas de MUNDO ya desplazadas.
       Escriben piezas con pBox/pCyl/pa y NO crean mallas: quien llama fusiona todo con pbMesh(q,parent,VCV) → 1 draw call.
     · El kit NO crea colisionadores ni toca estado del nivel: eso lo siguen haciendo los envoltorios de v30 (ob16, N16.*).
     · 1 u = 1 m, origen en la base, +Y arriba.
     · TAIKINKIT.pieza(nombre, ...args) → THREE.Group con la pieza fusionada (para galerías u otros mapas, coords locales).

   API (lote)
     casa(q,x,z,w,d,h,col,roof)        casa a dos aguas: zócalo, hastiales macizos (prisma), faldones con alero, cumbrera,
                                       chimenea, puerta, ventanas con postigos; entramado si el revoque es claro (bávara)
     bloque(q,x,z,w,d,fl,col)          bloque de viviendas: ventanas (26 % iluminadas) con alféizar, impostas, cornisa,
                                       pretil, casetas de escalera, portales con marquesina, bajantes
     fabrica(q,x,z,w,d,o) → [[x,y,z]]  nave con dientes de sierra cerrados (prisma), vidriera, pilastras, portón,
                                       chimeneas troncocónicas con anillos y corona; devuelve las bocas de humo
     celosia(q,x,z,H,w)                torre de celosía: 4 patas, diagonales por tramo y anillos horizontales
     torreVigia(q,x,z)                 celosía 9 m + garita con baranda de tablas, escalera de gato, techo a 4 aguas,
                                       foco del reflector (tambor, lente, horquilla) a y≈11
     reflectorBase(q,x,z)              afuste de reflector antiaéreo en tierra (trípode, tambor, lente, cables)
     farola(q,x,h)                     ver farolaLote: poste con basa, anillo, brazo curvo y pantalla (x,z absolutos)
     emplazamientoAA(q,x,z,k)          anillo de sacos terreros redondeados (k=3: doble hilada), tarima, cajones de munición
     contenedor(q)                     contenedor de lanzamiento (local): cuerpo, tapas, flejes, franja, anilla, amortiguador
     armero(q,x,z)                     armero de campaña con 4 fusiles (culata, cajón, caño)
   API (mallas sueltas)
     proyectil()                       vaina + proyectil del 88 (Lathe, colores por vértice) → Mesh
     cargador()                        cargador / caja de cintas → Mesh
   ========================================================================= */
(function(){'use strict';
const TT=window.THREE;
const rnd=()=>(typeof R==='function'?R():Math.random());
const GK={};
const gget=(k,f)=>GK[k]||(GK[k]=f());
const dark=(c,k)=>{const o=new TT.Color(c);o.multiplyScalar(k);return o.getHex()};
const lum=c=>{const o=new TT.Color(c);return .3*o.r+.59*o.g+.11*o.b};

/* prisma triangular: base 'b' en Z (de -b/2 a b/2), altura 'h' en Y, largo 'L' en X. Origen en el centro de la base. */
function triPrism(L,b,h,right){return gget('tp'+L+'|'+b+'|'+h+'|'+(right?1:0),()=>{
 const xa=-L/2,xb=L/2,z0=-b/2,z1=b/2,za=right?z1:0;/* right: cateto vertical en z1 (diente de sierra) */
 const A=[0,z0],B=[0,z1],C=[h,za],cy=h/3,cz=(z0+z1+za)/3,P=[],U=[];
 const v=(x,p)=>[x,p[0],p[1]];
 const tris=[[v(xa,A),v(xa,B),v(xa,C)],[v(xb,A),v(xb,B),v(xb,C)]];
 for(const [p,r] of[[A,C],[C,B],[B,A]]){const a=v(xa,p),b_=v(xb,p),c=v(xb,r),d=v(xa,r);tris.push([a,b_,c],[a,c,d])}
 for(const t of tris){const e1=[t[1][0]-t[0][0],t[1][1]-t[0][1],t[1][2]-t[0][2]],e2=[t[2][0]-t[0][0],t[2][1]-t[0][1],t[2][2]-t[0][2]];
  const n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
  const m=[(t[0][0]+t[1][0]+t[2][0])/3,(t[0][1]+t[1][1]+t[2][1])/3-cy,(t[0][2]+t[1][2]+t[2][2])/3-cz];
  const o=(n[0]*m[0]+n[1]*m[1]+n[2]*m[2])<0?[t[0],t[2],t[1]]:t;for(const p of o){P.push(p[0],p[1],p[2]);U.push(p[0]*.25+p[2]*.25,p[1]*.25)}}
 const g=new TT.BufferGeometry();g.setAttribute('position',new TT.Float32BufferAttribute(P,3));g.setAttribute('uv',new TT.Float32BufferAttribute(U,2));g.computeVertexNormals();return g})}
const gLathe=(k,pts,s)=>gget('la'+k,()=>new TT.LatheGeometry(pts.map(p=>new TT.Vector2(p[0],p[1])),s||10));
const gTor=(r,t)=>gget('to'+r+'|'+t,()=>new TT.TorusGeometry(r,t,4,10));

const K={};

/* ---------------- casa a dos aguas ---------------- */
K.casa=function(q,x,z,w,d,h,col,roof){
 const rh=Math.min(w,d)*.42,half=d/2,a=Math.atan2(rh,half),sl=Math.hypot(half,rh)+.45,tim=lum(col)>.6,base=dark(col,.62),wood=0x3a2a1c;
 pBox(q,w+.3,.45,d+.3,base,x,.22,z);                                   // zócalo
 pBox(q,w,h,d,col,x,h/2,z);                                            // muros
 pa(q,triPrism(w,d,rh),col,x,h,z);                                     // hastiales macizos
 for(const s of[-1,1]){                                                // faldones con alero y vuelo lateral
  pBox(q,w+.7,.2,sl,roof,x,h+rh/2+.1*Math.cos(a)-.2*Math.sin(a),z+s*(half/2+.1*Math.sin(a)+.2*Math.cos(a)),s*a,0,0);
  pBox(q,w+.72,.06,.22,dark(roof,.7),x,h-.08+.02,z+s*(half+.32),0,0,0);   // canalón
  for(let i=0;i<3;i++)pBox(q,w+.71,.05,.06,dark(roof,.6),x,h+rh*(i+1)/4.2+.16,z+s*half*(1-(i+1)/4.2),s*a,0,0); // hiladas de teja
 }
 pBox(q,w+.75,.18,.32,dark(roof,.75),x,h+rh+.1,z);                      // cumbrera
 const cx=x+w*.28,cz=z-half*.35;pBox(q,.7,rh*.7+1.1,.7,0x6a4a3a,cx,h+rh*.65+.25,cz);pBox(q,.85,.12,.85,0x3a3230,cx,h+rh+.95,cz); // chimenea
 const dw=Math.min(1.1,w*.25);pBox(q,dw,Math.min(2.1,h*.75),.1,wood,x+(w>6?-w*.2:0),Math.min(2.1,h*.75)/2,z+half+.05);pBox(q,dw+.25,.12,.16,dark(col,.7),x+(w>6?-w*.2:0),Math.min(2.1,h*.75)+.06,z+half+.06);
 const rows=h>=5?2:1,nw=Math.max(1,Math.floor(w/3));
 for(let r=0;r<rows;r++)for(let i=0;i<nw;i++)for(const s of[-1,1]){const wx=x-w/2+w*(i+.5)/nw;if(r===0&&s>0&&Math.abs(wx-(x+(w>6?-w*.2:0)))<1.2)continue;const wy=r?h*.72:Math.min(1.6,h*.5),wz=z+s*(half+.04);
  const lit=rnd()<.22;pBox(q,.85,1.05,.06,lit?0xffc878:0x1c1e26,wx,wy,wz);pBox(q,1.05,.08,.18,dark(col,.7),wx,wy-.58,z+s*(half+.08));
  for(const t of[-1,1])pBox(q,.4,1.05,.05,0x3a4a3a,wx+t*.66,wy,z+s*(half+.07),0,t*s*.25,0)}         // postigos entreabiertos
 for(const s of[-1,1]){const gx=x+s*(w/2+.04);pBox(q,.06,.8,.75,0x1c1e26,gx,h+rh*.35,z)}              // ventanuco del desván
 if(tim){for(const s of[-1,1]){const fz=z+s*(half+.03);pBox(q,w,.14,.05,wood,x,h-.05,fz);pBox(q,w,.12,.05,wood,x,h*.5,fz);for(let i=0;i<=nw;i++)pBox(q,.14,h,.05,wood,x-w/2+w*i/nw,h/2,fz);
   for(let i=0;i<nw;i++){const x0=x-w/2+w*i/nw,L=Math.hypot(w/nw,h*.5);pBox(q,.1,L,.04,wood,x0+w/nw/2,h*.25,fz,0,0,(i%2?1:-1)*Math.atan2(w/nw,h*.5))}}
  for(const s of[-1,1])pBox(q,.05,.12,d,wood,x+s*(w/2+.03),h-.05,z)}
};

/* ---------------- bloque de viviendas ---------------- */
K.bloque=function(q,x,z,w,d,fl,col){
 const H=fl*3.1,c7=dark(col,.7),c85=dark(col,.85),nw=Math.floor(w/3),nd=Math.floor(d/3.4);
 pBox(q,w+.3,.6,d+.3,dark(col,.55),x,.3,z);                            // zócalo
 pBox(q,w,H,d,col,x,H/2,z);
 pBox(q,w+.4,.5,d+.4,c7,x,H+.25,z);                                    // cornisa
 for(const s of[-1,1]){pBox(q,w+.4,.7,.2,c85,x,H+.85,z+s*(d/2+.1));pBox(q,.2,.7,d+.4,c85,x+s*(w/2+.1),H+.85,z)} // pretil
 for(const s of[-1,1])pBox(q,3.2,2.2,3,c85,x+s*w*.25,H+1.6,z);           // casetas de escalera
 for(let i=0;i<Math.floor(w/8);i++)pBox(q,.5,.9,.5,0x3a3632,x-w/2+4+i*8,H+.95,z+d*.3);  // ventilaciones
 for(let f=0;f<fl;f++)for(let i=0;i<nw;i++)for(const s of[-1,1]){const lit=rnd()<.26,wx=x-w/2+1.5+i*3,wy=1.6+f*3.1;
  pBox(q,1.2,1.5,.08,lit?0xffd080:0x1e2028,wx,wy,z+s*(d/2+.03));
  pBox(q,1.4,.1,.22,c7,wx,wy-.82,z+s*(d/2+.1))}                          // alféizar
 for(let f=0;f<fl;f++)for(let i=0;i<nd;i++)for(const s of[-1,1]){const lit=rnd()<.2;pBox(q,.08,1.4,1,lit?0xffd080:0x1e2028,x+s*(w/2+.03),1.6+f*3.1,z-d/2+1.7+i*3.4)} // testeros
 for(let f=1;f<fl;f++)pBox(q,w+.12,.12,d+.12,c85,x,f*3.1,z);              // impostas
 const np=Math.max(1,Math.floor(w/14));for(let i=0;i<np;i++){const px=x-w/2+w*(i+.5)/np;for(const s of[-1,1]){const pz=z+s*(d/2);
  pBox(q,1.6,2.3,.1,0x2a221c,px,1.15+.3,pz+s*.06);pBox(q,2.4,.15,1.2,c7,px,2.75,pz+s*.6);for(const t of[-1,1])pBox(q,.08,.6,.08,0x2a2a2a,px+t*1.1,2.45,pz+s*1.1,s*.6,0,0)}} // portales
 for(const a of[-1,1])pCyl(q,.08,.08,H,0x3a3a3a,x+a*(w/2-.3),H/2,z+d/2+.12,0,0,0,5);                 // bajantes
};

/* ---------------- fábrica ---------------- */
K.fabrica=function(q,x,z,w,d,o){
 const H=9,brick=0x5a4a40,smk=[];
 pBox(q,w+.4,.6,d+.4,0x3a302a,x,.3,z);pBox(q,w,H,d,brick,x,H/2,z);pBox(q,w+.3,.35,d+.3,0x4a3c34,x,H-.1,z);
 for(let i=0;i<Math.floor(w/6);i++){const xx=x-w/2+3+i*6;
  pa(q,triPrism(d*.6,6,2.7,true),0x3a3a3c,xx,H,z,0,Math.PI/2,0);       // diente de sierra cerrado (cara vertical al este)
  pBox(q,.12,2.3,d*.6-.2,0x8a9aa0,xx+3.02,H+1.2,z);                      // vidriera
  for(let k=1;k<5;k++)pBox(q,.14,2.4,.08,0x2a2a2c,xx+3.04,H+1.2,z-d*.3+k*d*.12)}
 for(let i=0;i<=Math.floor(w/6);i++)pBox(q,.6,H,.4,dark(brick,.82),x-w/2+i*w/Math.floor(w/6),H/2,z+d/2+.15);  // pilastras
 for(let i=0;i<Math.floor(w/4);i++){const wx=x-w/2+2+i*4;pBox(q,2,3,.08,rnd()<.5?0xffb050:0x1a1a1e,wx,4,z+d/2+.04);pBox(q,2.3,.25,.25,0x6a5a4c,wx,5.6,z+d/2+.1);pBox(q,.06,3,.1,0x2a2a2a,wx,4,z+d/2+.09)}
 pBox(q,5,5.2,.15,0x2a2e30,x+w*.3,2.6,z-d/2-.05);pBox(q,5.6,.4,.5,0x4a3c34,x+w*.3,5.4,z-d/2-.2);      // portón trasero
 const chimneys=o&&o.ch||1;
 for(let c=0;c<chimneys;c++){const cx=x+w*(c/(chimneys)-.35),cz=z-d/2+3;
  pa(q,gLathe('ch',[[0,0],[1.75,0],[1.75,1.2],[1.6,1.4],[1.1,29.2],[1.35,29.6],[1.35,30.3],[1.0,30.3],[1.0,29.8]],10),0x6a3a2a,cx,0,cz);
  for(let k=0;k<4;k++)pCyl(q,1.25-k*.02,1.25,.4,0x3a2a22,cx,6+k*7,cz,0,0,0,10);
  for(let k=0;k<8;k++)pBox(q,.5,.06,.1,0x2a2a2a,cx,2+k*3.4,cz+1.55-k*.055);   // escalerilla
  smk.push([cx,31,cz])}
 return smk};

/* ---------------- celosía y torre de vigilancia ---------------- */
K.celosia=function(q,x,z,H,w){const c=0x3a3a36;
 for(const a of[-1,1])for(const b of[-1,1])beam15(q,c,x+a*w,0,z+b*w,x+a*w*.6,H,z+b*w*.6,.25);
 for(let y=3;y<H;y+=3)for(const a of[-1,1]){beam15(q,c,x-w*.8,y,z+a*w*.8,x+w*.8,y+2.6,z+a*w*.8,.1);beam15(q,c,x+a*w*.8,y,z-w*.8,x+a*w*.8,y+2.6,z+w*.8,.1)}
 for(let y=3;y<H;y+=3){const k=w*(1-.4*y/H);for(const a of[-1,1]){pBox(q,2*k,.12,.12,c,x,y,z+a*k);pBox(q,.12,.12,2*k,c,x+a*k,y,z)}}};
K.torreVigia=function(q,x,z){K.celosia(q,x,z,9,1.8);const wd=0x4a3a2a,rf=0x2a2622;
 pBox(q,3.6,.25,3.6,wd,x,9,z);
 for(const s of[-1,1]){for(let i=0;i<3;i++){pBox(q,3.6,.26,.08,dark(wd,1-.08*i),x,9.25+i*.32,z+s*1.75);pBox(q,.08,.26,3.6,dark(wd,1-.08*i),x+s*1.75,9.25+i*.32,z)}
  pBox(q,3.7,.1,.14,0x3a2a1c,x,10.1,z+s*1.75);pBox(q,.14,.1,3.7,0x3a2a1c,x+s*1.75,10.1,z)}
 for(const a of[-1,1])for(const b of[-1,1])pBox(q,.12,2.6,.12,rf,x+a*1.7,10.4,z+b*1.7);
 pa(q,gget('pyr',()=>new TT.ConeGeometry(3.1,1.1,4,1)),rf,x,12.15,z,0,Math.PI/4,0);       // techo a cuatro aguas
 pBox(q,4,.12,4,dark(rf,.8),x,11.62,z);
 for(const a of[-1,1])pBox(q,.07,9,.07,0x2a2a28,x+a*.3,4.5,z+1.95,-.05,0,0);for(let y=.5;y<9;y+=.45)pBox(q,.66,.05,.05,0x2a2a28,x,y,z+1.95-y*.05*.5); // escalera de gato
 // foco del reflector montado en la garita
 pBox(q,.5,.5,.12,0x2a2a2a,x,10.35,z);pCyl(q,.08,.08,.9,0x2a2a2a,x,10.55,z,0,0,1.5708,6);
 pCyl(q,.4,.36,.75,0x3a3c3a,x,10.95,z,0,0,0,10);pCyl(q,.36,.36,.04,0xfff0c0,x,10.57,z,0,0,0,10);pCyl(q,.2,.24,.16,0x2a2a2a,x,11.38,z,0,0,0,8)};
K.reflectorBase=function(q,x,z){const c=0x2e3230;
 for(let i=0;i<3;i++){const a=i*2.094;beam15(q,c,x+Math.cos(a)*1.1,0,z+Math.sin(a)*1.1,x,.65,z,.09)}
 pCyl(q,.25,.3,.2,c,x,.7,z,0,0,0,8);for(const s of[-1,1])pBox(q,.08,.7,.12,c,x+s*.55,1.05,z);
 pCyl(q,.5,.46,.8,0x3a3e3a,x,1.15,z,0,0,0,12);pCyl(q,.46,.46,.04,0xfff0c0,x,1.56,z,0,0,0,12);pCyl(q,.52,.52,.08,0x2a2a2a,x,1.54,z,0,0,0,12);
 pCyl(q,.2,.25,.2,0x2a2a2a,x,.65,z,0,0,0,6);pBox(q,.6,.4,.45,0x3a4038,x+1.4,.2,z+.6);pCyl(q,.03,.03,1.4,0x111111,x+.7,.05,z+.3,0,-.4,1.5708,4)};

/* ---------------- farola ---------------- */
K.farola=function(q,x,z,h){h=h||4;const c=0x2a2a2a;
 pCyl(q,.2,.26,.4,c,x,.2,z,0,0,0,8);pCyl(q,.08,.12,h,c,x,h/2,z,0,0,0,6);pCyl(q,.13,.13,.12,c,x,h*.62,z,0,0,0,8);
 beam15(q,c,x,h-.35,z,x+.25,h,z,.06);beam15(q,c,x+.25,h,z,x+.55,h+.05,z,.06);pBox(q,.4,.04,.04,c,x+.25,h-.25,z,0,0,.6);
 pa(q,gCone(.32,.22,8),0x1e2a22,x+.55,h+.06,z);pCyl(q,.04,.04,.12,c,x+.55,h+.22,z,0,0,0,4)};

/* ---------------- emplazamiento AA ---------------- */
K.emplazamientoAA=function(q,x,z,k){const sack=0xa8986e;
 const bag=(bx,by,bz,ry)=>pa(q,gCyl(.4,.4,1.3,6),sack,bx,by,bz,0,ry+(rnd()-.5)*.12,1.5708,.52,1,.9,.1);
 for(let i=0;i<22;i++){const a=i/22*6.283;if(k!==3&&i>=20)continue;const bx=x+Math.cos(a)*7,bz=z+Math.sin(a)*7,ry=-a+1.57,a2=a+.143;
  bag(bx,.2,bz,ry);bag(x+Math.cos(a2)*7.02,.6,z+Math.sin(a2)*7.02,ry-.143);
  if(k===3){bag(bx,1.0,bz,ry);bag(x+Math.cos(a2)*6.98,1.4,z+Math.sin(a2)*6.98,ry-.143)}}
 for(let i=0;i<9;i++)pBox(q,9.5,.06,.9,dark(0x5a4630,.85+rnd()*.25),x,.03,z-4+i,0,0,0,.15);              // tarima de tablones
 for(let i=0;i<6;i++){const cx=x+5+(i%2)*.9,cy=.25+(i>>1)*.5,cz=z-3;
  pBox(q,.8,.5,.5,0x5a5a36,cx,cy,cz);pBox(q,.82,.08,.52,0x3e3e26,cx,cy+.18,cz);pBox(q,.1,.08,.54,0x2a2a2a,cx-.25,cy-.05,cz);pBox(q,.1,.08,.54,0x2a2a2a,cx+.25,cy-.05,cz)}
 pBox(q,.82,.04,.36,0xc8c0a0,x+5.45,1.52,z-3)};                                       // rótulo de lote

/* ---------------- contenedor de suministros (local) ---------------- */
K.contenedor=function(q){
 pCyl(q,.4,.4,1.8,0x4a5040,0,.4,0,0,0,1.5708,10);
 for(const s of[-1,1])pCyl(q,.42,.42,.08,0x2a2a2a,s*.7,.4,0,0,0,1.5708,10);
 for(const s of[-1,0,1])pCyl(q,.415,.415,.05,0x2a2e26,s*.35,.4,0,0,0,1.5708,10);
 pCyl(q,.41,.41,.18,0xd8d0b0,-.12,.4,0,0,0,1.5708,10);                                  // franja de reconocimiento
 pCyl(q,.3,.36,.25,0x1e1e1e,.98,.4,0,0,0,1.5708,8);                                       // amortiguador
 pa(q,gTor(.12,.025),0x6a6a6a,-1,.4,0,0,Math.PI/2,0);                                     // anilla de suspensión
 for(const s of[-1,1])pBox(q,.25,.04,.06,0x2a2a2a,s*.5,.82,0)};

/* ---------------- armero ---------------- */
K.armero=function(q,x,z){
 pBox(q,1.3,.08,.3,0x4a3a28,x,1.15,z-.1);pBox(q,1.4,.08,.4,0x4a3a28,x,.04,z+.1);
 for(const s of[-1,1])pBox(q,.08,1.25,.08,0x3a2a1a,x+s*.68,.62,z-.1);
 for(let i=0;i<4;i++){const rx=x-.45+i*.3;
  pBox(q,.06,.42,.1,0x3a2a1a,rx,.24,z+.1,-.18,0,0);                                       // culata
  pBox(q,.05,.5,.06,0x4a3220,rx,.68,z+.03,-.18,0,0);                                      // guardamanos
  pBox(q,.045,.16,.07,0x222222,rx,.5,z+.06,-.18,0,0);                                     // cajón de mecanismos
  pBox(q,.035,.5,.04,0x2a2a2a,rx,1.2,z-.06,-.18,0,0)}};                                   // caño

/* ---------------- mallas sueltas ---------------- */
K.proyectil=function(){const g=gget('shell88',()=>{const pts=[[0,-.375],[.062,-.375],[.062,-.36],[.058,-.35],[.06,.2],[.06,.24],[.055,.26],[.05,.3],[.035,.34],[.012,.372],[0,.375]].map(p=>new TT.Vector2(p[0],p[1]));
 const g=new TT.LatheGeometry(pts,10),P=g.attributes.position,C=new Float32Array(P.count*3);
 for(let i=0;i<P.count;i++){const y=P.getY(i);const c=y>.22?[.32,.33,.3]:y>.19?[.6,.32,.2]:[.69,.54,.25];C.set(c,i*3)}g.setAttribute('color',new TT.BufferAttribute(C,3));return g});
 return new TT.Mesh(g,gget('shellM',()=>new TT.MeshLambertMaterial({vertexColors:true})))};
K.cargador=function(){return new TT.Mesh(gget('clipG',()=>new TT.BoxGeometry(.14,.22,.36)),gget('clipM',()=>new TT.MeshLambertMaterial({color:0x3a3a30})))};

/* ---------------- pieza suelta como Group ---------------- */
K.pieza=function(nombre){const args=[].slice.call(arguments,1),g=new TT.Group(),q=PB();const f=K[nombre];if(!f)throw new Error('TAIKINKIT: pieza desconocida '+nombre);
 if(nombre==='contenedor')f(q);else f.apply(null,[q].concat(args));
 const m=pbMesh(q,g,typeof VCV!=='undefined'?VCV:gget('vcm',()=>new TT.MeshLambertMaterial({vertexColors:true})));g.name='taikin_'+nombre;g.userData.tris=(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3;return g};
K.tris=function(nombre){const args=[].slice.call(arguments,1),q=PB();if(nombre==='contenedor')K[nombre](q);else K[nombre].apply(null,[q].concat(args));let n=0;for(const p of q.L)n+=(p.geo.index?p.geo.index.count:p.geo.attributes.position.count)/3;return n};
window.TAIKINKIT=K;
})();
