#!/usr/bin/env python3
"""Copia de index.html para lugares con tope de 32 MB por archivo: los <script> de código van en gzip y se abren al cargar. Datos y texturas quedan iguales; las voces pasan, sin recomprimir el audio, a voces.bin y las mallas y texturas incrustadas a datos.bin (gzip), al lado de la salida.
   Uso: python3 tools/index_chico.py index.html SALIDA.html [--sin-cine] [--solo CAMPAÑA[,CAMPAÑA]] [--caps m1,r1,r4]"""
import base64, gzip, json, re, sys
t = open(sys.argv[1], encoding='utf-8').read(); VO = {}
if '--sin-cine' in sys.argv:   # la APK del juego: sin la pestaña Cine ni sus voces. El capítulo queda en su lugar, escondido, para no correr los números de las partidas guardadas
    assert t.count("CAMPS.cine = {") == 1; t = t.replace("CAMPS.cine = {", "const _sinCine = {"); t, n = re.subn(r'<script type="text/plain" data-snd="v_q5[a-z]+">.*?</script>\n?', '', t, flags=re.S); assert n; print('sin cine:', n, 'voces menos')
SOLO = sys.argv[sys.argv.index('--solo') + 1] if '--solo' in sys.argv else ''
if SOLO:   # APK de una sola campaña (--solo mirinay). Los capítulos de las otras quedan en su lugar, sin entrar al menú, para no correr los números; sus voces no van
    import os as _o; R_ = _o.path.dirname(_o.path.dirname(_o.path.abspath(__file__))) + '/src/'; ids = lambda f: set(re.findall(r"^\s*(\w+): \['", open(R_ + f, encoding='utf-8').read(), re.M) + re.findall(r"[,{]\s*(\w+): \['", open(R_ + f, encoding='utf-8').read()))
    DAT = {'plata': ['10_datos.js', '14_colonia_datos.js'], 'formosa': ['12_formosa_datos.js'], 'andes': ['13_andes_datos.js'], 'rim22': ['13e_rim22_datos.js'], 'mirinay': ['13f_mirinay_datos.js'], 'cine': ['95q_quinta_copa.js']}
    mias = set().union(*[ids(f) for q in SOLO.split(',') for f in DAT[q]]); FUERA = set().union(*[ids(f) for k in DAT for f in DAT[k]]) - mias; assert len(mias) > 20; print('solo', SOLO, len(mias), 'líneas propias')
    cod = "{const S=%s,N=%s;for(const k in CAMPS)if(!S.includes(k))delete CAMPS[k];/* --caps: las misiones que no van salen del menú y de la cadena, pero guardan su número */if(N)for(const c of CAPS)if(!N.includes(c.id))c.c='_';if(!CAPS[PROG.cap]||!S.includes(CAPS[PROG.cap].c)){PROG.cap=CAPS.findIndex((c)=>c.c===S[0]);PROG.fase=0;}const m=UI.menu;UI.menu=function(q){m(CAMPS[q]?q:undefined);const e=document.querySelector('#camps');e&&e.remove();for(const b of document.querySelectorAll('#panel button'))if(b.textContent==='Animaciones')b.remove();};}" % (json.dumps(SOLO.split(',')), json.dumps(sys.argv[sys.argv.index('--caps') + 1].split(',') if '--caps' in sys.argv else None))
    q_ = t.rindex('</script>') + 9; t = t[:q_] + '\n<script>' + cod + '</script>' + t[q_:]
def voz(m): VO[m.group(1)] = m.group(2).strip(); return ''
if not SOLO: t = re.sub(r'(id="d_media">)[^<]*', r'\1[]', t)   # en el artefacto no van las copias de modelos/media
t = re.sub(r'<script type="text/plain" data-snd="(v_[^"]+)">(.*?)</script>\n?', voz, t, flags=re.S); assert VO; VO = {k: v for k, v in VO.items() if not SOLO or k[2:] not in FUERA}; L = re.findall(r'<script>(.*?)</script>\n?', t, re.S); i = t.index('<script>'); fin = t.rindex('</script>') + 9
assert re.sub(r'<script>.*?</script>\n?', '', t[i:fin], flags=re.S).strip() == ''   # el código está todo junto, al final
# las animaciones (q:'…' de 39_nivel17.js y "q":"…" de los movimientos) son enteros de 16 bits en base64: van aparte, como diferencias entre cuadros y con los bytes separados, y al abrir vuelven a ser el mismo texto
import struct
MV = []
def saca(m, paso):
    b = base64.b64decode(m.group(2)); assert base64.b64encode(b).decode() == m.group(2) and len(b) % 2 == 0; a = struct.unpack('<%dh' % (len(b) // 2), b); n = len(a) // paso; assert n * paso == len(a)
    v = [((a[f * paso + k] - (a[(f - 1) * paso + k] if f else 0) + 32768) % 65536) - 32768 for k in range(paso) for f in range(n)]; MV.append((paso, n, [(x << 1 ^ x >> 31) & 65535 for x in v])); return m.group(1) + '@%d@' % (len(MV) - 1) + m.group(3)
L = [s.replace('<\\/script', '</script') for s in L]; assert not re.search(r'@\d+@', ''.join(L)); L = [re.sub(r'("q":")([A-Za-z0-9+/=]{2000,})(")', lambda m: saca(m, 76), re.sub(r"(q:')([A-Za-z0-9+/=]{200,})(')", lambda m: saca(m, 88), s)) for s in L]
todo = [x for m in MV for x in m[2]]; mov = bytes(x & 255 for x in todo) + bytes(x >> 8 for x in todo)
z = base64.b64encode(gzip.compress(json.dumps([L, [m[:2] for m in MV]]).encode(), 9, mtime=0)).decode(); zm = base64.b64encode(gzip.compress(mov, 9, mtime=0)).decode()
c = '<script type="text/plain" id="d_cod">' + z + '</script>\n<script type="text/plain" id="d_mov">' + zm + '</script>\n<script>(async()=>{const vz=fetch("voces.bin").then(r=>{if(!r.ok)throw 0;return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).json()}).then(o=>{window.VOCES=o}).catch(()=>console.warn("sin voces"));const ab=async(i)=>{const e=document.getElementById(i),b=Uint8Array.from(atob(e.textContent),c=>c.charCodeAt(0));e.remove();return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip")))};const [L,M]=JSON.parse(await(await ab("d_cod")).text()),B=new Uint8Array(await(await ab("d_mov")).arrayBuffer()),N=B.length/2;let o=0;const Q=M.map(([p,n])=>{const a=new Int16Array(p*n);for(let k=0;k<p;k++){let v=0;for(let f=0;f<n;f++,o++){const z=B[o]|B[N+o]<<8;v=v+(z>>>1^-(z&1))<<16>>16;a[f*p+k]=v}}const u=new Uint8Array(a.buffer);let s="";for(let i=0;i<u.length;i+=8190)s+=btoa(String.fromCharCode.apply(null,u.subarray(i,i+8190)));return s});await vz;for(const s of L){const q=document.createElement("script");q.textContent=s.replace(/@(\\d+)@/g,(m,i)=>Q[i]);document.body.appendChild(q)}if(document.readyState==="complete")dispatchEvent(new Event("load"))})()</script>'
# voces grabadas por personas reales: no se versionan (voz_privada/, en .gitignore) y solo entran en el paquete propio, encima de las de voz/
import glob, os
for p in sorted(glob.glob(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'voz_privada', '*.mp3'))):
    k = 'v_' + os.path.basename(p)[:-4]
    if SOLO and k[2:] in FUERA: continue
    if k.startswith('v_q5') and '--sin-cine' in sys.argv: continue
    assert k in VO or "%s: ['" % k[2:] in t, k;   # la línea tiene voz pública o, por lo menos, texto en el juego
    VO[k] = base64.b64encode(open(p, 'rb').read()).decode()
# mallas y texturas incrustadas: de base64 a datos.bin (los mismos bytes, un cuarto menos); al abrir vuelven a su <script> antes de que corra el juego
DA = []; PI = []
def dato(m):
    b = base64.b64decode(m.group(2)); assert base64.b64encode(b).decode() == m.group(2); PI.append([m.group(1), len(b)]); DA.append(b); return '<script type="text/plain" ' + m.group(1) + '></script>'
cab = re.sub(r'<script type="text/plain" (id="d_bin"|data-tex="[^"]+")>([A-Za-z0-9+/=]{2000,})</script>', dato, t[:i]); assert len(PI) > 20
h = json.dumps(PI, separators=(',', ':')).encode(); open(os.path.join(os.path.dirname(sys.argv[2]), 'datos.bin'), 'wb').write(gzip.compress(len(h).to_bytes(4, 'big') + h + b''.join(DA), 9, mtime=0))
dt = 'const dt=(async()=>{let r;for(let i=0;i<4;i++){try{r=await fetch("datos.bin");if(r.ok)break}catch(e){r=0}await new Promise(f=>setTimeout(f,600*(i+1)))}if(!r||!r.ok)throw Error("no se pudo bajar datos.bin");const b=new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()),h=new DataView(b.buffer).getUint32(0);let o=4+h;for(const [k,n] of JSON.parse(new TextDecoder().decode(b.subarray(4,o)))){let s="";for(let i=0;i<n;i+=24576)s+=btoa(String.fromCharCode.apply(null,b.subarray(o+i,o+Math.min(n,i+24576))));o+=n;document.querySelector("script["+k+"]").textContent=s}})();'
for a_, b_ in (('(async()=>{const vz=', '(async()=>{' + dt + 'const vz='), ('const [L,M]=', 'await dt;const [L,M]=')): assert c.count(a_) == 1, a_; c = c.replace(a_, b_)
s = cab + c + t[fin:]; pv = os.path.join(os.path.dirname(sys.argv[2]), 'voces.bin'); open(pv, 'wb').write(gzip.compress(json.dumps(VO, separators=(',', ':')).encode(), 9, mtime=0)); print('voces.bin %.2f MB' % (os.path.getsize(pv) / 1048576), len(VO), 'voces'); open(sys.argv[2], 'w', encoding='utf-8').write(s); print('%.2f MB' % (len(s.encode()) / 1048576), len(L), 'bloques', len(MV), 'movimientos')
