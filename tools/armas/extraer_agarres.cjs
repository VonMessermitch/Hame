/* Se evalúa DENTRO del juego (nivel cargado y en pausa) con un banco que ponga cada arma en la mano: LAB.pon(clave) y LAB.manos(raíz) -> {R,L}.
   Devuelve {json}: guardarlo como datos.json y pasarlo a resolver_agarres.cjs. */
(()=>{const T=THREE,out={armas:{},mano:{}};BRZ.sinAgarre=true;
const r5=a=>Array.from(a,x=>+x.toFixed(5));
for(const s of['R','L']){const D=BRZ.A[s],sk=D.src.skeleton,g=D.src.geometry;const cl=n=>{const m=/^[LR]_([a-z]+?)(\d)?_\d+$/.exec(n);return m?m[1]+(m[2]||''):n};
 const o=out.mano[s]={s:D.s,huesos:sk.bones.map((b,i)=>({n:cl(b.name),p:b.parent&&b.parent.isBone?cl(b.parent.name):null,lp:D.lp[cl(b.name)].toArray(),lq:D.lq[cl(b.name)].toArray(),inv:sk.boneInverses[i].toArray()})),
 pos:r5(g.attributes.position.array),si:Array.from(g.attributes.skinIndex.array),sw:Array.from(g.attributes.skinWeight.array,x=>+x.toFixed(4)),idx:Array.from(g.index.array),
 wq:D.wq.wrist.toArray(),wpw:D.wp.wrist.toArray(),M0:D.M0.toArray(),X:D.X.toArray(),Y:D.Y.toArray(),Z:D.Z.toArray(),A0:D.A0.toArray(),hd:D.hd.toArray(),cup:D.cup.toArray(),thOp:D.thOp.toArray(),thY:D.thY.toArray(),thFx:D.thFx.map(v=>v.toArray()),cx:{},sp:{},mc:{},ARCO:BRZ.ARCO};
 for(const k in D.cx)o.cx[k]=D.cx[k].toArray();for(const k in D.sp)o.sp[k]=D.sp[k].toArray();for(const k in D.mc)o.mc[k]=D.mc[k].toArray()}
for(const k of['RfB','RfM','STN','SUO','T99','N14','STEYR','LUG','v98','sturm','vmg','AT']){try{const root=LAB.pon(k),M=LAB.manos(root);const A=BRZ.armaDe(M.R),ref=A.ref;ref.updateMatrixWorld(true);const inv=ref.matrixWorld.clone().invert(),P=[],I=[],v=new T.Vector3();
 ref.traverse(o=>{if(!o.isMesh||/^brazo_fp/.test(o.name)||o.isSprite)return;let q=o,vis=1;while(q){if(!q.visible||/^mano/.test(q.name))vis=0;q=q.parent}if(!vis)return;if(o.material&&o.material.transparent&&o.material.blending===T.AdditiveBlending)return;
  const g=o.geometry,pa=g.attributes.position,b=P.length/3;for(let i=0;i<pa.count;i++){if(o.isSkinnedMesh)o.boneTransform(i,v);else v.fromBufferAttribute(pa,i);v.applyMatrix4(o.matrixWorld).applyMatrix4(inv);P.push(+v.x.toFixed(5),+v.y.toFixed(5),+v.z.toFixed(5))}
  if(g.index)for(let i=0;i<g.index.count;i++)I.push(g.index.getX(i)+b);else for(let i=0;i<pa.count;i++)I.push(i+b)});
 const a={P,I};for(const s of['R','L']){const i=M[s];if(!i)continue;const m=inv.clone().multiply(i.grp.matrixWorld),p=new T.Vector3(),q=new T.Quaternion(),sc=new T.Vector3();const F=m.clone().multiply(i.Fg);p.setFromMatrixPosition(F);m.decompose(new T.Vector3(),q,sc);a[s]={p0:p.toArray(),hs:sc.x}}
 const S=new T.Vector3(.2,-.46,.02).applyMatrix4(inv);a.SD=S.toArray();a.SI=new T.Vector3(-.2,-.46,.02).applyMatrix4(inv).toArray();out.armas[k]=a}catch(e){out.armas[k]={err:e.message}}}
BRZ.sinAgarre=false;return {json:JSON.stringify(out),res:Object.fromEntries(Object.entries(out.armas).map(([k,a])=>[k,a.err||[a.I.length/3,a.R,a.L,a.SD.map(x=>+x.toFixed(2))]]))}})()
