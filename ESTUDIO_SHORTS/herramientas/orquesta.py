"""ORQUESTA · cuerdas, piano, arpa y acordeón en Python, con muestras libres ya afinadas (Universidad de Iowa y FreePats; ver WOJTEK_SHORT/research/creditos.md).
    from orquesta import Orquesta
    o=Orquesta(30); o.seccion([50,57,62],0,4); o.toca('violonchelo','A3',0,1.5); o.arpegio('arpa',['D3','A3','D4','F4'],0,3); o.bombo(0); o.guarda('musica.wav')
Tiempos en segundos; notas en MIDI o en letras (C4, F#3, Bb2). Ejemplo grande: WOJTEK_SHORT/editing/musica.py"""
import os,re,json,subprocess,functools,numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
from scipy.io import wavfile
S=48000;A=os.path.dirname(os.path.abspath(__file__));W=os.path.join(A,'../../WOJTEK_SHORT');I=os.environ.get('INSTRUMENTOS',W+'/audio/instrumentos')+'/';AF=json.load(open(os.environ.get('AFINACION',W+'/editing/afinacion.json')))
NIV=dict(cuerdas=(.62,.55),solo=(.9,.42),arpa=(.85,.4),piano=(.8,.3),acordeon=(.75,.32),perc=(.9,.25))   # volumen y sala de cada pista
def midi(s):
    if not isinstance(s,str):return s
    a=re.fullmatch(r'([A-G])([#b]?)(\d)',s);return dict(zip('CDEFGAB',(0,2,4,5,7,9,11)))[a[1]]+{'#':1,'b':-1,'':0}[a[2]]+12*(int(a[3])+1)
@functools.lru_cache(None)
def _lee(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(S),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
class Orquesta:
    def __init__(s,total,semilla=7):s.total=total;s.n=int((total+4)*S);s.B={};s.R=np.random.default_rng(semilla);s.K={d:sorted(int(f[:-5]) for f in os.listdir(I+d)) for d in os.listdir(I)}
    def nota(s,ins,k,dur,v=.7,var=0,des=0.):   # la muestra más cercana, llevada de tono; cuerdas y acordeón sostienen en bucle
        k=midi(k);ks=s.K[ins];q=sorted(ks,key=lambda a:abs(a-k))[min(var,len(ks)-1)];x=_lee(I+ins+'/%d.flac'%q);m=int((dur+.5)*S);t=np.arange(m)/S;pos=np.arange(m)*2**((k-q+des-AF[ins][str(q)])/12);arco=ins in('violin','violonchelo','acordeon')
        if arco:
            a,b=int(.32*len(x)),int(.62*len(x));o=pos>a;z=(pos[o]-a)%(2*(b-a));pos[o]=a+np.where(z<b-a,z,2*(b-a)-z)
            if ins!='acordeon':pos=pos+np.cumsum(np.sin(2*np.pi*5.4*t+var)*np.clip(t-.25,0,.35)*.012)
        pos=np.clip(pos,0,len(x)-1.01);i=pos.astype(int);y=x[i]*(1-(pos-i))+x[i+1]*(pos-i)
        e=np.clip(t/(.09 if ins!='acordeon' else .05),0,1)**.7*np.clip((dur+.22-t)/.28,0,1)*(.82+.18*np.sin(np.pi*np.clip(t/dur,0,1))) if arco else np.clip((dur+.45-t)/.4,0,1)
        return (y*e*v*.12/(np.sqrt((x[:int(.8*S)]**2).mean())+1e-6)).astype(np.float32)
    def pon(s,pista,y,t,g=1.,pan=0.):
        X=s.B.setdefault(pista,np.zeros((s.n,2),np.float32));i=int(t*S)
        if i<0:y=y[-i:];i=0
        y=y[:max(0,s.n-i)]
        for c,f in((0,np.cos),(1,np.sin)):X[i:i+len(y),c]+=y*g*f((pan+1)*np.pi/4)
    def toca(s,ins,k,t,dur,v=.8,pan=0.,pista=None):s.pon(pista or(ins if ins in NIV else 'solo'),s.nota(ins,k,dur,v),t,1,pan)
    def seccion(s,ks,t,dur,v=.45):   # cinco copias distintas de cada nota: suena a grupo, no a una sola cuerda
        for k in map(midi,ks):
            for c in range(5):s.pon('cuerdas',s.nota('violonchelo' if k<60 else 'violin',k,dur,v,c%3,(s.R.random()-.5)*.16),t+s.R.random()*.05,.3,(c-2)*.36)
    def melodia(s,ins,notas,t,pulso,v=.8,pan=0.,liga=1.04):   # notas: [('A3',1.5),('B3',.5),(None,1)…]
        for k,d in notas:
            if k is not None:s.toca(ins,k,t,d*pulso*liga,v,pan)
            t+=d*pulso
        return t
    def arpegio(s,ins,ks,t,dur,v=.5,pan=0.,n=6):
        for i in range(n):s.toca(ins,ks[(0,1,2,3,2,1)[i%6]%len(ks)],t+dur*i/n,dur*.75,v*(1 if i%3 else 1.2),pan+(i%3-1)*.2)
    def bombo(s,t,v=1.,f=55.,d=.9):x=np.arange(int(d*S))/S;y=np.sin(2*np.pi*(f*x+1-np.exp(-x*22)))*np.exp(-x*4.6)+.25*sosfilt(butter(2,300,output='sos',fs=S),s.R.normal(size=len(x)))*np.exp(-x*38);s.pon('perc',(y*v*.5).astype(np.float32),t)
    def caja(s,t,v=.4):x=np.arange(int(.22*S))/S;y=sosfilt(butter(2,[700,5200],'band',output='sos',fs=S),s.R.normal(size=len(x)))*np.exp(-x*24)+.5*np.sin(2*np.pi*176*x)*np.exp(-x*30);s.pon('perc',(y*v*.3).astype(np.float32),t,1,.15)
    def guarda(s,f,sala=2.8):
        x=np.arange(int(sala*S))/S;IR=np.stack([sosfilt(butter(1,[180,4200],'band',output='sos',fs=S),s.R.normal(size=len(x)))*np.exp(-x*7/sala)*np.clip(x/.018,0,1) for _ in(0,1)],1);IR/=np.sqrt((IR**2).sum(0));O=np.zeros((s.n,2),np.float32)
        for p,X in s.B.items():
            g,w=NIV.get(p,(.8,.35));X=X*g;O+=X*(1-w*.4)
            for c in(0,1):O[:,c]+=fftconvolve(X.mean(1)*.6+X[:,c]*.4,IR[:,c])[:s.n]*w
        O=sosfilt(butter(2,32,'high',output='sos',fs=S),O[:int(s.total*S)],axis=0);O/=np.abs(O).max()/.8+1e-9;wavfile.write(f,S,(np.tanh(O*1.15)/1.15*32000).astype(np.int16))
