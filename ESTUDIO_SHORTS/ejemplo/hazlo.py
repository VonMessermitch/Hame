# Ejemplo completo sin voces: música, efectos, mezcla, montaje, subtítulos y revisión. python3 hazlo.py
import os,sys,json,subprocess;A=os.path.dirname(os.path.abspath(__file__));H=A+'/../herramientas';sys.path.insert(0,H);os.chdir(A)
from orquesta import Orquesta
from sonidos import Pista,viento,aire,lejos,paso,metal
from palabras import alinea
c=json.load(open('corto.json'));json.dump({k:{'texto':v['texto'],'palabras':alinea(v['texto'],[(w,i*.3,i*.3+.28) for i,w in enumerate(v['texto'].split())])} for k,v in c['voz'].items()},open('palabras.json','w'),ensure_ascii=False)
o=Orquesta(10);o.seccion(['D3','A3','D4'],0,3.6);o.melodia('violonchelo',[('A3',1.5),('Bb3',.5),('A3',1),('F3',2)],.2,.65);o.seccion(['G2','D3','Bb3'],3.5,3.6);o.arpegio('arpa',['G3','Bb3','D4','G4'],3.5,3.4);o.seccion(['F3','C4','A4'],7,3);[o.bombo(t) for t in(0,3.5,7.6)];o.guarda('audio/musica.wav')
p=Pista(10);p.cama(viento(5),0,3.5,.2);[p.pon(paso(.6),t,.5) for t in(.4,1.1,1.8)];p.pon(aire(.6),3.1,.25);p.pon(lejos(),4.4,.6,-.3);p.pon(lejos(),5.8,.5,.4);p.pon(aire(.6),6.6,.25);p.pon(metal(200),7.6,.25,0,.4);p.guarda('audio/efectos.wav')
P=[sys.executable];[subprocess.run(P+x,check=x[0].split('/')[-1]!='revisa.py') for x in([H+'/mezcla.py','corto.json','audio/mezcla.wav'],[H+'/monta.py','corto.json','ejemplo.mp4','audio/mezcla.wav'],[H+'/subtitulos.py','corto.json','ejemplo.srt'],[H+'/revisa.py','ejemplo.mp4','revision','corto.json'])]
