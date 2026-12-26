/* COLONIA_1938_ANIMATION_LIBRARY · fichas de animación con nombre propio, fuera de la misión: cualquier capítulo las usa con animCol(e, 'landing_recovery', { ...opciones de hacer() }).
   No duplica capturas: cada ficha apunta a una que ya está en el juego (40d_tomas.js, 38b, 44_blancas.js) y le agrega lo que hace falta para elegirla. «duracion», «cuadros» y «validada» salen
   de la captura cargada, así que la ficha no puede mentir sobre algo que falta.
   tipo: toma = captura de cuerpo entero · acto = tarea con objeto en las manos · gesto = brazos sobre la postura · pose = la arma el código (docs/ANIMACIONES_COLONIA.md) */
'use strict';
const COLONIA_1938_ANIMATION_LIBRARY = (() => {
  const L = {}, F = (id, nombre, tipo, usa, cat, etq, o) => { L[id] = Object.assign({ id, nombre, tipo, usa, categoria: cat, etiquetas: etq.split(' '), esqueleto: 'comun-63', interpolacion: 'slerp por cuadro', raiz: 0, bucle: 0, eventos: [], lod: 'completa a menos de 60 m; más lejos, a menor cadencia', estado: 'validada en el juego', fuente: 'biblioteca del juego' }, o); };
  F('plane_seated_idle', 'Sentado en el avión', 'pose', 'sent', 'transporte', 'avion espera', { bucle: 1, fuente: 'código (postura «sent»)' });
  F('harness_check', 'Revisión del correaje', 'toma', 'arregla', 'transporte', 'arnes manos', { eventos: [[.4, 'equipo']] });
  F('stand_up_transport', 'Ponerse de pie en la cabina', 'toma', 'se_para', 'transporte', 'avion');
  F('canopy_hang', 'Colgado de las cintas', 'pose', 'cuelga', 'descenso', 'paracaidas brazos', { bucle: 1, fuente: 'código (nueva)' });
  F('landing_recovery', 'Incorporarse después de caer', 'toma', 'se_incorpora', 'descenso', 'suelo', { raiz: 1 });
  F('disoriented_look', 'Mirar alrededor, desorientado', 'toma', 'q_mira_arriba', 'descenso', 'mirada');
  F('companion_call', 'Llamar a un compañero', 'gesto', 'sena_ami', 'senas', 'grupo'); F('regroup_signal', 'Señal de reunirse', 'gesto', 'conmigo', 'senas', 'grupo mando'); F('point_direction', 'Señalar una dirección', 'gesto', 'sena_adelante', 'senas', 'mando');
  F('map_inspection', 'Mirar el plano sobre la mesa', 'toma', 'apoyado_codo', 'mando', 'mapa mesa', { bucle: 1 });
  F('crouch_cautious', 'Avanzar agachado', 'toma', 'agachado_anda', 'sigilo', 'marcha', { bucle: 1, raiz: 1 }); F('wall_cover_transition', 'Pegarse a la pared', 'gesto', 'cub_alto_i', 'sigilo', 'cobertura');
  F('window_observe', 'Mirar por la ventana', 'acto', 'prismaticos', 'sigilo', 'observar', { bucle: 1 }); F('door_interaction', 'Golpear o abrir una puerta', 'toma', 'toca', 'uso', 'puerta', { eventos: [[.35, 'madera']] });
  F('look_up_aircraft', 'Mirar pasar un avión', 'toma', 'q_mira_arriba', 'escena', 'cielo'); F('exhausted_idle', 'Agotado, de pie', 'toma', 'sin_aire', 'reposo', 'cansancio', { bucle: 1 }); F('relief_reaction', 'Alivio', 'toma', 'q_abatido', 'escena', 'emocion', { bucle: 1 });
  F('officer_idle', 'Jefe en espera', 'toma', 'q_manos_atras', 'reposo', 'mando', { bucle: 1 }); F('guard_idle', 'Guardia en su puesto', 'toma', 'q_neutro', 'reposo', 'guardia', { bucle: 1 }); F('civilian_fear_reaction', 'Civil asustado', 'pose', 'manos', 'civiles', 'miedo', { bucle: 1, fuente: 'código (postura «manos»)' });
  F('wounded_recovery', 'Herido que se incorpora', 'toma', 'despierta_lento', 'heridos', 'suelo'); F('horse_idle', 'Caballo quieto', 'pose', 'caballo', 'animales', 'caballo', { bucle: 1, esqueleto: 'caballo', fuente: 'código (50_vehiculos y k_caballo)' }); F('equipment_adjustment', 'Acomodarse el equipo', 'toma', 'arregla', 'reposo', 'equipo');
  for (const k in L) { const f = L[k], c = () => f.tipo === 'toma' ? tomaDe(f.usa) : f.tipo === 'gesto' ? CN[hayC('fusil', f.usa)] : null; Object.defineProperties(f, { duracion: { enumerable: true, get: () => { const q = c(); return q ? +q.d.toFixed(2) : null; } }, cuadros: { enumerable: true, get: () => { const q = c(); return q ? q.n : null; } }, validada: { enumerable: true, get: () => f.tipo === 'pose' || f.tipo === 'acto' || !!c() } }); }
  return L;
})();
function animCol(e, id, o) { const f = COLONIA_1938_ANIMATION_LIBRARY[id]; if (!f || !f.validada) return null; if (e.modo === 'sent' && f.usa === 'arregla') { e.arn = 3.4; return e; } /* sentado: se repasa la hebilla sin pararse de golpe */ if (f.tipo === 'toma') return hacer(e, f.usa, Object.assign({ bucle: f.bucle, quieto: f.raiz ? 0 : 1 }, o)); if (f.tipo === 'gesto') { if (GESTO_COD[id] && (e.modo || !e.arma || e.sinArma || e.colgada)) return gestoCuerpo(e, GESTO_COD[id], o); gesto(e, f.usa); return e.gesto; } if (f.tipo === 'acto') return ponActo(e, f.usa, Object.assign({ mudo: 1 }, o)); if (f.usa === 'cuelga') return cuelga(e, o); e.modo = f.usa; if (id === 'civilian_fear_reaction') { e.mie = 1; e.mieT = 0; } return e; }
const GESTO_COD = { point_direction: 'senala', companion_call: 'llama', regroup_signal: 'reune' };
/* colgado del paracaídas: brazos arriba tomando las cintas, piernas juntas y flojas. La única postura que no existía */
function cuelga(e, o) { if (e.arma3 && !e.sinArma && !e.colgada) colgar(e); const s = CINE.actor(e, null, { r: 1, l: 1, R: [-.17, .46, .06], L: [.17, .46, .06], dR: .95, dL: .95, hx: .22, lean: .05 }); Object.assign(s, o); return s; }
