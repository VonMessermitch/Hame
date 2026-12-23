# Recursos

## Reutilizado del proyecto
Destructor, motor de mar y cielo, soldados argentinos, fusiles, animaciones, escenas, voces y banco de sonidos.

## De la plancha de Tripo (ya generada)
Los cuatro soldados chilenos. No hubo más generaciones.

## De Sketchfab
Once modelos en uso en `assets/navio` (unos 15.000 triángulos en total) y dos guardados para más adelante. Autores y licencias en [`../CREDITOS_MODELOS.md`](../CREDITOS_MODELOS.md).

Se bajan con una credencial guardada en el entorno, no en el repositorio. `tools/navio.py` los reduce y junta en una sola textura.

## Hecho por código
Cubierta, sollado, puente, mina, bandera chilena, lluvia y oleaje.

## Reservado
- Locomotora DRB Baureihe 50: serie alemana de 1939, posterior a 1938. Para la misión 6 habría que retocarla o usar la locomotora propia.
- Bote de remos: misiones 2 y 3.

## Los 22 modelos nuevos en cada campaña
- **Plata:** Ford A y camión en la rambla, la ciudad y la plaza; en el puente, iglesia, depósito, alameda, matas, postes con cables, tejas caídas y cráteres; teléfonos, cama y estufa en el palacio; gaviotas en la playa.
- **Formosa:** Ford A, camión, iglesia y depósito en el pueblo; teléfonos, faroles, guitarras, cráteres y Madsen.
- **Andes 1:** gaviotas de día, farol y guitarra en el sollado, hamacas con huesos.
- **Andes 4:** pinos, choza, rocas, montañas, trineo, estufa, casamata y casi todo lo demás.

## Los 29 modelos originales
Lugares en `src/96_adornos.js` (tabla `DECO`) y qué baja cada misión en `PIDE`. Detalle por modelo en `docs/CREDITOS_MODELOS.md`. Descartados por la marca NoAI: Vintage Spotlight, Old Sea Mine, Flare Gun, Survival Tool Pack, HNoMS Skarv, Teist y la guitarra anterior.

## Los 17 modelos de la cuarta tanda
Lugares, animales y aviones en `src/97_vida_campo.js`; tranvías, faroles y edificio público, en los mapas.
- **Plata:** mortero, caballos de frisa y camillas en la playa; tranvías, faroles y edificio público en la ciudad y la plaza; ovejas, vacas y caballos ensillados en el puente.
- **Formosa:** vacas en los corrales, caballos, carretas, palmeras, perro que camina, carpinchos y yacarés en la orilla, rancho sobre pilotes; dos Potez 25 pasan en las misiones III y VI.
- **Andes 4:** puente de sogas transitable sobre el arroyo, al sur del refugio; caballos de frisa y una camilla.

## Pendiente: texturas de los modelos anteriores
El `.glb` que entrega Sketchfab trae las texturas achicadas a 1024. Las mallas están completas, pero 37 de los 60 modelos de las tandas anteriores tienen en el `.zip` texturas de 2048, 4096 u 8192: rocanieve, montana, trineo, estufa, roca, arboles, camion38, deposito, escombros, casamata, telefono, farol, cama, bateria150, paredon, chaleco, valvula, bomba, campana, faro, pesquero, orca, cajonmun, radio37, maquina, papeles, viaje, auto38, escritorio, acordeon, barril, bote, manguera, salvavidas, manipulador, valija, mercante.

## Misión 3
Nada nuevo bajado ni generado. Reutiliza faro, oveja, perro, pingüinos, foca, botes, catres, camión, sacos y camillas. Por código: cuerpo de mujer (a partir del civil del inventario, mismo esqueleto), ropa de Ríos y Elena, vendas, molino de viento, alambrado, corral, tranquera y las llamas del incendio.
