"""Pisadas del desfile a partir de grabaciones: corta cada golpe y lo pone donde el pie toca el piso.
   tacos(wav) y cascos(wav) devuelven golpes sueltos; marcha() y caballos() arman la pista. Las usa mezcla.py si hay CARPETA/pisadas/tacos.wav y cascos.wav"""
import subprocess,numpy as np
S=44100
def lee(f,af): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(S),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
def golpes(f,sep,cola,af,umbral):
    """[(señal)], cada una arranca 12 ms antes del ataque; parejas en volumen"""
    y=lee(f,af); b=int(S*.004); e=np.sqrt((y[:len(y)//b*b].reshape(-1,b)**2).mean(1)); p=np.percentile(e,99.6)*umbral; L=[]; i=0; n=int(sep/.004)
    while i<len(e):
        if e[i]>p:
            j=i
            while j>0 and e[j-1]>p*.3 and i-j<8: j-=1
            a=j*b-int(.012*S); z=a+int(cola*S)
            if a>=0 and z<=len(y): g=y[a:z].copy(); m=int(.008*S); g[:m]*=np.linspace(0,1,m); q=int(cola*.55*S); g[-q:]*=np.cos(np.linspace(0,np.pi/2,q))**2; L.append(g/np.sqrt((g[:int(.12*S)]**2).mean()))
            i+=n
        else: i+=1
    return L
def pon(X,g,t,gi,gd):
    a=int((t-.012)*S)
    if a<0 or a+len(g)>len(X): return
    X[a:a+len(g),0]+=g*gi; X[a:a+len(g),1]+=g*gd
def marcha(X,G,t0,t1,per,vol,rnd):
    """una compañía al mismo pie: cada paso, un golpe distinto y otros dos apenas corridos, abiertos a los lados. vol(t) en dB"""
    t=t0; ult=-1; n=0
    while t<t1:
        k=rnd.permutation(len(G)); k=[q for q in k if q!=ult][:3]; ult=k[0]; v=10**(vol(t)/20)*rnd.uniform(.92,1.06)
        pon(X,G[k[0]],t,v*.8,v*.8); pon(X,G[k[1]],t+rnd.uniform(.004,.014),v*.42,v*.1); pon(X,G[k[2]],t+rnd.uniform(.006,.018),v*.1,v*.42); t+=per; n+=1
    return n
def caballos(X,G,C,t0,t1,vol,rnd):
    """C: [(ciclo en s, fase, dB, lado -1..1)] un caballo por renglón, cuatro cascos por ciclo"""
    n=0
    for per,fa,db,pa in C:
        t=t0+(1-fa)%.25*per; i=0
        while t<t1:
            v=10**((vol(t)+db)/20)*rnd.uniform(.7,1.1); pon(X,G[rnd.integers(len(G))],t+rnd.uniform(-.008,.008),v*np.sqrt((1-pa)/2),v*np.sqrt((1+pa)/2)); t+=per/4; n+=1
    return n
