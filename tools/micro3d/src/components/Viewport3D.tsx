import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {TransformControls} from 'three/examples/jsm/controls/TransformControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {Bone, Pause, Play, Repeat} from 'lucide-react';
import type {
  CameraPreset,
  EditableMesh,
  HardwareProfile,
  LodDisplayMode,
  LodLevelKey,
  PointCloudData,
  ReferenceImage,
  TransformTool,
  Vec3,
  ViewportShading,
  XAnimClip,
} from '../types/studio';
import {evaluateSkinnedMeshAtFrame, evaluateXAnimSkeletonOnly} from '../engine/codFormats';
import {pickAutoLodForOpenGL11, resolveMeshForLod} from '../engine/lodEngine';
import {expandMeshWithCreaseNormals} from '../engine/meshEngine';

interface Viewport3DProps {
  meshes: EditableMesh[];
  profile: HardwareProfile;
  lodDisplayMode: LodDisplayMode;
  onChangeLodDisplayMode: (mode: LodDisplayMode) => void;
  selectedMeshId: string | null;
  selectedVertexIndex: number | null;
  references: ReferenceImage[];
  pointCloud?: PointCloudData;
  showReferencePlanes: boolean;
  showPointCloud: boolean;
  referenceOpacity: number;
  shading: ViewportShading;
  tool: TransformTool;
  cameraPreset: CameraPreset;
  cameraRequestNonce: number;
  turntable: boolean;
  onToggleTurntable: () => void;
  onSelectMesh: (id: string | null) => void;
  onSelectVertex: (vertexIndex: number | null) => void;
  onMeshTransformChange: (
    meshId: string,
    position: Vec3,
    rotation: Vec3,
    scale: Vec3,
  ) => void;
  onVertexMove: (meshId: string, vertexIndex: number, nextPos: Vec3) => void;
  onChangePreset: (preset: CameraPreset) => void;
  onChangeShading: (shading: ViewportShading) => void;
  // Reproductor CoD1 XAnim v3 + Esqueleto XModel v5
  activeAnim: XAnimClip | null;
  animPlaying: boolean;
  animFrame: number;
  animLoop: boolean;
  showSkeleton: boolean;
  onToggleAnimPlay: () => void;
  onChangeAnimFrame: (frame: number) => void;
  onToggleAnimLoop: () => void;
  onToggleSkeleton: () => void;
  onDropModelOrAnimFiles?: (files: FileList) => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();

function getPresetPose(preset: CameraPreset): {pos: [number, number, number]; target: [number, number, number]} {
  switch (preset) {
    case 'front':
      return {pos: [0, 0.8, 3.6], target: [0, 0.7, 0]};
    case 'back':
      return {pos: [0, 0.8, -3.6], target: [0, 0.7, 0]};
    case 'side':
      return {pos: [3.6, 0.8, 0], target: [0, 0.7, 0]};
    case 'top':
      return {pos: [0, 4.0, 0.01], target: [0, 0.4, 0]};
    case 'perspective':
    default:
      return {pos: [2.4, 1.85, 2.7], target: [0, 0.65, 0]};
  }
}

export function Viewport3D({
  meshes,
  profile,
  lodDisplayMode,
  onChangeLodDisplayMode,
  selectedMeshId,
  selectedVertexIndex,
  references,
  pointCloud,
  showReferencePlanes,
  showPointCloud,
  referenceOpacity,
  shading,
  tool,
  cameraPreset,
  cameraRequestNonce,
  turntable,
  onToggleTurntable,
  onSelectMesh,
  onSelectVertex,
  onMeshTransformChange,
  onVertexMove,
  onChangePreset,
  onChangeShading,
  activeAnim,
  animPlaying,
  animFrame,
  animLoop,
  showSkeleton,
  onToggleAnimPlay,
  onChangeAnimFrame,
  onToggleAnimLoop,
  onToggleSkeleton,
  onDropModelOrAnimFiles,
}: Viewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [activeNotetracks, setActiveNotetracks] = useState<string[]>([]);
  const [cameraDistance, setCameraDistance] = useState(3.1);

  const callbacksRef = useRef({
    onSelectMesh,
    onSelectVertex,
    onMeshTransformChange,
    onVertexMove,
    onChangeAnimFrame,
    onToggleAnimPlay,
  });
  callbacksRef.current = {
    onSelectMesh,
    onSelectVertex,
    onMeshTransformChange,
    onVertexMove,
    onChangeAnimFrame,
    onToggleAnimPlay,
  };

  const resolvedMeshes = meshes.map((m) => {
    const pickedLevel = pickAutoLodForOpenGL11(m, cameraDistance, profile, lodDisplayMode);
    return {
      level: pickedLevel,
      mesh: resolveMeshForLod(m, pickedLevel),
    };
  });
  const displayMeshes = resolvedMeshes.map((r) => r.mesh);
  const primaryLodLevel: LodLevelKey =
    (selectedMeshId
      ? resolvedMeshes.find((r) => r.mesh.id === selectedMeshId)?.level
      : resolvedMeshes[0]?.level) ?? 'LOD0';
  const displayedTriangles = displayMeshes.reduce(
    (acc, m) => acc + (m.visible ? m.faces.length : 0),
    0,
  );

  const stateRef = useRef({
    meshes: displayMeshes,
    selectedMeshId,
    selectedVertexIndex,
    tool,
    shading,
    activeAnim,
    animPlaying,
    animFrame,
    animLoop,
    showSkeleton,
  });
  stateRef.current = {
    meshes: displayMeshes,
    selectedMeshId,
    selectedVertexIndex,
    tool,
    shading,
    activeAnim,
    animPlaying,
    animFrame,
    animLoop,
    showSkeleton,
  };

  const animRuntimeRef = useRef({
    frameFloat: animFrame,
    lastUiSync: 0,
    lastNotetrackKey: '',
    lastDistSync: 0,
    lastCamDist: 3.1,
  });

  const sceneRefs = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    orbit: OrbitControls;
    transform: TransformControls;
    meshGroup: THREE.Group;
    refGroup: THREE.Group;
    pointCloudGroup: THREE.Group;
    vertexGroup: THREE.Group;
    vertexProxy: THREE.Object3D;
    wireOverlayGroup: THREE.Group;
    skeletonGroup: THREE.Group;
    textureCache: Map<string, THREE.Texture>;
    meshMap: Map<string, THREE.Mesh>;
    isSoftwareGl: boolean;
    requestRender: () => void;
    transitionTarget: {pos: THREE.Vector3; target: THREE.Vector3} | null;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 600);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x121417);
    scene.fog = new THREE.FogExp2(0x121417, 0.042);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      45,
      (container.clientWidth || 800) / Math.max(container.clientHeight || 600, 1),
      0.05,
      100,
    );
    const initialPose = getPresetPose('perspective');
    camera.position.set(...initialPose.pos);

    // Iluminación de estudio cálida/fría balanceada
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1e0, 2.2);
    keyLight.position.set(3.5, 5.5, 4.0);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -3;
      keyLight.shadow.camera.right = 3;
      keyLight.shadow.camera.top = 3;
      keyLight.shadow.camera.bottom = -3;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 1.0);
    rimLight.position.set(-4.0, 2.5, -3.5);
    scene.add(rimLight);

    // Grilla CAD base y plano de sombra de contacto
    const grid = new THREE.GridHelper(8, 24, 0x3b82f6, 0x242933);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.45;
    scene.add(grid);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.ShadowMaterial({opacity: 0.28}),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.002;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    const axes = new THREE.AxesHelper(0.65);
    axes.position.set(0, 0.004, 0);
    scene.add(axes);

    const meshGroup = new THREE.Group();
    const wireOverlayGroup = new THREE.Group();
    const refGroup = new THREE.Group();
    const pointCloudGroup = new THREE.Group();
    const vertexGroup = new THREE.Group();
    const skeletonGroup = new THREE.Group();
    const vertexProxy = new THREE.Object3D();
    scene.add(
      meshGroup,
      wireOverlayGroup,
      refGroup,
      pointCloudGroup,
      vertexGroup,
      skeletonGroup,
      vertexProxy,
    );

    const orbit = new OrbitControls(camera, canvas);
    orbit.target.set(...initialPose.target);
    orbit.enableDamping = !isSoftwareGl;
    orbit.dampingFactor = 0.08;
    orbit.autoRotate = false;
    orbit.autoRotateSpeed = 1.8;
    orbit.minDistance = 0.5;
    orbit.maxDistance = 18;
    orbit.update();

    const transform = new TransformControls(camera, canvas);
    transform.setSize(0.75);
    const transformHelper = transform.getHelper();
    scene.add(transformHelper);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        const ref = sceneRefs.current;
        let needsAnother = false;

        if (ref && ref.transitionTarget) {
          const lambda = 10;
          if (ref.isSoftwareGl) {
            camera.position.copy(ref.transitionTarget.pos);
            orbit.target.copy(ref.transitionTarget.target);
            ref.transitionTarget = null;
          } else {
            camera.position.x = THREE.MathUtils.damp(camera.position.x, ref.transitionTarget.pos.x, lambda, dt);
            camera.position.y = THREE.MathUtils.damp(camera.position.y, ref.transitionTarget.pos.y, lambda, dt);
            camera.position.z = THREE.MathUtils.damp(camera.position.z, ref.transitionTarget.pos.z, lambda, dt);
            orbit.target.x = THREE.MathUtils.damp(orbit.target.x, ref.transitionTarget.target.x, lambda, dt);
            orbit.target.y = THREE.MathUtils.damp(orbit.target.y, ref.transitionTarget.target.y, lambda, dt);
            orbit.target.z = THREE.MathUtils.damp(orbit.target.z, ref.transitionTarget.target.z, lambda, dt);

            const dist =
              camera.position.distanceTo(ref.transitionTarget.pos) +
              orbit.target.distanceTo(ref.transitionTarget.target);
            if (dist < 0.01) {
              camera.position.copy(ref.transitionTarget.pos);
              orbit.target.copy(ref.transitionTarget.target);
              ref.transitionTarget = null;
            } else {
              needsAnother = true;
            }
          }
        }

        const orbitChanged = orbit.update();
        if (orbitChanged && !isSoftwareGl) {
          needsAnother = true;
        }

        if (now - animRuntimeRef.current.lastDistSync > 140) {
          animRuntimeRef.current.lastDistSync = now;
          const d = Number(camera.position.distanceTo(orbit.target).toFixed(2));
          if (Math.abs(d - animRuntimeRef.current.lastCamDist) >= 0.18) {
            animRuntimeRef.current.lastCamDist = d;
            setCameraDistance(d);
          }
        }

        // Evaluación esquelética XModel v5 + XAnim v3 por frame sin recrear BufferGeometry
        const st = stateRef.current;
        const clip = st.activeAnim;
        if (ref) {
          if (clip && clip.frames.length > 0 && st.animPlaying) {
            let nextF = animRuntimeRef.current.frameFloat + dt * clip.frameRate;
            if (nextF >= clip.frames.length) {
              if (st.animLoop) {
                nextF = nextF % clip.frames.length;
              } else {
                nextF = clip.frames.length - 1;
                callbacksRef.current.onToggleAnimPlay();
              }
            }
            animRuntimeRef.current.frameFloat = nextF;
            needsAnother = true;

            if (now - animRuntimeRef.current.lastUiSync > 75) {
              animRuntimeRef.current.lastUiSync = now;
              callbacksRef.current.onChangeAnimFrame(Math.floor(nextF));
            }
          }

          // Aplicar pose esquelética a mallas con huesos y dibujar esqueleto
          while (ref.skeletonGroup.children.length > 0) {
            const child = ref.skeletonGroup.children[0] as THREE.LineSegments;
            ref.skeletonGroup.remove(child);
            child.geometry.dispose();
            (child.material as THREE.Material).dispose();
          }

          let anyRiggedMesh = false;
          const allNotes = new Set<string>();
          const evalFrame = st.animPlaying ? animRuntimeRef.current.frameFloat : st.animFrame;

          for (const m of st.meshes) {
            if (!m.visible || !m.bones || m.bones.length === 0 || m.vertices.length === 0 || m.faces.length === 0) continue;
            const threeMesh = ref.meshMap.get(m.id);
            if (!threeMesh) continue;
            const animMesh = (threeMesh.userData.renderMesh as EditableMesh | undefined) ?? m;
            const posAttr = threeMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
            if (!posAttr || posAttr.count !== animMesh.vertices.length) continue;
            anyRiggedMesh = true;
            const posArr = posAttr.array as Float32Array;
            const {boneSegments, activeNotetracks: notes} = evaluateSkinnedMeshAtFrame(
              animMesh,
              clip,
              evalFrame,
              posArr,
            );
            posAttr.needsUpdate = true;
            if (!isSoftwareGl) {
              threeMesh.geometry.computeVertexNormals();
            }
            notes.forEach((n) => allNotes.add(n));

            if (st.showSkeleton && boneSegments.length > 0) {
              const skelGeo = new THREE.BufferGeometry();
              skelGeo.setAttribute('position', new THREE.BufferAttribute(boneSegments, 3));
              const skelMat = new THREE.LineBasicMaterial({
                color: 0xf59e0b,
                depthTest: false,
                transparent: true,
                opacity: 0.9,
              });
              const segs = new THREE.LineSegments(skelGeo, skelMat);
              segs.position.copy(threeMesh.position);
              segs.rotation.copy(threeMesh.rotation);
              segs.scale.copy(threeMesh.scale);
              segs.renderOrder = 999;
              ref.skeletonGroup.add(segs);
            }
          }

          // Si hay clip XAnim v3 sin malla XModel cargada, mostrar esqueleto puro animado
          if (!anyRiggedMesh && clip && clip.frames.length > 0 && st.showSkeleton) {
            const {boneSegments, activeNotetracks: notes} = evaluateXAnimSkeletonOnly(
              clip,
              evalFrame,
            );
            notes.forEach((n) => allNotes.add(n));
            if (boneSegments.length > 0) {
              const skelGeo = new THREE.BufferGeometry();
              skelGeo.setAttribute('position', new THREE.BufferAttribute(boneSegments, 3));
              const skelMat = new THREE.LineBasicMaterial({
                color: 0x3b82f6,
                depthTest: false,
              });
              const segs = new THREE.LineSegments(skelGeo, skelMat);
              segs.renderOrder = 999;
              ref.skeletonGroup.add(segs);
            }
          }

          ref.wireOverlayGroup.visible = !(clip && anyRiggedMesh);

          const noteKey = Array.from(allNotes).join('|');
          if (noteKey !== animRuntimeRef.current.lastNotetrackKey) {
            animRuntimeRef.current.lastNotetrackKey = noteKey;
            setActiveNotetracks(Array.from(allNotes));
          }
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsAnother) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    orbit.addEventListener('change', () => requestRender());
    orbit.addEventListener('start', () => {
      if (sceneRefs.current) {
        sceneRefs.current.transitionTarget = null;
      }
    });

    transform.addEventListener('dragging-changed', (ev) => {
      orbit.enabled = !ev.value;
      requestRender();
    });

    transform.addEventListener('objectChange', () => {
      const obj = transform.object;
      const current = stateRef.current;
      if (!obj) return;

      if (current.tool === 'vertex' && current.selectedMeshId && current.selectedVertexIndex !== null) {
        const meshObj = sceneRefs.current?.meshMap.get(current.selectedMeshId);
        if (meshObj) {
          _vec3A.copy(obj.position);
          meshObj.worldToLocal(_vec3A);
          callbacksRef.current.onVertexMove(current.selectedMeshId, current.selectedVertexIndex, [
            Number(_vec3A.x.toFixed(4)),
            Number(_vec3A.y.toFixed(4)),
            Number(_vec3A.z.toFixed(4)),
          ]);
        }
      } else if (current.selectedMeshId && obj.userData.meshId === current.selectedMeshId) {
        callbacksRef.current.onMeshTransformChange(
          current.selectedMeshId,
          [Number(obj.position.x.toFixed(3)), Number(obj.position.y.toFixed(3)), Number(obj.position.z.toFixed(3))],
          [Number(obj.rotation.x.toFixed(3)), Number(obj.rotation.y.toFixed(3)), Number(obj.rotation.z.toFixed(3))],
          [Number(obj.scale.x.toFixed(3)), Number(obj.scale.y.toFixed(3)), Number(obj.scale.z.toFixed(3))],
        );
      }
      requestRender();
    });

    // Raycasting para seleccionar malla o vértice
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = {x: 0, y: 0};

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = {x: e.clientX, y: e.clientY};
    };

    const onPointerUp = (e: PointerEvent) => {
      if (transform.dragging) return;
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist > 5) return;

      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const current = stateRef.current;
      if (current.tool === 'vertex' || current.shading === 'vertices') {
        const vHits = raycaster.intersectObjects(vertexGroup.children, false);
        if (vHits.length > 0) {
          const vIdx = vHits[0].object.userData.vertexIndex as number | undefined;
          if (typeof vIdx === 'number') {
            callbacksRef.current.onSelectVertex(vIdx);
            return;
          }
        }
      }

      const hits = raycaster.intersectObjects(meshGroup.children, false);
      if (hits.length > 0) {
        const hitMeshId = hits[0].object.userData.meshId as string | undefined;
        if (hitMeshId) {
          callbacksRef.current.onSelectMesh(hitMeshId);
        }
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 800;
      const h = Math.max(container.clientHeight || 600, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const textureCache = new Map<string, THREE.Texture>();
    const meshMap = new Map<string, THREE.Mesh>();

    sceneRefs.current = {
      renderer,
      scene,
      camera,
      orbit,
      transform,
      meshGroup,
      refGroup,
      pointCloudGroup,
      vertexGroup,
      vertexProxy,
      wireOverlayGroup,
      skeletonGroup,
      textureCache,
      meshMap,
      isSoftwareGl,
      requestRender,
      transitionTarget: null,
    };

    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      orbit.dispose();
      transform.dispose();
      transformHelper.dispose();
      textureCache.forEach((tex) => tex.dispose());
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      sceneRefs.current = null;
    };
  }, []);

  // Sincronizar mallas editables, sombreado, vértices y TransformControls
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;

    ctx.transform.detach();

    // Limpiar grupo anterior
    while (ctx.meshGroup.children.length > 0) {
      const child = ctx.meshGroup.children[0] as THREE.Mesh;
      ctx.meshGroup.remove(child);
      child.geometry.dispose();
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material.dispose();
    }
    while (ctx.wireOverlayGroup.children.length > 0) {
      const child = ctx.wireOverlayGroup.children[0] as THREE.LineSegments;
      ctx.wireOverlayGroup.remove(child);
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
    }
    while (ctx.vertexGroup.children.length > 0) {
      const child = ctx.vertexGroup.children[0] as THREE.Mesh;
      ctx.vertexGroup.remove(child);
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
    }

    ctx.meshMap.clear();
    const maxAniso = ctx.renderer.capabilities.getMaxAnisotropy();

    for (const m of displayMeshes) {
      if (!m.visible || m.vertices.length === 0 || m.faces.length === 0) continue;

      const creaseDeg = m.creaseAngleDeg ?? 180;
      const {mesh: renderMesh, normals} = expandMeshWithCreaseNormals(m, creaseDeg);

      const geo = new THREE.BufferGeometry();
      const posArr = new Float32Array(renderMesh.vertices.length * 3);
      for (let i = 0; i < renderMesh.vertices.length; i++) {
        posArr[i * 3] = renderMesh.vertices[i][0];
        posArr[i * 3 + 1] = renderMesh.vertices[i][1];
        posArr[i * 3 + 2] = renderMesh.vertices[i][2];
      }

      const normArr = new Float32Array(normals.length * 3);
      for (let i = 0; i < normals.length; i++) {
        normArr[i * 3] = normals[i][0];
        normArr[i * 3 + 1] = normals[i][1];
        normArr[i * 3 + 2] = normals[i][2];
      }

      const uvArr = new Float32Array(renderMesh.vertices.length * 2);
      for (let i = 0; i < renderMesh.vertices.length; i++) {
        const uv = renderMesh.uvs[i] ?? [0, 0];
        uvArr[i * 2] = uv[0];
        uvArr[i * 2 + 1] = uv[1];
      }

      const idxArr = new Uint32Array(renderMesh.faces.length * 3);
      for (let i = 0; i < renderMesh.faces.length; i++) {
        idxArr[i * 3] = renderMesh.faces[i][0];
        idxArr[i * 3 + 1] = renderMesh.faces[i][1];
        idxArr[i * 3 + 2] = renderMesh.faces[i][2];
      }

      geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
      geo.setIndex(new THREE.BufferAttribute(idxArr, 1));
      geo.computeBoundingSphere();

      let mapTex: THREE.Texture | null = null;
      if (shading === 'textured' && m.material.textureDataUrl) {
        const cached = ctx.textureCache.get(m.material.textureDataUrl);
        if (cached) {
          mapTex = cached;
        } else {
          const loader = new THREE.TextureLoader();
          const tex = loader.load(m.material.textureDataUrl, () => ctx.requestRender());
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAniso;
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          ctx.textureCache.set(m.material.textureDataUrl, tex);
          mapTex = tex;
        }
      }

      let normalTex: THREE.Texture | null = null;
      if (shading === 'textured' && m.material.normalTextureDataUrl) {
        const normalCacheKey = `norm:${m.material.normalTextureDataUrl}`;
        const cachedNorm = ctx.textureCache.get(normalCacheKey);
        if (cachedNorm) {
          normalTex = cachedNorm;
        } else {
          const loader = new THREE.TextureLoader();
          const tex = loader.load(m.material.normalTextureDataUrl, () => ctx.requestRender());
          tex.colorSpace = THREE.NoColorSpace;
          tex.anisotropy = maxAniso;
          tex.wrapS = THREE.ClampToEdgeWrapping;
          tex.wrapT = THREE.ClampToEdgeWrapping;
          ctx.textureCache.set(normalCacheKey, tex);
          normalTex = tex;
        }
        if (geo.index && typeof geo.computeTangents === 'function') {
          try {
            geo.computeTangents();
          } catch {
            // Ignorar si la geometría no tiene UVs no degeneradas en algún triángulo
          }
        }
      }

      const nScale = m.material.normalScale ?? 0.85;
      const mat = new THREE.MeshStandardMaterial({
        color: mapTex ? 0xffffff : new THREE.Color(m.material.color),
        map: mapTex,
        normalMap: normalTex,
        normalScale: new THREE.Vector2(nScale, nScale),
        roughness: m.material.roughness,
        metalness: m.material.metalness,
        wireframe: shading === 'wireframe',
        side: THREE.DoubleSide,
        flatShading: shading === 'solid',
      });

      const threeMesh = new THREE.Mesh(geo, mat);
      threeMesh.position.set(...m.position);
      threeMesh.rotation.set(...m.rotation);
      threeMesh.scale.set(...m.scale);
      threeMesh.castShadow = !ctx.isSoftwareGl;
      threeMesh.receiveShadow = !ctx.isSoftwareGl;
      threeMesh.userData.meshId = m.id;
      threeMesh.userData.renderMesh = renderMesh;
      threeMesh.updateMatrixWorld(true);

      ctx.meshGroup.add(threeMesh);
      ctx.meshMap.set(m.id, threeMesh);

      // Resaltado sutil de aristas cuando la malla está seleccionada o en modo vértices (omitir estático si tiene huesos animados)
      const isRiggedAnimated = Boolean(m.bones && m.bones.length > 0 && activeAnim);
      if (m.id === selectedMeshId && shading !== 'wireframe' && !isRiggedAnimated) {
        const wireGeo = new THREE.WireframeGeometry(geo);
        const wireMat = new THREE.LineBasicMaterial({
          color: 0x3b82f6,
          transparent: true,
          opacity: shading === 'vertices' ? 0.45 : 0.16,
        });
        const wireSegs = new THREE.LineSegments(wireGeo, wireMat);
        wireSegs.position.copy(threeMesh.position);
        wireSegs.rotation.copy(threeMesh.rotation);
        wireSegs.scale.copy(threeMesh.scale);
        ctx.wireOverlayGroup.add(wireSegs);
      }

      // Marcadores de vértices editables (limitado visualmente a max 600 para fluidez en CPU)
      if (m.id === selectedMeshId && (tool === 'vertex' || shading === 'vertices')) {
        const vGeo = new THREE.SphereGeometry(0.022, 6, 6);
        const stride = m.vertices.length > 600 ? Math.ceil(m.vertices.length / 600) : 1;
        for (let vi = 0; vi < m.vertices.length; vi += stride) {
          const isSelected = vi === selectedVertexIndex;
          const vMat = new THREE.MeshBasicMaterial({
            color: isSelected ? 0xf59e0b : 0x60a5fa,
          });
          const handle = new THREE.Mesh(vGeo.clone(), vMat);
          _vec3B.set(m.vertices[vi][0], m.vertices[vi][1], m.vertices[vi][2]);
          threeMesh.localToWorld(_vec3B);
          handle.position.copy(_vec3B);
          handle.userData.vertexIndex = vi;
          ctx.vertexGroup.add(handle);
        }
        vGeo.dispose();
      }
    }

    // Vincular TransformControls
    if (selectedMeshId) {
      const targetMesh = ctx.meshMap.get(selectedMeshId);
      const selectedData = displayMeshes.find((m) => m.id === selectedMeshId);
      if (targetMesh && selectedData) {
        if (tool === 'vertex' && selectedVertexIndex !== null && selectedData.vertices[selectedVertexIndex]) {
          const [vx, vy, vz] = selectedData.vertices[selectedVertexIndex];
          _vec3B.set(vx, vy, vz);
          targetMesh.localToWorld(_vec3B);
          ctx.vertexProxy.position.copy(_vec3B);
          ctx.vertexProxy.rotation.set(0, 0, 0);
          ctx.vertexProxy.scale.set(1, 1, 1);
          ctx.transform.setMode('translate');
          ctx.transform.attach(ctx.vertexProxy);
        } else if (tool === 'translate' || tool === 'rotate' || tool === 'scale') {
          ctx.transform.setMode(tool);
          ctx.transform.attach(targetMesh);
        }
      }
    }

    ctx.requestRender();
  }, [meshes, primaryLodLevel, lodDisplayMode, selectedMeshId, selectedVertexIndex, shading, tool]);

  // Sincronizar planos ortogonales de referencia 3D (Modo B y Modo D)
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;

    while (ctx.refGroup.children.length > 0) {
      const obj = ctx.refGroup.children[0] as THREE.Mesh;
      ctx.refGroup.remove(obj);
      obj.geometry.dispose();
      (obj.material as THREE.Material).dispose();
    }

    if (showReferencePlanes && references.length > 0) {
      const roles: Array<{
        role: ReferenceImage['role'];
        pos: [number, number, number];
        rot: [number, number, number];
      }> = [
        {role: 'frontal', pos: [0, 0.9, -1.3], rot: [0, 0, 0]},
        {role: 'unica', pos: [0, 0.9, -1.3], rot: [0, 0, 0]},
        {role: 'trasera', pos: [0, 0.9, 1.3], rot: [0, Math.PI, 0]},
        {role: 'lateral', pos: [-1.3, 0.9, 0], rot: [0, Math.PI / 2, 0]},
        {role: 'lateral_izq', pos: [1.3, 0.9, 0], rot: [0, -Math.PI / 2, 0]},
        {role: 'superior', pos: [0, 0.015, 0], rot: [-Math.PI / 2, 0, 0]},
      ];

      const placedRoles = new Set<string>();
      for (const cfg of roles) {
        const ref = references.find((r) => r.role === cfg.role);
        if (!ref) continue;
        if (cfg.role === 'unica' && placedRoles.has('frontal')) continue;
        placedRoles.add(cfg.role);

        const aspect = ref.processedWidth / Math.max(ref.processedHeight, 1);
        const h = 1.6;
        const w = h * aspect;

        let tex = ctx.textureCache.get(ref.dataUrl);
        if (!tex) {
          tex = new THREE.TextureLoader().load(ref.dataUrl, () => ctx.requestRender());
          tex.colorSpace = THREE.SRGBColorSpace;
          ctx.textureCache.set(ref.dataUrl, tex);
        }

        const planeMat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: referenceOpacity,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), planeMat);
        plane.position.set(...cfg.pos);
        plane.rotation.set(...cfg.rot);
        ctx.refGroup.add(plane);
      }
    }

    ctx.requestRender();
  }, [references, showReferencePlanes, referenceOpacity]);

  // Sincronizar nube de puntos dispersa y poses de cámara (Modo C)
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;

    while (ctx.pointCloudGroup.children.length > 0) {
      const child = ctx.pointCloudGroup.children[0];
      ctx.pointCloudGroup.remove(child);
      if ((child as THREE.Points).geometry) (child as THREE.Points).geometry.dispose();
      const mat = (child as THREE.Points).material;
      if (mat && !Array.isArray(mat)) mat.dispose();
    }

    if (showPointCloud && pointCloud && pointCloud.points.length > 0) {
      const geo = new THREE.BufferGeometry();
      const posArr = new Float32Array(pointCloud.points.length * 3);
      const colArr = new Float32Array(pointCloud.points.length * 3);

      for (let i = 0; i < pointCloud.points.length; i++) {
        posArr[i * 3] = pointCloud.points[i][0];
        posArr[i * 3 + 1] = pointCloud.points[i][1];
        posArr[i * 3 + 2] = pointCloud.points[i][2];
        const c = pointCloud.colors[i] ?? [0.8, 0.85, 0.95];
        colArr[i * 3] = c[0];
        colArr[i * 3 + 1] = c[1];
        colArr[i * 3 + 2] = c[2];
      }

      geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
      const ptsMat = new THREE.PointsMaterial({
        size: 0.045,
        vertexColors: true,
        sizeAttenuation: true,
      });
      ctx.pointCloudGroup.add(new THREE.Points(geo, ptsMat));

      // Iconos de cámaras estimadas
      const camGeo = new THREE.ConeGeometry(0.08, 0.16, 4);
      camGeo.rotateX(Math.PI / 2);
      for (const camPose of pointCloud.cameras) {
        const camMat = new THREE.MeshBasicMaterial({color: 0x3b82f6, wireframe: true});
        const camMesh = new THREE.Mesh(camGeo.clone(), camMat);
        camMesh.position.set(...camPose.position);
        camMesh.lookAt(...camPose.lookAt);
        ctx.pointCloudGroup.add(camMesh);
      }
      camGeo.dispose();
    }

    ctx.requestRender();
  }, [pointCloud, showPointCloud]);

  // Transición de cámara al cambiar preset
  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    const pose = getPresetPose(cameraPreset);
    ctx.transitionTarget = {
      pos: new THREE.Vector3(...pose.pos),
      target: new THREE.Vector3(...pose.target),
    };
    ctx.requestRender();
  }, [cameraPreset, cameraRequestNonce]);

  useEffect(() => {
    const ctx = sceneRefs.current;
    if (!ctx) return;
    ctx.orbit.autoRotate = turntable && !ctx.isSoftwareGl;
    if (ctx.orbit.autoRotate) {
      ctx.requestRender();
    }
  }, [turntable]);

  useEffect(() => {
    if (!animPlaying) {
      animRuntimeRef.current.frameFloat = animFrame;
    }
    sceneRefs.current?.requestRender();
  }, [activeAnim, animPlaying, animFrame, animLoop, showSkeleton]);

  const hasRiggedMesh = meshes.some((m) => Boolean(m.bones && m.bones.length > 0));
  const showXAnimBar = Boolean(activeAnim) || hasRiggedMesh;
  const totalAnimFrames = activeAnim?.frames.length ?? 0;

  return (
    <div
      className="relative w-full h-full bg-[#121417] select-none overflow-hidden"
      onDragOver={(e) => {
        if (onDropModelOrAnimFiles) e.preventDefault();
      }}
      onDrop={(e) => {
        if (!onDropModelOrAnimFiles) return;
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          onDropModelOrAnimFiles(e.dataTransfer.files);
        }
      }}
    >
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#121417] text-[#E6E9EF] p-6 z-20">
          <div className="max-w-md border border-[#2A2F38] bg-[#1A1D22] p-5 rounded-md text-sm space-y-2">
            <h3 className="font-display font-semibold text-base">Contexto WebGL suspendido</h3>
            <p className="text-[#949CAE]">
              El controlador gráfico liberó temporalmente la memoria del visor 3D. Puedes restaurar o exportar tus mallas desde la barra superior.
            </p>
          </div>
        </div>
      )}

      {/* Barra discreta superior derecha de vistas de cámara */}
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none z-10">
        <div className="pointer-events-auto flex items-center gap-1 bg-[#1A1D22]/90 border border-[#2A2F38] rounded p-1 overflow-x-auto max-w-full">
          {(
            [
              {id: 'perspective', label: 'Perspectiva'},
              {id: 'front', label: 'Frontal'},
              {id: 'side', label: 'Lateral'},
              {id: 'back', label: 'Trasera'},
              {id: 'top', label: 'Superior'},
            ] as const
          ).map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => onChangePreset(v.id)}
              className={`px-2.5 py-1 text-xs rounded whitespace-nowrap shrink-0 transition-colors ${
                cameraPreset === v.id
                  ? 'bg-[#3B82F6] text-white font-medium'
                  : 'text-[#949CAE] hover:text-[#E6E9EF] hover:bg-[#22262E]'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="pointer-events-auto flex items-center gap-1 bg-[#1A1D22]/90 border border-[#2A2F38] rounded p-1 overflow-x-auto max-w-full">
          {(
            [
              {id: 'textured', label: 'Textura'},
              {id: 'solid', label: 'Sólido'},
              {id: 'wireframe', label: 'Alambre'},
              {id: 'vertices', label: 'Vértices'},
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onChangeShading(s.id)}
              className={`px-2.5 py-1 text-xs rounded whitespace-nowrap shrink-0 transition-colors ${
                shading === s.id
                  ? 'bg-[#22262E] text-[#E6E9EF] border border-[#3B82F6]/60 font-medium'
                  : 'text-[#949CAE] hover:text-[#E6E9EF] hover:bg-[#22262E]'
              }`}
            >
              {s.label}
            </button>
          ))}
          <span className="text-[#2A2F38] px-0.5" aria-hidden="true">|</span>
          <button
            type="button"
            onClick={onToggleTurntable}
            className={`px-2.5 py-1 text-xs rounded whitespace-nowrap shrink-0 transition-colors ${
              turntable
                ? 'bg-[#3B82F6] text-white font-medium'
                : 'text-[#949CAE] hover:text-[#E6E9EF] hover:bg-[#22262E]'
            }`}
          >
            Rotar 360°
          </button>
        </div>

        {/* Selector OpenGL 1.1 LOD0 / LOD1 / LOD2 */}
        <div className="pointer-events-auto flex items-center gap-1 bg-[#1A1D22]/90 border border-[#2A2F38] rounded p-1 overflow-x-auto max-w-full">
          <span className="px-1.5 text-[10px] font-mono-tabular text-[#949CAE] whitespace-nowrap">
            OpenGL 1.1:
          </span>
          {(['AUTO', 'LOD0', 'LOD1', 'LOD2'] as LodDisplayMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeLodDisplayMode(mode)}
              className={`px-2 py-0.5 text-[11px] font-mono-tabular rounded whitespace-nowrap shrink-0 transition-colors ${
                lodDisplayMode === mode
                  ? 'bg-[#3B82F6] text-white font-medium'
                  : 'text-[#949CAE] hover:text-[#E6E9EF] hover:bg-[#22262E]'
              }`}
            >
              {mode === 'AUTO' ? `Auto (${primaryLodLevel})` : mode}
            </button>
          ))}
          <span className="px-1.5 text-[10px] font-mono-tabular text-[#93C5FD] whitespace-nowrap">
            {displayedTriangles} tri
          </span>
        </div>
      </div>

      {/* Reproductor CoD1 XModel v5 + XAnim v3 */}
      {showXAnimBar && (
        <div className="pointer-events-auto absolute bottom-10 left-3 right-3 lg:left-1/2 lg:-translate-x-1/2 lg:w-[540px] bg-[#1A1D22]/95 border border-[#2A2F38] rounded p-2 z-10 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-medium text-[#E6E9EF] truncate">
                {activeAnim ? `XAnim v3: ${activeAnim.name}` : 'XModel v5 (Sin XAnim v3 activa)'}
              </span>
              {activeNotetracks.length > 0 && (
                <span className="font-mono-tabular text-[10px] text-[#FCD34D] bg-[#D97706]/20 border border-[#D97706]/50 px-1.5 py-0.5 rounded">
                  {activeNotetracks.join(', ')}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleSkeleton}
                className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] border ${
                  showSkeleton
                    ? 'bg-[#22262E] border-[#F59E0B]/70 text-[#FCD34D]'
                    : 'bg-[#121417] border-[#2A2F38] text-[#949CAE]'
                }`}
              >
                <Bone className="w-3 h-3" />
                Huesos
              </button>
              {activeAnim && (
                <button
                  type="button"
                  onClick={onToggleAnimLoop}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] border ${
                    animLoop
                      ? 'bg-[#22262E] border-[#3B82F6] text-[#93C5FD]'
                      : 'bg-[#121417] border-[#2A2F38] text-[#949CAE]'
                  }`}
                >
                  <Repeat className="w-3 h-3" />
                  Bucle
                </button>
              )}
            </div>
          </div>

          {activeAnim && totalAnimFrames > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleAnimPlay}
                className="p-1.5 rounded bg-[#3B82F6] hover:bg-[#2563EB] text-white shrink-0"
                aria-label={animPlaying ? 'Pausar animación' : 'Reproducir animación'}
              >
                {animPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <input
                type="range"
                min={0}
                max={Math.max(0, totalAnimFrames - 1)}
                step={1}
                value={Math.min(animFrame, Math.max(0, totalAnimFrames - 1))}
                onChange={(e) => {
                  if (animPlaying) onToggleAnimPlay();
                  const next = Number(e.target.value);
                  animRuntimeRef.current.frameFloat = next;
                  onChangeAnimFrame(next);
                }}
                className="flex-1"
              />
              <span className="font-mono-tabular text-[11px] text-[#E6E9EF] whitespace-nowrap shrink-0">
                {Math.min(animFrame + 1, totalAnimFrames)}/{totalAnimFrames} · {activeAnim.frameRate} fps
              </span>
            </div>
          )}
        </div>
      )}

      {/* Ayuda compacta inferior izquierda */}
      <div className="pointer-events-none absolute bottom-2 left-3 text-[11px] text-[#949CAE] bg-[#1A1D22]/85 border border-[#2A2F38] px-2.5 py-1 rounded">
        Arrastrar izq.: Rotar · Arrastrar der.: Desplazar · Rueda: Zoom · Arrastra .xmodel_export / .xanim_export / .dds / .png aquí
      </div>
    </div>
  );
}
