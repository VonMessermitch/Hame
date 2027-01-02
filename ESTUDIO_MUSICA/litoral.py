"""LITORAL · motor de chamamé y folclore: dos guitarras, acordeón y contrabajo con muestras reales de uso libre (ver README.md).
    from litoral import Conjunto,tema
Tiempo en segundos, notas en MIDI o letras (E4, F#3, Bb2). Ejemplo completo: once_leguas.py
· Afinación: cada muestra se corrige con lo medido en instrumentos/afinacion.json; el acordeón se afina al centro de sus dos lengüetas.
· Guitarra: seis cuerdas de verdad; una cuerda pisada de nuevo corta la nota anterior.
· Acordeón: el fuelle manda volumen y brillo a la vez; botón que entra y sale; octava grave (registro de fagot)."""
import os,re,json,subprocess,functools,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
from scipy.io import wavfile
S=44100;A=os.path.dirname(os.path.abspath(__file__))+'/instrumentos/';AF={d:{int(k):v for k,v in q.items()} for d,q in json.load(open(A+'afinacion.json')).items()};N=dict(zip('CDEFGAB',(0,2,4,5,7,9,11)))
def midi(s):
    if not isinstance(s,str):return s
    a=re.fullmatch(r'([A-G])([#b]?)(\d)',s);return N[a[1]]+{'#':1,'b':-1,'':0}[a[2]]+12*(int(a[3])+1)
@functools.lru_cache(None)
def lee(d,k,c=1):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',A+'%s/%d.flac'%(d,k),'-ac',str(c),'-ar',str(S),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,c).astype(float)
    m=x[int(.05*S):int(.6*S)] if d!='acordeon' else x[int(.4*S):int(1.2*S)];return x/np.sqrt((m**2).mean())*.1 if d!='boton' else x
fil=lambda x,f,t='low',o=1:sosfilt(butter(o,f,t,fs=S,output='sos'),x,axis=0)
def lleva(x,pos):i=pos.astype(int);f=(pos-i)[:,None];return x[i]*(1-f)+x[i+1]*f
# las seis cuerdas de cada postura, de la grave a la aguda
POS={n:[c+int(f) if f!='x' else None for c,f in zip((40,45,50,55,59,64),t.split())] for n,t in {'Em':'0 2 2 0 0 0','E':'0 2 2 1 0 0','E7':'0 2 0 1 0 0','Am':'x 0 2 2 1 0','A':'x 0 2 2 2 0','A7':'x 0 2 0 2 0','Dm':'x 0 0 2 3 1','D':'x 0 0 2 3 2','D7':'x 0 0 2 1 2','G':'3 2 0 0 0 3','G7':'3 2 0 0 0 1','C':'x 3 2 0 1 0','B7':'x 2 1 2 0 2','C#m':'x 4 6 6 5 4','F#m':'2 4 4 2 2 2','F#7':'2 4 2 3 2 2','Bm':'x 2 4 4 3 2','F':'1 3 3 2 1 1','Gm':'3 5 5 3 3 3'}.items()}
CL={'':(0,4,7),'m':(0,3,7),'7':(0,4,7,10)}
def clases(ac):a=re.fullmatch(r'([A-G]#?)(m|7)?',ac);r=midi(a[1]+'4')%12;return [(r+i)%12 for i in CL[a[2] or '']]
class Conjunto:
    PAN=dict(guitarra=-.42,bordona=.45,acordeon=.08,contrabajo=0.);SALA=dict(guitarra=.3,bordona=.34,acordeon=.3,contrabajo=.1);VOL=dict(guitarra=.9,bordona=1.15,acordeon=.72,contrabajo=.95)
    def __init__(s,total,semilla=11):s.n=int((total+5)*S);s.total=total;s.r=np.random.default_rng(semilla);s.P={p:np.zeros((s.n,2)) for p in s.PAN};s.E={};s.V={};s.notas=[]
    def pon(s,p,t,y,g=1.,pan=None):
        i=max(0,int(t*S));y=y[:max(0,s.n-i)];q=s.PAN[p] if pan is None else pan
        if y.shape[1]==1:y=y*[np.cos((q+1)*np.pi/4),np.sin((q+1)*np.pi/4)]
        s.P[p][i:i+len(y)]+=y*g
    def cuerda(s,quien,t,k,d,v,cu=None,palma=0,desde=0):   # se anota; suena recién en guarda(), cuando ya se sabe quién la corta. desde: semitonos de un ligado que llega deslizando
        k=midi(k)
        if cu is None:cu=max((i for i,c in enumerate((40,45,50,55,59,64)) if c<=k),default=0)
        s.E.setdefault((quien,cu),[]).append((max(0,t+s.r.normal(0,.004)),k,d,float(np.clip(v*(1+s.r.normal(0,.07)),.04,1)),palma,desde));s.notas.append((quien,round(t,3),round(d,3),k))
    def _cuerdas(s):
        for (quien,cu),L in s.E.items():
            L.sort()
            for i,(t,k,d,v,palma,des) in enumerate(L):
                tope=L[i+1][0]-t if i+1<len(L) else 99;dur=max(.03,min(d,tope));q=sorted(AF['guitarra'],key=lambda c:(abs(c-k),c))[:2];g=(quien,k);s.V[g]=s.V.get(g,-1)+1;q=q[s.V[g]%2] if abs(q[1]-k)<2 else q[0]   # alterna dos muestras vecinas
                x=lee('guitarra',q);n=int((dur+.14)*S);z=np.arange(n)/S;cen=(k-q)*100-AF['guitarra'][q]['cents']+5*v*np.exp(-z*16)   # al pulsar fuerte la cuerda sube apenas
                if des:cen=cen+des*100*np.clip(1-z/.07,0,1)
                pos=np.cumsum(2**(cen/1200))-1;pos=pos[pos<len(x)-2];y=lleva(x,pos);z=z[:len(y)];so=.05 if tope<=d else .12;y=y*(np.clip((dur+so-z)/so,0,1)**1.4)[:,None]
                if palma:y=fil(y*np.exp(-z*15)[:,None],1300)*1.7
                s.pon(quien,t,fil(y,1500+8500*v**1.2)*v)
    def rasguido(s,quien,t,ac,v,d=.25,sube=0,agudas=0):   # barre las cuerdas: abajo carga graves, arriba agudas
        L=[(i,k) for i,k in enumerate(POS[ac]) if k];L=L[::-1][:4] if sube else L[-4:] if agudas else L;p=.0065 if sube else .0095
        for j,(i,k) in enumerate(L):s.cuerda(quien,t+j*p,k,d,v*((.6-.07*j) if sube else (.62+.03*j if j<4 else .6)),i)
    def chasquido(s,quien,t,v):   # uña y palma juntas: cuerdas tapadas, casi sin nota
        n=int(.09*S);z=np.arange(n)/S;y=(fil(s.r.normal(size=(n,1)),[1300,5200],'band',2)*np.exp(-z*75)[:,None]*.22+fil(s.r.normal(size=(n,1)),[170,420],'band',1)*np.exp(-z*48)[:,None]*.25);s.pon(quien,t,y*v)
        for i,k in enumerate((45,50,55,59,64)):s.cuerda(quien,t+i*.002,k,.03,.3*v,i+1)
    def boton(s,t,k,d,v,fuelle=None,grave=.32,ataque=.014,clic=1.,tr=0.):   # una nota de acordeón. fuelle: [(0..1, presión)]; tr: sacudida de fuelle en golpes por segundo
        k=midi(k);z=np.arange(int((d+.06)*S))/S;e=np.interp(z/d,*zip(*(fuelle or [(0,.94),(.12,1),(.7,.95),(1,.86)])))*np.clip(z/ataque,0,1)*np.clip((d+.05-z)/.05,0,1)
        if tr:e=e*(.58+.42*np.abs(np.sin(np.pi*tr*z))**.6)
        for kk,g in((k,1.),(k-12,grave)):
            if not g:continue
            q=min(AF['acordeon'],key=lambda c:(abs(c-kk),c));a=AF['acordeon'][q];x=lee('acordeon',q,2);r=2**((kk-q)/12-a['cents']/1200);l0,l1=int(a['l0']),int(a['l1']);L=l1-l0;X=int(.05*S);pos=np.arange(len(z))*r;u=np.where(pos>=l1,l0+(pos-l0)%L,pos);y=lleva(x,np.minimum(u,len(x)-2))
            j=(pos>=l0+L-X)&(u>l1-X);w=((u[j]-(l1-X))/X)[:,None]*np.pi/2;y[j]=y[j]*np.cos(w)+lleva(x,u[j]-L)*np.sin(w)   # empalme sin salto
            osc,cla=fil(y,1700),fil(y,8200);b=(np.clip(e*v,0,1)**1.3)[:,None];s.pon('acordeon',t,(osc*(1-b)+cla*b*1.15)*e[:,None]*v*g)
        if clic:q=min(AF['acordeon'],key=lambda c:abs(c-k));y=lee('boton',q,2);y=y/np.abs(y).max();i=int(np.abs(y).max(1).argmax());s.pon('acordeon',t+d,fil(y[max(0,i-400):i+5000],500,'high')*.018*clic*(.6+.6*s.r.random()))
        s.notas.append(('acordeon',round(t,3),round(d,3),k))
    def bajo(s,t,k,d,v=.8):
        k=midi(k);q=min(AF['contrabajo'],key=lambda c:abs(c-k));x=lee('contrabajo',q);pos=np.arange(int((d+.1)*S))*2**((k-q)/12-AF['contrabajo'][q]['cents']/1200);pos=pos[pos<len(x)-2];z=np.arange(len(pos))/S;y=lleva(x,pos)*(np.clip((d+.08-z)/.08,0,1)*np.clip(z/.002,0,1))[:,None];s.pon('contrabajo',t+s.r.normal(0,.003),fil(y,500+2600*v)*v);s.notas.append(('contrabajo',round(t,3),round(d,3),k))
    def sala(s,x,seg=1.5):   # patio techado: rebotes cortos y cola cálida
        n=int(seg*S);z=np.arange(n)/S;I=fil(s.r.normal(size=(n,2)),[220,4800],'band')*(np.exp(-z*6.9/seg)*np.clip(z/.02,0,1))[:,None]
        for d,g in((.011,.9),(.017,.7),(.026,.55),(.037,.4)):I[int(d*S),int(g*100)%2]+=g*14;I[int(d*1.13*S),1-int(g*100)%2]+=g*12
        I/=np.sqrt((I**2).sum(0));return np.stack([fftconvolve(x[:,c]*.75+x[:,1-c]*.25,I[:,c])[:len(x)] for c in(0,1)],1)
    def pista(s,p):x=s.P[p]*s.VOL[p];x=fil(x,{'contrabajo':38,'guitarra':95,'bordona':75,'acordeon':110}[p],'high',2);return x*(1-.3*s.SALA[p])+s.sala(x)*s.SALA[p]*.55
    def guarda(s,f,lufs=-14.,tope=-1.5,pistas=False):
        s._cuerdas();Q={p:s.pista(p)[:int(s.total*S)] for p in s.P};x=sum(Q.values());fin=np.ones(len(x));m=int(1.2*S);fin[-m:]=np.linspace(1,0,m)**1.5;x=x*fin[:,None];g=1.
        from scipy.ndimage import minimum_filter1d,uniform_filter1d
        for _ in range(4):
            a=10**((lufs-sonoridad(x))/20);x=x*a;g*=a;p=np.abs(resample_poly(x,4,1,axis=0)).max(1)[:4*len(x)].reshape(-1,4).max(1);x=x*uniform_filter1d(minimum_filter1d(np.minimum(1,10**(tope/20)/(p+1e-9)),441),220)[:,None]
        W=lambda n,y:wavfile.write(n,S,(np.clip(y,-1,1)*32767).astype(np.int16));W(f,x)
        if pistas:
            h=min(g,.95/max(np.abs(q).max() for q in Q.values()))
            for p,q in Q.items():W(f.replace('.wav','_%s.wav'%p),q*h*fin[:,None])
        return sonoridad(x)
def sonoridad(x):   # BS.1770 a 44,1 kHz por medio de un cambio de frecuencia
    y=resample_poly(x,160,147,axis=0);y=sosfilt([[1.53512485958697,-2.69169618940638,1.19839281085285,1,-1.69065929318241,.73248077421585],[1,-2,1,1,-1.99004745483398,.99007225036621]],y,axis=0);c=np.concatenate([[0],np.cumsum((y**2).sum(1))]);m=19200;e=np.array([(c[i+m]-c[i])/m for i in range(0,len(y)-m,4800)]);e=e[e>10**(-6.9309)];return -.691+10*np.log10(e[e>.1*e.mean()].mean())
def tema(txt):   # 'Em | R:1 B4:1 E5:1 G5:2 F#5:1' por renglón: acorde y seis corcheas
    o=[]
    for l in filter(None,(x.split('#!')[0].strip() for x in txt.strip().split('\n'))):
        ac,m=(q.strip() for q in l.split('|'));t,N_=0,[]
        for w in m.split():
            k,d=w.split(':');d=float(d);k!='R' and N_.append((t,d,midi(k)));t+=d
        assert t==6,l;o.append((ac.split(),N_))
    return o
def tercera(k,ac,esc):   # segunda voz: tercera abajo dentro del acorde; si no hay, sexta; si no, tercera de la escala
    c=clases(ac)
    for i in((3,4,5,8,9) if k%12 in c else ()):
        if (k-i)%12 in c:return k-i
    return next((k-i for i in(3,4) if (k-i)%12 in esc),k-9)
