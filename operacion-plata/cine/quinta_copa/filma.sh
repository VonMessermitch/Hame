#!/bin/bash
# filma «La quinta copa» entera (120 s) desde el motor. Uso: bash filma.sh salida.mp4 [ancho alto] [carpeta_de_voces]
cd "$(dirname "$0")"; node ../../tools/graba_cine.cjs --cap 21 --voces "${4:-../../voz}" --pista ../../musica/quinta_copa.mp3 --pistavol 1.15 --efectos .62 --final 1.1 --desde 0 --hasta 120 --juntos ${JUNTOS:-3} --cortes 7.4,15.1,25.5,32.5,41.1,50.2,59,63.6,72.4,80.2,87.7,95.1,104.6,111.9 --ancho ${2:-1920} --alto ${3:-1080} --grado "$(cat grado.txt)" ${CUADROS:+--cuadros "$CUADROS"} --sal "$1"
