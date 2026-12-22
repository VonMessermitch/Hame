/* ============================================================================
   V.GAI.1.0 · ARMAS DE EISENMARK (NIVELES 1–16, INCLUIDO CAPÍTULO VIII)
   - Integra los modelos 3D reales:
       * Pistola Luger P08:  assets/models/gai/p08_luger_stsndard.glb
       * Fusil Mannlicher M95: assets/models/gai/mannlicher_m95_infanterie_repetier-gewehr_m.95.glb
   - Mantiene intactos todos los nombres originales de las armas en el juego
     (#ammo, P.weapons.*.n, WN17, diálogos/avisos).
   - 1.ª persona VM32:
       * VM32.R.LUG (pistol32 + pivotes articulados para cierre articulado Luger
         ToggleBolt007/008/009, gatillo Trigger002 y cargador Magazine002 + R.lh)
       * VM32.R.RfM (rifle32 + cerrojo recto Bolt_Upper Icosphere.000, gatillo
         separado de Icosphere.008 y peine en-bloc / manos existentes de rifleMech32)
   - 3.ª persona:
       * Jugador (pW.rev con Luger único ocultando pW.rev2; pW.rifle y V20.r9
         con Mannlicher M95 en niveles 1–16)
       * Soldados, tripulación y aliados de Eisenmark en niveles 1–16 (incluido L8)
   ============================================================================ */
(function (root) {
  'use strict';

  var LUGER_URL = 'assets/models/gai/p08_luger_stsndard.glb';
  var MANNLICHER_URL = 'assets/models/gai/mannlicher_m95_infanterie_repetier-gewehr_m.95.glb';

  var api = {
    version: 'V.GAI.1.0',
    urls: {
      luger: LUGER_URL,
      mannlicher: MANNLICHER_URL
    },
    loaded: { luger: false, mannlicher: false },
    loading: { luger: false, mannlicher: false },
    errors: { luger: null, mannlicher: null },
    templates: { luger: null, mannlicher: null },
    cache3p: { lugerPlayer: null, lugerNpc: null, mannlicher: null }
  };

  function isEisenmarkLevel(lv) {
    return typeof lv === 'number' && lv >= 1 && lv <= 16;
  }

  // Aísla la hoja móvil del gatillo (isla #6 de Icosphere.008 en mannlicher_m95 GLB)
  // sin mover el guardamonte ni el cajón del cargador
  function isMannlicherTriggerVertex(x, y, z) {
    return x >= 0.455 && x <= 0.492 && y >= -0.022 && y <= 0.035 && z >= 0.018 && z <= 0.036;
  }

  // Cinemática exacta de cierre articulado tipo Luger P08 (toggle-lock)
  // L = semilongitud de cada biela en espacio GLB (+X adelante, +Y arriba)
  function computeLugerTogglePose(slideZ) {
    var clamped = Math.max(0, Math.min(1, (slideZ || 0) / 0.03));
    var alpha = clamped * 0.92;
    var linkLen = 0.285;
    var breechDx = 2 * linkLen * (Math.cos(alpha) - 1); // negativo (-X en GLB = hacia atrás)
    return {
      alpha: alpha,
      breechDx: breechDx,
      rearRotZ: alpha,
      frontRotZ: -alpha,
      barrelDx: breechDx * 0.14
    };
  }

  function classifyEisenmarkNpcWeapon(wpnHint, lv) {
    if (!isEisenmarkLevel(lv)) return null;
    if (wpnHint === 'p' || wpnHint === 'pistol' || wpnHint === 'revolver' || wpnHint === 'shield') return 'luger';
    if (wpnHint === 'r' || wpnHint === 'rifle' || wpnHint === 'marks' || wpnHint === 'radio' || wpnHint === 'carb') return 'mannlicher';
    return null;
  }

  api.isEisenmarkLevel = isEisenmarkLevel;
  api.isMannlicherTriggerVertex = isMannlicherTriggerVertex;
  api.computeLugerTogglePose = computeLugerTogglePose;
  api.classifyEisenmarkNpcWeapon = classifyEisenmarkNpcWeapon;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    root.EISENMARK_WEAPONS_VGAI = api;
    return;
  }

  var envCubeTex = null;
  var preloadPromises = {};
  var pendingNpcP = [];
  var pendingNpcR = [];

  function currentLevel() {
    return typeof level !== 'undefined' ? level : 0;
  }

  function makeStudioEnvMap() {
    if (envCubeTex || typeof THREE === 'undefined') return envCubeTex;
    var faces = [
      ['#d6e0ea', '#6e6556'],
      ['#d6e0ea', '#6e6556'],
      ['#f6f9fc', '#bcc8d4'],
      ['#4b4438', '#25211a'],
      ['#e2eaf2', '#786e5c'],
      ['#c2cdd8', '#5c5548']
    ];
    var imgs = [];
    for (var i = 0; i < 6; i++) {
      var c = document.createElement('canvas');
      c.width = 16;
      c.height = 16;
      var ctx = c.getContext('2d');
      var g = ctx.createLinearGradient(0, 0, 0, 16);
      g.addColorStop(0, faces[i][0]);
      g.addColorStop(1, faces[i][1]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 16, 16);
      imgs.push(c);
    }
    envCubeTex = new THREE.CubeTexture(imgs);
    envCubeTex.needsUpdate = true;
    return envCubeTex;
  }

  function resolveUploadUrl(url) {
    if (typeof fetch !== 'function') return Promise.resolve(url);
    if (!window.__vgaiUploadSetPromise) {
      window.__vgaiUploadSetPromise = fetch('/api/glb/list')
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (!data || !Array.isArray(data.files)) return null;   // sin servidor de subidas: se usa la ruta del repo
          var map = Object.create(null);
          if (data && Array.isArray(data.files)) {
            for (var i = 0; i < data.files.length; i++) {
              var f = data.files[i];
              if (f && f.name) {
                var u = f.url || ('assets/models/gai/' + encodeURIComponent(f.name));
                map[f.name] = u;
                map[f.name.toLowerCase()] = u;
              }
            }
          }
          return map;
        })
        .catch(function () { return null; });
    }
    return window.__vgaiUploadSetPromise.then(function (map) {
      if (!map) return url;
      var fname = decodeURIComponent(String(url || '').split('/').pop() || '');
      return map[fname] || map[fname.toLowerCase()] || url;
    });
  }

  function styleWeaponMaterials(obj, isViewmodel) {
    var env = makeStudioEnvMap();
    obj.traverse(function (n) {
      if (!n.isMesh) return;
      if (isViewmodel) n.frustumCulled = false;
      var mats = Array.isArray(n.material) ? n.material : [n.material];
      var out = [];
      for (var i = 0; i < mats.length; i++) {
        var m = mats[i] ? mats[i].clone() : new THREE.MeshStandardMaterial({ color: 0x3b3e42 });
        if (env && 'envMap' in m) {
          m.envMap = env;
          m.envMapIntensity = isViewmodel ? 1.35 : 1.05;
        }
        if (typeof m.metalness === 'number') m.metalness = Math.min(0.72, m.metalness);
        if (typeof m.roughness === 'number') m.roughness = Math.max(0.28, m.roughness);
        m.needsUpdate = true;
        out.push(m);
      }
      n.material = Array.isArray(n.material) ? out : out[0];
    });
  }

  function preloadWeapon(id) {
    var url = id === 'luger' ? LUGER_URL : MANNLICHER_URL;
    if (preloadPromises[id]) return preloadPromises[id];
    if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader !== 'function') {
      api.errors[id] = 'THREE.GLTFLoader no disponible';
      return Promise.resolve(null);
    }
    api.loading[id] = true;
    preloadPromises[id] = resolveUploadUrl(url).then(function (resolvedUrl) {
      if (!resolvedUrl) {
        api.loading[id] = false;
        preloadPromises[id] = null;
        return null;
      }
      return new Promise(function (resolve) {
        var loader = new THREE.GLTFLoader();
        loader.load(
          resolvedUrl,
          function (gltf) {
            var sceneRoot = gltf.scene || (gltf.scenes && gltf.scenes[0]);
            if (!sceneRoot) {
              api.loading[id] = false;
              api.errors[id] = 'Escena GLB vacía';
              resolve(null);
              return;
            }
            api.templates[id] = sceneRoot;
            api.loaded[id] = true;
            api.loading[id] = false;
            api.errors[id] = null;
            flushPending(id);
            resolve(sceneRoot);
          },
          undefined,
          function (err) {
            api.loading[id] = false;
            api.errors[id] = (err && (err.message || err.type)) || ('Error cargando ' + resolvedUrl);
            preloadPromises[id] = null;
            resolve(null);
          }
        );
      });
    });
    return preloadPromises[id];
  }

  function findNodeByNameFragment(rootObj, frag) {
    var found = null;
    rootObj.traverse(function (n) {
      if (found) return;
      if (n.name && n.name.indexOf(frag) >= 0) found = n;
    });
    return found;
  }

  // Transforma una copia limpia de un sub-árbol a espacio raíz del GLB (aplicando matrixWorld)
  function bakeWorldGroup(srcNode, rootWorldInv) {
    var T = THREE;
    var g = new T.Group();
    srcNode.updateMatrixWorld(true);
    srcNode.traverse(function (ch) {
      if (!ch.isMesh || !ch.geometry) return;
      var geo = ch.geometry.clone();
      var m = new T.Matrix4().multiplyMatrices(rootWorldInv, ch.matrixWorld);
      geo.applyMatrix4(m);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      var mesh = new T.Mesh(geo, ch.material);
      mesh.frustumCulled = false;
      g.add(mesh);
    });
    return g;
  }

  // Crea un pivote alrededor de (px, py, pz) en espacio GLB para un grupo horneado en mundo GLB
  function wrapAtPivot(bakedGroup, px, py, pz, name) {
    var piv = new THREE.Group();
    piv.name = name || 'vg_pivot';
    piv.position.set(px, py, pz);
    bakedGroup.position.set(-px, -py, -pz);
    piv.add(bakedGroup);
    return piv;
  }

  // ======================== LUGER P08 (1.ª y 3.ª PERSONA) ========================
  // GLB mundo Luger: +X adelante, +Y arriba, +Z derecha; miras y = 0.619; gatillo (0, 0.27)
  // VM32 Luger: rotY(+PI/2) lleva (+X->-Z, +Y->+Y, +Z->+X), escala 0.112, offset (-0.00037, -0.032, -0.042)
  var LUGER_VM_SCALE = 0.112;
  var LUGER_VM_OFF = [-0.00037, -0.032, -0.042];

  function buildLugerVmRig(tpl) {
    var T = THREE;
    tpl.updateMatrixWorld(true);
    var rootInv = new T.Matrix4().copy(tpl.matrixWorld).invert();

    var holder = new T.Group();
    holder.name = 'luger_p08_vm_holder';
    holder.scale.setScalar(LUGER_VM_SCALE);
    holder.rotation.y = Math.PI / 2;
    holder.position.set(LUGER_VM_OFF[0], LUGER_VM_OFF[1], LUGER_VM_OFF[2]);

    var partSpecs = [
      { frag: 'Luger_P08_Body007', role: 'frame' },
      { frag: 'Luger_P08_Body009', role: 'safety' },
      { frag: 'Luger_P08_Body008', role: 'upper' },
      { frag: 'Luger_P08_Barrel_Standard', role: 'barrel' },
      { frag: 'Luger_P08_ToggleBolt009', role: 'breech' },
      { frag: 'Luger_P08_ToggleBolt008', role: 'frontLink' },
      { frag: 'Luger_P08_ToggleBolt007', role: 'rearLink' },
      { frag: 'Luger_P08_Trigger002', role: 'trigger' },
      { frag: 'Luger_P08_Magazine002', role: 'mag' }
    ];

    var parts = {};
    for (var i = 0; i < partSpecs.length; i++) {
      var ps = partSpecs[i];
      var node = findNodeByNameFragment(tpl, ps.frag);
      if (!node) continue;
      var baked = bakeWorldGroup(node, rootInv);
      styleWeaponMaterials(baked, true);
      parts[ps.role] = baked;
    }

    if (parts.frame) holder.add(parts.frame);
    if (parts.safety) holder.add(parts.safety);

    // Conjunto superior (ligerísimo retroceso corto al disparar)
    var upperGroup = new T.Group();
    upperGroup.name = 'luger_upper_recoil';
    if (parts.upper) upperGroup.add(parts.upper);
    if (parts.barrel) upperGroup.add(parts.barrel);
    holder.add(upperGroup);

    var breechGroup = new T.Group();
    breechGroup.name = 'luger_breech';
    if (parts.breech) breechGroup.add(parts.breech);
    holder.add(breechGroup);

    var rearLinkPivot = parts.rearLink ? wrapAtPivot(parts.rearLink, -0.84, 0.53, 0.003, 'luger_rear_link') : null;
    if (rearLinkPivot) holder.add(rearLinkPivot);

    var frontLinkPivot = parts.frontLink ? wrapAtPivot(parts.frontLink, -0.27, 0.53, 0.003, 'luger_front_link') : null;
    if (frontLinkPivot) holder.add(frontLinkPivot);

    var trigPivot = parts.trigger ? wrapAtPivot(parts.trigger, 0.0, 0.27, 0.003, 'luger_trigger') : null;
    if (trigPivot) holder.add(trigPivot);

    var magGroup = new T.Group();
    magGroup.name = 'luger_mag';
    if (parts.mag) magGroup.add(parts.mag);
    holder.add(magGroup);

    // Clon del cargador para la mano izquierda (R.nmag en recarga)
    var magNode = findNodeByNameFragment(tpl, 'Luger_P08_Magazine002');
    var nmagGroup = null;
    if (magNode) {
      var magBaked = bakeWorldGroup(magNode, rootInv);
      styleWeaponMaterials(magBaked, true);
      // Centrar el cargador alrededor de su centro aproximado (-0.52, -0.10, 0)
      var magCenter = wrapAtPivot(magBaked, -0.52, -0.10, 0.003, 'luger_nmag_inner');
      nmagGroup = new T.Group();
      nmagGroup.name = 'luger_nmag_clone';
      nmagGroup.scale.setScalar(LUGER_VM_SCALE);
      nmagGroup.rotation.y = Math.PI / 2;
      nmagGroup.position.set(-0.025, -0.065, -0.055);
      nmagGroup.add(magCenter);
      nmagGroup.visible = false;
    }

    return {
      holder: holder,
      upperGroup: upperGroup,
      breechGroup: breechGroup,
      rearLinkPivot: rearLinkPivot,
      frontLinkPivot: frontLinkPivot,
      trigPivot: trigPivot,
      magGroup: magGroup,
      nmagGroup: nmagGroup
    };
  }

  function hideProceduralPistol(R) {
    if (!R || !R.gun) return;
    if (R.slide) R.slide.visible = false;
    if (R.gr) R.gr.visible = false;
    if (R.trig) R.trig.visible = false;
    if (R.mag) R.mag.visible = false;
    if (R.nmag) R.nmag.visible = false;
    for (var i = 0; i < R.gun.children.length; i++) {
      var ch = R.gun.children[i];
      if (ch.isMesh && ch !== R.lugerHolder) ch.visible = false;
    }
  }

  function attachLugerToViewmodel(R) {
    if (!R || !R.gun || R.lugerAttached || typeof THREE === 'undefined') return;
    R.lugerAttached = true;

    preloadWeapon('luger')
      .then(function (tpl) {
        if (!tpl || R.lugerLoaded) return;
        var rig = buildLugerVmRig(tpl);
        if (!rig) return;

        R.gun.add(rig.holder);
        if (rig.nmagGroup && R.lh) {
          if (R.nmag && !R.nmagProc) {
            R.nmagProc = R.nmag;
            R.nmagProc.visible = false;
          }
          R.lh.add(rig.nmagGroup);
          R.nmag = rig.nmagGroup;
          if (R.b) R.b.nmag = rig.nmagGroup.position.clone();
        }

        // Boca de cañón y ventana de eyección calibradas sobre la geometría P08
        if (R.fx) R.fx.position.set(0, 0.024, -0.156);
        if (R.mz) R.mz.set(0, 0.024, -0.156);
        if (R.ej) R.ej.set(0.010, 0.036, -0.022);

        R.lugerHolder = rig.holder;
        R.lugerUpper = rig.upperGroup;
        R.lugerBreech = rig.breechGroup;
        R.lugerRearLink = rig.rearLinkPivot;
        R.lugerFrontLink = rig.frontLinkPivot;
        R.lugerTrig = rig.trigPivot;
        R.lugerMag = rig.magGroup;
        R.lugerLoaded = true;

        hideProceduralPistol(R);
      })
      .catch(function () {});
  }

  function buildLuger3pTemplate(scaleFactor, offsetVec) {
    var tpl = api.templates.luger;
    if (!tpl || typeof THREE === 'undefined') return null;
    var T = THREE;
    tpl.updateMatrixWorld(true);
    var rootInv = new T.Matrix4().copy(tpl.matrixWorld).invert();

    // Orientación: VM32 (-Z adelante, +Y arriba, +X derecha) -> mR 3P (-Y adelante, +Z arriba, -X derecha)
    var mTo3P = new T.Matrix4()
      .makeTranslation(offsetVec[0], offsetVec[1], offsetVec[2])
      .multiply(new T.Matrix4().makeScale(scaleFactor, scaleFactor, scaleFactor))
      .multiply(new T.Matrix4().makeRotationX(Math.PI / 2))
      .multiply(new T.Matrix4().makeRotationY(Math.PI))
      .multiply(new T.Matrix4().makeTranslation(LUGER_VM_OFF[0], LUGER_VM_OFF[1], LUGER_VM_OFF[2]))
      .multiply(new T.Matrix4().makeScale(LUGER_VM_SCALE, LUGER_VM_SCALE, LUGER_VM_SCALE))
      .multiply(new T.Matrix4().makeRotationY(Math.PI / 2))
      .multiply(rootInv);

    var g = new T.Group();
    g.name = 'vgai_3p_luger_tpl';
    tpl.traverse(function (ch) {
      if (!ch.isMesh || !ch.geometry) return;
      var geo = ch.geometry.clone();
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(mTo3P, ch.matrixWorld));
      if (!geo.attributes.normal) geo.computeVertexNormals();
      var m = new T.Mesh(geo, ch.material);
      g.add(m);
    });
    styleWeaponMaterials(g, false);
    return g;
  }

  function make3pLugerMesh(forPlayer) {
    if (!api.loaded.luger || typeof THREE === 'undefined') return null;
    var key = forPlayer ? 'lugerPlayer' : 'lugerNpc';
    if (!api.cache3p[key]) {
      // pW.rev es más estilizada (escala 2.25 sobre VM32 = ~0.50 u); NPCs en mR (~0.36 u)
      api.cache3p[key] = forPlayer
        ? buildLuger3pTemplate(2.25, [0, -0.10, -0.02])
        : buildLuger3pTemplate(1.65, [0, -0.06, -0.01]);
    }
    var src = api.cache3p[key];
    if (!src) return null;
    var clone = src.clone(true);
    clone.name = 'vgai_3p_luger';
    return clone;
  }

  // ==================== MANNLICHER M95 (1.ª y 3.ª PERSONA) ====================
  // GLB mundo Mannlicher: -X adelante, +Y arriba, centro Z = +0.0277, manija cerrojo en -Z
  // Pre-centrar Z (-0.0277) y rotar rotY(-PI/2) lleva (-X->-Z, +Y->+Y, -Z'->+X derecha)
  var MANN_VM_PRE_Z = -0.0277;
  var MANN_VM_SCALE = 0.64;
  var MANN_VM_OFF = [0, -0.040, -0.273];

  function splitTriggerGeometry(geoWorld, rootInv, meshMatrixWorld) {
    var T = THREE;
    var toGlbWorld = new T.Matrix4().multiplyMatrices(rootInv, meshMatrixWorld);
    var pos = geoWorld.attributes.position;
    var norm = geoWorld.attributes.normal;
    var uv = geoWorld.attributes.uv;
    var idxAttr = geoWorld.index;

    var guardPos = [], guardNorm = [], guardUv = [];
    var trigPos = [], trigNorm = [], trigUv = [];

    function pushVert(vIdx, pArr, nArr, uArr) {
      pArr.push(pos.getX(vIdx), pos.getY(vIdx), pos.getZ(vIdx));
      if (norm) nArr.push(norm.getX(vIdx), norm.getY(vIdx), norm.getZ(vIdx));
      if (uv) uArr.push(uv.getX(vIdx), uv.getY(vIdx));
    }

    var triCount = idxAttr ? (idxAttr.count / 3) : (pos.count / 3);
    var vTmp = new T.Vector3();

    for (var t = 0; t < triCount; t++) {
      var i0 = idxAttr ? idxAttr.getX(t * 3) : t * 3;
      var i1 = idxAttr ? idxAttr.getX(t * 3 + 1) : t * 3 + 1;
      var i2 = idxAttr ? idxAttr.getX(t * 3 + 2) : t * 3 + 2;

      vTmp.set(pos.getX(i0), pos.getY(i0), pos.getZ(i0)).applyMatrix4(toGlbWorld);
      var isTrig = isMannlicherTriggerVertex(vTmp.x, vTmp.y, vTmp.z);
      if (isTrig) {
        pushVert(i0, trigPos, trigNorm, trigUv);
        pushVert(i1, trigPos, trigNorm, trigUv);
        pushVert(i2, trigPos, trigNorm, trigUv);
      } else {
        pushVert(i0, guardPos, guardNorm, guardUv);
        pushVert(i1, guardPos, guardNorm, guardUv);
        pushVert(i2, guardPos, guardNorm, guardUv);
      }
    }

    function makeGeo(pArr, nArr, uArr) {
      if (!pArr.length) return null;
      var g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pArr, 3));
      if (nArr.length) g.setAttribute('normal', new T.Float32BufferAttribute(nArr, 3));
      else g.computeVertexNormals();
      if (uArr.length) g.setAttribute('uv', new T.Float32BufferAttribute(uArr, 2));
      return g;
    }

    return {
      guardGeo: makeGeo(guardPos, guardNorm, guardUv),
      trigGeo: makeGeo(trigPos, trigNorm, trigUv)
    };
  }

  function buildMannlicherVmRig(tpl) {
    var T = THREE;
    tpl.updateMatrixWorld(true);
    var rootInv = new T.Matrix4().copy(tpl.matrixWorld).invert();

    var holder = new T.Group();
    holder.name = 'mannlicher_m95_vm_holder';

    var mVm = new T.Matrix4()
      .makeTranslation(MANN_VM_OFF[0], MANN_VM_OFF[1], MANN_VM_OFF[2])
      .multiply(new T.Matrix4().makeScale(MANN_VM_SCALE, MANN_VM_SCALE, MANN_VM_SCALE))
      .multiply(new T.Matrix4().makeRotationY(-Math.PI / 2))
      .multiply(new T.Matrix4().makeTranslation(0, 0, MANN_VM_PRE_Z))
      .multiply(rootInv);

    var boltGroup = new T.Group();
    boltGroup.name = 'mannlicher_bolt_group';
    // En espacio VM32, pivote del cerrojo sobre el eje de la recámara (0, 0.028, 0)
    boltGroup.position.set(0, 0.028, 0);
    holder.add(boltGroup);

    var trigGroup = new T.Group();
    trigGroup.name = 'mannlicher_trig_group';
    // Pivote del gatillo en VM32: (0, -0.022, 0.028)
    trigGroup.position.set(0, -0.022, 0.028);
    holder.add(trigGroup);

    tpl.traverse(function (n) {
      if (!n.isMesh || !n.geometry) return;
      var parentName = (n.parent && n.parent.name) || n.name || '';
      var isBolt = parentName.indexOf('Icosphere.000') >= 0;
      var isTrigMesh = parentName.indexOf('Icosphere.008') >= 0;

      if (isTrigMesh) {
        var split = splitTriggerGeometry(n.geometry, rootInv, n.matrixWorld);
        if (split.guardGeo) {
          split.guardGeo.applyMatrix4(new T.Matrix4().multiplyMatrices(mVm, n.matrixWorld));
          var guardM = new T.Mesh(split.guardGeo, n.material);
          guardM.frustumCulled = false;
          holder.add(guardM);
        }
        if (split.trigGeo) {
          split.trigGeo.applyMatrix4(new T.Matrix4().multiplyMatrices(mVm, n.matrixWorld));
          split.trigGeo.translate(0, 0.022, -0.028);
          var trigM = new T.Mesh(split.trigGeo, n.material);
          trigM.frustumCulled = false;
          trigGroup.add(trigM);
        }
        return;
      }

      var geo = n.geometry.clone();
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(mVm, n.matrixWorld));
      if (!geo.attributes.normal) geo.computeVertexNormals();

      if (isBolt) {
        geo.translate(0, -0.028, 0);
        var boltM = new T.Mesh(geo, n.material);
        boltM.frustumCulled = false;
        boltGroup.add(boltM);
      } else {
        var bodyM = new T.Mesh(geo, n.material);
        bodyM.frustumCulled = false;
        holder.add(bodyM);
      }
    });

    styleWeaponMaterials(holder, true);

    return {
      holder: holder,
      boltGroup: boltGroup,
      trigGroup: trigGroup
    };
  }

  function hideProceduralRifle(R) {
    if (!R || !R.gun) return;
    for (var i = 0; i < R.gun.children.length; i++) {
      var ch = R.gun.children[i];
      if (ch.isMesh && ch !== R.mnHolder) ch.visible = false;
    }
    if (R.bolt) {
      for (var bi = 0; bi < R.bolt.children.length; bi++) {
        if (R.bolt.children[bi].isMesh) R.bolt.children[bi].visible = false;
      }
    }
    if (R.trig) {
      for (var ti = 0; ti < R.trig.children.length; ti++) {
        if (R.trig.children[ti].isMesh) R.trig.children[ti].visible = false;
      }
    }
    if (R.bay) R.bay.visible = false;
  }

  function attachMannlicherToViewmodel(R) {
    if (!R || !R.gun || R.mnAttached || typeof THREE === 'undefined') return;
    R.mnAttached = true;

    preloadWeapon('mannlicher')
      .then(function (tpl) {
        if (!tpl || R.mnLoaded) return;
        var rig = buildMannlicherVmRig(tpl);
        if (!rig) return;

        R.gun.add(rig.holder);
        R.mnHolder = rig.holder;
        R.mnBolt = rig.boltGroup;
        R.mnTrig = rig.trigGroup;

        if (R.fx) R.fx.position.set(0, 0.0246, -0.918);
        if (R.mz) R.mz.set(0, 0.0246, -0.918);
        if (R.ej) R.ej.set(0.014, 0.038, -0.055);
        if (R.clip) {
          R.clip.position.set(0, 0.058, -0.050);
          if (R.b) R.b.clip = R.clip.position.clone();
        }
        if (R.knob) R.knob.set(0.064, -0.004, 0.002);
        if (R.rhB && R.knob) {
          R.rhB.position.copy(R.knob);
          if (R.b) R.b.rhB = R.rhB.position.clone();
        }

        R.mnLoaded = true;
        hideProceduralRifle(R);
      })
      .catch(function () {});
  }

  function buildMannlicher3pTemplate() {
    var tpl = api.templates.mannlicher;
    if (!tpl || typeof THREE === 'undefined') return null;
    var T = THREE;
    tpl.updateMatrixWorld(true);
    var rootInv = new T.Matrix4().copy(tpl.matrixWorld).invert();

    // VM32 (-Z adelante, +Y arriba, +X derecha) -> mkRifle 3P (-Y adelante, +Z arriba, -X derecha)
    var mTo3P = new T.Matrix4()
      .makeTranslation(0, 0.05, 0)
      .multiply(new T.Matrix4().makeScale(1.62, 1.62, 1.62))
      .multiply(new T.Matrix4().makeRotationX(Math.PI / 2))
      .multiply(new T.Matrix4().makeRotationY(Math.PI))
      .multiply(new T.Matrix4().makeTranslation(MANN_VM_OFF[0], MANN_VM_OFF[1], MANN_VM_OFF[2]))
      .multiply(new T.Matrix4().makeScale(MANN_VM_SCALE, MANN_VM_SCALE, MANN_VM_SCALE))
      .multiply(new T.Matrix4().makeRotationY(-Math.PI / 2))
      .multiply(new T.Matrix4().makeTranslation(0, 0, MANN_VM_PRE_Z))
      .multiply(rootInv);

    var g = new T.Group();
    g.name = 'vgai_3p_mannlicher_tpl';
    tpl.traverse(function (ch) {
      if (!ch.isMesh || !ch.geometry) return;
      var geo = ch.geometry.clone();
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(mTo3P, ch.matrixWorld));
      if (!geo.attributes.normal) geo.computeVertexNormals();
      g.add(new T.Mesh(geo, ch.material));
    });
    styleWeaponMaterials(g, false);
    return g;
  }

  function make3pMannlicherMesh() {
    if (!api.loaded.mannlicher || typeof THREE === 'undefined') return null;
    if (!api.cache3p.mannlicher) {
      api.cache3p.mannlicher = buildMannlicher3pTemplate();
    }
    var src = api.cache3p.mannlicher;
    if (!src) return null;
    var clone = src.clone(true);
    clone.name = 'vgai_3p_mannlicher';
    return clone;
  }

  // ==================== SKINNERS 3.ª PERSONA ====================
  function attachLugerToGroup3P(container, forceHideSiblings, forPlayer) {
    if (!container || typeof THREE === 'undefined') return container;
    for (var j = 0; j < container.children.length; j++) {
      if (container.children[j].name === 'vgai_3p_luger') {
        container.children[j].visible = true;
        if (forceHideSiblings) {
          for (var s = 0; s < container.children.length; s++) {
            if (container.children[s] !== container.children[j]) container.children[s].visible = false;
          }
        }
        return container;
      }
    }
    if (!api.loaded.luger) {
      pendingNpcP.push({ container: container, forceHideSiblings: !!forceHideSiblings, forPlayer: !!forPlayer });
      preloadWeapon('luger').catch(function () {});
      return container;
    }
    if (forceHideSiblings) {
      for (var i = 0; i < container.children.length; i++) {
        container.children[i].visible = false;
      }
    }
    var m = make3pLugerMesh(forPlayer);
    if (m) container.add(m);
    return container;
  }

  function skinEntityPistolLuger(n) {
    if (!n || !n.g || !n.g.userData || typeof THREE === 'undefined') return;
    if (n.pis) {
      attachLugerToGroup3P(n.pis, true, false);
    } else if (n.wpn === 'p' && n.g.userData.mR) {
      attachLugerToGroup3P(n.g.userData.mR, false, false);
    }
  }

  function attachMannlicherToGroup3P(container) {
    if (!container || typeof THREE === 'undefined') return container;
    for (var j = 0; j < container.children.length; j++) {
      if (container.children[j].name === 'vgai_3p_mannlicher') {
        container.children[j].visible = true;
        for (var k = 0; k < container.children.length; k++) {
          if (container.children[k] !== container.children[j]) container.children[k].visible = false;
        }
        return container;
      }
    }
    if (!api.loaded.mannlicher) {
      pendingNpcR.push({ container: container });
      preloadWeapon('mannlicher').catch(function () {});
      return container;
    }
    for (var i = 0; i < container.children.length; i++) {
      container.children[i].visible = false;
    }
    var m = make3pMannlicherMesh();
    if (m) container.add(m);
    return container;
  }

  function resolveRifleSubGroup(mR) {
    if (!mR || typeof THREE === 'undefined') return null;
    for (var i = 0; i < mR.children.length; i++) {
      if (mR.children[i].name === 'vgai_eis_rif') return mR.children[i];
    }
    var grp = new THREE.Group();
    grp.name = 'vgai_eis_rif';
    var chs = mR.children.slice();
    for (var c = 0; c < chs.length; c++) {
      var ch = chs[c];
      if (!ch) continue;
      if (ch.name && (ch.name.indexOf('luger') >= 0 || ch.name.indexOf('steyr') >= 0 || ch.name.indexOf('nambu') >= 0 || ch.name === 'pistol38')) continue;
      grp.add(ch);
    }
    mR.add(grp);
    return grp;
  }

  function skinEntityRifleMannlicher(target) {
    if (!target) return;
    var container = null;
    if (target.rif && target.rif.isObject3D) {
      container = target.rif;
    } else if (target.g && target.g.userData && target.g.userData.mR) {
      container = resolveRifleSubGroup(target.g.userData.mR);
      if (container) target.rif = container;
    } else if (target.userData && target.userData.mR) {
      container = resolveRifleSubGroup(target.userData.mR);
    }
    if (container) attachMannlicherToGroup3P(container);
  }

  function syncPlayerThirdPerson() {
    try {
      if (typeof pW === 'undefined' || !pW || typeof THREE === 'undefined') return;
      var inEis = isEisenmarkLevel(currentLevel());

      // Pistola Luger P08 en 3.ª persona (pW.rev)
      if (pW.rev) {
        if (inEis && api.loaded.luger && !pW.rev._vgLugerWrap) {
          var lw = make3pLugerMesh(true);
          if (lw) {
            lw.name = 'vgai_p3_luger';
            pW.rev.add(lw);
            pW.rev._vgLugerWrap = lw;
          }
        }
        var hasLug = !!(inEis && pW.rev._vgLugerWrap);
        for (var i = 0; i < pW.rev.children.length; i++) {
          var ch = pW.rev.children[i];
          if (ch === pW.rev._vgLugerWrap) ch.visible = hasLug;
          else if (hasLug) ch.visible = false;
          else if (!ch.name || ch.name.indexOf('vgai_') !== 0) ch.visible = true;
        }
        if (hasLug && pW.rev2 && typeof P !== 'undefined' && P && P.cur === 'revolver') {
          pW.rev2.visible = false;
        }
      }

      // Fusil Mannlicher M95 en 3.ª persona (pW.rifle)
      if (pW.rifle) {
        if (inEis && api.loaded.mannlicher && !pW.rifle._vgMannWrap) {
          var mw = make3pMannlicherMesh();
          if (mw) {
            mw.name = 'vgai_p3_mannlicher';
            pW.rifle.add(mw);
            pW.rifle._vgMannWrap = mw;
          }
        }
        var hasMn = !!(inEis && pW.rifle._vgMannWrap);
        for (var j = 0; j < pW.rifle.children.length; j++) {
          var rc = pW.rifle.children[j];
          var isOtherVg = rc.name && rc.name.indexOf('vgai_p3_') === 0 && rc !== pW.rifle._vgMannWrap;
          if (hasMn) {
            rc.visible = rc === pW.rifle._vgMannWrap;
          } else if (rc === pW.rifle._vgMannWrap) {
            rc.visible = false;
          } else if (!inEis && !isOtherVg && !(typeof window.RIFLES_VGAI !== 'undefined' && window.RIFLES_VGAI && window.RIFLES_VGAI.getActiveRifleIdForWeapon && window.RIFLES_VGAI.getActiveRifleIdForWeapon(typeof P !== 'undefined' && P ? P.cur : 'rifle'))) {
            rc.visible = true;
          }
        }
      }
    } catch (_) {}
  }

  function flushPending(id) {
    if (id === 'luger') {
      while (pendingNpcP.length) {
        var it = pendingNpcP.shift();
        attachLugerToGroup3P(it.container, it.forceHideSiblings, it.forPlayer);
      }
    } else if (id === 'mannlicher') {
      while (pendingNpcR.length) {
        var rt = pendingNpcR.shift();
        attachMannlicherToGroup3P(rt.container);
      }
    }
    syncPlayerThirdPerson();
  }

  // ==================== VIEWMODELS VM32.R.LUG & VM32.R.RfM ====================
  function ensureEisenmarkViewmodels() {
    if (typeof VM32 === 'undefined' || !VM32 || !VM32.R || typeof VM13 === 'undefined' || !VM13.scene) return;
    var track = ['bolt', 'mag', 'nmag', 'slide', 'clip', 'rnds', 'rhB'];

    if (!VM32.R.LUG && typeof pistol32 === 'function') {
      var rp = pistol32();
      rp.key = 'LUG';
      rp.vgEisWeapon = 'luger';
      rp.root.rotation.order = 'YXZ';
      rp.hip = [0.11, -0.102, -0.35];
      rp.aim = [0, -0.0374, -0.31];
      rp.W = { kz: 0.72, kr: 1.25, sw: 0.7, imp: 2.05 };
      VM13.scene.add(rp.root);
      rp.b = {};
      for (var i = 0; i < track.length; i++) {
        if (rp[track[i]]) rp.b[track[i]] = rp[track[i]].position.clone();
      }
      VM32.R.LUG = rp;
    }
    if (VM32.R.LUG && !VM32.R.LUG.lugerAttached) {
      attachLugerToViewmodel(VM32.R.LUG);
    }

    if (!VM32.R.RfM && typeof rifle32 === 'function') {
      var rr = rifle32(false);
      rr.key = 'RfM';
      rr.vgEisWeapon = 'mannlicher';
      rr.root.rotation.order = 'YXZ';
      rr.hip = [0.115, -0.104, -0.35];
      rr.aim = [0, -0.0465, -0.25];
      rr.W = { kz: 1.0, kr: 1.0, sw: 1.25, imp: 3.2 };
      VM13.scene.add(rr.root);
      rr.b = {};
      for (var j = 0; j < track.length; j++) {
        if (rr[track[j]]) rr.b[track[j]] = rr[track[j]].position.clone();
      }
      VM32.R.RfM = rr;
    }
    if (VM32.R.RfM && !VM32.R.RfM.mnAttached) {
      attachMannlicherToViewmodel(VM32.R.RfM);
    }

    syncPlayerThirdPerson();
  }

  function skinExistingLevel8Units() {
    try {
      if (typeof L8 !== 'undefined' && L8) {
        if (Array.isArray(L8.rid)) {
          for (var i = 0; i < L8.rid.length; i++) {
            var rg = L8.rid[i];
            if (!rg || rg === (typeof P !== 'undefined' ? P.g : null)) continue;
            if (typeof allies !== 'undefined' && Array.isArray(allies)) {
              var al = allies.find(function (a) { return a.g === rg; });
              if (al) {
                if (al.role !== 'Apoyo') skinEntityRifleMannlicher(al);
                continue;
              }
            }
            if (typeof officer !== 'undefined' && officer && officer.g === rg) continue;
            skinEntityRifleMannlicher(rg);
          }
        }
        if (L8.lt && L8.lt.userData && L8.lt.userData.mR) {
          attachLugerToGroup3P(L8.lt.userData.mR, true, false);
        }
        if (L8.cap && L8.cap.userData && L8.cap.userData.mR) {
          attachLugerToGroup3P(L8.cap.userData.mR, true, false);
        }
      }
      if (typeof allies !== 'undefined' && Array.isArray(allies)) {
        for (var j = 0; j < allies.length; j++) {
          var a = allies[j];
          if (a && a.role !== 'Apoyo' && a.g && a.g.userData && a.g.userData.mR) {
            skinEntityRifleMannlicher(a);
          }
        }
      }
    } catch (_) {}
  }

  // ==================== INSTALACIÓN DE HOOKS ====================
  function installHooks() {
    if (api._hooksInstalled) return;
    api._hooksInstalled = true;

    preloadWeapon('luger').catch(function () {});
    preloadWeapon('mannlicher').catch(function () {});

    // 1. vmBuild32: construir VM32.R.LUG y VM32.R.RfM
    if (typeof window.vmBuild32 === 'function' && !window.vmBuild32._eisWpnVg) {
      var _vb = window.vmBuild32;
      window.vmBuild32 = function () {
        var r = _vb.apply(this, arguments);
        ensureEisenmarkViewmodels();
        return r;
      };
      window.vmBuild32._eisWpnVg = true;
    }

    // 2. vmKey32: usar LUG (pistola) y RfM (fusil) en Niveles 1–16 (incluido Cap. VIII)
    if (typeof window.vmKey32 === 'function' && !window.vmKey32._eisWpnVg) {
      var _vk = window.vmKey32;
      window.vmKey32 = function () {
        var k = _vk.apply(this, arguments);
        var lv = currentLevel();
        if (!isEisenmarkLevel(lv)) return k;
        if (typeof P === 'undefined' || !P || P.mg) return k;
        if (k === 'MG' || k === 'AT' || k === 'sb') return k;

        ensureEisenmarkViewmodels();
        var R = (typeof VM32 !== 'undefined' && VM32 && VM32.R) ? VM32.R : null;
        if (!R) return k;

        var seqShow = (typeof VM13 !== 'undefined' && VM13 && VM13.seq && VM13.seq.show) ? VM13.seq.show : null;
        var wantPistol = seqShow === 'P' || (P.cur === 'revolver' && k !== 'sb');
        var wantRifle = seqShow === 'Rf' || P.cur === 'rifle';

        if (wantPistol && R.LUG && R.LUG.lugerLoaded) return 'LUG';
        if (wantRifle && R.RfM && R.RfM.mnLoaded) return 'RfM';
        return k;
      };
      window.vmKey32._eisWpnVg = true;
    }

    // 3. Animación pistola Luger P08 en pistolMech32 (cierre toggle, gatillo y cargador)
    if (typeof window.pistolMech32 === 'function' && !window.pistolMech32._eisWpnVg) {
      var _pm = window.pistolMech32;
      window.pistolMech32 = function (R, rl, w) {
        var res = _pm.apply(this, arguments);
        if (R && R.vgEisWeapon === 'luger' && R.lugerLoaded) {
          hideProceduralPistol(R);

          var slideZ = R.slide ? R.slide.position.z : 0;
          var ins = (typeof level !== 'undefined' && level >= 13 && typeof VM13 !== 'undefined') ? (VM13.ins || 0) : (typeof VM32 !== 'undefined' ? (VM32.ins || 0) : 0);
          if (ins > 0 && rl < 0 && typeof win32 === 'function') {
            var u = 1 - ins / 2.4;
            var s2 = win32(u, 0.35, 0.45, 0.6, 0.7);
            slideZ = Math.max(slideZ, s2 * 0.015);
          }

          var pose = computeLugerTogglePose(slideZ);
          if (R.lugerBreech) R.lugerBreech.position.x = pose.breechDx;
          if (R.lugerRearLink) R.lugerRearLink.rotation.z = pose.rearRotZ;
          if (R.lugerFrontLink) {
            R.lugerFrontLink.position.x = -0.27 + pose.breechDx;
            R.lugerFrontLink.rotation.z = pose.frontRotZ;
          }
          if (R.lugerUpper) R.lugerUpper.position.x = pose.barrelDx;

          if (R.lugerTrig) {
            R.lugerTrig.rotation.z = (typeof VM32 !== 'undefined' && VM32.trT > 0) ? -0.34 : 0;
          }

          if (R.lugerMag) {
            R.lugerMag.position.set(0, 0, 0);
            R.lugerMag.visible = true;
            if (rl >= 0 && rl > 0.12) {
              var ez = typeof ez32 === 'function' ? ez32 : function (x) { return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); };
              var d = ez((rl - 0.12) / 0.13);
              if (rl < 0.72) {
                // Deslizamiento hacia abajo siguiendo el ángulo característico de la culata Luger
                R.lugerMag.position.set(-d * 1.15, -d * 2.1, 0);
              }
              R.lugerMag.visible = rl < 0.25 || rl > 0.72;
            }
          }
        }
        return res;
      };
      window.pistolMech32._eisWpnVg = true;
    }

    // 4. Animación fusil Mannlicher M95 en rifleMech32 (cerrojo recto + gatillo + peine/manos)
    if (typeof window.rifleMech32 === 'function' && !window.rifleMech32._eisWpnVg) {
      var _rm = window.rifleMech32;
      window.rifleMech32 = function (R, rl, w) {
        var res = _rm.apply(this, arguments);
        if (R && R.vgEisWeapon === 'mannlicher' && R.mnLoaded) {
          hideProceduralRifle(R);
          var boltDz = (R.bolt && R.b && R.b.bolt) ? (R.bolt.position.z - R.b.bolt.z) : 0;
          var boltRotZ = R.bolt ? R.bolt.rotation.z : 0;

          var ins = (typeof level !== 'undefined' && level >= 13 && typeof VM13 !== 'undefined') ? (VM13.ins || 0) : (typeof VM32 !== 'undefined' ? (VM32.ins || 0) : 0);
          if (ins > 0 && rl < 0 && typeof win32 === 'function') {
            var u = 1 - ins / 2.4;
            var s2 = win32(u, 0.35, 0.45, 0.6, 0.7);
            boltDz = Math.max(boltDz, s2 * 0.042);
            boltRotZ = Math.max(boltRotZ, s2 * 1.15);
          }

          if (R.mnBolt) {
            // El Mannlicher M95 es de cerrojo recto: retroceso lineal con mínimo cabeceo de leva
            R.mnBolt.position.z = boltDz * 1.05;
            R.mnBolt.rotation.z = boltRotZ * 0.10;
          }
          if (R.mnTrig) {
            R.mnTrig.rotation.x = (typeof VM32 !== 'undefined' && VM32.trT > 0) ? -0.34 : 0;
          }
        }
        return res;
      };
      window.rifleMech32._eisWpnVg = true;
    }

    // 5. shot32: redirigir fogonazo, humo, vainas y retroceso hacia LUG y RfM en Niveles 1–16
    if (typeof window.shot32 === 'function' && !window.shot32._eisWpnVg) {
      var _sh = window.shot32;
      window.shot32 = function (c) {
        var lv = currentLevel();
        if (isEisenmarkLevel(lv) && typeof VM32 !== 'undefined' && VM32 && VM32.R) {
          if (c === 'revolver' && VM32.R.LUG && VM32.R.LUG.lugerLoaded) {
            var prevP = VM32.R.P;
            var prevRv = VM32.R.rv;
            VM32.R.P = VM32.R.LUG;
            VM32.R.rv = VM32.R.LUG;
            try {
              return _sh.apply(this, arguments);
            } finally {
              VM32.R.P = prevP;
              VM32.R.rv = prevRv;
            }
          }
          if (c === 'rifle' && VM32.R.RfM && VM32.R.RfM.mnLoaded) {
            var prevRf = VM32.R.Rf;
            VM32.R.Rf = VM32.R.RfM;
            try {
              return _sh.apply(this, arguments);
            } finally {
              VM32.R.Rf = prevRf;
            }
          }
        }
        return _sh.apply(this, arguments);
      };
      window.shot32._eisWpnVg = true;
    }

    // 6. animP + V20.r9 + pW.rev2: sincronizar jugador en 3.ª persona (incluidos L8, L10, L11)
    if (typeof window.animP === 'function' && !window.animP._eisWpnVg) {
      var _ap = window.animP;
      window.animP = function () {
        var res = _ap.apply(this, arguments);
        syncPlayerThirdPerson();
        try {
          if (isEisenmarkLevel(currentLevel()) && typeof pW !== 'undefined' && pW &&
            typeof P !== 'undefined' && P && !P.mg && !(P.swT >= 0) && !(P.swC > 0)) {
            if (pW.rev2 && P.cur === 'revolver' && pW.rev && pW.rev._vgLugerWrap) {
              pW.rev2.visible = false;
            }
            if (typeof V20 !== 'undefined' && V20 && V20.r9 && V20.r9.visible &&
              P.cur === 'rifle' && pW.rifle && pW.rifle._vgMannWrap) {
              pW.rifle.position.copy(V20.r9.position);
              pW.rifle.rotation.copy(V20.r9.rotation);
              V20.r9.visible = false;
              pW.rifle.visible = true;
            }
          }
        } catch (_) {}
        return res;
      };
      window.animP._eisWpnVg = true;
    }

    // 7. Unidades y aliados de Eisenmark en Niveles 1–16 (L1–10, L8, L9, L10, L11, L12, L13, L14, L15, L16)
    if (typeof window.assignBots === 'function' && !window.assignBots._eisWpnVg) {
      var _ab = window.assignBots;
      window.assignBots = function () {
        var res = _ab.apply(this, arguments);
        if (isEisenmarkLevel(currentLevel()) && typeof allies !== 'undefined' && Array.isArray(allies)) {
          for (var i = 0; i < allies.length; i++) {
            var a = allies[i];
            if (a && a.role !== 'Apoyo') skinEntityRifleMannlicher(a);
          }
        }
        return res;
      };
      window.assignBots._eisWpnVg = true;
    }

    if (typeof window.startLevel8 === 'function' && !window.startLevel8._eisWpnVg) {
      var _sl8 = window.startLevel8;
      window.startLevel8 = function () {
        var res = _sl8.apply(this, arguments);
        skinExistingLevel8Units();
        ensureEisenmarkViewmodels();
        return res;
      };
      window.startLevel8._eisWpnVg = true;
    }

    if (typeof window.capGo === 'function' && !window.capGo._eisWpnVg) {
      var _cg8 = window.capGo;
      window.capGo = function () {
        var res = _cg8.apply(this, arguments);
        if (typeof L8 !== 'undefined' && L8 && L8.cap && L8.cap.userData && L8.cap.userData.mR) {
          attachLugerToGroup3P(L8.cap.userData.mR, true, false);
        }
        return res;
      };
      window.capGo._eisWpnVg = true;
    }

    if (typeof window.mkGar === 'function' && !window.mkGar._eisWpnVg) {
      var _mg = window.mkGar;
      window.mkGar = function (i, kind) {
        var s = _mg.apply(this, arguments);
        if (s && isEisenmarkLevel(currentLevel()) && kind !== 'mg') {
          skinEntityRifleMannlicher(s);
        }
        return s;
      };
      window.mkGar._eisWpnVg = true;
    }

    if (typeof window.eisGar === 'function' && !window.eisGar._eisWpnVg) {
      var _eg = window.eisGar;
      window.eisGar = function (s, role) {
        var res = _eg.apply(this, arguments);
        if (s && isEisenmarkLevel(currentLevel())) {
          if (role === 'rifle' || role === 'marks' || role === 'radio') {
            skinEntityRifleMannlicher(s);
          } else if (role === 'shield' && s.g && s.g.userData && s.g.userData.mR) {
            attachLugerToGroup3P(s.g.userData.mR, true, false);
          }
        }
        return res;
      };
      window.eisGar._eisWpnVg = true;
    }

    if (typeof window.eisOn === 'function' && !window.eisOn._eisWpnVg) {
      var _eo = window.eisOn;
      window.eisOn = function () {
        var res = _eo.apply(this, arguments);
        if (typeof allies !== 'undefined' && Array.isArray(allies)) {
          for (var i = 0; i < allies.length; i++) {
            var a = allies[i];
            if (a && a.role !== 'Apoyo') skinEntityRifleMannlicher(a);
          }
        }
        syncPlayerThirdPerson();
        return res;
      };
      window.eisOn._eisWpnVg = true;
    }

    if (typeof window.npc11 === 'function' && !window.npc11._eisWpnVg) {
      var _n11 = window.npc11;
      window.npc11 = function (x, z, o) {
        var n = _n11.apply(this, arguments);
        if (n && o && o.gun && o.gun !== 'mg' && isEisenmarkLevel(currentLevel())) {
          skinEntityRifleMannlicher(n);
        }
        return n;
      };
      window.npc11._eisWpnVg = true;
    }

    if (typeof window.lugyMesh13 === 'function' && !window.lugyMesh13._eisWpnVg) {
      var _lm13 = window.lugyMesh13;
      window.lugyMesh13 = function () {
        var g = _lm13.apply(this, arguments);
        if (g && isEisenmarkLevel(currentLevel())) {
          attachLugerToGroup3P(g, true, false);
        }
        return g;
      };
      window.lugyMesh13._eisWpnVg = true;
    }

    if (typeof window.airKit12 === 'function' && !window.airKit12._eisWpnVg) {
      var _ak12 = window.airKit12;
      window.airKit12 = function (n) {
        var res = _ak12.apply(this, arguments);
        if (n && n.pis && isEisenmarkLevel(n.lv || currentLevel())) skinEntityPistolLuger(n);
        return res;
      };
      window.airKit12._eisWpnVg = true;
    }

    if (typeof window.kit13 === 'function' && !window.kit13._eisWpnVg) {
      var _k13 = window.kit13;
      window.kit13 = function (n) {
        var res = _k13.apply(this, arguments);
        if (n && n.pis && isEisenmarkLevel(n.lv || currentLevel())) skinEntityPistolLuger(n);
        return res;
      };
      window.kit13._eisWpnVg = true;
    }

    if (typeof window.surv13 === 'function' && !window.surv13._eisWpnVg) {
      var _sv13 = window.surv13;
      window.surv13 = function () {
        var n = _sv13.apply(this, arguments);
        if (n && isEisenmarkLevel(n.lv || currentLevel())) skinEntityPistolLuger(n);
        return n;
      };
      window.surv13._eisWpnVg = true;
    }

    if (typeof window.crewNpc14 === 'function' && !window.crewNpc14._eisWpnVg) {
      var _cn14 = window.crewNpc14;
      window.crewNpc14 = function () {
        var n = _cn14.apply(this, arguments);
        if (n && isEisenmarkLevel(n.lv || currentLevel())) skinEntityPistolLuger(n);
        return n;
      };
      window.crewNpc14._eisWpnVg = true;
    }

    if (typeof window.sailor28 === 'function' && !window.sailor28._eisWpnVg) {
      var _s28 = window.sailor28;
      window.sailor28 = function (x, z, o) {
        var n = _s28.apply(this, arguments);
        if (n && isEisenmarkLevel(n.lv || currentLevel())) {
          if (n.wpn === 'p') skinEntityPistolLuger(n);
          else if (o && o.w === 'r') skinEntityRifleMannlicher(n);
        }
        return n;
      };
      window.sailor28._eisWpnVg = true;
    }

    if (typeof window.infante29 === 'function' && !window.infante29._eisWpnVg) {
      var _i29 = window.infante29;
      window.infante29 = function (x, z, o) {
        var n = _i29.apply(this, arguments);
        if (n && isEisenmarkLevel(n.lv || currentLevel())) {
          if (n.wpn === 'p') skinEntityPistolLuger(n);
          else if (o && o.w === 'r') skinEntityRifleMannlicher(n);
        }
        return n;
      };
      window.infante29._eisWpnVg = true;
    }

    if (typeof window.para30 === 'function' && !window.para30._eisWpnVg) {
      var _p30 = window.para30;
      window.para30 = function () {
        var n = _p30.apply(this, arguments);
        if (n && isEisenmarkLevel(n.lv || currentLevel())) {
          if (n.wpn === 'p' || n.pis) skinEntityPistolLuger(n);
          else if (n.wpn === 'r' && n.rif) skinEntityRifleMannlicher(n);
        }
        return n;
      };
      window.para30._eisWpnVg = true;
    }

    if (typeof window.arm13 === 'function' && !window.arm13._eisWpnVg) {
      var _a13 = window.arm13;
      window.arm13 = function (n, k) {
        var res = _a13.apply(this, arguments);
        var lv = (n && n.lv) || currentLevel();
        if (n && isEisenmarkLevel(lv)) {
          if (k === 'p') skinEntityPistolLuger(n);
          else if (k === 'r') skinEntityRifleMannlicher(n);
        }
        return res;
      };
      window.arm13._eisWpnVg = true;
    }

    // 8. Re-sincronizar en inicios de misiones Eisenmark 1–16
    var startFns = [
      'startLevel', 'startLevel7', 'startLevel9', 'startLevel10',
      'startLevel11', 'startLevel12', 'startLevel13', 'startLevel14',
      'startLevel15', 'startLevel16'
    ];
    for (var si = 0; si < startFns.length; si++) {
      (function (fnName) {
        if (typeof window[fnName] === 'function' && !window[fnName]._eisWpnVg) {
          var orig = window[fnName];
          window[fnName] = function () {
            var res = orig.apply(this, arguments);
            ensureEisenmarkViewmodels();
            syncPlayerThirdPerson();
            if (fnName === 'startLevel11' && typeof L11 !== 'undefined' && L11 && Array.isArray(L11.sq)) {
              for (var qi = 0; qi < L11.sq.length; qi++) {
                skinEntityRifleMannlicher(L11.sq[qi]);
              }
            }
            return res;
          };
          window[fnName]._eisWpnVg = true;
        }
      })(startFns[si]);
    }

    // 9. Refrescar si se carga VM32 antes o si se sube un GLB en vivo
    try {
      if (typeof VM32 !== 'undefined' && VM32 && VM32.built) {
        ensureEisenmarkViewmodels();
      }
    } catch (_) {}

    window.addEventListener('vgai:glb-uploaded', function () {
      ['luger', 'mannlicher'].forEach(function (id) {
        if (!api.loaded[id]) {
          preloadPromises[id] = null;
          preloadWeapon(id).then(function (tpl) {
            if (tpl) ensureEisenmarkViewmodels();
          }).catch(function () {});
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installHooks);
  } else {
    installHooks();
  }

  api.preload = preloadWeapon;
  api.ensureViewmodels = ensureEisenmarkViewmodels;
  api.syncPlayerThirdPerson = syncPlayerThirdPerson;
  api.skinEntityPistolLuger = skinEntityPistolLuger;
  api.skinEntityRifleMannlicher = skinEntityRifleMannlicher;
  api.make3pLugerMesh = make3pLugerMesh;
  api.make3pMannlicherMesh = make3pMannlicherMesh;

  root.EISENMARK_WEAPONS_VGAI = api;
  root.AETH = root.AETH || {};
  root.AETH.vgai = root.AETH.vgai || {};
  root.AETH.vgai.eisenmarkWeapons = api;
})(typeof window !== 'undefined' ? window : globalThis);
