/* LA GUERRA DE LOS ANDES Y EL PACÍFICO · datos de la tercera campaña: quién habla, diálogos y misiones. Se suma a las tablas de 10 y 12; no reemplaza nada.
   La guerra, los personajes, los buques y las órdenes son ficticios (docs/andes/HISTORICAL_RESEARCH.md separa lo verificado de lo inventado). */
'use strict';
Object.assign(QUIEN, {
  bazan: ['Bazán', 'em_alex', 1.03, 1.12], lezica: ['Contramaestre Lezica', 'em_santa', 1.08, .88], guardia: ['Oficial de guardia', 'em_alex', 1, .9], vigia: ['Vigía', 'em_alex', 1.12, 1.16], megaf: ['Megáfono', 'em_santa', 1.02, .95, 1],
  ferreyraJ: ['Teniente Ferreyra', 'em_alex', .98, .97], soria: ['Sargento Soria', 'em_santa', .94, .87], mateo: ['Cabo Mateo Ledesma', 'em_alex', .98, 1.08], valdivia: ['Subteniente Valdivia', 'em_alex', .97, 1.02], mella: ['Cabo Mella, telegrafista', 'em_santa', 1.02, 1.1]
});
Object.assign(VOCES, {
  /* I · La última navegación */
  x1a: ['bazan', 'Nico. ¿Estás despierto? Yo tampoco pude.'], x1b: ['bazan', 'Le escribo a mi vieja desde que salimos de Puerto Belgrano. Nunca sé cómo terminar la carta.'], x1c: ['bazan', 'Vos que leíste más, después me ayudás con el final. Cuando pare esto.'],
  x1d: ['soria', 'Respire hondo, Mateo. Mire un punto fijo.'], x1e: ['mateo', 'En Corrientes el agua se queda quieta, mi sargento.'], x1f: ['ferreyraJ', 'Marinero, ¿cuánto falta para Río Gallegos?'], x1g: ['bazan', 'Un día y medio, mi teniente. Si el mar quiere.'],
  x1h: ['megaf', '¡Trozo de maniobra, a cubierta! ¡Todo el trozo a cubierta!'], x1i: ['bazan', 'Vamos, Nico. Y agarrate, que esta noche el barco no perdona.'],
  x1j: ['lezica', '¡Escuchen! ¡Cuando grite mar, se agachan y se agarran! ¡El que quede parado se va por la borda!'], x1k: ['lezica', '¡Mar!'], x1k2: ['lezica', '¡Viene otra! ¡Abajo!'],
  x1l: ['lezica', '¡Vera, la manga de babor traga agua! ¡Gírela!'], x1m: ['bazan', '¡Se suelta el bote, Nico! ¡Ayudame con el cabo!'], x1n: ['lezica', '¡Los cajones de proa están corriendo! ¡Trínquelos!'],
  x1o: ['lezica', '¡Se abrió la escotilla dos! ¡Hay soldados abajo!'], x1q: ['soria', '¡Cierren! ¡Cierren, por Dios, que entra el mar!'], x1p: ['bazan', '¡Nico! ¡Nico, la mano!'], x1r: ['lezica', '¡Hombre al agua! ¡Hombre al agua por babor!'], x1s: ['lezica', 'No se ve nada. Con este mar no se ve nada.'],
  x1t: ['guardia', 'Mi telegrafista de máquinas se quebró el brazo. Póngase en el telégrafo, marinero.'], x1u: ['guardia', 'No puedo virar a buscarlo. Si me atravieso a la ola, nos hundimos todos.'], x1v: ['vigia', '¡Buque por la proa! ¡Es el San Julián, está atravesado!'], x1w: ['guardia', '¡Atrás toda! ¡Toque atrás toda!'],
  x1x: ['guardia', 'Perdió el timón. El destructor se queda con él. Nosotros seguimos solos.'], x1y: ['guardia', 'Avante media. Y anote en el libro: marinero Ramón Bazán, dos cuarenta de la mañana.'],
  x2a: ['soria', 'Las cosas de su compañero están ahí. Nadie las tocó.'], x2b: ['bazan', 'Querida vieja: acá el mar es gris, no como el río. Estoy bien, como bien, y tengo un amigo que lee mucho. No te asustes si tardo en escribir. Cuando vuelva, vamos a'],
  x2c: ['ferreyraJ', 'No terminó la frase.'], x2d: ['ferreyraJ', 'Puede mandarla así, o puede escribirle un final. Yo todavía no sé qué es peor.'], x2e: ['soria', 'Mi madre no sabe leer. Las cartas se las lee el cura, despacio.'],
  x2f: ['vigia', '¡Mina a la deriva! ¡A proa, por estribor!'], x2g: ['guardia', '¡Paren las máquinas! Marinero, agarre ese fusil. Apunte a los cuernos.'], x2h: ['guardia', 'Bien tirado. Estaba cortada del fondeo. Alguien minó estas aguas.'],
  x2i: ['vigia', 'Siluetas al sudoeste. Dos. No, tres.'], x2j: ['ferreyraJ', '¿Son nuestros?'], x2k: ['guardia', 'No, teniente. Son chilenos.'], x2l: ['guardia', 'Que nadie toque un arma. Si ellos no tiran, nosotros no tiramos.'], x2m: ['mateo', 'Nos están mirando.'], x2n: ['soria', 'Y nosotros a ellos, Mateo.'],
  x2o: ['mella', 'Mi subteniente, el transporte argentino mandó un telegrama corto. Un nombre y una hora. Nada más.'], x2p: ['valdivia', '¿En clave?'], x2q: ['mella', 'En claro. Es un muerto, mi subteniente. Anoche perdieron un hombre.'], x2r: ['valdivia', 'Anótelo igual, cabo. Con el nombre completo.'], x2s: ['mella', '¿Y al comando qué le informo?'], x2t: ['valdivia', 'Que los vimos. Y que ellos nos vieron.']
});
CAMPS.andes = { t: 'La guerra de los Andes', s: 'Donde termina la tierra, comienza la guerra. Argentina y Chile, 1938. Historia ficticia, primer capítulo.' };
const AND0 = CAPS.length;
CAPS.push({ c: 'andes', id: 'a1', t: 'Misión I', h: '02:10', n: 'La última navegación', d: 'Atlántico Sur, a la altura de Santa Cruz', p: 'Marinero Nicolás Vera', sec: ['Atender a los soldados mareados', 'Que el mar no te arrastre ni una vez', 'Hundir la mina con cinco tiros o menos'] });
