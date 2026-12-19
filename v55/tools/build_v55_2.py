#!/usr/bin/env python3
"""v55.2 · AETHRION 3D FORGE sobre el nivel 17 (Golfo de Hierro).

Parte de la v55.1 tal cual (MRAE + nivel 2 + enemigos + consola + FORGE)
y le suma, antes de </body>, la capa aditiva v55/src/x_forge17_v552.js:
kits FORGE nuevos y detalles colocados en el nivel 17, más el kit del
camión mkTruck13 y el detalle de las cajas de munición (crate17).
No modifica v39-v42 ni v50-v55: v55.1 y anteriores quedan intactas.

Uso: python3 v55/tools/build_v55_2.py [salida.html]
"""
import importlib.util, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FORGE17 = ROOT / "v55" / "src" / "x_forge17_v552.js"


def main():
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "Sombras_sobre_el_Nilo_1909_v55.2.html"
    spec = importlib.util.spec_from_file_location("b551", ROOT / "v55" / "tools" / "build_v55_1.py")
    b = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(b)
    argv = sys.argv
    sys.argv = [argv[0], str(dst)]
    try:
        b.main()
    finally:
        sys.argv = argv
    h = dst.read_text(encoding="utf-8").replace("v55.1 Edición Aethrion", "v55.2 Edición Aethrion", 1)
    if "</body>" not in h:
        sys.exit("la v55.1 no tiene </body>: no se puede inyectar")
    code = FORGE17.read_text(encoding="utf-8").replace("</script>", "<\\/script>")
    i = h.rfind("</body>")
    h = h[:i] + "<script>\n/* ===== v55.2 · x_forge17_v552 · AETHRION 3D FORGE en el nivel 17 ===== */\n" + code + "\n</script>\n" + h[i:]
    dst.write_text(h, encoding="utf-8")
    tmp = dst.with_suffix(".tmp.html")
    if tmp.exists():
        tmp.unlink()
    print("OK v55.2", dst, len(h), "bytes")


if __name__ == "__main__":
    main()
