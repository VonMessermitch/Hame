# VOCES · python3 voces.py carpeta_con_tomas   Elige la mejor toma de cada frase (transcripción fiel + parecido), la limpia, la apura un poco y la deja en audio/voz_privada/ (no se sube).
import glob,json,subprocess,re,os,sys
from concurrent.futures import ThreadPoolExecutor
A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','audio','voz_privada');D={};VEL=1.07;O=lambda a:subprocess.run(a,capture_output=True,text=True)
for f in glob.glob(sys.argv[1]+'/*.j'):
    j=json.load(open(f));D.setdefault(j['k'],[]).append((j['m']*2+j['s'],f[:-2]))
lu=lambda f:float(re.findall(r'I:\s+(-?[\d.]+) LUFS',O(['ffmpeg','-hide_banner','-stream_loop','4','-i',f,'-af','ebur128','-f','null','-']).stderr)[-1])
def g(k):
    f=max(D[k])[1];t=A+'/_%s.wav'%k;o=A+'/%s.wav'%k
    O(['ffmpeg','-v','error','-y','-i',f,'-map_metadata','-1','-af','silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.12,areverse,highpass=f=65,equalizer=f=140:t=q:w=1:g=1.5,equalizer=f=300:t=q:w=1:g=-1.5,equalizer=f=3400:t=q:w=1.2:g=1.5,acompressor=threshold=-20dB:ratio=2.6:attack=10:release=150,atempo=%s'%VEL,'-ac','1','-ar','48000',t])
    O(['ffmpeg','-v','error','-y','-i',t,'-af','volume=%.2fdB,alimiter=limit=0.84:level=0:attack=2:release=60,afade=t=in:d=0.01'%(-16-lu(t)),'-ac','1','-ar','48000',o]);os.remove(t)
    return k,os.path.basename(f),round(float(O(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',o]).stdout),2)
with ThreadPoolExecutor(3) as p:R=list(p.map(g,sorted(D)))
for r in R:print(*r)
print('total',sum(r[2] for r in R))
