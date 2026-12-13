import soundfile as sf, os
from kokoro_onnx import Kokoro
k=Kokoro('/home/user/Hame/tools/voz/modelo/kokoro-v1.0.onnx','/home/user/Hame/tools/voz/modelo/voices-v1.0.bin')
L=[("n1","Nos dijeron que la guerra duraría unos meses."),
("n2","Llevamos tres años en la misma zanja."),
("n3","Aquí abajo no hay héroes. Solo hay órdenes... y silencio."),
("n4","Cuando suena el silbato, se acaba el silencio."),
("n5","Sombras sobre el Nilo. Mil novecientos nueve."),]
for id,t in L:
    a,sr=k.create(t,voice='em_alex',speed=.88,lang='es')
    sf.write(f'{os.environ["T"]}/aud/{id}.wav',a,sr);print(id,len(a)/sr)
