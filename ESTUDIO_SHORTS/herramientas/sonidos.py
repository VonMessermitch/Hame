"""SONIDOS · efectos sintetizados, sin licencias de nadie.
    from sonidos import Pista,viento,paso,lejos,canon,aire,fuego,motor,grillo,pop,metal,olas,animal
    p=Pista(30); p.cama(viento(8),0,8,.3); p.pon(aire(.6),7.8,.2); p.pon(lejos(),12,.6,-.3); p.guarda('efectos.wav')
Regla de oro: cada corte importante lleva su sonido 0,2-0,4 s ANTES del corte. Ejemplo grande: WOJTEK_SHORT/editing/efectos.py"""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
S=48000;R=np.random.default_rng(3);tt=lambda d:np.arange(int(d*S))/S;rui=lambda d:R.normal(size=int(d*S));nor=lambda y:y/(np.abs(y).max()+1e-9)
def F(x,lo=None,hi=None,o=2):return sosfilt(butter(o,[lo,hi],'band',output='sos',fs=S) if lo and hi else butter(o,lo or hi,'high' if lo else 'low',output='sos',fs=S),x)
env=lambda d,a=.3,b=.3:np.clip(tt(d)/a,0,1)*np.clip((d-tt(d))/b,0,1)
def viento(d,lo=160,hi=900):m=int(d*1.6)+3;return nor(F(rui(d),lo,hi,1)*(.55+.45*np.interp(tt(d),np.linspace(0,d,m),R.random(m))))
def paso(p=1.,barro=True):   # p baja = más pesado
    d=.34;t=tt(d);y=np.sin(2*np.pi*(78*p*t-60*t*t))*np.exp(-t*24)*.9+F(rui(d),240,1500,1)*np.exp(-((t-.035)/.03)**2)*1.1
    if barro:y=y+F(rui(d),700,3200,1)*np.exp(-((t-.16)/.05)**2)*.42*(1+.7*np.sin(2*np.pi*31*t))
    return nor(y)
def lejos(d=3.2):t=tt(d);return nor(F(rui(d),None,130)*(np.exp(-t*1.7)+.5*np.exp(-((t-.55)/.25)**2))*np.clip(t/.02,0,1))   # estampido lejano
def canon(d=3.):t=tt(d);return np.tanh(nor(F(rui(d),None,1900,1)*np.exp(-t*13)*1.2+np.sin(2*np.pi*(46*t+2.7*(1-np.exp(-t*18))))*np.exp(-t*5)+F(rui(d),None,170)*np.exp(-t*1.9)*2.2)*2.2)*.9
def aire(d=.6,a=300,b=2600,pico=.7):t=tt(d);return nor(F(rui(d),a,b,1)*np.exp(-((t-d*pico)/(d*.22))**2))   # pasada de aire: el pico cae en el corte
def motor(d,f=31):t=tt(d);j=np.cumsum(R.normal(size=len(t)))*2e-5;return nor(F(sum(np.sin(2*np.pi*f*h*(t+j)+h)/h**.8 for h in(1,2,3,4,6,8))*(1+.35*np.sin(np.pi*f*t))+F(rui(d),200,1200,1)*.5,None,900,1))
def fuego(d):
    y=F(rui(d),None,420,1)*.35
    for _ in range(int(d*22)):i=int(R.random()*max(1,len(y)-900));m=min(int(80+R.random()*500),len(y)-i);y[i:i+m]+=F(R.normal(size=m),900,None,1)*np.exp(-np.arange(m)/(m*.25))*R.random()*1.3
    return nor(y)
def grillo(d):t=tt(d);return np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*38*t)>0)*(np.sin(2*np.pi*1.9*t)>.25)
def olas(d):return nor(F(rui(d),None,700,1)*(.4+.6*np.sin(2*np.pi*.33*tt(d))**2))
def pop(k=72):t=tt(.2);f=440*2**((k-69)/12);return np.sin(2*np.pi*(f*t+f*.35*(1-np.exp(-t*40))/40))*np.exp(-t*26)   # nota corta: para conteos que suben
def metal(f=310):t=tt(.5);return nor(sum(np.sin(2*np.pi*f*r*t)*np.exp(-t*(9+4*i)) for i,r in enumerate((1,1.71,2.43,3.9))))
def animal(f0=250,d=.34):t=tt(d);f=f0*(1+.18*np.sin(np.pi*t/d));y=sum(np.sin(2*np.pi*np.cumsum(f)/S*h)/h for h in range(1,9))*(1+.4*np.sin(2*np.pi*34*t));return nor(F(y+F(rui(d),500,2500,1)*.5,280,2600,1))*np.sin(np.pi*t/d)**.7   # 250 cachorro, 100 adulto
class Pista:
    def __init__(s,total):s.n=int(total*S)+S;s.total=total;s.O=np.zeros((s.n,2));s.E=np.zeros((s.n,2))
    def pon(s,y,t,g=1.,pan=0.,sala=.15):
        i=int(t*S)
        if i<0:y=y[-i:];i=0
        y=y[:max(0,s.n-i)]
        for c,k in((0,np.cos((pan+1)*np.pi/4)),(1,np.sin((pan+1)*np.pi/4))):s.O[i:i+len(y),c]+=y*g*k;s.E[i:i+len(y),c]+=y*g*k*sala
    def cama(s,y,a,b,g=.2,entra=.12,sale=.25):d=b-a+.18;s.pon(np.resize(y,int(d*S))*env(d,entra,sale),a-.06,g,0,.05)
    def guarda(s,f):
        x=tt(1.8)
        for c in(0,1):I=F(R.normal(size=len(x))*np.exp(-x*3.6)*np.clip(x/.01,0,1),150,3500,1);s.O[:,c]+=fftconvolve(s.E[:,c],I/np.sqrt((I**2).sum()))[:s.n]*1.3
        O=np.tanh(s.O[:int(s.total*S)]*1.1);O/=max(1,np.abs(O).max()/.89);wavfile.write(f,S,(O*32000).astype(np.int16))
