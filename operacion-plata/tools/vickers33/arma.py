"""Vickers M1933 de Jonas Prunskus (CC-BY 4.0) -> modelos/vickers33.glb: la malla entera, separada en casco, torreta, arma, ruedas y un eslabón de oruga para poder animarla; texturas de 4096 del autor en JPG. El escudo lituano y la matrícula se cambian por los argentinos."""
import os,json,struct,io,sys,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
L=os.environ.get('VK_FUENTE','fuente/')  # carpeta con el original descomprimido
L=L.rstrip('/')+'/'; OUT=sys.argv[1]
d=np.load(L+'m.npz'); P,N,U,F,fc=d['P'].astype(float),d['N'].astype(float),d['U'].astype('<f4'),d['F'],d['fc']; P[:,0]-=(-.97340916+.92854572)/2; K=3.62/(P[:,2].max()-P[:,2].min())
nc=fc.max()+1; T=np.bincount(fc,minlength=nc); lo=np.full((nc,3),9.);hi=-lo; np.minimum.at(lo,fc,P[F].min(1)); np.maximum.at(hi,fc,P[F].max(1)); c=(lo+hi)/2; s=hi-lo; ax=np.abs(c[:,0])
lk=(T==220)&(s[:,0]>.25)&(s[:,0]<.28)&(ax>.75); g=np.full(nc,'casco',object); rest=~lk
R={'rueda':[(-.8265,.2485),(-.2735,.2485),(.2645,.2485),(.8185,.2485)],'motriz':[(1.3065,.4905)],'tensora':[(-1.291,.492)],'rodillo':[(-.559,.618),(.542,.618)]}; RR={'rueda':.2245,'motriz':.275,'tensora':.215,'rodillo':.126}
for n,Lz in R.items():
    for i,(z,y) in enumerate(Lz):
        q=rest&(ax>.55)&(np.hypot(c[:,2]-z,c[:,1]-y)+np.maximum(s[:,1],s[:,2])/2<RR[n]+.012); 
        for k in (0,1): g[q&((c[:,0]>0)==bool(k))]=n+'%d%d'%(i,k)
g[lk]='eslabon'
to=(lo[:,1]>1.05)&(g=='casco')&~((c[:,2]>.27)&(lo[:,1]<1.2)); g[to]='torre'
gu=to&(lo[:,2]>.285)&(hi[:,0]<.16)&(lo[:,0]>-.02)&(c[:,1]>1.25)&(c[:,1]<1.5); g[gu]='arma'
print({n:[int((g==n).sum()),int(T[g==n].sum())] for n in sorted(set(g))})
PIV={'casco':(0,0,0),'torre':(.235,1.09,-.18),'arma':(.065,1.37,.27)}
for n,Lz in R.items():
    for i,(z,y) in enumerate(Lz):
        for k in (0,1): PIV[n+'%d%d'%(i,k)]=(0,y,z)
# un eslabon solo: el mas bajo del medio, del lado izquierdo; el recorrido de la oruga se guarda en orden
E=[]
for k in (0,1):
    i=np.where(lk&((c[:,0]>0)==bool(k)))[0]; p=c[i][:,[1,2]]; ce=np.array([.36,0]); a=np.arctan2(p[:,0]-ce[0],(p[:,1]-ce[1])*.33); o=[int(np.argmin(np.abs(p[:,1])+p[:,0]*3))]; libre=set(range(len(i)))-set(o)
    while libre: q=min(libre,key=lambda j:np.hypot(*(p[j]-p[o[-1]]))); o.append(q); libre.discard(q)
    E.append((i[o],p[o]))
u=E[0][1]; di=np.hypot(*(u-np.roll(u,-1,0)).T); print('eslabones',len(u),'paso',np.median(di),di.max())
M=[]; 
def pieza(n,sel,piv,simple=0):
    f=F[sel[fc]] if sel.dtype==bool else F[np.isin(fc,sel)]
    v,i=np.unique(f,return_inverse=True); M.append((n,((P[v]-piv)*K).astype('<f4'),N[v].astype('<f4'),U[v],i.reshape(-1).astype('<u4')))
chica=np.linalg.norm(s,axis=1)<.06
for n in sorted(set(g)-{'eslabon'}): pieza(n,g==n,PIV[n])
# versión de lejos: la misma malla sin remaches ni tornillos
for n in ('casco','torre'): pieza(n+'_l',(g==n)&~(chica|(T<60)&(np.linalg.norm(s,axis=1)<.12)),PIV[n])
e0=E[0][0][0]; pieza('eslabon',np.array([e0]),(0,c[e0,1],c[e0,2]))
# ---- de lejos (más de 40 m): malla reducida; cada triángulo toma la textura de la cara original más cercana
import fast_simplification as fs
from scipy.spatial import cKDTree
def reduce(sel,n):
    f=F[sel]; v,i=np.unique(np.round(P[f.reshape(-1)],4),axis=0,return_inverse=True); i=i.reshape(-1,3); i=i[(i[:,0]!=i[:,1])&(i[:,1]!=i[:,2])&(i[:,0]!=i[:,2])]
    v2,f2=fs.simplify(v.astype('f4'),i.astype('i4'),target_count=n,agg=5); C=P[f].mean(1); No=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]); Ar=np.linalg.norm(No,axis=1); ok=Ar>1e-7; t=cKDTree(C[ok]); f=f[ok]; q=v2[f2].astype(float); n2_=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); n2_/=np.linalg.norm(n2_,axis=1,keepdims=True)+1e-9
    _,j=t.query(q.mean(1),k=12); nn=No[ok]/Ar[ok][:,None]; b_=np.argmax((nn[j]*n2_[:,None]).sum(2)-np.arange(12)*.03,axis=1); g_=f[j[np.arange(len(j)),b_]]; A0=P[g_[:,0]];e1=P[g_[:,1]]-A0;e2=P[g_[:,2]]-A0; d11=(e1*e1).sum(1);d12=(e1*e2).sum(1);d22=(e2*e2).sum(1);D_=d11*d22-d12*d12+1e-14; uv=[]
    for k in range(3):
        w=q[:,k]-A0; a1=(w*e1).sum(1);a2=(w*e2).sum(1); u_=np.clip((d22*a1-d12*a2)/D_,-3,4)[:,None];v_=np.clip((d11*a2-d12*a1)/D_,-3,4)[:,None]; uv.append(U[g_[:,0]]+(U[g_[:,1]]-U[g_[:,0]])*u_+(U[g_[:,2]]-U[g_[:,0]])*v_)
    print('reducida',int(sel.sum()),'->',len(f2)); return q.reshape(-1,3),np.repeat(n2_,3,0),np.stack(uv,1).reshape(-1,2)
W_=lambda *n: np.isin(g[fc].astype(str),n)
Q=[reduce(W_('casco')&~chica[fc],6500)]+[reduce(W_(n+'%d%d'%(i,k)),m) for n,m in (('rueda',150),('motriz',160),('tensora',140),('rodillo',60)) for i in range(len(R[n])) for k in (0,1)]
# banda de rodado: un tramo cada tres eslabones, con la chapa del eslabón
pu=np.array([[c[i,2],c[i,1]] for i in E[0][0]])[::3]; an=.135; gr=.018; uvE=U[F[fc==E[0][0][0]].reshape(-1)]; u0=np.median(uvE,0); ce=pu.mean(0); bp=[];bn=[]
for k in (-1,1):
    X=k*ax[lk].mean()
    for a_,b_ in zip(pu,np.roll(pu,-1,0)):
        t_=b_-a_; n_=np.array([t_[1],-t_[0]])/np.hypot(*t_); n_=n_ if n_@((a_+b_)/2-ce)>0 else -n_
        A_=[np.array([X+s_*an,q_[1]+n_[1]*h_,q_[0]+n_[0]*h_]) for h_ in (gr,-gr) for q_ in (a_,b_) for s_ in (-1,1)]; N3=np.array([0,n_[1],n_[0]])
        for c4,no in (((0,1,3,2),N3),((4,5,7,6),-N3),((0,2,6,4),np.array([-1.,0,0])),((1,3,7,5),np.array([1.,0,0]))):
            q4=[A_[j] for j in c4]; q4=q4 if np.cross(q4[1]-q4[0],q4[2]-q4[0])@no>0 else q4[::-1]; bp+=[q4[0],q4[1],q4[2],q4[0],q4[2],q4[3]]; bn+=[no]*6
Q.append((np.array(bp),np.array(bn),np.repeat(u0[None],len(bp),0)))
def junta(n,Q,piv): p=np.concatenate([q[0] for q in Q]); M.append((n,((p-piv)*K).astype('<f4'),np.concatenate([q[1] for q in Q]).astype('<f4'),np.concatenate([q[2] for q in Q]).astype('<f4'),np.arange(len(p)).astype('<u4')))
junta('lejos',Q,(0,0,0)); junta('lejos_t',[reduce(W_('torre')&~chica[fc],1300)],PIV['torre'])
b=c[e0]*K; ex=[[round(float((q[1])*K),4),round(float((q[0])*K),4)] for q in E[0][1]]
json.dump(dict(oruga=ex,x=round(float(ax[lk].mean()*K),4),piv={n:[round(float(x)*K,4) for x in v] for n,v in PIV.items()},alto=float(P[:,1].max()*K),ancho=float(np.ptp(P[:,0])*K)),open(L+'pie.json','w'),separators=(',',':'))
# ---- texturas
im=Image.open(L+'vz/textures/Tank_Texture_baseColor.png').convert('RGB'); 
if len(sys.argv)>2: exec(open(L+'pinta.py').read())
B=bytearray(); V=[];A=[];ME=[];ND=[]
def mete(a,t):
    B.extend(b'\0'*(-len(B)%4)); V.append(dict(buffer=0,byteOffset=len(B),byteLength=len(a),**({'target':t} if t else {}))); B.extend(a); return len(V)-1
def ac(a,ty,ct,t,mm=0):
    A.append(dict(bufferView=mete(a.tobytes(),t),componentType=ct,count=len(a),type=ty,**({'min':a.min(0).tolist(),'max':a.max(0).tolist()} if mm else {}))); return len(A)-1
for n,p,no,uv,i in M:
    if len(p)<65536: i=i.astype('<u2')
    ME.append(dict(name=n,primitives=[dict(attributes=dict(POSITION=ac(p,'VEC3',5126,34962,1),NORMAL=ac(no,'VEC3',5126,34962),TEXCOORD_0=ac(uv,'VEC2',5126,34962)),indices=ac(i,'SCALAR',5123 if i.dtype==np.dtype('<u2') else 5125,34963),material=0)])); ND.append(dict(name=n,mesh=len(ME)-1)); print(n,len(p),len(i)//3)
IM=[]
for nom,q in (('baseColor',92),('metallicRoughness',88),('normal',92)):
    o=io.BytesIO(); (im if nom=='baseColor' else Image.open(L+'vz/textures/Tank_Texture_%s.png'%nom).convert('RGB')).save(o,'JPEG',quality=q,subsampling=0 if nom!='metallicRoughness' else 2,optimize=True); IM.append(dict(bufferView=mete(o.getvalue(),0),mimeType='image/jpeg',name=nom)); print(nom,len(o.getvalue())/1e6)
B.extend(b'\0'*(-len(B)%4))
J=dict(asset=dict(version='2.0',generator='arma.py',extras=dict(author='Jonas Prunskus (https://sketchfab.com/JPrun)',license='CC-BY-4.0',source='https://sketchfab.com/3d-models/vickers-m1933-af01a2296b6b448aa3c83c5554b59c62',title='Vickers M1933')),scene=0,scenes=[dict(nodes=list(range(len(ND))))],nodes=ND,meshes=ME,materials=[dict(name='Tank_Texture',doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicRoughnessTexture=dict(index=1)),normalTexture=dict(index=2))],textures=[dict(source=i,sampler=0) for i in range(3)],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],images=IM,buffers=[dict(byteLength=len(B))],bufferViews=V,accessors=A)
h=json.dumps(J,separators=(',',':')).encode(); h+=b' '*(-len(h)%4); open(OUT,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(h)+len(B))+struct.pack('<I4s',len(h),b'JSON')+h+struct.pack('<I4s',len(B),b'BIN\0')+bytes(B)); print(OUT,(len(h)+len(B))/1e6)
