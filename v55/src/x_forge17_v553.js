/* ===== v55.3 · x_forge17_v553 · AETHRION 3D FORGE v2 en el nivel 17 (Golfo de Hierro) =====
   Capa aditiva sobre v55.1. Usa el catálogo reutilizable recursos/forge/forge_kit.js (FORGEKIT):
     · Registra los 14 kits colocables en PIEZAS50 (id 'forge_<kit>') y los coloca con la API
       PIEZAS50 (crear → huella en obstB, quitar()).
     · Ubicaciones coherentes con el mapa (coordenadas locales del nivel, X17):
         I   Puesto de Karsk: puesto de mando contra la pared de la barraca (de cara al patio),
             puesto de munición en el patio, garita junto al portón, barricada detrás del portón.
         II  Barranco Sokol: puesto de socorro en la boca del bolsillo de la escuadra aislada.
         III Tres Cruces (×3, r3): línea de defensa completa, SIN nidos de MG (las casamatas ya
             tienen MG08 y el camino de la trinchera queda libre): 5 puestos de munición detrás
             del parados, 3 pozos AT junto a cada cañón, puesto de socorro, 15 caballos de frisa
             a los lados de cada paso de la alambrada (sin cerrar los pasos) y 3 tramos de
             alambrada en los flancos.
         IV  Estación Karsk: andén en la plataforma (extremo sur), bloqueo en el desvío este,
             andén junto a la carbonera, puesto de munición al norte del edificio.
         V   Drovna: andén en la plataforma de Drovna, puesto de munición junto al portón del
             taller, barricada en el hueco del cerco.
         V   Puerto: andamios en tierra junto a la cabecera de cada muelle (de cara al mar),
             grúa de muelle frente al portón del almacén.
         VI  Puente de Orlov: garita y puesto de munición en la cabecera sur; garita en la norte.
         VI  Orilla norte y campamento final: garita junto a la brecha de la alambrada, puesto de
             munición detrás de la alambrada (sin nido de MG: las casamatas ya tienen MG08),
             puesto de socorro en el campamento, puesto de mando en el puesto de reunión.
     · crate17: caja de munición FORGE al lado de cada caja del nivel (elige un costado libre
       de obstB; si no hay lugar, la omite y lo informa).
     · mkTruck13: kit veh_truck13 colgado del grupo del camión (espacio del vehículo).
   No toca IA, vida, esqueleto ni colisiones existentes. Todo en try/catch. */
(function(){
'use strict';
const W=window;
const FK=W.FORGEKIT,T=W.THREE;
if(!FK||!T||W.__FORGE17_V553__)return;
W.__FORGE17_V553__=true;

const R17={version:'2.2.0',build:'v55.3 r3',kits:0,tris:0,placed:[],choques:[],omitidas:[],errs:[],built:false,fuente:'FORGEKIT'};
FK.VER17=R17;
function err(where,e){R17.errs.push(where+': '+((e&&e.message)||e))}
function XL(){try{return typeof X17!=='undefined'?X17:160000}catch(e){return 160000}}
const OWN=[]; /* obstáculos creados por esta capa (para no chocar consigo misma) */

try{FK.registrar()}catch(e){err('registrar',e)}
function pieza(key){
  const PZ=W.PIEZAS50&&W.PIEZAS50.byId;
  return PZ&&PZ['forge_'+key]?PZ['forge_'+key]:null;
}

/* [kit, x local, z local, giro, y] — coordenadas locales del nivel 17 */
const PLAN=[
  /* I · Puesto de Karsk */
  ['f17_puesto_mando',43.8,17.2,Math.PI,0],
  ['f17_puesto_municion',36.9,13.2,-.2,0],
  ['f17_garita',24.3,2.6,.05,0],
  ['f17_barricada',38.6,3.4,.06,0],
  /* II · Barranco Sokol */
  ['f17_puesto_socorro',-16.0,-138.0,1.1,0],
  /* III · Las Tres Cruces (r3): línea de defensa. Sin nidos de MG (las casamatas ya tienen MG08;
     el camino de la trinchera, z=-241..-245, queda libre). Munición y socorro detrás del parados
     (z<=-247), pozos AT junto a cada cañón, caballos de frisa a los lados de cada paso de la
     alambrada (los pasos quedan libres) y alambrada en los flancos. */
  ['f17_puesto_municion',-76.2,-253.7,0,0],
  ['f17_puesto_municion',3.8,-258.7,0,0],
  ['f17_puesto_municion',73.8,-253.7,0,0],
  ['f17_puesto_municion',-96.0,-247.6,0,0],
  ['f17_puesto_municion',58.0,-247.6,0,0],
  ['f17_puesto_socorro',-38.0,-247.6,0,0],
  ['f17_pozo_at',-95.3,-236.4,1.45,0],
  ['f17_pozo_at',-15.3,-236.4,1.45,0],
  ['f17_pozo_at',54.7,-236.4,1.45,0],
  ['f17_cheval_frise',-116.4,-225.8,0,0],
  ['f17_cheval_frise',-107.6,-225.8,0,0],
  ['f17_cheval_frise',-49.4,-225.8,0,0],
  ['f17_cheval_frise',-40.6,-225.8,0,0],
  ['f17_cheval_frise',-26.4,-225.8,0,0],
  ['f17_cheval_frise',-17.6,-225.8,0,0],
  ['f17_cheval_frise',25.6,-225.8,0,0],
  ['f17_cheval_frise',34.4,-225.8,0,0],
  ['f17_cheval_frise',89.6,-225.8,0,0],
  ['f17_cheval_frise',98.4,-225.8,0,0],
  ['f17_cheval_frise',-93.4,-225.8,0,0],
  ['f17_cheval_frise',-86.6,-225.8,0,0],
  ['f17_cheval_frise',-13.4,-225.8,0,0],
  ['f17_cheval_frise',56.6,-225.8,0,0],
  ['f17_cheval_frise',63.4,-225.8,0,0],
  ['f17_alambrada',-124.0,-224.5,0,0],
  ['f17_alambrada',106.0,-224.5,0,0],
  ['f17_alambrada',104.0,-233.0,1.5708,0],
  /* IV · Estación Karsk */
  ['f17_estacion',-24.5,-503.6,Math.PI,.97],
  ['f17_bloqueo_via',-12,-441.5,0,0],
  ['f17_estacion',16.8,-481.6,-.3,0],
  ['f17_puesto_municion',-35.4,-465.8,.15,0],
  /* V · Drovna */
  ['f17_estacion',-24.5,-661.4,Math.PI,.97],
  ['f17_puesto_municion',-36.3,-583.4,1.5708,0],
  ['f17_barricada',-62.0,-641.0,1.5708,0],
  /* V · Puerto de Karsk: tierra, junto a la cabecera de cada muelle y frente al almacén */
  ['f17_andamio',146.8,-625.4,1.5708,0],
  ['f17_andamio',146.8,-669.6,1.5708,0],
  ['f17_andamio',146.8,-711.4,1.5708,0],
  ['f17_carga_muelle',146.0,-634.6,1.0,0],
  /* VI · Puente de Orlov */
  ['f17_garita',-30.2,-752.2,.08,0],
  ['f17_puesto_municion',-9.4,-752.3,-.2,0],
  ['f17_garita',-23.6,-808.8,.1,0],
  /* VI · Orilla norte y campamento final */
  ['f17_garita',-6.8,-824.2,.1,0],
  ['f17_puesto_municion',-30.6,-832.6,.3,0],
  ['f17_puesto_socorro',-17.6,-927.4,.4,0],
  ['f17_puesto_mando',-8.5,-916.0,-.5,0]
];

/* coloca una pieza registrada en PIEZAS50 (o directamente con FORGEKIT si no hay catálogo) */
function placeKit(key,localX,z,ry,y){
  const X=XL()+localX;
  const p=pieza(key);
  if(!FK.libre(key,X,z,{ry:ry||0,y:y||0,ignorar:OWN}))R17.choques.push(key+'@'+localX+','+z);
  let r=null;
  if(p&&typeof p.crear==='function')r=p.crear(X,z,ry||0,{y:y||0});
  else r=FK.crear(key,X,z,{ry:ry||0,y:y||0});
  if(!r)return null;
  if(r.obs){const ro=Array.isArray(r.obs)?r.obs:[r.obs];for(const o of ro)OWN.push(o)}
  const t=FK.tris(key);
  R17.kits++;R17.tris+=t;
  R17.placed.push(key+'@'+localX+','+z);
  return r;
}

function forjarNivel17(){
  if(R17.built)return;
  R17.built=true;
  for(const it of PLAN){
    try{placeKit(it[0],it[1],it[2],it[3],it[4])}catch(e){err(it[0],e)}
  }
}

/* ------------------------------------------------------------ ganchos del nivel 17 */
/* cajas de munición propias del nivel (crate17): detalle FORGE en el primer costado libre */
try{
  if(typeof crate17==='function'){
    const _cr=crate17;
    const OFF=[[.78,.42,.15],[.78,-.42,-.15],[-.78,.42,-.15],[-.78,-.42,.15],[0,.72,.05],[0,-.72,.05],[.8,0,.05],[-.8,0,.05]];
    crate17=function(x,z){
      const r=_cr.apply(this,arguments);
      try{
        let put=false;
        for(const o of OFF){
          if(FK.libre('f17_caja_municion',XL()+(+x)+o[0],z+o[1],{ry:o[2],ignorar:OWN})){
            const m=FK.crear('f17_caja_municion',XL()+(+x)+o[0],z+o[1],{ry:o[2]});
            if(m){if(m.obs){const ro=Array.isArray(m.obs)?m.obs:[m.obs];for(const o of ro)OWN.push(o)}R17.kits++;R17.tris+=FK.tris('f17_caja_municion');R17.placed.push('f17_caja_municion@'+(+x)+','+z);put=true}
            break;
          }
        }
        if(!put)R17.omitidas.push('caja@'+(+x)+','+z);
      }catch(e){err('crate17',e)}
      return r;
    };
  }
}catch(e){err('hook crate17',e)}

/* camiones mkTruck13: kit FORGE colgado del grupo del vehículo (espacio local del camión) */
try{
  if(typeof mkTruck13==='function'){
    const _tr=mkTruck13;
    mkTruck13=function(){
      const g=_tr.apply(this,arguments);
      try{
        if(g&&g.isObject3D&&g.userData&&!g.userData.__fgT13){
          g.userData.__fgT13=1;
          const geo=FK.build('veh_truck13');
          if(geo){
            const m=new T.Mesh(geo,FK.mats().c);
            m.name='fg_veh_truck13';m.userData.forge=1;m.userData.forgeKit='veh_truck13';m.userData.forgeV=2;
            g.add(m);
            R17.kits++;R17.tris+=FK.tris('veh_truck13');
            R17.placed.push('veh_truck13');
          }
        }
      }catch(e){err('mkTruck13',e)}
      return g;
    };
  }
}catch(e){err('hook mkTruck13',e)}

/* el entorno del nivel 17 se arma en env17(): después de buildKarsk17 + props17 se coloca FORGE */
try{
  if(typeof env17==='function'){
    const _env=env17;
    let done=false;
    env17=function(){
      const r=_env.apply(this,arguments);
      if(!done){done=true;try{forjarNivel17()}catch(e){err('env17',e)}}
      return r;
    };
  }
}catch(e){err('hook env17',e)}

/* ------------------------------------------------------------ verificación */
FK.selfTest17=function(){
  const a=FK.selfTest();
  return {pass:a.pass,total:a.total,failed:a.failed,checks:a.checks,lines:a.lines};
};
FK.audit17=function(){
  let sceneForge=0,bad=0;
  try{
    scene.traverse(o=>{
      if(o.isMesh&&o.userData&&o.userData.forge===1&&o.userData.forgeV===2){
        sceneForge++;
        const P=o.geometry&&o.geometry.attributes&&o.geometry.attributes.position;
        if(P){for(let i=0;i<P.array.length;i+=97)if(!isFinite(P.array[i])){bad++;break}}
      }
    });
  }catch(e){}
  const PZ=W.PIEZAS50&&W.PIEZAS50.byId;
  const reg=FK.VER.piezas.length;
  const lines=[
    'AETHRION 3D FORGE · NIVEL 17 (build '+R17.build+', recursos FORGEKIT '+FK.version+')',
    'colocado: '+R17.built+' | piezas/kits FORGE nivel 17: '+R17.kits+' | tris: '+Math.round(R17.tris),
    'ubicaciones: '+R17.placed.length+' | choques con obstB: '+R17.choques.length+(R17.choques.length?' → '+R17.choques.join(' ; '):''),
    'cajas omitidas por falta de lugar: '+R17.omitidas.length+(R17.omitidas.length?' → '+R17.omitidas.join(' ; '):''),
    'kits en PIEZAS50: '+reg+' | mallas FORGE v2 en escena: '+sceneForge+' | NaN: '+bad,
    'errores nivel 17: '+R17.errs.length+(R17.errs.length?' → '+R17.errs.join(' ; '):'')
  ];
  return {ok:bad===0&&R17.errs.length===0&&R17.choques.length===0,lines:lines,value:{version:R17.version,build:R17.build,built:R17.built,kits:R17.kits,tris:Math.round(R17.tris),placed:R17.placed.slice(),choques:R17.choques.slice(),omitidas:R17.omitidas.slice(),piezas50:reg,sceneForge:sceneForge,bad:bad,errs:R17.errs.slice()}};
};

/* consola: forge17 / forge17test / forge17kits */
try{
  const MC=W.MRAE&&W.MRAE.Console;
  if(MC&&typeof MC.exec==='function'&&!MC.__forge17Hook){
    const _ex=MC.exec;
    MC.exec=function(line){
      const s=String(line||'').trim(),cmd=s.split(/\s+/)[0].toLowerCase();
      if(cmd==='forge17'||cmd==='forgeaudit17'){const a=FK.audit17();return {ok:a.ok,lines:a.lines,value:a.value}}
      if(cmd==='forge17test'){const r=FK.selfTest17();return {ok:r.pass,lines:r.lines,value:r}}
      if(cmd==='forge17kits'){
        const ls=[];
        for(const k in FK.kits){const d=FK.kits[k];ls.push((d.esqueleto?'[vehículo] ':'[PIEZAS50 forge_'+k+'] ')+k+' · '+d.nombre+' · '+FK.tris(k)+' tris · huella '+(d.esqueleto?'—':(d.hw*2).toFixed(2)+'x'+(d.hd*2).toFixed(2)+' h '+d.h))}
        return {ok:true,lines:ls,value:FK.kits};
      }
      return _ex.apply(this,arguments);
    };
    MC.__forge17Hook=1;
  }
}catch(e){}
})();
