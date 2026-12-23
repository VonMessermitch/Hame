/* Ejemplo de lista para un avance: node tools/graba_cine.cjs --guion tools/guiones/ejemplo.js --hasta 14 --sal avance.mp4
   Cada entrada es una toma. «mapa» arma el escenario, «haz» pone actores, «corte» dice cómo se entra. */
[
  { mapa: () => GUION[0].mapa(0), plano: { de: [-75, 1.6, 285], a: [-71, 1.8, 281], mira: [-30, 8, 215], lente: 42, lente2: 36 }, rotulo: ['Río de la Plata', '18 de septiembre de 1938', 3], seg: 4 },
  { corte: 'negro', mapa: () => GUION[3].mapa(0), haz: () => { for (let i = 0; i < 4; i++) soldado('gua', -2.4 + i * 1.6, -110 + i % 2 * 1.4, { yaw: PI, arma: 'fusil', modo: 'quieto', inm: 1, siempre: 1 }); }, plano: { de: [-4.5, .9, -114], a: [4, 1.5, -114.5], mira: [0, 1.4, -109.5], lente: 40 }, seg: 4 },
  { corte: 'encadena', plano: { orbita: { c: [0, .2, -109.5], r: 4, r2: 3, a0: 2.6, a1: 3.6, y0: 1.5 }, mira: [0, 1.45, -109.5], lente: 34 }, vel: .5, voz: 'g17', seg: 1.5 },
  { corte: 'destello', plano: { de: [0, 7, -122], a: [0, 11, -128], mira: [0, 1, -105], lente: 50 }, rotulo: ['Operación Plata', '', 3], seg: 3 }
]
