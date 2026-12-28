"""Sustitutos dibujados de las cuatro fotos: mismo tamaño y mismos lugares, sin leer ninguna foto."""
import numpy as np
from scipy import ndimage as nd
G=lambda a,s:nd.gaussian_filter(a,s,mode='wrap')
def az(h,w,s,k):
    q=G(np.random.RandomState(k).randn(h,w),s);return q/q.std()
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def trama(h,w,p,k):
    y,x=np.mgrid[0:h,0:w].astype(float);dx=az(h,w,9,k)*.5;dy=az(h,w,9,k+1)*.5
    u=np.sin(2*np.pi*(x+dx)/p)*(.6+.4*az(h,w,(1,7),k+2).clip(-1.5,1.5)*.5);v=np.sin(2*np.pi*(y+dy)/p)*(.6+.4*az(h,w,(7,1),k+3).clip(-1.5,1.5)*.5)
    hi=az(h,w,(.6,8),k+4)*.5+az(h,w,(8,.6),k+5)*.5
    return u*.35+v*.35+hi*.45+az(h,w,.7,k+6)*.25
LONA=np.array([140.,114,85])/255
def lateral():
    h,w=1358,1600;t=trama(h,w,4.2,11);ar=az(h,w,(9,34),21)*.6+az(h,w,(5,15),22)*.4;ma=az(h,w,70,23)*.5+az(h,w,24,24)*.5
    L=1+.075*t+.060*np.tanh(ar)+.045*ma;pe=az(h,w,1.6,25);L-=.16*sm(3.3,4.1,pe)
    return np.clip(LONA*L[...,None]*(1+.02*ma[...,None]*np.array([1,0,-1.2])),0,1)
def arriba():
    h,w=452,442;y,x=np.mgrid[0:h,0:w].astype(float);an=np.arctan2(y-197,x-215);r=np.hypot((x-215)/170,(y-197)/155);q=nd.gaussian_filter1d(np.random.RandomState(31).randn(720),3.4,mode='wrap');q/=q.std()
    pl=np.interp((an+np.pi)/(2*np.pi)*720,np.arange(721),np.r_[q,q[0]]);L=1+.13*np.clip(pl,-2,1.5)*sm(1.25,.85,r)*sm(.62,.80,r)+.05*trama(h,w,3,33)+.04*az(h,w,20,34)
    return np.clip(LONA*L[...,None],0,1)
def frente(): return np.full((496,403,3),LONA)
def uniforme():
    """camisa caqui de campaña en 927 x 1670: cuello abierto con camiseta, tapeta con botones, dos bolsillos de tapa, cinto y pantalón"""
    h,w=1670,927;y,x=np.mgrid[0:h,0:w].astype(float);cx=np.interp(y,[20,90,230,440,592,760],[474,478,480,492,518,520]);X=x-cx
    PA=np.array([.60,.52,.38]);t=trama(h,w,2.6,41);ar=np.tanh(az(h,w,(40,11),42))*.05+np.tanh(az(h,w,(16,30),43))*.03
    ab=np.exp(-((y-525)/45)**2)*np.tanh(az(h,w,(30,6),44))*.09  # frunces sobre el cinto
    L=1+.03*t+ar+ab*(y<565)+.012*az(h,w,60,45)
    def cost(d,on,k=.30):  # costura: surco, canto con luz y pespunte
        nonlocal L;L=L-k*np.exp(-(d/1.5)**2)*on+.07*np.exp(-((d-3)/1.8)**2)*on-.13*np.exp(-((d-8)/1.1)**2)*on*(np.sin((x+y)*.9)>-.3)
    cam=(y<560)
    for s in(-1,1): cost(s*(X-s*15)*-1+0,cam&(y>150),.24)      # tapeta
    def caja(x0,x1,y0,y1,k=.34,som=.12):
        nonlocal L;d=np.maximum(np.maximum(x0-X,X-x1),np.maximum(y0-y,y-y1));L=L-k*np.exp(-(d/1.6)**2)-som*np.exp(-(np.clip(d,0,99)/7)**2)*(d>0)*(y>y0)-.13*np.exp(-((d+7)/1.1)**2)*(np.sin((x+y)*.9)>-.3)+.05*np.exp(-((d+3)/1.6)**2)
    for s in(-1,1):
        a,b=sorted((s*42,s*142));caja(a,b,262,405)
        m=(a+b)/2;pun=300+14*(1-abs(X-m)/50).clip(0,1);d=np.maximum(np.maximum(a-3-X,X-b-3),np.maximum(246-y,y-pun));L=L*(1+.03*(d<0))-.38*np.exp(-(d/1.7)**2)-.16*np.exp(-(np.clip(d,0,99)/8)**2)*(d>0)*(y>250)-.12*np.exp(-((d+7)/1.1)**2)*(np.sin((x+y)*.9)>-.3)
    I=PA*L[...,None]
    # cuello abierto: camiseta verde y dos solapas
    vv=(y<150)&(abs(X)<(150-y)*.42);dv=(abs(X)-(150-y)*.42);ve=np.array([.27,.29,.18])*(1+.05*np.sin(x*1.6)+.05*az(h,w,6,47))[...,None]
    I=np.where(vv[...,None],ve*(1-.45*np.exp(-(dv/9)**2))[...,None],I)
    so=(y<175)&(dv>=0);bo=abs(X)-(18+(175-y)*.62);I=I*(1+.05*(so&(bo<0)&(y<172)))[...,None]*(1-.38*np.exp(-(bo/2)**2)*so*(y<172)-.12*np.exp(-(np.clip(bo,0,99)/9)**2)*(bo>0)*so)[...,None]
    def boton(X0,Y0,r=7.5):
        nonlocal I;d=np.hypot(X-X0,y-Y0);l=(.95-.35*(y-Y0+X-X0)/r/1.4)*(1-.35*np.exp(-((d-r*.62)/1.2)**2));C=np.array([.29,.17,.10])*l[...,None]
        for a in(-2,2):
            for b in(-2,2): C=C*(1-.7*np.exp(-(np.hypot(X-X0-a,y-Y0-b)/1.1)**2))[...,None]
        I=I*(1-.4*np.exp(-((np.hypot(X-X0-1.5,y-Y0-2.5)-r+1)/3)**2)*(d>r))[...,None];q=sm(r+.6,r-.6,d)[...,None];I=I*(1-q)+C*q
    for Y0 in(178,258,340,424,505): boton(0,Y0)
    for s in(-1,1): boton(s*92,296)
    # cinto de cuero con hebilla de bronce
    e=abs(y-592)/38.;cu=np.array([.235,.145,.095])*(1+.10*az(h,w,(1.5,9),48)+.06*az(h,w,14,49))[...,None]*(1.08-.35*e**3)[...,None];cu=cu*(1-.35*np.exp(-((e-.84)/.04)**2)*(np.sin(x*.9)>-.3))[...,None];I=I*(1-.4*np.exp(-(np.clip(abs(y-592)-38,0,99)/6)**2)*(e>=1))[...,None];I=np.where((e<1)[...,None],cu,I)
    d=np.maximum(abs(X)-31,abs(y-592)-44);br=np.array([.62,.50,.27])*(1.05-.012*(y-592)+.10*az(h,w,2,50))[...,None];m=sm(.7,-.7,np.maximum(d,-(d+7)));I=I*(1-.45*np.exp(-(d/4)**2)*(d>0))[...,None];I=I*(1-m[...,None])+br*m[...,None];pu=(abs(y-592)<2.6)&(X>-26)&(X<30);I=np.where(pu[...,None],br*1.05,I)
    # pantalón: bragueta y trabas
    q=(y>632);d=X-12*np.clip((y-632)/30,0,1);I=I*(1-.28*np.exp(-(d/1.6)**2)*q)[...,None]
    for s in(-1,1): m=(abs(X-s*88)<7)&(abs(y-592)<47);d=abs(X-s*88)-7;I=np.where(m[...,None],PA*(.93+.03*t)[...,None],I);I=I*(1-.35*np.exp(-(d/1.6)**2)*(abs(y-592)<47))[...,None]
    return np.clip(I,0,1).astype(np.float32)
if __name__=='__main__':
    from PIL import Image
    for n,f in(('lat',lateral),('arr',arriba),('uni',uniforme)): Image.fromarray((f()*255).astype('u1')).save(n+'.png')
