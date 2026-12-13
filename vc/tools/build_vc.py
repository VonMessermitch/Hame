#!/usr/bin/env python3
"""V.C.1.0 · edición liviana: Campamento Tokovsky + Modo Battlefield.
Toma los mismos módulos que la v50 pero:
  - no incluye las voces de la campaña de Veyrn (v50/data/voces_v50.js, ~2,5 MB);
  - recomprime las voces de Eisenmark a mp3 mono 32 kbps / 22,05 kHz (ambiente a 48 kbps);
  - agrega vc/src/vc_menu.js (menú filtrado al campamento y Battlefield).
Uso: python3 vc/tools/build_vc.py [salida.html]   (requiere ffmpeg)"""
import base64, re, subprocess, sys, importlib.util
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("b50", ROOT/"v50"/"tools"/"build_v50.py"); b50 = importlib.util.module_from_spec(spec); spec.loader.exec_module(b50)
def recode(b64, kbps, rate):
    raw = base64.b64decode(b64)
    out = subprocess.run(["ffmpeg","-nostdin","-loglevel","error","-i","pipe:0","-ac","1","-ar",str(rate),"-b:a",f"{kbps}k","-f","mp3","pipe:1"], input=raw, capture_output=True, check=True).stdout
    return base64.b64encode(out).decode() if out and len(out) < len(raw) else b64
def voces_eis():
    s = (ROOT/"v50"/"data"/"voces_eis_v50.js").read_text(encoding="utf-8")
    cut = s.find("window.EISBANK50")
    def sub(kbps, rate):
        return lambda m: '"%s":"%s"' % (m.group(1), recode(m.group(2), kbps, rate))
    pat = re.compile(r'"([\w-]+)":"([A-Za-z0-9+/=]{200,})"')
    a = pat.sub(sub(32, 22050), s[:cut]) if cut > 0 else pat.sub(sub(32, 22050), s)
    b = pat.sub(sub(48, 22050), s[cut:]) if cut > 0 else ""
    return a + b
def main():
    html = b50.SRC.read_text(encoding="utf-8")
    mods = list(b50.MODULES)
    code = voces_eis() + "\n" + "\n".join("/* ==== v50/src/%s ==== */\n" % m + (ROOT/"v50"/"src"/m).read_text(encoding="utf-8") for m in mods)
    code += "\n/* ==== vc/src/vc_menu.js ==== */\n" + (ROOT/"vc"/"src"/"vc_menu.js").read_text(encoding="utf-8")
    code = code.replace("</script>", "<\\/script>")
    html = re.sub(r"(pitch=clamp\([^;]{0,60}?),-\.25,1\.1\)", r"\1,-1.2,1.1)", html)
    html = html.replace("pitch=clamp(pitch,-.4,1.25)", "pitch=clamp(pitch,-1.2,1.25)").replace("Math.min(-.25,pitch)", "Math.min(-1.2,pitch)")
    i = html.rfind("</body>")
    out = html[:i] + "<script>\n/* ===== V.C.1.0 · Campamento Tokovsky + Modo Battlefield ===== */\n" + code + "\n</script>\n" + html[i:]
    out = out.replace("<title>Sombras sobre el Nilo 1909 · V.GAI.1.0", "<title>Aethrion · V.C.1.0 · Campamento Tokovsky + Battlefield", 1)
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT/"Aethrion_VC_1.0_Campamento_Battlefield.html"
    dst.write_text(out, encoding="utf-8"); print("OK", dst, len(out), "bytes")
if __name__ == "__main__":
    main()
