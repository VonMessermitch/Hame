"""EFECTOS · python3 efectos.py salida.wav   Todo sintetizado aquí, salvo: búho y gruñido (Freesound, CC0; ver research/creditos.md) y lluvia (Freesound 584945, CC0)."""
import sys,os,json,subprocess,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
A=os.path.dirname(os.path.abspath(__file__));BA=A+'/../../operacion-plata/banco/';S=48000;L=json.load(open(A+'/linea.json'));TOT=L['total'];n=int(TOT*S)+S;R=np.random.default_rng(3);O=np.zeros((n,2),np.float32);SE=np.zeros((n,2),np.float32)
E=dict(L['tomas']);fin=dict(zip([a[0] for a in L['tomas']],[a[1] for a in L['tomas'][1:]]+[TOT]))
F=lambda x,lo=None,hi=None,o=2:sosfilt(butter(o,[lo,hi],'band',output='sos',fs=S) if lo and hi else butter(o,lo or hi,'high' if lo else 'low',output='sos',fs=S),x)
rui=lambda d:R.normal(size=int(d*S)).astype(np.float32);tt=lambda d:np.arange(int(d*S))/S
def pon(y,t,g=1.,pan=0.,sala=.15):
    i=int(t*S)
    if i<0:y=y[-i:];i=0
    y=np.asarray(y,np.float32)[:max(0,n-i)]
    for c,k in((0,np.cos((pan+1)*np.pi/4)),(1,np.sin((pan+1)*np.pi/4))):O[i:i+len(y),c]+=y*g*k;SE[i:i+len(y),c]+=y*g*k*sala
lee=lambda f,r=1.:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-af','asetrate=%d,aresample=%d'%(int(S*r),S) if r!=1 else 'anull','-ar',str(S),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
nor=lambda y:y/(np.abs(y).max()+1e-9)
env=lambda d,a=.3,b=.3:np.clip(tt(d)/a,0,1)*np.clip((d-tt(d))/b,0,1)
def cama(k,y,g,a=.12,b=.25):   # ambiente de una toma, con entrada y salida cortas
    t0,t1=E[k]-.06,fin[k]+.12;d=t1-t0;z=np.resize(y,int(d*S))*env(d,a,b);pon(z,t0,g,0,.05)
def viento(d,lo=160,hi=900,s=.5):
    x=rui(d);t=tt(d);a=F(x,lo,hi,1);q=.55+.45*np.interp(t,np.linspace(0,d,int(d*1.6)+3),R.random(int(d*1.6)+3));return nor(a*q)*s
def paso(p=1.,barro=True):   # pie en el barro: golpe sordo y succión
    d=.34;t=tt(d);y=np.sin(2*np.pi*(78*p*t-60*t*t))*np.exp(-t*24)*.9+F(rui(d),240,1500,1)*np.exp(-((t-.035)/.03)**2)*1.1
    if barro:y+=F(rui(d),700,3200,1)*np.exp(-((t-.16)/.05)**2)*.42*(1+.7*np.sin(2*np.pi*31*t))
    return nor(y)
def lejos(d=3.2,g=1.):   # estampido lejano: onda grave que rueda
    t=tt(d);y=F(rui(d),None,130,2)*(np.exp(-t*1.7)+.5*np.exp(-((t-.55)/.25)**2))*np.clip(t/.02,0,1);return nor(y)*g
def canon():   # 25 libras a treinta metros
    d=3.;t=tt(d);y=F(rui(d),None,1900,1)*np.exp(-t*13)*1.2+np.sin(2*np.pi*(46*t+16*(1-np.exp(-t*18))/18*3))*np.exp(-t*5)+F(rui(d),None,170,2)*np.exp(-t*1.9)*2.2;return np.tanh(nor(y)*2.2)*.9
def aire(d,a=300,b=2600,pico=.7):   # pasada de aire para los cortes
    t=tt(d);x=rui(d);k=np.exp(-((t-d*pico)/(d*.22))**2);y=F(x,a,b,1)*k;return nor(y)
def motor(d,f=31):t=tt(d);j=np.cumsum(R.normal(size=len(t)))*2e-5;y=sum(np.sin(2*np.pi*f*h*(t+j)+h)/h**.8 for h in(1,2,3,4,6,8))*(1+.35*np.sin(2*np.pi*f/2*t))+F(rui(d),200,1200,1)*.5;return nor(F(y,None,900,1))
def fuego(d):
    y=F(rui(d),None,420,1)*.35
    for _ in range(int(d*22)):
        i=int(R.random()*(len(y)-900));m=int(80+R.random()*500);y[i:i+m]+=F(R.normal(size=m),900,None,1)*np.exp(-np.arange(m)/(m*.25))*R.random()*1.3
    return nor(y)
def pop(k):t=tt(.2);f=440*2**((k-69)/12);return np.sin(2*np.pi*(f*t+f*.35*(1-np.exp(-t*40))/40))*np.exp(-t*26)
grun=nor(lee(BA+'a_grune.mp3',.62));buho=nor(lee(BA+'a_buho1.mp3'));llu=nor(lee(BA+'lluvia_b.mp3'))
# gancho
cama('t01',viento(4),.2);cama('t02',viento(5),.2)
for i in range(9):pon(paso(1+R.random()*.2),.04+i*.27+R.random()*.05,.32,(i%3-1)*.4)
for i,t in enumerate((.12,.52,1.0,1.5,1.95,2.4,2.85,3.3,3.75,4.2,4.65)):pon(paso(.55),t,.85 if i<4 else .5,0,.3)
for i in range(26):pon(paso(1+R.random()*.3),1.95+i*.13+R.random()*.06,.13,R.random()*1.4-.7)
pon(grun[:int(1.3*S)]*env(1.3,.1,.5)[:len(grun[:int(1.3*S)])],.55,.36,0,.4);pon(aire(.7),1.45,.22);pon(aire(.9,200,1600),4.75,.32)
# Irán
for k in('t03','t04','t05'):cama(k,viento(4,260,1700,.5),.3)
cama('t03',motor(4,27),.13);pon(aire(.6),8.45,.18);pon(aire(1.7,500,6500,.62),12.75,.5,.2,.4);cama('t06',viento(3,200,900,.5),.16)
def cachorro(f0,d):t=tt(d);f=f0*(1+.18*np.sin(np.pi*t/d));y=sum(np.sin(2*np.pi*np.cumsum(f)/S*h)/h for h in range(1,9))*(1+.4*np.sin(2*np.pi*34*t));return nor(F(y+F(rui(d),500,2500,1)*.5,280,2600,1))*np.sin(np.pi*t/d)**.7
pon(cachorro(250,.34),9.35,.2);pon(cachorro(290,.24),9.78,.14);pon(cachorro(270,.3),11.6,.13)
# familia
g=[];d=3.4;cama('t07',fuego(d),.09)
for i in range(6):pon(F(rui(.12),500,2400,1)*np.hanning(int(.12*S)),14.9+i*.44,.06);pon(np.sin(2*np.pi*(320+i*20)*tt(.09)*(1+tt(.09)*5))*np.exp(-tt(.09)*40),14.98+i*.44,.07)
def grillo(d):t=tt(d);return np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*38*t)>0)*(np.sin(2*np.pi*1.9*t)>.25)
cama('t08',grillo(3),.018);pon(buho[:int(1.5*S)],18.0,.12,.6,.5);t=tt(1.6);pon(F(rui(1.6),180,900,1)*np.sin(np.pi*t/1.6)**2,17.9,.1)
for i in range(6):pon(aire(.26,500,4200,.75),19.05+i*.375,.17,(-1)**i*.35);pon(pop(65+i*3),19.27+i*.375,.1,0,.3)
pon(lejos(1.6),21.66,.55);pon(grun[int(.4*S):int(1.6*S)]*env(1.2,.15,.6)[:len(grun[int(.4*S):int(1.6*S)])],22.3,.26,0,.3)
# puerto
t=tt(3.8);olas=F(rui(3.8),None,700,1)*(.4+.6*np.sin(2*np.pi*.33*t)**2);cama('t11',nor(olas),.2);d=2.;t=tt(d);boc=sum(np.sin(2*np.pi*98*h*t+h)/h for h in(1,2,3,4,5))*env(d,.12,.7);pon(nor(boc),23.55,.17,-.3,.8)
for i in range(9):pon(nor(F(rui(.12),160,900,1)*np.exp(-tt(.12)*45)),24.4+i*.36,.13,-.4+.05*i)
for i in range(5):pon(paso(1.1,False),27.2+i*.28,.12,-.5+.2*i)
t=tt(.5);pon(np.sin(2*np.pi*(2100*t+20*np.sin(2*np.pi*26*t)/26))*env(.5,.02,.1),27.15,.05,.4,.5);pon(cachorro(105,.55),29.3,.24,0,.3)
# Monte Cassino
for a,g,p in((30.35,.55,-.4),(31.2,.75,.3),(31.5,.45,-.6),(32.25,.7,.1),(33.0,.6,.6),(33.4,.5,-.3),(34.3,.4,0),(35.0,.6,.4),(35.65,.45,-.5),(38.95,.5,.2),(40.1,.7,-.3),(41.1,.5,.5),(42.1,.5,-.4),(43.8,.45,.4),(44.7,.55,-.2)):pon(lejos(3,1),a,g*.8,p,.3)
cama('t13',viento(5,120,600,.5),.3);cama('t14',motor(2.2,34),.42)
for q in(.42,1.45):pon(canon(),36.125+q,.85 if q<1 else .5,.25,.35);[pon(F(rui(.05),2000,7000,1)*np.exp(-tt(.05)*70),36.125+q+.35+R.random()*.5,.05,R.random()-.5) for _ in range(5)]
for k in('t15','t16','t17','t18'):cama(k,viento(4,120,700,.5),.2)
for i in range(8):pon(paso(1+R.random()*.2),36.3+i*.29,.14,R.random()-.5)
pon(aire(1.6,90,700,.6),39.4,.5,0,.3);pon(grun*env(len(grun)/S,.2,.8)[:len(grun)],39.2,.42,0,.4)
met=lambda f:sum(np.sin(2*np.pi*f*r*tt(.5))*np.exp(-tt(.5)*(9+4*i)) for i,r in enumerate((1,1.71,2.43,3.9)))
pon(nor(met(310)),42.62,.16,0,.3);pon(paso(.8,False),42.6,.4);[pon(paso(.5),43.7+i*.62,.75,0,.3) for i in range(4)];[pon(paso(1+R.random()*.2),43.7+i*.21,.16,R.random()*1.2-.6) for i in range(10)]
# la foto y el emblema
cama('t19',llu,.36);cama('t22',llu,.26);pon(aire(.5),45.65,.2)
for i in range(9):d=.24;pon(nor(F(rui(d),1400,5200,1)*np.sin(np.pi*tt(d)/d)**1.4),48.08+i*.23,.09,(-1)**i*.3)
pon(aire(.7,200,2200),50.35,.2);cama('t21',viento(3,300,1500,.5),.1);pon(cachorro(100,.5),51.7,.15)
# Escocia y zoológico
[pon(paso(1+R.random()*.15),53.4+i*.36,.13,-.2+R.random()*.3) for i in range(9)];cama('t23',viento(4,200,1000,.5),.12);cama('t24',viento(4,200,1000,.5),.12);pon(nor(met(180)),56.9,.12,-.2,.7);pon(cachorro(95,.8),61.0,.3,0,.4)
# 1963, el fuego y el final
cama('t25',viento(3,260,1100,.5),.34);cama('t26',fuego(4),.2,.4);cama('t27',viento(3,300,1500,.5),.1);pon(aire(1.2,150,1500,.7),68.1,.25)
for i in range(4):pon(paso(.6,False),69.0+i*.62,.13,.15)
cama('t28',viento(4),.2,.2,.05);[pon(paso(.55),71.7+i*.55,.2*(.8**i),.3) for i in range(4)]
m=int(1.8*S);x=np.arange(m)/S
for c in(0,1):I=R.normal(size=m)*np.exp(-x*3.6)*np.clip(x/.01,0,1);I=F(I,150,3500,1);O[:,c]+=fftconvolve(SE[:,c],I/np.sqrt((I**2).sum()))[:n]*1.3
O=O[:int(TOT*S)];O=np.tanh(O*1.1);O/=max(1,np.abs(O).max()/.89)
from scipy.io import wavfile;wavfile.write(sys.argv[1],S,(O*32000).astype(np.int16));print('listo',len(O)/S,np.sqrt((O**2).mean()))
