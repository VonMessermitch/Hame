/* =====================================================================
   v55 · CONSOLA DEL MOTOR (estilo MOHAA / Call of Duty 1)
   Capa aditiva sobre v55. No redefine nada anterior.

   - Se abre/cierra con la tecla ` (Backquote) o F10.
   - Comandos tipo MOHAA/CoD: map, restart, god, kill, refill, status,
     set/seta/toggle, bind/unbind/unbindall, exec, echo, cmdlist, cvarlist,
     help, condump, quit, screenshot (shot), clear...
   - Comandos de verificación del motor: selftest, audit, gametest, fpaudit,
     game, soldiers, soldier, hands, overlay, view, cam, freeze, hud,
     wireframe, fps, tp.
   - API para scripts: MRAE.Console.exec('audit') → {ok, lines, value}.

   Registra window.MRAE.Console (y window.__MRAE_CONSOLE_V55__ = true).
   ===================================================================== */
(function(){
'use strict';
const G=window;
if(G.__MRAE_CONSOLE_V55__)return;
G.__MRAE_CONSOLE_V55__=true;
const doc=G.document;
const T=G.THREE;
const V3=T?T.Vector3:null;
const LSKEY='mrae_console_v55';
const CONSOLE={version:'1.0.0',build:'v55'};
let OPEN=false;

/* ------------------------------------------------------------------ */
/* API del juego (referencias diferidas, tolerantes a ausencia)       */
/* ------------------------------------------------------------------ */
function gMRAE(){try{return typeof MRAE!=='undefined'?MRAE:(G.MRAE||null)}catch(e){return G.MRAE||null}}
function gameScene(){try{return typeof scene!=='undefined'?scene:null}catch(e){return null}}
function gameCam(){try{return typeof cam!=='undefined'?cam:null}catch(e){return null}}
function renderer(){try{return typeof rend!=='undefined'?rend:null}catch(e){return null}}
function playerObj(){try{return typeof P!=='undefined'?P:null}catch(e){return null}}
function isPlaying(){try{return typeof playing!=='undefined'?!!playing:false}catch(e){return false}}
function setPlaying(v){try{playing=!!v;return true}catch(e){return false}}
function playerPos(){
 const P=playerObj();
 return P&&P.g&&P.g.position?P.g.position:null;
}
function refPoint(){
 if(CV.freecam.value==='1'&&FC.cam)return FC.cam.position;
 const pp=playerPos();
 return pp||(FC.cam?FC.cam.position:null);
}

/* ------------------------------------------------------------------ */
/* REGISTROS: comandos, cvars, binds                                  */
/* ------------------------------------------------------------------ */
const CMDS={},ORDER=[],ALIASES=[];
const CV={};
const BINDS={};
let HIST=[],hidx=0,cap=null;

/* ------------------------------------------------------------------ */
/* UI                                                                 */
/* ------------------------------------------------------------------ */
const root=doc.createElement('div');root.id='mrae_console';
root.innerHTML='<style>'
+'#mrae_console{position:fixed;left:0;top:0;right:0;height:46vh;min-height:230px;max-height:72vh;z-index:2147483000;display:none;flex-direction:column;background:rgba(6,7,5,.95);color:#d9d3b6;font:12px/1.45 Consolas,"Courier New",monospace;border-bottom:1px solid #8a6d34;box-shadow:0 6px 22px rgba(0,0,0,.65);text-align:left;padding:0;margin:0;box-sizing:border-box;letter-spacing:0;text-transform:none;text-shadow:none;pointer-events:auto;user-select:text;-webkit-user-select:text}'
+'#mrae_console *{box-sizing:border-box}'
+'#mrae_console #mc-log{flex:1 1 auto;overflow-y:auto;padding:8px 12px 4px;white-space:pre-wrap;word-break:break-word;font:inherit;color:inherit;margin:0}'
+'#mrae_console .mc-ln{margin:0;padding:0;white-space:pre-wrap;word-break:break-word}'
+'#mrae_console .mc-cmd{color:#e8c06a}'
+'#mrae_console .mc-ok{color:#9fe08a}'
+'#mrae_console .mc-err{color:#ff8a70}'
+'#mrae_console .mc-dim{color:#98927c}'
+'#mrae_console .mc-head{color:#f0d898;font-weight:bold}'
+'#mrae_console #mc-row{display:flex;align-items:center;padding:5px 12px 7px;border-top:1px solid rgba(200,170,90,.25);background:rgba(8,9,6,.92);margin:0}'
+'#mrae_console #mc-prompt{color:#e8c06a;margin:0 7px 0 0;font:inherit;font-weight:bold;flex:0 0 auto}'
+'#mrae_console #mc-input{flex:1 1 auto;background:transparent;border:0;outline:0;color:#f2ecd2;font:inherit;line-height:inherit;padding:2px 0;margin:0;height:auto;width:auto;min-width:0;caret-color:#e8c06a;box-shadow:none;text-align:left;border-radius:0}'
+'</style><div id="mc-log"></div><div id="mc-row"><span id="mc-prompt">]</span><input id="mc-input" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></div>';
(doc.body||doc.documentElement).appendChild(root);
const elLog=root.querySelector('#mc-log'),input=root.querySelector('#mc-input');
const LOG=[];

function addLine(text,cls){
 const s=String(text===undefined?'':text);
 LOG.push(s);if(LOG.length>1200)LOG.shift();
 if(cap)cap.push(s);
 const d=doc.createElement('div');d.className='mc-ln'+(cls?' '+cls:'');d.textContent=s;
 elLog.appendChild(d);
 while(elLog.children.length>600)elLog.removeChild(elLog.firstChild);
 elLog.scrollTop=elLog.scrollHeight;
}
const print=(t,c)=>addLine(t,c||'');
const out=(t)=>addLine(t,'mc-dim');
const ok=(t)=>addLine(t,'mc-ok');
const err=(t)=>addLine(t,'mc-err');
const head=(t)=>addLine(t,'mc-head');

/* ------------------------------------------------------------------ */
/* PARSER                                                             */
/* ------------------------------------------------------------------ */
function splitCommands(line){
 const parts=[];let cur='',q=null;
 for(let i=0;i<line.length;i++){
  const c=line[i];
  if(q){if(c===q)q=null;else cur+=c}
  else if(c==='"'||c==="'")q=c;
  else if(c===';'){if(cur.trim())parts.push(cur.trim());cur=''}
  else cur+=c;
 }
 if(cur.trim())parts.push(cur.trim());
 return parts;
}
function tokenize(s){
 const out=[];let cur='',q=null,has=false;
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(q){if(c===q)q=null;else cur+=c;has=true}
  else if(c==='"'||c==="'"){q=c;has=true}
  else if(/\s/.test(c)){if(has){out.push(cur);cur='';has=false}}
  else{cur+=c;has=true}
 }
 if(has)out.push(cur);
 return out;
}
const boolish=v=>/^(1|on|true|yes|si|sí)$/i.test(String(v));

/* ------------------------------------------------------------------ */
/* CVARS                                                              */
/* ------------------------------------------------------------------ */
function defineCvar(name,def,desc,onChange,archive){
 CV[name]={name,value:String(def),def:String(def),desc:desc||'',onChange:onChange||null,archive:!!archive};
}
function setCvar(name,val,silent){
 const c=CV[name];
 if(!c){return false}
 let nv=String(val);
 if(/^(0|1)$/.test(c.def))nv=boolish(val)?'1':'0';
 if(nv===c.value){if(!silent)print(name+' = '+nv);return true}
 const old=c.value;c.value=nv;
 try{if(c.onChange)c.onChange(nv,old)}catch(e){err('cvar '+name+': '+String(e&&e.message||e))}
 if(!silent)print(name+' = '+nv);
 if(c.archive)saveCfg();
 return true;
}
function saveCfg(){
 try{
  const cv={};for(const k in CV)if(CV[k].archive)cv[k]=CV[k].value;
  G.localStorage.setItem(LSKEY,JSON.stringify({cvars:cv,binds:BINDS}));
 }catch(e){}
}
function loadCfg(){
 try{
  const raw=G.localStorage.getItem(LSKEY);if(!raw)return;
  const o=JSON.parse(raw);
  if(o.binds)for(const k in o.binds)BINDS[k]=String(o.binds[k]);
  if(o.cvars)for(const k in o.cvars)if(CV[k])setCvar(k,o.cvars[k],true);
 }catch(e){}
}

/* ------------------------------------------------------------------ */
/* CÁMARA LIBRE (hook a rend.render, solo para la escena principal)   */
/* ------------------------------------------------------------------ */
const FC={cam:null,fov:60};
let rendHooked=false;
function ensureFreeCam(){
 if(!T||!V3)return null;
 if(!FC.cam){
  const gc=gameCam();
  const fov=gc&&gc.fov?gc.fov:FC.fov;
  const aspect=gc&&gc.aspect?gc.aspect:(G.innerWidth/Math.max(1,G.innerHeight));
  FC.cam=new T.PerspectiveCamera(fov,aspect,.05,9000);
  if(gc){FC.cam.position.copy(gc.position);FC.cam.quaternion.copy(gc.quaternion)}
  FC.cam.fov=FC.fov;FC.cam.updateProjectionMatrix();
 }
 installRenderHook();
 return FC.cam;
}
function installRenderHook(){
 if(rendHooked)return;
 const r=renderer();if(!r||!r.render)return;
 try{
  const orig=r.render;
  r.render=function(s,c){
   if(FC.cam&&CV.freecam.value==='1'&&s===gameScene()){
    const gc=gameCam();
    if(gc&&FC.cam.aspect!==gc.aspect){FC.cam.aspect=gc.aspect;FC.cam.updateProjectionMatrix()}
    return orig.call(r,s,FC.cam);
   }
   return orig.apply(this,arguments);
  };
  rendHooked=true;
 }catch(e){}
}
function setFreecam(on){
 if(on){
  const c=ensureFreeCam();if(!c){err('THREE/cámara no disponible');return}
  c.fov=parseFloat(FC.fov)||c.fov;c.updateProjectionMatrix();
 }
}
function camLookAt(x,y,z){
 const c=ensureFreeCam();if(!c)return false;
 c.up.set(0,1,0);c.lookAt(x,y,z);return true;
}

/* ------------------------------------------------------------------ */
/* HUD, WIREFRAME, OVERLAY, FPS                                       */
/* ------------------------------------------------------------------ */
const HUD={saved:[]};
function setHudHidden(on){
 try{
  if(on){
   if(HUD.saved.length)return;
   for(const el of Array.from(doc.body.children)){
    if(el===root)continue;
    const tag=el.tagName;
    if(tag==='SCRIPT'||tag==='STYLE'||tag==='LINK')continue;
    if(tag==='CANVAS'&&!el.id)continue;              /* canvas principal del juego */
    HUD.saved.push([el,el.style.display]);el.style.display='none';
   }
  }else{
   for(const [el,d] of HUD.saved){try{el.style.display=d}catch(e){}}
   HUD.saved.length=0;
  }
 }catch(e){err('hud: '+String(e&&e.message||e))}
}
const WMATS=new Set();
function setWireframe(on){
 try{
  const sc=gameScene();if(!sc)return;
  if(on){
   sc.traverse(o=>{if(o.isMesh&&o.material){const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms)if(m&&'wireframe' in m){WMATS.add(m);m.wireframe=true}}});
  }else{
   for(const m of WMATS){try{m.wireframe=false}catch(e){}}
   WMATS.clear();
  }
 }catch(e){err('wireframe: '+String(e&&e.message||e))}
}
function setOverlay(on,range){
 const M=gMRAE();if(!M||!M.DebugTools||!M.Diagnostics){err('MRAE no disponible');return 0}
 try{
  M.DebugTools.clear();
  if(!on)return 0;
  const ref=refPoint();if(!ref)return 0;
  const R=range||40;let n=0;
  for(const g of M.Diagnostics.list()){
   if(!g||!g.position||!g.visible)continue;
   if(Math.hypot(g.position.x-ref.x,g.position.z-ref.z)>R)continue;
   if(M.DebugTools.overlay(g,{color:0x54e8ff}))n++;
   if(n>=80)break;
  }
  return n;
 }catch(e){err('overlay: '+String(e&&e.message||e));return 0}
}
function setFpsDisplay(on){
 try{
  if(typeof G!=='undefined'&&G.G){G.G.fps=on?1:0;if(typeof applyG==='function')applyG()}
  const el=doc.getElementById('fpsc');if(el)el.style.display=on?'block':'none';
 }catch(e){}
}
const FPS={n:0,t0:(G.performance?G.performance.now():Date.now()),val:0};
function tick(){
 try{G.requestAnimationFrame(tick)}catch(e){}
 try{
  const now=G.performance?G.performance.now():Date.now();
  FPS.n++;
  if(now-FPS.t0>=500){FPS.val=Math.round(FPS.n*1000/(now-FPS.t0));FPS.n=0;FPS.t0=now}
 }catch(e){}
 try{
  if(CV.god.value==='1'){
   const P=playerObj();
   if(P){P.inv=Math.max(P.inv||0,1e6);if(P.hp<1)P.hp=1}
  }
 }catch(e){}
}

/* ------------------------------------------------------------------ */
/* SOLDADOS / MANOS                                                   */
/* ------------------------------------------------------------------ */
function soldierList(){const M=gMRAE();try{return M&&M.Diagnostics?M.Diagnostics.list():[]}catch(e){return []}}
function actorOf(g){
 try{if(typeof NPC11!=='undefined'&&NPC11){for(const n of NPC11)if(n&&n.g===g)return {type:'npc',act:n.act||''}}}catch(e){}
 try{if(typeof GAR!=='undefined'&&GAR){for(const s of GAR)if(s&&s.g===g)return {type:'guard',act:s.kind||'guard'}}}catch(e){}
 return null;
}
function fmt(v,n){return (isFinite(v)?v:0).toFixed(n===undefined?2:n)}
function handInfoOf(g){
 const M=gMRAE();
 try{if(M&&M.Game&&M.Game.handInfo)return M.Game.handInfo(g)}catch(e){}
 return null;
}
function distToRef(g,ref){return ref?Math.hypot(g.position.x-ref.x,g.position.z-ref.z):0}

/* ------------------------------------------------------------------ */
/* REGISTRO DE COMANDOS                                               */
/* ------------------------------------------------------------------ */
function register(name,def){
 name=String(name).toLowerCase();
 if(CMDS[name]&&CMDS[name].__own)return;
 CMDS[name]={__own:true,name,desc:def.desc||'',usage:def.usage||name,cat:def.cat||'general',fn:def.fn};
 if(!ORDER.includes(name))ORDER.push(name);
}
function alias(name,target){
 name=String(name).toLowerCase();target=String(target).toLowerCase();
 if(CMDS[target]){CMDS[name]=CMDS[target];if(!ALIASES.includes(name))ALIASES.push(name)}
}
function run(line,opts){
 opts=opts||{};
 const raw=String(line===undefined?'':line).trim();
 const captured=[];
 if(!raw)return {ok:true,lines:captured,value:undefined};
 if(opts.echo!==false)addLine('] '+raw,'mc-cmd');
 const prevCap=cap;if(!cap)cap=captured;
 let okAll=true,val;
 try{
  for(const part of splitCommands(raw)){
   const toks=tokenize(part);if(!toks.length)continue;
   const name=toks[0].toLowerCase(),args=toks.slice(1);
   const c=CMDS[name];
   if(!c){err('comando desconocido: '+name+' (usa help o cmdlist)');okAll=false;continue}
   try{const v=c.fn(args,{raw:part});if(v!==undefined)val=v}
   catch(e){err(name+': '+String(e&&e.message||e));okAll=false}
  }
 }finally{if(cap===captured)cap=prevCap}
 return {ok:okAll,lines:captured,value:val};
}
function exec(line){return run(line,{echo:false})}

/* ---- ayuda / listados ---- */
register('help',{cat:'ayuda',desc:'Lista comandos o explica uno',usage:'help [comando]',fn:a=>{
 if(a.length){
  const c=CMDS[String(a[0]).toLowerCase()];
  if(!c){err('no existe: '+a[0]);return}
  head(c.name);out('  '+c.desc);out('  uso: '+c.usage);return
 }
 head('CONSOLA v55 · '+ORDER.length+' comandos · escribe help <comando>');
 for(const n of ORDER){const c=CMDS[n];print('  '+n.padEnd(12)+' '+c.desc)}
 if(ALIASES.length)out('  alias: '+ALIASES.join(', '));
 out('  cvars: '+Object.keys(CV).join(', '));
}});
register('cmdlist',{cat:'ayuda',desc:'Lista comandos (filtro opcional)',usage:'cmdlist [texto]',fn:a=>{
 const f=(a[0]||'').toLowerCase();let n=0;
 for(const k of ORDER.concat(ALIASES)){if(f&&k.indexOf(f)<0)continue;print(k);n++}
 out(n+' comandos');
}});
register('cvarlist',{cat:'ayuda',desc:'Lista variables (filtro opcional)',usage:'cvarlist [texto]',fn:a=>{
 const f=(a[0]||'').toLowerCase();let n=0;
 for(const k in CV){if(f&&k.indexOf(f)<0)continue;print(k.padEnd(14)+' = '+String(CV[k].value).padEnd(8)+' '+CV[k].desc);n++}
 out(n+' variables');
}});
register('search',{cat:'ayuda',desc:'Busca en comandos y variables',usage:'search <texto>',fn:a=>{
 const f=(a.join(' ')||'').toLowerCase();if(!f){err('uso: search <texto>');return}
 let n=0;
 for(const k of ORDER){const c=CMDS[k];if((k+' '+c.desc).toLowerCase().indexOf(f)>=0){print('  '+k.padEnd(12)+' '+c.desc);n++}}
 for(const k in CV){if((k+' '+CV[k].desc).toLowerCase().indexOf(f)>=0){out('  '+k+' = '+CV[k].value+'  '+CV[k].desc);n++}}
 if(!n)out('sin resultados');
}});
register('echo',{cat:'ayuda',desc:'Imprime texto',usage:'echo <texto>',fn:a=>{print(a.join(' '))}});
register('clear',{cat:'ayuda',desc:'Limpia el historial visible',usage:'clear',fn:()=>{elLog.innerHTML='';LOG.length=0}});
register('history',{cat:'ayuda',desc:'Muestra el historial de comandos',usage:'history',fn:()=>{HIST.forEach((h,i)=>out('  '+i+'  '+h))}});

/* ---- cvars / config ---- */
register('set',{cat:'config',desc:'Cambia una variable (no se guarda)',usage:'set <cvar> <valor>',fn:a=>{
 if(a.length<2){err('uso: set <cvar> <valor>');return}
 const n=a[0],v=a.slice(1).join(' ');
 if(!CV[n])defineCvar(n,v,'usuario',null,false);
 setCvar(n,v);
}});
register('seta',{cat:'config',desc:'Cambia y guarda una variable',usage:'seta <cvar> <valor>',fn:a=>{
 if(a.length<2){err('uso: seta <cvar> <valor>');return}
 const n=a[0];if(!CV[n])defineCvar(n,a.slice(1).join(' '),'usuario',null,true);
 CV[n].archive=true;
 if(!setCvar(n,a.slice(1).join(' '))){err('no se pudo cambiar '+n);return}
 saveCfg();
}});
register('toggle',{cat:'config',desc:'Alterna una variable 0/1',usage:'toggle <cvar>',fn:a=>{
 if(!a[0]){err('uso: toggle <cvar>');return}
 const c=CV[a[0]];if(!c){err('variable desconocida: '+a[0]);return}
 setCvar(a[0],c.value==='1'?'0':'1');
}});
register('get',{cat:'config',desc:'Muestra el valor de una variable',usage:'get <cvar>',fn:a=>{
 if(!a[0]){err('uso: get <cvar>');return}
 const c=CV[a[0]];if(!c){err('variable desconocida: '+a[0]);return}
 print(a[0]+' = '+c.value+'  ('+c.desc+')');
}});
register('exec',{cat:'config',desc:'Ejecuta un archivo .cfg de comandos (por HTTP)',usage:'exec <ruta.cfg>',fn:a=>{
 if(!a[0]){err('uso: exec <ruta.cfg>');return}
 if(typeof G.fetch!=='function'){err('fetch no disponible');return}
 G.fetch(a[0]).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.text()}).then(t=>{
  const lines=t.split(/\r?\n/);let n=0;
  for(const ln of lines){const s=ln.trim();if(!s||s.indexOf('//')===0||s.indexOf('#')===0)continue;run(s,{echo:true});n++}
  ok('exec '+a[0]+': '+n+' líneas');
 }).catch(e=>err('exec: '+String(e&&e.message||e)));
}});

/* ---- binds ---- */
const normKey=k=>{k=String(k||'');if(/^[a-zA-Z]$/.test(k))return 'key'+k.toLowerCase();if(/^[0-9]$/.test(k))return 'digit'+k;return k.toLowerCase()};
register('bind',{cat:'config',desc:'Asigna un comando a una tecla',usage:'bind <tecla> "<comando; comando>"',fn:a=>{
 if(a.length<2){err('uso: bind <tecla> "<comando>"');return}
 const k=normKey(a[0]);BINDS[k]=a.slice(1).join(' ');saveCfg();print('bind "'+k+'" = '+BINDS[k]);
}});
register('unbind',{cat:'config',desc:'Quita la asignación de una tecla',usage:'unbind <tecla>',fn:a=>{
 if(!a[0]){err('uso: unbind <tecla>');return}
 const k=normKey(a[0]);if(BINDS[k]!==undefined){delete BINDS[k];saveCfg();print('unbind '+k)}else out(k+' no estaba asignada');
}});
register('unbindall',{cat:'config',desc:'Quita todas las teclas asignadas',usage:'unbindall',fn:()=>{for(const k in BINDS)delete BINDS[k];saveCfg();print('binds borrados')}});
register('binds',{cat:'config',desc:'Lista las teclas asignadas',usage:'binds',fn:()=>{
 const ks=Object.keys(BINDS);if(!ks.length){out('sin binds');return}
 for(const k of ks)print('  '+k.padEnd(10)+' = '+BINDS[k]);
}});

/* ---- partida ---- */
function doMap(n,cp){
 const sel=doc.getElementById('lvsel'),go=doc.getElementById('go');
 if(!sel||!go)return 'sin menú de niveles';
 const val=String(n);
 if(!Array.from(sel.options).some(o=>o.value===val))return 'nivel '+val+' no está en lvsel ('+Array.from(sel.options).map(o=>o.value).join(',')+')';
 sel.value=val;
 const c=doc.getElementById('cp'+val);if(cp!==undefined&&cp!==''&&c)c.value=String(cp);
 try{if(go.onclick)go.onclick();else go.click()}catch(e){return 'error al iniciar: '+String(e&&e.message||e)}
 try{if(typeof L9!=='undefined'&&L9)L9.cine=false}catch(e){}
 return 'iniciando nivel '+val+(cp!==undefined&&cp!==''?' (checkpoint '+cp+')':'');
}
register('map',{cat:'partida',desc:'Inicia un nivel del menú',usage:'map <nivel> [checkpoint]',fn:a=>{
 if(!a[0]){err('uso: map <nivel> [checkpoint]');return}
 const r=doMap(a[0],a[1]);if(r.indexOf('iniciando')===0)ok(r);else err(r);return r;
}});
register('restart',{cat:'partida',desc:'Reinicia el nivel actual',usage:'restart',fn:()=>{
 let lv=null;try{lv=doc.getElementById('lvsel')?doc.getElementById('lvsel').value:null}catch(e){}
 if(!lv){lv=(typeof level!=='undefined')?level:null}
 if(lv===null||lv===undefined){err('no se pudo saber el nivel actual');return}
 const r=doMap(lv);if(r.indexOf('iniciando')===0)ok(r);else err(r);return r;
}});
register('quit',{cat:'partida',desc:'Vuelve al título (recarga la página)',usage:'quit',fn:()=>{print('recargando…');setTimeout(()=>{try{G.location.reload()}catch(e){}},60)}});
register('status',{cat:'partida',desc:'Estado del motor y del jugador',usage:'status',fn:()=>{
 const P=playerObj(),M=gMRAE();
 head('ESTADO DEL MOTOR');
 out('  versión: v55 · MRAE '+(M?M.version:'—')+' · consola '+CONSOLE.version);
 try{out('  nivel: '+level+'   playing: '+isPlaying()+'   pausa: '+(typeof V16!=='undefined'&&V16?!!V16.paused:'—'))}catch(e){}
 out('  fps: '+FPS.val+'   cámara: '+(CV.freecam.value==='1'?'libre ['+FC.cam.position.toArray().map(v=>v.toFixed(1)).join(', ')+']':'jugador')+'   hud oculto: '+(CV.hidehud.value==='1'?'sí':'no'));
 if(P){
  const p=P.g.position;
  out('  jugador: pos=('+fmt(p.x)+', '+fmt(p.y)+', '+fmt(p.z)+')  hp='+fmt(P.hp,0)+'  inv='+fmt(P.inv)+'  armas='+P.cur+'  granadas='+P.grenades);
 }else out('  jugador: —');
 try{const ea=(typeof enemies!=='undefined'&&enemies)?enemies.filter(e=>e&&e.active).length:0;out('  enemigos activos: '+ea+'   npcs: '+(typeof NPC11!=='undefined'&&NPC11?NPC11.length:'—')+'   guarnición: '+(typeof GAR!=='undefined'&&GAR?GAR.length:'—'))}catch(e){}
 if(M&&M.Diagnostics&&M.Diagnostics.game){
  const gg=M.Diagnostics.game();
  out('  MRAE: soldados con rig='+gg.attached+'  hooks='+gg.hooks.join(',')+'  manos='+gg.hands.meshes+'  npc animados='+gg.npc.animated+'  guardias='+gg.guards.calls);
 }
 out('  god='+CV.god.value+'  wireframe='+CV.wireframe.value+'  overlay='+CV.mrae_overlay.value+'  freecam='+CV.freecam.value+'  hidehud='+CV.hidehud.value);
}});

/* ---- trampas / jugador ---- */
register('god',{cat:'partida',desc:'Inmunidad del jugador',usage:'god [0|1]',fn:a=>{
 setCvar('god',a.length?a[0]:(CV.god.value==='1'?'0':'1'));
 if(CV.god.value==='1')ok('god activado (inmune)');else out('god desactivado');
}});
register('kill',{cat:'partida',desc:'Mata al jugador',usage:'kill',fn:()=>{
 const P=playerObj();if(!P||!isPlaying()){err('requiere partida en curso');return}
 P.inv=0;if(typeof hitP==='function'){hitP(99999);ok('jugador eliminado')}else err('hitP no disponible');
}});
register('refill',{cat:'partida',desc:'Reabastece vida y munición',usage:'refill [granadas]',fn:a=>{
 if(typeof refill!=='function'){err('refill no disponible');return}
 const n=a[0]!==undefined?parseInt(a[0],10):4;if(isFinite(n))refill(n);ok('abastecido (granadas '+n+')');
}});
register('freeze',{cat:'partida',desc:'Congela la simulación (freeze 0 la reanuda)',usage:'freeze [0|1]',fn:a=>{
 const on=a.length?(a[0]==='1'||boolish(a[0])):true;
 if(!setPlaying(!on)){err('no se pudo cambiar playing');return}
 print(on?'juego congelado (playing=false)':'juego reanudado (playing=true)');
}});
register('unfreeze',{cat:'partida',desc:'Reanuda la simulación',usage:'unfreeze',fn:()=>{
 if(!setPlaying(true)){err('no se pudo cambiar playing');return}
 print('juego reanudado (playing=true)');
}});
register('hud',{cat:'ver',desc:'Oculta o muestra el HUD',usage:'hud [0|1]',fn:a=>{
 setCvar('hidehud',a.length?a[0]:(CV.hidehud.value==='1'?'0':'1'));
 print(CV.hidehud.value==='1'?'HUD oculto':'HUD visible');
}});
register('tp',{cat:'partida',desc:'Teleporta al jugador',usage:'tp <x> <z> [y]',fn:a=>{
 const P=playerObj();if(!P){err('sin jugador');return}
 if(a.length<2){const p=P.g.position;out('posición actual: '+fmt(p.x)+' '+fmt(p.y)+' '+fmt(p.z)+' (uso: tp <x> <z> [y])');return}
 const x=parseFloat(a[0]),z=parseFloat(a[1]);if(!isFinite(x)||!isFinite(z)){err('coordenadas inválidas');return}
 const p=P.g.position,y=a[2]!==undefined?parseFloat(a[2]):p.y;
 p.set(x,isFinite(y)?y:p.y,z);P.vy=0;
 ok('jugador en ('+fmt(p.x)+', '+fmt(p.y)+', '+fmt(p.z)+')');
}});

/* ---- cámara / capturas ---- */
register('cam',{cat:'ver',desc:'Cámara libre: pos, look, fov u on/off',usage:'cam [on|off|pos x y z|look x y z|fov n|x y z]',fn:a=>{
 const k=(a[0]||'').toLowerCase();
 if(!a.length||k==='status'){
  if(!FC.cam){out('cámara libre apagada');return}
  const p=FC.cam.position;print('cámara libre '+(CV.freecam.value==='1'?'ON':'OFF')+'  pos=('+fmt(p.x)+', '+fmt(p.y)+', '+fmt(p.z)+')  fov='+fmt(FC.cam.fov,0));return
 }
 if(k==='on'||k==='off'){setCvar('freecam',k==='on'?'1':'0');print('freecam '+k);return}
 setCvar('freecam','1',true);
 const c=ensureFreeCam();if(!c){err('THREE no disponible');return}
 if(k==='pos'){if(a.length<4){err('uso: cam pos x y z');return}c.position.set(+a[1],+a[2],+a[3]);ok('cam pos ('+fmt(c.position.x)+', '+fmt(c.position.y)+', '+fmt(c.position.z)+')');return}
 if(k==='look'||k==='at'){if(a.length<4){err('uso: cam look x y z');return}camLookAt(+a[1],+a[2],+a[3]);ok('cam mira a ('+a[1]+', '+a[2]+', '+a[3]+')');return}
 if(k==='fov'){const f=parseFloat(a[1]);if(!isFinite(f)){err('uso: cam fov <grados>');return}FC.fov=Math.max(10,Math.min(120,f));c.fov=FC.fov;c.updateProjectionMatrix();ok('fov '+FC.fov);return}
 if(a.length>=3&&isFinite(+a[0])&&isFinite(+a[1])&&isFinite(+a[2])){c.position.set(+a[0],+a[1],+a[2]);ok('cam pos ('+fmt(c.position.x)+', '+fmt(c.position.y)+', '+fmt(c.position.z)+')');return}
 err('uso: cam [on|off|pos x y z|look x y z|fov n|x y z]');
}});
register('view',{cat:'ver',desc:'Cámara libre frente a un soldado',usage:'view <índice|off> [dist] [giro°] [altura]',fn:a=>{
 if(!a.length||a[0]==='off'){setCvar('freecam','0');out('view off');return}
 const g=soldierList()[parseInt(a[0],10)];if(!g||!g.position){err('índice inválido (usa soldiers)');return}
 const dist=a[1]!==undefined?parseFloat(a[1]):2.2;
 const yawDeg=a[2]!==undefined?parseFloat(a[2]):0;
 const alt=a[3]!==undefined?parseFloat(a[3]):1.3;
 if(!isFinite(dist)||dist<=0||!isFinite(yawDeg)||!isFinite(alt)){err('uso: view <índice> [dist] [giro°] [altura]');return}
 const c=ensureFreeCam();if(!c){err('THREE no disponible');return}
 const ry=(g.rotation?g.rotation.y:0)+yawDeg*Math.PI/180;
 const sc=(g.userData&&g.userData.s)||g.scale.x||1;
 const p=g.position;
 c.position.set(p.x+Math.sin(ry)*dist,p.y+alt,p.z+Math.cos(ry)*dist);
 c.up.set(0,1,0);c.lookAt(p.x,p.y+1.12*sc,p.z);
 setCvar('freecam','1',true);
 const act=actorOf(g);
 ok('view ['+a[0]+'] '+(act?act.type+'/'+act.act:'soldado')+' dist='+dist+' giro='+yawDeg+'° pos=('+fmt(c.position.x)+', '+fmt(c.position.y)+', '+fmt(c.position.z)+')');
}});
register('shot',{cat:'ver',desc:'Descarga una captura PNG del cuadro actual',usage:'shot [nombre]',fn:a=>{
 const r=renderer();
 try{
  if(typeof draw!=='function'||!r||!r.domElement){err('draw/renderer no disponible');return}
  draw();
  const url=r.domElement.toDataURL('image/png');
  const name=String(a[0]||'v55_shot').replace(/[^\w.-]/g,'_');
  const el=doc.createElement('a');el.href=url;el.download=/\.png$/i.test(name)?name:name+'.png';
  doc.body.appendChild(el);el.click();el.remove();
  ok('captura: '+el.download+' (~'+Math.round(url.length*.75/1024)+' KB)');
 }catch(e){err('shot: '+String(e&&e.message||e))}
}});
register('condump',{cat:'ver',desc:'Descarga el texto de la consola',usage:'condump [nombre]',fn:a=>{
 try{
  const name=String(a[0]||'mrae_console').replace(/[^\w.-]/g,'_');
  const blob=new G.Blob([LOG.join('\n')+'\n'],{type:'text/plain'});
  const url=G.URL.createObjectURL(blob);
  const el=doc.createElement('a');el.href=url;el.download=/\.txt$/i.test(name)?name:name+'.txt';
  doc.body.appendChild(el);el.click();el.remove();setTimeout(()=>G.URL.revokeObjectURL(url),2000);
  ok('condump: '+el.download+' ('+LOG.length+' líneas)');
 }catch(e){err('condump: '+String(e&&e.message||e))}
}});
register('fps',{cat:'ver',desc:'Muestra u oculta el contador de FPS',usage:'fps [0|1]',fn:a=>{
 setCvar('fps',a.length?a[0]:(CV.fps.value==='1'?'0':'1'));
 print('fps '+CV.fps.value+'  (medido ahora: '+FPS.val+')');
}});
register('wireframe',{cat:'ver',desc:'Modo alambre en la escena',usage:'wireframe [0|1]',fn:a=>{
 setCvar('wireframe',a.length?a[0]:(CV.wireframe.value==='1'?'0':'1'));
 print('wireframe '+CV.wireframe.value);
}});
register('overlay',{cat:'ver',desc:'Dibuja esqueletos MRAE de soldados cercanos',usage:'overlay [on|off] [radio]',fn:a=>{
 let on,r;
 if(!a.length){on=CV.mrae_overlay.value!=='1';r=40}
 else{on=a[0]==='on'||a[0]==='1';r=a[1]!==undefined?parseFloat(a[1]):40}
 if(CV.mrae_overlay.value!==(on?'1':'0'))setCvar('mrae_overlay',on?'1':'0',true);
 const n=setOverlay(on,r);
 print(on?('overlay: '+n+' esqueletos a <='+r+' m'):'overlay off');return n;
}});

/* ---- soldados / manos ---- */
register('soldiers',{cat:'mrae',desc:'Lista soldados con rig MRAE cerca de la referencia',usage:'soldiers [radio]',fn:a=>{
 const r=a[0]!==undefined?parseFloat(a[0]):30;const ref=refPoint();const M=gMRAE();
 const L=soldierList();if(!L.length){out('sin soldados registrados');return}
 const rows=[];L.forEach((g,i)=>{if(g&&g.position&&g.visible)rows.push({i,d:distToRef(g,ref),g})});
 rows.filter(x=>x.d<=(isFinite(r)?r:30)).sort((x,y)=>x.d-y.d).slice(0,30).forEach(({i,d,g})=>{
  const u=g.userData||{},m=u.mrae,act=actorOf(g),hi=handInfoOf(g);
  const l=[];l.push('['+String(i).padStart(2)+']');l.push('d='+fmt(d,1)+'m');l.push('pos=('+fmt(g.position.x,1)+','+fmt(g.position.y,1)+','+fmt(g.position.z,1)+')');
  l.push('rig='+(m?'sí':'NO'));l.push('mano='+(u.__mraeHands?'sí':'NO'));if(hi&&hi.R)l.push('tris='+hi.R.tris+'/'+hi.L.tris);
  if(m&&m.loco)l.push('v='+fmt(m.loco.speed)+' cad='+fmt(m.loco.cadence)+' amp='+fmt(m.loco.amp));
  if(m&&m.aim&&m.aim.active)l.push('aim='+fmt(m.aim.cy+m.aim.hy));
  if(act)l.push(act.type+'/'+act.act);
  print('  '+l.join(' '));
 });
 out(rows.length+' soldados visibles ('+L.length+' registrados); usa: view <índice> [dist] [giro°] [altura] · soldier <índice>');
}});
register('soldier',{cat:'mrae',desc:'Detalle y auditoría de un soldado',usage:'soldier <índice>',fn:a=>{
 const i=parseInt(a[0],10);const M=gMRAE();const g=soldierList()[i];
 if(!g||!g.userData){err('índice inválido (usa soldiers)');return}
 const u=g.userData,m=u.mrae,p=g.position,act=actorOf(g),hi=handInfoOf(g);
 head('SOLDADO ['+i+'] '+(act?act.type+'/'+act.act:'sin actor')+' '+(g.name||''));
 out('  pos=('+fmt(p.x)+', '+fmt(p.y)+', '+fmt(p.z)+')  visible='+g.visible+'  escala='+fmt(g.scale.x)+'  fusionado='+(u.mg16?'sí':'no'));
 out('  rig MRAE: '+(m?'adjunto (perfil '+(m.profile||'—')+')':'NO adjunto')+'  dedos lógicos: '+(m&&m.fingers&&m.fingers.R?m.fingers.R.bones.length+'×'+m.fingers.L.bones.length:'—'));
 if(m&&m.loco)out('  locomoción: speed='+fmt(m.loco.speed)+' cadence='+fmt(m.loco.cadence)+' amp='+fmt(m.loco.amp)+' stride='+fmt(m.loco.stride)+' paso='+fmt(m.loco.step)+' slip='+fmt(m.loco.slip)+' fase='+fmt(m.loco.phase));
 if(m&&m.aim)out('  apuntado: '+(m.aim.active?'activo':'inactivo')+' cy='+fmt(m.aim.cy)+' hy='+fmt(m.aim.hy)+' hx='+fmt(m.aim.hx));
 if(hi)out('  manos: R mesh='+hi.R.mesh+' tris='+hi.R.tris+' bloque_viejo='+hi.R.oldBlock+' | L mesh='+hi.L.mesh+' tris='+hi.L.tris+' bloque_viejo='+hi.L.oldBlock);
 if(M&&M.Diagnostics&&M.Diagnostics.one){
  const au=M.Diagnostics.one(g);
  out('  auditoría: '+(au.issues&&au.issues.length?au.issues.length+' hallazgos: '+au.issues.map(x=>x.type).join(', '):'0 hallazgos'));
 }
}});
register('hands',{cat:'mrae',desc:'Revisa las manos modeladas y el bloque viejo',usage:'hands [radio]',fn:a=>{
 const r=a[0]!==undefined?parseFloat(a[0]):40;const ref=refPoint();const L=soldierList();
 let n=0,okN=0,badN=0,noRig=0,old=0,tris=0;
 const rows=[];
 for(const g of L){
  if(!g||!g.position||!g.visible)continue;
  const d=distToRef(g,ref);if(d>r)continue;n++;
  const hi=handInfoOf(g);
  if(!hi){noRig++;continue}
  const good=hi.R.mesh&&hi.L.mesh&&!hi.R.oldBlock&&!hi.L.oldBlock&&hi.R.tris>300&&hi.L.tris>300;
  if(good)okN++;else badN++;
  if(hi.R.oldBlock||hi.L.oldBlock)old++;
  tris+=hi.R.tris+hi.L.tris;
  if(rows.length<12)rows.push({g,d,hi,good});
 }
 rows.forEach(({g,d,hi,good})=>{const i=L.indexOf(g);print('  ['+String(i).padStart(2)+'] d='+fmt(d,1)+'m '+(good?'OK':'FALLA')+' tris R/L='+hi.R.tris+'/'+hi.L.tris+' bloque_viejo='+(hi.R.oldBlock||hi.L.oldBlock))});
 if(!n){out('sin soldados visibles a <='+r+' m');return {checked:0}}
 (badN||old||noRig?err:ok)('manos: '+okN+'/'+n+' correctas · bloque viejo='+old+' · sin datos='+noRig+' · tris promedio='+(okN?Math.round(tris/Math.max(1,okN*2)):0)+' por mano');
 return {checked:n,ok:okN,bad:badN,oldBlock:old,noData:noRig};
}});

/* ---- rigging / mano ---- */
register('rig',{cat:'mrae',desc:'Muestra el rig MRAE y la pose de reposo de un soldado',usage:'rig <índice>',fn:a=>{
 const i=parseInt(a[0],10);const M=gMRAE();const g=soldierList()[i];
 if(!g||!g.userData||!g.userData.mrae){err('índice inválido o sin rig (usa soldiers)');return}
 const m=g.userData.mrae,u=g.userData;
 head('RIG ['+i+'] perfil='+(m.profile||'—')+' adjunto='+(m.attached?'sí':'no'));
 out('  articulaciones base: l1,l2,k1,k2,b,ch,hd,aR,aL,eR,eL,mR,mL');
 out('  pivotes v42: cvR='+(u.cvR?'sí':'aux')+' cvL='+(u.cvL?'sí':'aux'));
 out('  tobillos/punteras: '+m.aux.ankR.name+', '+m.aux.ankL.name+', '+m.aux.toeR.name+', '+m.aux.toeL.name);
 out('  dedos lógicos: R='+m.fingers.R.bones.length+' L='+m.fingers.L.bones.length);
 out('  IK: brazo R/L, pierna R/L, tobillo R/L');
 out('  locomoción: '+ (m.loco?'speed='+fmt(m.loco.speed)+' cadence='+fmt(m.loco.cadence):'inactiva'));
 out('  apuntado: '+(m.aim.active?'activo':'inactivo'));
 if(m.rest){out('  pose de reposo guardada: '+Object.keys(m.rest).length+' articulaciones')}
 return m;
}});
register('tighten',{cat:'mrae',desc:'Ajusta la mano para solapar el antebrazo (cierra huecos)',usage:'tighten [índice|all]',fn:a=>{
 const L=soldierList();const targets=a[0]==='all'?L:[L[parseInt(a[0],10)]];
 let n=0;
 for(const g of targets){
  if(!g||!g.userData)continue;
  const u=g.userData;
  try{
   if(u.mR)u.mR.position.y=-.36;
   if(u.mL)u.mL.position.y=-.36;
   if(u.__mraeHands){
    for(const side of ['R','L']){
     const m=u[side==='R'?'mR':'mL'];
     if(!m)continue;
     for(const c of m.children){if(c.userData&&c.userData.mraeHandMesh===side)c.scale.set(1.16,1.16,1.16)}
    }
   }
   n++;
  }catch(e){}
 }
 ok('tighten: '+n+' soldados ajustados');return n;
}});

/* ---- MRAE diagnóstico ---- */
function printChecks(r,title){
 head(title+' · '+(r.pass?'PASS':'FAIL')+(r.version?' · v'+r.version:''));
 const c=r.checks||{};
 for(const k in c){const v=c[k];if(typeof v==='object'){(v.ok?ok:err)('  '+(v.ok?'OK  ':'FALLA')+' '+k+(v.detail?'  ('+v.detail+')':''))}else{(v?ok:err)('  '+(v?'OK  ':'FALLA')+' '+k)}}
 if(r.error)err('  error: '+r.error);
}
register('selftest',{cat:'mrae',desc:'Autocomprobación sintética de MRAE',usage:'selftest',fn:()=>{
 const M=gMRAE();if(!M||!M.Diagnostics){err('MRAE no disponible');return}
 const r=M.Diagnostics.selfTest();printChecks(r,'MRAE selfTest');return r;
}});
register('gametest',{cat:'mrae',desc:'Prueba de integración MRAE ↔ juego',usage:'gametest',fn:()=>{
 const M=gMRAE();if(!M||!M.Diagnostics||!M.Diagnostics.gameTest){err('gameTest no disponible');return}
 const r=M.Diagnostics.gameTest();printChecks(r,'MRAE gameTest');return r;
}});
register('audit',{cat:'mrae',desc:'Audita huesos, límites y dedos de soldados vivos',usage:'audit',fn:()=>{
 const M=gMRAE();if(!M||!M.Diagnostics){err('MRAE no disponible');return}
 const r=M.Diagnostics.audit();
 head('MRAE audit · '+(r.ok?'OK':'PROBLEMAS')+' · '+r.checked+' soldados · '+r.issues.length+' hallazgos');
 if(r.issues.length){
  for(const it of r.issues.slice(0,12))err('  '+it.who+': '+it.type+(it.bone?' ['+it.bone+']':'')+' ('+(it.severity||'?')+')');
  if(r.issues.length>12)out('  … y '+(r.issues.length-12)+' más');
 }else ok('  0 hallazgos');
 return r;
}});
register('fpaudit',{cat:'mrae',desc:'Audita rigs de primera persona (VM32/VM13)',usage:'fpaudit',fn:()=>{
 const M=gMRAE();if(!M||!M.FirstPerson){err('MRAE.FirstPerson no disponible');return}
 const r=M.FirstPerson.audit();
 head('MRAE FirstPerson.audit · '+r.rigs.length+' rigs · '+r.issues.length+' hallazgos');
 for(const q of r.rigs)out('  '+q.key+': gun='+(q.hasGun?'sí':'NO')+' anclas='+q.anchors.join(','));
 for(const it of r.issues)err('  '+it.rig+': '+it.type+' '+it.detail);
 return r;
}});
register('game',{cat:'mrae',desc:'Contadores de integración MRAE',usage:'game',fn:()=>{
 const M=gMRAE();if(!M||!M.Diagnostics||!M.Diagnostics.game){err('MRAE no disponible');return}
 const g=M.Diagnostics.game();
 head('MRAE.Game');
 out('  versión '+g.version+'  hooks: '+g.hooks.join(', ')+'  ticks='+g.ticks+'  adjuntos='+g.attached);
 out('  npc: calls='+g.npc.calls+' animated='+g.npc.animated+' moving='+g.npc.moving+' aiming='+g.npc.aiming);
 out('  guardias: calls='+g.guards.calls+' moving='+g.guards.moving+' aiming='+g.guards.aiming+'   mg: fixed='+g.mg.fixed+' aim='+g.mg.aimCalls);
 out('  manos: '+g.hands.meshes+' mallas ('+g.hands.model+')  triángulos quitados del bloque viejo='+g.hands.replaced);
 return g;
}});

/* ------------------------------------------------------------------ */
/* CVARS del sistema                                                  */
/* ------------------------------------------------------------------ */
defineCvar('developer',0,'muestra información extra en la consola',null,false);
defineCvar('god',0,'inmunidad del jugador',null,false);
defineCvar('freecam',0,'cámara libre de verificación',v=>setFreecam(v==='1'),false);
defineCvar('hidehud',0,'oculta el HUD (para capturas)',v=>setHudHidden(v==='1'),false);
defineCvar('wireframe',0,'modo alambre de la escena',v=>setWireframe(v==='1'),false);
defineCvar('fps',0,'contador de FPS visible',v=>setFpsDisplay(v==='1'),false);
defineCvar('mrae_overlay',0,'esqueletos MRAE dibujados',v=>{if(v!=='1')setOverlay(false)},false);

/* alias en español */
alias('ayuda','help');alias('limpiar','clear');alias('mapa','map');alias('estado','status');
alias('teleport','tp');alias('soldados','soldiers');alias('manos','hands');alias('captura','shot');
alias('devmap','map');alias('cls','clear');alias('?','help');

/* ------------------------------------------------------------------ */
/* UI: apertura, foco, teclado, historial, autocompletado             */
/* ------------------------------------------------------------------ */
function clearGameInput(){
 try{
  if(typeof keys!=='undefined'&&keys)for(const k in keys)keys[k]=false;
  if(typeof firing!=='undefined'){try{firing=false}catch(e){}}
 }catch(e){}
}
function openConsole(){
 if(OPEN)return;
 OPEN=true;root.style.display='flex';
 try{
  if(doc.pointerLockElement){
   if(typeof V16!=='undefined'&&V16)V16.hadLock=false;
   try{doc.exitPointerLock()}catch(e){}
  }
 }catch(e){}
 clearGameInput();
 input.focus();elLog.scrollTop=elLog.scrollHeight;
}
function closeConsole(){
 if(!OPEN)return;
 OPEN=false;root.style.display='none';
 try{input.blur()}catch(e){}
 clearGameInput();
}
function toggleConsole(){OPEN?closeConsole():openConsole()}

let AC={list:[],i:-1,base:null,src:null};
function complete(){
 const v=input.value,sp=v.lastIndexOf(' ');
 const base=sp>=0?v.slice(0,sp+1):'',last=v.slice(sp+1).toLowerCase();
 const pool=sp<0?ORDER.slice().concat(ALIASES):Object.keys(CV).concat(ORDER);
 if(AC.base!==base||AC.src!==last||!AC.list.length){
  AC.list=Array.from(new Set(pool.filter(n=>n.indexOf(last)===0))).sort();
  AC.i=-1;AC.base=base;AC.src=last;
 }
 if(!AC.list.length)return;
 AC.i=(AC.i+1)%AC.list.length;
 input.value=base+AC.list[AC.i]+(sp<0?' ':'');
}
input.addEventListener('keydown',function(e){
 e.stopPropagation();
 const k=e.key;
 if(k==='Enter'){
  const line=input.value;input.value='';AC.list=[];
  if(!line.trim())return;
  HIST.push(line);if(HIST.length>200)HIST.shift();hidx=HIST.length;
  run(line,{echo:true});
  if(OPEN)input.focus();
 }else if(k==='ArrowUp'){e.preventDefault();if(!HIST.length)return;hidx=Math.max(0,hidx-1);input.value=HIST[hidx]||''}
 else if(k==='ArrowDown'){e.preventDefault();if(!HIST.length)return;hidx=Math.min(HIST.length,hidx+1);input.value=HIST[hidx]||''}
 else if(k==='Tab'){e.preventDefault();complete()}
 else if(k==='PageUp'){e.preventDefault();elLog.scrollTop-=elLog.clientHeight*.8}
 else if(k==='PageDown'){e.preventDefault();elLog.scrollTop+=elLog.clientHeight*.8}
});
for(const ev of ['keydown','keyup','keypress'])root.addEventListener(ev,e=>e.stopPropagation());
root.addEventListener('mousedown',e=>{e.stopPropagation();try{input.focus()}catch(x){}});
root.addEventListener('wheel',e=>{e.stopPropagation()},{passive:true});

G.addEventListener('keydown',function(e){
 if(e.repeat)return;
 const code=e.code||'';
 if(code==='Backquote'||e.key==='`'||e.key==='~'){
  e.preventDefault();e.stopImmediatePropagation();toggleConsole();return;
 }
 if(OPEN){
  if(code==='Escape'||e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeConsole();return}
  return;
 }
 const k=normKey(code||e.key);
 if(BINDS[k]!==undefined){
  e.preventDefault();e.stopImmediatePropagation();
  run(BINDS[k],{echo:true});
 }
},true);
G.addEventListener('keyup',function(e){
 if(OPEN){if(e.code==='Backquote'||e.key==='`'){e.preventDefault();e.stopImmediatePropagation()}}
},true);

/* ------------------------------------------------------------------ */
/* ARRANQUE                                                           */
/* ------------------------------------------------------------------ */
loadCfg();
try{G.requestAnimationFrame(tick)}catch(e){}
head('MRAE Console '+CONSOLE.version+' · v55 · ` o F10 para abrir/cerrar · help para comandos');
out('verificación rápida: audit · selftest · gametest · hands · fpaudit · soldiers · view <i> · shot');
CONSOLE.exec=exec;CONSOLE.run=run;CONSOLE.print=print;CONSOLE.clear=()=>{elLog.innerHTML='';LOG.length=0};
CONSOLE.open=openConsole;CONSOLE.close=closeConsole;CONSOLE.toggle=toggleConsole;CONSOLE.isOpen=()=>OPEN;
CONSOLE.register=register;CONSOLE.commands=CMDS;CONSOLE.cvars=CV;CONSOLE.binds=BINDS;
CONSOLE.history=()=>HIST.slice();CONSOLE.log=()=>LOG.slice();
CONSOLE.cam=()=>FC.cam;
const M=gMRAE();if(M){M.Console=CONSOLE}
G.MraeConsole=CONSOLE;
})();
