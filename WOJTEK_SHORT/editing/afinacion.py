# mide el desvío de afinación de cada muestra (en semitonos, hasta ±0,9) y lo guarda en afinacion.json; musica.py lo descuenta
import os,json,subprocess,numpy as np
J={}
I=os.path.dirname(os.path.abspath(__file__))+'/../audio/instrumentos/';S=48000
for d in sorted(os.listdir(I)):
    r=[]
    for f in sorted(os.listdir(I+d),key=lambda a:int(a[:-5])):
        k=int(f[:-5]);x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',I+d+'/'+f,'-ac','1','-f','f32le','-'],capture_output=True).stdout,np.float32);x=x[int(.15*S):int(.15*S)+65536];x=np.pad(x,(0,65536-len(x)))*np.hanning(65536)
        X=np.abs(np.fft.rfft(x,1<<18));fr=lambda h:h*(1<<18)/S;f0=440*2**((k-69)/12);b=(-99,0)
        # qué desvío (de -13 a 13 semitonos) explica mejor los armónicos
        for c in np.arange(-.9,.901,.02):
            g=f0*2**(c/12);s=sum(np.log(X[max(0,int(fr(g*h))-2):int(fr(g*h))+3].max()+1e-4)-np.log(X[int(fr(g*(h-.5)))-2:int(fr(g*(h-.5)))+3].max()+1e-4) for h in range(1,7) if g*h<16000)/len([h for h in range(1,7) if g*h<16000])
            if s>b[0]:b=(s,c)
        r.append((k,round(float(b[1]),2)))
    J[d]={a[0]:a[1] for a in r};m=np.median([a[1] for a in r]);print(d,'mediana',m,'fuera:',[a for a in r if abs(a[1])>.25])
# acordeón: dos lengüetas por nota; se usa el centro entre las dos, medido por ESTUDIO_MUSICA/prepara.py (el banco afina sólo la de arriba y deja todo bajo)
J['acordeon']={47: 0.215, 50: 0.225, 54: 0.101, 55: 0.237, 57: 0.186, 59: 0.171, 60: 0.16, 62: 0.227, 64: 0.173, 66: 0.147, 67: 0.178, 69: 0.159, 71: 0.174, 72: 0.2, 74: 0.159, 76: 0.185, 79: 0.086}
json.dump(J,open(os.path.dirname(os.path.abspath(__file__))+'/afinacion.json','w'))
