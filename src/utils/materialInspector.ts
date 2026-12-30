import * as THREE from 'three';
import type {
  MaterialCategory,
  MaterialEntry,
  MaterialOverrideParams,
} from './constants';
import { detectSoftwareGl } from './softwareGl';

const SKIN_REGEX =
  /(skin|piel|body|cuerpo|face|rostro|cara|head|cabeza|hand|mano|arm|brazo|leg|pierna|foot|feet|pie|neck|cuello|ear|oreja|flesh|torso|belly|abdomen)/i;
const HAIR_REGEX =
  /(hair|cabello|pelo|bang|flequillo|strand|mechon|ponytail|braid|fringe|eyebrow|ceja|lash|pestana|scalp|ahoge)/i;
const GLASSES_REGEX =
  /(glass|lente|gafa|lens|optic|eyewear|spectacle|marco|frame|visor|cristal|monocle|rim)/i;
const GLASS_FRAME_REGEX = /(frame|marco|rim|temple|bridge|patilla|puente|metal|wire|hinge)/i;
const CLOTH_REGEX =
  /(cloth|ropa|top|shirt|camisa|blouse|crop|short|pants|pantalon|skirt|falda|dress|vestido|jacket|hoodie|sweater|fabric|cotton|algodon|textile|outfit|wear|sock|calcetin|underwear|bra|belt)/i;

export function classifyMaterialName(rawName: string): MaterialCategory {
  const name = rawName.toLowerCase();
  if (!name) return 'other';
  if (GLASSES_REGEX.test(name)) return 'glasses';
  if (HAIR_REGEX.test(name)) return 'hair';
  if (CLOTH_REGEX.test(name)) return 'clothing';
  if (SKIN_REGEX.test(name)) return 'skin';
  return 'other';
}

export function isLikelyGlassFrame(rawName: string): boolean {
  return GLASSES_REGEX.test(rawName) && GLASS_FRAME_REGEX.test(rawName);
}

export interface OriginalMaterialRecord {
  original: THREE.Material;
  physicalClone: THREE.MeshPhysicalMaterial | null;
  baseColorHex: number;
  baseRoughness: number;
  baseMetalness: number;
  baseOpacity: number;
  baseTransparent: boolean;
  baseDepthWrite: boolean;
  baseSide: THREE.Side;
}

const normalDebugMaterial = new THREE.MeshNormalMaterial({
  flatShading: false,
  side: THREE.DoubleSide,
});

function createPhysicalFromOriginal(orig: THREE.Material): THREE.MeshPhysicalMaterial {
  const src = orig as THREE.MeshStandardMaterial;
  const mat = new THREE.MeshPhysicalMaterial({
    name: `${orig.name || 'mat'}_phys`,
    color: src.color ? src.color.clone() : new THREE.Color(0xffffff),
    map: src.map ?? null,
    normalMap: src.normalMap ?? null,
    normalScale: src.normalScale ? src.normalScale.clone() : new THREE.Vector2(1, 1),
    roughnessMap: src.roughnessMap ?? null,
    metalnessMap: src.metalnessMap ?? null,
    aoMap: src.aoMap ?? null,
    aoMapIntensity: src.aoMapIntensity ?? 1,
    emissive: src.emissive ? src.emissive.clone() : new THREE.Color(0x000000),
    emissiveMap: src.emissiveMap ?? null,
    emissiveIntensity: src.emissiveIntensity ?? 1,
    roughness: typeof src.roughness === 'number' ? src.roughness : 0.7,
    metalness: typeof src.metalness === 'number' ? src.metalness : 0.0,
    transparent: orig.transparent,
    opacity: orig.opacity,
    alphaTest: orig.alphaTest,
    side: orig.side,
    depthWrite: orig.depthWrite,
    vertexColors: orig.vertexColors,
  });

  if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
  if (mat.emissiveMap) mat.emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return mat;
}

function liftDarkHairColor(targetColor: THREE.Color, fallbackHex: string): void {
  // Prevent pure flat #000000 hair that swallows light & kills silhouette
  const lum = 0.2126 * targetColor.r + 0.7152 * targetColor.g + 0.0722 * targetColor.b;
  if (lum < 0.018) {
    targetColor.set(fallbackHex);
  }
}

export function buildMaterialCache(root: THREE.Object3D): Map<string, OriginalMaterialRecord> {
  const cache = new Map<string, OriginalMaterialRecord>();
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const mats = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of mats) {
      if (!mat || cache.has(mat.uuid)) continue;
      const std = mat as THREE.MeshStandardMaterial;
      cache.set(mat.uuid, {
        original: mat,
        physicalClone: null,
        baseColorHex: std.color ? std.color.getHex() : 0xffffff,
        baseRoughness: typeof std.roughness === 'number' ? std.roughness : 0.7,
        baseMetalness: typeof std.metalness === 'number' ? std.metalness : 0,
        baseOpacity: mat.opacity ?? 1,
        baseTransparent: mat.transparent ?? false,
        baseDepthWrite: mat.depthWrite ?? true,
        baseSide: mat.side ?? THREE.FrontSide,
      });
    }
  });
  return cache;
}

export function disposeMaterialCache(cache: Map<string, OriginalMaterialRecord>): void {
  cache.forEach((rec) => {
    if (rec.physicalClone) {
      rec.physicalClone.dispose();
      rec.physicalClone = null;
    }
  });
  cache.clear();
}

export function applyMaterialInspection(
  root: THREE.Object3D,
  cache: Map<string, OriginalMaterialRecord>,
  entries: MaterialEntry[],
  manualMap: Record<string, MaterialCategory>,
  overrides: Record<Exclude<MaterialCategory, 'other'>, MaterialOverrideParams>,
  renderMode: 'pbr' | 'wireframe' | 'normals',
): void {
  const isSoftwareGl = detectSoftwareGl();
  const entryMap = new Map<string, MaterialEntry>();
  for (const e of entries) entryMap.set(e.uuid, e);

  // Store original material UUIDs on mesh userData so toggling modes is reversible
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;

    if (!node.userData.__origMaterialUuids) {
      const initial = Array.isArray(node.material) ? node.material : [node.material];
      node.userData.__origMaterialUuids = initial.map((m) => m?.uuid ?? null);
      node.userData.__isArrayMaterial = Array.isArray(node.material);
    }

    if (renderMode === 'normals') {
      node.material = normalDebugMaterial;
      return;
    }

    const origUuids: (string | null)[] = node.userData.__origMaterialUuids;
    const isArray: boolean = node.userData.__isArrayMaterial;

    const resolved = origUuids.map((uuid) => {
      if (!uuid) return normalDebugMaterial;
      const rec = cache.get(uuid);
      if (!rec) return normalDebugMaterial;

      const entry = entryMap.get(uuid);
      const category = manualMap[uuid] ?? entry?.autoCategory ?? 'other';
      const isFrame = entry?.isGlassFrame ?? false;

      if (category === 'other' || !overrides[category].enabled) {
        const origAny = rec.original as THREE.MeshStandardMaterial;
        origAny.wireframe = renderMode === 'wireframe';
        return rec.original;
      }

      const params = overrides[category];

      if (!rec.physicalClone) {
        // Prefer modifying directly if already MeshPhysicalMaterial to keep MToon/skin compatibility
        rec.physicalClone = createPhysicalFromOriginal(rec.original);
      }

      const mat = rec.physicalClone;
      mat.wireframe = renderMode === 'wireframe';
      mat.envMapIntensity = params.envMapIntensity;

      if (category === 'skin') {
        mat.roughness = params.roughness;
        mat.metalness = params.metalness;
        mat.sheen = params.sheen;
        mat.sheenRoughness = params.sheenRoughness;
        mat.sheenColor.set('#f6cbbd');
        mat.specularIntensity = params.specularIntensity;
        mat.clearcoat = 0;
        mat.transmission = 0;
        mat.anisotropy = 0;
        mat.transparent = rec.baseTransparent;
        mat.opacity = rec.baseOpacity;
        mat.depthWrite = rec.baseDepthWrite;
      } else if (category === 'hair') {
        mat.color.setHex(rec.baseColorHex);
        liftDarkHairColor(mat.color, params.hairLiftColor);
        mat.roughness = params.roughness;
        mat.metalness = params.metalness;
        mat.anisotropy = params.anisotropy;
        mat.anisotropyRotation = params.anisotropyRotation;
        mat.specularIntensity = params.specularIntensity;
        mat.specularColor.set('#d9c9c4');
        mat.sheen = params.sheen;
        mat.sheenRoughness = params.sheenRoughness;
        mat.sheenColor.set('#4c3d3b');
        mat.clearcoat = params.clearcoat;
        mat.clearcoatRoughness = params.clearcoatRoughness;
        mat.transmission = 0;
        mat.transparent = rec.baseTransparent;
        mat.opacity = rec.baseOpacity;
        mat.depthWrite = rec.baseDepthWrite;
      } else if (category === 'clothing') {
        mat.roughness = params.roughness;
        mat.metalness = params.metalness;
        mat.sheen = params.sheen;
        mat.sheenRoughness = params.sheenRoughness;
        mat.sheenColor.set('#e6e6eb');
        mat.specularIntensity = params.specularIntensity;
        mat.anisotropy = 0;
        mat.clearcoat = 0;
        mat.transmission = 0;
        mat.transparent = rec.baseTransparent;
        mat.opacity = rec.baseOpacity;
        mat.depthWrite = rec.baseDepthWrite;
      } else if (category === 'glasses') {
        if (isFrame) {
          // Rose-gold metal glasses frame
          mat.color.set('#d89c94');
          mat.roughness = 0.24;
          mat.metalness = 0.88;
          mat.transmission = 0;
          mat.clearcoat = 0.5;
          mat.clearcoatRoughness = 0.12;
          mat.transparent = false;
          mat.opacity = 1;
          mat.depthWrite = true;
        } else {
          // Optical glass lenses reacting to camera angle
          mat.roughness = params.roughness;
          mat.metalness = 0.0;
          mat.ior = params.ior;
          mat.thickness = params.thickness;
          mat.clearcoat = params.clearcoat;
          mat.clearcoatRoughness = params.clearcoatRoughness;
          mat.specularIntensity = params.specularIntensity;
          mat.transmission = isSoftwareGl ? 0 : params.transmission;
          mat.transparent = true;
          mat.opacity = isSoftwareGl ? Math.max(0.24, params.opacity) : 1.0;
          mat.depthWrite = false;
          mat.side = THREE.DoubleSide;
          node.renderOrder = 4;
        }
      }

      mat.needsUpdate = true;
      return mat;
    });

    node.material = isArray ? resolved : resolved[0];
  });
}
