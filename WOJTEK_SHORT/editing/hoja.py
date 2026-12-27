# hoja de contactos: python3 hoja.py salida.jpg columnas ancho archivos...
import sys;from PIL import Image,ImageDraw
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);I=[Image.open(f).convert('RGB') for f in sys.argv[4:]];I=[i.resize((w,i.height*w//i.width)) for i in I];h=I[0].height
W=Image.new('RGB',(c*w,-(-len(I)//c)*h))
for k,i in enumerate(I):W.paste(i,(k%c*w,k//c*h));ImageDraw.Draw(W).text((k%c*w+5,k//c*h+5),sys.argv[4+k].split('/')[-1][:-4],fill=(255,60,60))
W.save(o,quality=88)
