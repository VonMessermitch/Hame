#!/usr/bin/env python3
"""PREPARA · recorta, nivela y mide la afinación de las muestras; deja todo en instrumentos/ (sólo hace falta para rehacer el banco)
python3 -I prepara.py CARPETA_GUITARRA CARPETA_ACORDEON CARPETA_CONTRABAJO   (FreePats, FreePats y Universidad de Iowa, ya abiertos)
El acordeón tiene dos lengüetas por nota: se miden las dos y se guarda el centro (cents) y la separación, que da el temblor."""
import sys,os,re,glob,json,subprocess,numpy as np
S=44100;A=os.path.dirname(os.path.abspath(__file__))+'/instrumentos/';N=dict(zip('C C# D D# E F F# G G# A A# B'.split(),range(12)));hz=lambda k:440*2**((k-69)/12)
def lee(f,c):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac',str(c),'-ar',str(S),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,c).astype(float)
def guarda(d,n,x):
    os.makedirs(A+d,exist_ok=True);x=x/np.abs(x).max()*.9;subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(S),'-ac',str(x.shape[1]),'-i','-','-sample_fmt','s16',A+d+'/%s.flac'%n],input=x.astype(np.float32).tobytes(),check=True)
def picos(y,f0,h=1,anc=60,mn=.25):   # parciales cerca del armónico h: [(cents, fuerza)]
    n=1<<20;X=np.abs(np.fft.rfft(y*np.hanning(len(y)),n));d=S/n;a,b=(int(f0*h*2**(c/1200)/d) for c in(-anc,anc));s=X[a:b+1];return [(1200*np.log2((a+i)*d/f0/h),float(s[i])) for i in range(1,len(s)-1) if s[i]>s[i-1] and s[i]>=s[i+1] and s[i]>mn*s.max()]
def inicio(x,u=.06,antes=90):m=np.abs(x).max(1);return max(0,int(np.argmax(m>u*m.max()))-antes)
J=dict(guitarra={},acordeon={},contrabajo={})
for f in glob.glob(sys.argv[1]+'/**/samples/*.wav',recursive=True):
    a=re.search(r'([A-G]#?)(\d)\.wav$',f);k=N[a[1]]+12*(int(a[2])+1);x=lee(f,1);x=x[inicio(x):][:int(6.5*S)];x[-2000:]*=np.linspace(1,0,2000)[:,None];y=x[int(.12*S):int(1.6*S),0];P=[max(picos(y,hz(k),h),key=lambda p:p[1]) for h in(1,2,3)]
    J['guitarra'][k]=dict(cents=round(sum(c*v for c,v in P)/sum(v for _,v in P),1));guarda('guitarra',k,x)
z=glob.glob(sys.argv[2]+'/**/PRESET*tuned.sfz',recursive=True)[0];D=os.path.dirname(z)+'/'
for a in re.finditer(r'<region> sample=(\S.*?)\.wav pitch_keycenter=(\d+) lokey=\d+ hikey=\d+ tune=-?\d+\s+loop_start=(\d+) loop_end=(\d+)',open(z).read()):
    k,l0,l1=int(a[2]),int(a[3]),int(a[4]);x=lee(D+a[1]+'.wav',2);i=inicio(x,.05,60);y=x[int(.4*S):l1].mean(1);P=sorted(picos(y,hz(k)),key=lambda p:-p[1])[:2];Q=sorted(picos(y,hz(k),2),key=lambda p:-p[1])[:2];M=P if len(P)==2 else Q;c=sorted(p[0] for p in M)
    J['acordeon'][k]=dict(cents=round(sum(c)/2,1),temblor=round(c[1]-c[0],1),l0=l0-i,l1=l1-i);guarda('acordeon',k,x[i:l1+4000])
    r=lee(D+'rel/'+a[1].split('/')[-1]+'_rel.wav',2);guarda('boton',k,r[:int(.25*S)])
for cu,tr,lo in(('E','E1B1',28),('A','C2B2',36)):
    for di in('mf',):
        x=lee(sys.argv[3]+'/Bass.pizz.sul%s.%s.%s.mono.aif'%(cu,di,tr),1);h=441;e=np.array([np.abs(x[i:i+h]).max() for i in range(0,len(x)-h,h)]);q=[];u=.12*np.percentile(e,99)
        for i in range(6,len(e)):
            if e[i]>u and e[i]>3.5*e[i-6:i-2].max() and(not q or i-q[-1]>60):q.append(i)
        print(cu,di,len(q),'notas');q.append(len(e))
        for j in range(len(q)-1):
            y=x[max(0,(q[j]-1)*h):min((q[j+1]-4)*h,q[j]*h+3*S)];y=y[inicio(y):];y[-2000:]*=np.linspace(1,0,2000)[:,None];w=y[int(.08*S):int(1.1*S),0];
            k=lo+j;P=[max(picos(w,hz(k),h),key=lambda p:p[1]) for h in(2,3,4)];P=[p for p in P if p[1]>.1*max(q[1] for q in P)];J['contrabajo'][k]=dict(cents=round(sum(c*v for c,v in P)/sum(v for _,v in P),1));guarda('contrabajo',k,y)   # en los graves se mide en los armónicos 2 a 4, que el micrófono toma mejor
json.dump({a:{str(k):b[k] for k in sorted(b)} for a,b in J.items()},open(A+'afinacion.json','w'),indent=0);print({k:(v['cents'],v['temblor']) for k,v in J['acordeon'].items()});print(J['contrabajo'])
