# Montaje AETHRION 1922: python3 edit3.py
import os,subprocess,json,shutil
os.chdir(os.path.dirname(os.path.abspath(__file__)))
FPS=30
# (clip, frame inicial, n frames)  — línea de tiempo exacta de 45 s
EDL=[('BLACK',0,12),
 ('H1',4,108),                                   # 0.4–4.0 hook
 ('W',0,180),                                    # 4–10 inmersión FPS
 ('F1',0,150),('F2',0,90),                       # 10–18 combate
 ('c2',20,45),('E',0,60),('c5',0,60),('E',95,45),('E',190,60),   # 18–27 campo de batalla (9 s)
 ('X',0,36),('F1',105,30),('X',32,30),('e1',0,24),('X',62,24),('H1',60,30),('X',92,30),('X',122,30),('e1',95,30),('X',152,21),('F2',60,15),  # 27–37 caos
 ('Z',0,120),                                    # 37–41 cierre
 ('TITLE',0,120)]                                # 41–45 logo
tot=sum(n for _,_,n in EDL);assert tot==1350,tot
shutil.rmtree('seq3',ignore_errors=True);os.makedirs('seq3')
k=0;cuts=[];last=None
for c,s,n in EDL:
    cuts.append(k/FPS)
    for i in range(n):
        if c=='BLACK':src='black.jpg'
        elif c=='TITLE':src='title_bg.jpg'
        else:
            fs=sorted(os.listdir('frames/'+c));src='frames/%s/%s'%(c,fs[min(s+i,len(fs)-1)])
        os.symlink(os.path.abspath(src),'seq3/%05d.jpg'%k);k+=1
json.dump(cuts,open('cuts.json','w'))
print('frames',k,'cuts',len(cuts))

# ---------- VIDEO: gradación + textos ----------
FB='fonts/Oswald-Bold.ttf';FC='fonts/Cinzel-Bold.ttf'
def txt(s,t0,t1,size=74,y='h*0.20',font=FB,col='white',sp=0):
    a=f"if(between(t,{t0},{t1}),min(1,(t-{t0})*5)*min(1,({t1}-t)*4),0)"
    return f"drawtext=fontfile={font}:text='{s}':fontsize={size}:fontcolor={col}:borderw=3:bordercolor=black@0.55:shadowcolor=black@0.6:shadowx=0:shadowy=4:x=(w-text_w)/2:y={y}:alpha='{a}'"
vf=["scale=1080:1920:flags=lanczos",
    "eq=contrast=1.08:saturation=0.82:gamma=0.97",
    "colorbalance=rs=-0.03:bs=0.04:rh=0.05:bh=-0.04",   # sombras frías, altas cálidas (acero/fuego)
    "vignette=PI/5",
    "noise=alls=2:allf=t",
    txt('LA GUERRA NO TERMINÓ.',0.6,3.8,size=86),
    txt('CADA METRO TIENE UN PRECIO.',7.2,9.7,size=64),
    txt('EL FRENTE CAMBIA.',29.0,31.4,size=80),
    txt('AETHRION',41.3,45.2,size=170,y='h*0.38',font=FC),
    txt('1922',41.9,45.2,size=84,y='h*0.38+210',font=FB,col='0xd9b27a'),
    txt('EN DESARROLLO · SEGUÍ EL PROYECTO',42.6,45.2,size=40,y='h*0.38+330',font=FB,col='0xcfcfcf'),
    "fade=t=in:st=0.38:d=0.08"]
subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','30','-i','seq3/%05d.jpg','-vf',','.join(vf),
  '-c:v','libx264','-preset','slow','-b:v','14M','-maxrate','18M','-bufsize','28M','-pix_fmt','yuv420p','-profile:v','high','-r','30','video3.mp4'],check=True)
print('video ok')
