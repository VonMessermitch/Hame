import {useRef, useState} from 'react';
import {
  Box,
  Brain,
  Camera,
  Circle,
  Copy,
  Cylinder,
  Download,
  Eye,
  EyeOff,
  Film,
  ImagePlus,
  Layers,
  Move,
  MousePointer2,
  RotateCw,
  Scale,
  Sparkles,
  Square,
  Trash2,
  Triangle,
  Upload,
  Wand2,
} from 'lucide-react';
import type {TexturedGenerationStyle} from '../engine/imageReconstruction';
import type {
  EditableMesh,
  PointCloudData,
  PrimitiveType,
  ReconstructionMode,
  ReferenceImage,
  TransformTool,
  Vec3,
  ViewRole,
  XAnimClip,
} from '../types/studio';

interface LeftPanelProps {
  activeMode: ReconstructionMode;
  references: ReferenceImage[];
  meshes: EditableMesh[];
  selectedMeshId: string | null;
  selectedVertexIndex: number | null;
  tool: TransformTool;
  showReferencePlanes: boolean;
  showPointCloud: boolean;
  referenceOpacity: number;
  pointCloud?: PointCloudData;
  processingLabel: string | null;
  processingPct: number;
  // Parámetros Modo A (Imagen -> 3D con Textura / Silueta / 4 Caras)
  singleInputMode: '1imagen' | '4caras';
  onChangeSingleInputMode: (mode: '1imagen' | '4caras') => void;
  singleStyle: TexturedGenerationStyle;
  singleThreshold: number;
  singleDepth: number;
  singleBevel: boolean;
  singleInvert: boolean;
  singleApplyTexture: boolean;
  singleAutoSegment: boolean;
  singleAutoParams: boolean;
  autoGenerateOnImport: boolean;
  selectedRefId: string | null;
  // Parámetros Modo B
  multiThreshold: number;
  multiSmooth: number;
  // Handlers
  onChangeMode: (mode: ReconstructionMode) => void;
  onImportImages: (files: FileList) => void;
  onImportFaceImage: (file: File, role: ViewRole) => void;
  onSelectRef: (id: string) => void;
  onChangeRefRole: (id: string, role: ViewRole) => void;
  onRemoveRef: (id: string) => void;
  onLoadSamplePreset: (
    preset: 'taza' | 'herramienta' | 'jarron' | 'casco_coh' | 'soldado_cod1' | 'casco_4caras',
  ) => void;
  onChangeSingleParams: (patch: {
    style?: TexturedGenerationStyle;
    threshold?: number;
    depth?: number;
    bevel?: boolean;
    invert?: boolean;
    applyTexture?: boolean;
    autoSegment?: boolean;
    autoParams?: boolean;
    autoGenerate?: boolean;
  }) => void;
  onRunTexturedGeneration: () => void;
  onRunFourViewGeneration: () => void;
  onRunFullCod1Pipeline: () => void;
  onAutoRigActiveMesh: () => void;
  onRunModeA: () => void;
  onChangeMultiParams: (patch: {threshold?: number; smooth?: number}) => void;
  onRunModeB: () => void;
  onRunModeC: () => void;
  onToggleRefPlanes: (show: boolean) => void;
  onChangeRefOpacity: (val: number) => void;
  onTogglePointCloud: (show: boolean) => void;
  onAddPrimitive: (type: PrimitiveType) => void;
  onMeshOperation: (
    op:
      | 'extrude'
      | 'smooth'
      | 'decimate'
      | 'weld'
      | 'fillHoles'
      | 'subdivide'
      | 'mirrorX'
      | 'mirrorZ',
  ) => void;
  onSelectMesh: (id: string) => void;
  onToggleMeshVisible: (id: string) => void;
  onDuplicateMesh: (id: string) => void;
  onDeleteMesh: (id: string) => void;
  onChangeTool: (tool: TransformTool) => void;
  onVertexMove: (meshId: string, vertexIdx: number, next: Vec3) => void;
  // CoD1 XModel v5 + XAnim v3
  animations: XAnimClip[];
  activeAnimId: string | null;
  onImportMeshFile: (file: File) => void;
  onImportXAnimFiles: (files: FileList) => void;
  onSelectAnim: (id: string | null) => void;
  onDeleteAnim: (id: string) => void;
  onLoadSampleCodRig: () => void;
  onImportTextureFile: (file: File) => void;
  onExportFullGLB: () => void;
  // Motor Procedural y Plugins
  proceduralLevel: number;
  lastQualityScore: number | null;
  onRefineCurrentMesh: () => void;
  onOpenPluginsModal: () => void;
}

const ROLE_LABELS: Record<ViewRole, string> = {
  unica: 'Única',
  frontal: 'Frontal',
  lateral: 'Lat. Derecha',
  trasera: 'Trasera',
  lateral_izq: 'Lat. Izquierda',
  superior: 'Superior',
  fotogrametria: 'Fotogrametría',
};

const TEXTURED_STYLES: Array<{
  id: TexturedGenerationStyle;
  label: string;
  sub: string;
}> = [
  {id: 'tripo_volumetric', label: 'Tripo Volumétrico 3D', sub: 'SDF 3D + Surface Nets'},
  {id: 'cod1_parts', label: 'CoD1 Partes 3D', sub: 'Anillos y extremidades'},
  {id: 'cod1_hard', label: 'CoD1 Biselado', sub: 'Superficie dura'},
  {id: 'coh1_prop', label: 'CoH1 / MoHAA', sub: 'Prop equilibrado'},
  {id: 'dao_organic', label: 'DAO Orgánico', sub: 'Volumen suave'},
  {id: 'lathe_360', label: 'Revolución 360°', sub: 'Objeto simétrico'},
  {id: 'trellis_ovoxel', label: 'TRELLIS O-Voxel', sub: 'Volumen disperso offline'},
];

export function LeftPanel(props: LeftPanelProps) {
  const [tab, setTab] = useState<'reconstruir' | 'referencias' | 'escena'>('reconstruir');
  const [dragActive, setDragActive] = useState(false);
  const fileDropRef = useRef<HTMLInputElement | null>(null);
  const cameraCaptureRef = useRef<HTMLInputElement | null>(null);
  const xmodelInputRef = useRef<HTMLInputElement | null>(null);
  const xanimInputRef = useRef<HTMLInputElement | null>(null);
  const codTexInputRef = useRef<HTMLInputElement | null>(null);
  const faceUploadRoleRef = useRef<ViewRole>('frontal');
  const faceFileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedMesh = props.meshes.find((m) => m.id === props.selectedMeshId) ?? null;
  const selectedVertex =
    selectedMesh && props.selectedVertexIndex !== null
      ? selectedMesh.vertices[props.selectedVertexIndex]
      : null;

  const frontRef = props.references.find((r) => r.role === 'frontal') ?? props.references.find((r) => r.role === 'unica');
  const sideRef = props.references.find((r) => r.role === 'lateral');
  const topRef = props.references.find((r) => r.role === 'superior');
  const backRef = props.references.find((r) => r.role === 'trasera');
  const leftRef = props.references.find((r) => r.role === 'lateral_izq');
  const fourFaces = [frontRef, sideRef, backRef, leftRef].filter((r): r is ReferenceImage => Boolean(r));
  const activeRef =
    props.references.find((r) => r.id === props.selectedRefId) ?? props.references[0] ?? null;

  return (
    <aside className="w-full lg:w-[324px] shrink-0 bg-[#1A1D22] border-r border-[#2A2F38] flex flex-col min-h-0 h-full">
      {/* Pestañas superiores */}
      <div className="p-2 border-b border-[#2A2F38] bg-[#15181C]">
        <div className="grid grid-cols-3 gap-1 bg-[#121417] p-1 rounded border border-[#2A2F38]">
          {(
            [
              {id: 'reconstruir', label: 'Crear 3D'},
              {id: 'referencias', label: `Refs (${props.references.length})`},
              {id: 'escena', label: `Escena (${props.meshes.length})`},
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-1.5 px-1.5 text-xs rounded whitespace-nowrap shrink-0 transition-colors ${
                tab === t.id
                  ? 'bg-[#22262E] text-[#E6E9EF] font-medium'
                  : 'text-[#949CAE] hover:text-[#E6E9EF]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Progreso por lotes sin bloqueo */}
      {props.processingLabel && (
        <div className="px-3 py-2.5 bg-[#15181C] border-b border-[#2A2F38] space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#E6E9EF] truncate">{props.processingLabel}</span>
            <span className="font-mono-tabular text-[#93C5FD]">{props.processingPct}%</span>
          </div>
          <div className="w-full h-1.5 bg-[#121417] rounded overflow-hidden">
            <div
              className="h-full bg-[#3B82F6] transition-all duration-150"
              style={{width: `${props.processingPct}%`}}
            />
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {tab === 'reconstruir' && (
          <>
            {/* Selector de los 4 Modos de Reconstrucción */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#949CAE]">Flujo de Reconstrucción</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    {id: 'single', title: 'Imagen → 3D', sub: 'Con Textura (Tripo)'},
                    {id: 'multiview', title: 'Modo B', sub: 'Multivista'},
                    {id: 'photogrammetry', title: 'Modo C', sub: 'Fotogrametría'},
                    {id: 'assisted', title: 'Modo D', sub: 'Asistido'},
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => props.onChangeMode(m.id)}
                    className={`text-left px-2.5 py-2 rounded border text-xs transition-colors ${
                      props.activeMode === m.id
                        ? 'bg-[#22262E] border-[#3B82F6] text-[#E6E9EF]'
                        : 'bg-[#15181C] border-[#2A2F38] text-[#949CAE] hover:text-[#E6E9EF]'
                    }`}
                  >
                    <div className="font-medium text-[#E6E9EF]">{m.title}</div>
                    <div className="text-[11px] text-[#949CAE] truncate">{m.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* MODO A INSPIRADO EN TRIPO/MESHY: 1 IMAGEN O 4 CARAS -> MODELO AAA CON LOD0/1/2 */}
            {props.activeMode === 'single' && (
              <div className="space-y-3 pt-2 border-t border-[#2A2F38]">
                {/* Selector 1 Imagen vs 4 Caras */}
                <div className="grid grid-cols-2 gap-1 bg-[#121417] p-1 rounded border border-[#2A2F38]">
                  <button
                    type="button"
                    onClick={() => props.onChangeSingleInputMode('1imagen')}
                    className={`py-1 px-2 text-xs rounded transition-colors ${
                      props.singleInputMode === '1imagen'
                        ? 'bg-[#3B82F6] text-white font-medium'
                        : 'text-[#949CAE] hover:text-[#E6E9EF]'
                    }`}
                  >
                    1 Imagen
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onChangeSingleInputMode('4caras')}
                    className={`py-1 px-2 text-xs rounded transition-colors ${
                      props.singleInputMode === '4caras'
                        ? 'bg-[#3B82F6] text-white font-medium'
                        : 'text-[#949CAE] hover:text-[#E6E9EF]'
                    }`}
                  >
                    4 Caras ({fourFaces.length}/4)
                  </button>
                </div>

                {props.singleInputMode === '4caras' ? (
                  <div className="space-y-2.5">
                    <input
                      ref={faceFileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/bmp,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) props.onImportFaceImage(file, faceUploadRoleRef.current);
                        e.target.value = '';
                      }}
                    />

                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          {role: 'frontal' as ViewRole, label: 'Frontal (0°)', ref: frontRef},
                          {role: 'lateral' as ViewRole, label: 'Lat. Der. (90°)', ref: sideRef},
                          {role: 'trasera' as ViewRole, label: 'Trasera (180°)', ref: backRef},
                          {role: 'lateral_izq' as ViewRole, label: 'Lat. Izq. (270°)', ref: leftRef},
                        ] as const
                      ).map((slot) => (
                        <button
                          key={slot.role}
                          type="button"
                          onClick={() => {
                            faceUploadRoleRef.current = slot.role;
                            faceFileInputRef.current?.click();
                          }}
                          className="p-2 bg-[#15181C] hover:bg-[#22262E] border border-[#2A2F38] hover:border-[#3B82F6]/60 rounded text-left space-y-1.5 transition-colors"
                        >
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-medium text-[#E6E9EF]">{slot.label}</span>
                            <span className={slot.ref ? 'text-[#93C5FD]' : 'text-[#949CAE]'}>
                              {slot.ref ? 'Lista' : 'Subir'}
                            </span>
                          </div>
                          {slot.ref ? (
                            <img
                              src={slot.ref.dataUrl}
                              alt={slot.label}
                              referrerPolicy="no-referrer"
                              className="w-full h-16 object-cover rounded border border-[#2A2F38] bg-[#121417]"
                            />
                          ) : (
                            <div className="w-full h-16 rounded border border-dashed border-[#333A46] bg-[#121417] flex items-center justify-center">
                              <ImagePlus className="w-4 h-4 text-[#949CAE]" />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => props.onLoadSamplePreset('casco_4caras')}
                        className="py-1.5 px-2 bg-[#1B2432] hover:bg-[#243247] border border-[#3B82F6]/50 rounded text-[11px] font-medium text-[#93C5FD]"
                      >
                        Muestra: Casco 4 Caras
                      </button>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-[#E6E9EF] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={props.singleAutoParams}
                        onChange={(e) =>
                          props.onChangeSingleParams({autoParams: e.target.checked})
                        }
                      />
                      <span>Umbral y recorte automáticos por cara</span>
                    </label>

                    <button
                      type="button"
                      disabled={fourFaces.length === 0}
                      onClick={props.onRunFourViewGeneration}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 text-white text-xs font-semibold rounded transition-colors"
                    >
                      <Wand2 className="w-4 h-4" />
                      Generar Modelo 4 Caras (Atlas 360° + LOD)
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Zona Poner Imagen */}
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActive(false);
                        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                          props.onImportImages(e.dataTransfer.files);
                        }
                      }}
                      className={`rounded border border-dashed p-3 text-center space-y-2.5 transition-colors ${
                        dragActive
                          ? 'border-[#3B82F6] bg-[#3B82F6]/10'
                          : 'border-[#333A46] bg-[#15181C]'
                      }`}
                    >
                      {activeRef ? (
                        <div className="flex items-center gap-2.5 text-left">
                          <img
                            src={activeRef.dataUrl}
                            alt={activeRef.name}
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 object-cover rounded border border-[#2A2F38] bg-[#121417] shrink-0"
                          />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="text-xs font-medium text-[#E6E9EF] truncate">
                              {activeRef.name}
                            </div>
                            <div className="text-[11px] font-mono-tabular text-[#949CAE]">
                              {activeRef.processedWidth}×{activeRef.processedHeight} px
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className="text-xs font-medium text-[#E6E9EF]">
                            Poner Imagen de Referencia
                          </div>
                          <p className="text-[11px] text-[#949CAE]">
                            Arrastra una foto aquí o usa tu cámara (JPG, PNG, BMP).
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => fileDropRef.current?.click()}
                          className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-[#22262E] hover:bg-[#2B303B] border border-[#2A2F38] rounded text-xs text-[#E6E9EF] whitespace-nowrap"
                        >
                          <ImagePlus className="w-3.5 h-3.5 text-[#3B82F6]" />
                          Poner Imagen
                        </button>
                        <button
                          type="button"
                          onClick={() => cameraCaptureRef.current?.click()}
                          className="flex items-center justify-center gap-1.5 py-1.5 px-2 bg-[#22262E] hover:bg-[#2B303B] border border-[#2A2F38] rounded text-xs text-[#E6E9EF] whitespace-nowrap"
                        >
                          <Camera className="w-3.5 h-3.5 text-[#93C5FD]" />
                          Usar Cámara
                        </button>
                      </div>

                      <input
                        ref={fileDropRef}
                        type="file"
                        accept="image/jpeg,image/png,image/bmp,image/webp"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            props.onImportImages(e.target.files);
                          }
                          e.target.value = '';
                        }}
                      />
                      <input
                        ref={cameraCaptureRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            props.onImportImages(e.target.files);
                          }
                          e.target.value = '';
                        }}
                      />

                      {props.references.length === 0 && (
                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => props.onLoadSamplePreset('soldado_cod1')}
                            className="col-span-2 py-1.5 px-2 bg-[#1B2432] hover:bg-[#243247] border border-[#3B82F6]/60 rounded text-[11px] font-medium text-[#93C5FD]"
                          >
                            Muestra: Soldado CoD1 (A-Pose)
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onLoadSamplePreset('casco_coh')}
                            className="py-1.5 px-2 bg-[#121417] hover:bg-[#22262E] border border-[#2A2F38] rounded text-[11px] text-[#93C5FD]"
                          >
                            Muestra: Casco CoH1
                          </button>
                          <button
                            type="button"
                            onClick={() => props.onLoadSamplePreset('herramienta')}
                            className="py-1.5 px-2 bg-[#121417] hover:bg-[#22262E] border border-[#2A2F38] rounded text-[11px] text-[#E6E9EF]"
                          >
                            Muestra: Llave
                          </button>
                        </div>
                      )}
                    </div>

                    {props.references.length > 1 && (
                      <div className="space-y-1">
                        <label className="text-[11px] text-[#949CAE]" htmlFor="single-ref-select">
                          Imagen seleccionada
                        </label>
                        <select
                          id="single-ref-select"
                          value={activeRef?.id ?? ''}
                          onChange={(e) => props.onSelectRef(e.target.value)}
                          className="w-full bg-[#121417] border border-[#2A2F38] rounded px-2 py-1.5 text-xs text-[#E6E9EF]"
                        >
                          {props.references.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name} ({r.processedWidth}×{r.processedHeight})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Estilo de volumen low-poly */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#949CAE]">Estilo de Malla (Calidad Juego Clásico)</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {TEXTURED_STYLES.map((st, idx) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => props.onChangeSingleParams({style: st.id})}
                            className={`text-left px-2 py-1.5 rounded border text-xs transition-colors ${
                              idx === 0 ? 'col-span-2' : ''
                            } ${
                              props.singleStyle === st.id
                                ? 'bg-[#22262E] border-[#3B82F6] text-[#E6E9EF]'
                                : 'bg-[#15181C] border-[#2A2F38] text-[#949CAE] hover:text-[#E6E9EF]'
                            }`}
                          >
                            <div className="font-medium text-[11px] text-[#E6E9EF]">{st.label}</div>
                            <div className="text-[10px] text-[#949CAE]">{st.sub}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Umbral, Volumen y Profundidad Automáticos */}
                    <div className="space-y-2">
                      <label className="flex items-center gap-2 text-xs font-medium text-[#93C5FD] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={props.singleAutoParams}
                          onChange={(e) =>
                            props.onChangeSingleParams({autoParams: e.target.checked})
                          }
                        />
                        <span>Umbral, Volumen y Profundidad Automáticos</span>
                      </label>

                      {selectedMesh?.autoCalibratedInfo && (
                        <div className="px-2 py-1.5 bg-[#121417] border border-[#2A2F38] rounded text-[10px] font-mono-tabular text-[#93C5FD]">
                          {selectedMesh.autoCalibratedInfo.profileSummary}
                        </div>
                      )}

                      {!props.singleAutoParams && (
                        <>
                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-[#949CAE]">Umbral separación fondo</span>
                              <span className="font-mono-tabular text-[#E6E9EF]">{props.singleThreshold}</span>
                            </div>
                            <input
                              type="range"
                              min={15}
                              max={120}
                              value={props.singleThreshold}
                              onChange={(e) =>
                                props.onChangeSingleParams({threshold: Number(e.target.value)})
                              }
                              className="w-full"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-[#949CAE]">Volumen / Profundidad 3D</span>
                              <span className="font-mono-tabular text-[#E6E9EF]">
                                {props.singleDepth.toFixed(2)}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.15}
                              max={1.4}
                              step={0.05}
                              value={props.singleDepth}
                              onChange={(e) => props.onChangeSingleParams({depth: Number(e.target.value)})}
                              className="w-full"
                            />
                          </div>
                        </>
                      )}

                      <label className="flex items-center gap-2 text-xs text-[#E6E9EF] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={props.singleAutoSegment}
                          onChange={(e) =>
                            props.onChangeSingleParams({autoSegment: e.target.checked})
                          }
                        />
                        <span>Segmentación automática (estudio / gradiente)</span>
                      </label>

                      <label className="flex items-center gap-2 text-xs text-[#E6E9EF] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={props.autoGenerateOnImport}
                          onChange={(e) =>
                            props.onChangeSingleParams({autoGenerate: e.target.checked})
                          }
                        />
                        <span>Auto-generar 3D al cargar imagen</span>
                      </label>

                      <label className="flex items-center gap-2 text-xs text-[#E6E9EF] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={props.singleInvert}
                          onChange={(e) => props.onChangeSingleParams({invert: e.target.checked})}
                        />
                        <span>Invertir máscara (objeto claro sobre fondo oscuro)</span>
                      </label>
                    </div>

                    {/* Botón principal estilo Tripo / Meshy + Pipeline CoD1 Completo */}
                    <div className="space-y-1.5 pt-1">
                      <button
                        type="button"
                        disabled={!activeRef}
                        onClick={props.onRunTexturedGeneration}
                        className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 text-white text-xs font-semibold rounded transition-colors"
                      >
                        <Wand2 className="w-4 h-4" />
                        Generar Modelo con Textura (LOD0/1/2)
                      </button>

                      <button
                        type="button"
                        onClick={props.onRunFullCod1Pipeline}
                        className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-[#1E293B] hover:bg-[#283548] border border-[#3B82F6]/60 text-[#93C5FD] text-xs font-medium rounded transition-colors"
                        title="Ejecuta segmentación automática, generación volumétrica, refinamiento Taubin, Auto-Rig Bip01 de 14 huesos y animación idle XAnim v3"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Pipeline Completo CoD1 (Malla + Refinar + Rig Bip01)
                      </button>

                      <button
                        type="button"
                        disabled={!selectedMesh}
                        onClick={props.onRefineCurrentMesh}
                        className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-[#1A1D22] hover:bg-[#22262E] disabled:opacity-40 border border-[#2A2F38] text-[#93C5FD] text-xs font-medium rounded transition-colors"
                      >
                        <Brain className="w-3.5 h-3.5" />
                        Refinar Malla (+1 Iteración Procedural)
                      </button>

                      <div className="flex items-center justify-between px-2 py-1.5 bg-[#121417] border border-[#2A2F38] rounded text-[11px]">
                        <span className="text-[#949CAE] font-mono-tabular">
                          Motor Nivel #{props.proceduralLevel}
                          {props.lastQualityScore !== null ? ` · ${props.lastQualityScore}/100` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={props.onOpenPluginsModal}
                          className="text-[#93C5FD] hover:underline"
                        >
                          GPU / Plugins
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={!activeRef}
                        onClick={props.onRunModeA}
                        className="w-full py-1.5 px-3 bg-[#15181C] hover:bg-[#22262E] disabled:opacity-40 border border-[#2A2F38] text-[#949CAE] hover:text-[#E6E9EF] text-[11px] rounded transition-colors"
                      >
                        Alternativa CAD: Extrusión de Silueta Plana
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* MODO B: MULTIVISTA */}
            {props.activeMode === 'multiview' && (
              <div className="space-y-3 pt-2 border-t border-[#2A2F38]">
                <div className="text-xs font-medium text-[#E6E9EF]">
                  Reconstrucción Ortogonal (Visual Hull)
                </div>

                <div className="bg-[#15181C] border border-[#2A2F38] rounded divide-y divide-[#2A2F38] text-xs">
                  {[
                    {label: 'Vista Frontal', ref: frontRef},
                    {label: 'Vista Lateral', ref: sideRef},
                    {label: 'Vista Superior', ref: topRef},
                    {label: 'Vista Trasera', ref: backRef},
                  ].map((slot) => (
                    <div key={slot.label} className="px-2.5 py-2 flex items-center justify-between gap-2">
                      <span className="text-[#949CAE]">{slot.label}</span>
                      <span className="font-mono-tabular text-[11px] text-[#E6E9EF] truncate max-w-[140px]">
                        {slot.ref ? slot.ref.name : 'Sin asignar'}
                      </span>
                    </div>
                  ))}
                </div>

                {props.references.length === 0 && (
                  <button
                    type="button"
                    onClick={() => props.onLoadSamplePreset('taza')}
                    className="w-full py-1.5 px-2.5 bg-[#22262E] hover:bg-[#2C313B] text-[#E6E9EF] rounded text-xs transition-colors"
                  >
                    Cargar muestra: Taza 3 vistas
                  </button>
                )}

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#949CAE]">Umbral siluetas</span>
                    <span className="font-mono-tabular text-[#E6E9EF]">{props.multiThreshold}</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={120}
                    value={props.multiThreshold}
                    onChange={(e) => props.onChangeMultiParams({threshold: Number(e.target.value)})}
                    className="w-full"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#949CAE]">Suavizado laplaciano</span>
                    <span className="font-mono-tabular text-[#E6E9EF]">{props.multiSmooth} pasos</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    value={props.multiSmooth}
                    onChange={(e) => props.onChangeMultiParams({smooth: Number(e.target.value)})}
                    className="w-full"
                  />
                </div>

                <button
                  type="button"
                  disabled={props.references.length === 0}
                  onClick={props.onRunModeB}
                  className="w-full py-2 px-3 bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 text-white text-xs font-medium rounded transition-colors"
                >
                  Construir Malla Multivista
                </button>
              </div>
            )}

            {/* MODO C: FOTOGRAMETRÍA LIGERA */}
            {props.activeMode === 'photogrammetry' && (
              <div className="space-y-3 pt-2 border-t border-[#2A2F38]">
                <div className="text-xs font-medium text-[#E6E9EF]">
                  Fotogrametría Dispersa por CPU
                </div>
                <p className="text-[11px] text-[#949CAE] leading-relaxed">
                  Detecta esquinas características por CPU, empareja vistas adyacentes y genera una nube de puntos con malla simplificada.
                </p>

                <div className="bg-[#15181C] border border-[#2A2F38] rounded p-2.5 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#949CAE]">Fotos disponibles</span>
                    <span className="font-mono-tabular text-[#E6E9EF]">{props.references.length}</span>
                  </div>
                  {props.pointCloud && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-[#949CAE]">Correspondencias</span>
                        <span className="font-mono-tabular text-[#E6E9EF]">
                          {props.pointCloud.matchesCount}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#949CAE]">Puntos 3D dispersos</span>
                        <span className="font-mono-tabular text-[#E6E9EF]">
                          {props.pointCloud.points.length}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                {props.references.length < 2 && (
                  <button
                    type="button"
                    onClick={() => props.onLoadSamplePreset('jarron')}
                    className="w-full py-1.5 px-2.5 bg-[#22262E] hover:bg-[#2C313B] text-[#E6E9EF] rounded text-xs transition-colors"
                  >
                    Cargar muestra: Jarrón (4 ángulos)
                  </button>
                )}

                {props.pointCloud && (
                  <label className="flex items-center gap-2 text-xs text-[#E6E9EF] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={props.showPointCloud}
                      onChange={(e) => props.onTogglePointCloud(e.target.checked)}
                    />
                    <span>Mostrar nube de puntos y cámaras</span>
                  </label>
                )}

                <button
                  type="button"
                  disabled={props.references.length < 2}
                  onClick={props.onRunModeC}
                  className="w-full py-2 px-3 bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 text-white text-xs font-medium rounded transition-colors"
                >
                  Ejecutar Fotogrametría Ligera
                </button>
              </div>
            )}

            {/* MODO D: MODELADO ASISTIDO */}
            {props.activeMode === 'assisted' && (
              <div className="space-y-3 pt-2 border-t border-[#2A2F38]">
                <div className="text-xs font-medium text-[#E6E9EF]">
                  Modelado Asistido sobre Referencias
                </div>

                <div className="bg-[#15181C] border border-[#2A2F38] rounded p-2.5 space-y-2">
                  <label className="flex items-center gap-2 text-xs text-[#E6E9EF] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={props.showReferencePlanes}
                      onChange={(e) => props.onToggleRefPlanes(e.target.checked)}
                    />
                    <span>Planos de referencia en visor 3D</span>
                  </label>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#949CAE]">Opacidad de planos</span>
                      <span className="font-mono-tabular text-[#E6E9EF]">
                        {Math.round(props.referenceOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.15}
                      max={0.95}
                      step={0.05}
                      value={props.referenceOpacity}
                      onChange={(e) => props.onChangeRefOpacity(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#949CAE]">Agregar Primitiva Low-Poly</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        {id: 'box', label: 'Cubo', Icon: Box},
                        {id: 'cylinder', label: 'Cilindro', Icon: Cylinder},
                        {id: 'sphere', label: 'Esfera', Icon: Circle},
                        {id: 'cone', label: 'Cono', Icon: Triangle},
                        {id: 'torus', label: 'Toroide', Icon: Layers},
                        {id: 'plane', label: 'Plano', Icon: Square},
                      ] as const
                    ).map(({id, label, Icon}) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => props.onAddPrimitive(id)}
                        className="flex flex-col items-center gap-1 py-2 px-1 bg-[#15181C] hover:bg-[#22262E] border border-[#2A2F38] rounded text-[11px] text-[#E6E9EF] transition-colors"
                      >
                        <Icon className="w-3.5 h-3.5 text-[#93C5FD]" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#949CAE]">Topología BMesh (Blender)</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={!selectedMesh}
                      onClick={() => props.onMeshOperation('weld')}
                      className="py-1.5 px-2 bg-[#1B2432] hover:bg-[#243247] disabled:opacity-40 border border-[#3B82F6]/40 text-xs text-[#93C5FD] rounded"
                    >
                      Soldar vértices
                    </button>
                    <button
                      type="button"
                      disabled={!selectedMesh}
                      onClick={() => props.onMeshOperation('fillHoles')}
                      className="py-1.5 px-2 bg-[#1B2432] hover:bg-[#243247] disabled:opacity-40 border border-[#3B82F6]/40 text-xs text-[#93C5FD] rounded"
                    >
                      Cerrar huecos
                    </button>
                    <button
                      type="button"
                      disabled={!selectedMesh}
                      onClick={() => props.onMeshOperation('subdivide')}
                      className="py-1.5 px-2 bg-[#1B2432] hover:bg-[#243247] disabled:opacity-40 border border-[#3B82F6]/40 text-xs text-[#93C5FD] rounded"
                    >
                      Subdividir 1→4
                    </button>
                    <button
                      type="button"
                      disabled={!selectedMesh}
                      onClick={() => props.onMeshOperation('extrude')}
                      className="py-1.5 px-2 bg-[#22262E] hover:bg-[#2C313B] disabled:opacity-40 text-xs text-[#E6E9EF] rounded"
                    >
                      Extruir superior
                    </button>
                    <button
                      type="button"
                      disabled={!selectedMesh}
                      onClick={() => props.onMeshOperation('smooth')}
                      className="py-1.5 px-2 bg-[#22262E] hover:bg-[#2C313B] disabled:opacity-40 text-xs text-[#E6E9EF] rounded"
                    >
                      Suavizar malla
                    </button>
                    <button
                      type="button"
                      disabled={!selectedMesh}
                      onClick={() => props.onMeshOperation('decimate')}
                      className="py-1.5 px-2 bg-[#22262E] hover:bg-[#2C313B] disabled:opacity-40 text-xs text-[#E6E9EF] rounded"
                    >
                      Simplificar polígonos
                    </button>
                    <button
                      type="button"
                      disabled={!selectedMesh}
                      onClick={() => props.onMeshOperation('mirrorX')}
                      className="col-span-2 py-1.5 px-2 bg-[#22262E] hover:bg-[#2C313B] disabled:opacity-40 text-xs text-[#E6E9EF] rounded"
                    >
                      Simetría eje X
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Herramientas rápidas de transformación siempre accesibles */}
            <div className="space-y-1.5 pt-2 border-t border-[#2A2F38]">
              <div className="text-[11px] text-[#949CAE]">Herramienta Activa en Visor</div>
              <div className="grid grid-cols-5 gap-1">
                {(
                  [
                    {id: 'select', label: 'Sel.', Icon: MousePointer2},
                    {id: 'translate', label: 'Mover', Icon: Move},
                    {id: 'rotate', label: 'Rotar', Icon: RotateCw},
                    {id: 'scale', label: 'Escala', Icon: Scale},
                    {id: 'vertex', label: 'Vért.', Icon: Layers},
                  ] as const
                ).map(({id, label, Icon}) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => props.onChangeTool(id)}
                    className={`flex flex-col items-center gap-0.5 py-1.5 rounded text-[10px] border transition-colors ${
                      props.tool === id
                        ? 'bg-[#3B82F6] border-[#3B82F6] text-white font-medium'
                        : 'bg-[#15181C] border-[#2A2F38] text-[#949CAE] hover:text-[#E6E9EF]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'referencias' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-[#E6E9EF]">Muestras Rápidas Integradas</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => props.onLoadSamplePreset('soldado_cod1')}
                  className="col-span-2 py-1.5 px-2 bg-[#1B2432] hover:bg-[#243247] border border-[#3B82F6]/60 rounded text-[11px] font-medium text-[#93C5FD]"
                >
                  Soldado CoD1 A-Pose (Foto Real)
                </button>
                <button
                  type="button"
                  onClick={() => props.onLoadSamplePreset('casco_coh')}
                  className="py-1.5 px-2 bg-[#15181C] hover:bg-[#22262E] border border-[#2A2F38] rounded text-[11px] text-[#93C5FD]"
                >
                  Casco CoH1 (1)
                </button>
                <button
                  type="button"
                  onClick={() => props.onLoadSamplePreset('herramienta')}
                  className="py-1.5 px-2 bg-[#15181C] hover:bg-[#22262E] border border-[#2A2F38] rounded text-[11px] text-[#E6E9EF]"
                >
                  Llave (1)
                </button>
                <button
                  type="button"
                  onClick={() => props.onLoadSamplePreset('taza')}
                  className="py-1.5 px-2 bg-[#15181C] hover:bg-[#22262E] border border-[#2A2F38] rounded text-[11px] text-[#E6E9EF]"
                >
                  Taza (3 vistas)
                </button>
                <button
                  type="button"
                  onClick={() => props.onLoadSamplePreset('jarron')}
                  className="py-1.5 px-2 bg-[#15181C] hover:bg-[#22262E] border border-[#2A2F38] rounded text-[11px] text-[#E6E9EF]"
                >
                  Jarrón (4 ángulos)
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {props.references.length === 0 ? (
                <div className="p-4 bg-[#15181C] border border-[#2A2F38] rounded text-xs text-[#949CAE]">
                  Usa "Poner Imagen" o "Importar Imágenes" para cargar JPG, PNG o BMP. Las imágenes se redimensionan según tu perfil de RAM.
                </div>
              ) : (
                props.references.map((ref) => (
                  <div
                    key={ref.id}
                    onClick={() => props.onSelectRef(ref.id)}
                    className={`p-2.5 rounded border cursor-pointer space-y-2 transition-colors ${
                      activeRef?.id === ref.id
                        ? 'bg-[#22262E] border-[#3B82F6]'
                        : 'bg-[#15181C] border-[#2A2F38] hover:border-[#3A414E]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <img
                        src={ref.dataUrl}
                        alt={ref.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 object-cover rounded bg-[#121417] border border-[#2A2F38] shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-xs font-medium text-[#E6E9EF] truncate">{ref.name}</div>
                        <div className="text-[11px] text-[#949CAE] font-mono-tabular">
                          {ref.originalWidth}×{ref.originalHeight} → {ref.processedWidth}×{ref.processedHeight}
                        </div>
                        <div className="text-[11px] text-[#949CAE]">
                          Puntos clave: <span className="font-mono-tabular text-[#E6E9EF]">{ref.keypointsCount ?? 0}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          props.onRemoveRef(ref.id);
                        }}
                        className="p-1 text-[#949CAE] hover:text-red-400"
                        aria-label={`Eliminar ${ref.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        value={ref.role}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => props.onChangeRefRole(ref.id, e.target.value as ViewRole)}
                        className="flex-1 bg-[#121417] border border-[#2A2F38] rounded px-2 py-1 text-[11px] text-[#E6E9EF]"
                      >
                        {(Object.keys(ROLE_LABELS) as ViewRole[]).map((role) => (
                          <option key={role} value={role}>
                            Vista: {ROLE_LABELS[role]}
                          </option>
                        ))}
                      </select>

                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'escena' && (
          <div className="space-y-4">
            {/* Bloque CoD1 XMODEL v5 + XANIM v3 */}
            <div className="p-2.5 bg-[#15181C] border border-[#2A2F38] rounded space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#E6E9EF]">
                  <Film className="w-3.5 h-3.5 text-[#3B82F6]" />
                  <span>CoD1 XModel v5 + XAnim v3</span>
                </div>
                <button
                  type="button"
                  onClick={props.onLoadSampleCodRig}
                  className="text-[11px] text-[#93C5FD] hover:underline whitespace-nowrap shrink-0"
                >
                  Muestra CoD1
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => xmodelInputRef.current?.click()}
                  className="flex items-center justify-center gap-1 py-1.5 px-2 bg-[#1A1D22] hover:bg-[#22262E] border border-[#2A2F38] rounded text-[11px] text-[#E6E9EF]"
                >
                  <Upload className="w-3 h-3 text-[#3B82F6]" />
                  XModel v5
                </button>
                <button
                  type="button"
                  onClick={() => xanimInputRef.current?.click()}
                  className="flex items-center justify-center gap-1 py-1.5 px-2 bg-[#1A1D22] hover:bg-[#22262E] border border-[#2A2F38] rounded text-[11px] text-[#E6E9EF]"
                >
                  <Film className="w-3 h-3 text-[#3B82F6]" />
                  Agregar XAnim v3
                </button>
              </div>

              <button
                type="button"
                onClick={() => codTexInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 bg-[#1A1D22] hover:bg-[#22262E] border border-[#2A2F38] rounded text-[11px] text-[#E6E9EF]"
              >
                <ImagePlus className="w-3 h-3 text-[#93C5FD]" />
                {selectedMesh?.material.textureName
                  ? `Textura: ${selectedMesh.material.textureName} (Cambiar PNG/DDS)`
                  : 'Cargar Textura (PNG / DDS / TGA)'}
              </button>

              <input
                ref={xmodelInputRef}
                type="file"
                accept=".xmodel_export,.xmodel,.obj,.ply,.stl"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) props.onImportMeshFile(file);
                  e.target.value = '';
                }}
              />
              <input
                ref={xanimInputRef}
                type="file"
                multiple
                accept=".xanim_export,.xanim"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    props.onImportXAnimFiles(e.target.files);
                  }
                  e.target.value = '';
                }}
              />
              <input
                ref={codTexInputRef}
                type="file"
                accept=".png,.dds,.tga,.jpg,.jpeg,.bmp,.webp,image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) props.onImportTextureFile(file);
                  e.target.value = '';
                }}
              />

              <div className="pt-1 border-t border-[#2A2F38] space-y-1.5">
                <div className="text-[10px] text-[#949CAE] font-mono-tabular flex flex-wrap gap-x-2 gap-y-0.5">
                  <span>Malla: {selectedMesh ? `${selectedMesh.faces.length} tri` : '—'}</span>
                  <span>· Huesos: {selectedMesh?.bones?.length ?? 0}</span>
                  <span>· Clips: {props.animations.length}</span>
                  <span>· Tex: {selectedMesh?.material.textureDataUrl ? 'Sí' : 'No'}</span>
                </div>
                <button
                  type="button"
                  disabled={!selectedMesh}
                  onClick={props.onAutoRigActiveMesh}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 bg-[#1B2432] hover:bg-[#243247] disabled:opacity-40 border border-[#3B82F6]/60 rounded text-[11px] font-medium text-[#93C5FD] transition-colors"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Auto-Rig CoD1 (14 Huesos Bip01) + Idle XAnim
                </button>
                <button
                  type="button"
                  disabled={props.meshes.length === 0}
                  onClick={props.onExportFullGLB}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-2.5 bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-40 rounded text-xs font-medium text-white transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Exportar a GLB Completo
                </button>
              </div>

              {props.animations.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-[#2A2F38]">
                  <div className="text-[11px] text-[#949CAE]">
                    Animaciones XAnim v3 ({props.animations.length})
                  </div>
                  {props.animations.map((clip) => {
                    const isActive = clip.id === props.activeAnimId;
                    const matchedBones =
                      selectedMesh?.bones && selectedMesh.bones.length > 0
                        ? clip.parts.filter((p) =>
                            selectedMesh.bones!.some(
                              (b) => b.name.toLowerCase() === p.toLowerCase(),
                            ),
                          ).length
                        : 0;
                    return (
                      <div
                        key={clip.id}
                        onClick={() => props.onSelectAnim(isActive ? null : clip.id)}
                        className={`p-2 rounded border flex items-center justify-between gap-2 cursor-pointer text-[11px] ${
                          isActive
                            ? 'bg-[#22262E] border-[#3B82F6]'
                            : 'bg-[#121417] border-[#2A2F38] hover:border-[#3A414E]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-[#E6E9EF] truncate">{clip.name}</div>
                          <div className="text-[10px] text-[#949CAE] font-mono-tabular">
                            {clip.frames.length} fr · {clip.frameRate} fps · {clip.parts.length} partes
                            {selectedMesh?.bones?.length
                              ? ` (${matchedBones} huesos vincul.)`
                              : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            props.onDeleteAnim(clip.id);
                          }}
                          className="p-1 text-[#949CAE] hover:text-red-400 shrink-0"
                          aria-label={`Eliminar animación ${clip.name}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {selectedMesh && (
              <div className="p-2.5 bg-[#15181C] border border-[#2A2F38] rounded space-y-2">
                <div className="text-xs font-medium text-[#E6E9EF]">
                  Topología BMesh (Blender)
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => props.onMeshOperation('weld')}
                    className="py-1.5 px-1.5 bg-[#1B2432] hover:bg-[#243247] border border-[#3B82F6]/40 text-[11px] text-[#93C5FD] rounded"
                    title="Unir vértices duplicados por distancia conservando costuras UV"
                  >
                    Soldar
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onMeshOperation('fillHoles')}
                    className="py-1.5 px-1.5 bg-[#1B2432] hover:bg-[#243247] border border-[#3B82F6]/40 text-[11px] text-[#93C5FD] rounded"
                    title="Detectar bucles abiertos y cerrar huecos en la malla"
                  >
                    Cerrar Huecos
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onMeshOperation('subdivide')}
                    className="py-1.5 px-1.5 bg-[#1B2432] hover:bg-[#243247] border border-[#3B82F6]/40 text-[11px] text-[#93C5FD] rounded"
                    title="Subdivisión Loop 1→4 estanca"
                  >
                    Subdividir
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onMeshOperation('smooth')}
                    className="py-1.5 px-1.5 bg-[#22262E] hover:bg-[#2C313B] text-[11px] text-[#E6E9EF] rounded"
                  >
                    Suavizar
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onMeshOperation('decimate')}
                    className="py-1.5 px-1.5 bg-[#22262E] hover:bg-[#2C313B] text-[11px] text-[#E6E9EF] rounded"
                  >
                    Simplificar
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onMeshOperation('mirrorX')}
                    className="py-1.5 px-1.5 bg-[#22262E] hover:bg-[#2C313B] text-[11px] text-[#E6E9EF] rounded"
                  >
                    Simetría X
                  </button>
                </div>
              </div>
            )}

            <div className="text-xs font-medium text-[#E6E9EF]">Explorador de Objetos 3D</div>
            <div className="space-y-1.5">
              {props.meshes.map((m) => {
                const isSel = m.id === props.selectedMeshId;
                return (
                  <div
                    key={m.id}
                    onClick={() => props.onSelectMesh(m.id)}
                    className={`p-2 rounded border flex items-center justify-between gap-2 cursor-pointer text-xs ${
                      isSel
                        ? 'bg-[#22262E] border-[#3B82F6]'
                        : 'bg-[#15181C] border-[#2A2F38] hover:border-[#3A414E]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[#E6E9EF] truncate">{m.name}</div>
                      <div className="text-[11px] text-[#949CAE] font-mono-tabular">
                        {m.vertices.length} vért · {m.faces.length} car
                        {m.bones && m.bones.length > 0 ? ` · ${m.bones.length} huesos` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          props.onToggleMeshVisible(m.id);
                        }}
                        className="p-1 text-[#949CAE] hover:text-[#E6E9EF]"
                        aria-label="Alternar visibilidad"
                      >
                        {m.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          props.onDuplicateMesh(m.id);
                        }}
                        className="p-1 text-[#949CAE] hover:text-[#E6E9EF]"
                        aria-label="Duplicar malla"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          props.onDeleteMesh(m.id);
                        }}
                        className="p-1 text-[#949CAE] hover:text-red-400"
                        aria-label="Eliminar malla"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {selectedMesh && props.tool === 'vertex' && (
              <div className="p-2.5 bg-[#15181C] border border-[#2A2F38] rounded space-y-2">
                <div className="text-xs font-medium text-[#E6E9EF]">
                  Edición Manual de Vértice
                </div>
                {selectedVertex && props.selectedVertexIndex !== null ? (
                  <div className="space-y-2">
                    <div className="text-[11px] text-[#949CAE] font-mono-tabular">
                      Vértice #{props.selectedVertexIndex}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                        <label key={axis} className="space-y-0.5 text-[11px] text-[#949CAE]">
                          <span>{axis}</span>
                          <input
                            type="number"
                            step={0.05}
                            value={Number(selectedVertex[idx].toFixed(3))}
                            onChange={(e) => {
                              const next: Vec3 = [...selectedVertex] as Vec3;
                              next[idx] = Number(e.target.value) || 0;
                              props.onVertexMove(selectedMesh.id, props.selectedVertexIndex!, next);
                            }}
                            className="w-full bg-[#121417] border border-[#2A2F38] rounded px-1.5 py-1 text-xs font-mono-tabular text-[#E6E9EF]"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#949CAE]">
                    Haz clic en cualquier punto azul del visor 3D para mover ese vértice.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
