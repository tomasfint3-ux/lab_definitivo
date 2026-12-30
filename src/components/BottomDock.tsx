import {
  Bone,
  Camera,
  ChevronDown,
  ChevronUp,
  Grid,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Sliders,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useLabStore, type DockTab } from '../store/useLabStore';
import {
  CAMERA_PRESET_LIST,
  LIGHTING_PRESET_LIST,
  MATERIAL_CATEGORY_LABELS,
  type MaterialCategory,
} from '../utils/constants';

const TABS: { id: DockTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'camera', label: 'Cámara y Phaser', icon: Camera },
  { id: 'lighting', label: 'Iluminación', icon: Sun },
  { id: 'animation', label: 'Animación', icon: Play },
  { id: 'rig', label: 'Expresiones y Rig', icon: Bone },
  { id: 'materials', label: 'Materiales', icon: Palette },
];

const MAT_CATEGORIES: Exclude<MaterialCategory, 'other'>[] = [
  'skin',
  'hair',
  'clothing',
  'glasses',
];

function formatSeconds(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem.toFixed(2)}`;
}

export function BottomDock() {
  const activeTab = useLabStore((s) => s.activeTab);
  const setActiveTab = useLabStore((s) => s.setActiveTab);
  const dockCollapsed = useLabStore((s) => s.dockCollapsed);
  const setDockCollapsed = useLabStore((s) => s.setDockCollapsed);

  const cameraMode = useLabStore((s) => s.cameraMode);
  const setCameraMode = useLabStore((s) => s.setCameraMode);
  const cameraPreset = useLabStore((s) => s.cameraPreset);
  const triggerCameraPreset = useLabStore((s) => s.triggerCameraPreset);
  const showRuler = useLabStore((s) => s.showRuler);
  const setShowRuler = useLabStore((s) => s.setShowRuler);
  const showSpritesheetOverlay = useLabStore((s) => s.showSpritesheetOverlay);
  const setShowSpritesheetOverlay = useLabStore((s) => s.setShowSpritesheetOverlay);

  const lighting = useLabStore((s) => s.lighting);
  const applyLightingPreset = useLabStore((s) => s.applyLightingPreset);
  const updateLighting = useLabStore((s) => s.updateLighting);

  const animationMeta = useLabStore((s) => s.animationMeta);
  const activeClipIndex = useLabStore((s) => s.activeClipIndex);
  const setActiveClipIndex = useLabStore((s) => s.setActiveClipIndex);
  const isPlaying = useLabStore((s) => s.isPlaying);
  const togglePlaying = useLabStore((s) => s.togglePlaying);
  const playbackSpeed = useLabStore((s) => s.playbackSpeed);
  const setPlaybackSpeed = useLabStore((s) => s.setPlaybackSpeed);
  const crossFadeDuration = useLabStore((s) => s.crossFadeDuration);
  const setCrossFadeDuration = useLabStore((s) => s.setCrossFadeDuration);
  const currentTime = useLabStore((s) => s.currentTime);
  const duration = useLabStore((s) => s.duration);
  const requestScrub = useLabStore((s) => s.requestScrub);

  const expressions = useLabStore((s) => s.expressions);
  const updateExpressions = useLabStore((s) => s.updateExpressions);
  const springBones = useLabStore((s) => s.springBones);
  const updateSpringBones = useLabStore((s) => s.updateSpringBones);
  const showSkeleton = useLabStore((s) => s.showSkeleton);
  const setShowSkeleton = useLabStore((s) => s.setShowSkeleton);
  const renderMode = useLabStore((s) => s.renderMode);
  const setRenderMode = useLabStore((s) => s.setRenderMode);
  const breathingEnabled = useLabStore((s) => s.breathingEnabled);
  const setBreathingEnabled = useLabStore((s) => s.setBreathingEnabled);
  const waveTestActive = useLabStore((s) => s.waveTestActive);
  const setWaveTestActive = useLabStore((s) => s.setWaveTestActive);
  const waveArmClearance = useLabStore((s) => s.waveArmClearance);
  const setWaveArmClearance = useLabStore((s) => s.setWaveArmClearance);
  const modelSource = useLabStore((s) => s.modelSource);
  const modelStats = useLabStore((s) => s.modelStats);
  const normalizedTo145 = useLabStore((s) => s.normalizedTo145);
  const setNormalizedTo145 = useLabStore((s) => s.setNormalizedTo145);

  const comparisonLayout = useLabStore((s) => s.comparisonLayout);
  const setComparisonLayout = useLabStore((s) => s.setComparisonLayout);
  const baseBodyStyle = useLabStore((s) => s.baseBodyStyle);
  const setBaseBodyStyle = useLabStore((s) => s.setBaseBodyStyle);
  const showSofiaSuitDetails = useLabStore((s) => s.showSofiaSuitDetails);
  const setShowSofiaSuitDetails = useLabStore((s) => s.setShowSofiaSuitDetails);
  const shortLegsEnabled = useLabStore((s) => s.shortLegsEnabled);
  const setShortLegsEnabled = useLabStore((s) => s.setShortLegsEnabled);
  const attachSofiaHead = useLabStore((s) => s.attachSofiaHead);
  const setAttachSofiaHead = useLabStore((s) => s.setAttachSofiaHead);

  const activeMatCat = useLabStore((s) => s.activeMaterialCategory);
  const setActiveMatCat = useLabStore((s) => s.setActiveMaterialCategory);
  const materialOverrides = useLabStore((s) => s.materialOverrides);
  const updateMaterialOverride = useLabStore((s) => s.updateMaterialOverride);
  const resetMaterialOverrides = useLabStore((s) => s.resetMaterialOverrides);
  const materialEntries = useLabStore((s) => s.materialEntries);
  const manualCategoryMap = useLabStore((s) => s.manualCategoryMap);
  const setManualMaterialCategory = useLabStore((s) => s.setManualMaterialCategory);
  const setLevaOpen = useLabStore((s) => s.setLevaOpen);

  const activeMatParams = materialOverrides[activeMatCat];

  const toggleBtnCls = (active: boolean) =>
    `inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'border-[#e8b0a3]/60 bg-[#e8b0a3]/18 text-[#f4cfc6]'
        : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.09] hover:text-white'
    }`;

  return (
    <div className="fixed bottom-4 left-1/2 z-30 w-[min(980px,96vw)] -translate-x-1/2">
      {/* Collapse / expand handle */}
      <div className="flex justify-center mb-1.5">
        <button
          type="button"
          onClick={() => setDockCollapsed(!dockCollapsed)}
          title="Ocultar o mostrar controles (tecla H)"
          className="inline-flex h-6 items-center gap-1.5 rounded-full border border-white/12 bg-[#161920]/95 px-3 text-[11px] font-medium text-slate-300 transition-colors hover:bg-[#20242e] hover:text-white cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3 w-3 text-[#e8b0a3]" />
              <span>Mostrar controles (H)</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3 text-slate-400" />
              <span>Ocultar (H)</span>
            </>
          )}
        </button>
      </div>

      {!dockCollapsed && (
        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#15181f]/95 shadow-2xl">
          {/* Tab Strip */}
          <div className="dock-scroll flex items-center gap-1 overflow-x-auto border-b border-white/[0.08] px-2 py-1.5">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#e8b0a3] text-[#17151a]'
                      : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Tab Body */}
          <div className="px-4 py-3">
            {/* CAMERA & PHASER */}
            {activeTab === 'camera' && (
              <div className="flex flex-col gap-3">
                {modelSource === 'comparison' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-slate-400 mr-1">Comparativa:</span>
                      {(
                        [
                          ['side_by_side', 'Lado a lado'],
                          ['base_only', 'Solo Base'],
                          ['ref_only', 'Solo Sofía v21'],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setComparisonLayout(id)}
                          className={toggleBtnCls(comparisonLayout === id)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-slate-400 mr-1">Acabado Base:</span>
                      {(
                        [
                          ['sofia_suit', 'Traje Sofía v21'],
                          ['sofia_casual', 'Top blanco / Short'],
                          ['original', 'Original ZIP'],
                        ] as const
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setBaseBodyStyle(id)}
                          className={toggleBtnCls(baseBodyStyle === id)}
                        >
                          {label}
                        </button>
                      ))}
                      {baseBodyStyle === 'sofia_suit' && (
                        <button
                          type="button"
                          onClick={() => setShowSofiaSuitDetails(!showSofiaSuitDetails)}
                          className={toggleBtnCls(showSofiaSuitDetails)}
                        >
                          Costuras v21
                        </button>
                      )}
                      {baseBodyStyle !== 'original' && (
                        <button
                          type="button"
                          onClick={() => setShortLegsEnabled(!shortLegsEnabled)}
                          className={toggleBtnCls(shortLegsEnabled)}
                          title="Alternar entre piernas completamente acortadas (muslos y pantorrillas -14%) y solo pantorrillas acortadas (-14%)"
                        >
                          {shortLegsEnabled ? 'Piernas cortas' : 'Solo pantorrillas'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setAttachSofiaHead(!attachSofiaHead)}
                        className={toggleBtnCls(attachSofiaHead)}
                        title="Acoplar o retirar la cabeza intacta de sofia_v21 sobre el cuello del modelo base"
                      >
                        Cabeza v21
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 rounded-md bg-white/[0.05] p-0.5">
                    <button
                      type="button"
                      onClick={() => setCameraMode('perspective')}
                      className={`h-6 rounded px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                        cameraMode === 'perspective'
                          ? 'bg-white/15 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Perspectiva
                    </button>
                    <button
                      type="button"
                      onClick={() => setCameraMode('orthographic')}
                      className={`h-6 rounded px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                        cameraMode === 'orthographic'
                          ? 'bg-white/15 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Ortográfica
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowRuler(!showRuler)}
                      className={toggleBtnCls(showRuler)}
                    >
                      <Ruler className="h-3.5 w-3.5" />
                      <span>Regla 0–145 cm</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateLighting({ showProportionRings: !lighting.showProportionRings })}
                      className={toggleBtnCls(lighting.showProportionRings)}
                    >
                      <span>Anillos guía</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateLighting({ showGrid: !lighting.showGrid })}
                      className={toggleBtnCls(lighting.showGrid)}
                    >
                      <Grid className="h-3.5 w-3.5" />
                      <span>Rejilla</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSpritesheetOverlay(!showSpritesheetOverlay)}
                      className={toggleBtnCls(showSpritesheetOverlay)}
                    >
                      <span>Overlay Phaser 4×4</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] text-slate-400">Vistas:</span>
                  {CAMERA_PRESET_LIST.map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => triggerCameraPreset(cam.id)}
                      className={`h-7 rounded-md border px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        cameraPreset === cam.id
                          ? 'border-[#e8b0a3]/60 bg-[#e8b0a3]/18 text-[#f4cfc6]'
                          : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.1] hover:text-white'
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* LIGHTING */}
            {activeTab === 'lighting' && (
              <div className="flex flex-col gap-3">
                <div className="dock-scroll flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {LIGHTING_PRESET_LIST.map((p) => {
                    const active = lighting.presetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => applyLightingPreset(p.id)}
                        title={p.subtitle}
                        className={`inline-flex h-8 items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'border-[#e8b0a3]/70 bg-[#e8b0a3]/18 text-white'
                            : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.09] hover:text-white'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-white/25 shrink-0"
                          style={{ backgroundColor: p.swatch }}
                        />
                        <span>{p.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 text-xs text-slate-300">
                      <span>Rim Cabello</span>
                      <input
                        type="range"
                        className="lab-slider w-20"
                        min={0}
                        max={4.5}
                        step={0.05}
                        value={lighting.rimIntensity}
                        onChange={(e) => updateLighting({ rimIntensity: parseFloat(e.target.value) })}
                      />
                      <span className="w-8 font-mono text-[11px] tabular-nums text-slate-400">
                        {lighting.rimIntensity.toFixed(1)}
                      </span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-300">
                      <span>Exposición</span>
                      <input
                        type="range"
                        className="lab-slider w-20"
                        min={0.6}
                        max={1.6}
                        step={0.02}
                        value={lighting.exposure}
                        onChange={(e) => updateLighting({ exposure: parseFloat(e.target.value) })}
                      />
                      <span className="w-8 font-mono text-[11px] tabular-nums text-slate-400">
                        {lighting.exposure.toFixed(2)}
                      </span>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateLighting({ bloomEnabled: !lighting.bloomEnabled })}
                      className={toggleBtnCls(lighting.bloomEnabled)}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Bloom sutil</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateLighting({ aoEnabled: !lighting.aoEnabled })}
                      className={toggleBtnCls(lighting.aoEnabled)}
                    >
                      <span>N8AO</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateLighting({ smaaEnabled: !lighting.smaaEnabled })}
                      className={toggleBtnCls(lighting.smaaEnabled)}
                    >
                      <span>SMAA</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateLighting({ showContactShadows: !lighting.showContactShadows })}
                      className={toggleBtnCls(lighting.showContactShadows)}
                    >
                      <span>Sombra contacto</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ANIMATION */}
            {activeTab === 'animation' && (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlaying}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[#e8b0a3] text-[#17151a] transition-colors hover:bg-[#f0c2b7] cursor-pointer shrink-0"
                    title={isPlaying ? 'Pausar (Espacio)' : 'Reproducir (Espacio)'}
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </button>

                  {animationMeta.length > 0 ? (
                    <select
                      value={activeClipIndex}
                      onChange={(e) => setActiveClipIndex(Number(e.target.value))}
                      className="h-8 rounded-md border border-white/12 bg-[#1d212a] px-2.5 text-xs text-white outline-none focus:border-[#e8b0a3]"
                    >
                      {animationMeta.map((clip) => (
                        <option key={`${clip.source}-${clip.index}`} value={clip.index}>
                          {clip.name} ({clip.duration.toFixed(1)}s)
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-xs text-slate-400">
                      Este modelo no incluye clips embebidos (puedes cargar un .vrma).
                    </span>
                  )}

                  <div className="flex flex-1 min-w-[200px] items-center gap-2 px-2">
                    <span className="font-mono text-[11px] tabular-nums text-slate-400 w-10 text-right">
                      {formatSeconds(currentTime)}
                    </span>
                    <input
                      type="range"
                      className="lab-slider flex-1"
                      min={0}
                      max={Math.max(0.01, duration)}
                      step={0.01}
                      value={Math.min(currentTime, Math.max(0.01, duration))}
                      onChange={(e) => requestScrub(parseFloat(e.target.value))}
                    />
                    <span className="font-mono text-[11px] tabular-nums text-slate-400 w-10">
                      {formatSeconds(duration)}
                    </span>
                  </div>

                  <label className="flex items-center gap-1.5 text-xs text-slate-300 shrink-0">
                    <span>Vel.</span>
                    <input
                      type="range"
                      className="lab-slider w-16"
                      min={0.1}
                      max={2.0}
                      step={0.05}
                      value={playbackSpeed}
                      onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
                    />
                    <span className="w-8 font-mono text-[11px] tabular-nums text-slate-400">
                      {playbackSpeed.toFixed(2)}×
                    </span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <span>CrossFade</span>
                    <input
                      type="range"
                      className="lab-slider w-20"
                      min={0}
                      max={1.0}
                      step={0.05}
                      value={crossFadeDuration}
                      onChange={(e) => setCrossFadeDuration(parseFloat(e.target.value))}
                    />
                    <span className="w-9 font-mono text-[11px] tabular-nums text-slate-400">
                      {crossFadeDuration.toFixed(2)}s
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setBreathingEnabled(!breathingEnabled)}
                    className={toggleBtnCls(breathingEnabled)}
                  >
                    <span>Respiración torso</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWaveTestActive(!waveTestActive)}
                    className={toggleBtnCls(waveTestActive)}
                  >
                    <span>Prueba saludo mano–gafas</span>
                  </button>
                  {waveTestActive && (
                    <label className="flex items-center gap-2 text-xs text-slate-300">
                      <span>Separación brazo</span>
                      <input
                        type="range"
                        className="lab-slider w-20"
                        min={-0.15}
                        max={0.35}
                        step={0.01}
                        value={waveArmClearance}
                        onChange={(e) => setWaveArmClearance(parseFloat(e.target.value))}
                      />
                    </label>
                  )}
                </div>
              </div>
            )}

            {/* EXPRESSIONS, SPRINGBONES & RIG */}
            {activeTab === 'rig' && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {/* Expressions */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Expresiones faciales</span>
                    <button
                      type="button"
                      onClick={() => updateExpressions({ autoBlink: !expressions.autoBlink })}
                      className={`text-[11px] cursor-pointer ${
                        expressions.autoBlink ? 'text-[#e8b0a3]' : 'text-slate-500'
                      }`}
                    >
                      Auto-parpadeo: {expressions.autoBlink ? 'Sí' : 'No'}
                    </button>
                  </div>
                  {(
                    [
                      ['blink', 'Parpadeo'],
                      ['happy', 'Feliz'],
                      ['neutral', 'Neutral'],
                      ['sad', 'Nostalgia'],
                      ['surprised', 'Sorpresa'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center justify-between gap-2 text-xs text-slate-300">
                      <span className="w-16 shrink-0">{label}</span>
                      <input
                        type="range"
                        className="lab-slider flex-1"
                        min={0}
                        max={1}
                        step={0.02}
                        value={expressions[key]}
                        onChange={(e) => updateExpressions({ [key]: parseFloat(e.target.value) })}
                      />
                      <span className="w-7 text-right font-mono text-[10px] tabular-nums text-slate-400">
                        {Math.round(expressions[key] * 100)}
                      </span>
                    </label>
                  ))}
                </div>

                {/* SpringBone / Cabello */}
                <div className="space-y-1.5">
                  <div className="text-[11px] text-slate-400">
                    {modelStats.hasSpringBones
                      ? 'VRMSpringBone (Cabello / Accesorios)'
                      : 'Física secundaria / Viento (Cabello)'}
                  </div>
                  <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
                    <span className="w-16 shrink-0">Rigidez</span>
                    <input
                      type="range"
                      className="lab-slider flex-1"
                      min={0}
                      max={3}
                      step={0.05}
                      value={springBones.stiffness}
                      onChange={(e) => updateSpringBones({ stiffness: parseFloat(e.target.value) })}
                    />
                    <span className="w-7 text-right font-mono text-[10px] tabular-nums text-slate-400">
                      {springBones.stiffness.toFixed(1)}
                    </span>
                  </label>
                  <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
                    <span className="w-16 shrink-0">Arrastre</span>
                    <input
                      type="range"
                      className="lab-slider flex-1"
                      min={0}
                      max={1}
                      step={0.02}
                      value={springBones.dragForce}
                      onChange={(e) => updateSpringBones({ dragForce: parseFloat(e.target.value) })}
                    />
                    <span className="w-7 text-right font-mono text-[10px] tabular-nums text-slate-400">
                      {springBones.dragForce.toFixed(2)}
                    </span>
                  </label>
                  <label className="flex items-center justify-between gap-2 text-xs text-slate-300">
                    <span className="w-16 shrink-0">Viento</span>
                    <input
                      type="range"
                      className="lab-slider flex-1"
                      min={0}
                      max={1.5}
                      step={0.05}
                      value={springBones.windStrength}
                      onChange={(e) => updateSpringBones({ windStrength: parseFloat(e.target.value) })}
                    />
                    <span className="w-7 text-right font-mono text-[10px] tabular-nums text-slate-400">
                      {springBones.windStrength.toFixed(2)}
                    </span>
                  </label>
                </div>

                {/* Rig Diagnostics */}
                <div className="space-y-2">
                  <div className="text-[11px] text-slate-400">Diagnóstico de Rig y Malla</div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowSkeleton(!showSkeleton)}
                      className={toggleBtnCls(showSkeleton)}
                    >
                      <Bone className="h-3.5 w-3.5" />
                      <span>SkeletonHelper</span>
                    </button>
                    {(['pbr', 'wireframe', 'normals'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setRenderMode(m)}
                        className={toggleBtnCls(renderMode === m)}
                      >
                        {m === 'pbr' ? 'PBR' : m === 'wireframe' ? 'Wireframe' : 'Normales'}
                      </button>
                    ))}
                  </div>
                  {modelSource !== 'mannequin' && (
                    <button
                      type="button"
                      onClick={() => setNormalizedTo145(!normalizedTo145)}
                      className={toggleBtnCls(normalizedTo145)}
                    >
                      <span>Normalizar escala a 1.45 m</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* MATERIALS */}
            {activeTab === 'materials' && (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {MAT_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveMatCat(cat)}
                        className={`h-7 rounded-md border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                          activeMatCat === cat
                            ? 'border-[#e8b0a3]/60 bg-[#e8b0a3]/18 text-[#f4cfc6]'
                            : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.09]'
                        }`}
                      >
                        {MATERIAL_CATEGORY_LABELS[cat]}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateMaterialOverride(activeMatCat, { enabled: !activeMatParams.enabled })
                      }
                      className={toggleBtnCls(activeMatParams.enabled)}
                    >
                      <span>{activeMatParams.enabled ? 'Override activo' : 'Material original'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => resetMaterialOverrides(activeMatCat)}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 text-xs text-slate-300 hover:bg-white/[0.09] cursor-pointer"
                      title="Restablecer valores"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLevaOpen(true)}
                      className="inline-flex h-7 items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 text-xs text-slate-200 hover:bg-white/[0.1] cursor-pointer"
                    >
                      <Sliders className="h-3.5 w-3.5" />
                      <span>Abrir Leva</span>
                    </button>
                  </div>
                </div>

                {/* Contextual sliders by human material category */}
                <div className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-3">
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <span className="w-24 shrink-0">Rugosidad</span>
                    <input
                      type="range"
                      className="lab-slider flex-1"
                      min={0.02}
                      max={1}
                      step={0.01}
                      value={activeMatParams.roughness}
                      onChange={(e) =>
                        updateMaterialOverride(activeMatCat, { roughness: parseFloat(e.target.value) })
                      }
                    />
                    <span className="w-8 text-right font-mono text-[11px] tabular-nums text-slate-400">
                      {activeMatParams.roughness.toFixed(2)}
                    </span>
                  </label>

                  {activeMatCat === 'hair' && (
                    <>
                      <label className="flex items-center gap-2 text-xs text-slate-300">
                        <span className="w-24 shrink-0">Anisotropía</span>
                        <input
                          type="range"
                          className="lab-slider flex-1"
                          min={0}
                          max={1}
                          step={0.01}
                          value={activeMatParams.anisotropy}
                          onChange={(e) =>
                            updateMaterialOverride('hair', { anisotropy: parseFloat(e.target.value) })
                          }
                        />
                        <span className="w-8 text-right font-mono text-[11px] tabular-nums text-slate-400">
                          {activeMatParams.anisotropy.toFixed(2)}
                        </span>
                      </label>
                      <label className="flex items-center gap-2 text-xs text-slate-300">
                        <span className="w-24 shrink-0">Especular</span>
                        <input
                          type="range"
                          className="lab-slider flex-1"
                          min={0}
                          max={1}
                          step={0.01}
                          value={activeMatParams.specularIntensity}
                          onChange={(e) =>
                            updateMaterialOverride('hair', {
                              specularIntensity: parseFloat(e.target.value),
                            })
                          }
                        />
                        <span className="w-8 text-right font-mono text-[11px] tabular-nums text-slate-400">
                          {activeMatParams.specularIntensity.toFixed(2)}
                        </span>
                      </label>
                    </>
                  )}

                  {(activeMatCat === 'skin' || activeMatCat === 'clothing') && (
                    <>
                      <label className="flex items-center gap-2 text-xs text-slate-300">
                        <span className="w-24 shrink-0">Sheen textil</span>
                        <input
                          type="range"
                          className="lab-slider flex-1"
                          min={0}
                          max={1}
                          step={0.01}
                          value={activeMatParams.sheen}
                          onChange={(e) =>
                            updateMaterialOverride(activeMatCat, { sheen: parseFloat(e.target.value) })
                          }
                        />
                        <span className="w-8 text-right font-mono text-[11px] tabular-nums text-slate-400">
                          {activeMatParams.sheen.toFixed(2)}
                        </span>
                      </label>
                      <label className="flex items-center gap-2 text-xs text-slate-300">
                        <span className="w-24 shrink-0">Entorno</span>
                        <input
                          type="range"
                          className="lab-slider flex-1"
                          min={0}
                          max={1.5}
                          step={0.02}
                          value={activeMatParams.envMapIntensity}
                          onChange={(e) =>
                            updateMaterialOverride(activeMatCat, {
                              envMapIntensity: parseFloat(e.target.value),
                            })
                          }
                        />
                        <span className="w-8 text-right font-mono text-[11px] tabular-nums text-slate-400">
                          {activeMatParams.envMapIntensity.toFixed(2)}
                        </span>
                      </label>
                    </>
                  )}

                  {activeMatCat === 'glasses' && (
                    <>
                      <label className="flex items-center gap-2 text-xs text-slate-300">
                        <span className="w-24 shrink-0">Transmisión</span>
                        <input
                          type="range"
                          className="lab-slider flex-1"
                          min={0}
                          max={1}
                          step={0.01}
                          value={activeMatParams.transmission}
                          onChange={(e) =>
                            updateMaterialOverride('glasses', {
                              transmission: parseFloat(e.target.value),
                            })
                          }
                        />
                        <span className="w-8 text-right font-mono text-[11px] tabular-nums text-slate-400">
                          {activeMatParams.transmission.toFixed(2)}
                        </span>
                      </label>
                      <label className="flex items-center gap-2 text-xs text-slate-300">
                        <span className="w-24 shrink-0">Refracción (IOR)</span>
                        <input
                          type="range"
                          className="lab-slider flex-1"
                          min={1.0}
                          max={2.0}
                          step={0.01}
                          value={activeMatParams.ior}
                          onChange={(e) =>
                            updateMaterialOverride('glasses', { ior: parseFloat(e.target.value) })
                          }
                        />
                        <span className="w-8 text-right font-mono text-[11px] tabular-nums text-slate-400">
                          {activeMatParams.ior.toFixed(2)}
                        </span>
                      </label>
                    </>
                  )}
                </div>

                {/* Manual mesh-to-category mapping for uploaded GLB/VRM */}
                {materialEntries.length > 0 && (
                  <div className="dock-scroll flex items-center gap-2 overflow-x-auto border-t border-white/[0.06] pt-2">
                    <span className="text-[11px] text-slate-400 shrink-0">Asignar mallas:</span>
                    {materialEntries.slice(0, 12).map((entry) => {
                      const selected = manualCategoryMap[entry.uuid] ?? entry.autoCategory;
                      return (
                        <div
                          key={entry.uuid}
                          className="flex items-center gap-1.5 rounded border border-white/[0.08] bg-white/[0.03] px-2 py-1 shrink-0"
                        >
                          <span className="max-w-[96px] truncate text-[11px] text-slate-300" title={entry.name}>
                            {entry.name}
                          </span>
                          <select
                            value={selected}
                            onChange={(e) =>
                              setManualMaterialCategory(
                                entry.uuid,
                                e.target.value as MaterialCategory,
                              )
                            }
                            className="bg-[#1b1f28] text-[10px] text-[#e8b0a3] rounded px-1 py-0.5 outline-none"
                          >
                            {(['skin', 'hair', 'clothing', 'glasses', 'other'] as MaterialCategory[]).map(
                              (c) => (
                                <option key={c} value={c}>
                                  {MATERIAL_CATEGORY_LABELS[c]}
                                </option>
                              ),
                            )}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
