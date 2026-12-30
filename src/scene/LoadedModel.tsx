import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { VRMExpressionPresetName } from '@pixiv/three-vrm';
import { useLabStore } from '../store/useLabStore';
import {
  applyMaterialInspection,
  buildMaterialCache,
  disposeMaterialCache,
  type OriginalMaterialRecord,
} from '../utils/materialInspector';
import { SOFIA_HEIGHT_M } from '../utils/constants';

export function LoadedModel() {
  const { scene } = useThree();
  const loadedObject = useLabStore((s) => s.loadedObject);
  const loadedVrm = useLabStore((s) => s.loadedVrm);
  const loadedAnimations = useLabStore((s) => s.loadedAnimations);
  const modelRevision = useLabStore((s) => s.modelRevision);
  const modelStats = useLabStore((s) => s.modelStats);
  const normalizedTo145 = useLabStore((s) => s.normalizedTo145);

  const materialEntries = useLabStore((s) => s.materialEntries);
  const manualCategoryMap = useLabStore((s) => s.manualCategoryMap);
  const materialOverrides = useLabStore((s) => s.materialOverrides);
  const renderMode = useLabStore((s) => s.renderMode);
  const showSkeleton = useLabStore((s) => s.showSkeleton);

  const activeClipIndex = useLabStore((s) => s.activeClipIndex);
  const crossFadeDuration = useLabStore((s) => s.crossFadeDuration);
  const scrubTarget = useLabStore((s) => s.scrubTarget);
  const scrubVersion = useLabStore((s) => s.scrubVersion);
  const setPlaybackProgress = useLabStore((s) => s.setPlaybackProgress);
  const clearScrub = useLabStore((s) => s.clearScrub);

  const timerRef = useRef<THREE.Timer | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<THREE.AnimationAction[]>([]);
  const currentActionIdxRef = useRef(-1);
  const lastScrubVersionRef = useRef(0);
  const matCacheRef = useRef<Map<string, OriginalMaterialRecord>>(new Map());
  const skeletonHelperRef = useRef<THREE.SkeletonHelper | null>(null);
  const baseScaleRef = useRef(1);
  const blinkTimerRef = useRef(2.6);
  const blinkPhaseRef = useRef(0);
  const groupWrapperRef = useRef<THREE.Group>(null);

  // Build material cache whenever a new model is loaded
  useEffect(() => {
    if (!loadedObject) return;
    baseScaleRef.current = 1;
    const cache = buildMaterialCache(loadedObject);
    matCacheRef.current = cache;

    return () => {
      disposeMaterialCache(cache);
      matCacheRef.current = new Map();
    };
  }, [loadedObject, modelRevision]);

  // Apply live human PBR material overrides & wireframe/normals modes
  useEffect(() => {
    if (!loadedObject || matCacheRef.current.size === 0) return;
    applyMaterialInspection(
      loadedObject,
      matCacheRef.current,
      materialEntries,
      manualCategoryMap,
      materialOverrides,
      renderMode,
    );
  }, [
    loadedObject,
    materialEntries,
    manualCategoryMap,
    materialOverrides,
    renderMode,
    modelRevision,
  ]);

  // Optional non-destructive scale normalization to exactly 1.45 m
  useEffect(() => {
    const wrapper = groupWrapperRef.current;
    if (!wrapper || !loadedObject) return;
    if (normalizedTo145 && modelStats.heightM > 0.001) {
      const factor = SOFIA_HEIGHT_M / modelStats.heightM;
      wrapper.scale.setScalar(factor);
    } else {
      wrapper.scale.setScalar(1);
    }
  }, [normalizedTo145, modelStats.heightM, loadedObject]);

  // Setup AnimationMixer & THREE.Timer for embedded + external .vrma clips
  useEffect(() => {
    if (!loadedObject) return;
    const timer = new THREE.Timer();
    timerRef.current = timer;

    const mixer = new THREE.AnimationMixer(loadedObject);
    mixerRef.current = mixer;
    actionsRef.current = loadedAnimations.map((clip) => {
      const action = mixer.clipAction(clip);
      action.loop = THREE.LoopRepeat;
      return action;
    });

    const targetIdx = Math.min(activeClipIndex, Math.max(0, actionsRef.current.length - 1));
    if (actionsRef.current[targetIdx]) {
      actionsRef.current[targetIdx].reset().play();
      currentActionIdxRef.current = targetIdx;
    } else {
      currentActionIdxRef.current = -1;
    }

    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(loadedObject);
      mixerRef.current = null;
      actionsRef.current = [];
      currentActionIdxRef.current = -1;
      timerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedObject, loadedAnimations, modelRevision]);

  // Smooth crossFadeTo when switching clips
  useEffect(() => {
    const actions = actionsRef.current;
    if (!actions.length) return;
    const targetIdx = Math.min(activeClipIndex, actions.length - 1);
    const prevIdx = currentActionIdxRef.current;
    if (targetIdx === prevIdx) return;

    const prev = prevIdx >= 0 ? actions[prevIdx] : null;
    const next = actions[targetIdx];
    if (next) {
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      if (prev) {
        prev.crossFadeTo(next, crossFadeDuration, false);
      }
      currentActionIdxRef.current = targetIdx;
    }
  }, [activeClipIndex, crossFadeDuration]);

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

  // SkeletonHelper toggle
  useEffect(() => {
    if (!loadedObject || !showSkeleton) return;
    const helper = new THREE.SkeletonHelper(loadedObject);
    helper.name = 'loaded_skeleton_helper';
    scene.add(helper);
    skeletonHelperRef.current = helper;
    return () => {
      scene.remove(helper);
      helper.dispose();
      skeletonHelperRef.current = null;
    };
  }, [loadedObject, showSkeleton, scene]);

  useFrame(() => {
    const timer = timerRef.current;
    if (!timer || !loadedObject) return;

    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const elapsed = timer.getElapsed();
    const state = useLabStore.getState();

    // Update AnimationMixer
    const mixer = mixerRef.current;
    if (mixer && actionsRef.current.length > 0 && currentActionIdxRef.current >= 0) {
      const action = actionsRef.current[currentActionIdxRef.current];
      if (action) {
        action.paused = !state.isPlaying;
        action.timeScale = state.playbackSpeed;
        mixer.update(state.isPlaying ? dt : 0);

        const dur = action.getClip().duration;
        const t = action.time % Math.max(0.001, dur);
        if (state.isPlaying && Math.abs(t - state.currentTime) > 0.03) {
          setPlaybackProgress(t, dur);
        }
      }
    }

    // VRM expressions + natural auto-blink + SpringBone live tuning
    if (loadedVrm) {
      const em = loadedVrm.expressionManager;
      if (em) {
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
        em.setValue(VRMExpressionPresetName.Blink, blinkVal);
        em.setValue(VRMExpressionPresetName.Happy, expr.happy);
        em.setValue(VRMExpressionPresetName.Neutral, expr.neutral);
        em.setValue(VRMExpressionPresetName.Sad, expr.sad);
        em.setValue(VRMExpressionPresetName.Surprised, expr.surprised);
      }

      const sbManager = loadedVrm.springBoneManager;
      if (sbManager) {
        const sb = state.springBones;
        const windRad = (sb.windDirectionDeg * Math.PI) / 180;
        const windGust =
          sb.windStrength * (0.55 + 0.45 * Math.sin(elapsed * 1.9 + Math.sin(elapsed * 0.7)));
        const wx = Math.cos(windRad) * windGust * 0.45;
        const wz = Math.sin(windRad) * windGust * 0.45;

        sbManager.joints.forEach((joint) => {
          joint.settings.stiffness = sb.stiffness;
          joint.settings.dragForce = sb.dragForce;
          joint.settings.gravityPower = Math.max(sb.gravityPower, Math.abs(wx) + Math.abs(wz));
          joint.settings.gravityDir.set(wx, -1, wz).normalize();
        });
      }

      loadedVrm.update(dt);
    }

    // Subtle procedural breathing & anti-clipping wave test on humanoid bones if available
    if (loadedVrm?.humanoid) {
      const chest = loadedVrm.humanoid.getNormalizedBoneNode('chest');
      const upperRight = loadedVrm.humanoid.getNormalizedBoneNode('rightUpperArm');
      const lowerRight = loadedVrm.humanoid.getNormalizedBoneNode('rightLowerArm');
      const upperLeft = loadedVrm.humanoid.getNormalizedBoneNode('leftUpperArm');

      if (state.breathingEnabled && chest && actionsRef.current.length === 0) {
        chest.rotation.x = Math.sin(elapsed * 2.0) * 0.025;
      }
      if (state.waveTestActive && upperRight && lowerRight) {
        upperRight.rotation.z = -1.15 - state.waveArmClearance * 1.3;
        upperRight.rotation.x = -0.35;
        lowerRight.rotation.z = -1.2 + Math.sin(elapsed * 6.5) * 0.25;
        if (upperLeft) {
          upperLeft.rotation.z = 0.16 + Math.sin(elapsed * 1.8) * 0.03;
        }
      }
    }
  });

  if (!loadedObject) return null;

  return (
    <group ref={groupWrapperRef} name="loaded_character_root">
      <primitive object={loadedObject} />
    </group>
  );
}
