#!/usr/bin/env python3
"""Build de prueba EIS: importa MODULES de v50/tools/build_v50.py (sin editarlo) y suma los módulos eis_* que existan.
Uso: python3 build_eis.py <salida.html>"""
import sys, importlib.util
sys.dont_write_bytecode = True
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('b50', ROOT/'v50/tools/build_v50.py'); b = importlib.util.module_from_spec(spec); spec.loader.exec_module(b)
EIS = ["eis_mision_v50.js","eis_campo_v50.js","eis_tropas_v50.js","eis_caballos_v50.js","eis_blindados_v50.js","eis_herr_v50.js","eis_hud_v50.js"]
mods = list(b.MODULES) + [m for m in EIS if (ROOT/'v50/src'/m).exists()]
b.MODULES[:] = mods
extra = ROOT/'v50/data/voces_eis_v50.js'
if extra.exists():  # los datos de voces se anteponen igual que voces_v50.js
    orig = b.Path.read_text
    def rt(self, *a, **k):
        t = orig(self, *a, **k)
        return t + "\n" + orig(extra, encoding='utf-8') if self.name == 'voces_v50.js' else t
    b.Path.read_text = rt
sys.argv = [sys.argv[0]] + sys.argv[1:]
print('modules:', mods[-len([m for m in EIS if (ROOT/'v50/src'/m).exists()]):])
b.main()
