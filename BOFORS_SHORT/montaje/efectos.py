"""EFECTOS · todos sintetizados aquí, sin muestras de nadie. python3 efectos.py salida.wav"""
import sys,os;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../ESTUDIO_SHORTS/herramientas'))
import numpy as np
from sonidos import *
from sonidos import F,S,R,tt,rui,nor,env
p=Pista(69.)
def bofors(g=1.):t=tt(.9);return np.tanh(nor(F(rui(.9),250,5200,1)*np.exp(-t*32)*1.5+np.sin(2*np.pi*(62*t+4.2*(1-np.exp(-t*26))))*np.exp(-t*9)*1.1+F(rui(.9),None,400)*np.exp(-t*6)*1.6)*2.2)*g   # seco y con cuerpo
def cerrojo():y=np.zeros(int(.3*S));[y.__setitem__(slice(int(a*S),int(a*S)+int(.06*S)),y[int(a*S):int(a*S)+int(.06*S)]+metal(f)[:int(.06*S)]*g) for a,f,g in((.06,900,.7),(.17,640,1.))];return nor(y)
def vaina(f=2400):t=tt(.5);return nor(sum(np.sin(2*np.pi*f*r*t)*np.exp(-t*(12+5*i)) for i,r in enumerate((1,1.52,2.31))))
def splat():t=tt(.35);return nor(F(rui(.35),180,1900,1)*np.exp(-t*17)*(1+.7*np.sin(2*np.pi*44*t))+np.sin(2*np.pi*(150*t-130*t*t))*np.exp(-t*20))
def crujido(d=.7,f=230):t=tt(d);w=f*(1+.35*np.sin(2*np.pi*1.3*t)+.1*np.sin(2*np.pi*7*t));return nor(F(np.sign(np.sin(np.cumsum(w)*2*np.pi/S))*(.5+.5*np.sin(2*np.pi*23*t)),300,2600,1))*np.sin(np.pi*t/d)**.6   # elástico que sufre
def golpe(f=70):t=tt(.8);return np.tanh(nor(np.sin(2*np.pi*(f*t+2*(1-np.exp(-t*25))))*np.exp(-t*7)+F(rui(.8),None,900,1)*np.exp(-t*20)+.35*nor(np.concatenate([metal(190),np.zeros(len(t)-len(metal(190)))])))*1.8)
def gota():t=tt(.16);return nor(np.sin(2*np.pi*(700*t+2600*t*t))*np.exp(-t*24))
def ladrillos(d=1.5):
    y=np.zeros(int(d*S))
    for _ in range(70):i=int(R.random()**1.3*(len(y)-3000));m=int(900+R.random()*1800);y[i:i+m]+=F(R.normal(size=m),120+300*R.random(),2200,1)*np.exp(-np.arange(m)/(m*.22))*R.random()*(1-i/len(y))
    return nor(y)
def cencerro():t=tt(.5);return nor(sum(np.sin(2*np.pi*f*t)*np.exp(-t*8) for f in(587,845,1180)))
def mugido():t=tt(1.);f=150*(1+.25*np.sin(np.pi*t));y=sum(np.sin(2*np.pi*np.cumsum(f)/S*h)/h**1.1 for h in range(1,12));return nor(F(y,150,1100,1))*np.sin(np.pi*t)**.5
def resoplido():t=tt(.6);return nor(F(rui(.6),250,2400,1)*(1+.9*np.sin(2*np.pi*27*t))*np.sin(np.pi*t/.6)**1.5)
def masca():t=tt(.16);return nor(F(rui(.16),500,4200,1)*np.exp(-((t-.05)/.03)**2))
def tiza(d):t=tt(d);return nor(F(rui(d),2200,6500,1)*(.5+.5*np.sign(np.sin(2*np.pi*4.5*t))))
def tiro(t,g=.8,pan=0.,vain=True):p.pon(bofors(),t,g,pan,.45);p.pon(cerrojo(),t+.1,.13,pan);vain and p.pon(vaina(2100+500*R.random()),t+.75,.07,pan+.3)
p.cama(viento(8),0,69,.045)
# gancho: silbido de caída, golpe, resortes
p.pon(golpe(58),.15,1.,0,.3);p.pon(metal(150),.18,.5);[p.pon(crujido(.45-.05*i,260-20*i),.45+i*.5,.17/(1+.4*i)) for i in range(4)];[p.pon(vaina(1500+200*i),.6+.11*i,.09,(-1)**i*.5) for i in range(6)]
p.pon(aire(.5),3.7,.1)
p.cama(motor(2.3,34),4,5.8,.22);p.pon(crujido(.35,420),5.55,.16);p.pon(aire(.4),5.8,.07);p.pon(metal(420),8.7,.1)
# balanza
p.pon(crujido(.9,150),9.3,.1);p.pon(crujido(.8,170),11,.09);TV=float(sys.argv[2]) if len(sys.argv)>2 else 13.05
p.pon(golpe(80),TV,.5);p.pon(cencerro(),TV+.05,.3,.5);p.pon(mugido(),TV+.3,.17,.5)
tiro(14.5,.75,-.4,False);p.pon(crujido(.5,330),14.7,.12);p.pon(golpe(110),14.9,.3,.5)
# aguanta
for i in range(6):p.pon(crujido(.55,210+35*(i%3)),15.1+i*.72,.15 if i<2 else .1,(-1)**i*.3)
p.pon(vaina(1700),16.4,.12,.4);[p.pon(gota(),17.55+i*.33,.14,(-1)**i*.5) for i in range(6)]
# afuera
p.cama(motor(1.6,38),21.3,22.5,.26);[p.pon(paso(1.),21.4+i*.2,.1,.5) for i in range(6)];[p.pon(crujido(.2,300+40*i),21.5+i*.28,.1) for i in range(4)]
# de costado
p.pon(crujido(1.3,120),22.7,.07);tiro(24.5,1.,.5,False);p.pon(crujido(1.2,140),24.7,.15);p.pon(golpe(50),26.35,1.,0,.3);[p.pon(crujido(.35,250-20*i),26.6+i*.35,.13) for i in range(3)]
# se arma
p.pon(aire(.9,200,1500,.9),27.55,.12);p.pon(golpe(75),28.5,.75);[p.pon(metal(330+45*i),28.75+i*.25,.33,(-1)**i*.3) for i in range(5)];[p.pon(vaina(1300+110*i),29.75+i*.125,.13,.2) for i in range(8)];p.cama(motor(2,60),30,32.4,.05)
# metrónomo
for i in range(7):tiro(34.5+i*.5,.72,(-.2,.2)[i%2]);p.pon(splat(),34.56+i*.5,.42,(-.5,.5)[i%2])
# cámara rápida: el tiro se oye cada un cuarto de segundo
for i in range(9):p.pon(bofors()[:int(.3*S)],38.02+i*.25,.3,0,.2);p.pon(vaina(1900+90*(i*7%9)),38.15+i*.25,.12,(-1)**i*.6)
p.pon(cerrojo(),40.3,.4);p.pon(vaina(2500),41.05,.14,.5);p.pon(vaina(2500),41.25,.07,.5)
# asalto
p.cama(motor(2.4,29),43,44.95,.28);p.pon(crujido(.35,380),44.75,.13);p.pon(aire(.4),45,.07);p.pon(metal(260),45.3,.1)
tiro(47.5,1.,0,False);p.pon(canon(2.),47.52,.5,0,.4);p.pon(ladrillos(),47.56,.6);p.pon(splat(),48.56,.6)
# cara a cara
p.cama(motor(1.4,33),49,50.2,.2);p.cama(motor(1.4,28),49,50.2,.2);p.pon(metal(210),50.55,.16)
for i in range(11):t=51.5+i*.5;tiro(t,.7,(.45,-.45)[i%2])
for t in(53,53.5,54,54.5,55,55.5,56,56,56.5,56.5,56.5):p.pon(splat(),t+.04,.4,(R.random()-.5)*1.2)
# caballo
p.pon(splat(),57.45,.3);p.cama(grillo(2.2),57.6,59.4,.012);[p.pon(masca(),57.9+i*.35,.14,.1) for i in range(4)];p.pon(resoplido(),59.02,.12)
# pizarra
p.cama(tiza(1.3),59.5,60.8,.06);[p.pon(paso(1.6,False),62.1+.08*i,.1) for i in range(2)];p.cama(tiza(.5),64,64.5,.06);p.pon(golpe(90),64.6,.3)
# otra vez
p.pon(crujido(.8,190),67.3,.1);p.pon(metal(700),68.43,.3);p.pon(F(np.sin(2*np.pi*np.cumsum(np.linspace(1500,820,int(.56*S)))/S),300)*np.linspace(.2,1,int(.56*S)),68.44,.07)
p.guarda(sys.argv[1])
