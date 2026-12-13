import soundfile as sf, numpy as np, os
from kokoro_onnx import Kokoro
k=Kokoro('/home/user/Hame/tools/voz/modelo/kokoro-v1.0.onnx','/home/user/Hame/tools/voz/modelo/voices-v1.0.bin')
T=os.environ['T']
L={'v1':["En este mundo…","la guerra nunca aprendió a terminar."],
'v2':["Cada metro conquistado…","puede ser el último."],
'v3':["Fusiles.","Acero.","Fuego.","Y hombres que se niegan a retroceder."],
'v4':["No luchás solo contra un enemigo…","luchás contra todo un campo de batalla."],
'v5':["El frente cambia.","El enemigo avanza.","Y la historia…","la escribís vos."],
'v6':["Aethrion.","Mil novecientos veintidós.","Sobreviví…","o convertite en parte de la historia."]}
for id,parts in L.items():
    out=[];sr=24000
    for i,t in enumerate(parts):
        a,sr=k.create(t,voice='em_alex',speed=.86,lang='es')
        nz=np.nonzero(np.abs(a)>0.01)[0]
        if len(nz):a=a[max(0,nz[0]-400):nz[-1]+1200]
        out.append(a)
        if i<len(parts)-1:out.append(np.zeros(int(sr*(.5 if t.endswith('…') else .28))))
    y=np.concatenate(out);sf.write(f'{T}/aud/{id}.wav',y,sr);print(id,round(len(y)/sr,2))
