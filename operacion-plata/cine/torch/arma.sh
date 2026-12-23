#!/bin/bash
# une reparto.js, las voces y el guion en torch.js (lo que lee tools/graba_cine.cjs). Uso: bash arma.sh [guion.js]
cd "$(dirname "$0")"; { echo '(0, eval)(`'; sed 's/\\/\\\\/g; s/`/\\`/g; s/\$/\\$/g' reparto.js captura.js dialogos.js; echo '`),'; cat "${1:-guion.js}"; } > torch.js
