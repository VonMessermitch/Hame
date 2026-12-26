#!/usr/bin/env python3
"""Copia de index.html para lugares con tope de 32 MB por archivo: los <script> de código van en gzip y se abren al cargar. Datos y texturas quedan iguales; las voces pasan, sin recomprimir el audio, a voces.bin (gzip) al lado de la salida.
   Uso: python3 tools/index_chico.py index.html SALIDA.html"""
import base64, gzip, json, re, sys
t = open(sys.argv[1], encoding='utf-8').read(); VO = {}
def voz(m): VO[m.group(1)] = m.group(2).strip(); return ''
t = re.sub(r'(id="d_media">)[^<]*', r'\1[]', t)   # en el artefacto no van las copias de modelos/media
t = re.sub(r'<script type="text/plain" data-snd="(v_[^"]+)">(.*?)</script>\n?', voz, t, flags=re.S); assert VO; L = re.findall(r'<script>(.*?)</script>\n?', t, re.S); i = t.index('<script>'); fin = t.rindex('</script>') + 9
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
    k = 'v_' + os.path.basename(p)[:-4]; assert k in VO, k; VO[k] = base64.b64encode(open(p, 'rb').read()).decode()
s = t[:i] + c + t[fin:]; import os; pv = os.path.join(os.path.dirname(sys.argv[2]), 'voces.bin'); open(pv, 'wb').write(gzip.compress(json.dumps(VO, separators=(',', ':')).encode(), 9, mtime=0)); print('voces.bin %.2f MB' % (os.path.getsize(pv) / 1048576), len(VO), 'voces'); open(sys.argv[2], 'w', encoding='utf-8').write(s); print('%.2f MB' % (len(s.encode()) / 1048576), len(L), 'bloques', len(MV), 'movimientos')
