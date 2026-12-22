/* ============================================================================
   V.GAI.1.0 · VÍA FÉRREA 3D (GLB) PARA NIVELES 17 Y 18 (Y 19–20 VEYRN)
   - Integra assets/models/gai/gleisabschnitt__wwii_railway.glb
   - Reemplaza rail17/railD17 (Golfo de Hierro, X17=160000) y
     rail18/railD18 (Martillo de Nieve, X18=200000) con InstancedMesh
     espacial por tramos, sin z-fighting ni caída de FPS en Android.
   - Mantiene la brecha del foso volado en Nivel 18 (ZD18) y los puentes.
   - Si el GLB aún está descargando al construir el mapa, muestra un respaldo
     temporal fuera de S17/S18 y lo sustituye automáticamente al instante.
   ============================================================================ */
(function (root) {
  'use strict';

  var RAIL_GLB_URL = 'assets/models/gai/gleisabschnitt__wwii_railway.glb';
  var DEFAULT_TILE_LEN = 7.0;
  var RAIL_HALF_GAUGE_TARGET = 0.72;
  var RAIL_HALF_GAUGE_GLB = 0.755;
  var SCALE_X = RAIL_HALF_GAUGE_TARGET / RAIL_HALF_GAUGE_GLB; // ~0.9536
  var SCALE_Y = 1.25;
  var CHUNK_MAX_TILES = 18;

  var api = {
    version: 'V.GAI.1.0',
    url: RAIL_GLB_URL,
    tileLength: DEFAULT_TILE_LEN,
    loaded: false,
    loading: false,
    error: null,
    stats: {
      17: { segments: 0, tiles: 0, chunks: 0, usingGLB: false },
      18: { segments: 0, tiles: 0, chunks: 0, usingGLB: false }
    }
  };

  /**
   * Calcula las losetas de vía (x, z, ry, scaleZ) necesarias para cubrir
   * un segmento recto entre (x0, z0) y (x1, z1) usando módulos de longitud tileLen.
   */
  function computeTrackTiles(x0, z0, x1, z1, tileLen, minTail) {
    var tl = typeof tileLen === 'number' && tileLen > 0.1 ? tileLen : DEFAULT_TILE_LEN;
    var tailMin = typeof minTail === 'number' ? minTail : 0.25;
    var dx = x1 - x0;
    var dz = z1 - z0;
    var len = Math.hypot(dx, dz);
    if (!Number.isFinite(len) || len < 0.05) return [];

    var ux = dx / len;
    var uz = dz / len;
    var ry = Math.atan2(dx, dz);
    var out = [];
    var s = 0;

    while (s + tl <= len + 0.001) {
      var mid = s + tl * 0.5;
      out.push({
        x: x0 + ux * mid,
        z: z0 + uz * mid,
        ry: ry,
        scaleZ: 1
      });
      s += tl;
    }

    var rem = len - s;
    if (rem >= tailMin) {
      var remMid = s + rem * 0.5;
      out.push({
        x: x0 + ux * remMid,
        z: z0 + uz * remMid,
        ry: ry,
        scaleZ: rem / tl
      });
    }
    return out;
  }

  api.computeTrackTiles = computeTrackTiles;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    root.RAILWAY_VGAI = api;
    return;
  }

  var state = {
    envTex: null,
    preloadPromise: null,
    baseGeom: null,
    baseMat: null,
    baseMinY: -0.222,
    baseMaxY: 0.0456,
    tracks: { 17: [], 18: [] },
    groups: { 17: null, 18: null },
    fallbackGroups: { 17: null, 18: null },
    flushScheduled: { 17: false, 18: false },
    hooksInstalled: false
  };

  function getT() {
    return typeof T !== 'undefined' ? T : root.THREE;
  }

  function getScene() {
    if (typeof scene !== 'undefined' && scene) return scene;
    return root.scene || null;
  }

  function getLevelWorld(lv) {
    if (lv === 17) return typeof W17 !== 'undefined' ? W17 : root.W17 || null;
    if (lv === 18) return typeof W18 !== 'undefined' ? W18 : root.W18 || null;
    return null;
  }

  function getLevelX(lv) {
    if (lv === 17) return typeof X17 !== 'undefined' ? X17 : (typeof root.X17 === 'number' ? root.X17 : 160000);
    if (lv === 18) return typeof X18 !== 'undefined' ? X18 : (typeof root.X18 === 'number' ? root.X18 : 200000);
    return 0;
  }

  function makeStudioEnvMap() {
    var TH = getT();
    if (state.envTex || !TH) return state.envTex;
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
    state.envTex = new TH.CubeTexture(imgs);
    state.envTex.needsUpdate = true;
    return state.envTex;
  }

  function prepareRailwayTemplate(gltf) {
    var TH = getT();
    if (!TH || !gltf || !gltf.scene) return null;

    gltf.scene.updateMatrixWorld(true);
    var foundMesh = null;
    gltf.scene.traverse(function (node) {
      if (!foundMesh && node.isMesh && node.geometry) {
        foundMesh = node;
      }
    });
    if (!foundMesh) return null;

    var geom = foundMesh.geometry.clone();
    geom.applyMatrix4(foundMesh.matrixWorld);
    geom.computeBoundingBox();
    geom.computeBoundingSphere();

    var bb = geom.boundingBox;
    var minY = bb ? bb.min.y : -0.222;
    var maxY = bb ? bb.max.y : 0.0456;

    // Asegurar normal/uv listos
    if (!geom.attributes.normal) geom.computeVertexNormals();

    var srcMat = Array.isArray(foundMesh.material) ? foundMesh.material[0] : foundMesh.material;
    var mat = srcMat && typeof srcMat.clone === 'function'
      ? srcMat.clone()
      : new TH.MeshStandardMaterial({ color: 0x7c7468 });

    var env = makeStudioEnvMap();
    if (env && 'envMap' in mat) {
      mat.envMap = env;
      mat.envMapIntensity = 0.85;
    }
    if (typeof mat.metalness === 'number') {
      mat.metalness = Math.min(0.68, mat.metalness);
    }
    if (typeof mat.roughness === 'number') {
      mat.roughness = Math.max(0.32, mat.roughness);
    }
    if (mat.map && 'encoding' in mat.map && TH.sRGBEncoding) {
      mat.map.encoding = TH.sRGBEncoding;
      mat.map.needsUpdate = true;
    }
    mat.vertexColors = false;
    mat.needsUpdate = true;

    state.baseGeom = geom;
    state.baseMat = mat;
    state.baseMinY = minY;
    state.baseMaxY = maxY;
    api.loaded = true;
    api.loading = false;
    api.error = null;
    return geom;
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

  function preloadRailway() {
    if (api.loaded && state.baseGeom) return Promise.resolve(state.baseGeom);
    if (state.preloadPromise) return state.preloadPromise;

    var TH = getT();
    if (!TH || !TH.GLTFLoader) {
      return Promise.resolve(null);
    }

    api.loading = true;
    state.preloadPromise = resolveUploadUrl(RAIL_GLB_URL).then(function (resolvedUrl) {
      if (!resolvedUrl) {
        api.loading = false;
        api.error = null;
        state.preloadPromise = null;
        return null;
      }
      return new Promise(function (resolve) {
        try {
          var loader = new TH.GLTFLoader();
          loader.load(
            resolvedUrl,
            function (gltf) {
              var geom = prepareRailwayTemplate(gltf);
              if (!geom) {
                api.loading = false;
                api.error = 'El GLB de vía férrea no contiene malla válida';
                resolve(null);
                return;
              }
              // Si algún mapa 17/18 ya se construyó con respaldo, sustituir por GLB al instante
              [17, 18].forEach(function (lv) {
                if (state.tracks[lv].length > 0) {
                  renderLevelRailwayGLB(lv);
                }
              });
              resolve(geom);
            },
            undefined,
            function (err) {
              api.loading = false;
              api.error = (err && (err.message || err.type)) || 'Error al cargar GLB ferroviario';
              state.preloadPromise = null;
              resolve(null);
            }
          );
        } catch (e) {
          api.loading = false;
          api.error = e && e.message;
          state.preloadPromise = null;
          resolve(null);
        }
      });
    });

    return state.preloadPromise;
  }

  function removeFallbackGroup(lv) {
    var fb = state.fallbackGroups[lv];
    if (!fb) return;
    if (fb.parent) fb.parent.remove(fb);
    fb.traverse(function (node) {
      if (node.isMesh) {
        if (node.geometry && typeof node.geometry.dispose === 'function') node.geometry.dispose();
        if (node.material && typeof node.material.dispose === 'function') node.material.dispose();
      }
    });
    state.fallbackGroups[lv] = null;
  }

  function removeGLBGroup(lv) {
    var grp = state.groups[lv];
    if (!grp) return;
    if (grp.parent) grp.parent.remove(grp);
    var W = getLevelWorld(lv);
    if (W && Array.isArray(W.ms)) {
      var idx = W.ms.indexOf(grp);
      if (idx >= 0) W.ms.splice(idx, 1);
    }
    grp.traverse(function (node) {
      if (node.isMesh && node.geometry && typeof node.geometry.dispose === 'function') {
        node.geometry.dispose();
      }
    });
    state.groups[lv] = null;
  }

  function buildProceduralFallback(lv) {
    var TH = getT();
    var sc = getScene();
    if (!TH || !sc || state.tracks[lv].length === 0) return;

    removeFallbackGroup(lv);
    var grp = new TH.Group();
    grp.name = 'vgai_rail_fallback_' + lv;
    var X = getLevelX(lv);

    var matBal = new TH.MeshLambertMaterial({ color: 0x6a6660 });
    var matRail = new TH.MeshLambertMaterial({ color: 0x8a8680 });
    var matTie = new TH.MeshLambertMaterial({ color: 0x3a2a1c });
    var boxUnit = new TH.BoxGeometry(1, 1, 1);

    var segs = state.tracks[lv];
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      var dx = s.x1 - s.x0;
      var dz = s.z1 - s.z0;
      var L = Math.hypot(dx, dz);
      if (L < 0.1) continue;
      var ry = Math.atan2(dx, dz);
      var cx = X + (s.x0 + s.x1) * 0.5;
      var cz = (s.z0 + s.z1) * 0.5;

      if (s.bal !== false) {
        var b = new TH.Mesh(boxUnit, matBal);
        b.position.set(cx, 0.02, cz);
        b.rotation.y = ry;
        b.scale.set(3.4, 0.22, L);
        grp.add(b);
      }

      var cosR = Math.cos(ry), sinR = Math.sin(ry);
      for (var side = -1; side <= 1; side += 2) {
        var off = side * 0.72;
        var rm = new TH.Mesh(boxUnit, matRail);
        rm.position.set(cx + off * cosR, 0.26, cz - off * sinR);
        rm.rotation.y = ry;
        rm.scale.set(0.09, 0.16, L);
        grp.add(rm);
      }

      for (var k = 0.6; k < L; k += 1.4) {
        var t = k / L;
        var tm = new TH.Mesh(boxUnit, matTie);
        tm.position.set(X + s.x0 + dx * t, 0.16, s.z0 + dz * t);
        tm.rotation.y = ry;
        tm.scale.set(2.5, 0.1, 0.24);
        grp.add(tm);
      }
    }

    sc.add(grp);
    state.fallbackGroups[lv] = grp;
  }

  function renderLevelRailwayGLB(lv) {
    var TH = getT();
    var sc = getScene();
    if (!TH || !sc || !state.baseGeom || !state.baseMat) return false;

    var segs = state.tracks[lv];
    if (!segs || segs.length === 0) return false;

    removeFallbackGroup(lv);
    removeGLBGroup(lv);

    var X = getLevelX(lv);
    var W = getLevelWorld(lv);
    var allTiles = [];

    // Altura de la vía: base del balasto justo por encima del plano y=0 (sin z-fighting)
    // En puentes (bal === false) se eleva ligeramente sobre el tablero.
    var groundPosY = 0.012 - state.baseMinY * SCALE_Y;
    var bridgePosY = (lv === 17 ? 0.055 : 0.005) - state.baseMinY * SCALE_Y;

    for (var i = 0; i < segs.length; i++) {
      var seg = segs[i];
      var tiles = computeTrackTiles(seg.x0, seg.z0, seg.x1, seg.z1, DEFAULT_TILE_LEN, 0.25);
      var yPos = seg.bal === false ? bridgePosY : groundPosY;
      for (var j = 0; j < tiles.length; j++) {
        var tile = tiles[j];
        tile.worldX = X + tile.x;
        tile.worldY = yPos;
        tile.worldZ = tile.z;
        allTiles.push(tile);
      }
    }

    if (allTiles.length === 0) return false;

    // Ajustar altura de rodadura de trenes (VEH32.railY) para apoyar las ruedas sobre la cabeza del riel GLB
    try {
      var railTopY = groundPosY + state.baseMaxY * SCALE_Y;
      if (typeof VEH32 !== 'undefined' && VEH32) {
        VEH32.railY = Math.max(0.28, railTopY - 0.02);
        if (Array.isArray(VEH32.trains)) {
          for (var t = 0; t < VEH32.trains.length; t++) {
            if (typeof vhTrainPlace32 === 'function') vhTrainPlace32(VEH32.trains[t]);
          }
        }
      }
    } catch (_) {}

    var container = new TH.Group();
    container.name = 'vgai_railway_glb_' + lv;

    // Agrupar espacialmente en chunks para frustum culling óptimo en Android
    var m4 = new TH.Matrix4();
    var q4 = new TH.Quaternion();
    var euler = new TH.Euler();
    var pos = new TH.Vector3();
    var scl = new TH.Vector3();
    var chunkCount = 0;

    for (var start = 0; start < allTiles.length; start += CHUNK_MAX_TILES) {
      var end = Math.min(allTiles.length, start + CHUNK_MAX_TILES);
      var count = end - start;
      var chunkGeom = state.baseGeom.clone();

      var minX = Infinity, maxX = -Infinity;
      var minZ = Infinity, maxZ = -Infinity;
      for (var k = start; k < end; k++) {
        var tk = allTiles[k];
        if (tk.worldX < minX) minX = tk.worldX;
        if (tk.worldX > maxX) maxX = tk.worldX;
        if (tk.worldZ < minZ) minZ = tk.worldZ;
        if (tk.worldZ > maxZ) maxZ = tk.worldZ;
      }

      var cx = (minX + maxX) * 0.5;
      var cz = (minZ + maxZ) * 0.5;
      var radius = Math.hypot((maxX - minX) * 0.5, (maxZ - minZ) * 0.5) + 8.0;
      chunkGeom.boundingSphere = new TH.Sphere(new TH.Vector3(cx, 0.25, cz), radius);

      var im = new TH.InstancedMesh(chunkGeom, state.baseMat, count);
      im.matrixAutoUpdate = false;
      im.updateMatrix();

      for (var idx = 0; idx < count; idx++) {
        var tItem = allTiles[start + idx];
        pos.set(tItem.worldX, tItem.worldY, tItem.worldZ);
        euler.set(0, tItem.ry, 0);
        q4.setFromEuler(euler);
        scl.set(SCALE_X, SCALE_Y, tItem.scaleZ);
        m4.compose(pos, q4, scl);
        im.setMatrixAt(idx, m4);
      }
      im.instanceMatrix.needsUpdate = true;
      container.add(im);

      if (W && Array.isArray(W.cull)) {
        W.cull.push({ m: im, c: chunkGeom.boundingSphere.center, r: chunkGeom.boundingSphere.radius });
      }
      chunkCount++;
    }

    sc.add(container);
    state.groups[lv] = container;
    if (W && Array.isArray(W.ms)) {
      W.ms.push(container);
    }

    api.stats[lv] = {
      segments: segs.length,
      tiles: allTiles.length,
      chunks: chunkCount,
      usingGLB: true
    };
    return true;
  }

  function scheduleFlush(lv) {
    if (state.flushScheduled[lv]) return;
    state.flushScheduled[lv] = true;
    var flush = function () {
      state.flushScheduled[lv] = false;
      if (state.tracks[lv].length === 0) return;
      if (api.loaded && state.baseGeom) {
        renderLevelRailwayGLB(lv);
      } else {
        buildProceduralFallback(lv);
        preloadRailway().catch(function () {});
      }
    };
    if (typeof queueMicrotask === 'function') {
      queueMicrotask(flush);
    } else {
      setTimeout(flush, 0);
    }
  }

  function recordSegment(lv, x0, z0, x1, z1, bal) {
    var list = state.tracks[lv];
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (e.x0 === x0 && e.z0 === z0 && e.x1 === x1 && e.z1 === z1 && e.bal === bal) {
        return;
      }
    }
    list.push({ x0: x0, z0: z0, x1: x1, z1: z1, bal: bal !== false });
    api.stats[lv].segments = list.length;
    scheduleFlush(lv);
  }

  function installHooks() {
    if (state.hooksInstalled) return;
    state.hooksInstalled = true;

    if (typeof root.rail17 === 'function' && !root.rail17._vgaiRail) {
      var _r17 = root.rail17;
      root.rail17 = function (x, z0, z1, bal) {
        recordSegment(17, x, z0, x, z1, bal);
      };
      root.rail17._vgaiRail = true;
      root.rail17._orig = _r17;
    }

    if (typeof root.railD17 === 'function' && !root.railD17._vgaiRail) {
      var _rd17 = root.railD17;
      root.railD17 = function (x0, z0, x1, z1) {
        recordSegment(17, x0, z0, x1, z1, true);
      };
      root.railD17._vgaiRail = true;
      root.railD17._orig = _rd17;
    }

    if (typeof root.rail18 === 'function' && !root.rail18._vgaiRail) {
      var _r18 = root.rail18;
      root.rail18 = function (x, z0, z1, bal) {
        recordSegment(18, x, z0, x, z1, bal);
      };
      root.rail18._vgaiRail = true;
      root.rail18._orig = _r18;
    }

    if (typeof root.railD18 === 'function' && !root.railD18._vgaiRail) {
      var _rd18 = root.railD18;
      root.railD18 = function (x0, z0, x1, z1) {
        recordSegment(18, x0, z0, x1, z1, true);
      };
      root.railD18._vgaiRail = true;
      root.railD18._orig = _rd18;
    }

    preloadRailway().catch(function () {});

    window.addEventListener('vgai:glb-uploaded', function () {
      if (!api.loaded) {
        state.preloadPromise = null;
        preloadRailway().catch(function () {});
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', installHooks);
  } else {
    installHooks();
  }

  api.preload = preloadRailway;
  api.renderLevel = renderLevelRailwayGLB;
  api.getStats = function () { return JSON.parse(JSON.stringify(api.stats)); };

  root.RAILWAY_VGAI = api;
  root.AETH = root.AETH || {};
  root.AETH.vgai = root.AETH.vgai || {};
  root.AETH.vgai.railway = api;
})(typeof window !== 'undefined' ? window : globalThis);
