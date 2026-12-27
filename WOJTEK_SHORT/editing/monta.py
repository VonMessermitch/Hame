"""MONTAJE · python3 monta.py salida.mp4 audio.wav [--foto s,s,... carpeta] [--sintexto]
Lee cuadros/pintado/tNN, linea.json, palabras.json. Fundidos a pincelada, mapa, rótulos y subtítulos palabra por palabra. 1080×1920 a 24."""
import sys,os,json,subprocess,functools,numpy as np
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont,ImageFilter
A=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,A);import mapa
L=json.load(open(A+'/linea.json'));PAL=json.load(open(A+'/palabras.json'));W,H=1080,1920;FPS=24;N=round(L['total']*FPS);TO=[(k,round(t*FPS)) for k,t in L['tomas']];FI=dict(zip([a[0] for a in TO],[a[1] for a in TO[1:]]+[N]));IN=dict(TO);TXT='--sintexto' not in sys.argv
MAPA=36   # cuadros de mapa al comienzo de t11
BROCHA={'t03':(1,0),'t06':(0,-1),'t07':(1,0),'t11':(-1,.3),'t13':(0,1),'t19':(1,.2),'t20':(0,-1),'t22':(-1,0),'t25':(0,1),'t26':(1,0),'t27':(0,-1),'t28':(-1,0)};NB=8
F=functools.lru_cache(None)(lambda n,t:ImageFont.truetype(A+'/fuentes/'+n+'.ttf',t))
cl=lambda x,a=0,b=1:min(b,max(a,x));sua=lambda x:(lambda u:u*u*(3-2*u))(cl(x))
@functools.lru_cache(None)
def cerdas(dx,dy):   # máscara de avance de la pincelada: dirección más cerdas
    r=np.random.default_rng(4);X,Y=np.meshgrid(np.linspace(0,1,270),np.linspace(0,1,480));g=X*dx+Y*dy;g=(g-g.min())/(g.max()-g.min());z=(24,3) if abs(dx)>=abs(dy) else (3,24)
    a=np.asarray(Image.fromarray((r.random((480//z[1] if z[1]<9 else 480//z[1],270//z[0]))*255).astype(np.uint8)).resize((270,480),2)).astype(np.float32)/255;b=np.asarray(Image.fromarray((r.random((40,24))*255).astype(np.uint8)).resize((270,480),3)).astype(np.float32)/255
    m=g*.62+a*.24+b*.14;m=(m-m.min())/(m.max()-m.min());return np.asarray(Image.fromarray(m.astype(np.float32)).resize((W,H),Image.BILINEAR))
def crudo(k,i):   # cuadro i (desde su comienzo) de la toma k
    if k=='t11' and i<MAPA+(NB if i<0 else 0):return mapa.cuadro(i/FPS,MAPA/FPS)
    d=A+'/cuadros/pintado/'+k;i=min(i,FI[k]-IN[k]+NB-1)
    while not os.path.exists(d+'/c%04d.jpg'%i) and i>0:i-=1
    return Image.open(d+'/c%04d.jpg'%i).convert('RGB') if os.path.exists(d+'/c%04d.jpg'%i) else Image.new('RGB',(W,H),(90,84,74))
def imagen(n):
    k=[a for a,s in TO if s<=n][-1];i=n-IN[k];I=crudo(k,i)
    def brocha(J,I,u,dr):m=cerdas(*dr);a=np.clip((u*1.16-m)/.09,0,1)[...,None];bo=np.exp(-((u*1.16-m-.05)/.05)**2)[...,None]*.22;return Image.fromarray(np.clip((np.asarray(J)*(1-a)+np.asarray(I)*a)*(1-bo),0,255).astype(np.uint8))
    if k in BROCHA and i<NB:p=TO[[a for a,_ in TO].index(k)-1][0];I=brocha(crudo(p,FI[p]-IN[p]+i),I,(i+1)/(NB+1),BROCHA[k])
    if k=='t11' and MAPA<=i<MAPA+NB:I=brocha(mapa.cuadro(MAPA/FPS,MAPA/FPS),I,(i-MAPA+1)/(NB+1),(-1,0))
    j=n-(N-12)   # bucle: los últimos 12 cuadros ya son el comienzo de la caminata (t00), que sigue en el primer cuadro del video
    if j>=-8:
        J=Image.open(A+'/cuadros/pintado/t00/c%04d.jpg'%max(0,j)).convert('RGB');I=J if j>=0 else Image.blend(I,J,(j+9)/9)
    return I
# ---------- textos
def capa(fn,cx,cy,al=1.,esc=1.,rot=0):   # texto en capa propia, con sombra de tinta
    im,al=fn() if al is None else fn(),al
    if esc!=1 or rot:im=im.resize((max(1,int(im.width*esc)),max(1,int(im.height*esc))),Image.BICUBIC);im=im.rotate(rot,Image.BICUBIC,expand=True) if rot else im
    if al<1:im=im.copy();im.putalpha(im.getchannel('A').point(lambda v:int(v*al)))
    return im,(int(cx-im.width/2),int(cy-im.height/2))
@functools.lru_cache(600)
def letrero(s,f,t,c,sep=0,som=9,borde=0,tinta=(18,12,8)):
    F_=F(f,t);w=sum(F_.getlength(k)+sep for k in s)-sep;p=som*4+8;im=Image.new('RGBA',(int(w)+2*p,int(t*1.5)+2*p),(0,0,0,0))
    def esc(d,c,b):
        x=p
        for k in s:d.text((x,im.height/2),k,font=F_,fill=c,anchor='lm',stroke_width=b,stroke_fill=c);x+=F_.getlength(k)+sep
    so=Image.new('RGBA',im.size,tinta+(0,));esc(ImageDraw.Draw(so),tinta+(255,),borde+4);so=so.filter(ImageFilter.GaussianBlur(som));al=so.getchannel('A').point(lambda v:min(255,int(v*1.5)));so.putalpha(al);d=ImageDraw.Draw(so)
    if borde:esc(d,tinta+(255,),borde)
    esc(d,c+(255,),0);return so
CREMA,ORO,ROJO=(246,232,204),(255,196,74),(196,42,40)
SUELTAS=set('y e o u a de del en el la los las un una su sus lo que no con por al se era tuvo'.split())   # un renglón no termina en estas palabras
def grupos():   # subtítulos: frases enteras, partidas en trozos parejos de hasta 27 letras
    G=[]
    for k,t0 in L['voz'].items():
        P=[(w,t0+a,t0+b) for w,a,b in PAL[k]['palabras']];fr=[[]]
        for w in P:
            fr[-1].append(w)
            if w[0][-1] in '.…' or w[0][-1]==',' and len(' '.join(x[0] for x in fr[-1]))>11:fr.append([])
        for f in filter(None,fr):
            la=lambda g:len(' '.join(x[0] for x in g));m=-(-la(f)//27)
            while m>1:   # el corte que deja el trozo más largo lo más corto posible
                be=min((max(la(f[:i]),la(f[i:])/(m-1))+9*(f[i-1][0].lower() in SUELTAS),i) for i in range(1,len(f)));G.append(f[:be[1]]);f=f[be[1]:];m-=1
            G.append(f)
    for a,b in zip(G,G[1:]+[None]):a.append(('',min((b[0][1]-.05 if b else L['total']),a[-1][1]+1.25),0))
    return G
GR=grupos()
def renglones(g):
    P=[w for w,_,_ in g[:-1]];f=F('Oswald-Bold',86);es=20;an=[f.getlength(w) for w in P];tot=sum(an)+es*(len(P)-1)
    if tot<=880:return [list(range(len(P)))],f,an,es
    b=min(range(1,len(P)),key=lambda i:abs(sum(an[:i])-sum(an[i:])));return [list(range(b)),list(range(b,len(P)))],f,an,es
def subtitulo(I,s):
    for g in GR:
        if g[0][1]-.05<=s<g[-1][1]:
            R,f,an,es=renglones(g);y=1392-(len(R)-1)*56;en=sua((s-g[0][1]+.05)/.12)
            for r in R:
                x=540-(sum(an[i] for i in r)+es*(len(r)-1))/2
                for i in r:
                    w,a,b=g[i];act=a-.03<=s<((g[i+1][1] if i+2<len(g) else 1e9)-.03);q=s-a;e=1+.13*np.exp(-((q-.05)/.07)**2) if act else 1;dicha=s>=a-.03
                    im,p=capa(lambda:letrero(w,'Oswald-Bold',86,ORO if act else CREMA,0,8,3),x+an[i]/2,y+(1-en)*22,(1 if dicha else .62)*en,e);I.paste(im,p,im);x+=an[i]+es
                y+=112
def pone(I,s,a,b,txt,y,f='Cinzel-Bold',t=60,c=CREMA,sep=6,modo='',som=10,borde=0,rot=0,cx=540):
    if not a<=s<b:return
    q=s-a;al=sua(q/.25)*sua((b-s)/.25);e=1.
    if modo=='golpe':al=sua(q/.05)*sua((b-s)/.2);e=1+(.55 if t<150 or s<3 else .22)*np.exp(-q*15)+.015*q
    if modo=='sello':al=sua(q/.05)*sua((b-s)/.15)*.95;e=1+.9*np.exp(-q*20)
    if modo=='maquina':n=int(q*26)+1;n=min(n,len(txt));im,p=capa(lambda:letrero(txt,f,t,c,sep,som,borde),cx,y,al);x=som*4+8+sum(F(f,t).getlength(k)+sep for k in txt[:n]);m=im.crop((0,0,int(x)+2 if n<len(txt) else im.width,im.height));I.paste(m,p,m);return
    im,p=capa(lambda:letrero(txt,f,t,c,sep,som,borde),cx,y,al,e,rot);I.paste(im,p,im)
def raya(I,s,a,b,y,w=300,c=(200,60,50)):
    if not a<=s<b:return
    k=sua((s-a)/.5)*sua((b-s)/.25);w*=k;d=ImageDraw.Draw(I,'RGBA');d.rectangle([540-w,y,540+w,y+5],fill=(246,232,204,int(235*k)));d.rectangle([540-w,y+6,540+w,y+11],fill=c+(int(235*k),))
def lugar(I,s,a,b,x,z='',y=300):pone(I,s,a,b,x,y,t=74 if len(x)<16 else 60,modo='maquina',sep=5);raya(I,s,a+.1,b,y+58);z and pone(I,s,a+.3,b,z,y+112,f='Oswald-SemiBold',t=50,sep=7)
def rotulos(I,s):
    if s<1.84:pone(I,s,-.3,1.84,'¿UN OSO',330,'Oswald-Bold',168,CREMA,2,'golpe',14,5);pone(I,s,.16 if s>.3 else -.3,1.84,'EN EL EJÉRCITO?',512,'Oswald-Bold',132,ORO,1,'golpe',14,5)
    pone(I,s,2.1,5.2,'Recreación animada',208,'Oswald-SemiBold',36,CREMA,3)
    lugar(I,s,5.55,8.6,'IRÁN','PRIMAVERA DE 1942');lugar(I,s,25.35,27.05,'ALEJANDRÍA','FEBRERO DE 1944')
    if 21.6<=s<23.42:pone(I,s,21.64,23.42,'WOJTEK',232,'Cinzel-Bold',172,CREMA,8,'golpe',16,3);raya(I,s,21.75,23.42,330,300);pone(I,s,21.95,23.42,'«el guerrero sonriente»',386,'Oswald-SemiBold',58,ORO,2)
    if 28.66<=s<29.86:pone(I,s,28.66,29.86,'SOLDADO WOJTEK',330,'Oswald-Bold',118,ROJO,5,'sello',7,2,4,540);pone(I,s,28.86,29.86,'22.ª COMPAÑÍA DE SUMINISTRO DE ARTILLERÍA',452,'Oswald-SemiBold',44,CREMA,2,'sello',9,0,4,540)
    lugar(I,s,30.1,34.1,'MONTE CASSINO','ITALIA · MAYO DE 1944')
    pone(I,s,38.75,45.8,'SEGÚN TESTIGOS',216,'Oswald-SemiBold',44,CREMA,7);raya(I,s,38.75,45.8,254,150)
    pone(I,s,46.1,47.9,'SIN FOTOGRAFÍA CONOCIDA',300,'Oswald-SemiBold',46,CREMA,5)
    lugar(I,s,53.45,56.7,'ESCOCIA','1946 – 1947');lugar(I,s,57.05,59.75,'EDIMBURGO','NOVIEMBRE DE 1947')
    pone(I,s,62.95,65.0,'1963',360,'Cinzel-Bold',150,CREMA,14)
    if 69.05<=s<71.45:pone(I,s,69.05,71.45,'NIE ZAPOMNIMY',360,'Cinzel-Bold',98,CREMA,6);raya(I,s,69.2,71.45,436,330)
def cuadro(n,txt=True):
    I=imagen(n).convert('RGB');s=n/FPS
    if txt:rotulos(I,s);subtitulo(I,s)
    return I
def _c(n):return cuadro(n,TXT).tobytes()
if __name__=='__main__':
    if '--foto' in sys.argv:
        i=sys.argv.index('--foto');os.makedirs(sys.argv[i+2],exist_ok=True);[cuadro(round(float(s)*FPS),TXT).save(sys.argv[i+2]+'/m%06.2f.jpg'%float(s),quality=92) for s in sys.argv[i+1].split(',')];sys.exit()
    sal,au=sys.argv[1:3];p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','%dx%d'%(W,H),'-r',str(FPS),'-i','-','-i',au,'-map','0:v','-map','1:a','-c:v','libx264','-preset','medium','-crf','17','-maxrate','16M','-bufsize','32M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart','-t',str(N/FPS),sal],stdin=subprocess.PIPE)
    with Pool(4) as P:
        for n,b in enumerate(P.imap(_c,range(N),chunksize=6)):
            p.stdin.write(b)
            if n%240==0:print(n,'/',N,flush=True)
    p.stdin.close();sys.exit(p.wait())
