export const SOFIA_HEIGHT_M = 1.45;
export const SOFIA_HEIGHT_CM = 145;

export interface ProportionLandmark {
  id: string;
  label: string;
  heightM: number;
  radius: number;
  color: string;
}

/** Proportional height rings calibrated to Sofía's real 1.45 m scale */
export const SOFIA_PROPORTION_RINGS: ProportionLandmark[] = [
  { id: 'head', label: 'Cabeza', heightM: 1.45, radius: 0.14, color: '#e8b0a3' },
  { id: 'shoulders', label: 'Hombros', heightM: 1.19, radius: 0.22, color: '#9ab5d4' },
  { id: 'bust', label: 'Busto', heightM: 1.04, radius: 0.18, color: '#b4c5d8' },
  { id: 'waist', label: 'Cintura', heightM: 0.89, radius: 0.15, color: '#9fd0b5' },
  { id: 'hip', label: 'Cadera', heightM: 0.76, radius: 0.19, color: '#d4be96' },
];

export type LightingPresetId =
  | 'neutral'
  | 'sunset_kiss'
  | 'blue_exploration'
  | 'violet_mystery'
  | 'pink_memory';

export interface LightingPreset {
  id: LightingPresetId;
  name: string;
  shortName: string;
  subtitle: string;
  background: string;
  floorColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  swatch: string;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  fillPosition: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  rimPosition: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  envIntensity: number;
  exposure: number;
  bloomIntensity: number;
  bloomThreshold: number;
}

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingPreset> = {
  neutral: {
    id: 'neutral',
    name: 'Estudio Neutro',
    shortName: 'Neutro',
    subtitle: 'Validación fiel de color y materiales PBR',
    background: '#1a1d24',
    floorColor: '#22262f',
    fogColor: '#1a1d24',
    fogNear: 7,
    fogFar: 22,
    swatch: '#c8ced8',
    keyColor: '#fff6ec',
    keyIntensity: 2.35,
    keyPosition: [2.2, 3.0, 2.6],
    fillColor: '#bdd0ee',
    fillIntensity: 0.9,
    fillPosition: [-2.6, 1.8, 1.8],
    rimColor: '#e6edf8',
    rimIntensity: 2.1,
    rimPosition: [-0.8, 2.1, -2.5],
    hemiSky: '#c7d4ea',
    hemiGround: '#3d3936',
    hemiIntensity: 0.65,
    envIntensity: 0.8,
    exposure: 1.0,
    bloomIntensity: 0.14,
    bloomThreshold: 1.08,
  },
  sunset_kiss: {
    id: 'sunset_kiss',
    name: 'Tarde Cálida (Escena del Beso)',
    shortName: 'Tarde Cálida',
    subtitle: 'Sol bajo ámbar con contraluz rosado estilo Firewatch',
    background: '#2b1e23',
    floorColor: '#332429',
    fogColor: '#2b1e23',
    fogNear: 6,
    fogFar: 20,
    swatch: '#f2a46f',
    keyColor: '#ffc288',
    keyIntensity: 2.8,
    keyPosition: [3.2, 1.9, 1.6],
    fillColor: '#a495c4',
    fillIntensity: 0.78,
    fillPosition: [-2.8, 1.5, 1.4],
    rimColor: '#ff96a8',
    rimIntensity: 2.8,
    rimPosition: [-1.4, 2.0, -2.4],
    hemiSky: '#f4b5a0',
    hemiGround: '#3b2830',
    hemiIntensity: 0.68,
    envIntensity: 0.75,
    exposure: 1.03,
    bloomIntensity: 0.22,
    bloomThreshold: 1.02,
  },
  blue_exploration: {
    id: 'blue_exploration',
    name: 'Exploración Azul',
    shortName: 'Exploración Azul',
    subtitle: 'Atmósfera orbital fría y recorte nítido en cabello oscuro',
    background: '#121a28',
    floorColor: '#182233',
    fogColor: '#121a28',
    fogNear: 6,
    fogFar: 21,
    swatch: '#6ea8df',
    keyColor: '#dceaff',
    keyIntensity: 2.15,
    keyPosition: [2.0, 3.2, 2.2],
    fillColor: '#6f96cc',
    fillIntensity: 0.95,
    fillPosition: [-2.8, 1.7, 1.6],
    rimColor: '#8ad4ff',
    rimIntensity: 2.7,
    rimPosition: [0.4, 2.2, -2.6],
    hemiSky: '#80a8d8',
    hemiGround: '#202b3a',
    hemiIntensity: 0.62,
    envIntensity: 0.72,
    exposure: 1.02,
    bloomIntensity: 0.18,
    bloomThreshold: 1.05,
  },
  violet_mystery: {
    id: 'violet_mystery',
    name: 'Misterio Violeta',
    shortName: 'Misterio Violeta',
    subtitle: 'Penumbra de nebulosa con luz de borde lavanda y clave cálida',
    background: '#1b1629',
    floorColor: '#231c33',
    fogColor: '#1b1629',
    fogNear: 6,
    fogFar: 20,
    swatch: '#9b81d6',
    keyColor: '#ebd4f2',
    keyIntensity: 2.05,
    keyPosition: [2.4, 2.6, 2.0],
    fillColor: '#7661ad',
    fillIntensity: 0.85,
    fillPosition: [-2.4, 1.4, 1.8],
    rimColor: '#c7a4ff',
    rimIntensity: 2.9,
    rimPosition: [-0.9, 2.1, -2.4],
    hemiSky: '#9f87cf',
    hemiGround: '#261f33',
    hemiIntensity: 0.58,
    envIntensity: 0.68,
    exposure: 1.04,
    bloomIntensity: 0.2,
    bloomThreshold: 1.02,
  },
  pink_memory: {
    id: 'pink_memory',
    name: 'Recuerdo Rosado',
    shortName: 'Recuerdo Rosado',
    subtitle: 'Luz envolvente nostálgica que realza gafas oro rosado',
    background: '#251921',
    floorColor: '#2d1f28',
    fogColor: '#251921',
    fogNear: 6,
    fogFar: 21,
    swatch: '#e59fb2',
    keyColor: '#ffdfe6',
    keyIntensity: 2.25,
    keyPosition: [2.0, 2.5, 2.5],
    fillColor: '#cfa5c4',
    fillIntensity: 0.92,
    fillPosition: [-2.5, 1.7, 1.8],
    rimColor: '#ffb5cb',
    rimIntensity: 2.45,
    rimPosition: [0.6, 2.0, -2.4],
    hemiSky: '#f0bfd0',
    hemiGround: '#3d2a34',
    hemiIntensity: 0.68,
    envIntensity: 0.78,
    exposure: 1.02,
    bloomIntensity: 0.2,
    bloomThreshold: 1.04,
  },
};

export const LIGHTING_PRESET_LIST: LightingPreset[] = Object.values(LIGHTING_PRESETS);

export type CameraPresetId =
  | 'front'
  | 'threeQuarter'
  | 'side'
  | 'back'
  | 'face'
  | 'hands'
  | 'feet'
  | 'hairBack';

export interface CameraPresetConfig {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  orthoZoomFactor?: number;
  criticalZone?: boolean;
}

/** Framed tightly around Sofía (1.45 m tall, centered around y = 0.725 m) */
export const CAMERA_PRESETS: Record<CameraPresetId, CameraPresetConfig> = {
  front: {
    id: 'front',
    label: 'Frente',
    position: [0, 0.86, 3.45],
    target: [0, 0.725, 0],
    orthoZoomFactor: 0.9,
  },
  threeQuarter: {
    id: 'threeQuarter',
    label: '3/4 Frente',
    position: [1.65, 1.0, 2.55],
    target: [0, 0.73, 0],
    orthoZoomFactor: 0.92,
  },
  side: {
    id: 'side',
    label: 'Perfil',
    position: [3.05, 0.84, 0],
    target: [0, 0.725, 0],
    orthoZoomFactor: 0.92,
  },
  back: {
    id: 'back',
    label: 'Espalda',
    position: [0, 0.84, -3.05],
    target: [0, 0.725, 0],
    orthoZoomFactor: 0.92,
  },
  face: {
    id: 'face',
    label: 'Rostro y Gafas',
    position: [0.16, 1.33, 0.82],
    target: [0, 1.31, 0.02],
    orthoZoomFactor: 3.1,
    criticalZone: true,
  },
  hands: {
    id: 'hands',
    label: 'Manos',
    position: [0.42, 0.86, 1.05],
    target: [0.18, 0.78, 0.06],
    orthoZoomFactor: 2.3,
    criticalZone: true,
  },
  feet: {
    id: 'feet',
    label: 'Tobillos y Pies',
    position: [0.32, 0.28, 1.08],
    target: [0, 0.12, 0],
    orthoZoomFactor: 2.6,
    criticalZone: true,
  },
  hairBack: {
    id: 'hairBack',
    label: 'Espalda / Cabello',
    position: [-0.34, 1.18, -1.25],
    target: [0, 1.02, -0.05],
    orthoZoomFactor: 1.85,
    criticalZone: true,
  },
};

export const CAMERA_PRESET_LIST: CameraPresetConfig[] = Object.values(CAMERA_PRESETS);

export type MaterialCategory = 'skin' | 'hair' | 'clothing' | 'glasses' | 'other';

export interface MaterialOverrideParams {
  enabled: boolean;
  roughness: number;
  metalness: number;
  envMapIntensity: number;
  /** Clothing cotton matte sheen */
  sheen: number;
  sheenRoughness: number;
  /** Hair strand anisotropy & specular sheen */
  anisotropy: number;
  anisotropyRotation: number;
  specularIntensity: number;
  /** Glasses lens optical properties */
  transmission: number;
  ior: number;
  thickness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  opacity: number;
  /** Optional safe lift color for dark hair (avoids flat #000000) */
  hairLiftColor: string;
}

export const DEFAULT_MATERIAL_OVERRIDES: Record<
  Exclude<MaterialCategory, 'other'>,
  MaterialOverrideParams
> = {
  skin: {
    enabled: true,
    roughness: 0.62,
    metalness: 0.0,
    envMapIntensity: 0.45,
    sheen: 0.22,
    sheenRoughness: 0.72,
    anisotropy: 0.0,
    anisotropyRotation: 0.0,
    specularIntensity: 0.32,
    transmission: 0.0,
    ior: 1.4,
    thickness: 0.0,
    clearcoat: 0.0,
    clearcoatRoughness: 0.5,
    opacity: 1.0,
    hairLiftColor: '#f2d5c4',
  },
  hair: {
    enabled: true,
    roughness: 0.44,
    metalness: 0.05,
    envMapIntensity: 0.9,
    sheen: 0.18,
    sheenRoughness: 0.55,
    anisotropy: 0.75,
    anisotropyRotation: Math.PI / 2,
    specularIntensity: 0.68,
    transmission: 0.0,
    ior: 1.55,
    thickness: 0.0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.38,
    opacity: 1.0,
    hairLiftColor: '#211918',
  },
  clothing: {
    enabled: true,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.38,
    sheen: 0.55,
    sheenRoughness: 0.85,
    anisotropy: 0.0,
    anisotropyRotation: 0.0,
    specularIntensity: 0.25,
    transmission: 0.0,
    ior: 1.45,
    thickness: 0.0,
    clearcoat: 0.0,
    clearcoatRoughness: 0.5,
    opacity: 1.0,
    hairLiftColor: '#f0efec',
  },
  glasses: {
    enabled: true,
    roughness: 0.06,
    metalness: 0.0,
    envMapIntensity: 1.35,
    sheen: 0.0,
    sheenRoughness: 0.5,
    anisotropy: 0.0,
    anisotropyRotation: 0.0,
    specularIntensity: 1.0,
    transmission: 0.92,
    ior: 1.52,
    thickness: 0.015,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    opacity: 0.28,
    hairLiftColor: '#f5ecec',
  },
};

export const MATERIAL_CATEGORY_LABELS: Record<MaterialCategory, string> = {
  skin: 'Piel',
  hair: 'Cabello',
  clothing: 'Ropa',
  glasses: 'Gafas',
  other: 'Sin categoría',
};

export interface MaterialEntry {
  uuid: string;
  name: string;
  meshNames: string[];
  autoCategory: MaterialCategory;
  isGlassFrame?: boolean;
}
