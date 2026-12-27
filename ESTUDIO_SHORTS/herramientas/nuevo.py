# python3 nuevo.py carpeta "Título"   → arma un proyecto de corto con sus plantillas (no pisa nada que ya exista)
import sys,os,shutil
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../plantillas');d,t=sys.argv[1],sys.argv[2]
if os.path.exists(d) and os.listdir(d):sys.exit('ya existe y no está vacía: '+d)
for s in('investigacion','guion','tomas','cuadros','imagenes','audio/voz_privada','subtitulos','exportado/privado'):os.makedirs(os.path.join(d,s),exist_ok=True)
for a,b in(('corto.json','corto.json'),('guion.md','guion/guion.md'),('investigacion.md','investigacion/investigacion.md'),('creditos.md','investigacion/creditos.md'),('publicacion.md','exportado/publicacion.md'),('gitignore.txt','.gitignore')):
    x=open(os.path.join(P,a)).read().replace('{{TITULO}}',t);open(os.path.join(d,b),'w').write(x)
print('listo:',d)
