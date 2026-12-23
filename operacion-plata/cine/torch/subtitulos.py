#!/usr/bin/env python3
"""Subtítulos grandes para teléfono. python3 subtitulos.py mezcla.wav.json salida.ass   (el .json sale de graba_cine con --solosonido 1)
   ffmpeg -i final.mp4 -vf "drawbox=x=0:y=984:w=1920:h=96:color=black:t=fill:enable='lt(t,118.2)',curves=all='0/0 .18/.235 .5/.56 1/1',ass=salida.ass" -c:v libx264 -crf 20 -c:a copy pelicula.mp4"""
import json,subprocess,re,sys,os
T=os.path.dirname(os.path.abspath(__file__)); J=json.load(open(sys.argv[1])); s=open(T+'/dialogos.js').read(); V=json.loads(re.search(r'T_VOCES = (\{.*?\}), T_QUIEN',s)[1]); Q=json.loads(re.search(r'T_QUIEN = (\{.*?\});',s)[1])
def h(t): return '%d:%02d:%05.2f'%(t//3600,t%3600//60,t%60)
L=[(e[0],e[1][2:]) for e in J if e[1].startswith('v_')]; o=[]
for i,(t,n) in enumerate(L):
    d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'{T}/voz/{n}.mp3'],capture_output=True,text=True).stdout); f=min(t+d+.4,L[i+1][0]-.04 if i+1<len(L) else 999,118.25); o.append(f'Dialogue: 0,{h(t)},{h(f)},S,,0,0,0,,{{\\b1\\c&HE8C49A&}}{Q[V[n][0]][0]}:{{\\b0\\c&HF2F2F2&}} {V[n][1]}')
open(sys.argv[2],'w').write('[Script Info]\nPlayResX: 1920\nPlayResY: 1080\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,OutlineColour,BackColour,Bold,Alignment,MarginL,MarginR,MarginV,BorderStyle,Outline,Shadow\nStyle: S,Liberation Sans,46,&H00F2F2F2,&H00000000,&H00000000,0,2,60,60,24,1,2,0\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n'+'\n'.join(o)+'\n')
