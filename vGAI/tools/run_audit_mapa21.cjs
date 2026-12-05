#!/usr/bin/env node
/* Ejecuta la auditoría geométrica del nivel XXI en Chromium sin cabeza.
   uso: node vGAI/tools/run_audit_mapa21.cjs <html> [salida.json] [roads.json]
   (necesita `playwright` instalado y vendor/three.r128.min.js o THREE_JS=ruta)
   El html debe contener el hook de auditoría de merge21 (variable global __V21_AUDIT). */
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const file = process.argv[2], out = process.argv[3] || 'audit21.json', roadsF = process.argv[4];
const pageFn = fs.readFileSync(path.join(__dirname, 'audit_mapa21.page.js'), 'utf8');
const three = process.env.THREE_JS || path.join(__dirname, '..', '..', 'vendor', 'three.r128.min.js');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  if (fs.existsSync(three)) await p.route('**/three.min.js', r => r.fulfill({ path: three, contentType: 'application/javascript' }));
  await p.goto('file://' + path.resolve(file)); await p.waitForTimeout(1500);
  await p.evaluate("window.AudioContext=undefined;window.__V21_AUDIT=true;1");
  await p.evaluate("(()=>{const s=document.getElementById('lvsel');s.value='21';s.dispatchEvent(new Event('change'));document.getElementById('go').click();return 1})()");
  await p.waitForTimeout(6000);
  if (roadsF) await p.evaluate('window.VARESK21.map=window.VARESK21.map||{roads:' + fs.readFileSync(roadsF, 'utf8') + '}');
  await p.evaluate(pageFn + ';window.__aud=auditMapa21;1');
  const res = await p.evaluate("window.__aud({top:25})");
  /* apariciones dentro de una colisión: carga cada acto y mide enemigos y escuadra */
  res.spawns = await p.evaluate(`(()=>{const o=[];const X=VARESK21.X21;let tot=0;
    for(let ph=0;ph<8;ph++){try{VARESK21.setPhase(ph)}catch(e){continue}
      const lst=[].concat(enemies||[]);
      for(const e of lst){if(!e||!e.g)continue;tot++;const x=e.g.position.x,z=e.g.position.z;
        for(const bb of obstB){if(bb.step||bb.h<0.5||(bb.y0||0)>=1.6)continue;if(VARESK21.V.gates.some(g=>g.ob===bb))continue;
          if(Math.abs(x-bb.x)<bb.hw+0.2&&Math.abs(z-bb.z)<bb.hd+0.2){o.push({ph,at:[Math.round(x-X),Math.round(z)],ob:[+(bb.hw*2).toFixed(1),+(bb.hd*2).toFixed(1),+bb.h.toFixed(1)]});break}}}}
    return {total:tot,dentro:o.length,muestras:o.slice(0,20)}})()`);
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  const S = (k, v) => console.log(k.padEnd(18), v);
  S('piezas', res.n); S('flotantes', res.floating.componentes + ' comp / ' + res.floating.piezas + ' piezas');
  S('z-fighting', res.coplanar.pares + ' pares'); S('solapes colisión', JSON.stringify(res.bldOverlap.porTipo));
  S('rutas', 'eje ocupado ' + res.rutas.eje_ocupado + ' · sin paso lateral ' + res.rutas.sin_paso_lateral + ' / ' + res.rutas.muestreos); S('calles estrechas', res.calles.estrechas + '/' + res.calles.secciones);
  S('ptos control', res.puntosControl.bloqueados + '/' + res.puntosControl.total); S('vallas solapadas', res.vallas.solapadas);
  S('spawns dentro', res.spawns.dentro + '/' + res.spawns.total);
  await b.close();
})();
