#!/usr/bin/env python3
"""v55.1 · AETHRION 3D FORGE.

Parte de la v55 tal cual (MRAE + nivel 2 + enemigos + consola) y le suma,
antes de </body>, la capa aditiva v55/src/x_forge_v551.js: modelado
Medium Poly procedural sobre los constructores que comparten todos los
niveles (soldados, enemigos, armas, vehículos) y piezas nuevas de
arquitectura/utilería en el catálogo PIEZAS50.
No modifica v39-v42 ni v50-v55.

Uso: python3 v55/tools/build_v55_1.py [salida.html]
"""
import importlib.util, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FORGE = ROOT / "v55" / "src" / "x_forge_v551.js"


def main():
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "Sombras_sobre_el_Nilo_1909_v55.1.html"
    spec = importlib.util.spec_from_file_location("b55", ROOT / "v55" / "tools" / "build_v55.py")
    b55 = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(b55)
    argv = sys.argv
    sys.argv = [argv[0], str(dst)]
    try:
        b55.main()
    finally:
        sys.argv = argv
    h = dst.read_text(encoding="utf-8").replace("v55 Edición Aethrion", "v55.1 Edición Aethrion", 1)
    if "</body>" not in h:
        sys.exit("la v55 no tiene </body>: no se puede inyectar")
    code = FORGE.read_text(encoding="utf-8").replace("</script>", "<\\/script>")
    i = h.rfind("</body>")
    h = h[:i] + "<script>\n/* ===== v55.1 · x_forge_v551 · AETHRION 3D FORGE ===== */\n" + code + "\n</script>\n" + h[i:]
    dst.write_text(h, encoding="utf-8")
    tmp = dst.with_suffix(".tmp.html")
    if tmp.exists():
        tmp.unlink()
    print("OK v55.1", dst, len(h), "bytes")


if __name__ == "__main__":
    main()
