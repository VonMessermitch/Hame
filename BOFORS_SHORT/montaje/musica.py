"""MÚSICA · «Marcha del tanquecito», pieza original para este corto. python3 musica.py salida.wav
La menor con cuarta aumentada, aire de marcha de circo a 120 por minuto: cada tiempo dura medio segundo, igual que un tiro del Bofors (120 por minuto).
Instrumentos: violonchelo y violín (Universidad de Iowa), piano, arpa y acordeón (FreePats, CC0). Percusión: síntesis propia."""
import sys,os;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../ESTUDIO_SHORTS/herramientas'))
from orquesta import Orquesta,midi
T=69.;o=Orquesta(T);B=.5
AC={'Am':('A2','E2',['A3','C4','E4']),'E7':('E2','B2',['G#3','B3','D4']),'Dm':('D2','A2',['A3','D4','F4']),'C':('C2','G2',['G3','C4','E4']),'F':('F2','C3',['A3','C4','F4']),'B7':('B2','F#2',['A3','B3','D#4'])}
def bajo(n,t,v=.9):o.toca('violonchelo',midi(n),t,.16,v,-.1);o.toca('piano',midi(n),t,.2,v*.55,-.1)
def chin(ac,t,v=.55):
    for n in AC[ac][2]:o.toca('acordeon',n,t,.11,v*.62,.25)
def compas(ac,t,n=4,v=1.,tam=1):   # bum-chin: bajo, acorde, quinta, acorde
    for i in range(n):
        x=t+i*B
        if i%2==0:bajo(AC[ac][(i//2)%2],x,.9*v);tam and o.bombo(x,.42*v,58,.5)
        else:chin(ac,x,.6*v);tam and o.caja(x,.28*v)
TEMA=[('E4',.5),('F4',.5),('E4',.5),('D#4',.5),('E4',1),('A4',1),('C5',.5),('B4',.5),('A4',.5),('G#4',.5),('B4',1.5),(None,.5),('D5',.5),('C5',.5),('B4',.5),('A4',.5),('F4',1),('A4',1),('G#4',.5),('A4',.5),('B4',.5),('G#4',.5),('A4',1),(None,1)]
def tema(t,ins='acordeon',v=.8,n=99,pan=0,sube=0):
    a=0
    for k,d in TEMA:
        if a>=n:break
        if k:o.toca(ins,midi(k)+sube,t+a*B,min(d,n-a)*B*.82,v,pan)
        a+=d
def sigilo(t,n,v=.8):   # pasos en puntas de pie
    for i in range(n):bajo(['A2','C3','B2','D#3','E3','D#3','B2','G#2'][i%8],t+i*B,v);i%2 and o.toca('arpa',['E5','D#5','C5','B4'][i//2%4],t+i*B+.25,.3,.5,.3)
# 0 gancho: golpe y pasos
o.bombo(.17,1.1,44,1.2);[o.toca('piano',k,.17,.9,.9) for k in('A1','E2','D#3')];sigilo(1,6)
# 4 el Vickers
compas('Am',4);compas('E7',6);compas('Am',8,2);tema(4,n=10,v=.75)
# 9 la balanza
compas('Dm',9,4,.8);compas('Am',11,3,.8);o.toca('arpa','E5',13.05,.5,.8);o.toca('arpa','B5',13.12,.5,.7);compas('E7',13,3,.75);o.toca('piano','A1',14.5,.7,.8)
# 15 aguanta, llorando
sigilo(15,3,.7)
for k,t,d in(('E5',16.6,.9),('D5',17.5,.45),('C5',18,.45),('B4',18.5,.95)):o.toca('violin',k,t,d,.75,.2)
for k,t in(('A2',16.6),('F2',17.5),('E2',18.5)):o.toca('violonchelo',k,t,.9,.6,-.2)
# 19,5 afuera
compas('Am',19.5,4,.8,0);compas('C',21.5,2);o.toca('violin','E5',21.5,.2,.7);o.toca('violin','C5',21.75,.2,.7);o.toca('violin','G4',22,.35,.7)
# 22,5 de costado: trémolo que sube, disparo y silencio
for i in range(16):o.toca('violin',midi('E4')+i//4,22.5+i*.125,.1,.35+.03*i,.2);o.toca('violonchelo',midi('E2')+i//4,22.5+i*.125,.1,.4+.03*i,-.2);o.caja(22.5+i*.125,.08+.015*i)
o.toca('violin','A5',24.9,1.3,.38,.3)   # nota sola mientras queda en el aire
o.bombo(26.35,1.,46,.9);bajo('A2',26.35,1);o.toca('arpa','E4',27,.3,.6);o.toca('arpa','A3',27.25,.4,.6)
# 27,5 se arma
for i in range(20):o.caja(27.5+i*.25,.16+(.14 if i%4==0 else 0)+.004*i)
for i,a in enumerate(['Am','Am','Dm','E7','Am']):bajo(AC[a][0],27.5+i,1);chin(a,28+i,.6);o.bombo(27.5+i,.5,56,.5)
for i,k in enumerate(['A4','B4','C5','D5','E5']):o.toca('acordeon',k,28.75+i*.25,.2,.7)   # un escalón por faldón
for i in range(8):o.toca('arpa',midi('A4')+[0,2,3,5,7,8,11,12][i],29.75+i*.125,.3,.6,.2)
# 32,5 el metrónomo
for i in range(4):o.toca('piano','E5' if i%4 else 'E6',32.5+i*.5,.15,.6);bajo(['E2','E2','G#2','B2'][i],32.5+i*.5,.7)
compas('Am',34.5);compas('E7',36.5,3);tema(34.5,n=7,v=.9);tema(34.5,'violin',.5,7,.4,12)
# 38 la munición se va
for i in range(18):o.caja(38+i*.125,.13+.008*i);i%2==0 and bajo(['A2','A2','C3','C3','D3','D#3','E3','E3','F3','F#3','G3','G#3'][i//2],38+i*.125,.6)
# saludo: toque solemne
for k,t,d in(('A3',41.2,.4),('D4',41.6,.4),('E4',42,1.0)):o.toca('violin',k,t,d,.5);o.toca('acordeon',k,t,d,.35)
# 43 el de asalto
for i in range(9):bajo(['A1','A2','A1','G#2','A1','A2','C3','D#3','E3'][i],43+i*.5,1);o.bombo(43+i*.5,.55,48,.6);i%2 and o.caja(43+i*.5,.2)
for k,t in(('A3',43),('C4',44),('B3',45),('D#4',46)):o.toca('acordeon',k,t,.8,.55);o.toca('acordeon',midi(k)-12,t,.8,.5)
o.toca('arpa','E6',48.6,.4,.7)
# 49 cara a cara
for i in range(20):[o.toca('violin',midi(k)+i//5,49+i*.125,.1,.3+.02*i,.3) for k in('A4','D#5')];o.toca('violonchelo',midi('A2')+i//5,49+i*.125,.1,.5+.02*i,-.3);o.caja(49+i*.125,.06+.014*i)
# 51,5 cumbre
for i,a in enumerate(['Am','E7']):compas(a,51.5+2*i,4,1.15)
compas('Am',55.5,2,1.15);tema(51.5,n=10,v=1.);tema(51.5,'violin',.75,10,.4,12);tema(51.5,'piano',.6,10,-.3)
for i in range(11):o.bombo(51.5+i*.5,.5,60,.4)
for k in('A1','E2','A2','C4','E4','A4','E5','A5'):o.toca('piano',k,56.5,.45,.8);[o.toca('acordeon',k,56.5,.3,.55) for _ in(0,) if midi(k)>56]
# 57 silencio del caballo; una sola nota
o.toca('arpa','A2',59,.5,.7);o.toca('arpa','D#3',59.25,.4,.55)
# 59,5 Nimród
compas('C',59.5,4,.62);compas('F',61.5,4,.62);compas('E7',63.5,3,.62)
for k,t in(('G4',59.5),('E4',60.25),('G4',60.5),('C5',61),('A4',61.5),('F4',62.25),('A4',62.5),('C5',63),('B4',63.5),('G#4',64.25)):o.toca('arpa',k,t,.5,.6,.2)
o.bombo(64.6,.7,46,.8);bajo('E2',64.6,1);[o.toca('piano',k,64.6,1.,.6) for k in('E1','E2')]
# 66 conclusión y vuelta al principio
sigilo(66,3,.8)
for i in range(12):o.toca('violin',midi('E5')+i//3,67.5+i*.125,.1,.25+.03*i,.2);o.caja(67.5+i*.125,.05+.014*i)
o.guarda(sys.argv[1],1.4)
