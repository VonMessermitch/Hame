#!/usr/bin/env python3
"""v51 · v50 + nivel XXI (Las Dos Lunas, ya incluido en la base V.GAI) visible en el menú.
No reemplaza a la v50. Uso: python3 v51/tools/build_v51.py [salida.html]"""
import importlib.util, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("b50", ROOT/"v50"/"tools"/"build_v50.py"); b50 = importlib.util.module_from_spec(spec); spec.loader.exec_module(b50)
def main():
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT/"Sombras_sobre_el_Nilo_1909_v51.html"
    tmp = dst.with_suffix(".tmp.html")
    sys.argv = [sys.argv[0], str(tmp)]
    b50.main()
    html = tmp.read_text(encoding="utf-8"); tmp.unlink()
    extra = (ROOT/"v51"/"src"/"varesk_menu_v51.js").read_text(encoding="utf-8").replace("</script>", "<\\/script>")
    i = html.rfind("</body>")
    html = html[:i] + "<script>\n/* ===== v51 · nivel XXI en el menú ===== */\n" + extra + "\n</script>\n" + html[i:]
    html = html.replace("v50 Edición Aethrion", "v51 Edición Aethrion", 1)
    dst.write_text(html, encoding="utf-8"); print("OK", dst, len(html), "bytes")
if __name__ == "__main__":
    main()
