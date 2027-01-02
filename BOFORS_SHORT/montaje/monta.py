"""MONTAJE · une las tomas, pone contadores, rótulos y subtítulos, y exporta. Usa las letras y los grupos de ESTUDIO_SHORTS/herramientas/monta.py, pero lee los videos de corrido: no deja cuadros en el disco.
python3 monta.py corto.json carpeta_tomas salida.mp4 audio.wav [crf] [tope]   |   python3 monta.py corto.json carpeta_tomas --foto 0,1.5 carpeta"""
import sys,os,json,subprocess,math,numpy as np
from multiprocessing import Pool
H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../ESTUDIO_SHORTS/herramientas');sys.path.insert(0,H)
import monta as M
from PIL import Image,ImageDraw
W,A=1080,1920;cl,sua=M.cl,M.sua
def pega(I,im,cx,cy,al=1.,e=1.):K.pega(I,im,cx,cy,al,e)
LT=lambda s,f,c,co,b=5:M.letrero(s,f,c,M.color(co),2,8,b)
coma=lambda v,d=1:('%.*f'%(d,v)).replace('.',',')
def chapa(I,x,y,w,h,al,c=(18,16,14)):
    o=Image.new('RGBA',(w,h),(0,0,0,0));d=ImageDraw.Draw(o);d.rounded_rectangle([0,0,w-1,h-1],22,fill=c+(int(205*al),),outline=(255,196,74,int(235*al)),width=5);I.paste(o,(int(x-w/2),int(y-h/2)),o)
def num(I,t,a,b,y,valor,pie,co='oro',x=540,cu=190,w=620,fijo=0):   # contador grande con su explicación
    if not a<=t<b:return
    q=t-a;al=1. if fijo else sua(q/.08)*sua((b-t)/.15);e=1+.35*math.exp(-q*14);chapa(I,x,y+20,w,300,al);pega(I,LT(valor,'Oswald-Bold',cu,co),x,y-20,al,e);pega(I,LT(pie,'Oswald-SemiBold',44,'crema',2),x,y+118,al)
def extra(I,t):
    for c in K.c.get('contadores',[]):
        a,b=c['de'],c['a']
        if not a<=t<b:continue
        if 'hasta' in c:v=c['desde']+(c['hasta']-c['desde'])*sua((t-c.get('t0',a))/c.get('dura',.7)) if not c.get('recto') else c['desde']+(c['hasta']-c['desde'])*cl((t-c.get('t0',a))/c['dura']);s=c.get('antes','')+coma(v,c.get('dec',0))+c.get('tras','')
        else:s=c['texto']
        num(I,t,a,b,c.get('y',330),s,c['pie'],c.get('color','oro'),c.get('x',540),c.get('cuerpo',190),c.get('ancho',620),c.get('fijo',0))
def compone(a):
    n,b=a;I=Image.frombytes('RGB',(W,A),b);t=n/24
    if TXT:
        extra(I,t)
        for r in K.c.get('rotulos',[]):K.rotulo(I,t,r)
        K.subtitulo(I,t)
    return I.tobytes() if not FOT else I.save('%s/m%06.2f.jpg'%(FOT,t),quality=90)
VF='scale=1080:1920:flags=lanczos,eq=saturation=1.14:contrast=1.03,unsharp=5:5:.55,format=rgb24'
def cuadros(solo=None):
    for k,to in enumerate(K.T):
        f='%s/%s.mkv'%(TOM,to['id']);a,b=K.ini[k],K.ini[k+1];q=sorted(x-a for x in solo if a<=x<b) if solo else None
        if solo is not None and not q:continue
        if not os.path.exists(f):
            for i in (q if q else range(b-a)):yield a+i,bytes([90,84,74])*(W*A)
            continue
        p=subprocess.Popen(['ffmpeg','-v','error','-i',f,'-vf',VF,'-f','rawvideo','-'],stdout=subprocess.PIPE);ul=None
        for i in range(b-a):
            x=p.stdout.read(W*A*3)
            if len(x)==W*A*3:ul=x
            elif ul is None:sys.exit('toma vacía '+f)
            if not q or i in q:yield a+i,ul
            if q and i>=q[-1]:break
        p.stdout.close();p.terminate()
if __name__=='__main__':
    K=M.Corto(sys.argv[1]);TOM=sys.argv[2];TXT='--sintexto' not in sys.argv;FOT=None
    if sys.argv[3]=='--foto':
        FOT=sys.argv[5];os.makedirs(FOT,exist_ok=True)
        for a in cuadros({round(float(s)*24) for s in sys.argv[4].split(',')}):compone(a)
        sys.exit()
    crf,top=(sys.argv[5],sys.argv[6]) if len(sys.argv)>6 else ('18','9M')
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','24','-i','-','-i',sys.argv[4],'-map','0:v','-map','1:a','-c:a','aac','-b:a','256k','-ar','48000','-c:v','libx264','-preset','medium','-crf',crf,'-maxrate',top,'-bufsize','18M','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-map_metadata','-1','-movflags','+faststart','-t',str(K.N/24),sys.argv[3]],stdin=subprocess.PIPE)
    with Pool(4) as P:
        for i,b in enumerate(P.imap(compone,cuadros(),chunksize=4)):
            p.stdin.write(b)
            if i%240==0:print(i,'/',K.N,flush=True)
    p.stdin.close();sys.exit(p.wait())
