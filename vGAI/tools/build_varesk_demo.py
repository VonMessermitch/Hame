#!/usr/bin/env python3
"""
Genera las ediciones autónomas de «Operación Las Dos Lunas — El Último Muelle»
(nivel XXI de Aethrion 1922, puerto de Varesk):

  * Las_Dos_Lunas_Varesk_v9.1.html  -> versión v. 9.1 (sólo el mapa de Varesk)
  * Las_Dos_Lunas_Varesk_Demo.html  -> demo jugable de la misma misión

Ambas son un HTML único con el motor V.GAI.1.0 completo, el menú reducido a la
misión de Varesk y una carpeta distribuible propia.

Entrada: Sombras_sobre_el_Nilo_1909_V.GAI.1.0.html (ya construido).
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "Sombras_sobre_el_Nilo_1909_V.GAI.1.0.html"

V91_FILE = "Las_Dos_Lunas_Varesk_v9.1.html"
V91_DIR = ROOT / "varesk_v91"
DEMO_FILE = "Las_Dos_Lunas_Varesk_Demo.html"
DEMO_DIR = ROOT / "varesk_demo"

OLD_TITLE = "<title>Sombras sobre el Nilo 1909 · V.GAI.1.0</title>"


def page(label: str, version: str, headline: str, kicker: str) -> str:
    """HTML a inyectar antes de </body>: menú, badge y ajustes de la edición."""
    return f"""
<!-- ==================== EDICIÓN VARESK · {label} ==================== -->
<style id="demo21_style">
  #demo21_badge{{position:fixed;left:10px;bottom:10px;z-index:9999;font:11px/1.3 system-ui,sans-serif;
    color:#e8d6a8;background:rgba(14,12,10,.72);border:1px solid #a77b35;border-radius:6px;
    padding:6px 10px;letter-spacing:.08em;pointer-events:none}}
  #menu h1{{letter-spacing:.10em}}
</style>
<div id="demo21_badge">{label} · AETHRION 1922 · LAS DOS LUNAS</div>
<script>
(function () {{
  'use strict';
  var READY = false;
  function pick() {{
    if (READY) return;
    var lvs = document.getElementById('lvsel');
    var go = document.getElementById('go');
    if (!lvs || !go) return;
    var opt = document.getElementById('opt_vgai_21');
    if (!opt) return;
    READY = true;
    for (var i = lvs.options.length - 1; i >= 0; i--) {{
      if (lvs.options[i].value !== '21') lvs.options[i].remove();
    }}
    lvs.value = '21';
    lvs.dispatchEvent(new Event('change'));
    var cp = document.getElementById('cp21');
    if (cp) {{ cp.value = '0'; }}
    var h1 = document.querySelector('#menu h1');
    if (h1) h1.textContent = {headline!r};
    var hs = document.getElementById('hs');
    if (hs) {{
      hs.innerHTML = {kicker!r};
    }}
    var bf = document.getElementById('bf_menu_btn');
    if (bf) bf.style.display = 'none';
    if (go) go.textContent = 'INICIAR LA MISIÓN';
    document.title = 'AETHRION 1922 · Las Dos Lunas — {version}';
  }}
  document.addEventListener('DOMContentLoaded', function () {{
    var n = 0;
    var iv = setInterval(function () {{ pick(); if (READY || ++n > 40) clearInterval(iv); }}, 150);
  }});
  window.addEventListener('load', function () {{ pick(); }});
}})();
</script>
"""


def leeme(title: str, version: str, demo: bool) -> str:
    kind = "Demo jugable" if demo else f"Versión {version}"
    head = (
        f"# Operación Las Dos Lunas — El Último Muelle · {kind}\n\n"
        f"{version} · Aethrion 1922 · puerto de **Varesk** (nivel XXI).\n\n"
        "## Cómo jugar\n"
        f"Abre `{title}` en Chrome de escritorio o Android "
        "(Three.js va embebido; no necesita internet). Pulsa **INICIAR LA MISIÓN**.\n\n"
        "También se puede servir con `npm start` y entrar en `http://localhost:3000`.\n\n"
        "## Controles\n"
        "- WASD moverse · Shift correr · ratón mirar · clic disparar · R recargar\n"
        "- F bayoneta/melé · G granada · E usar/recoger · Q cambiar arma\n"
        "- X o Ctrl agacharse · Espacio saltar · V primera persona · P pausa\n"
        "- T orden a la escuadra (seguir / avanzar / mantener)\n\n"
        "## Contenido\n"
        "- 7 sectores: Pescadores, Aduana, Curtidores, Almacenes, Estación, "
        "Fortaleza del Muelle y Carretera de Evacuación (8 actos con puntos de control).\n"
        "- MG08 utilizables, Panzerfaust contra blindado, apoyo de morteros por radio, "
        "contraataque con tiempo límite y extracción final en camión.\n"
        "- Evento aéreo ambiental continuo: dos lunas, zepelín, dracos, dragón, "
        "biplanos y fuego antiaéreo sin bloquear el control.\n\n"
        "## Acabado visual\n"
        "Materiales procedurales con textura y relieve por superficie (yeso, ladrillo, "
        "sillar, teja, madera, chapa, adoquín, grava, arpillera, vidrio, papel pintado, "
        "entablado, baldosa, lona, hormigón y balasto), fachadas con arcos, canalones, "
        "jardineras y rótulos pintados, y mobiliario interior propio de cada oficio "
        "(lonja, aduana, curtiduría, almacén, estación, puesto de mando y casa evacuada).\n\n"
        "## Limitaciones conocidas\n"
        "Usa los modelos procedurales del repositorio (sin GLB externos) y no incluye "
        "las campañas I–XX en el menú. Las pruebas automáticas de flujo están en "
        "`vGAI/tests/varesk_recorrido.mjs`.\n"
    )
    return head


def build(html: str, out_name: str, out_dir: Path, label: str, version: str,
          headline: str, kicker: str, demo: bool):
    out = ROOT / out_name
    marker = "</body>"
    idx = html.rfind(marker)
    if idx < 0:
        raise SystemExit("No se encontró </body>")
    out_html = html[:idx] + page(label, version, headline, kicker) + html[idx:]
    out.write_text(out_html, encoding="utf-8")
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / out.name).write_text(out_html, encoding="utf-8")
    (out_dir / "LEEME.md").write_text(leeme(out.name, version, demo), encoding="utf-8")
    print(f"Generado: {out.name} ({len(out_html)} bytes) + {out_dir.name}/")


def main():
    if not SRC.exists():
        raise SystemExit(f"No existe {SRC}. Ejecuta antes: python3 vGAI/tools/build_vgai.py")
    html = SRC.read_text(encoding="utf-8")
    html = html.replace(
        OLD_TITLE,
        "<title>AETHRION 1922 · Operación Las Dos Lunas — v. 9.1 (El Último Muelle)</title>",
        1,
    )

    build(
        html, V91_FILE, V91_DIR,
        label="v. 9.1", version="v. 9.1",
        headline="OPERACIÓN LAS DOS LUNAS",
        kicker=('AETHRION 1922 · PUERTO DE VARESK · <b>EL ÚLTIMO MUELLE</b><br>'
                '<span style="color:#e8c070">v. 9.1 · misión completa de 8 actos · 7 sectores · '
                'combate urbano con bayoneta, granadas, MG08, Panzerfaust y morteros</span>'),
        demo=False,
    )
    build(
        html, DEMO_FILE, DEMO_DIR,
        label="DEMO", version="DEMO",
        headline="OPERACIÓN LAS DOS LUNAS",
        kicker=('AETHRION 1922 · PUERTO DE VARESK · <b>EL ÚLTIMO MUELLE</b><br>'
                '<span style="color:#e8c070">DEMO · misión completa de 8 actos · 7 sectores · '
                'combate urbano con bayoneta, granadas, MG08, Panzerfaust y morteros</span>'),
        demo=True,
    )


if __name__ == "__main__":
    main()
