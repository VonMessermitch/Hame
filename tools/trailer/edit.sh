set -e
cd "$(dirname "$0")"
F=/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf
[ -f $F ] || F=$(fc-list | grep -i "Bold" | head -1 | cut -d: -f1)
ORD=(c7 c1 c2 c6 c3 c5 c4 c8)
rm -rf seq; mkdir seq; n=0
# 1s de negro inicial
for k in $(seq 0 29); do ln -s "$PWD/black.jpg" seq/$(printf %05d $n).jpg; n=$((n+1)); done
for c in "${ORD[@]}"; do for f in $(ls frames/$c | sort); do ln -s "$PWD/frames/$c/$f" seq/$(printf %05d $n).jpg; n=$((n+1)); done; done
last=$((n-1))
# tarjeta de titulo: ultimo cuadro congelado 4 s
for k in $(seq 1 120); do ln -s "$PWD/frames/c8/$(ls frames/c8 | sort | tail -1)" seq/$(printf %05d $n).jpg; n=$((n+1)); done
echo frames $n
TXT(){ echo "drawtext=fontfile=$F:text='$1':fontsize=34:fontcolor=white:borderw=2:bordercolor=black@0.7:x=(w-text_w)/2:y=h*0.78:alpha='if(between(t,$2,$3),min(1,(t-$2)*4)*min(1,($3-t)*4),0)'"; }
VF="scale=1080:1920:flags=lanczos,eq=contrast=1.12:saturation=0.78:gamma=0.95,curves=all='0/0 0.5/0.47 1/0.97',noise=alls=3:allf=t,vignette=PI/4.2"
VF+=",$(TXT '20 MISIONES · DOS CAMPAÑAS' 4.4 7.6)"
VF+=",$(TXT 'BLINDADOS Y ARTILLERÍA' 12.4 15.6)"
VF+=",$(TXT 'MUNICIÓN FINITA · CAJAS DE SUMINISTRO' 16.4 19.6)"
VF+=",$(TXT 'BAYONETA · ¡A LA CARGA!' 20.4 23.6)"
VF+=",$(TXT 'FRENTES DE NIEVE Y CIUDADES SITIADAS' 24.4 27.6)"
VF+=",$(TXT 'SOLDADOS CON CEREBRO PROPIO' 28.4 31.6)"
VF+=",drawtext=fontfile=$F:text='SOMBRAS SOBRE EL NILO':fontsize=62:fontcolor=white:borderw=3:bordercolor=black@0.8:x=(w-text_w)/2:y=h*0.42:alpha='if(gte(t,32.4),min(1,(t-32.4)*1.5),0)'"
VF+=",drawtext=fontfile=$F:text='1909 · AETHRION':fontsize=40:fontcolor=0xd8c08a:borderw=2:bordercolor=black@0.8:x=(w-text_w)/2:y=h*0.42+90:alpha='if(gte(t,33.2),min(1,(t-33.2)*1.5),0)'"
VF+=",drawtext=fontfile=$F:text='Para Android · Gratis':fontsize=32:fontcolor=white:x=(w-text_w)/2:y=h*0.42+170:alpha='if(gte(t,34),min(1,(t-34)*1.5),0)'"
VF+=",fade=t=in:st=0.9:d=0.6,fade=t=out:st=35.5:d=1"
ffmpeg -loglevel error -y -framerate 30 -i seq/%05d.jpg -i audio_mix.wav -vf "$VF" -t 36.5 -c:v libx264 -preset slow -crf 24 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -profile:v high -movflags +faststart -c:a aac -b:a 192k -shortest trailer_tiktok.mp4
ls -la trailer_tiktok.mp4; ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration -of csv=p=0 trailer_tiktok.mp4
