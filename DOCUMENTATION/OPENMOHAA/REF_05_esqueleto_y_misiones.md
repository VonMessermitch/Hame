# REF 05 · Esqueleto y misiones como script (ítems 14–15)

## Ítem 14 · Esqueleto (`code/skeletor/`)
Solo cabeceras leídas: `skeletor_model_file_format.h` (126 l.), `skeletor_animation_file_format.h` (114 l.). Falta el cargador real: `skeletor_model_files.cpp`, `skeletor_loadanimation.cpp`.

**Modelo:** `skelBaseHeader_t { ident, version, name[64], numSurfaces, numBones, ofsBones, ofsSurfaces, lodIndex[10], numBoxes, ofsBoxes, numMorphTargets, ofsMorphTargets }`.
**Tipos de hueso:** `ROTATION, POSROT, IKSHOULDER, IKELBOW, IKWRIST, HOSEROT (torsión: bendRatio, bendMax, spinRatio), AVROT (promedio de rotación), ZERO, WORLD`.
**Cajas de impacto:** `skelHitBox_t { boneIndex }` — una caja por hueso.
**Animación:** por fotograma: `bounds[2]`, `radius`, `delta` (desplazamiento de raíz), `angleDelta`; canales comprimidos RLE; `frameTime`, `totalDelta`, `totalAngleDelta`; `GetFrameNums(t)` interpola entre dos fotogramas.

**Qué se aprovecha en Aethrion (sin cargar archivos `.skd`):**
1. *Cajas de impacto por hueso* que siguen la animación (cabeza/torso/extremidades) → mejor `e8Hit`.
2. *Desplazamiento de raíz*: avanzar lo que dice la animación (adiós al patinaje).
3. *IK hombro-codo-muñeca* para manos pegadas al arma (agente `aethrion-primera-persona`) y apuntar con los brazos.
4. *Huesos de torsión* en antebrazo/hombro.
5. *LOD* por distancia para enemigos lejanos.
Las ideas se reimplementan en Three.js r128 (`THREE.Bone`/`Skeleton` o jerarquía de `Group` actual).

## Ítem 15 · Misiones como script (hilos)
En el repo solo está la documentación del lenguaje GSC: `docs/markdown/04-coding/02-scripting/` (`01-script-events.md`, `02-files.md`, `g_allclasses.html`). Los scripts de misión originales están en los `.pk3` de EA (no incluidos). Leído completo: `02-files.md` (funciones `fs_*`); **no leído**: `01-script-events.md`.

Modelo mental de GSC: un hilo por tarea, con `wait`, `waittill`, `thread`, `spawn`, `objective_*`.

Propuesta para Aethrion (módulo `vGAI/src/mission_script_vgai.js`, **sin tocar misiones 1–18**): ejecutor de generadores.
```js
function* mision19() {
  objetivo(1, "Tomar el puesto costero");
  oleada("guarnicion_faro");
  yield esperarHasta(() => muertos("guarnicion_faro"));
  checkpoint(2);
  objetivo(1).completar();
}
// Runner: avanza cada hilo en cada frame; `yield esperar(s)`, `yield esperarHasta(fn)`.
```
Piloto: nivel 19 (`vGAI/src/missions_veyrn_vgai.js`, 6 puntos de control `#cp19`, ver `LEVEL_MISSION_AUDIT.md`). Pruebas: avanzar un reloj simulado y comprobar fases.
