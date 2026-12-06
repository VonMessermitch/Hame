#!/usr/bin/env python3
"""v52 · v51 (nivel XXI + carabina Ma. 1909) + laboratorio LAB50 y campamento corregido + nivel XXI rediseñado
(mapa fiel al plano, beats cinematográficos, voces x21). No reemplaza a v51.
Uso: python3 v52/tools/build_v52.py [salida.html]"""
import importlib.util, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("b51", ROOT/"v51"/"tools"/"build_v51.py"); b51 = importlib.util.module_from_spec(spec); spec.loader.exec_module(b51)
def main():
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT/"Sombras_sobre_el_Nilo_1909_v52.html"
    sys.argv = [sys.argv[0], str(dst)]
    b51.main()
    h = dst.read_text(encoding="utf-8").replace("v51 Edición Aethrion", "v52 Edición Aethrion", 1)
    # voces del nivel XXI (Kokoro): se suman a VOZ40 después del menú del XXI
    vx = ROOT/"v52"/"data"/"voces_x21_v52.js"
    if vx.exists():
        i = h.rfind("</body>")
        h = h[:i] + "<script>\n/* ===== v52 · voces del nivel XXI ===== */\n" + vx.read_text(encoding="utf-8").replace("</script>", "<\\/script>") + "\n</script>\n" + h[i:]
    # IA de combate / flujo / audio del nivel XXI (después de los módulos existentes y de las voces)
    xi = ROOT/"v52"/"src"/"x21_ia_v52.js"
    if xi.exists():
        i = h.rfind("</body>")
        h = h[:i] + "<script>\n/* ===== v52 · x21_ia_v52 · IA de combate, flujo y audio del nivel XXI ===== */\n" + xi.read_text(encoding="utf-8").replace("</script>", "<\\/script>") + "\n</script>\n" + h[i:]
    xc = ROOT/"v52"/"src"/"x21_cielo_v52.js"
    if xc.exists():
        i = h.rfind("</body>")
        h = h[:i] + "<script>\n/* ===== v52 · x21_cielo_v52 · guerra aérea sobre Varesk ===== */\n" + xc.read_text(encoding="utf-8").replace("</script>", "<\\/script>") + "\n</script>\n" + h[i:]
    dst.write_text(h, encoding="utf-8"); print("OK v52", dst, len(h), "bytes")
if __name__ == "__main__":
    main()
