import json,sys
S={}
def F(s,**kw):
    for k,v in kw.items(): s=s.replace("{"+k+"}",str(v))
    return s
def w(id,**k):
    d=dict(id=id,warm=5,dur=4);d.update(k);S[id]=d
BOOM="if(FR%{n}=={m}){const e=DIR.tgt&&DIR.tgt.alive!==false?DIR.tgt:DIR.near(P.g.position);if(e)DC.boom(e.g.position.x+(Math.random()-.5)*6,e.g.position.z+(Math.random()-.5)*6,{k})};"
# ---- 1 tanque (L14 atardecer ambar)
st14="DIR.stage(26)"
w('t1',level=14,cp=1,warm=32,dur=5,setup=st14,pre=F(BOOM,n=11,m=5,k=1.1),cam="DC.fov(58);DIR.cam('vlow',t,dur)")
w('t2',level=14,cp=1,warm=32,dur=4.5,setup=st14,pre=F(BOOM,n=9,m=4,k=1.2),cam="DC.fov(52);DIR.cam('vside',t,dur)")
w('t3',level=14,cp=1,warm=32,dur=5,setup=st14,pre=F(BOOM,n=8,m=3,k=1.3),cam="DC.fov(60);DIR.cam('vbattle',t,dur)")
w('t4',level=14,cp=1,warm=34,dur=4,setup=st14,pre=F(BOOM,n=7,m=3,k=1.2),cam="DC.fov(50);DIR.cam('vfront',t,dur)")
# ---- 2 asalto L17 / L9 morteros
w('m1',level=17,cp=3,warm=30,dur=9,setup="DIR.stage(22)",pre=F(BOOM,n=6,m=2,k=1.2),cam="DC.fov(60);const md=['vfront','enemy','vlow','vbattle','orbit'];const k=Math.min(4,Math.floor(u*5));DIR.cam(md[k],(u*5-k)*1.8,1.8)")
MORT="if(FR%{n}=={m}){const p=P.g.position,f={x:-Math.sin(yaw),z:-Math.cos(yaw)},d=14+Math.random()*22,s=(Math.random()-.5)*26;DC.boom(p.x+f.x*d-f.z*s,p.z+f.z*d+f.x*s,{k})};"
w('m2',level=9,cp=1,warm=15,dur=7,pre=F(MORT,n=7,m=3,k=1.6),cam="DC.fov(64);const p=P.g.position,f={x:-Math.sin(yaw),z:-Math.cos(yaw)};DC.at(p.x-f.x*.8+Math.sin(t)*.1,p.y+1.15,p.z-f.z*.8,p.x+f.x*25,p.y+1.6+Math.sin(t*.7)*.2,p.z+f.z*25)")
w('m2b',level=9,cp=1,warm=22,dur=5,pre=F(MORT,n=6,m=2,k=1.8),cam="DC.fov(70);const p=P.g.position,f={x:-Math.sin(yaw),z:-Math.cos(yaw)};DC.at(p.x+f.z*1.5,p.y+.5+u*.6,p.z-f.x*1.5,p.x+f.x*22,p.y+2.5,p.z+f.z*22)")
# ---- 3 interior trinchera
w('m3',level=9,cp=1,warm=15,dur=6,fp=1,setup="DIR.stageP(30)",pre="DIR.gun();"+F(MORT,n=10,m=4,k=1.2),cam="DC.fov(68)")
NPCC="const p=P.g.position;let n=null,bd=1e9;for(const q of NPC11){if(!q.g||!q.g.visible)continue;const d=q.g.position.distanceTo(p);if(d>1.2&&d<bd){bd=d;n=q}}window.NN=n||window.NN;"
w('m4',level=9,cp=1,warm=15,dur=5,pre=NPCC+F(MORT,n=9,m=3,k=1.3),cam="DC.fov(40);const q=NN;if(q)DC.orbit(q.g.position,2.6,.5+u*1.2,1.2,1.35);else DC.orbit(P.g.position,3,u,1.5,1.3)")
w('m4b',level=9,cp=1,warm=18,dur=5,pre=NPCC,cam="DC.fov(34);const q=NN;if(q)DC.orbit(q.g.position,2.0,2.5-u*1.0,.5,1.1);else DC.orbit(P.g.position,3,u,1.5,1.3)")
AT="""const tk=CM_T();const ga=window.AT_||(window.AT_=atMk17(-14+%d,-262+%d,Math.PI));ga.ammo=99;if(!N17.at)atOn17(ga);if(FR%%30==8){ga.cd=0;atFire17();}if(FR%%30==14&&tk){DC.boom(tk.g.position.x+(Math.random()-.5)*10,tk.g.position.z+(Math.random()-.5)*10,1.6)};"""
ATS="window.CM_T=()=>{const l=VEH32.list.filter(v=>v.side==='veyrn'&&v.alive!==false);return l[Math.floor(FR/30)%l.length]};"
w('at1',level=17,cp=3,warm=30,dur=6,setup=ATS,pre=AT%(0,0),cam="DC.fov(52);const a=AT_;const sx=Math.sin(a.rot),sz=Math.cos(a.rot);DC.at(a.x-sx*7+3-u*2,1.9-u*.5,a.z-sz*7+1,a.x+sx*60,3+u,a.z+sz*60)")
w('at2',level=17,cp=3,warm=30,dur=6,setup=ATS,pre=AT%(6,3),cam="DC.fov(48);const a=AT_;const sx=Math.sin(a.rot),sz=Math.cos(a.rot);DC.at(a.x+3.2,1.1,a.z-1.5+u*2,a.x+sx*40-6,2.2,a.z+sz*40)")
# ---- 4 bayoneta / silbato / carga
w('b1',level=9,cp=1,warm=15,dur=5,pre=NPCC+"if(window.NN&&!window.FX){window.FX=1;try{BAY50.fix(NN)}catch(e){}}",cam="DC.fov(32);const q=NN;if(q){const g=q.g.position;DC.at(g.x+.9-u*.3,1.3,g.z+1.1,g.x,1.25,g.z-.2)}")
w('b2',level=9,cp=1,warm=14,dur=4,freeze=1,cam="DC.fov(60);const p=P.g.position,f={x:-Math.sin(yaw),z:-Math.cos(yaw)};DC.at(p.x-f.x*.3,p.y+1.0,p.z-f.z*.3,p.x+f.x*20,p.y+1.7+u*.5,p.z+f.z*20)")
w('b3',level=9,cp=1,warm=15,dur=7,slow=2.5,fp=1,setup="DIR.stageP(34)",pre="DIR.walk(5.5,1/24/2.5);DIR.gun();if(FR==34){P.vy=6.5}"+F(MORT,n=9,m=3,k=1.5),cam="DC.fov(80)")
# ---- 5 MG
w('g1',level=12,cp=2,warm=8,dur=6,fp=1,pre="try{if(typeof mgFire==='function'&&P.mg&&FR%3==0)mgFire()}catch(e){}",cam="DC.fov(66)")
w('g2',level=12,cp=3,warm=12,dur=5,fp=1,pre="try{if(typeof mgFire==='function'&&P.mg&&FR%3==0)mgFire()}catch(e){}",cam="DC.fov(66);yaw+=.004")
# ---- 6 cielo
AIRS="""AIR38.auto=false;const _p=P.g.position;const _hd=Math.atan2(-Math.sin(yaw),-Math.cos(yaw))+Math.PI;const _f={x:-Math.sin(yaw),z:-Math.cos(yaw)};for(let i=0;i<5;i++)airSpawn38('g','line',{x:_p.x+_f.x*(45+i*16)+_f.z*(-22+i*11),z:_p.z+_f.z*(45+i*16)-_f.x*(-22+i*11),y:%d+i*5,world:true,force:true,hdg:_hd});for(let i=0;i<2;i++)airSpawn38('p','A',{x:_p.x+_f.x*(90+i*25)+_f.z*(-30+i*50),z:_p.z+_f.z*(90+i*25)-_f.x*(-30+i*50),y:%d,world:true,force:true,hdg:_hd});"""
w('a1',level=17,cp=3,warm=30,dur=9,setup=AIRS%(20,32),cam="DC.fov(62);const p=P.g.position,f={x:-Math.sin(yaw),z:-Math.cos(yaw)};DC.at(p.x+f.z*6,1.4,p.z-f.x*6,p.x+f.x*70,3+u*34,p.z+f.z*70)")
w('a2',level=18,cp=2,warm=15,dur=7,setup=AIRS%(18,30),cam="DC.fov(66);const p=P.g.position,f={x:-Math.sin(yaw),z:-Math.cos(yaw)};DC.at(p.x-f.x*3,1.4,p.z-f.z*3,p.x+f.x*60+f.z*u*20,12+u*18,p.z+f.z*60)")
w('a3',level=20,cp=4,warm=30,dur=6,setup=AIRS%(20,32),cam="DC.fov(66);const p=P.g.position,f={x:-Math.sin(yaw),z:-Math.cos(yaw)};DC.at(p.x+f.z*3,1.5,p.z-f.x*3,p.x+f.x*60,22-u*8,p.z+f.z*60)")
# ---- 7 sable
w('s1',level=9,cp=1,warm=15,dur=7,slow=1.5,setup="DIR.stageP(5.5);P.cur='sword'",pre="if(FR%7==3){try{swordAtk()}catch(e){}}P.hp=100",cam="DC.fov(56);const p=P.g.position;DC.orbit(p,3.6,u*3.2,1.5,1.2)")
w('s2',level=9,cp=1,warm=15,dur=5,slow=1.5,setup="DIR.stageP(4.5);P.cur='sword'",pre="if(FR%6==2){try{swordAtk()}catch(e){}}P.hp=100",cam="DC.fov(48);const p=P.g.position,f={x:-Math.sin(yaw),z:-Math.cos(yaw)};DC.at(p.x-f.x*2.2+f.z*1.6,p.y+.9,p.z-f.z*2.2-f.x*1.6,p.x+f.x*3,p.y+1.2,p.z+f.z*3)")
# ---- 8 fiordo
FJ="if(FR%{n}=={m}){const p=P.g.position;DC.boom(p.x+(Math.random()-.5)*90,p.z-25-Math.random()*80,{k})};"
w('f1',level=15,cp=4,warm=30,dur=6,pre=F(FJ,n=14,m=4,k=1.8),cam="DC.fov(60);const p=P.g.position;DC.orbit(p,16,u*1.2+.4,4+u*3,2.5)")
w('f2',level=15,cp=4,warm=30,dur=5,pre=F(FJ,n=12,m=3,k=2),cam="DC.fov(66);const p=P.g.position,f={x:-Math.sin(yaw),z:-Math.cos(yaw)};DC.at(p.x-f.x*3+f.z*2,p.y+1.2,p.z-f.z*3,p.x+f.x*60,p.y+5,p.z+f.z*60)")
w('f3',level=15,cp=4,warm=30,dur=5,setup=AIRS%(20,32),pre=F(FJ,n=10,m=2,k=1.6),cam="DC.fov(62);const p=P.g.position,f={x:-Math.sin(yaw),z:-Math.cos(yaw)};DC.at(p.x+f.z*4,2,p.z-f.x*4,p.x+f.x*70,12+u*10,p.z+f.z*70)")
w('f4',level=15,cp=2,warm=30,dur=5,pre=F(FJ,n=13,m=4,k=1.6),cam="DC.fov(60);const p=P.g.position;DC.orbit(p,12,2+u*1.5,2.5,3)")
# ---- 9 sanitarios
w('h1',level=15,cp=4,warm=20,dur=7,setup="(()=>{const T_=L29.team,p=P.g.position,f={x:-Math.sin(yaw),z:-Math.cos(yaw)};window.MD=[p.x+f.x*7,p.z+f.z*7];T_.st.position.set(MD[0],p.y+.12,MD[1]);T_.st.rotation.y=Math.atan2(f.x,f.z);T_.m1.g.position.set(MD[0]-f.x*1.2,p.y,MD[1]-f.z*1.2);T_.m2.g.position.set(MD[0]+f.x*1.2,p.y,MD[1]+f.z*1.2);return 1})()",pre="(()=>{const T_=L29.team;T_.st.position.set(MD[0],P.g.position.y+.12,MD[1])})()",cam="DC.fov(50);const T_=L29.team,q=T_.st.position;DC.orbit(q,5.5-u*1.5,.6+u*1.6,1.8,.6)")
# ---- 10 orcos
w('o1',level=2,cp=1,warm=12,dur=5,fp=1,setup="DIR.stageP(16)",pre="DIR.gun();"+F(MORT,n=9,m=3,k=1.4),cam="DC.fov(70)")
w('o2',level=2,cp=1,warm=12,dur=4,setup="DIR.stageP(14)",pre=F(BOOM,n=8,m=3,k=1.2),cam="DC.fov(44);DIR.cam('enemy',t,dur)")
ORC="for(let i=0;i<8;i++){const e=spawnE(i%3?'orcoE':'orcoH',P.g.position.x+(i-4)*3,P.g.position.z-22-(i%3)*5);e.g.rotation.y=0}"
w('o3',level=9,cp=1,warm=15,dur=7,setup=ORC,pre="DIR.gun();"+F(MORT,n=8,m=3,k=1.7),cam="DC.fov(66);const p=P.g.position;DC.at(p.x+Math.sin(t*.4)*1.5,p.y+2.3,p.z+3.5,p.x,p.y+1.8,p.z-35)")
# ---- 11 caballeria
CAVS="(()=>{const K=EIS50.mod.caballos;window.CVS=K.charge({n:6,quick:true,lead:'schwere_reiter'});for(let i=0;i<1500&&CVS.st!=='charge';i++)AP.step(.04);return CVS.st})()"
LEAD="const a=CVS.ag[0],q=a.h.g.position;"
w('c1',level=11,cp=9,warm=3,dur=6,slow=2,setup=CAVS,cam="DC.fov(56);"+LEAD+"DC.at(q.x+9-u*2,.55,q.z+1.5,q.x,1.4,q.z)")
w('c2',level=11,cp=9,warm=3,dur=6,slow=2,setup=CAVS,cam="DC.fov(48);"+LEAD+"DC.at(q.x-1+u*6,1.3,q.z+7,q.x+3,1.5,q.z)")
w('c3',level=11,cp=9,warm=3,dur=9,slow=2.5,setup=CAVS,cam="DC.fov(58);"+LEAD+"DC.at(q.x-14+u*8,1.6+u*u*34,q.z+10+u*8,q.x+6,1.2+u*4,q.z-8)")
if __name__=='__main__':
    only=sys.argv[1:]
    for k,v in S.items():
        if not only or k in only:json.dump(v,open('shots/%s.json'%k,'w'))
    print(len(S),sum(v['dur'] for v in S.values()))
