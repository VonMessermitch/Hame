import numpy as np,subprocess,json,os,random
from PIL import Image
os.chdir(os.path.dirname(os.path.abspath(__file__)))
SR=48000;D=45.0;N=int(SR*D);FPS=30
random.seed(3)
def load(p,rate=1.0):
    r=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-af',f'asetrate={int(SR*rate)},aresample={SR}' if rate!=1 else 'anull','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout
    return np.frombuffer(r,dtype=np.float32).reshape(-1,2).copy()
SFX={};V='/home/user/Hame/assets/voz/'
def S(n,rate=1.0):
    k=(n,rate)
    if k not in SFX:SFX[k]=load(n if '/' in n else f'sfx/{n}.mp3',rate)
    return SFX[k]
fx=np.zeros((N,2));vo=np.zeros((N,2))
def put(buf,a,t,g=1.0,pan=0.0):
    i=int(t*SR)
    if i>=N:return
    j=min(N,i+len(a));x=a[:j-i]*g
    buf[i:j,0]+=x[:,0]*(1-max(0,pan));buf[i:j,1]+=x[:,1]*(1+min(0,pan))
# --- EDL -> mapa de cuadros del montaje
exec(open('edit3.py').read().split('tot=')[0])
fmap=[];k=0
for c,s,n in EDL:
    for i in range(n):fmap.append((c,s+i,k));k+=1
SHOT=json.load(open('shots_meta.json'))
# --- voz
for nm,t in [('v1',.55),('v2',5.0),('v3',10.4),('v4',18.4),('v5',28.0),('v6',36.8)]:put(vo,load(f'aud/{nm}.wav'),t,1.0)
# --- hook: silbido entrante + impacto
put(fx,S('inc_long1'),0.0,.9);put(fx,S('ex_big1'),0.38,1.0)
# --- fogonazos detectados en clips en primera persona
def bright(c,f):
    fs=sorted(os.listdir('frames/'+c));im=Image.open('frames/%s/%s'%(c,fs[min(f,len(fs)-1)])).convert('L');w,h=im.size
    return np.asarray(im.crop((int(w*.30),int(h*.22),int(w*.62),int(h*.40)))).mean()
last=-9
for idx,(c,f,k) in enumerate(fmap):
    if c in('F1','F2'):
        b=bright(c,f);b0=bright(c,max(0,f-2))
        if b-b0>18 and k-last>8:put(fx,S('rifle' if c=='F1' else 'wz2'),k/FPS,.75,random.uniform(-.1,.1));last=k
# --- explosiones escenificadas (DIR boom cada N cuadros) -> sonido, no todas
cnt=0
for c,f,k in fmap:
    m=SHOT.get(c)
    if not m or not m.get('boom'):continue
    if f%m['boom']==m['boom']-1:
        cnt+=1
        if cnt%2:continue
        sl=m.get('slow',1)
        n=random.choice(['ex_gren1','ex_gren2','ex_far1','ex_mort1','ex_far3','ex_mort2'])
        put(fx,S(n,1/sl if sl>1 else 1.0),k/FPS,.55 if c!='Z' else .9,random.uniform(-.4,.4))
# --- acentos de corte en el caos y cañón del tanque
cuts=json.load(open('cuts.json'))
for t in cuts:
    if 27<=t<37:put(fx,S(random.choice(['ex_big2','mgduales','ametralladora','at_gun'])),t,.55)
for t in (1.4,2.9):put(fx,S('/home/user/Hame/assets/voz/vehiculos/disparotanquemedio.wav'),t,.8)
put(fx,S('/home/user/Hame/assets/voz/charge/silbato.wav'),17.6,.6)
put(fx,S('/home/user/Hame/assets/voz/charge/carga de infanteria.wav'),18.2,.45)
put(fx,S('g_throw1'),12.0,.7)
# pasos en la caminata 4–10
t=4.3
while t<9.8:put(fx,S(random.choice(['fs_dirt1','fs_dirt2','fs_dirt3'])),t,.35);t+=.42
# ambiente
for t0 in (0,15,30):put(fx,S('amb_wind'),t0,.30)
put(fx,S('amb_fire'),18,.25)
# cierre: impacto metálico + silencio
put(fx,S('ex_metal'),44.0,.7)
# --- música con ducking bajo la voz
mu=load('aud/music.wav')[:N];mu=np.pad(mu,((0,N-len(mu)),(0,0)))
env=np.abs(vo).max(1);
w=int(SR*.12);env=np.convolve(env,np.ones(w)/w,'same')
duck=1-0.55*np.clip(env/0.08,0,1)
fxd=1-0.35*np.clip(env/0.08,0,1)
mix=mu*0.80*duck[:,None]+fx*0.85*fxd[:,None]+vo*1.25
# limitador suave
mix=np.tanh(mix*1.1)/np.tanh(1.1)
fade=np.ones(N);i=int(44.75*SR);fade[i:]=np.linspace(1,0,N-i);mix*=fade[:,None]
mix[:int(.0*SR)]=0
pk=np.abs(mix).max();mix=mix/pk*.93
mix.astype(np.float32).tofile('mix3.f32')
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','mix3.f32','-af','loudnorm=I=-14:TP=-1.0:LRA=9','-ar','48000','mix3.wav'],check=True)
print('audio ok')
