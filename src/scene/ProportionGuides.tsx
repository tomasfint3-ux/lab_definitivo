import { useMemo } from 'react';
import { Line, Text } from '@react-three/drei';
import { SOFIA_PROPORTION_RINGS } from '../utils/constants';
import { useLabStore } from '../store/useLabStore';

interface ProportionGuidesProps {
  visibleOverride?: boolean;
  groupRef?: React.RefObject<THREE.Group | null>;
}

import type * as THREE from 'three';

function createCirclePoints(radius: number, y: number, segments = 64): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push([Math.cos(a) * radius, y, Math.sin(a) * radius]);
  }
  return pts;
}

export function ProportionGuides({ groupRef }: ProportionGuidesProps) {
  const showProportionRings = useLabStore((s) => s.lighting.showProportionRings);

  const rings = useMemo(
    () =>
      SOFIA_PROPORTION_RINGS.map((lm) => ({
        ...lm,
        points: createCirclePoints(lm.radius, lm.heightM),
      })),
    [],
  );

  if (!showProportionRings) {
    return <group ref={groupRef} name="proportion_guides_empty" />;
  }

  return (
    <group ref={groupRef} name="proportion_guides">
      {rings.map((ring) => (
        <group key={ring.id}>
          <Line
            points={ring.points}
            color={ring.color}
            lineWidth={1}
            transparent
            opacity={0.42}
            dashed
            dashSize={0.035}
            gapSize={0.025}
          />
          <Text
            position={[ring.radius + 0.045, ring.heightM, 0]}
            fontSize={0.028}
            color={ring.color}
            anchorX="left"
            anchorY="middle"
            fillOpacity={0.78}
          >
            {`${ring.label} · ${Math.round(ring.heightM * 100)} cm`}
          </Text>
        </group>
      ))}
      {/* Ground calibration disc outline at y = 0.001 */}
      <Line
        points={createCirclePoints(0.5, 0.001, 72)}
        color="#e8b0a3"
        lineWidth={1.1}
        transparent
        opacity={0.3}
      />
      <Line
        points={[
          [-0.55, 0.001, 0],
          [0.55, 0.001, 0],
        ]}
        color="#9aa3b2"
        lineWidth={0.75}
        transparent
        opacity={0.22}
      />
      <Line
        points={[
          [0, 0.001, -0.55],
          [0, 0.001, 0.55],
        ]}
        color="#9aa3b2"
        lineWidth={0.75}
        transparent
        opacity={0.22}
      />
    </group>
  );
}
