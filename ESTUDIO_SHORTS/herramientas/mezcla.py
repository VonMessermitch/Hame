"""MEZCLA · python3 mezcla.py proyecto/corto.json salida.wav [--sinvoz]
En corto.json: "audio":{"musica":…,"efectos":…} y "voz":{"n01":{"en":0.25,"archivo":…}}. La música y los efectos bajan solos cuando alguien habla. Sale a -14 LUFS con pico real de -1 dB."""
import sys,os,json,subprocess,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,resample_poly,lfilter
from scipy.ndimage import minimum_filter1d,uniform_filter1d
S=48000
def lee(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(S),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
def lufs(x):   # ITU-R BS.1770 con compuertas
    y=lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x,axis=0),axis=0);m,h=int(.4*S),int(.1*S);c=np.concatenate([[0],np.cumsum((y**2).sum(1))]);e=np.array([(c[i+m]-c[i])/m for i in range(0,max(1,len(y)-m),h)]);l=-.691+10*np.log10(e+1e-12);e,l=e[l>-70],l[l>-70]
    return -.691+10*np.log10(e[l>-.691+10*np.log10(e.mean())-10].mean()) if len(e) else -99.
pico=lambda x:20*np.log10(np.abs(resample_poly(x,4,1,axis=0)).max()+1e-9)
def limita(x,tp=-1.2):
    p=np.abs(resample_poly(x,4,1,axis=0)).max(1).reshape(-1,4).max(1);w=240;return x*uniform_filter1d(minimum_filter1d(np.minimum(1,10**(tp/20)/(p+1e-9)),2*w+1),w)[:,None]
def mezcla(c,d,con=True):
    n=int(c['total']*S);R=lambda f:os.path.join(d,f)
    def pista(f,niv):
        x=np.zeros((n,2),np.float32)
        if f and os.path.exists(R(f)):y=lee(R(f))[:n];x[:len(y)]=y;x*=10**((niv-lufs(x))/20)
        return x
    au=c.get('audio',{});mus,ef=pista(au.get('musica'),-19),pista(au.get('efectos'),-22);voz=np.zeros((n,2),np.float32)
    for v in c.get('voz',{}).values() if con else []:
        if isinstance(v,dict) and v.get('archivo') and os.path.exists(R(v['archivo'])):i=int(v['en']*S);x=lee(R(v['archivo']))[:max(0,n-i)];voz[i:i+len(x)]+=x
    hay=np.abs(voz).max()>0;k=np.zeros((n,1))
    if hay:
        voz*=10**((-15.2-lufs(voz))/20);env=np.maximum.reduceat(np.abs(voz).max(1),np.arange(0,n,480));q=0;kk=np.zeros(len(env))
        for i in range(len(env)):v=env[i:i+13].max()>.02;q+=(v-q)*(.16 if v>q else .022);kk[i]=q   # baja 120 ms antes de la palabra, sube lento
        k=np.interp(np.arange(n),np.arange(len(kk))*480,kk)[:,None]
    fondo=(mus-.45*k*sosfilt(butter(2,[900,3800],'band',output='sos',fs=S),mus,axis=0))*(1-.72*k)*1.25+ef*(1-.6*k)*1.35;x=fondo+voz
    if hay:h=k[:,0]>.8;r=lambda y:10*np.log10((y[h]**2).mean()+1e-12);print('voz sobre el fondo: %.1f dB (buscar 9 o más)'%(r(voz)-r(fondo)))
    f=np.ones(n);m=int(.02*S);f[:m]=np.linspace(0,1,m);f[-m:]=np.linspace(1,0,m);x=x*f[:,None]
    for _ in range(3):x=limita(x*10**((-14-lufs(x))/20))
    return x
if __name__=='__main__':
    x=mezcla(json.load(open(sys.argv[1])),os.path.dirname(os.path.abspath(sys.argv[1])),'--sinvoz' not in sys.argv);wavfile.write(sys.argv[2],S,(np.clip(x,-1,1)*32767).astype(np.int16));print(sys.argv[2],'· LUFS %.2f · pico real %.2f dB'%(lufs(x),pico(x)))
