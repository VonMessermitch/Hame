# EISENMARK STUDIO · Sombras sobre el Nilo / Aethrion

Proyecto de videojuego HTML5 FPS (Three.js r128, un solo HTML) ambientado en Aethrion/Eisenmark, con tecnología industrial de 1888-1922.

ESTILO: Call of Duty 1 y 2, Medal of Honor Allied Assault, Company of Heroes. Low-poly de calidad PS1/PS2. Fantasía industrial, guerra, dragones y criaturas.

## REGLAS
1. El HTML existente es la base del proyecto.
2. No reconstruir desde cero sin autorización.
3. No eliminar misiones ni sistemas funcionales.
4. Mantener controles táctiles Android.
5. Optimizar memoria, geometría y rendimiento.
6. Revisar colisiones, IA y animaciones.
7. Mantener coherencia histórica y visual del universo.
8. Realizar pruebas después de cada modificación.
9. Siempre que se pueda mejorar algo extra.
10. Entregar siempre el HTML completo y funcional.

El integrador coordina a todos los especialistas (`.claude/agents/`).

## Mapa del repositorio
- `Sombras_sobre_el_Nilo_1909_vNN.html` versiones; `src/vNN.js` fuentes; `vGAI/` capa modular actual (`vGAI/src`, `vGAI/tests`, `vGAI/tools/build_vgai.py`).
- `DOCUMENTATION/` auditorías y estándares.

## Biblioteca OpenMoHAA (mejoras de IA, vehículos, misiones)
Cuando el usuario pida algo que cite un número de ítem, una fase, «OpenMoHAA», «mohaa», percepción, sonidos, alarma, granadas, cobertura, infiltración o misiones por script:
1. Leer `DOCUMENTATION/OPENMOHAA/00_INDEX.md` y `PLAN.md`.
2. Leer la ficha `REF_*.md` del ítem. Si dice «no leído» o «solo estructura», leer antes el código original en el repo `VonMessermitch/openmohaasandbox` (adjuntarlo con `add_repo` si no está clonado).
3. Implementar como **módulo aditivo** en `vGAI/src/`, con pruebas, y actualizar el estado en `PLAN.md`.
Uso personal: OpenMoHAA es GPL v2. Reimplementar en JS, no pegar C++; los assets de MoHAA no se usan.
