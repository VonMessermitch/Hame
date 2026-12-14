import {useEffect, useRef, useState} from 'react';
import {AlertTriangle, Download, ImagePlus, Layers, RotateCcw, Sliders, Sparkles} from 'lucide-react';
import {getLodSummary} from '../engine/lodEngine';
import {
  HARDWARE_PROFILES,
  type EditableMesh,
  type HardwareProfile,
  type LodDisplayMode,
  type MeasurementUnit,
  type ReconstructionRecipe,
  type ReferenceImage,
  type TargetDimensions,
  type TexturedGenerationStyle,
  type UVProjectionType,
  type Vec3,
} from '../types/studio';

interface RightPanelProps {
  profile: HardwareProfile;
  unit: MeasurementUnit;
  targetDimensions: TargetDimensions;
  selectedMesh: EditableMesh | null;
  references: ReferenceImage[];
  selectedRef: ReferenceImage | null;
  estimatedRamMB: number;
  totalTriangles: number;
  totalVertices: number;
  hasRecoverySnapshot: boolean;
  onChangeUnit: (u: MeasurementUnit) => void;
  onChangeDimensions: (dims: TargetDimensions) => void;
  onApplyDimensionsToMesh: () => void;
  onUpdateMeshTransform: (pos: Vec3, rot: Vec3, scale: Vec3) => void;
  onUpdateMaterial: (patch: {
    color?: string;
    roughness?: number;
    metalness?: number;
    uvProjection?: UVProjectionType;
    textureDataUrl?: string;
    textureName?: string;
    normalScale?: number;
    aoStrength?: number;
  }) => void;
  onUpdateCreaseAngle: (angleDeg: number) => void;
  onRebuildFromRecipe: (patch: Partial<ReconstructionRecipe>) => void;
  onRestoreRecovery: () => void;
  onImportTextureFile: (file: File) => void;
  lodDisplayMode: LodDisplayMode;
  onChangeLodDisplayMode: (mode: LodDisplayMode) => void;
  onRegenerateLods: () => void;
  onExportLodPackZip: () => void;
}

export function RightPanel({
  profile,
  unit,
  targetDimensions,
  selectedMesh,
  references,
  selectedRef,
  estimatedRamMB,
  totalTriangles,
  totalVertices,
  hasRecoverySnapshot,
  onChangeUnit,
  onChangeDimensions,
  onApplyDimensionsToMesh,
  onUpdateMeshTransform,
  onUpdateMaterial,
  onUpdateCreaseAngle,
  onRebuildFromRecipe,
  onRestoreRecovery,
  onImportTextureFile,
  lodDisplayMode,
  onChangeLodDisplayMode,
  onRegenerateLods,
  onExportLodPackZip,
}: RightPanelProps) {
  const texFileRef = useRef<HTMLInputElement | null>(null);
  const [recipeDraft, setRecipeDraft] = useState<ReconstructionRecipe | null>(
    selectedMesh?.reconstructionRecipe ?? null,
  );

  useEffect(() => {
    setRecipeDraft(selectedMesh?.reconstructionRecipe ?? null);
  }, [selectedMesh?.id, selectedMesh?.reconstructionRecipe]);

  const cfg = HARDWARE_PROFILES[profile];
  const highMemoryWarning =
    profile === 'DETALLADO' ||
    estimatedRamMB > cfg.memoryWarningMB ||
    totalTriangles > cfg.triangleBudget;

  return (
    <aside className="w-full lg:w-[300px] h-full shrink-0 bg-[#1A1D22] border-l border-[#2A2F38] overflow-y-auto p-3 space-y-4">
      {/* Sección 1: Medidas aproximadas y escala física */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xs font-semibold text-[#E6E9EF]">
            Medidas Aproximadas
          </h3>
          <select
            value={unit}
            onChange={(e) => onChangeUnit(e.target.value as MeasurementUnit)}
            aria-label="Unidad de medida"
            className="bg-[#121417] border border-[#2A2F38] rounded px-1.5 py-0.5 text-[11px] font-mono-tabular text-[#E6E9EF]"
          >
            <option value="mm">mm</option>
            <option value="cm">cm</option>
            <option value="m">m</option>
          </select>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <label className="space-y-0.5 text-[11px] text-[#949CAE]">
            <span>Ancho ({unit})</span>
            <input
              type="number"
              min={1}
              step={1}
              value={targetDimensions.width}
              onChange={(e) =>
                onChangeDimensions({
                  ...targetDimensions,
                  width: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-full bg-[#121417] border border-[#2A2F38] rounded px-2 py-1 text-xs font-mono-tabular text-[#E6E9EF]"
            />
          </label>
          <label className="space-y-0.5 text-[11px] text-[#949CAE]">
            <span>Alto ({unit})</span>
            <input
              type="number"
              min={1}
              step={1}
              value={targetDimensions.height}
              onChange={(e) =>
                onChangeDimensions({
                  ...targetDimensions,
                  height: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-full bg-[#121417] border border-[#2A2F38] rounded px-2 py-1 text-xs font-mono-tabular text-[#E6E9EF]"
            />
          </label>
          <label className="space-y-0.5 text-[11px] text-[#949CAE]">
            <span>Prof. ({unit})</span>
            <input
              type="number"
              min={1}
              step={1}
              value={targetDimensions.depth}
              onChange={(e) =>
                onChangeDimensions({
                  ...targetDimensions,
                  depth: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-full bg-[#121417] border border-[#2A2F38] rounded px-2 py-1 text-xs font-mono-tabular text-[#E6E9EF]"
            />
          </label>
        </div>

        <button
          type="button"
          disabled={!selectedMesh}
          onClick={onApplyDimensionsToMesh}
          className="w-full py-1.5 px-2.5 bg-[#22262E] hover:bg-[#2C313B] disabled:opacity-40 text-xs text-[#E6E9EF] border border-[#2A2F38] rounded transition-colors"
        >
          Ajustar malla a estas medidas
        </button>
      </section>

      {/* Sección 2: Propiedades de Malla y Transformación */}
      <section className="space-y-2.5 pt-3 border-t border-[#2A2F38]">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xs font-semibold text-[#E6E9EF]">
            Propiedades de Geometría
          </h3>
          {selectedMesh && (
            <span className="text-[11px] text-[#949CAE] truncate max-w-[130px]">
              {selectedMesh.name}
            </span>
          )}
        </div>

        {selectedMesh ? (
          <div className="space-y-2">
            <div className="bg-[#15181C] border border-[#2A2F38] rounded p-2 text-[11px] space-y-1 font-mono-tabular">
              <div className="flex justify-between">
                <span className="text-[#949CAE]">
                  Vértices: <strong className="text-[#E6E9EF]">{selectedMesh.vertices.length}</strong>
                </span>
                <span className="text-[#949CAE]">
                  Triángulos: <strong className="text-[#E6E9EF]">{selectedMesh.faces.length}</strong>
                </span>
              </div>
              {selectedMesh.sourceFormat && (
                <div className="text-[10px] text-[#93C5FD]">
                  Formato: {selectedMesh.sourceFormat}
                  {selectedMesh.bones && selectedMesh.bones.length > 0
                    ? ` · ${selectedMesh.bones.length} huesos`
                    : ''}
                </div>
              )}
              <div className="text-[10px] text-[#949CAE]">
                Densidad: {selectedMesh.faces.length <= 3500 ? 'Óptima CoH1 / CoD1 / MoHAA / DAO' : 'Alta (simplificable)'}
              </div>
              {selectedMesh.autoCalibratedInfo && (
                <div className="text-[10px] text-[#93C5FD] pt-0.5 border-t border-[#2A2F38]">
                  {selectedMesh.autoCalibratedInfo.profileSummary}
                </div>
              )}
            </div>

            {/* Niveles de Detalle OpenGL 1.1 (LOD0 / LOD1 / LOD2) */}
            {(() => {
              const lodInfo = getLodSummary(selectedMesh);
              return (
                <div className="bg-[#15181C] border border-[#2A2F38] rounded p-2 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#E6E9EF] flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-[#3B82F6]" />
                      LOD0 / LOD1 / LOD2 (OpenGL 1.1)
                    </span>
                    <button
                      type="button"
                      onClick={onRegenerateLods}
                      className="text-[10px] text-[#93C5FD] hover:underline"
                    >
                      Regenerar
                    </button>
                  </div>

                  <div className="space-y-1 text-[10px] font-mono-tabular">
                    <div className="flex justify-between text-[#E6E9EF]">
                      <span>LOD0 (0–3.2 m)</span>
                      <span>
                        {lodInfo.lod0.tris} tri · {lodInfo.lod0.verts} v
                      </span>
                    </div>
                    <div className="flex justify-between text-[#949CAE]">
                      <span>LOD1 (3.2–5.6 m)</span>
                      <span>
                        {lodInfo.lod1
                          ? `${lodInfo.lod1.tris} tri (-${lodInfo.lod1.reductionPct}%)`
                          : 'Sin generar'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#949CAE]">
                      <span>LOD2 (&gt;5.6 m · Atom)</span>
                      <span>
                        {lodInfo.lod2
                          ? `${lodInfo.lod2.tris} tri (-${lodInfo.lod2.reductionPct}%)`
                          : 'Sin generar'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    {(['AUTO', 'LOD0', 'LOD1', 'LOD2'] as LodDisplayMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onChangeLodDisplayMode(mode)}
                        className={`py-1 rounded text-[10px] font-mono-tabular border ${
                          lodDisplayMode === mode
                            ? 'bg-[#3B82F6] border-[#3B82F6] text-white font-medium'
                            : 'bg-[#121417] border-[#2A2F38] text-[#949CAE] hover:text-[#E6E9EF]'
                        }`}
                      >
                        {mode === 'AUTO' ? 'Auto' : mode}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={onExportLodPackZip}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 bg-[#1B2432] hover:bg-[#243247] border border-[#3B82F6]/50 rounded text-[11px] font-medium text-[#93C5FD]"
                  >
                    <Download className="w-3 h-3" />
                    Exportar Pack LOD0/1/2 (.zip)
                  </button>
                </div>
              );
            })()}

            <div className="space-y-1">
              <div className="text-[11px] text-[#949CAE]">Posición (X · Y · Z)</div>
              <div className="grid grid-cols-3 gap-1">
                {[0, 1, 2].map((idx) => (
                  <input
                    key={`pos-${idx}`}
                    type="number"
                    step={0.1}
                    value={selectedMesh.position[idx]}
                    onChange={(e) => {
                      const nextPos: Vec3 = [...selectedMesh.position] as Vec3;
                      nextPos[idx] = Number(e.target.value) || 0;
                      onUpdateMeshTransform(nextPos, selectedMesh.rotation, selectedMesh.scale);
                    }}
                    className="bg-[#121417] border border-[#2A2F38] rounded px-1.5 py-1 text-xs font-mono-tabular text-[#E6E9EF]"
                  />
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[11px] text-[#949CAE]">Escala (X · Y · Z)</div>
              <div className="grid grid-cols-3 gap-1">
                {[0, 1, 2].map((idx) => (
                  <input
                    key={`scl-${idx}`}
                    type="number"
                    step={0.1}
                    min={0.05}
                    value={selectedMesh.scale[idx]}
                    onChange={(e) => {
                      const nextScale: Vec3 = [...selectedMesh.scale] as Vec3;
                      nextScale[idx] = Math.max(0.05, Number(e.target.value) || 1);
                      onUpdateMeshTransform(selectedMesh.position, selectedMesh.rotation, nextScale);
                    }}
                    className="bg-[#121417] border border-[#2A2F38] rounded px-1.5 py-1 text-xs font-mono-tabular text-[#E6E9EF]"
                  />
                ))}
              </div>
            </div>

            {/* Suavizado Hard/Soft Edges estilo Autodesk Maya */}
            <div className="bg-[#15181C] border border-[#2A2F38] rounded p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#949CAE]">Aristas Duras/Suaves (Maya)</span>
                <span className="font-mono-tabular text-[#E6E9EF]">
                  {Math.round(selectedMesh.creaseAngleDeg ?? 180)}°
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={180}
                step={1}
                value={selectedMesh.creaseAngleDeg ?? 180}
                onChange={(e) => onUpdateCreaseAngle(Number(e.target.value))}
                className="w-full"
              />
              <div className="grid grid-cols-3 gap-1">
                {[
                  {label: 'Duro 35°', deg: 35},
                  {label: 'Auto 68°', deg: 68},
                  {label: 'Suave 180°', deg: 180},
                ].map((preset) => (
                  <button
                    key={preset.deg}
                    type="button"
                    onClick={() => onUpdateCreaseAngle(preset.deg)}
                    className={`py-1 rounded text-[10px] font-mono-tabular border ${
                      Math.round(selectedMesh.creaseAngleDeg ?? 180) === preset.deg
                        ? 'bg-[#3B82F6] border-[#3B82F6] text-white font-medium'
                        : 'bg-[#121417] border-[#2A2F38] text-[#949CAE] hover:text-[#E6E9EF]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#949CAE]">Selecciona un objeto en el visor o en Escena.</p>
        )}
      </section>

      {/* Pila No Destructiva (Historial editable estilo Maya / Tripo) */}
      {selectedMesh && recipeDraft && (
        <section className="space-y-2 pt-3 border-t border-[#2A2F38]">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-semibold text-[#E6E9EF] flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[#3B82F6]" />
              Pila No Destructiva
            </h3>
            <span className="text-[10px] font-mono-tabular text-[#93C5FD]">
              {recipeDraft.sourceMode === '4caras' ? '4 Caras' : '1 Imagen'}
              {recipeDraft.autoRigged ? ' · Rig' : ''}
            </span>
          </div>

          <div className="bg-[#15181C] border border-[#2A2F38] rounded p-2 space-y-2 text-[11px]">
            {recipeDraft.sourceMode === '1imagen' && (
              <label className="block space-y-1">
                <span className="text-[#949CAE]">Algoritmo de volumen</span>
                <select
                  value={recipeDraft.style}
                  onChange={(e) =>
                    setRecipeDraft({
                      ...recipeDraft,
                      style: e.target.value as TexturedGenerationStyle,
                    })
                  }
                  className="w-full bg-[#121417] border border-[#2A2F38] rounded px-2 py-1 text-xs text-[#E6E9EF]"
                >
                  <option value="tripo_volumetric">Tripo Volumétrico 3D (SDF)</option>
                  <option value="cod1_parts">CoD1 Partes 3D</option>
                  <option value="cod1_hard">CoD1 Biselado</option>
                  <option value="coh1_prop">CoH1 / MoHAA</option>
                  <option value="dao_organic">DAO Orgánico</option>
                  <option value="lathe_360">Revolución 360°</option>
                  <option value="trellis_ovoxel">TRELLIS O-Voxel</option>
                </select>
              </label>
            )}

            <div className="space-y-0.5">
              <div className="flex justify-between">
                <span className="text-[#949CAE]">Umbral máscara</span>
                <span className="font-mono-tabular text-[#E6E9EF]">{recipeDraft.threshold}</span>
              </div>
              <input
                type="range"
                min={15}
                max={120}
                value={recipeDraft.threshold}
                onChange={(e) =>
                  setRecipeDraft({
                    ...recipeDraft,
                    autoParams: false,
                    threshold: Number(e.target.value),
                  })
                }
                className="w-full"
              />
            </div>

            {recipeDraft.sourceMode === '1imagen' && (
              <div className="space-y-0.5">
                <div className="flex justify-between">
                  <span className="text-[#949CAE]">Profundidad Z</span>
                  <span className="font-mono-tabular text-[#E6E9EF]">
                    {recipeDraft.depthFactor.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1.4}
                  step={0.05}
                  value={recipeDraft.depthFactor}
                  onChange={(e) =>
                    setRecipeDraft({
                      ...recipeDraft,
                      autoParams: false,
                      depthFactor: Number(e.target.value),
                    })
                  }
                  className="w-full"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-[#949CAE]">Cavidad AO</span>
                  <span className="font-mono-tabular text-[#E6E9EF]">
                    {(recipeDraft.aoStrength ?? 0.18).toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.5}
                  step={0.02}
                  value={recipeDraft.aoStrength ?? 0.18}
                  onChange={(e) =>
                    setRecipeDraft({...recipeDraft, aoStrength: Number(e.target.value)})
                  }
                  className="w-full"
                />
              </label>

              <label className="space-y-0.5">
                <div className="flex justify-between text-[10px]">
                  <span className="text-[#949CAE]">Relieve Normal</span>
                  <span className="font-mono-tabular text-[#E6E9EF]">
                    {(recipeDraft.normalStrength ?? 2.0).toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={4.0}
                  step={0.2}
                  value={recipeDraft.normalStrength ?? 2.0}
                  onChange={(e) =>
                    setRecipeDraft({...recipeDraft, normalStrength: Number(e.target.value)})
                  }
                  className="w-full"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => onRebuildFromRecipe(recipeDraft)}
              className="w-full py-1.5 px-2.5 bg-[#1B2432] hover:bg-[#243247] border border-[#3B82F6]/60 text-[#93C5FD] text-[11px] font-medium rounded transition-colors"
            >
              Reconstruir sin perder Rig / Transform
            </button>
          </div>
        </section>
      )}

      {/* Sección 3: Materiales, Mapeo UV y Textura Fotográfica */}
      {selectedMesh && (
        <section className="space-y-2.5 pt-3 border-t border-[#2A2F38]">
          <h3 className="font-display text-xs font-semibold text-[#E6E9EF]">
            Materiales y Mapeo UV
          </h3>

          <div className="flex items-center justify-between text-xs">
            <span className="text-[#949CAE]">Color base</span>
            <div className="flex items-center gap-2">
              <span className="font-mono-tabular text-[11px] text-[#E6E9EF]">
                {selectedMesh.material.color}
              </span>
              <input
                type="color"
                value={selectedMesh.material.color}
                onChange={(e) => onUpdateMaterial({color: e.target.value})}
                className="w-7 h-6 bg-transparent border border-[#2A2F38] rounded cursor-pointer"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#949CAE]">Rugosidad</span>
              <span className="font-mono-tabular text-[#E6E9EF]">
                {selectedMesh.material.roughness.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={selectedMesh.material.roughness}
              onChange={(e) => onUpdateMaterial({roughness: Number(e.target.value)})}
              className="w-full"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-[#949CAE]">Metalicidad</span>
              <span className="font-mono-tabular text-[#E6E9EF]">
                {selectedMesh.material.metalness.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={selectedMesh.material.metalness}
              onChange={(e) => onUpdateMaterial({metalness: Number(e.target.value)})}
              className="w-full"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-[#949CAE]" htmlFor="uv-proj-select">
              Proyección UV básica
            </label>
            <select
              id="uv-proj-select"
              value={selectedMesh.material.uvProjection}
              onChange={(e) => onUpdateMaterial({uvProjection: e.target.value as UVProjectionType})}
              className="w-full bg-[#121417] border border-[#2A2F38] rounded px-2 py-1.5 text-xs text-[#E6E9EF]"
            >
              <option value="cubic">Cúbica (Caja)</option>
              <option value="planar">Planar (Frontal)</option>
              <option value="cylindrical">Cilíndrica (360°)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] text-[#949CAE]" htmlFor="mesh-tex-select">
              Textura difusa aplicada
            </label>
            <select
              id="mesh-tex-select"
              value={selectedMesh.material.textureName ?? ''}
              onChange={(e) => {
                if (e.target.value === selectedMesh.material.textureName) return;
                const chosen = references.find((r) => r.name === e.target.value);
                if (chosen) {
                  onUpdateMaterial({textureDataUrl: chosen.dataUrl, textureName: chosen.name});
                } else {
                  onUpdateMaterial({textureDataUrl: undefined, textureName: undefined});
                }
              }}
              className="w-full bg-[#121417] border border-[#2A2F38] rounded px-2 py-1.5 text-xs text-[#E6E9EF]"
            >
              <option value="">Sin textura (solo color sólido)</option>
              {selectedMesh.material.textureName &&
                !references.some((r) => r.name === selectedMesh.material.textureName) && (
                  <option value={selectedMesh.material.textureName}>
                    {selectedMesh.material.textureName} (Horneada)
                  </option>
                )}
              {references.map((r) => (
                <option key={r.id} value={r.name}>
                  {r.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => texFileRef.current?.click()}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 bg-[#15181C] hover:bg-[#22262E] border border-[#2A2F38] rounded text-[11px] text-[#E6E9EF]"
            >
              <ImagePlus className="w-3.5 h-3.5 text-[#3B82F6]" />
              Cargar textura (PNG / DDS / TGA)
            </button>
            <input
              ref={texFileRef}
              type="file"
              accept=".png,.dds,.tga,.jpg,.jpeg,.bmp,.webp,image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportTextureFile(file);
                e.target.value = '';
              }}
            />

            {selectedMesh.material.textureDataUrl && (
              <div className="flex items-center gap-2 p-2 bg-[#121417] border border-[#2A2F38] rounded">
                <img
                  src={selectedMesh.material.textureDataUrl}
                  alt="Textura difusa horneada"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 object-cover rounded border border-[#2A2F38] shrink-0"
                />
                {selectedMesh.material.normalTextureDataUrl && (
                  <img
                    src={selectedMesh.material.normalTextureDataUrl}
                    alt="Mapa normal en espacio tangente"
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 object-cover rounded border border-[#3B82F6]/50 shrink-0"
                    title="Normal Map tangente (Meshy)"
                  />
                )}
                <div className="min-w-0 text-[11px]">
                  <div className="text-[#E6E9EF] truncate">
                    {selectedMesh.material.textureName || 'Textura horneada'}
                  </div>
                  <div className="text-[#949CAE]">
                    {selectedMesh.material.normalTextureDataUrl
                      ? 'Difusa AO + Normal Map'
                      : 'Difusa UV con oclusión'}
                  </div>
                </div>
              </div>
            )}

            {selectedMesh.material.normalTextureDataUrl && (
              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#949CAE]">Intensidad Mapa Normal (Meshy)</span>
                  <span className="font-mono-tabular text-[#E6E9EF]">
                    {(selectedMesh.material.normalScale ?? 0.85).toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={2}
                  step={0.05}
                  value={selectedMesh.material.normalScale ?? 0.85}
                  onChange={(e) => onUpdateMaterial({normalScale: Number(e.target.value)})}
                  className="w-full"
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Sección 4: Perfil de Hardware, RAM y Recuperación */}
      <section className="space-y-2.5 pt-3 border-t border-[#2A2F38]">
        <h3 className="font-display text-xs font-semibold text-[#E6E9EF]">
          Optimización y Memoria (2 GB RAM)
        </h3>

        <div className="bg-[#15181C] border border-[#2A2F38] rounded p-2.5 space-y-1.5 text-[11px]">
          <div className="flex justify-between">
            <span className="text-[#949CAE]">Perfil activo</span>
            <span className="font-medium text-[#E6E9EF]">{cfg.label}</span>
          </div>
          <div className="flex justify-between font-mono-tabular">
            <span className="text-[#949CAE]">RAM estimada escena</span>
            <span className="text-[#E6E9EF]">
              {estimatedRamMB} MB / {cfg.memoryWarningMB} MB
            </span>
          </div>
          <div className="flex justify-between font-mono-tabular">
            <span className="text-[#949CAE]">Total polígonos</span>
            <span className="text-[#E6E9EF]">
              {totalTriangles} / {cfg.triangleBudget} ({totalVertices} vért.)
            </span>
          </div>
        </div>

        {highMemoryWarning && (
          <div className="p-2.5 bg-[#D97706]/10 border border-[#D97706]/50 rounded text-[11px] text-[#FCD34D] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F59E0B]" />
            <span>
              Advertencia de memoria: en Atom N2600 (2 GB RAM) se recomienda usar el perfil Ultraligero o simplificar polígonos.
            </span>
          </div>
        )}

        {hasRecoverySnapshot && (
          <button
            type="button"
            onClick={onRestoreRecovery}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 bg-[#15181C] hover:bg-[#22262E] border border-[#2A2F38] rounded text-xs text-[#E6E9EF]"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#949CAE]" />
            Recuperar último autoguardado
          </button>
        )}
      </section>

    </aside>
  );
}
