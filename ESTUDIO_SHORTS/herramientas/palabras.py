"""TIEMPOS POR PALABRA · python3 palabras.py proyecto/corto.json   (pip install faster-whisper)
Escucha cada voz de corto.json y guarda palabras.json. El texto que se ve es SIEMPRE el del guion ("texto"); de la transcripción se toman solo los tiempos."""
import sys,os,json,re,difflib,subprocess,numpy as np
oye=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)   # con ffmpeg: no depende de la versión de PyAV
def alinea(texto,W):   # W: [(palabra oída, a, b)] → tiempos para cada palabra escrita
    P=texto.split();lim=lambda s:re.sub(r'\W','',s.lower());T=[None]*len(P)
    for a,b,n in difflib.SequenceMatcher(None,[lim(p) for p in P],[lim(w[0]) for w in W],False).get_matching_blocks():
        for i in range(n):T[a+i]=W[b+i][1:]
    i=0
    while i<len(P):   # huecos: se reparten según el largo de cada palabra
        if T[i] is None:
            j=i
            while j<len(P) and T[j] is None:j+=1
            a=T[i-1][1] if i else (W[0][1] if W else 0);b=T[j][0] if j<len(P) else max(W[-1][2] if W else 0,a+.25*(j-i));s=sum(len(p) for p in P[i:j])
            for k in range(i,j):e=a+max(.05,(b-a)*len(P[k])/s);T[k]=(a,e);a=e
            i=j
        else:i+=1
    return [[p,round(float(t[0]),3),round(float(t[1]),3)] for p,t in zip(P,T)]
if __name__=='__main__':
    from faster_whisper import WhisperModel
    c=json.load(open(sys.argv[1]));d=os.path.dirname(os.path.abspath(sys.argv[1]));M=WhisperModel(os.environ.get('WHISPER','small'),compute_type='int8');R={}
    for k,v in c['voz'].items():W=[(w.word,w.start,w.end) for s in M.transcribe(oye(os.path.join(d,v['archivo'])),language=c.get('idioma','es'),word_timestamps=True)[0] for w in s.words];R[k]={'texto':v['texto'],'palabras':alinea(v['texto'],W)};print(k,len(R[k]['palabras']))
    json.dump(R,open(os.path.join(d,c.get('palabras','palabras.json')),'w'),ensure_ascii=False,indent=0)
