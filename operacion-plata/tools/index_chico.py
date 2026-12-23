#!/usr/bin/env python3
"""Copia de index.html para lugares con tope de 32 MB por archivo: los <script> de código van en gzip y se abren al cargar. Datos, texturas y voces quedan iguales.
   Uso: python3 tools/index_chico.py index.html SALIDA.html"""
import base64, gzip, json, re, sys
t = open(sys.argv[1], encoding='utf-8').read(); L = re.findall(r'<script>(.*?)</script>\n?', t, re.S); i = t.index('<script>'); fin = t.rindex('</script>') + 9
assert re.sub(r'<script>.*?</script>\n?', '', t[i:fin], flags=re.S).strip() == ''   # el código está todo junto, al final
z = base64.b64encode(gzip.compress(json.dumps([s.replace('<\\/script', '</script') for s in L]).encode(), 9, mtime=0)).decode()
c = '<script type="text/plain" id="d_cod">' + z + '</script>\n<script>(async()=>{const e=document.getElementById("d_cod"),b=Uint8Array.from(atob(e.textContent),c=>c.charCodeAt(0));e.remove();const L=JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text());for(const s of L){const q=document.createElement("script");q.textContent=s;document.body.appendChild(q)}if(document.readyState==="complete")dispatchEvent(new Event("load"))})()</script>'
s = t[:i] + c + t[fin:]; open(sys.argv[2], 'w', encoding='utf-8').write(s); print('%.2f MB' % (len(s.encode()) / 1048576), len(L), 'bloques')
