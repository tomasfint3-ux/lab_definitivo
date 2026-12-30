import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useLabStore } from '../store/useLabStore';
import { detectSoftwareGl } from '../utils/softwareGl';

const _quatA = new THREE.Quaternion();
const _eulerA = new THREE.Euler();

interface BoneRigRefs {
  root: THREE.Group;
  hips: THREE.Bone;
  spine: THREE.Bone;
  chest: THREE.Bone;
  neck: THREE.Bone;
  head: THREE.Bone;
  leftShoulder: THREE.Bone;
  leftUpperArm: THREE.Bone;
  leftLowerArm: THREE.Bone;
  leftHand: THREE.Bone;
  rightShoulder: THREE.Bone;
  rightUpperArm: THREE.Bone;
  rightLowerArm: THREE.Bone;
  rightHand: THREE.Bone;
  leftUpperLeg: THREE.Bone;
  leftLowerLeg: THREE.Bone;
  leftFoot: THREE.Bone;
  rightUpperLeg: THREE.Bone;
  rightLowerLeg: THREE.Bone;
  rightFoot: THREE.Bone;
  hairBackGroup: THREE.Group;
  hairLeftLock: THREE.Group;
  hairRightLock: THREE.Group;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouthMesh: THREE.Mesh;
}

function q(rx: number, ry: number, rz: number): number[] {
  _eulerA.set(rx, ry, rz, 'XYZ');
  _quatA.setFromEuler(_eulerA);
  return [_quatA.x, _quatA.y, _quatA.z, _quatA.w];
}

function buildProceduralClips(): THREE.AnimationClip[] {
  // 1. Respiración Idle (4.0 s loop)
  const idleTimes = [0, 1.0, 2.0, 3.0, 4.0];
  const idleClip = new THREE.AnimationClip('Respiración Idle', 4.0, [
    new THREE.QuaternionKeyframeTrack('Spine.quaternion', idleTimes, [
      ...q(0.01, 0, 0),
      ...q(-0.018, 0.012, 0),
      ...q(0.01, 0, 0),
      ...q(-0.016, -0.012, 0),
      ...q(0.01, 0, 0),
    ]),
    new THREE.QuaternionKeyframeTrack('Chest.quaternion', idleTimes, [
      ...q(0.0, 0, 0),
      ...q(-0.025, 0, 0),
      ...q(0.0, 0, 0),
      ...q(-0.02, 0, 0),
      ...q(0.0, 0, 0),
    ]),
    new THREE.QuaternionKeyframeTrack('Head.quaternion', idleTimes, [
      ...q(0.0, 0.02, 0.01),
      ...q(0.02, -0.02, -0.015),
      ...q(-0.01, -0.03, 0),
      ...q(0.015, 0.01, 0.015),
      ...q(0.0, 0.02, 0.01),
    ]),
    new THREE.QuaternionKeyframeTrack('LeftUpperArm.quaternion', idleTimes, [
      ...q(0.03, 0, 0.14),
      ...q(0.01, 0, 0.17),
      ...q(0.04, 0, 0.14),
      ...q(0.01, 0, 0.165),
      ...q(0.03, 0, 0.14),
    ]),
    new THREE.QuaternionKeyframeTrack('RightUpperArm.quaternion', idleTimes, [
      ...q(0.03, 0, -0.14),
      ...q(0.01, 0, -0.17),
      ...q(0.04, 0, -0.14),
      ...q(0.01, 0, -0.165),
      ...q(0.03, 0, -0.14),
    ]),
    new THREE.QuaternionKeyframeTrack('LeftLowerArm.quaternion', idleTimes, [
      ...q(-0.14, 0, 0),
      ...q(-0.18, 0, 0),
      ...q(-0.14, 0, 0),
      ...q(-0.16, 0, 0),
      ...q(-0.14, 0, 0),
    ]),
    new THREE.QuaternionKeyframeTrack('RightLowerArm.quaternion', idleTimes, [
      ...q(-0.14, 0, 0),
      ...q(-0.18, 0, 0),
      ...q(-0.14, 0, 0),
      ...q(-0.16, 0, 0),
      ...q(-0.14, 0, 0),
    ]),
  ]);

  // 2. Saludo (Anti-Clipping Mano–Gafas) (3.2 s)
  const waveTimes = [0, 0.55, 1.0, 1.45, 1.9, 2.35, 3.2];
  const waveClip = new THREE.AnimationClip('Saludo (Anti-Clipping)', 3.2, [
    new THREE.QuaternionKeyframeTrack('RightUpperArm.quaternion', waveTimes, [
      ...q(0.03, 0, -0.14),
      ...q(-0.48, -0.12, -1.08),
      ...q(-0.52, -0.1, -1.16),
      ...q(-0.52, -0.1, -1.16),
      ...q(-0.52, -0.1, -1.16),
      ...q(-0.45, -0.12, -1.0),
      ...q(0.03, 0, -0.14),
    ]),
    new THREE.QuaternionKeyframeTrack('RightLowerArm.quaternion', waveTimes, [
      ...q(-0.14, 0, 0),
      ...q(-0.18, 0.08, -1.32),
      ...q(-0.22, 0.14, -1.65),
      ...q(-0.16, 0.06, -1.15),
      ...q(-0.22, 0.14, -1.65),
      ...q(-0.18, 0.08, -1.3),
      ...q(-0.14, 0, 0),
    ]),
    new THREE.QuaternionKeyframeTrack('RightHand.quaternion', waveTimes, [
      ...q(0, 0, 0),
      ...q(0, 0, -0.25),
      ...q(0, 0, 0.25),
      ...q(0, 0, -0.25),
      ...q(0, 0, 0.25),
      ...q(0, 0, -0.15),
      ...q(0, 0, 0),
    ]),
    new THREE.QuaternionKeyframeTrack('LeftUpperArm.quaternion', waveTimes, [
      ...q(0.03, 0, 0.14),
      ...q(-0.02, 0, 0.2),
      ...q(-0.04, 0, 0.22),
      ...q(-0.01, 0, 0.19),
      ...q(-0.04, 0, 0.22),
      ...q(-0.02, 0, 0.19),
      ...q(0.03, 0, 0.14),
    ]),
    new THREE.QuaternionKeyframeTrack('Head.quaternion', waveTimes, [
      ...q(0, 0, 0),
      ...q(-0.04, -0.06, 0.06),
      ...q(-0.05, -0.08, 0.07),
      ...q(-0.04, -0.06, 0.05),
      ...q(-0.05, -0.08, 0.07),
      ...q(-0.03, -0.04, 0.04),
      ...q(0, 0, 0),
    ]),
    new THREE.QuaternionKeyframeTrack('Spine.quaternion', waveTimes, [
      ...q(0, 0, 0),
      ...q(0, -0.06, -0.04),
      ...q(0, -0.08, -0.05),
      ...q(0, -0.05, -0.03),
      ...q(0, -0.08, -0.05),
      ...q(0, -0.04, -0.03),
      ...q(0, 0, 0),
    ]),
  ]);

  // 3. Caminata Suave (1.6 s)
  const walkTimes = [0, 0.4, 0.8, 1.2, 1.6];
  const walkClip = new THREE.AnimationClip('Caminata Suave', 1.6, [
    new THREE.VectorKeyframeTrack('Hips.position', walkTimes, [
      0, 0.74, 0,
      0, 0.76, 0,
      0, 0.74, 0,
      0, 0.76, 0,
      0, 0.74, 0,
    ]),
    new THREE.QuaternionKeyframeTrack('Hips.quaternion', walkTimes, [
      ...q(0, 0.06, -0.025),
      ...q(0, 0, 0.015),
      ...q(0, -0.06, 0.025),
      ...q(0, 0, -0.015),
      ...q(0, 0.06, -0.025),
    ]),
    new THREE.QuaternionKeyframeTrack('LeftUpperLeg.quaternion', walkTimes, [
      ...q(-0.38, 0, 0),
      ...q(0.02, 0, 0),
      ...q(0.34, 0, 0),
      ...q(-0.08, 0, 0),
      ...q(-0.38, 0, 0),
    ]),
    new THREE.QuaternionKeyframeTrack('RightUpperLeg.quaternion', walkTimes, [
      ...q(0.34, 0, 0),
      ...q(-0.08, 0, 0),
      ...q(-0.38, 0, 0),
      ...q(0.02, 0, 0),
      ...q(0.34, 0, 0),
    ]),
    new THREE.QuaternionKeyframeTrack('LeftLowerLeg.quaternion', walkTimes, [
      ...q(0.08, 0, 0),
      ...q(0.22, 0, 0),
      ...q(0.45, 0, 0),
      ...q(0.55, 0, 0),
      ...q(0.08, 0, 0),
    ]),
    new THREE.QuaternionKeyframeTrack('RightLowerLeg.quaternion', walkTimes, [
      ...q(0.45, 0, 0),
      ...q(0.55, 0, 0),
      ...q(0.08, 0, 0),
      ...q(0.22, 0, 0),
      ...q(0.45, 0, 0),
    ]),
    new THREE.QuaternionKeyframeTrack('LeftUpperArm.quaternion', walkTimes, [
      ...q(0.28, 0, 0.14),
      ...q(0, 0, 0.14),
      ...q(-0.28, 0, 0.14),
      ...q(0, 0, 0.14),
      ...q(0.28, 0, 0.14),
    ]),
    new THREE.QuaternionKeyframeTrack('RightUpperArm.quaternion', walkTimes, [
      ...q(-0.28, 0, -0.14),
      ...q(0, 0, -0.14),
      ...q(0.28, 0, -0.14),
      ...q(0, 0, -0.14),
      ...q(-0.28, 0, -0.14),
    ]),
  ]);

  // 4. Inspección / Giro 360° (6.0 s)
  const spinTimes = [0, 1.5, 3.0, 4.5, 6.0];
  const spinClip = new THREE.AnimationClip('Inspección / Giro 360°', 6.0, [
    new THREE.QuaternionKeyframeTrack('Hips.quaternion', spinTimes, [
      ...q(0, 0, 0),
      ...q(0, Math.PI / 2, 0),
      ...q(0, Math.PI, 0),
      ...q(0, (Math.PI * 3) / 2, 0),
      ...q(0, Math.PI * 2, 0),
    ]),
    new THREE.QuaternionKeyframeTrack('LeftUpperArm.quaternion', spinTimes, [
      ...q(0.02, 0, 0.2),
      ...q(0.02, 0, 0.22),
      ...q(0.02, 0, 0.2),
      ...q(0.02, 0, 0.22),
      ...q(0.02, 0, 0.2),
    ]),
    new THREE.QuaternionKeyframeTrack('RightUpperArm.quaternion', spinTimes, [
      ...q(0.02, 0, -0.2),
      ...q(0.02, 0, -0.22),
      ...q(0.02, 0, -0.2),
      ...q(0.02, 0, -0.22),
      ...q(0.02, 0, -0.2),
    ]),
  ]);

  return [idleClip, waveClip, walkClip, spinClip];
}

function createHairStrandCurve(
  xOffset: number,
  widthTop: number,
  widthBot: number,
  length: number,
  zCurve: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-widthTop / 2, 0);
  shape.lineTo(widthTop / 2, 0);
  shape.quadraticCurveTo(widthBot * 0.56, -length * 0.55, widthBot * 0.36, -length);
  shape.quadraticCurveTo(0, -length - 0.022, -widthBot * 0.36, -length);
  shape.quadraticCurveTo(-widthBot * 0.56, -length * 0.55, -widthTop / 2, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 10,
  });

  // Gentle natural drape curve backward & inward
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.min(1, Math.max(0, -y / length));
    const dz = Math.sin(t * Math.PI * 0.85) * zCurve - t * t * 0.032;
    const dx = xOffset * (1 + t * 0.14);
    pos.setZ(i, pos.getZ(i) + dz);
    pos.setX(i, pos.getX(i) + dx);
  }
  geo.computeVertexNormals();
  return geo;
}

export function SofiaMannequin() {
  const { scene } = useThree();
  const isSoftwareGl = useMemo(() => detectSoftwareGl(), []);
  const timerRef = useRef<THREE.Timer | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<THREE.AnimationAction[]>([]);
  const currentActionIdxRef = useRef(0);
  const lastScrubVersionRef = useRef(0);
  const skeletonHelperRef = useRef<THREE.SkeletonHelper | null>(null);
  const blinkTimerRef = useRef(2.4);
  const blinkPhaseRef = useRef(0);
  const normalDebugMat = useMemo(() => new THREE.MeshNormalMaterial(), []);
  const storedMatsRef = useRef<Map<string, THREE.Material | THREE.Material[]>>(new Map());

  const materialOverrides = useLabStore((s) => s.materialOverrides);
  const renderMode = useLabStore((s) => s.renderMode);
  const showSkeleton = useLabStore((s) => s.showSkeleton);
  const activeClipIndex = useLabStore((s) => s.activeClipIndex);
  const isPlaying = useLabStore((s) => s.isPlaying);
  const playbackSpeed = useLabStore((s) => s.playbackSpeed);
  const crossFadeDuration = useLabStore((s) => s.crossFadeDuration);
  const scrubTarget = useLabStore((s) => s.scrubTarget);
  const scrubVersion = useLabStore((s) => s.scrubVersion);
  const setPlaybackProgress = useLabStore((s) => s.setPlaybackProgress);
  const clearScrub = useLabStore((s) => s.clearScrub);
  const setAnimationMeta = useLabStore((s) => s.setAnimationMeta);
  const waveTestActive = useLabStore((s) => s.waveTestActive);

  // Create calibrated PBR materials tailored to Sofía's identity
  const mats = useMemo(() => {
    const skin = new THREE.MeshPhysicalMaterial({
      name: 'Sofia_Skin',
      color: '#f1d3c2',
      roughness: 0.62,
      metalness: 0.0,
      sheen: 0.22,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color('#f7c7b7'),
      specularIntensity: 0.3,
      envMapIntensity: 0.45,
    });

    const hair = new THREE.MeshPhysicalMaterial({
      name: 'Sofia_Hair',
      color: '#201817',
      roughness: 0.42,
      metalness: 0.05,
      anisotropy: 0.78,
      anisotropyRotation: Math.PI / 2,
      specularIntensity: 0.72,
      specularColor: new THREE.Color('#d8c4bc'),
      sheen: 0.22,
      sheenRoughness: 0.52,
      sheenColor: new THREE.Color('#5a4844'),
      clearcoat: 0.14,
      clearcoatRoughness: 0.36,
      envMapIntensity: 0.9,
      side: THREE.DoubleSide,
    });

    const topCloth = new THREE.MeshPhysicalMaterial({
      name: 'Sofia_WhiteCropTop',
      color: '#efefec',
      roughness: 0.88,
      metalness: 0.0,
      sheen: 0.58,
      sheenRoughness: 0.85,
      sheenColor: new THREE.Color('#ffffff'),
      specularIntensity: 0.24,
      envMapIntensity: 0.38,
    });

    const shortsCloth = new THREE.MeshPhysicalMaterial({
      name: 'Sofia_BlackShorts',
      color: '#22222a',
      roughness: 0.9,
      metalness: 0.0,
      sheen: 0.48,
      sheenRoughness: 0.82,
      sheenColor: new THREE.Color('#4d4d5c'),
      specularIntensity: 0.22,
      envMapIntensity: 0.36,
    });

    const roseGoldFrame = new THREE.MeshPhysicalMaterial({
      name: 'Sofia_GlassesFrame_RoseGold',
      color: '#dea096',
      metalness: 0.88,
      roughness: 0.22,
      clearcoat: 0.5,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.3,
    });

    const glassLens = new THREE.MeshPhysicalMaterial({
      name: 'Sofia_GlassesLens',
      color: '#f8efef',
      roughness: 0.05,
      metalness: 0.0,
      ior: 1.52,
      thickness: 0.015,
      transmission: isSoftwareGl ? 0 : 0.92,
      transparent: true,
      opacity: isSoftwareGl ? 0.28 : 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      specularIntensity: 1.0,
      envMapIntensity: 1.4,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const eyeSclera = new THREE.MeshStandardMaterial({
      name: 'Sofia_EyeSclera',
      color: '#f4f0ed',
      roughness: 0.28,
      metalness: 0.0,
    });

    const eyeIris = new THREE.MeshPhysicalMaterial({
      name: 'Sofia_DarkIris',
      color: '#2b1c17',
      roughness: 0.14,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });

    const catchlight = new THREE.MeshBasicMaterial({ color: '#ffffff' });

    const lips = new THREE.MeshPhysicalMaterial({
      name: 'Sofia_Lips',
      color: '#d4958e',
      roughness: 0.45,
      metalness: 0.0,
      clearcoat: 0.25,
      clearcoatRoughness: 0.35,
    });

    const brow = new THREE.MeshStandardMaterial({
      name: 'Sofia_Brows',
      color: '#2a1f1c',
      roughness: 0.72,
    });

    return {
      skin,
      hair,
      topCloth,
      shortsCloth,
      roseGoldFrame,
      glassLens,
      eyeSclera,
      eyeIris,
      catchlight,
      lips,
      brow,
    };
  }, [isSoftwareGl]);

  // Build hierarchical bone rig + sculpted meshes summing strictly to 1.45 m
  const rig = useMemo<BoneRigRefs>(() => {
    const root = new THREE.Group();
    root.name = 'Sofia_Mannequin_145cm';

    const makeBone = (name: string, x: number, y: number, z: number) => {
      const b = new THREE.Bone();
      b.name = name;
      b.position.set(x, y, z);
      return b;
    };

    const addMesh = (
      parent: THREE.Object3D,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number] = [0, 0, 0],
      rot: [number, number, number] = [0, 0, 0],
      scale: [number, number, number] = [1, 1, 1],
      name = '',
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      m.scale.set(...scale);
      m.castShadow = mat !== mats.glassLens && mat !== mats.catchlight;
      m.receiveShadow = mat !== mats.catchlight;
      if (name) m.name = name;
      parent.add(m);
      return m;
    };

    // Bones positioned in local parent offsets summing to EXACT 1.45 m
    const hips = makeBone('Hips', 0, 0.74, 0);
    const spine = makeBone('Spine', 0, 0.14, 0); // 0.88
    const chest = makeBone('Chest', 0, 0.16, 0); // 1.04
    const neck = makeBone('Neck', 0, 0.16, 0); // 1.20
    const head = makeBone('Head', 0, 0.08, 0); // 1.28 base (crown at +0.165 = 1.445, hair = 1.450)

    const leftShoulder = makeBone('LeftShoulder', 0.065, 0.145, 0); // 1.185
    const leftUpperArm = makeBone('LeftUpperArm', 0.095, -0.005, 0); // x = 0.16
    const leftLowerArm = makeBone('LeftLowerArm', 0, -0.225, 0);
    const leftHand = makeBone('LeftHand', 0, -0.205, 0);

    const rightShoulder = makeBone('RightShoulder', -0.065, 0.145, 0);
    const rightUpperArm = makeBone('RightUpperArm', -0.095, -0.005, 0);
    const rightLowerArm = makeBone('RightLowerArm', 0, -0.225, 0);
    const rightHand = makeBone('RightHand', 0, -0.205, 0);

    const leftUpperLeg = makeBone('LeftUpperLeg', 0.08, -0.02, 0); // y = 0.72
    const leftLowerLeg = makeBone('LeftLowerLeg', 0, -0.33, 0); // y = 0.39
    const leftFoot = makeBone('LeftFoot', 0, -0.34, 0); // y = 0.05 (ankle -> sole at -0.05 = 0.00)

    const rightUpperLeg = makeBone('RightUpperLeg', -0.08, -0.02, 0);
    const rightLowerLeg = makeBone('RightLowerLeg', 0, -0.33, 0);
    const rightFoot = makeBone('RightFoot', 0, -0.34, 0);

    root.add(hips);
    hips.add(spine, leftUpperLeg, rightUpperLeg);
    spine.add(chest);
    chest.add(neck, leftShoulder, rightShoulder);
    neck.add(head);
    leftShoulder.add(leftUpperArm);
    leftUpperArm.add(leftLowerArm);
    leftLowerArm.add(leftHand);
    rightShoulder.add(rightUpperArm);
    rightUpperArm.add(rightLowerArm);
    rightLowerArm.add(rightHand);
    leftUpperLeg.add(leftLowerLeg);
    leftLowerLeg.add(leftFoot);
    rightUpperLeg.add(rightLowerLeg);
    rightLowerLeg.add(rightFoot);

    // ---- BLACK SHORTS (Hips: 0.63 -> 0.85 world) ----
    const pelvisPts = [
      new THREE.Vector2(0.01, -0.09),
      new THREE.Vector2(0.11, -0.075),
      new THREE.Vector2(0.132, 0.01),
      new THREE.Vector2(0.125, 0.085),
      new THREE.Vector2(0.105, 0.125),
      new THREE.Vector2(0.01, 0.125),
    ];
    addMesh(hips, new THREE.LatheGeometry(pelvisPts, 32), mats.shortsCloth, [0, 0.0, 0], [0, 0, 0], [1.06, 1, 0.78], 'Shorts_Pelvis');
    // Waistband trim
    addMesh(hips, new THREE.TorusGeometry(0.106, 0.01, 10, 32), mats.shortsCloth, [0, 0.115, 0], [Math.PI / 2, 0, 0], [1.02, 0.76, 1], 'Shorts_Waistband');

    // Short hems around upper thighs
    const buildShortsLeg = (parent: THREE.Object3D, sign: number) => {
      addMesh(
        parent,
        new THREE.CylinderGeometry(0.074, 0.068, 0.14, 24),
        mats.shortsCloth,
        [sign * 0.004, -0.055, 0.002],
        [0, 0, 0],
        [0.98, 1, 1.02],
        `Shorts_Leg_${sign > 0 ? 'L' : 'R'}`,
      );
    };
    buildShortsLeg(leftUpperLeg, 1);
    buildShortsLeg(rightUpperLeg, -1);

    // ---- TORSO: EXPOSED WAIST (Skin) + WHITE CROP TOP ----
    const waistPts = [
      new THREE.Vector2(0.098, -0.03),
      new THREE.Vector2(0.088, 0.03),
      new THREE.Vector2(0.094, 0.09),
      new THREE.Vector2(0.098, 0.12),
    ];
    addMesh(spine, new THREE.LatheGeometry(waistPts, 28), mats.skin, [0, 0, 0], [0, 0, 0], [1.04, 1, 0.74], 'Skin_Midriff');

    // White crop top (covers chest smoothly from y = 0.96 to y = 1.15)
    const topPts = [
      new THREE.Vector2(0.095, -0.078),
      new THREE.Vector2(0.108, -0.025),
      new THREE.Vector2(0.122, 0.032),
      new THREE.Vector2(0.118, 0.082),
      new THREE.Vector2(0.104, 0.115),
      new THREE.Vector2(0.078, 0.122),
    ];
    addMesh(chest, new THREE.LatheGeometry(topPts, 32), mats.topCloth, [0, 0.008, 0.005], [0, 0, 0], [1.08, 1, 0.76], 'CropTop_Body');
    // Subtle bust shaping under cotton top
    addMesh(chest, new THREE.SphereGeometry(0.06, 20, 16), mats.topCloth, [-0.048, 0.032, 0.056], [0, 0, 0], [0.95, 0.9, 0.78], 'CropTop_BustR');
    addMesh(chest, new THREE.SphereGeometry(0.06, 20, 16), mats.topCloth, [0.048, 0.032, 0.056], [0, 0, 0], [0.95, 0.9, 0.78], 'CropTop_BustL');
    // Bottom elastic hem
    addMesh(chest, new THREE.TorusGeometry(0.096, 0.007, 8, 32), mats.topCloth, [0, -0.068, 0.004], [Math.PI / 2, 0, 0], [1.06, 0.74, 1], 'CropTop_Hem');
    // Shoulder straps
    for (const sign of [-1, 1]) {
      addMesh(
        chest,
        new THREE.CapsuleGeometry(0.011, 0.095, 6, 12),
        mats.topCloth,
        [sign * 0.078, 0.126, 0.002],
        [0, 0, sign * 0.08],
        [1, 1, 1.35],
        `CropTop_Strap_${sign > 0 ? 'L' : 'R'}`,
      );
    }
    // Exposed upper shoulders / collarbone skin
    addMesh(chest, new THREE.SphereGeometry(0.095, 22, 16), mats.skin, [0, 0.125, -0.004], [0, 0, 0], [1.38, 0.42, 0.72], 'Skin_Collarbone');

    // ---- NECK ----
    addMesh(neck, new THREE.CylinderGeometry(0.036, 0.044, 0.11, 20), mats.skin, [0, 0.03, -0.002], [0, 0, 0], [1, 1, 0.95], 'Skin_Neck');

    // ---- HEAD & FACE (Head bone at y = 1.28, crown at +0.165 = 1.445) ----
    const headGeo = new THREE.SphereGeometry(0.092, 32, 24);
    const hPos = headGeo.attributes.position;
    for (let i = 0; i < hPos.count; i++) {
      const y = hPos.getY(i);
      const x = hPos.getX(i);
      const z = hPos.getZ(i);
      // Taper gently toward chin for soft youthful silhouette
      const chinT = y < 0 ? Math.max(0, -y / 0.092) : 0;
      const taperX = 1 - chinT * 0.24;
      const taperZ = 1 - chinT * 0.14;
      hPos.setX(i, x * taperX * 0.94);
      hPos.setY(i, y * 1.12);
      hPos.setZ(i, z * taperZ * 1.01);
    }
    headGeo.computeVertexNormals();
    addMesh(head, headGeo, mats.skin, [0, 0.068, 0.004], [0, 0, 0], [1, 1, 1], 'Face_Head');

    // Ears
    for (const sign of [-1, 1]) {
      addMesh(head, new THREE.SphereGeometry(0.017, 12, 10), mats.skin, [sign * 0.084, 0.06, -0.006], [0, 0, sign * 0.15], [0.45, 1.1, 0.72], `Face_Ear_${sign > 0 ? 'L' : 'R'}`);
    }

    // Soft sculpted nose
    addMesh(head, new THREE.SphereGeometry(0.011, 12, 10), mats.skin, [0, 0.048, 0.094], [0.2, 0, 0], [0.75, 1.25, 1.05], 'Face_Nose');

    // Mouth / lips (scaled gently for expression slider)
    const mouthMesh = addMesh(
      head,
      new THREE.TorusGeometry(0.018, 0.0038, 8, 18, Math.PI),
      mats.lips,
      [0, 0.022, 0.084],
      [0.2, 0, Math.PI],
      [1, 0.55, 0.65],
      'Face_Lips',
    );

    // Dark eyes with sclera, dark iris, catchlight, and blinking eyelids
    const buildEye = (sign: number) => {
      const ex = sign * 0.032;
      const ey = 0.068;
      const ez = 0.079;
      addMesh(head, new THREE.SphereGeometry(0.014, 16, 12), mats.eyeSclera, [ex, ey, ez], [0, 0, 0], [1.05, 0.92, 0.7], `Eye_Sclera_${sign > 0 ? 'L' : 'R'}`);
      addMesh(head, new THREE.SphereGeometry(0.0085, 14, 10), mats.eyeIris, [ex, ey, ez + 0.007], [0, 0, 0], [0.95, 1.05, 0.5], `Eye_Iris_${sign > 0 ? 'L' : 'R'}`);
      addMesh(head, new THREE.SphereGeometry(0.0022, 8, 6), mats.catchlight, [ex + 0.003, ey + 0.0035, ez + 0.011], [0, 0, 0], [1, 1, 0.5], `Eye_Catchlight_${sign > 0 ? 'L' : 'R'}`);
      // Upper lash line
      addMesh(head, new THREE.TorusGeometry(0.0135, 0.0018, 6, 14, Math.PI * 0.9), mats.brow, [ex, ey + 0.002, ez + 0.006], [0.15, 0, 0.16], [1.08, 0.8, 0.7], `Eye_Lash_${sign > 0 ? 'L' : 'R'}`);
      // Eyelid cap (scales Y from 0 to 1 on blink)
      const eyelid = addMesh(
        head,
        new THREE.SphereGeometry(0.0152, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
        mats.skin,
        [ex, ey + 0.002, ez + 0.001],
        [Math.PI * 0.5, 0, 0],
        [1.08, 0.05, 0.76],
        `Eye_Lid_${sign > 0 ? 'L' : 'R'}`,
      );
      return eyelid;
    };
    const leftEyelid = buildEye(1);
    const rightEyelid = buildEye(-1);

    // Expressive eyebrows
    const leftBrow = addMesh(head, new THREE.CapsuleGeometry(0.0026, 0.025, 4, 8), mats.brow, [0.032, 0.094, 0.084], [0, 0, Math.PI / 2 - 0.08], [1, 1, 0.7], 'Face_BrowL');
    const rightBrow = addMesh(head, new THREE.CapsuleGeometry(0.0026, 0.025, 4, 8), mats.brow, [-0.032, 0.094, 0.084], [0, 0, Math.PI / 2 + 0.08], [1, 1, 0.7], 'Face_BrowR');

    // ---- THIN ROSE-GOLD GLASSES + OPTICAL LENSES ----
    const glassesGroup = new THREE.Group();
    glassesGroup.name = 'Sofia_Glasses';
    glassesGroup.position.set(0, 0.068, 0.097);
    head.add(glassesGroup);

    for (const sign of [-1, 1]) {
      // Thin rose-gold metal rim
      addMesh(glassesGroup, new THREE.TorusGeometry(0.0245, 0.0016, 10, 32), mats.roseGoldFrame, [sign * 0.032, 0, 0], [0, sign * -0.06, 0], [1.06, 0.96, 1], `Glasses_Rim_${sign > 0 ? 'L' : 'R'}`);
      // Optical lens (transmissive glass)
      const lens = addMesh(
        glassesGroup,
        new THREE.CircleGeometry(0.0238, 28),
        mats.glassLens,
        [sign * 0.032, 0, 0.0005],
        [0, sign * -0.06, 0],
        [1.06, 0.96, 1],
        `Glasses_Lens_${sign > 0 ? 'L' : 'R'}`,
      );
      lens.renderOrder = 4;
      // Slender temple arm reaching behind ear
      addMesh(
        glassesGroup,
        new THREE.CylinderGeometry(0.0012, 0.0011, 0.112, 8),
        mats.roseGoldFrame,
        [sign * 0.061, 0.004, -0.055],
        [Math.PI / 2 - 0.06, 0, sign * -0.22],
        [1, 1, 1],
        `Glasses_Temple_${sign > 0 ? 'L' : 'R'}`,
      );
    }
    // Delicate arched nose bridge
    addMesh(glassesGroup, new THREE.TorusGeometry(0.008, 0.0014, 8, 14, Math.PI), mats.roseGoldFrame, [0, 0.002, 0.002], [0.2, 0, 0], [1.05, 0.72, 1], 'Glasses_Bridge');

    // ---- LONG STRAIGHT VERY DARK BROWN-BLACK HAIR + WISPY BANGS ----
    // Scalp / crown dome reaching exactly y = 1.450 m (0.74+0.14+0.16+0.16+0.08 + 0.072 + 0.098 = 1.450)
    const hairCapGeo = new THREE.SphereGeometry(0.099, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.62);
    addMesh(head, hairCapGeo, mats.hair, [0, 0.073, -0.004], [-0.18, 0, 0], [0.99, 1.01, 1.05], 'Hair_Cap');

    // Back hair volume anchor (sways subtly with wind/spring settings)
    const hairBackGroup = new THREE.Group();
    hairBackGroup.name = 'Hair_Back_Curtain';
    hairBackGroup.position.set(0, 0.088, -0.066);
    head.add(hairBackGroup);

    // Multi-layered straight back curtain hanging smoothly past the waist (length ~0.58 m)
    const strandSpecs: [number, number, number, number, number][] = [
      [0, 0.145, 0.21, 0.56, -0.025],
      [-0.048, 0.075, 0.098, 0.54, -0.018],
      [0.048, 0.075, 0.098, 0.54, -0.018],
      [-0.082, 0.056, 0.074, 0.49, -0.008],
      [0.082, 0.056, 0.074, 0.49, -0.008],
    ];
    strandSpecs.forEach(([ox, wt, wb, len, zc], idx) => {
      addMesh(
        hairBackGroup,
        createHairStrandCurve(ox, wt, wb, len, zc),
        mats.hair,
        [0, 0.005, idx === 0 ? -0.012 : -0.002],
        [0.05, 0, 0],
        [1, 1, 1],
        `Hair_BackStrand_${idx}`,
      );
    });

    // Long face-framing side locks (loose, straight)
    const hairLeftLock = new THREE.Group();
    hairLeftLock.position.set(0.088, 0.085, 0.015);
    head.add(hairLeftLock);
    addMesh(hairLeftLock, createHairStrandCurve(0, 0.042, 0.036, 0.34, 0.016), mats.hair, [-0.01, 0, -0.012], [0.02, -0.25, -0.06], [1, 1, 1], 'Hair_SideLock_L');

    const hairRightLock = new THREE.Group();
    hairRightLock.position.set(-0.088, 0.085, 0.015);
    head.add(hairRightLock);
    addMesh(hairRightLock, createHairStrandCurve(0, 0.042, 0.036, 0.34, 0.016), mats.hair, [0.01, 0, -0.012], [0.02, 0.25, 0.06], [1, 1, 1], 'Hair_SideLock_R');

    // Soft wispy bangs (flequillo suave desfilado) delicately above glasses
    const bangOffsets: [number, number, number, number][] = [
      [-0.048, 0.132, 0.072, -0.18],
      [-0.024, 0.136, 0.082, -0.09],
      [-0.002, 0.138, 0.086, -0.03],
      [0.021, 0.136, 0.083, 0.06],
      [0.045, 0.132, 0.073, 0.16],
    ];
    bangOffsets.forEach(([bx, by, bz, rz], i) => {
      const len = i === 2 ? 0.062 : 0.068;
      addMesh(
        head,
        createHairStrandCurve(0, 0.022, 0.012, len, 0.012),
        mats.hair,
        [bx, by, bz],
        [-0.3, bx * 2.2, rz],
        [1, 1, 0.45],
        `Hair_Bang_${i}`,
      );
    });

    // ---- ARMS & HANDS ----
    const buildArm = (
      upper: THREE.Bone,
      lower: THREE.Bone,
      hand: THREE.Bone,
      sideLabel: string,
      sign: number,
    ) => {
      addMesh(upper, new THREE.SphereGeometry(0.034, 16, 12), mats.skin, [0, 0, 0], [0, 0, 0], [1, 1, 0.96], `Shoulder_${sideLabel}`);
      addMesh(upper, new THREE.CapsuleGeometry(0.027, 0.17, 8, 16), mats.skin, [0, -0.112, 0], [0, 0, 0], [1, 1, 0.98], `UpperArm_${sideLabel}`);
      addMesh(lower, new THREE.CapsuleGeometry(0.022, 0.165, 8, 16), mats.skin, [0, -0.102, 0], [0, 0, 0], [0.96, 1, 0.96], `LowerArm_${sideLabel}`);
      // Hand: palm + subtle thumb + unified fingers silhouette
      addMesh(hand, new THREE.BoxGeometry(0.018, 0.052, 0.044), mats.skin, [0, -0.028, 0], [0, 0, 0], [1, 1, 1], `Palm_${sideLabel}`);
      addMesh(hand, new THREE.CapsuleGeometry(0.011, 0.036, 6, 10), mats.skin, [0, -0.072, 0], [0, 0, 0], [0.82, 1, 1.85], `Fingers_${sideLabel}`);
      addMesh(hand, new THREE.CapsuleGeometry(0.006, 0.024, 5, 8), mats.skin, [0, -0.032, 0.024], [0.55, 0, sign * -0.15], [1, 1, 1], `Thumb_${sideLabel}`);
    };
    buildArm(leftUpperArm, leftLowerArm, leftHand, 'L', 1);
    buildArm(rightUpperArm, rightLowerArm, rightHand, 'R', -1);

    // ---- LEGS & BAREFOOT FEET (strictly flush on y = 0.000) ----
    const buildLeg = (
      upper: THREE.Bone,
      lower: THREE.Bone,
      foot: THREE.Bone,
      sideLabel: string,
    ) => {
      addMesh(upper, new THREE.CapsuleGeometry(0.051, 0.24, 8, 18), mats.skin, [0, -0.165, 0], [0, 0, 0], [0.98, 1, 1.0], `Thigh_${sideLabel}`);
      addMesh(lower, new THREE.CapsuleGeometry(0.036, 0.255, 8, 18), mats.skin, [0, -0.17, -0.005], [0, 0, 0], [0.96, 1, 1.0], `Calf_${sideLabel}`);
      // Barefoot ankle + heel + arch + forefoot sitting strictly at local y = -0.05 (world y = 0)
      addMesh(foot, new THREE.CylinderGeometry(0.023, 0.024, 0.04, 14), mats.skin, [0, -0.012, 0], [0, 0, 0], [1, 1, 1], `Ankle_${sideLabel}`);
      addMesh(foot, new THREE.SphereGeometry(0.028, 14, 10), mats.skin, [0, -0.034, -0.008], [0, 0, 0], [0.92, 0.56, 1.15], `Heel_${sideLabel}`);
      addMesh(foot, new THREE.BoxGeometry(0.052, 0.024, 0.115), mats.skin, [0, -0.038, 0.045], [0, 0, 0], [1, 1, 1], `FootSole_${sideLabel}`);
      addMesh(foot, new THREE.SphereGeometry(0.026, 14, 10), mats.skin, [0, -0.04, 0.102], [0, 0, 0], [1.02, 0.42, 0.72], `Toes_${sideLabel}`);
    };
    buildLeg(leftUpperLeg, leftLowerLeg, leftFoot, 'L');
    buildLeg(rightUpperLeg, rightLowerLeg, rightFoot, 'R');

    // Fine-tune root Y so bounding box min.y is guaranteed to sit exactly on y = 0
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    if (Number.isFinite(box.min.y)) {
      root.position.y = -box.min.y;
    }

    return {
      root,
      hips,
      spine,
      chest,
      neck,
      head,
      leftShoulder,
      leftUpperArm,
      leftLowerArm,
      leftHand,
      rightShoulder,
      rightUpperArm,
      rightLowerArm,
      rightHand,
      leftUpperLeg,
      leftLowerLeg,
      leftFoot,
      rightUpperLeg,
      rightLowerLeg,
      rightFoot,
      hairBackGroup,
      hairLeftLock,
      hairRightLock,
      leftEyelid,
      rightEyelid,
      leftBrow,
      rightBrow,
      mouthMesh,
    };
  }, [mats]);

  // Dispose procedural geometries & materials cleanly on unmount
  useEffect(() => {
    return () => {
      rig.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
      Object.values(mats).forEach((m) => m.dispose());
      normalDebugMat.dispose();
    };
  }, [rig, mats, normalDebugMat]);

  // Live sync material inspector overrides to mannequin PBR materials
  useEffect(() => {
    const s = materialOverrides.skin;
    mats.skin.roughness = s.roughness;
    mats.skin.metalness = s.metalness;
    mats.skin.sheen = s.enabled ? s.sheen : 0;
    mats.skin.sheenRoughness = s.sheenRoughness;
    mats.skin.specularIntensity = s.specularIntensity;
    mats.skin.envMapIntensity = s.envMapIntensity;

    const h = materialOverrides.hair;
    mats.hair.color.set(h.enabled ? h.hairLiftColor : '#201817');
    mats.hair.roughness = h.roughness;
    mats.hair.metalness = h.metalness;
    mats.hair.anisotropy = h.enabled ? h.anisotropy : 0;
    mats.hair.anisotropyRotation = h.anisotropyRotation;
    mats.hair.specularIntensity = h.specularIntensity;
    mats.hair.sheen = h.enabled ? h.sheen : 0;
    mats.hair.clearcoat = h.enabled ? h.clearcoat : 0;
    mats.hair.envMapIntensity = h.envMapIntensity;

    const c = materialOverrides.clothing;
    mats.topCloth.roughness = c.roughness;
    mats.topCloth.sheen = c.enabled ? c.sheen : 0;
    mats.topCloth.sheenRoughness = c.sheenRoughness;
    mats.topCloth.envMapIntensity = c.envMapIntensity;
    mats.shortsCloth.roughness = Math.min(1, c.roughness + 0.02);
    mats.shortsCloth.sheen = c.enabled ? c.sheen * 0.85 : 0;
    mats.shortsCloth.sheenRoughness = c.sheenRoughness;
    mats.shortsCloth.envMapIntensity = c.envMapIntensity;

    const g = materialOverrides.glasses;
    mats.glassLens.roughness = g.roughness;
    mats.glassLens.ior = g.ior;
    mats.glassLens.thickness = g.thickness;
    mats.glassLens.clearcoat = g.enabled ? g.clearcoat : 0;
    mats.glassLens.transmission = isSoftwareGl || !g.enabled ? 0 : g.transmission;
    mats.glassLens.opacity = isSoftwareGl ? Math.max(0.24, g.opacity) : 1.0;
    mats.glassLens.envMapIntensity = g.envMapIntensity;
  }, [materialOverrides, mats, isSoftwareGl]);

  // Apply wireframe / normals debug render mode
  useEffect(() => {
    rig.root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (!storedMatsRef.current.has(obj.uuid)) {
        storedMatsRef.current.set(obj.uuid, obj.material);
      }
      if (renderMode === 'normals') {
        obj.material = normalDebugMat;
      } else {
        const orig = storedMatsRef.current.get(obj.uuid);
        if (orig) {
          obj.material = orig;
          if (!Array.isArray(orig) && 'wireframe' in orig) {
            (orig as THREE.MeshStandardMaterial).wireframe = renderMode === 'wireframe';
          }
        }
      }
    });
  }, [renderMode, rig, normalDebugMat]);

  // Attach / detach SkeletonHelper
  useEffect(() => {
    if (showSkeleton) {
      const helper = new THREE.SkeletonHelper(rig.root);
      helper.name = 'mannequin_skeleton_helper';
      scene.add(helper);
      skeletonHelperRef.current = helper;
      return () => {
        scene.remove(helper);
        helper.dispose();
        skeletonHelperRef.current = null;
      };
    }
  }, [showSkeleton, rig, scene]);

  // Initialize AnimationMixer & THREE.Timer with procedural clips
  useEffect(() => {
    const timer = new THREE.Timer();
    timerRef.current = timer;

    const clips = buildProceduralClips();
    const mixer = new THREE.AnimationMixer(rig.root);
    mixerRef.current = mixer;
    actionsRef.current = clips.map((clip) => {
      const action = mixer.clipAction(clip);
      action.loop = THREE.LoopRepeat;
      return action;
    });

    setAnimationMeta(
      clips.map((c, index) => ({
        index,
        name: c.name,
        duration: c.duration,
        source: 'procedural',
      })),
    );

    if (actionsRef.current[0]) {
      actionsRef.current[0].play();
      currentActionIdxRef.current = 0;
    }

    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(rig.root);
      mixerRef.current = null;
      actionsRef.current = [];
      timerRef.current = null;
    };
  }, [rig, setAnimationMeta]);

  // Smooth crossFadeTo when switching clips
  useEffect(() => {
    const actions = actionsRef.current;
    if (!actions.length) return;
    const targetIdx = Math.min(activeClipIndex, actions.length - 1);
    const prevIdx = currentActionIdxRef.current;
    if (targetIdx === prevIdx) return;

    const prev = actions[prevIdx];
    const next = actions[targetIdx];
    if (next) {
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      if (prev) {
        prev.crossFadeTo(next, crossFadeDuration, false);
      }
      currentActionIdxRef.current = targetIdx;
    }
  }, [activeClipIndex, crossFadeDuration]);

  // Auto-switch to wave clip when user enables anti-clipping wave test
  useEffect(() => {
    if (waveTestActive && currentActionIdxRef.current !== 1) {
      useLabStore.getState().setActiveClipIndex(1);
    }
  }, [waveTestActive]);

  // Sync manual timeline scrubbing
  useEffect(() => {
    if (scrubVersion === lastScrubVersionRef.current) return;
    lastScrubVersionRef.current = scrubVersion;
    if (scrubTarget === null || !mixerRef.current) return;
    const action = actionsRef.current[currentActionIdxRef.current];
    if (action) {
      action.time = scrubTarget;
      mixerRef.current.update(0);
    }
    clearScrub();
  }, [scrubVersion, scrubTarget, clearScrub]);

  useFrame(() => {
    const timer = timerRef.current;
    const mixer = mixerRef.current;
    if (!timer || !mixer) return;

    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const elapsed = timer.getElapsed();
    const state = useLabStore.getState();

    // Update AnimationMixer
    const activeAction = actionsRef.current[currentActionIdxRef.current];
    if (activeAction) {
      activeAction.paused = !state.isPlaying;
      activeAction.timeScale = state.playbackSpeed;
      mixer.update(state.isPlaying ? dt : 0);

      const dur = activeAction.getClip().duration;
      const t = activeAction.time % Math.max(0.001, dur);
      if (state.isPlaying && Math.abs(t - state.currentTime) > 0.03) {
        setPlaybackProgress(t, dur);
      }
    }

    // Subtle secondary hair sway driven by wind/spring sliders
    const sb = state.springBones;
    const windAmt = sb.windStrength * 0.075 * (1 - sb.dragForce * 0.35);
    const swayFreq = 1.6 + sb.stiffness * 0.65;
    const swayWave = Math.sin(elapsed * swayFreq) * windAmt + Math.sin(elapsed * swayFreq * 1.9) * windAmt * 0.32;
    const windRad = (sb.windDirectionDeg * Math.PI) / 180;
    rig.hairBackGroup.rotation.x = Math.max(-0.08, 0.04 + Math.cos(windRad) * swayWave + sb.gravityPower * 0.06);
    rig.hairBackGroup.rotation.z = Math.sin(windRad) * swayWave * 0.9;
    rig.hairLeftLock.rotation.z = -0.02 + swayWave * 0.45;
    rig.hairRightLock.rotation.z = 0.02 + swayWave * 0.45;

    // Anti-clipping clearance adjustment for right upper arm during saludo test
    if (state.waveTestActive || currentActionIdxRef.current === 1) {
      rig.rightUpperArm.rotation.z -= state.waveArmClearance * 1.4;
      rig.leftUpperArm.rotation.z += Math.sin(elapsed * 1.8) * 0.03;
    }

    // Subtle breathing micro-motion layer on chest & shoulders
    if (state.breathingEnabled) {
      const breath = Math.sin(elapsed * 2.1);
      rig.chest.scale.set(1 + breath * 0.014, 1 + breath * 0.008, 1 + breath * 0.02);
      rig.leftShoulder.position.y = 0.145 + breath * 0.003;
      rig.rightShoulder.position.y = 0.145 + breath * 0.003;
    } else {
      rig.chest.scale.set(1, 1, 1);
    }

    // Facial expressions + natural auto-blink
    const expr = state.expressions;
    let blinkVal = expr.blink;
    if (expr.autoBlink && expr.blink < 0.05) {
      blinkTimerRef.current -= dt;
      if (blinkTimerRef.current <= 0) {
        blinkPhaseRef.current += dt * 9.5;
        blinkVal = Math.sin(Math.min(Math.PI, blinkPhaseRef.current));
        if (blinkPhaseRef.current >= Math.PI) {
          blinkPhaseRef.current = 0;
          blinkTimerRef.current = 2.8 + (elapsed % 2.1);
        }
      }
    }
    const lidScaleY = 0.06 + blinkVal * 1.15;
    rig.leftEyelid.scale.y = lidScaleY;
    rig.rightEyelid.scale.y = lidScaleY;

    // Brows react to happy / sad / surprised
    const browLift = expr.surprised * 0.012 + expr.happy * 0.003 - expr.sad * 0.004;
    const browTilt = expr.sad * 0.22 - expr.surprised * 0.08;
    rig.leftBrow.position.y = 0.094 + browLift;
    rig.rightBrow.position.y = 0.094 + browLift;
    rig.leftBrow.rotation.z = Math.PI / 2 - 0.08 - browTilt;
    rig.rightBrow.rotation.z = Math.PI / 2 + 0.08 + browTilt;

    // Mouth curves softly with happy / sad / surprised
    const smileAmt = expr.happy * 0.85 - expr.sad * 0.45;
    rig.mouthMesh.rotation.z = smileAmt >= 0 ? Math.PI : 0;
    rig.mouthMesh.position.y = smileAmt >= 0 ? 0.022 : 0.015;
    rig.mouthMesh.scale.y = 0.35 + Math.abs(smileAmt) * 0.5 + expr.surprised * 0.7;
    rig.mouthMesh.scale.x = 0.92 + expr.happy * 0.22 - expr.surprised * 0.35;
  });

  return <primitive object={rig.root} />;
}
