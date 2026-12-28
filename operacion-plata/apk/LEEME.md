# APK de Operación Plata

App aparte de la de Aethrion (`ar.hame.operacionplata`). Lleva el juego entero adentro, no pide permiso de internet y corre desde Android 8.

```
python3 build.py
python3 tools/index_chico.py index.html CONTENIDO/index.html     # deja también voces.bin y datos.bin
# en CONTENIDO van además movs/, musica/, sonidos/ y modelos/ (sirven enlaces)
ANDROID_HOME=/ruta/sdk python3 apk/arma_apk.py CONTENIDO SALIDA.apk
```

Con `--sin-cine` sale la APK solo del juego (sin la pestaña Cine, `musica/quinta_copa.mp3`, `bt5.glb` ni los civiles del documental). `VERSION` tiene que ser mayor que la instalada: usar `VERSION=$(date +%s)`, porque las entregadas ya van en segundos.

Para la versión completa, reponer en CONTENIDO/index.html la lista `d_media` con `assets/media.json`: así la calidad media usa las copias a 1024.

- **Completa:** modelos originales, 1,87 GB. **Liviana:** los modelos reducidos del artefacto, 279 MB.
- `plata_debug.keystore` es una clave de depuración, no secreta. No sirve para Google Play.
- Las APK con `voz_privada/` o `movs/capturas_privadas.json` son de uso personal: no van al repositorio.
- El envío admite unos 400 MB por archivo: `apk/parte.py` parte la completa en `.zip.001`… (se abren con ZArchiver o 7-Zip desde el `.001`).

## Una sola campaña
`tools/index_chico.py index.html CONTENIDO/index.html --solo mirinay` deja en el menú esa campaña y saca las voces de las demás. Con `PAQUETE=ar.hame.operacionplata.mirinay NOMBRE="Fantasmas del Miriñay"` al armar, sale una app aparte que se instala al lado de la completa, sin pisarla. En CONTENIDO alcanza con los modelos que piden esas misiones (unos 45 archivos; 392 MB con originales y copias a 1024).
