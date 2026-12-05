#!/usr/bin/env python3
"""v52 · v51 (nivel XXI + carabina Ma. 1909) + laboratorio LAB50 y campamento corregido. No reemplaza a v51.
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
    dst.write_text(h, encoding="utf-8"); print("OK v52", dst, len(h), "bytes")
if __name__ == "__main__":
    main()
