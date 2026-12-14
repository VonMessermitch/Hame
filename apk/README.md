# APK de Aethrion 1922

Envoltorio Android mínimo (`applicationId ar.aethrion.juego`, nombre «Aethrion 1922»): un `WebView` que abre el **launcher** del juego unificado
(`unificado/dist/index.html`) **desde dentro del APK**, sin internet ni servidor. Empaqueta TODO el contenido de `unificado/dist`: el launcher, un HTML por modo
(campaña, Las Dos Lunas, Cap. 21/1, Koruna IV, Battlefield, Black Sky), los scripts sueltos (`js/`), las voces en mp3 (`voz/`) y los recursos (`assets/`).

Todo se sirve con `WebViewAssetLoader` como `https://appassets.androidplatform.net/assets/…`: archivos sueltos, **sin base64** (las voces ya no van embebidas
en el HTML). Como el origen es siempre el mismo, el guardado unificado (`localStorage['aethrion_save_v1']`) y las opciones valen para todos los modos.
Pantalla completa, horizontal, pantalla siempre encendida. El botón Atrás cierra la app en el menú principal y, dentro de un modo, equivale a Escape (pausa; en la pantalla de carga vuelve al menú).

## Opción A · Sin PC: GitHub Actions
1. Cada push a una rama `claude/**` que cambie el juego (`unificado/`, `apk/`, `src/`, `v50/`, `kd/`, …) compila el APK solo; también se puede lanzar a mano (`workflow_dispatch`).
2. En GitHub: pestaña **Actions** → «APK Aethrion 1922» → la última ejecución → **Artifacts** → `Aethrion_1922_apk` (zip con `Aethrion_1922.apk`).
3. En el celular: abrir el `.apk`, permitir «instalar apps de origen desconocido» para el navegador o el gestor de archivos.

## Opción B · En tu PC
1. Instalar JDK 17 y Android Studio (o sólo las *command-line tools*). En el SDK Manager instalar **Android 14 (API 34)** y **Build-Tools 34.0.0**, y aceptar las licencias.
2. `export ANDROID_HOME=~/Android/Sdk` (Windows: usar Git Bash o WSL). Hace falta `python3`.
3. `./apk/build_apk.sh` (reconstruye `unificado/dist` y arma el APK; con `--no-build` usa el `dist` que ya tengas).
4. Sale `Aethrion_1922.apk` en la raíz del repo. Instalar con `adb install -r Aethrion_1922.apk` o copiándolo al teléfono.

## Notas
- Es un APK *debug* (firmado con la clave de depuración): sirve para probar e instalar a mano, no para Play Store.
- La firma es **fija** (`apk/aethrion_debug.keystore`, clave de depuración sin valor secreto) y el `versionCode` es el número de ejecución de GitHub Actions: cada APK nueva se instala encima de la anterior sin perder el guardado. Las APK anteriores a este cambio tenían otra firma: hay que desinstalarlas una vez.
- Al abrir una versión nueva el WebView vacía su caché (`LOAD_NO_CACHE` + `clearCache`): antes podía servir HTML viejo que apuntaba a scripts que ya no existían.
- Si algo falla dentro del juego aparece un recuadro rojo abajo a la izquierda con el error: mandá una captura.
- El editor de mapas es solo de PC: no está en ningún modo del APK.
- Para probar lo mismo en el navegador sin compilar: `python3 unificado/tools/build_unificado.py && python3 -m http.server 8765 --directory unificado/dist` y abrir `http://127.0.0.1:8765/`.
- No se compiló el APK en el entorno de desarrollo (no hay SDK de Android): lo compila el workflow de GitHub.
- Qué cambió respecto del APK de Koruna IV: nombre/paquete, `loadUrl` al launcher, `build_apk.sh` copia `unificado/dist` completo (antes un solo HTML), caché por defecto del WebView y botón Atrás con `code: 'Escape'` (el motor mira `e.code`).
