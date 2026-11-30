"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

type OrbitSkill = { name: string; icon: string | null };

function Earth({ reducedMotion }: { reducedMotion: boolean }) {
  const earth = useRef<THREE.Group>(null);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    const loadedTexture = loader.load("/assets/earth-blue-marble.jpg", (image) => {
      image.colorSpace = THREE.SRGBColorSpace;
      image.anisotropy = 8;
      if (active) setTexture(image);
      else image.dispose();
    });
    return () => {
      active = false;
      loadedTexture.dispose();
    };
  }, []);

  useFrame((state, delta) => {
    if (!earth.current || reducedMotion) return;
    earth.current.rotation.y += delta * 0.1;
    earth.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.16) * 0.025;
  });

  return (
    <group ref={earth}>
      <mesh>
        <sphereGeometry args={[1.56, 64, 48]} />
        <meshStandardMaterial map={texture} color={texture ? "#ffffff" : "#244e66"} roughness={0.86} metalness={0.04} />
      </mesh>
      <mesh scale={1.025}>
        <sphereGeometry args={[1.56, 48, 36]} />
        <meshBasicMaterial color="#71c9ef" transparent opacity={0.1} side={THREE.BackSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

function SkillSatellite({ skill, index, total, ring, reducedMotion }: { skill: OrbitSkill; index: number; total: number; ring: number; reducedMotion: boolean }) {
  const satellite = useRef<THREE.Group>(null);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const angle = (index / Math.max(1, total)) * Math.PI * 2;
  const radius = ring === 0 ? 1.96 : ring === 1 ? 2.12 : 2.3;

  useEffect(() => {
    if (!skill.icon) return;
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    const loadedTexture = loader.load(skill.icon, (image) => {
      image.colorSpace = THREE.SRGBColorSpace;
      if (active) setTexture(image);
      else image.dispose();
    });
    return () => {
      active = false;
      loadedTexture.dispose();
    };
  }, [skill.icon]);

  useFrame((state) => {
    if (!satellite.current) return;
    const orbitAngle = angle + (reducedMotion ? 0 : state.clock.elapsedTime * (ring === 1 ? -0.2 : 0.16 + ring * 0.025));
    satellite.current.position.set(Math.cos(orbitAngle) * radius, Math.sin(orbitAngle) * 0.2, Math.sin(orbitAngle) * radius);
  });

  return (
    <group ref={satellite}>
      {texture ? (
        <sprite scale={[0.4, 0.4, 1]} renderOrder={2}>
          <spriteMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
        </sprite>
      ) : (
        <mesh>
          <sphereGeometry args={[0.11, 16, 12]} />
          <meshStandardMaterial color="#edc58e" emissive="#ad7440" emissiveIntensity={0.16} roughness={0.36} metalness={0.38} />
        </mesh>
      )}
    </group>
  );
}

function SatelliteOrbit({ skills, ring, reducedMotion }: { skills: OrbitSkill[]; ring: number; reducedMotion: boolean }) {
  const orbit = useRef<THREE.Group>(null);
  const ringSkills = skills.filter((_, index) => index % 3 === ring);

  useFrame((_, delta) => {
    if (orbit.current && !reducedMotion) orbit.current.rotation.y += delta * (ring === 1 ? -0.045 : 0.035 + ring * 0.012);
  });

  return (
    <group ref={orbit} rotation={[ring === 0 ? 0.3 : ring === 1 ? 0.92 : 1.42, 0, ring === 2 ? 0.28 : -0.12]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[ring === 0 ? 2.02 : ring === 1 ? 2.24 : 2.45, 0.008, 6, 128]} />
        <meshBasicMaterial color={ring === 1 ? "#b95c42" : "#d4a373"} transparent opacity={0.62} />
      </mesh>
      {ringSkills.map((skill, index) => <SkillSatellite key={`${skill.name}-${index}`} skill={skill} index={index} total={ringSkills.length} ring={ring} reducedMotion={reducedMotion} />)}
    </group>
  );
}

function GlobeCamera({ reducedMotion }: { reducedMotion: boolean }) {
  const { camera, size } = useThree();
  const portrait = size.width < size.height;
  const baseDistance = portrait ? 7.1 : 6.35;

  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    camera.position.set(0, 0.1, baseDistance);
    camera.fov = portrait ? 48 : 44;
    camera.updateProjectionMatrix();
  }, [baseDistance, camera, portrait]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const targetDistance = baseDistance + Math.sin(state.clock.elapsedTime * 0.24) * 0.12;
    camera.position.z += (targetDistance - camera.position.z) * (1 - Math.exp(-1.8 * delta));
    camera.lookAt(0, 0, 0);
  });

  return null;
}

function StarField() {
  const geometry = useMemo(() => {
    const positions = new Float32Array(360 * 3);
    for (let index = 0; index < 360; index += 1) {
      const radius = 4.6 + Math.random() * 4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[index * 3 + 1] = radius * Math.cos(phi);
      positions[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return buffer;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return <points geometry={geometry}><pointsMaterial color="#d6e5ea" size={0.018} transparent opacity={0.76} sizeAttenuation /></points>;
}

export default function SkillsOrbit({ skills, reducedMotion }: { skills: OrbitSkill[]; reducedMotion: boolean }) {
  return (
    <Canvas camera={{ position: [0, 0.1, 6.35], fov: 44 }} dpr={[1, 1.35]} gl={{ alpha: true, antialias: true, powerPreference: "low-power" }} frameloop={reducedMotion ? "demand" : "always"}>
      <GlobeCamera reducedMotion={reducedMotion} />
      <ambientLight intensity={0.8} />
      <directionalLight position={[3, 4, 5]} intensity={1.8} color="#fff0d6" />
      <pointLight position={[-3, -1, 2]} intensity={1.1} color="#4cb2df" />
      <StarField />
      <Earth reducedMotion={reducedMotion} />
      {[0, 1, 2].map((ring) => <SatelliteOrbit key={ring} skills={skills} ring={ring} reducedMotion={reducedMotion} />)}
    </Canvas>
  );
}
