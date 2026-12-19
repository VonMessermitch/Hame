#!/usr/bin/env python3
"""v55.3 · AETHRION 3D FORGE v2 sobre el nivel 17 (Golfo de Hierro).

Parte de la v55.1 tal cual (MRAE + nivel 2 + enemigos + consola + FORGE v55.1)
y le suma, antes de </body>:
  1. recursos/forge/forge_kit.js  · catálogo FORGEKIT de 13 kits reutilizables
     (mejorados + nuevos) con piezas registrables en PIEZAS50.
  2. v55/src/x_forge17_v553.js    · capa del nivel 17: registra las piezas en
     PIEZAS50, las coloca en ubicaciones coherentes con el mapa, cuelga la
     caja de munición de crate17 y el kit de mkTruck13, y agrega selfTest/
     audit + comandos forge17/forge17test/forge17kits.
No modifica v39-v42 ni v50-v55.2: v55.1 y v55.2 quedan intactas.

Uso: python3 v55/tools/build_v55_3.py [salida.html]
"""
import importlib.util, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
KIT = ROOT / "recursos" / "forge" / "forge_kit.js"
FORGE17 = ROOT / "v55" / "src" / "x_forge17_v553.js"


def main():
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "Sombras_sobre_el_Nilo_1909_v55.3.html"
    spec = importlib.util.spec_from_file_location("b551", ROOT / "v55" / "tools" / "build_v55_1.py")
    b = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(b)
    argv = sys.argv
    sys.argv = [argv[0], str(dst)]
    try:
        b.main()
    finally:
        sys.argv = argv
    h = dst.read_text(encoding="utf-8").replace("v55.1 Edición Aethrion", "v55.3 Edición Aethrion", 1)
    if "</body>" not in h:
        sys.exit("la v55.1 no tiene </body>: no se puede inyectar")
    kit = KIT.read_text(encoding="utf-8").replace("</script>", "<\\/script>")
    code = FORGE17.read_text(encoding="utf-8").replace("</script>", "<\\/script>")
    i = h.rfind("</body>")
    inj = ("<script>\n/* ===== recursos/forge/forge_kit.js · FORGEKIT (catálogo de kits reutilizables) ===== */\n" + kit +
           "\n</script>\n<script>\n/* ===== v55.3 · x_forge17_v553 · AETHRION 3D FORGE v2 en el nivel 17 ===== */\n" + code + "\n</script>\n")
    h = h[:i] + inj + h[i:]
    dst.write_text(h, encoding="utf-8")
    tmp = dst.with_suffix(".tmp.html")
    if tmp.exists():
        tmp.unlink()
    print("OK v55.3", dst, len(h), "bytes")


if __name__ == "__main__":
    main()
