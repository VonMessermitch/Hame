"""Mezcla y une «Los doce Vickers».  python3 mezcla.py CARPETA [video]
   CARPETA/voces (narración), efe/eN.wav (efectos de cada parte), mus/ (grabaciones de época, ver README) y tr/ (tramos filmados). La música baja sola cuando se habla."""
import sys,os,json,subprocess,glob,re,numpy as np
D=os.path.abspath(sys.argv[1]); A=os.path.dirname(os.path.abspath(__file__)); S=44100; T=json.load(open(D+'/tiempos.json')); N=json.load(open(A+'/narracion.json')); ini=lambda e:T[e]['ini']; U=list(T)[-1]; TOT=T[U]['ini']+T[U]['fin']; n=int(TOT*S)
def lee(f,af=None):
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f]+(['-af',af] if af else [])+['-ac','2','-ar',str(S),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).copy()
def pon(X,y,t,g=1.):
    i=int(t*S); y=y[:max(0,len(X)-i)]; X[i:i+len(y)]+=y*g
def rms(y): return np.sqrt((y**2).mean())
VOZ=np.zeros((n,2),np.float32); EFE=VOZ.copy(); MUS=VOZ.copy()
for e in T:
    for k,q in T[e].items():
        if k[0] in 'np': pon(VOZ,lee(D+'/voces/%s.mp3'%k),ini(e)+q[0])
    f=D+'/efe/%s_b.wav'%e; pon(EFE,lee(f if os.path.exists(f) else D+'/efe/%s.wav'%e),ini(e),.85)
MU='/../../musica/'; viejo='highpass=f=85,lowpass=f=7800,afftdn=nr=10:nf=-32,equalizer=f=250:t=q:w=1:g=1.5'   # disco de pasta: menos púa, sin borrarle la época
def tema(f,de,a,t0,t1,nivel,af=None,e0=.6,e1=2.5):
    y=lee(f,af)[int(de*S):]; y=y[:int((t1-t0)*S)]; y=y*(10**(nivel/20)/rms(y)); m=len(y); r=np.arange(m)/S; y*=(np.clip(r/e0,0,1)*np.clip((m/S-r)/e1,0,1))[:,None]; pon(MUS,y,t0)
m=D+'/mus/'; own=A+MU; plaza=viejo+',aecho=.9:.6:70|130:.16|.09'   # las marchas del desfile, con el rebote del aire libre
T0=ini('e12b')+T['e12b']['p19'][0]-5; T1=ini('e12a')+T['e12a']['p16'][0]-1.4; H0=ini('e11')+sum(T['e11']['p12'])+.9
tema(m+'9599-sobre-el-pucho.mp3',1,0,.4,ini('e02')+.6,-24.5,viejo,1.2,2)
tema(own+'vigilia_de_ceniza.mp3',0,0,ini('e02')+.4,ini('e03')+.3,-23.5)
tema(m+'16958-mi-bandera.mp3',1,0,ini('e03')+.4,ini('e05')-.2,-25,viejo)
tema(m+'7293-dolos.mp3',.9,0,ini('e05')+.1,ini('e06')+.4,-25,viejo)
tema(m+'268699-los-picazos.mp3',1,0,ini('e06')+.8,ini('e08')+.2,-25.5,viejo)
tema(m+'134324-don-severo.mp3',1,0,ini('e08')+.8,ini('e09')+.2,-27,viejo,.8,3)
tema(m+'9599-sobre-el-pucho.mp3',64,0,ini('e09')+.6,ini('e11')+.2,-25.5,viejo,1.2,2.5)
tema(m+'himno.flac',3.95,0,H0,ini('e12a')+.2,-21.5,plaza,.05,2.5)                       # antes del himno, solo el murmullo de la gente
tema(m+'257931-san-lorenzo.mp3',.6,0,ini('e12a')+.3,T1+.4,-21.5,plaza,.2,1.6)           # la banda y la infantería
tema(m+'ituzaingo.flac',5.3,0,T1+.5,T0-.2,-22,plaza,.4,1.6)                              # caballería, artillería y blindados nacionales
tema(m+'camelias.mp3',.98,0,T0,ini('e13')+.3,-20.5,'highpass=f=60,aecho=.9:.6:70|130:.12|.07',.02,3)
tema(own+'vigilia_de_ceniza.mp3',0,0,ini('e13')+1.2,ini('e15')+.4,-25,None,1,4)
tema(own+'vigilia_de_ceniza.mp3',0,0,ini('e15')+1.2,TOT-.2,-23.5,None,1,5)
def gente(t0,t1,db):
    g=lee(D+'/gente/g.mp3','highpass=f=180,lowpass=f=5200'); g=g[:int(20*S)]; f=int(3*S); r=np.linspace(0,1,f)[:,None]; g[-f:]=g[-f:]*(1-r)+g[:f]*r; g=np.concatenate([g]+[g[f:]]*8); L=int((t1-t0)*S); g=g[:L]; k=np.arange(L)/S; g*=(10**(db/20)/rms(g)*np.clip(k/4,0,1)*np.clip((L/S-k)/2.5,0,1))[:,None]; pon(EFE,g,t0)
gente(ini('e12a'),T0+2,-38); gente(T0,ini('e13'),-31)
# desfile: si hay CARPETA/pisadas, los tacos y los cascos salen de esas grabaciones (efe/e12a_b.wav es el mismo ambiente sin pasos: graba_cine --sin piedra,galope,a_caballo)
if os.path.exists(D+'/pisadas/tacos.wav'):
    sys.path.insert(0,A); import pisadas as PI; e_=T['e12a']; z0=ini('e12a'); a_,b_,c_=e_['p15'][0]-1.2,e_['p16'][0]-1.4,e_['p17'][0]-1.4; R_=np.random.default_rng(38); PER=60/122; PX=np.zeros((int(e_['fin']*S)+S,2),np.float32)
    TA=PI.golpes(D+'/pisadas/tacos.wav',.35,.36,'highpass=f=80',.22); CA=PI.golpes(D+'/pisadas/cascos.wav',.16,.2,'highpass=f=130',.2)
    esc=lambda K:(lambda t:float(np.interp(t,[q[0] for q in K],[q[1] for q in K])))
    # el pie apoya 0,1 s antes de lo que anotaba el motor (medido sobre la imagen). Volumen según qué tan cerca está la cámara en cada plano
    d=b_-a_; PI.marcha(PX,TA,PER*.8,a_,PER,esc([(0,-33),(a_*.3,-27),(a_*.35,-25),(a_,-24)]),R_)
    PI.marcha(PX,TA,a_+.05+PER*.8,b_,PER,esc([(a_,-28),(a_+d*.27,-22),(a_+d*.29,-19),(a_+d*.52,-18),(a_+d*.54,-14),(a_+d*.72,-14),(a_+d*.74,-18),(b_,-17)]),R_)
    d=c_-b_; fi=lambda n:[(1.05/.64/1.7*R_.uniform(.97,1.03),R_.random(),-3-9*(i/n),R_.uniform(-.8,.8)) for i in range(n)]
    PI.caballos(PX,CA,fi(9),b_,c_,esc([(b_,-33),(b_+d*.33,-25),(b_+d*.36,-23),(b_+d*.66,-24),(b_+d*.7,-26),(c_,-24)]),R_)
    d=(e_['fin']-c_)*.52; PI.caballos(PX,CA,fi(6),c_,c_+d,esc([(c_,-31),(c_+d*.5,-26),(c_+d*.55,-24),(c_+d,-26)]),R_)
    for ms,g in ((67,.2),(118,.11)): k=int(ms*S/1000); PX[k:]+=PX[:-k][:,::-1]*g   # rebote de la avenida
    PX=np.tanh(PX/.55)*.55   # que un golpe no salte por encima de todo
    i=int(z0*S); m_=int(e_['fin']*S); EFE[i:i+m_]+=PX[:m_]
# la voz manda: música -9 dB y efectos -6 dB, con entrada y salida suaves
b=S//100; env=np.abs(VOZ[:,0])[:n//b*b].reshape(-1,b).max(1)>.02; q=np.zeros(len(env)); v=0
hold=0
for i,h in enumerate(env):
    hold=45 if h else hold-1; v+=((1 if hold>0 else 0)-v)*(.14 if hold>0 else .022); q[i]=v
q=np.interp(np.arange(n)/b,np.arange(len(q)),q)[:,None]; X=VOZ*1.05+MUS*10**(-9*q/20)+EFE*10**(-6*q/20)
for nom,Y in (('voz',VOZ),('mus',MUS),('efe',EFE)): print(nom,'%.1f dB'%(20*np.log10(rms(Y)+1e-9)),'pico %.2f'%abs(Y).max())
X.astype(np.float32).tofile(D+'/mez.f32'); w=D+'/mezcla.wav'
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(S),'-ac','2','-i',D+'/mez.f32','-af','loudnorm=I=-16:TP=-1.5:LRA=13:linear=true,aresample=44100,alimiter=limit=0.77:level=0:attack=3:release=60','-ar',str(S),w],check=True); os.remove(D+'/mez.f32')
# subtítulos: una frase por vez, repartidas según su largo
sub=[]; hms=lambda t:'%02d:%02d:%02d,%03d'%(t//3600,t//60%60,t%60,t*1000%1000)
for e in T:
    for k,q in T[e].items():
        if k[0] not in 'np': continue
        F=[]
        for f in re.split(r'(?<=[.:?!])\s+',N[k][1]):
            while len(f)>84: c=f.rfind(', ',20,84); c=(c+1) if c>0 else f.rfind(' ',0,84); F.append(f[:c].strip()); f=f[c:].strip()
            if F and len(F[-1])+len(f)<60: F[-1]+=' '+f
            else: F.append(f)
        t=ini(e)+q[0]; s=sum(len(f)+4 for f in F)
        for f in F: d=q[1]*(len(f)+4)/s; sub.append((t,t+d-.05,f)); t+=d
# la voz lee como suena; el subtítulo va como se escribe
BIEN={'Crosley':'Crossley','Medous':'Meadows','Jorstman':'Horstmann','Afdasa':'HAFDASA','Carden Loyd':'Carden-Loyd','Munich':'Múnich'}
def parte(f):
    for a,b in BIEN.items(): f=f.replace(a,b)
    if len(f)<=44: return f
    m=len(f)/2; c=min((i for i,x in enumerate(f) if x==' '),key=lambda i:abs(i-m)); return f[:c]+'\n'+f[c+1:]
open(D+'/doce.srt','w').write(''.join('%d\n%s --> %s\n%s\n\n'%(i+1,hms(a),hms(b),parte(f)) for i,(a,b,f) in enumerate(sub)))
if len(sys.argv)>2:
    L=sorted(glob.glob(D+'/tr/e*.mp4')); open(D+'/lista.txt','w').write(''.join("file '%s'\n"%f for f in L))
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',D+'/lista.txt','-i',w,'-i',D+'/doce.srt','-map','0:v','-map','1:a','-map','2','-vf',open(A+'/grado.txt').read().strip(),'-c:v','libx264','-preset','medium','-crf','23','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-c:s','mov_text','-metadata:s:s:0','language=spa','-movflags','+faststart',sys.argv[2]],check=True)
