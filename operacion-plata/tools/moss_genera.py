"""Efectos con MOSS-SoundEffect 2.0 (Apache 2.0) en el procesador, por partes para que entre en 16 GB.  python tools/moss_genera.py TRABAJO.json
   TRABAJO.json: [{n, p: pedido en inglés, s: segundos, sem: [semillas], dest: salida sin extensión}]. Busca moss/ (pesos de OpenMOSS-Team/MOSS-SoundEffect-v2.0) y mossrepo/ (su código) en la carpeta desde la que se corre.
   Después, tools/moss_audio.py recorta y nivela lo elegido."""
import os,sys,json,time,gc,re; os.environ['TORCHDYNAMO_DISABLE']='1'
import torch,numpy as np,soundfile as sf
torch.set_num_threads(int(os.environ.get('HILOS','4'))); D=os.getcwd(); sys.path.insert(0,D+'/mossrepo/moss_soundeffect_v2')
from diffsynth.models.dac_vae import DAC
from diffsynth.models.qwen3_text_encoder import Qwen3TextEncoder
from diffsynth.prompters.wan_prompter import WanPrompter
from diffsynth.models.wan_audio_dit import WanAudioModel
from diffsynth.pipelines import wan_audio as WA
from diffsynth.schedulers.flow_match import FlowMatchScheduler
from safetensors.torch import load_file
J=json.load(open(sys.argv[1])); M=D+'/moss'; PASOS=int(os.environ.get('PASOS','40')); MAXS=float(os.environ.get('MAXS','10')); CFG=4.; B=torch.bfloat16
t0=time.time(); te=Qwen3TextEncoder(M+'/text_encoder',torch_dtype=B); pr=WanPrompter(tokenizer_path=M+'/tokenizer'); pr.fetch_models(te)
with torch.no_grad(): C={q['p']+' duration: %.1fs'%q['s']:None for q in J}; C['']=None; [C.__setitem__(k,pr.encode_prompt(k,positive=bool(k),device='cpu').to(B)) for k in C]
del te,pr; gc.collect(); print('textos',round(time.time()-t0),flush=True)
c=json.load(open(M+'/transformer/config.json')); dit=WanAudioModel(**{k:(tuple(c[k]) if k=='patch_size' else c[k]) for k in ('in_dim','out_dim','text_dim','freq_dim','eps','patch_size','has_image_input','dim','ffn_dim','num_heads','num_layers')},vae_type='dac')
fr=[getattr(dit,'freqs_cis_%d'%i).clone() for i in range(3)]; dit=dit.to(B); [setattr(dit,'freqs_cis_%d'%i,fr[i]) for i in range(3)]; sd=WA._convert_hf_dit_state_dict(load_file(M+'/transformer/diffusion_pytorch_model.safetensors')); print(dit.load_state_dict(sd)); del sd; gc.collect(); dit.eval()
k=torch.load(M+'/vae/vae_128d_48k.pth',map_location='cpu',weights_only=True); vae=DAC(**k['metadata']['kwargs']); vae.load_state_dict(k['state_dict']); del k; gc.collect(); vae.eval(); hop=int(np.prod(vae.encoder_rates)) if hasattr(vae,'encoder_rates') else vae.hop_length
print('listo',round(time.time()-t0),'hop',hop,flush=True); f=WA.model_fn_wan_video; f=getattr(f,'__wrapped__',f)
with torch.no_grad():
    for q in J:
        for s in q.get('sem',[0]):
            o='%s_%d.wav'%(q['dest'],s)
            if os.path.exists(o): continue
            t=time.time(); sch=FlowMatchScheduler(shift=5,sigma_min=0.0,extra_one_step=True); sch.set_timesteps(PASOS,denoising_strength=1.,shift=5.); n=int(48000*max(MAXS,q['s']))//hop; x=torch.randn((1,128,n),generator=torch.Generator().manual_seed(s))
            for i,ts in enumerate(sch.timesteps):
                ts1=ts.unsqueeze(0)
                with torch.autocast('cpu',dtype=B): a=f(dit=dit,latents=x.to(B),timestep=ts1.float(),context=C[q['p']+' duration: %.1fs'%q['s']]).float(); b=f(dit=dit,latents=x.to(B),timestep=ts1.float(),context=C['']).float()
                x=sch.step(b+CFG*(a-b),sch.timesteps[i],x)
            y=vae.decode(x.float()).squeeze().float().numpy()[:int(48000*q['s'])]; os.makedirs(os.path.dirname(o),exist_ok=True); sf.write(o,y,48000); print(o,'%.0f s de cuenta'%(time.time()-t),'pico %.2f'%np.abs(y).max(),flush=True)
