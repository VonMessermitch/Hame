"""MEZCLA · python3 mezcla.py  → audio/mezcla_sin_voz.wav, audio/voz_privada/mezcla_con_voz.wav
Voz al frente; la música y los efectos bajan solos cuando alguien habla. Final a -14 LUFS con pico real de -1 dB."""
import os,json,subprocess,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
A=os.path.dirname(os.path.abspath(__file__));U=A+'/../audio/';S=48000;L=json.load(open(A+'/linea.json'));n=int(L['total']*S)
def lee(f):x=wavfile.read(f)[1].astype(np.float32)/32768;return np.stack([x,x],1) if x.ndim==1 else x
def lufs(x):   # BS.1770, con compuertas
    f=[dict(b=[1.53512485958697,-2.69169618940638,1.19839281085285],a=[1,-1.69065929318241,.73248077421585]),dict(b=[1,-2,1],a=[1,-1.99004745483398,.99007225036621])];from scipy.signal import lfilter
    y=x
    for q in f:y=lfilter(q['b'],q['a'],y,axis=0)
    m=int(.4*S);h=int(.1*S);c=np.concatenate([[0],np.cumsum((y**2).sum(1))]);e=np.array([(c[i+m]-c[i])/m for i in range(0,len(y)-m,h)]);l=-.691+10*np.log10(e+1e-12);e=e[l>-70];l=l[l>-70];g=-.691+10*np.log10(e.mean())-10;return -.691+10*np.log10(e[l>g].mean())
mus,ef=[np.pad(lee(U+f)[:n],((0,max(0,n-len(lee(U+f)))),(0,0))) for f in('musica.wav','efectos.wav')]
voz=np.zeros((n,2),np.float32);hay=os.path.exists(U+'voz_privada/n01.wav')
if hay:
    for k,t in L['voz'].items():x=lee(U+'voz_privada/%s.wav'%k);i=int(t*S);x=x[:n-i];voz[i:i+len(x)]+=x
env=np.abs(voz).max(1);env=np.maximum.reduceat(env,np.arange(0,n,480));k=np.zeros_like(env);q=0
for i in range(len(env)):   # baja 120 ms antes de la palabra, sube lento
    v=env[i:i+13].max()>.02;q+=(v-q)*(.16 if v>q else .022);k[i]=q
k=np.interp(np.arange(n),np.arange(len(k))*480,k)[:,None]
def limita(x,tp=-1.2):
    c=10**(tp/20);p=np.abs(resample_poly(x,4,1,axis=0)).max(1);p=p[:len(p)//4*4].reshape(-1,4).max(1);p=np.pad(p,(0,len(x)-len(p)));g=np.minimum(1,c/(p+1e-9));w=240
    from scipy.ndimage import minimum_filter1d,uniform_filter1d
    return x*uniform_filter1d(minimum_filter1d(g,2*w+1),w)[:,None]
mus*=10**((-19-lufs(mus))/20);ef*=10**((-22-lufs(ef))/20)
pres=sosfilt(butter(2,[900,3800],'band',output='sos',fs=S),mus,axis=0)   # hueco para la voz en la banda de la palabra
def mezcla(con):
    kk=k if con else 0*k;x=(mus-.45*kk*pres)*(1-.73*kk)*(1.25 if con else 1.5)+ef*(1-.62*kk)*(1.35 if con else 1.6)+(voz*10**((-15.2-lufs(voz))/20) if con else 0);f=np.ones(n);m=int(.02*S);f[:m]=np.linspace(0,1,m);f[-m:]=np.linspace(1,0,m);x=x*f[:,None]
    for _ in range(3):x=limita(x*10**((-14-lufs(x))/20))
    return x
for con,f in((False,'mezcla_sin_voz.wav'),(True,'voz_privada/mezcla_con_voz.wav')):
    if con and not hay:continue
    x=mezcla(con);wavfile.write(U+f,S,(np.clip(x,-1,1)*32767).astype(np.int16));print(f,'LUFS',round(float(lufs(x)),2),'pico real',round(float(20*np.log10(np.abs(resample_poly(x,4,1,axis=0)).max())),2))
if hay:
    q=k[:,0]>.8;r=lambda x:20*np.log10(np.sqrt((x[q]**2).mean()));print('voz sobre música+efectos mientras se habla: %.1f dB'%(r(voz*10**((-15.2-lufs(voz))/20))-r((mus-.45*k*pres)*(1-.73*k)*1.25+ef*(1-.62*k)*1.35)))
