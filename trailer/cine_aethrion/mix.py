import numpy as np,subprocess,json,os,sys,random,soundfile as sf
os.chdir(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,'.')
from cues import CUES
SR=48000;random.seed(11);rng=np.random.default_rng(5)
E=json.load(open('work/edit.json'));FPS=E['fps'];D=E['total']/FPS;N=int(SR*(D+1))
meta=E['meta'];start={m['id']:m['start'] for m in meta};length={m['id']:m['n']/FPS for m in meta}
VOZ='/home/user/Hame/assets/voz/'
def load(p,rate=1.0):
    r=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-af',f'asetrate={int(SR*rate)},aresample={SR}' if rate!=1 else 'anull','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(r,dtype=np.float32).reshape(-1,2).astype(np.float64)
C={}
def S(n,rate=1.0):
    k=(n,rate)
    if k not in C:C[k]=load(n if n.startswith('/') or n.startswith('aud/') else f'aud/sfx/{n}.mp3',rate)
    return C[k]
fx=np.zeros((N,2));vo=np.zeros((N,2));mu=np.zeros((N,2));bed=np.zeros((N,2))
def put(buf,a,t,g=1.0,pan=0.0,maxlen=None):
    i=int(t*SR)
    if i>=N or i<0:return
    if maxlen:a=a[:int(maxlen*SR)]
    j=min(N,i+len(a));x=a[:j-i]*g
    buf[i:j,0]+=x[:,0]*(1-max(0,pan));buf[i:j,1]+=x[:,1]*(1+min(0,pan))
def loop(buf,a,t0,t1,g,fade=.6):
    n=int((t1-t0)*SR);i0=int(t0*SR);reps=int(np.ceil(n/len(a)))+1;x=np.tile(a,(reps,1))[:n]*g
    e=np.ones(n);f=int(fade*SR);e[:f]=np.linspace(0,1,f);e[-f:]=np.linspace(1,0,f);buf[i0:i0+n]+=x*e[:,None]
# --- voces
vstart=[]
for tag,sh,off,wav,txt,dur in CUES:
    if sh not in start:continue
    a=load('aud/%s.wav'%wav);t=start[sh]+off;g=1.5 if tag in('d2b','d5b') else 1.15
    put(vo,a,t,g);vstart.append((t,t+len(a)/SR))
# --- eventos de captura -> sfx
BOOMS=['ex_mort1','ex_mort2','ex_mort3','ex_gren1','ex_gren2','ex_far1','ex_far2','ex_big1']
for m in meta:
    id=m['id'];p='frames/%s/ev.json'%id
    if not os.path.exists(p):continue
    ev=json.load(open(p));t0=m['start'];slow=2.5 if id in('b3','c3') else 2 if id in('c1','c2') else 1.5 if id in('s1','s2') else 1
    rate=1/slow if slow>1 else 1.0
    nb=0
    for f,k in ev:
        if f<m['f0'] or f>=m['f0']+m['n']:continue
        t=t0+(f-m['f0'])/FPS;pan=random.uniform(-.5,.5)
        if k=='boom':
            nb+=1;far=m['tag'] in('fiordo','mg','aire')
            if nb%3==0:put(fx,S(random.choice(['inc_long1','inc_long2','inc_s1','inc_s2'])),t-1.0,.5,pan)
            put(fx,S(random.choice(BOOMS),rate),t,.55 if not far else .4,pan)
        elif k=='fire':put(fx,S('rifle' if random.random()<.6 else 'enfield',rate),t,.32,pan*.3)
        elif k=='at':put(fx,S('at_gun'),t,.85,0);put(fx,S('ex_far3'),t+.5,.4,.3)
        elif k=='sword':put(fx,S('ld_metal',rate),t,.5,pan*.4)
        elif k=='gren':put(fx,S('g_throw3'),t,.5);put(fx,S('ex_gren3'),t+1.5,.6)
        elif k=='mg':put(fx,S('mg15',rate),t,.3,pan*.4,maxlen=.35)
# fuego de fondo aleatorio por etiqueta
def sprinkle(t0,t1,gap,gain,names):
    t=t0
    while t<t1:
        put(fx,S(random.choice(names)),t,gain*random.uniform(.6,1.2),random.uniform(-.8,.8));t+=random.uniform(.5,1.5)*gap
for m in meta:
    t0,t1=m['start'],m['start']+m['n']/FPS;tag=m['tag']
    if tag in('asalto','trinchera','at','mg','orcos','sable'):sprinkle(t0,t1,.7,.2,['ametralladora','rifle','ex_far1','ex_far2','enfield','mgduales'])
    if tag=='carga':sprinkle(t0,t1,.5,.25,['rifle','ex_far3','ametralladora'])
    if tag=='fiordo':sprinkle(t0,t1,1.0,.25,['ex_boat','ex_water','ex_far2','ex_big2'])
# camas continuas
def tr(tags):
    ms=[m for m in meta if m['tag'] in tags];return (ms[0]['start'],ms[-1]['start']+ms[-1]['n']/FPS) if ms else None
wind=S('amb_wind');cric=S('amb_cricket');fire=S('amb_fire');wave=S('amb_wave')
t=tr(['tanque']);tank=load(VOZ+'vehiculos/movimientotanque.wav');
if t:loop(bed,tank,t[0],t[1]+.6,.5);put(fx,load(VOZ+'vehiculos/disparotanquemedio.wav'),start['t2']+1.2,.7);put(fx,load(VOZ+'vehiculos/disparotanquemedio.wav'),start['t3']+2.0,.8)
t=tr(['asalto','trinchera','at']);
if t:loop(bed,fire,t[0],t[1],.22);loop(bed,wind,t[0],t[1],.25)
t=tr(['silencio']);
if t:loop(bed,wind,t[0],t[1],.35);loop(bed,cric,t[0],t[1],.35);put(fx,load(VOZ+'charge/silbato.wav'),start['b2']+1.2,.9)
if 'b3' in start:
    loop(bed,load(VOZ+'charge/troops_running.mp3'),start['b3'],start['b3']+length['b3'],.6);put(fx,load(VOZ+'charge/carga de infanteria.wav',.6) if False else load(VOZ+'charge/carga de infanteria.wav'),start['b3'],.6)
t=tr(['aire']);
if t:
    loop(bed,wind,t[0],t[1],.3)
    for i,id in enumerate(['a1','a2','a3']):
        if id in start:put(fx,load(VOZ+'vehiculos/flyby.wav'),start[id]+1.0,.55,-.3+.3*i);put(fx,load(VOZ+'vehiculos/plane.wav'),start[id]+.5,.35,.2,maxlen=6)
t=tr(['fiordo']);
if t:loop(bed,wave,t[0],t[1],.55);loop(bed,load(VOZ+'agua/watersound.wav'),t[0],t[1],.3)
if 'f3' in start:put(fx,load(VOZ+'vehiculos/flyby.wav'),start['f3']+1.0,.6)
t=tr(['sanitarios']);
if t:loop(bed,wind,t[0],t[1],.28);loop(bed,fire,t[0],t[1],.12);loop(bed,cric,t[0],t[1],.2)
t=tr(['orcos']);
if t:loop(bed,wind,t[0],t[1],.2);loop(bed,fire,t[0],t[1],.3)
t=tr(['caballeria']);
if t:
    ft=t[0]
    while ft<t[1]:  # galope: pasos de tierra en grupo ritmico (aprox, sin muestra de cascos)
        for q in range(3):put(fx,S(random.choice(['fs_dirt1','fs_dirt2','fs_dirt3']),.62),ft+q*.14,.55,random.uniform(-.4,.4))
        ft+=.62
    loop(bed,wind,t[0],t[1],.3)
    put(fx,load(VOZ+'charge/carga de infanteria.wav'),t[0]+.3,.35)
# --- musica sintetizada
def lp(x,fc):
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(X/(1+1j*f/fc),len(x))
def env(n,a,d):tt=np.arange(n)/SR;e=np.exp(-tt/d);k=int(a*SR);e[:k]*=np.linspace(0,1,k) if k else 1;return e
def taiko(g=1):n=int(1.1*SR);tt=np.arange(n)/SR;s=np.sin(2*np.pi*np.cumsum(70+60*np.exp(-tt*18))/SR)*np.exp(-tt*3.5)+rng.normal(0,1,n)*np.exp(-tt*30)*.25;return s*g
def kick(g=1):n=int(.7*SR);tt=np.arange(n)/SR;return np.sin(2*np.pi*np.cumsum(45+90*np.exp(-tt*25))/SR)*np.exp(-tt*5)*g
def snare(g=1):n=int(.35*SR);tt=np.arange(n)/SR;return (rng.normal(0,1,n)*np.exp(-tt*14)*.6+np.sin(2*np.pi*190*tt)*np.exp(-tt*20)*.5)*g
def hit(g=1,L=3.5):n=int(L*SR);tt=np.arange(n)/SR;s=np.sin(2*np.pi*np.cumsum(40+80*np.exp(-tt*12))/SR)*np.exp(-tt*1.2);s+=rng.normal(0,1,n)*np.exp(-tt*5)*.4;s+=np.sin(2*np.pi*1170*tt)*np.exp(-tt*2.5)*.12;return s*g
def mput(a,t,g=1,pan=0):put(mu,np.stack([a,a],1),t,g,pan)
def sec(tags):return tr(tags)
Tt=np.arange(N)/SR
# intensidad por tramos (puntos de control en segundos del montaje)
cp=[(0,0)]
def I(tags,v0,v1):
    t=sec(tags)
    if t:cp.append((t[0]+.01,v0));cp.append((t[1]-.01,v1))
I(['tanque'],.25,.4);I(['asalto'],.6,.7);I(['trinchera','at'],.75,.85)
if 'b1' in start:cp.append((start['b1']-.05,.85));cp.append((start['b1']+.4,0))
I(['silencio'],0,0)
if 'b3' in start:cp.append((start['b3']+.1,1.0));cp.append((start['b3']+length['b3'],.95))
I(['mg'],.9,.9);I(['aire'],.85,.9);I(['sable'],1.0,1.0);I(['fiordo'],.5,.5)
th=sec(['sanitarios'])
if th:cp.append((th[0]-.05,.5));cp.append((th[0]+.8,0));cp.append((th[1],0))
I(['orcos'],.8,.9);I(['caballeria'],.95,1.0)
cp.append((D-3.5,1.0));cp.append((D-.2,0))
cp=sorted(cp);inten=np.interp(Tt,[c[0] for c in cp],[c[1] for c in cp])
# dron grave
dr=(np.sin(2*np.pi*36.7*Tt)+.7*np.sin(2*np.pi*55.1*Tt)+.4*np.sin(2*np.pi*73.6*Tt+np.sin(Tt*.7)))*(.55+.45*np.sin(Tt*.35)**2)
dron_g=np.interp(Tt,[0,2,D-4,D-.3],[0,.55,.8,0]);
if 'b1' in start:
    # en el silencio el dron baja a casi nada
    dron_g*=1-.93*np.interp(Tt,[start['b1']-.1,start['b1']+.4,start['b3']-.05,start['b3']+.05],[0,1,1,0])
    if th:dron_g*=1-.9*np.interp(Tt,[th[0]-.05,th[0]+.8,th[1]-.5,th[1]],[0,1,1,0])
mu[:,0]+=dr*dron_g*.17;mu[:,1]+=dr*dron_g*.17
# percusion
bpm=92;b=60/bpm;tb=start.get('t1',1)+.5
while tb<D-4:
    v=np.interp(tb,[c[0] for c in cp],[c[1] for c in cp])
    if v>.2:
        mput(taiko(.5*v),tb,1,-.2)
        if v>.55:mput(snare(.28*v),tb+b/2,1,.3)
        if v>.7:mput(kick(.5*v),tb);mput(kick(.35*v),tb+b*.75)
        if v>.9:
            for q in (1,3):mput(snare(.12),tb+q*b/4,1,.1)
    tb+=b
# acordes metalicos (Re menor / Sib / Fa / Do) con aspereza
ch=[(73.4,87.3,110),(58.3,73.4,87.3),(87.3,110,130.8),(65.4,82.4,98)]
pad=np.zeros(N)
k=0;tp=2.0
while tp<D-3:
    n=int(3.2*SR);tt=np.arange(n)/SR;s=np.zeros(n)
    for f in ch[k%4]:
        for hh in (1,2,3):s+=((tt*f*hh)%1*2-1)/hh*.3
    e=np.minimum(1,tt/.6)*np.minimum(1,(3.2-tt)/.5);i=int(tp*SR);j=min(N,i+n);pad[i:j]+=(s*e)[:j-i];tp+=3.0;k+=1
pad=lp(pad,420);mu[:,0]+=pad*inten**2*.38;mu[:,1]+=np.roll(pad,300)*inten**2*.38
# melancolia (sanitarios): cuerdas en La menor, notas largas y lentas
if th:
    mel=np.zeros(N);notes=[(220,0),(261.6,1.6),(329.6,3.2),(293.7,4.8),(246.9,6.4)];t0=th[0]
    for f,o in notes:
        i=int((t0+.2+o)*SR);n=int(3.0*SR);tt=np.arange(n)/SR
        s=sum(np.sin(2*np.pi*f*h*tt+h)*(1/h) for h in (1,2,3,4))*np.minimum(1,tt/.9)*np.minimum(1,(3-tt)/1.0)
        s+=sum(np.sin(2*np.pi*f*.5*tt*(1+d)) for d in(-.004,.004))*.5*np.minimum(1,tt/.9)*np.minimum(1,(3-tt)/1.0)
        j=min(N,i+n);
        if i<N:mel[i:j]+=s[:j-i]
    mel=lp(mel,1800);g=np.interp(Tt,[th[0],th[0]+1,th[1]-.8,th[1]+.3],[0,1,1,0])
    mu[:,0]+=mel*g*.16;mu[:,1]+=np.roll(mel,500)*g*.16
# golpes de impacto
for id,g in (('m1',.7),('b3',1.0),('g1',.6),('s1',.6),('f1',.5),('o2',.6),('c1',.8)):
    if id in start:mput(hit(g),start[id],1)
# final
mput(hit(1.1,5.0),D-3.8,1)
# silencio dramatico real: nada de musica ni efectos mientras dura b1+b2 salvo camas
if 'b1' in start:
    s0=int(start['b1']*SR);s1=int(start['b3']*SR);mu[s0:s1]*=0;
# --- ducking por voces y mezcla
vm=np.zeros(N)
for a,b_ in vstart:vm[int(a*SR):int(b_*SR)]=1
k=int(.15*SR);vm=np.convolve(vm,np.ones(k)/k,'same');duck=1-.5*np.clip(vm,0,1)
mix=(mu*.9+fx*1.0+bed*1.0)*duck[:,None]+vo*1.0
fi=np.minimum(1,Tt/1.0)*np.minimum(1,np.maximum(0,(D-Tt)/1.5));mix*=fi[:,None]
mix=mix[:int(D*SR)];mix/=max(1,np.max(np.abs(mix)))*1.05
sf.write('work/mix_raw.wav',mix,SR)
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','work/mix_raw.wav','-af','loudnorm=I=-14:TP=-1.5:LRA=12,aresample=48000','-ar','48000','work/mix.wav'],check=True)
print('mix ok',D)
