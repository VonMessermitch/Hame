# Modelos para compartir o vender

Sacan del juego un `.glb` completo, con materiales PBR, partes separadas y animaciones, de cuatro modelos: P-28, bote de remos, Mauser 1891 y Halcón ML-63.

```
python3 build.py
NODE_PATH=$(npm root -g) node tools/venta/saca.cjs CARPETA
python3 tools/venta/arma.py CARPETA          # necesita numpy, scipy, pillow y xatlas
```

- **P-28:** el juego dibuja en vivo la pintura saltada, el óxido y el barro. Acá se hornean en un atlas de 4096 px. Trae interior, 56 tacos de oruga, puertas y escotillas. No lleva tripulación.
- **Mauser y Halcón:** tienen piezas de otros autores (CC BY 4.0). Al compartirlos hay que nombrar a Vasikle y a Moony_State. Ver `docs/CREDITOS_MODELOS.md`.
- Los `.glb` de venta no se guardan en este repositorio, que es público.

En Sketchfab: [Mauser](https://sketchfab.com/3d-models/8e9a7673fe284a9a8ad36dcf169c7028), [Halcón](https://sketchfab.com/3d-models/af10607a722845dca1295af09c771edb), [bote](https://sketchfab.com/3d-models/239b2bec17af496f951da7832a434a92) y [P-28](https://sketchfab.com/3d-models/edf2cb9e57474bd7b3425d79c84ae22c).
