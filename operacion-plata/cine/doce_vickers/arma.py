"""Arma las nueve partes de «Los doce Vickers»: elige la mejor toma de cada párrafo, la empareja y calcula los tiempos.
   python3 -I arma.py CARPETA   (CARPETA/voz/nXX_i.wav y .j salen de la síntesis; todo lo que lleva la voz queda ahí, fuera del repositorio)"""
import json,sys,os,subprocess,re
from concurrent.futures import ThreadPoolExecutor
A=os.path.dirname(os.path.abspath(__file__)); D=os.path.abspath(sys.argv[1]); N=json.load(open(A+'/narracion.json')); O=lambda a: subprocess.run(a,capture_output=True,text=True)
os.makedirs(D+'/voces',exist_ok=True); os.makedirs(D+'/js',exist_ok=True)
def lu(f): return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',O(['ffmpeg','-hide_banner','-stream_loop','2','-i',f,'-af','ebur128','-f','null','-']).stderr)[-1])
def voz(k):
    o=D+'/voces/%s.mp3'%k
    if not os.path.exists(o):
        J=[(json.load(open(D+'/voz/%s_%d.wav.j'%(k,i))),i) for i in (0,1)]; i=max(J,key=lambda q:(round(q[0]['m'],1),-abs(q[0]['sd']-22)))[1]; t=D+'/voces/%s.flac'%k
        O(['ffmpeg','-v','error','-y','-i',D+'/voz/%s_%d.wav'%(k,i),'-map_metadata','-1','-af','silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.2,areverse,highpass=f=65,equalizer=f=280:t=q:w=1:g=-1.5,equalizer=f=3400:t=q:w=1.2:g=1.5,acompressor=threshold=-20dB:ratio=2.4:attack=10:release=150','-ac','1','-ar','44100',t])
        O(['ffmpeg','-v','error','-y','-i',t,'-af','volume=%.2fdB,alimiter=limit=0.86:level=0:attack=2:release=60'%(-17.5-lu(t)),'-ac','1','-b:a','160k',o]); os.remove(t)
    return k,float(O(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',o]).stdout)
with ThreadPoolExecutor(4) as p: dur=dict(p.map(voz,sorted(N)))
# parte: aire antes de cada párrafo y cola al final
P=[('e1',[('n01',4.2),('n02',1.1)],8),('e2',[('n03',1.6),('n04',.9),('n05',.9)],1.6),('e3',[('n06',1.2),('n07',.8)],3),('e4',[('n08',2.2),('n09',.9)],2.6),('e5',[('n10',1.6),('n11',1)],2),
 ('e6',[('n12',3.2),('n13',1),('n14',1),('n15',1),('n16',1),('n17',1),('n18',1),('n19',1)],5.6),('e7',[('n20',3.4),('n21',1.2)],2.6),('e8',[('n22',7.5),('n23',16.5)],0),('e9',[('n24',2.2),('n25',1.4),('n26',1),('n27',1.8)],3.4+27)]
g=open(A+'/doce.js').read(); T={}; ac=0
for e,L,cola in P:
    t=0; TI={}
    for k,a in L: t+=a; TI[k]=[round(t,3),round(dur[k],3)]; t+=dur[k]
    if e=='e8': cola=TI['n22'][0]+TI['n22'][1]+13+44-t
    TI['fin']=round((t+cola)*24)/24
    js="(0, eval)(%s),\n"%json.dumps('window.TI=%s;window.ESC_N="%s";window.NAR=%s'%(json.dumps(TI),e,json.dumps({k:N[k][1] for k,_ in L},ensure_ascii=False)),ensure_ascii=False)
    open(D+'/js/%s.js'%e,'w').write(js+g); T[e]=dict(TI,ini=round(ac,3)); ac+=TI['fin']; print(e,TI['fin'],{k:v for k,v in TI.items()})
json.dump(T,open(D+'/tiempos.json','w'),indent=1); print('total %d:%02d'%(ac//60,ac%60))
