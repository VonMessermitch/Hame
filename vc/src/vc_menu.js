/* V.C.1.0 · Edición liviana: Campamento Tokovsky (Eisenmark) + Modo Battlefield.
   No se borra código: Battlefield usa los mapas de los niveles 17 y 18, así que todo
   el motor queda. Este módulo solo filtra el menú del códice (con CSS, sin tocar el DOM
   que otros módulos observan) y agrega un botón directo al campamento. */
(function(){
 'use strict';
 const $e=id=>document.getElementById(id);
 function setup(){
  const L=$e('codL');if(!L)return false;
  if(!$e('vcCss')){const st=document.createElement('style');st.id='vcCss';
   st.textContent='#cmList>*:not(:first-child):not(button[data-v="11"]){display:none!important}'+
    '#cod #codL .cb[data-p="cont"],#cmL .cmHint,#cmHint{display:none!important}#cbVC{border-color:#c09235!important;color:#ffd98a!important}#cbVC small{color:#c9a860!important}';
   document.head.appendChild(st)}
  const cont=L.querySelector('.cb[data-p="cont"]');if(cont)cont.style.setProperty('display','none','important');
  const t2=L.querySelector('.t2');if(t2)t2.textContent='V.C.1.0 · CAMPAMENTO TOKOVSKY + MODO BATTLEFIELD';
  if(!$e('cbVC')){const b=document.createElement('button');b.className='cb';b.id='cbVC';b.type='button';
   b.innerHTML='Campamento Tokovsky<small>Eisenmark · 1922 · instrucción completa con 9 estaciones nuevas</small>';
   b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const s=$e('lvsel');if(s){s.value='11';s.dispatchEvent(new Event('change'))}const g=$e('go');if(g)g.click()});
   const ref=L.querySelector('.cb[data-p="cpL"]');L.insertBefore(b,ref||L.firstChild)}
  const s=$e('lvsel');if(s&&s.value!=='11'){s.value='11';s.dispatchEvent(new Event('change'))}
  try{document.title='Aethrion · V.C.1.0 · Campamento Tokovsky + Battlefield'}catch(e){}
  return true}
 let n=0;const iv=setInterval(()=>{if(setup()||++n>120)clearInterval(iv)},250);
 window.VC10={version:'V.C.1.0',setup};
})();
