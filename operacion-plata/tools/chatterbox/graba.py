"""cb.py TRABAJO.json : [{id, texto, ref, ex, cfg, temp, modelo: mtl|ar, semillas:[..], dest}]"""
import sys,json,time,os,torch,numpy as np,soundfile as sf
torch.set_num_threads(int(os.environ.get('HILOS','2')))
from pathlib import Path
from safetensors.torch import load_file
from chatterbox.models.t3 import T3
from chatterbox.models.t3.modules.t3_config import T3Config
from chatterbox.models.s3gen import S3Gen
from chatterbox.models.voice_encoder import VoiceEncoder
from chatterbox.models.tokenizers import MTLTokenizer, EnTokenizer
import chatterbox.mtl_tts as M, chatterbox.tts as E
_inf=T3.inference
def inf(self,*a,**k):
    k['max_new_tokens']=TOPE[0]
    with torch.autocast('cpu',torch.bfloat16): return _inf(self,*a,**k)
T3.inference=inf; TOPE=[1000]
J=json.load(open(sys.argv[1])); AR=J[0].get('modelo')=='ar'; D=Path.cwd()
ve=VoiceEncoder(); ve.load_state_dict(load_file(D/'cb/ve.safetensors')); ve.eval()
s3=S3Gen(); s3.load_state_dict(load_file(D/'cb/s3gen.safetensors'),strict=False); s3.eval()
if AR:
    t3=T3(); st=torch.load(D/'ar/t3_cfg.pt',map_location='cpu',weights_only=True); st=st['model'][0] if 'model' in st else st; print(t3.load_state_dict(st,strict=False)); m=E.ChatterboxTTS(t3.eval(),s3,ve,EnTokenizer(str(D/'ar/tokenizer.json')),'cpu')
else:
    t3=T3(T3Config.multilingual()); st=load_file(D/'cb/t3_mtl23ls_v3.safetensors'); print(t3.load_state_dict(st,strict=False)); m=M.ChatterboxMultilingualTTS(t3.eval(),s3,ve,MTLTokenizer(str(D/'cb/grapheme_mtl_merged_expanded_v1.json')),'cpu')
import gc; del st; gc.collect()
for q in J:
    m.prepare_conditionals(q['ref'],exaggeration=q.get('ex',.5))
    for s in q.get('semillas',[1]):
        o='%s_%d.wav'%(q['dest'],s)
        if os.path.exists(o): continue
        TOPE[0]=int(25*(len(q['texto'])/9+2)); torch.manual_seed(s); t=time.time(); k=dict(exaggeration=q.get('ex',.5),cfg_weight=q.get('cfg',.5),temperature=q.get('temp',.8))
        w=m.generate(q['texto'],**k) if AR else m.generate(q['texto'],'es',**k); w=w.squeeze().numpy(); os.makedirs(os.path.dirname(o) or '.',exist_ok=True); sf.write(o,w,24000); print(o,'%.1f s de voz en %.0f s'%(len(w)/24000,time.time()-t),flush=True)
