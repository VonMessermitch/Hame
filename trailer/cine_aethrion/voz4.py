import soundfile as sf, numpy as np, os, json
from kokoro_onnx import Kokoro
k=Kokoro('/home/user/Hame/tools/voz/modelo/kokoro-v1.0.onnx','/home/user/Hame/tools/voz/modelo/voices-v1.0.bin')
L={
'd1':('em_alex',.9,["Adelante, muchachos. Pegados al blindado."]),
'd2a':('em_alex',1.0,["¡Cargar!","¡Apunten!"]),
'd2b':('em_alex',1.15,["¡FUEGO!"]),
'd3':('em_santa',1.0,["¡Cañón uno! ¡Blindado, a las doce!","¡Fuego!"]),
'd4':('em_santa',1.05,["¡Aviones, a las tres!","¡Cinta! ¡Cinta!"]),
'd5a':('em_alex',.8,["Calen… bayonetas."]),
'd5b':('em_alex',1.2,["¡CARGA!"]),
'd6':('em_santa',1.1,["¡Por Volskaya!"]),
'd7':('ef_dora',1.0,["¡Camilla!","¡Rápido, que se nos va!"]),
'd8':('em_santa',1.05,["¡Orcos en la muralla!","¡Fuego a discreción!"]),
'd9':('em_alex',1.15,["¡Escuadrón!","¡Al galope!"]),
}
for id,(v,sp,parts) in L.items():
    out=[];sr=24000
    for i,t in enumerate(parts):
        a,sr=k.create(t,voice=v,speed=sp,lang='es')
        nz=np.nonzero(np.abs(a)>0.01)[0]
        if len(nz):a=a[max(0,nz[0]-300):nz[-1]+900]
        out.append(a)
        if i<len(parts)-1:out.append(np.zeros(int(sr*.3)))
    y=np.concatenate(out);sf.write(f'aud/{id}.wav',y,sr);print(id,round(len(y)/sr,2),flush=True)
