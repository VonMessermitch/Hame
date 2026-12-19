#!/usr/bin/env python3
"""v55 · MRAE — Master Rigging & Animation Engineer.

Parte de la v54 tal cual y suma, antes de </body>, dos capas aditivas:
  1) v55mrae/mrae_skeleton_anim.js — recurso independiente de esqueleto y
     animación (window.MRAE), sin dependencias del juego.
  2) v55/src/x_mrae_v55.js — integración en el juego (manos modeladas,
     mkSoldier, NPC, guarnición, dotación MG, primera persona MG, runtime).
  3) v55/src/x_console_v55.js — consola del motor estilo MOHAA/CoD1
     (comandos, cvars, binds, cámara libre, capturas y verificación MRAE).
No modifica v39-v42 ni v50-v54.

Uso: python3 v55/tools/build_v55.py [salida.html]
"""
import importlib.util, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CORE = ROOT / "v55mrae" / "mrae_skeleton_anim.js"
GLUE = ROOT / "v55" / "src" / "x_mrae_v55.js"
CONSOLE = ROOT / "v55" / "src" / "x_console_v55.js"
NIVEL2 = ROOT / "v55" / "src" / "x_nivel2_v55.js"
ENEMIGOS = ROOT / "v55" / "src" / "x_enemigos_v55.js"


def script_tag(path, label):
    code = path.read_text(encoding="utf-8").replace("</script>", "<\\/script>")
    return (
        "<script>\n/* ===== %s ===== */\n" % label
        + code
        + "\n</script>\n"
    )


def main():
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "Sombras_sobre_el_Nilo_1909_v55.html"
    spec = importlib.util.spec_from_file_location("b54", ROOT / "v54" / "tools" / "build_v54.py")
    b54 = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(b54)
    argv = sys.argv
    sys.argv = [argv[0], str(dst)]
    try:
        b54.main()
    finally:
        sys.argv = argv
    h = dst.read_text(encoding="utf-8").replace("v54 Edición Aethrion", "v55 Edición Aethrion", 1)
    if "</body>" not in h:
        sys.exit("la v54 no tiene </body>: no se puede inyectar")
    inject = (
        script_tag(CORE, "v55mrae · mrae_skeleton_anim · recurso de esqueleto y animación")
        + script_tag(GLUE, "v55 · x_mrae_v55 · integración MRAE en el juego")
        + script_tag(NIVEL2, "v55 · x_nivel2_v55 · mejora del entorno del nivel 2")
        + script_tag(ENEMIGOS, "v55 · x_enemigos_v55 · mejora aditiva de enemigos (agente C)")
        + script_tag(CONSOLE, "v55 · x_console_v55 · consola del motor estilo MOHAA/CoD1")
    )
    i = h.rfind("</body>")
    h = h[:i] + inject + h[i:]
    dst.write_text(h, encoding="utf-8")
    tmp = dst.with_suffix(".tmp.html")
    if tmp.exists():
        tmp.unlink()
    print("OK v55", dst, len(h), "bytes")


if __name__ == "__main__":
    main()
