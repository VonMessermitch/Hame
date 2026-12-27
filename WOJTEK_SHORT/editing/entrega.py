"""ENTREGA · python3 entrega.py   Con las tomas ya pintadas: un cuadro limpio y un clip mudo por toma, láminas del storyboard y portada."""
import os,sys,subprocess;from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
import monta as M
R=M.A+'/..';[os.makedirs(R+'/'+d,exist_ok=True) for d in('images','video_clips','storyboard','exports')];P=M.A+'/cuadros/pintado/'
MEJOR=dict(t01=.42,t02=.45,t05=.2,t08=.7,t09=.85,t11=.7,t14=.5,t16=.85,t17=.55,t20=.95,t21=.9,t28=.3)
def toma(a):
    k,n=a;z=M.FI[k]-n;i=int(z*MEJOR.get(k,.55));Image.open(P+k+'/c%04d.jpg'%i).save(R+'/images/%s.jpg'%k,quality=90)
    subprocess.run(['ffmpeg','-v','error','-y','-framerate','24','-i',P+k+'/c%04d.jpg','-frames:v',str(z),'-c:v','libx264','-crf','20','-preset','medium','-pix_fmt','yuv420p','-movflags','+faststart',R+'/video_clips/%s.mp4'%k],check=True)
with ThreadPoolExecutor(2) as x:list(x.map(toma,M.TO))
for h,g in enumerate((M.TO[:14],M.TO[14:])):
    I=Image.new('RGB',(7*300,2*575),(24,20,16));d=ImageDraw.Draw(I)
    for j,(k,n) in enumerate(g):x,y=j%7*300,j//7*575;I.paste(Image.open(R+'/images/%s.jpg'%k).resize((290,516),3),(x+5,y+5));d.text((x+10,y+528),'%s · %.2f s · dura %.2f'%(k,n/24,(M.FI[k]-n)/24),font=M.F('Oswald-SemiBold',22),fill=M.CREMA)
    I.save(R+'/storyboard/laminas_%d.jpg'%(h+1),quality=88)
I=Image.open(P+'t18/c0014.jpg').convert('RGB').point(lambda v:int(255*(v/255)**.72));w,h=I.size
for y in range(760):   # tinta arriba para que el título se lea en miniatura
    k=.62*(1-y/760)**1.2;I.paste(Image.blend(I.crop((0,y,w,y+1)),Image.new('RGB',(w,1),(20,14,10)),k),(0,y))
for s,y,f,t,c in(('EL OSO QUE',235,'Oswald-Bold',176,M.CREMA),('FUE SOLDADO',430,'Oswald-Bold',176,M.ORO)):im=M.letrero(s,f,t,c,1,14,6);I.paste(im,(int(540-im.width/2),int(y-im.height/2)),im)
im=M.letrero('WOJTEK · 1942–1963','Cinzel-Bold',58,M.CREMA,5,10);I.paste(im,(int(540-im.width/2),575-im.height//2),im);I.save(R+'/exports/portada.jpg',quality=93)
