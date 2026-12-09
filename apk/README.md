# APK de Aethrion (Koruna IV)

Envoltorio Android mínimo: un `WebView` que abre el HTML del nivel **desde dentro del APK**, sin internet ni servidor.
Pantalla completa, horizontal, pantalla siempre encendida, `localStorage` activo (opciones y partidas guardadas).
Los archivos se sirven como `https://appassets.androidplatform.net/assets/…`, así que los `fetch('assets/…')` del juego funcionan.

## Opción A · Sin PC: GitHub Actions
1. Cada push a una rama `claude/**` que cambie `Aethrion_Koruna_IV.html` o `apk/` compila el APK solo.
2. En GitHub: pestaña **Actions** → «APK Koruna IV» → la última ejecución → **Artifacts** → `Aethrion_Koruna_IV_apk` (zip con el `.apk`).
3. En el celular: abrir el `.apk`, permitir «instalar apps de origen desconocido» para el navegador o el gestor de archivos.

## Opción B · En tu PC
1. Instalar JDK 17 y Android Studio (o sólo las *command-line tools*). En el SDK Manager instalar **Android 14 (API 34)** y **Build-Tools 34.0.0**, y aceptar las licencias.
2. `export ANDROID_HOME=~/Android/Sdk` (Windows: usar Git Bash o WSL).
3. `./apk/build_apk.sh` (o `./apk/build_apk.sh otro_nivel.html`).
4. Sale `Aethrion_Koruna_IV.apk` en la raíz del repo. Instalar con `adb install -r Aethrion_Koruna_IV.apk` o copiándolo al teléfono.

## Notas
- Es un APK *debug* (firmado con la clave de depuración): sirve para probar e instalar a mano, no para Play Store.
- Para cambiar de nivel basta pasar otro HTML al script; para modelos `.glb` externos ver `docs/MODELOS_SOLDADOS_IMPORTAR.md` (van embebidos en el HTML o en `assets/models/`, que el script también copia).
