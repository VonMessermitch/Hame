#!/usr/bin/env python3
"""XXI · versión de prueba con SOLO el nivel XXI «Operación Las Dos Lunas» sobre el motor v51.
No borra código (el nivel usa soldados, armas, vehículos, IA y cielo del motor completo): filtra el menú
con CSS y arranca directo en el nivel XXI. Quita las voces de la campaña de Veyrn y del campamento (no se usan).
Uso: python3 v51/tools/build_xxi.py [salida.html]"""
import importlib.util, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("b50", ROOT/"v50"/"tools"/"build_v50.py"); b50 = importlib.util.module_from_spec(spec); spec.loader.exec_module(b50)
MENU = r"""
(function(){'use strict';const $e=id=>document.getElementById(id);
 function setup(){const L=$e('codL');if(!L)return false;
  if(!$e('xxiCss')){const st=document.createElement('style');st.id='xxiCss';
   st.textContent='#cmList>*:not([data-vs51]){display:none!important}#cod #codL .cb[data-p="cont"],#cbBF50,#cbVC,#codL .cb:not([data-p]){display:none!important}';document.head.appendChild(st)}
  for(const b of L.querySelectorAll('.cb')){const t=b.textContent||'';if(/battlefield|editor|campamento/i.test(t))b.style.setProperty('display','none','important')}
  const cont=L.querySelector('.cb[data-p="cont"]');if(cont)cont.style.setProperty('display','none','important');
  const t2=L.querySelector('.t2');if(t2)t2.textContent='VERSIÓN DE PRUEBA · NIVEL XXI · LAS DOS LUNAS';
  try{document.title='Aethrion · Nivel XXI · Operación Las Dos Lunas'}catch(e){}
  return true}
 let n=0;const iv=setInterval(()=>{const ok=setup();if(ok&&window.VARESK_MENU51&&window.codShow){try{codShow('cpL');VARESK_MENU51.pick()}catch(e){}}if((ok&&$e('cmList')&&$e('cmList').querySelector('[data-vs51]'))||++n>120)clearInterval(iv)},250);
})();
"""
def main():
    html = b50.SRC.read_text(encoding="utf-8")
    mods = list(b50.MODULES)
    code = "\n".join("/* ==== v50/src/%s ==== */\n" % m + (ROOT/"v50"/"src"/m).read_text(encoding="utf-8") for m in mods)
    code += "\n/* ==== v51/src/varesk_menu_v51.js ==== */\n" + (ROOT/"v51"/"src"/"varesk_menu_v51.js").read_text(encoding="utf-8")
    vx = ROOT/"v52"/"data"/"voces_x21_v52.js"
    if vx.exists():
        code += "\n/* ==== v52/data/voces_x21_v52.js (voces del nivel XXI) ==== */\n" + vx.read_text(encoding="utf-8")
    xi = ROOT/"v52"/"src"/"x21_ia_v52.js"
    if xi.exists():
        code += "\n/* ==== v52/src/x21_ia_v52.js (IA de combate, flujo y audio del nivel XXI) ==== */\n" + xi.read_text(encoding="utf-8")
    xc = ROOT/"v52"/"src"/"x21_cielo_v52.js"
    if xc.exists():
        code += "\n/* ==== v52/src/x21_cielo_v52.js (guerra aérea sobre Varesk) ==== */\n" + xc.read_text(encoding="utf-8")
    code += "\n/* ==== nivel XXI solo ==== */\n" + MENU
    code = code.replace("</script>", "<\\/script>")
    html = re.sub(r"(pitch=clamp\([^;]{0,60}?),-\.25,1\.1\)", r"\1,-1.2,1.1)", html)
    html = html.replace("pitch=clamp(pitch,-.4,1.25)", "pitch=clamp(pitch,-1.2,1.25)").replace("Math.min(-.25,pitch)", "Math.min(-1.2,pitch)")
    i = html.rfind("</body>")
    out = html[:i] + "<script>\n/* ===== Aethrion · versión de prueba del nivel XXI ===== */\n" + code + "\n</script>\n" + html[i:]
    out = out.replace("<title>Sombras sobre el Nilo 1909 · V.GAI.1.0", "<title>Aethrion · Nivel XXI · Las Dos Lunas", 1)
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT/"Aethrion_XXI_Las_Dos_Lunas.html"
    dst.write_text(out, encoding="utf-8"); print("OK", dst, len(out), "bytes")
if __name__ == "__main__":
    main()
