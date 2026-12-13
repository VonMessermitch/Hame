/* ifd/src/ifd_menu.js — Iron Front (demo): el menú deja solo el modo Battlefield y los ajustes.
   Versión lite (window.IFD_LITE): además un botón que entra directo al nivel I con los revólveres dobles. */
(function(){
 'use strict';
 var HIDE=['cont','cpL','cbED50','cpM'],LITE=!!window.IFD_LITE;
 function goLevel(n){
  var s=document.getElementById('lvsel');if(!s)return;
  if(![].some.call(s.options,function(o){return o.value===String(n)})){var o=document.createElement('option');o.value=String(n);o.textContent='Nivel '+n;s.appendChild(o)}
  s.value=String(n);s.dispatchEvent(new Event('change'));
  var g=document.getElementById('go');if(g)g.click();
  /* al entrar: revólveres en la mano */
  var t=0,iv=setInterval(function(){try{if(typeof playing!=='undefined'&&playing&&typeof level!=='undefined'&&level===n){P.cur='revolver';P.rel=0;P.reloading=null;clearInterval(iv)}}catch(e){}if(++t>240)clearInterval(iv)},250);
 }
 function tidy(){
  var L=document.getElementById('codL');if(!L)return false;
  var t1=L.querySelector('.t1'),t2=L.querySelector('.t2');
  if(t1&&!t1.dataset.ifd){t1.dataset.ifd=1;t1.innerHTML='IRON FRONT<br><span style="font-size:.55em;letter-spacing:.2em">DEMO DE ARMAS'+(LITE?' · LITE':'')+'</span>'}
  if(t2)t2.textContent=LITE?'Revólver Nagant M1895 · nivel I y modo Battlefield':'Modo Battlefield · Conquista · revólver Nagant M1895';
  [].forEach.call(L.querySelectorAll('button'),function(b){
   var k=b.dataset.p||b.id;if(HIDE.indexOf(k)>=0)b.style.display='none'});
  if(LITE&&!document.getElementById('ifdRev')){
   var b=document.createElement('button');b.className='cb';b.id='ifdRev';b.type='button';
   b.innerHTML='Probar el revólver<small>Nivel I · La Grieta de Tebas · dos Nagant</small>';
   b.style.cssText='border-color:#c09235;color:#ffd98a';
   b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();goLevel(1)});
   var bf=document.getElementById('cbBF50');if(bf)L.insertBefore(b,bf);else L.appendChild(b)}
  if(!document.getElementById('ifdCr')){
   var d=document.createElement('div');d.id='ifdCr';
   d.style.cssText='font:11px/1.4 sans-serif;color:#b9a888;opacity:.8;margin-top:10px;max-width:360px';
   d.textContent='Revólver «Low-Poly Nagant M1895» de TastyTony (Sketchfab) · licencia CC BY 4.0';
   L.appendChild(d)}
  return !!document.getElementById('cbBF50');
 }
 document.title='Iron Front · Demo de armas'+(LITE?' (lite)':'');
 var n=0,iv=setInterval(function(){if(tidy()||++n>120)clearInterval(iv)},250);
 window.IFD={tidy:tidy,goLevel:goLevel,demo:true,lite:LITE};
})();
