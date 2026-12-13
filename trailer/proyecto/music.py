import numpy as np, soundfile as sf, os
SR=48000;D=45.0;N=int(SR*D);t=np.arange(N)/SR
rng=np.random.default_rng(7)
L=np.zeros(N);R=np.zeros(N)
def env(n,a,d):e=np.exp(-np.arange(n)/SR/d);e[:int(a*SR)]*=np.linspace(0,1,int(a*SR)) if a>0 else 1;return e
def put(sig,t0,g=1,pan=0):
    i=int(t0*SR);j=min(N,i+len(sig));s=sig[:j-i]*g;L[i:j]+=s*(1-max(0,pan));R[i:j]+=s*(1+min(0,pan))
def lp(x,a):  # one-pole lowpass
    y=np.empty_like(x);acc=0
    for i in range(0,len(x)):acc+=a*(x[i]-acc);y[i]=acc
    return y
def kick(g=1):n=int(.7*SR);tt=np.arange(n)/SR;f=45+90*np.exp(-tt*25);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*5)*g
def taiko(g=1):n=int(1.1*SR);tt=np.arange(n)/SR;f=70+60*np.exp(-tt*18);s=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*3.5);s+=rng.normal(0,1,n)*np.exp(-tt*30)*.25;return s*g
def snare(g=1):n=int(.35*SR);tt=np.arange(n)/SR;s=rng.normal(0,1,n)*np.exp(-tt*14)*.6+np.sin(2*np.pi*190*tt)*np.exp(-tt*20)*.5;return s*g
def hit(g=1):n=int(3.5*SR);tt=np.arange(n)/SR;s=taiko(1)[:n] if False else 0;s=np.sin(2*np.pi*np.cumsum(40+80*np.exp(-tt*12))/SR)*np.exp(-tt*1.4);s+=rng.normal(0,1,n)*np.exp(-tt*6)*.4;s+=np.sin(2*np.pi*1170*tt)*np.exp(-tt*2.5)*.12+np.sin(2*np.pi*1730*tt)*np.exp(-tt*3)*.08;return s*g
# dron: 3 senos graves con batido, todo el tema, crece
dr=(np.sin(2*np.pi*36.7*t)+.7*np.sin(2*np.pi*55.1*t)+.4*np.sin(2*np.pi*73.6*t+np.sin(t*.7)))*(.5+.5*np.sin(t*.4)**2)
dramp=np.interp(t,[0,4,18,27,37,44.0,44.1,45],[.5,.6,.7,.8,.9,1,0,0]);L+=dr*.16*dramp;R+=dr*.16*dramp
# viento/aire de tension (ruido filtrado) 0-10
nz=lp(rng.normal(0,1,N),.02)*np.interp(t,[0,2,10,12],[1,1,.5,.2]);L+=nz*.5;R+=np.roll(nz,900)*.5
# metales: acordes de sierra filtrados desde 18s (Re menor - Si bemol - Fa - Do)
ch=[(73.4,87.3,110),(58.3,73.4,87.3),(87.3,110,130.8),(65.4,82.4,98)]
pad=np.zeros(N)
for k in range(int(D/2.5)):
    t0=k*2.5;i=int(t0*SR);n=int(2.6*SR);tt=np.arange(n)/SR;c=ch[k%4];s=np.zeros(n)
    for f in c:
        for h in (1,2):s+=((tt*f*h)%1*2-1)/h*.3
    e=np.minimum(1,tt/.4)*np.minimum(1,(2.6-tt)/.3);j=min(N,i+n);pad[i:j]+=(s*e)[:j-i]
pad=lp(pad,.05);pad*=np.interp(t,[0,17,19,27,37,44.0,44.1],[0,0,.5,.8,1.0,1.0,0]);L+=pad*.32;R+=np.roll(pad,240)*.32
# percusion
bpm=96;b=60/bpm
tb=4.0
while tb<43.9:
    ph=tb
    if ph<10: put(taiko(.55),tb,1,-.2) if int((tb-4)/b)%2==0 else None
    elif ph<18:
        put(taiko(.6),tb,1,-.2); put(snare(.25),tb+b/2,1,.3)
    elif ph<27:
        put(taiko(.65),tb,1,-.2);put(kick(.5),tb);put(snare(.3),tb+b/2,1,.3)
        if int((tb-18)/b)%4==3:[put(snare(.18),tb+b/2+q*b/8,1,.2) for q in range(1,4)]
    elif ph<37:
        put(taiko(.7),tb,1,-.2);put(kick(.55),tb);put(kick(.4),tb+b/2);put(snare(.32),tb+b/2,1,.3);put(snare(.15),tb+b*3/4,1,-.3)
    else:
        put(taiko(.75),tb,1,-.2);put(kick(.6),tb);put(snare(.35),tb+b/2,1,.3)
        [put(snare(.12),tb+q*b/4,1,.1) for q in (1,3)]
    tb+=b
put(hit(1.0),44.0)
m=np.stack([L,R],1);m/=np.max(np.abs(m))/.89
sf.write(os.environ['T']+'/aud/music.wav',m,SR);print('ok',D)
