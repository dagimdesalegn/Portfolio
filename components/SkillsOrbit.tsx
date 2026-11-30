"use client";

import { Html } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

type OrbitSkill = { name: string; icon: string | null };

const fallbackIcon = (name: string) => name.trim().slice(0, 1).toUpperCase();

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
    earth.current.position.y = Math.sin(state.clock.elapsedTime * 0.7) * 0.035;
  });

  return (
    <group ref={earth}>
      <mesh>
        <sphereGeometry args={[1.5, 64, 48]} />
        <meshStandardMaterial
          map={texture}
          color={texture ? "#ffffff" : "#244e66"}
          roughness={0.86}
          metalness={0.04}
        />
      </mesh>
      <mesh scale={1.028}>
        <sphereGeometry args={[1.5, 48, 36]} />
        <meshBasicMaterial
          color="#71c9ef"
          transparent
          opacity={0.1}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>
      <mesh scale={1.065}>
        <sphereGeometry args={[1.5, 32, 24]} />
        <meshBasicMaterial
          color="#d4a373"
          wireframe
          transparent
          opacity={0.055}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function SkillSatellite({
  skill,
  index,
  total,
  ring,
  reducedMotion,
}: {
  skill: OrbitSkill;
  index: number;
  total: number;
  ring: number;
  reducedMotion: boolean;
}) {
  const satellite = useRef<THREE.Group>(null);
  const { size } = useThree();
  const mobile = size.width < 600;
  const angle = (index / Math.max(1, total)) * Math.PI * 2;
  // On narrow screens the projected orbit circumference is much smaller.
  // Increase the orbital separation and move the camera back so labels have
  // enough screen space instead of stacking on top of one another.
  const radius = mobile
    ? (ring === 0 ? 2.35 : ring === 1 ? 2.7 : 3.05)
    : (ring === 0 ? 1.94 : ring === 1 ? 2.17 : 2.4);
  const speed = ring === 0 ? 0.13 : ring === 1 ? -0.105 : 0.075;

  useFrame((state) => {
    if (!satellite.current) return;

    const t = state.clock.elapsedTime;
    const orbitAngle = angle + (reducedMotion ? 0 : t * speed);
    const yWave = Math.sin(t * 0.7 + index * 0.8 + ring) * (mobile ? 0.12 : 0.18);
    const ringLift = mobile ? (ring - 1) * 0.22 : 0;

    satellite.current.position.set(
      Math.cos(orbitAngle) * radius,
      yWave + ringLift,
      Math.sin(orbitAngle) * radius,
    );
    satellite.current.rotation.y = -orbitAngle + Math.PI / 2;
    satellite.current.rotation.z = Math.sin(t * 0.8 + index) * 0.025;
  });

  return (
    <group ref={satellite}>
      <Html
        center
        distanceFactor={6.2}
        transform
        sprite
        zIndexRange={[10, 0]}
        style={{ pointerEvents: "none" }}
      >
        <div className="skill-orbit-pill">
          <span className="skill-orbit-icon">
            {skill.icon ? (
              <img
                src={skill.icon}
                alt=""
                loading="lazy"
                onError={(event) => {
                  const image = event.currentTarget;
                  image.style.display = "none";
                  const fallback = image.parentElement?.querySelector("[data-fallback]");
                  fallback?.removeAttribute("hidden");
                }}
              />
            ) : null}
            <span data-fallback={skill.icon ? "true" : undefined} hidden={Boolean(skill.icon)}>
              {fallbackIcon(skill.name)}
            </span>
          </span>
          <span className="skill-orbit-name">{skill.name}</span>
        </div>
      </Html>
    </group>
  );
}

function SatelliteOrbit({
  skills,
  ring,
  reducedMotion,
}: {
  skills: OrbitSkill[];
  ring: number;
  reducedMotion: boolean;
}) {
  const orbit = useRef<THREE.Group>(null);
  const ringSkills = skills.filter((_, index) => index % 3 === ring);

  useFrame((_, delta) => {
    if (orbit.current && !reducedMotion) {
      orbit.current.rotation.y += delta * (ring === 1 ? -0.045 : 0.032 + ring * 0.012);
    }
  });

  return (
    <group
      ref={orbit}
      rotation={[
        ring === 0 ? 0.25 : ring === 1 ? 0.9 : 1.42,
        0,
        ring === 2 ? 0.24 : -0.1,
      ]}
    >
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry
          args={[
            ring === 0 ? 1.98 : ring === 1 ? 2.2 : 2.43,
            0.009,
            8,
            128,
          ]}
        />
        <meshBasicMaterial
          color={ring === 1 ? "#b95c42" : "#d4a373"}
          transparent
          opacity={0.58}
        />
      </mesh>

      {ringSkills.map((skill, index) => (
        <SkillSatellite
          key={`${skill.name}-${ring}-${index}`}
          skill={skill}
          index={index}
          total={ringSkills.length}
          ring={ring}
          reducedMotion={reducedMotion}
        />
      ))}
    </group>
  );
}

function GlobeCamera({ reducedMotion }: { reducedMotion: boolean }) {
  const { camera, size } = useThree();
  const portrait = size.width < size.height;
  const mobile = size.width < 600;
  const baseDistance = mobile ? (portrait ? 8.7 : 7.4) : (portrait ? 6.8 : 6.15);

  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    camera.position.set(0, 0.08, baseDistance);
    camera.fov = portrait ? 50 : 45;
    camera.updateProjectionMatrix();
  }, [baseDistance, camera, portrait]);

  useFrame((state, delta) => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const t = state.clock.elapsedTime;

    if (!reducedMotion) {
      const targetDistance = baseDistance + Math.sin(t * 0.24) * 0.1;
      camera.position.z +=
        (targetDistance - camera.position.z) * (1 - Math.exp(-1.8 * delta));
      camera.position.x += (Math.sin(t * 0.12) * 0.08 - camera.position.x) * 0.01;
    }

    camera.lookAt(0, 0, 0);
  });

  return null;
}

function StarField() {
  const geometry = useMemo(() => {
    const positions = new Float32Array(420 * 3);

    for (let index = 0; index < 420; index += 1) {
      const radius = 4.4 + Math.random() * 4.2;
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

  return (
    <points geometry={geometry}>
      <pointsMaterial
        color="#d6e5ea"
        size={0.018}
        transparent
        opacity={0.72}
        sizeAttenuation
      />
    </points>
  );
}

function MobileSkillGalaxy({ skills, reducedMotion }: { skills: OrbitSkill[]; reducedMotion: boolean }) {
  return (
    <div className="skills-mobile-galaxy" aria-label="Skills">
      <div className="skills-mobile-core" aria-hidden="true">
        <img src="/assets/earth-blue-marble.jpg" alt="" />
      </div>
      <div className="skills-mobile-grid">
        {skills.map((skill, index) => (
          <div
            className="skills-mobile-planet"
            key={`${skill.name}-${index}`}
            style={{ animationDelay: `${(index % 6) * -0.55}s` }}
          >
            <div className="skills-mobile-orbit-ring" aria-hidden="true" />
            <div className="skills-mobile-pill">
              <span className="skill-orbit-icon">
                {skill.icon ? (
                  <img
                    src={skill.icon}
                    alt=""
                    loading="lazy"
                    onError={(event) => {
                      const image = event.currentTarget;
                      image.style.display = "none";
                      const fallback = image.parentElement?.querySelector("[data-fallback]");
                      fallback?.removeAttribute("hidden");
                    }}
                  />
                ) : null}
                <span data-fallback={skill.icon ? "true" : undefined} hidden={Boolean(skill.icon)}>
                  {fallbackIcon(skill.name)}
                </span>
              </span>
              <span className="skill-orbit-name">{skill.name}</span>
            </div>
          </div>
        ))}
      </div>
      {!reducedMotion && <span className="skills-mobile-motion-label">ROTATING TOOLKIT</span>}
    </div>
  );
}

export default function SkillsOrbit({
  skills,
  reducedMotion,
}: {
  skills: OrbitSkill[];
  reducedMotion: boolean;
}) {
  return (
    <>
      <MobileSkillGalaxy skills={skills} reducedMotion={reducedMotion} />
      <div className="skills-desktop-galaxy">
    <Canvas
      camera={{ position: [0, 0.08, 6.15], fov: 45 }}
      dpr={[1, 1.35]}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      frameloop={reducedMotion ? "demand" : "always"}
    >
      <GlobeCamera reducedMotion={reducedMotion} />
      <ambientLight intensity={0.8} />
      <directionalLight position={[3, 4, 5]} intensity={1.8} color="#fff0d6" />
      <pointLight position={[-3, -1, 2]} intensity={1.1} color="#4cb2df" />
      <StarField />
      <Earth reducedMotion={reducedMotion} />
      {[0, 1, 2].map((ring) => (
        <SatelliteOrbit
          key={ring}
          skills={skills}
          ring={ring}
          reducedMotion={reducedMotion}
        />
      ))}
    </Canvas>
      </div>
    </>
  );
}
