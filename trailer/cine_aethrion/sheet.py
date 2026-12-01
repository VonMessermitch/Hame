import sys,os
from PIL import Image,ImageDraw
# sheet.py out.jpg cols tw id:idx id:idx ...
out,cols,tw=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);items=sys.argv[4:]
ims=[]
for it in items:
    d,i=it.split(':');p='frames/%s/%04d.jpg'%(d,int(i))
    if not os.path.exists(p):continue
    a=Image.open(p);th=int(tw*a.height/a.width);a=a.resize((tw,th));ImageDraw.Draw(a).text((4,4),it,fill=(255,255,0));ims.append(a)
th=ims[0].height;rows=(len(ims)+cols-1)//cols
S=Image.new('RGB',(tw*cols,th*rows))
for k,a in enumerate(ims):S.paste(a,((k%cols)*tw,(k//cols)*th))
S.save(out,quality=85)
