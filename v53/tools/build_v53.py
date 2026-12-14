#!/usr/bin/env python3
"""v53 · Fiordo de los Condenados: colisiones, arquitectura, utilería y
servidores del cañón Flak de Kaltfjord.

Parte de la v52 tal cual y le suma, antes de </body>, la capa aditiva
v53/src/x_fiordo_v53.js. No modifica v39, v40, v41, v42 ni v50-v52.

Uso: python3 v53/tools/build_v53.py [salida.html]
"""
import importlib.util, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MOD = ROOT / "v53" / "src" / "x_fiordo_v53.js"


def main():
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "Sombras_sobre_el_Nilo_1909_v53.html"
    spec = importlib.util.spec_from_file_location("b52", ROOT / "v52" / "tools" / "build_v52.py")
    b52 = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(b52)
    argv = sys.argv
    sys.argv = [argv[0], str(dst)]
    try:
        b52.main()
    finally:
        sys.argv = argv
    h = dst.read_text(encoding="utf-8").replace("v52 Edición Aethrion", "v53 Edición Aethrion", 1)
    if "</body>" not in h:
        sys.exit("la v52 no tiene </body>: no se puede inyectar")
    code = MOD.read_text(encoding="utf-8").replace("</script>", "<\\/script>")
    i = h.rfind("</body>")
    h = h[:i] + "<script>\n/* ===== v53 · x_fiordo_v53 · fiordo: colisiones, arquitectura, utilería y servidores del Flak ===== */\n" + code + "\n</script>\n" + h[i:]
    dst.write_text(h, encoding="utf-8")
    print("OK v53", dst, len(h), "bytes")


if __name__ == "__main__":
    main()
