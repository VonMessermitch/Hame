# Aviador del Breguet XIX

Aviador argentino de fines de los años veinte, articulado y sin fusil. Personaje ficticio.

`piloto_breguet.glb`: 56.749 triángulos, 4,5 MB, esqueleto de 68 huesos, metros, origen en los pies, mira a +z. Tres caras como variantes de material (`KHR_materials_variants`).

Los dos tripulantes ya sentados en su puesto están en `../breguet_xix/breguet_xix_tripulado.glb`, en los nodos `piloto` y `observador`.

Se rehacen los dos archivos con `python3 tools/piloto_breguet.py` (con `MESHOPT` apuntando a la carpeta de meshoptimizer).

## Movimientos
`quieto`, `caminar`, `caminar_relajado`, `correr`, `agachado`, `golpe_pecho`, `golpe_cabeza`, `muerte_boca_abajo`, `reposo`, y dos poses fijas: `sentado_piloto` y `artillero`. Los brazos se rehicieron porque los originales sostenían un fusil.

## Límites conocidos
- El paracaídas va rígido a la cadera: en `sentado_piloto` queda detrás. En el avión sí está debajo del cuerpo.
- Sentado, el lazo del muslo queda algo suelto.
- No está conectado al juego.

## Créditos
- Cabeza, manos y esqueleto: [Character models from FPS Creator Classic](https://sketchfab.com/3d-models/character-models-from-fps-creator-classic-9d0fd232775a44ccaff45eee24439701), de Blush Bunny Girl, CC BY 4.0, modificado.
- Equipo de vuelo: generado con Tripo Studio y corregido, ver `recursos/equipo_aviador_1927/README.md` en la raíz del repositorio.
- Movimientos: 100STYLE (Mason, Starke y Komura, 2022), CC BY 4.0, adaptado; Quaternius, CC0; y propios.
