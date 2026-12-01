# Cinemática Aethrion (TikTok 9:16) · estado para retomar

**Pedido:** cinemática bélica de ~4 min, solo vertical 9:16 para TikTok (la cinemascope queda para otra ocasión), con 11 secuencias:
1. tanque
2. asalto a la trinchera
3. interior de la trinchera
4. carga de bayonetas
5. MG 08
6. grifos y cepelín
7. oficial con sable
8. fiordo
9. sanitarios
10. orcos contra las murallas
11. caballería

Solo recursos reales del juego.

## Capturado (cuadros en `frames/`, que no se versionan: hay que recapturar en una sesión nueva)
- `m1`: nivel 17, tanques con explosiones (61 cuadros).
- `a1`: nivel 17, grifos sobre la trinchera (217 cuadros).
- `h1`: nivel 15, sanitarios con camilla en el puerto o fiordo (169 cuadros).
- `c1`: nivel 11, carga de caballería en cámara lenta (145 cuadros).
- Tomas de prueba `*_T` (37 cuadros cada una) y sondeos `pr*`/`sc*` de niveles.

## Herramientas en esta carpeta
- `cap2.cjs`, `lib.js`: captura cuadro a cuadro.
- `shots/*.json`: definición de cada toma (a1–a3, at1–at2, b1–b3, c1–c3, f1–f4, g1–g2, h1, m1–m4, o1–o3, s1–s2).
- `runq.sh`: cola de captura.
- `edl.py`, `edit.py`, `grade.py`: montaje y color.
- `mix.py`, `cues.py`: sonido.
- `voz4.py`: voces.
- `aud/d*.wav`: diálogos.
- `sheet.py`: hojas de contacto.

## Entregado
`../Aethrion_cinematica_AVANCE_tiktok.mp4`: avance de unos 28 s con m1, a1, h1 y c1, gradación, título y música provisoria.

## Para continuar
1. Capturar en orden las tomas que faltan según `shots/*.json`: tanque a ras del suelo, asalto, interior de trinchera, bayonetas, MG 08, cepelín y dracos, sable, fiordo, orcos y murallas.
2. Montar con `edl.py`/`edit.py`, mezclar con `mix.py` y entregar en 1080x1920.
3. Documentar las sustituciones en `ESCENAS.md` (perro, decapitación, escaleras de orcos y sangre en el lente no existen en el juego).
