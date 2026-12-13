#!/usr/bin/env bash
# node --check sobre todos los .js/.cjs/.mjs versionados (salvo vendor y otros proyectos) y sobre la salida unificado/dist/js
cd "$(dirname "$0")/../.."
n=0; bad=0
for f in $(git ls-files '*.js' '*.cjs' '*.mjs' | grep -v '^vendor/\|^trailer/\|^hf-space/') $(ls unificado/dist/js/*.js 2>/dev/null); do
  n=$((n+1)); g="$f"
  # los scripts de dist/js son scripts CLÁSICOS del navegador (el motor repite alguna declaración de función, válido ahí pero no en ESM):
  # se revisan como CommonJS copiándolos a .cjs, porque package.json declara type:module
  case "$f" in unificado/dist/js/*) g=/tmp/ae_check_$$.cjs; cp "$f" "$g";; esac
  if ! node --check "$g" 2>/tmp/ae_check.err; then bad=$((bad+1)); echo "ERR $f"; head -3 /tmp/ae_check.err; fi
done
rm -f /tmp/ae_check_$$.cjs
echo "node --check: $n archivos, $bad con error"
[ "$bad" = 0 ]
