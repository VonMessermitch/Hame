#!/usr/bin/env python3
"""Aethrion 1922 · build unificado.  Salida: unificado/dist/  (se sirve tal cual y es lo que empaqueta el APK).

Qué hace
  1. Reconstruye la base desde las FUENTES ACTUALES (src/ -> v39, v40/tools -> v41, vGAI/tools -> V.GAI) en una carpeta
     de trabajo (unificado/build/chain; no pisa los HTML de la raíz). Se omite si las entradas no cambiaron (hash).
  2. Parte esa base en bloques <script>, y arma UN HTML POR MODO: campana, xxi, c211, koruna, battlefield, blacksky.
     Cada modo solo carga los módulos que necesita (p. ej. el nivel XXI de 326 KB solo va en xxi/c211/blacksky).
     Los scripts se escriben como archivos sueltos js/<nombre>-<hash>.js; los bloques idénticos se comparten entre modos.
  3. Saca las voces de base64 a mp3 sueltos (dist/voz/*.mp3) y deja en el JS un mapa id -> URL (VOZ40.files) y duraciones.
  4. Copia index.html (launcher), data/, assets/ (audio procesado, catálogo, modelos, mapas) y escribe build_info.json.

Modos: campana, xxi, c211, koruna, sarmiento, battlefield, blacksky.
Uso: python3 unificado/tools/build_unificado.py [--no-chain] [--only modo,modo]"""
import base64, hashlib, importlib.util, json, os, re, shutil, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
U = ROOT / "unificado"
DIST = U / "dist"
WORK = U / "build" / "chain"
JS = DIST / "js"
VOZ = DIST / "voz"
ARGS = sys.argv[1:]

# ------------------------------------------------------------------ módulos por modo
def load(path, name):
    spec = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m

b50 = load(ROOT / "v50" / "tools" / "build_v50.py", "b50")
V50_ALL = list(b50.MODULES)
_bkd = load(ROOT / "kd" / "tools" / "build_kd.py", "bkd"); _bkd.gen_data(); KD_MODS = _bkd.MODS
_bsm = load(ROOT / "sm" / "tools" / "build_sm.py", "bsm"); SM_ALL = _bsm.ALL   # «El Último Bastión de Sarmiento» (nivel 23)
BS_MODS = ["bs_auth.js", "bs_loot.js", "bs_bots.js", "bs_zep.js", "bs_fractura.js", "bs_map18.js", "bs_aufer.js", "bs_extract.js", "bs_match.js"]
C211_MODS = ["c211_datos.js", "c211_ciudad.js", "c211_vida.js", "c211_sonido.js", "c211_fase2.js", "c211_flora.js"]
XXI_MOD = "vGAI/src/varesk_two_moons_vgai.js"
FLV21 = "recursos/flora/flora_varesk21.js"   # flora del mapa XXI: solo donde va el nivel XXI
# armas de Veyrn (V98, Sturm V22K, V-MG 19): manos, núcleo, las tres armas y la integración con el motor. Los GLB van como archivos en assets/models/weapons
# armas y vía férrea de V.GAI (Google AI): GLB en assets/models/gai/ (si faltan, cada módulo deja el arma procedural)
GAI = ["vGAI/src/" + m for m in ("nambu_vgai.js", "rifles_vgai.js", "railway_vgai.js", "steyr_vgai.js", "eisenmark_weapons_vgai.js", "smg_lmg_vgai.js")] + ["src/armas/sonidos_faccion.js"]
ARMAS_VEYRN = ["src/armas/" + m for m in ("manos_fp.js", "nucleo_armas.js", "arma_v98.js", "arma_sturm_v22k.js", "arma_vmg19.js", "veyrn_fp.js")]
# saqueo de cadáveres + panel de botín (nivel 21: XXI y 21/1; en Black Sky lo usan las bolsas de los caídos). Va después de las armas.
SAQUEO = ["src/armas/saqueo.js"]
# sable de caballería (GLB): primera persona, jugador, NPC con sable y UNIFORMES; va al final de cada modo
SABLE_CAB = ["src/armas/sable_caballeria.js"]
# [brazos_fp_glb] brazos y manos de primera persona (GLB, skins por facción): va después de los rigs de VM32 y de las armas de cada modo
BRAZOS_FP = ["src/armas/agarres_fp.js", "src/armas/brazos_fp_glb.js"]
# [fiordo_v53_v54] nivel 15 «El fiordo de los condenados» (FreeBuff): colisiones, arquitectura, Flak, nidos y dotación de MG-15, marinos de Zheng-Hua. Solo campaña; se activan solo en level 15
FIORDO = ["v53/src/x_fiordo_v53.js", "v54/src/x_fiordo_v54.js"]
# [cascos_gw] cascos de la Gran Guerra (GLB de Volmet, CC-BY-4.0) para Eisenmark, Veyrn, Volskaya M22, Zheng-Hua y Nilo; va al final de cada modo (envuelve mkSoldier, veyrn32, dressV38…)
POSTERS = ["recursos/posters/posters_data.js", "recursos/posters/posters.js"]   # carteles: mapa 21 (visten la mitad de los «¡Alistaos!») y Varnholt (nivel 18)
FLAKPZ = ["recursos/vehiculos/flakpanzer_a7v.js", "recursos/vehiculos/flakpanzer_bf.js", "recursos/vehiculos/flak88_plataforma.js", "recursos/vehiculos/flak88_movil.js"]   # Flakpanzer A7V en VEH32 y Battlefield (va después de conquista_v50 en la base)
FRENTE = ["recursos/sonido/frente_occidental.js"]   # ambientación con el Western Front Sound Sampler (todos los modos, va al final)
PERSONAJES = ["recursos/armas/armas_3p.js", "recursos/personajes/soldados_fpsc.js", "recursos/personajes/prueba_fpsc_17.js"]
# [visor] visor de personajes y animaciones (campana.html?visor=1): soldado procedural, ANIMSOLD y la herramienta; sólo en la página de campaña
# [procsold] soldado procedural + ANIMSOLD + conexión a los soldados del juego (procsold.js; antes procsold_17.js).
#   Activo en el nivel 17 de campaña y en Battlefield (ver ALCANCE en procsold.js); en los otros modos no se carga.
#   Tanda 4: rig de 38 huesos (columna, cuello, clavículas, giro de antebrazo, índice y pulgar en dos falanges, mochila),
#   variantes de bayoneta, apuntado y recarga, y agarre por sección real de cada arma.
#   Tanda 5: variedad (opciones de mkSoldier, 5 caras, SOLDPROC.RECETAS por familia, anti-clones por semilla y reparto por rol).
#   Tanda 6: pistola de oficial (C96), cobertura (oculto, asomar, a ciegas, MG apoyada) y largo real de las armas (armas_3p REAL/REALSP).
#   Tanda 7: sable de oficial (GLB con vaina y correas, desenvainar/envainar, guardia, tajo, estocada, parada, carga), bípode sobre el parapeto y perfiles por facción.
PROCSOLD = ["recursos/personajes/soldado_proc.js", "recursos/personajes/anim_soldado.js", "recursos/personajes/procsold.js"]
PROCSOLD_MODOS = ("campana", "battlefield")
# [doctrina] doctrina del combatiente por facción (hoy sólo Volskaya, fases I y II): datos, mando y escuadras, adaptador de campaña (AI33/A33) y de Battlefield (CQ50).
#   Va después de v50 (BRAIN50, CQ50) y de PROCSOLD; se instala sola tras DOMContentLoaded. Donde no hay infantería de Volskaya (koruna, sarmiento, blacksky) no se carga.
DOCTRINA = ["recursos/doctrina/doctrina.js", "recursos/doctrina/doctrina_mando.js", "recursos/doctrina/doctrina_campana.js", "recursos/doctrina/doctrina_cq.js"]
DOCTRINA_MODOS = ("campana", "battlefield", "xxi", "c211")
VISOR = ["recursos/visor/visor_personajes.js"]   # visor de personajes y animaciones (sólo campaña, después de PROCSOLD)
FLAK88 = ["recursos/artilleria/flak88_glb.js"]   # Flak 88 con GLB riggeado (envuelve flak88_30; todos los modos)
BALAS = ["recursos/ia/balas_muros.js"]   # balas y línea de tiro que no atraviesan muros (todos los modos)
MRAE = ["recursos/mrae/mrae_runtime.js"]   # MRAE Runtime: inspector/corrector de esqueletos y animación (todos los modos, va al final)
CASCOS = ["recursos/cascos/cascos_gw.js", "recursos/cascos/cascos_juego.js"]
# [muralla_ia] IA de murallas (escaleras + adarve + parapetos) del nivel 18 (Varnholt/Falkenbrück): solo campaña; se activa solo con level===18 y si existe VARN18
MURALLA = ["recursos/ia/muralla_ia.js"]

# módulos v50 que ningún modo del juego final necesita (el editor es solo de PC y no va al APK)
NO_EDITOR = [m for m in V50_ALL if m not in ("editor_v50.js",)]
# Se quitan solo donde las pruebas de arranque lo confirmaron (ver docs/unificacion/04_FASE1_UNIFICADO.md)
BF_ONLY = ["conquista_v50.js", "bfhud_v50.js", "menu_bf_v50.js", "combat_v50.js"]
EIS = [m for m in V50_ALL if m.startswith("eis_")]
EXCL = json.loads((U / "data" / "modulos.json").read_text(encoding="utf-8")) if (U / "data" / "modulos.json").exists() else {}

def v50_for(mode):
    drop = set(EXCL.get(mode, {}).get("quitar_v50", [])) | {"editor_v50.js"}
    return [m for m in V50_ALL if m not in drop]

MODES = {
    "campana":     dict(title="Aethrion 1922 · Campaña", drop_vgai=[XXI_MOD, FLV21], voices=["v50/data/voces_v50.js", "v50/data/voces_eis_v50.js", "v50/data/voces_eis_extra_v50.js"], extra=list(ARMAS_VEYRN) + GAI + FIORDO + MURALLA + POSTERS),
    "xxi":         dict(title="Aethrion 1922 · Las Dos Lunas", drop_vgai=[], voices=["v52/data/voces_x21_v52.js"], extra=["v52/src/x21_ia_v52.js", "v52/src/x21_cielo_v52.js"] + ARMAS_VEYRN + SAQUEO + POSTERS),
    "c211":        dict(title="Aethrion 1922 · Capítulo 21/1 · Varesk sitiada", drop_vgai=[], voices=["v52/data/voces_x21_v52.js"], extra=["v52/src/x21_ia_v52.js", "v52/src/x21_cielo_v52.js"] + ["c211/src/" + m for m in C211_MODS] + ARMAS_VEYRN + SAQUEO + POSTERS, nagant=True),
    "koruna":      dict(title="Aethrion 1922 · Koruna IV", drop_vgai=[XXI_MOD, FLV21], voices=[], extra=["kd/src/" + m for m in KD_MODS]),
    "sarmiento":   dict(title="Aethrion · El Último Bastión de Sarmiento (1899)", drop_vgai=[XXI_MOD, FLV21], voices=[], extra=list(SM_ALL)),
    "battlefield": dict(title="Aethrion 1922 · Battlefield", drop_vgai=[XXI_MOD, FLV21], voices=["v50/data/voces_eis_v50.js", "v50/data/voces_eis_extra_v50.js"], extra=list(ARMAS_VEYRN) + GAI + FLAKPZ),
    "blacksky":    dict(title="Aethrion 1922 · Operation Black Sky", drop_vgai=[], voices=["v52/data/voces_x21_v52.js"], extra=["v52/src/x21_ia_v52.js", "v52/src/x21_cielo_v52.js"] + ["bs/src/" + m for m in BS_MODS] + ARMAS_VEYRN + GAI + SAQUEO + POSTERS),
}
ONLY = None
for i, a in enumerate(ARGS):
    if a == "--only": ONLY = ARGS[i + 1].split(",")

# ------------------------------------------------------------------ 1. cadena de base
CHAIN_IN = ["original_v15.html", "src", "vendor", "v40", "vGAI", "recursos/flora", "recursos/varnholt", "recursos/taikin", "iron-v1-demo/ai", "tools/voz"]

def hash_inputs():
    h = hashlib.sha1()
    for rel in CHAIN_IN:
        p = ROOT / rel
        files = [p] if p.is_file() else sorted(x for x in p.rglob("*") if x.is_file() and x.suffix in (".js", ".py", ".html", ".json", ".css") and "tests" not in x.parts and x.name != "Sombras_sobre_el_Nilo_1909_v40.html")
        for f in files:
            h.update(str(f.relative_to(ROOT)).encode()); h.update(f.read_bytes())
    return h.hexdigest()

def run(cmd):
    r = subprocess.run(cmd, cwd=WORK, capture_output=True, text=True)
    if r.returncode: raise SystemExit("falló %s\n%s\n%s" % (cmd, r.stdout[-800:], r.stderr[-1500:]))

def build_base():
    out = WORK / "Sombras_sobre_el_Nilo_1909_V.GAI.1.0.html"
    stamp = WORK / ".hash"
    hh = hash_inputs() + "-v42"   # cambia si cambia la receta de la cadena
    if "--no-chain" in ARGS and out.exists() or (out.exists() and stamp.exists() and stamp.read_text() == hh):
        print("base: reutilizada (entradas sin cambios)"); return out.read_text(encoding="utf-8")
    t = time.time()
    if WORK.exists(): shutil.rmtree(WORK)
    WORK.mkdir(parents=True)
    for rel in CHAIN_IN:
        s = ROOT / rel; d = WORK / rel; d.parent.mkdir(parents=True, exist_ok=True)
        if s.is_file(): shutil.copy2(s, d)
        else: shutil.copytree(s, d, ignore=shutil.ignore_patterns("*.html", "tests", "__pycache__", "modelo", ".venv"))
    run([sys.executable, "src/build.py"])                                  # v15 + src/ -> v39
    # v39 + cerebro + modelos + esqueleto ampliado, ragdoll apoyado en el suelo y cañón alineado (v42 de la serie v40).
    # V.GAI lee el archivo con el nombre de la v41: se le pasa la v42 con el título que espera.
    run([sys.executable, "v40/tools/build_v40.py", "--version", "42"])
    v42 = (WORK / "v42" / "Sombras_sobre_el_Nilo_1909_v42.html").read_text(encoding="utf-8")
    v42 = re.sub(r"<title>Sombras sobre el Nilo — 1909 \(v42[^<]*</title>", "<title>Sombras sobre el Nilo — 1909 (v41 · Edición Aethrion · modelos mejorados)</title>", v42, count=1)
    (WORK / "Sombras_sobre_el_Nilo_1909_v41.html").write_text(v42, encoding="utf-8")
    run([sys.executable, "vGAI/tools/build_vgai.py"])                      # v42 + 14 módulos -> V.GAI.1.0
    stamp.write_text(hh)
    print("base: reconstruida desde fuentes en %.1f s" % (time.time() - t))
    return out.read_text(encoding="utf-8")

# ------------------------------------------------------------------ 2. utilidades de salida
BLOCKS_WRITTEN = {}

def write_js(code, hint):
    """escribe js/<hint>-<hash>.js (dedupe por contenido) y devuelve la ruta relativa"""
    h = hashlib.sha1(code.encode("utf-8")).hexdigest()[:8]
    hint = re.sub(r"[^A-Za-z0-9_.\-]+", "_", hint).strip("_.")[:48] or "blk"
    name = "%s-%s.js" % (hint, h)
    p = JS / name
    if not p.exists(): p.write_text(code, encoding="utf-8")
    BLOCKS_WRITTEN[name] = len(code.encode("utf-8"))
    return "js/" + name

def safe(code): return code.replace("</script>", "<\\/script>")

# ------------------------------------------------------------------ 3. voces: base64 -> mp3 sueltos
B64PAIR = re.compile(r'"([A-Za-z0-9_\-]{1,40})":"([A-Za-z0-9+/=]{300,})"')
BR1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]
BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0]
SR = {3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000]}

def mp3_dur(b):
    """misma lógica que clipDur() de v50/src/dialog_v50.js (Xing/Info o CBR), para no cambiar las pausas de los diálogos"""
    try:
        h = b[:1536]; i = 0; n = len(h)
        while i < n - 4 and not (h[i] == 255 and (h[i + 1] & 224) == 224): i += 1
        b1, b2 = h[i + 1], h[i + 2]; ver = (b1 >> 3) & 3; lay = (b1 >> 1) & 3
        sr = SR.get(ver, [None] * 3)[(b2 >> 2) & 3]; br = (BR1 if ver == 3 else BR2)[b2 >> 4]; spf = 1152 if ver == 3 else 576
        if lay != 1 or not sr: return None
        x = h.find(b"Xing", i); x2 = h.find(b"Info", i)
        if x < 0 or (0 <= x2 < x): x = x2
        if 0 < x < i + 60 and (h[x + 7] & 1):
            fr = int.from_bytes(h[x + 8:x + 12], "big"); d = fr * spf / sr
        elif br: d = (len(b) - i) * 8 / (br * 1000)
        else: return None
        return round(d, 3) if 0.2 < d < 40 else None
    except Exception:
        return None

VOICE_FILES, VOICE_DUR = {}, {}

def externalize_voices(code):
    """quita los base64 de los bancos de voz; devuelve (código sin base64, {id: url}, {id: duración})"""
    files, durs = {}, {}
    def rep(m):
        vid, b64 = m.group(1), m.group(2)
        raw = base64.b64decode(b64)
        f = VOZ / (vid + ".mp3")
        if not f.exists() or f.read_bytes() != raw: f.write_bytes(raw)
        files[vid] = "voz/%s.mp3" % vid
        d = mp3_dur(raw)
        if d: durs[vid] = d
        return '"%s":""' % vid
    out = B64PAIR.sub(rep, code)
    if files:
        out += "\n;(function(){var V=window.VOZ40=window.VOZ40||{};V.files=Object.assign(V.files||{},%s);V.dur=Object.assign(V.dur||{},%s)})();\n" % (
            json.dumps(files, separators=(",", ":")), json.dumps(durs, separators=(",", ":")))
    VOICE_FILES.update(files); VOICE_DUR.update(durs)
    return out, files, durs

# ------------------------------------------------------------------ 4. ensamblado de un modo
SCRIPT_RE = re.compile(r"<script([^>]*)>(.*?)</script>", re.S)
PITCH_RE = re.compile(r"(pitch=clamp\([^;]{0,60}?),-\.25,1\.1\)")
LOOP_OLD = "if(playing)update(dt);else if(intro)introUpdate(dt);else skyUpdate(dt);draw()"
LOOP_NEW = "if(window.AE_HOLD){}else if(playing)update(dt);else if(intro)introUpdate(dt);else skyUpdate(dt);draw()"

def patch_engine(code):
    code = PITCH_RE.sub(r"\1,-1.2,1.1)", code)
    code = code.replace("pitch=clamp(pitch,-.4,1.25)", "pitch=clamp(pitch,-1.2,1.25)").replace("Math.min(-.25,pitch)", "Math.min(-1.2,pitch)")
    # contador de FPS: la página unificada no trae #fpsc; sin esto, con FPS activado el motor aborta al cargar (AI33/WV17 sin definir)
    code = code.replace("$('fpsc').textContent=Math.round(fN*1000/(n-fT))+' FPS'", "{const fe=$('fpsc');if(fe)fe.textContent=Math.round(fN*1000/(n-fT))+' FPS'}")
    code = "(function(){if(document.getElementById('fpsc'))return;var d=document.createElement('div');d.id='fpsc';d.style.cssText='position:fixed;top:4px;left:50%;transform:translateX(-50%);z-index:60;font:12px monospace;color:#cfe;background:rgba(0,0,0,.45);padding:1px 6px;border-radius:3px;pointer-events:none;display:none';(document.body||document.documentElement).appendChild(d)})();\n" + code
    if code.count(LOOP_OLD) == 1:
        code = code.replace(LOOP_OLD, LOOP_NEW)
    return code

def build_mode(mid, spec, base, ae_scripts, stats):
    pos = 0; head = []; blocks = []
    for m in SCRIPT_RE.finditer(base):
        head.append(("t", base[pos:m.start()])); head.append(("s", m.group(1), m.group(2))); pos = m.end()
    tail = base[pos:]
    # el </body> final cierra el documento: los módulos del modo van antes
    out = []; nblk = sum(1 for x in head if x[0] == "s" and not any(d in x[1] for d in ['data-vgai-module="%s"' % dm for dm in spec["drop_vgai"]]))
    nblk += len(spec["voices"]) + len(v50_for(mid)) + len(spec["extra"]) + len(SABLE_CAB) + len(BRAZOS_FP) + len(CASCOS) + len(BALAS) + len(FLAK88) + len(FRENTE) + len(PERSONAJES) + (len(PROCSOLD) if mid in PROCSOLD_MODOS else 0) + (len(DOCTRINA) if mid in DOCTRINA_MODOS else 0) + (len(VISOR) if mid == "campana" else 0) + len(MRAE) + (2 if spec.get("nagant", True) else 0)   # [brazos_fp_glb]
    k = 0; module_list = []
    def emit(code, hint, kind):
        nonlocal k
        k += 1
        src = write_js(safe(code), hint)
        module_list.append(src)
        return '<script src="%s"></script><script>AE.sp(%d,%d)</script>\n' % (src, k, nblk)
    body_started = False
    for item in head:
        if item[0] == "t":
            txt = item[1]
            if not body_started and "<body>" in txt:
                txt = txt.replace("<body>", "<body>\n" + ae_scripts, 1); body_started = True
            out.append(txt); continue
        attrs, code = item[1], item[2]
        mm = re.search(r'data-vgai-module="([^"]+)"', attrs)
        if mm and mm.group(1) in spec["drop_vgai"]:
            continue
        if "VOZ40.datos={" in code[:800]:
            code, _, _ = externalize_voices(code); hint = "voces_v40"
        elif code.lstrip().startswith("/* Three.js"): hint = "three"
        elif "var v9Hit=" in code[:200]:
            code = patch_engine(code); hint = "engine"
        else:
            hm = re.match(r"\s*/\*\s*([^\s*]+)", code)
            hint = (mm.group(1).split("/")[-1].replace(".js", "") if mm else (hm.group(1).replace("/", "_").replace(".js", "") if hm else "blk"))
        out.append(emit(code, hint, "base"))
    # banco de voces y módulos del modo
    extra_html = []
    def addmod(rel, hint=None, voices=False):
        p = ROOT / rel
        if not p.exists(): print("AVISO: falta", rel); return
        code = p.read_text(encoding="utf-8")
        if voices: code, _, _ = externalize_voices(code)
        extra_html.append(emit(code, hint or Path(rel).stem, "mod"))
    for rel in spec["voices"]: addmod(rel, Path(rel).stem, True)
    for m in v50_for(mid): addmod("v50/src/" + m)
    if spec.get("nagant", True):  # revólver Nagant GLB en todos los modos (ningún revólver tiene otro GLB); Iron Front lo pide igual, NAG se protege de la doble carga
        extra_html.append('<script src="js/nagant_data.js"></script><script src="js/nagant_glb.js"></script>\n')
    for rel in spec["extra"]: addmod(rel)
    for rel in SABLE_CAB: addmod(rel)
    for rel in BRAZOS_FP: addmod(rel)   # [brazos_fp_glb]
    for rel in CASCOS: addmod(rel)   # [cascos_gw]
    for rel in FLAK88: addmod(rel)   # [flak88_glb]
    for rel in BALAS: addmod(rel)   # [balas_muros]
    for rel in MRAE: addmod(rel)   # [mrae_runtime]
    for rel in FRENTE: addmod(rel)   # [frente_occidental]
    for rel in PERSONAJES: addmod(rel)   # [soldados_fpsc]
    if mid in PROCSOLD_MODOS:
        for rel in PROCSOLD: addmod(rel)   # [procsold]
    if mid in DOCTRINA_MODOS:
        for rel in DOCTRINA: addmod(rel)   # [doctrina]
    if mid == "campana":
        for rel in VISOR: addmod(rel)   # [visor]
    html = "".join(out) + tail
    i = html.rfind("</body>")
    if i < 0: raise SystemExit("sin </body> en la base")
    html = html[:i] + "".join(extra_html) + "<script>AE.engineLoaded()</script>\n" + html[i:]
    html = html.replace("<title>Sombras sobre el Nilo 1909 · V.GAI.1.0", "<title>" + spec["title"], 1)
    (DIST / (mid + ".html")).write_text(html, encoding="utf-8")
    stats[mid] = dict(html=len((DIST / (mid + ".html")).read_bytes()), scripts=module_list, n=len(module_list))
    return html

# ------------------------------------------------------------------ main
def main():
    t0 = time.time()
    if DIST.exists(): shutil.rmtree(DIST)
    JS.mkdir(parents=True); VOZ.mkdir(parents=True)
    base = build_base()
    # datos y scripts compartidos del launcher / pantalla de carga
    data = json.loads((U / "data" / "briefings.json").read_text(encoding="utf-8"))
    (DIST / "data").mkdir(); shutil.copy2(U / "data" / "briefings.json", DIST / "data" / "briefings.json")
    ae_data = "window.AE_DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";"
    ae_files = {"ae_data": ae_data, "ae_save": (U / "src" / "ae_save.js").read_text(encoding="utf-8"), "ae_modes": (U / "src" / "ae_modes.js").read_text(encoding="utf-8"), "ae_boot": (U / "src" / "ae_boot.js").read_text(encoding="utf-8")}
    srcs = {}
    for n, c in ae_files.items():
        (JS / (n + ".js")).write_text(c, encoding="utf-8"); srcs[n] = "js/%s.js" % n
    ae_tags = "".join('<script src="%s"></script>' % srcs[n] for n in ("ae_data", "ae_save", "ae_modes", "ae_boot"))
    stats = {}
    for mid, spec in MODES.items():
        if ONLY and mid not in ONLY: continue
        build_mode(mid, spec, base, ae_tags, stats)
        print("modo %-12s html %6.1f KB · %d scripts" % (mid, stats[mid]["html"] / 1024, stats[mid]["n"]))
    # launcher
    L = (U / "src" / "launcher.html").read_text(encoding="utf-8")
    L = L.replace("<!--AE_SCRIPTS-->", "".join('<script src="%s"></script>' % srcs[n] for n in ("ae_data", "ae_save", "ae_modes")))
    (DIST / "index.html").write_text(L, encoding="utf-8")
    # recursos sueltos
    A = DIST / "assets"
    for sub in ("audio/processed", "catalog", "models", "textures"):
        s = ROOT / "assets" / sub
        if s.exists(): shutil.copytree(s, A / sub, ignore=shutil.ignore_patterns(".gitkeep", "fuente"))   # «fuente»: GLB originales de los modelos (no se usan en el juego)
    if (ROOT / "assets/audio/manifest.json").exists(): shutil.copy2(ROOT / "assets/audio/manifest.json", A / "audio" / "manifest.json")
    (A / "mapas").mkdir(parents=True, exist_ok=True)
    for f in ("aethrion_atlas_militar_1922.jpg", "aethrion_mapa_fantasia.jpg"): shutil.copy2(ROOT / "docs/img/mapas" / f, A / "mapas" / f)
    # voces que el unificado solo usa desde archivos: manifiesto
    (DIST / "voz" / "manifest.json").write_text(json.dumps({"clips": len(VOICE_FILES), "ids": sorted(VOICE_FILES)}, separators=(",", ":")), encoding="utf-8")
    # nagant para Iron Front (se carga solo si la misión lo pide)
    glb = (ROOT / "assets_graphics" / "weapons" / "nagant_m1895_lowpoly.glb").read_bytes()
    (JS / "nagant_data.js").write_text("window.NAG_GLB_B64='" + base64.b64encode(glb).decode() + "';", encoding="utf-8")
    shutil.copy2(ROOT / "ifd/src/nagant_glb.js", JS / "nagant_glb.js")
    # tamaños
    def du(p): return sum(f.stat().st_size for f in Path(p).rglob("*") if f.is_file())
    info = dict(build=time.strftime("%Y-%m-%d %H:%M:%S"), dist_total_mb=round(du(DIST) / 1048576, 1), js_mb=round(du(JS) / 1048576, 1), voz_mb=round(du(VOZ) / 1048576, 1), assets_mb=round(du(A) / 1048576, 1),
                voces=len(VOICE_FILES), modos={k: dict(html_kb=round(v["html"] / 1024, 1), scripts=v["n"], js_mb=round(sum(BLOCKS_WRITTEN.get(Path(s).name, 0) for s in v["scripts"]) / 1048576, 2)) for k, v in stats.items()})
    (DIST / "build_info.json").write_text(json.dumps(info, indent=1, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({k: v for k, v in info.items() if k != "modos"}, ensure_ascii=False))
    print("OK en %.1f s -> %s" % (time.time() - t0, DIST))

if __name__ == "__main__":
    main()
