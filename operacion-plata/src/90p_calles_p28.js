/* CALLES DEL P-28 · puestos de tiro, relevos y repliegues escalonados de los capítulos III, IV, V y VII. No toca el guion:
   solo da vías nuevas a los carros que van solos, para que 53b tenga por dónde maniobrar. Un punto a menos de 18 m
   a la espalda se toma marcha atrás solo (52d), con el frente puesto en el peligro y sin apagar la IA como hace 'r'. */
'use strict';
const callesVa = (v) => v.hp > 0 && v.est === 'ok' && !v.fuera;
/* lleva un carro punto por punto y espera a que llegue (con tope, para no colgar nada) */
function* callesLleva(v, ruta, o) {
  if (o && !o.on || !callesVa(v)) return; v.via = ruta; const via = v.via, t = RELOJ; yield 0;
  yield () => o && !o.on || v.via !== via || !callesVa(v) || v.vi >= via.length || RELOJ - t > 9 + via.length * 6;
}
/* un carro va rotando entre puestos, con una pausa en cada uno; devuelve la llave para cortarlo */
function callesRelevo(v, puestos, pausa) {
  const o = { on: 1 }; v.frena = 0; lateral((function* () { for (let i = 0; o.on && callesVa(v); i++) { yield* callesLleva(v, [puestos[i % puestos.length]], o); if (!o.on) break; yield ra(pausa * .8, pausa * 1.2); } })()); return o;
}
/* dos carros se repliegan por saltos: mientras uno anda, el otro cubre parado */
function callesEscalon(a, ra_, b, rb, espera) {
  const o = { on: 1 }; a.frena = b.frena = 0; lateral((function* () { if (espera) yield espera; for (let i = 0; i < Math.max(ra_.length, rb.length); i++) { if (ra_[i]) yield* callesLleva(a, ra_[i], o); yield 1; if (rb[i]) yield* callesLleva(b, rb[i], o); yield 1; } })()); return o;
}
/* bolsas de arena y un cajón de granadas: desde ahí se le puede tirar a un blindado a cubierto */
const callesParapeto = (O, x, z, ry) => O.mod('r_bolsas', x, 0, z, ry, .8, { col: 1, cub: 1 });
function callesGranadas(x, z) {
  const c = modelo('cajas'); c.position.set(x, suelo(x, z), z); c.scale.setScalar(.45); MUN.g.add(c);
  uso(x, z, 1.8, 'Tomar granadas', () => { JUG.gran = Math.max(JUG.gran, 2); SON.ui('equipo', .6); }, { dura: .8 });
}
