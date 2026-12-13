import os,sys,json,numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));os.chdir(os.path.dirname(os.path.abspath(__file__)))
from edl import EDL,WHIP
FPS=24;SEQ='work/seq';os.makedirs(SEQ,exist_ok=True)
for f in os.listdir(SEQ):os.remove(os.path.join(SEQ,f))
HEAD=int(1.0*FPS);TAIL=int(4.0*FPS)   # negro inicial / final
def frames(id):
    d='frames/'+id;return sorted(x for x in os.listdir(d) if x.endswith('.jpg')) if os.path.isdir(d) else []
def whip(im,k,d):
    a=np.asarray(im).astype(np.float32);n=int(6+k*40);out=np.zeros_like(a)
    for i in range(n):out+=np.roll(a,int(d*i*k*2.2),axis=1)
    out/=n;return Image.fromarray(out.clip(0,255).astype(np.uint8))
tl=[];meta=[];t=HEAD
for id,a,b,tag in EDL:
    fs=frames(id)
    if not fs:print('FALTA',id);continue
    fs=fs[a:len(fs)-b] if b else fs[a:]
    meta.append(dict(id=id,tag=tag,start=t/FPS,n=len(fs),f0=a));tl.append((id,fs));t+=len(fs)
total=t+TAIL
# negro
blk=Image.new('RGB',Image.open('frames/%s/%s'%(tl[0][0],tl[0][1][0])).size,(0,0,0));blk.save('work/black.jpg',quality=95)
k=0
def put(src,img=None):
    global k
    dst='%s/%05d.jpg'%(SEQ,k);k+=1
    if img is not None:img.save(dst,quality=93)
    else:os.symlink(os.path.abspath(src),dst)
for _ in range(HEAD):put('work/black.jpg')
for i,(id,fs) in enumerate(tl):
    prev=tl[i-1][0] if i else None;nxt=tl[i+1][0] if i+1<len(tl) else None
    for j,f in enumerate(fs):
        p='frames/%s/%s'%(id,f);img=None
        if (id,nxt) in WHIP and j>=len(fs)-6:
            img=whip(Image.open(p),(j-(len(fs)-6)+1)/6,1)
        elif (prev,id) in WHIP and j<6:
            img=whip(Image.open(p),(6-j)/6,-1)
        put(p,img)
for _ in range(TAIL):put('work/black.jpg')
json.dump(dict(meta=meta,total=k,fps=FPS),open('work/edit.json','w'),indent=1)
print('frames',k,'dur',k/FPS)
