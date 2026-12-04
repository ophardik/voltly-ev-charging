import { useRef } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { Canvas, useFrame } from '@react-three/fiber/native';
import { Float, RoundedBox } from '@react-three/drei/native';
import * as THREE from 'three';
import { colors } from '@/constants/theme';

function BatteryMesh({ fillPercent, targetPercent }: { fillPercent: number; targetPercent?: number }) {
  const liquidRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (liquidRef.current) {
      liquidRef.current.position.y = -0.6 + (fillPercent / 100) * 1.1;
      liquidRef.current.scale.y = 0.2 + (fillPercent / 100) * 0.9;
    }
    if (glowRef.current) {
      glowRef.current.intensity = 1.2 + Math.sin(t * 2) * 0.4;
    }
  });

  const fillColor = fillPercent > 60 ? '#2dd4bf' : fillPercent > 25 ? '#fbbf24' : '#f87171';

  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight ref={glowRef} position={[2, 2, 3]} color={fillColor} intensity={1.5} />
      <pointLight position={[-2, -1, 2]} color="#6366f1" intensity={0.5} />

      <Float speed={2} rotationIntensity={0.3} floatIntensity={0.5}>
        <group rotation={[0.2, 0.4, 0]}>
          {/* Battery shell */}
          <RoundedBox args={[1.4, 2.4, 0.7]} radius={0.12} smoothness={4}>
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.2} transparent opacity={0.85} />
          </RoundedBox>

          {/* Cap */}
          <mesh position={[0, 1.35, 0]}>
            <boxGeometry args={[0.5, 0.15, 0.35]} />
            <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.1} />
          </mesh>

          {/* Liquid fill */}
          <mesh ref={liquidRef} position={[0, -0.6, 0]}>
            <boxGeometry args={[1.1, 0.5, 0.5]} />
            <meshStandardMaterial color={fillColor} emissive={fillColor} emissiveIntensity={0.4} metalness={0.3} roughness={0.2} />
          </mesh>

          {/* Target line */}
          {targetPercent !== undefined && (
            <mesh position={[0, -1.1 + (targetPercent / 100) * 2.2, 0.36]}>
              <boxGeometry args={[1.3, 0.02, 0.02]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.6} />
            </mesh>
          )}

          {/* Orbiting particles */}
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[Math.sin(i * 2) * 1.2, Math.cos(i * 1.5) * 0.5, Math.cos(i * 2) * 0.8]}>
              <sphereGeometry args={[0.04, 8, 8]} />
              <meshBasicMaterial color={fillColor} />
            </mesh>
          ))}
        </group>
      </Float>
    </>
  );
}

interface Battery3DProps {
  currentSoc: number;
  targetSoc?: number;
  height?: number;
  showLabel?: boolean;
}

export default function Battery3D({ currentSoc, targetSoc, height = 220, showLabel = true }: Battery3DProps) {
  return (
    <View style={[styles.wrap, { height }]}>
      <Canvas camera={{ position: [0, 0, 4.5], fov: 45 }}>
        <BatteryMesh fillPercent={currentSoc} targetPercent={targetSoc} />
      </Canvas>
      {showLabel && (
        <View style={styles.label}>
          <Text style={styles.percent}>{Math.round(currentSoc)}%</Text>
          {targetSoc !== undefined && (
            <Text style={styles.target}>→ {targetSoc}%</Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', position: 'relative' },
  label: { position: 'absolute', bottom: 8, alignSelf: 'center', alignItems: 'center' },
  percent: { fontSize: 28, fontWeight: '800', color: colors.text },
  target: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
});
