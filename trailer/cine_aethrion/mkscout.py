import json,sys
for l,c,w in [(17,3,30),(18,2,10),(20,4,30),(15,1,20),(12,3,15),(13,3,10),(9,1,20),(2,1,10),(19,1,12),(17,1,5),(8,1,12),(16,1,15)]:
    cam="""const v=(VEH32.list||[]).filter(x=>x.g&&x.g.position)[0];const tg=v?v.g.position:(enemies[0]?enemies[0].g.position:P.g.position);const a=u*3+%d;cam.position.set(tg.x+Math.sin(a)*16,tg.y+4,tg.z+Math.cos(a)*16);cam.lookAt(tg.x,tg.y+1.5,tg.z);P.g.visible=false"""%0
    json.dump(dict(id='sc%d_%d'%(l,c),level=l,cp=c,warm=w,dur=0.25,cam=cam),open('shots/sc%d_%d.json'%(l,c),'w'))
