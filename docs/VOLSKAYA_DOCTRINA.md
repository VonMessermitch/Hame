# Volskaya · Doctrina del combatiente [propuesta, aprobada por el autor el 2026-12-21]

Fuente: el «Manual del combatiente de Volskaya» que pasó el autor, fusionado con el canon que ya existe:
- el lema «Acero popular, resistencia en la línea y potencia de artillería»;
- escuadras de 5, refuerzos −20 % y sinergia ferroviaria y artillera (`LORE_FUSION_RTS.md`);
- montañeses de las Coronas, verde oliva, la guerra con Veyrn (Orvek 1921) y la frontera con Ghar-Mor (`AETHRION_BESTIARIO_BIBLIA_MILITAR.md` §13.5);
- la etnia ormí de la taiga (motor cognitivo).

## Estado e institución
- **Imperio de Volskaya.** Lema político: «El trono es del Emperador; el acero, del pueblo». La infantería sale de levas regionales: eso es el «acero popular».
- **Departamento Imperial de Instrucción de la Línea.** En la tropa le dicen «el Ostrog», por su sede, un ostrog de cúpulas doradas.
- **Manual:** *Cartilla del Combatiente de la Línea*, revisada en 1921 E. H. con lo aprendido en las trincheras de Orvek.

## Regiones de leva
Determinan el carácter de cada soldado.

| Región | Dónde | Carácter en combate |
|---|---|---|
| **Coronas** | Montañas del sur, ruinas de las Cuatro Coronas | Montañeses: buscan altura y roca, se fatigan menos en pendiente y son tercos en la defensa |
| **Taiga de Orm** | Norte, etnia ormí | Resisten el frío, son prudentes, tienen buen oído y son autónomos |
| **Llano de Ostrog** | Centro industrial | Disciplinados y ordenados en formación; rara vez rompen la línea |
| **Marcas de la Estepa** | Frontera con Ghar-Mor | Adaptables, con iniciativa y buenos exploradores; algo indisciplinados |

## Rangos
- **Leva:** recluta.
- **Lineal:** fusilero.
- **Curtido:** título de veterano, no rango.
- **Pentarca:** jefe de la escuadra de 5.
- **Decarca:** sargento de dos escuadras; releva al teniente.
- **Teniente:** jefe de sección; nombre ya usado en el juego.
- **Kentarca:** capitán de compañía.

## Nombres por región
- **Coronas:** Kovan, Moroz, Varsk, Dresk, Brann, Tolvek.
- **Orm:** Ivrin, Teska, Orvi, Saaren, Lyhko.
- **Llano:** Mirov, Evgen, Arkady, Ilya, Rostan, Velin.
- **Marcas:** Maric, Kasim, Yaruk, Temir, Ozden.

El curtido gana un apodo por algo que vivió, por ejemplo «Kovan el de Orvek» o «Teska Oído Fino».

## Las tres doctrinas propias
1. **Juramento de la Línea.**
   - La escuadra de 5 no se rompe fácil.
   - Si cae el teniente, toma el mando el decarca; si cae el pentarca, el curtido más antiguo toma la escuadra.
   - Los curtidos sostienen la moral de las levas cercanas.
2. **Paso de Corona.**
   - Los montañeses de las Coronas buscan altura y roca y pagan menos la pendiente y el frío.
   - Los de Orm oyen mejor.
3. **La Yunta.**
   - La ametralladora la sirven dos: el tirador y el cargador.
   - Hay cinta o cargador, cambio de cañón y viajes por munición.
   - Toma la lógica de dotación MG-15 de la capa v54 (FreeBuff), rehecha para el soldado procedural.

## Voces de ejemplo
- «¡Línea, firmes!»
- «¡Tomo la escuadra!»
- «¡Yunta, cinta!»
- «¡Sin peines!»
- «Movimiento en la roca, izquierda.»
- «¡Leva, conmigo!»

## Principios del manual que se aplican
1. **Disciplina, supervivencia, camaradería, iniciativa y resistencia.**
2. **Estados psicológicos:** sereno, alerta, nervioso, bajo fuego, asustado, resuelto, exhausto, desmoralizado y heroico.
3. **Cinco capacidades:** disciplina, experiencia, percepción, resistencia física y valor.
4. **Percepción imperfecta.** Se distingue entre:
   - enemigo confirmado;
   - movimiento sospechoso;
   - sonido sin identificar;
   - posición informada por un compañero;
   - dato viejo.
5. **Munición propia.**
   - El soldado ahorra cuando le queda poca, avisa, pide munición y cambia a la secundaria.
   - La carga a la bayoneta es excepcional: la condicionan la moral, la cohesión y la orden del mando.
6. **Mando jerárquico.**
   - Las órdenes tienen duración y una condición de fin.
   - La comunicación es de voz y de enlace; puede demorarse o perderse.
   - Sin órdenes, el soldado conserva la última orden válida.
7. **Tecnología de 1922.** Voz, silbato, enlace a pie y teléfono de campaña; nada moderno.

Fases del plan: I (infantería viva) y II (mando y escuadras) en curso; III (simulación humana) y IV (guerra dinámica), pendientes.

## Sección técnica · Fases I y II (implementación)

Módulo por facción: `window.DOCTRINA` (`recursos/doctrina/doctrina.js`, `doctrina_mando.js`) con los datos de Volskaya en `DOCTRINA.facciones.volskaya`; la doctrina de Veyrn entrará como `DOCTRINA.facciones.veyrn` sin tocar el núcleo. Adaptadores: `doctrina_campana.js` (AI33 enemigos de Volskaya y aliados A33) y `doctrina_cq.js` (bots de Battlefield, equipo 0). No hay segunda máquina de estados: el núcleo calcula una orden local `du.cmd` por soldado y los adaptadores la aplican sobre la IA táctica existente.

### Contrato de la Yunta (para MRAE)
Cada soldado de la Yunta expone `e.yunta`:

```
e.yunta = { rol: 'ametrallador'|'cargador', par: <entidad del compañero>,
            st: 'fuego'|'cinta'|'canon'|'busca'|'espera',
            calor: 0..12, cinta, reserva, juntos: bool }
```
- `fuego`: el ametrallador dispara. `cinta`: cambio de cinta (2,8 s; el ametrallador no dispara, agachado; el cargador la pone). `canon`: cambio de cañón al llegar `calor >= 10` (4 s; 1,8 veces más lento si el par no está a menos de 4,5 m). `busca`: el cargador va al depósito por cintas y vuelve. `espera`: pareja lista.
- Referencia de animación: `mgCrewUpd54` / `mgIdle54` en `v54/src/x_fiordo_v54.js` (solo lógica, no se copió código).
- Otros campos que se escriben cada decisión: `e.dc` (unidad de doctrina: ficha, rol, moral, orden, contactos), `e.dcMov` (`marcha`, `carrera`, `cauteloso`, `agachado`, `tendido`, `arrastre`, `retroceso`, `reorg`, `descanso`).

### Pedidos a MRAE (animación/estados)
No existen clips propios para `tendido`, `arrastre`, `retroceso` (caminar de espaldas mirando al frente), `descanso` (respiro en cuclillas/apoyado), cambio de cinta con el cargador, cambio de cañón y cargador acarreando cintas. Hoy la doctrina usa `agachado`, `avance_agachado`, `cuerpo_a_tierra`, `caminar`, `trotar`, `idle`, `ordenar`; PROCSOLD puede leer `e.dcMov` y `e.yunta.st` cuando estén los clips.

### Frases nuevas sin grabación
Salen como texto de radio con nombre y rango (`DOCTRINA.faltanAudio()` devuelve la lista completa, 77 frases): Yunta, munición, percepción, heridos, reagrupar, repliegue, mantener, apoyo, carga a la bayoneta, relevo (Juramento de la Línea), agotamiento y pérdida de enlace.

### LOD y presupuesto
Cada unidad se decide por intervalos (LOD0 cerca 0,22 s, LOD1 visible 0,6 s, LOD2 lejos 1,8 s; la escuadra decide cada 0,8/1,7/3,4 s), máximo 14 unidades por cuadro y 3,2 ms.
