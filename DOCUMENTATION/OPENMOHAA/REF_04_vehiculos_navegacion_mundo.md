# REF 04 · Vehículos, navegación y mundo (ítems 11–13)

**Estado: lectura mínima.** Antes de implementar hay que leer los archivos completos.

## Ítem 11 · Vehículos (`code/fgame/Vehicle*.cpp`, `vehicle.h`)
Archivos: `VehicleTank`, `VehicleHalfTrack`, `VehicleWheelsX2`, `VehicleWheelsX4`, `VehicleCollisionEntity`, `VehicleSoundEntity`, `VehicleSlot`, `DrivableVehicleTandem`.

Leído de `VehicleTank::Drive(ucmd)`:
```
moveimpulse = forwardmove * (|vel| + 1)
frenando    = forwardmove < 0
acelerador += forwardmove * 0.005     // rampa gradual, limitado a [0,1]
turnimpulse = -rightmove ; jumpimpulse = upmove
si hay torreta: el conductor la controla a distancia (RemoteControl)
si no es conducible: congela al conductor (PMF_FROZEN)
modo piloto automático (m_bAutoPilot): ignora al jugador
```
Idea para Aethrion: acelerador con rampa (no velocidad instantánea), frenado distinto de marcha atrás, torreta independiente del casco, entidad de colisión separada (casco rotado), entidad de sonido ligada al vehículo. Ver agente `aethrion-vehiculos` y `vGAI/src/vehicles_at_vgai.js`.

## Ítem 12 · Navegación con malla (Recast)
Archivos: `navigation_recast_*.cpp` (carga, rutas, obstáculos, helpers), `navigation_bsp_*.cpp` (extrae geometría del BSP), `navigation_path.cpp`, `navigation_legacy_path.cpp`, `navigate.cpp`, `actorpath.cpp`.
No leídos. Aethrion usa una rejilla `NV` + `obstB`. Portar Recast completo es pesado; alternativa liviana: mejorar la rejilla con costes por celda, obstáculos dinámicos y *string-pulling* del camino.

## Ítem 13 · Barriles y explosiones
`barrels.cpp`, `explosion.cpp`, `specialfx.cpp`. No leídos. Idea: barriles explosivos con daño en radio, cadena de explosiones, alimentan `badplace` (ítem 5) y eventos de sonido (ítem 3).
