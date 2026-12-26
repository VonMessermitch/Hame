#!/bin/bash
# filma un tramo de una parte: tramo.sh CARPETA PARTE DESDE HASTA [ancho alto]. Deja CARPETA/tr/PARTE_DESDE.mp4 (sin sonido); si ya está, no lo repite.
A=$(cd "$(dirname "$0")/../.." && pwd); D=$1; mkdir -p "$D/tr" "${TMPDIR:=$D/tmp}"; o="$D/tr/$2_$(printf %06.2f "$3").mp4"; [ -s "$o" ] && exit 0
cd "$A" && TMPDIR="$TMPDIR" node tools/graba_cine.cjs --cap 6 $(case $2 in e01|e11|e12*) echo --modelos civiles,h_joven_marino,h_canoso_azul,h_barba_traje,h_sobretodo,h_senor_baston;; e04) echo --modelos h_sobretodo,h_barba_traje,h_gorra_tweed;; esac) --guion "$D/js/$2.js" --partes 1 --desde "$3" --hasta "$4" --ancho "${5:-1920}" --alto "${6:-1080}" --sal "$o.p.mp4" --crf 18 && mv "$o.p.mp4" "$o"
