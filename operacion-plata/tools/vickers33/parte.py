import json,numpy as np,sys
D='/tmp/claude-0/s/849701776613/scratchpad/op/lit/vz/'
g=json.load(open(D+'scene.gltf')); B=open(D+'scene.bin','rb').read()
def acc(i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; t={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']]; n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride',0); z=np.dtype(t).itemsize*n
    if s and s!=z: r=np.frombuffer(B,'u1',count=s*(a['count']-1)+z,offset=o); r=np.lib.stride_tricks.as_strided(r,(a['count'],z),(s,1)).copy().view(t)
    else: r=np.frombuffer(B,t,a['count']*n,o)
    return r.reshape(-1,n) if n>1 else r
def mat(i):
    n=g['nodes'][i]
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    M=np.eye(4); return M
par={c:i for i,n in enumerate(g['nodes']) for c in n.get('children',[])}
def W(i):
    M=mat(i)
    while i in par: i=par[i]; M=mat(i)@M
    return M
P=[];N=[];U=[];F=[];b=0
for nd in (25,26):
    m=g['meshes'][g['nodes'][nd]['mesh']]['primitives'][0]; M=W(nd); p=acc(m['attributes']['POSITION']); n=acc(m['attributes']['NORMAL']); u=acc(m['attributes']['TEXCOORD_0']); f=acc(m['indices']).reshape(-1,3).astype(int)
    P.append(p@M[:3,:3].T+M[:3,3]); q=n@np.linalg.inv(M[:3,:3]); N.append(q/np.linalg.norm(q,axis=1)[:,None]); U.append(u); F.append(f+b); b+=len(p); print(np.linalg.det(M[:3,:3]), list(m['attributes']))
P=np.vstack(P);N=np.vstack(N);U=np.vstack(U);F=np.vstack(F)
print('bbox',P.min(0),P.max(0))
_,id=np.unique(np.round(P,4),axis=0,return_inverse=True); id=id.ravel()
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
G=id[F]; k=id.max()+1; e=np.vstack([G[:,:2],G[:,1:]]); nc,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(k,k)),directed=False); fc=l[G[:,0]]
np.savez('/tmp/claude-0/s/849701776613/scratchpad/op/lit/m.npz',P=P,N=N,U=U,F=F,fc=fc); print('comp',nc)
import collections
o=np.argsort(-np.bincount(fc))
for c in o[:400:1]:
    f=F[fc==c]; p=P[f.ravel()]; a,b_=p.min(0),p.max(0)
    if len(f)>=150 : print(c,len(f),np.round(a,2),np.round(b_,2))
