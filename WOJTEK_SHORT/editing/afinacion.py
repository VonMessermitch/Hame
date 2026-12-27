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
# acordeón: dos lengüetas por nota engañan a la medida; se usa la afinación que publica el banco (archivo .sfz)
J['acordeon']={47:.34,50:.38,54:.23,55:.30,57:.32,59:.19,60:.28,62:.26,64:.30,66:.26,67:.29,69:.20,71:.07,72:.26,74:.16,76:.22,79:.10}
json.dump(J,open(os.path.dirname(os.path.abspath(__file__))+'/afinacion.json','w'))
