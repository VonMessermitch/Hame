/* KD · Operación Koruna IV «El Reino bajo la Corona» · DATOS
   Textos, diálogos, documentos, paleta, bus de eventos y tabla de sectores.
   Canon: Praga nunca granate; Eisenmark gris lucio 0x4f6272 + granate 0x7a1a24, sin águilas; Orun usa rojo desvaído/terracota. */
(function () {
  'use strict';
  window.KD = window.KD || {};
  var KD = window.KD;

  /* ---- bus de eventos ---- */
  var H = {};
  KD.on = function (ev, fn) { (H[ev] = H[ev] || []).push(fn); return fn; };
  KD.off = function (ev, fn) { var a = H[ev]; if (!a) return; var i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); };
  KD.emit = function (ev, data) { var a = H[ev]; if (!a) return; a.slice().forEach(function (f) { try { f(data); } catch (e) { console.warn('[KD] evento ' + ev, e); } }); };

  /* ---- paleta ---- */
  KD.PAL = {
    praga: { guerrera: 0x3e4a48, pantalon: 0x5e5c56, cuero: 0x3a2616, corona: 0xc8a030 },
    eis: { gris: 0x4f6272, granate: 0x7a1a24 },
    orun: { piedra: 0x6c6a66, oscura: 0x3a3a3c, negra: 0x1a1a1e, terracota: 0x8a5a44, mineral: 0x5a8ad0, ambar: 0xffa84a, hueso: 0xb8b0a0 },
    nieve: 0xdfe6ee, roca: 0x4a4a4e
  };

  /* ---- sectores: origen, rotación (0=N,1=E,2=S,3=O), largo a lo largo del avance (L) y ancho (A) ----
     El avance local es -z; la entrada está en local z=+L/2 y la salida en z=-L/2.
     La geografía sigue el plano de Kor-Draun: A al SO; B al NE; C centro-oeste; D noroeste; E lago centro-este;
     F sureste; G norte. */
  KD.SECT = [
    { id: 'pro', rot: 0, L: 80, A: 90 },
    { id: 'A', rot: 0, L: 200, A: 80 },
    { id: 'B', rot: 0, L: 110, A: 70 },
    { id: 'C', rot: 0, L: 250, A: 240 },
    { id: 'D', rot: 1, L: 150, A: 120 },
    { id: 'E', rot: 1, L: 170, A: 150 },
    { id: 'F', rot: 2, L: 110, A: 100 },
    { id: 'G', rot: 2, L: 170, A: 180 },
    { id: 'esc', rot: 1, L: 260, A: 30 }
  ];
  KD.START = [-330, 330];   /* entrada (sur) del campamento en el mundo */

  KD.NOMBRES = { pro: 'Campamento avanzado Koruna IV', A: 'La Boca de la Montaña', B: 'La Puerta de los Reyes', C: 'Los Barrios del Eco', D: 'La Guardia de Piedra', E: 'El Lago Negro', F: 'Los Sepulcros Reales', G: 'La Cámara del Origen', esc: 'La retirada' };
  KD.ALT = { pro: '2.850 m', A: '2.790 m', B: 'bajo la montaña', C: 'Primer nivel', D: 'Cuarteles', E: 'Quinto nivel', F: 'Sexto nivel', G: 'Séptimo nivel', esc: '' };

  /* ---- armas del jugador (docs/PRAGA_ARSENAL.md) ---- */
  KD.ARMAS = {
    rifle: { n: 'Praga vz.19', mag: 5, max: 5, reserve: 40, cd: 0.55, dmg: 48, reload: 2.2, fov: 4 },
    revolver: { n: 'Praga vz.20', mag: 8, max: 8, reserve: 24, cd: 0.28, dmg: 30, reload: 1.7, fov: 3 },
    bengalas: 2, granadas: 0,
    otros: ['Prismáticos Koruna vz.18', 'Pala vz.20', 'Granadas Vlk vz.20', 'Bayoneta vz.19']
  };

  /* ---- reparto ---- */
  KD.CAST = {
    jugador: 'Teniente Tomáš Kordek',
    keller: 'Sargento primero Keller', kryger: 'Cabo Kryger', vetr: 'Fusilero Vetr',
    slando: 'Capitán Slando', radio: 'RADIO', orun: 'VOZ ANTIGUA'
  };

  /* ---- diálogos: [quién, texto, segundos] ---- */
  KD.LINEAS = {
    pro1: [['Capitán Slando', 'Teniente Kordek. Orden sellada del Estado Mayor. Se abre al pie de la boca, no antes.', 4.5],
           ['Capitán Slando', 'Una patrulla de Eisenmark está a seis kilómetros. Si los oyen, no esperen refuerzos.', 4.5],
           ['Capitán Slando', 'Santa Vesna los cuide. Sección de Exploración Especial n.º 4: adelante.', 4]],
    pro2: [['RADIO', 'Koruna IV… aquí estación Hrad-Koruna… se corta… repita…', 3.5]],
    A1: [['Cabo Kryger', 'Estacas de escalada, mi teniente. Alguien subió antes que nosotros.', 3.5],
         ['Fusilero Vetr', 'Las huellas se pierden en la nieve. Y no vuelven.', 3.5]],
    A2: [['Sargento primero Keller', 'Ese arco no lo hizo ningún alpino. Cuatro figuras: un rey, un martillo, una mujer, algo con cara de hombre.', 5.5]],
    A3: [['Fusilero Vetr', 'Explorador de Eisenmark. Corte en la espalda y el fusil sin tocar. No lo mató una bala.', 5]],
    A4: [['Teniente Kordek', 'Abrimos la orden. Entramos.', 3]],
    B1: [['Cabo Kryger', 'Más de treinta metros de altura. San Ogmar, sostené el techo.', 4],
         ['Sargento primero Keller', 'Silencio. Hablen bajo y no corran: aquí abajo todo se oye.', 4]],
    B2: [['Fusilero Vetr', 'El mecanismo de la puerta, mi teniente. Está entreabierta.', 3.5]],
    B3: [['Sargento primero Keller', '¡Las estatuas se mueven! ¡Vigías!', 3]],
    B4: [['Cabo Kryger', '¡Se cierra la puerta! ¡Crucen ya!', 3]],
    C1: [['Teniente Kordek', 'Santa Vesna… es una ciudad entera.', 4],
         ['Cabo Kryger', 'Calles, balcones, canales. Y todo encendido de azul.', 4]],
    C2: [['Fusilero Vetr', 'El agua de la fuente sube. Sube, no cae.', 3.5]],
    C3: [['Sargento primero Keller', 'Recojan lo que haya. Mapas, diarios, lo que sea.', 3.5]],
    D1: [['Fusilero Vetr', 'Duermen de pie. Van de a dos. Oyen lo que pisamos.', 4]],
    D2: [['Teniente Kordek', 'Arrodillados ante un altar. No nos atacan. Guárdenlo en el cuaderno.', 4.5]],
    E1: [['Cabo Kryger', 'Una compuerta de bombeo. Dadme un minuto y la abro.', 3.5]],
    E2: [['Fusilero Vetr', '«No debemos permitir que los praguenses lleguen al séptimo nivel.» Esto es de ayer.', 5]],
    E3: [['Sargento primero Keller', '¡El agua se mueve! ¡Corran, corran!', 3]],
    E4: [['Cabo Kryger', 'Compuerta abierta. ¡Fuera de aquí!', 3]],
    F1: [['Teniente Kordek', 'Una necrópolis. Nadie pelea aquí: nadie guardó nada.', 4]],
    F2: [['Fusilero Vetr', 'Miles de placas con nombres. Hay niños, mi teniente.', 4.5]],
    F3: [['Teniente Kordek', 'No cayeron en una guerra. Los evacuaron cuando la resonancia empezó a fallar.', 5.5]],
    G1: [['Sargento primero Keller', 'Cuatro estatuas… y esa esfera. El Corazón de Orun.', 4.5]],
    G2: [['VOZ ANTIGUA', 'ORUN.', 3]],
    G3: [['Cabo Kryger', 'Las balas rebotan. ¡Apunten a las juntas!', 3.5]],
    G4: [['Sargento primero Keller', '¡Se derrumba! ¡Estamos separados! ¡Reúnanse!', 3.5]],
    G5: [['Teniente Kordek', 'Tenemos el Corazón. Retirada. A la superficie.', 3.5]],
    ESC1: [['Fusilero Vetr', 'Se encienden las luces. Una tras otra. Nos siguen.', 4]],
    ESC2: [['Sargento primero Keller', '¡Algo atravesó la pared! ¡Estoy atrapado!', 3.5]],
    ESC3: [['Teniente Kordek', 'Keller aguanta. Elegí: levantarlo yo (mantené E), ordenar a Kryger o cubrir con Vetr.', 6]],
    EPI1: [['Teniente Kordek', '19:35. Superficie despejada. Dos lunas: Auralis y Veyra.', 5]],
    EPI2: [['RADIO', 'Koruna IV… aquí estación Hrad-Koruna… ¿me escuchan?', 4]],
    EPI3: [['VOZ ANTIGUA', 'La cuarta corona… ha regresado.', 5]]
  };

  /* ---- documentos y cuaderno de Kordek ---- */
  KD.DOCS = {
    orden: { t: 'Orden sellada', x: 'Del Estado Mayor del Cuerpo Alpino de la Corona: entrar en el macizo de Kor-Draun, localizar el artefacto llamado Corazón de Orun, recuperarlo y llevarlo al archivo de Hrad-Koruna, en Praga. La patrulla de la Guardia de los Pasos (5.º Alpino) se perdió aquí en 1921.' },
    arco: { t: 'Arco de la Boca', x: 'Cuatro figuras talladas: un rey coronado, una figura con martillo, una mujer con un recipiente y una criatura de rostro humano.' },
    explorador: { t: 'Explorador de Eisenmark', x: 'Corte limpio en la espalda; fusil Ew-R9 intacto. Lo que lo mató no usó pólvora.' },
    relieve: { t: 'Relieve de la ciudad', x: 'En el piso de la Puerta de los Reyes, la ciudad en miniatura: siete niveles hacia abajo y, al fondo, una cámara circular.' },
    mapa: { t: 'Mapa incompleto', x: 'Plano de los Barrios del Eco. Faltan los niveles inferiores y la ruta al séptimo nivel. Alguien marcó una cruz en el lago.' },
    diario: { t: 'Diario de un arqueólogo praguense', x: '«No debemos seguir las luces. No son lámparas. Son señales.»' },
    placa: { t: 'Placa de Eisenmark', x: 'Placa de oficial de Eisenmark, gris lucio con borde granate. Sin nombre de unidad legible.' },
    altar: { t: 'Guardianes arrodillados', x: 'En una sala lateral de los cuarteles, una formación de guardianes arrodillados ante un altar. No atacan: custodian.' },
    nota: { t: 'Nota de Eisenmark', x: '«No debemos permitir que los praguenses lleguen al séptimo nivel.» Hallada en un explorador reciente junto al Lago Negro.' },
    placas: { t: 'Cámara de los nombres', x: 'Miles de placas con nombres, también de niños. La ciudad no cayó en una guerra: fue evacuada cuando la resonancia empezó a fallar.' },
    marca: { t: 'Marca que no recuerdo', x: 'Una marca de tiza de la escuadra que nadie recuerda haber hecho.' },
    corazon: { t: 'El Corazón de Orun', x: 'Esfera de metal y cristal oscuro, anillos que giran. Vinculada al Aether de las Cuatro Coronas y al Pacto de la Campana Silenciosa de 1881.' }
  };

  /* ---- finales ---- */
  KD.FINALES = {
    A: { t: 'FINAL A · Los cuatro regresan', x: 'Los cuatro vuelven con el artefacto. El archivo de Hrad-Koruna lo recibirá… y lo que duerme en la montaña, también.' },
    B: { t: 'FINAL B · El precio de Koruna', x: 'Un comando quedó atrás. Santa Vesna lo guarde; San Ogmar lo sostenga bajo la piedra.' },
    C: { t: 'FINAL C · La cuarta corona', x: 'Escapan sin el artefacto, pero activaron la red. En la montaña se encienden ventanas.' }
  };

  /* ---- objetivos por fase ---- */
  KD.OBJ = {
    pro: 'Hablá con el capitán Slando',
    A: 'Subí la pendiente hasta el arco de la Boca de la Montaña',
    A2: 'Examiná el cadáver del explorador de Eisenmark',
    B: 'Cruzá la Puerta de los Reyes. Hablá bajo.',
    B2: 'Tocá el mecanismo de la puerta [E]',
    B3: 'Sobreviví a los Vigías de Orun',
    B4: '¡Cruzá la puerta antes de que se cierre!',
    C: 'Recogé los tres documentos de los Barrios del Eco (%n/3)',
    C2: 'Seguí hacia los cuarteles de la Guardia de Piedra',
    D: 'Cruzá los cuarteles sin hacer ruido',
    E: 'Cruzá el puente hasta la compuerta de bombeo',
    E2: 'Activá la compuerta con el zapador [E] y escapá',
    F: 'Atravesá los Sepulcros Reales',
    G: 'Acercate al Corazón de Orun',
    G2: 'Sobreviví al Mariscal sin Rostro (las juntas son vulnerables)',
    G3: 'Reuní a la escuadra',
    G4: 'Retirada: salí de la cámara',
    esc: 'Corré a la superficie',
    esc2: 'Auxiliá a Keller (mantené E, ordená a Kryger o cubrí)',
    epi: 'Superficie despejada'
  };

  /* ---- puntos de control ---- */
  KD.CPS = [
    { id: 'pro', n: 'Prólogo · campamento Koruna IV' },
    { id: 'A', n: 'A · La Boca de la Montaña' },
    { id: 'B', n: 'B · La Puerta de los Reyes' },
    { id: 'C', n: 'C · Los Barrios del Eco' },
    { id: 'D', n: 'D · La Guardia de Piedra' },
    { id: 'E', n: 'E · El Lago Negro' },
    { id: 'F', n: 'F · Los Sepulcros Reales' },
    { id: 'G', n: 'G · La Cámara del Origen' },
    { id: 'esc', n: 'Retirada · la ciudad despierta' }
  ];

  /* ---- marcas de tiza de la escuadra (sector: [lx,lz,rot]) ---- */
  KD.TIZA = { B: [[8, 30], [-6, -20]], C: [[10, 100], [-30, 20], [40, -60]], D: [[0, 40], [20, -30]], E: [[-8, 60]], F: [[0, 30]] };
})();
