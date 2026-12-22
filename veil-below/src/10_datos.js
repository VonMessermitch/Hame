/* DATOS · objetos, compañeros, textos y equipo de campamento. Lugares nuevos: ver docs/VELO_1889_CANON.md ([propuesta]). */
'use strict';
const RAREZA = { comun: ['Común', '#b9b3a4'], raro: ['Raro', '#7fb3c9'], antiguo: ['Antiguo', '#8fc08a'], reliquia: ['Reliquia', '#e2b565'] };
const ESTADO = ['ruinoso', 'gastado', 'entero', 'bien conservado'];
/* c categoría · p peso kg · v valor en coronas · r rareza · m pieza 3D · e espacios · d descripción · o procedencia · prop propiedad */
const ITEMS = {
  espada_orun: { n: 'Espada de la Guardia de Orun', c: 'Arma', p: 1.9, v: 95, r: 'antiguo', m: 'espada', e: 2, arma: 'espada', d: 'Hoja corta de acero gris con guarda de bronce verde. Todavía corta papel.', o: 'Necrópolis de Hal-Draun' },
  hacha_mina: { n: 'Hacha de entibador', c: 'Arma', p: 2.4, v: 18, r: 'comun', m: 'hacha', e: 2, arma: 'hacha', d: 'Mango de fresno y cabeza forjada. Sirve para puntales y para lo demás.', o: 'Mina Santa Alda' },
  hacha_drun: { n: 'Hacha de paso drunvak', c: 'Arma', p: 3.6, v: 70, r: 'raro', m: 'hacha_drun', e: 2, arma: 'hacha_drun', d: 'Los nudos del mango cuentan generaciones. Hay once.', o: 'Clan de la Galería Honda' },
  martillo_tono: { n: 'Martillo de tono', c: 'Arma', p: 3.9, v: 85, r: 'raro', m: 'martillo', e: 2, arma: 'martillo', d: 'Los drunvak trabajan la aetherita por vibración. Contra la piedra animada no hay nada mejor.', o: 'Clan de la Galería Honda', prop: 'Quiebra constructos' },
  lanza_guardia: { n: 'Lanza de la Guardia', c: 'Arma', p: 2.8, v: 80, r: 'antiguo', m: 'lanza', e: 3, arma: 'lanza', d: 'Asta de bronce de una pieza. Mantiene lejos lo que conviene tener lejos.', o: 'Nave del Eco' },
  ballesta: { n: 'Ballesta seklag', c: 'Arma', p: 2.7, v: 60, r: 'raro', m: 'ballesta', e: 2, arma: 'ballesta', d: 'Silenciosa. Bajo tierra, eso vale más que la pólvora.', o: 'Clanes del monte' },
  revolver: { n: 'Revólver de ordenanza', c: 'Arma', p: .8, v: 60, r: 'raro', m: 'revolver', e: 1, arma: 'revolver', d: 'Siete tiros, y se carga de a uno. Cuesta más hacerlo a oscuras.', o: 'Oficina de la compañía' },
  mannlicher: { n: 'Fusil Mannlicher', c: 'Arma', p: 3.8, v: 95, r: 'raro', m: 'mannlicher', e: 3, arma: 'mannlicher', d: 'Cerrojo recto y peine de cinco. Atraviesa a dos y despierta a veinte.', o: 'Armería del Paso Norte' },
  sten: { n: 'Arma sin año', c: 'Arma', p: 3.2, v: 180, r: 'reliquia', m: 'sten', e: 2, arma: 'sten', d: 'Chapa estampada y un número de serie que ninguna fábrica reconoce. En el tubo dice STEN.', o: 'Al pie de una grieta del Velo', prop: 'La Grieta la trajo de otra parte' },
  pistola: { n: 'Pistola de chispa drunvak', c: 'Arma', p: 1.5, v: 55, r: 'raro', m: 'pistola', e: 1, arma: 'pistola', d: 'Un tiro. El eco dura mucho más que el tiro.', o: 'Clan de la Galería Honda' },
  escudo: { n: 'Escudo de anillos', c: 'Escudo', p: 3.4, v: 75, r: 'antiguo', m: 'escudo', e: 2, d: 'Bronce repujado con anillos concéntricos. Con él la luz va en el cinto.', o: 'Necrópolis de Hal-Draun', prop: 'Bloquea mejor y cansa menos' },
  peto: { n: 'Peto de cuero y bronce', c: 'Armadura', p: 6.5, v: 90, r: 'antiguo', m: 'saco', e: 3, d: 'Escamas cosidas con hilo de cobre. El hilo es nuevo: alguien lo estuvo usando.', o: 'Osario', prop: 'Reduce el daño un 20 %' },
  palanca: { n: 'Palanca de hierro', c: 'Herramienta', p: 2.2, v: 8, r: 'comun', m: 'pico', e: 1, d: 'Abre cofres trabados y puertas tercas sin hacer tanto ruido.', o: 'Campamento' },
  cuerda: { n: 'Cuerda de cáñamo, 30 m', c: 'Herramienta', p: 3.0, v: 12, r: 'comun', m: 'cuerda', e: 2, d: 'Permite subir por la Chimenea, si no se carga demasiado.', o: 'Campamento' },
  manivela: { n: 'Manivela de dresina', c: 'Herramienta', p: 2.6, v: 10, r: 'comun', m: 'pico', e: 1, d: 'Pieza que falta en la dresina del túnel ferroviario.', o: 'Línea del Paso Norte', prop: 'Pone en marcha la dresina' },
  aceite: { n: 'Lata de aceite', c: 'Provisión', p: .7, v: 5, r: 'comun', m: 'cantimplora', e: 1, uso: 'aceite', d: 'Aceite de colza para el farol.', o: 'Campamento' },
  venda: { n: 'Vendas limpias', c: 'Provisión', p: .2, v: 6, r: 'comun', m: 'saco', e: 1, uso: 'venda', d: 'Hilo hervido. El doctor Kesst dice que con eso alcanza casi siempre.', o: 'Campamento' },
  bengala: { n: 'Bengala de magnesio', c: 'Provisión', p: .4, v: 14, r: 'comun', m: 'bengala', e: 1, uso: 'bengala', d: 'Doce segundos de día. Ciega a los ojos de la hondura.', o: 'Campamento' },
  racion: { n: 'Ración de campaña', c: 'Provisión', p: .5, v: 4, r: 'comun', m: 'saco', e: 1, uso: 'racion', d: 'Pan duro, tocino y un terrón de azúcar. Calma los nervios del grupo.', o: 'Campamento' },
  mineral: { n: 'Mineral de hierro rico', c: 'Material', p: 4.5, v: 14, r: 'comun', m: 'piedra', e: 1, d: 'Lo que la compañía cree que vinimos a buscar.', o: 'Mina Santa Alda' },
  cobre: { n: 'Lingote de cobre antiguo', c: 'Material', p: 3.2, v: 26, r: 'comun', m: 'lingote', e: 1, d: 'Tiene un sello de anillos que ningún fundidor reconoce.', o: 'Hal-Draun' },
  aetherita: { n: 'Aetherita en bruto', c: 'Mineral', p: 1.6, v: 88, r: 'raro', m: 'cristal_s', e: 1, d: '«Piedra fría». Zumba cuando otro cristal zumba.', o: 'Caverna Pálida', prop: 'Inquieta la Grieta' },
  aetherita_g: { n: 'Aetherita clara', c: 'Mineral', p: 2.4, v: 150, r: 'antiguo', m: 'cristal_s', e: 1, d: 'Sin impurezas. Una galería con esto vale más que una capital de provincia.', o: 'Caverna Pálida', prop: 'Inquieta la Grieta' },
  hongo_seco: { n: 'Sombrero de pálida', c: 'Alquimia', p: .3, v: 18, r: 'comun', m: 'hongo_s', e: 1, d: 'Los drunvak lo cultivan. Seco, calma el temblor de la fiebre azul.', o: 'Caverna Pálida' },
  sales: { n: 'Frasco de sales azules', c: 'Alquimia', p: .5, v: 34, r: 'raro', m: 'frasco', e: 1, d: 'Se separan solas en anillos.', o: 'Archivo de Piedra' },
  monedas_o: { n: 'Bolsa de coronas de plata', c: 'Monedas', p: .8, v: 40, r: 'comun', m: 'saco', e: 1, d: 'Paga adelantada de la expedición Rezek. Nadie llegó a gastarla.', o: 'Expedición Rezek, 1887' },
  monedas_a: { n: 'Discos de Orun', c: 'Monedas', p: 1.2, v: 72, r: 'antiguo', m: 'discos', e: 1, d: 'Sin rostro ni valor grabado: sólo anillos. Quizá nunca fueron dinero.', o: 'Hal-Draun' },
  diario: { n: 'Diario de Anton Rezek', c: 'Documento', p: .4, v: 60, r: 'raro', m: 'tomo', e: 1, d: '«No cavamos hacia ellos. Cavamos hacia lo que ellos vigilan.»', o: 'Expedición Rezek, 1887' },
  plano: { n: 'Plano del ferrocarril interior', c: 'Documento', p: .2, v: 32, r: 'comun', m: 'papel', e: 1, d: 'La línea del Paso Norte tiene una estación que no figura en ningún horario.', o: 'Línea del Paso Norte' },
  tomo: { n: 'Libro de los que bajan', c: 'Libro', p: 1.8, v: 110, r: 'antiguo', m: 'tomo', e: 1, d: 'Nombres. Sólo nombres, en cuatro manos distintas. La última lista está en blanco.', o: 'Archivo de Piedra' },
  tomo2: { n: 'Tratado de la vibración justa', c: 'Libro', p: 1.7, v: 96, r: 'antiguo', m: 'tomo', e: 1, d: 'Tobias tradujo una línea: «lo que canta debajo se calma si se le contesta».', o: 'Archivo de Piedra' },
  urna: { n: 'Urna de cenizas sellada', c: 'Ritual', p: 5.2, v: 84, r: 'antiguo', m: 'urna', e: 2, d: 'Las ondas talladas forman un nombre si se las recorre con el dedo.', o: 'Osario', prop: 'Llevársela ofende a los drunvak' },
  sonajero: { n: 'Cascabel de duelo', c: 'Ritual', p: .3, v: 36, r: 'raro', m: 'discos', e: 1, d: 'Se agita sin ruido en la cámara de los muertos.', o: 'Capilla de la Campana' },
  dados: { n: 'Dados de hueso', c: 'Colección', p: .1, v: 15, r: 'comun', m: 'discos', e: 1, d: 'Trucados. Casimir los reconoció.', o: 'Expedición Rezek, 1887' },
  mascara: { n: 'Máscara kirrik de chatarra', c: 'Colección', p: .9, v: 44, r: 'raro', m: 'lingote', e: 1, d: 'Hecha con una tapa de reloj, un estribo y mucho sentido del humor.', o: 'Banda del Tercer Derrumbe' },
  engranaje: { n: 'Pieza de máquina antigua', c: 'Artefacto', p: 2.8, v: 105, r: 'antiguo', m: 'engranaje', e: 1, d: 'Gira sola, muy despacio, siempre hacia el mismo lado.', o: 'Nave del Eco' },
  corona: { n: 'Corona del Regente mudo', c: 'Reliquia', p: 1.1, v: 260, r: 'reliquia', m: 'corona_s', e: 1, d: 'Cuatro puntas y un hueco para una quinta.', o: 'Sepulcro del Regente', prop: 'Despierta a la Guardia' },
  diapason: { n: 'Diapasón de Hal', c: 'Reliquia', p: 2.0, v: 320, r: 'reliquia', m: 'diapason', e: 1, d: 'Lo que Rezek vino a buscar. Vibra en una nota que se siente en los dientes.', o: 'Sepulcro del Regente', prop: 'Objetivo de la expedición' },
  sello_a: { n: 'Medio sello: anillos', c: 'Pieza antigua', p: .8, v: 45, r: 'antiguo', m: 'disco', e: 1, d: 'Encaja con otra mitad.', o: 'Archivo de Piedra', prop: 'Llave del Sepulcro' },
  sello_b: { n: 'Medio sello: ondas', c: 'Pieza antigua', p: .8, v: 45, r: 'antiguo', m: 'disco', e: 1, d: 'Encaja con otra mitad.', o: 'Capilla de la Campana', prop: 'Llave del Sepulcro' }
};
const TABLAS = {
  mina: ['mineral', 'cobre', 'aceite', 'venda', 'racion', 'dados'], campo: ['venda', 'aceite', 'bengala', 'monedas_o', 'dados', 'racion'],
  osario: ['monedas_a', 'cobre', 'sales', 'venda', 'sonajero'], capilla: ['sonajero', 'monedas_a', 'sales', 'cobre'],
  archivo: ['sales', 'tomo2', 'plano', 'engranaje', 'monedas_a'], nave: ['monedas_a', 'engranaje', 'cobre', 'venda'], palida: ['hongo_seco', 'aetherita', 'hongo_seco', 'sales'],
  estacion: ['aceite', 'bengala', 'plano', 'cobre', 'monedas_o'], kirrik: ['dados', 'mascara', 'cobre', 'aceite'], drunvak: ['hongo_seco', 'cobre', 'venda']
};
/* alc alcance · dl/dh daño liviano/pesado · vel segundos del golpe liviano · est resistencia · emp empuje · t tipo de daño */
const ARMAS = {
  espada: { n: 'Espada', alc: 2.1, dl: 24, dh: 46, vel: .46, est: 13, emp: 1.6, t: 'corte', pieza: 'espada', arco: 1.0 },
  hacha: { n: 'Hacha', alc: 1.9, dl: 27, dh: 56, vel: .58, est: 17, emp: 2.4, t: 'corte', pieza: 'hacha', arco: .8 },
  hacha_drun: { n: 'Hacha de paso', alc: 2.05, dl: 34, dh: 72, vel: .72, est: 21, emp: 3.4, t: 'corte', pieza: 'hacha_drun', arco: .95 },
  martillo: { n: 'Martillo', alc: 1.9, dl: 29, dh: 66, vel: .7, est: 20, emp: 4.6, t: 'golpe', pieza: 'martillo', arco: .75 },
  lanza: { n: 'Lanza', alc: 3.1, dl: 25, dh: 52, vel: .6, est: 15, emp: 2.2, t: 'punta', pieza: 'lanza', arco: .3 },
  /* tiro: cap carga · vel entre tiros · rec recarga (uno: de a un cartucho) · dos: ocupa las dos manos · disp dispersión · pat patada [atrás, arriba] · pasa: cuerpos que atraviesa · velo: cuánto inquieta a la Grieta */
  ballesta: { n: 'Ballesta', tiro: 1, dos: 1, cap: 1, dl: 62, vel: .3, rec: 2.3, t: 'punta', pieza: 'ballesta', ruido: 3, mun: 'virote', disp: .006, pat: [.7, .5] },
  pistola: { n: 'Pistola', tiro: 1, cap: 1, dl: 90, vel: .4, rec: 3.8, t: 'bala', pieza: 'pistola', ruido: 46, mun: 'bala', disp: .03, pat: [2.2, 5], emp: 3 },
  revolver: { n: 'Revólver', tiro: 1, cap: 7, dl: 40, vel: .36, rec: .52, uno: 1, t: 'bala', pieza: 'revolver', ruido: 38, mun: 'rev', disp: .02, pat: [1.7, 4], emp: 1.6, velo: 1.7 },
  mannlicher: { n: 'Mannlicher', tiro: 1, dos: 1, cap: 5, dl: 118, vel: 1.05, rec: 2.9, t: 'bala', pieza: 'mannlicher', ruido: 60, mun: 'fus', disp: .028, pat: [2.6, 4.6], emp: 4, pasa: 2, velo: 3, casq: 1 },
  sten: { n: 'Sten', tiro: 1, dos: 1, auto: 1, cap: 32, dl: 19, vel: .115, rec: 2.6, t: 'bala', pieza: 'sten', ruido: 36, mun: 'sub', disp: .034, pat: [.8, .95], emp: .7, velo: .55, casq: 1 }
};
const COMPAS = {
  marek: { n: 'Marek Dravn', of: 'Minero y zapador', glb: 'praga_kryger', alt: 1.8, tinte: 0xe8d8c0, gorro: 'brodie', arma: 'martillo', hp: 120, valor: .62, codicia: .35, voz: 'em_santa', vsp: .95, paga: 30,
    bio: 'Trabajó once años en Santa Alda. Su hermano entró con Rezek en 1887 y no volvió. No lo dice hasta que hace falta.', esp: 'Avisa de derrumbes y oye huecos detrás de las paredes. Pega fuerte contra la piedra.', rel: { casimir: -1, jan: 1 } },
  tobias: { n: 'Tobias Lenk', of: 'Erudito de ruinas', glb: 'praga_vetr', alt: 1.76, tinte: 0xd8d8e8, gorro: 'adrian_azul', arma: 'espada', hp: 80, valor: .45, codicia: .1, voz: 'em_alex', vsp: 1.05, paga: 25,
    bio: 'Expulsado del archivo de Zvon por copiar lo que no debía. Cree que Orun no enterraba a sus muertos: los guardaba.', esp: 'Lee las inscripciones completas y tasa mejor las piezas antiguas (+15 %). La Grieta lo fascina en vez de asustarlo.', rel: { jan: 1, casimir: -1 } },
  casimir: { n: 'Casimir Vohl', of: 'Mercenario', glb: 'praga_keller', alt: 1.88, tinte: 0xc8c0b0, gorro: 'stahlhelm', arma: 'hacha', hp: 140, valor: .82, codicia: .9, voz: 'em_santa', vsp: 1.08, paga: 45,
    bio: 'Sirvió en tres ejércitos y desertó de cuatro. Cobra por adelantado y cumple, que es más de lo que puede decir la compañía.', esp: 'El mejor en combate. Si la expedición sale sin nada de valor, no vuelve a firmar.', rel: { marek: -1, tobias: -1 } },
  jan: { n: 'Jan Kesst', of: 'Médico', glb: 'praga_kryger', alt: 1.74, tinte: 0xf4ecec, gorro: 'adrian', arma: 'espada', hp: 90, valor: .5, codicia: .15, voz: 'em_alex', vsp: .92, paga: 30,
    bio: 'Atendió la fiebre azul en los barrios mineros hasta que la compañía le pidió que cambiara los partes. Los cambió una vez.', esp: 'Cura al grupo cuando no hay enemigos cerca y levanta antes a los caídos.', rel: { marek: 1, tobias: 1 } }
};
const OTTO = { n: 'Otto Brenn', of: 'Superviviente de Rezek', glb: 'praga_vetr', alt: 1.76, tinte: 0xb0a898, gorro: '', arma: '', hp: 50, valor: .3, codicia: 0, voz: 'em_alex', vsp: .85, rel: {} };
const NOTAS = {
  aviso: ['Tablero de la mina', 'COMPAÑÍA MINERA DEL PASO NORTE. Turno suspendido hasta nuevo aviso. Quien oiga cantar la roca, que no conteste. — El capataz, primavera de 1887'],
  rezek1: ['Cuaderno de campamento, Rezek', 'Tercer día. La pared del fondo no es roca: es sillería sin argamasa. El capataz quiere volarla. Le expliqué que allá abajo la vibración despierta cosas. Se rio. Los trasgos del túnel, en cambio, dejaron de reírse y se fueron.'],
  rezek2: ['Hoja suelta, letra de Rezek', 'Los «orcos de mina» no nos atacaron. Nos advirtieron. Tres golpes en la roca: hasta acá. Bodo cruzó igual. Si alguien lee esto: dejen algo de valor en el suelo y bajen la luz. Entienden mejor que nosotros lo que es un peaje.'],
  rezek3: ['Última hoja de Rezek', 'La Grieta no crece por hambre. Crece porque la oímos. Cada disparo, cada portazo, cada grito. Los antiguos pusieron tres campanas de tono para contestarle. Alguien las dejó sonando. Si las callan, tendrán tiempo. No mucho.'],
  puerta: ['Dintel de los Cuatro Anillos', 'Quien tenga hambre, que coma. Quien tenga prisa, que espere. Quien tenga corona, que la deje en el suelo.'],
  osario: ['Muro del osario', 'Quien emigra con sus muertos no huye. Se lleva a casa.', 'Tobias: «Los trajeron de otra parte. Esta gente ya se estaba yendo de algún sitio.»'],
  capilla: ['Peana de la campana', 'Los de la hondura miden con el silencio.', 'Tobias: «La campana no llama a nadie. Responde. Mientras vibra, la Grieta la oye. Hay que detenerla con la mano.»'],
  archivo: ['Mesa del archivista', 'De la cuarta no hay nombre. Está escrita antes de ser fundada.', 'Tobias: «La cuarta corona. En Zvon queman a quien pregunta… es una forma de decir.»'],
  nave: ['Friso de la Nave del Eco', 'Cuando llegaron a un lugar donde el eco volvía entero, dejaron allí a los que ya no podían volver.'],
  sepulcro: ['Losa del Regente', 'Aquí espera el que no quiso corona. Si oyes que respira, no es él.', 'Tobias: «Es la Grieta. Construyeron la tumba encima para taparla.»'],
  drunvak: ['Marcas en la barricada', 'Tres rayas y una mano abierta. Marek dice que significa: «hasta acá, o paguen».'],
  estacion: ['Orden de servicio, Línea del Paso Norte', 'Estación Interior 3. Queda prohibido al personal bajar del andén por el lado de la caverna. La manivela de la dresina se guarda en el archivo por orden del ingeniero. — Marzo de 1887'],
  fisura: ['Observación propia: una grieta menor', 'La roca no está rota: está separada. Por la rendija sale aire tibio con olor a aceite de máquina. Al pie suele haber cosas que nadie dejó ahí.', 'Tobias: «No las trae. Se le caen.»'],
  grieta: ['Observación propia: la Grieta', 'No es un agujero. Es un lugar donde la pared está demasiado delgada. Del otro lado hay luz, y algo que se detiene cuando uno se detiene.']
};
/* [quién, texto]: también se graban con voz (tools/voces.py) */
const VOCES = {
  marek_baja: 'Once años bajé por acá. Nunca me gustó el silencio de esta galería.', marek_hueco: 'Esperen. Ahí detrás suena a hueco. Y sopla aire.', marek_derrumbe: '¡La escalera se viene abajo! ¡Atrás!', marek_miedo: 'La roca está cantando. Mi hermano decía eso. Vámonos.', marek_campana: 'Se calló. ¿Oyen? Hasta el polvo se quedó quieto.',
  tobias_baja: 'Sillería ciclópea. Nadie ha entrado aquí en mil años. Salvo Rezek, claro.', tobias_grieta: 'Es hermosa. Un poco más. Déjenme mirarla un poco más.', tobias_estatua: 'No toquen a los guardianes. No estoy seguro de que sean estatuas.', tobias_miedo: 'Ya no reconozco los símbolos. Se están moviendo.', tobias_campana: 'Le contestó. La campana le contestó, y ahora las dos callan.',
  casimir_baja: 'Medio día, entrar, cobrar y salir. Eso dice el contrato.', casimir_tesoro: 'Ahora sí. Esto ya paga la bajada.', casimir_orcos: 'Orcos de mina. Si golpean la roca, avisan. No den un paso más.', casimir_miedo: 'Me pagan por pelear con cosas que sangran. Yo doy la vuelta.', casimir_combate: '¡A mi lado! ¡De frente a ellos!',
  jan_baja: 'Si alguien siente un zumbido en los dientes, me lo dice. En serio.', jan_cura: 'Quieto. Aprieta aquí y respira.', jan_herido: '¡Hay un herido! ¡Cúbranme!', jan_miedo: 'Tenemos el pulso acelerado, todos al mismo ritmo. No es normal. Subamos.', jan_restos: 'Dos años muertos. Y la tinta de esta hoja está fresca.',
  otto_libre: 'Creí que era una voz de ellas. ¿De verdad vinieron?', otto_aviso: 'No corran por el puente. Lo que vive abajo siente los pasos.', capataz: 'Torno listo. Cuando toquen la campana de subida, tardo un rato en traerlos. No me hagan esperar.', capataz_sube: '¡Los tengo! ¡Suban a la jaula!'
};
const TIENDA = [['aceite', 8], ['venda', 10], ['bengala', 20], ['racion', 6], ['cuerda', 22], ['palanca', 14], ['virote', 3], ['bala', 6], ['rev', 9], ['fus', 12], ['sub', 16], ['revolver', 45], ['mannlicher', 80]];
/* munición: nombre en la tienda, cuántas trae la compra, para qué arma */
const MUNICION = { virote: ['Virotes (4)', 4, 'Para la ballesta'], bala: ['Bala y pólvora (2)', 2, 'Para la pistola de chispa'], rev: ['Cartuchos de revólver (14)', 14, 'Para el revólver'], fus: ['Peines de Mannlicher (10 tiros)', 10, 'Para el fusil'], sub: ['Cartuchos raros (32)', 32, 'Para el arma sin año. El armero no pregunta'] };
const MUN0 = () => ({ virote: 0, bala: 0, rev: 0, fus: 0, sub: 0 });
