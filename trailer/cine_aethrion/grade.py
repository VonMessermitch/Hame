import os,sys,json,subprocess,numpy as np
from PIL import Image
os.chdir(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0,'.');from cues import CUES
E=json.load(open('work/edit.json'));FPS=E['fps'];T=E['total']/FPS
start={m['id']:m['start'] for m in E['meta']}
FONT='/home/user/Hame/trailer/proyecto/'
# mascara radial para aberracion cromatica en bordes
W,H=1080,1350;y,x=np.mgrid[0:H,0:W];r=np.hypot((x-W/2)/(W/2),(y-H/2)/(H/2));m=np.clip((r-.55)/.6,0,1)**1.5*255
Image.fromarray(m.astype(np.uint8),'L').save('work/mask.png')
# subtitulos (SRT + textos)
def ts(s):h=int(s//3600);mi=int(s%3600//60);se=s%60;return '%02d:%02d:%06.3f'%(h,mi,se)
subs=[];n=0;srt=[]
def wrap(t,w=26):
    ws=t.split();L=[];c=''
    for x in ws:
        if len(c)+len(x)+1>w and c:L.append(c);c=x
        else:c=(c+' '+x).strip()
    L.append(c);return '\n'.join(L)
for tag,sh,off,wav,txt,dur in CUES:
    if sh not in start:continue
    a=start[sh]+off;b=a+dur;n+=1
    open('work/sub%d.txt'%n,'w').write(wrap(txt));subs.append((n,a,b))
    srt.append('%d\n%s --> %s\n%s\n'%(n,ts(a).replace('.',','),ts(b).replace('.',','),txt))
open('AETHRION_cine_subs.srt','w').write('\n'.join(srt))
vf=("[0:v]tmix=frames=3:weights='1 3 1',scale=1080:1350:flags=lanczos,unsharp=5:5:0.8:3:3:0.3,"
 "eq=saturation=0.74:contrast=1.1:brightness=-0.025:gamma=0.95,"
 "colorbalance=rs=-.04:gs=.00:bs=.07:rm=-.03:gm=.01:bm=.04:rh=.07:gh=.02:bh=-.06,"
 "curves=all='0/0 0.12/0.08 0.5/0.5 0.88/0.92 1/1'[g];"
 "[g]split[a][b];[b]rgbashift=rh=-4:bh=4:rv=1:bv=-1[c];[1:v]format=gray[mk];[a][c][mk]maskedmerge,"
 "noise=alls=13:allf=t+u,vignette=angle=PI/4.2:mode=backward,fade=t=in:st=0:d=0.5,"
 "pad=1080:1920:0:250:black,"
 "drawtext=fontfile=%sCinzel-Bold.ttf:text='AETHRION':fontsize=104:fontcolor=0xe8d9b0:x=(w-text_w)/2:y=88:shadowcolor=black:shadowx=3:shadowy=3,"
 "drawtext=fontfile=%sOswald-SemiBold.ttf:text='·  1922  ·':fontsize=34:fontcolor=0xb8a070:x=(w-text_w)/2:y=205"%(FONT,FONT))
for n,a,b in subs:
    vf+=",drawtext=fontfile=%sOswald-SemiBold.ttf:textfile=work/sub%d.txt:fontsize=50:fontcolor=white:borderw=3:bordercolor=black:line_spacing=8:x=(w-text_w)/2:y=1618:enable='between(t,%.2f,%.2f)'"%(FONT,n,a,b)
vf+="[v]"
cmd=['ffmpeg','-y','-loglevel','error','-stats','-framerate','24','-i','work/seq/%05d.jpg','-loop','1','-i','work/mask.png','-i','work/mix.wav',
 '-filter_complex',vf,'-map','[v]','-map','2:a','-t','%.3f'%T,'-r','24','-c:v','libx264','-preset','medium','-b:v','14M','-maxrate','16M','-bufsize','28M','-pix_fmt','yuv420p','-profile:v','high',
 '-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart','AETHRION_cine_TikTok_1080x1920.mp4']
open('work/grade_cmd.json','w').write(json.dumps(cmd))
subprocess.run(cmd,check=True)
