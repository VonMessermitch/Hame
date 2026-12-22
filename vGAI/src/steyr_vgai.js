/* ============================================================================
   V.GAI.1.0 · PISTOLA STEYR-HAHN M1912 (9×23 mm) · EISENMARK (NIVELES 11–16)
   - Carga el modelo 3D real assets/models/gai/steyr_hahn_m1912_m12_hand_gun.glb
   - Segmenta dinámicamente la malla en SkinnedMesh con 4 huesos:
       0: armazón + empuñadura + cañón interior fijo
       1: corredera móvil (retrocede al disparar, se bloquea vacía y en inspección)
       2: gatillo móvil
       3: martillo externo móvil
     más peine cargador superior de 8 cartuchos (clip) en la recarga.
   - Sustituye la pistola del jugador en las misiones de Eisenmark (Niveles 11–16
     y Nilo con uniforme Eisenmark L10.eis): 1.ª persona VM32.R.STEYR y
     3.ª persona pW.rev (mano derecha única, ocultando pW.rev2).
   - Sustituye las pistolas 3.ª persona de todos los soldados de Eisenmark que
     usan pistola (lugyMesh13, airKit12, kit13, surv13, crewNpc14, para30).
   ============================================================================ */
(function (root) {
  'use strict';

  var STEYR_URL = 'assets/models/gai/steyr_hahn_m1912_m12_hand_gun.glb';
  var STEYR_HUD_NAME = 'PISTOLA EW-P12 «HAHN» · 9×23 mm';
  var STEYR_TOAST_NAME = 'Pistola Ew-P12 «Hahn» · 9×23 mm (Eisenmark)';
  var STEYR_STATS = { mag: 8, max: 8, reserve: 40, cd: 0.25, dmg: 34, reload: 2.0, fov: 4 };

  var api = {
    version: 'V.GAI.1.0',
    url: STEYR_URL,
    loaded: false,
    loading: false,
    error: null,
    template: null
  };

  function classifySteyrPoint(x, y, z) {
    // Coordenadas de malla mundo GLB (+X adelante, +Y arriba, +Z ancho):
    // Martillo externo atrás: x <= -0.086 y y in [0.098, 0.125]
    if (x <= -0.086 && y >= 0.098 && y <= 0.125 && Math.abs(z) <= 0.005) return 3;
    // Gatillo: x in [-0.038, -0.016] y y in [0.070, 0.102]
    if (x >= -0.038 && x <= -0.016 && y >= 0.070 && y <= 0.102 && Math.abs(z) <= 0.004) return 2;
    // Cañón interior fijo dentro de la corredera: x >= -0.026 y y in [0.118, 0.133] y |z| < 0.0066
    var isInnerBarrel = x >= -0.026 && y >= 0.1185 && y <= 0.1328 && Math.abs(z) < 0.0066;
    // Corredera superior: y >= 0.1025 excluyendo cañón interior y martillo
    if (y >= 0.1025 && !isInnerBarrel) return 1;
    // Armazón / empuñadura / cañón fijo
    return 0;
  }

  function isEisenmarkCampaignLevel(lv, l10Eis) {
    if (typeof lv === 'number' && lv >= 11 && lv <= 16) return true;
    if (lv === 10 && l10Eis) return true;
    return false;
  }

  api.classifySteyrPoint = classifySteyrPoint;
  api.isEisenmarkCampaignLevel = isEisenmarkCampaignLevel;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    root.STEYR_VGAI = api;
    return;
  }

  var envCubeTex = null;
  var preloadPromise = null;
  var asset3pCache = null;
  var pendingNpcWraps = [];

  function isEisenmarkPlayerActive() {
    var lv = typeof level !== 'undefined' ? level : 0;
    var l10Eis = typeof L10 !== 'undefined' && L10 && !!L10.eis;
    return isEisenmarkCampaignLevel(lv, l10Eis);
  }

  function shouldSteyrOverride() {
    if (!api.loaded) return false;
    var ew = root.EISENMARK_WEAPONS_VGAI;
    if (ew && ew.loaded && ew.loaded.luger) return false;
    return true;
  }

  api.isEisenmarkPlayerActive = isEisenmarkPlayerActive;
  api.shouldSteyrOverride = shouldSteyrOverride;

  function makeStudioEnvMap() {
    if (envCubeTex || typeof THREE === 'undefined') return envCubeTex;
    var T = THREE;
    var faces = [
      ['#cfd9e3', '#6b6355'],
      ['#cfd9e3', '#6b6355'],
      ['#f4f7fb', '#b8c4d0'],
      ['#4b4438', '#242019'],
      ['#dde5ee', '#756b5a'],
      ['#bcc7d3', '#5a5346']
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
    envCubeTex = new T.CubeTexture(imgs);
    envCubeTex.needsUpdate = true;
    return envCubeTex;
  }

  function findFirstMesh(rootObj) {
    var found = null;
    rootObj.traverse(function (n) {
      if (!found && n.isMesh && n.geometry) found = n;
    });
    return found;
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

  function preloadSteyr() {
    if (preloadPromise) return preloadPromise;
    if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader !== 'function') {
      api.error = 'THREE.GLTFLoader no disponible';
      return Promise.resolve(null);
    }
    api.loading = true;
    preloadPromise = resolveUploadUrl(STEYR_URL).then(function (resolvedUrl) {
      if (!resolvedUrl) {
        api.loading = false;
        api.error = null;
        preloadPromise = null;
        return null;
      }
      return new Promise(function (resolve) {
        var loader = new THREE.GLTFLoader();
        loader.load(
          resolvedUrl,
          function (gltf) {
            var sceneRoot = gltf.scene || (gltf.scenes && gltf.scenes[0]);
            if (!sceneRoot) {
              api.loading = false;
              api.error = 'Escena GLB vacía';
              resolve(null);
              return;
            }
            api.template = sceneRoot;
            api.loaded = true;
            api.loading = false;
            api.error = null;
            flushPendingSteyrNodes();
            resolve(sceneRoot);
          },
          undefined,
          function (err) {
            api.loading = false;
            api.error = (err && (err.message || err.type)) || 'Error cargando steyr_hahn_m1912_m12_hand_gun.glb';
            preloadPromise = null;
            resolve(null);
          }
        );
      });
    });
    return preloadPromise;
  }

  function prepareSteyrMaterial(baseMat, forSkinning, isViewmodel) {
    var T = THREE;
    var mat = baseMat ? baseMat.clone() : new T.MeshStandardMaterial({ color: 0x3b3e42 });
    var env = makeStudioEnvMap();
    if (forSkinning) mat.skinning = true;
    if (env && 'envMap' in mat) {
      mat.envMap = env;
      mat.envMapIntensity = isViewmodel ? 1.35 : 1.05;
    }
    if (typeof mat.metalness === 'number') mat.metalness = Math.min(0.68, mat.metalness);
    if (typeof mat.roughness === 'number') mat.roughness = Math.max(0.30, mat.roughness);
    mat.needsUpdate = true;
    return mat;
  }

  function buildSkinnedSteyrViewmodel(tpl) {
    var T = THREE;
    tpl.updateMatrixWorld(true);
    var srcMesh = findFirstMesh(tpl);
    if (!srcMesh) return null;

    // Primero llevar vértices a espacio mundo del GLB (+X adelante, +Y arriba, +Z ancho)
    var geoWorld = srcMesh.geometry.clone();
    geoWorld.applyMatrix4(srcMesh.matrixWorld);
    var posW = geoWorld.attributes.position;
    var count = posW.count;
    var arrW = posW.array;

    var skinIndices = new Uint16Array(count * 4);
    var skinWeights = new Float32Array(count * 4);
    for (var i = 0; i < count; i++) {
      var b = classifySteyrPoint(arrW[i * 3], arrW[i * 3 + 1], arrW[i * 3 + 2]);
      skinIndices[i * 4] = b;
      skinWeights[i * 4] = 1.0;
    }

    // Transformar a VM32: rotY(+PI/2) (+X -> -Z), escala 1.28, offset (0, -0.125, -0.060)
    var SCALE = 1.28;
    var OFF_X = 0;
    var OFF_Y = -0.125;
    var OFF_Z = -0.060;
    var mVm = new T.Matrix4()
      .makeTranslation(OFF_X, OFF_Y, OFF_Z)
      .multiply(new T.Matrix4().makeScale(SCALE, SCALE, SCALE))
      .multiply(new T.Matrix4().makeRotationY(Math.PI / 2));

    geoWorld.applyMatrix4(mVm);
    if (!geoWorld.attributes.normal) geoWorld.computeVertexNormals();
    geoWorld.setAttribute('skinIndex', new T.Uint16BufferAttribute(skinIndices, 4));
    geoWorld.setAttribute('skinWeight', new T.Float32BufferAttribute(skinWeights, 4));

    var baseMat = Array.isArray(srcMesh.material) ? srcMesh.material[0] : srcMesh.material;
    var mat = prepareSteyrMaterial(baseMat, true, true);

    var rootBone = new T.Bone();
    rootBone.name = 'steyr_frame_bone';

    var slideBone = new T.Bone();
    slideBone.name = 'steyr_slide_bone';

    var trigBone = new T.Bone();
    trigBone.name = 'steyr_trig_bone';
    // Pivote del gatillo en espacio VM32: x_glb=-0.025 -> +z = 0.025*1.28 - 0.060 = -0.028, y = 0.095*1.28 - 0.125 = -0.003
    trigBone.position.set(0, -0.003, -0.028);

    var hamBone = new T.Bone();
    hamBone.name = 'steyr_hammer_bone';
    // Pivote del martillo: x_glb=-0.092 -> z = 0.092*1.28 - 0.060 = +0.058, y = 0.105*1.28 - 0.125 = +0.009
    hamBone.position.set(0, 0.009, 0.058);

    rootBone.add(slideBone);
    rootBone.add(trigBone);
    rootBone.add(hamBone);

    var skinned = new T.SkinnedMesh(geoWorld, mat);
    skinned.name = 'steyr_m1912_skinned';
    skinned.frustumCulled = false;
    skinned.add(rootBone);
    skinned.updateMatrixWorld(true);

    var skeleton = new T.Skeleton([rootBone, slideBone, trigBone, hamBone]);
    skinned.bind(skeleton);

    return {
      mesh: skinned,
      skeleton: skeleton,
      rootBone: rootBone,
      slideBone: slideBone,
      trigBone: trigBone,
      hamBone: hamBone
    };
  }

  function getOrBuild3pSteyrAsset() {
    if (asset3pCache) return asset3pCache;
    var tpl = api.template;
    if (!tpl || typeof THREE === 'undefined') return null;
    var T = THREE;
    tpl.updateMatrixWorld(true);
    var srcMesh = findFirstMesh(tpl);
    if (!srcMesh) return null;

    // GLB mundo (+X adelante, +Y arriba, +Z ancho) -> 3P arma en mano (-Y adelante, +Z arriba, +X ancho)
    // Paso 1: rotY(+PI/2) lleva (+X->-Z, +Y->+Y, +Z->+X)
    // Paso 2: rotX(+PI/2) lleva (-Z->-Y, +Y->+Z, +X->+X)
    var mOrient = new T.Matrix4()
      .makeTranslation(0, -0.065, -0.075)
      .multiply(new T.Matrix4().makeScale(1.38, 1.38, 1.38))
      .multiply(new T.Matrix4().makeRotationX(Math.PI / 2))
      .multiply(new T.Matrix4().makeRotationY(Math.PI / 2))
      .multiply(srcMesh.matrixWorld);

    var geo = srcMesh.geometry.clone();
    geo.applyMatrix4(mOrient);
    if (!geo.attributes.normal) geo.computeVertexNormals();

    var baseMat = Array.isArray(srcMesh.material) ? srcMesh.material[0] : srcMesh.material;
    var mat = prepareSteyrMaterial(baseMat, false, false);
    asset3pCache = { geometry: geo, material: mat };
    return asset3pCache;
  }

  function make3pSteyrMesh() {
    var asset = getOrBuild3pSteyrAsset();
    if (!asset || typeof THREE === 'undefined') return null;
    var m = new THREE.Mesh(asset.geometry, asset.material);
    m.name = 'vgai_3p_steyr';
    return m;
  }

  function attachSteyrToGroup3P(container, forceHideSiblings) {
    if (!container || typeof THREE === 'undefined') return container;
    if (forceHideSiblings) {
      for (var i = 0; i < container.children.length; i++) {
        if (container.children[i].name !== 'vgai_3p_steyr') {
          container.children[i].visible = false;
        }
      }
    }
    for (var j = 0; j < container.children.length; j++) {
      if (container.children[j].name === 'vgai_3p_steyr') return container;
    }
    if (!api.loaded) {
      pendingNpcWraps.push({ container: container, forceHideSiblings: !!forceHideSiblings });
      preloadSteyr().catch(function () {});
      return container;
    }
    var m = make3pSteyrMesh();
    if (m) container.add(m);
    return container;
  }

  function skinEntityPistolSteyr(n) {
    if (!n || !n.g || !n.g.userData || typeof THREE === 'undefined') return;
    if (n.pis) {
      attachSteyrToGroup3P(n.pis, true);
    } else if (n.wpn === 'p' && n.g.userData.mR) {
      attachSteyrToGroup3P(n.g.userData.mR, false);
    }
  }

  function attachSteyrToViewmodel(R) {
    if (!R || !R.gun || R.steyrAttached || typeof THREE === 'undefined') return;
    R.steyrAttached = true;

    preloadSteyr()
      .then(function (tpl) {
        if (!tpl || R.steyrLoaded) return;
        var T = THREE;
        var rig = buildSkinnedSteyrViewmodel(tpl);
        if (!rig) return;

        R.gun.add(rig.mesh);
        R.steyrSkinned = rig.mesh;
        R.steyrSkeleton = rig.skeleton;
        R.steyrSlideBone = rig.slideBone;
        R.steyrTrigBone = rig.trigBone;
        R.steyrHamBone = rig.hamBone;

        // Peine superior de 8 cartuchos para recarga real del Steyr-Hahn M1912
        if (!R.steyrClip) {
          var clipG = new T.Group();
          clipG.name = 'steyr_stripper_clip';
          clipG.position.set(0, 0.062, -0.025);
          var brassMat = new T.MeshStandardMaterial({ color: 0xd0a84c, metalness: 0.65, roughness: 0.35 });
          var railMat = new T.MeshStandardMaterial({ color: 0x45494e, metalness: 0.6, roughness: 0.35 });
          var rail = new T.Mesh(new T.BoxGeometry(0.007, 0.038, 0.011), railMat);
          rail.frustumCulled = false;
          clipG.add(rail);
          var rndsG = new T.Group();
          for (var ri = 0; ri < 4; ri++) {
            var rd = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, 0.021, 6), brassMat);
            rd.rotation.x = Math.PI / 2;
            rd.position.set(0, -0.012 + ri * 0.007, 0.011);
            rd.frustumCulled = false;
            rndsG.add(rd);
          }
          clipG.add(rndsG);
          clipG.visible = false;
          R.gun.add(clipG);
          R.steyrClip = clipG;
          R.steyrClipRnds = rndsG;
        }

        hideProceduralPistol(R);

        if (R.fx) R.fx.position.set(0, 0.032, -0.195);
        if (R.mz) R.mz.set(0, 0.032, -0.195);
        if (R.ej) R.ej.set(0.013, 0.044, -0.030);
        R.steyrLoaded = true;
      })
      .catch(function (err) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[steyr_vgai]', err && err.message ? err.message : err);
        }
      });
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
      if (ch.isMesh && ch !== R.steyrSkinned) ch.visible = false;
    }
  }

  function syncPlayerSteyrThirdPerson() {
    try {
      if (!shouldSteyrOverride()) return;
      if (typeof pW === 'undefined' || !pW || !pW.rev || typeof THREE === 'undefined') return;
      var inEis = isEisenmarkPlayerActive();
      if (inEis && api.loaded && !pW.rev._vgSteyrWrap) {
        var w = make3pSteyrMesh();
        if (w) {
          pW.rev.add(w);
          pW.rev._vgSteyrWrap = w;
        }
      }
      if (pW.rev._vgSteyrWrap) {
        var sw = pW.rev._vgSteyrWrap;
        for (var i = 0; i < pW.rev.children.length; i++) {
          var ch = pW.rev.children[i];
          if (ch === sw) ch.visible = inEis;
          else if (inEis) ch.visible = false;
        }
      }
      // En niveles Eisenmark, empuñadura única (sin revólver izquierdo doble)
      if (inEis && pW.rev2 && typeof P !== 'undefined' && P && P.cur === 'revolver') {
        pW.rev2.visible = false;
      }
    } catch (_) {}
  }

  function flushPendingSteyrNodes() {
    while (pendingNpcWraps.length) {
      var item = pendingNpcWraps.shift();
      attachSteyrToGroup3P(item.container, item.forceHideSiblings);
    }
    syncPlayerSteyrThirdPerson();
  }

  function ensureSteyrViewmodel() {
    if (typeof VM32 === 'undefined' || !VM32 || !VM32.R || typeof VM13 === 'undefined' || !VM13.scene) return;
    if (!VM32.R.STEYR && typeof pistol32 === 'function') {
      var r = pistol32();
      r.key = 'STEYR';
      r.root.rotation.order = 'YXZ';
      r.hip = [0.11, -0.102, -0.35];
      r.aim = [0, -0.0515, -0.30];
      r.W = { kz: 0.74, kr: 1.28, sw: 0.72, imp: 2.08 };
      VM13.scene.add(r.root);
      r.b = {};
      var track = ['bolt', 'mag', 'nmag', 'slide', 'clip', 'rnds', 'rhB'];
      for (var i = 0; i < track.length; i++) {
        var k = track[i];
        if (r[k]) r.b[k] = r[k].position.clone();
      }
      VM32.R.STEYR = r;
    }
    if (VM32.R.STEYR && !VM32.R.STEYR.steyrAttached) {
      attachSteyrToViewmodel(VM32.R.STEYR);
    }
    syncPlayerSteyrThirdPerson();
  }

  function applyEisenmarkSteyrStats() {
    try {
      if (!shouldSteyrOverride() || !isEisenmarkPlayerActive()) return;
      if (typeof P !== 'undefined' && P && P.weapons && P.weapons.revolver) {
        var rev = P.weapons.revolver;
        Object.assign(rev, {
          mag: Math.min(STEYR_STATS.max, Math.max(0, rev.mag > 0 ? rev.mag : STEYR_STATS.max)),
          max: STEYR_STATS.max,
          reserve: Math.max(rev.reserve || 0, STEYR_STATS.reserve),
          cd: STEYR_STATS.cd,
          dmg: STEYR_STATS.dmg,
          reload: STEYR_STATS.reload,
          fov: STEYR_STATS.fov,
          n: 'Pistola Ew-P12'
        });
      }
      syncPlayerSteyrThirdPerson();
    } catch (_) {}
  }

  function installHooks() {
    if (api._hooksInstalled) return;
    api._hooksInstalled = true;

    preloadSteyr().catch(function () {});

    // 1. Soldados de Eisenmark con pistola (lugyMesh13, airKit12, kit13, surv13, crewNpc14, para30)
    if (typeof window.lugyMesh13 === 'function' && !window.lugyMesh13._steyrVg) {
      var _lm13 = window.lugyMesh13;
      window.lugyMesh13 = function () {
        var g = _lm13.apply(this, arguments);
        if (g && shouldSteyrOverride()) attachSteyrToGroup3P(g, true);
        return g;
      };
      window.lugyMesh13._steyrVg = true;
    }

    if (typeof window.airKit12 === 'function' && !window.airKit12._steyrVg) {
      var _ak12 = window.airKit12;
      window.airKit12 = function (n) {
        var res = _ak12.apply(this, arguments);
        if (n && n.pis && shouldSteyrOverride()) skinEntityPistolSteyr(n);
        return res;
      };
      window.airKit12._steyrVg = true;
    }

    if (typeof window.kit13 === 'function' && !window.kit13._steyrVg) {
      var _k13 = window.kit13;
      window.kit13 = function (n) {
        var res = _k13.apply(this, arguments);
        if (n && n.pis && shouldSteyrOverride()) skinEntityPistolSteyr(n);
        return res;
      };
      window.kit13._steyrVg = true;
    }

    if (typeof window.surv13 === 'function' && !window.surv13._steyrVg) {
      var _sv13 = window.surv13;
      window.surv13 = function () {
        var n = _sv13.apply(this, arguments);
        if (n && shouldSteyrOverride()) skinEntityPistolSteyr(n);
        return n;
      };
      window.surv13._steyrVg = true;
    }

    if (typeof window.crewNpc14 === 'function' && !window.crewNpc14._steyrVg) {
      var _cn14 = window.crewNpc14;
      window.crewNpc14 = function () {
        var n = _cn14.apply(this, arguments);
        if (n && shouldSteyrOverride()) skinEntityPistolSteyr(n);
        return n;
      };
      window.crewNpc14._steyrVg = true;
    }

    if (typeof window.para30 === 'function' && !window.para30._steyrVg) {
      var _p30 = window.para30;
      window.para30 = function () {
        var n = _p30.apply(this, arguments);
        if (n && (n.wpn === 'p' || n.pis) && shouldSteyrOverride()) skinEntityPistolSteyr(n);
        return n;
      };
      window.para30._steyrVg = true;
    }

    if (typeof window.arm13 === 'function' && !window.arm13._steyrVg) {
      var _a13 = window.arm13;
      window.arm13 = function (n, k) {
        var res = _a13.apply(this, arguments);
        if (n && k === 'p' && shouldSteyrOverride() && isEisenmarkCampaignLevel(n.lv || (typeof level !== 'undefined' ? level : 0), typeof L10 !== 'undefined' && L10 && L10.eis)) {
          skinEntityPistolSteyr(n);
        }
        return res;
      };
      window.arm13._steyrVg = true;
    }

    // 2. Viewmodels 1.ª persona VM32.R.STEYR para jugador Eisenmark (Niveles 11–16 y L10.eis)
    if (typeof window.vmBuild32 === 'function' && !window.vmBuild32._steyrVg) {
      var _vb = window.vmBuild32;
      window.vmBuild32 = function () {
        var r = _vb.apply(this, arguments);
        ensureSteyrViewmodel();
        return r;
      };
      window.vmBuild32._steyrVg = true;
    }

    if (typeof window.vmKey32 === 'function' && !window.vmKey32._steyrVg) {
      var _vk = window.vmKey32;
      window.vmKey32 = function () {
        var k = _vk.apply(this, arguments);
        if (shouldSteyrOverride() && isEisenmarkPlayerActive() && typeof P !== 'undefined' && P && !P.mg && P.cur === 'revolver' && (k === 'P' || k === 'rv')) {
          ensureSteyrViewmodel();
          if (typeof VM32 !== 'undefined' && VM32 && VM32.R && VM32.R.STEYR) return 'STEYR';
        }
        return k;
      };
      window.vmKey32._steyrVg = true;
    }

    // 3. Animación SkinnedMesh Steyr-Hahn (corredera atrás, gatillo, martillo y peine superior)
    if (typeof window.pistolMech32 === 'function' && !window.pistolMech32._steyrVg) {
      var _pm = window.pistolMech32;
      window.pistolMech32 = function (R, rl, w) {
        var res = _pm.apply(this, arguments);
        if (typeof VM32 !== 'undefined' && VM32 && VM32.R && R === VM32.R.STEYR && R.steyrLoaded) {
          hideProceduralPistol(R);
          var slideZ = R.slide ? R.slide.position.z : 0;
          var ins = (typeof level !== 'undefined' && level >= 13 && typeof VM13 !== 'undefined') ? (VM13.ins || 0) : (VM32.ins || 0);
          if (ins > 0 && rl < 0 && typeof win32 === 'function') {
            var u = 1 - ins / 2.4;
            var s2 = win32(u, 0.35, 0.45, 0.6, 0.7);
            slideZ = Math.max(slideZ, s2 * 0.016);
          }
          if (rl >= 0) {
            var lockOpen = typeof win32 === 'function' ? win32(rl, 0.14, 0.22, 0.78, 0.88) : 0;
            slideZ = Math.max(slideZ, lockOpen * 0.032);
          }

          if (R.steyrSlideBone) {
            // En espacio VM32, corredera retrocede hacia +Z
            R.steyrSlideBone.position.z = slideZ;
          }
          if (R.steyrTrigBone) {
            R.steyrTrigBone.rotation.x = VM32.trT > 0 ? -0.35 : 0;
          }
          if (R.steyrHamBone) {
            R.steyrHamBone.rotation.x = slideZ > 0.005 ? 0.42 : 0;
          }
          if (R.steyrClip) {
            var showClip = rl >= 0.22 && rl <= 0.82;
            R.steyrClip.visible = showClip;
            if (showClip) {
              var ez = typeof ez32 === 'function' ? ez32 : function (x) { return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); };
              var drop = rl < 0.42 ? 1 - ez((rl - 0.22) / 0.20) : 0;
              var pull = rl > 0.70 ? ez((rl - 0.70) / 0.12) : 0;
              R.steyrClip.position.set(pull * 0.06, 0.062 + drop * 0.08 + pull * 0.08, -0.025);
              R.steyrClip.rotation.z = -pull * 1.1;
              if (R.steyrClipRnds) {
                var push = rl >= 0.42 && rl <= 0.68 ? ez((rl - 0.42) / 0.24) : (rl > 0.68 ? 1 : 0);
                R.steyrClipRnds.position.y = -push * 0.032;
                R.steyrClipRnds.visible = rl < 0.69;
              }
            }
          }
          if (R.lh && rl >= 0) {
            var handMove = typeof win32 === 'function' ? win32(rl, 0.14, 0.28, 0.68, 0.84) : 0;
            R.lh.position.set(-0.04 * handMove, 0.05 * handMove, -0.02 * handMove);
          }
        }
        return res;
      };
      window.pistolMech32._steyrVg = true;
    }

    // 4. shot32: dirigir fogonazo, humo, vainas y retroceso a VM32.R.STEYR en Eisenmark (incluido L11 y L12)
    if (typeof window.shot32 === 'function' && !window.shot32._steyrVg) {
      var _sh = window.shot32;
      window.shot32 = function (c) {
        if (shouldSteyrOverride() && isEisenmarkPlayerActive() && c === 'revolver' && typeof VM32 !== 'undefined' && VM32 && VM32.R && VM32.R.STEYR) {
          var stR = VM32.R.STEYR;
          var prevP = VM32.R.P;
          var prevRv = VM32.R.rv;
          VM32.R.P = stR;
          VM32.R.rv = stR;
          try {
            return _sh.apply(this, arguments);
          } finally {
            VM32.R.P = prevP;
            VM32.R.rv = prevRv;
          }
        }
        return _sh.apply(this, arguments);
      };
      window.shot32._steyrVg = true;
    }

    // 5. animP y swap / reload / HUD
    if (typeof window.animP === 'function' && !window.animP._steyrVg) {
      var _ap = window.animP;
      window.animP = function () {
        var res = _ap.apply(this, arguments);
        syncPlayerSteyrThirdPerson();
        return res;
      };
      window.animP._steyrVg = true;
    }

    if (typeof window.swap === 'function' && !window.swap._steyrVg) {
      var _sw = window.swap;
      window.swap = function () {
        var prev = (typeof P !== 'undefined' && P) ? P.cur : null;
        var res = _sw.apply(this, arguments);
        syncPlayerSteyrThirdPerson();
        if (shouldSteyrOverride() && isEisenmarkPlayerActive() && typeof playing !== 'undefined' && playing &&
          typeof P !== 'undefined' && P && P.cur === 'revolver' && P.cur !== prev && typeof say === 'function') {
          say(STEYR_TOAST_NAME, 1.3);
        }
        return res;
      };
      window.swap._steyrVg = true;
    }

    if (typeof window.update === 'function' && !window.update._steyrVg) {
      var _up = window.update;
      window.update = function (dt) {
        var res = _up.apply(this, arguments);
        if (shouldSteyrOverride() && isEisenmarkPlayerActive() && typeof P !== 'undefined' && P && P.cur === 'revolver' && !P.mg) {
          var ammoEl = document.getElementById('ammo');
          if (ammoEl) {
            var w = P.weapons && P.weapons.revolver;
            if (w) {
              ammoEl.textContent = P.rel > 0
                ? (STEYR_HUD_NAME + ' · RECARGANDO')
                : (STEYR_HUD_NAME + ' · ' + w.mag + ' / ' + w.reserve);
            }
          }
        }
        return res;
      };
      window.update._steyrVg = true;
    }

    var startNames = ['startLevel11', 'startLevel12', 'startLevel13', 'startLevel14', 'startLevel15', 'startLevel16', 'startLevel10'];
    for (var si = 0; si < startNames.length; si++) {
      (function (fnName) {
        if (typeof window[fnName] === 'function' && !window[fnName]._steyrVg) {
          var orig = window[fnName];
          window[fnName] = function () {
            var r = orig.apply(this, arguments);
            applyEisenmarkSteyrStats();
            ensureSteyrViewmodel();
            return r;
          };
          window[fnName]._steyrVg = true;
        }
      })(startNames[si]);
    }

    try {
      if (typeof VM32 !== 'undefined' && VM32 && VM32.built) {
        ensureSteyrViewmodel();
      }
    } catch (_) {}

    window.addEventListener('vgai:glb-uploaded', function () {
      if (!api.loaded) {
        preloadPromise = null;
        if (typeof VM32 !== 'undefined' && VM32 && VM32.R && VM32.R.STEYR && !VM32.R.STEYR.steyrLoaded) {
          VM32.R.STEYR.steyrAttached = false;
        }
        preloadSteyr().then(function (tpl) {
          if (tpl) ensureSteyrViewmodel();
        }).catch(function () {});
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installHooks);
  } else {
    installHooks();
  }

  api.preload = preloadSteyr;
  api.make3pMesh = make3pSteyrMesh;
  api.skinEntityPistolSteyr = skinEntityPistolSteyr;
  api.ensureViewmodel = ensureSteyrViewmodel;
  api.syncPlayerThirdPerson = syncPlayerSteyrThirdPerson;
  api.applyEisenmarkSteyrStats = applyEisenmarkSteyrStats;

  root.STEYR_VGAI = api;
  root.AETH = root.AETH || {};
  root.AETH.vgai = root.AETH.vgai || {};
  root.AETH.vgai.steyr = api;
})(typeof window !== 'undefined' ? window : globalThis);
