/* v51 · Nivel XXI «Operación Las Dos Lunas» en el menú del códice.
   El nivel (vGAI/src/varesk_two_moons_vgai.js, ya incluido en la base V.GAI) agrega su opción
   al selector oculto #lvsel, pero el menú del Capítulo II dibuja su propia lista (#cmList) y no la
   mostraba. Este módulo agrega un grupo propio con su informe, igual que veyrn_v50.js hace con XIX y XX. */
(function(){
 'use strict';
 const $e=id=>document.getElementById(id);
 const BR21=['XXI · Operación Las Dos Lunas — El Último Muelle',
  'Puerto de Varesk · Aethrion 1922 · Escuadra del Sargento Kessler',
  'Noche de las dos lunas. Veyrn cierra el perímetro del puerto por el sur y tu escuadra tiene que abrirse paso por siete sectores hasta el último muelle: barrio de pescadores, aduana, curtidores, almacenes, estación, fortaleza y carretera de evacuación. Combate urbano a corta distancia con bayoneta y granadas, MG 08 para usar, Panzerfaust contra un blindado, apoyo de morteros por radio y un contraataque con tiempo límite. Ocho actos con punto de control. Zepelín, dracos, dragón y biplanos cruzan el cielo sin quitarte el control.'];
 let fixing=false;
 function pickVs(){const sel=$e('lvsel'),list=$e('cmList');if(!sel||!list)return;sel.value='21';sel.dispatchEvent(new Event('change'));
  for(const b of list.querySelectorAll('button'))b.classList.toggle('on',b.dataset.v==='21');
  const bx=$e('cmB');if(bx){const t=bx.querySelector('.bt'),l=bx.querySelector('.bl'),x=bx.querySelector('.bx');if(t)t.textContent=BR21[0].replace(/^XXI · /,'');if(l)l.textContent=BR21[1];if(x)x.textContent=BR21[2]}}
 function fix(){const list=$e('cmList'),sel=$e('lvsel');if(!list||!sel||fixing)return;if(!list.querySelector('.g'))return;
  if(list.querySelector('[data-vs51]'))return;const o=sel.querySelector('option[value="21"]');if(!o)return;
  fixing=true;try{const h=document.createElement('div');h.className='g';h.dataset.vs51='h';h.textContent='OPERACIÓN LAS DOS LUNAS · VARESK 1922';list.appendChild(h);
   const b=document.createElement('button');b.dataset.v='21';b.dataset.vs51='b';b.textContent=o.text.replace(/\(V\.GAI\)/,'').trim();b.onclick=pickVs;list.appendChild(b);
   if(sel.value==='21')pickVs()}finally{fixing=false}}
 function hook(){const list=$e('cmList');if(!list)return false;if(list._vs51)return true;list._vs51=1;
  try{new MutationObserver(()=>fix()).observe(list,{childList:true})}catch(e){}
  if(typeof window.codShow==='function'&&!window.codShow._vs51){const cs=window.codShow;window.codShow=function(p){const r=cs.apply(this,arguments);if(p==='cpL')fix();return r};window.codShow._vs51=1}
  fix();return true}
 let n=0;const iv=setInterval(()=>{if(hook()||++n>120)clearInterval(iv)},250);
 window.VARESK_MENU51={pick:pickVs,fix};
})();
