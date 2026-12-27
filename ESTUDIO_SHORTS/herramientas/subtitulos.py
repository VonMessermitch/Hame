# python3 subtitulos.py proyecto/corto.json salida.srt   → los mismos cortes que se ven en pantalla
import sys,monta
K=monta.Corto(sys.argv[1])
def t(s):m=round(max(0,s)*1000);return '%02d:%02d:%02d,%03d'%(m//3600000,m//60000%60,m//1000%60,m%1000)
open(sys.argv[2],'w').write(''.join('%d\n%s --> %s\n%s\n\n'%(i+1,t(g[0][1]-.05),t(g[-1][1]),' '.join(w for w,_,_ in g[:-1])) for i,g in enumerate(K.G)));print(len(K.G),'subtítulos')
