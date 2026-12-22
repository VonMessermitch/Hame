#!/usr/bin/env python3
"""Operación Koruna IV · «El Reino bajo la Corona» (nivel 22). Genera Aethrion_Koruna_IV.html.
Base = V.GAI + módulos v50 + menú v51 (sólo scroll táctil) + módulos kd/src en orden:
kd_datos -> kd_mundo -> kd_escuadra (Agente B) -> kd_criaturas (Agente B) -> kd_mision.
No incluye el código del nivel XXI (voces, IA, cielo): el mapa del XXI no se construye si nadie llama startLevel21.
Uso: python3 kd/tools/build_kd.py [salida.html]"""
import importlib.util, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("b50", ROOT/"v50"/"tools"/"build_v50.py"); b50 = importlib.util.module_from_spec(spec); spec.loader.exec_module(b50)
MODS = ["kd_datos.js", "kd_orun_arq.js", "kd_casco.js", "kd_uniforme.js", "kd_modelos.js", "kd_personajes.js", "kd_bestias.js", "kd_mundo.js", "kd_escuadra.js", "kd_criaturas.js", "kd_mision.js", "kd_botin.js", "kd_escrituras_data.js", "kd_codice.js"]
MENU = r"""
(function(){'use strict';const $e=id=>document.getElementById(id);
 function pick(){const sel=$e('lvsel'),list=$e('cmList');if(!sel||!list)return;sel.value='22';sel.dispatchEvent(new Event('change'));
  for(const b of list.querySelectorAll('button'))b.classList.toggle('on',b.dataset.v==='22');
  const bx=$e('cmB');if(bx){const t=bx.querySelector('.bt'),l=bx.querySelector('.bl'),x=bx.querySelector('.bx');if(t)t.textContent='Operación Koruna IV · El Reino bajo la Corona';if(l)l.textContent='Macizo de Kor-Draun · Cordillera de las Cuatro Coronas · 1922';if(x)x.textContent='Sección de Exploración Especial n.º 4, 1.º Alpino «Águilas de Koruna». Entrar en el Reino de Orun, recuperar el Corazón y escapar. El silencio es tu mejor arma: lo que duerme abajo oye las vibraciones.'}}
 function fix(){const list=$e('cmList'),sel=$e('lvsel');if(!list||!sel)return;if(list.querySelector('[data-kd]'))return;if(!list.querySelector('.g'))return;
  const h=document.createElement('div');h.className='g';h.dataset.kd='h';h.textContent='OPERACIÓN KORUNA IV · KOR-DRAUN 1922';list.appendChild(h);
  const b=document.createElement('button');b.dataset.v='22';b.dataset.kd='b';b.textContent='XXII · Operación Koruna IV · El Reino bajo la Corona';b.onclick=pick;list.appendChild(b)}
 function setup(){const L=$e('codL');if(!L)return false;
  if(!$e('kdCss')){const st=document.createElement('style');st.id='kdCss';
   st.textContent='#cmList>*:not([data-kd]){display:none!important}#cod #codL .cb[data-p="cont"],#cbBF50,#cbVC,#codL .cb:not([data-p]){display:none!important}';document.head.appendChild(st)}
  for(const b of L.querySelectorAll('.cb')){const t=b.textContent||'';if(/battlefield|editor|campamento/i.test(t))b.style.setProperty('display','none','important')}
  const t2=L.querySelector('.t2');if(t2)t2.textContent='OPERACIÓN KORUNA IV · EL REINO BAJO LA CORONA';
  try{document.title='Aethrion · Operación Koruna IV'}catch(e){}
  const list=$e('cmList');if(list&&!list._kd){list._kd=1;try{new MutationObserver(fix).observe(list,{childList:true})}catch(e){}}
  fix();return true}
 let n=0,shown=0;const iv=setInterval(()=>{const ok=setup();if(ok&&window.codShow&&!shown){shown=1;try{codShow('cpL')}catch(e){}}if(ok&&shown&&$e('cmList')&&$e('cmList').querySelector('[data-kd]')){try{pick();const t1=document.querySelector('#codL .t1');if(t1)t1.innerHTML='OPERACIÓN<br>KORUNA IV'}catch(e){}clearInterval(iv)}if(++n>120)clearInterval(iv)},250);
 window.KD_MENU={pick,fix};
})();
"""
def gen_data():
    """Genera kd/src/kd_escrituras_data.js a partir de assets/lore/escrituras.json (única fuente de los textos del Códice)."""
    esc = (ROOT/"assets"/"lore"/"escrituras.json").read_text(encoding="utf-8")
    (ROOT/"kd"/"src"/"kd_escrituras_data.js").write_text("/* GENERADO por kd/tools/build_kd.py desde assets/lore/escrituras.json: no editar a mano */\nwindow.KD_ESCRITURAS = " + esc.strip() + ";\n", encoding="utf-8")
def main():
    html = b50.SRC.read_text(encoding="utf-8")
    code = "\n".join("/* ==== v50/src/%s ==== */\n" % m + (ROOT/"v50"/"src"/m).read_text(encoding="utf-8") for m in b50.MODULES)
    code += "\n/* ==== v51/src/varesk_menu_v51.js (scroll táctil) ==== */\n" + (ROOT/"v51"/"src"/"varesk_menu_v51.js").read_text(encoding="utf-8")
    code += "\n/* ==== menú: sólo Koruna IV ==== */\n" + MENU.replace("</script>", "<\\/script>")
    # oculta el botón XXI que agrega el módulo v51
    code += "\n(function(){const s=document.createElement('style');s.textContent='[data-vs51]{display:none!important}';document.head.appendChild(s)})();\n"
    gen_data()
    for m in MODS:
        f = ROOT/"kd"/"src"/m
        if f.exists():
            code += "\n/* ==== kd/src/%s ==== */\n" % m + f.read_text(encoding="utf-8")
        else:
            print("AVISO: falta kd/src/%s (se omite)" % m)
            code += "\n;try{console.warn('[KD] módulo ausente: %s')}catch(e){}\n" % m
    code = code.replace("</script>", "<\\/script>")
    html = re.sub(r"(pitch=clamp\([^;]{0,60}?),-\.25,1\.1\)", r"\1,-1.2,1.1)", html)
    html = html.replace("pitch=clamp(pitch,-.4,1.25)", "pitch=clamp(pitch,-1.2,1.25)").replace("Math.min(-.25,pitch)", "Math.min(-1.2,pitch)")
    i = html.rfind("</body>")
    out = html[:i] + "<script>\n/* ===== Aethrion · Operación Koruna IV ===== */\n" + code + "\n</script>\n" + html[i:]
    out = out.replace("<title>Sombras sobre el Nilo 1909 · V.GAI.1.0", "<title>Aethrion · Operación Koruna IV", 1)
    dst = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT/"Aethrion_Koruna_IV.html"
    dst.write_text(out, encoding="utf-8"); print("OK", dst, len(out.encode()), "bytes")
if __name__ == "__main__":
    main()
