# Reposos, camilla y traslado

Qué hacen los soldados cuando están quietos, y cómo se llevan a un herido. Los archivos son `src/41u_reposos.js`, `src/41y_camilla.js`, `src/41z_traslado.js` y los oficios de `src/44_blancas.js`.

## Reposos

La postura de base la sigue poniendo el clip (`41_clips.js`). `41u` le suma encima una variante corta por vez y el estado de ánimo. Cada hombre usa su propio azar (no gasta el del juego), no repite la última y no hace lo mismo que un compañero a menos de 7 m en los últimos 9 s.

| Situación | Cuándo | Qué puede hacer |
|---|---|---|
| Tranquilo, de pie | sin blanco ni tiros | cambia la pierna de apoyo, afloja el hombro o el cuello, estira una pierna, mira el piso, el cielo o atrás, se acomoda el casco o la correa, se seca la frente (calor), se frota (frío) o pisotea (nieve), baja la cabeza (lluvia), revisa el arma, cabecea (cansado o de noche), charla con el de al lado; el oficial mira el reloj |
| Maneras de llevar el arma | igual | culata al piso, cruzada al pecho, colgando adelante; cambia cada 24 a 50 s |
| Alerta | vio algo hace menos de 14 s | rodillas flexionadas, arma a media altura, barridos cortos, se congela a escuchar, se agazapa |
| Bajo fuego | según `e.sup` | encogido, hombros altos, respiración rápida, hunde la cabeza con cada tiro cercano, ojeadas, aprieta las manos. Entra enseguida y se va en unos 18 s |
| Agachado, cuerpo a tierra, cobertura baja y alta | igual, con y sin fuego | pasa el peso de rodilla, acomoda codos, dobla una pierna, apoya el mentón, espía por el borde |
| Sin arma | con fuego | se agacha y se cubre la cabeza con las manos |

Con blanco, al moverse o al recibir una orden, la variante se corta en una décima de segundo.

Los oficios (cavar, fumar, mate, prismáticos, bolsa al hombro, herido acostado) ya no repiten con reloj: el ciclo se estira y se encoge, y el que cava para a tomar aire.

**Apagar**: `REPOSO.on = 0` para todos; `e.quietoYa = 1` para uno. `REPOSO.lejos` (32 m) es hasta dónde se calcula; baja solo en calidad media y baja.

## Camilla

```js
const q = camilleros('arg', x, z, yaw, { arma: 'fusil', her: 'arg', piso: 0 });
q.ir(x, z, (q) => { /* llegaron y la apoyaron */ });
```

- `q.A` va adelante, `q.B` atrás, `q.W` es el herido. `q.fijo = 1` la deja donde está.
- `piso: 1`: empieza apoyada. `q.alza()` la levanta, `q.apoya(fn)` la baja donde está.
- `q.modo`: `'tranquilo'`, `'apurado'` o `null` (decide el fuego).
- **Tranquilo**: 1,42 m/s, espalda derecha, paso cruzado, de a ratos miran al herido. Parados cambian el puño y la pierna.
- **Apurado** (`sup` mayor que 0,35; vuelve tras 3 s de calma): 2,1 m/s, encorvados, la camilla baja y se sacude, el herido se agarra de las varas.
- **Cubrir** (`sup` mayor que 1,3): la apoyan, se tiran a los costados sobre él y siguen cuando afloja, o a los 6 s. Como mucho una vez cada 8 s. Con `q.modo = 'tranquilo'` no lo hacen.
- Si el destino queda atrás, primero dan la vuelta en el lugar.

Medidas en `CAMI`.

## Traslado de a uno

```js
const t = traslado(portador, herido, { modo: 'hombro', x, z, fn: (t) => {}, ritmo: 'tranquilo' });
t.suelta(); // lo baja donde está
```

| `modo` | Cómo | Velocidad tranquila / apurada |
|---|---|---|
| `'arrastre'` | de espaldas al camino, agachado, lo toma de las axilas; los talones rozan | 0,72 / 1,05 m/s |
| `'hombro'` | el herido camina rengo con el brazo sobre los hombros del otro | 0,8 / 1,3 m/s |
| `'acuestas'` | montado en la espalda. La mochila y el fusil del portador no se ven mientras dura | 1 / 1,65 m/s |

Sin `modo`: arrastre si hay fuego, hombro si no. Sin `ritmo` lo decide el fuego. Al llegar lo acuesta y llama a `fn`.

**En la IA**: el arrastre que ya existía (`45_ia.js`) llama a `trasladoIA`. Con enemigo a la vista o fuego se ve el arrastre; en calma, el hombro. Quién ayuda, cuándo, a qué velocidad (0,75 m/s) y hasta dónde siguen igual. `TRASL.on = 0` vuelve a lo anterior.

## Medir

`node tools/reposos_rig.cjs [casos] [--seg 40] [--salida a.json] [--contra b.json] [--costo]`
