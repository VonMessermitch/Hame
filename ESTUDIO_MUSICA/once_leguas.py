#!/usr/bin/env python3
"""«Once leguas al río» · chamamé original, homenaje al «Kilómetro 11» de Tránsito Cocomarola y Constante Aguer. Melodía propia: del clásico toma el aire y la instrumentación, no la música.
python3 once_leguas.py salida.wav [--pistas]     Mi menor la estrofa, mi mayor el estribillo."""
import sys,json,numpy as np
from litoral import *
I=tema('''Em | R:6
Am | R:6
B7 | R:6
Em | R:6
C | E5:3 G5:3
Am | C5:2 E5:2 A5:2
B7 | F#5:1 A5:1 G5:1 F#5:1 D#5:1 B4:1
Em | E5:5 R:1''')
A_=tema('''Em | R:1 B4:1 E5:1 G5:2 F#5:1
Em | E5:3 D#5:1 E5:1 F#5:1
Am | G5:2 A5:1 G5:1 F#5:1 E5:1
Am | C5:3 B4:1 C5:1 D5:1
Am | E5:2 C5:2 A4:2
Em | B4:3 G4:3
B7 | R:1 F#4:1 A4:1 C5:1 B4:1 A4:1
B7 | B4:5 R:1
Em | R:1 B4:1 E5:1 G5:2 A5:1
E7 | B5:3 G#5:1 A5:1 B5:1
Am | C6:2 B5:1 A5:2 G5:1
Am | E5:4 F#5:1 G5:1
Em | B5:2 G5:2 E5:2
Em | G5:1 F#5:1 E5:1 B4:3
B7 | D#5:2 F#5:2 A5:1 F#5:1
Em | E5:4 R:2''')
B_=tema('''E | R:1 B4:1 E5:1 G#5:3
E | B5:2 A5:1 G#5:2 F#5:1
B7 | F#5:2 A5:2 C#6:2
B7 | B5:4 A5:1 F#5:1
B7 | D#5:2 F#5:1 A5:2 G#5:1
B7 | F#5:3 C#5:3
B7 | B4:1 D#5:1 F#5:1 A5:1 F#5:1 D#5:1
E | G#5:1 F#5:1 E5:4
E | R:1 B4:1 E5:1 G#5:2 B5:1
E7 | D6:3 B5:1 C#6:1 D6:1
A | C#6:2 B5:1 A5:2 E5:1
Am | C6:2 B5:1 A5:3
E | B5:2 G#5:2 E5:2
C#m | G#5:1 F#5:1 E5:1 C#5:3
B7 | D#5:1 F#5:1 A5:1 B4:1 D#5:1 F#5:1
E | E5:4 R:2''')
# bordoneo: la segunda guitarra contesta en los bajos
BO=tema('''Em | E3:1 G3:1 B3:1 E4:1 D4:1 B3:1
Am | A2:1 C3:1 E3:1 A3:1 G3:1 E3:1
B7 | B2:1 D#3:1 F#3:1 A3:1 F#3:1 D#3:1
Em | E3:1 F#3:1 G3:1 B3:3
Am | A2:1 E3:1 A3:1 C4:1 B3:1 A3:1
Em | G3:1 B3:1 E4:1 G4:1 F#4:1 E4:1
B7 | D#4:1 C4:1 A3:1 F#3:1 D#3:1 B2:1
Em | E3:1 B2:1 G2:1 E2:3''')
FI=tema('''Am | C6:2 B5:1 A5:3
Em | G5:2 E5:1 B4:3
B7 | D#5:2 F#5:2 A5:2
Em | G5:1 F#5:1 E5:4
Em | R:6''')
RESP={'Em':'E3 D3 C3 B2','E':'E3 D#3 C#3 B2','B7':'B2 C#3 D#3 F#3'}   # bajos que caminan cuando la melodía descansa
ME,MA=({(4+i)%12 for i in e} for e in((0,2,3,5,7,8,10,11),(0,2,4,5,7,9,11)))
# sección, música, quién canta, fuerza, escala
PLAN=[('intro',I,'acordeon',.62,ME),('estrofa',A_,'acordeon',.74,ME),('estrofa 2',A_,'duo',.78,ME),('estribillo',B_,'acordeon',.88,MA),('bordoneo',BO,'bordona',.8,ME),('estrofa 3',A_,'adorno',.86,ME),('estribillo 2',B_,'adorno',.97,MA),('final',FI,'acordeon',.7,ME)]
C=[(s,i,len(m),q,f,e,ac[0],n) for s,m,q,f,e in PLAN for i,(ac,n) in enumerate(m)];n=len(C);c0=60/208;T=[.35]
for j,(s,i,L,*_) in enumerate(C):   # respira al final de cada frase de ocho y frena al cierre
    for h in range(6):T.append(T[-1]+c0*(1+(.05 if i%8==7 and h>3 else 0)+(.018 if h==0 else -.006)+(.03 if s in('intro','final') else 0)+max(0,4-(n-1-j))*.07*(s=='final')))
at=lambda x:float(np.interp(x,np.arange(len(T)),T));total=T[-1]+3.;o=Conjunto(total);marcas={}
for j,(s,i,L,quien,f,esc,ac,mel) in enumerate(C):
    b=6*j;marcas.setdefault(s,round(at(b),2));arco=f*(.93+.1*np.sin(np.pi*(i%8)/7));ult=j==n-1;sig=C[j+1][6] if j+1<n else ac;P=[k for k in POS[ac] if k];raiz=P[0];solo=s=='intro' and i<4
    if ult:   # acorde final: arpegio, fuelle que se apaga y armónico
        for h,k in enumerate(POS['Em']):o.cuerda('guitarra',at(b)+h*.06,k,4.5,.62-.03*h,h)
        o.bajo(at(b),28,3.2,.7);o.cuerda('bordona',at(b)+1.5,76,2.5,.35)
        for k,v in((64,.4),(67,.34),(71,.36)):o.boton(at(b),k,2.9,v,[(0,.75),(.25,1),(1,.05)],.3,.05)
        continue
    # ---- guitarra de base: 3+3 contra el 2+2+2 del contrabajo
    g=arco*.62
    if solo or s=='final' and i>1:
        R=P+[P[-1]];A6=(P[0],P[2],P[3],P[-1],P[3],P[2])
        for h,k in enumerate(A6):o.cuerda('guitarra',at(b+h),k,at(b+h+3)-at(b+h),.62 if h==0 else .46+.06*(h==3))
    else:
        o.cuerda('guitarra',at(b),raiz,.5,g*1.25);o.rasguido('guitarra',at(b+1),ac,g*.62,.1,0,1);o.chasquido('guitarra',at(b+2),g*1.1);o.cuerda('guitarra',at(b+3),P[1],.42,g*1.1);o.rasguido('guitarra',at(b+4),ac,g*1.02,.22,0,1);o.rasguido('guitarra',at(b+5),ac,g*.72,.16,1)
    # ---- contrabajo en negras, con paso al acorde que viene
    if not(solo and i<2):
        r=28+(raiz-28)%12;r=r if r<41 else r-12;q=r+7 if r+7<44 else r-5;sr=28+(POS[sig][0] or POS[sig][1] )%12-4 if 0 else 28+([k for k in POS[sig] if k][0]-28)%12
        if sr==r:w=(r,None,q)
        else:w=(r,q,sr+(-1 if sr>r else 1) if sr>28 else 31)
        for h,k in enumerate(w):k and o.bajo(at(b+2*h),k,(at(b+2*h+2)-at(b+2*h))*(.95 if h else .9)*(1.9 if h==0 and w[1] is None else 1),arco*(.95 if h==0 else .78))
    # ---- segunda guitarra
    desc=6-max([t+d for t,d,k in mel],default=0)
    if quien=='bordona':
        for t,d,k in mel:o.cuerda('bordona',at(b+t),k,at(b+t+d)-at(b+t)+.25,arco*(1.06 if t in(0,3) else .88),None,0,-2 if d>=3 else 0);d>=3 and o.cuerda('bordona',at(b+t)+.02,k+(7 if k<50 else 3),at(b+t+d)-at(b+t),arco*.6)
        if i>=4:   # el acordeón acompaña con acordes largos y suaves
            for k in [x for x in P if 52<=x<=64][-2:]:o.boton(at(b),k+12,at(b+6)-at(b)-.03,.24,[(0,.6),(.5,1),(1,.75)],0,.06,0)
    elif i%8==7 and ac in RESP and desc>=1 and s!='final':
        for h,k in enumerate(RESP[ac].split()):o.cuerda('bordona',at(b+2+h),k,.34,arco*.8)
    elif s.startswith('estribillo') and mel:   # punteo que llena por arriba, suave
        for h in(1,2,4,5):o.cuerda('bordona',at(b+h),P[-1] if h in(2,5) else P[-2],.3,arco*.34)
    # ---- melodía
    for m,(t,d,k) in enumerate(mel if quien!='bordona' else ()):
        x,y=at(b+t),at(b+t+d);du=y-x;ult_=m==len(mel)-1;canta=quien if quien!='duo' else ('bordona' if i<8 else 'acordeon')
        if canta=='bordona':
            o.cuerda('bordona',x,k-12,du+.2,arco*(1.05 if t in(0,2,3,4) else .9),None,0,-1 if d>=2 and m else 0);d>=2 and o.cuerda('bordona',x+.012,tercera(k-12,ac,esc),du+.15,arco*.72)
            if d>=3:o.cuerda('bordona',x+du*.52,k-12,du*.45,arco*.6)
            continue
        ac_=1.06 if t in(0,2,4) else .95;v=min(1,arco*ac_);fu=[(0,.9),(.1,1),(.6,.97),(1,.85)] if d<3 else [(0,.82),(.18,.93),(.55,1),(1,.66)];lar=du*(.97 if d>=2 else .86);seg=tercera(k,ac,esc);temblor=0
        if quien=='adorno' and d>=3:temblor=1/(c0/2)   # sacudida de fuelle
        if quien=='adorno' and d==2 and m%2==0 and t>0 or quien=='acordeon' and d>=3 and t==0 and i%4==1:   # mordente: nota, vecina de arriba, nota
            v2=next(k+z for z in(1,2) if (k+z)%12 in esc);p=.055;o.boton(x,k,p,v*.9,clic=0);o.boton(x+p,v2,p,v*.8,clic=0);x+=2*p;lar-=2*p
        elif d>=2 and m==0 and t<=1 or quien=='adorno' and d==2:   # apoyatura desde abajo
            v2=next(k-z for z in(1,2) if (k-z)%12 in esc);o.boton(x-.05,v2,.05,v*.6,clic=0)
        o.boton(x,k,lar,v,fu,tr=temblor);o.boton(x+.004,seg,lar*.98,v*.66,fu,.2,clic=0,tr=temblor)
L_=o.guarda(sys.argv[1],pistas='--pistas' in sys.argv);print('dura %.1f s · %.1f LUFS · %d notas'%(total,L_,len(o.notas)),marcas)
json.dump(dict(titulo='Once leguas al río',marcas=marcas,notas=sorted(o.notas,key=lambda z:z[1])),open(sys.argv[1].replace('.wav','.json'),'w'),separators=(',',':'))
