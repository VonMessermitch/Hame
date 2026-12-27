# python3 subtitulos.py → subtitles/wojtek_es.srt, con los mismos cortes que se ven en pantalla
import os,monta
t=lambda s:'%02d:%02d:%02d,%03d'%(s//3600,s//60%60,int(s)%60,round((s%1)*1000)%1000)
with open(monta.A+'/../subtitles/wojtek_es.srt','w') as f:
    for i,g in enumerate(monta.GR):f.write('%d\n%s --> %s\n%s\n\n'%(i+1,t(max(0,g[0][1]-.05)),t(min(monta.L['total'],g[-1][1])),' '.join(w for w,_,_ in g[:-1])))
print(len(monta.GR),'subtítulos')
