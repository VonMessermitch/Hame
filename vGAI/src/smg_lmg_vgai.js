/* ============================================================================
   V.GAI.1.0 · SUBFUSILES Y AMETRALLADORA PESADA (EISENMARK Y VOLSKAYA)
   - Integra los modelos 3D reales en 1.ª persona (VM32) y 3.ª persona (jugador y NPCs):
       * Suomi KP-31 (subfusil de tambor Eisenmark, niveles 1–16):
         assets/models/gai/suomi_kp-31.glb
       * Sten Mk5 (subfusil Volskaya, niveles 17–18 y Battlefield Volskaya):
         assets/models/gai/sten_mk5.glb
       * Nambu Type 99 LMG (ametralladora pesada/ligera de Volskaya, niveles 17–18 y Battlefield Volskaya,
         incluidos portadores 3P y posiciones montadas MG08 de Volskaya):
         assets/models/gai/nambu_type_99_machine_gun.glb
   - Mantiene intactos TODOS los nombres originales de las armas en el juego.
   ============================================================================ */
(function (root) {
  'use strict';

  var SUOMI_URL = 'assets/models/gai/suomi_kp-31.glb';
  var STEN_URL = 'assets/models/gai/sten_mk5.glb';
  var TYPE99_URL = 'assets/models/gai/nambu_type_99_machine_gun.glb';

  var SPECS = {
    suomi: {
      id: 'suomi',
      key: 'SUO',
      url: SUOMI_URL,
      scale: 0.0094,
      offset: [0, -0.040, -0.105],
      hip: [0.105, -0.105, -0.32],
      aim: [0, -0.049, -0.28],
      muzzlePos: [0, 0.016, -0.555],
      ejectPos: [0.022, 0.028, -0.09],
      boltStroke: 0.042,
      scale3p: 1.52,
      pos3p: [0, 0.04, 0]
    },
    sten: {
      id: 'sten',
      key: 'STN',
      url: STEN_URL,
      scale: 1.05,
      offset: [0, 0.014, -0.130],
      hip: [0.10, -0.105, -0.32],
      aim: [0, -0.049, -0.27],
      muzzlePos: [0, 0.014, -0.452],
      ejectPos: [0.024, 0.020, -0.09],
      trigPivot: [0, -0.0091, -0.0271],
      boltStroke: 0.040,
      magSideStroke: 0.28,
      scale3p: 1.54,
      pos3p: [0, 0.03, 0]
    },
    type99: {
      id: 'type99',
      key: 'T99',
      url: TYPE99_URL,
      scale: 0.182,
      offset: [0, -0.035, -0.225],
      hip: [0.115, -0.115, -0.36],
      aim: [0, -0.050, -0.29],
      muzzlePos: [-0.006, -0.015, -0.865],
      ejectPos: [0.024, 0.015, -0.12],
      trigPivot: [0, -0.0699, -0.0175],
      boltStroke: 0.048,
      magTopStroke: 0.28,
      scale3p: 1.44,
      pos3p: [0, 0.04, 0]
    }
  };

  var api = {
    version: 'V.GAI.1.0',
    urls: { suomi: SUOMI_URL, sten: STEN_URL, type99: TYPE99_URL },
    SPECS: SPECS,
    loaded: { suomi: false, sten: false, type99: false },
    loading: { suomi: false, sten: false, type99: false },
    errors: { suomi: null, sten: null, type99: null },
    templates: { suomi: null, sten: null, type99: null },
    cache3p: { suomi: null, sten: null, type99: null, type99Mount: null }
  };

  function isEisenmarkLevel(lv) {
    return typeof lv === 'number' && lv >= 1 && lv <= 16;
  }

  function isVolskayaLevel(lv) {
    return lv === 17 || lv === 18;
  }

  function isVolskayaFaction(side) {
    return side === 'volskaya' || side === 'volkskaya' || side === 'volsk';
  }

  function isVeyrnFaction(side) {
    return side === 'veyrn';
  }

  function getActiveSmgId(lv, bf) {
    if (bf && bf.inBattlefield) {
      if (isVeyrnFaction(bf.selectedFaction)) return null;
      if (isVolskayaFaction(bf.selectedFaction)) return 'sten';
    }
    if (isEisenmarkLevel(lv)) return 'suomi';
    if (isVolskayaLevel(lv)) return 'sten';
    return null;
  }

  function getActiveLmgId(lv, bf) {
    if (bf && bf.inBattlefield) {
      if (isVeyrnFaction(bf.selectedFaction)) return null;
      if (isVolskayaFaction(bf.selectedFaction)) return 'type99';
    }
    if (isVolskayaLevel(lv)) return 'type99';
    return null;
  }

  function classifyEntitySmgLmg(side, wpnHint, lv) {
    if (isVeyrnFaction(side)) return null;
    if (side === 'eisenmark' || (isEisenmarkLevel(lv) && !isVolskayaFaction(side))) {
      if (wpnHint === 'smg' || wpnHint === 'stv' || wpnHint === 'sap') return 'suomi';
      return null;
    }
    if (isVolskayaFaction(side) || isVolskayaLevel(lv)) {
      if (wpnHint === 'smg' || wpnHint === 'stv') return 'sten';
      if (wpnHint === 'lmg' || wpnHint === 'mg' || wpnHint === 'bar') return 'type99';
    }
    return null;
  }

  // Predicados geométricos en coordenadas locales GLB de sten_mk5.glb
  function isStenMagTri(cx, cy, cz) {
    return cx < -0.055 && cz >= -0.098 && cz <= -0.022 && cy >= -0.025 && cy <= 0.025;
  }

  function isStenBoltTri(cx, cy, cz) {
    return (cx > 0.016 && cx <= 0.048 && cz >= 0.005 && cz <= 0.030) ||
      (cx >= -0.016 && cx <= 0.016 && cy >= -0.014 && cy <= 0.016 && cz >= -0.010 && cz <= 0.052);
  }

  function isStenTrigTri(cx, cy, cz) {
    return Math.abs(cx) < 0.018 && cy >= -0.042 && cy <= -0.020 && cz >= 0.088 && cz <= 0.108;
  }

  // Predicados geométricos en coordenadas mundo GLB de nambu_type_99_machine_gun.glb
  function isType99MagTri(cx, cy, cz) {
    return Math.abs(cx) <= 0.080 && cy >= 0.285 && cy <= 1.490 && cz >= 0.040 && cz <= 0.790;
  }

  function isType99BoltTri(cx, cy, cz) {
    return cx >= 0.066 && cx <= 0.145 && cy >= 0.270 && cy <= 0.430 && cz >= 0.515 && cz <= 0.625;
  }

  function isType99TrigTri(cx, cy, cz) {
    return Math.abs(cx) <= 0.025 && cy >= -0.355 && cy <= -0.192 && cz >= 1.092 && cz <= 1.175;
  }

  api.isEisenmarkLevel = isEisenmarkLevel;
  api.isVolskayaLevel = isVolskayaLevel;
  api.getActiveSmgId = getActiveSmgId;
  api.getActiveLmgId = getActiveLmgId;
  api.classifyEntitySmgLmg = classifyEntitySmgLmg;
  api.isStenMagTri = isStenMagTri;
  api.isStenBoltTri = isStenBoltTri;
  api.isStenTrigTri = isStenTrigTri;
  api.isType99MagTri = isType99MagTri;
  api.isType99BoltTri = isType99BoltTri;
  api.isType99TrigTri = isType99TrigTri;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    root.SMG_LMG_VGAI = api;
    return;
  }

  var envCubeTex = null;
  var preloadPromises = {};
  var pendingNpc = [];
  var pendingMgPos = [];

  function currentLevel() {
    return typeof level !== 'undefined' ? level : 0;
  }

  /* Battlefield (CQ50): el modelo sale del BANDO del jugador (S.pt), no del nivel: en el 17/18 con Veyrn el nivel era «de Volskaya»
     y la ametralladora salía con el rig Type 99. Veyrn devuelve null (la V-MG 19 y la Sturm V22K las dibuja VEYRN_FP). */
  function currentBf() {
    var C = root.CQ50;
    if (C && C.on && C.S) return { inBattlefield: true, selectedFaction: C.S.pt === 1 ? 'veyrn' : 'volskaya' };
    return root.BATTLEFIELD_VGAI || null;
  }

  function activeSmgId() {
    return getActiveSmgId(currentLevel(), currentBf());
  }

  function activeLmgId() {
    return getActiveLmgId(currentLevel(), currentBf());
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
        if (typeof m.metalness === 'number') m.metalness = Math.min(0.76, m.metalness);
        if (typeof m.roughness === 'number') m.roughness = Math.max(0.28, m.roughness);
        m.needsUpdate = true;
        out.push(m);
      }
      n.material = Array.isArray(n.material) ? out : out[0];
    });
  }

  function preloadWeapon(id) {
    var spec = SPECS[id];
    if (!spec) return Promise.resolve(null);
    if (preloadPromises[id]) return preloadPromises[id];
    if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader !== 'function') {
      api.errors[id] = 'THREE.GLTFLoader no disponible';
      return Promise.resolve(null);
    }
    api.loading[id] = true;
    preloadPromises[id] = resolveUploadUrl(spec.url).then(function (resolvedUrl) {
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

  function makeVmMatrix(rootInv, spec) {
    var T = THREE;
    return new T.Matrix4()
      .makeTranslation(spec.offset[0], spec.offset[1], spec.offset[2])
      .multiply(new T.Matrix4().makeScale(spec.scale, spec.scale, spec.scale))
      .multiply(rootInv);
  }

  // ==================== 1. SUOMI KP-31 (EISENMARK 1–16) ====================
  var SUOMI_EXCLUDE_NAMES = {
    SuomiKP31_Magazine: true,
    SuomiKP31_Magazine_Loop: true,
    '9mm_Case': true,
    '9mm_Bullet': true
  };

  function hasAncestorNamed(node, nameMap) {
    var cur = node;
    while (cur) {
      if (cur.name && nameMap[cur.name]) return true;
      cur = cur.parent;
    }
    return false;
  }

  function isAncestorSubtree(node, frag) {
    var cur = node;
    while (cur) {
      if (cur.name && cur.name.indexOf(frag) >= 0) return true;
      cur = cur.parent;
    }
    return false;
  }

  function buildSuomiVmRig(tpl) {
    var T = THREE;
    var spec = SPECS.suomi;
    tpl.updateMatrixWorld(true);
    var rootInv = new T.Matrix4().copy(tpl.matrixWorld).invert();
    var mVm = makeVmMatrix(rootInv, spec);

    var holder = new T.Group();
    holder.name = 'vgai_suomi_vm_holder';

    var boltGroup = new T.Group();
    boltGroup.name = 'vgai_suomi_bolt';
    var drumGroup = new T.Group();
    drumGroup.name = 'vgai_suomi_drum';

    // Pivote gatillo Suomi en VM: GLB (0, 1.122, 9.270) -> VM (0, -0.02945, -0.01786)
    var trigPivPos = [0, 1.122 * spec.scale + spec.offset[1], 9.270 * spec.scale + spec.offset[2]];
    var trigPivot = new T.Group();
    trigPivot.name = 'vgai_suomi_trig';
    trigPivot.position.set(trigPivPos[0], trigPivPos[1], trigPivPos[2]);
    var trigInner = new T.Group();
    trigInner.position.set(-trigPivPos[0], -trigPivPos[1], -trigPivPos[2]);
    trigPivot.add(trigInner);

    holder.add(boltGroup);
    holder.add(drumGroup);
    holder.add(trigPivot);

    tpl.traverse(function (ch) {
      if (!ch.isMesh || !ch.geometry) return;
      if (hasAncestorNamed(ch, SUOMI_EXCLUDE_NAMES)) return;

      var geo = ch.geometry.clone();
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(mVm, ch.matrixWorld));
      if (!geo.attributes.normal) geo.computeVertexNormals();
      var mesh = new T.Mesh(geo, ch.material);
      mesh.frustumCulled = false;

      if (isAncestorSubtree(ch, 'SuomiKP31_Bolt') || isAncestorSubtree(ch, 'SuomiKP31_Handle')) {
        boltGroup.add(mesh);
      } else if (isAncestorSubtree(ch, 'SuomiKP31_Drum')) {
        drumGroup.add(mesh);
      } else if (isAncestorSubtree(ch, 'SuomiKP31_Trigger')) {
        trigInner.add(mesh);
      } else {
        holder.add(mesh);
      }
    });

    styleWeaponMaterials(holder, true);
    return {
      holder: holder,
      boltGroup: boltGroup,
      drumGroup: drumGroup,
      trigGroup: trigPivot
    };
  }

  // ==================== 2 & 3. SKINNER POR TRIÁNGULO -> SkinnedMesh 4 HUESOS (STEN / TYPE 99) ====================
  function buildSkinnedSmgLmgRig(tpl, spec, triClassifier) {
    var T = THREE;
    tpl.updateMatrixWorld(true);
    var rootInv = new T.Matrix4().copy(tpl.matrixWorld).invert();
    var mVm = makeVmMatrix(rootInv, spec);

    var chunks = [];
    tpl.traverse(function (ch) {
      if (!ch.isMesh || !ch.geometry) return;
      var rawGeo = ch.geometry.index ? ch.geometry.toNonIndexed() : ch.geometry.clone();
      var posRaw = rawGeo.attributes.position;
      if (!posRaw) return;
      var matToWorld = new T.Matrix4().multiplyMatrices(rootInv, ch.matrixWorld);
      rawGeo.applyMatrix4(matToWorld);

      var posW = rawGeo.attributes.position;
      var skinIdx = new Uint16Array(posW.count * 4);
      var skinWgt = new Float32Array(posW.count * 4);
      for (var i = 0; i + 2 < posW.count; i += 3) {
        var cx = (posW.getX(i) + posW.getX(i + 1) + posW.getX(i + 2)) / 3;
        var cy = (posW.getY(i) + posW.getY(i + 1) + posW.getY(i + 2)) / 3;
        var cz = (posW.getZ(i) + posW.getZ(i + 1) + posW.getZ(i + 2)) / 3;
        var bone = triClassifier(cx, cy, cz);
        for (var k = 0; k < 3; k++) {
          var v = i + k;
          skinIdx[v * 4] = bone;
          skinWgt[v * 4] = 1;
        }
      }

      // Transformar de espacio mundo GLB a espacio VM32
      rawGeo.applyMatrix4(new T.Matrix4().makeTranslation(spec.offset[0], spec.offset[1], spec.offset[2])
        .multiply(new T.Matrix4().makeScale(spec.scale, spec.scale, spec.scale)));
      if (!rawGeo.attributes.normal) rawGeo.computeVertexNormals();
      rawGeo.setAttribute('skinIndex', new T.BufferAttribute(skinIdx, 4));
      rawGeo.setAttribute('skinWeight', new T.BufferAttribute(skinWgt, 4));
      chunks.push({ geo: rawGeo, mat: ch.material });
    });

    if (!chunks.length) return null;

    var holder = new T.Group();
    holder.name = 'vgai_' + spec.id + '_vm_holder';

    var rootBone = new T.Bone();
    rootBone.name = spec.id + '_rootBone';
    var magBone = new T.Bone();
    magBone.name = spec.id + '_magBone';
    var boltBone = new T.Bone();
    boltBone.name = spec.id + '_boltBone';
    var trigBone = new T.Bone();
    trigBone.name = spec.id + '_trigBone';

    var tp = spec.trigPivot || [0, -0.02, -0.02];
    trigBone.position.set(tp[0], tp[1], tp[2]);

    rootBone.add(magBone);
    rootBone.add(boltBone);
    rootBone.add(trigBone);
    var skeleton = new T.Skeleton([rootBone, magBone, boltBone, trigBone]);

    // Si hay múltiples sub-meshes, compartir el mismo esqueleto en cada SkinnedMesh
    var primaryMesh = null;
    for (var ci = 0; ci < chunks.length; ci++) {
      var mats = Array.isArray(chunks[ci].mat) ? chunks[ci].mat.map(function (m) {
        var c = m.clone();
        c.skinning = true;
        return c;
      }) : (function (m) {
        var c = m.clone();
        c.skinning = true;
        return c;
      })(chunks[ci].mat);

      var sm = new T.SkinnedMesh(chunks[ci].geo, mats);
      sm.frustumCulled = false;
      if (ci === 0) {
        sm.add(rootBone);
      }
      sm.bind(skeleton);
      holder.add(sm);
      if (!primaryMesh) primaryMesh = sm;
    }

    styleWeaponMaterials(holder, true);
    return {
      holder: holder,
      mesh: primaryMesh,
      magBone: magBone,
      boltBone: boltBone,
      trigBone: trigBone
    };
  }

  function hideProceduralSmgLmg(R) {
    if (!R || !R.gun) return;
    for (var i = 0; i < R.gun.children.length; i++) {
      var ch = R.gun.children[i];
      if (ch.isMesh && ch !== R.vgHolder && !ch.isSkinnedMesh) ch.visible = false;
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
    if (R.mag) R.mag.visible = false;
    if (R.nmag) R.nmag.visible = false;
  }

  function attachModelToVm(R, id, forMountedMg) {
    var spec = SPECS[id];
    if (!R || !R.gun || !spec || R.vgAttached || typeof THREE === 'undefined') return;
    R.vgAttached = true;

    preloadWeapon(id)
      .then(function (tpl) {
        if (!tpl || R.vgLoaded) return;
        var rig = null;
        if (id === 'suomi') {
          rig = buildSuomiVmRig(tpl);
        } else if (id === 'sten') {
          rig = buildSkinnedSmgLmgRig(tpl, spec, function (cx, cy, cz) {
            if (isStenMagTri(cx, cy, cz)) return 1;
            if (isStenBoltTri(cx, cy, cz)) return 2;
            if (isStenTrigTri(cx, cy, cz)) return 3;
            return 0;
          });
        } else if (id === 'type99') {
          rig = buildSkinnedSmgLmgRig(tpl, spec, function (cx, cy, cz) {
            if (isType99MagTri(cx, cy, cz)) return 1;
            if (isType99BoltTri(cx, cy, cz)) return 2;
            if (isType99TrigTri(cx, cy, cz)) return 3;
            return 0;
          });
        }
        if (!rig) return;

        R.gun.add(rig.holder);
        R.vgHolder = rig.holder;
        R.vgId = id;
        R.vgBolt = rig.boltGroup || rig.boltBone || null;
        R.vgMag = rig.drumGroup || rig.magBone || null;
        R.vgTrig = rig.trigGroup || rig.trigBone || null;

        if (R.fx) R.fx.position.set(spec.muzzlePos[0], spec.muzzlePos[1], spec.muzzlePos[2]);
        if (R.mz) R.mz.set(spec.muzzlePos[0], spec.muzzlePos[1], spec.muzzlePos[2]);
        if (R.ej) R.ej.set(spec.ejectPos[0], spec.ejectPos[1], spec.ejectPos[2]);

        // Ajustar mano izquierda en Sten Mk5 sobre la empuñadura vertical de madera (y -= 0.025, z += 0.06)
        if (id === 'sten' && R.lh) {
          R.vgBaseLhOff = [0.004, -0.024, 0.065];
        } else if (forMountedMg) {
          if (R.lh) R.lh.visible = false;
          if (R.rh) R.rh.visible = false;
        }

        R.vgLoaded = true;
        hideProceduralSmgLmg(R);
      })
      .catch(function () {});
  }

  // ==================== MODELOS 3.ª PERSONA ====================
  function build3pTemplate(id, mountedOrientation) {
    var tpl = api.templates[id];
    var spec = SPECS[id];
    if (!tpl || !spec || typeof THREE === 'undefined') return null;
    var T = THREE;
    tpl.updateMatrixWorld(true);
    var rootInv = new T.Matrix4().copy(tpl.matrixWorld).invert();
    var mVm = makeVmMatrix(rootInv, spec);

    var m3p;
    if (mountedOrientation) {
      // mkMG08().bar apunta hacia +Z adelante y +Y arriba -> girar PI en Y y escalar a tamaño montado real
      m3p = new T.Matrix4()
        .makeTranslation(0, 0.06, 0.42)
        .multiply(new T.Matrix4().makeScale(1.42, 1.42, 1.42))
        .multiply(new T.Matrix4().makeRotationY(Math.PI))
        .multiply(new T.Matrix4().makeTranslation(-spec.offset[0], -spec.offset[1], -spec.offset[2]))
        .multiply(mVm);
    } else {
      // p.mR apunta hacia -Y adelante y +Z arriba -> misma conversión usada en rifles_vgai / eisenmark_weapons_vgai
      m3p = new T.Matrix4()
        .makeTranslation(spec.pos3p[0], spec.pos3p[1], spec.pos3p[2])
        .multiply(new T.Matrix4().makeScale(spec.scale3p, spec.scale3p, spec.scale3p))
        .multiply(new T.Matrix4().makeRotationX(Math.PI / 2))
        .multiply(new T.Matrix4().makeRotationY(Math.PI))
        .multiply(mVm);
    }

    var g = new T.Group();
    g.name = 'vgai_3p_' + id + (mountedOrientation ? '_mg_tpl' : '_tpl');
    tpl.traverse(function (ch) {
      if (!ch.isMesh || !ch.geometry) return;
      if (id === 'suomi' && hasAncestorNamed(ch, SUOMI_EXCLUDE_NAMES)) return;
      var geo = ch.geometry.clone();
      geo.applyMatrix4(new T.Matrix4().multiplyMatrices(m3p, ch.matrixWorld));
      if (!geo.attributes.normal) geo.computeVertexNormals();
      g.add(new T.Mesh(geo, ch.material));
    });
    styleWeaponMaterials(g, false);
    return g;
  }

  function make3pMesh(id, mountedOrientation) {
    if (!api.loaded[id] || typeof THREE === 'undefined') return null;
    var ckey = mountedOrientation ? 'type99Mount' : id;
    if (!api.cache3p[ckey]) {
      api.cache3p[ckey] = build3pTemplate(id, !!mountedOrientation);
    }
    var src = api.cache3p[ckey];
    if (!src) return null;
    var clone = src.clone(true);
    clone.name = 'vgai_3p_' + id + (mountedOrientation ? '_mg' : '');
    return clone;
  }

  function attach3pToContainer(container, id) {
    if (!container || !id || typeof THREE === 'undefined') return container;
    var targetName = 'vgai_3p_' + id;
    for (var j = 0; j < container.children.length; j++) {
      if (container.children[j].name === targetName) {
        container.children[j].visible = true;
        for (var k = 0; k < container.children.length; k++) {
          if (container.children[k] !== container.children[j]) container.children[k].visible = false;
        }
        return container;
      }
    }
    if (!api.loaded[id]) {
      pendingNpc.push({ container: container, id: id });
      preloadWeapon(id).catch(function () {});
      return container;
    }
    for (var i = 0; i < container.children.length; i++) {
      container.children[i].visible = false;
    }
    var m = make3pMesh(id, false);
    if (m) container.add(m);
    return container;
  }

  function resolveNpcWeaponContainer(n) {
    if (!n) return null;
    if (n.rif && n.rif.isObject3D) return n.rif;
    var mR = (n.g && n.g.userData && n.g.userData.mR) ? n.g.userData.mR : (n.userData && n.userData.mR ? n.userData.mR : null);
    if (!mR || typeof THREE === 'undefined') return null;
    for (var i = 0; i < mR.children.length; i++) {
      if (mR.children[i].name === 'vgai_smg_lmg_slot') return mR.children[i];
    }
    var grp = new THREE.Group();
    grp.name = 'vgai_smg_lmg_slot';
    var chs = mR.children.slice();
    for (var c = 0; c < chs.length; c++) {
      var ch = chs[c];
      if (!ch) continue;
      if (ch.name && (ch.name.indexOf('luger') >= 0 || ch.name.indexOf('steyr') >= 0 || ch.name.indexOf('nambu') >= 0 || ch.name === 'pistol38')) continue;
      grp.add(ch);
    }
    mR.add(grp);
    n.rif = grp;
    return grp;
  }

  function skinEntitySmgLmg(n, side, wpnHint, lv) {
    /* t12: en Battlefield manda el bando del bot (0 Volskaya, 1 Veyrn), no el mapa: en el mapa 17 los bots de Veyrn
       salían con la Sten / Type 99 de Volskaya (y más cortas que su V22K / VMG19) */
    try {
      var b = n && (n.cqb || (n.g && n.g.userData && n.g.userData.cqb));
      if (window.CQ50 && CQ50.on) { if (b && (b.team === 0 || b.team === 1)) side = b.team === 1 ? 'veyrn' : 'volsk'; else if (!b && !n.__vgSkR) { n.__vgSkR = 1; setTimeout(function () { skinEntitySmgLmg(n, side, wpnHint, lv); }, 0); return; } }
    } catch (e) { }
    var id = classifyEntitySmgLmg(side, wpnHint, lv !== undefined ? lv : currentLevel());
    if (!id || !n) return;
    var container = resolveNpcWeaponContainer(n);
    if (container) attach3pToContainer(container, id);
  }

  function skinMountedMgVolskaya(mgObj) {
    if (!mgObj || !mgObj.bar || typeof THREE === 'undefined') return;
    if (!isVolskayaLevel(mgObj.lv !== undefined ? mgObj.lv : currentLevel())) return;
    if (!api.loaded.type99) {
      if (pendingMgPos.indexOf(mgObj) < 0) pendingMgPos.push(mgObj);
      preloadWeapon('type99').catch(function () {});
      return;
    }
    for (var i = 0; i < mgObj.bar.children.length; i++) {
      var ch = mgObj.bar.children[i];
      if (ch.name === 'vgai_3p_type99_mg') {
        ch.visible = true;
        return;
      }
      ch.visible = false;
    }
    var m = make3pMesh('type99', true);
    if (m) mgObj.bar.add(m);
  }

  function syncPlayerThirdPersonSmgLmg() {
    try {
      if (typeof pW === 'undefined' || !pW || !pW.smg || typeof THREE === 'undefined') return;
      var cur = (typeof P !== 'undefined' && P) ? P.cur : null;
      var id = cur === 'lmg' ? activeLmgId() : activeSmgId();
      pW.smg._vgMeshes = pW.smg._vgMeshes || {};
      if (id && api.loaded[id] && !pW.smg._vgMeshes[id]) {
        var mesh = make3pMesh(id, false);
        if (mesh) {
          mesh.name = 'vgai_p3_' + id;
          pW.smg.add(mesh);
          pW.smg._vgMeshes[id] = mesh;
        }
      }
      var hasActive = !!(id && pW.smg._vgMeshes[id]);
      for (var i = 0; i < pW.smg.children.length; i++) {
        var ch = pW.smg.children[i];
        var isVg = ch.name && ch.name.indexOf('vgai_p3_') === 0;
        if (hasActive) {
          ch.visible = ch === pW.smg._vgMeshes[id];
        } else {
          ch.visible = !isVg;
        }
      }
      // Preservar dummy mag/knob en userData si no existen
      if (!pW.smg.userData) pW.smg.userData = {};
    } catch (_) {}
  }

  function flushPending(id) {
    for (var i = pendingNpc.length - 1; i >= 0; i--) {
      if (pendingNpc[i].id === id) {
        var item = pendingNpc.splice(i, 1)[0];
        attach3pToContainer(item.container, id);
      }
    }
    if (id === 'type99') {
      while (pendingMgPos.length) {
        skinMountedMgVolskaya(pendingMgPos.shift());
      }
    }
    syncPlayerThirdPersonSmgLmg();
  }

  // ==================== VIEWMODELS VM32 (SUO, STN, T99, T99MG) ====================
  function createVmFromSmgRig(spec, isLmg, isMountedMg) {
    if (typeof VM32 === 'undefined' || !VM32 || !VM32.R || typeof VM13 === 'undefined' || !VM13.scene) return null;
    var key = isMountedMg ? 'T99MG' : spec.key;
    if (!VM32.R[key] && typeof smg32 === 'function') {
      var r = smg32({ drum: spec.id === 'suomi' || spec.id === 'sten', lmg: !!isLmg, key: key });
      r.key = key;
      r.vgSmgLmgId = spec.id;
      r.vgMountedMg = !!isMountedMg;
      r.root.rotation.order = 'YXZ';
      r.hip = spec.hip.slice();
      r.aim = spec.aim.slice();
      if (isMountedMg) {
        r.hip = [0, -0.075, -0.26];
        r.aim = [0, -0.075, -0.26];
      }
      VM13.scene.add(r.root);
      r.b = {};
      var track = ['bolt', 'mag', 'nmag', 'slide', 'clip', 'rnds', 'rhB'];
      for (var i = 0; i < track.length; i++) {
        if (r[track[i]]) r.b[track[i]] = r[track[i]].position.clone();
      }
      VM32.R[key] = r;
    }
    if (VM32.R[key] && !VM32.R[key].vgAttached) {
      attachModelToVm(VM32.R[key], spec.id, isMountedMg);
    }
    return VM32.R[key] || null;
  }

  function ensureSmgLmgViewmodels() {
    if (typeof VM32 === 'undefined' || !VM32 || !VM32.R || typeof VM13 === 'undefined' || !VM13.scene) return;
    createVmFromSmgRig(SPECS.suomi, false, false);
    createVmFromSmgRig(SPECS.sten, false, false);
    createVmFromSmgRig(SPECS.type99, true, false);
    createVmFromSmgRig(SPECS.type99, true, true);
    syncPlayerThirdPersonSmgLmg();
  }

  function reskinExistingVolskayaAllies() {
    try {
      var lv = currentLevel();
      if (isVolskayaLevel(lv)) {
        if (typeof allies !== 'undefined' && Array.isArray(allies)) {
          for (var i = 0; i < allies.length; i++) {
            var a = allies[i];
            if (a && (a.wpn === 'smg' || a.wpn === 'lmg')) skinEntitySmgLmg(a, 'volsk', a.wpn, lv);
          }
        }
        if (typeof N17 !== 'undefined' && N17 && Array.isArray(N17.all)) {
          for (var j = 0; j < N17.all.length; j++) {
            var n17 = N17.all[j];
            if (n17 && (n17.wpn === 'smg' || n17.wpn === 'lmg')) skinEntitySmgLmg(n17, 'volsk', n17.wpn, 17);
          }
        }
        if (typeof N18 !== 'undefined' && N18 && Array.isArray(N18.all)) {
          for (var k = 0; k < N18.all.length; k++) {
            var n18 = N18.all[k];
            if (n18 && (n18.wpn === 'smg' || n18.wpn === 'lmg')) skinEntitySmgLmg(n18, 'volsk', n18.wpn, 18);
          }
        }
        if (typeof MGS !== 'undefined' && Array.isArray(MGS)) {
          for (var m = 0; m < MGS.length; m++) {
            if (MGS[m] && isVolskayaLevel(MGS[m].lv)) skinMountedMgVolskaya(MGS[m]);
          }
        }
      } else if (isEisenmarkLevel(lv) && typeof allies !== 'undefined' && Array.isArray(allies)) {
        for (var e = 0; e < allies.length; e++) {
          var ea = allies[e];
          if (ea && (ea.role === 'Apoyo' || ea.wpn === 'smg')) skinEntitySmgLmg(ea, 'eisenmark', 'smg', lv);
        }
      }
    } catch (_) {}
  }

  // ==================== INSTALACIÓN DE HOOKS ====================
  function installHooks() {
    if (api._hooksInstalled) return;
    api._hooksInstalled = true;

    preloadWeapon('suomi').catch(function () {});
    preloadWeapon('sten').catch(function () {});
    preloadWeapon('type99').catch(function () {});

    // 1. vmBuild32
    if (typeof window.vmBuild32 === 'function' && !window.vmBuild32._vgSmgLmg) {
      var _vb = window.vmBuild32;
      window.vmBuild32 = function () {
        var r = _vb.apply(this, arguments);
        ensureSmgLmgViewmodels();
        return r;
      };
      window.vmBuild32._vgSmgLmg = true;
    }

    // 2. vmKey32: Suomi en Eisenmark, Sten en Volskaya, Type 99 en Volskaya LMG y MG08 montada de Volskaya
    if (typeof window.vmKey32 === 'function' && !window.vmKey32._vgSmgLmg) {
      var _vk = window.vmKey32;
      window.vmKey32 = function () {
        var k = _vk.apply(this, arguments);
        if (typeof P === 'undefined' || !P) return k;
        ensureSmgLmgViewmodels();
        var R = (typeof VM32 !== 'undefined' && VM32 && VM32.R) ? VM32.R : null;
        if (!R) return k;

        if (P.mg && typeof curMG !== 'undefined' && curMG && !curMG.k15) {
          if (activeLmgId() === 'type99' && R.T99MG && R.T99MG.vgLoaded) return 'T99MG';
          return k;
        }
        if (k === 'AT' || k === 'sb' || k === 'MG') return k;

        var seqShow = (typeof VM13 !== 'undefined' && VM13 && VM13.seq && VM13.seq.show) ? VM13.seq.show : null;
        if ((seqShow === 'Sm' || seqShow === 'dr' || P.cur === 'smg') && k !== 'sb') {
          var smgId = activeSmgId();
          if (smgId && SPECS[smgId]) {
            var tk = SPECS[smgId].key;
            if (R[tk] && R[tk].vgLoaded) return tk;
          }
        }
        if ((seqShow === 'lm' || P.cur === 'lmg') && k !== 'sb') {
          var lmgId = activeLmgId();
          if (lmgId && SPECS[lmgId]) {
            var lk = SPECS[lmgId].key;
            if (R[lk] && R[lk].vgLoaded) return lk;
          }
        }
        return k;
      };
      window.vmKey32._vgSmgLmg = true;
    }

    // 3. smgMech32: animaciones de cerrojo, gatillo y recarga específicas para Suomi, Sten Mk5 (lateral -X) y Type 99 (superior +Y)
    if (typeof window.smgMech32 === 'function' && !window.smgMech32._vgSmgLmg) {
      var _sm = window.smgMech32;
      window.smgMech32 = function (R, rl, w) {
        var res = _sm.apply(this, arguments);
        if (!R || !R.vgSmgLmgId || !R.vgLoaded) return res;
        /* el estado del cargador procedural (fuera/oculto durante la recarga) se lee ANTES de ocultar el modelo procedural:
           antes se leía después y el cargador del GLB quedaba siempre oculto (Suomi sin tambor, Sten sin cargador) */
        var magOut = !!(rl >= 0 && R.mag && !R.mag.visible);   /* fuera de la recarga smgMech32 no toca mag.visible */
        hideProceduralSmgLmg(R);

        var id = R.vgSmgLmgId;
        var spec = SPECS[id];
        var boltStrokeRatio = (spec.boltStroke || 0.04) / 0.035;
        var boltDz = (R.bolt && R.b && R.b.bolt) ? (R.bolt.position.z - R.b.bolt.z) * boltStrokeRatio : 0;

        if (R.vgBolt) {
          R.vgBolt.position.z = R.vgMountedMg
            ? Math.min(1, ((typeof VM32 !== 'undefined' ? VM32.sl : 0) || 0) * 1.4) * (spec.boltStroke || 0.048)
            : boltDz;
        }
        if (R.vgTrig) {
          R.vgTrig.rotation.x = (typeof VM32 !== 'undefined' && VM32.trT > 0) ? 0.34 : 0;
        }

        if (id === 'sten' && R.lh && R.vgBaseLhOff && rl < 0) {
          R.lh.position.x += R.vgBaseLhOff[0];
          R.lh.position.y += R.vgBaseLhOff[1];
          R.lh.position.z += R.vgBaseLhOff[2];
        }

        if (R.vgMag) {
          var magDy = (R.mag && R.b && R.b.mag) ? (R.mag.position.y - R.b.mag.y) : 0;
          var magDz = (R.mag && R.b && R.b.mag) ? (R.mag.position.z - R.b.mag.z) : 0;
          var hideMag = magOut;

          if (id === 'suomi') {
            R.vgMag.position.set(0, magDy, magDz);
            R.vgMag.visible = !hideMag;
          } else if (id === 'sten') {
            // Cargador lateral horizontal hacia la izquierda (-X)
            var outFactor = Math.max(0, Math.min(1, Math.abs(magDy) / 0.30));
            R.vgMag.position.set(-outFactor * (spec.magSideStroke || 0.28), 0, magDz * 0.4);
            R.vgMag.scale.setScalar(hideMag ? 0.0001 : 1);
            if (rl >= 0 && R.lh) {
              R.lh.position.set(-outFactor * 0.16, -0.02 * outFactor, 0.12 - outFactor * 0.06);
            }
          } else if (id === 'type99') {
            // Cargador superior hacia arriba (+Y)
            R.vgMag.position.set(0, Math.max(0, magDy), magDz * 0.6);
            R.vgMag.scale.setScalar(hideMag ? 0.0001 : 1);
          }
        }
        return res;
      };
      window.smgMech32._vgSmgLmg = true;
    }

    // 4. shot32: redirigir efectos hacia SUO / STN / T99
    if (typeof window.shot32 === 'function' && !window.shot32._vgSmgLmg) {
      var _sh = window.shot32;
      window.shot32 = function (c) {
        if (typeof VM32 !== 'undefined' && VM32 && VM32.R) {
          if (c === 'smg') {
            var sid = activeSmgId();
            if (sid && SPECS[sid] && VM32.R[SPECS[sid].key] && VM32.R[SPECS[sid].key].vgLoaded) {
              var sk = SPECS[sid].key;
              var prevSm = VM32.R.Sm;
              var prevDr = VM32.R.dr;
              VM32.R.Sm = VM32.R[sk];
              VM32.R.dr = VM32.R[sk];
              try {
                return _sh.apply(this, arguments);
              } finally {
                VM32.R.Sm = prevSm;
                VM32.R.dr = prevDr;
              }
            }
          } else if (c === 'lmg') {
            var lid = activeLmgId();
            if (lid && SPECS[lid] && VM32.R[SPECS[lid].key] && VM32.R[SPECS[lid].key].vgLoaded) {
              var lk = SPECS[lid].key;
              var prevLm = VM32.R.lm;
              VM32.R.lm = VM32.R[lk];
              try {
                return _sh.apply(this, arguments);
              } finally {
                VM32.R.lm = prevLm;
              }
            }
          }
        }
        return _sh.apply(this, arguments);
      };
      window.shot32._vgSmgLmg = true;
    }

    // 5. vmTick32 + fire: en MG08 montada de Volskaya (17/18), mostrar VM32.R.T99MG y animar cerrojo/fogonazo
    if (typeof window.fire === 'function' && !window.fire._vgSmgLmg) {
      var _fi = window.fire;
      window.fire = function () {
        var r = _fi.apply(this, arguments);
        try {
          if (typeof P !== 'undefined' && P && P.mg && typeof curMG !== 'undefined' && curMG && !curMG.k15 &&
            activeLmgId() === 'type99' && typeof VM32 !== 'undefined' && VM32 && VM32.R && VM32.R.T99MG && VM32.R.T99MG.vgLoaded) {
            VM32.sl = 1;
            VM32.trT = 0.08;
            VM32.fxT = 0.04;
          }
        } catch (_) {}
        return r;
      };
      window.fire._vgSmgLmg = true;
    }

    if (typeof window.vmTick32 === 'function' && !window.vmTick32._vgSmgLmg) {
      var _vt = window.vmTick32;
      window.vmTick32 = function (dt) {
        ensureSmgLmgViewmodels();
        var r = _vt.apply(this, arguments);
        try {
          var inMG1P = typeof P !== 'undefined' && P && P.mg && typeof curMG !== 'undefined' && curMG && !curMG.k15 &&
            typeof playing !== 'undefined' && playing && typeof fpv !== 'undefined' && fpv && !(typeof L9 !== 'undefined' && L9 && L9.cine);
          if (inMG1P && activeLmgId() === 'type99' && typeof VM32 !== 'undefined' && VM32 && VM32.R && VM32.R.T99MG && VM32.R.T99MG.vgLoaded) {
            for (var k in VM32.R) {
              if (VM32.R[k] && VM32.R[k].root) VM32.R[k].root.visible = (k === 'T99MG');
            }
            var tmg = VM32.R.T99MG;
            VM32.key = 'T99MG';
            tmg.root.visible = true;
            var bobY = Math.sin((typeof time !== 'undefined' ? time : 0) * 20) * ((typeof firing !== 'undefined' && firing) ? 0.004 : 0);
            tmg.root.position.set(0, -0.075 + bobY, -0.26 + ((typeof P !== 'undefined' && P.rc) ? P.rc * 0.03 : 0));
            tmg.root.rotation.set(0, 0, 0);
            tmg.gun.position.set(0, 0, 0);
            tmg.gun.rotation.set(0, 0, 0);
            hideProceduralSmgLmg(tmg);
            if (tmg.lh) tmg.lh.visible = false;
            if (tmg.rh) tmg.rh.visible = false;
            var fireActive = (typeof firing !== 'undefined' && firing);
            if (fireActive) {
              var cyc = 0.5 + 0.5 * Math.sin(performance.now() * 0.06);
              if (tmg.vgBolt) tmg.vgBolt.position.z = cyc * 0.048;
              if (tmg.vgTrig) tmg.vgTrig.rotation.x = 0.34;
              if (tmg.fx) {
                tmg.fx.visible = (VM32.fxT > 0) || (cyc > 0.65);
                tmg.fx.rotation.z = Math.random() * 6.28;
              }
            } else {
              if (tmg.vgBolt) tmg.vgBolt.position.z = Math.min(1, (VM32.sl || 0) * 1.4) * 0.048;
              if (tmg.vgTrig) tmg.vgTrig.rotation.x = VM32.trT > 0 ? 0.34 : 0;
              if (tmg.fx) tmg.fx.visible = VM32.fxT > 0;
            }
            if (tmg.fl) tmg.fl.visible = !!(tmg.fx && tmg.fx.visible);
          }
        } catch (_) {}
        return r;
      };
      window.vmTick32._vgSmgLmg = true;
    }

    // 6. animP: sincronizar pW.smg en 3.ª persona (Suomi, Sten, y Type 99 cuando P.cur === 'lmg')
    if (typeof window.animP === 'function' && !window.animP._vgSmgLmg) {
      var _ap = window.animP;
      window.animP = function () {
        var res = _ap.apply(this, arguments);
        syncPlayerThirdPersonSmgLmg();
        try {
          if (typeof P !== 'undefined' && P && P.cur === 'lmg' && !P.mg && !(P.swT >= 0) && !(P.swC > 0) &&
            typeof pW !== 'undefined' && pW && pW.smg && activeLmgId() === 'type99') {
            pW.smg.visible = true;
          }
        } catch (_) {}
        return res;
      };
      window.animP._vgSmgLmg = true;
    }

    // 7. Posiciones montadas MG08 en niveles de Volskaya (17 y 18) -> Type 99 sobre trípode
    if (typeof window.mkMG08 === 'function' && !window.mkMG08._vgSmgLmg) {
      var _mg08 = window.mkMG08;
      window.mkMG08 = function () {
        var o = _mg08.apply(this, arguments);
        skinMountedMgVolskaya(o);
        return o;
      };
      window.mkMG08._vgSmgLmg = true;
    }

    // 8. NPCs y soldados 3P: arm13, assignBots, eisGar, ally17, ally18, gMk17, volsk32
    if (typeof window.arm13 === 'function' && !window.arm13._vgSmgLmg) {
      var _a13 = window.arm13;
      window.arm13 = function (n, k) {
        var res = _a13.apply(this, arguments);
        if (n) {
          var lv = n.lv || currentLevel();
          var side = (n.t13 && (n.t13 === 'v' || n.t13 === 'e' || n.t13 === 'gc' || n.t13 === 'gcrew')) ? 'veyrn' :
            (n.v32k && n.v32k.indexOf('E:') === 0) ? 'veyrn' :
              (isVolskayaLevel(lv) ? 'volsk' : (isEisenmarkLevel(lv) ? 'eisenmark' : null));
          if (side) skinEntitySmgLmg(n, side, k, lv);
        }
        return res;
      };
      window.arm13._vgSmgLmg = true;
    }

    if (typeof window.assignBots === 'function' && !window.assignBots._vgSmgLmg) {
      var _ab = window.assignBots;
      window.assignBots = function () {
        var res = _ab.apply(this, arguments);
        var lv = currentLevel();
        if (isEisenmarkLevel(lv) && typeof allies !== 'undefined' && Array.isArray(allies)) {
          for (var i = 0; i < allies.length; i++) {
            if (allies[i] && (allies[i].role === 'Apoyo' || allies[i].wpn === 'smg')) {
              skinEntitySmgLmg(allies[i], 'eisenmark', 'smg', lv);
            }
          }
        }
        return res;
      };
      window.assignBots._vgSmgLmg = true;
    }

    if (typeof window.eisGar === 'function' && !window.eisGar._vgSmgLmg) {
      var _eg = window.eisGar;
      window.eisGar = function (s, role) {
        var res = _eg.apply(this, arguments);
        if (s && isEisenmarkLevel(currentLevel()) && (role === 'smg' || role === 'sap')) {
          skinEntitySmgLmg(s, 'eisenmark', role, currentLevel());
        }
        return res;
      };
      window.eisGar._vgSmgLmg = true;
    }

    if (typeof window.ally17 === 'function' && !window.ally17._vgSmgLmg) {
      var _al17 = window.ally17;
      window.ally17 = function (x, z, o) {
        var n = _al17.apply(this, arguments);
        if (n) {
          var w = (o && o.w) || n.wpn;
          if (w === 'smg' || w === 'lmg') skinEntitySmgLmg(n, 'volsk', w, 17);
        }
        return n;
      };
      window.ally17._vgSmgLmg = true;
    }

    if (typeof window.ally18 === 'function' && !window.ally18._vgSmgLmg) {
      var _al18 = window.ally18;
      window.ally18 = function (x, z, o) {
        var n = _al18.apply(this, arguments);
        if (n) {
          var w = (o && o.w) || n.wpn;
          if (w === 'smg' || w === 'lmg') skinEntitySmgLmg(n, 'volsk', w, 18);
        }
        return n;
      };
      window.ally18._vgSmgLmg = true;
    }

    if (typeof window.gMk17 === 'function' && !window.gMk17._vgSmgLmg) {
      var _gm17 = window.gMk17;
      window.gMk17 = function (x, z, o) {
        var n = _gm17.apply(this, arguments);
        if (n) {
          var w = (o && o.w) || n.wpn;
          if (w === 'smg' || w === 'lmg') skinEntitySmgLmg(n, 'volsk', w, 17);
        }
        return n;
      };
      window.gMk17._vgSmgLmg = true;
    }

    if (typeof window.volsk32 === 'function' && !window.volsk32._vgSmgLmg) {
      var _vs32 = window.volsk32;
      window.volsk32 = function (t, kind) {
        var res = _vs32.apply(this, arguments);
        if (t) {
          var wpn = t.wpn || (kind === 'mg' ? 'lmg' : null);
          if (wpn === 'smg' || wpn === 'lmg' || kind === 'mg') {
            skinEntitySmgLmg(t, 'volsk', wpn || 'lmg', t.lv || currentLevel());
          }
        }
        return res;
      };
      window.volsk32._vgSmgLmg = true;
    }

    // 9. Re-sincronizar en inicios de misión
    var startFns = [
      'startLevel', 'startLevel7', 'startLevel8', 'startLevel9', 'startLevel10',
      'startLevel11', 'startLevel12', 'startLevel13', 'startLevel14',
      'startLevel15', 'startLevel16', 'startLevel17', 'startLevel18',
      'startLevel19', 'startLevel20'
    ];
    for (var si = 0; si < startFns.length; si++) {
      (function (fnName) {
        if (typeof window[fnName] === 'function' && !window[fnName]._vgSmgLmg) {
          var orig = window[fnName];
          window[fnName] = function () {
            var res = orig.apply(this, arguments);
            ensureSmgLmgViewmodels();
            reskinExistingVolskayaAllies();
            return res;
          };
          window[fnName]._vgSmgLmg = true;
        }
      })(startFns[si]);
    }

    try {
      if (typeof VM32 !== 'undefined' && VM32 && VM32.built) {
        ensureSmgLmgViewmodels();
      }
      reskinExistingVolskayaAllies();
    } catch (_) {}

    window.addEventListener('vgai:glb-uploaded', function () {
      ['suomi', 'sten', 'type99'].forEach(function (id) {
        if (!api.loaded[id]) {
          preloadPromises[id] = null;
          preloadWeapon(id).then(function (tpl) {
            if (tpl) {
              ensureSmgLmgViewmodels();
              reskinExistingVolskayaAllies();
            }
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
  api.ensureViewmodels = ensureSmgLmgViewmodels;
  api.syncPlayerThirdPerson = syncPlayerThirdPersonSmgLmg;
  api.skinEntitySmgLmg = skinEntitySmgLmg;

  root.SMG_LMG_VGAI = api;
  root.AETH = root.AETH || {};
  root.AETH.vgai = root.AETH.vgai || {};
  root.AETH.vgai.smgLmg = api;
})(typeof window !== 'undefined' ? window : globalThis);
