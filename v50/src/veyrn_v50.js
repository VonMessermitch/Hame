/* =====================================================================
   v50 · CAMPAÑA DE VEYRN — XIX «Operación Rompeolas» y XX «Bastión de Hierro»
   Dos misiones NUEVAS desde el bando de Veyrn sobre los mapas de Karsk (X17) y
   Varnholt (X18), con otros puntos de inicio, recorridos y objetivos que sus
   contrapartes de Volskaya (17/18). Estilo CoD1 / MOHAA / Metro 2033:
   - SIN escuadra controlable. El jugador va solo; bots NPC de Veyrn avanzan por su
     cuenta (rutas propias con nav33 de v33_ally y combate fire30; ninguno sigue en fila)
     y un OFICIAL A CARGO da las órdenes en el momento: objetivo + marcador en la
     brújula + subtítulo («¡Adelante!», «¡Al suelo!», «Cubrí el flanco»…).
   - XIX · General Hanno Varrek (infantería de marina 'naval'/'assault'), desembarco
     por el norte (puerto de Drovna) y golpe por la espalda de las Tres Cruces.
   - XX · General León Belnóvar (tropas de montaña 'scout' + infantería, grifos de
     AIR38 aliados), bajada por la cresta este y asalto a la trinchera por el flanco.
   - 6 fases por misión con punto de control, cinemáticas de apertura y final
     saltables (botón/Intro/Espacio, sin que una pulsación sobrante salte la
     siguiente), enemigos que sólo aparecen fuera de cámara y pantalla final con
     estadísticas. Menú: grupo «CAMPAÑA DE VEYRN · AETHRION 1922/23» en #cmList.
   - Todas las líneas habladas están en LINES (→ v50/data/guion_v50.json).
   API de QA: window.VEYRN50 (st(), step(), go(ph,cp), skip(), qa.*).
   ===================================================================== */
(function(){'use strict';
if(typeof window==='undefined'||typeof document==='undefined')return;
const VY={ver:'v50.2',on:false,lv:0,S:null,hooked:false};window.VEYRN50=VY;
const R_=Math.random,HY=Math.hypot;
const $e=id=>document.getElementById(id);
const DK=(a,b,c)=>({easy:a,normal:b,hard:c}[typeof difficulty!=='undefined'?difficulty:'normal'])||b;
const LOWD=()=>+((typeof G!=='undefined'&&G.detail)||0)===0;
const safe=(f,...a)=>{try{return f(...a)}catch(e){if(VY.S&&VY.S.dbg)VY.S.dbg.err=(VY.S.dbg.err||0)+1;if(!VY.warned){VY.warned=1;console.warn('veyrn_v50',e)}}};
const isV=()=>VY.on&&(level===19||level===20)&&level===VY.lv;
/* ---------------------------------------------------------------------
   DATOS: nombres, armas, puntos de control
   --------------------------------------------------------------------- */
const WN={rifle:'FUSIL VEYRN V98 · 9×56 R',smg:'SUBFUSIL STURM V22K · 9,9×26',revolver:'PISTOLA V-08',atrifle:'FUSIL ANTITANQUE AT-18 · 13,2'};
const KN={rifle:'a un fusilero del 2.º Fronterizo de Volskaya',mg:'a un ametrallador del 2.º Fronterizo',officer:'a un oficial del 2.º Fronterizo',r12:'a un fusilero del 12.º de Volskaya',r12off:'a un teniente del 12.º de Volskaya',frust:'a un artillero FRUST',winter:'a un fusilero de invierno de Volskaya'};
/* [x,z,yaw] (yaw 0 = norte, -z; PI = sur, +z; PI/2 = oeste) */
const CP={19:[[130,-548,1.5708],[128,-604,0],[72,-640,1.5708],[-16,-562,Math.PI],[-30,-330,Math.PI],[-22,-176,Math.PI]],
          20:[[255,-332,1.5708],[118,-282,1.5708],[52,-236,1.5708],[-8,-214,0],[-30,-322,0],[-124,-566,0]]};
const TITLE={19:[['I','DESEMBARCO DE DROVNA','05:20 · Playa norte de Drovna'],['II','ALMACENES Y MUELLE','06:10 · Puerto de Drovna'],['III','TOMA DE DROVNA','07:15 · Calles de Drovna'],['IV','RIEL DE TEREK','08:40 · Vía y estación de Terek'],['V','LAS TRES CRUCES POR LA ESPALDA','09:55 · Línea fortificada'],['VI','BARRANCO SOKOL Y FARO','11:20 · Barranco, Puesto y Faro de Karsk']],
             20:[['I','CRESTA ESTE','05:30 · Cresta este y capilla de Varn'],['II','COTA 214','06:40 · Colina de observación'],['III','TRINCHERA DEL MURO','08:00 · Trinchera por el flanco'],['IV','DEFENSA DE LA COTA','09:30 · Trinchera tomada'],['V','MESETA Y MURALLA','10:50 · Meseta, batería y muralla'],['VI','CIUDADELA DE FALKENBRÜCK','12:20 · Playa de vías, plaza y ciudadela']]};
const OFN={19:'General Hanno Varrek',20:'General León Belnóvar'},OFS={19:'General Varrek',20:'General Belnóvar'};
/* ---------------------------------------------------------------------
   GUION: todas las líneas habladas (id, quién, texto). Voz: 19 → em_alex, 20 → em_santa
   --------------------------------------------------------------------- */
const LINES=[],LM={};
function L(id,who,t){LINES.push([id,who,t]);LM[id]=[who,t]}
const V9='General Varrek',B0='General Belnóvar',K9='Obermatrose Kühn',W9='Pionier Weber',A0='Capitán Aldric (grifos)',P0='Jäger Pohl',H0='Pionier Haas',G9='General Varrek (radio)',G0='General Belnóvar (radio)';
/* XIX · Operación Rompeolas · General Varrek */
L('r01',V9,'Señores, el enemigo mira al sur, donde lo esperan nuestros cañones. Nosotros llegamos por el norte, donde nadie nos espera.');
L('r02',V9,'¡Al suelo, muchachos! ¡Que la arena de Drovna los reciba como a hijos!');
L('r03',V9,'¡Ahora, adelante! ¡Quien se queda en la playa es un blanco, quien corre es una leyenda!');
L('r04',V9,'Esa ametralladora del almacén norte nos escupe fuego. Brandt, silenciala y que suba el telón.');
L('r05',V9,'¡Brandt! La ametralladora está entre los almacenes, a las doce. ¡Granada y adelante!');
L('r06',V9,'¡Bravo! Así se abre una puerta: de una patada y sonriendo.');
L('r07',V9,'Los almacenes serán nuestros cuando calle el último fusil. Entrá por el norte, yo sigo por el muelle.');
L('r08',V9,'Brandt, cubrí el flanco del muelle. Si el Fronterizo nos muerde por ahí, el tiro nos sale por la culata.');
L('r09',V9,'¡Volvé al muelle, Brandt! ¡Un flanco abierto es una invitación a cenar!');
L('r10',V9,'Flanco asegurado. Un ejército que no mira de costado es un ejército de ciegos.');
L('r11',V9,'Ahora la calle del almacén. Drovna nos espera, y está despeinada.');
L('r12',V9,'Si encontrás el cable del telégrafo del puerto, cortalo. Que sus cañones se enteren tarde de todo.');
L('r13',K9,'¡Telégrafo mudo! Sus baterías van a llegar tarde a su propio funeral.');
L('r14',V9,'¡Adelante, a la bomba de agua! Quien domina el agua domina el pueblo.');
L('r15',V9,'Calle por calle, puerta por puerta. Drovna es un tablero y ustedes son mis alfiles.');
L('r16',V9,'Van a contraatacar desde el sur con su blindado. Que vengan: aguantamos Drovna con fuego y con teatro.');
L('r17',V9,'¡Aguanten! ¡Los hombres de mar, en tierra también somos tormenta!');
L('r18',V9,'¡Blindado por el riel! ¡Granadas bajo las orugas, o el AT-18 de la caja!');
L('r19',V9,'Se retiran. Perfecto: ya saben que somos reales. Y mientras miran Drovna, nosotros les damos la vuelta.');
L('r20',V9,'Ahora el golpe de mano: por el riel, hacia el sur. Fortificaron el frente y se olvidaron de su espalda.');
L('r21',V9,'Brandt, el flanco este, junto al carbón. Que nadie nos toque la costura.');
L('r22',V9,'Terek es el nudo del ferrocarril. Tomalo, y las Tres Cruces se quedan sin sangre.');
L('r23',V9,'En la caseta de la estación el comandante guarda un mapa de baterías. Traémelo y su artillería queda ciega.');
L('r24',V9,'Cruzamos su campo de tiro. ¡Cuando silben los obuses, al suelo!');
L('r25',V9,'¡Al suelo! ¡Cúbranse!');
L('r26',V9,'La trinchera de las Tres Cruces mira al sur. Hoy les mostramos el norte. ¡Asalto!');
L('r27',V9,'Weber, las cargas a las casamatas, por la espalda. ¡Que el cemento aprenda a volar!');
L('r28',V9,'Las Tres Cruces cayeron sin disparar un tiro hacia el mar. Una obra de arte, caballeros.');
L('r29',V9,'Barranco Sokol, hacia el sur. Mi flota espera una señal en el mar, y esa señal es el faro.');
L('r30',V9,'El Puesto de Karsk. Tomalo, y el golfo es nuestro.');
L('r31',V9,'¡El faro, Brandt! Encendelo: que la flota vea el camino y que Karsk vea el final.');
L('r32',G9,'A todas las unidades: el faro de Karsk está encendido. Desembarco principal, ¡adelante a toda máquina!');
L('r33',V9,'El desierto, el mar o la montaña: da igual. Quien sorprende, vence. Brindo por ustedes, señores.');
L('r34',K9,'¡Pegados al muro del malecón, Herr Oberleutnant! ¡Es lo único que nos cubre!');
L('r35',W9,'Las cargas están puestas. ¡Retrocedan, que el cemento va a volar!');
L('r36',K9,'¡Contacto al frente! Fronterizos entre los almacenes.');
L('r37',K9,'Por acá, Herr Oberleutnant. El General quiere el flanco cubierto.');
/* XX · Bastión de Hierro · General Belnóvar */
L('b01',B0,'Hace dieciocho días perdimos Falkenbrück. No vengo a vengar a nadie: vengo a traer a casa a los míos.');
L('b02',B0,'Bajamos por la cresta en silencio. Nieve fresca: las huellas hablan. Pisen donde yo piso.');
L('b03',B0,'Dos puestos de escucha en los pinos. Sin ruido, Brandt: cada disparo se oye hasta el pueblo.');
L('b04',B0,'Cubrí el flanco, Brandt. Una patrulla viene por el camino de la capilla.');
L('b05',B0,'Volvé al flanco, Brandt. Yo cuido a mis hombres; vos cuidá ese camino.');
L('b06',B0,'Bien. Nadie quedó atrás. Es la única victoria que cuenta.');
L('b07',B0,'Hay un herido junto al sendero: Pohl. Atendelo si podés. No dejamos a nadie.');
L('b08',P0,'Gracias, Herr Oberleutnant. Todavía puedo disparar.');
L('b09',B0,'A la capilla. Allí repartimos munición y reagrupamos.');
L('b10',B0,'La Cota 214 domina el muro. Subí, Brandt: desde ahí los grifos verán lo que vemos nosotros.');
L('b11',B0,'Bengalas sobre la trinchera. Los grifos de Aldric ya están en el aire.');
L('b12',A0,'Aquí Aldric, escuadrilla de grifos. Vemos las bengalas. ¡Bajamos en picada sobre el muro!');
L('b13',B0,'El muro tiembla. Es la hora de entrar por detrás.');
L('b14',B0,'¡Al suelo! ¡Morteros! ¡Cabeza abajo: la patria no necesita héroes muertos!');
L('b15',B0,'Trinchera por el flanco, de este a oeste. Sin prisa y sin descuidos.');
L('b16',B0,'Haas, la carga al búnker central. Brandt, cubrilo.');
L('b17',B0,'Crucemos el foso. La columna del sur ya llega: nos encontramos en el paso.');
L('b18',B0,'Van a contraatacar desde el norte, con su carro. Aguantamos aquí: esta trinchera es la puerta de Falkenbrück.');
L('b19',B0,'Mantengan la línea. Los de mi derecha, cuiden a los heridos.');
L('b20',B0,'¡El carro Sokol rompe nuestra línea! El AT-18 está en la caja de la trinchera: usalo, Brandt.');
L('b21',B0,'Resistimos. Ahora, la meseta.');
L('b22',B0,'La batería de la meseta nos barre. Dos piezas: que no disparen otra vez.');
L('b23',B0,'Las ametralladoras antiaéreas detienen a los grifos. Silencialas y vuelan por nosotros.');
L('b24',A0,'Cielo despejado. Escuadrilla, ¡en picada sobre la muralla!');
L('b25',B0,'La puerta del riel está abierta. Entremos a Falkenbrück por donde no nos esperan.');
L('b26',B0,'Los obuses FRUST de la playa de vías castigan la ciudad. Saboteálos, Brandt.');
L('b27',B0,'La plaza. Un carro Sokol y fusileros. Con calma y con cabeza.');
L('b28',B0,'La ciudadela. Falkenbrück vuelve a casa hoy.');
L('b29',B0,'Izá la bandera, Brandt. Con tus manos, para que tus hijos lo cuenten.');
L('b30',G0,'A todas las unidades: el Bastión de Hierro es de Veyrn. Hoy no quedó ningún hombre sin que alguien lo llevara. Gracias.');
L('b31',H0,'La línea está cortada. Aquí no pasa ni una orden.');
L('b32',B0,'Que pasen los carros. Tenemos la trinchera, y ellos tienen prisa.');
const lineFor=(id)=>{const l=LM[id];if(!l){if(VY.S)VY.S.dbg.err++;return null}return l};
/* ---------------------------------------------------------------------
   ESTADO
   --------------------------------------------------------------------- */
function newS(lv){return{lv,X:lv===19?(typeof X17!=='undefined'?X17:160000):(typeof X18!=='undefined'?X18:200000),ph:0,si:0,sx:{},cur:null,cpPh:0,T:0,st:0,ev:{},ot:'',sub:'',all:[],off:null,offG:null,q:[],grp:{},works:[],sh:[],veh:[],tq:[],work:null,cap:{},kills:0,shots:0,ord:0,retry:0,t0:typeof time!=='undefined'?time:0,
 sec:{},flags:{},guns:[],aa:[],air:[],flagG:null,qt:0,tt:0,at:0,los:0,deaths:0,ar:0,duckOk:0,duckBad:0,say:{},
 dbg:{ms:0,n:0,msMax:0,spawn:0,defer:0,tele:0,stk:0,err:0,minSpawnD:1e9,visSpawn:0}}}
const W=x=>VY.S.X+x;
function fl(x,z){const S=VY.S;try{if(S.lv===20&&typeof floor18==='function')return floor18(x,z)||0;if(S.lv===19&&typeof floor17==='function')return floor17(x,z)||0}catch(e){}return 0}
function once(k,t){const S=VY.S;if(S.ev[k]||S.T<(t||0))return false;S.ev[k]=1;return true}
function later(t,f){VY.S.tq.push({t,f})}
function obj(t,x,z){const S=VY.S;S.ot=t;if(x===undefined)L9.obj=null;else L9.obj=[W(x),z]}
const dur_=t=>Math.max(2.6,t.length*.052);
function talkV(ids,clear){try{const a=[];for(const id of ids){const l=lineFor(id);if(l)a.push([l[0],l[1],dur_(l[1])])}if(a.length&&typeof talk==='function')talk(a,clear)}catch(e){}}
/* una línea con subtítulo inmediato (say), p. ej. dentro de cinemáticas */
function sayV(id){const l=lineFor(id);if(l)safe(()=>say(l[0]+': «'+l[1]+'»',dur_(l[1])))}
function feedV(t){try{feed(t)}catch(e){}}
/* aviso del oficial con enfriamiento (para no repetirse) */
function shout(key,id,gap){const S=VY.S,t=S.say[key]||-99;if(time-t<(gap||12))return;S.say[key]=time;talkV([id])}
/* visibilidad de un punto para la cámara del jugador (presupuesto de LOS) */
function vis(x,z){const c=cam.position,dx=x-c.x,dz=z-c.z,d=HY(dx,dz);if(d<35)return true;const far=scene.fog&&scene.fog.far?scene.fog.far*.85:400;if(d>far)return false;const fx=-Math.sin(yaw),fz=-Math.cos(yaw);if((dx*fx+dz*fz)/d<.3)return false;const S=VY.S;if(S.los>=10)return true;S.los++;return losClear(c.x,c.y,c.z,x,1.4,z)}
/* ---------------------------------------------------------------------
   ENEMIGOS DE VOLSKAYA (sólo aparecen fuera de cámara)
   --------------------------------------------------------------------- */
const WK=k=>k==='mg'?'bar':(k==='officer'||k==='r12off'||k==='winter')?'stv':'mosin';
function spE(kind,x,z,o){o=o||{};const S=VY.S;kind=kind||(S.lv===19?'rifle':'r12');
 const e=sp13(WK(kind),x+S.X-X13,z,{tag:o.tag,hold:o.hold,role:/off/.test(kind)?'off':undefined,un:o.un,f:o.f});e.t13=o.tag||'v';e.kv50=kind;
 try{volsk32(e,kind,o.look||{})}catch(er){}e.k8n=KN[kind]||KN.rifle;e.faction='volskaya';
 if(!o.un){e.unaware=false;e.active=true;e.alert=.3+R_()*.9}e.goal50=o.goal||null;e.hp*=DK(.8,1,1.2)*(o.hp||1);e.max=e.hp;
 const f=fl(x,z);if(f>.05){e.g.position.y=f;if(e.hold)e.hold[1]=f}
 const g=S.grp[e.t13]||(S.grp[e.t13]={n:0,k:0});g.n++;S.dbg.spawn++;
 const dp=HY(e.g.position.x-P.g.position.x,e.g.position.z-P.g.position.z);if(dp<S.dbg.minSpawnD)S.dbg.minSpawnD=Math.round(dp);return e}
const foes=tag=>enemies.filter(e=>e.hp>0&&(!tag||String(e.t13).startsWith(tag)));
function left(tag){const S=VY.S;let n=0;for(const e of enemies)if(e.hp>0&&String(e.t13).startsWith(tag))n++;for(const q of S.q)if(String(q.o.tag).startsWith(tag))n++;return n}
/* cola de aparición: qE(kind, [[x,z],…], {tag,hold,goal,hp}) → el primer punto fuera de cámara y a >22 m */
function qE(kind,cands,o){VY.S.q.push({k:kind,c:Array.isArray(cands[0])?cands:[cands],o:o||{},t:0})}
function capN(){return Math.max(6,Math.round(DK(8,10,12)-(LOWD()?2:0)))}
function pump(dt){const S=VY.S;S.qt-=dt;if(S.qt>0||!S.q.length)return;S.qt=.3;let alive=0;for(const e of enemies)if(e.hp>0)alive++;const cap=capN(),pp=P.g.position;let n=0;
 for(let i=0;i<S.q.length&&n<2;i++){const q=S.q[i];q.t+=.3;if(alive>=cap)break;let c=null;const Lc=q.c.slice().sort(()=>R_()-.5);
  for(const s of Lc){const d=HY(W(s[0])-pp.x,s[1]-pp.z);if(d<22)continue;if(!vis(W(s[0]),s[1])){c=s;break}}
  if(!c){S.dbg.defer++;continue}S.q.splice(i--,1);const j=q.o.hold?0:2.5;const e=spE(q.k,c[0]+(R_()-.5)*j,c[1]+(R_()-.5)*j,q.o);if(vis(e.g.position.x,e.g.position.z)&&HY(e.g.position.x-pp.x,e.g.position.z-pp.z)<58)S.dbg.visSpawn++;alive++;n++}}
function despawn(e){scene.remove(e.g);const i=enemies.indexOf(e);if(i>=0)enemies.splice(i,1)}
/* empuje táctico: los que tienen meta avanzan a saltos hacia ella */
function tac(dt){const S=VY.S;S.tt-=dt;if(S.tt>0)return;S.tt=1.1;for(const e of enemies){if(e.hp<=0||e.unaware||e.hold||!e.goal50)continue;const p=e.g.position,g=e.goal50,d=HY(W(g[0])-p.x,g[1]-p.z);if(d>5){if(R_()<.55){e.cv={x:W(g[0])+(R_()-.5)*7,z:g[1]+(R_()-.5)*7};e.st='cover'}}else e.goal50=null}}
/* ---------------------------------------------------------------------
   TROPAS DE VEYRN: SIN escuadra controlable. El oficial a cargo y unos pocos
   NPC avanzan por su cuenta (rutas propias, nav33 de v33_ally, fire30 de v30)
   --------------------------------------------------------------------- */
function ally(x,z,o){o=o||{};const S=VY.S;const n=npc11(W(x),z,{name:o.name||'Soldado de Veyrn',coat:0x3a4048,hat:o.hat||'helm',hatC:0x2c3032,rank:o.rank||0,officer:!!o.officer,f:o.f===undefined?Math.PI:o.f});
 n.lv=S.lv;arm13(n,o.w||'r');n.kind50=o.kind||'rifle';n.kind17=o.role||(o.w==='lmg'?'mg':'rifle');n.hp=100;n.on=false;n.lock=true;n.g.visible=true;n.v50=1;
 try{veyrn32(n,n.kind50,o.look||{})}catch(e){}const f=fl(x,z);if(f>.05)n.g.position.y=f;
 L9.tgts.push({p:n.g.position,h:d=>{if(L9.cine)return;n.hp-=d*DK(.45,.6,.75)*(n.of50?.4:1);if(n.hp<18){n.hp=18;n.pin50=time}},ok:()=>n.lv===level&&n.g.visible&&!n.gone50,r:.6,bias:2.5,y:1.9});S.all.push(n);return n}
function rmAlly(n){n.gone50=1;n.g.visible=false;n.lv=-1;scene.remove(n.g);const i=NPC11.indexOf(n);if(i>=0)NPC11.splice(i,1)}
const CREW={19:[['Obermatrose Kühn',{kind:'naval'}],['Matrose Lenz',{kind:'naval',w:'smg'}],['Gefreiter Ott',{kind:'assault',w:'smg'}],['Matrose Riedl',{kind:'naval'}],['Pionier Weber',{kind:'eng'}],['MG-Schütze Hahn',{kind:'mg',w:'lmg',role:'mg'}]],
            20:[['Jäger Wendt',{kind:'scout',look:{coat:1,scarf:1,hat:'soft'}}],['Jäger Lorenz',{kind:'scout',look:{coat:1,scarf:1,hat:'soft'}}],['Gefreiter Mertens',{kind:'assault',w:'smg'}],['Schütze Graf',{kind:'rifle'}],['Pionier Haas',{kind:'eng'}],['Schütze Albrecht',{kind:'mg',w:'lmg',role:'mg'}]]};
const crewOf=()=>VY.S.all.filter(n=>n!==VY.S.off&&!n.gone50);
function mkOfficer(x,z,f){const S=VY.S;const n=ally(x,z,{name:OFN[S.lv],kind:'officer',w:'smg',officer:true,rank:4,hat:'peak',f,look:{coat:1,hat:'peak'}});n.of50=1;n.hp=400;S.off=n;return n}
/* tropa propia: n hombres repartidos (no en fila) alrededor de un punto */
function ensureCrew(n,x,z,r){const S=VY.S;n=LOWD()?Math.max(2,n-1):n;let have=crewOf().length;const D=CREW[S.lv];while(have<n){const d=D[have%D.length];const a=R_()*6.283,rr=(r||8)*(.5+R_()*.6);const px=x+Math.sin(a)*rr,pz=z+Math.cos(a)*rr;const m=ally(px,pz,Object.assign({name:d[0]},d[1],{f:R_()*6.28}));m.d50=R_()*2.5;m.sp50=4.1+R_()*.9;have++}}
/* ruta propia de la tropa: cada uno elige su punto (dispersión lateral, retrasos y ritmos distintos) */
function crewGo(pts,spread){const S=VY.S;let i=0;for(const n of crewOf()){if(n.down50)continue;const w=pts.map((p,k)=>[W(p[0])+(R_()-.5)*(spread||12),p[1]+(R_()-.5)*(spread||12)*.7]);n.route50=w;n.rw50=0;n.d50=.5+R_()*3+i*.35;n.wait50=0;i++}}
function foeNear(p,rng){const S=VY.S;let b=null,bd=rng;for(const e of enemies){if(e.hp<=0||e.unaware)continue;const q=e.g.position,d=HY(q.x-p.x,q.z-p.z);if(d<bd){if(S.los>=10)break;S.los++;if(losClear(p.x,1.5,p.z,q.x,1.3,q.z)){bd=d;b=e}}}return b}
function shootA(n,dt){n.ft50=(n.ft50||R_())-dt;if(n.ft50<=0){n.ft50=.7+R_()*.5;n.tg50=foeNear(n.g.position,n.wpn==='p'?40:85)}const e=n.tg50&&n.tg50.hp>0&&enemies.includes(n.tg50)?n.tg50:null;if(!e)return false;const p=n.g.position,q=e.g.position;n.f=Math.atan2(q.x-p.x,q.z-p.z);if(n.mag===undefined)n.mag=MAG30[n.wpn]||5;if(n.rl>0){n.rl-=dt;if(n.rl<=0)n.mag=MAG30[n.wpn]||5;n.act='crouch';return true}n.act='crouchaim';fire30(n,e,HY(q.x-p.x,q.z-p.z),dt);return true}
/* camina hacia un punto con la navegación de v33_ally (desvío lateral, rastro, destrabe) */
function mvA(n,dt,tg,sp){const p=n.g.position,d=HY(p.x-tg[0],p.z-tg[1]);if(d<1.5){n.sk50=0;n.ld50=undefined;n.tgt=null;return true}
 n.tgt=[tg[0],tg[1]];let wp=null;try{wp=nav33(n,tg[0],tg[1],dt)}catch(e){}if(wp)n.tgt=[wp[0],wp[1]];n.sp=sp;n.act='run';
 n.ck50=(n.ck50||0)-dt;if(n.ck50>0)return false;n.ck50=1.5;
 if(n.ld50!==undefined&&n.ld50-d<.5)n.sk50=(n.sk50||0)+1;else n.sk50=0;n.ld50=d;
 if(n.sk50>=8&&!vis(p.x,p.z)&&!vis(tg[0],tg[1])){p.set(tg[0],fl(tg[0]-VY.S.X,tg[1]),tg[1]);n.vx=n.vz=0;n.sk50=0;n.ld50=undefined;VY.S.dbg.stk++;return true}return false}
function allyUpd(dt){const S=VY.S,pp=P.g.position;try{track33();A33.fr=time;A33.los=0}catch(e){}
 for(const n of S.all){if(n.gone50||!n.g.visible)continue;const p=n.g.position;
  if(n.hp<100&&(!n.pin50||time-n.pin50>4))n.hp=Math.min(100,n.hp+dt*4);
  if(n.down50){n.tgt=null;n.act='crouch';continue}
  if(n.d50>0){n.d50-=dt;n.tgt=null;if(!shootA(n,dt))n.act='crouch';continue}
  if(n===S.off){const g=S.offG;const dpl=HY(p.x-pp.x,p.z-pp.z);
   /* el oficial avanza a su meta; si el jugador queda muy atrás, espera cubierto (no lo sigue) */
   if(g&&!S.offStay&&!(dpl>48&&S.cur&&S.cur.k==='go')){const tg=[W(g[0]),g[1]];if(HY(p.x-tg[0],p.z-tg[1])>2.2){if(!shootA(n,dt*.5)||HY(p.x-tg[0],p.z-tg[1])>22)mvA(n,dt,tg,4.3);continue}}
   n.tgt=null;if(!shootA(n,dt))n.act=dpl<40?'idle':'crouch';
   continue}
  if(n.route50&&n.route50.length){if(n.rw50>0){n.rw50-=dt;n.tgt=null;if(!shootA(n,dt))n.act='crouch';continue}
   /* contacto cercano: se frena a disparar; si no, sigue su ruta */if(shootA(n,dt)&&n.tg50&&HY(n.tg50.g.position.x-p.x,n.tg50.g.position.z-p.z)<42){n.tgt=null;continue}
   if(mvA(n,dt,n.route50[0],n.sp50||4.5)){n.route50.shift();n.rw50=.6+R_()*1.8}continue}
  n.tgt=null;if(!shootA(n,dt))n.act=R_()<.002?'idle':n.act==='run'?'idle':n.act}
 if(S.lv===20)for(const n of S.all){if(!n.gone50&&n.g.visible){const f=fl(n.g.position.x-S.X,n.g.position.z);if(Math.abs(n.g.position.y-f)>.05&&!n.down29)n.g.position.y=f}}}
/* checkpoint: oficial adelante y tropa dispersa (sin formación) */
function placeCrew(x,z,yw){const S=VY.S,fx=-Math.sin(yw),fz=-Math.cos(yw);let i=0;
 for(const n of S.all){if(n.gone50||n.keep50)continue;const o=n===S.off;const a=R_()*6.283,rr=o?0:4+R_()*9;const px=W(x)+fx*(o?9:2+R_()*6)+Math.sin(a)*rr,pz=z+fz*(o?9:2+R_()*6)+Math.cos(a)*rr;n.g.position.set(px,fl(px-S.X,pz),pz);n.tgt=null;n.vx=n.vz=0;n.hp=Math.max(n.hp,80);n.act='idle';n.route50=null;n.d50=0;n.down50=0;if(n.nv33)n.nv33.stk=0;i++}}
/* ---------------------------------------------------------------------
   TRABAJOS [E]: cargas, sabotajes, curas (con baliza y marcador)
   --------------------------------------------------------------------- */
function work(id,x,z,lbl,dur,fn,o){o=o||{};const S=VY.S;let b=null;const col=o.sec?0x6ac8ff:0xffc850;
 try{if(typeof beacon17==='function')b=beacon17(W(x),fl(x,z),z,col,o.h||3)}catch(e){}
 const w={id,x:W(x),z,lx:x,r:o.r||2.6,lbl,dur:dur||3,fn,sec:!!o.sec,main:!o.sec,done:false,bc:b,ph:S.ph,keep:o.keep||0};S.works.push(w);return w}
function workDone(w){w.done=true;if(w.bc){scene.remove(w.bc.g)}w.bc=null}
function clearWorks(all){const S=VY.S;for(const w of S.works)if(all||!w.keep||w.keep<S.ph||w.done){if(w.bc)scene.remove(w.bc.g);w.bc=null;w.gone=1}S.works=S.works.filter(w=>!w.gone);S.work=null}
function workUpd(dt){const S=VY.S,pp=P.g.position,pr=$e('pr');for(const w of S.works)if(!w.done&&w.bc)try{beaconUpd17(w.bc,time)}catch(e){}
 const w=S.work;if(w){if(HY(pp.x-w.x,pp.z-w.z)>w.r+1.5||L9.cine||w.done){S.work=null;return}w.t+=dt;if(pr)pr.textContent=w.lbl+'… '+bar10(w.t/w.dur);if(w.t>=w.dur){S.work=null;workDone(w);safe(w.fn)}return}
 let nw=null,nd=1e9;for(const x of S.works){if(x.done)continue;const d=HY(pp.x-x.x,pp.z-x.z);if(d<x.r&&d<nd){nd=d;nw=x}}if(nw&&pr)pr.textContent='[E / USAR] '+nw.lbl+(nw.sec?' (opcional)':'')}
/* zona de captura: progresa con el jugador dentro y sin enemigos cerca */
function capZ(key,x,z,r,dur,dt){const S=VY.S,pp=P.g.position,X=W(x);if(HY(pp.x-X,pp.z-z)>r)return(S.cap[key]||0)/dur;let nb=0;for(const e of enemies)if(e.hp>0&&!e.unaware&&HY(e.g.position.x-X,e.g.position.z-z)<r+10)nb++;
 S.cap[key]=Math.min(dur,(S.cap[key]||0)+(nb?(nb<=1?dt*.35:0):dt));if(nb>1)S.sub=' · ¡enemigos en la zona!';return S.cap[key]/dur}
/* ---------------------------------------------------------------------
   ARTILLERÍA CON AVISO. «¡Al suelo!»: con el aviso en pantalla hay que agacharse
   (X / Ctrl); agachado, la onda pasa por encima y casi no hace daño.
   --------------------------------------------------------------------- */
let RG50=null;
function shell(x,z,o){o=o||{};const S=VY.S;if(!RG50){RG50=new THREE.RingGeometry(.8,1,24);RG50.rotateX(-1.5708)}const r=o.r||4.5,dl=o.dl||2.3,X=o.w?x:W(x);const m=new THREE.Mesh(RG50,new THREE.MeshBasicMaterial({color:o.col||0xff3020,transparent:true,opacity:.5,depthWrite:false}));m.position.set(X,fl(X-S.X,z)+.1,z);m.scale.setScalar(r);scene.add(m);S.sh.push({x:X,z,r,t:dl,d:dl,m,k:o.k||1,foe:!!o.foe,wh:0,duck:!!o.duck,cb:o.cb||null})}
function shellUpd(dt){const S=VY.S;for(let i=S.sh.length-1;i>=0;i--){const s=S.sh[i];s.t-=dt;s.m.material.opacity=.25+.35*Math.abs(Math.sin((s.d-s.t)*(6+10*(1-s.t/s.d))));s.m.scale.setScalar(s.r*(1-.35*(s.t/s.d)));
 if(!s.wh&&s.t<1.1){s.wh=1;const dd=HY(s.x-P.g.position.x,s.z-P.g.position.z);if(dd<140)try{tn18('sine',1500,420,1.05,.05*Math.max(.2,1-dd/140))}catch(e){}}
 if(s.t<=0){scene.remove(s.m);s.m.material.dispose();S.sh.splice(i,1);safe(()=>boom9(s.x,s.z,s.k,false,s.foe?0xffa050:undefined));
  if(!s.foe){const dp=HY(P.g.position.x-s.x,P.g.position.z-s.z);if(dp<5*s.k){const dm=26*s.k*(1-dp/(5*s.k)*.5);if(s.duck&&P.cr){S.duckOk++;safe(()=>hitP(dm*.12));if(once('duckok'+S.duckOk%3,0))feedV('✔ Agachado: la onda pasó por encima')}else{if(s.duck)S.duckBad++;safe(()=>hitP(dm*(s.duck?1.05:1)))}}else if(s.duck&&P.cr)S.duckOk++}
  if(s.cb)safe(s.cb)}}}
/* ---------------------------------------------------------------------
   VEHÍCULOS (VEH32) y GRIFOS ALIADOS (AIR38, sólo XX)
   --------------------------------------------------------------------- */
function veh(fn,model,ally_,x,z,rot,o){o=o||{};const S=VY.S;try{const F=window[fn]||(typeof VEH32!=='undefined'&&VEH32[fn]);if(typeof F!=='function')return null;const v=o.arg!==undefined?F(o.arg,model):F(model,o.variant);v.ally=!!ally_;vehSpawn32(v,x,z,rot||0);v.v50=1;v.lv50=S.lv;S.veh.push(v);if(o.hp){v.hp*=o.hp;v.maxhp=v.hp}return v}catch(e){safe(()=>{throw e});return null}}
const vAlive=v=>v&&v.alive&&v.on;
function grif(variant,x,z,o){o=o||{};if(typeof airSpawn38!=='function')return null;try{const a=airSpawn38('g',variant||'line',Object.assign({x,z,force:true,y:o.y||55,noRetreat:true,hdg:o.hdg,rider:true},o));if(a&&a.g){a.v50=1;a.landAt=null;VY.S.air.push(a)}return a}catch(e){safe(()=>{throw e});return null}}
/* ---------------------------------------------------------------------
   MOTOR DE ÓRDENES: cada fase es una lista de pasos que el OFICIAL da en el
   momento (subtítulo + objetivo + marcador en la brújula). Tipos:
   go ¡Adelante! · clear ¡Limpiá! · down ¡Al suelo! · flank Cubrí el flanco ·
   hold ¡Mantené la posición! · work [E] · cap tomar zona · veh destruir blindado · beat pausa
   --------------------------------------------------------------------- */
const ORDK={go:'¡ADELANTE!',clear:'¡LIMPIÁ!',down:'¡AL SUELO!',flank:'CUBRÍ EL FLANCO',hold:'¡MANTENÉ LA POSICIÓN!',work:'¡MANOS A LA OBRA!',cap:'¡TOMÁ LA POSICIÓN!',veh:'¡DESTRUÍ EL BLINDADO!',beat:'ATENCIÓN'};
let PH19=[],PH20=[];
const PHs=()=>VY.S.lv===19?PH19:PH20;
/* defensores que ya están en su puesto al iniciar la fase (no «aparecen») */
function def(tag,list){const pp=P.g.position;for(const d of list){const o={tag,hold:!!d[3],goal:d[4]||null};/* sólo existen desde el inicio si arrancan lejos; si no, entran por la cola (fuera de cámara) */if(HY(W(d[1])-pp.x,d[2]-pp.z)>=40)spE(d[0],d[1],d[2],o);else qE(d[0],[[d[1],d[2]]],o)}}
function stepEnter(){const S=VY.S,st=PHs()[S.ph].steps[S.si];if(!st){S.st=1;return phaseDone()}
 S.cur=st;S.sx={t:0,v:0,ex:0,lost:0,fl:0,wd:0,ar:0,out:0,evd:{}};S.offStay=!!st.stay;
 S.offG=st.off||(st.at?[st.at[0],st.at[1]]:S.offG);
 if(st.at&&!st.nomark)L9.obj=[W(st.at[0]),st.at[1]];else if(!st.keepmark)L9.obj=null;
 if(st.qs)for(const q of st.qs)qE(q[0],q[1],Object.assign({tag:st.tag},q[2]));
 if(st.wk)S.sx.wk=st.wk.map(w=>work(w[0],w[1],w[2],w[3],w[4]||3,()=>{S.sx.wd++;if(w[5])safe(w[5])},{r:w[6]||3}));
 if(st.crew)crewGo(st.crew,st.spread);else if(st.at)crewGo([[st.at[0],st.at[1]]],Math.max(8,(st.at[2]||0)*1.3));
 if(st.on)safe(()=>st.on(S,S.sx));
 if(st.say)talkV(st.say)}
function stepDone(){const S=VY.S,st=S.cur;S.ord++;for(const w of S.works)if(!w.done&&!w.sec&&w.ph===S.ph&&S.sx.wk&&S.sx.wk.includes(w))workDone(w);
 if(st.dn)safe(()=>st.dn(S,S.sx));if(st.fin){S.st=9;S.cur=null;return endMission()}S.si++;stepEnter()}
function phaseDone(){const S=VY.S;S.st=1;S.cur=null;L9.obj=null;const ph=S.ph;later(2.4,()=>{if(VY.S&&VY.S.ph===ph&&VY.S.st===1)go(ph+1,false)})}
function failStep(msg){const S=VY.S;if(S.failing)return;S.failing=1;S.failMsg=msg;later(2.2,()=>{S.failing=0;fail()})}
/* ¿el oficial está siendo superado? (hold) */
function lostRule(dt,x,r,n,lim){const S=VY.S;const o=S.off?S.off.g.position:null;if(!o)return;let c=0;for(const e of enemies)if(e.hp>0&&!e.unaware&&HY(e.g.position.x-o.x,e.g.position.z-o.z)<r)c++;
 if(c>=n){x.lost+=dt;if(x.lost>lim*.5&&!x.warned){x.warned=1;feedV('⚠ ¡Están sobre el General! ¡Rechazalos!')}}else x.lost=Math.max(0,x.lost-dt*1.5);if(x.lost>lim)failStep('Los enemigos desbordaron la posición. Reintentás la fase desde su punto de control.')}
function stepUpd(dt){const S=VY.S,st=S.cur;if(!st||S.st!==0)return;const x=S.sx,pp=P.g.position;x.t+=dt;const at=st.at,dAt=at?HY(pp.x-W(at[0]),pp.z-at[1]):0;let done=false,ex='';
 if(st.ev)for(let i=0;i<st.ev.length;i++){const e=st.ev[i];if(!x.evd[i]&&x.t>=e[0]){x.evd[i]=1;safe(()=>e[1](S,x))}}
 if(st.nd&&x.t>st.nd[0]&&!x.nud){x.nud=1;talkV([st.nd[1]])}
 if(st.ar){/* artillería enemiga con aviso: hay que agacharse */x.ar-=dt;const k=S.arK||1;if(x.ar<=0&&(!st.arIf||st.arIf(S))){x.ar=st.ar*k+R_()*2.5;shell(pp.x+(R_()-.5)*7,pp.z+(R_()-.5)*7,{w:true,r:5.2,k:1.1,duck:true,dl:2.6});shout('duck',st.dl||S.duckL,14);feedV('⚠ Artillería: agachate (X / Ctrl)')}}
 switch(st.k){
 case 'go':done=dAt<at[2]&&(!st.tag||left(st.tag)<=(st.n||0));if(at&&dAt>=at[2])ex=' · '+Math.round(dAt)+' m';else if(st.tag)ex=' · quedan '+left(st.tag);break;
 case 'clear':{const l=left(st.tag);ex=' · quedan '+l;done=l<=(st.n||0)&&x.t>2;if(!done&&x.t>150&&foes(st.tag).length===0){S.q=S.q.filter(q=>String(q.o.tag)!==String(st.tag));done=true}if(st.alt&&st.alt(S))done=true;if(st.mk)safe(()=>st.mk(S));break}
 case 'down':{x.ar-=dt;if(x.v<st.vol&&x.ar<=0){x.v++;x.ar=st.gap||7.5;shout('duck',st.dl,0);feedV('⚠ ¡Andanada! Agachate (X / Ctrl) hasta que impacte');for(let i=0;i<3;i++)shell(pp.x+(i?(R_()-.5)*16:(R_()-.5)*3),pp.z+(i?(R_()-.5)*16:(R_()-.5)*3),{w:true,r:5.5,k:1.2,duck:true,dl:2.7+i*.35,cb:()=>{x.ex++}})}
  ex=' · andanadas '+Math.floor(x.ex/3)+'/'+st.vol;done=x.v>=st.vol&&x.ex>=st.vol*3;break}
 case 'flank':{const z=dAt<at[2];if(z)x.fl+=dt;else if(left(st.tag)>0&&x.fl>0){x.out+=dt;if(x.out>12&&!x.w2){x.w2=1;talkV([st.lv])}if(x.out>40)failStep('Se perdió el flanco. Reintentás la fase desde su punto de control.')}
  if(z)x.out=Math.max(0,x.out-dt);ex=z?' · cubriendo '+Math.round(Math.min(x.fl,st.t))+'/'+st.t+' s':' · volvé al punto marcado';done=x.fl>=st.t&&left(st.tag)<=(st.n||0);if(st.mk)safe(()=>st.mk(S));break}
 case 'hold':{const rem=Math.max(0,Math.ceil(st.t-x.t));ex=' · resistí '+rem+' s · quedan '+left(st.tag);lostRule(dt,x,st.lr||14,st.ln||4,st.ll||16);done=x.t>=st.t&&left(st.tag)<=(st.n||0)&&(!st.vk||st.vk.every(k=>!vAlive(S[k])));if(st.vk){const v=st.vk.map(k=>S[k]).find(vAlive);if(v)L9.obj=[v.g.position.x,v.g.position.z]}break}
 case 'work':{const n=(x.wk||st.wk).length;ex=' ('+x.wd+'/'+n+')';done=x.wd>=n||(st.alt&&st.alt(S));x.mt=(x.mt||0)-dt;if(!done&&x.mt<=0){x.mt=.4;const nx=S.works.filter(w=>!w.done&&w.ph===S.ph&&!w.sec&&x.wk&&x.wk.includes(w)).sort((a,b)=>HY(a.x-pp.x,a.z-pp.z)-HY(b.x-pp.x,b.z-pp.z))[0];x.nx=nx||null}if(!done&&x.nx&&!x.nx.done)L9.obj=[x.nx.x,x.nx.z];if(st.mk)safe(()=>st.mk(S));break}
 case 'cap':{const k=capZ(st.key||('c'+S.ph+S.si),at[0],at[1],at[2],st.d||10,dt);ex=' '+bar10(k)+(S.sub||'');S.sub='';done=k>=1&&left(st.tag)<=(st.n||0);break}
 case 'veh':{const v=S[st.v];if(vAlive(v)){L9.obj=[v.g.position.x,v.g.position.z]}done=!vAlive(v)&&x.t>1;break}
 case 'beat':done=x.t>=st.t;break}
 if(st.up)safe(()=>st.up(dt,S,x));S.ot=ORDK[st.k]+' · '+st.o+ex;if(!L9.obj&&S.off)L9.obj=[S.off.g.position.x,S.off.g.position.z];if(done)stepDone()}
/* ---------------------------------------------------------------------
   MISIÓN XIX «OPERACIÓN ROMPEOLAS» · General Hanno Varrek
   Desembarco por el norte (puerto de Drovna), toma de la ciudad, riel de Terek
   hacia el sur, asalto a la trinchera de las Tres Cruces por la espalda y faro.
   --------------------------------------------------------------------- */
const K7=(k,d)=>{try{const v=typeof KP17==='function'?KP17(k):null;if(Array.isArray(v)&&typeof v[0]==='number')return v}catch(e){}return d};
function shipDeco(){const S=VY.S;if(S.ships)return;S.ships=[veh('ship32','veyrn',true,246,-520,Math.PI*.55,{arg:'destroyer'}),veh('ship32','veyrn',true,214,-590,Math.PI*.5,{arg:'transport'}),veh('ship32','veyrn',true,236,-690,Math.PI*.5,{arg:'monitor'})].filter(Boolean);for(const v of S.ships){v.fire=false;v.hold=true;v.ship=1}}
const MK=(k,x,z,tag,o)=>[k,[[x,z]],Object.assign({tag},o||{})];
PH19=[
/* I · DESEMBARCO DE DROVNA — «¡Al suelo!» bajo el fuego de costa, nido del almacén norte */
{init(cp){shipDeco();
  def('m1',[['mg',140,-636,1],['rifle',132,-642,1],['rifle',150,-646,1],['rifle',126,-628,1],['officer',138,-660,1]]);
  S_().arK=1},
 steps:[
 {k:'down',o:'Agachate (X / Ctrl) cuando caiga cada andanada de la costa',vol:2,gap:7,dl:'r02',say:['r02'],stay:1,off:[127,-560]},
 {k:'go',o:'Cruzá la playa hasta el muro del malecón',at:[122,-596,9],say:['r03','r34'],off:[121,-603],ev:[[3,()=>shout('co','r36',99)]]},
 {k:'clear',tag:'m1',o:'Silenciá el nido de ametralladora del almacén norte',at:[138,-634,0],say:['r04'],nd:[75,'r05'],off:[124,-610],
  qs:[['rifle',[[150,-690],[120,-700]],{hold:0,goal:[135,-640]}]],dn:()=>talkV(['r06'])}]},
/* II · ALMACENES Y MUELLE — «Cubrí el flanco» en el espigón */
{init(cp){const S=S_();def('w1',[['rifle',140,-650,1],['rifle',128,-664,1],['rifle',152,-662,1],['mg',146,-690,1],['officer',134,-686,1]]);
  if(!S.sec.cable)S.sec.cable='pend';if(S.sec.cable==='pend')work('cable',150,-716,'Cortar el cable del telégrafo del puerto',3,()=>{S.sec.cable='done';score+=350;feedV('★ Opcional: telégrafo del puerto cortado · la artillería de las Tres Cruces tardará en enterarse');talkV(['r13'])},{sec:true,keep:4,r:3})},
 steps:[
 {k:'clear',tag:'w1',o:'Limpiá los almacenes del puerto',at:[140,-660,0],say:['r07','r12'],off:[130,-640],nd:[80,'r36']},
 {k:'flank',tag:'fk',o:'Cubrí el flanco del espigón',at:[170,-664,11],t:24,say:['r08'],lv:'r09',off:[162,-672],n:0,
  qs:[['rifle',[[150,-740],[120,-736],[176,-748]],{goal:[168,-664]}],['rifle',[[132,-742],[160,-752]],{goal:[166,-668]}],['mg',[[116,-730]],{hold:1}],['officer',[[142,-748]],{goal:[168,-666]}]],dn:()=>talkV(['r10'])},
 {k:'go',o:'Entrá a Drovna por la calle del almacén',at:[84,-650,9],say:['r11'],off:[80,-648]}]},
/* III · TOMA DE DROVNA — calles y defensa del contraataque con blindado */
{init(cp){def('d1',[['rifle',26,-640,1],['rifle',34,-668,1],['mg',14,-612,1]])},
 steps:[
 {k:'go',tag:'d1',o:'Llegá a la bomba de agua',at:[26,-614,10],say:['r14'],off:[30,-618]},
 {k:'clear',tag:'d2',o:'Despejá las calles de Drovna',at:[-20,-650,0],say:['r15'],n:1,off:[-8,-648],
  qs:[['rifle',[[-22,-690],[-10,-700]],{hold:1}],['rifle',[[-44,-640],[-52,-620]],{goal:[-18,-650]}],['mg',[[-26,-692]],{hold:1}],['officer',[[-34,-612]],{goal:[-18,-648]}],['rifle',[[-6,-596],[-14,-590]],{goal:[-16,-650]}]]},
 {k:'hold',tag:'ct',o:'Defendé Drovna del contraataque con blindado',at:[-14,-648,22],t:70,say:['r16'],off:[-14,-648],stay:1,vk:['car'],n:1,
  on(S){try{if(window.WEAPONS_VGAI&&!(P.weapons&&P.weapons.atrifle)&&!S.atBox){S.atBox=1;WEAPONS_VGAI.buildATContainer(19,W(-8),-636,0)}}catch(e){}},
  ev:[[2,(S)=>{qE('rifle',[[-20,-720],[10,-720]],{tag:'ct',goal:[-14,-650]});qE('rifle',[[-40,-716]],{tag:'ct',goal:[-18,-650]});qE('officer',[[0,-724]],{tag:'ct',goal:[-14,-648]})}],
      [22,(S)=>{S.car=veh('armcar32','volsk',false,-6,-740,0,{hp:.85});if(S.car)try{vehOrder32(S.car,{mode:'advance',path:[[-8,-700],[-10,-668]],speed:3})}catch(e){}talkV(['r18'])}],
      [34,()=>talkV(['r17'])],[40,()=>{qE('rifle',[[-30,-724],[20,-722]],{tag:'ct',goal:[-14,-652]});qE('mg',[[-12,-730]],{tag:'ct',hold:1})}]],
  dn:()=>talkV(['r19'])}]},
/* IV · RIEL DE TEREK — por la vía hacia el sur, flanco del carbón y estación */
{init(cp){const S=S_();def('t0',[['rifle',-52,-480,1],['mg',-62,-470,1],['rifle',-20,-504,1]]);
  if(!S.sec.mapa)S.sec.mapa='pend';if(S.sec.mapa==='pend')work('mapa',-8,-534,'Tomar el mapa de baterías de la caseta',3,()=>{S.sec.mapa='done';score+=400;feedV('★ Opcional: mapa de baterías · el fuego de las Tres Cruces será más flojo y con menos defensores');talkV(['r13'])},{sec:true,keep:4,r:2.8})},
 steps:[
 {k:'go',tag:'rt',o:'Seguí la vía hacia el sur',at:[-18,-526,10],say:['r20','r23'],off:[-18,-520],qs:[['rifle',[[-6,-452],[-40,-452]],{goal:[-18,-526]}],['rifle',[[10,-446]],{goal:[-14,-520]}]]},
 {k:'flank',tag:'fe',o:'Cubrí el flanco este, junto al carbón',at:[14,-498,10],t:22,say:['r21'],lv:'r09',off:[10,-496],n:0,qs:[['rifle',[[74,-470],[80,-520],[66,-440]],{goal:[14,-498]}],['rifle',[[84,-490]],{goal:[12,-500]}],['mg',[[70,-540]],{hold:1}]]},
 {k:'cap',key:'terek',tag:'te',o:'Tomá la estación de Terek',at:[-34,-482,13],d:10,n:1,say:['r22'],off:[-30,-490],
  qs:[['rifle',[[-52,-440],[-20,-436]],{goal:[-34,-482]}],['mg',[[-60,-436]],{hold:1}],['officer',[[-40,-430]],{goal:[-34,-484]}]],
  dn:(S)=>{if(S.sec.mapa==='pend'){S.sec.mapa='lost';feedV('✖ El mapa de baterías quedó en la caseta: las Tres Cruces conservarán toda su artillería')}}}]},
/* V · LAS TRES CRUCES POR LA ESPALDA — campo de tiro, asalto de trinchera, casamatas */
{init(cp){const S=S_();const alarm=S.sec.cable!=='done',mapa=S.sec.mapa==='done';S.arK=(alarm?.85:1.5)*(mapa?1.4:1);S.cm=[{i:0,x:-68.4,z:-235.5},{i:1,x:11.6,z:-235.5},{i:2,x:81.6,z:-235.5}];
  const D=[[-58,-250],[-30,-250],[14,-250],[44,-250],[-84,-250],[70,-250],[96,-250]];
  def('l',D.slice(0,mapa?4:7).map((d,i)=>[i===2?'officer':'rifle',d[0],d[1],1]));
  S.cm.forEach(c=>spE('mg',c.x,c.z-1.2,{tag:'cm'+c.i,hold:true}));
  if(mapa)feedV('◇ Mapa de baterías: defensores reducidos y fuego de artillería más lento')},
 steps:[
 {k:'go',o:'Cruzá el campo de tiro hasta la trinchera',at:[-6,-276,14],ar:6.5,dl:'r25',say:['r24'],off:[-6,-282]},
 {k:'clear',tag:'l',o:'Asalto de trinchera: limpiá las Tres Cruces desde la espalda',at:[-6,-250,0],n:1,say:['r26'],off:[-6,-268],ar:11,dl:'r25',
  qs:[['rifle',[[-100,-262],[110,-262]],{goal:[-6,-252]}]]},
 {k:'work',o:'Cargas en las casamatas, por la espalda',say:['r27'],off:[0,-262],
  wk:[['cm1',11.6,-241.5,'Colocar carga en la casamata',3,()=>{feedV('Carga colocada · ¡a cubierto!');later(4,()=>{safe(()=>boom9(W(11.6),-235.5,1.6,false));for(const e of foes('cm1'))safe(()=>hurt(e,999,'m'));feedV('★ Casamata destruida')})},3.2],
      ['cm0',-68.4,-241.5,'Colocar carga en la casamata',3,()=>{feedV('Carga colocada · ¡a cubierto!');later(4,()=>{safe(()=>boom9(W(-68.4),-235.5,1.6,false));for(const e of foes('cm0'))safe(()=>hurt(e,999,'m'));feedV('★ Casamata destruida')})},3.2]],
  mk(S){},dn:()=>talkV(['r35','r28'])}]},
/* VI · BARRANCO SOKOL Y FARO — descenso por el barranco, Puesto de Karsk y faro */
{init(cp){def('ra',[['rifle',-4,-118,1],['rifle',-38,-180,1],['mg',-16,-140,1]])},
 steps:[
 {k:'go',tag:'ra',o:'Bajá por el barranco',at:[-6,-122,10],say:['r29'],off:[-8,-118],n:1,qs:[['rifle',[[0,-160],[-30,-190]],{goal:[-6,-122]}],['officer',[[-22,-204]],{goal:[-10,-124]}]]},
 {k:'go',tag:'rb',o:'Salí del barranco hacia el Puesto de Karsk',at:[18,-48,10],off:[18,-44],n:0,qs:[['rifle',[[26,-100],[8,-96]],{goal:[18,-48]}],['rifle',[[44,-30]],{goal:[20,-50]}],['mg',[[28,-90]],{hold:1}]]},
 {k:'cap',key:'karsk',tag:'pk',o:'Tomá el Puesto de Karsk',at:[35,22,14],d:9,n:1,say:['r30'],off:[30,10],
  qs:[['rifle',[[16,70],[60,64]],{goal:[35,22]}],['rifle',[[70,40]],{goal:[36,24]}],['mg',[[10,60]],{hold:1}],['officer',[[48,66]],{goal:[34,22]}]]},
 {k:'work',o:'Encendé el faro de Karsk: señal para la flota',say:['r31'],off:[88,34],
  wk:[['faro',88,34,'Encender el faro de Karsk',6,()=>{feedV('★ ¡Faro encendido! La flota recibe la señal');S_().flags.faro=1},4]],},
 {k:'hold',tag:'fn',o:'Resistí hasta que desembarque la flota',at:[88,34,26],t:24,fin:1,stay:1,say:['r32'],n:0,
  ev:[[1,()=>{qE('rifle',[[40,100],[110,100]],{tag:'fn',goal:[90,36]});qE('rifle',[[150,90]],{tag:'fn',goal:[92,34]});qE('officer',[[70,104]],{tag:'fn',goal:[90,36]})}],
      [10,()=>{qE('rifle',[[30,104],[120,98]],{tag:'fn',goal:[88,34]});qE('mg',[[96,110]],{tag:'fn',hold:1})}]]}]}
];
const S_=()=>VY.S;
/* ---------------------------------------------------------------------
   MISIÓN XX «BASTIÓN DE HIERRO» · General León Belnóvar
   Tropas de montaña por la cresta este, Cota 214 con grifos, asalto de la trinchera
   por el flanco, defensa del contraataque, meseta y Falkenbrück hasta la ciudadela.
   --------------------------------------------------------------------- */
const K8=(k,d)=>{try{const v=typeof K18!=='undefined'&&K18?K18[k]:null;if(Array.isArray(v)&&typeof v[0]==='number')return v}catch(e){}return d};
function atBox(x,z){const S=VY.S;try{if(window.WEAPONS_VGAI&&!(P.weapons&&P.weapons.atrifle)&&!S.atBox){S.atBox=1;WEAPONS_VGAI.buildATContainer(20,W(x),z,0)}}catch(e){}}
function crewGuns(S,defs,tag,kind){S.guns=defs.map(d=>veh(d[0],'volsk',false,d[1],d[2],d[3])).filter(Boolean);S.guns.forEach(g=>{g.fire=false;try{gunCrew32(g,{n:2,spawn:(wx,wz)=>spE(kind,wx-S.X,wz,{tag,hold:true})})}catch(e){}g.fire=false})}
const gunWk=(S,pre)=>S.guns.map((g,i)=>[pre+i,(g.g.position.x-S.X)+2.4,g.g.position.z+1.8,'Colocar carga en la pieza',2.5,()=>{later(3,()=>{safe(()=>vhVehDmg32(g,1e5,'x',g.g.position.x,g.g.position.z));safe(()=>boom9(g.g.position.x,g.g.position.z,1.3,false))})},3.4]);
PH20=[
/* I · CRESTA ESTE — bajada en silencio, puestos de escucha, flanco, herido */
{init(cp){const S=S_();if(typeof sky18==='function')safe(()=>sky18('dawn'));
  def('f',[['r12',200,-326,1],['winter',214,-296,1],['r12',178,-346,1]]);
  if(!S.sec.pohl){S.sec.pohl='pend';const n=ally(222,-318,{name:'Jäger Pohl',kind:'scout',look:{coat:1,scarf:1,hat:'soft'}});n.down50=1;n.keep50=1;S.pohl=n;
   work('pohl',221,-316,'Atender al herido (Jäger Pohl)',3,()=>{S.sec.pohl='done';score+=400;n.down50=0;n.keep50=0;n.hp=100;feedV('★ Opcional: Pohl atendido · se suma a la tropa de montaña');talkV(['b08'])},{sec:true,keep:3,r:3})}},
 steps:[
 {k:'go',o:'Bajá por la cresta hacia la capilla, pisando donde pisa el General',at:[212,-322,9],say:['b02','b07'],off:[208,-320]},
 {k:'clear',tag:'f',o:'Silenciá los puestos de escucha',at:[200,-326,0],say:['b03'],off:[196,-324],nd:[70,'b03']},
 {k:'flank',tag:'fp',o:'Cubrí el flanco de la capilla',at:[176,-292,10],t:22,say:['b04'],lv:'b05',off:[170,-298],n:0,
  qs:[['r12',[[186,-390],[150,-396],[226,-384]],{goal:[172,-296]}],['winter',[[160,-400]],{goal:[170,-298]}],['r12off',[[200,-392]],{goal:[172,-298]}],['r12',[[140,-382]],{goal:[168,-300]}]],dn:()=>talkV(['b06'])},
 {k:'go',o:'Entrá a la capilla de Varn',at:[152,-300,8],say:['b09'],off:[150,-296]}]},
/* II · COTA 214 — subida, bengalas para los grifos */
{init(cp){const S=S_();if(typeof sky18==='function')safe(()=>sky18('morning',4));if(S.sec.pohl==='pend'){S.sec.pohl='lost';if(S.pohl){rmAlly(S.pohl)}const w=S.works.find(x=>x.id==='pohl');if(w)workDone(w);feedV('✖ Pohl quedó atrás: el General lo recogerá más tarde, pero no combatirá con nosotros')}
  def('o',[['r12',78,-246,1],['winter',62,-258,1],['r12',86,-232,1]])},
 steps:[
 {k:'clear',tag:'o',o:'Tomá la Cota 214',at:[72,-250,0],say:['b10'],off:[100,-262],qs:[['r12',[[40,-330],[120,-330]],{goal:[72,-250]}]]},
 {k:'work',o:'Lanzá las bengalas sobre la trinchera para los grifos',say:['b11'],off:[70,-258],
  wk:[['bengala',70,-254,'Lanzar bengalas de señalización',4,()=>{const S=S_();talkV(['b12']);grif('line',160,-120,{y:60,hdg:Math.PI});grif('line',140,-100,{y:70,hdg:Math.PI});[[-5,-205],[110,-203],[-115,-203]].forEach((b,i)=>later(2+i*1.4,()=>shell(b[0],b[1],{r:6,k:1.7,foe:true,dl:2})))},3]]},
 {k:'beat',o:'Los grifos de Veyrn bajan en picada sobre el muro',t:9,say:[],off:[72,-254],stay:1,dn:()=>talkV(['b13'])}]},
/* III · TRINCHERA DEL MURO — morteros, asalto de trinchera por el flanco, carga, foso */
{init(cp){const S=S_();if(typeof sky18==='function')safe(()=>sky18('morning',4));const bk=[-5,-205];S.bk=bk;
  def('w',[['r12',40,-232,1],['winter',12,-232,1],['r12',-16,-232,1],['r12off',-44,-232,1],['r12',-72,-232,1]]);def('bx',[['mg',bk[0],bk[1]+1.5,1]])},
 steps:[
 {k:'down',o:'Agachate (X / Ctrl) cuando caigan los morteros',vol:1,gap:6,dl:'b14',say:['b14'],stay:1,off:[88,-252]},
 {k:'clear',tag:'w',o:'Asalto de trinchera: limpiá de este a oeste',at:[-30,-232,0],n:1,say:['b15'],off:[-6,-240],ar:12,dl:'b14',
  qs:[['r12',[[-90,-300],[40,-300]],{goal:[-20,-234]}]]},
 {k:'work',o:'Cargá el búnker central',say:['b16'],off:[-2,-214],wk:[['bk',-5,-200,'Colocar carga en el búnker',3,()=>{const S=S_();later(4,()=>{safe(()=>boom9(W(S.bk[0]),S.bk[1],1.8,false));for(const e of foes('bx'))safe(()=>hurt(e,999,'m'));feedV('★ Búnker central destruido');talkV(['b31'])})},3.2]]},
 {k:'go',o:'Cruzá el foso: la columna del sur se encuentra con nosotros',at:[-35,-176,9],say:['b17'],off:[-34,-180],
  on(S){S.rel=veh('tank32','veyrn',true,-35,-110,Math.PI,{variant:'medium'});if(S.rel)try{S.rel.fire=false;vehOrder32(S.rel,{mode:'advance',path:[[-35,-140],[-35,-168]],speed:2})}catch(e){}}}]},
/* IV · DEFENSA DE LA COTA — contraataque desde el norte, carro Sokol */
{init(cp){atBox(-3,-220)},
 steps:[
 {k:'hold',tag:'ct',o:'Aguantá la trinchera contra el contraataque',at:[-10,-228,24],t:85,stay:1,off:[-8,-228],say:['b18'],vk:['tk'],n:1,ar:15,dl:'b14',arIf:(S)=>S.sx&&S.sx.t>25,
  ev:[[2,()=>{qE('r12',[[-20,-330],[10,-330]],{tag:'ct',goal:[-10,-232]});qE('r12',[[-40,-336]],{tag:'ct',goal:[-14,-232]});qE('winter',[[20,-340]],{tag:'ct',goal:[-8,-232]})}],
      [20,()=>talkV(['b19'])],
      [28,()=>{const S=S_();S.tk=veh('tank32','volsk',false,-10,-380,0,{variant:'light'});if(S.tk)try{vehOrder32(S.tk,{mode:'advance',path:[[-10,-330],[-10,-270]],speed:1.8})}catch(e){}talkV(['b20'])}],
      [40,()=>{qE('r12',[[-30,-340],[30,-338]],{tag:'ct',goal:[-12,-232]});qE('r12off',[[0,-346]],{tag:'ct',goal:[-10,-232]});qE('mg',[[-14,-350]],{tag:'ct',hold:1})}],
      [60,()=>{qE('winter',[[-24,-344],[16,-346]],{tag:'ct',goal:[-12,-232]});qE('r12',[[8,-352]],{tag:'ct',goal:[-8,-232]})}]],
  dn:()=>talkV(['b21'])},
 {k:'go',o:'Reagrupá en el extremo norte de la trinchera',at:[-20,-262,10],off:[-20,-266]}]},
/* V · MESETA Y MURALLA — batería, antiaéreas, grifos, puerta del riel */
{init(cp){const S=S_();if(typeof sky18==='function')safe(()=>sky18('morning',4));const B=K8('battery',[-40,-405]),AA=(typeof K18!=='undefined'&&K18&&K18.aaNests&&K18.aaNests.length)?K18.aaNests:[[-95,-420],[30,-385]];S.Bp=B;
  crewGuns(S,[['fieldgun32',B[0]-8,B[1],Math.PI],['fieldgun32',B[0]+8,B[1]-3,Math.PI]],'gc','frust');
  S.aa=AA.map((p,i)=>{const e=spE('mg',p[0],p[1],{tag:'aa'+i,hold:true});return{i,x:p[0],z:p[1],e,done:false}});
  if(typeof AIR38!=='undefined'){AIR38.aa.length=0;for(const a of S.aa)AIR38.aa.push({x:a.x,z:a.z,r:220,rate:.5,dmg:12,on:()=>isV()&&!a.done})}
  def('b',[['r12',B[0]-16,B[1]+18,1],['winter',B[0]+18,B[1]+14,1],['r12off',B[0]-2,B[1]-10,1]])},
 steps:[
 {k:'go',tag:'fm',o:'Subí a la meseta hacia la granja',at:[-58,-352,12],say:['b22'],off:[-60,-356],qs:[['r12',[[-96,-400],[-20,-420]],{goal:[-58,-352]}],['winter',[[-80,-420]],{goal:[-60,-354]}]]},
 {k:'clear',tag:'aa',o:'Silenciá las ametralladoras antiaéreas',at:[-95,-420,0],say:['b23'],off:[-80,-396],ar:13,dl:'b14',arIf:(S)=>S.guns&&S.guns.some(vAlive),
  mk(S){const a=S.aa.filter(x=>x.e&&x.e.hp>0&&enemies.includes(x.e)).sort((p,q)=>HY(W(p.x)-P.g.position.x,p.z-P.g.position.z)-HY(W(q.x)-P.g.position.x,q.z-P.g.position.z))[0];if(a)L9.obj=[W(a.x),a.z]},
  dn:()=>{const S=S_();for(const a of S.aa)a.done=true;talkV(['b24']);later(2,()=>{grif('line',-120,-300,{y:60});grif('line',-60,-310,{y:70})})}},
 {k:'work',o:'Cargá las dos piezas de la batería',say:[],off:[-40,-390],ar:14,dl:'b14',arIf:(S)=>S.guns&&S.guns.some(vAlive),
  on(S){const spec=gunWk(S,'gun');S.sx.wk=spec.map(w=>work(w[0],w[1],w[2],w[3],w[4],()=>{S.sx.wd++;w[5]()},{r:w[6]}))},wk:[],alt:(S)=>S.guns.every(g=>!vAlive(g))&&S.sx.t>2},
 {k:'go',tag:'wg',o:'Cruzá por la puerta del riel hacia Falkenbrück',at:[-128,-548,12],say:['b25'],off:[-126,-552],n:1,qs:[['r12',[[-150,-600],[-110,-604]],{goal:[-128,-550]}],['winter',[[-130,-610]],{goal:[-128,-552]}],['mg',[[-100,-612]],{hold:1}]]}]},
/* VI · CIUDADELA — playa de vías, plaza, ciudadela y bandera */
{init(cp){const S=S_();if(typeof sky18==='function')safe(()=>sky18('day',5));const Y=K8('yard',[-150,-700]),C=K8('citadel',[0,-790]),FP=K8('flagpole',[-20,-792]);S.C=C;S.FP=FP;S.BR=(typeof K18!=='undefined'&&K18&&K18.bridges&&K18.bridges[0])||[0,-831];
  let g=[veh('howitzer38','volsk',false,Y[0]+4,Y[1]+6,Math.PI*.8),veh('howitzer38','volsk',false,Y[0]-6,Y[1]-14,Math.PI*.8)].filter(Boolean);if(!g.length)g=[veh('fieldgun32','volsk',false,Y[0]+4,Y[1]+6,Math.PI*.8),veh('fieldgun32','volsk',false,Y[0]-6,Y[1]-14,Math.PI*.8)].filter(Boolean);S.guns=g;g.forEach(v=>{v.fire=false;for(let k=0;k<2;k++)spE('frust',(v.g.position.x-S.X)+(k?-2.5:2.5),v.g.position.z-2,{tag:'fr',hold:true})});
  def('y',[['r12',-96,-668,1],['mg',-112,-704,1],['winter',-132,-690,1]]);atBox(-118,-624)},
 steps:[
 {k:'work',o:'Saboteá los obuses FRUST de la playa de vías',say:['b26'],off:[-128,-640],ar:11,dl:'b14',arIf:(S)=>S.guns&&S.guns.some(vAlive),
  on(S){const spec=gunWk(S,'how');S.sx.wk=spec.map(w=>work(w[0],w[1],w[2],w[3],w[4],()=>{S.sx.wd++;w[5]()},{r:w[6]}))},wk:[],alt:(S)=>S.guns.every(g=>!vAlive(g))&&S.sx.t>2,
  dn:()=>{const S=S_();for(const w of S.works)if(/^how/.test(w.id)&&!w.done)workDone(w)}},
 {k:'clear',tag:'u',o:'Tomá la plaza: destruí el carro Sokol',at:[0,-650,0],n:1,say:['b27'],off:[-30,-650],
  on(S){S.tk=veh('tank32','volsk',false,6,-640,Math.PI,{variant:'light'});if(S.tk)try{vehOrder32(S.tk,{mode:'patrol',path:[[6,-632],[-6,-662]],speed:1.6})}catch(e){}if(!S.air.filter(a=>a.alive).length){grif('line',-80,-560,{y:65});grif('line',60,-570,{y:75})}},
  alt:(S)=>!vAlive(S.tk)&&left('u')<=1&&S.sx.t>3,qs:[['r12',[[-14,-590],[14,-596],[0,-606]],{goal:[0,-640]}],['mg',[[-10,-610]],{hold:1}],['winter',[[18,-690],[-18,-690]],{goal:[0,-650]}],['r12off',[[0,-700]],{goal:[0,-650]}],['r12',[[-16,-660]],{hold:1}]]},
 {k:'clear',tag:'c',o:'Asaltá la ciudadela',at:[0,-790,0],n:1,say:['b28'],off:[0,-770],qs:[['r12',[[-14,-830],[14,-830]],{goal:[0,-790]}],['mg',[[6,-820]],{hold:1}],['r12off',[[-8,-826]],{goal:[0,-790]}],['winter',[[20,-826]],{hold:1}]]},
 {k:'work',o:'Izá la bandera de Veyrn en la ciudadela',say:['b29'],off:[-14,-786],wk:[['flag',-20,-790.4,'Izar la bandera de Veyrn',4,()=>{raiseFlag();feedV('★ La bandera de Veyrn flamea sobre el Bastión de Hierro')},2.8]]},
 {k:'hold',tag:'k',o:'Resistí el último contraataque desde el puente',at:[-10,-790,30],t:30,fin:1,stay:1,n:0,off:[-12,-786],
  ev:[[1,(S)=>{const B=S.BR;qE('r12',[[B[0]-8,B[1]-40],[B[0]+8,B[1]-44]],{tag:'k',goal:[S.C[0],S.C[1]]});qE('winter',[[B[0]+14,B[1]-40]],{tag:'k',goal:[S.C[0],S.C[1]]});qE('r12off',[[B[0],B[1]-50]],{tag:'k',goal:[S.C[0],S.C[1]]})}],
      [14,(S)=>{const B=S.BR;qE('r12',[[B[0]-20,B[1]-46],[B[0]+20,B[1]-46]],{tag:'k',goal:[S.C[0],S.C[1]]})}]]}]}
];
function raiseFlag(){const S=VY.S;try{const g=new THREE.Group();g.position.set(W(S.FP[0])+.12,1.6+fl(S.FP[0],S.FP[1]),S.FP[1]);scene.add(g);S.flagG=g;let f=null;try{f=flag38('veyrn',{w:1.8,h:1.3})}catch(e){}if(!f){f=new THREE.Mesh(new THREE.PlaneGeometry(1.8,1.2),new THREE.MeshLambertMaterial({color:0x2a2e34,side:THREE.DoubleSide}));f.position.set(.9,3.2,0)}g.add(f)}catch(e){}}
/* ---------------------------------------------------------------------
   CINEMÁTICAS CORTAS (cine9): saltables con SALTAR / Intro / Espacio.
   La cámara no quita el control más que unos segundos; las líneas del
   General salen por say() (subtítulo) y quedan en el guion.
   --------------------------------------------------------------------- */
function cineIntro19(f){const S=VY.S,X=S.X;
 cine9([{d:5.5,a:[X+300,26,-470],b:[X+232,15,-520],la:[X+150,2,-560],txt:'GOLFO DE KARSKAYA · 18 DE SEPTIEMBRE DE 1922 · 05:20'},
  {d:5.5,a:[X+196,5,-546],b:[X+160,3.4,-552],la:[X+138,3,-604],txt:'Operación Rompeolas · Infantería de marina de Veyrn · General Hanno Varrek'},
  {d:5,a:[X+139,2.2,-538],b:[X+134,2,-544],la:[X+124,1.6,-592],txt:'4.º Sturmregiment · Oberleutnant Brandt · «Rompeolas» empieza en la arena'}],f,
  [{t:1,fn:()=>safe(()=>boom9(X+148,-600,1.4,false))},{t:2.6,fn:()=>safe(()=>boom9(X+112,-560,1.2,false))},{t:4.2,fn:()=>sayV('r01')},{t:7,fn:()=>safe(()=>boom9(X+150,-570,1.5,false))},{t:12,fn:()=>safe(()=>boom9(X+118,-590,1.2,false))}])}
function cineIntro20(f){const S=VY.S,X=S.X;later(.3,()=>{grif('scout',300,-250,{y:42,hdg:Math.PI*1.5});grif('line',320,-280,{y:52,hdg:Math.PI*1.5})});
 cine9([{d:5.5,a:[X+305,26,-290],b:[X+270,13,-318],la:[X+205,6,-322],txt:'DISTRITO DE VARNHOLT · 9 DE FEBRERO DE 1923 · 05:30'},
  {d:5.5,a:[X+262,2.6,-326],b:[X+258,2.2,-330],la:[X+212,3,-320],txt:'Tropas de montaña de Veyrn · General León Belnóvar'},
  {d:5,a:[X+250,38,-260],b:[X+205,26,-292],la:[X+60,4,-250],txt:'Leutnant Brandt y los grifos de Veyrn · «Bastión de Hierro» baja por la cresta'}],f,
  [{t:4.5,fn:()=>sayV('b01')}])}
function endMission(){const S=VY.S;talkV([],true);if(S.lv===19)endCine19();else endCine20()}
function finCine(lv){safe(()=>{$e('fade12').style.opacity=1});setTimeout(()=>{if(level===lv)end(true)},900)}
function endCine19(){const S=VY.S,X=S.X,L=K7('light',[95,40]);obj('');
 const ships=[[238,-20,'destroyer'],[214,40,'transport'],[226,-96,'monitor'],[200,-60,'transport']].map(s=>veh('ship32','veyrn',true,s[0],s[1],Math.PI*.55,{arg:s[2]}));for(const v of ships)if(v){v.fire=false;v.hold=true}
 cine9([{d:5.5,a:[X+L[0]+22,18,L[1]+30],b:[X+L[0]+12,34,L[1]+10],la:[X+L[0],28,L[1]],txt:'FARO DE KARSK · 18 DE SEPTIEMBRE DE 1922 · 11:40'},
  {d:5.5,a:[X+170,10,30],b:[X+150,8,6],la:[X+230,0,-30],txt:'La flota principal desembarca en la playa sur, guiada por el faro'},
  {d:6,a:[X+L[0]-30,14,L[1]+50],b:[X+L[0]-10,40,L[1]+110],la:[X+L[0]+40,2,L[1]-20],txt:'MISIÓN COMPLETADA · OPERACIÓN ROMPEOLAS'}],()=>finCine(19),
  [{t:.5,fn:()=>sayV('r32')},{t:7,fn:()=>sayV('r33')}])}
function endCine20(){const S=VY.S,X=S.X,C=S.C||[0,-790];obj('');
 if(S.air.filter(a=>a.alive).length<2){grif('line',-60,-700,{y:50});grif('captain',40,-720,{y:60})}
 cine9([{d:5.5,a:[X+C[0]-8,30,C[1]+78],b:[X+C[0]+8,26,C[1]+52],la:[X+(S.FP?S.FP[0]:-20),12,S.FP?S.FP[1]:-792],txt:'FALKENBRÜCK · 9 DE FEBRERO DE 1923 · 14:10'},
  {d:5.5,a:[X+C[0]-30,22,C[1]+60],la:[X+C[0],18,C[1]],txt:'Los grifos de Veyrn sobrevuelan la ciudadela recuperada'},
  {d:6,a:[X+C[0]+60,40,C[1]+120],b:[X+C[0]+30,70,C[1]+200],la:[X+C[0],0,C[1]],txt:'MISIÓN COMPLETADA · BASTIÓN DE HIERRO'}],()=>finCine(20),
  [{t:.5,fn:()=>sayV('b30')}])}
/* ---------------------------------------------------------------------
   CICLO: fx + lógica por frame
   --------------------------------------------------------------------- */
function fx(dt,cine){const S=VY.S;if(S.tq.length){for(const q of S.tq)q.t-=dt;const due=S.tq.filter(q=>q.t<=0);if(due.length){S.tq=S.tq.filter(q=>q.t>0);for(const q of due)safe(q.f)}}
 if(L13.tq&&L13.tq.length){for(const q of L13.tq)q.t-=dt;const due=L13.tq.filter(q=>q.t<=0);if(due.length){L13.tq=L13.tq.filter(q=>q.t>0);for(const q of due)safe(q.f)}}
 skyMesh.position.copy(cam.position);if(cine){safe(updParts,dt);safe(updRag,dt)}safe(smokeUpd,dt);safe(tracerUpd,dt);safe(fireUpd,dt);safe(lightsUpd,dt);safe(fbUpd12,dt);if(L9.tick)safe(L9.tick,dt);else safe(npcUpd11,dt);if(!cine)safe(dlgUpd,dt);shellUpd(dt);
 safe(vehUpd32,dt);if(S.lv===20&&typeof airUpd38==='function'){AIR38.fr++;safe(airUpd38,dt)}
 if(S.lv===19&&typeof W17!=='undefined'&&W17.built){if(W17.sl&&W17.sl.m)W17.sl.m.visible=true;if(skyMesh)skyMesh.scale.setScalar(2.4);safe(weather17,dt)}
 else if(S.lv===20&&typeof W18!=='undefined'&&W18.built){W18.skyS=1;if(skyMesh)skyMesh.scale.setScalar(2.4);if(W18.cull){const lim=(W18.fogF||280)*1.05;S.cr=(S.cr||0)+1;if(S.cr%3===0)for(const cq of W18.cull)cq.m.visible=HY(cq.c.x-cam.position.x,cq.c.z-cam.position.z)-cq.r<lim}if(scene.fog){scene.fog.near=W18.fogN||12;scene.fog.far=W18.fogF||260;scene.fog.color.setHex(W18.fogC||0x2c3650)}safe(weather18,dt)}}
function tick(dt){const S=VY.S,t0=performance.now();S.los=0;S.T+=dt;fx(dt,false);allyUpd(dt);pump(dt);tac(dt);
 if(S.st===0)safe(()=>stepUpd(dt));workUpd(dt);
 const pp=P.g.position;if(!isFinite(pp.x)||!isFinite(pp.z)){const c=CP[S.lv][S.cpPh];pp.set(W(c[0]),0,c[1]);P.vy=0}
 if(S.lv===19){pp.x=CL30(pp.x,W(-215),W(255));pp.z=CL30(pp.z,-975,95)}else{pp.x=CL30(pp.x,W(-315),W(315));pp.z=CL30(pp.z,-915,118)}
 const f=fl(pp.x-S.X,pp.z);if(pp.y<f){pp.y=f;P.vy=Math.max(0,P.vy);P.gnd=true}
 S.hud=(S.hud||0)-dt;if(!L9.cine){const o=$e('obj');if(o&&o.textContent!==S.ot)o.textContent=S.ot}if(!L9.cine&&!P.mg){const w=P.weapons[P.cur],a=$e('ammo');if(a&&w){const t=(WN[P.cur]||'')+(P.rel>0?' · RECARGANDO':' · '+w.mag+' / '+w.reserve)+' · GRANADAS '+P.grenades;if(a.textContent!==t)a.textContent=t}}
 if(!L9.cine&&S.hud<=0){S.hud=.25;
  const el=$e('gar');if(el){const st=S.cur,of=S.off,d=of?Math.round(HY(of.g.position.x-pp.x,of.g.position.z-pp.z)):0,sec=S.works.filter(w=>w.sec&&!w.done).map(w=>w.lbl);el.style.display='block';
   const hh='OFICIAL · <b>'+OFS[S.lv]+'</b> · a '+d+' m<br>ORDEN: <b>'+(st?ORDK[st.k]:'—')+'</b> · fase '+(S.ph+1)+'/6'+(sec.length?'<br><span style="color:#8ad0ff">◇ OPCIONAL: '+sec.join(' · ')+'</span>':'');if(el._h!==hh){el._h=hh;el.innerHTML=hh}}}
 const ms=performance.now()-t0;S.dbg.ms+=ms;S.dbg.n++;if(ms>S.dbg.msMax)S.dbg.msMax=ms}
/* ---------------------------------------------------------------------
   FASES: entrada, limpieza, punto de control
   --------------------------------------------------------------------- */
function clearPhase(full){const S=VY.S;for(const e of[...enemies])despawn(e);S.q.length=0;S.grp={};S.tq=[];for(const s of S.sh){scene.remove(s.m)}S.sh.length=0;
 for(const v of S.veh){if(v.ship&&!full)continue;try{if(v.g.parent)v.g.parent.remove(v.g);v.on=false;if(v.ob){const i=obstB.indexOf(v.ob);if(i>=0)obstB.splice(i,1);v.ob=null}if(v.hit){const i=HIT9.indexOf(v.hit);if(i>=0)HIT9.splice(i,1);v.hit=null}const i=VEH32.list.indexOf(v);if(i>=0)VEH32.list.splice(i,1);for(const f of v.fires||[]){if(f.g.parent)f.g.parent.remove(f.g);const k=FIRES.indexOf(f);if(k>=0)FIRES.splice(k,1)}}catch(e){}}
 S.veh=S.veh.filter(v=>v.ship&&!full);S.ships=full?null:S.ships;S.guns=[];S.tank=S.car=S.tk=S.rel=null;clearWorks(true);if(S.lv===20&&typeof airClear38==='function'){safe(airClear38);S.air=[];if(typeof AIR38!=='undefined')AIR38.aa.length=0}}
function softClear(){/* transición sin corte: los enemigos lejanos o fuera de cámara de la fase anterior se retiran */const S=VY.S;for(const e of[...enemies]){if(e.hp<=0)continue;const d=HY(e.g.position.x-P.g.position.x,e.g.position.z-P.g.position.z);if(d>45||!vis(e.g.position.x,e.g.position.z))despawn(e)}S.q.length=0;S.tq=[];clearWorks(false)}
function go(ph,cp,intro){const S=VY.S;const PH=PHs();
 S.ph=ph;
 if(cp){clearPhase(false);S.cpPh=ph;const c=CP[S.lv][ph];P.g.position.set(W(c[0]),fl(c[0],c[1]),c[1]);P.vy=0;P.mvx=P.mvz=0;yaw=c[2];pitch=0;S.cap={};
  const fx_=-Math.sin(c[2]),fz_=-Math.cos(c[2]);if(!S.off)mkOfficer(c[0]+fx_*9,c[1]+fz_*9,c[2]+Math.PI);ensureCrew(4,c[0],c[1],8);placeCrew(c[0],c[1],c[2])}
 else{softClear();S.cpPh=ph;try{localStorage.setItem(S.lv===19?'rompeolas_v50_cp':'bastion_v50_cp',String(Math.max(ph,+(localStorage.getItem(S.lv===19?'rompeolas_v50_cp':'bastion_v50_cp')||0))))}catch(e){}}
 S.si=0;S.T=0;S.st=0;S.ev={};S.at=4;S.sub='';S.cur=null;S.arK=1;S.duckL=S.lv===19?'r25':'b14';S.failing=0;S.offStay=false;S.offG=null;S.sx={};
 safe(()=>PH[ph].init(cp));
 const t=TITLE[S.lv][ph];if(!intro)safe(()=>story((S.lv===19?'XIX':'XX')+' · '+t[0]+' · '+t[1]+' — '+t[2]));if(!intro)later(4.5,()=>safe(()=>{if(!L9.cine)story('')}));
 safe(stepEnter)}
function fail(){const S=VY.S;if(!isV())return;S.deaths++;S.retry++;P.hp=100;safe(()=>say(S.failMsg||'Misión fallida: reintentás la fase.',3.5));go(S.cpPh,true);S.failMsg=''}
/* ---------------------------------------------------------------------
   INICIO Y SALIDA DEL NIVEL
   --------------------------------------------------------------------- */
function start(lv){const g=f=>{try{f()}catch(e){}};
 level=lv;g(()=>{if(typeof N17!=='undefined'&&N17.on)leave17()});g(()=>{if(typeof N18!=='undefined'&&N18.on)leave18()});
 clearStage();const X=lv===19?X17:X18;g(()=>{VEH32.origin(X);VEH32.floor=lv===20?(x,z)=>floor18(x-X18,z):null});
 WC.x=X+(lv===19?20:0);WC.z=lv===19?-440:-400;WC.r=lv===19?680:950;g(()=>{mobs.forEach(m=>scene.remove(m.g));mobs=[]});g(()=>{convoy.forEach(v=>scene.remove(v.g));convoy=[]});g(()=>{npcs.forEach(n=>scene.remove(n.g));npcs=[]});
 g(lightsInit);g(()=>{for(const p of LT.pts)p.on=false});g(()=>searchSet(false));g(()=>{for(const s of GAR)scene.remove(s.g);GAR.length=0});g(()=>{for(const c of CAV)if(c.g)scene.remove(c.g);CAV.length=0;CAVS.st='off'});
 L9.tgts=[];L9.def=false;L9.obj=null;L9.cine=0;g(()=>{if(L10.eis)eisOff()});g(()=>{if(L12.skin)leave12()});g(()=>{if(L13.on)leave13()});g(()=>{if(L14.on)leave14()});g(()=>{if(typeof L28!=='undefined'&&L28.on)leave28()});g(()=>{if(N16.on)leave16()});
 g(()=>allies.forEach(a=>{if(a.name)a.g.visible=false}));g(()=>{if(officer)officer.g.visible=false});g(()=>{if(MED)MED.g.visible=false});g(vmInit13);g(fbInit12);
 /* restos de una partida anterior del mismo nivel */if(VY.S){g(()=>clearPhase(true));for(const n of VY.S.all)rmAlly(n)}
 const M=window.VEYRN_MISSIONS_VGAI,N=M?(lv===19?M.N19:M.N20):null;if(N){N.built=true;N.on=false;N.works.length=0}
 if(lv===19){g(()=>{if(!W17.built)buildKarsk17()});g(sky17);g(()=>{if(W17.sl&&W17.sl.m)W17.sl.m.visible=true;skyMesh.scale.setScalar(2.4);W17.skyS=1})}
 else{g(()=>{if(!W18.built)buildVarn18()});g(()=>sky18('dawn'));g(()=>{W18.skyS=1})}
 VY.w0=VY.w0||JSON.parse(JSON.stringify(P.weapons));refill(0);Object.assign(P.weapons.rifle,{mag:8,max:8,reserve:48,cd:.62,dmg:46,reload:3.4,fov:4,n:'Fusil Veyrn V98'});Object.assign(P.weapons.smg,{mag:40,max:40,reserve:120,cd:.0857,dmg:18,reload:2.2,fov:1,n:'Subfusil Sturm V22K'});Object.assign(P.weapons.revolver,{mag:8,max:8,reserve:32,cd:.3,dmg:35,reload:1.9,fov:4});P.cur='rifle';P.grenades=3;P.hp=100;
 VY.fpv0=fpv;fpv=true;cam.far=lv===19?1400:1150;cam.updateProjectionMatrix();L9.fog=null;$e('tc').style.display='block';playing=true;g(ambStart);P.g.visible=true;$e('fade12').style.opacity=0;L13.tq=[];L13.ev={};L13.sneak=false;L13.loud=true;L13.sq=[];AI30.ord='hold';g(lvl35);
 if(lv===20&&typeof AIR38!=='undefined'){g(()=>AIR38.origin(X18));g(airClear38);AIR38.landSites=[];VY.gf0=AIR38.gfire;AIR38.gfire=false;AIR38.aa.length=0}
 VY.S=newS(lv);VY.on=true;VY.lv=lv;g(()=>{if(window.DOORS_VGAI)window.DOORS_VGAI.ensureDoorsForLevel(lv)});
 const cp=+(($e('cp'+lv)||{}).value||0);go(cp,true,cp===0);
 if(cp===0){VY.S.introSeen=1;(lv===19?cineIntro19:cineIntro20)(()=>{const t=TITLE[lv][0];safe(()=>story((lv===19?'XIX':'XX')+' · '+t[0]+' · '+t[1]));later(4,()=>safe(()=>{if(!L9.cine)story('')}))})}}
function leave(){const S=VY.S;VY.on=false;if(VY.w0)for(const k in VY.w0)if(P.weapons[k])Object.assign(P.weapons[k],VY.w0[k]);if(VY.fpv0!==undefined)fpv=VY.fpv0;
 try{if(S&&S.lv===20){AIR38.gfire=VY.gf0!==undefined?VY.gf0:true;AIR38.aa.length=0;airClear38()}}catch(e){}try{VEH32.floor=null;VEH32.origin(X17)}catch(e){}const el=$e('gar');if(el)el.style.display='none'}
/* ---------------------------------------------------------------------
   ENVOLTORIOS (sólo actúan en 19/20 con la dirección v50 activa)
   --------------------------------------------------------------------- */
function wrap(name,mk){const f=window[name];if(typeof f!=='function'||f._v50)return;const nf=mk(f);nf._v50=1;window[name]=nf}
function install(){if(VY.hooked)return;VY.hooked=true;
 wrap('update',_u=>function(dt){
  if(isV()&&playing&&L9.cine){V16.dt=dt;time+=dt;cine9Upd(dt);fx(dt,true);try{mm27(dt)}catch(e){}return}
  if(VY.on&&level!==VY.lv)leave();
  _u(dt);if(!playing||!isV())return;tick(dt);cam.position.y+=P.g.position.y;vm(dt)});
 wrap('respawnP',_r=>function(){if(!isV())return _r.apply(this,arguments);const lv=level;level=0;try{_r.apply(this,arguments)}finally{level=lv}P.pr=false;P.cover=null;VY.S.work=null;VY.S.deaths++;go(VY.S.cpPh||0,true);safe(()=>say('Punto de control.',1.6))});
 wrap('interact',_i=>function(){if(isV()&&playing){if(L9.cine)return;if(P.mg)return _i.apply(this,arguments);const S=VY.S;if(S.work){S.work=null;return}const pp=P.g.position;let b=null,bd=1e9;for(const w of S.works){if(w.done)continue;const d=HY(pp.x-w.x,pp.z-w.z);if(d<w.r&&d<bd){bd=d;b=w}}if(b){S.work=Object.assign(b,{t:0});return}}return _i.apply(this,arguments)});
 wrap('fire',_f=>function(){if(isV()&&playing){if(L9.cine)return;if(P.mg)return _f.apply(this,arguments);const n=bullets.length;const r=_f.apply(this,arguments);if(bullets.length>n){VY.S.shots++;try{VM13.k=1;VM13.sl=1;vmShell13()}catch(e){}}return r}return _f.apply(this,arguments)});
 wrap('swap',_s=>function(){if(isV()&&playing){if(L9.cine||P.mg)return;const A=['rifle','smg','revolver'];if(P.weapons.atrifle)A.push('atrifle');P.cur=A[(A.indexOf(P.cur)+1)%A.length];P.rel=0;P.reloading=null;try{VM13.lift=0}catch(e){}return}return _s.apply(this,arguments)});
 wrap('throwG',_t=>function(){if(isV()&&(L9.cine||P.mg))return;return _t.apply(this,arguments)});
 wrap('hitP',_h=>function(d){if(isV()){if(L9.cine)return;try{VM13.hit=1}catch(e){}d*=DK(.6,.85,1.1)}return _h.call(this,d)});
 wrap('kill',_k=>function(e){if(isV()&&e&&!e.k50){e.k50=1;VY.S.kills++;const g=VY.S.grp[e.t13];if(g)g.k++}return _k.apply(this,arguments)});
 wrap('allyUpdate',_a=>function(dt){if(isV()){for(const a of allies)if(a.name)a.g.visible=false;if(officer)officer.g.visible=false;return}return _a.apply(this,arguments)});
 wrap('medUpd',_m=>function(dt){if(isV()){if(MED)MED.g.visible=false;return}return _m.apply(this,arguments)});
 wrap('aiTick20',_a=>function(dt){if(isV())return;return _a.apply(this,arguments)});
 wrap('orderLt',_o=>function(){if(isV()&&playing){if(!L9.cine)safe(()=>say('Sin escuadra: seguí las órdenes del oficial a cargo.',2.2));return}return _o.apply(this,arguments)});
 wrap('boom',_b=>function(pos){const r=_b.apply(this,arguments);if(isV()&&pos){try{hitSplash9(pos.x,pos.z,4.5,380,'x')}catch(e){}}return r});
 wrap('end',_e=>function(w){if(!(isV()&&w))return _e.apply(this,arguments);const S=VY.S;const r=_e.apply(this,arguments);playing=false;safe(()=>{$e('fade12').style.opacity=0});const el=$e('gar');if(el)el.style.display='none';endScreen(S);return r});
 wrap('mm27',_m=>function(dt){const r=_m.apply(this,arguments);if(isV()&&playing&&!L9.cine)safe(secMarks);return r});
 /* sólo grifos de Veyrn aliados en el XX: buscan infantería y blindados de Volskaya */
 wrap('gTgt38',_g=>function(a){if(!(isV()&&VY.S.lv===20&&a&&a.side==='veyrn'))return _g.apply(this,arguments);const p=a.p;let best=null,bs=0;for(const e of enemies){if(e.hp<=0||!e.g.parent)continue;const q=e.g.position,d=HY(q.x-p.x,q.z-p.z);if(d>520)continue;let n=0;for(const b of VY.S.air)if(b!==a&&b.tg&&b.tg.o===e)n++;const s=1/(1+d/180)-.3*n+(e.hold?.15:0);if(s>bs){bs=s;best={k:'en',o:e}}}for(const v of VEH32.list){if(!v.alive||!v.on||v.ally)continue;const q=v.g.position,d=HY(q.x-p.x,q.z-p.z);if(d>520)continue;const s=1.4/(1+d/180);if(s>bs){bs=s;best={k:'veh',o:v}}}return best});
 wrap('claw38',_c=>function(a,t){if(isV()&&t&&t.k==='en'){const e=t.o;try{scr38(a.p.x,a.p.z,.5);burst(e.g.position.x,e.g.position.y+1,e.g.position.z,0x8a1a10,6,.4,4);hurt(e,150*(a.K.dmg||1),'m',{name:'Un grifo de Veyrn'});if(e.hp<=0&&enemies.includes(e))kill(e)}catch(er){}return}return _c.apply(this,arguments)});
 wrap('pistol38',_p=>function(a,t){if(isV()&&t&&t.k==='en'){a.fireT=.3;a.pst++;const e=t.o;try{const o=a.p.clone();o.y+=1.6*a.S;trc16(o,e.g.position.clone().setY(e.g.position.y+1.2),0xffe8b0);npcShot('pistol',a.p.x,a.p.z);if(R_()<.35){hurt(e,34,'b',{name:'Un caballero grifo'});if(e.hp<=0&&enemies.includes(e))kill(e)}}catch(er){}return}return _p.apply(this,arguments)});
 wrap('airDmg38',_d=>function(a,d,kind,by,zone){if(isV()&&VY.S.lv===20&&a&&a.side==='veyrn'&&(by==='p'||by==='a'))return 0;return _d.apply(this,arguments)});
 /* viewmodel 13+: dibujar también en 19/20 */
 try{if(typeof rend!=='undefined'&&!rend._v50){const _rr=rend.render.bind(rend);rend.render=function(s,c,...a){_rr(s,c,...a);if(s===scene&&isV()&&VM13.on&&VM13.scene){VM13.cam.aspect=cam.aspect;VM13.cam.updateProjectionMatrix();const ac=rend.autoClear;rend.autoClear=false;rend.clearDepth();_rr(VM13.scene,VM13.cam);rend.autoClear=ac}};rend._v50=1}}catch(e){}
 if(typeof VEH32!=='undefined'&&!VEH32._v50){VEH32._v50=1;const pa=VEH32.allies;VEH32.allies=()=>isV()?VY.S.all.filter(n=>!n.gone50&&n.g.visible):(pa?pa():((typeof L13!=='undefined'&&L13.sq)||[]))}
 if(typeof VM32!=='undefined'&&VM32.pal){VM32.pal[19]={gl:0x2e2a24,sl:0x40454c};VM32.pal[20]={gl:0x2a2622,sl:0x3c4148}}
 try{AMBL[19]=['wind','arty','wind','arty','wind'];AMBL[20]=['wind','arty','wind','bell','arty']}catch(e){}
 /* saltar cinemáticas en 19/20 (LX() del motor no las incluye) */
 /* cinemáticas: Intro / Espacio / botón. Se ignora la repetición de tecla y la primera
    fracción de cada cinemática, así una pulsación sobrante no salta la siguiente. */
 {let cineT0=0;wrap('cine9',_c=>function(){cineT0=performance.now();return _c.apply(this,arguments)});
  const trySkip=()=>{if(isV()&&L9.cine&&performance.now()-cineT0>700)L9.skip=1};
  const sk=$e('skip');if(sk)sk.addEventListener('click',trySkip);
  addEventListener('keydown',e=>{if(isV()&&L9.cine&&(e.code==='Enter'||e.code==='Space')){if(!e.repeat)trySkip();e.preventDefault()}},true)}
 const go_=$e('go'),lvs=$e('lvsel');if(go_&&lvs&&!go_._v50){const _g=go_.onclick;go_.onclick=function(){const v=lvs.value;if(v!=='19'&&v!=='20')return _g?_g.apply(this,arguments):undefined;const lv=+v;
  const M=window.VEYRN_MISSIONS_VGAI;const other=(typeof N16!=='undefined'&&N16.built)||(typeof L12!=='undefined'&&L12.built)||(typeof N17!=='undefined'&&N17.built)||(typeof N18!=='undefined'&&N18.built)||(M&&(lv===19?M.N20.built:M.N19.built));
  if(other){try{sessionStorage.setItem(lv===19?'sel19':'sel20',($e('cp'+lv)||{}).value||'0')}catch(e){}location.reload();return}
  try{if(typeof V20!=='undefined'&&$e('ps2fog'))V20.ps2=$e('ps2fog').value;if($e('difficulty'))difficulty=$e('difficulty').value;ac=new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();startMusic()}catch(e){}
  $e('menu').style.display='none';P.g.visible=true;cam.fov=65;cam.updateProjectionMatrix();start(lv);try{rend.domElement.requestPointerLock()}catch(e){}};go_._v50=1}
 /* menú: opciones de nivel y puntos de control con nombre y hora */
 const LVT={19:'XIX · OPERACIÓN ROMPEOLAS — Infantería de marina de Veyrn · Golfo de Karskaya',20:'XX · BASTIÓN DE HIERRO — Tropas de montaña y grifos de Veyrn · Varnholt'};
 for(const lv of[19,20]){const o=document.querySelector('#lvsel option[value="'+lv+'"]');if(o){let d=false;try{d=localStorage.getItem(lv===19?'rompeolas_v50':'bastion_v50')==='1'}catch(e){}o.textContent=LVT[lv]+(d?' ✔ completada':'')}
  const s=$e('cp'+lv);if(s)s.innerHTML=TITLE[lv].map((t,i)=>'<option value="'+i+'">'+t[0]+' · '+t[1]+' · '+t[2]+(i?'':' (misión completa)')+'</option>').join('')}
 fixMenu()}
/* ---------------------------------------------------------------------
   MENÚ (#cmList del códice de v26): grupo propio con informe y punto de control.
   V.GAI agregaba .grp/.it que el menú v26 (.g + botones) no estiliza ni selecciona.
   --------------------------------------------------------------------- */
const BRF={19:['XIX · OPERACIÓN ROMPEOLAS','Golfo de Karskaya · Aethrion · 18 de septiembre de 1922 · Infantería de marina de Veyrn · General Hanno Varrek','Desembarco por el norte, en el puerto de Drovna, mientras el grueso de la flota amaga por el sur. Bajo las órdenes del General Varrek: playa bajo fuego de costa, almacenes y muelle, toma de Drovna y contraataque con blindado, el riel de Terek, la trinchera de las Tres Cruces atacada por la espalda y el faro de Karsk. Seis fases con punto de control; seguí las órdenes del oficial (¡Adelante!, ¡Al suelo!, Cubrí el flanco). Enemigo: 2.º Regimiento de Infantería Fronteriza de Volskaya.'],
 20:['XX · BASTIÓN DE HIERRO','Distrito de Varnholt · Aethrion · 9 de febrero de 1923 · Tropas de montaña de Veyrn y grifos aliados · General León Belnóvar','Dieciocho días después de perder Falkenbrück, Veyrn vuelve por la cresta este: puestos de escucha y capilla, Cota 214 con bengalas para los grifos, asalto de la trinchera por el flanco, defensa contra el contraataque del carro Sokol, batería de la meseta, obuses FRUST y la ciudadela con su bandera. Seis fases con punto de control; seguí las órdenes del General. Enemigo: 12.º Regimiento de Volskaya y 2.º Grupo de Artillería Mecanizada FRUST.']};
function pickVy(v){const sel=$e('lvsel'),list=$e('cmList');if(!sel||!list)return;sel.value=v;sel.dispatchEvent(new Event('change'));for(const b of list.querySelectorAll('button'))b.classList.toggle('on',b.dataset.v===v);
 const B=BRF[v],bx=$e('cmB');if(bx&&B){bx.querySelector('.bt').textContent=B[0];bx.querySelector('.bl').textContent=B[1];bx.querySelector('.bx').textContent=B[2]}}
let fixing=false;
function fixList(){const list=$e('cmList'),sel=$e('lvsel');if(!list||!sel||fixing)return;fixing=true;try{
 for(const e of list.querySelectorAll('[data-vgai-lv]'))e.remove();for(const e of list.querySelectorAll('.grp'))e.remove();
 if(!list.querySelector('[data-vy50]')&&list.querySelector('.g')){const h=document.createElement('div');h.className='g';h.dataset.vy50='h';h.textContent='CAMPAÑA DE VEYRN · AETHRION 1922/23';list.appendChild(h);
  for(const v of['19','20']){const o=sel.querySelector('option[value="'+v+'"]');if(!o)continue;const b=document.createElement('button');b.dataset.v=v;b.dataset.vy50=v;b.textContent=o.text;b.onclick=()=>pickVy(v);list.appendChild(b)}
  if(sel.value==='19'||sel.value==='20')pickVy(sel.value)}}finally{fixing=false}}
function fixMenu(){const list=$e('cmList');if(!list||list._vy50)return;list._vy50=1;try{new MutationObserver(()=>fixList()).observe(list,{childList:true})}catch(e){}
 if(typeof window.codShow==='function'&&!window.codShow._vy50){const _cs=window.codShow;window.codShow=function(p){const r=_cs.apply(this,arguments);if(p==='cpL')fixList();return r};window.codShow._vy50=1}
 fixList()}
function vm(dt){const lv=level,on0=typeof N18!=='undefined'?N18.on:false,p18=VM32&&VM32.pal?VM32.pal[18]:null;try{level=18;if(typeof N18!=='undefined')N18.on=true;if(p18)VM32.pal[18]=VM32.pal[lv];vmUpd13(dt)}catch(e){}finally{level=lv;if(typeof N18!=='undefined')N18.on=on0;if(p18)VM32.pal[18]=p18}}
/* marcadores de secundarios (rombo celeste) en minimapa y brújula */
function secMarks(){const S=VY.S,L=S.works.filter(w=>w.sec&&!w.done);if(!L.length)return;const c=$e('mm27'),k=$e('cp27');if(!c||!k)return;const pp=P.g.position;const d=new THREE.Vector3();cam.getWorldDirection(d);const hd=Math.atan2(d.x,-d.z),fx=Math.sin(hd),fz=-Math.cos(hd),rx=Math.cos(hd),rz=Math.sin(hd);
 const x=c.getContext('2d'),C=150,s=C/50;x.save();x.setTransform(1,0,0,1,0,0);
 for(const w of L){const dx=w.x-pp.x,dz=w.z-pp.z;let px=C+(dx*rx+dz*rz)*s,py=C-(dx*fx+dz*fz)*s;const ox=px-C,oy=py-C,od=HY(ox,oy),lim=C-16;if(od>lim){px=C+ox/od*lim;py=C+oy/od*lim}x.fillStyle='#6ac8ff';x.strokeStyle='#0a2a40';x.lineWidth=2;x.beginPath();x.moveTo(px,py-9);x.lineTo(px+7,py);x.lineTo(px,py+9);x.lineTo(px-7,py);x.closePath();x.fill();x.stroke()}x.restore();
 const cx=k.getContext('2d'),CW=880,hdg=hd*57.2958;cx.save();for(const w of L){const b=Math.atan2(w.x-pp.x,-(w.z-pp.z))*57.2958;let rel=((b-hdg)%360+540)%360-180;if(Math.abs(rel)>55)continue;const X=CW/2+(rel/55)*(CW/2-36);cx.fillStyle='#6ac8ff';cx.beginPath();cx.moveTo(X,18);cx.lineTo(X+7,28);cx.lineTo(X,38);cx.lineTo(X-7,28);cx.closePath();cx.fill()}cx.restore()}
/* pantalla final con estadísticas */
function endScreen(S){const h1=document.querySelector('#menu h1'),tx=$e('tx');const mins=Math.max(1,Math.round((time-(S.t0||time))/60));const yn=(v,a,b)=>v==='done'?'<b style="color:#9ad07a">'+a+'</b>':'<b style="color:#d08a6a">'+b+'</b>';
 const acc=S.shots?Math.min(99,Math.round(S.kills/S.shots*100)):0;
 const common='• Bajas de Volskaya: <b>'+S.kills+'</b> · disparos: <b>'+S.shots+'</b> (<b>'+acc+'</b> bajas cada 100)<br>• Caídas propias: <b>'+S.deaths+'</b> · fases reintentadas: <b>'+S.retry+'</b><br>• Órdenes cumplidas del oficial: <b>'+S.ord+'</b> · andanadas esquivadas agachado: <b>'+S.duckOk+'</b> · recibidas de pie: <b>'+S.duckBad+'</b><br>';
 if(S.lv===19){if(h1)h1.textContent='OPERACIÓN ROMPEOLAS';if(tx)tx.innerHTML='<b style="font-size:19px;color:#e0b050">XIX · VICTORIA DE VEYRN · EL FARO DE KARSK ESTÁ ENCENDIDO</b><br><br>'+common+'• Telégrafo del puerto: '+yn(S.sec.cable,'cortado (la artillería llegó tarde)','sin cortar (artillería alertada)')+'<br>• Mapa de baterías de Terek: '+yn(S.sec.mapa,'capturado (menos defensores en las Tres Cruces)','perdido')+'<br>• Tiempo de operación: <b>'+mins+' min</b><br><br><i>«El desierto, el mar o la montaña: da igual. Quien sorprende, vence.» — General Hanno Varrek</i><br><br><b style="font-size:20px;color:#e0b050">PUNTUACIÓN: '+score+'</b>';try{localStorage.setItem('rompeolas_v50','1')}catch(e){}}
 else{if(h1)h1.textContent='BASTIÓN DE HIERRO';if(tx)tx.innerHTML='<b style="font-size:19px;color:#e0b050">XX · VICTORIA DE VEYRN · FALKENBRÜCK VUELVE A CASA</b><br><br>'+common+'• Herido de la cresta (Pohl): '+yn(S.sec.pohl,'atendido (se sumó a la tropa de montaña)','abandonado')+'<br>• Bandera de Veyrn sobre la ciudadela: <b style="color:#9ad07a">izada</b> · grifos aliados en acción: <b>'+(S.air.length||0)+'</b><br>• Tiempo de combate: <b>'+mins+' min</b><br><br><i>«No quedó ningún hombre sin que alguien lo llevara. Esa fue la victoria.» — General León Belnóvar</i><br><br><b style="font-size:20px;color:#e0b050">PUNTUACIÓN: '+score+'</b>';try{localStorage.setItem('bastion_v50','1')}catch(e){}}
 try{if(window.codShow)codShow('cpM')}catch(e){}}
/* ---------------------------------------------------------------------
   API de QA (y guion de voces)
   --------------------------------------------------------------------- */
const VOZ_DE=l=>l.charAt(0)==='b'?'em_santa':'em_alex';
Object.assign(VY,{
 lines:LINES,
 guion(){return{_nota:'v50 · Campaña de Veyrn (XIX Operación Rompeolas, XX Bastión de Hierro). El texto coincide EXACTAMENTE con el subtítulo (talk/say) para que voz40 lo encuentre.',lineas:LINES.map(l=>({id:'v50_'+l[0],texto:l[2],voz:VOZ_DE(l[0]),idioma:'es',velocidad:l[0]==='r'?1:(l[0].charAt(0)==='b'?.95:1.05),hablante:l[1]}))}},
 st(){const S=VY.S;if(!S)return null;return{lv:S.lv,ph:S.ph,si:S.si,k:S.cur?S.cur.k:null,stt:S.st,T:+S.T.toFixed(1),cine:L9.cine,p:[Math.round(P.g.position.x-S.X),+P.g.position.y.toFixed(1),Math.round(P.g.position.z)],hp:Math.round(P.hp),obj:(($e('obj')||{}).textContent||'').slice(0,140),pr:(($e('pr')||{}).textContent||'').slice(0,60),en:enemies.filter(e=>e.hp>0).length,q:S.q.length,allies:S.all.filter(n=>!n.gone50).map(n=>[n.name.split(' ').pop(),Math.round(n.g.position.x-S.X),Math.round(n.g.position.z),n.act]),off:S.off?[Math.round(S.off.g.position.x-S.X),Math.round(S.off.g.position.z)]:null,works:S.works.filter(w=>!w.done).map(w=>w.id),sec:S.sec,veh:S.veh.filter(vAlive).map(v=>v.kind+(v.ally?'+':'-')),air:S.air.filter(a=>a.alive).length,kills:S.kills,ord:S.ord,duck:[S.duckOk,S.duckBad],score,playing,dbg:{ms:+(S.dbg.ms/Math.max(1,S.dbg.n)).toFixed(2),msMax:+S.dbg.msMax.toFixed(1),spawn:S.dbg.spawn,defer:S.dbg.defer,visSpawn:S.dbg.visSpawn,minSpawnD:S.dbg.minSpawnD,tele:S.dbg.tele,stk:S.dbg.stk,err:S.dbg.err}}},
 step(){const S=VY.S;return S&&S.cur?{k:S.cur.k,at:S.cur.at||null,tag:S.cur.tag||null,fin:!!S.cur.fin}:null},
 go(ph,cp){go(ph,cp!==false)},skip(){if(L9.cine)L9.skip=1},start,
 works(){return VY.S?VY.S.works.filter(w=>!w.done).map(w=>({id:w.id,x:+(w.x-VY.S.X).toFixed(1),z:+w.z.toFixed(1),sec:w.sec})):[]},
 /* QA: cumple lo que pide el paso actual (teletransporta al jugador, elimina etiquetados, completa trabajos) */
 qa:{done(){const S=VY.S,st=S&&S.cur;if(!st)return null;const x=S.sx;if(st.tag)for(const e of foes(st.tag))e.hp=0,safe(()=>kill(e));if(st.tag)S.q=S.q.filter(q=>String(q.o.tag)!==String(st.tag));
  if(st.k==='work'||st.wk){for(const w of S.works)if(!w.done&&!w.sec&&w.ph===S.ph){P.g.position.set(w.x,fl(w.lx,w.z),w.z);S.work=Object.assign(w,{t:w.dur})}}
  if(st.k==='down'){x.v=st.vol;x.ex=st.vol*3}if(st.k==='flank'){x.fl=st.t;P.g.position.set(W(st.at[0]),fl(st.at[0],st.at[1]),st.at[1])}
  if(st.k==='hold'){x.t=st.t;for(const k of st.vk||[])if(S[k])vhVehDmg32(S[k],1e5,'x',S[k].g.position.x,S[k].g.position.z)}
  if(st.k==='veh'&&S[st.v])vhVehDmg32(S[st.v],1e5,'x',0,0);if(st.alt)for(const g of S.guns||[])vhVehDmg32(g,1e5,'x',g.g.position.x,g.g.position.z);if(S.tk)vhVehDmg32(S.tk,1e5,'x',0,0);
  if(st.k==='cap'){S.cap[st.key||('c'+S.ph+S.si)]=999;P.g.position.set(W(st.at[0]),fl(st.at[0],st.at[1]),st.at[1])}
  else if(st.at&&st.k!=='work'&&st.k!=='flank')P.g.position.set(W(st.at[0]),fl(st.at[0],st.at[1]),st.at[1]);return S.cur===st?'pend':'adv'}}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(install,0));else setTimeout(install,0);
})();
