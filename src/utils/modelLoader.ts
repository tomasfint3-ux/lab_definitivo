import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRM, VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import {
  VRMAnimation,
  VRMAnimationLoaderPlugin,
  createVRMAnimationClip,
} from '@pixiv/three-vrm-animation';
import { classifyMaterialName, isLikelyGlassFrame } from './materialInspector';
import type { MaterialEntry } from './constants';
import type { ModelSourceType, ModelStats } from '../store/useLabStore';

export interface LoadedModelResult {
  source: Exclude<ModelSourceType, 'mannequin'>;
  fileName: string;
  object: THREE.Object3D;
  vrm: VRM | null;
  animations: THREE.AnimationClip[];
  stats: ModelStats;
  materials: MaterialEntry[];
}

/**
 * Ensures color/albedo/emissive textures explicitly use SRGBColorSpace while
 * leaving data maps (normal, roughness, metalness, ao) in linear space.
 */
function configureTextureColorSpaces(root: THREE.Object3D, maxAnisotropy = 4): void {
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of materials) {
      if (!mat) continue;
      const anyMat = mat as THREE.MeshStandardMaterial & {
        emissiveMap?: THREE.Texture | null;
        sheenColorMap?: THREE.Texture | null;
        specularColorMap?: THREE.Texture | null;
      };
      const colorMaps = [
        anyMat.map,
        anyMat.emissiveMap,
        anyMat.sheenColorMap,
        anyMat.specularColorMap,
      ];
      for (const tex of colorMaps) {
        if (tex) {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = Math.min(maxAnisotropy, tex.anisotropy || maxAnisotropy);
          tex.needsUpdate = true;
        }
      }
      const dataMaps = [anyMat.normalMap, anyMat.roughnessMap, anyMat.metalnessMap, anyMat.aoMap];
      for (const tex of dataMaps) {
        if (tex) {
          tex.anisotropy = Math.min(maxAnisotropy, tex.anisotropy || maxAnisotropy);
          tex.needsUpdate = true;
        }
      }
    }
  });
}

function collectModelMetadata(
  root: THREE.Object3D,
  vrm: VRM | null,
): { stats: ModelStats; materials: MaterialEntry[]; groundOffsetY: number } {
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);

  const groundOffsetY = Number.isFinite(box.min.y) ? -box.min.y : 0;

  let meshCount = 0;
  let boneCount = 0;
  let vertexCount = 0;
  let triangleCount = 0;

  const matMap = new Map<string, MaterialEntry>();

  root.traverse((node) => {
    if ((node as THREE.Bone).isBone) {
      boneCount++;
    }
    if (node instanceof THREE.Mesh) {
      meshCount++;
      node.castShadow = true;
      node.receiveShadow = true;
      node.frustumCulled = false;

      const geo = node.geometry;
      if (geo?.attributes?.position) {
        vertexCount += geo.attributes.position.count;
        if (geo.index) {
          triangleCount += Math.round(geo.index.count / 3);
        } else {
          triangleCount += Math.round(geo.attributes.position.count / 3);
        }
      }

      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const mat of mats) {
        if (!mat) continue;
        const existing = matMap.get(mat.uuid);
        const combinedName = `${mat.name || ''} ${node.name || ''}`.trim();
        if (existing) {
          if (node.name && !existing.meshNames.includes(node.name)) {
            existing.meshNames.push(node.name);
          }
        } else {
          matMap.set(mat.uuid, {
            uuid: mat.uuid,
            name: mat.name || node.name || `Material ${matMap.size + 1}`,
            meshNames: node.name ? [node.name] : [],
            autoCategory: classifyMaterialName(combinedName),
            isGlassFrame: isLikelyGlassFrame(combinedName),
          });
        }
      }
    }
  });

  const hasSpringBones = Boolean(
    vrm?.springBoneManager && vrm.springBoneManager.joints.size > 0,
  );
  const hasExpressions = Boolean(
    vrm?.expressionManager && vrm.expressionManager.expressions.length > 0,
  );

  const stats: ModelStats = {
    heightM: Number.isFinite(size.y) && size.y > 0 ? size.y : 0,
    widthM: Number.isFinite(size.x) ? size.x : 0,
    depthM: Number.isFinite(size.z) ? size.z : 0,
    groundOffsetY,
    meshCount,
    boneCount,
    vertexCount,
    triangleCount,
    hasSpringBones,
    hasExpressions,
    vrmVersion: vrm?.meta?.metaVersion,
  };

  return { stats, materials: Array.from(matMap.values()), groundOffsetY };
}

/**
 * Loads a local .glb, .gltf, or .vrm File object via Blob URL and prepares
 * textures, orientation (VRM0 rotation), grounding, and metadata.
 */
export async function loadCharacterModelFromFile(
  file: File,
  maxAnisotropy = 4,
): Promise<LoadedModelResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!['glb', 'gltf', 'vrm'].includes(ext)) {
    throw new Error(
      `Formato ".${ext || 'desconocido'}" no soportado. Usa archivos .glb, .gltf o .vrm.`,
    );
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const loader = new GLTFLoader();
    if (ext === 'vrm') {
      loader.register((parser) => new VRMLoaderPlugin(parser));
    }

    const gltf = await loader.loadAsync(objectUrl);
    let vrm: VRM | null = (gltf.userData.vrm as VRM | undefined) ?? null;
    let root: THREE.Object3D = gltf.scene;

    if (vrm) {
      try {
        // Optimizes vertices and joints safely for VRM avatars
        VRMUtils.removeUnnecessaryVertices(gltf.scene);
        if (typeof VRMUtils.combineSkeletons === 'function') {
          VRMUtils.combineSkeletons(gltf.scene);
        }
      } catch {
        // Ignore optional optimization edge cases on custom VRM exports
      }
      // Rotate VRM 0.x models to face +Z matching Three.js right-handed convention
      VRMUtils.rotateVRM0(vrm);
      root = vrm.scene;
    } else if (ext === 'vrm') {
      vrm = null;
    }

    configureTextureColorSpaces(root, maxAnisotropy);

    // Anchor model feet strictly at y = 0 and center horizontally on X/Z
    const preBox = new THREE.Box3().setFromObject(root);
    const center = new THREE.Vector3();
    preBox.getCenter(center);
    if (Number.isFinite(preBox.min.y)) {
      root.position.y -= preBox.min.y;
    }
    if (Number.isFinite(center.x) && Number.isFinite(center.z)) {
      root.position.x -= center.x;
      root.position.z -= center.z;
    }

    const { stats, materials } = collectModelMetadata(root, vrm);

    return {
      source: ext as 'glb' | 'gltf' | 'vrm',
      fileName: file.name,
      object: root,
      vrm,
      animations: gltf.animations ?? [],
      stats,
      materials,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Loads an external .vrma animation file and retargets it to the active VRM
 * (or falls back to raw embedded glTF animations when testing on non-VRM models).
 */
export async function loadVrmaAnimationFromFile(
  file: File,
  vrm: VRM | null,
): Promise<THREE.AnimationClip[]> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext !== 'vrma') {
    throw new Error('Selecciona un archivo de animación con extensión .vrma.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMAnimationLoaderPlugin(parser));
    const gltf = await loader.loadAsync(objectUrl);

    const vrmAnimations = (gltf.userData.vrmAnimations as VRMAnimation[] | undefined) ?? [];
    if (vrm && vrmAnimations.length > 0) {
      return vrmAnimations.map((anim, i) => {
        const clip = createVRMAnimationClip(anim, vrm);
        clip.name = clip.name || `${file.name.replace(/\.vrma$/i, '')} ${i + 1}`.trim();
        return clip;
      });
    }

    if (gltf.animations && gltf.animations.length > 0) {
      return gltf.animations.map((clip, i) => {
        const cloned = clip.clone();
        cloned.name = cloned.name || `${file.name.replace(/\.vrma$/i, '')} ${i + 1}`.trim();
        return cloned;
      });
    }

    throw new Error(
      vrm
        ? 'El archivo .vrma no contiene pistas de animación válidas.'
        : 'Para reproducir clips .vrma primero carga un avatar .vrm compatible.',
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Recursively disposes geometries, materials, and textures owned by a loaded
 * model so GPU memory does not leak when switching between uploaded files.
 */
export function disposeModelResources(root: THREE.Object3D | null): void {
  if (!root) return;

  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();
  const disposedTextures = new Set<THREE.Texture>();

  root.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      if (node.geometry && !disposedGeometries.has(node.geometry)) {
        node.geometry.dispose();
        disposedGeometries.add(node.geometry);
      }

      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const mat of mats) {
        if (!mat || disposedMaterials.has(mat)) continue;
        disposedMaterials.add(mat);

        for (const value of Object.values(mat)) {
          if (value instanceof THREE.Texture && !disposedTextures.has(value)) {
            value.dispose();
            disposedTextures.add(value);
          }
        }
        mat.dispose();
      }
    }
  });
}
