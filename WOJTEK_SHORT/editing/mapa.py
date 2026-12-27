"""MAPA · lámina de viaje a la manera de las novelas ilustradas del siglo XIX, dibujada por código. Costas: Natural Earth 1:50 M (dominio público). Sin fronteras: solo tierra, mar y ruta."""
import os,json,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
A=os.path.dirname(os.path.abspath(__file__));E=66;K=.81;LON0,LAT1=6,53;W,H=int(47*K*E),int(34*E);X=lambda lo,la:((lo-LON0)*K*E,(LAT1-la)*E)
RUTA=[(48.5,34.8),(44.4,33.3),(38.5,33.8),(34.9,32.0),(32.3,31.0),(29.9,31.2),(26.5,33.4),(21.8,36.0),(19.0,38.3),(17.23,40.47)]   # Hamadán, Bagdad, el desierto, Palestina, el Canal, Alejandría, mar, Tarento
F=lambda n,t:ImageFont.truetype(A+'/fuentes/'+n+'.ttf',t)
def lamina():
    r=np.random.default_rng(5);n=lambda s:np.asarray(Image.fromarray((r.random((H//s+2,W//s+2))*255).astype(np.uint8)).resize((W,H),3)).astype(np.float32)/255-.5
    m=Image.new('L',(W,H),0);d=ImageDraw.Draw(m);P=[[X(*c) for c in q] for q in json.load(open(A+'/modelos/mapa/costas.json'))]
    ar=lambda q:sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(q,q[1:]+q[:1]))
    for q in sorted(P,key=lambda q:-abs(ar(q))):d.polygon(q,fill=255 if ar(q)>0 else 0)   # los huecos (mar Caspio) van al revés
    t=np.asarray(m).astype(np.float32)[...,None]/255;ma=np.array([146,160,150],np.float32);ti=np.array([214,186,134],np.float32);a=ma*(1-t)+ti*t;a*=(1+.22*n(160)+.14*n(40)+.08*n(6)+.05*n(2))[...,None]
    # aguas: líneas paralelas a la costa
    b=np.asarray(m.filter(ImageFilter.GaussianBlur(26))).astype(np.float32)/255;o=(np.abs(((b*9)%1)-.5)>.42)&(t[...,0]<.5)&(b>.03);a[o]*=.8
    I=Image.fromarray(np.clip(a,0,255).astype(np.uint8));d=ImageDraw.Draw(I,'RGBA')
    for lo in range(5,60,5):d.line([X(lo,60),X(lo,10)],fill=(60,50,40,60),width=2)
    for la in range(15,60,5):d.line([X(0,la),X(60,la)],fill=(60,50,40,60),width=2)
    for q in P:d.line(q+[q[0]],fill=(58,38,24,235),width=4,joint='curve')
    # relieve a pluma: montes
    for (lo,la,k) in((46,35.6,7),(48.5,33.6,8),(42,37.6,7),(33,37.2,6),(23,40.6,6),(15,41.2,5),(10.5,46.3,8),(43.5,42.5,8),(50.6,36,6)):
        for i in range(k):
            x,y=X(lo+(r.random()-.5)*3.4,la+(r.random()-.5)*1.6);h=16+r.random()*16;d.line([(x-h*.8,y),(x,y-h),(x+h*.8,y)],fill=(74,48,30,210),width=4,joint='curve');[d.line([(x+j*4,y-h+j*6),(x+j*4+3,y-3)],fill=(74,48,30,120),width=2) for j in range(1,int(h/6))]
    def esc(s,lo,la,t,c=(70,44,28,235),f='Cinzel-Bold',sep=0):
        x,y=X(lo,la);f=F(f,t);w=sum(f.getlength(k)+sep for k in s);x-=w/2
        for k in s:d.text((x,y),k,font=f,fill=c,anchor='lm');x+=f.getlength(k)+sep
    esc('MAR MEDITERRÁNEO',25.2,34.55,34,(38,52,52,220),sep=7);esc('IRÁN',51.0,33.0,62,sep=14);esc('EGIPTO',29.2,27.6,58,sep=12);esc('ITALIA',13.6,42.8,46,sep=6);esc('MAR CASPIO',50.6,41.2,30,(38,52,52,220),sep=2);esc('MAR NEGRO',35,43.2,38,(38,52,52,220),sep=8);esc('PALESTINA',38.6,31.0,34,sep=3)
    x,y=X(20.6,28.0)   # rosa de los vientos
    for i in range(16):
        g=i*np.pi/8;R=118 if i%4==0 else 78 if i%2==0 else 46;p=lambda a,l:(x+np.sin(a)*l,y-np.cos(a)*l);d.polygon([p(g,R),p(g+.35,26),(x,y)],fill=(92,34,28,235) if i%4==0 else (70,46,30,220));d.polygon([p(g,R),p(g-.35,26),(x,y)],fill=(226,204,160,235))
    d.ellipse([x-128,y-128,x+128,y+128],outline=(70,46,30,200),width=4);d.text((x,y-152),'N',font=F('Cinzel-Bold',40),fill=(92,34,28,240),anchor='mm');return I
def camino():
    p=np.array([X(*c) for c in RUTA]);q=[]
    for i in range(len(p)-1):
        a,b,c,e=p[max(0,i-1)],p[i],p[i+1],p[min(len(p)-1,i+2)]
        for u in np.linspace(0,1,40,endpoint=False):q.append(.5*((2*b)+(c-a)*u+(2*a-5*b+4*c-e)*u*u+(3*b-a-3*c+e)*u**3))
    return np.array(q)
_L=None
def cuadro(t,d):
    """cuadro del mapa en el segundo t de d"""
    global _L
    if _L is None:_L=(lamina(),camino())
    I,q=_L;s=lambda x:x*x*(3-2*x);u=s(min(1,max(0,t/(d*.92))));k=int(2+u*(len(q)-3));g=q[min(len(q)-1,k)];z=1.06-.12*np.sin(u*np.pi)+.1*u;w,h=1080/z,1920/z;cx=np.clip(g[0]*.8+q[0][0]*.2*(1-u)+q[-1][0]*.2*u,w/2,W-w/2);cy=np.clip(g[1]+h*.02,h/2,H-h/2)
    J=I.crop([int(cx-w/2)-4,int(cy-h/2)-4,int(cx+w/2)+4,int(cy+h/2)+4]);ox,oy=int(cx-w/2)-4,int(cy-h/2)-4;D=ImageDraw.Draw(J,'RGBA');largo=0;P=q[:k+1]-[ox,oy];acc=0
    for a,b in zip(P,P[1:]):
        acc+=np.hypot(*(b-a))
        if acc%30<19:D.line([tuple(a+3),tuple(b+3)],fill=(30,14,8,90),width=10);D.line([tuple(a),tuple(b)],fill=(158,30,30,255),width=10)
    for i,(n,an,dx,dy) in((0,('Hamadán','mb',0,-22)),(5,('Alejandría','lt',16,14)),(9,('Tarento','lb',16,-14))):
        if k>=i*40-2 or i==0:
            x,y=np.array(X(*RUTA[i]))-[ox,oy];e=1+.8*max(0,1-abs(k-i*40)/22)*(i>0);D.ellipse([x-13*e,y-13*e,x+13*e,y+13*e],fill=(158,30,30,255),outline=(244,226,186,255),width=5);D.text((x+dx,y+dy),n,font=F('Cinzel-Bold',44),fill=(52,28,16,255),anchor=an,stroke_width=5,stroke_fill=(226,202,154,235))
    x,y=P[-1]
    if k>206:   # barquito de vapor
        v=np.sin(t*7)*2;D.polygon([(x-40,y-6+v),(x+40,y-6+v),(x+28,y+14+v),(x-30,y+14+v)],fill=(48,30,22,255));D.rectangle([x-20,y-20+v,x+18,y-6+v],fill=(232,212,170,255),outline=(48,30,22,255));D.rectangle([x-6,y-44+v,x+6,y-20+v],fill=(158,30,30,255));[D.ellipse([x+12+i*17-9-i*3,y-58-i*9-9-i*3+v,x+12+i*17+9+i*3,y-58-i*9+9+i*3+v],fill=(90,76,62,170-i*45)) for i in range(3)]
    return J.resize((1080,1920),Image.LANCZOS)
if __name__=='__main__':
    import sys;[cuadro(float(a),1.7).save(sys.argv[1]+'/mapa_%s.jpg'%a) for a in sys.argv[2:]]
