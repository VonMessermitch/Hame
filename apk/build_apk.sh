#!/usr/bin/env bash
# Arma el APK de Aethrion 1922 (WebView, funciona sin internet): launcher + todos los modos + assets sueltos.
# Uso:  ./build_apk.sh [--no-build]      (por defecto reconstruye unificado/dist con unificado/tools/build_unificado.py)
# Requisitos: python3, JDK 17+ y el SDK de Android (ANDROID_HOME) con platforms;android-34 y build-tools;34.0.0.
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
RAIZ="$(cd "$AQUI/.." && pwd)"
DIST="$RAIZ/unificado/dist"
cd "$AQUI"
if [ "${1:-}" != "--no-build" ]; then
  python3 "$RAIZ/unificado/tools/build_unificado.py"
fi
[ -f "$DIST/index.html" ] || { echo "No encuentro $DIST/index.html (corré unificado/tools/build_unificado.py)"; exit 1; }
if [ -z "${ANDROID_HOME:-}" ] && [ ! -f local.properties ]; then
  echo "Falta ANDROID_HOME (ruta al SDK de Android) o local.properties con sdk.dir=..."; exit 1
fi
A=app/src/main/assets
rm -rf "$A"; mkdir -p "$A"
# todo el build unificado, tal cual: index.html (launcher), campana/xxi/c211/koruna/battlefield/blacksky.html, js/, voz/, assets/, data/
cp -r "$DIST"/. "$A"/
rm -f "$A/build_info.json"
echo "assets del APK: $(du -sh "$A" | cut -f1) en $(find "$A" -type f | wc -l) archivos"
./gradlew --no-daemon assembleDebug
OUT=app/build/outputs/apk/debug/app-debug.apk
cp "$OUT" "$RAIZ/Aethrion_1922.apk"
echo "Listo: $RAIZ/Aethrion_1922.apk"
