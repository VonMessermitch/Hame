"""Lector mínimo de GLB sin compresión: devuelve [(nombre, posiciones, uv, triángulos, (material, color, imagen, metal))] ya en el espacio de la escena."""
import json,struct,io,numpy as np
from PIL import Image
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def glb(p,piel=False):   # piel: con los huesos en la pose en que viene el archivo
    WN={}
    b=open(p,'rb').read();n,=struct.unpack('<I',b[12:16]);j=json.loads(b[20:20+n]);B=b[28+n:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d=np.dtype(CT[a['componentType']]);c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride') or d.itemsize*c
        r=np.lib.stride_tricks.as_strided(np.frombuffer(B,'u1',(a['count']-1)*s+d.itemsize*c,o),(a['count'],d.itemsize*c),(s,1)).copy().view(d).reshape(-1,c).astype(float)
        return r/np.iinfo(d).max if a.get('normalized') else r
    def img(t):
        t=j['textures'][t];s=t['source'] if 'source' in t else t['extensions']['EXT_texture_webp']['source'];v=j['bufferViews'][j['images'][s]['bufferView']];o=v.get('byteOffset',0);return np.asarray(Image.open(io.BytesIO(B[o:o+v['byteLength']])).convert('RGBA')).astype(np.float32)
    IM={};O=[];SK=[]
    def mat(m):
        if m in IM:return IM[m]
        q=j['materials'][m] if m is not None else {};pb=q.get('pbrMetallicRoughness',{});g=q.get('extensions',{}).get('KHR_materials_pbrSpecularGlossiness',{});f=np.array(pb.get('baseColorFactor',g.get('diffuseFactor',[1,1,1,1])));t=pb.get('baseColorTexture') or g.get('diffuseTexture')
        IM[m]=(q.get('name'),np.clip(f[:3],0,1)**(1/2.2)*255,img(t['index']) if t else None,pb.get('metallicFactor',1));return IM[m]
    def T(n):
        if 'matrix' in n:return np.array(n['matrix']).reshape(4,4).T
        M=np.eye(4);x,y,z,w=n.get('rotation',[0,0,0,1]);R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]);M[:3,:3]=R*np.array(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);return M
    def baja(i,M,rn):
        n=j['nodes'][i];W=M@T(n);nm=rn+'/'+n.get('name','');WN[i]=W
        if 'mesh' in n:
            for p in j['meshes'][n['mesh']]['primitives']:
                if p.get('mode',4)!=4: continue   # líneas sueltas: el motor tampoco las toma como malla
                a=p['attributes'];P=acc(a['POSITION'])@W[:3,:3].T+W[:3,3];I=(acc(p['indices']) if 'indices' in p else np.arange(len(P))).astype(int).reshape(-1,3);u=acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else np.zeros((len(P),2))
                if np.linalg.det(W[:3,:3])<0:I=I[:,::-1]
                O.append((nm,P,u,I,mat(p.get('material'))));SK.append((n.get('skin'),a) if piel and 'skin' in n else None)
        for c in n.get('children',[]):baja(c,W,nm)
    for r in j['scenes'][j.get('scene',0)]['nodes']:baja(r,np.eye(4),'')
    for k,q in enumerate(SK):
        if not q:continue
        s=j['skins'][q[0]];IB=acc(s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);J=np.stack([WN[n]@IB[i] for i,n in enumerate(s['joints'])]);w=acc(q[1]['WEIGHTS_0']);h=acc(q[1]['JOINTS_0']).astype(int);w=w/np.maximum(w.sum(1,keepdims=True),1e-9);P=acc(q[1]['POSITION']);P=np.c_[P,np.ones(len(P))]
        O[k]=(O[k][0],np.einsum('ij,ijkl,il->ik',w,J[h],P)[:,:3])+O[k][2:]
    return O,j
if __name__=='__main__':
    import sys,glob
    for f in sorted(glob.glob('d/*/*.glb')):
        O,j=glb(f);A=np.concatenate([o[1] for o in O]);print('##',f,'caja',A.min(0).round(2),A.max(0).round(2),'ext',j.get('extensionsUsed'),len(O))
        for o in O[:14]:print('   ',o[0][-46:],len(o[3]),o[1].min(0).round(2),o[1].max(0).round(2),o[4][0],o[4][1].astype(int),None if o[4][2] is None else o[4][2].shape[:2])
