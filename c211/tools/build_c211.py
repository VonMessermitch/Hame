#!/usr/bin/env python3
"""Capítulo 21/1 «Varesk sitiada» — FASE I sobre el nivel XXI.
Construye el XXI de prueba (v51/tools/build_xxi.py) y le añade los módulos c211 (ciudad sitiada, vida civil,
sonido por zonas, documentos). El XXI original no se toca: sale un archivo nuevo.
Uso: python3 c211/tools/build_c211.py [salida.html]"""
import base64, importlib.util, sys, tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("bx", ROOT/"v51"/"tools"/"build_xxi.py"); bx = importlib.util.module_from_spec(spec); spec.loader.exec_module(bx)
MODS = ["c211_datos.js", "c211_ciudad.js", "c211_vida.js", "c211_sonido.js", "c211_fase2.js", "c211_flora.js"]
TITLE = r"""
(function(){const f=()=>{try{document.title='Aethrion · Capítulo 21/1 · Varesk sitiada';const t2=document.querySelector('#codL .t2');if(t2)t2.textContent='CAPÍTULO 21/1 · VARESK SITIADA · FASE I';
 document.querySelectorAll('#cmList [data-vs51]').forEach(e=>{for(const n of e.querySelectorAll('*'))if(n.children.length===0&&/\bXXI\b/.test(n.textContent))n.textContent=n.textContent.replace(/\bNivel XXI\b|\bXXI\b/,'Capítulo 21/1')})}catch(e){}};
 let n=0;const iv=setInterval(()=>{f();if(++n>40)clearInterval(iv)},300)})();
"""
def main():
    tmp = Path(tempfile.mkdtemp())/"xxi.html"
    sys.argv = [sys.argv[0], str(tmp)] + sys.argv[1:]
    dst = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT/"Aethrion_Capitulo_21-1.html"
    sys.argv = sys.argv[:2]
    bx.main()
    html = tmp.read_text(encoding="utf-8")
    # revólver Nagant M1895 low-poly (GLB, CC BY 4.0, TastyTony) del Iron Front: misma integración (ifd/src/nagant_glb.js)
    glb = (ROOT/"assets_graphics"/"weapons"/"nagant_m1895_lowpoly.glb").read_bytes()
    nag = "<script>window.NAG_GLB_B64='" + base64.b64encode(glb).decode() + "';</script>\n<script>\n" + (ROOT/"ifd"/"src"/"nagant_glb.js").read_text(encoding="utf-8").replace("</script", "<\\/script") + "\n</script>\n"
    code = "".join("\n/* ==== c211/src/%s ==== */\n" % m + (ROOT/"c211"/"src"/m).read_text(encoding="utf-8") for m in MODS) + TITLE
    code = code.replace("</script", "<\\/script")
    i = html.rfind("</body>")
    out = html[:i] + nag + "<script>\n/* ===== Aethrion · Capítulo 21/1 ===== */\n" + code + "\n</script>\n" + html[i:]
    out = out.replace("<title>Aethrion · Nivel XXI · Las Dos Lunas", "<title>Aethrion · Capítulo 21/1 · Varesk sitiada", 1)
    out = out.replace("VERSIÓN DE PRUEBA · NIVEL XXI · LAS DOS LUNAS", "CAPÍTULO 21/1 · VARESK SITIADA · FASE I")
    out = out.replace("document.title='Aethrion · Nivel XXI · Operación Las Dos Lunas'", "document.title='Aethrion · Capítulo 21/1 · Varesk sitiada'")
    dst.write_text(out, encoding="utf-8"); print("OK", dst, len(out.encode()), "bytes")
if __name__ == "__main__":
    main()
