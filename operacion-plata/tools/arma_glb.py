# .zip gltf de Sketchfab -> un .glb: mallas elegidas, texturas jpeg q92 (2048 como mucho), sin animación
import json,sys,struct,io,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
D,sal,tope=sys.argv[1],sys.argv[2],int(sys.argv[3]); que=set(map(int,sys.argv[4].split(','))) if len(sys.argv)>4 and sys.argv[4] else None
g=json.load(open(D+'/scene.gltf')); B=open(D+'/scene.bin','rb').read(); out=bytearray(); V=[]
def v(b,t=None):
    while len(out)%4: out.append(0)
    q=dict(buffer=0,byteOffset=len(out),byteLength=len(b)); out.extend(b)
    if t: q['target']=t
    V.append(q); return len(V)-1
C={5121:('u1',1),5123:('<u2',2),5125:('<u4',4),5126:('<f4',4),5122:('<i2',2),5120:('i1',1)}; N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
AC=[]; am={}
def acc(i,t):
    if i in am: return am[i]
    a=g['accessors'][i]; b=g['bufferViews'][a['bufferView']]; ty,sz=C[a['componentType']]; n=N[a['type']]; o=b.get('byteOffset',0)+a.get('byteOffset',0); st=b.get('byteStride',n*sz)
    x=np.lib.stride_tricks.as_strided(np.frombuffer(B,'u1',(a['count']-1)*st+n*sz,o),(a['count'],n*sz),(st,1)).tobytes()
    q={k:a[k] for k in ('componentType','count','type','min','max','normalized') if k in a}; q['bufferView']=v(x,t); AC.append(q); am[i]=len(AC)-1; return am[i]
im={}
def img(ti,png=False):
    s=g['textures'][ti]['source']
    if s in im: return im[s]
    I=Image.open(D+'/'+g['images'][s]['uri']).convert('RGB')
    if max(I.size)>tope: I=I.resize([max(1,int(w*tope/max(I.size))) for w in I.size],Image.LANCZOS)
    f=io.BytesIO(); I.save(f,'JPEG',quality=92,subsampling=0); IM.append(dict(bufferView=v(f.getvalue()),mimeType='image/jpeg')); TX.append(dict(source=len(IM)-1,sampler=0)); im[s]=len(TX)-1; return im[s]
IM,TX,MA,mm=[],[],[],{}
def mat(i):
    if i in mm: return mm[i]
    m=g['materials'][i]; p=dict(m.get('pbrMetallicRoughness',{})); sg=m.get('extensions',{}).get('KHR_materials_pbrSpecularGlossiness')
    if sg: p=dict(metallicFactor=0,roughnessFactor=.85); 
    if sg and 'diffuseTexture' in sg: p['baseColorTexture']=sg['diffuseTexture']
    q=dict(name=m.get('name'),doubleSided=m.get('doubleSided',False))
    for k in ('baseColorTexture','metallicRoughnessTexture'):
        if k in p: p[k]=dict(index=img(p[k]['index']))
    q['pbrMetallicRoughness']=p
    if 'normalTexture' in m: q['normalTexture']=dict(index=img(m['normalTexture']['index']))
    MA.append(q); mm[i]=len(MA)-1; return mm[i]
cnt=[0]; NO=[]; ME=[]
def rec(i):
    n=g['nodes'][i]; q={k:n[k] for k in ('name','matrix','translation','rotation','scale') if k in n}; ME_=None
    if 'mesh' in n:
        P=[]
        for p in g['meshes'][n['mesh']]['primitives']:
            k=cnt[0]; cnt[0]+=1
            if que is not None and k not in que: continue
            P.append(dict(attributes={a:acc(p['attributes'][a],34962) for a in ('POSITION','NORMAL','TEXCOORD_0') if a in p['attributes']},indices=acc(p['indices'],34963),material=mat(p['material'])))
        if P: ME.append(dict(primitives=P,name=n.get('name'))); q['mesh']=len(ME)-1
    h=[rec(c) for c in n.get('children',[])]; h=[c for c in h if c is not None]
    if h: q['children']=h
    if 'mesh' not in q and not h: return None
    NO.append(q); return len(NO)-1
R=[rec(r) for r in g['scenes'][g.get('scene',0)]['nodes']]; R=[r for r in R if r is not None]
J=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=R)],nodes=NO,meshes=ME,accessors=AC,bufferViews=V,materials=MA)
if IM: J.update(images=IM,textures=TX,samplers=[dict(magFilter=9729,minFilter=9987)])
while len(out)%4: out.append(0)
J['buffers']=[dict(byteLength=len(out))]; j=json.dumps(J,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
open(sal,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(out))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(out),0x004E4942)+bytes(out)); print(sal,len(out)//1000,'KB')
