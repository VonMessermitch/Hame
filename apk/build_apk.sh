#!/usr/bin/env bash
# Arma el APK de Aethrion (WebView, funciona sin internet).
# Uso:  ./build_apk.sh [archivo.html]      (por defecto ../Aethrion_Koruna_IV.html)
# Requisitos: JDK 17+ y el SDK de Android (ANDROID_HOME) con platforms;android-34 y build-tools;34.0.0.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
HTML="$(realpath "${1:-$AQUI/../Aethrion_Koruna_IV.html}")"
cd "$AQUI"
[ -f "$HTML" ] || { echo "No encuentro $HTML"; exit 1; }
if [ -z "${ANDROID_HOME:-}" ] && [ ! -f local.properties ]; then
  echo "Falta ANDROID_HOME (ruta al SDK de Android) o local.properties con sdk.dir=..."; exit 1
fi
A=app/src/main/assets
rm -rf "$A"; mkdir -p "$A"
cp "$HTML" "$A/index.html"
# recursos opcionales que el juego intenta leer con fetch (si faltan, usa sus respaldos)
for d in audio catalog models; do [ -d "../assets/$d" ] && mkdir -p "$A/assets" && cp -r "../assets/$d" "$A/assets/"; done
./gradlew --no-daemon assembleDebug
OUT=app/build/outputs/apk/debug/app-debug.apk
cp "$OUT" "../Aethrion_Koruna_IV.apk"
echo "Listo: $(cd ..; pwd)/Aethrion_Koruna_IV.apk"
