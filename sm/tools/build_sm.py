#!/usr/bin/env python3
"""«El Último Bastión de Sarmiento» (nivel 23) · Genera Aethrion_Sarmiento_1899.html.
Base = V.GAI + módulos v50 + menú v51 (scroll táctil) + recursos reutilizables + sm/src en orden.
Uso: python3 sm/tools/build_sm.py [salida.html]"""
import importlib.util, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("b50", ROOT/"v50"/"tools"/"build_v50.py"); b50 = importlib.util.module_from_spec(spec); spec.loader.exec_module(b50)
# recursos reutilizables (también sirven para otros modos) + módulos del nivel, en orden de carga
RECURSOS = ["recursos/fortificaciones/fort_kit.js", "recursos/uniformes/uniformes_aethrion.js", "recursos/armas/mg08_dotacion.js"]
MODS = ["sm_datos.js", "sm_mundo.js", "sm_tropas.js", "sm_dragones.js", "sm_canon.js", "sm_mision.js", "sm_zarmentis.js", "sm_asedio.js"]
ALL = RECURSOS + ["sm/src/" + m for m in MODS]
MENU = r"""
(function(){'use strict';const $e=id=>document.getElementById(id);
 function setup(){const L=$e('codL');if(!L)return false;
  if(!$e('smCss')){const st=document.createElement('style');st.id='smCss';st.textContent='#cmList>*:not([data-sm]){display:none!important}#cbBF50,#cbVC{display:none!important}';document.head.appendChild(st)}
  const t2=L.querySelector('.t2');if(t2)t2.textContent='MISIÓN ESPECIAL · EL ÚLTIMO BASTIÓN DE SARMIENTO · 1899';
  try{document.title='Aethrion · El Último Bastión de Sarmiento'}catch(e){}
  const list=$e('cmList');if(list&&!list.querySelector('[data-sm]')&&list.querySelector('.g')){const h=document.createElement('div');h.className='g';h.dataset.sm='h';h.textContent='MISIÓN ESPECIAL · GENERAL SARMIENTO 1899';list.appendChild(h);
   const b=document.createElement('button');b.dataset.v='23';b.dataset.sm='b';b.textContent='XXIII · El Último Bastión de Sarmiento';b.onclick=function(){const s=$e('lvsel');if(s){s.value='23';s.dispatchEvent(new Event('change'))}};list.appendChild(b)}
  return true}
 let n=0;const iv=setInterval(()=>{if(setup()&&$e('cmList')&&$e('cmList').querySelector('[data-sm]'))clearInterval(iv);if(++n>120)clearInterval(iv)},250);
})();
"""
def main():
    html = b50.SRC.read_text(encoding="utf-8")
    code = "\n".join("/* ==== v50/src/%s ==== */\n" % m + (ROOT/"v50"/"src"/m).read_text(encoding="utf-8") for m in b50.MODULES)
    code += "\n/* ==== v51/src/varesk_menu_v51.js (scroll táctil) ==== */\n" + (ROOT/"v51"/"src"/"varesk_menu_v51.js").read_text(encoding="utf-8")
    code += "\n/* ==== menú: sólo Sarmiento ==== */\n" + MENU
    code += "\n(function(){const s=document.createElement('style');s.textContent='[data-vs51]{display:none!important}';document.head.appendChild(s)})();\n"
    for rel in ALL:
        f = ROOT/rel
        if f.exists(): code += "\n/* ==== %s ==== */\n" % rel + f.read_text(encoding="utf-8")
        else:
            print("AVISO: falta %s (se omite)" % rel); code += "\n;try{console.warn('[SM] módulo ausente: %s')}catch(e){}\n" % rel
    code = code.replace("</script>", "<\\/script>")
    html = re.sub(r"(pitch=clamp\([^;]{0,60}?),-\.25,1\.1\)", r"\1,-1.2,1.1)", html)
    html = html.replace("pitch=clamp(pitch,-.4,1.25)", "pitch=clamp(pitch,-1.2,1.25)").replace("Math.min(-.25,pitch)", "Math.min(-1.2,pitch)")
    i = html.rfind("</body>")
    out = html[:i] + "<script>\n/* ===== Aethrion · El Último Bastión de Sarmiento ===== */\n" + code + "\n</script>\n" + html[i:]
    out = out.replace("<title>Sombras sobre el Nilo 1909 · V.GAI.1.0", "<title>Aethrion · El Último Bastión de Sarmiento", 1)
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT/"Aethrion_Sarmiento_1899.html"
    dst.write_text(out, encoding="utf-8"); print("OK", dst, len(out.encode()), "bytes")
if __name__ == "__main__":
    main()
