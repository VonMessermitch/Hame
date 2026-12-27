"""RUEDA · filma y pinta tomas: python3 rueda.py t06,t10 [procesos=2]   (cuadros en cuadros/crudo/tNN y cuadros/pintado/tNN, 810×1440, 8 cuadros de sobra para fundidos)
Hace falta PINCEL=ruta del filtro compilado (gcc -O3 -march=native -fopenmp pincel.c -o pincel -lm)."""
import sys,os,json,subprocess,glob,concurrent.futures as F
A=os.path.dirname(os.path.abspath(__file__));L=json.load(open(A+'/linea.json'));T=L['tomas']+[['fin',L['total']]];D={a[0]:round((b[1]-a[1])*24)+8 for a,b in zip(T,T[1:])}|{'t00':12};C=A+'/cuadros';P=os.environ.get('PINCEL',A+'/pincel')
def toma(k):
    c,p=C+'/crudo/'+k,C+'/pintado/'+k;os.makedirs(p,exist_ok=True);n=D[k]
    r=subprocess.run(['node',A+'/filma.cjs',k,c,'--ancho','810','--alto','1440','--hasta',str(n/24)],capture_output=True,text=True);print(k,n,r.stdout.strip()[-200:],r.stderr.strip()[-300:],flush=True)
    if len(glob.glob(c+'/c*.jpg'))<n:return print('!! faltan',k)
    e=dict(os.environ,OMP_NUM_THREADS='2');a=subprocess.Popen(['ffmpeg','-v','error','-i',c+'/c%04d.jpg','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE);b=subprocess.Popen([P,'810','1440','4.6'],stdin=a.stdout,stdout=subprocess.PIPE,env=e);subprocess.run(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','810x1440','-i','-','-vf','scale=1080:1920:flags=lanczos,unsharp=5:5:.35','-q:v','2','-start_number','0',p+'/c%04d.jpg'],stdin=b.stdout);print(k,'pintada',len(glob.glob(p+'/c*.jpg')),flush=True)
with F.ThreadPoolExecutor(int(sys.argv[2]) if len(sys.argv)>2 else 2) as x:list(x.map(toma,sys.argv[1].split(',')))
