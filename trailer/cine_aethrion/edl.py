# (id, trim_inicio_frames, trim_final_frames, etiqueta)  -- orden del montaje
EDL=[
 ('t1',0,0,'tanque'),('t2',0,0,'tanque'),('t3',0,0,'tanque'),
 ('m1',0,0,'asalto'),('m2',0,0,'asalto'),('m2b',0,0,'asalto'),
 ('m3',0,0,'trinchera'),('m4',0,0,'trinchera'),('at1',0,0,'at'),('at2',0,0,'at'),('m4b',0,0,'trinchera'),
 ('b1',0,0,'silencio'),('b2',0,0,'silencio'),('b3',0,0,'carga'),
 ('g1',0,0,'mg'),('t4',0,0,'mg'),
 ('a1',0,0,'aire'),('a2',0,0,'aire'),('a3',0,0,'aire'),
 ('s1',0,0,'sable'),('s2',0,0,'sable'),
 ('f1',0,0,'fiordo'),('f2',0,0,'fiordo'),('f3',0,0,'fiordo'),('f4',0,0,'fiordo'),
 ('h1',0,0,'sanitarios'),
 ('o2',0,0,'orcos'),('o1',0,0,'orcos'),('o3',0,0,'orcos'),
 ('c1',0,0,'caballeria'),('c2',0,0,'caballeria'),('c3',0,0,'caballeria'),
]
WHIP={('t3','m1'),('m2b','m3'),('a3','s1'),('o3','c1')}   # cortes con whip pan
