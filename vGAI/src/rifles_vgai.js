/* ============================================================================
   V.GAI.1.0 · FUSILES DE CERROJO (BERTHIER · VOLSKAYA & GEWEHR 98 · VEYRN)
   - Carga los modelos 3D reales:
       * Volskaya: assets/models/gai/free_french_berthier_rifle_ww1-ww2_weapon.glb
       * Veyrn:    assets/models/gai/gewehr_98_ww1.glb
   - Construye un esqueleto real por arma (THREE.Skeleton + THREE.Bone +
     THREE.SkinnedMesh con skinIndex/skinWeight por islas topológicas) para
     animar el cerrojo (giro + retroceso/avance), gatillo, peine de recarga,
     retroceso, fogonazo, humo, expulsión de vainas e inspección en 1.ª persona.
   - Sustituye también los modelos en 3.ª persona según bando (pW.rifle, aliados
     de Volskaya y fusileros de Veyrn) y permite recoger el Gewehr 98 de Veyrn
     en el Nivel 17 para probar ambos fusiles en la misma partida.
   ============================================================================ */
(function (root) {
  'use strict';

  var BERTHIER_URL = 'assets/models/gai/free_french_berthier_rifle_ww1-ww2_weapon.glb';
  var GEWEHR_URL = 'assets/models/gai/gewehr_98_ww1.glb';

  var SPECS = {
    berthier: {
      id: 'berthier',
      key: 'RfB',
      faction: 'volskaya',
      url: BERTHIER_URL,
      hudName: 'FUSIL VOLSK V-07 · 8×50 R',
      toastName: 'Fusil Volsk V-07/15 · 8×50 R (Volskaya)',
      stats: { mag: 5, max: 5, reserve: 45, cd: 0.55, dmg: 44, reload: 2.35, fov: 4 },
      // GLB mundo Berthier: +X adelante, +Y arriba, +Z derecha (centro barrel Z=0.023)
      // En VM32: -Z adelante, +Y arriba, +X derecha
      vmScale: 0.086,
      vmOffset: [0, -0.328, 0.805],
      vmPreCenterZ: -0.023,
      vmRotY: Math.PI / 2,
      boltAxis: [0.0077, 0.0289, -0.064],
      trigPivot: [0.0, -0.039, 0.033],
      knobRel: [0.031, -0.044, 0.004],
      clipPos: [0.0, 0.060, -0.055],
      muzzlePos: [0.0, 0.024, -0.805],
      ejectPos: [0.016, 0.040, -0.070],
      hip: [0.115, -0.104, -0.35],
      aim: [0.0, -0.0468, -0.25],
      boltLiftScale: 1.15,
      boltBackStroke: 0.072,
      worldPos: [0.0, 0.04, 0.0],
      worldScale: 1.62,
      isTrigger: function (b) {
        var cx = (b.min[0] + b.max[0]) * 0.5;
        return b.n < 900 && b.max[1] < -0.025 && b.min[1] > -0.095 &&
          b.min[2] > 0.018 && b.max[2] < 0.055 && Math.abs(cx) < 0.012;
      },
      isBolt: function (b) {
        return b.min[0] >= -0.004 && b.max[0] <= 0.048 &&
          b.min[2] >= -0.175 && b.max[2] <= 0.022 && b.max[1] >= 0.032;
      }
    },
    gewehr: {
      id: 'gewehr',
      key: 'RfG',
      faction: 'veyrn',
      url: GEWEHR_URL,
      hudName: 'FUSIL VEYRN G-88 · 7,92',
      toastName: 'Fusil Veyrn G-88 (modelo viejo) · 7,92 mm',
      stats: { mag: 5, max: 5, reserve: 45, cd: 0.52, dmg: 46, reload: 2.25, fov: 4 },
      // GLB mundo Gewehr 98: +Z adelante, +Y arriba, -X derecha
      // En VM32: rotación Y = PI -> +Z -> -Z, -X -> +X
      vmScale: 0.86,
      vmOffset: [0.001, -0.021, 0.085],
      vmPreCenterZ: 0,
      vmRotY: Math.PI,
      boltAxis: [0.0, 0.0211, 0.0162],
      trigPivot: [0.0, -0.037, 0.034],
      knobRel: [0.062, -0.002, 0.006],
      clipPos: [0.0, 0.060, -0.012],
      muzzlePos: [0.0, 0.020, -0.865],
      ejectPos: [0.015, 0.040, -0.032],
      hip: [0.115, -0.104, -0.35],
      aim: [0.0, -0.0462, -0.24],
      boltLiftScale: 1.22,
      boltBackStroke: 0.075,
      worldPos: [0.0, 0.06, 0.0],
      worldScale: 1.62,
      isTrigger: function (b) {
        var cx = (b.min[0] + b.max[0]) * 0.5;
        return b.n < 220 && b.max[1] < -0.025 && b.min[2] > 0.018 &&
          b.max[2] < 0.055 && Math.abs(cx) < 0.012;
      },
      isBolt: function (b) {
        return b.min[2] >= -0.140 && b.max[2] <= 0.076 &&
          b.min[1] >= 0.002 && b.max[1] <= 0.044 &&
          b.max[0] <= 0.084 && b.max[0] > -0.018;
      }
    }
  };

  var api = {
    version: 'V.GAI.1.0',
    specs: SPECS,
    loaded: { berthier: false, gewehr: false },
    loading: { berthier: false, gewehr: false },
    errors: { berthier: null, gewehr: null },
    templates: { berthier: null, gewehr: null },
    cache3p: { berthier: null, gewehr: null }
  };

  function classifyFactionRifleId(faction, wpnKey) {
    if (wpnKey === 'p' || wpnKey === 'smg' || wpnKey === 'lmg' || wpnKey === 'stv' || wpnKey === 'bar') return null;
    if (faction === 'veyrn') return 'gewehr';
    if (faction === 'volskaya' || faction === 'volsk') return 'berthier';
    return null;
  }

  api.classifyFactionRifleId = classifyFactionRifleId;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    root.RIFLES_VGAI = api;
    return;
  }

  var envCubeTex = null;
  var preloadPromises = {};
  var karskDropSpawned = false;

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
      return map[fname] || map[fname.toLowerCase()] || null;
    });
  }

  function preloadRifle(id) {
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
        api.errors[id] = null;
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

  function buildVmTransformMatrix(meshMatrixWorld, spec) {
    var T = THREE;
    // Primero pre-centrado opcional (Z del Berthier), luego rotación Y + escala + traslación a VM32
    var mPre = new T.Matrix4().makeTranslation(0, 0, spec.vmPreCenterZ || 0);
    var mRot = new T.Matrix4().makeRotationY(spec.vmRotY || 0);
    var mScale = new T.Matrix4().makeScale(spec.vmScale, spec.vmScale, spec.vmScale);
    var mOff = new T.Matrix4().makeTranslation(spec.vmOffset[0], spec.vmOffset[1], spec.vmOffset[2]);
    return new T.Matrix4()
      .multiply(mOff)
      .multiply(mScale)
      .multiply(mRot)
      .multiply(mPre)
      .multiply(meshMatrixWorld);
  }

  function findFirstMesh(rootObj) {
    var found = null;
    rootObj.traverse(function (n) {
      if (!found && n.isMesh && n.geometry) found = n;
    });
    return found;
  }

  function prepareMaterial(baseMat, forSkinning, isViewmodel) {
    var mat = baseMat ? baseMat.clone() : new THREE.MeshStandardMaterial({ color: 0x6a5a48 });
    var env = makeStudioEnvMap();
    if (forSkinning) mat.skinning = true;
    if (env && 'envMap' in mat) {
      mat.envMap = env;
      mat.envMapIntensity = isViewmodel ? 1.35 : 1.05;
    }
    if (typeof mat.metalness === 'number') mat.metalness = Math.min(0.72, mat.metalness);
    if (typeof mat.roughness === 'number') mat.roughness = Math.max(0.28, mat.roughness);
    mat.needsUpdate = true;
    return mat;
  }

  function buildSkinnedRifleFromGLB(tpl, spec) {
    var T = THREE;
    tpl.updateMatrixWorld(true);
    var srcMesh = findFirstMesh(tpl);
    if (!srcMesh) return null;

    var mTotal = buildVmTransformMatrix(srcMesh.matrixWorld, spec);
    var geo = srcMesh.geometry.clone();
    geo.applyMatrix4(mTotal);
    if (!geo.attributes.normal) geo.computeVertexNormals();

    var posAttr = geo.attributes.position;
    var count = posAttr.count;
    var arr = posAttr.array;
    var idxAttr = geo.index;

    // Union-Find por posición cuantizada (0.2 mm) + triángulos para aislar cerrojo y gatillo
    var parent = new Int32Array(count);
    for (var i = 0; i < count; i++) parent[i] = -1;
    function find(x) {
      while (parent[x] >= 0) {
        if (parent[parent[x]] >= 0) parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    }
    function union(a, b) {
      a = find(a);
      b = find(b);
      if (a === b) return;
      if (parent[a] > parent[b]) {
        var tmp = a;
        a = b;
        b = tmp;
      }
      parent[a] += parent[b];
      parent[b] = a;
    }

    var vMap = new Map();
    for (var i = 0; i < count; i++) {
      var x = arr[i * 3];
      var y = arr[i * 3 + 1];
      var z = arr[i * 3 + 2];
      var k = Math.round(x * 5000) + ',' + Math.round(y * 5000) + ',' + Math.round(z * 5000);
      var prev = vMap.get(k);
      if (prev !== undefined) union(i, prev);
      else vMap.set(k, i);
    }

    if (idxAttr) {
      var idx = idxAttr.array;
      for (var t = 0; t + 2 < idx.length; t += 3) {
        union(idx[t], idx[t + 1]);
        union(idx[t + 1], idx[t + 2]);
      }
    } else {
      for (var t = 0; t + 2 < count; t += 3) {
        union(t, t + 1);
        union(t + 1, t + 2);
      }
    }

    var comps = new Map();
    for (var i = 0; i < count; i++) {
      var r = find(i);
      var c = comps.get(r);
      if (!c) {
        c = {
          n: 0,
          min: [1e9, 1e9, 1e9],
          max: [-1e9, -1e9, -1e9]
        };
        comps.set(r, c);
      }
      c.n++;
      var vx = arr[i * 3];
      var vy = arr[i * 3 + 1];
      var vz = arr[i * 3 + 2];
      if (vx < c.min[0]) c.min[0] = vx;
      if (vx > c.max[0]) c.max[0] = vx;
      if (vy < c.min[1]) c.min[1] = vy;
      if (vy > c.max[1]) c.max[1] = vy;
      if (vz < c.min[2]) c.min[2] = vz;
      if (vz > c.max[2]) c.max[2] = vz;
    }

    var compBone = new Map();
    comps.forEach(function (box, rootIdx) {
      var bId = 0; // 0 = BODY
      if (spec.isTrigger(box)) bId = 2; // 2 = TRIGGER
      else if (spec.isBolt(box)) bId = 1; // 1 = BOLT
      compBone.set(rootIdx, bId);
    });

    var skinIndices = new Uint16Array(count * 4);
    var skinWeights = new Float32Array(count * 4);
    for (var i = 0; i < count; i++) {
      var b = compBone.get(find(i)) || 0;
      skinIndices[i * 4] = b;
      skinWeights[i * 4] = 1.0;
    }
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(skinIndices, 4));
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(skinWeights, 4));

    var baseMat = Array.isArray(srcMesh.material) ? srcMesh.material[0] : srcMesh.material;
    var mat = prepareMaterial(baseMat, true, true);

    var rootBone = new T.Bone();
    rootBone.name = spec.id + '_body_bone';

    var boltBone = new T.Bone();
    boltBone.name = spec.id + '_bolt_bone';
    boltBone.position.set(spec.boltAxis[0], spec.boltAxis[1], spec.boltAxis[2]);
    boltBone.rotation.order = 'YXZ';

    var trigBone = new T.Bone();
    trigBone.name = spec.id + '_trig_bone';
    trigBone.position.set(spec.trigPivot[0], spec.trigPivot[1], spec.trigPivot[2]);

    rootBone.add(boltBone);
    rootBone.add(trigBone);

    var skinned = new T.SkinnedMesh(geo, mat);
    skinned.name = spec.id + '_skinned_viewmodel';
    skinned.frustumCulled = false;
    skinned.add(rootBone);
    skinned.updateMatrixWorld(true);

    var skeleton = new T.Skeleton([rootBone, boltBone, trigBone]);
    skinned.bind(skeleton);

    return {
      mesh: skinned,
      skeleton: skeleton,
      rootBone: rootBone,
      boltBone: boltBone,
      trigBone: trigBone,
      boltZ0: spec.boltAxis[2]
    };
  }

  function getOrBuild3pAsset(id) {
    if (api.cache3p[id]) return api.cache3p[id];
    var tpl = api.templates[id];
    var spec = SPECS[id];
    if (!tpl || !spec || typeof THREE === 'undefined') return null;

    tpl.updateMatrixWorld(true);
    var srcMesh = findFirstMesh(tpl);
    if (!srcMesh) return null;

    // Convertir de VM32 (-Z adelante, +Y arriba, +X derecha) a mkRifle (-Y adelante, +Z arriba)
    var mVm = buildVmTransformMatrix(srcMesh.matrixWorld, spec);
    var mToMkRifle = new THREE.Matrix4()
      .makeTranslation(spec.worldPos[0], spec.worldPos[1], spec.worldPos[2])
      .multiply(new THREE.Matrix4().makeScale(spec.worldScale, spec.worldScale, spec.worldScale))
      .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))
      .multiply(new THREE.Matrix4().makeRotationY(Math.PI));

    var geo = srcMesh.geometry.clone();
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(mToMkRifle, mVm));
    if (!geo.attributes.normal) geo.computeVertexNormals();

    var baseMat = Array.isArray(srcMesh.material) ? srcMesh.material[0] : srcMesh.material;
    var mat = prepareMaterial(baseMat, false, false);

    api.cache3p[id] = { geometry: geo, material: mat };
    return api.cache3p[id];
  }

  function make3pMesh(id) {
    var asset = getOrBuild3pAsset(id);
    if (!asset || typeof THREE === 'undefined') return null;
    var m = new THREE.Mesh(asset.geometry, asset.material);
    m.name = 'vgai_3p_' + id;
    return m;
  }

  function isEntityHoldingNonRifle(n) {
    if (!n) return false;
    var wk = n.k8 || n.wk || '';
    var wp = n.wpn || '';
    if (wp === 'p' || wp === 'smg' || wp === 'lmg') return true;
    if (wk === 'stv' || wk === 'bar') return true;
    return false;
  }

  function resolveNpcRifleGroup(n) {
    if (!n || !n.g || !n.g.userData || !n.g.userData.mR || typeof THREE === 'undefined') return null;
    if (n.rif) return n.rif;
    var mR = n.g.userData.mR;
    // sp13 / sp17 / sp18 añaden wp8('mosin') directamente a u.mR sin asignar n.rif
    var group = new THREE.Group();
    group.name = 'vgai_npc_rif';
    var moved = false;
    var children = mR.children.slice();
    for (var i = 0; i < children.length; i++) {
      var ch = children[i];
      if (!ch || ch === n.pis) continue;
      if (ch.name && (ch.name === 'pistol38' || ch.name.indexOf('c96') >= 0 || ch.name.indexOf('steyr') >= 0 || ch.name.indexOf('nambu') >= 0)) continue;
      group.add(ch);
      moved = true;
    }
    if (!moved) {
      // Si mR aún no tenía malla, crear contenedor vacío para el fusil
    }
    mR.add(group);
    n.rif = group;
    return group;
  }

  function skinNpcRifle(n, id) {
    if (!n || !n.g || !n.g.userData || !n.g.userData.mR || typeof THREE === 'undefined') return;
    if (isEntityHoldingNonRifle(n)) return;
    var rif = resolveNpcRifleGroup(n);
    if (!rif) return;
    if (!api.loaded[id]) {
      preloadRifle(id).then(function (tpl) { if (tpl) skinNpcRifle(n, id); }).catch(function () {});
      return;
    }
    if (rif._vgAppliedId === id) return;
    rif._vgAppliedId = id;
    for (var i = rif.children.length - 1; i >= 0; i--) {
      if (rif.children[i].name && rif.children[i].name.indexOf('vgai_3p_') === 0) {
        rif.remove(rif.children[i]);
      } else {
        rif.children[i].visible = false;
      }
    }
    var m = make3pMesh(id);
    if (m) rif.add(m);
  }

  function attachBackSlingRifleToEntity(n, id, forceVisible) {
    if (!n || !n.g || !n.g.userData || !n.g.userData.ch || typeof THREE === 'undefined') return null;
    if (!id) id = (n.v32k && n.v32k.indexOf('E:') === 0) || n.kind17 || n.kind18 ? 'gewehr' : 'berthier';
    if (!api.loaded[id]) {
      preloadRifle(id).then(function (tpl) { if (tpl) attachBackSlingRifleToEntity(n, id, forceVisible); }).catch(function () {});
      return n.slingRif || null;
    }
    if (n.slingRif && n.slingRif._vgId === id) {
      if (forceVisible !== undefined) n.slingRif.visible = !!forceVisible;
      return n.slingRif;
    }
    if (n.slingRif && n.slingRif.parent) {
      n.slingRif.parent.remove(n.slingRif);
      n.slingRif = null;
    }
    var m = make3pMesh(id);
    if (!m) return null;
    var wrap = new THREE.Group();
    wrap.name = 'vgai_sling_' + id;
    wrap._vgId = id;
    // Fusil colgado en diagonal a la espalda sobre el pecho trasero (cañón arriba-izquierda)
    wrap.position.set(-0.03, 0.40, -0.22);
    wrap.rotation.set(0.06, Math.PI, Math.PI - 0.54);
    wrap.scale.setScalar(0.76);
    wrap.add(m);
    if (forceVisible !== undefined) wrap.visible = !!forceVisible;
    n.g.userData.ch.add(wrap);
    n.slingRif = wrap;
    return wrap;
  }

  function attachCrewGunMeshBackRifle(crewMesh, id) {
    if (!crewMesh || !crewMesh.isMesh || !id || typeof THREE === 'undefined') return;
    if (crewMesh._vgSlingAttachedId === id) return;
    if (!api.loaded[id]) {
      preloadRifle(id).then(function (tpl) { if (tpl) attachCrewGunMeshBackRifle(crewMesh, id); }).catch(function () {});
      return;
    }
    crewMesh._vgSlingAttachedId = id;
    for (var i = crewMesh.children.length - 1; i >= 0; i--) {
      if (crewMesh.children[i].name && crewMesh.children[i].name.indexOf('vgai_crew_sling_') === 0) {
        crewMesh.remove(crewMesh.children[i]);
      }
    }
    var m = make3pMesh(id);
    if (!m) return;
    if (crewMesh.geometry && !crewMesh.geometry.boundingBox) {
      crewMesh.geometry.computeBoundingBox();
    }
    var maxY = crewMesh.geometry && crewMesh.geometry.boundingBox ? crewMesh.geometry.boundingBox.max.y : 1.78;
    var isKneel = maxY < 1.60;
    var wrap = new THREE.Group();
    wrap.name = 'vgai_crew_sling_' + id;
    wrap.position.set(-0.03, isKneel ? 0.88 : 1.18, isKneel ? -0.13 : -0.19);
    wrap.rotation.set(isKneel ? 0.22 : 0.05, Math.PI, Math.PI - 0.54);
    wrap.scale.setScalar(0.75);
    wrap.add(m);
    crewMesh.add(wrap);
  }

  function hideProceduralRifleParts(R) {
    if (!R || !R.gun) return;
    for (var i = 0; i < R.gun.children.length; i++) {
      var ch = R.gun.children[i];
      if (ch.isMesh && ch !== R.glbSkinned) ch.visible = false;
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

  function attachRifleModelToViewmodel(R, id) {
    if (!R || !R.gun || R.vgAttached || typeof THREE === 'undefined') return;
    R.vgId = id;
    R.vgAttached = true;
    preloadRifle(id)
      .then(function (tpl) {
        if (!tpl || R.vgLoaded) return;
        var spec = SPECS[id];
        if (!spec) return;
        var rig = buildSkinnedRifleFromGLB(tpl, spec);
        if (!rig) return;

        R.gun.add(rig.mesh);
        R.glbSkinned = rig.mesh;
        R.glbBoltBone = rig.boltBone;
        R.glbBoltZ0 = rig.boltZ0;
        R.glbTrigBone = rig.trigBone;

        if (R.fx) R.fx.position.set(spec.muzzlePos[0], spec.muzzlePos[1], spec.muzzlePos[2]);
        if (R.mz) R.mz.set(spec.muzzlePos[0], spec.muzzlePos[1], spec.muzzlePos[2]);
        if (R.ej) R.ej.set(spec.ejectPos[0], spec.ejectPos[1], spec.ejectPos[2]);
        if (R.clip) {
          R.clip.position.set(spec.clipPos[0], spec.clipPos[1], spec.clipPos[2]);
          if (R.b) R.b.clip = R.clip.position.clone();
        }
        if (R.knob) R.knob.set(spec.knobRel[0], spec.knobRel[1], spec.knobRel[2]);
        if (R.rhB && R.knob) {
          R.rhB.position.copy(R.knob);
          if (R.b) R.b.rhB = R.rhB.position.clone();
        }

        R.vgLoaded = true;
        hideProceduralRifleParts(R);
      })
      .catch(function () {});
  }

  function getActiveRifleIdForWeapon(wpn) {
    if (wpn === 'gewehr') return 'gewehr';
    if (wpn !== 'rifle') return null;
    var bf = root.BATTLEFIELD_VGAI;
    if (bf && bf.inBattlefield) {
      /* Veyrn usa el V98 propio (src/armas/veyrn_fp.js); el Gewehr queda reservado para otras clases / Black Sky */
      if (bf.selectedFaction === 'volskaya') return 'berthier';
    }
    if (typeof level !== 'undefined') {
      if (level === 17 || level === 18) return 'berthier';
    }
    return null;
  }

  function syncPlayerThirdPersonRifle() {
    try {
      if (typeof pW === 'undefined' || !pW || !pW.rifle || typeof THREE === 'undefined') return;
      var curWpn = (typeof P !== 'undefined' && P && P.cur === 'gewehr') ? 'gewehr' : 'rifle';
      var rid = getActiveRifleIdForWeapon(curWpn);
      pW.rifle._vgMeshes = pW.rifle._vgMeshes || {};
      if (rid && api.loaded[rid] && !pW.rifle._vgMeshes[rid]) {
        var m = make3pMesh(rid);
        if (m) {
          m.name = 'vgai_p3_' + rid;
          pW.rifle.add(m);
          pW.rifle._vgMeshes[rid] = m;
        }
      }
      var hasActiveMesh = !!(rid && pW.rifle._vgMeshes[rid]);
      for (var i = 0; i < pW.rifle.children.length; i++) {
        var ch = pW.rifle.children[i];
        var isVg = ch.name && ch.name.indexOf('vgai_p3_') === 0;
        if (hasActiveMesh) {
          ch.visible = ch === pW.rifle._vgMeshes[rid];
        } else {
          ch.visible = !isVg;
        }
      }
    } catch (_) {}
  }

  function ensureRifleViewmodels() {
    if (typeof VM32 === 'undefined' || !VM32 || !VM32.R || typeof VM13 === 'undefined' || !VM13.scene) return;
    var ids = ['berthier', 'gewehr'];
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var spec = SPECS[id];
      if (!VM32.R[spec.key] && typeof rifle32 === 'function') {
        var r = rifle32(false);
        r.key = spec.key;
        r.vgId = id;
        r.root.rotation.order = 'YXZ';
        r.hip = spec.hip.slice();
        r.aim = spec.aim.slice();
        VM13.scene.add(r.root);
        r.b = {};
        var track = ['bolt', 'mag', 'nmag', 'slide', 'clip', 'rnds', 'rhB'];
        for (var ti = 0; ti < track.length; ti++) {
          var tk = track[ti];
          if (r[tk]) r.b[tk] = r[tk].position.clone();
        }
        VM32.R[spec.key] = r;
      }
      if (VM32.R[spec.key] && !VM32.R[spec.key].vgAttached) {
        attachRifleModelToViewmodel(VM32.R[spec.key], id);
      }
    }
    syncPlayerThirdPersonRifle();
  }

  function applyLevel17RifleStats() {
    try {
      var activeId = getActiveRifleIdForWeapon('rifle') || 'berthier';
      var spec = SPECS[activeId];
      if (typeof WN17 !== 'undefined' && WN17) {
        WN17.rifle = spec.hudName;
        WN17.gewehr = SPECS.gewehr.hudName;
      }
      if (typeof P !== 'undefined' && P && P.weapons) {
        if (P.weapons.rifle) {
          var r = P.weapons.rifle;
          var rMag = (typeof r.mag === 'number' && r.mag >= 0) ? Math.min(spec.stats.max, r.mag) : spec.stats.max;
          Object.assign(r, {
            mag: rMag > 0 ? rMag : spec.stats.max,
            max: spec.stats.max,
            reserve: Math.max(r.reserve || 0, spec.stats.reserve),
            cd: spec.stats.cd,
            dmg: spec.stats.dmg,
            reload: spec.stats.reload,
            fov: spec.stats.fov
          });
        }
        if (!P.weapons.gewehr) {
          P.weapons.gewehr = {
            mag: SPECS.gewehr.stats.max,
            max: SPECS.gewehr.stats.max,
            reserve: SPECS.gewehr.stats.reserve,
            cd: SPECS.gewehr.stats.cd,
            dmg: SPECS.gewehr.stats.dmg,
            reload: SPECS.gewehr.stats.reload,
            fov: SPECS.gewehr.stats.fov
          };
        }
      }
      syncPlayerThirdPersonRifle();
    } catch (_) {}
  }

  function spawnGewehrDrop(x, y, z) {
    try {
      if (typeof level === 'undefined' || level !== 17 || typeof N17 === 'undefined' || !N17) return;
      if (!N17.gewehrDrops) N17.gewehrDrops = [];
      if (N17.gewehrDrops.length >= 6) return;
      if (N17.arm && N17.arm.indexOf('gewehr') >= 0) return;
      var mesh = null;
      if (typeof scene !== 'undefined' && typeof THREE !== 'undefined') {
        mesh = new THREE.Group();
        var rifleMesh = make3pMesh('gewehr');
        if (rifleMesh) {
          rifleMesh.rotation.set(Math.PI / 2, 0, Math.random() * Math.PI * 2);
          rifleMesh.scale.setScalar(0.58);
          mesh.add(rifleMesh);
        } else if (typeof mkRifle === 'function') {
          var fb = mkRifle(0x4a3220);
          fb.rotation.set(Math.PI / 2, 0, Math.random() * Math.PI * 2);
          fb.scale.setScalar(0.55);
          mesh.add(fb);
        }
        mesh.position.set(x, (y || 0) + 0.14, z);
        scene.add(mesh);
      }
      N17.gewehrDrops.push({ x: x, z: z, taken: false, mesh: mesh });
    } catch (_) {}
  }

  function ensureOutpostGewehrCrate() {
    try {
      if (karskDropSpawned || typeof level === 'undefined' || level !== 17) return;
      if (typeof N17 === 'undefined' || !N17 || !N17.crates || !N17.crates.length) return;
      karskDropSpawned = true;
      var c = N17.crates[0];
      spawnGewehrDrop(c.x + 1.2, 1.25, c.z - 0.1);
    } catch (_) {}
  }

  function grantCapturedGewehr(drop) {
    if (drop) {
      drop.taken = true;
      if (drop.mesh && typeof scene !== 'undefined') {
        scene.remove(drop.mesh);
        drop.mesh = null;
      }
    }
    if (typeof N17 !== 'undefined' && N17 && Array.isArray(N17.arm)) {
      if (N17.arm.indexOf('gewehr') < 0) N17.arm.push('gewehr');
    }
    if (typeof P !== 'undefined' && P && P.weapons) {
      applyLevel17RifleStats();
      P.weapons.gewehr.mag = SPECS.gewehr.stats.max;
      P.weapons.gewehr.reserve = Math.max(P.weapons.gewehr.reserve || 0, SPECS.gewehr.stats.reserve);
      P.cur = 'gewehr';
      P.rel = 0;
      P.reloading = null;
      if (typeof VM13 !== 'undefined' && VM13) VM13.lift = 0;
      syncPlayerThirdPersonRifle();
    }
    if (typeof feed === 'function') feed('★ Fusil Veyrn G-88 capturado · ARM / Q para cambiar');
    if (typeof say === 'function') say(SPECS.gewehr.toastName, 1.5);
  }

  function installHooks() {
    if (api._hooksInstalled) return;
    api._hooksInstalled = true;

    preloadRifle('berthier').then(function (tpl) { if (tpl) syncPlayerThirdPersonRifle(); }).catch(function () {});
    preloadRifle('gewehr').then(function (tpl) { if (tpl) syncPlayerThirdPersonRifle(); }).catch(function () {});

    try {
      if (typeof WN17 !== 'undefined' && WN17) {
        WN17.rifle = SPECS.berthier.hudName;
        WN17.gewehr = SPECS.gewehr.hudName;
      }
    } catch (_) {}

    // 1. vmBuild32: construir VM32.R.RfB (Berthier) y VM32.R.RfG (Gewehr 98)
    if (typeof window.vmBuild32 === 'function' && !window.vmBuild32._riflesVg) {
      var _vb = window.vmBuild32;
      window.vmBuild32 = function () {
        var r = _vb.apply(this, arguments);
        ensureRifleViewmodels();
        return r;
      };
      window.vmBuild32._riflesVg = true;
    }

    // 2. vmKey32: elegir RfB o RfG según facción/arma
    if (typeof window.vmKey32 === 'function' && !window.vmKey32._riflesVg) {
      var _vk = window.vmKey32;
      window.vmKey32 = function () {
        var k = _vk.apply(this, arguments);
        if (typeof P !== 'undefined' && P && !P.mg) {
          var rid = getActiveRifleIdForWeapon(P.cur);
          if (rid && SPECS[rid]) {
            ensureRifleViewmodels();
            var targetKey = SPECS[rid].key;
            if (typeof VM32 !== 'undefined' && VM32 && VM32.R && VM32.R[targetKey]) {
              return targetKey;
            }
          }
        }
        return k;
      };
      window.vmKey32._riflesVg = true;
    }

    // 3. rifleMech32: animar el esqueleto (boltBone + trigBone) del GLB en 1.ª persona
    if (typeof window.rifleMech32 === 'function' && !window.rifleMech32._riflesVg) {
      var _rm = window.rifleMech32;
      window.rifleMech32 = function (R, rl, w) {
        var res = _rm.apply(this, arguments);
        if (R && (R.vgId === 'berthier' || R.vgId === 'gewehr') && R.vgLoaded) {
          hideProceduralRifleParts(R);
          var spec = SPECS[R.vgId];
          var boltRotZ = R.bolt ? R.bolt.rotation.z : 0;
          var boltDz = (R.bolt && R.b && R.b.bolt) ? (R.bolt.position.z - R.b.bolt.z) : 0;

          // También reflejar inspección sobre el cerrojo del esqueleto
          var ins = (typeof level !== 'undefined' && level >= 13 && typeof VM13 !== 'undefined') ? (VM13.ins || 0) : (VM32.ins || 0);
          if (ins > 0 && rl < 0 && typeof win32 === 'function') {
            var u = 1 - ins / 2.4;
            var s2 = win32(u, 0.35, 0.45, 0.6, 0.7);
            boltRotZ = Math.max(boltRotZ, s2 * 1.15);
            boltDz = Math.max(boltDz, s2 * 0.04);
          }

          if (R.glbBoltBone) {
            // Escalado proporcional al ángulo real del cerrojo
            R.glbBoltBone.rotation.z = boltRotZ * ((spec.boltLiftScale || 1.18) / 1.25);
            R.glbBoltBone.position.z = R.glbBoltZ0 + boltDz * ((spec.boltBackStroke || 0.072) / 0.075);
          }
          if (R.glbTrigBone) {
            R.glbTrigBone.rotation.x = (typeof VM32 !== 'undefined' && VM32.trT > 0) ? 0.36 : 0;
          }
        }
        return res;
      };
      window.rifleMech32._riflesVg = true;
    }

    // 4. shot32: redirigir retroceso, fogonazo, humo y vainas hacia RfB / RfG
    if (typeof window.shot32 === 'function' && !window.shot32._riflesVg) {
      var _sh = window.shot32;
      window.shot32 = function (c) {
        var rid = getActiveRifleIdForWeapon(c);
        if (rid && SPECS[rid] && typeof VM32 !== 'undefined' && VM32 && VM32.R && VM32.R[SPECS[rid].key]) {
          var prevRf = VM32.R.Rf;
          VM32.R.Rf = VM32.R[SPECS[rid].key];
          try {
            return _sh.call(this, 'rifle');
          } finally {
            VM32.R.Rf = prevRf;
          }
        }
        return _sh.apply(this, arguments);
      };
      window.shot32._riflesVg = true;
    }

    // 5. animP: mantener visible el fusil en 3.ª persona al empuñar 'gewehr'
    if (typeof window.animP === 'function' && !window.animP._riflesVg) {
      var _ap = window.animP;
      window.animP = function () {
        var res = _ap.apply(this, arguments);
        if (typeof P !== 'undefined' && P && P.cur === 'gewehr' && !P.mg && !(P.swT >= 0) && !(P.swC > 0) &&
          typeof pW !== 'undefined' && pW && pW.rifle) {
          pW.rifle.visible = true;
        }
        return res;
      };
      window.animP._riflesVg = true;
    }

    // 6. melee: permitir golpe/bayoneta con 'gewehr' igual que con 'rifle'
    if (typeof window.melee === 'function' && !window.melee._riflesVg) {
      var _ml = window.melee;
      window.melee = function () {
        if (typeof P !== 'undefined' && P && P.cur === 'gewehr' && typeof bayAtk === 'function') {
          return bayAtk();
        }
        return _ml.apply(this, arguments);
      };
      window.melee._riflesVg = true;
    }

    // 7. reload: inspección en 1.ª persona cuando el peine (5/5) está lleno + sonido en 'gewehr'
    if (typeof window.reload === 'function' && !window.reload._riflesVg) {
      var _rl = window.reload;
      window.reload = function () {
        var cur = (typeof P !== 'undefined' && P) ? P.cur : null;
        var w = (cur && P.weapons) ? P.weapons[cur] : null;
        var full = w && w.mag >= w.max;
        var wasRel = P ? P.rel : 0;
        var res = _rl.apply(this, arguments);
        if (typeof playing !== 'undefined' && playing && typeof fpv !== 'undefined' && fpv &&
          getActiveRifleIdForWeapon(cur) && full && !(P.rel > 0) && typeof VM13 !== 'undefined' && VM13) {
          VM13.ins = 2.4;
        }
        if (cur === 'gewehr' && wasRel <= 0 && P && P.rel > 0 && typeof samp34 === 'function' && typeof SND34 !== 'undefined' && SND34.buf && SND34.buf.rel_start) {
          var T_ = P.rld || P.rel;
          samp34('rel_start', 1);
          if (T_ > 2.4) samp34('rel_loop', 1, 1, null, null, { delay: 1.1 });
          samp34('rel_end', 1, 1, null, null, { delay: Math.max(0.9, T_ - 0.8) });
        }
        return res;
      };
      window.reload._riflesVg = true;
    }

    // 8. swap: anunciar fusil de facción al cambiar de arma y sincronizar 3.ª persona
    if (typeof window.swap === 'function' && !window.swap._riflesVg) {
      var _sw = window.swap;
      window.swap = function () {
        var prev = (typeof P !== 'undefined' && P) ? P.cur : null;
        var res = _sw.apply(this, arguments);
        var cur = (typeof P !== 'undefined' && P) ? P.cur : null;
        syncPlayerThirdPersonRifle();
        if (cur && cur !== prev) {
          var rid = getActiveRifleIdForWeapon(cur);
          if (rid && SPECS[rid] && typeof playing !== 'undefined' && playing && typeof say === 'function') {
            say(SPECS[rid].toastName, 1.3);
          }
        }
        return res;
      };
      window.swap._riflesVg = true;
    }

    // 9. Modelos en 3.ª persona para aliados de Volskaya, soldados de Veyrn y artilleros
    if (typeof window.ally17 === 'function' && !window.ally17._riflesVg) {
      var _a17 = window.ally17;
      window.ally17 = function () {
        var n = _a17.apply(this, arguments);
        if (n && !isEntityHoldingNonRifle(n)) skinNpcRifle(n, 'berthier');
        return n;
      };
      window.ally17._riflesVg = true;
    }

    if (typeof window.ally18 === 'function' && !window.ally18._riflesVg) {
      var _a18 = window.ally18;
      window.ally18 = function () {
        var n = _a18.apply(this, arguments);
        if (n) {
          if (!isEntityHoldingNonRifle(n)) skinNpcRifle(n, 'berthier');
          if (n.kind18 === 'frust') attachBackSlingRifleToEntity(n, 'berthier', false);
        }
        return n;
      };
      window.ally18._riflesVg = true;
    }

    if (typeof window.gMk17 === 'function' && !window.gMk17._riflesVg) {
      var _gm17 = window.gMk17;
      window.gMk17 = function () {
        var n = _gm17.apply(this, arguments);
        if (n && !isEntityHoldingNonRifle(n)) skinNpcRifle(n, 'berthier');
        return n;
      };
      window.gMk17._riflesVg = true;
    }

    if (typeof window.sp17 === 'function' && !window.sp17._riflesVg) {
      var _sp17 = window.sp17;
      window.sp17 = function (k) {
        var e = _sp17.apply(this, arguments);
        if (e && (k === 'mosin' || !k)) skinNpcRifle(e, 'gewehr');
        return e;
      };
      window.sp17._riflesVg = true;
    }

    if (typeof window.sp18 === 'function' && !window.sp18._riflesVg) {
      var _sp18 = window.sp18;
      window.sp18 = function (k) {
        var e = _sp18.apply(this, arguments);
        if (e && (k === 'mosin' || !k)) skinNpcRifle(e, 'gewehr');
        return e;
      };
      window.sp18._riflesVg = true;
    }

    if (typeof window.veyrn32 === 'function' && !window.veyrn32._riflesVg) {
      var _vy32 = window.veyrn32;
      window.veyrn32 = function (t, kind) {
        var res = _vy32.apply(this, arguments);
        if (t && t.g && t.g.userData && t.g.userData.mR && !isEntityHoldingNonRifle(t)) {
          if (kind !== 'assault' && kind !== 'storm' && kind !== 'mg' && kind !== 'officer' && kind !== 'knight') {
            skinNpcRifle(t, 'gewehr');
          }
          if (kind === 'crew') attachBackSlingRifleToEntity(t, 'gewehr', false);
        }
        return res;
      };
      window.veyrn32._riflesVg = true;
    }

    if (typeof window.volsk32 === 'function' && !window.volsk32._riflesVg) {
      var _vs32 = window.volsk32;
      window.volsk32 = function (t, kind) {
        var res = _vs32.apply(this, arguments);
        if (t && t.g && t.g.userData && t.g.userData.mR && !isEntityHoldingNonRifle(t)) {
          if (kind !== 'mg' && kind !== 'officer' && kind !== 'pilot' && kind !== 'r12off') {
            skinNpcRifle(t, 'berthier');
          }
          if (kind === 'frust') attachBackSlingRifleToEntity(t, 'berthier', false);
        }
        return res;
      };
      window.volsk32._riflesVg = true;
    }

    if (typeof window.vhInst32 === 'function' && !window.vhInst32._riflesVg) {
      var _vi32 = window.vhInst32;
      window.vhInst32 = function () {
        var v = _vi32.apply(this, arguments);
        if (v && v.crew && v.crew.length && (v.type === 'gun' || v.type === 'mortar')) {
          var rid = v.side === 'veyrn' ? 'gewehr' : 'berthier';
          for (var i = 0; i < v.crew.length; i++) {
            attachCrewGunMeshBackRifle(v.crew[i], rid);
          }
        }
        return v;
      };
      window.vhInst32._riflesVg = true;
    }

    if (typeof window.vgcSpawn37 === 'function' && !window.vgcSpawn37._riflesVg) {
      var _vgc = window.vgcSpawn37;
      window.vgcSpawn37 = function (v, C) {
        var n = _vgc.apply(this, arguments);
        if (n && !Array.isArray(n)) {
          var side = (C && C.side) || (v && v.side) || 'volsk';
          var rid = side === 'veyrn' ? 'gewehr' : 'berthier';
          if (!isEntityHoldingNonRifle(n)) skinNpcRifle(n, rid);
          attachBackSlingRifleToEntity(n, rid, false);
        }
        return n;
      };
      window.vgcSpawn37._riflesVg = true;
    }

    // 10. Nivel 17: botín de Gewehr 98 al abatir fusileros de Veyrn + puesto de Karsk
    if (typeof window.kill === 'function' && !window.kill._riflesVg) {
      var _kl = window.kill;
      window.kill = function (e) {
        var res = _kl.apply(this, arguments);
        if (typeof level !== 'undefined' && level === 17 && e && (e.k8 === 'mosin' || e.kind17 === 'rifle') && e.g) {
          spawnGewehrDrop(e.g.position.x, e.g.position.y, e.g.position.z);
        }
        return res;
      };
      window.kill._riflesVg = true;
    }

    if (typeof window.works17 === 'function' && !window.works17._riflesVg) {
      var _wk17 = window.works17;
      window.works17 = function () {
        ensureOutpostGewehrCrate();
        var list = _wk17.apply(this, arguments) || [];
        if (typeof N17 !== 'undefined' && N17 && Array.isArray(N17.gewehrDrops)) {
          for (var i = 0; i < N17.gewehrDrops.length; i++) {
            (function (d) {
              if (!d || d.taken) return;
              list.push({
                x: d.x,
                z: d.z,
                r: 2.4,
                dur: 0.45,
                lbl: 'Tomar fusil Veyrn G-88',
                fn: function () { grantCapturedGewehr(d); }
              });
            })(N17.gewehrDrops[i]);
          }
        }
        return list;
      };
      window.works17._riflesVg = true;
    }

    // 11. Ciclo de vida Nivel 17/18/19/20 y Battlefield
    if (typeof window.startLevel17 === 'function' && !window.startLevel17._riflesVg) {
      var _s17 = window.startLevel17;
      window.startLevel17 = function () {
        karskDropSpawned = false;
        if (typeof N17 !== 'undefined' && N17) N17.gewehrDrops = [];
        var res = _s17.apply(this, arguments);
        ensureRifleViewmodels();
        applyLevel17RifleStats();
        return res;
      };
      window.startLevel17._riflesVg = true;
    }

    if (typeof window.go17 === 'function' && !window.go17._riflesVg) {
      var _g17 = window.go17;
      window.go17 = function () {
        karskDropSpawned = false;
        if (typeof N17 !== 'undefined' && N17) N17.gewehrDrops = [];
        var res = _g17.apply(this, arguments);
        applyLevel17RifleStats();
        return res;
      };
      window.go17._riflesVg = true;
    }

    if (typeof window.kitG17 === 'function' && !window.kitG17._riflesVg) {
      var _kg17 = window.kitG17;
      window.kitG17 = function (k) {
        var res = _kg17.apply(this, arguments);
        if (k === 'r') applyLevel17RifleStats();
        return res;
      };
      window.kitG17._riflesVg = true;
    }

    if (typeof window.refill17 === 'function' && !window.refill17._riflesVg) {
      var _rf17 = window.refill17;
      window.refill17 = function () {
        var res = _rf17.apply(this, arguments);
        if (typeof P !== 'undefined' && P && P.weapons && P.weapons.gewehr) {
          P.weapons.gewehr.reserve = Math.max(P.weapons.gewehr.reserve || 0, SPECS.gewehr.stats.reserve);
        }
        return res;
      };
      window.refill17._riflesVg = true;
    }

    if (typeof window.leave17 === 'function' && !window.leave17._riflesVg) {
      var _lv17 = window.leave17;
      window.leave17 = function () {
        karskDropSpawned = false;
        if (typeof N17 !== 'undefined' && N17 && Array.isArray(N17.gewehrDrops)) {
          for (var i = 0; i < N17.gewehrDrops.length; i++) {
            if (N17.gewehrDrops[i].mesh && typeof scene !== 'undefined') scene.remove(N17.gewehrDrops[i].mesh);
          }
          N17.gewehrDrops = [];
        }
        var res = _lv17.apply(this, arguments);
        syncPlayerThirdPersonRifle();
        return res;
      };
      window.leave17._riflesVg = true;
    }

    if (typeof window.startLevel19 === 'function' && !window.startLevel19._riflesVg) {
      var _s19 = window.startLevel19;
      window.startLevel19 = function () {
        var res = _s19.apply(this, arguments);
        ensureRifleViewmodels();
        syncPlayerThirdPersonRifle();
        return res;
      };
      window.startLevel19._riflesVg = true;
    }

    if (typeof window.startLevel20 === 'function' && !window.startLevel20._riflesVg) {
      var _s20 = window.startLevel20;
      window.startLevel20 = function () {
        var res = _s20.apply(this, arguments);
        ensureRifleViewmodels();
        syncPlayerThirdPersonRifle();
        return res;
      };
      window.startLevel20._riflesVg = true;
    }

    try {
      if (typeof VM32 !== 'undefined' && VM32 && VM32.built) {
        ensureRifleViewmodels();
      }
    } catch (_) {}

    window.addEventListener('vgai:glb-uploaded', function () {
      ['berthier', 'gewehr'].forEach(function (id) {
        if (!api.loaded[id]) {
          preloadPromises[id] = null;
          var key = SPECS[id].key;
          if (typeof VM32 !== 'undefined' && VM32 && VM32.R && VM32.R[key] && !VM32.R[key].vgLoaded) {
            VM32.R[key].vgAttached = false;
          }
          preloadRifle(id).then(function (tpl) {
            if (tpl) ensureRifleViewmodels();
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

  api.preload = preloadRifle;
  api.make3pMesh = make3pMesh;
  api.skinNpcRifle = skinNpcRifle;
  api.attachBackSlingRifleToEntity = attachBackSlingRifleToEntity;
  api.attachCrewGunMeshBackRifle = attachCrewGunMeshBackRifle;
  api.classifyFactionRifleId = classifyFactionRifleId;
  api.ensureViewmodels = ensureRifleViewmodels;
  api.applyLevel17RifleStats = applyLevel17RifleStats;
  api.syncPlayerThirdPersonRifle = syncPlayerThirdPersonRifle;
  api.getActiveRifleIdForWeapon = getActiveRifleIdForWeapon;

  root.RIFLES_VGAI = api;
  root.AETH = root.AETH || {};
  root.AETH.vgai = root.AETH.vgai || {};
  root.AETH.vgai.rifles = api;
})(typeof window !== 'undefined' ? window : globalThis);
