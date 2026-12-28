/* Para los .glb que se reparten: deja en el juego abierto por el exportador solo movimientos con licencia libre (Quaternius CC0, 100STYLE CC BY 4.0 y los propios).
   Los de base son de Mixamo y los de movs/capturas_privadas.json de LAFAN1 (CC BY-NC-ND): ninguno de los dos se puede repartir suelto. El juego no cambia.
   Uso: await L.corta(page) antes de abrir la página; L.codigo va dentro del evaluate, antes de guarda() */
exports.corta = (p) => p.route('**/capturas_privadas*', (r) => r.abort());
exports.codigo = `await CAPTURAS.listo;if(CAPTURAS.privadas)throw Error('privadas');const toma_=(a,b)=>Object.assign(MV[a],{d:MV[b].d,v:MV[b].v,n:MV[b].n,h:MV[b].h,q:MV[b].q});
toma_('paso','p_neutro');toma_('paso2','p_neutro');toma_('carrera','c_neutro');toma_('carrera2','c_apurado');
{const c=TOMAS.q_neutro,m=Math.max(4,Math.round(c.n*2.3/c.d/2)),I=[];for(let i=0;i<m;i++)I.push(i);for(let i=m-2;i>0;i--)I.push(i);const h=[],q=[];for(const i of I){h.push(...Array.from(c.h.slice(i*3,i*3+3)));q.push(...Array.from(c.q.slice(i*NB*4,(i+1)*NB*4)))}for(const k of ['quieto','quieto2'])Object.assign(MV[k],{d:2.3,v:0,n:I.length,h,q:new Float32Array(q)})}`;
exports.credito = ' Movimientos: 100STYLE (Mason, Starke y Komura, 2022), CC BY 4.0, adaptado; Universal Animation Library de Quaternius, CC0.';
