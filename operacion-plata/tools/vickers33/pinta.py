W=np.asarray(im).copy()
def tapa(x0,y0,x1,y1,dx,dy):   # clona chapa vecina con borde suave
    h,w=y1-y0,x1-x0; m=Image.new('L',(w+24,h+24),0); ImageDraw.Draw(m).rectangle((10,10,w+13,h+13),fill=255); m=np.asarray(m.filter(ImageFilter.GaussianBlur(4)))[...,None]/255.
    a=slice(y0-12,y1+12),slice(x0-12,x1+12); b=slice(y0-12+dy,y1+12+dy),slice(x0-12+dx,x1+12+dx); W[a]=(W[a]*(1-m)+W[b]*m).astype('u1')
tapa(400,2905,495,2985,0,330); tapa(1250,3088,1352,3180,0,120); tapa(1000,3582,1092,3664,-20,-88)
# escarapela argentina: celeste, blanco y celeste, gastada con la misma suciedad de la chapa
def esca(cx,cy,r):
    n=r*8; q=Image.new('RGBA',(n*2,n*2),(0,0,0,0)); D=ImageDraw.Draw(q)
    for k,col in ((1,(104,142,164)),(.68,(196,194,182)),(.34,(104,142,164))): D.ellipse((n-n*k,n-n*k,n+n*k-1,n+n*k-1),fill=col+(255,))
    q=np.asarray(q.resize((r*2,r*2),Image.LANCZOS)).astype(float); a=slice(cy-r,cy+r),slice(cx-r,cx+r); f=W[a].astype(float); l=f.mean(2,keepdims=True)/f.mean(); g_=np.random.default_rng(3).random((r//3+1,r//3+1)); g_=np.asarray(Image.fromarray((g_*255).astype('u1')).resize((r*2,r*2),Image.BICUBIC))/255.; al=q[...,3:]/255*np.where(g_[...,None]>.8,.45,.9); W[a]=np.clip(f*(1-al)+q[...,:3]*l*.82*al,0,255).astype('u1')
esca(447,2945,40); esca(1301,3134,40); esca(1046,3622,40)
# chapa: E.A. 7
def texto(t,x0,y0,x1,y1,col,al,giro):
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',150); b=f.getbbox(t); q=Image.new('L',(b[2]-b[0]+8,b[3]-b[1]+8),0); ImageDraw.Draw(q).text((4-b[0],4-b[1]),t,fill=255,font=f); q=q.transpose(Image.FLIP_TOP_BOTTOM).rotate(giro,expand=True).resize((x1-x0,y1-y0),Image.LANCZOS); m=np.asarray(q)[...,None]/255.*al; a=slice(y0,y1),slice(x0,x1); W[a]=(W[a]*(1-m)+np.array(col)*m).astype('u1')
W[3560:3795,36:120]=np.asarray(Image.fromarray(W[3500:3560,36:120]).resize((84,235)))*0+np.array([22,24,34],'u1'); texto('E.A. 7',44,3575,112,3780,(188,190,186),.85,-90)
im=Image.fromarray(W)
