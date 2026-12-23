import sys; sys.path.insert(0,sys.argv[1]+'/py')
import cv2,numpy as np,json
c=cv2.VideoCapture(sys.argv[2]); F=[]
while 1:
    ok,f=c.read()
    if not ok: break
    F.append(f)
G=[cv2.cvtColor(f,cv2.COLOR_BGR2GRAY) for f in F]; n=len(F); ref=int(7.12*24)   # sin mano derecha a la vista
# fusil: rasgos de la parte delantera (caja, alza, puente), que no se mueve respecto del arma
m=np.zeros(G[0].shape,np.uint8); cv2.fillPoly(m,[np.array([[440,150],[500,150],[775,430],[700,480],[560,330]])],255)
s=cv2.SIFT_create(4000,contrastThreshold=.02); bf=cv2.BFMatcher(); A={ref:(np.float32([[1,0,0],[0,1,0]]),999)}
def par(i,j,M):   # paso de un cuadro al siguiente, mirando solo la zona del fusil
    mi=cv2.dilate(cv2.warpAffine(m,M,(1280,720)),np.ones((9,9))); k1,d1=s.detectAndCompute(G[i],mi); k2,d2=s.detectAndCompute(G[j],cv2.dilate(mi,np.ones((61,61)))); q=[]
    for z in bf.knnMatch(d1,d2,k=2):
        if len(z)==2 and z[0].distance<.8*z[1].distance: q.append(z[0])
    if len(q)<6: return None
    N,inl=cv2.estimateAffinePartial2D(np.float32([k1[a.queryIdx].pt for a in q]),np.float32([k2[a.trainIdx].pt for a in q]),ransacReprojThreshold=2.5)
    if N is None or inl.sum()<6: return None
    return (np.vstack([N,[0,0,1]])@np.vstack([M,[0,0,1]]))[:2].astype(np.float32),int(inl.sum())
for r in (range(ref,107,-1),range(ref,n-1)):
    d=-1 if r.step<0 else 1; i=ref
    for j in [x+d for x in r]:
        z=par(i,j,A[i][0])
        if z: A[j]=z; i=j
print('fusil seguido',len(A),'de',n,'desde 4.6s:',sum(i>=110 for i in A)); 
eje=np.array([455-790,175-560],float); L=np.linalg.norm(eje); eje/=L; per=np.array([-eje[1],eje[0]]); per*=np.sign(-per[1]) # hacia arriba-derecha
O=np.array([700.,470.]) ; R=[]
vis=[]
for i in range(n):
    if i not in A: continue
    M,q=A[i]; W=cv2.warpAffine(F[i],cv2.invertAffineTransform(M),(1280,720),borderValue=(130,130,120))   # el fusil queda quieto
    h=cv2.cvtColor(W,cv2.COLOR_BGR2HSV); ver=cv2.inRange(h,(18,45,40),(40,190,190)); piel=cv2.inRange(h,(0,45,95),(14,170,235)); mk=ver.copy(); mk[:,:640]=0; piel[:,:660]=0
    mk=cv2.morphologyEx(mk,cv2.MORPH_OPEN,np.ones((5,5))); N,lab,st,ce=cv2.connectedComponentsWithStats(mk); e={'t':i/24,'esc':float(np.hypot(M[0,0],M[1,0])),'ang':float(np.degrees(np.arctan2(M[1,0],M[0,0]))),'dx':float(M[0,2]),'dy':float(M[1,2]),'g':None}
    if N>1:
        b=1+st[1:,4].argmax()
        if st[b,4]>2500:
            y,x=np.where(lab==b); P=np.stack([x,y],1).astype(float); C=P.mean(0); d=(P-O); al=d@eje; pe=d@per
            # punta de la mano: percentil más adelantado del guante; eje principal de la mano
            u=np.linalg.svd(P[::7]-C,full_matrices=False)[2][0]; e['g']=[float((C-O)@eje/L),float((C-O)@per/L),float(np.percentile(al,97)/L),float(np.percentile(pe,97)/L),float(np.degrees(np.arctan2(u@per,u@eje))),int(st[b,4])]
            cv2.circle(W,tuple(int(v) for v in C),9,(0,0,255),-1)
    R.append(e)
    if i>=110 and i%3==0: k=cv2.resize(W,(256,144)); cv2.putText(k,'%.2f'%(i/24),(4,16),0,.55,(0,255,255),2); vis.append(k)
json.dump(R,open('sigue.json','w'))
while len(vis)%10: vis.append(np.zeros((144,256,3),np.uint8))
cv2.imwrite('sig.jpg',np.vstack([np.hstack(vis[k:k+10]) for k in range(0,len(vis),10)]))
for e in R:
    if e['t']>4.4 and round(e['t']*24)%2==0: print('%.2f esc %.2f ang %5.1f d %4.0f %4.0f'%(e['t'],e['esc'],e['ang'],e['dx'],e['dy']),[round(v,2) for v in e['g']] if e['g'] else '-')
