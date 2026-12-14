#!/usr/bin/env python3
"""v54 · Fiordo de los Condenados: dotación de la MG-15 y marinos de
Zheng-Hua en sus embarcaciones.

Parte de la v53 tal cual y le suma, antes de </body>, la capa aditiva
v54/src/x_fiordo_v54.js. No modifica v39-v42 ni v50-v53.

Uso: python3 v54/tools/build_v54.py [salida.html]
"""
import importlib.util, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MOD = ROOT / "v54" / "src" / "x_fiordo_v54.js"


def main():
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "Sombras_sobre_el_Nilo_1909_v54.html"
    spec = importlib.util.spec_from_file_location("b53", ROOT / "v53" / "tools" / "build_v53.py")
    b53 = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(b53)
    argv = sys.argv
    sys.argv = [argv[0], str(dst)]
    try:
        b53.main()
    finally:
        sys.argv = argv
    h = dst.read_text(encoding="utf-8").replace("v53 Edición Aethrion", "v54 Edición Aethrion", 1)
    if "</body>" not in h:
        sys.exit("la v53 no tiene </body>: no se puede inyectar")
    code = MOD.read_text(encoding="utf-8").replace("</script>", "<\\/script>")
    i = h.rfind("</body>")
    h = h[:i] + "<script>\n/* ===== v54 · x_fiordo_v54 · MG-15 y marinos de Zheng-Hua ===== */\n" + code + "\n</script>\n" + h[i:]
    dst.write_text(h, encoding="utf-8")
    tmp = dst.with_suffix(".tmp.html")
    if tmp.exists():
        tmp.unlink()
    print("OK v54", dst, len(h), "bytes")


if __name__ == "__main__":
    main()
