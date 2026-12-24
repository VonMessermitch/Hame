# termina.py [--ya] : de las tomas elegidas (tomas.json, cor/) a voz/*.mp3 ; las de Fish quedan en voz/fish/
import json,os,re,subprocess,sys,shutil
import lineas as Ln
A=Ln.A; L=json.load(open('tomas.json')); GR=(Ln.U,Ln.D); os.makedirs(A+'/voz/fish',exist_ok=True); mal=[]
for i,(q,t,*_) in Ln.V.items():
    if i not in Ln.I: continue
    C=[(k,v) for k,v in L.items() if v['i']==i and v['e']>0]; g=Ln.I[i] in GR
    # primero que se entienda; después, en los gritos, la más aguda; en lo demás, un ritmo de habla normal (15 a 18 letras por segundo)
    p=lambda v:  min(v['e'],.99)*25+(min(v['f0'],230)/60 if g else 0)-abs(v['cps']-(17 if not g else 16))*.12
    if not C: mal.append(i); continue
    k,v=max(C,key=lambda c:p(c[1])); print(i,q,k,v['e'],v['f0'],v['d'],v['cps'],v['t'])
    if v['e']<.86: mal.append(i)
    if '--ya' not in sys.argv: continue
    o='%s/voz/%s.mp3'%(A,i); f=A+'/voz/fish/%s.mp3'%i
    if not os.path.exists(f): shutil.copy(o,f)
    z='highpass=f=%d'%(110 if g else 70)
    if g: z+=',equalizer=f=2800:t=q:w=0.9:g=4,equalizer=f=280:t=q:w=1:g=-2.5,acompressor=threshold=-24dB:ratio=5:attack=4:release=80:makeup=5,asoftclip=type=tanh:threshold=0.9'
    if len(q) and q in ('radio','mando'): z+=',highpass=f=420,lowpass=f=2700,volume=1.5,acrusher=bits=9:mix=0.25'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i','cor/%s.wav'%k,'-af',z+',loudnorm=I=-17:TP=-1.5:LRA=9','-ac','1','-ar','24000','-b:a','40k','-map_metadata','-1',o],check=True)
print('flojas:',mal)
