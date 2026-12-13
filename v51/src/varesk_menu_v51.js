/* v51 · Nivel XXI «Operación Las Dos Lunas» en el menú del códice.
   El nivel (vGAI/src/varesk_two_moons_vgai.js, ya incluido en la base V.GAI) agrega su opción
   al selector oculto #lvsel, pero el menú del Capítulo II dibuja su propia lista (#cmList) y no la
   mostraba. Este módulo agrega un grupo propio con su informe, igual que veyrn_v50.js hace con XIX y XX. */
(function(){
 'use strict';
 const $e=id=>document.getElementById(id);
 const BR21=['XXI · Operación Las Dos Lunas — El Último Muelle',
  'Puerto de Varesk · Aethrion 1922 · Rezagados de la Infantería de Marina de Veyrn',
  'Noche de las dos lunas sobre Varesk. La marina de Eisenmark desembarca por los muelles con zepelín, dracos y cazas, y Volskaya entra por la estación con sus blindados. El 3.er Batallón de Marina de Veyrn se retira por mar; la 2.ª Compañía cubrió la retirada y quedó aislada en el barrio de los Pescadores. Sos uno de los últimos infantes de marina de la escuadra del sargento Hallmann. El último convoy sale del Último Muelle cuando se ponga la luna Ámbar. Hay que cruzar la ciudad: pescadores, aduana, curtidores, almacenes, estación, fortaleza y la carretera de la costa. Tu escuadra avanza sola y te espera en cada sector. Bayoneta y granadas en las calles, MG 08, Panzerfaust contra los blindados y morteros por radio. Ocho actos con punto de control. Sobre tu cabeza, la aviación de Veyrn y la de Eisenmark se disputan el cielo.'];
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
 /* Deslizar en menús y paneles (Android): el juego cancela touchmove en toda la ventana y el body tiene
    touch-action:none. Si el dedo está sobre un panel desplazable, el gesto queda para el navegador. */
 function scrollBox(el){for(;el&&el.nodeType===1&&el!==document.body;el=el.parentElement){
  if(el.scrollHeight>el.clientHeight+2||el.scrollWidth>el.clientWidth+2){const cs=getComputedStyle(el);if(/auto|scroll/.test(cs.overflowY+' '+cs.overflowX))return el}}return null}
 if(!window.__menuScroll51){window.__menuScroll51=1;
  const st=document.createElement('style');st.textContent='#menu,#menu *:not(canvas),#bsPrep,#bsPrep *,#bsRes,#bsRes *,#bf_modal,#bf_modal *{touch-action:pan-x pan-y!important}#cod,#codR,#cmList,#bsPrep .c,#bsRes .c{-webkit-overflow-scrolling:touch;overscroll-behavior:contain}';
  (document.head||document.documentElement).appendChild(st);
  window.addEventListener('touchmove',e=>{if(scrollBox(e.target))e.stopPropagation()},{capture:true,passive:true});}
 let n=0;const iv=setInterval(()=>{if(hook()||++n>120)clearInterval(iv)},250);
 window.VARESK_MENU51={pick:pickVs,fix};
})();
