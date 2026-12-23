#!/bin/bash
# filma la película entera. Uso: bash filma.sh musica.wav salida.mp4 [ancho alto]
cd "$(dirname "$0")"; bash arma.sh; node ../../tools/graba_cine.cjs --cap 1 --guion torch.js --voces voz --pista "$1" --pistavol 1.35 --efectos .5 --final 1.05 --desde 0 --hasta 126.5 --cortes 31.7,62.8,92 --ancho ${3:-1920} --alto ${4:-1080} --grado "$(cat grado.txt)" --sal "$2"
