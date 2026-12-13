import json,sys
a=sys.argv
d=dict(id=a[1],level=int(a[2]),cp=int(a[3]),warm=float(a[4]),dur=float(a[5]),hud=False)
d['setup']=open('orb.txt').read().strip()
if len(a)>6:d['cam']=open(a[6]).read().strip()
json.dump(d,open(a[1]+'.json','w'))
