import { create } from 'zustand';
import type * as THREE from 'three';
import type { VRM } from '@pixiv/three-vrm';
import {
  DEFAULT_MATERIAL_OVERRIDES,
  LIGHTING_PRESETS,
  SOFIA_HEIGHT_M,
  type CameraPresetId,
  type LightingPresetId,
  type MaterialCategory,
  type MaterialEntry,
  type MaterialOverrideParams,
} from '../utils/constants';

export type ModelSourceType = 'mannequin' | 'comparison' | 'glb' | 'gltf' | 'vrm';
export type ComparisonLayout = 'side_by_side' | 'base_only' | 'ref_only';
export type BaseBodyStyle = 'sofia_suit' | 'sofia_casual' | 'original';
export type RenderMode = 'pbr' | 'wireframe' | 'normals';
export type CameraMode = 'perspective' | 'orthographic';
export type DockTab = 'camera' | 'lighting' | 'animation' | 'rig' | 'materials';

export interface ExpressionState {
  blink: number;
  happy: number;
  neutral: number;
  sad: number;
  surprised: number;
  autoBlink: boolean;
}

export interface SpringBoneState {
  stiffness: number;
  dragForce: number;
  gravityPower: number;
  windStrength: number;
  windDirectionDeg: number;
}

export interface LightingSettings {
  presetId: LightingPresetId;
  keyColor: string;
  keyIntensity: number;
  fillColor: string;
  fillIntensity: number;
  rimColor: string;
  rimIntensity: number;
  envIntensity: number;
  exposure: number;
  aoEnabled: boolean;
  aoIntensity: number;
  bloomEnabled: boolean;
  bloomIntensity: number;
  bloomThreshold: number;
  smaaEnabled: boolean;
  showContactShadows: boolean;
  showGrid: boolean;
  showProportionRings: boolean;
}

export interface AnimationClipMeta {
  index: number;
  name: string;
  duration: number;
  source: 'embedded' | 'vrma' | 'procedural';
}

export interface ModelStats {
  heightM: number;
  widthM: number;
  depthM: number;
  groundOffsetY: number;
  meshCount: number;
  boneCount: number;
  vertexCount: number;
  triangleCount: number;
  hasSpringBones: boolean;
  hasExpressions: boolean;
  vrmVersion?: string;
}

export interface LabToast {
  id: number;
  message: string;
  kind: 'info' | 'success' | 'error';
}

interface LabStoreState {
  // Model state
  modelSource: ModelSourceType;
  modelFileName: string;
  loadedObject: THREE.Object3D | null;
  loadedVrm: VRM | null;
  loadedAnimations: THREE.AnimationClip[];
  animationMeta: AnimationClipMeta[];
  modelStats: ModelStats;
  modelRevision: number;
  normalizedTo145: boolean;
  isLoading: boolean;
  loadingMessage: string;
  loadError: string | null;

  // Materials
  materialEntries: MaterialEntry[];
  manualCategoryMap: Record<string, MaterialCategory>;
  materialOverrides: Record<Exclude<MaterialCategory, 'other'>, MaterialOverrideParams>;
  activeMaterialCategory: Exclude<MaterialCategory, 'other'>;

  // Lighting & Post
  lighting: LightingSettings;

  // Animation
  activeClipIndex: number;
  isPlaying: boolean;
  playbackSpeed: number;
  crossFadeDuration: number;
  currentTime: number;
  duration: number;
  scrubTarget: number | null;
  scrubVersion: number;

  // Expressions & SpringBones
  expressions: ExpressionState;
  springBones: SpringBoneState;

  // Rig & Anti-clipping
  showSkeleton: boolean;
  renderMode: RenderMode;
  breathingEnabled: boolean;
  waveTestActive: boolean;
  waveArmClearance: number;

  // Camera & Phaser Bridge
  cameraMode: CameraMode;
  cameraPreset: CameraPresetId;
  cameraRequestId: number;
  showRuler: boolean;
  showSpritesheetOverlay: boolean;
  exportTransparentRequestId: number;
  exportWithOverlay: boolean;

  // Sofia v21 Reference vs Base Body Comparison
  comparisonLayout: ComparisonLayout;
  baseBodyStyle: BaseBodyStyle;
  showSofiaSuitDetails: boolean;
  shortLegsEnabled: boolean;
  attachSofiaHead: boolean;

  // UI state
  activeTab: DockTab;
  dockCollapsed: boolean;
  levaOpen: boolean;
  isDraggingFile: boolean;
  toast: LabToast | null;
  rulerProjection: {
    topY: number;
    bottomY: number;
    centerX: number;
    visible: boolean;
    heightPx: number;
    pixelRatio: number;
  };

  // Actions
  setLoading: (loading: boolean, message?: string) => void;
  setLoadError: (error: string | null) => void;
  setModelLoaded: (payload: {
    source: ModelSourceType;
    fileName: string;
    object: THREE.Object3D | null;
    vrm: VRM | null;
    animations: THREE.AnimationClip[];
    stats: ModelStats;
    materials: MaterialEntry[];
  }) => void;
  resetToMannequin: () => void;
  appendExternalClips: (clips: THREE.AnimationClip[], sourceLabel?: string) => void;
  setAnimationMeta: (meta: AnimationClipMeta[]) => void;
  setNormalizedTo145: (enabled: boolean) => void;

  setManualMaterialCategory: (uuid: string, category: MaterialCategory) => void;
  updateMaterialOverride: (
    category: Exclude<MaterialCategory, 'other'>,
    patch: Partial<MaterialOverrideParams>,
  ) => void;
  resetMaterialOverrides: (category?: Exclude<MaterialCategory, 'other'>) => void;
  setActiveMaterialCategory: (category: Exclude<MaterialCategory, 'other'>) => void;

  applyLightingPreset: (presetId: LightingPresetId) => void;
  updateLighting: (patch: Partial<LightingSettings>) => void;

  setActiveClipIndex: (index: number) => void;
  setIsPlaying: (playing: boolean) => void;
  togglePlaying: () => void;
  setPlaybackSpeed: (speed: number) => void;
  setCrossFadeDuration: (seconds: number) => void;
  setPlaybackProgress: (currentTime: number, duration: number) => void;
  requestScrub: (time: number) => void;
  clearScrub: () => void;

  updateExpressions: (patch: Partial<ExpressionState>) => void;
  updateSpringBones: (patch: Partial<SpringBoneState>) => void;

  setShowSkeleton: (show: boolean) => void;
  setRenderMode: (mode: RenderMode) => void;
  setBreathingEnabled: (enabled: boolean) => void;
  setWaveTestActive: (active: boolean) => void;
  setWaveArmClearance: (clearance: number) => void;

  setCameraMode: (mode: CameraMode) => void;
  triggerCameraPreset: (preset: CameraPresetId) => void;
  setShowRuler: (show: boolean) => void;
  setShowSpritesheetOverlay: (show: boolean) => void;
  requestExportPng: (withOverlay?: boolean) => void;

  setComparisonLayout: (layout: ComparisonLayout) => void;
  setBaseBodyStyle: (style: BaseBodyStyle) => void;
  setShowSofiaSuitDetails: (enabled: boolean) => void;
  setShortLegsEnabled: (enabled: boolean) => void;
  setAttachSofiaHead: (enabled: boolean) => void;
  enterComparisonMode: () => void;

  setActiveTab: (tab: DockTab) => void;
  setDockCollapsed: (collapsed: boolean) => void;
  setLevaOpen: (open: boolean) => void;
  setIsDraggingFile: (dragging: boolean) => void;
  showToast: (message: string, kind?: LabToast['kind']) => void;
  clearToast: () => void;
  setRulerProjection: (proj: LabStoreState['rulerProjection']) => void;
}

const initialPreset = LIGHTING_PRESETS.neutral;

export const DEFAULT_MANNEQUIN_STATS: ModelStats = {
  heightM: SOFIA_HEIGHT_M,
  widthM: 0.44,
  depthM: 0.28,
  groundOffsetY: 0,
  meshCount: 28,
  boneCount: 19,
  vertexCount: 0,
  triangleCount: 0,
  hasSpringBones: false,
  hasExpressions: true,
};

let toastSeq = 1;

export const useLabStore = create<LabStoreState>((set) => ({
  modelSource: 'comparison',
  modelFileName: 'Base adaptado vs Sofía v21 (malla y esqueleto intactos)',
  loadedObject: null,
  loadedVrm: null,
  loadedAnimations: [],
  animationMeta: [
    { index: 0, name: 'Reposo (v21) + Walking (Base)', duration: 2.0, source: 'embedded' },
    { index: 1, name: 'Caminar (Sincronizado)', duration: 1.5, source: 'embedded' },
    { index: 2, name: 'Saludar (v21)', duration: 2.5, source: 'embedded' },
    { index: 3, name: 'Lanzar Beso (v21)', duration: 2.5, source: 'embedded' },
  ],
  modelStats: {
    heightM: SOFIA_HEIGHT_M,
    widthM: 0.44,
    depthM: 0.28,
    groundOffsetY: 0,
    meshCount: 4,
    boneCount: 75,
    vertexCount: 34182,
    triangleCount: 0,
    hasSpringBones: false,
    hasExpressions: false,
  },
  modelRevision: 0,
  normalizedTo145: true,
  isLoading: false,
  loadingMessage: '',
  loadError: null,

  materialEntries: [],
  manualCategoryMap: {},
  materialOverrides: {
    skin: { ...DEFAULT_MATERIAL_OVERRIDES.skin },
    hair: { ...DEFAULT_MATERIAL_OVERRIDES.hair },
    clothing: { ...DEFAULT_MATERIAL_OVERRIDES.clothing },
    glasses: { ...DEFAULT_MATERIAL_OVERRIDES.glasses },
  },
  activeMaterialCategory: 'skin',

  lighting: {
    presetId: 'neutral',
    keyColor: initialPreset.keyColor,
    keyIntensity: initialPreset.keyIntensity,
    fillColor: initialPreset.fillColor,
    fillIntensity: initialPreset.fillIntensity,
    rimColor: initialPreset.rimColor,
    rimIntensity: initialPreset.rimIntensity,
    envIntensity: initialPreset.envIntensity,
    exposure: initialPreset.exposure,
    aoEnabled: true,
    aoIntensity: 1.4,
    bloomEnabled: true,
    bloomIntensity: initialPreset.bloomIntensity,
    bloomThreshold: initialPreset.bloomThreshold,
    smaaEnabled: true,
    showContactShadows: true,
    showGrid: true,
    showProportionRings: false,
  },

  activeClipIndex: 0,
  isPlaying: true,
  playbackSpeed: 1.0,
  crossFadeDuration: 0.35,
  currentTime: 0,
  duration: 4.0,
  scrubTarget: null,
  scrubVersion: 0,

  expressions: {
    blink: 0,
    happy: 0.12,
    neutral: 0.88,
    sad: 0,
    surprised: 0,
    autoBlink: true,
  },

  springBones: {
    stiffness: 1.0,
    dragForce: 0.4,
    gravityPower: 0.15,
    windStrength: 0.25,
    windDirectionDeg: 25,
  },

  showSkeleton: false,
  renderMode: 'pbr',
  breathingEnabled: true,
  waveTestActive: false,
  waveArmClearance: 0.08,

  cameraMode: 'perspective',
  cameraPreset: 'front',
  cameraRequestId: 0,
  showRuler: false,
  showSpritesheetOverlay: false,
  exportTransparentRequestId: 0,
  exportWithOverlay: false,

  comparisonLayout: 'side_by_side',
  baseBodyStyle: 'sofia_suit',
  showSofiaSuitDetails: true,
  shortLegsEnabled: true,
  attachSofiaHead: true,

  activeTab: 'camera',
  dockCollapsed: false,
  levaOpen: false,
  isDraggingFile: false,
  toast: null,
  rulerProjection: {
    topY: 120,
    bottomY: 600,
    centerX: 600,
    visible: true,
    heightPx: 480,
    pixelRatio: 1,
  },

  setLoading: (loading, message = '') =>
    set({ isLoading: loading, loadingMessage: message, loadError: loading ? null : undefined }),

  setLoadError: (error) => set({ loadError: error, isLoading: false, loadingMessage: '' }),

  setModelLoaded: ({ source, fileName, object, vrm, animations, stats, materials }) =>
    set((state) => ({
      modelSource: source,
      modelFileName: fileName,
      loadedObject: object,
      loadedVrm: vrm,
      loadedAnimations: animations,
      animationMeta: animations.map((clip, index) => ({
        index,
        name: clip.name || `Animación ${index + 1}`,
        duration: clip.duration,
        source: 'embedded',
      })),
      modelStats: stats,
      materialEntries: materials,
      manualCategoryMap: {},
      modelRevision: state.modelRevision + 1,
      normalizedTo145: false,
      activeClipIndex: 0,
      isPlaying: animations.length > 0,
      currentTime: 0,
      duration: animations[0]?.duration ?? 0,
      scrubTarget: null,
      isLoading: false,
      loadingMessage: '',
      loadError: null,
    })),

  resetToMannequin: () =>
    set((state) => ({
      modelSource: 'mannequin',
      modelFileName: 'Maniquí de referencia · Sofía (1.45 m)',
      loadedObject: null,
      loadedVrm: null,
      loadedAnimations: [],
      animationMeta: [
        { index: 0, name: 'Respiración Idle', duration: 4.0, source: 'procedural' },
        { index: 1, name: 'Saludo (Anti-Clipping)', duration: 3.2, source: 'procedural' },
        { index: 2, name: 'Caminata Suave', duration: 1.6, source: 'procedural' },
        { index: 3, name: 'Inspección / Giro 360°', duration: 6.0, source: 'procedural' },
      ],
      modelStats: DEFAULT_MANNEQUIN_STATS,
      materialEntries: [],
      manualCategoryMap: {},
      modelRevision: state.modelRevision + 1,
      normalizedTo145: false,
      activeClipIndex: 0,
      isPlaying: true,
      currentTime: 0,
      duration: 4.0,
      loadError: null,
      isLoading: false,
    })),

  appendExternalClips: (clips, sourceLabel = 'vrma') =>
    set((state) => {
      const startIndex = state.loadedAnimations.length;
      const nextAnimations = [...state.loadedAnimations, ...clips];
      const nextMeta: AnimationClipMeta[] = [
        ...state.animationMeta,
        ...clips.map((clip, i) => ({
          index: startIndex + i,
          name: clip.name || `${sourceLabel.toUpperCase()} ${i + 1}`,
          duration: clip.duration,
          source: 'vrma' as const,
        })),
      ];
      return {
        loadedAnimations: nextAnimations,
        animationMeta: nextMeta,
        activeClipIndex: startIndex,
        isPlaying: true,
        currentTime: 0,
        duration: clips[0]?.duration ?? 0,
      };
    }),

  setAnimationMeta: (meta) => set({ animationMeta: meta }),
  setNormalizedTo145: (enabled) => set({ normalizedTo145: enabled }),

  setManualMaterialCategory: (uuid, category) =>
    set((state) => ({
      manualCategoryMap: { ...state.manualCategoryMap, [uuid]: category },
    })),

  updateMaterialOverride: (category, patch) =>
    set((state) => ({
      materialOverrides: {
        ...state.materialOverrides,
        [category]: { ...state.materialOverrides[category], ...patch },
      },
    })),

  resetMaterialOverrides: (category) =>
    set((state) => {
      if (category) {
        return {
          materialOverrides: {
            ...state.materialOverrides,
            [category]: { ...DEFAULT_MATERIAL_OVERRIDES[category] },
          },
        };
      }
      return {
        materialOverrides: {
          skin: { ...DEFAULT_MATERIAL_OVERRIDES.skin },
          hair: { ...DEFAULT_MATERIAL_OVERRIDES.hair },
          clothing: { ...DEFAULT_MATERIAL_OVERRIDES.clothing },
          glasses: { ...DEFAULT_MATERIAL_OVERRIDES.glasses },
        },
      };
    }),

  setActiveMaterialCategory: (category) => set({ activeMaterialCategory: category }),

  applyLightingPreset: (presetId) => {
    const p = LIGHTING_PRESETS[presetId];
    set((state) => ({
      lighting: {
        ...state.lighting,
        presetId,
        keyColor: p.keyColor,
        keyIntensity: p.keyIntensity,
        fillColor: p.fillColor,
        fillIntensity: p.fillIntensity,
        rimColor: p.rimColor,
        rimIntensity: p.rimIntensity,
        envIntensity: p.envIntensity,
        exposure: p.exposure,
        bloomIntensity: p.bloomIntensity,
        bloomThreshold: p.bloomThreshold,
      },
    }));
  },

  updateLighting: (patch) =>
    set((state) => ({
      lighting: { ...state.lighting, ...patch },
    })),

  setActiveClipIndex: (index) =>
    set((state) => ({
      activeClipIndex: index,
      duration: state.animationMeta[index]?.duration ?? state.duration,
      currentTime: 0,
      scrubTarget: null,
    })),

  setIsPlaying: (playing) => set({ isPlaying: playing }),
  togglePlaying: () => set((state) => ({ isPlaying: !state.isPlaying })),
  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
  setCrossFadeDuration: (seconds) => set({ crossFadeDuration: seconds }),
  setPlaybackProgress: (currentTime, duration) => set({ currentTime, duration }),
  requestScrub: (time) =>
    set((state) => ({
      scrubTarget: time,
      currentTime: time,
      scrubVersion: state.scrubVersion + 1,
    })),
  clearScrub: () => set({ scrubTarget: null }),

  updateExpressions: (patch) =>
    set((state) => ({
      expressions: { ...state.expressions, ...patch },
    })),

  updateSpringBones: (patch) =>
    set((state) => ({
      springBones: { ...state.springBones, ...patch },
    })),

  setShowSkeleton: (show) => set({ showSkeleton: show }),
  setRenderMode: (mode) => set({ renderMode: mode }),
  setBreathingEnabled: (enabled) => set({ breathingEnabled: enabled }),
  setWaveTestActive: (active) => set({ waveTestActive: active }),
  setWaveArmClearance: (clearance) => set({ waveArmClearance: clearance }),

  setCameraMode: (mode) => set({ cameraMode: mode }),
  triggerCameraPreset: (preset) =>
    set((state) => ({
      cameraPreset: preset,
      cameraRequestId: state.cameraRequestId + 1,
    })),
  setShowRuler: (show) => set({ showRuler: show }),
  setShowSpritesheetOverlay: (show) => set({ showSpritesheetOverlay: show }),
  requestExportPng: (withOverlay = false) =>
    set((state) => ({
      exportTransparentRequestId: state.exportTransparentRequestId + 1,
      exportWithOverlay: withOverlay,
    })),

  setComparisonLayout: (layout) => set({ comparisonLayout: layout }),
  setBaseBodyStyle: (style) => set({ baseBodyStyle: style }),
  setShowSofiaSuitDetails: (enabled) => set({ showSofiaSuitDetails: enabled }),
  setShortLegsEnabled: (enabled) => set({ shortLegsEnabled: enabled }),
  setAttachSofiaHead: (enabled) => set({ attachSofiaHead: enabled }),
  enterComparisonMode: () =>
    set((state) => ({
      modelSource: 'comparison',
      modelFileName: 'Base adaptado vs Sofía v21 (malla y esqueleto intactos)',
      loadedObject: null,
      loadedVrm: null,
      loadedAnimations: [],
      modelRevision: state.modelRevision + 1,
      normalizedTo145: true,
      loadError: null,
      isLoading: false,
    })),

  setActiveTab: (tab) => set({ activeTab: tab, dockCollapsed: false }),
  setDockCollapsed: (collapsed) => set({ dockCollapsed: collapsed }),
  setLevaOpen: (open) => set({ levaOpen: open }),
  setIsDraggingFile: (dragging) => set({ isDraggingFile: dragging }),

  showToast: (message, kind = 'info') =>
    set({
      toast: { id: toastSeq++, message, kind },
    }),
  clearToast: () => set({ toast: null }),
  setRulerProjection: (proj) => set({ rulerProjection: proj }),
}));
