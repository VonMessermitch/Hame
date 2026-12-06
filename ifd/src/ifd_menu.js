/* ifd/src/ifd_menu.js — Iron Front (demo): el menú deja solo el modo Battlefield y los ajustes. */
(function(){
 'use strict';
 var HIDE=['cont','cpL','cbED50','cpM'];
 function tidy(){
  var L=document.getElementById('codL');if(!L)return false;
  var t1=L.querySelector('.t1'),t2=L.querySelector('.t2');
  if(t1&&!t1.dataset.ifd){t1.dataset.ifd=1;t1.innerHTML='IRON FRONT<br><span style="font-size:.55em;letter-spacing:.2em">DEMO DE ARMAS</span>'}
  if(t2)t2.textContent='Modo Battlefield · Conquista · revólver Nagant M1895';
  [].forEach.call(L.querySelectorAll('button'),function(b){
   var k=b.dataset.p||b.id;if(HIDE.indexOf(k)>=0||HIDE.indexOf(b.id)>=0)b.style.display='none'});
  if(!document.getElementById('ifdCr')){
   var d=document.createElement('div');d.id='ifdCr';
   d.style.cssText='font:11px/1.4 sans-serif;color:#b9a888;opacity:.8;margin-top:10px;max-width:360px';
   d.textContent='Revólver «Low-Poly Nagant M1895» de TastyTony (Sketchfab) · licencia CC BY 4.0';
   L.appendChild(d)}
  return !!document.getElementById('cbBF50');
 }
 document.title='Iron Front · Demo de armas';
 var n=0,iv=setInterval(function(){if(tidy()||++n>120)clearInterval(iv)},250);
 window.IFD={tidy:tidy,demo:true};
})();
