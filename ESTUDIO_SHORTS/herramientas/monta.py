"""MONTAJE DE CORTOS · python3 monta.py proyecto/corto.json salida.mp4 [audio.wav] [--sintexto]
                      python3 monta.py proyecto/corto.json --foto 0,1.5,8 carpeta
Une las tomas, hace fundidos a pincelada y pone rótulos y subtítulos palabra por palabra. Todo sale de corto.json (ver plantillas/corto.json).
Cada toma puede ser una carpeta de cuadros (c0000.jpg…), un video o una imagen fija (se mueve despacio sola)."""
import sys,os,json,glob,subprocess,functools,numpy as np
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont,ImageFilter
A=os.path.dirname(os.path.abspath(__file__));NB=8
cl=lambda x,a=0,b=1:min(b,max(a,x));sua=lambda x:(lambda u:u*u*(3-2*u))(cl(x))
COL=dict(crema=(246,232,204),oro=(255,196,74),rojo=(196,42,40),blanco=(255,255,255));TINTA=(18,12,8)
color=lambda c:COL[c] if isinstance(c,str) and c in COL else tuple(int(c[i:i+2],16) for i in(1,3,5)) if isinstance(c,str) else tuple(c)
class Corto:
    def __init__(s,ruta):
        s.dir=os.path.dirname(os.path.abspath(ruta));c=s.c=json.load(open(ruta));s.fps=c.get('fps',24);s.W,s.H=c.get('ancho',1080),c.get('alto',1920);s.total=c['total'];s.N=round(s.total*s.fps);s.T=c['tomas'];s.ini=[round(t['en']*s.fps) for t in s.T]+[s.N];s.k=s.W/1080
        if s.ini!=sorted(s.ini) or s.ini[0]:sys.exit('corto.json: las tomas van en orden y la primera empieza en 0')
        p=s.r(c.get('palabras','palabras.json'));s.G=grupos(json.load(open(p)),{k:(v['en'] if isinstance(v,dict) else v) for k,v in c.get('voz',{}).items()},s.total,c.get('letras',27)) if os.path.exists(p) else []
    r=lambda s,f:os.path.join(s.dir,f)
    def prepara(s):   # los videos se pasan a cuadros una sola vez
        for i,t in enumerate(s.T):
            f=s.r(t['fuente'])
            if f.lower().endswith(('.mp4','.mov','.webm','.mkv')):
                d=s.r('cuadros/_'+t['id'])
                if not glob.glob(d+'/c*.jpg'):os.makedirs(d,exist_ok=True);subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t.get('desde',0)),'-i',f,'-frames:v',str(s.ini[i+1]-s.ini[i]+NB),'-vf','fps=%s,scale=%d:%d:force_original_aspect_ratio=increase,crop=%d:%d'%(s.fps,s.W,s.H,s.W,s.H),'-q:v','2','-start_number','0',d+'/c%04d.jpg'],check=True)
    def crudo(s,k,i):
        t=s.T[k];f=s.r(t['fuente']);n=s.ini[k+1]-s.ini[k]
        if f.lower().endswith(('.jpg','.jpeg','.png','.webp')) and os.path.isfile(f):   # imagen fija: acercamiento lento hacia «foco»
            I=_abre(f);z0,z1=t.get('zoom',[1,1.08]);z=max(1,z0+(z1-z0)*i/max(1,n));e=max(s.W/I.width,s.H/I.height)*z;w,h=s.W/e,s.H/e;fx,fy=t.get('foco',[.5,.5]);x,y=(I.width-w)*fx,(I.height-h)*fy;return I.resize((s.W,s.H),Image.LANCZOS,(x,y,x+w,y+h))
        d=s.r('cuadros/_'+t['id']) if os.path.isfile(f) else f;i=min(i,n+NB-1)
        while i>0 and not os.path.exists(d+'/c%04d.jpg'%i):i-=1
        p=d+'/c%04d.jpg'%i;return Image.open(p).convert('RGB').resize((s.W,s.H),Image.LANCZOS) if os.path.exists(p) else Image.new('RGB',(s.W,s.H),(90,84,74))   # gris: toma que falta
    def imagen(s,n):
        k=max(j for j in range(len(s.T)) if s.ini[j]<=n);i=n-s.ini[k];I=s.crudo(k,i);b=s.T[k].get('entra')
        if b and k and i<NB:
            u=(i+1)/(NB+1);J=s.crudo(k-1,s.ini[k]-s.ini[k-1]+i);m=cerdas(b[0],b[1],s.W,s.H);a=np.clip((u*1.16-m)/.09,0,1)[...,None];bo=np.exp(-((u*1.16-m-.05)/.05)**2)[...,None]*.22;I=Image.fromarray(np.clip((np.asarray(J)*(1-a)+np.asarray(I)*a)*(1-bo),0,255).astype(np.uint8))
        return I
    def cuadro(s,n,txt=True):
        I=s.imagen(n);t=n/s.fps
        if txt:
            for r in s.c.get('rotulos',[]):s.rotulo(I,t,r)
            s.subtitulo(I,t)
        return I
    def pega(s,I,im,cx,cy,al=1.,e=1.,rot=0):
        e*=s.k
        if e!=1:im=im.resize((max(1,int(im.width*e)),max(1,int(im.height*e))),Image.BICUBIC)
        if rot:im=im.rotate(rot,Image.BICUBIC,expand=True)
        if al<1:im=im.copy();im.putalpha(im.getchannel('A').point(lambda v:int(v*al)))
        I.paste(im,(int(cx*s.k-im.width/2),int(cy*s.k-im.height/2)),im)
    def rotulo(s,I,t,r):   # medidas siempre en un lienzo de 1080 de ancho
        a,b=r['de'],r['a']
        if not a<=t<b:return
        q=t-a;y=r.get('y',330);x=r.get('x',540);f,c,sep,z=r.get('fuente','Cinzel-Bold'),r.get('cuerpo',74),r.get('separa',4),r.get('estilo','suave');co=color(r.get('color','crema'));im=letrero(r['texto'],f,c,co,sep,r.get('sombra',10),r.get('borde',0));al=sua(q/.25)*sua((b-t)/.25);e=1.
        if z=='golpe':al=sua(q/.05)*sua((b-t)/.2);e=1+.5*np.exp(-q*15)*min(1,980/im.width)+.015*q
        if z=='sello':al=sua(q/.05)*sua((b-t)/.15)*.95;e=1+.9*np.exp(-q*20)
        if r.get('raya'):
            w=r['raya']*sua(q/.5)*sua((b-t)/.25);d=ImageDraw.Draw(I,'RGBA');yy=y+c*.78
            for o,g in((0,COL['crema']),(6,(200,60,50))):d.rectangle([(540-w)*s.k,(yy+o)*s.k,(540+w)*s.k,(yy+o+5)*s.k],fill=g+(235,))
        if z=='maquina':   # se escribe letra por letra
            n=int(q*26)+1
            if n<len(r['texto']):m=r.get('sombra',10)*4+8+sum(fuente(f,c).getlength(k)+sep for k in r['texto'][:n]);q0=Image.new('RGBA',im.size,TINTA+(0,));q0.paste(im.crop((0,0,int(m)+2,im.height)),(0,0));im=q0
        s.pega(I,im,x,y,al,e,r.get('gira',0))
    def subtitulo(s,I,t):
        for g in s.G:
            if g[0][1]-.05<=t<g[-1][1]:
                R,f,an,es=renglones(g);y=s.c.get('y_subtitulos',1392)-(len(R)-1)*56;en=sua((t-g[0][1]+.05)/.12)
                for r in R:
                    x=540-(sum(an[i] for i in r)+es*(len(r)-1))/2
                    for i in r:
                        w,a,_=g[i];act=a-.03<=t<((g[i+1][1] if i+2<len(g) else 1e9)-.03);s.pega(I,letrero(w,'Oswald-Bold',86,COL['oro' if act else 'crema'],0,8,3),x+an[i]/2,y+(1-en)*22,(1 if t>=a-.03 else .62)*en,1+.13*np.exp(-((t-a-.05)/.07)**2) if act else 1);x+=an[i]+es
                    y+=112
_abre=functools.lru_cache(8)(lambda f:Image.open(f).convert('RGB'))
fuente=functools.lru_cache(None)(lambda n,t:ImageFont.truetype(A+'/fuentes/'+n+'.ttf',t))
@functools.lru_cache(None)
def cerdas(dx,dy,W,H):   # máscara de avance de la pincelada
    r=np.random.default_rng(4);X,Y=np.meshgrid(np.linspace(0,1,270),np.linspace(0,1,480));g=X*dx+Y*dy;g=(g-g.min())/(np.ptp(g)+1e-9);hz=abs(dx)>=abs(dy);ru=lambda h,w:np.asarray(Image.fromarray((r.random((h,w))*255).astype(np.uint8)).resize((270,480),2)).astype(np.float32)/255
    m=g*.62+ru(*((160,11) if hz else (20,90)))*.24+ru(40,24)*.14;m=(m-m.min())/np.ptp(m);return np.asarray(Image.fromarray(m.astype(np.float32)).resize((W,H),Image.BILINEAR))
@functools.lru_cache(600)
def letrero(s,f,t,c,sep=0,som=9,borde=0):   # texto con sombra de tinta, para leerse sobre cualquier fondo
    F=fuente(f,t);p=som*4+8;im=Image.new('RGBA',(int(sum(F.getlength(k)+sep for k in s)-sep)+2*p,int(t*1.5)+2*p),TINTA+(0,))
    def esc(d,c,b):
        x=p
        for k in s:d.text((x,im.height/2),k,font=F,fill=c,anchor='lm',stroke_width=b,stroke_fill=c);x+=F.getlength(k)+sep
    esc(ImageDraw.Draw(im),TINTA+(255,),borde+4);im=im.filter(ImageFilter.GaussianBlur(som));im.putalpha(im.getchannel('A').point(lambda v:min(255,int(v*1.5))));d=ImageDraw.Draw(im)
    if borde:esc(d,TINTA+(255,),borde)
    esc(d,c+(255,),0);return im
SUELTAS=set('y e o u a de del en el la los las un una su sus lo que no con por al se era tuvo'.split())   # un renglón no termina en estas palabras
def grupos(PAL,voz,total,mx=27):   # frases enteras, partidas en trozos parejos: nunca queda una palabra huérfana
    G=[];la=lambda g:len(' '.join(x[0] for x in g))
    for k,t0 in sorted(voz.items(),key=lambda a:a[1]):
        fr=[[]]
        for w,a,b in PAL.get(k,{}).get('palabras',[]):
            fr[-1].append((w,t0+a,t0+b))
            if w[-1] in '.…?!' or w[-1]==',' and la(fr[-1])>11:fr.append([])
        for f in filter(None,fr):
            m=-(-la(f)//mx)
            while m>1 and len(f)>1:i=min((max(la(f[:i]),la(f[i:])/(m-1))+9*(f[i-1][0].lower() in SUELTAS),i) for i in range(1,len(f)))[1];G.append(f[:i]);f=f[i:];m-=1
            G.append(f)
    for a,b in zip(G,G[1:]+[None]):a.append(('',min(b[0][1]-.05 if b else total,a[-1][1]+1.25),0))
    return G
def renglones(g):
    P=[w for w,_,_ in g[:-1]];f=fuente('Oswald-Bold',86);es=20;an=[f.getlength(w) for w in P]
    if sum(an)+es*(len(P)-1)<=880 or len(P)<2:return [list(range(len(P)))],f,an,es
    b=min(range(1,len(P)),key=lambda i:abs(sum(an[:i])-sum(an[i:])));return [list(range(b)),list(range(b,len(P)))],f,an,es
def _c(n):return K.cuadro(n,TXT).tobytes()
if __name__=='__main__':
    K=Corto(sys.argv[1]);K.prepara();TXT='--sintexto' not in sys.argv
    if sys.argv[2]=='--foto':os.makedirs(sys.argv[4],exist_ok=True);[K.cuadro(round(float(s)*K.fps),TXT).save(sys.argv[4]+'/m%06.2f.jpg'%float(s),quality=92) for s in sys.argv[3].split(',')];sys.exit()
    au=[a for a in sys.argv[3:] if a[0]!='-'];p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','%dx%d'%(K.W,K.H),'-r',str(K.fps),'-i','-']+(['-i',au[0],'-map','0:v','-map','1:a','-c:a','aac','-b:a','256k','-ar','48000'] if au else [])+['-c:v','libx264','-preset','medium','-crf','17','-maxrate','16M','-bufsize','32M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709:out_range=tv','-movflags','+faststart','-t',str(K.N/K.fps),sys.argv[2]],stdin=subprocess.PIPE)
    with Pool() as P:
        for n,b in enumerate(P.imap(_c,range(K.N),chunksize=6)):
            p.stdin.write(b)
            if n%240==0:print(n,'/',K.N,flush=True)
    p.stdin.close();sys.exit(p.wait())
