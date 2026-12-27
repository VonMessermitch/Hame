"""REVISA EL ARCHIVO EXPORTADO · python3 revisa.py video.mp4 carpeta_informe [corto.json]
Mide lo que de verdad quedó en el video: formato, volumen, cuadros negros o congelados, ritmo de cortes, cierre del bucle. Deja informe.md y hojas de contacto para MIRAR (medir no reemplaza mirar)."""
import sys,os,json,re,subprocess,numpy as np
from PIL import Image,ImageDraw
v,o=sys.argv[1:3];os.makedirs(o,exist_ok=True);C=json.load(open(sys.argv[3])) if len(sys.argv)>3 else None;L=[];mal=0
def di(ok,t):
    global mal;mal+=not ok;L.append(('- ✔ ' if ok else '- ✖ ')+t);print(L[-1])
j=json.loads(subprocess.run(['ffprobe','-v','error','-show_format','-show_streams','-of','json',v],capture_output=True,text=True).stdout);V=[s for s in j['streams'] if s['codec_type']=='video'][0];AU=[s for s in j['streams'] if s['codec_type']=='audio'];a,b=map(int,V['r_frame_rate'].split('/'));fps=a/b;W,H=V['width'],V['height'];D=float(j['format']['duration'])
di(W*16==H*9 and W>=1080,'imagen %d×%d (9:16)'%(W,H));di(D<=180,'dura %.2f s, a %.3g cuadros por segundo'%(D,fps));di(V['pix_fmt']=='yuv420p','color %s, códec %s'%(V['pix_fmt'],V['codec_name']));L.append('- peso %.1f MB'%(int(j['format']['size'])/1e6))
if C:di(abs(D-C['total'])<.1,'duración prevista: %.2f s'%C['total'])
if AU:
    r=subprocess.run(['ffmpeg','-hide_banner','-i',v,'-map','0:a','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr;I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1]);P=float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS',r)[-1]);di(-15<=I<=-13,'volumen %.1f LUFS'%I);di(P<=-.8,'pico real %.1f dB'%P)
else:di(False,'no tiene audio')
w,h=108,192;x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',v,'-vf','scale=%d:%d'%(w,h),'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout,np.uint8).reshape(-1,h,w,3).astype(np.int16);n=len(x);d=np.abs(np.diff(x,axis=0)).mean((1,2,3));br=x.mean((1,2,3))
di(abs(n/fps-D)<.15,'%d cuadros decodificados'%n);ne=np.where(br<6)[0];di(len(ne)==0,'cuadros negros: %d%s'%(len(ne),' (desde %.2f s)'%(ne[0]/fps) if len(ne) else ''))
q=0;con=[]
for i,k in enumerate(d):
    q=q+1 if k<.12 else 0
    if q==int(fps*.75):con.append(round((i-q+1)/fps,2))
di(not con,'tramos congelados de 0,75 s o más: %s'%(con or 'ninguno'))
m=np.array([np.median(d[max(0,i-12):i+13]) for i in range(len(d))]);cu=[i+1 for i in range(len(d)) if d[i]>14 and d[i]>m[i]*4 and d[i]==d[max(0,i-5):i+6].max()];co=[t['en'] for t in C['tomas']] if C else [0]+[c/fps for c in cu];du=np.diff(co+[D])
L.append('- cortes: %d tomas; media %.2f s, mediana %.2f s, de %.2f a %.2f s'%(len(co),du.mean(),np.median(du),du.min(),du.max()));L.append('- cambios visuales en los primeros 3 s: %d'%sum(0<c<3 for c in co))
L.append('- parecido entre el último cuadro y el primero (0 = idénticos): %.1f; corte medio del video: %.1f'%(np.abs(x[-1]-x[0]).mean(),d[[c-1 for c in cu]].mean() if cu else 0))
T=list(np.arange(.5,D,D/36));HO={'gancho.jpg':[0,.25,.5,.75,1,1.5,2,2.5,3,3.5,4,5],'bucle.jpg':[D-1.2,D-.6,D-1/fps,0,.3,.6]};HO.update({'hoja_%d.jpg'%(k//18+1):T[k:k+18] for k in range(0,len(T),18)})
num=lambda t:int(max(0,min(round(t*fps),n-1)));qu=sorted({num(t) for ts in HO.values() for t in ts});z,y=270,480   # una sola lectura del video para todas las láminas
cr=subprocess.run(['ffmpeg','-v','error','-i',v,'-vf',"select='%s',scale=%d:%d"%('+'.join('eq(n\\,%d)'%k for k in qu),z,y),'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout;CU={k:cr[i*z*y*3:(i+1)*z*y*3] for i,k in enumerate(qu)}
for f,ts in HO.items():
    I=Image.new('RGB',(6*z,-(-len(ts)//6)*y));dr=ImageDraw.Draw(I)
    for k,t in enumerate(ts):p=(k%6*z,k//6*y);I.paste(Image.frombytes('RGB',(z,y),CU[num(t)]),p);dr.text((p[0]+6,p[1]+4),'%.2f'%t,fill=(255,70,70))
    I.save(o+'/'+f,quality=88)
open(o+'/informe.md','w').write('# Revisión de %s\n\n'%os.path.basename(v)+'\n'.join(L)+'\n\n**%s**\n\nFalta mirar: `gancho.jpg`, `hoja_1.jpg`, `hoja_2.jpg`, `bucle.jpg`.\n'%('Sin fallas medibles' if not mal else '%d fallas'%mal));print('fallas:',mal);sys.exit(mal>0)
