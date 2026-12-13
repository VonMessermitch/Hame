# Operación Las Dos Lunas — El Último Muelle · Versión v. 9.1

v. 9.1 · Aethrion 1922 · puerto de **Varesk** (nivel XXI).

## Cómo jugar
Abre `Las_Dos_Lunas_Varesk_v9.1.html` en Chrome de escritorio o Android (Three.js va embebido; no necesita internet). Pulsa **INICIAR LA MISIÓN**.

También se puede servir con `npm start` y entrar en `http://localhost:3000`.

## Controles
- WASD moverse · Shift correr · ratón mirar · clic disparar · R recargar
- F bayoneta/melé · G granada · E usar/recoger · Q cambiar arma
- X o Ctrl agacharse · Espacio saltar · V primera persona · P pausa
- T orden a la escuadra (seguir / avanzar / mantener)

## Contenido
- 7 sectores: Pescadores, Aduana, Curtidores, Almacenes, Estación, Fortaleza del Muelle y Carretera de Evacuación (8 actos con puntos de control).
- MG08 utilizables, Panzerfaust contra blindado, apoyo de morteros por radio, contraataque con tiempo límite y extracción final en camión.
- Evento aéreo ambiental continuo: dos lunas, zepelín, dracos, dragón, biplanos y fuego antiaéreo sin bloquear el control.

## Acabado visual
Materiales procedurales con textura y relieve por superficie (yeso, ladrillo, sillar, teja, madera, chapa, adoquín, grava, arpillera, vidrio, papel pintado, entablado, baldosa, lona, hormigón y balasto), fachadas con arcos, canalones, jardineras y rótulos pintados, y mobiliario interior propio de cada oficio (lonja, aduana, curtiduría, almacén, estación, puesto de mando y casa evacuada).

## Limitaciones conocidas
Usa los modelos procedurales del repositorio (sin GLB externos) y no incluye las campañas I–XX en el menú. Las pruebas automáticas de flujo están en `vGAI/tests/varesk_recorrido.mjs`.
