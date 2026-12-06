#!/usr/bin/env python3
"""Iron Front · demo de armas: v52 + revólver Nagant M1895 (GLB incrustado) + menú solo Battlefield.
No reemplaza a v52. Uso: python3 ifd/tools/build_ifd.py [salida.html]"""
import base64, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
def js(name, code):
    return "<script>\n/* ===== " + name + " ===== */\n" + code.replace("</script", "<\\/script") + "\n</script>\n"
def main():
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT/"Iron_Front_Demo.html"
    h = (ROOT/"Sombras_sobre_el_Nilo_1909_v52.html").read_text(encoding="utf-8")
    assert "GLTFLoader" in h, "la base no trae THREE.GLTFLoader"
    h = h.replace("<title>Sombras sobre el Nilo 1909 · v52 Edición Aethrion</title>", "<title>Iron Front · Demo de armas</title>", 1)
    glb = (ROOT/"assets_graphics"/"weapons"/"nagant_m1895_lowpoly.glb").read_bytes()
    add = "<script>window.NAG_GLB_B64='" + base64.b64encode(glb).decode() + "';</script>\n"
    add += js("ifd · nagant_glb", (ROOT/"ifd"/"src"/"nagant_glb.js").read_text(encoding="utf-8"))
    add += js("ifd · menú", (ROOT/"ifd"/"src"/"ifd_menu.js").read_text(encoding="utf-8"))
    i = h.rfind("</body>"); h = h[:i] + add + h[i:]
    dst.write_text(h, encoding="utf-8"); print("OK ifd", dst, len(h), "bytes")
if __name__ == "__main__":
    main()
