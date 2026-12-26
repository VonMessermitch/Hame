"""Mezcla y une «Los doce Vickers».  python3 mezcla.py CARPETA [video]
   CARPETA/voces (narración), efe/eN.wav (efectos de cada parte), mus/ (grabaciones de época, ver README) y tr/ (tramos filmados). La música baja sola cuando se habla."""
import sys,os,json,subprocess,glob,re,numpy as np
D=os.path.abspath(sys.argv[1]); A=os.path.dirname(os.path.abspath(__file__)); S=44100; T=json.load(open(D+'/tiempos.json')); N=json.load(open(A+'/narracion.json')); ini=lambda e:T[e]['ini']; TOT=T['e9']['ini']+T['e9']['fin']; n=int(TOT*S)
def lee(f,af=None):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f]+(['-af',af] if af else [])+['-ac','2','-ar',str(S),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).copy()
def pon(X,y,t,g=1.):
    i=int(t*S); y=y[:max(0,len(X)-i)]; X[i:i+len(y)]+=y*g
def rms(y): return np.sqrt((y**2).mean())
VOZ=np.zeros((n,2),np.float32); EFE=VOZ.copy(); MUS=VOZ.copy()
for e in T:
    for k,q in T[e].items():
        if k[0]=='n': pon(VOZ,lee(D+'/voces/%s.mp3'%k),ini(e)+q[0])
    pon(EFE,lee(D+'/efe/%s.wav'%e),ini(e),.85)
MU='/../../musica/'; viejo='highpass=f=85,lowpass=f=7800,afftdn=nr=10:nf=-32,equalizer=f=250:t=q:w=1:g=1.5'   # disco de pasta: menos púa, sin borrarle la época
def tema(f,de,a,t0,t1,nivel,af=None,e0=.6,e1=2.5):
    y=lee(f,af)[int(de*S):]; y=y[:int((t1-t0)*S)]; y=y*(10**(nivel/20)/rms(y)); m=len(y); r=np.arange(m)/S; y*=(np.clip(r/e0,0,1)*np.clip((m/S-r)/e1,0,1))[:,None]; pon(MUS,y,t0)
m=D+'/mus/'; own=A+MU; T0=ini('e8')+T['e8']['n22'][0]+T['e8']['n22'][1]+13
tema(own+'vigilia_de_ceniza.mp3',0,0,.6,ini('e2')+.4,-24)
tema(m+'257931-san-lorenzo.mp3',.6,0,ini('e2')+.2,ini('e3')-.2,-23.5,viejo)            # San Lorenzo: la marcha de los granaderos, con la caballería
tema(m+'7293-dolos.mp3',.9,0,ini('e3')+.1,ini('e6')+.3,-24.5,viejo)                     # tango de 1923 para el puerto y el arsenal
tema(own+'quebracho_de_acero.mp3',0,0,ini('e6')+.8,ini('e6')+78,-26.5,None,.6,4)
tema(m+'ituzaingo.flac',5.3,0,ini('e7')+.2,ini('e8')-.3,-24,viejo)
tema(m+'himno.flac',3.95,0,ini('e8')+4.35,T0+.15,-21.5,viejo,.05,.5)                    # la introducción termina sola en una pausa y ahí arrancan los tanques
tema(m+'camelias.mp3',.98,0,T0,ini('e9')+.2,-20,'highpass=f=60',.02,3)
tema(own+'vigilia_de_ceniza.mp3',0,0,ini('e9')+1,TOT-.2,-23.5,None,.6,5)
g=lee(D+'/gente/g.mp3','highpass=f=180,lowpass=f=5200'); g=g[:int(20*S)]; f=int(3*S); r=np.linspace(0,1,f)[:,None]; g[-f:]=g[-f:]*(1-r)+g[:f]*r; g=np.concatenate([g]+[g[f:]]*3); L=int((ini('e9')-T0)*S); g=g[:L]; k=np.arange(L)/S; g*=(10**(-31/20)/rms(g)*np.clip(k/4,0,1)*np.clip((L/S-k)/2.5,0,1))[:,None]; pon(EFE,g,T0)
# la voz manda: música -9 dB y efectos -6 dB, con entrada y salida suaves
b=S//100; env=np.abs(VOZ[:,0])[:n//b*b].reshape(-1,b).max(1)>.02; q=np.zeros(len(env)); v=0
hold=0
for i,h in enumerate(env):
    hold=45 if h else hold-1; v+=((1 if hold>0 else 0)-v)*(.14 if hold>0 else .022); q[i]=v
q=np.interp(np.arange(n)/b,np.arange(len(q)),q)[:,None]; X=VOZ*1.05+MUS*10**(-9*q/20)+EFE*10**(-6*q/20)
for nom,Y in (('voz',VOZ),('mus',MUS),('efe',EFE)): print(nom,'%.1f dB'%(20*np.log10(rms(Y)+1e-9)),'pico %.2f'%abs(Y).max())
X.astype(np.float32).tofile(D+'/mez.f32'); w=D+'/mezcla.wav'
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(S),'-ac','2','-i',D+'/mez.f32','-af','loudnorm=I=-16:TP=-1.5:LRA=13:linear=true,aresample=44100','-ar',str(S),w],check=True); os.remove(D+'/mez.f32')
# subtítulos: una frase por vez, repartidas según su largo
sub=[]; hms=lambda t:'%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,t*1000%1000)
for e in T:
    for k,q in T[e].items():
        if k[0]!='n': continue
        F=[]
        for f in re.split(r'(?<=[.:?!])\s+',N[k][1]):
            while len(f)>84: c=f.rfind(', ',20,84); c=(c+1) if c>0 else f.rfind(' ',0,84); F.append(f[:c].strip()); f=f[c:].strip()
            if F and len(F[-1])+len(f)<60: F[-1]+=' '+f
            else: F.append(f)
        t=ini(e)+q[0]; s=sum(len(f)+4 for f in F)
        for f in F: d=q[1]*(len(f)+4)/s; sub.append((t,t+d-.05,f)); t+=d
def parte(f):
    if len(f)<=44: return f
    m=len(f)/2; c=min((i for i,x in enumerate(f) if x==' '),key=lambda i:abs(i-m)); return f[:c]+'\n'+f[c+1:]
open(D+'/doce.srt','w').write(''.join('%d\n%s --> %s\n%s\n\n'%(i+1,hms(a),hms(b),parte(f)) for i,(a,b,f) in enumerate(sub)))
if len(sys.argv)>2:
    L=sorted(glob.glob(D+'/tr/e*.mp4')); open(D+'/lista.txt','w').write(''.join("file '%s'\n"%f for f in L))
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',D+'/lista.txt','-i',w,'-i',D+'/doce.srt','-map','0:v','-map','1:a','-map','2','-vf',open(A+'/grado.txt').read().strip(),'-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-c:s','mov_text','-metadata:s:s:0','language=spa','-movflags','+faststart',sys.argv[2]],check=True)
