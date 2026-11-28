"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function OrbitScene({ reducedMotion }: { reducedMotion: boolean }) {
  const orbit = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (!orbit.current || reducedMotion) return;
    orbit.current.rotation.y += delta * 0.12;
    orbit.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.22) * 0.08;
  });

  return (
    <group ref={orbit}>
      <mesh rotation={[0.72, 0.12, 0.3]}>
        <torusGeometry args={[1.72, 0.018, 8, 120]} />
        <meshBasicMaterial color="#d4a373" transparent opacity={0.66} />
      </mesh>
      <mesh rotation={[1.18, 0.4, -0.5]}>
        <torusGeometry args={[1.36, 0.012, 8, 100]} />
        <meshBasicMaterial color="#1e3a32" transparent opacity={0.52} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[0.28, 1]} />
        <meshStandardMaterial color="#b95c42" roughness={0.32} metalness={0.22} />
      </mesh>
      {Array.from({ length: 10 }, (_, index) => {
        const angle = (index / 10) * Math.PI * 2;
        return (
          <mesh key={index} position={[Math.cos(angle) * 1.72, Math.sin(angle * 2) * 0.16, Math.sin(angle) * 1.72]}>
            <icosahedronGeometry args={[0.045, 1]} />
            <meshBasicMaterial color={index % 2 ? "#b95c42" : "#1e3a32"} />
          </mesh>
        );
      })}
    </group>
  );
}

export default function SkillsOrbit({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <Canvas camera={{ position: [0, 0, 5], fov: 34 }} dpr={[1, 1.3]} gl={{ alpha: true, antialias: true, powerPreference: "low-power" }} frameloop={reducedMotion ? "demand" : "always"}>
      <ambientLight intensity={0.8} />
      <directionalLight position={[2, 3, 4]} intensity={1.2} />
      <OrbitScene reducedMotion={reducedMotion} />
    </Canvas>
  );
}
