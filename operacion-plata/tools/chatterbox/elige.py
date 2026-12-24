# elige.py : escucha cada toma con whisper, corta lo que sobra después de la última palabra y elige la mejor de cada línea
import sys,glob,re,json,os,unicodedata,difflib,numpy as np,librosa,soundfile as sf,warnings; warnings.filterwarnings('ignore')
from faster_whisper import WhisperModel
import lineas as Ln
m=WhisperModel('small',compute_type='int8',cpu_threads=int(os.environ.get('HILOS','2'))); n=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower().replace('30','treinta')).encode('ascii','ignore').decode())
L=json.load(open('tomas.json')) if os.path.exists('tomas.json') else {}; os.makedirs('cor',exist_ok=True)
for f in sorted(glob.glob('sal/mtl_*.wav')+glob.glob('sal/g_*.wav')):
    b=os.path.basename(f)[:-4]
    if b in L or os.path.getsize(f)<9000: continue
    g,i,s=b.split('_'); y,sr=librosa.load(f,sr=24000); T=Ln.T_.get(i,Ln.V[i][1]) if g=='g' else Ln.V[i][1]
    sg,_=m.transcribe(librosa.resample(y,orig_sr=sr,target_sr=16000),language='es',beam_size=3,word_timestamps=True,condition_on_previous_text=False); W=[w for q in sg for w in q.words]
    if not W: L[b]=dict(i=i,e=0); continue
    best=(0,len(W))   # cuántas palabras del final sobran
    for k in range(len(W),max(0,len(W)-4),-1):
        r=difflib.SequenceMatcher(None,n(T),n(''.join(w.word for w in W[:k]))).ratio()
        if r>best[0]+.005: best=(r,k)
    r,k=best; fin=W[k-1].end; e=librosa.feature.rms(y=y,frame_length=480,hop_length=240)[0]; a=int(fin*100); lim=int(W[k].start*100) if k<len(W) else len(e)-1; u=e.max()*.03
    while a<min(lim,len(e)-1) and e[a]>u: a+=1
    z=y[:min(len(y),(a+8)*240)]; z=librosa.effects.trim(z,top_db=38)[0]; z=np.r_[np.zeros(480),z,np.zeros(1200)]; z[-1700:-1200]*=np.linspace(1,0,500); sf.write('cor/%s.wav'%b,z,sr)
    f0,_,_=librosa.pyin(librosa.resample(z,orig_sr=sr,target_sr=16000),fmin=60,fmax=500,sr=16000,frame_length=1024); f0=f0[~np.isnan(f0)]
    if len(f0)<8: L[b]=dict(i=i,e=0); continue
    L[b]=dict(i=i,e=round(r,2),f0=int(np.median(f0)),p90=int(np.percentile(f0,90)),d=round(len(z)/sr,1),cps=round(len(T)/(len(z)/sr),1),t=''.join(w.word for w in W)); print(b,L[b],flush=True); json.dump(L,open('tomas.json','w'))
