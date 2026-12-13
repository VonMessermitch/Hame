/* v50 · Botón visible del Modo Battlefield (Conquista) en el menú del códice.
   El menú v38 (#cod) oculta todo hijo de #menu que no sea #cod, así que el
   botón #bf_menu_btn de V.GAI existía pero nunca se veía. Este módulo agrega
   un botón propio en la columna izquierda del códice que abre el mismo modal
   (#bf_modal, que vive en <body> y no queda oculto). */
(function(){
 'use strict';
 const $e=id=>document.getElementById(id);
 function openBF(){const m=$e('bf_modal');if(!m)return;m.style.zIndex='9999';m.style.display='flex';
  const card=m.querySelector('.bf-card');if(card){card.style.maxHeight='92vh';card.style.overflowY='auto'}}
 function add(){const L=$e('codL');if(!L)return false;if($e('cbBF50'))return true;
  const st=document.createElement('style');st.textContent='#cbBF50{border-color:#c09235!important;color:#ffd98a!important}#cbBF50 small{color:#c9a860!important}';document.head.appendChild(st);
  const b=document.createElement('button');b.className='cb';b.id='cbBF50';b.type='button';
  b.innerHTML='Modo Battlefield<small>Conquista · mapas 17 y 18 · banderas y tickets</small>';
  b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();openBF()});
  const ref=L.querySelector('.cb[data-p="cpO"]');if(ref)L.insertBefore(b,ref);else L.appendChild(b);return true}
 let n=0;const iv=setInterval(()=>{if(add()||++n>120)clearInterval(iv)},250);
 window.MENU_BF50={open:openBF,add};
})();
