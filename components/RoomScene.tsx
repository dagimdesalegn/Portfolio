"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

type ChannelName = "About" | "Skills" | "Projects" | "Experience" | "Certificates" | "Contact";
type RoomSceneProps = {
  channel: ChannelName;
  hoveredChannel: ChannelName | null;
  mode: "night" | "day";
  gyro: { x: number; y: number };
  rebootKey: number;
  screenRef: RefObject<HTMLDivElement | null>;
  onUnavailable: () => void;
};

const CHANNEL_ORDER: ChannelName[] = ["About", "Skills", "Projects", "Experience", "Certificates", "Contact"];

function clothMaterial(top: string, bottom: string) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBreath: { value: 0.012 },
      uTop: { value: new THREE.Color(top) },
      uBottom: { value: new THREE.Color(bottom) },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uBreath;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying float vHeight;
      void main() {
        vec3 displaced = position + normal * sin(uTime * 1.1 + position.y * 2.8) * uBreath;
        vec4 viewPosition = modelViewMatrix * vec4(displaced, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewPosition = -viewPosition.xyz;
        vHeight = uv.y;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uBottom;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      varying float vHeight;
      #include <tonemapping_pars_fragment>
      #include <colorspace_pars_fragment>
      void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDirection = normalize(vViewPosition);
        float fresnel = pow(1.0 - max(dot(normal, viewDirection), 0.0), 2.7);
        vec3 fabric = mix(uBottom, uTop, smoothstep(0.04, 0.96, vHeight));
        vec3 color = fabric * (0.72 + max(dot(normal, normalize(vec3(-0.4, 0.8, 0.6))), 0.0) * 0.34);
        color += vec3(1.0, 0.58, 0.33) * fresnel * 0.36;
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

function magazinePageMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTurn: { value: 0 },
      uPageLight: { value: new THREE.Color("#f4d69f") },
      uPageShade: { value: new THREE.Color("#bc6d52") },
    },
    vertexShader: `
      uniform float uTurn;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        float angle = uTurn * 3.14159265;
        float hinge = -0.2;
        float span = position.x - hinge;
        vec3 curled = position;
        curled.x = hinge + cos(angle) * span;
        curled.z = sin(angle) * span + sin(uv.x * 3.14159265) * 0.045 * sin(angle);
        vec4 viewPosition = modelViewMatrix * vec4(curled, 1.0);
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vViewPosition = -viewPosition.xyz;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uPageLight;
      uniform vec3 uPageShade;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      #include <tonemapping_pars_fragment>
      #include <colorspace_pars_fragment>
      void main() {
        vec3 normal = normalize(vNormal);
        vec3 viewDirection = normalize(vViewPosition);
        float fresnel = pow(1.0 - abs(dot(normal, viewDirection)), 2.2);
        vec3 paper = mix(uPageShade, uPageLight, smoothstep(0.0, 1.0, vUv.y));
        paper += vec3(1.0, 0.78, 0.48) * fresnel * 0.16;
        gl_FragColor = vec4(paper, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.DoubleSide,
  });
}

function box(parent: THREE.Object3D, size: [number, number, number], position: [number, number, number], material: THREE.Material, rotation?: [number, number, number]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(parent: THREE.Object3D, radius: number, position: [number, number, number], material: THREE.Material, detail = 1) {
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, detail), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function portraitTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 320;
  const context = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (!context) return texture;

  const portrait = new Image();
  portrait.onload = () => {
    context.beginPath();
    context.ellipse(128, 160, 126, 158, 0, 0, Math.PI * 2);
    context.clip();
    context.drawImage(portrait, 298, 425, 300, 375, 0, 0, 256, 320);
    texture.needsUpdate = true;
  };
  portrait.src = "/profile.jpg";
  return texture;
}

function makeRoom() {
  const root = new THREE.Group();
  const cream = new THREE.MeshStandardMaterial({ color: 0xf4e4cc, roughness: 0.88, flatShading: true });
  const walnut = new THREE.MeshStandardMaterial({ color: 0x68452e, roughness: 0.55, flatShading: true });
  const terracotta = new THREE.MeshStandardMaterial({ color: 0xd97757, roughness: 0.78, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: 0x282522, roughness: 0.62, flatShading: true });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc99552, metalness: 0.58, roughness: 0.32 });
  const soft = new THREE.MeshStandardMaterial({ color: 0xe7bd8c, roughness: 0.92, flatShading: true });

  box(root, [5.1, 0.22, 3.25], [0, 0, -0.05], walnut);
  box(root, [5.1, 3.15, 0.17], [0, 1.67, -1.68], cream);
  box(root, [0.17, 3.15, 3.25], [-2.55, 1.67, -0.05], cream);
  box(root, [5.1, 0.16, 0.22], [0, 3.25, -1.62], walnut);

  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.55, 2.15), new THREE.MeshStandardMaterial({ color: 0xb8644e, roughness: 1, side: THREE.DoubleSide }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.25, 0.118, 0.28);
  root.add(rug);
  for (let index = 0; index < 9; index += 1) {
    box(root, [0.025, 0.008, 1.94], [-1.3 + index * 0.39, 0.124, 0.28], new THREE.MeshStandardMaterial({ color: index % 2 ? 0xe8c59d : 0x884a3b, roughness: 1 }));
  }

  const chair = new THREE.Group();
  chair.position.set(-0.8, 0, 0.1);
  root.add(chair);
  box(chair, [1.32, 0.25, 1.1], [0, 0.75, 0], walnut);
  box(chair, [1.12, 0.27, 0.94], [0, 0.91, 0.02], terracotta);
  box(chair, [1.24, 1.25, 0.24], [0, 1.49, -0.43], walnut, [-0.12, 0, 0]);
  box(chair, [1.04, 1.02, 0.16], [0, 1.51, -0.27], terracotta, [-0.12, 0, 0]);
  for (const x of [-0.52, 0.52]) {
    box(chair, [0.16, 0.72, 0.92], [x, 1.15, 0.04], walnut);
    box(chair, [0.12, 0.12, 0.12], [x, 0.36, 0.42], walnut, [0, 0, -0.12]);
  }

  // TODO(model): Replace this placeholder avatar group with the final avatar glTF; retain the breathing group hook.
  const avatar = new THREE.Group();
  avatar.position.set(-0.8, 0.84, 0.12);
  root.add(avatar);
  const chest = new THREE.Group();
  chest.position.set(0, 0.78, 0.04);
  avatar.add(chest);
  const shirtMaterial = clothMaterial("#d87857", "#943f38");
  const shirt = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.54, 4, 8), shirtMaterial);
  shirt.scale.set(1.12, 1.02, 0.72);
  shirt.rotation.z = -0.1;
  shirt.castShadow = true;
  chest.add(shirt);
  for (const side of [-1, 1]) {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.27, 3, 6), shirtMaterial);
    sleeve.position.set(side * 0.23, 0.22, 0.24);
    sleeve.rotation.set(-0.92, 0, side * -0.36);
    sleeve.castShadow = true;
    chest.add(sleeve);
    sphere(chest, 0.07, [side * 0.12, 0.04, 0.45], new THREE.MeshStandardMaterial({ color: 0x8e573d, roughness: 0.92, flatShading: true }), 1);
  }
  sphere(avatar, 0.24, [0, 1.53, 0.02], new THREE.MeshStandardMaterial({ color: 0x8e573d, roughness: 0.92, flatShading: true }), 2);
  const portrait = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.45),
    new THREE.MeshBasicMaterial({ map: portraitTexture(), transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false }),
  );
  portrait.position.set(0, 1.53, 0.268);
  avatar.add(portrait);
  const hair = new THREE.Mesh(new THREE.IcosahedronGeometry(0.245, 1), new THREE.MeshStandardMaterial({ color: 0x251d1a, roughness: 1, flatShading: true }));
  hair.position.set(0, 1.68, 0.02);
  hair.scale.set(1.04, 0.62, 1);
  avatar.add(hair);
  box(avatar, [0.34, 0.42, 0.3], [-0.26, 0.37, 0.16], dark, [0, 0, -0.7]);
  box(avatar, [0.34, 0.42, 0.3], [0.27, 0.39, 0.13], dark, [0, 0, -0.55]);
  box(avatar, [0.2, 0.2, 0.62], [-0.3, 0.18, 0.54], new THREE.MeshStandardMaterial({ color: 0xeee1c8, roughness: 1 }), [0.2, 0, 0.1]);
  box(avatar, [0.2, 0.2, 0.62], [0.3, 0.2, 0.54], new THREE.MeshStandardMaterial({ color: 0xeee1c8, roughness: 1 }), [0.2, 0, -0.1]);

  // TODO(model): Replace with the final chair glTF, centered on the current chair group's origin.
  // TODO(model): Replace the magazine geometry with the final magazine glTF or textured page mesh.
  const magazine = new THREE.Group();
  magazine.position.set(-0.8, 1.73, 0.52);
  magazine.rotation.x = -0.2;
  root.add(magazine);
  box(magazine, [0.42, 0.018, 0.56], [0, 0, 0], new THREE.MeshStandardMaterial({ color: 0xf7e8ce, roughness: 0.38, metalness: 0.05 }));
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.54, 18, 18), magazinePageMaterial());
  cover.position.set(0.015, 0.013, 0);
  cover.rotation.x = -Math.PI / 2;
  magazine.add(cover);

  // TODO(model): Replace the television shell with the final TV glTF; keep its screen light and DOM overlay alignment.
  const tv = new THREE.Group();
  tv.position.set(0.95, 0.55, -0.56);
  root.add(tv);
  box(tv, [1.36, 0.9, 0.58], [0, 0.25, 0], dark);
  box(tv, [1.19, 0.71, 0.07], [0, 0.28, 0.306], new THREE.MeshStandardMaterial({ color: 0x14251f, emissive: 0x275b45, emissiveIntensity: 0.28, roughness: 0.25 }));
  const crtGlow = new THREE.PointLight(0xffb875, 3.1, 5.2, 2);
  crtGlow.position.set(0, 0.25, 0.75);
  tv.add(crtGlow);
  const aerial = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.65, 6), brass);
  aerial.position.set(0, 0.86, -0.04);
  aerial.rotation.z = 0.35;
  tv.add(aerial);
  sphere(tv, 0.035, [0.28, -0.25, 0.31], brass, 1);

  // TODO(model): Replace this wooden stand and coffee-table remote with the final TV stand and remote glTF models.
  box(root, [1.62, 0.13, 0.75], [0.95, 0.53, -0.58], walnut);
  for (const x of [0.36, 1.54]) box(root, [0.09, 0.48, 0.09], [x, 0.27, -0.58], walnut, [0, 0, -0.08]);
  box(root, [1.42, 0.12, 0.72], [0.7, 0.69, 0.88], walnut);
  for (const x of [0.12, 1.28]) box(root, [0.07, 0.63, 0.07], [x, 0.34, 1.04], walnut, [0, 0, 0.08]);
  const remote = new THREE.Group();
  remote.position.set(0.75, 0.79, 0.88);
  remote.rotation.y = -0.16;
  root.add(remote);
  box(remote, [0.22, 0.07, 0.55], [0, 0, 0], dark);
  const remoteKeys = Array.from({ length: 6 }, (_, index) => {
    const material = new THREE.MeshStandardMaterial({ color: 0xe4c49a, emissive: 0x9c6632, emissiveIntensity: 0.08, roughness: 0.4 });
    const key = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.025, 0.075), material);
    key.position.set(-0.055 + (index % 2) * 0.11, 0.046, -0.16 + Math.floor(index / 2) * 0.12);
    remote.add(key);
    return key;
  });
  const powerKey = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), new THREE.MeshStandardMaterial({ color: 0xc36d58, emissive: 0xa83f2d, emissiveIntensity: 0.08 }));
  powerKey.position.set(0, 0.046, 0.23);
  remote.add(powerKey);

  const windowFrame = new THREE.MeshStandardMaterial({ color: 0x68452e, roughness: 0.62 });
  box(root, [1.05, 0.94, 0.1], [-1.42, 1.86, -1.55], windowFrame);
  box(root, [0.88, 0.76, 0.035], [-1.42, 1.86, -1.485], new THREE.MeshStandardMaterial({ color: 0xffd18c, emissive: 0xffa74d, emissiveIntensity: 1.2, roughness: 0.22 }));
  box(root, [0.055, 0.86, 0.04], [-1.42, 1.86, -1.45], brass);
  box(root, [0.96, 0.05, 0.04], [-1.42, 1.86, -1.45], brass);
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.85, 8, 16), clothMaterial("#e7c18e", "#bb7551"));
  curtain.position.set(-1.92, 1.86, -1.43);
  curtain.material.side = THREE.DoubleSide;
  root.add(curtain);

  const shaft = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.8, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc47a, transparent: true, opacity: 0.055, depthWrite: false, side: THREE.DoubleSide }));
  shaft.position.set(-1.38, 1.45, -0.02);
  shaft.rotation.x = Math.PI / 2;
  root.add(shaft);
  const windowLight = new THREE.SpotLight(0xffc882, 42, 8, Math.PI / 5, 0.72, 1.4);
  windowLight.position.set(-1.42, 1.9, -1.22);
  windowLight.target.position.set(-0.85, 0.3, 1.1);
  windowLight.castShadow = true;
  root.add(windowLight, windowLight.target);

  // Bookshelf, books, plant, lamp and mug keep the placeholder set grounded and hand-built.
  box(root, [0.55, 1.75, 0.46], [-2.22, 0.98, -0.16], walnut);
  for (const y of [0.48, 0.95, 1.42]) box(root, [0.57, 0.045, 0.48], [-2.2, y, -0.16], brass);
  for (let index = 0; index < 7; index += 1) box(root, [0.07, 0.3 + (index % 3) * 0.05, 0.13], [-2.38 + index * 0.08, 0.66, -0.38], new THREE.MeshStandardMaterial({ color: [0x9c5944, 0xe1b979, 0x55705b, 0x593a32][index % 4], roughness: 0.9 }));
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.25, 7), terracotta);
  pot.position.set(2.13, 0.28, 0.95);
  root.add(pot);
  for (let leaf = 0; leaf < 5; leaf += 1) {
    const frond = sphere(root, 0.11, [2.13 + Math.cos(leaf * 1.25) * 0.13, 0.65 + (leaf % 2) * 0.12, 0.95 + Math.sin(leaf * 1.25) * 0.12], new THREE.MeshStandardMaterial({ color: 0x526d4c, roughness: 0.95, flatShading: true }), 0);
    frond.scale.set(0.55, 1.9, 0.42);
    frond.rotation.z = Math.cos(leaf * 1.25) * 0.4;
  }
  const lamp = new THREE.Group();
  lamp.position.set(2.08, 0.82, -0.64);
  root.add(lamp);
  box(lamp, [0.45, 0.07, 0.4], [0, 0, 0], walnut);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.48, 7), brass);
  stem.position.y = 0.26;
  lamp.add(stem);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.25, 0.27, 8, 1, true), soft);
  shade.position.y = 0.58;
  lamp.add(shade);
  const lampLight = new THREE.PointLight(0xffa75e, 3, 3, 2);
  lampLight.position.y = 0.55;
  lamp.add(lampLight);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.17, 8), new THREE.MeshStandardMaterial({ color: 0xe6dbca, roughness: 0.24 }));
  mug.position.set(1.18, 0.83, 0.92);
  root.add(mug);

  // TODO(model): Replace the dish assembly with the final satellite dish glTF; preserve the servo group and cable anchor.
  const dish = new THREE.Group();
  dish.position.set(1.66, 2.92, -1.55);
  root.add(dish);
  const reflector = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), new THREE.MeshStandardMaterial({ color: 0xc6c7b5, metalness: 0.52, roughness: 0.34, side: THREE.DoubleSide, flatShading: true }));
  reflector.rotation.x = Math.PI;
  reflector.rotation.y = -0.28;
  reflector.castShadow = true;
  dish.add(reflector);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6), walnut);
  arm.rotation.x = Math.PI / 2;
  arm.position.set(0, -0.22, 0.17);
  dish.add(arm);
  const lnb = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 7), cream);
  lnb.rotation.x = Math.PI / 2;
  lnb.position.set(0, 0.02, 0.45);
  dish.add(lnb);
  const cableCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0.13, -0.12, 0.04), new THREE.Vector3(0.26, -0.2, 0.02), new THREE.Vector3(0.27, -0.48, 0.04), new THREE.Vector3(0.25, -0.83, 0.1)]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 18, 0.018, 5, false), dark);
  dish.add(cable);

  const focusPoints: Record<ChannelName, THREE.Vector3> = {
    About: new THREE.Vector3(-0.85, 1.45, 0.25),
    Skills: new THREE.Vector3(0.9, 1.0, -0.4),
    Projects: new THREE.Vector3(0.9, 1.0, -0.4),
    Experience: new THREE.Vector3(1.55, 2.65, -1.1),
    Certificates: new THREE.Vector3(0.9, 1.0, -0.4),
    Contact: new THREE.Vector3(0.9, 1.0, -0.4),
  };

  return { root, chair, avatar, chest, shirt, curtain, magazine, cover, tv, crtGlow, dish, remoteKeys, powerKey, windowLight, lampLight, focusPoints };
}

export default function RoomScene({ channel, hoveredChannel, mode, gyro, rebootKey, screenRef, onUnavailable }: RoomSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef(channel);
  const modeRef = useRef(mode);
  const hoveredRef = useRef(hoveredChannel);
  const gyroRef = useRef(gyro);
  const rebootRef = useRef(rebootKey);
  const unavailableRef = useRef(onUnavailable);

  useEffect(() => { channelRef.current = channel; }, [channel]);
  useEffect(() => { hoveredRef.current = hoveredChannel; }, [hoveredChannel]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { gyroRef.current = gyro; }, [gyro]);
  useEffect(() => { rebootRef.current = rebootKey; }, [rebootKey]);
  useEffect(() => { unavailableRef.current = onUnavailable; }, [onUnavailable]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const device = navigator as Navigator & { deviceMemory?: number };
    const lowPower = navigator.hardwareConcurrency <= 4 || (device.deviceMemory ?? 4) <= 4;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      unavailableRef.current();
      return;
    }

    const width = mount.clientWidth;
    const height = mount.clientHeight;
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x06251b, 11, 26);
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 45);
    camera.position.set(7.7, 5.5, 9.5);
    const cameraTarget = new THREE.Vector3(0, 1.25, -0.08);
    const cameraVelocity = new THREE.Vector3();
    camera.lookAt(cameraTarget);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1 : 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-hidden", "true");
    mount.appendChild(renderer.domElement);
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!lowPower) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.42, 0.62, 0.58);
      composer.addPass(bloomPass);
    }

    scene.add(new THREE.HemisphereLight(0xffe6c6, 0x24372c, 1.8));
    const keyLight = new THREE.DirectionalLight(0xffd19a, 3.2);
    keyLight.position.set(-3.5, 8, 5.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(lowPower ? 512 : 1024, lowPower ? 512 : 1024);
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);
    const room = makeRoom();
    scene.add(room.root);

    const orbitCount = lowPower ? 20 : 36;
    const orbitMaterial = new THREE.MeshStandardMaterial({ color: 0x9bd2ae, roughness: 0.18, metalness: 0.34, emissive: 0x0d432d, emissiveIntensity: 0.45 });
    const orbitSpheres = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.075, 1), orbitMaterial, orbitCount);
    orbitSpheres.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(orbitSpheres);
    const orbitData = Array.from({ length: orbitCount }, (_, index) => ({
      radiusX: 3.7 + (index % 7) * 0.57,
      radiusZ: 1.7 + (index % 5) * 0.42,
      phase: (index / orbitCount) * Math.PI * 2,
      speed: (0.06 + (index % 6) * 0.013) * (index % 2 ? 1 : -1),
      tilt: (index % 9) * 0.06 - 0.24,
      size: 0.38 + (index % 4) * 0.22,
      y: 1.1 + (index % 6) * 0.37,
    }));
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.23, 2), new THREE.MeshBasicMaterial({ color: 0xffd18c }));
    core.position.set(0, 1.15, -4.7);
    scene.add(core);
    const coreLight = new THREE.PointLight(0x8ddaa8, 3.2, 8, 2);
    coreLight.position.copy(core.position);
    scene.add(coreLight);

    const dustCount = lowPower ? 92 : 240;
    const dust = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 5, 4), new THREE.MeshBasicMaterial({ color: 0xffd99d, transparent: true, opacity: 0.72 }), dustCount);
    const dustData = Array.from({ length: dustCount }, () => ({
      x: -1.55 + Math.random() * 2.35,
      y: 0.62 + Math.random() * 2.05,
      z: -0.8 + Math.random() * 2.25,
      phase: Math.random() * Math.PI * 2,
      speed: 0.1 + Math.random() * 0.3,
    }));
    scene.add(dust);
    const dummy = new THREE.Object3D();
    const orbitDummy = new THREE.Object3D();
    const clock = new THREE.Clock();
    let animationFrame = 0;
    let dragPointer: number | null = null;
    let lastX = 0;
    let lastY = 0;
    let orbitX = 0;
    let orbitY = 0;
    let orbitTargetX = 0;
    let orbitTargetY = 0;
    let magazineTarget = 0.86;
    let dishTarget = 0;
    let observedChannel = channelRef.current;
    let observedMode = modeRef.current;
    let observedReboot = rebootRef.current;
    let rebootStarted = -10;
    let pointerX = 0;
    let pointerY = 0;

    const onPointerDown = (event: PointerEvent) => {
      dragPointer = event.pointerId;
      lastX = event.clientX;
      lastY = event.clientY;
      mount.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (dragPointer === event.pointerId) {
        orbitTargetY = THREE.MathUtils.clamp(orbitTargetY + (event.clientX - lastX) * 0.004, -0.48, 0.48);
        orbitTargetX = THREE.MathUtils.clamp(orbitTargetX + (event.clientY - lastY) * 0.003, -0.2, 0.24);
        lastX = event.clientX;
        lastY = event.clientY;
      } else if (dragPointer === null) {
        pointerX = (event.clientX / window.innerWidth - 0.5) * 2;
        pointerY = (event.clientY / window.innerHeight - 0.5) * 2;
      }
    };
    const onPointerUp = (event: PointerEvent) => {
      if (dragPointer === event.pointerId) dragPointer = null;
    };
    mount.addEventListener("pointerdown", onPointerDown);
    mount.addEventListener("pointermove", onPointerMove);
    mount.addEventListener("pointerup", onPointerUp);
    mount.addEventListener("pointercancel", onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!mount.clientWidth || !mount.clientHeight) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      composer?.setSize(mount.clientWidth, mount.clientHeight);
    });
    resizeObserver.observe(mount);

    const animate = () => {
      animationFrame = window.requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const night = modeRef.current === "night";
      const activeChannel = channelRef.current;

      if (activeChannel !== observedChannel) {
        observedChannel = activeChannel;
        magazineTarget = activeChannel === "About" ? 0.86 : 0;
        dishTarget = activeChannel === "Experience" ? 1.15 : 0;
      }
      if (modeRef.current !== observedMode) {
        observedMode = modeRef.current;
        scene.fog = new THREE.Fog(night ? 0x04140f : 0x0a2e1f, 11, 26);
        if (bloomPass) bloomPass.strength = night ? 0.52 : 0.3;
      }
      if (rebootRef.current !== observedReboot) {
        observedReboot = rebootRef.current;
        rebootStarted = elapsed;
      }

      const breath = Math.sin(elapsed * (Math.PI * 2 / 4.2));
      room.root.position.y = Math.sin(elapsed * Math.PI * 2 / 6) * 0.02;
      room.root.rotation.y = orbitY + Math.sin(elapsed * 0.12) * 0.025 + pointerX * 0.052;
      room.root.rotation.x = orbitX - pointerY * 0.035;
      orbitX += (orbitTargetX + gyroRef.current.y * 0.035 - orbitX) * Math.min(1, delta * 4.5);
      orbitY += (orbitTargetY + gyroRef.current.x * 0.052 - orbitY) * Math.min(1, delta * 4.5);
      room.chest.scale.y = 1 + breath * 0.015;
      (room.shirt.material as THREE.ShaderMaterial).uniforms.uTime.value = elapsed;
      (room.curtain.material as THREE.ShaderMaterial).uniforms.uTime.value = elapsed;
      const pageMaterial = room.cover.material as THREE.ShaderMaterial;
      pageMaterial.uniforms.uTurn.value += (magazineTarget - pageMaterial.uniforms.uTurn.value) * Math.min(1, delta * 2.4);
      room.dish.rotation.y += (dishTarget - room.dish.rotation.y) * Math.min(1, delta * 1.6);
      const selectedIndex = CHANNEL_ORDER.indexOf(activeChannel);
      const highlightedIndex = hoveredRef.current ? CHANNEL_ORDER.indexOf(hoveredRef.current) : selectedIndex;
      room.remoteKeys.forEach((key, index) => {
        const material = key.material as THREE.MeshStandardMaterial;
        const highlighted = index === highlightedIndex;
        key.position.y += ((highlighted ? 0.027 : 0.046) - key.position.y) * Math.min(1, delta * 12);
        material.emissiveIntensity += ((highlighted ? 0.9 : 0.08) - material.emissiveIntensity) * Math.min(1, delta * 10);
      });
      const powerMaterial = room.powerKey.material as THREE.MeshStandardMaterial;
      const rebootActive = elapsed - rebootStarted >= 0 && elapsed - rebootStarted < 0.9;
      powerMaterial.emissiveIntensity += ((rebootActive ? 1.5 : 0.08) - powerMaterial.emissiveIntensity) * Math.min(1, delta * 12);
      room.powerKey.scale.setScalar(rebootActive ? 1.2 + Math.sin(elapsed * 38) * 0.12 : 1);
      room.crtGlow.intensity += ((night ? 5.2 : 2.4) - room.crtGlow.intensity) * Math.min(1, delta * 1.4);
      room.windowLight.intensity += ((night ? 15 : 48) - room.windowLight.intensity) * Math.min(1, delta * 1.1);
      room.lampLight.intensity += ((night ? 4.3 : 1.2) - room.lampLight.intensity) * Math.min(1, delta * 1.1);
      const rebootProgress = elapsed - rebootStarted;
      if (rebootProgress >= 0 && rebootProgress < 0.8) room.tv.scale.setScalar(rebootProgress < 0.36 ? 0.06 + rebootProgress * 2.5 : 0.96 + Math.sin(rebootProgress * 32) * 0.04);
      else room.tv.scale.setScalar(1);

      const focus = room.focusPoints[activeChannel];
      const focusAcceleration = focus.clone().sub(cameraTarget).multiplyScalar(22).addScaledVector(cameraVelocity, -8.5);
      cameraVelocity.addScaledVector(focusAcceleration, delta);
      cameraTarget.addScaledVector(cameraVelocity, delta);
      const drift = elapsed * 0.04;
      camera.position.x += ((7.7 + Math.sin(drift) * 0.13 + pointerX * 0.025) - camera.position.x) * Math.min(1, delta * 0.5);
      camera.position.y += ((5.5 + Math.cos(drift * 0.72) * 0.07 - pointerY * 0.02) - camera.position.y) * Math.min(1, delta * 0.5);
      camera.lookAt(cameraTarget);

      const screenElement = screenRef.current;
      const heroElement = mount.parentElement;
      if (screenElement && heroElement) {
        room.root.updateMatrixWorld(true);
        camera.updateMatrixWorld();
        const points = [
          new THREE.Vector3(-0.58, -0.34, 0.345),
          new THREE.Vector3(0.58, -0.34, 0.345),
          new THREE.Vector3(0.58, 0.34, 0.345),
          new THREE.Vector3(-0.58, 0.34, 0.345),
        ].map((point) => room.tv.localToWorld(point).project(camera));
        const mountRect = mount.getBoundingClientRect();
        const heroRect = heroElement.getBoundingClientRect();
        const xs = points.map((point) => mountRect.left - heroRect.left + (point.x * 0.5 + 0.5) * mountRect.width);
        const ys = points.map((point) => mountRect.top - heroRect.top + (0.5 - point.y * 0.5) * mountRect.height);
        const width = Math.max(...xs) - Math.min(...xs);
        const height = Math.max(...ys) - Math.min(...ys);
        const targetWidth = Math.min(220, Math.max(150, heroRect.width * 0.16));
        const scale = width > 0 ? targetWidth / width : 1;
        screenElement.style.left = `${(Math.min(...xs) + Math.max(...xs)) / 2}px`;
        screenElement.style.top = `${(Math.min(...ys) + Math.max(...ys)) / 2}px`;
        screenElement.style.right = "auto";
        screenElement.style.bottom = "auto";
        screenElement.style.width = `${width}px`;
        screenElement.style.height = `${height}px`;
        screenElement.style.minHeight = "0";
        screenElement.style.transform = `translate(-50%, -50%) scale(${scale})`;
        screenElement.style.transformOrigin = "center";
      }

      for (let index = 0; index < orbitCount; index += 1) {
        const item = orbitData[index];
        const angle = item.phase + elapsed * item.speed;
        const x = Math.cos(angle) * item.radiusX;
        const z = Math.sin(angle) * item.radiusZ - 4.2;
        orbitDummy.position.set(x, item.y + Math.sin(angle) * item.tilt, z);
        orbitDummy.rotation.set(item.tilt, angle, item.tilt * 0.6);
        orbitDummy.scale.setScalar(item.size);
        orbitDummy.updateMatrix();
        orbitSpheres.setMatrixAt(index, orbitDummy.matrix);
      }
      orbitSpheres.instanceMatrix.needsUpdate = true;
      for (let index = 0; index < dustCount; index += 1) {
        const item = dustData[index];
        dummy.position.set(item.x + Math.sin(elapsed * item.speed + item.phase) * 0.08, item.y + Math.sin(elapsed * item.speed + item.phase) * 0.3, item.z + Math.cos(elapsed * item.speed * 0.7 + item.phase) * 0.07);
        dummy.scale.setScalar(0.45 + (Math.sin(elapsed * item.speed + item.phase) + 1) * 0.4);
        dummy.updateMatrix();
        dust.setMatrixAt(index, dummy.matrix);
      }
      dust.instanceMatrix.needsUpdate = true;
      if (composer) composer.render();
      else renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      mount.removeEventListener("pointerdown", onPointerDown);
      mount.removeEventListener("pointermove", onPointerMove);
      mount.removeEventListener("pointerup", onPointerUp);
      mount.removeEventListener("pointercancel", onPointerUp);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      composer?.dispose();
      renderer.domElement.remove();
      if (screenRef.current) {
        screenRef.current.style.left = "";
        screenRef.current.style.top = "";
        screenRef.current.style.right = "";
        screenRef.current.style.bottom = "";
        screenRef.current.style.width = "";
        screenRef.current.style.height = "";
        screenRef.current.style.minHeight = "";
        screenRef.current.style.transform = "";
        screenRef.current.style.transformOrigin = "";
      }
    };
  }, []);

  return <div ref={mountRef} className="room-scene" aria-hidden="true" />;
}