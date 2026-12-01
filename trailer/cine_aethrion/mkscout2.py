import json
V="const tp=P.g.position;const v=DC.vehNear(tp);const e=DC.enNear(tp);let k=Math.floor(u*2.99);if(k==0&&v){DC.orbit(v.g.position,14,u*6,3,1.5)}else if(k==1&&e){DC.orbit(e.g.position,7,u*6,1.6,1.2)}else{const f={x:-Math.sin(yaw),z:-Math.cos(yaw)};DC.at(tp.x-f.x*4,tp.y+1.8,tp.z-f.z*4,tp.x+f.x*30,tp.y+2,tp.z+f.z*30)}"
for l,c,w in [(17,3,45),(14,1,32),(20,4,45),(12,3,40),(12,5,30),(12,6,20),(15,2,30),(15,4,30),(9,2,40),(2,1,20),(18,1,20),(19,1,30),(13,1,10),(10,1,20)]:
    json.dump(dict(id='sd%d_%d'%(l,c),level=l,cp=c,warm=w,dur=1.0,cam=V),open('shots/sd%d_%d.json'%(l,c),'w'))
