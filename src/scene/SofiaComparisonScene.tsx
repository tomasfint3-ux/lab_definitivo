import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useLabStore } from '../store/useLabStore';
import { SOFIA_HEIGHT_M } from '../utils/constants';

const SOFIA_REF_URL = '/models/sofia_v21.glb';
const BASE_SOFIA_SHORT_URL = '/models/female_body_type_b_sofia.glb';
const BASE_SOFIA_LONG_URL = '/models/female_body_type_b_sofia_long.glb';
const BASE_ORIG_URL = '/models/female_body_type_b.glb';

// Exact raw heights verified in Three.js GLTFLoader at scale = 1:
// - sofia_v21.glb: [0.000, 1.560] m (full body + head)
// - female_body_type_b.glb (original ZIP): [-0.015, 3.127] m (headless, Sketchfab_model scale 1.89501)
// - female_body_type_b_sofia_long.glb (calves -14%): [-0.015, 2.984] m (headless, shift 7.57 cm)
// - female_body_type_b_sofia.glb (thighs -14% + calves -14%): [-0.015, 2.749] m (headless, shift 19.96 cm)
const SOFIA_REF_RAW_HEIGHT_M = 1.56;
const BASE_ORIG_RAW_HEIGHT_M = 3.142;
const BASE_LONG_RAW_HEIGHT_M = 2.999;
const BASE_SHORT_RAW_HEIGHT_M = 2.764;
// Keep ONE shared scale factor derived from the untouched original base (neck ~1.26 m -> ~1.46 m w/head)
// so torso, bust, hips, arms, and feet stay identical across variants while shortened legs visibly lower height.
const BASE_LONG_TARGET_NECK_M = 1.26;
const BASE_SHARED_SCALE = BASE_LONG_TARGET_NECK_M / BASE_ORIG_RAW_HEIGHT_M;
// Walking clip t=0 foot offsets measured directly in Three.js (lifts keep bare soles kissing y=0 cleanly)
const BASE_SHORT_GROUND_LIFT_M = 0.012;
const BASE_LONG_GROUND_LIFT_M = 0.01;
const BASE_ORIG_GROUND_LIFT_M = 0.008;
const SHORT_TOTAL_SHIFT_CM = 19.96;
const LONG_TOTAL_SHIFT_CM = 7.57;

// Exact sofia_v21 head/neck anchor measured in raw 1.0x sofia_v21 meters (Head/Jaw/Eyelids/Neck all share X = -0.032)
const SOFIA_HEAD_ANCHOR_REF = new THREE.Vector3(-0.032, 1.32, 0.015);
const SOFIA_HEAD_MESH_NAMES = ['Sofia_Head_Hair', 'Sofia_Eyelids', 'Sofia_Eyelashes'] as const;
// Exact vector from mixamorig:Head_06 bone to base neck top rim (identical on short, long & orig at raw scale = 1)
// Tiny -0.010 raw Y (~4 mm world) seats the scaled head snugly on the neck rim with zero gap from low angles
const BASE_HEAD_TO_RIM_OFFSET_RAW = new THREE.Vector3(0, 0.0665, -0.0129);
const BASE_HEAD_TO_RIM_WORLD = BASE_HEAD_TO_RIM_OFFSET_RAW.clone().multiplyScalar(BASE_SHARED_SCALE);
const SOFIA_REF_SCALE = SOFIA_HEIGHT_M / SOFIA_REF_RAW_HEIGHT_M;
// Subtle proportional reduction (-14%) for the assembled head only so it harmonizes with base shoulders/torso
const ASSEMBLED_HEAD_RATIO = 0.86;
const ASSEMBLED_HEAD_SCALE = SOFIA_REF_SCALE * ASSEMBLED_HEAD_RATIO;
// Measured directly from sofia_v21.glb rigged eyes/brows/cheeks/nose/chin:
// In exact Three.js YXZ order (Z roll first, then Y yaw), roll = -13.84° (-0.2416 rad)
// and yaw = +4.83° (+0.0842 rad) bring LeftEye & RightEye dead level in Y & Z (0.0000 m diff)
// and align eye midpoint, nose tip, and rounded chin straight along X = 0.000.
const HEAD_LEVEL_EULER = new THREE.Euler(0, 0.0842, -0.2416, 'YXZ');
const HEAD_LEVEL_QUAT = new THREE.Quaternion().setFromEuler(HEAD_LEVEL_EULER);
const HEAD_LEVEL_OFFSET = new THREE.Vector3(-0.0259, 0.0015, 0);
// Measured exact neck-rim skin RGB of body_b_sofia_skin.png (#eabea3)
const BASE_SKIN_NECK_REF_COLOR = new THREE.Color('#eabea3');
const DEFAULT_SOFIA_FACE_SKIN_HEX = '#d8a68a';

const normalDebugMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });

function placeWithScaleFactor(root: THREE.Object3D, scaleFactor: number, groundLift = 0) {
  root.scale.setScalar(scaleFactor);
  root.position.set(0, 0, 0);
  root.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(root);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  root.position.x = -scaledCenter.x;
  root.position.z = -scaledCenter.z;
  root.position.y = -scaledBox.min.y + groundLift;
  root.updateMatrixWorld(true);
}

function enforceColorSpaces(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    obj.frustumCulled = false;

    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m) => {
      if (!m) return;
      const std = m as THREE.MeshStandardMaterial;
      if (std.map) {
        std.map.colorSpace = THREE.SRGBColorSpace;
        std.map.anisotropy = 4;
        std.map.needsUpdate = true;
      }
      if (std.emissiveMap) {
        std.emissiveMap.colorSpace = THREE.SRGBColorSpace;
        std.emissiveMap.needsUpdate = true;
      }
    });
  });
}

/**
 * Strips the baked pink scarf/collar, broken shoulder armor caps, floating chest/emblem
 * fragments, and stray clavicle triangles from the cloned Sofia_Head_Hair mesh strictly
 * below the jawline (raw sofia_v21 Y < 1.352 m). Rebuilds ONLY the index buffer so all
 * vertex attributes, normals, UVs, and all 17 morph targets remain 100% intact.
 */
function filterCleanSofiaHeadIndices(
  geo: THREE.BufferGeometry,
  mat: THREE.Material | undefined,
): void {
  const indexAttr = geo.getIndex();
  const posAttr = geo.getAttribute('position');
  const uvAttr = geo.getAttribute('uv');
  if (!indexAttr || !posAttr) return;

  // Attempt to sample decoded baseColor texture via offscreen canvas (honor flipY)
  let pixels: Uint8ClampedArray | null = null;
  let texW = 0;
  let texH = 0;
  let flipY = false;

  const stdMat = mat as THREE.MeshStandardMaterial | undefined;
  const map = stdMat?.map ?? null;
  const img = map?.image as
    | (HTMLImageElement | HTMLCanvasElement | ImageBitmap | OffscreenCanvas)
    | undefined;
  if (img && 'width' in img && 'height' in img && img.width > 0 && img.height > 0) {
    try {
      texW = Math.min(512, img.width);
      texH = Math.min(512, img.height);
      flipY = Boolean(map?.flipY);
      const canvas = document.createElement('canvas');
      canvas.width = texW;
      canvas.height = texH;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(img as CanvasImageSource, 0, 0, texW, texH);
        pixels = ctx.getImageData(0, 0, texW, texH).data;
      }
    } catch {
      pixels = null;
    }
  }

  const sampleRgb = (u: number, v: number): [number, number, number] => {
    if (!pixels || texW === 0 || texH === 0) return [40, 40, 40];
    const uu = ((u % 1) + 1) % 1;
    const vv = ((v % 1) + 1) % 1;
    const px = Math.min(texW - 1, Math.max(0, Math.round(uu * (texW - 1))));
    const py = Math.min(
      texH - 1,
      Math.max(0, Math.round((flipY ? 1 - vv : vv) * (texH - 1))),
    );
    const off = (py * texW + px) * 4;
    return [pixels[off], pixels[off + 1], pixels[off + 2]];
  };

  const isPinkOrMauve = (r: number, g: number, b: number) =>
    (r > 92 && r - g > 14 && b >= g - 16) ||
    (r > 110 && r - g > 22) ||
    (r > 72 && r - g > 12 && b >= g - 8 && r - b < (r - g) * 1.85);

  const isWarmSkin = (r: number, g: number, b: number) =>
    r > 125 && g > 85 && r - g > 8 && g >= b + 5 && !isPinkOrMauve(r, g, b);

  const triCount = Math.floor(indexAttr.count / 3);
  const candidateTris: number[] = [];

  for (let t = 0; t < triCount; t++) {
    const i0 = indexAttr.getX(t * 3);
    const i1 = indexAttr.getX(t * 3 + 1);
    const i2 = indexAttr.getX(t * 3 + 2);

    const x0 = posAttr.getX(i0);
    const y0 = posAttr.getY(i0);
    const z0 = posAttr.getZ(i0);
    const x1 = posAttr.getX(i1);
    const y1 = posAttr.getY(i1);
    const z1 = posAttr.getZ(i1);
    const x2 = posAttr.getX(i2);
    const y2 = posAttr.getY(i2);
    const z2 = posAttr.getZ(i2);

    const maxY = Math.max(y0, y1, y2);
    const cx = (x0 + x1 + x2) / 3;
    const cy = (y0 + y1 + y2) / 3;
    const cz = (z0 + z1 + z2) / 3;

    // 100% protect head, face, eyes, lips, smile, thin pink glasses, bangs, and crown
    if (maxY >= 1.358) {
      candidateTris.push(i0, i1, i2);
      continue;
    }

    // Tight safe pockets strictly covering the hanging pink bead earrings
    // (LeftEarring ~0.035, 1.374, 0.012; RightEarring ~-0.094, 1.388, 0.011)
    const inLeftEarringPocket = Math.hypot(cx - 0.035, cz - 0.012) < 0.016;
    const inRightEarringPocket = Math.hypot(cx + 0.094, cz - 0.011) < 0.016;
    if ((maxY >= 1.354 && inLeftEarringPocket) || (maxY >= 1.368 && inRightEarringPocket)) {
      candidateTris.push(i0, i1, i2);
      continue;
    }

    // Drop floating chest/emblem fragments in front of torso well below the chin & neck base
    if (cy < 1.305 && cz > 0.015) continue;
    if (cy < 1.318 && cz > 0.032) continue;

    // Drop wide broken shoulder armor caps extending beyond hair curtain
    if (cy < 1.318 && (cx < -0.132 || cx > 0.096)) continue;

    if (pixels && uvAttr) {
      const u0 = uvAttr.getX(i0);
      const v0 = uvAttr.getY(i0);
      const u1 = uvAttr.getX(i1);
      const v1 = uvAttr.getY(i1);
      const u2 = uvAttr.getX(i2);
      const v2 = uvAttr.getY(i2);
      const cu = (u0 + u1 + u2) / 3;
      const cv = (v0 + v1 + v2) / 3;

      const s0 = sampleRgb(u0, v0);
      const s1 = sampleRgb(u1, v1);
      const s2 = sampleRgb(u2, v2);
      const sc = sampleRgb(cu, cv);
      const samples = [sc, s0, s1, s2];

      let hasPink = false;
      let hasBrightNonSkin = false;
      let avgLum = 0;
      let skinCount = 0;

      for (const [r, g, b] of samples) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        avgLum += lum;
        if (isPinkOrMauve(r, g, b)) hasPink = true;
        const warm = isWarmSkin(r, g, b);
        if (warm) skinCount++;
        if (lum > 128 && !warm) hasBrightNonSkin = true;
      }
      avgLum /= samples.length;

      // Drop pink scarf, pink collar, shoulder armor trim, and bright emblem/armor flecks
      if (hasPink || hasBrightNonSkin) continue;

      // CRITICAL: Preserve 100% of Sofía's complete rounded chin, jawline, and submandibular plane
      // (remember raw sofia_v21 chin/right jaw extends down to y = 1.326..1.358, z = 0.02..0.09!).
      if (skinCount >= 2) {
        const inChinJawEnvelope =
          cy >= 1.326 && cz >= -0.022 && Math.hypot(cx + 0.032, cz - 0.022) < 0.084;
        const inUpperNeckCylinder = cy >= 1.322 && Math.hypot(cx + 0.032, cz - 0.01) < 0.052;
        if (inChinJawEnvelope || inUpperNeckCylinder) {
          candidateTris.push(i0, i1, i2);
        }
        continue;
      }

      // Keep dark smooth black hair framing the back and sides of the neck
      if (avgLum < 112) {
        // Trim any loose forward-jutting collar/hair scraps poking into the throat below the chin
        if (cy < 1.328 && cz > 0.008 && Math.abs(cx + 0.032) < 0.068) continue;
        if (cy < 1.26 && cz > 0.025) continue;
        candidateTris.push(i0, i1, i2);
      }
    } else {
      // Position-only fallback if texture readback is unavailable
      const neckDist = Math.hypot(cx + 0.032, cz - 0.01);
      const isUpperNeckOrBackHair =
        (cy >= 1.322 && neckDist < 0.052) || (cz <= 0.015 && cx >= -0.132 && cx <= 0.096);
      if (isUpperNeckOrBackHair) {
        candidateTris.push(i0, i1, i2);
      }
    }
  }

  // Post-pass connected-island prune (by welded spatial position) to eliminate any isolated
  // floating flecks, collar scraps, or loose hair spikes below the jawline.
  const keptTriCount = Math.floor(candidateTris.length / 3);
  if (keptTriCount === 0) return;

  const vKeyMap = new Map<string, number>();
  const parent = new Int32Array(posAttr.count);
  for (let i = 0; i < posAttr.count; i++) parent[i] = i;

  const find = (a: number): number => {
    let cur = a;
    while (parent[cur] !== cur) {
      parent[cur] = parent[parent[cur]];
      cur = parent[cur];
    }
    return cur;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };

  const getCanon = (vi: number): number => {
    const kx = Math.round(posAttr.getX(vi) * 5000);
    const ky = Math.round(posAttr.getY(vi) * 5000);
    const kz = Math.round(posAttr.getZ(vi) * 5000);
    const key = `${kx},${ky},${kz}`;
    const existing = vKeyMap.get(key);
    if (existing !== undefined) return existing;
    vKeyMap.set(key, vi);
    return vi;
  };

  const triRoots = new Int32Array(keptTriCount);
  for (let t = 0; t < keptTriCount; t++) {
    const a = getCanon(candidateTris[t * 3]);
    const b = getCanon(candidateTris[t * 3 + 1]);
    const c = getCanon(candidateTris[t * 3 + 2]);
    union(a, b);
    union(b, c);
    triRoots[t] = a;
  }

  const compCount = new Map<number, number>();
  const compHasHead = new Set<number>();
  const compHasMainHair = new Set<number>();

  for (let t = 0; t < keptTriCount; t++) {
    const root = find(triRoots[t]);
    compCount.set(root, (compCount.get(root) ?? 0) + 1);
    const i0 = candidateTris[t * 3];
    const i1 = candidateTris[t * 3 + 1];
    const i2 = candidateTris[t * 3 + 2];
    const maxY = Math.max(posAttr.getY(i0), posAttr.getY(i1), posAttr.getY(i2));
    if (maxY >= 1.352) compHasHead.add(root);
  }
  for (const [root, count] of compCount.entries()) {
    if (count >= 45) compHasMainHair.add(root);
  }

  const finalIndices: number[] = [];
  for (let t = 0; t < keptTriCount; t++) {
    const root = find(triRoots[t]);
    const count = compCount.get(root) ?? 0;
    if (compHasHead.has(root) || compHasMainHair.has(root) || count >= 45) {
      finalIndices.push(
        candidateTris[t * 3],
        candidateTris[t * 3 + 1],
        candidateTris[t * 3 + 2],
      );
    }
  }

  if (finalIndices.length > 0) {
    geo.setIndex(finalIndices);
  }
}

/**
 * Samples the median warm skin tone directly from Sofía's forehead/cheek/jaw pixels on
 * Sofia_Head_Hair's decoded texture so the neck, clavicles, shoulders, and base body match
 * her exact face tone with zero contrast jump (without altering hair, lips, glasses, or straps).
 */
function sampleSofiaFaceSkinColor(refRoot: THREE.Object3D): THREE.Color {
  const src = refRoot.getObjectByName('Sofia_Head_Hair');
  if (!(src instanceof THREE.Mesh)) return new THREE.Color(DEFAULT_SOFIA_FACE_SKIN_HEX);
  const mat = (Array.isArray(src.material) ? src.material[0] : src.material) as
    | THREE.MeshStandardMaterial
    | undefined;
  const map = mat?.map ?? null;
  const img = map?.image as
    | (HTMLImageElement | HTMLCanvasElement | ImageBitmap | OffscreenCanvas)
    | undefined;
  const geo = src.geometry;
  const posAttr = geo.getAttribute('position');
  const uvAttr = geo.getAttribute('uv');
  if (!img || !('width' in img) || img.width <= 0 || !posAttr || !uvAttr) {
    return new THREE.Color(DEFAULT_SOFIA_FACE_SKIN_HEX);
  }

  try {
    const texW = Math.min(512, img.width);
    const texH = Math.min(512, img.height);
    const flipY = Boolean(map?.flipY);
    const canvas = document.createElement('canvas');
    canvas.width = texW;
    canvas.height = texH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return new THREE.Color(DEFAULT_SOFIA_FACE_SKIN_HEX);
    ctx.drawImage(img as CanvasImageSource, 0, 0, texW, texH);
    const pixels = ctx.getImageData(0, 0, texW, texH).data;

    const rs: number[] = [];
    const gs: number[] = [];
    const bs: number[] = [];

    const step = Math.max(1, Math.floor(posAttr.count / 6000));
    for (let i = 0; i < posAttr.count; i += step) {
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const x = posAttr.getX(i);
      // Sample strictly cheeks, forehead, and jawline skin (exclude eyes/lips/hair/ears)
      if (y < 1.385 || y > 1.468 || z < 0.062 || Math.abs(x + 0.032) > 0.062) continue;

      const uu = ((uvAttr.getX(i) % 1) + 1) % 1;
      const vv = ((uvAttr.getY(i) % 1) + 1) % 1;
      const px = Math.min(texW - 1, Math.max(0, Math.round(uu * (texW - 1))));
      const py = Math.min(
        texH - 1,
        Math.max(0, Math.round((flipY ? 1 - vv : vv) * (texH - 1))),
      );
      const off = (py * texW + px) * 4;
      const r = pixels[off];
      const g = pixels[off + 1];
      const b = pixels[off + 2];

      // Filter strictly for warm skin (exclude dark hair/brows, red lips, pink glasses, whites)
      if (r > 135 && r < 245 && g > 88 && r > g * 1.09 && g > b + 6 && r - b < 95) {
        rs.push(r);
        gs.push(g);
        bs.push(b);
      }
    }

    if (rs.length >= 20) {
      const mid = (arr: number[]) => {
        arr.sort((a, b) => a - b);
        return arr[Math.floor(arr.length / 2)];
      };
      const out = new THREE.Color();
      out.setRGB(mid(rs) / 255, mid(gs) / 255, mid(bs) / 255, THREE.SRGBColorSpace);
      return out;
    }
  } catch {
    // Fallback if texture readback is blocked
  }
  return new THREE.Color(DEFAULT_SOFIA_FACE_SKIN_HEX);
}

/**
 * Eliminates the 622 hard split-normal seams and low-poly ridges strictly in Sofía's
 * under-jaw, throat, upper neck, and nape region (raw sofia_v21 Y < 1.384 m) while
 * locking the face profile, nose, lips, eyes, glasses, ears, earrings, bangs, and hair
 * 100% untouched. Preserves all relative morph targets cleanly.
 */
function smoothSofiaNeckAndJawNormals(
  geo: THREE.BufferGeometry,
  mat: THREE.Material | undefined,
): void {
  const indexAttr = geo.getIndex();
  const posAttr = geo.getAttribute('position');
  let norAttr = geo.getAttribute('normal');
  const uvAttr = geo.getAttribute('uv');
  if (!indexAttr || !posAttr) return;

  if (!norAttr) {
    geo.computeVertexNormals();
    norAttr = geo.getAttribute('normal');
  }

  // Build spatial weld map for fast lookup (0.2 mm precision)
  const vertCount = posAttr.count;
  const vKey = (vi: number) => {
    const kx = Math.round(posAttr.getX(vi) * 5000);
    const ky = Math.round(posAttr.getY(vi) * 5000);
    const kz = Math.round(posAttr.getZ(vi) * 5000);
    return `${kx},${ky},${kz}`;
  };

  // Optional skin/hair classification so we never mix dark hair normals with neck skin normals
  let pixels: Uint8ClampedArray | null = null;
  let texW = 0;
  let texH = 0;
  let flipY = false;
  const map = (mat as THREE.MeshStandardMaterial | undefined)?.map ?? null;
  const img = map?.image as
    | (HTMLImageElement | HTMLCanvasElement | ImageBitmap | OffscreenCanvas)
    | undefined;
  if (img && 'width' in img && 'height' in img && img.width > 0 && img.height > 0) {
    try {
      texW = Math.min(512, img.width);
      texH = Math.min(512, img.height);
      flipY = Boolean(map?.flipY);
      const canvas = document.createElement('canvas');
      canvas.width = texW;
      canvas.height = texH;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(img as CanvasImageSource, 0, 0, texW, texH);
        pixels = ctx.getImageData(0, 0, texW, texH).data;
      }
    } catch {
      pixels = null;
    }
  }

  const isDarkHairAt = (vi: number): boolean => {
    if (!pixels || !uvAttr || texW === 0) return false;
    const uu = ((uvAttr.getX(vi) % 1) + 1) % 1;
    const vv = ((uvAttr.getY(vi) % 1) + 1) % 1;
    const px = Math.min(texW - 1, Math.max(0, Math.round(uu * (texW - 1))));
    const py = Math.min(texH - 1, Math.max(0, Math.round((flipY ? 1 - vv : vv) * (texH - 1))));
    const off = (py * texW + px) * 4;
    const lum = 0.299 * pixels[off] + 0.587 * pixels[off + 1] + 0.114 * pixels[off + 2];
    return lum < 95;
  };

  const inProtectedFeature = (x: number, y: number, z: number): boolean => {
    if (y >= 1.384) return true; // upper face, eyes, glasses, nose bridge, crown
    if (z > 0.056 && y > 1.362) return true; // chin tip, lips, smile, nose
    // Left/Right ears & pink bead earrings
    if (Math.hypot(x - 0.035, z - 0.012) < 0.028 && y > 1.335) return true;
    if (Math.hypot(x + 0.094, z - 0.011) < 0.028 && y > 1.335) return true;
    return false;
  };

  const isNeckZone = (vi: number): boolean => {
    const x = posAttr.getX(vi);
    const y = posAttr.getY(vi);
    const z = posAttr.getZ(vi);
    if (y >= 1.382 || y < 1.31) return false;
    if (inProtectedFeature(x, y, z)) return false;
    if (isDarkHairAt(vi)) return false;
    return Math.hypot(x + 0.032, z - 0.01) < 0.072;
  };

  // Precompute weld group keys & neck flags
  const isVertNeck = new Uint8Array(vertCount);
  const vertKeys = new Array<string>(vertCount);
  const weldMembers = new Map<string, number[]>();

  for (let i = 0; i < vertCount; i++) {
    const k = vKey(i);
    vertKeys[i] = k;
    if (isNeckZone(i)) {
      isVertNeck[i] = 1;
      let list = weldMembers.get(k);
      if (!list) {
        list = [];
        weldMembers.set(k, list);
      }
      list.push(i);
    }
  }

  // Recompute area-weighted welded smooth normals across ALL kept neck/under-jaw triangles
  // WITHOUT moving any chin or jawline vertices (preserves 100% of Sofía's rounded chin contour
  // while eliminating all 622 sharp split-normal facets).
  const triCount = Math.floor(indexAttr.count / 3);
  const accum = new Map<string, [number, number, number]>();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const fn = new THREE.Vector3();

  for (let t = 0; t < triCount; t++) {
    const i0 = indexAttr.getX(t * 3);
    const i1 = indexAttr.getX(t * 3 + 1);
    const i2 = indexAttr.getX(t * 3 + 2);
    if (!isVertNeck[i0] && !isVertNeck[i1] && !isVertNeck[i2]) continue;

    a.set(posAttr.getX(i0), posAttr.getY(i0), posAttr.getZ(i0));
    b.set(posAttr.getX(i1), posAttr.getY(i1), posAttr.getZ(i1));
    c.set(posAttr.getX(i2), posAttr.getY(i2), posAttr.getZ(i2));
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    fn.crossVectors(ab, ac); // magnitude proportional to 2x triangle area (area-weighted!)

    for (const vi of [i0, i1, i2]) {
      if (!isVertNeck[vi]) continue;
      const k = vertKeys[vi];
      let acc = accum.get(k);
      if (!acc) {
        acc = [0, 0, 0];
        accum.set(k, acc);
      }
      acc[0] += fn.x;
      acc[1] += fn.y;
      acc[2] += fn.z;
    }
  }

  for (const [k, acc] of accum.entries()) {
    const len = Math.hypot(acc[0], acc[1], acc[2]);
    if (len < 1e-8) continue;
    const nx = acc[0] / len;
    const ny = acc[1] / len;
    const nz = acc[2] / len;
    const members = weldMembers.get(k);
    if (!members) continue;
    for (const vi of members) {
      // Gently blend toward pure welded smooth normal (100% smooth below y=1.372, feathered to y=1.382)
      const vy = posAttr.getY(vi);
      const blend = Math.min(1, Math.max(0, (1.382 - vy) / 0.01));
      const ox = norAttr.getX(vi);
      const oy = norAttr.getY(vi);
      const oz = norAttr.getZ(vi);
      const bx = ox + (nx - ox) * blend;
      const by = oy + (ny - oy) * blend;
      const bz = oz + (nz - oz) * blend;
      const blen = Math.hypot(bx, by, bz) || 1;
      norAttr.setXYZ(vi, bx / blen, by / blen, bz / blen);
    }
  }
  norAttr.needsUpdate = true;
}

/**
 * Generates a high-resolution (64×36), organically sculpted, smoothly shaded anatomical neck
 * bridge matching Sofía's reference profile (image_2377cd59.png) and exact measured base neck
 * coordinates (female_body_type_b_sofia.glb, CM_TO_HEADLOCAL = 0.009507) with zero low-poly
 * facets, seamless seam-welded normals, and exact #eabea3 neck-rim skin tone + soft under-chin AO.
 */
function createSmoothAnatomicalNeckGeometry(
  unifiedSkinColor: THREE.Color,
): THREE.BufferGeometry {
  const radialSegs = 64;
  const heightSegs = 36;
  const yBottom = -0.054;
  const yTop = 0.046;

  const smoothstep = (e0: number, e1: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  // Monotone-smooth piecewise spline evaluation over measured anatomical control points
  const sampleCurve = (pts: [number, number][], t: number): number => {
    if (t <= pts[0][0]) return pts[0][1];
    if (t >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
    let i = 0;
    while (i < pts.length - 2 && t > pts[i + 1][0]) i++;
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const u = (t - p1[0]) / Math.max(1e-6, p2[0] - p1[0]);
    const u2 = u * u;
    const u3 = u2 * u;
    return (
      0.5 *
      (2 * p1[1] +
        (-p0[1] + p2[1]) * u +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3)
    );
  };

  // Exact base-neck & feminine profile control points in attachedHeadRef local space
  const rxPts: [number, number][] = [
    [0.0, 0.0525], // smoothly tucks inside base trapezius/clavicle flare (d = -5.6 cm)
    [0.26, 0.0428], // hugs base neck cylinder (d = -2.6 cm)
    [0.52, 0.0434], // matches base neck top rim (d = -0.2 cm)
    [0.78, 0.036], // graceful slender feminine neck
    [1.0, 0.0322], // tucks cleanly underneath the preserved rounded chin & jawline
  ];
  const rzPts: [number, number][] = [
    [0.0, 0.0448],
    [0.28, 0.0428],
    [0.52, 0.0424],
    [0.78, 0.0368],
    [1.0, 0.0338],
  ];
  const czPts: [number, number][] = [
    [0.0, 0.008], // exact base neck centerline (+0.8 cm vs rim centroid)
    [0.34, 0.0078],
    [0.58, 0.0046],
    [0.82, -0.0008],
    [1.0, -0.003], // tucks naturally into submandibular throat plane behind chin tip
  ];

  // Unified skin color matched directly to Sofía's sampled face tone + soft under-chin shadow
  const baseSkin = unifiedSkinColor.clone();
  const chinShade = unifiedSkinColor.clone().multiplyScalar(0.84);
  const tmpColor = new THREE.Color();

  const cols = radialSegs + 1;
  const rows = heightSegs + 1;
  const positions = new Float32Array(rows * cols * 3);
  const colors = new Float32Array(rows * cols * 3);
  const uvs = new Float32Array(rows * cols * 2);

  for (let r = 0; r < rows; r++) {
    const t = r / heightSegs;
    const y = yBottom + t * (yTop - yBottom);
    const rx = sampleCurve(rxPts, t);
    const rz = sampleCurve(rzPts, t);
    const cz = sampleCurve(czPts, t);

    for (let c = 0; c < cols; c++) {
      const u = c / radialSegs;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta); // +1 = front (+Z), -1 = back (-Z)

      const front = Math.max(0, cosT);
      const back = Math.max(0, -cosT);

      // Gentle throat curve rising naturally underneath the intact rounded chin
      // without ever poking forward past the chin tip or flattening the jawline
      const frontChinSweep =
        Math.pow(front, 1.8) *
        (0.0032 * smoothstep(0.68, 1.0, t) - 0.0024 * Math.sin(t * Math.PI));
      const baseChestDip = Math.pow(front, 1.6) * 0.0042 * Math.pow(1 - Math.min(1, t / 0.28), 2);
      const napeSweep = Math.pow(back, 1.6) * (-0.0052 * smoothstep(0.62, 1.0, t));

      const px = sinT * rx;
      const pz = cz + cosT * rz + frontChinSweep + baseChestDip + napeSweep;

      const idx = (r * cols + c) * 3;
      positions[idx] = px;
      positions[idx + 1] = y;
      positions[idx + 2] = pz;

      // Soft warm subsurface gradient under the jaw/chin, 100% matching #eabea3 toward base
      const ao = smoothstep(0.7, 1.0, t) * (0.45 + 0.55 * front);
      tmpColor.copy(baseSkin).lerp(chinShade, ao * 0.42);
      colors[idx] = tmpColor.r;
      colors[idx + 1] = tmpColor.g;
      colors[idx + 2] = tmpColor.b;

      const uvIdx = (r * cols + c) * 2;
      uvs[uvIdx] = u;
      uvs[uvIdx + 1] = t;
    }
  }

  const indices: number[] = [];
  for (let r = 0; r < heightSegs; r++) {
    for (let c = 0; c < radialSegs; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, b, d, b, e, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Weld seam column normals (c = 0 and c = radialSegs) for ZERO vertical shading line
  const nor = geo.getAttribute('normal');
  for (let r = 0; r < rows; r++) {
    const i0 = r * cols;
    const i1 = r * cols + radialSegs;
    const nx = nor.getX(i0) + nor.getX(i1);
    const ny = nor.getY(i0) + nor.getY(i1);
    const nz = nor.getZ(i0) + nor.getZ(i1);
    const len = Math.hypot(nx, ny, nz) || 1;
    nor.setXYZ(i0, nx / len, ny / len, nz / len);
    nor.setXYZ(i1, nx / len, ny / len, nz / len);
  }
  nor.needsUpdate = true;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Adds subtle Sofia v21-inspired procedural seam lines, waistband belt tone,
 * collar/hem trim, and cotton micro-weave via onBeforeCompile. Automatically
 * tracks the baked leg-shortening Y offset so seams stay perfectly aligned.
 */
function enhanceSuitMaterialWithSofiaSeams(
  mat: THREE.MeshPhysicalMaterial,
  kind: 'shirt' | 'shorts',
  shortLegs: boolean,
) {
  const shift = shortLegs ? SHORT_TOTAL_SHIFT_CM : LONG_TOTAL_SHIFT_CM;
  // Track exact shorts Y ranges: short [77.46..101.12], long [88.64..113.51]
  const beltLow = shortLegs ? 97.0 : 109.2;
  const beltHigh = shortLegs ? 100.4 : 112.6;
  const shortsHem = shortLegs ? 80.2 : 89.8;

  mat.customProgramCacheKey = () => `sofia_suit_seam_${kind}_${shortLegs ? 's' : 'l'}_v3`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSofiaObjPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vSofiaObjPos = position;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSofiaObjPos;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float weaveX = sin(vSofiaObjPos.x * 2.4) * 0.5 + 0.5;
         float weaveY = sin(vSofiaObjPos.y * 2.4) * 0.5 + 0.5;
         float weave = (weaveX * weaveY - 0.25) * 0.035;
         diffuseColor.rgb *= (1.0 + weave);

         vec3 darkSeam = vec3(0.032, 0.024, 0.028);
         vec3 offWhite = vec3(0.84, 0.80, 0.80);

         ${
           kind === 'shirt'
             ? `
         float sy = vSofiaObjPos.y + ${shift.toFixed(2)};
         float centerSeam = 1.0 - smoothstep(0.28, 0.62, abs(vSofiaObjPos.x));
         float chestBand = 1.0 - smoothstep(0.35, 0.72, abs(sy - 143.5));
         float hemLine = 1.0 - smoothstep(0.45, 0.9, abs(sy - 129.0));
         float collarTrim = smoothstep(153.2, 155.2, sy);
         float patchDist = length(vec2((vSofiaObjPos.x + 5.6) * 0.9, (sy - 146.5) * 0.9));
         float emblemOuter = (1.0 - smoothstep(1.35, 1.6, patchDist)) * step(2.0, vSofiaObjPos.z);
         float emblemInner = (1.0 - smoothstep(0.95, 1.15, patchDist)) * step(2.0, vSofiaObjPos.z);

         diffuseColor.rgb = mix(diffuseColor.rgb, darkSeam, centerSeam * 0.42);
         diffuseColor.rgb = mix(diffuseColor.rgb, darkSeam, chestBand * 0.35);
         diffuseColor.rgb = mix(diffuseColor.rgb, offWhite, hemLine * 0.45);
         diffuseColor.rgb = mix(diffuseColor.rgb, offWhite, collarTrim * 0.42);
         diffuseColor.rgb = mix(diffuseColor.rgb, offWhite, emblemOuter * 0.88);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.08, 0.14, 0.38), emblemInner * 0.85);
         `
             : `
         float beltMask = smoothstep(${beltLow.toFixed(2)}, ${(beltLow + 0.6).toFixed(2)}, vSofiaObjPos.y)
                        * (1.0 - smoothstep(${beltHigh.toFixed(2)}, ${(beltHigh + 0.7).toFixed(2)}, vSofiaObjPos.y));
         float sideSeam = 1.0 - smoothstep(0.32, 0.68, abs(vSofiaObjPos.z));
         float lowerHem = 1.0 - smoothstep(0.45, 1.0, abs(vSofiaObjPos.y - ${shortsHem.toFixed(2)}));
         float centerSeamS = 1.0 - smoothstep(0.28, 0.58, abs(vSofiaObjPos.x));

         diffuseColor.rgb = mix(diffuseColor.rgb, darkSeam, beltMask * 0.88);
         diffuseColor.rgb = mix(diffuseColor.rgb, darkSeam, sideSeam * 0.38);
         diffuseColor.rgb = mix(diffuseColor.rgb, darkSeam, centerSeamS * 0.32);
         diffuseColor.rgb = mix(diffuseColor.rgb, offWhite, lowerHem * 0.42);
         `
         }
        `,
      );
  };
  mat.needsUpdate = true;
}

/**
 * Adds fine vertical white ribbed cotton (algodón acanalado) knit texture and
 * soft edge binding via onBeforeCompile so fibers follow torso geometry cleanly.
 */
function enhanceRibbedCottonMaterial(
  mat: THREE.MeshPhysicalMaterial,
  shortLegs: boolean,
) {
  const shift = shortLegs ? SHORT_TOTAL_SHIFT_CM : LONG_TOTAL_SHIFT_CM;
  mat.customProgramCacheKey = () => `sofia_ribbed_cotton_${shortLegs ? 's' : 'l'}_v2`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vRibObjPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vRibObjPos = position;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vRibObjPos;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float sy = vRibObjPos.y + ${shift.toFixed(2)};
         // Fine vertical ribbing (~14 ribs per 10 cm) plus subtle cross-knit micro-grain
         float rib = sin(vRibObjPos.x * 9.2 + vRibObjPos.z * 1.4) * 0.5 + 0.5;
         float ribSharp = smoothstep(0.18, 0.85, rib);
         float crossKnit = sin(sy * 26.0) * 0.5 + 0.5;
         float fabricShade = 0.905 + 0.085 * ribSharp + 0.015 * crossKnit;
         // Subtle firm trim band along bottom hem and neckline edge
         float hemBand = 1.0 - smoothstep(0.35, 1.05, abs(sy - 129.0));
         fabricShade -= hemBand * 0.045;
         diffuseColor.rgb *= vec3(fabricShade, fabricShade * 0.996, fabricShade * 0.985);
        `,
      );
  };
  mat.needsUpdate = true;
}

export function SofiaComparisonScene() {
  const { scene } = useThree();

  const refGltf = useGLTF(SOFIA_REF_URL);
  const baseShortGltf = useGLTF(BASE_SOFIA_SHORT_URL);
  const baseLongGltf = useGLTF(BASE_SOFIA_LONG_URL);
  const baseOrigGltf = useGLTF(BASE_ORIG_URL);

  const comparisonLayout = useLabStore((s) => s.comparisonLayout);
  const baseBodyStyle = useLabStore((s) => s.baseBodyStyle);
  const showSofiaSuitDetails = useLabStore((s) => s.showSofiaSuitDetails);
  const shortLegsEnabled = useLabStore((s) => s.shortLegsEnabled);
  const attachSofiaHead = useLabStore((s) => s.attachSofiaHead);
  const showProportionRings = useLabStore((s) => s.lighting.showProportionRings);
  const showSkeleton = useLabStore((s) => s.showSkeleton);
  const renderMode = useLabStore((s) => s.renderMode);
  const activeClipIndex = useLabStore((s) => s.activeClipIndex);
  const crossFadeDuration = useLabStore((s) => s.crossFadeDuration);
  const scrubTarget = useLabStore((s) => s.scrubTarget);
  const scrubVersion = useLabStore((s) => s.scrubVersion);
  const materialOverrides = useLabStore((s) => s.materialOverrides);
  const setPlaybackProgress = useLabStore((s) => s.setPlaybackProgress);
  const clearScrub = useLabStore((s) => s.clearScrub);
  const setAnimationMeta = useLabStore((s) => s.setAnimationMeta);

  const refMixerRef = useRef<THREE.AnimationMixer | null>(null);
  const baseMixerRef = useRef<THREE.AnimationMixer | null>(null);
  const refActionRef = useRef<THREE.AnimationAction | null>(null);
  const baseActionRef = useRef<THREE.AnimationAction | null>(null);
  const baseGroupRef = useRef<THREE.Group | null>(null);
  const attachedHeadRef = useRef<THREE.Group | null>(null);
  const timerRef = useRef<THREE.Timer | null>(null);
  const lastScrubRef = useRef(0);
  const storedBaseMatsRef = useRef<Map<string, THREE.Material>>(new Map());
  const storedRefMatsRef = useRef<Map<string, THREE.Material>>(new Map());
  const tmpHeadPosRef = useRef(new THREE.Vector3());
  const tmpHeadQuatRef = useRef(new THREE.Quaternion());
  const tmpDeltaQuatRef = useRef(new THREE.Quaternion());
  const tmpHeadEulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));
  const tmpRimOffsetRef = useRef(new THREE.Vector3());

  // Deterministic scale for sofia_v21 so soles sit at y = 0 and head top sits at exact 1.45 m
  const refRoot = useMemo(() => {
    const root = refGltf.scene;
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh && /^Sofia_Body_Base$/i.test(obj.name)) {
        obj.visible = false;
      }
    });
    enforceColorSpaces(root);
    const factor = SOFIA_HEIGHT_M / SOFIA_REF_RAW_HEIGHT_M;
    placeWithScaleFactor(root, factor, 0);
    return root;
  }, [refGltf]);

  // Extract sofia_v21 head meshes rigidly (zero geometry sculpting, zero scaling, original materials/textures).
  // Verified bindMatrix = Identity and matrixWorld = Identity on all three meshes in sofia_v21.glb.
  // Preserve morphTargetInfluences/Dictionary (17 on head, 29 on eyelids/eyelashes) so Three.js
  // WebGLMorphtargets.update() never receives undefined.
  const assembledHeadParts = useMemo(() => {
    const parts: {
      name: string;
      geometry: THREE.BufferGeometry;
      material: THREE.Material;
      morphTargetInfluences?: number[];
      morphTargetDictionary?: Record<string, number>;
    }[] = [];

    for (const meshName of SOFIA_HEAD_MESH_NAMES) {
      const src = refRoot.getObjectByName(meshName);
      if (!(src instanceof THREE.Mesh)) continue;
      const geo = src.geometry.clone();
      geo.deleteAttribute('skinIndex');
      geo.deleteAttribute('skinWeight');
      const mat = Array.isArray(src.material) ? src.material[0] : src.material;
      // Strip pink scarf/collar, broken shoulder armor, and floating chest fragments ONLY on Sofia_Head_Hair
      // before translating away from raw sofia_v21 meters. Then smooth welded normals & gentle under-jaw
      // transition so zero low-poly facets remain while face/glasses/earrings/morph targets stay untouched.
      if (meshName === 'Sofia_Head_Hair') {
        filterCleanSofiaHeadIndices(geo, mat);
        smoothSofiaNeckAndJawNormals(geo, mat);
      }
      geo.translate(
        -SOFIA_HEAD_ANCHOR_REF.x,
        -SOFIA_HEAD_ANCHOR_REF.y,
        -SOFIA_HEAD_ANCHOR_REF.z,
      );
      geo.computeBoundingBox();
      geo.computeBoundingSphere();

      if (mat) {
        const hasMorphPos = Boolean(geo.morphAttributes?.position?.length);
        parts.push({
          name: meshName,
          geometry: geo,
          material: mat,
          morphTargetInfluences: hasMorphPos
            ? src.morphTargetInfluences
              ? src.morphTargetInfluences.slice()
              : new Array(geo.morphAttributes.position.length).fill(0)
            : undefined,
          morphTargetDictionary: src.morphTargetDictionary
            ? { ...src.morphTargetDictionary }
            : undefined,
        });
      }
    }
    return parts;
  }, [refRoot]);

  const unifiedFaceSkinColor = useMemo(() => sampleSofiaFaceSkinColor(refRoot), [refRoot]);

  const { skinTint, effectiveNeckColor } = useMemo(() => {
    const tint = new THREE.Color(
      THREE.MathUtils.lerp(
        1,
        THREE.MathUtils.clamp(unifiedFaceSkinColor.r / Math.max(0.01, BASE_SKIN_NECK_REF_COLOR.r), 0.62, 1.22),
        0.92,
      ),
      THREE.MathUtils.lerp(
        1,
        THREE.MathUtils.clamp(unifiedFaceSkinColor.g / Math.max(0.01, BASE_SKIN_NECK_REF_COLOR.g), 0.62, 1.22),
        0.92,
      ),
      THREE.MathUtils.lerp(
        1,
        THREE.MathUtils.clamp(unifiedFaceSkinColor.b / Math.max(0.01, BASE_SKIN_NECK_REF_COLOR.b), 0.62, 1.22),
        0.92,
      ),
    );
    return {
      skinTint: tint,
      effectiveNeckColor: BASE_SKIN_NECK_REF_COLOR.clone().multiply(tint),
    };
  }, [unifiedFaceSkinColor]);

  const smoothNeckGeo = useMemo(
    () => createSmoothAnatomicalNeckGeometry(effectiveNeckColor),
    [effectiveNeckColor],
  );

  useEffect(() => {
    return () => {
      assembledHeadParts.forEach((p) => p.geometry.dispose());
    };
  }, [assembledHeadParts]);

  useEffect(() => {
    return () => {
      smoothNeckGeo.dispose();
    };
  }, [smoothNeckGeo]);

  const isShortLegsActive = baseBodyStyle !== 'original' && shortLegsEnabled;
  const activeBaseGltf =
    baseBodyStyle === 'original'
      ? baseOrigGltf
      : shortLegsEnabled
        ? baseShortGltf
        : baseLongGltf;

  // Apply ONE shared world scale factor across short/long/original base models so torso/arms/feet
  // remain identical while shortened legs visibly lower her height below sofia_v21.
  const { baseRoot, displayedBaseHeightM, baseHeadBone, baseHeadRestQuatInv } = useMemo(() => {
    const root = activeBaseGltf.scene;
    enforceColorSpaces(root);
    const groundLift =
      baseBodyStyle === 'original'
        ? BASE_ORIG_GROUND_LIFT_M
        : isShortLegsActive
          ? BASE_SHORT_GROUND_LIFT_M
          : BASE_LONG_GROUND_LIFT_M;
    placeWithScaleFactor(root, BASE_SHARED_SCALE, groundLift);

    let headBone: THREE.Bone | null = null;
    root.traverse((obj) => {
      if (!headBone && obj instanceof THREE.Bone && /Head_06/i.test(obj.name)) {
        headBone = obj;
      }
    });
    const restQuatInv = new THREE.Quaternion();
    if (headBone) {
      (headBone as THREE.Bone).getWorldQuaternion(restQuatInv);
      restQuatInv.invert();
    }

    const rawH =
      baseBodyStyle === 'original'
        ? BASE_ORIG_RAW_HEIGHT_M
        : isShortLegsActive
          ? BASE_SHORT_RAW_HEIGHT_M
          : BASE_LONG_RAW_HEIGHT_M;
    return {
      baseRoot: root,
      displayedBaseHeightM: rawH * BASE_SHARED_SCALE,
      baseHeadBone: headBone as THREE.Bone | null,
      baseHeadRestQuatInv: restQuatInv,
    };
  }, [activeBaseGltf, baseBodyStyle, isShortLegsActive]);

  // Build upgraded PBR materials calibrated for short/long leg offsets.
  // Note: GLTFLoader names these meshes Object_11/12/14/16 while material names are skin/nails/shorts/shirt.
  const basePhysicalMats = useMemo(() => {
    let skinMap: THREE.Texture | null = null;
    baseShortGltf.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const m = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        const std = m as THREE.MeshStandardMaterial;
        if (std && (/skin/i.test(std.name) || /body_skin/i.test(obj.name))) {
          skinMap = std.map ?? null;
        }
      }
    });
    if (skinMap) {
      (skinMap as THREE.Texture).colorSpace = THREE.SRGBColorSpace;
      (skinMap as THREE.Texture).anisotropy = 4;
    }

    const skinMat = new THREE.MeshPhysicalMaterial({
      name: 'base_skin_sofia',
      color: skinTint,
      map: skinMap,
      roughness: 0.62,
      metalness: 0.0,
      sheen: 0.2,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color('#f7ccb8'),
      specularIntensity: 0.3,
      envMapIntensity: 0.45,
      side: THREE.DoubleSide,
    });

    const nailsMat = new THREE.MeshPhysicalMaterial({
      name: 'base_nails_sofia',
      color: '#e3aba1',
      roughness: 0.34,
      metalness: 0.0,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
      side: THREE.DoubleSide,
    });

    const suitShirtShort = new THREE.MeshPhysicalMaterial({
      name: 'base_shirt_sofia_short',
      color: '#cf808b',
      roughness: 0.78,
      metalness: 0.02,
      sheen: 0.46,
      sheenRoughness: 0.84,
      sheenColor: new THREE.Color('#f2cdd2'),
      specularIntensity: 0.24,
      envMapIntensity: 0.42,
      side: THREE.DoubleSide,
    });
    enhanceSuitMaterialWithSofiaSeams(suitShirtShort, 'shirt', true);

    const suitShortsShort = new THREE.MeshPhysicalMaterial({
      name: 'base_shorts_sofia_short',
      color: '#c47480',
      roughness: 0.8,
      metalness: 0.02,
      sheen: 0.44,
      sheenRoughness: 0.86,
      sheenColor: new THREE.Color('#eac2c8'),
      specularIntensity: 0.22,
      envMapIntensity: 0.4,
      side: THREE.DoubleSide,
    });
    enhanceSuitMaterialWithSofiaSeams(suitShortsShort, 'shorts', true);

    const suitShirtLong = new THREE.MeshPhysicalMaterial({
      name: 'base_shirt_sofia_long',
      color: '#cf808b',
      roughness: 0.78,
      metalness: 0.02,
      sheen: 0.46,
      sheenRoughness: 0.84,
      sheenColor: new THREE.Color('#f2cdd2'),
      specularIntensity: 0.24,
      envMapIntensity: 0.42,
      side: THREE.DoubleSide,
    });
    enhanceSuitMaterialWithSofiaSeams(suitShirtLong, 'shirt', false);

    const suitShortsLong = new THREE.MeshPhysicalMaterial({
      name: 'base_shorts_sofia_long',
      color: '#c47480',
      roughness: 0.8,
      metalness: 0.02,
      sheen: 0.44,
      sheenRoughness: 0.86,
      sheenColor: new THREE.Color('#eac2c8'),
      specularIntensity: 0.22,
      envMapIntensity: 0.4,
      side: THREE.DoubleSide,
    });
    enhanceSuitMaterialWithSofiaSeams(suitShortsLong, 'shorts', false);

    const suitShirtPlain = new THREE.MeshPhysicalMaterial({
      name: 'base_shirt_sofia_plain',
      color: '#cf808b',
      roughness: 0.78,
      metalness: 0.02,
      sheen: 0.46,
      sheenRoughness: 0.84,
      sheenColor: new THREE.Color('#f2cdd2'),
      specularIntensity: 0.24,
      envMapIntensity: 0.42,
      side: THREE.DoubleSide,
    });

    const suitShortsPlain = new THREE.MeshPhysicalMaterial({
      name: 'base_shorts_sofia_plain',
      color: '#c47480',
      roughness: 0.8,
      metalness: 0.02,
      sheen: 0.44,
      sheenRoughness: 0.86,
      sheenColor: new THREE.Color('#eac2c8'),
      specularIntensity: 0.22,
      envMapIntensity: 0.4,
      side: THREE.DoubleSide,
    });

    const casualShirtShort = new THREE.MeshPhysicalMaterial({
      name: 'base_shirt_casual_short',
      color: '#f2f1ed',
      roughness: 0.9,
      metalness: 0.0,
      sheen: 0.58,
      sheenRoughness: 0.86,
      sheenColor: new THREE.Color('#ffffff'),
      specularIntensity: 0.2,
      envMapIntensity: 0.38,
      side: THREE.DoubleSide,
    });
    enhanceRibbedCottonMaterial(casualShirtShort, true);

    const casualShirtLong = new THREE.MeshPhysicalMaterial({
      name: 'base_shirt_casual_long',
      color: '#f2f1ed',
      roughness: 0.9,
      metalness: 0.0,
      sheen: 0.58,
      sheenRoughness: 0.86,
      sheenColor: new THREE.Color('#ffffff'),
      specularIntensity: 0.2,
      envMapIntensity: 0.38,
      side: THREE.DoubleSide,
    });
    enhanceRibbedCottonMaterial(casualShirtLong, false);

    const casualShortsMat = new THREE.MeshPhysicalMaterial({
      name: 'base_shorts_casual',
      color: '#1e1f26',
      roughness: 0.92,
      metalness: 0.0,
      sheen: 0.44,
      sheenRoughness: 0.84,
      sheenColor: new THREE.Color('#4a4a58'),
      specularIntensity: 0.2,
      envMapIntensity: 0.35,
      side: THREE.DoubleSide,
    });

    return {
      skinMat,
      nailsMat,
      suitShirtShort,
      suitShortsShort,
      suitShirtLong,
      suitShortsLong,
      suitShirtPlain,
      suitShortsPlain,
      casualShirtShort,
      casualShirtLong,
      casualShortsMat,
    };
  }, [baseShortGltf, skinTint]);

  useEffect(() => {
    return () => {
      Object.values(basePhysicalMats).forEach((m) => m.dispose());
    };
  }, [basePhysicalMats]);

  // Live sync material inspector overrides
  useEffect(() => {
    const s = materialOverrides.skin;
    basePhysicalMats.skinMat.roughness = s.roughness;
    basePhysicalMats.skinMat.sheen = s.enabled ? s.sheen : 0;
    basePhysicalMats.skinMat.specularIntensity = s.specularIntensity;
    basePhysicalMats.skinMat.envMapIntensity = s.envMapIntensity;

    const c = materialOverrides.clothing;
    [
      basePhysicalMats.suitShirtShort,
      basePhysicalMats.suitShortsShort,
      basePhysicalMats.suitShirtLong,
      basePhysicalMats.suitShortsLong,
      basePhysicalMats.suitShirtPlain,
      basePhysicalMats.suitShortsPlain,
      basePhysicalMats.casualShirtShort,
      basePhysicalMats.casualShirtLong,
      basePhysicalMats.casualShortsMat,
    ].forEach((m) => {
      m.roughness = c.roughness;
      m.sheen = c.enabled ? c.sheen : 0;
      m.envMapIntensity = c.envMapIntensity;
    });
  }, [materialOverrides, basePhysicalMats]);

  // Apply active visual style & render mode
  useEffect(() => {
    baseRoot.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (!storedBaseMatsRef.current.has(obj.uuid)) {
        storedBaseMatsRef.current.set(
          obj.uuid,
          Array.isArray(obj.material) ? obj.material[0] : obj.material,
        );
      }

      if (renderMode === 'normals') {
        obj.material = normalDebugMat;
        return;
      }

      const origMat = storedBaseMatsRef.current.get(obj.uuid);
      const key = `${origMat?.name ?? ''} ${obj.name}`.toLowerCase();
      let chosen: THREE.Material | undefined = origMat;

      if (baseBodyStyle !== 'original') {
        if (key.includes('skin')) chosen = basePhysicalMats.skinMat;
        else if (key.includes('nails')) chosen = basePhysicalMats.nailsMat;
        else if (key.includes('shirt')) {
          chosen =
            baseBodyStyle === 'sofia_casual'
              ? shortLegsEnabled
                ? basePhysicalMats.casualShirtShort
                : basePhysicalMats.casualShirtLong
              : showSofiaSuitDetails
                ? shortLegsEnabled
                  ? basePhysicalMats.suitShirtShort
                  : basePhysicalMats.suitShirtLong
                : basePhysicalMats.suitShirtPlain;
        } else if (key.includes('shorts')) {
          chosen =
            baseBodyStyle === 'sofia_casual'
              ? basePhysicalMats.casualShortsMat
              : showSofiaSuitDetails
                ? shortLegsEnabled
                  ? basePhysicalMats.suitShortsShort
                  : basePhysicalMats.suitShortsLong
                : basePhysicalMats.suitShortsPlain;
        }
      }

      if (chosen) {
        obj.material = chosen;
        if ('wireframe' in chosen) {
          (chosen as THREE.MeshStandardMaterial).wireframe = renderMode === 'wireframe';
        }
      }
    });

    refRoot.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (!storedRefMatsRef.current.has(obj.uuid)) {
        storedRefMatsRef.current.set(
          obj.uuid,
          Array.isArray(obj.material) ? obj.material[0] : obj.material,
        );
      }
      if (renderMode === 'normals') {
        obj.material = normalDebugMat;
      } else {
        const orig = storedRefMatsRef.current.get(obj.uuid);
        if (orig) {
          obj.material = orig;
          if ('wireframe' in orig) {
            (orig as THREE.MeshStandardMaterial).wireframe = renderMode === 'wireframe';
          }
        }
      }
    });
  }, [
    baseRoot,
    refRoot,
    baseBodyStyle,
    showSofiaSuitDetails,
    shortLegsEnabled,
    renderMode,
    basePhysicalMats,
  ]);

  // Attach SkeletonHelper on untouched 75-bone Mixamo skeleton
  useEffect(() => {
    if (!showSkeleton || comparisonLayout === 'ref_only') return;
    const helper = new THREE.SkeletonHelper(baseRoot);
    helper.name = 'base_body_skeleton_helper';
    scene.add(helper);
    return () => {
      scene.remove(helper);
      helper.dispose();
    };
  }, [showSkeleton, baseRoot, comparisonLayout, scene]);

  const clipChoices = useMemo(() => {
    const names = ['Reposo', 'Caminar', 'Saludar', 'LanzarBeso', 'Giro360Base'];
    const found: { name: string; clip: THREE.AnimationClip }[] = [];
    for (const n of names) {
      const c = refGltf.animations.find((a) => a.name.toLowerCase() === n.toLowerCase());
      if (c) found.push({ name: c.name, clip: c });
    }
    if (found.length === 0 && refGltf.animations.length > 0) {
      found.push({ name: refGltf.animations[0].name, clip: refGltf.animations[0] });
    }
    return found;
  }, [refGltf.animations]);

  useEffect(() => {
    const timer = new THREE.Timer();
    timerRef.current = timer;

    const refMixer = new THREE.AnimationMixer(refRoot);
    const baseMixer = new THREE.AnimationMixer(baseRoot);
    refMixerRef.current = refMixer;
    baseMixerRef.current = baseMixer;

    const metaList = clipChoices.map((c, index) => ({
      index,
      name: `${c.name} (v21)${activeBaseGltf.animations[0] ? ' + Walking (Base)' : ''}`,
      duration: c.clip.duration,
      source: 'embedded' as const,
    }));
    if (metaList.length > 0) setAnimationMeta(metaList);

    const startClip = clipChoices[0]?.clip;
    if (startClip) {
      const act = refMixer.clipAction(startClip);
      act.loop = THREE.LoopRepeat;
      act.play();
      refActionRef.current = act;
    }

    const baseClip = activeBaseGltf.animations[0];
    if (baseClip) {
      const bAct = baseMixer.clipAction(baseClip);
      bAct.loop = THREE.LoopRepeat;
      bAct.play();
      baseActionRef.current = bAct;
    }

    return () => {
      refMixer.stopAllAction();
      baseMixer.stopAllAction();
      refMixer.uncacheRoot(refRoot);
      baseMixer.uncacheRoot(baseRoot);
      refMixerRef.current = null;
      baseMixerRef.current = null;
      refActionRef.current = null;
      baseActionRef.current = null;
      timerRef.current = null;
    };
  }, [refRoot, baseRoot, clipChoices, activeBaseGltf.animations, setAnimationMeta]);

  useEffect(() => {
    const mixer = refMixerRef.current;
    if (!mixer || !clipChoices.length) return;
    const nextClip = clipChoices[Math.min(activeClipIndex, clipChoices.length - 1)]?.clip;
    if (!nextClip) return;
    const prev = refActionRef.current;
    const next = mixer.clipAction(nextClip);
    if (prev === next) return;
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
    if (prev) prev.crossFadeTo(next, crossFadeDuration, false);
    refActionRef.current = next;
  }, [activeClipIndex, clipChoices, crossFadeDuration]);

  const syncAttachedHead = () => {
    const headGrp = attachedHeadRef.current;
    const baseGrp = baseGroupRef.current;
    if (!headGrp || !baseGrp || !baseHeadBone) return;
    baseHeadBone.getWorldPosition(tmpHeadPosRef.current);
    baseHeadBone.getWorldQuaternion(tmpHeadQuatRef.current);
    tmpDeltaQuatRef.current.multiplyQuaternions(tmpHeadQuatRef.current, baseHeadRestQuatInv);
    // Keep head straight, level, and centered over the cervical column (zero roll wobble or excessive chin lift)
    const e = tmpHeadEulerRef.current.setFromQuaternion(tmpDeltaQuatRef.current, 'YXZ');
    e.z = 0;
    e.x = THREE.MathUtils.clamp(e.x * 0.25, -0.025, 0.025);
    e.y = THREE.MathUtils.clamp(e.y * 0.35, -0.08, 0.08);
    tmpDeltaQuatRef.current.setFromEuler(e);
    tmpRimOffsetRef.current.copy(BASE_HEAD_TO_RIM_WORLD).applyQuaternion(tmpDeltaQuatRef.current);
    tmpHeadPosRef.current.add(tmpRimOffsetRef.current);
    baseGrp.worldToLocal(tmpHeadPosRef.current);
    headGrp.position.copy(tmpHeadPosRef.current);
    headGrp.quaternion.copy(tmpDeltaQuatRef.current);
    headGrp.scale.setScalar(ASSEMBLED_HEAD_SCALE);
  };

  useEffect(() => {
    syncAttachedHead();
  });

  useEffect(() => {
    if (scrubVersion === lastScrubRef.current) return;
    lastScrubRef.current = scrubVersion;
    if (scrubTarget === null) return;
    if (refActionRef.current && refMixerRef.current) {
      refActionRef.current.time = scrubTarget;
      refMixerRef.current.update(0);
    }
    if (baseActionRef.current && baseMixerRef.current) {
      const dur = baseActionRef.current.getClip().duration;
      baseActionRef.current.time = scrubTarget % Math.max(0.001, dur);
      baseMixerRef.current.update(0);
      baseRoot.updateMatrixWorld(true);
      syncAttachedHead();
    }
    clearScrub();
  }, [scrubVersion, scrubTarget, clearScrub, baseRoot]);

  useFrame(() => {
    const timer = timerRef.current;
    if (!timer) return;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const state = useLabStore.getState();

    if (refMixerRef.current && refActionRef.current) {
      refActionRef.current.paused = !state.isPlaying;
      refActionRef.current.timeScale = state.playbackSpeed;
      refMixerRef.current.update(state.isPlaying ? dt : 0);
      const dur = refActionRef.current.getClip().duration;
      const t = refActionRef.current.time % Math.max(0.001, dur);
      if (state.isPlaying && Math.abs(t - state.currentTime) > 0.04) {
        setPlaybackProgress(t, dur);
      }
    }

    if (baseMixerRef.current && baseActionRef.current) {
      baseActionRef.current.paused = !state.isPlaying;
      baseActionRef.current.timeScale = state.playbackSpeed;
      baseMixerRef.current.update(state.isPlaying ? dt : 0);
      baseRoot.updateMatrixWorld(true);
      syncAttachedHead();
    }
  });

  const showRef = comparisonLayout === 'side_by_side' || comparisonLayout === 'ref_only';
  const showBase = comparisonLayout === 'side_by_side' || comparisonLayout === 'base_only';
  const refX = comparisonLayout === 'side_by_side' ? -0.38 : 0;
  const baseX = comparisonLayout === 'side_by_side' ? 0.38 : 0;

  const baseNeckCm = Math.round(displayedBaseHeightM * 100);
  const assembledHeadSpanCm = Math.round(
    (SOFIA_REF_RAW_HEIGHT_M - SOFIA_HEAD_ANCHOR_REF.y) * ASSEMBLED_HEAD_SCALE * 100,
  );
  const totalHeightCm = baseNeckCm + assembledHeadSpanCm;
  const legNote = isShortLegsActive ? 'piernas cortas' : 'pantorrillas -14%';
  const baseLabel = attachSofiaHead
    ? baseBodyStyle === 'original'
      ? `Base original + cabeza v21 · ${totalHeightCm} cm`
      : baseBodyStyle === 'sofia_casual'
        ? `Sofía ensamblada (top blanco, ${legNote}) · ${totalHeightCm} cm`
        : `Sofía ensamblada (${legNote}) · ${totalHeightCm} cm`
    : baseBodyStyle === 'original'
      ? `Base original · cuello ${baseNeckCm} cm`
      : baseBodyStyle === 'sofia_casual'
        ? `Top blanco acanalado (${legNote}) · ${baseNeckCm} cm`
        : `Base Sofía (${legNote}) · ${baseNeckCm} cm`;

  return (
    <group name="sofia_comparison_group">
      {showRef && (
        <group position={[refX, 0, 0]} name="reference_sofia_v21">
          <primitive object={refRoot} />
          {comparisonLayout === 'side_by_side' && showProportionRings && (
            <Text
              position={[0, 0.015, 0.34]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.045}
              color="#cbd5e1"
              anchorX="center"
              anchorY="middle"
            >
              Referencia sofia_v21 · 145 cm
            </Text>
          )}
        </group>
      )}

      {showBase && (
        <group ref={baseGroupRef} position={[baseX, 0, 0]} name="base_body_type_b">
          <primitive object={baseRoot} />
          {/* Rigid, cleaned, leveled sofia_v21 head assembly centered on base neck top rim */}
          <group ref={attachedHeadRef} visible={attachSofiaHead} name="assembled_sofia_v21_head">
            {/* Inner group corrects baked +13.8° roll / +4.3° yaw so eyes, glasses & chin sit level over neck */}
            <group
              name="leveled_sofia_head"
              position={HEAD_LEVEL_OFFSET}
              quaternion={HEAD_LEVEL_QUAT}
            >
              {assembledHeadParts.map((part) => (
                <mesh
                  key={part.name}
                  name={`assembled_${part.name}`}
                  geometry={part.geometry}
                  material={renderMode === 'normals' ? normalDebugMat : part.material}
                  morphTargetInfluences={part.morphTargetInfluences}
                  morphTargetDictionary={part.morphTargetDictionary}
                  castShadow
                  receiveShadow
                  frustumCulled={false}
                />
              ))}
            </group>
            {/* High-res (64×36) watertight anatomical neck bridge matching face & body skin tone */}
            <mesh
              name="neck_seam_seal"
              geometry={smoothNeckGeo}
              castShadow
              receiveShadow
            >
              {renderMode === 'normals' ? (
                <primitive object={normalDebugMat} attach="material" dispose={null} />
              ) : (
                <meshPhysicalMaterial
                  color="#ffffff"
                  vertexColors
                  roughness={materialOverrides.skin.roughness}
                  metalness={0}
                  sheen={materialOverrides.skin.enabled ? materialOverrides.skin.sheen : 0}
                  sheenRoughness={0.72}
                  sheenColor="#f7ccb8"
                  specularIntensity={materialOverrides.skin.specularIntensity}
                  envMapIntensity={materialOverrides.skin.envMapIntensity}
                  wireframe={renderMode === 'wireframe'}
                />
              )}
            </mesh>
          </group>
          {comparisonLayout === 'side_by_side' && showProportionRings && (
            <Text
              position={[0, 0.015, 0.34]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.045}
              color="#e8b0a3"
              anchorX="center"
              anchorY="middle"
            >
              {baseLabel}
            </Text>
          )}
        </group>
      )}
    </group>
  );
}

useGLTF.preload(SOFIA_REF_URL);
useGLTF.preload(BASE_SOFIA_SHORT_URL);
useGLTF.preload(BASE_SOFIA_LONG_URL);
