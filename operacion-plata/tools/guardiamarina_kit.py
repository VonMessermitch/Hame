# Kit para editar la skin del guardiamarina: skins en PNG, caras al derecho y guía de partes. Desde modelos/: python3 ../tools/guardiamarina_kit.py CARPETA (la crea vacía antes, con p/ adentro)
import sys
from PIL import Image,ImageDraw,ImageFont
S=sys.argv[1]; B=(1130,0,2048,566)
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',30)
for i in (1,2,3):
    a=Image.open(f'skin_gmar_{i}.jpg').convert('RGB'); a.save(f'{S}/p/guardiamarina_{i}.png')
    a.crop(B).rotate(180).save(f'{S}/p/cara_{i}.png')
g=Image.open('skin_gmar_1.jpg').convert('RGB'); g=Image.blend(g,Image.new('RGB',g.size,(120,130,150)),.25); d=ImageDraw.Draw(g)
for t,b in {'GORRA: PLATO':(4,4,304,304),'PAÑUELO':(312,4,462,304),'NUDO':(470,4,550,84),'BOTINES':(635,4,1125,435),'CARA (cabeza abajo)':B,'GORRA: COSTADO':(4,312,640,415),'CINTA CON LEYENDA':(4,425,640,500),'CUELLO: 3 VIVOS':(4,605,640,705),'CINTURÓN':(4,714,640,815),'FALDÓN DE LA BLUSA':(4,825,640,970),'POLAINA':(1084,565,1440,892),'CAMISETA':(1084,900,1284,1010),'PUÑO':(1296,900,1440,980),'MANGA':(4,1000,430,1780),'BLUSA: CUERPO':(440,975,1050,2044),'MANGA ':(1060,1020,1440,1850),'PANTALÓN':(1450,570,2044,1295),'PANTALÓN ':(1450,1305,2044,2044),'MANOS':(0,1790,436,2047),'ANCLAS GORRA':(1080,1890,1232,2044),'PARCHE':(1250,1890,1400,2044)}.items():
    d.rectangle(b,outline=(255,210,40),width=5); t=t.strip(); f=F
    while d.textlength(t,font=f)>max(70,b[2]-b[0]-12) and f.size>15: f=F.font_variant(size=f.size-1)
    q=d.textbbox((b[0]+8,b[1]+8),t,font=f); d.rectangle((q[0]-4,q[1]-3,q[2]+4,q[3]+3),fill=(0,0,0)); d.text((b[0]+8,b[1]+8),t,font=f,fill=(255,225,90))
g.save(S+'/p/guia_partes.jpg',quality=90)
c=Image.new('RGB',(918*3,566))
for i in (1,2,3): c.paste(Image.open(f'{S}/p/cara_{i}.png'),(918*(i-1),0))
c.save(S+'/caras.jpg')
# comprobación: la cara girada vuelve exacta a su lugar
a=Image.open(S+'/p/guardiamarina_1.png'); b=a.copy(); b.paste(Image.open(S+'/p/cara_1.png').rotate(180),(1130,0)); print('vuelve igual',a.tobytes()==b.tobytes())
