#!/usr/bin/env python3
"""Aethrion · Operation Black Sky. Genera Aethrion_Black_Sky.html.
Base = lógica de v51/tools/build_xxi.py (V.GAI + módulos v50 + menú v51 + voces/IA/cielo del nivel XXI, con el
menú filtrado a la versión XXI) + los módulos bs/src/*.js al final, en el orden de MODULES.
Antes: python3 vGAI/tools/build_vgai.py (si se tocó el nivel XXI).
Uso: python3 bs/tools/build_bs.py [salida.html]"""
import importlib.util, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
def load(path, name):
    spec = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
bxxi = load(ROOT/"v51"/"tools"/"build_xxi.py", "bxxi")   # trae b50 y el MENU del XXI
b50 = bxxi.b50
# orden: autoridad (funciones puras) -> botín -> bots -> zepelín/salto -> partida y menú
MODULES = ["bs_auth.js", "bs_loot.js", "bs_bots.js", "bs_zep.js", "bs_fractura.js", "bs_map18.js", "bs_aufer.js", "bs_extract.js", "bs_match.js"]
def main():
    html = b50.SRC.read_text(encoding="utf-8")
    code = "\n".join("/* ==== v50/src/%s ==== */\n" % m + (ROOT/"v50"/"src"/m).read_text(encoding="utf-8") for m in b50.MODULES)
    code += "\n/* ==== v51/src/varesk_menu_v51.js ==== */\n" + (ROOT/"v51"/"src"/"varesk_menu_v51.js").read_text(encoding="utf-8")
    for rel, tag in (("v52/data/voces_x21_v52.js", "voces del nivel XXI"), ("v52/src/x21_ia_v52.js", "IA de combate, flujo y audio del nivel XXI"), ("v52/src/x21_cielo_v52.js", "guerra aérea sobre Varesk")):
        f = ROOT/rel
        if f.exists(): code += "\n/* ==== %s (%s) ==== */\n" % (rel, tag) + f.read_text(encoding="utf-8")
    code += "\n/* ==== menú: sólo XXI + Black Sky ==== */\n" + bxxi.MENU
    for m in MODULES:
        f = ROOT/"bs"/"src"/m
        if f.exists(): code += "\n/* ==== bs/src/%s ==== */\n" % m + f.read_text(encoding="utf-8")
    code = code.replace("</script>", "<\\/script>")
    html = re.sub(r"(pitch=clamp\([^;]{0,60}?),-\.25,1\.1\)", r"\1,-1.2,1.1)", html)
    html = html.replace("pitch=clamp(pitch,-.4,1.25)", "pitch=clamp(pitch,-1.2,1.25)").replace("Math.min(-.25,pitch)", "Math.min(-1.2,pitch)")
    i = html.rfind("</body>")
    out = html[:i] + "<script>\n/* ===== Aethrion · Operation Black Sky ===== */\n" + code + "\n</script>\n" + html[i:]
    out = out.replace("<title>Sombras sobre el Nilo 1909 · V.GAI.1.0", "<title>Aethrion · Operation Black Sky", 1)
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT/"Aethrion_Black_Sky.html"
    dst.write_text(out, encoding="utf-8"); print("OK", dst, len(out), "bytes")
if __name__ == "__main__":
    main()
