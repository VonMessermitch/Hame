"""MÚSICA · «Niedźwiedź» (El oso), pieza original para el corto. python3 musica.py salida.wav
Re menor, aire de kujawiak lento (3/4, acento que cae tarde) con cuarta aumentada de color polaco; termina en fa mayor y vuelve al bordón del principio para que el bucle cierre.
Instrumentos: violonchelo y violín (Universidad de Iowa, uso libre), piano y arpa (FreePats, CC0), acordeón (FreePats, CC0). Percusión: síntesis propia. La melodía y la armonía son propias."""
import sys,os,re,json,subprocess,numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
A=os.path.dirname(os.path.abspath(__file__));I=A+'/../audio/instrumentos/';S=48000;L=json.load(open(A+'/linea.json'));TOT=L['total'];n=int((TOT+4)*S);C={};R=np.random.default_rng(7)
def lee(f):
    if f not in C:C[f]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(S),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
    return C[f]
AF=json.load(open(A+'/afinacion.json'));K={d:sorted(int(f[:-5]) for f in os.listdir(I+d)) for d in os.listdir(I)}
P=[0,2,4,5,7,9,11];
def mi(s):a=re.fullmatch(r'([A-G])([#b]?)(\d)',s);return dict(zip('CDEFGAB',P))[a[1]]+{'#':1,'b':-1,'':0}[a[2]]+12*(int(a[3])+1)
def nota(ins,k,dur,v=.7,var=0,des=0.):
    """una nota: la muestra más cercana, llevada de tono; en cuerdas y acordeón, ataque y salida suaves y sostén en bucle si hace falta"""
    ks=K[ins];q=sorted(ks,key=lambda a:abs(a-k))[min(var,len(ks)-1)];x=lee(I+ins+'/%d.flac'%q);r=2**((k-q+des-AF[ins][str(q)])/12);m=int((dur+.5)*S);arco=ins in('violin','violonchelo','acordeon')
    pos=np.arange(m)*r
    if arco:
        lar=len(x);a,b=int(.32*lar),int(.62*lar)   # sostén: ida y vuelta por la parte pareja de la nota
        o=pos>a;z=pos[o]-a;p=2*(b-a);z=z%p;pos[o]=a+np.where(z<b-a,z,p-z)
        if ins!='acordeon':pos=pos+np.cumsum(np.sin(2*np.pi*5.4*np.arange(m)/S+var)*np.clip(np.arange(m)/S-.25,0,.35)*.012)
    pos=np.clip(pos,0,len(x)-1.01);i=pos.astype(int);y=x[i]*(1-(pos-i))+x[i+1]*(pos-i);t=np.arange(m)/S
    if arco:at=.09 if ins!='acordeon' else .05;e=np.clip(t/at,0,1)**.7*np.clip((dur+.22-t)/.28,0,1)*(.82+.18*np.sin(np.pi*np.clip(t/dur,0,1)))
    else:e=np.clip((dur+.45-t)/.4,0,1)
    y=y*e;ref=np.sqrt((x[:int(.8*S)]**2).mean())+1e-6;return (y*v*.12/ref).astype(np.float32)
B={}   # pistas estéreo
def pon(p,y,t,g=1.,pan=0.):
    X=B.setdefault(p,np.zeros((n,2),np.float32));i=int(t*S)
    if i<0:y=y[-i:];i=0
    y=y[:max(0,n-i)];X[i:i+len(y),0]+=y*g*np.cos((pan+1)*np.pi/4);X[i:i+len(y),1]+=y*g*np.sin((pan+1)*np.pi/4)
def secc(p,ks,t,d,v,vio=True):   # sección de cuerdas: varias copias distintas de cada nota
    for k in ks:
        ins='violonchelo' if k<60 else 'violin'
        for c in range(5):pon(p,nota(ins,k,d,v,var=c%3,des=(R.random()-.5)*.16),t+R.random()*.05,.3,(c-2)*.36)
def golpe(t,v=1.,f=55.,d=.9):   # bombo grave, blando
    m=int(d*S);x=np.arange(m)/S;y=np.sin(2*np.pi*(f*x+22*(1-np.exp(-x*22))/22))*np.exp(-x*4.6);y+=.25*sosfilt(butter(2,300,output='sos',fs=S),R.normal(size=m))*np.exp(-x*38);pon('perc',(y*v*.5).astype(np.float32),t)
def caja(t,v=.4):   # caja con bordona apagada, lejos
    m=int(.22*S);x=np.arange(m)/S;y=sosfilt(butter(2,[700,5200],'band',output='sos',fs=S),R.normal(size=m))*np.exp(-x*24)+.5*np.sin(2*np.pi*176*x)*np.exp(-x*30);pon('perc',(y*v*.3).astype(np.float32),t,1,.15)
# compases por sección: comienzo y cantidad; dentro de cada una el pulso es parejo
SEC=[(0,2),(5.35,4),(14.4,4),(23.5,3),(29.9,4),(38.6,3),(45.9,3),(53.2,4),(62.7,3),(69.1,1),(71.5,1)];FIN=[s[0] for s in SEC[1:]]+[TOT]
def T(s,c,b=0):a,k=SEC[s];w=(FIN[s]-a)/k;return a+(c+b/3)*w
def W(s):return (FIN[s]-SEC[s][0])/SEC[s][1]/3   # un tiempo
# melodía: (compás, [(nota, tiempos)...])
MA=[[('A',.75),('B-',.25),('A',1),('F',1)],[('E',1),('G',1.5),('F',.5)],[('D',.75),('E',.25),('F',1),('G#',1)],[('A',3)]]
MB=[[('C+',.75),('D+',.25),('C+',1),('A',1)],[('B-',1),('G',1.5),('A',.5)],[('F',.75),('G',.25),('A',1),('C+',1)],[('A',1),('F',2)]]
def gr(s,o):  # grado → midi; o: octava base
    up='+' in s;s=s.replace('+','');k={'C':0,'D':2,'E':4,'F':5,'G':7,'G#':8,'A':9,'B-':10}[s];return k+12*(o+1+up)
def canta(p,ins,s,c0,M,o,v,pan=0,leg=1.04,hasta=9):
    for c,cc in enumerate(M[:hasta]):
        b=0
        for k,d in cc:pon(p,nota(ins,gr(k,o),d*W(s)*leg,v*(1.08 if b in(1,) else 1)),T(s,c0+c,b)+R.random()*.012,1,pan);b+=d
def arpegio(p,ins,s,c,ac,v,o=0,pan=0,pas=.5):
    for i in range(int(3/pas)):pon(p,nota(ins,ac[[0,1,2,3,2,1][i%6]%len(ac)]+o,W(s)*2.2,v*(1 if i%3 else 1.2)),T(s,c,i*pas),1,pan+(i%3-1)*.2)
Dm=[mi('D3'),mi('A3'),mi('D4'),mi('F4')];Gm=[mi('G2'),mi('D3'),mi('Bb3'),mi('D4')];A7=[mi('A2'),mi('E3'),mi('G3'),mi('C#4')];F_=[mi('F2'),mi('C3'),mi('A3'),mi('C4')];Bb=[mi('Bb2'),mi('F3'),mi('Bb3'),mi('D4')];C_=[mi('C3'),mi('G3'),mi('C4'),mi('E4')];Am=[mi('A2'),mi('E3'),mi('A3'),mi('C4')]
# 0 · gancho: bordón, tres notas del tema y un golpe por paso
secc('cuerdas',[38,50],-.3,5.4,.5);canta('solo','violonchelo',0,0,[[('A',1.5),('B-',.5),('A',1)],[('F',1),('E',.7),('D',1.3)]],2,.95)
for t,v in((.0,.9),(.55,1.0),(1.875,.9)):golpe(t,v)
golpe(4.55,1.2);secc('cuerdas',[45,53,57],4.1,1.1,.55)
# 1 · Irán: arpa y violonchelo solo
for c,a in enumerate((Dm,Gm,Dm,A7)):arpegio('arpa','arpa',1,c,a,.55);secc('cuerdas',[a[0],a[1]],T(1,c),W(1)*3,.24)
canta('solo','violonchelo',1,0,MA,3,1.0);secc('cuerdas',[mi('A4'),mi('C#5')],T(1,3),W(1)*3,.3)
# 2 · familia: piano y acordeón; el arpa salta cada vez que crece
for c,a in enumerate((F_,C_,Bb,F_)):arpegio('piano','piano',2,c,a,.5,pan=-.15)
canta('acord','acordeon',2,0,MB,4,.42,.25);canta('solo','violin',2,2,MB[2:],4,.4,-.3)
for i,k in enumerate((77,81,84,86,89,93)):
    t=19.25+i*.375;pon('arpa',nota('arpa',k,1.4,.75),t,1,.1);pon('arpa',nota('arpa',k-12,1.4,.5),t,1,-.1)
secc('cuerdas',[53,60,69,72],21.55,2.1,.5);golpe(21.68,1.1,43.65);[pon('arpa',nota('arpa',65+x,1.8,.5),21.62+i*.035) for i,x in enumerate((0,4,7,12,16,19,24))]
# 3 · el barco: paso travieso y sospechoso
for c,a in enumerate((Dm,Gm)):
    for b in range(3):
        for k,x in((0,a[0]),(.5,a[2])):pon('piano',nota('piano',x+12*(k>0),.18,.5 if k else .62),T(3,c,b+k),1,-.1)
        pon('solo',nota('violonchelo',a[0],.16,.5),T(3,c,b),1,.2)
canta('acord','acordeon',3,0,[[('R',0)]] if 0 else [[('D',.5),('F',.5),('A',1),('G#',1)],[('A',.5),('B-',.5),('G',1),('F',1)]],4,.36,.2,.7)
for i,x in enumerate((57,57,57,57)):caja(27.3+i*.42,.5)
[pon('acord',nota('acordeon',k,d,.42),t,1,.1) for k,t,d in((72,29.0,.16),(77,29.2,.5),(69,29.2,.5))];golpe(29.2,.7,58.27)
# 4 · Monte Cassino: ostinato grave, caja lejana
for c,a in enumerate((Dm,Bb,Gm,A7)):
    secc('cuerdas',[a[0]-12 if a[0]>47 else a[0],a[1],a[2]],T(4,c),W(4)*3,.42+.05*c)
    for h in range(12):pon('osti',nota('violonchelo',a[0]+(0,0,7,0,0,3 if a in(Dm,Gm) else 4)[h%6],W(4)*.2,.5+.25*(h%3==0),var=h%2),T(4,c,h/4),.8,-.25)
    golpe(T(4,c),1.);golpe(T(4,c,2),.6)
    if c>0:[caja(T(4,c,b),v) for b,v in((0,.5),(1,.35),(1.5,.25),(1.75,.25),(2,.45),(2.5,.3))]
canta('solo','violin',4,2,[[('D+',2),('E',1)],[('E',1.5),('G',1.5)]],4,.42,-.2)
# 5 · se yergue: el tema entero, con peso
for c,a in enumerate((Dm,F_,Bb)):
    secc('cuerdas',[a[0],a[1],a[2],a[3]],T(5,c),W(5)*3,.5+.12*c);golpe(T(5,c),1.15);golpe(T(5,c,1),.7);golpe(T(5,c,2.5),.5)
    for h in range(12):pon('osti',nota('violonchelo',a[0]+(0,0,7,0,0,12)[h%6],W(5)*.2,.55+.25*(h%3==0),var=h%2),T(5,c,h/4),.8,-.25)
for ins,o,v,pa in(('violonchelo',3,.95,.1),('violin',4,.6,-.25),('violin',5,.38,.3)):canta('solo',ins,5,0,[[('D',.75),('E',.25),('F',1),('A',1)],[('C+',1.5),('A',1),('F',.5)],[('D+',1.5),('C+',.5),('B-',1)]],o,v,pa)
# 6 · la foto que no existe: casi nada; el emblema se pinta con el arpa
for i,(k,t) in enumerate(((69,45.95),(70,46.6),(69,47.2),(62,47.7))):pon('piano',nota('piano',k,1.6,.55),t)
for i,x in enumerate((50,53,57,60,62,65,69,72,74,77,81,84)):pon('arpa',nota('arpa',x,1.6,.42+.02*i),48.05+i*.165,1,-.5+i/11)
secc('cuerdas',[46,53,62,65],48.0,2.5,.35);secc('cuerdas',[41,53,60,69],50.6,2.5,.42);canta('acord','acordeon',6,2,[[('C+',1),('A',1),('F',1)]],4,.32,.2);golpe(50.65,.8,43.65)
# 7 · Escocia: violín solo, lejos
for c,a in enumerate((Dm,Gm,F_,A7)):secc('cuerdas',[a[0],a[1],a[2]],T(7,c),W(7)*3,.32);arpegio('arpa','arpa',7,c,a,.3,12,pas=1.)
canta('solo','violin',7,0,MA[:2]+[MB[2]]+[[('G',1),('E',2)]],4,.72,-.1);canta('solo','violonchelo',7,2,[[('A',1.5),('C+',1.5)],[('C+' if 0 else 'E',3)]],2,.5,.25)
# 8 · 1963 y una familia
for k,t in((62,62.75),(69,63.3),(65,64.1)):pon('piano',nota('piano',k,1.8,.5),t)
for c,a in((1,Bb),(2,F_)):secc('cuerdas',[a[0],a[1],a[2],a[3]],T(8,c),W(8)*3,.5);arpegio('piano','piano',8,c,a,.42)
secc('cuerdas',[46,53,58],64.9,1.6,.3);canta('acord','acordeon',8,1,[MB[2],MB[3]],4,.46,.2);canta('solo','violonchelo',8,1,[MB[2],MB[3]],3,.9,-.1)
# 9 · no lo olvidaremos
secc('cuerdas',[41,48,57],68.9,1.5,.34);secc('cuerdas',[41,48,57,60,65,69],70.22,1.7,.62);golpe(70.3,1.1,43.65);[pon('arpa',nota('arpa',x,2.2,.5),70.26+i*.05) for i,x in enumerate((53,57,60,65,69,72,77))];pon('solo',nota('violin',84,1.4,.45),70.3,1,-.2);pon('solo',nota('violonchelo',65,1.4,.7),70.28,1,.2)
# 10 · vuelta al bordón del comienzo
secc('cuerdas',[38,50],71.5,3.4,.46);canta('solo','violonchelo',10,0,[[('F',1),('E',.9),('D',1.1)]],3,.55)
# sala: reverberación propia (ruido que decae, más oscuro con el tiempo)
m=int(2.8*S);x=np.arange(m)/S;IR=np.stack([sosfilt(butter(1,[180,4200],'band',output='sos',fs=S),R.normal(size=m))*np.exp(-x*2.5)*np.clip(x/.018,0,1) for _ in(0,1)],1);IR/=np.sqrt((IR**2).sum(0))
G=dict(cuerdas=(.62,.55),solo=(.9,.42),arpa=(.85,.4),piano=(.8,.3),acord=(.75,.32),osti=(.5,.3),perc=(.9,.25));OUT=np.zeros((n,2),np.float32)
for p,(g,w) in G.items():
    if p in B:
        X=B[p]*g;OUT+=X*(1-w*.4)
        for c in(0,1):OUT[:,c]+=fftconvolve(X.mean(1)*.6+X[:,c]*.4,IR[:,c])[:n]*w
OUT=OUT[:int(TOT*S)];f=int(.25*S);OUT=sosfilt(butter(2,32,'high',output='sos',fs=S),OUT,axis=0);OUT/=np.abs(OUT).max()/.8;OUT=np.tanh(OUT*1.15)/1.15
from scipy.io import wavfile;wavfile.write(sys.argv[1],S,(OUT*32000).astype(np.int16));print('listo',round(len(OUT)/S,2),{p:round(float(np.sqrt((B[p]**2).mean())),4) for p in B})
