// REFERENCIA ORIGINAL (código del usuario, sin modificar). No se carga en el build.
// El adaptador vive en v50/src/ma1909_v50.js
// ═══════════════════════════════════════════════════════════════
// WEAPON_ARG_FUSIL_1909 · Fusil de Linea Argentum Mod. 1909
// Three.js r128 · pipeline PB / pBox / pCyl / pa / gTor / pbGeo / pbMesh
// Pegar en v40_models_adapter.js (THREE, VCV y los helpers ya en scope).
// Ejes arma de mano: cañon -Y, culata +Y, miras +Z, anima en X=0 Z=0.
// ═══════════════════════════════════════════════════════════════

const ARG09 = {
  MUZZLE_Y: -1.32,     // boca
  BUTT_Y: 0.806,       // cantonera
  BOLT_Y: 0.14,        // pivote del cerrojo (centro del cuerpo)
  BOLT_Z: 0.004,
  BOLT_TRAVEL: 0.15,   // recorrido hacia +Y
  BOLT_LIFT: 1.57,     // giro de apertura (rad, 90 grados)
  FITTING: 0xc4b48a    // bronce plata (guarnicion Argentum)
};

// ── Cerrojo: se añade a cualquier PB con un desfase (oy, oz) ──
function arg09AddBolt(q, oy, oz, side) {
  const PO = 0xcfd4da, ST = 0x24272b, ST2 = 0x2e3136;
  const H = Math.PI / 2;
  // cuerpo del cerrojo (acero pulido)
  pCyl(q, 0.016, 0.016, 0.22, PO, 0, oy, oz, 0, 0, 0, 8);
  // nuez / pieza de armado
  pCyl(q, 0.012, 0.015, 0.05, ST, 0, oy + 0.135, oz, 0, 0, 0, 8);
  // aleta de seguro sobre la nuez
  pBox(q, 0.005, 0.022, 0.016, ST2, 0, oy + 0.125, oz + 0.020);
  // maneta recta horizontal, detras del puente trasero
  pCyl(q, 0.006, 0.006, 0.05, PO, side * 0.040, oy + 0.098, oz, 0, 0, side * H, 6);
  // bola facetada (dos troncos de cono enfrentados)
  pCyl(q, 0.007, 0.013, 0.012, PO, side * 0.066, oy + 0.098, oz, 0, 0, side * H, 6);
  pCyl(q, 0.013, 0.007, 0.012, PO, side * 0.078, oy + 0.098, oz, 0, 0, side * H, 6);
}

// ── Todo lo estatico del fusil ──
function arg09AddStatic(q, side, hi, BS) {
  const WA = 0x764b2a, WB = 0x5c381e, WC = 0x6a4226;   // nogal
  const ST = 0x24272b, ST2 = 0x2e3136;                 // acero pavonado
  const PO = 0xcfd4da, LE = 0x4a2f1c;                  // pulido, cuero
  const H = Math.PI / 2;

  // ── CULATA DE SEMIPISTOLETE (nogal) ──
  pBox(q, 0.060, 1.09, 0.060, WA, 0, -0.645, -0.032, 0, 0, 0, 0.08);   // caña
  pBox(q, 0.042, 1.02, 0.012, WB, 0, -0.63, -0.066, 0, 0, 0, 0.08);    // vientre (bisel inferior)
  pBox(q, 0.066, 0.42, 0.062, WC, 0, 0.10, -0.042, 0, 0, 0, 0.08);     // cuerpo bajo el cajon
  pBox(q, 0.054, 0.20, 0.052, WA, 0, 0.39, -0.052, -0.14, 0, 0, 0.08); // garganta inclinada
  pBox(q, 0.050, 0.09, 0.050, WB, 0, 0.435, -0.100, -0.55, 0, 0, 0.08); // semipistolete
  pBox(q, 0.058, 0.32, 0.110, WC, 0, 0.64, -0.098, -0.10, 0, 0, 0.08); // cuerpo de culata
  pBox(q, 0.054, 0.22, 0.050, WB, 0, 0.69, -0.150, -0.20, 0, 0, 0.08); // talon
  pBox(q, 0.060, 0.012, 0.145, BS, 0, 0.80, -0.128, -0.10, 0, 0, 0.10); // cantonera bronce plata

  // ── GUARDAMANOS SUPERIOR (del alza a la abrazadera media) ──
  pBox(q, 0.046, 0.646, 0.028, WB, 0, -0.563, 0.012, 0, 0, 0, 0.08);   // cuerpo
  pBox(q, 0.028, 0.646, 0.008, WA, 0, -0.563, 0.030, 0, 0, 0, 0.08);   // bisel superior

  // ── CAÑON ESCALONADO (el tramo oculto bajo el guardamanos se omite) ──
  pCyl(q, 0.024, 0.021, 0.28, ST, 0, -0.16, 0, 0, 0, 0, 8);            // tramo de recamara
  pCyl(q, 0.018, 0.015, 0.472, ST, 0, -1.076, 0, 0, 0, 0, 8);          // tramo delantero conico
  if (hi) pCyl(q, 0.015, 0.012, 0.008, ST2, 0, -1.316, 0, 0, 0, 0, 8); // boca biselada

  // ── PUNTO DE MIRA PROTEGIDO ──
  pBox(q, 0.012, 0.04, 0.012, ST, 0, -1.27, 0.020);                    // rampa
  pBox(q, 0.003, 0.016, 0.014, ST2, 0, -1.27, 0.031);                  // hoja
  if (hi) {
    pBox(q, 0.003, 0.03, 0.030, ST, 0.009, -1.27, 0.026);              // orejeta
    pBox(q, 0.003, 0.03, 0.030, ST, -0.009, -1.27, 0.026);             // orejeta
  }

  // ── BOCACHA EN H + ENGARCE DE BAYONETA + BAQUETA ──
  pBox(q, 0.066, 0.06, 0.066, BS, 0, -1.17, -0.033);                   // bocacha
  pCyl(q, 0.023, 0.023, 0.03, BS, 0, -1.155, 0, 0, 0, 0, 8);           // anillo sobre el cañon
  pBox(q, 0.012, 0.075, 0.014, ST, 0, -1.225, -0.050);                 // engarce de bayoneta
  if (hi) pCyl(q, 0.004, 0.004, 0.10, PO, 0, -1.235, -0.030, 0, 0, 0, 6); // baqueta corta

  // ── ABRAZADERA MEDIA ──
  pBox(q, 0.068, 0.028, 0.078, BS, 0, -0.90, -0.036);                  // sobre la caña
  pBox(q, 0.052, 0.028, 0.034, BS, 0, -0.90, 0.014);                   // sobre el guardamanos

  // ── ALZA TANGENTE GRADUADA ──
  pBox(q, 0.030, 0.12, 0.018, ST, 0, -0.18, 0.030);                    // base
  pBox(q, 0.020, 0.11, 0.005, ST2, 0, -0.18, 0.046, 0.08, 0, 0);       // hoja inclinada
  pBox(q, 0.026, 0.012, 0.010, PO, 0, -0.15, 0.052);                   // corredera con muesca
  if (hi) {
    pBox(q, 0.004, 0.035, 0.024, ST, 0.015, -0.135, 0.044);            // orejeta
    pBox(q, 0.004, 0.035, 0.024, ST, -0.015, -0.135, 0.044);           // orejeta
  }

  // ── CAJON DE MECANISMOS ──
  pCyl(q, 0.029, 0.029, 0.08, ST2, 0, -0.06, 0, 0, 0, 0, 8);           // anillo del cajon
  pBox(q, 0.048, 0.27, 0.034, ST, 0, 0.115, -0.008);                   // cuerpo fresado
  pBox(q, 0.052, 0.035, 0.028, ST2, 0, 0.205, 0.012);                  // puente trasero

  // ── DEPOSITO INTERNO (tapa enrasada) + GUARDAMONTE + GATILLO ──
  pBox(q, 0.024, 0.17, 0.006, ST2, 0, 0.095, -0.075);                  // tapa del deposito
  pa(q, gTor(0.040, 0.004, 4, 6, Math.PI), ST, 0, 0.215, -0.073, 0, H, -H); // guardamonte
  if (hi) pBox(q, 0.005, 0.008, 0.030, ST2, 0, 0.215, -0.088, 0.25, 0, 0);  // gatillo

  // ── PORTAFUSIL DE CUERO Y ANILLAS ──
  if (hi) {
    pa(q, gTor(0.012, 0.003, 4, 6, Math.PI * 2), ST, 0, -0.90, -0.087, 0, H, 0); // anilla delantera
    pa(q, gTor(0.012, 0.003, 4, 6, Math.PI * 2), ST, 0, 0.66, -0.181, 0, H, 0);  // anilla trasera
  }
  const sy0 = -0.90, sz0 = -0.092, sy1 = 0.66, sz1 = -0.187;
  const sLen = Math.hypot(sy1 - sy0, sz1 - sz0);
  const sRot = Math.atan2(sz1 - sz0, sy1 - sy0);
  pBox(q, 0.020, sLen, 0.004, LE, 0, (sy0 + sy1) / 2, (sz0 + sz1) / 2, sRot, 0, 0, 0.10);

  // ── DETALLES: pasador de retroceso y disco de unidad ──
  if (hi) {
    pCyl(q, 0.007, 0.007, 0.070, BS, 0, -0.03, -0.045, 0, 0, H, 6);
    pCyl(q, 0.012, 0.012, 0.004, BS, side * 0.029, 0.66, -0.100, 0, 0, H, 6);
  }
}

// ── Variante 1 draw call (RTS / caso dentro de getGunGeo) ──
export function getGunGeo_ARG_FUSIL_1909(opts) {
  opts = opts || {};
  const side = opts.boltSide === -1 ? -1 : 1;
  const BS = typeof opts.fittingColor === 'number' ? opts.fittingColor : ARG09.FITTING;
  const q = PB();
  arg09AddStatic(q, side, opts.detail !== 'low', BS);
  arg09AddBolt(q, ARG09.BOLT_Y, ARG09.BOLT_Z, side);
  return pbGeo(q);
}

// ── Constructor completo con pivotes (Visor 3D / FPS V.GAI) ──
export function buildWeapon_WEAPON_ARG_FUSIL_1909(T, opts) {
  opts = opts || {};
  const side = opts.boltSide === -1 ? -1 : 1;
  const hi = opts.detail !== 'low';
  const splitBolt = opts.splitBolt !== false;
  const BS = typeof opts.fittingColor === 'number' ? opts.fittingColor : ARG09.FITTING;

  const g = new THREE.Group();
  g.name = 'WEAPON_ARG_FUSIL_1909';
  const gunPivot = new THREE.Group();   // elevacion / apuntado
  const barrel = new THREE.Group();     // grupo de retroceso (fusil completo)
  g.add(gunPivot);
  gunPivot.add(barrel);

  // malla principal fusionada
  const q = PB();
  arg09AddStatic(q, side, hi, BS);
  if (!splitBolt) arg09AddBolt(q, ARG09.BOLT_Y, ARG09.BOLT_Z, side);
  const gunMesh = pbMesh(q, barrel, VCV) || barrel.children[barrel.children.length - 1];

  // cerrojo separado con pivote sobre su propio eje
  let bolt = null;
  if (splitBolt) {
    bolt = new THREE.Group();
    bolt.position.set(0, ARG09.BOLT_Y, ARG09.BOLT_Z);
    bolt.userData.side = side;
    bolt.userData.baseY = ARG09.BOLT_Y;
    const qb = PB();
    arg09AddBolt(qb, 0, 0, side);
    pbMesh(qb, bolt, VCV);
    barrel.add(bolt);
  }

  // boca y fogonazo
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, ARG09.MUZZLE_Y, 0);
  barrel.add(muzzle);

  let muzzleFlash = null;
  if (opts.flash !== false) {
    muzzleFlash = new THREE.Mesh(
      new THREE.ConeGeometry(0.05, 0.16, 6),
      new THREE.MeshBasicMaterial({
        color: 0xffc86a, transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    muzzleFlash.rotation.x = Math.PI;                 // punta hacia -Y
    muzzleFlash.position.set(0, ARG09.MUZZLE_Y - 0.08, 0);
    muzzleFlash.visible = false;
    barrel.add(muzzleFlash);
  }

  if (typeof opts.scale === 'number') g.scale.setScalar(opts.scale);

  g.userData = {
    gunMesh: gunMesh,
    gunPivot: gunPivot,
    barrel: barrel,
    muzzle: muzzle,
    muzzleFlash: muzzleFlash,
    baseBarrelZ: barrel.position.z,
    recoil: 0,
    bolt: bolt,                       // extra opcional, no lo exige el motor
    weaponId: 'WEAPON_ARG_FUSIL_1909',
    modelKey: 'rifle'
  };
  return g;
}

// ── Pose del cerrojo: lift01 = giro de apertura, pull01 = recorrido ──
export function poseBolt_ARG_FUSIL_1909(g, lift01, pull01) {
  const b = g && g.userData ? g.userData.bolt : null;
  if (!b) return;
  const l = Math.min(1, Math.max(0, lift01 || 0));
  const p = Math.min(1, Math.max(0, pull01 || 0));
  b.rotation.y = -b.userData.side * ARG09.BOLT_LIFT * l;
  b.position.y = b.userData.baseY + ARG09.BOLT_TRAVEL * p;
}
