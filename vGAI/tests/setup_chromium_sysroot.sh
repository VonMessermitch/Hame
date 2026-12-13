#!/usr/bin/env bash
# Prepara un sysroot local con las librerías que Chromium (Playwright) necesita,
# para poder ejecutar las pruebas en un contenedor SIN root.
#
# Descarga los .deb oficiales de Ubuntu Noble (la misma base que el host),
# los extrae con dpkg -x y deja un entorno LD_LIBRARY_PATH reutilizable.
#
# Uso:  bash vGAI/tests/setup_chromium_sysroot.sh [directorio_sysroot]
#       . /tmp/playwright_sysroot/env.sh   &&  node vGAI/tests/varesk_recorrido.mjs
set -euo pipefail

SYSROOT="${1:-/tmp/playwright_sysroot}"
ARCH="amd64"
SUITE="noble"
MIRROR="${UBUNTU_MIRROR:-http://archive.ubuntu.com/ubuntu}"
REPOS=(main universe)

mkdir -p "$SYSROOT/debs" "$SYSROOT/root"
cd "$SYSROOT"

# ---- índice de paquetes -------------------------------------------------
if [ ! -f Packages.all ]; then
  : > Packages.all
  for repo in "${REPOS[@]}"; do
    url="$MIRROR/dists/$SUITE/$repo/binary-$ARCH/Packages.gz"
    if curl -fsSL "$url" -o "Packages.$repo.gz"; then
      gunzip -c "Packages.$repo.gz" >> Packages.all
    fi
  done
fi
[ -s Packages.all ] || { echo "No se pudo descargar el índice de paquetes" >&2; exit 1; }

python3 - "$SYSROOT" <<'PY'
import os, subprocess, sys, urllib.request

sysroot = sys.argv[1]
mirror = os.environ.get("UBUNTU_MIRROR", "http://archive.ubuntu.com/ubuntu")

# Paquetes que Chromium necesita en tiempo de ejecución (verificado con ldd
# sobre chrome-headless-shell). El resolutor añade las dependencias.
seeds = [
    "libnss3", "libnspr4", "libatk1.0-0t64", "libatk-bridge2.0-0t64",
    "libatspi2.0-0t64", "libdbus-1-3", "libgbm1", "libglib2.0-0t64",
    "libx11-6", "libxcomposite1", "libxdamage1", "libxext6", "libxfixes3",
    "libxrandr2", "libxcb1", "libxkbcommon0", "libasound2t64",
]
# Provistas por el host: extraerlas rompería el loader.
skip = {
    "libc6", "libc6-dev", "libgcc-s1", "libstdc++6", "zlib1g", "libcrypt1",
    "libtinfo6", "libselinux1", "libpcre2-8-0", "libmount1", "libblkid1",
    "libuuid1", "libcap2", "libgmp10", "libhogweed6", "libnettle8",
}

index = {}
cur = {}
def flush():
    if "Package" in cur and "Filename" in cur:
        index[cur["Package"]] = cur

with open(os.path.join(sysroot, "Packages.all"), encoding="utf-8", errors="replace") as fh:
    for line in fh:
        line = line.rstrip("\n")
        if not line:
            flush(); cur = {}
        elif line[:1] not in (" ", "\t") and ":" in line:
            k, v = line.split(":", 1)
            cur[k] = v.strip()
    flush()

def alternatives(dep_field):
    out = []
    for group in dep_field.split(","):
        group = group.strip()
        if not group or group.startswith("${"):
            continue
        first = group.split("|")[0].strip()
        name = first.split("(")[0].split("[")[0].strip()
        if name:
            out.append(name)
    return out

chosen, queue = [], list(seeds)
while queue:
    name = queue.pop(0)
    if name in chosen or name in skip:
        continue
    pkg = index.get(name)
    if not pkg:
        continue
    chosen.append(name)
    for dep in alternatives(pkg.get("Depends", "")):
        if dep not in chosen and dep not in skip:
            queue.append(dep)

os.makedirs(os.path.join(sysroot, "debs"), exist_ok=True)
paths, libdirs = [], set()
for name in chosen:
    pkg = index[name]
    fn = pkg["Filename"]
    dest = os.path.join(sysroot, "debs", os.path.basename(fn))
    if not os.path.exists(dest):
        urllib.request.urlretrieve(f"{mirror}/{fn}", dest)
    subprocess.run(["dpkg", "-x", dest, os.path.join(sysroot, "root")], check=True)
    paths.append(os.path.basename(fn))

for base, _, files in os.walk(os.path.join(sysroot, "root")):
    if any(f.endswith(".so") or ".so." in f for f in files):
        libdirs.add(base)

env_lines = [
    f'export PLAYWRIGHT_SYSROOT="{sysroot}/root"',
    'export LD_LIBRARY_PATH="' + ":".join(sorted(libdirs)) + '${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"',
]
with open(os.path.join(sysroot, "env.sh"), "w", encoding="utf-8") as fh:
    fh.write("\n".join(env_lines) + "\n")

print(f"[sysroot] {len(paths)} paquetes extraídos en {sysroot}/root")
PY

# ---- fuentes -------------------------------------------------------------
# Chromium aborta al iniciar el gestor de fuentes si no hay ninguna (Skia
# SkFontMgr_FontConfigInterface). Se instalan tres pesos de Inter, que cubren
# la interfaz y las pruebas de texto.
FONTDIR="$SYSROOT/fonts"
mkdir -p "$FONTDIR" "$SYSROOT/fontcache"
if [ ! -f "$FONTDIR/Inter_400Regular.ttf" ]; then
  ( cd "$SYSROOT" && npm pack @expo-google-fonts/inter --silent >/dev/null 2>&1 || true )
  TGZ=$(ls "$SYSROOT"/expo-google-fonts-inter-*.tgz 2>/dev/null | head -1 || true)
  if [ -n "${TGZ:-}" ]; then
    mkdir -p "$SYSROOT/fontpkg"
    tar xzf "$TGZ" -C "$SYSROOT/fontpkg"
    for w in 400Regular 500Medium 700Bold; do
      cp "$SYSROOT/fontpkg/package/$w/Inter_$w.ttf" "$FONTDIR/" 2>/dev/null || true
    done
  fi
fi
cat > "$SYSROOT/fonts.conf" <<'XML'
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
  <cachedir>/tmp/playwright_sysroot/fontcache</cachedir>
  <match target="pattern">
    <test qual="any" name="family"><string>serif</string></test>
    <edit name="family" mode="assign" binding="same"><string>Inter</string></edit>
  </match>
</fontconfig>
XML
# la carpeta de fuentes se resuelve relativa al sysroot real
sed -i "s#<cachedir>#<dir>$FONTDIR</dir>\n  <cachedir>#" "$SYSROOT/fonts.conf"
echo "export FONTCONFIG_FILE=\"$SYSROOT/fonts.conf\"" >> "$SYSROOT/env.sh"

echo "[sysroot] entorno: $SYSROOT/env.sh"
