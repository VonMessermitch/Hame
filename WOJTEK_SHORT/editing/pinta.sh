#!/bin/bash
# pinta una imagen suelta: pinta.sh entrada.jpg salida.jpg [parámetros de pincel]
i=$1;o=$2;shift 2;IFS=, read w h < <(ffprobe -v error -select_streams v -show_entries stream=width,height -of csv=p=0 "$i");ffmpeg -v error -i "$i" -f rawvideo -pix_fmt rgb24 - | ${PINCEL:-./pincel} $w $h "$@" | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s ${w}x$h -i - -q:v 2 "$o"
