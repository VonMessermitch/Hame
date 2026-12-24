import json,subprocess
import os; A=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
V=json.loads(subprocess.check_output(['node','-e',"const s=require('fs').readFileSync('%s/src/10_datos.js','utf8');console.log(JSON.stringify(new Function(s+';return VOCES')()))"%A]))
REF=dict(molina=8784,teniente=7049,cabo=610,ferreyra=1523,acosta=3397,benitez=4310,radista=7508,roldan=2484,radio=5223)
# intención de cada línea: (exageración, cfg, temperatura)
B=(.35,.5,.65);G=(.5,.4,.7);F=(.7,.35,.75);U=(1.05,.3,.8);D=(1.35,.3,.85)   # bajo, grave, firme, grito, desesperado
I={'p1':G,'p2':B,'p3':B,'p4':G,'p5':U,'b1':D,'b2':G,'b3':F,'b4':D,'b5':U,'c1':U,'c2':U,'c3':U,'c4':U,'c5':U,'c6':U,'c7':D,'c8':D,'c9':U,'c10':F,'c11':U,'c12':D,'r1':D,'r2':F,'r3':D,'r4':U,'r5':F,'r6':G,'r7':U}
def job(m,sem,ids=None): return [dict(id=i,texto=V[i][1],ref='ref/%s.wav'%REF[V[i][0]],ex=I[i][0],cfg=I[i][1],temp=I[i][2],modelo=m,semillas=sem,dest='sal/%s_%s'%(m,i)) for i in (ids or I)]
def jobg(sem,ids): return [dict(id=i,texto=T_.get(i,V[i][1]),ref='refg/%s.wav'%REF[V[i][0]],ex=.9,cfg=.4,temp=.8,modelo='mtl',semillas=sem,dest='sal/g_%s'%i) for i in ids]
T_={'c1':'¡Agáchense! ¡Agáchense!'}
if __name__=='__main__':
    for m in ('mtl','ar'): json.dump(job(m,[1]),open('j_%s.json'%m,'w'))
