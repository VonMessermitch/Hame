/* Banco de primera persona para extraer_agarres.cjs: evaluarlo antes en la página. Fotos por vista: fp, D, G, A, U, I, J, K. */
(()=>{const T=THREE;const L=window.LAB={};
const all=()=>{for(const k in VM32.R)VM32.R[k].root.visible=false;for(const k in VEYRN_FP.fp)VEYRN_FP.fp[k].root.visible=false;if(VM32.TA)VM32.TA.visible=false};
L.pon=(k,o)=>{o=o||{};all();VM32.sw=1;VM32.trT=o.tiro?.09:0;VM32.rk=0;VM32.spd=0;VM32.t=1;let root;
 if(VEYRN_FP.fp[k]){const v=VEYRN_FP.fp[k];root=v.root;v.anim=null;v.pend=null;v.setMunicion(5);for(let i=0;i<40;i++)v.update(.03,{apuntar:0,velocidad:0,correr:false,giroYaw:0,giroPitch:0,enSuelo:true,disparando:false});VM32.key='Rf'}
 else{const R=VM32.R[k];root=R.root;const h=Array.isArray(R.hip)?R.hip:[.11,-.105,-.36];root.position.set(h[0],h[1],h[2]);root.rotation.set(0,.05,0);if(R.kick){R.kick.position.set(0,0,0);R.kick.rotation.set(0,0,0)}
  if(R.lh){R.lh.visible=true;R.lh.position.set(0,0,0);R.lh.rotation.set(0,0,0);if(k==='STN'&&R.vgBaseLhOff)R.lh.position.fromArray(R.vgBaseLhOff)}if(R.rh)R.rh.visible=true;if(R.rhB)R.rhB.visible=false;if(R.lh2)R.lh2.visible=false;if(R.clip)R.clip.visible=false;if(R.nmag)R.nmag.visible=false;if(R.fx)R.fx.visible=false;if(R.fl)R.fl.visible=false;VM32.key=k}
 root.visible=true;root.updateMatrixWorld(true);BRZ.dtForce=.05;for(let i=0;i<30;i++)BRZ.paso();VM13.scene.updateMatrixWorld(true);if(BRZ.err)throw BRZ.err;return root};
L.manos=(root)=>{const r={};root.traverse(o=>{if(o.isSkinnedMesh&&/^brazo_fp_/.test(o.name)){let v=1,p=o;while(p){if(!p.visible)v=0;p=p.parent}if(v)r[o.name.slice(-1)]=BRZ.inst.find(i=>i.mesh===o)}});return r};
L.fotos=(k,W,H,o)=>{const root=L.pon(k,o),M=L.manos(root),out=document.createElement('canvas');const vs=(o&&o.vistas)||['fp','D','G','I'];out.width=W*vs.length;out.height=H;const cx=out.getContext('2d');const rt0=rend.getPixelRatio();rend.setPixelRatio(1);rend.setSize(W,H,false);const cx2=out.getContext('2d');
 const wp=(I,n)=>I.bones[n].getWorldPosition(new T.Vector3());
 vs.forEach((v,i)=>{let c;if(v==='fp'){c=VM13.cam.clone();c.aspect=W/H}else{c=new T.PerspectiveCamera(30,W/H,.005,10);const I=v==='I'||v==='J'||v==='K'?M.L:M.R;if(!I)return;const t=wp(I,'middle1').lerp(wp(I,'wrist'),.35);
   const d={D:[.42,.08,-.1],G:[-.4,-.02,-.1],A:[.05,-.42,-.05],U:[.02,.45,.02],I:[-.4,.1,.06],J:[.4,-.05,-.03],K:[0,-.42,.05]}[v];c.position.copy(t).add(new T.Vector3(...d));c.lookAt(t)}
  c.updateProjectionMatrix();c.updateMatrixWorld(true);const cc=rend.getClearColor(new T.Color()).clone(),ca=rend.getClearAlpha();rend.setRenderTarget(null);rend.setClearColor(0x8a949c,1);const ac=rend.autoClear;rend.autoClear=true;rend.render(VM13.scene,c);cx.drawImage(rend.domElement,0,0,W,H,i*W,0,W,H);rend.autoClear=ac;rend.setClearColor(cc,ca)});
 cx.fillStyle='#fff';cx.font='16px sans-serif';cx.fillText(k,6,18);return out};
L.hoja=(ks,W,H,o)=>{const cs=ks.map(k=>{try{return L.fotos(k,W,H,o)}catch(e){console.log(k,e);return{err:k+': '+e.message,width:0}}});const g=document.createElement('canvas');g.width=Math.max(...cs.map(c=>c.width));g.height=H*cs.length;const x=g.getContext('2d');const er=[];cs.forEach((c,i)=>{if(c.err)er.push(c.err);else x.drawImage(c,0,i*H)});return{url:g.toDataURL(),er}};
if(!VM13.scene.__luz){VM13.scene.__luz=1;const h=new T.HemisphereLight(0xffffff,0x888888,.5);VM13.scene.add(h)}
return 'lib'})()
