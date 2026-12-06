#!/usr/bin/env python3
"""Iron Front · demo de armas: v52 + revólver Nagant M1895 (GLB incrustado) + menú solo Battlefield.
No reemplaza a v52. Uso: python3 ifd/tools/build_ifd.py [salida.html]
     python3 ifd/tools/build_ifd.py --lite [salida.html]   -> sin voces grabadas de campaña (~8 MB),
                                                            menú: revólver en el nivel I + Battlefield"""
import base64, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
def js(name, code):
    return "<script>\n/* ===== " + name + " ===== */\n" + code.replace("</script", "<\\/script") + "\n</script>\n"
def main():
    args = [a for a in sys.argv[1:] if a != "--lite"]; lite = "--lite" in sys.argv
    dst = Path(args[0]) if args else ROOT/("Iron_Front_Demo_lite.html" if lite else "Iron_Front_Demo.html")
    h = (ROOT/"Sombras_sobre_el_Nilo_1909_v52.html").read_text(encoding="utf-8")
    assert "GLTFLoader" in h, "la base no trae THREE.GLTFLoader"
    h = h.replace("<title>Sombras sobre el Nilo 1909 · v52 Edición Aethrion</title>", "<title>Iron Front · Demo de armas</title>", 1)
    if lite:
        # voces Kokoro de las campañas XIX/XX, Eisenmark (XI) y XXI: el clip queda vacío y el juego
        # sigue con subtítulos (voz40.js: «sin clip» -> no suena). Se conservan las voces base (niveles I–VI).
        pat = re.compile(r'"((?:v50_|x21_|eis_[a-z]\d|eis_x)\w*)":"[A-Za-z0-9+/=]{200,}"')
        h, n = pat.subn(lambda m: '"' + m.group(1) + '":""', h)
        print("lite: voces vaciadas", n)
    glb = (ROOT/"assets_graphics"/"weapons"/"nagant_m1895_lowpoly.glb").read_bytes()
    add = "<script>window.NAG_GLB_B64='" + base64.b64encode(glb).decode() + "';</script>\n"
    add += js("ifd · nagant_glb", (ROOT/"ifd"/"src"/"nagant_glb.js").read_text(encoding="utf-8"))
    if lite: add += "<script>window.IFD_LITE=1;</script>\n"
    add += js("ifd · menú", (ROOT/"ifd"/"src"/"ifd_menu.js").read_text(encoding="utf-8"))
    i = h.rfind("</body>"); h = h[:i] + add + h[i:]
    dst.write_text(h, encoding="utf-8"); print("OK ifd", dst, len(h), "bytes")
if __name__ == "__main__":
    main()
