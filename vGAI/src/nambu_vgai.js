/* ============================================================================
   V.GAI.1.0 · PISTOLA TIPO 14 NAMBU (8×22 mm) · NIVEL 17 (BANDO VOLSKAYA)
   - Carga el modelo 3D real assets/models/gai/type_14_nambu_pistol.glb
   - Sustituye la pistola del jugador en el Nivel 17 (1.ª persona VM32.R.N14
     y 3.ª persona pW.rev), conservando manos enguantadas, retroceso, fogonazo,
     humo, expulsión de vainas e inspección.
   - Anima las piezas reales del GLB: cerrojo/perilla trasera (Cube.007),
     gatillo (Cube.014) y cargador desmontable (Cube.006) durante disparo,
     bloqueo por cargador vacío, recarga e inspección.
   ============================================================================ */
(function (root) {
  'use strict';

  var NAMBU_GLB_URL = 'assets/models/gai/type_14_nambu_pistol.glb';
  var NAMBU_NAME_HUD = 'PISTOLA VOLSK P-14 · 8 mm';
  var NAMBU_NAME_TOAST = 'Pistola Volsk P-14 · 8×22 mm';
  var NAMBU_STATS = { mag: 8, max: 8, reserve: 40, cd: 0.24, dmg: 34, reload: 1.85, fov: 4 };

  /* tanda 12: la Nambu es la pistola de Volskaya en la campaña del 17 y en Battlefield cuando el jugador es de Volskaya
     (CQ50.S.pt 0), en cualquier mapa. nagant_glb.js consulta api.activo() para no taparla con el revólver Karsk. */
  function nambuActivo() {
    var C = root.CQ50;
    if (C && C.on && C.S) return C.S.pt !== 1;
    return typeof level !== 'undefined' && level === 17;
  }
  var api = {
    version: 'V.GAI.1.0',
    url: NAMBU_GLB_URL,
    loaded: false,
    loading: false,
    error: null,
    template: null,
    activo: nambuActivo
  };

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    root.NAMBU_VGAI = api;
    return;
  }

  var envCubeTex = null;
  var preloadPromise = null;
  var worldCloneRef = null;

  function makeStudioEnvMap() {
    if (envCubeTex || typeof THREE === 'undefined') return envCubeTex;
    var T = THREE;
    var faces = [
      ['#cfd9e3', '#6b6355'], // +x
      ['#cfd9e3', '#6b6355'], // -x
      ['#f4f7fb', '#b8c4d0'], // +y (top sky)
      ['#4b4438', '#242019'], // -y (ground)
      ['#dde5ee', '#756b5a'], // +z
      ['#bcc7d3', '#5a5346']  // -z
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

  function styleNambuMaterials(obj, isViewmodel) {
    if (!obj || typeof THREE === 'undefined') return;
    var env = makeStudioEnvMap();
    obj.traverse(function (node) {
      if (!node.isMesh) return;
      if (isViewmodel) node.frustumCulled = false;
      var mats = Array.isArray(node.material) ? node.material : [node.material];
      for (var i = 0; i < mats.length; i++) {
        var mat = mats[i];
        if (!mat) continue;
        if (env && 'envMap' in mat) {
          mat.envMap = env;
          mat.envMapIntensity = isViewmodel ? 1.35 : 1.0;
        }
        if (typeof mat.metalness === 'number') {
          mat.metalness = Math.min(0.72, mat.metalness);
        }
        if (typeof mat.roughness === 'number') {
          mat.roughness = Math.max(0.28, mat.roughness);
        }
        mat.needsUpdate = true;
      }
    });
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

  function preloadNambu() {
    if (preloadPromise) return preloadPromise;
    if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader !== 'function') {
      api.error = 'THREE.GLTFLoader no disponible';
      return Promise.resolve(null);
    }
    api.loading = true;
    preloadPromise = resolveUploadUrl(NAMBU_GLB_URL).then(function (resolvedUrl) {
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
            resolve(sceneRoot);
          },
          undefined,
          function (err) {
            api.loading = false;
            api.error = (err && (err.message || err.type)) || 'Error cargando type_14_nambu_pistol.glb';
            preloadPromise = null;
            resolve(null);
          }
        );
      });
    });
    return preloadPromise;
  }

  function findPart(rootObj, prefix) {
    var found = null;
    rootObj.traverse(function (n) {
      if (!found && n.name === prefix) found = n;
    });
    if (!found) {
      rootObj.traverse(function (n) {
        if (!found && n.name && n.name.indexOf(prefix) === 0) found = n;
      });
    }
    return found;
  }

  function wrapNode(rootObj, node, px, py, pz) {
    if (!node || !node.parent || typeof THREE === 'undefined') return null;
    var parent = node.parent;
    var wrap = new THREE.Group();
    wrap.name = (node.name || 'part') + '_wrap';
    wrap.position.set(px || 0, py || 0, pz || 0);
    parent.add(wrap);
    rootObj.updateMatrixWorld(true);
    wrap.attach(node);
    return wrap;
  }

  function hideProceduralPistolParts(R) {
    if (!R || !R.gun) return;
    if (R.slide) R.slide.visible = false;
    if (R.gr) R.gr.visible = false;
    if (R.trig) R.trig.visible = false;
    if (R.mag) R.mag.visible = false;
    if (R.nmagProc) R.nmagProc.visible = false;
    for (var i = 0; i < R.gun.children.length; i++) {
      var ch = R.gun.children[i];
      if (ch.isMesh) ch.visible = false;
    }
  }

  function attachNambuToViewmodel(R) {
    if (!R || !R.gun || R.n14Attached || typeof THREE === 'undefined') return;
    R.n14Attached = true;

    preloadNambu()
      .then(function (tpl) {
        if (!tpl || R.n14Loaded) return;
        var T = THREE;
        var model = tpl.clone(true);
        styleNambuMaterials(model, true);

        // Envolver sub-mallas para animar cerrojo, gatillo y cargador en espacio RootNode (escala 0.01)
        var boltNode = findPart(model, 'Cube.007');
        var trigNode = findPart(model, 'Cube.014');
        var magNode = findPart(model, 'Cube.006');

        var boltWrap = wrapNode(model, boltNode, 0, 0, 0);
        var trigWrap = wrapNode(model, trigNode, 65, -35, 0);
        var magWrap = wrapNode(model, magNode, 0, 0, 0);

        // Escala y orientación: GLB +X adelante -> VM32 -Z adelante (rotación Y = +PI/2)
        // Escala 0.0528 (~25.5 cm largo): gatillo en (0, -0.0128, -0.042), alza/guion en y=+0.051
        var SCALE = 0.0528;
        var holder = new T.Group();
        holder.name = 'nambu_t14_holder';
        holder.scale.setScalar(SCALE);
        holder.rotation.y = Math.PI / 2;
        holder.position.set(0, 0.0205, -0.0078);
        holder.add(model);

        R.gun.add(holder);

        // Clon del cargador (Cube.006) para la mano izquierda durante la recarga
        var nmagHolder = null;
        if (R.lh && magNode) {
          var magClone = magNode.clone(true);
          // Replicar la matriz acumulada de RootNode -> magNode en espacio mundial del GLB
          var rootNode = findPart(model, 'RootNode');
          var rootMat = new T.Matrix4();
          if (rootNode) {
            model.updateMatrixWorld(true);
            rootMat.copy(rootNode.matrixWorld);
          } else {
            rootMat.makeScale(0.01, 0.01, 0.01);
          }
          var magWrapGroup = new T.Group();
          magWrapGroup.name = 'nambu_nmag_clone';
          var rootCarrier = new T.Group();
          rootCarrier.applyMatrix4(rootMat);
          rootCarrier.add(magClone);
          magWrapGroup.scale.setScalar(SCALE);
          magWrapGroup.rotation.y = Math.PI / 2;
          // Posicionar centrado en la palma izquierda durante la recarga
          magWrapGroup.position.set(-0.028, 0.005, -0.025);
          magWrapGroup.add(rootCarrier);
          styleNambuMaterials(magWrapGroup, true);
          magWrapGroup.visible = false;

          if (R.nmag && !R.nmagProc) {
            R.nmagProc = R.nmag;
            R.nmagProc.visible = false;
          }
          R.lh.add(magWrapGroup);
          R.nmag = magWrapGroup;
          if (R.b) R.b.nmag = magWrapGroup.position.clone();
          nmagHolder = magWrapGroup;
        }

        // Ajustar boca de cañón, fogonazo y eyección de vainas a la geometría de la Nambu
        if (R.fx) R.fx.position.set(0, 0.032, -0.175);
        if (R.mz) R.mz.set(0, 0.032, -0.175);
        if (R.ej) R.ej.set(0.014, 0.042, -0.035);

        R.n14Holder = holder;
        R.n14Bolt = boltWrap;
        R.n14Trig = trigWrap;
        R.n14Mag = magWrap;
        R.n14MagClone = nmagHolder;
        R.n14Loaded = true;

        hideProceduralPistolParts(R);
      })
      .catch(function (err) {
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[nambu_vgai]', err && err.message ? err.message : err);
        }
      });
  }

  function attachNambuToThirdPerson() {
    try {
      if (typeof pW === 'undefined' || !pW || !pW.rev || pW.rev._n14Attached || typeof THREE === 'undefined') return;
      pW.rev._n14Attached = true;
      preloadNambu()
        .then(function (tpl) {
          if (!tpl || worldCloneRef) return;
          var T = THREE;
          var clone = tpl.clone(true);
          styleNambuMaterials(clone, false);
          // En mkRev (3.ª persona): cañón apunta hacia -Y y miras hacia +Z
          var wrap = new T.Group();
          wrap.name = 'nambu_3p_wrap';
          wrap.scale.setScalar(0.22);
          wrap.rotation.order = 'YXZ';
          wrap.rotation.set(0, 0, -Math.PI / 2);
          wrap.position.set(0, -0.18, 0.02);
          wrap.add(clone);
          wrap.visible = nambuActivo();
          pW.rev.add(wrap);
          pW.rev._n14Wrap = wrap;
          worldCloneRef = wrap;
          syncThirdPersonVisibility();
        })
        .catch(function () {});
    } catch (_) {}
  }

  function syncThirdPersonVisibility() {
    try {
      if (typeof pW === 'undefined' || !pW || !pW.rev || !pW.rev._n14Wrap) return;
      var in17 = nambuActivo();
      var wrap = pW.rev._n14Wrap;
      for (var i = 0; i < pW.rev.children.length; i++) {
        var ch = pW.rev.children[i];
        if (ch === wrap) ch.visible = in17;
        else ch.visible = !in17;
      }
    } catch (_) {}
  }

  function ensureNambuViewmodel() {
    if (typeof VM32 === 'undefined' || !VM32 || !VM32.R || typeof VM13 === 'undefined' || !VM13.scene) return;
    if (!VM32.R.N14 && typeof pistol32 === 'function') {
      var r = pistol32();
      r.key = 'N14';
      r.root.rotation.order = 'YXZ';
      r.hip = [0.11, -0.102, -0.35];
      r.aim = [0, -0.0495, -0.30];
      r.W = { kz: 0.72, kr: 1.25, sw: 0.7, imp: 2.05 };
      VM13.scene.add(r.root);
      r.b = {};
      var track = ['bolt', 'mag', 'nmag', 'slide', 'clip', 'rnds', 'rhB'];
      for (var i = 0; i < track.length; i++) {
        var k = track[i];
        if (r[k]) r.b[k] = r[k].position.clone();
      }
      VM32.R.N14 = r;
    }
    if (VM32.R.N14 && !VM32.R.N14.n14Attached) {
      attachNambuToViewmodel(VM32.R.N14);
    }
    attachNambuToThirdPerson();
  }

  function applyLevel17NambuConfig(keepCurrentWeapon) {
    try {
      if (typeof WN17 !== 'undefined' && WN17) {
        WN17.revolver = NAMBU_NAME_HUD;
      }
      if (typeof P !== 'undefined' && P && P.weapons && P.weapons.revolver) {
        var rev = P.weapons.revolver;
        Object.assign(rev, {
          mag: Math.min(8, Math.max(0, rev.mag > 0 ? rev.mag : 8)),
          max: NAMBU_STATS.max,
          reserve: Math.max(rev.reserve || 0, NAMBU_STATS.reserve),
          cd: NAMBU_STATS.cd,
          dmg: NAMBU_STATS.dmg,
          reload: NAMBU_STATS.reload,
          fov: NAMBU_STATS.fov
        });
      }
      if (typeof N17 !== 'undefined' && N17 && Array.isArray(N17.arm)) {
        if (N17.arm.indexOf('revolver') < 0) {
          N17.arm.unshift('revolver');
        }
        if (typeof P !== 'undefined' && P) {
          if (P.cur && P.cur !== 'atrifle' && P.cur !== 'mg' && N17.arm.indexOf(P.cur) < 0 && (P.cur === 'rifle' || P.cur === 'smg')) {
            N17.arm.push(P.cur);
          }
          if (!keepCurrentWeapon) {
            P.cur = 'revolver';
          }
        }
      }
      syncThirdPersonVisibility();
    } catch (_) {}
  }

  function installHooks() {
    if (api._hooksInstalled) return;
    api._hooksInstalled = true;

    // Etiqueta de HUD del Nivel 17
    try {
      if (typeof WN17 !== 'undefined' && WN17) {
        WN17.revolver = NAMBU_NAME_HUD;
      }
    } catch (_) {}

    // Precarga temprana del GLB
    preloadNambu().catch(function () {});

    // 1. vmBuild32: construir VM32.R.N14 junto a los modelos VM32
    if (typeof window.vmBuild32 === 'function' && !window.vmBuild32._nambuVg) {
      var _vb = window.vmBuild32;
      window.vmBuild32 = function () {
        var r = _vb.apply(this, arguments);
        ensureNambuViewmodel();
        return r;
      };
      window.vmBuild32._nambuVg = true;
    }

    // 2. vmKey32: usar VM32.R.N14 cuando se empuña la pistola en Nivel 17
    if (typeof window.vmKey32 === 'function' && !window.vmKey32._nambuVg) {
      var _vk = window.vmKey32;
      window.vmKey32 = function () {
        var k = _vk.apply(this, arguments);
        if (nambuActivo() && typeof P !== 'undefined' && P && !P.mg && P.cur === 'revolver' && (k === 'P' || k === 'rv')) {
          ensureNambuViewmodel();
          if (typeof VM32 !== 'undefined' && VM32 && VM32.R && VM32.R.N14) return 'N14';
        }
        return k;
      };
      window.vmKey32._nambuVg = true;
    }

    // 3. pistolMech32: adaptar las animaciones de corredera/cargador/gatillo al GLB Nambu
    if (typeof window.pistolMech32 === 'function' && !window.pistolMech32._nambuVg) {
      var _pm = window.pistolMech32;
      window.pistolMech32 = function (R, rl, w) {
        var res = _pm.apply(this, arguments);
        if (typeof VM32 !== 'undefined' && VM32 && VM32.R && R === VM32.R.N14 && R.n14Loaded) {
          hideProceduralPistolParts(R);

          // Cerrojo trasero + perilla moleteada (Cube.007)
          if (R.n14Bolt) {
            var slideZ = R.slide ? R.slide.position.z : 0;
            // También desplazar el cerrojo durante la inspección
            var ins = (typeof level !== 'undefined' && level >= 13 && typeof VM13 !== 'undefined') ? (VM13.ins || 0) : (VM32.ins || 0);
            if (ins > 0 && rl < 0) {
              var u = 1 - ins / 2.4;
              var win = typeof win32 === 'function' ? win32(u, 0.35, 0.45, 0.6, 0.7) : 0;
              slideZ = Math.max(slideZ, win * 0.015);
            }
            R.n14Bolt.position.x = -55 * (slideZ / 0.03);
          }

          // Gatillo (Cube.014)
          if (R.n14Trig) {
            R.n14Trig.rotation.z = VM32.trT > 0 ? -0.32 : 0;
          }

          // Cargador en empuñadura (Cube.006) durante recarga
          if (R.n14Mag) {
            R.n14Mag.position.set(0, 0, 0);
            R.n14Mag.visible = true;
            if (rl >= 0 && rl > 0.12) {
              var ez = typeof ez32 === 'function' ? ez32 : function (x) { return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); };
              var d = ez((rl - 0.12) / 0.13);
              if (rl < 0.72) {
                R.n14Mag.position.set(-d * 110, -d * 270, 0);
              }
              R.n14Mag.visible = rl < 0.25 || rl > 0.72;
            }
          }
        }
        return res;
      };
      window.pistolMech32._nambuVg = true;
    }

    // 4. shot32: redirigir fogonazo, humo, vainas y retroceso hacia VM32.R.N14
    if (typeof window.shot32 === 'function' && !window.shot32._nambuVg) {
      var _sh = window.shot32;
      window.shot32 = function (c) {
        if (nambuActivo() && c === 'revolver' &&
          typeof VM32 !== 'undefined' && VM32 && VM32.R && VM32.R.N14) {
          var prevP = VM32.R.P;
          VM32.R.P = VM32.R.N14;
          try {
            return _sh.apply(this, arguments);
          } finally {
            VM32.R.P = prevP;
          }
        }
        return _sh.apply(this, arguments);
      };
      window.shot32._nambuVg = true;
    }

    // 5. reload: permitir inspección del modelo 3D si el cargador (8/8) está lleno en Nivel 17
    if (typeof window.reload === 'function' && !window.reload._nambuVg) {
      var _rl = window.reload;
      window.reload = function () {
        var w = (typeof P !== 'undefined' && P && P.weapons) ? P.weapons[P.cur] : null;
        var full = w && w.mag >= w.max;
        var res = _rl.apply(this, arguments);
        if (nambuActivo() && typeof playing !== 'undefined' && playing &&
          typeof fpv !== 'undefined' && fpv && typeof P !== 'undefined' && P && P.cur === 'revolver' &&
          full && !(P.rel > 0) && typeof VM13 !== 'undefined' && VM13) {
          VM13.ins = 2.4;
        }
        return res;
      };
      window.reload._nambuVg = true;
    }

    // 6. swap: mostrar el nombre de la Nambu al cambiar a pistola en Nivel 17
    if (typeof window.swap === 'function' && !window.swap._nambuVg) {
      var _sw = window.swap;
      window.swap = function () {
        var prev = (typeof P !== 'undefined' && P) ? P.cur : null;
        var res = _sw.apply(this, arguments);
        if (nambuActivo() && typeof playing !== 'undefined' && playing &&
          typeof P !== 'undefined' && P && P.cur === 'revolver' && P.cur !== prev && typeof say === 'function') {
          say(NAMBU_NAME_TOAST, 1.2);
        }
        return res;
      };
      window.swap._nambuVg = true;
    }

    // 7. Nivel 17: inicio, puntos de control, barracón y reposición de munición
    if (typeof window.startLevel17 === 'function' && !window.startLevel17._nambuVg) {
      var _s17 = window.startLevel17;
      window.startLevel17 = function () {
        var res = _s17.apply(this, arguments);
        var bf = window.BATTLEFIELD_VGAI;
        var bfActive = !!(bf && bf.inBattlefield);
        var keepWpn = bfActive && typeof P !== 'undefined' && P && P.cur && P.cur !== 'revolver';
        applyLevel17NambuConfig(keepWpn);
        if (typeof P !== 'undefined' && P && P.weapons && P.weapons.revolver) {
          P.weapons.revolver.mag = NAMBU_STATS.max;
          P.weapons.revolver.reserve = NAMBU_STATS.reserve;
        }
        ensureNambuViewmodel();
        return res;
      };
      window.startLevel17._nambuVg = true;
    }

    if (typeof window.go17 === 'function' && !window.go17._nambuVg) {
      var _g17 = window.go17;
      window.go17 = function (ph, jump) {
        var res = _g17.apply(this, arguments);
        if (typeof level !== 'undefined' && level === 17) {
          applyLevel17NambuConfig(ph >= 1 && !jump);
        }
        return res;
      };
      window.go17._nambuVg = true;
    }

    if (typeof window.kitG17 === 'function' && !window.kitG17._nambuVg) {
      var _kg17 = window.kitG17;
      window.kitG17 = function () {
        var res = _kg17.apply(this, arguments);
        applyLevel17NambuConfig(true);
        return res;
      };
      window.kitG17._nambuVg = true;
    }

    if (typeof window.refill17 === 'function' && !window.refill17._nambuVg) {
      var _rf17 = window.refill17;
      window.refill17 = function () {
        var res = _rf17.apply(this, arguments);
        if (typeof P !== 'undefined' && P && P.weapons && P.weapons.revolver) {
          P.weapons.revolver.reserve = Math.max(P.weapons.revolver.reserve, NAMBU_STATS.reserve);
        }
        return res;
      };
      window.refill17._nambuVg = true;
    }

    if (typeof window.leave17 === 'function' && !window.leave17._nambuVg) {
      var _lv17 = window.leave17;
      window.leave17 = function () {
        var res = _lv17.apply(this, arguments);
        syncThirdPersonVisibility();
        return res;
      };
      window.leave17._nambuVg = true;
    }

    // Si VM32 ya estaba construido, montar enseguida
    try {
      if (typeof VM32 !== 'undefined' && VM32 && VM32.built) {
        ensureNambuViewmodel();
      }
    } catch (_) {}

    window.addEventListener('vgai:glb-uploaded', function () {
      if (!api.loaded) {
        preloadPromise = null;
        if (typeof VM32 !== 'undefined' && VM32 && VM32.R && VM32.R.N14 && !VM32.R.N14.n14Loaded) {
          VM32.R.N14.n14Attached = false;
        }
        if (typeof pW !== 'undefined' && pW && pW.rev && !pW.rev._n14Wrap) {
          pW.rev._n14Attached = false;
        }
        preloadNambu().then(function (tpl) {
          if (tpl) ensureNambuViewmodel();
        }).catch(function () {});
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installHooks);
  } else {
    installHooks();
  }

  api.preload = preloadNambu;
  api.ensureViewmodel = ensureNambuViewmodel;

  root.NAMBU_VGAI = api;
  root.AETH = root.AETH || {};
  root.AETH.vgai = root.AETH.vgai || {};
  root.AETH.vgai.nambu = api;
})(typeof window !== 'undefined' ? window : globalThis);
