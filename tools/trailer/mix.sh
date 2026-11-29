set -e
cd "$(dirname "$0")"
S=sfx; A=aud; V=/home/user/Hame/assets/voz
# fuentes de efectos (ms de entrada, archivo, volumen)
inputs=(); filt=""; i=0; mixn=0
add(){ # t_seg file vol [dur]
  inputs+=(-i "$2"); filt+="[$i:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=$3,adelay=$(python3 -c "print(int($1*1000))")|$(python3 -c "print(int($1*1000))")[a$i];"; i=$((i+1)); }
# ambiente de viento todo el video
add 0 $S/amb_wind.mp3 0.55
add 12 $S/amb_wind.mp3 0.4
add 24 $S/amb_wind.mp3 0.4
# voz en off
add 1.0 $A/n1.wav 1.6
add 4.4 $A/n2.wav 1.6
add 8.4 $A/n3.wav 1.6
add 16.3 $A/n4.wav 1.6
add 32.6 $A/n5.wav 1.7
# acción
add 12.8 $S/ex_far1.mp3 0.9
add 14.5 $S/at_gun.mp3 0.9
add 16.0 "$V/charge/silbato.wav" 1.1
add 17.5 "$V/charge/carga de infanteria.wav" 0.9
add 18.6 $S/rifle.mp3 0.8
add 19.2 $S/rifle.mp3 0.7
add 20.4 $S/ametralladora.mp3 0.8
add 22.0 $S/ex_mort1.mp3 1.0
add 24.5 $S/rifle.mp3 0.7
add 26.0 $S/ex_big1.mp3 1.0
add 28.3 $S/mgduales.mp3 0.9
add 29.8 $S/ex_big2.mp3 1.1
add 30.8 $S/mort_launch.mp3 0.9
add 31.6 $S/ex_far2.mp3 1.0
add 33.0 $S/ex_big1.mp3 0.8
# zumbido bajo (música sintética oscura): tres seno + ruido, con crecida
inputs+=(-f lavfi -i "sine=f=55:d=37" -f lavfi -i "sine=f=82.4:d=37" -f lavfi -i "sine=f=110:d=37")
filt+="[$i:a]volume=0.20,tremolo=f=.15:d=.5,aformat=channel_layouts=stereo[m1];"; i=$((i+1))
filt+="[$i:a]volume=0.12,tremolo=f=.22:d=.6,aformat=channel_layouts=stereo[m2];"; i=$((i+1))
filt+="[$i:a]volume=0.07,tremolo=f=.3:d=.7,aformat=channel_layouts=stereo[m3];"; i=$((i+1))
labels=""; for j in $(seq 0 $((i-1))); do if [ $j -lt $((i-3)) ]; then labels+="[a$j]"; else labels+="[m$((j-(i-3)+1))]"; fi; done
filt+="${labels}amix=inputs=$i:normalize=0:duration=longest,afade=t=in:d=1,afade=t=out:st=34.5:d=2.2,alimiter=limit=.95,atrim=0:36.5[out]"
ffmpeg -loglevel error -y "${inputs[@]}" -filter_complex "$filt" -map "[out]" -ar 44100 audio_mix.wav
echo mixed; ffprobe -v error -show_entries format=duration -of csv=p=0 audio_mix.wav
