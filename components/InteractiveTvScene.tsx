"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls, RoundedBox } from "@react-three/drei";
import { Minus, MonitorPlay, Plus, Power, Volume2, VolumeX } from "lucide-react";
import * as THREE from "three";

type TvMode = "channels" | "ambient" | "bars";

type Weather = {
  temperature: number;
  description: string;
};

type ScreenProps = {
  powered: boolean;
  channel: number;
  mode: TvMode;
  volume: number;
  muted: boolean;
  volumeVisible: boolean;
  weather: Weather | null;
};

const channels = [
  { name: "AURORA", label: "DEEP SPACE" },
  { name: "COAST", label: "GOLDEN HOUR" },
  { name: "CITY", label: "AFTER DARK" },
  { name: "GARDEN", label: "NIGHT BLOOM" },
];

function drawLabel(context: CanvasRenderingContext2D, eyebrow: string, title: string) {
  context.fillStyle = "rgba(241, 247, 241, 0.74)";
  context.font = "600 15px Arial, sans-serif";
  context.letterSpacing = "3px";
  context.fillText(eyebrow, 52, 48);
  context.fillStyle = "#f4f3e9";
  context.font = "600 28px Arial, sans-serif";
  context.letterSpacing = "1px";
  context.fillText(title, 52, 88);
  context.letterSpacing = "0px";
}

function drawAurora(context: CanvasRenderingContext2D, time: number) {
  const sky = context.createLinearGradient(0, 0, 0, 576);
  sky.addColorStop(0, "#071921");
  sky.addColorStop(0.58, "#102d34");
  sky.addColorStop(1, "#171d25");
  context.fillStyle = sky;
  context.fillRect(0, 0, 1024, 576);

  for (let band = 0; band < 4; band += 1) {
    context.beginPath();
    context.moveTo(0, 230 + band * 24);
    for (let x = 0; x <= 1024; x += 16) {
      const wave = Math.sin(x * 0.008 + time * (0.25 + band * 0.035) + band) * 55;
      const ripple = Math.sin(x * 0.019 - time * 0.18 + band) * 17;
      context.lineTo(x, 210 + band * 24 + wave + ripple);
    }
    context.lineTo(1024, 470);
    context.lineTo(0, 470);
    context.closePath();
    const aurora = context.createLinearGradient(0, 150 + band * 22, 0, 440);
    aurora.addColorStop(0, `rgba(${29 + band * 8}, ${147 + band * 13}, ${139 + band * 10}, ${0.08 + band * 0.025})`);
    aurora.addColorStop(1, "rgba(19, 51, 65, 0)");
    context.fillStyle = aurora;
    context.fill();
  }

  for (let index = 0; index < 70; index += 1) {
    const x = (index * 197) % 1024;
    const y = (index * 83) % 355;
    const alpha = 0.3 + (Math.sin(time * 1.4 + index) + 1) * 0.25;
    context.fillStyle = `rgba(236, 244, 224, ${alpha})`;
    context.beginPath();
    context.arc(x, y, index % 8 === 0 ? 2 : 1, 0, Math.PI * 2);
    context.fill();
  }

  const planetX = 715 + Math.sin(time * 0.12) * 10;
  const planetY = 286;
  const planet = context.createRadialGradient(planetX - 36, planetY - 44, 8, planetX, planetY, 112);
  planet.addColorStop(0, "#e4c59c");
  planet.addColorStop(0.52, "#b36b55");
  planet.addColorStop(1, "#523f46");
  context.fillStyle = planet;
  context.beginPath();
  context.arc(planetX, planetY, 90, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "rgba(236, 197, 149, 0.62)";
  context.lineWidth = 2;
  context.beginPath();
  context.ellipse(planetX, planetY, 148, 29, -0.22, 0, Math.PI * 2);
  context.stroke();
  drawLabel(context, "CHANNEL 01 / LIVE VISUAL", "A quiet place in space");
}

function drawCoast(context: CanvasRenderingContext2D, time: number) {
  const sky = context.createLinearGradient(0, 0, 0, 576);
  sky.addColorStop(0, "#627f88");
  sky.addColorStop(0.45, "#e2a076");
  sky.addColorStop(0.7, "#e9b879");
  sky.addColorStop(1, "#304b51");
  context.fillStyle = sky;
  context.fillRect(0, 0, 1024, 576);

  const sunGlow = context.createRadialGradient(675, 245, 20, 675, 245, 190);
  sunGlow.addColorStop(0, "rgba(255, 227, 174, 0.58)");
  sunGlow.addColorStop(1, "rgba(255, 219, 164, 0)");
  context.fillStyle = sunGlow;
  context.fillRect(420, 10, 510, 480);
  context.fillStyle = "#f3d09a";
  context.beginPath();
  context.arc(675, 250, 69, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "rgba(54, 72, 76, 0.66)";
  context.beginPath();
  context.moveTo(0, 380);
  context.lineTo(150, 308);
  context.lineTo(260, 364);
  context.lineTo(395, 285);
  context.lineTo(520, 378);
  context.lineTo(710, 320);
  context.lineTo(850, 377);
  context.lineTo(1024, 300);
  context.lineTo(1024, 576);
  context.lineTo(0, 576);
  context.fill();

  for (let line = 0; line < 28; line += 1) {
    const y = 410 + line * 7;
    const offset = (time * (14 + line) * (line % 2 ? 1 : -1)) % 110;
    context.strokeStyle = `rgba(232, 198, 155, ${0.05 + (line % 4) * 0.025})`;
    context.lineWidth = line % 5 === 0 ? 2 : 1;
    context.beginPath();
    context.moveTo((line * 61 + offset + 1024) % 1024, y);
    context.lineTo((line * 61 + offset + 160 + 1024) % 1024, y + Math.sin(time + line) * 2);
    context.stroke();
  }
  drawLabel(context, "CHANNEL 02 / LIVE VISUAL", "Evening on the coast");
}

function drawCity(context: CanvasRenderingContext2D, time: number) {
  const sky = context.createLinearGradient(0, 0, 0, 576);
  sky.addColorStop(0, "#151e35");
  sky.addColorStop(0.56, "#6b4c56");
  sky.addColorStop(1, "#dd8864");
  context.fillStyle = sky;
  context.fillRect(0, 0, 1024, 576);
  const sun = context.createRadialGradient(748, 252, 5, 748, 252, 125);
  sun.addColorStop(0, "rgba(255, 213, 165, .62)");
  sun.addColorStop(1, "rgba(255, 213, 165, 0)");
  context.fillStyle = sun;
  context.fillRect(610, 120, 280, 280);

  for (let index = 0; index < 17; index += 1) {
    const x = index * 64 - 12;
    const width = 42 + (index % 4) * 7;
    const height = 100 + ((index * 43) % 205);
    const top = 470 - height;
    context.fillStyle = index % 3 === 0 ? "#17262b" : "#101d24";
    context.fillRect(x, top, width, height);
    for (let row = 0; row < Math.floor(height / 24); row += 1) {
      for (let column = 0; column < 3; column += 1) {
        const lit = Math.sin(index * 9 + row * 3 + column + time * 0.55) > 0.28;
        context.fillStyle = lit ? "rgba(238, 193, 128, .82)" : "rgba(140, 171, 164, .12)";
        context.fillRect(x + 7 + column * 11, top + 12 + row * 21, 5, 8);
      }
    }
  }
  context.fillStyle = "rgba(238, 169, 129, .18)";
  context.fillRect(0, 470, 1024, 106);
  drawLabel(context, "CHANNEL 03 / LIVE VISUAL", "City lights, after dark");
}

function drawGarden(context: CanvasRenderingContext2D, time: number) {
  const background = context.createLinearGradient(0, 0, 800, 576);
  background.addColorStop(0, "#0d2821");
  background.addColorStop(0.55, "#25483b");
  background.addColorStop(1, "#82664b");
  context.fillStyle = background;
  context.fillRect(0, 0, 1024, 576);

  for (let index = 0; index < 19; index += 1) {
    const x = index * 58 - 30;
    const baseY = 590;
    const topY = 235 + ((index * 41) % 120);
    context.strokeStyle = index % 2 ? "rgba(129, 165, 116, .78)" : "rgba(177, 174, 119, .72)";
    context.lineWidth = 3 + (index % 3);
    context.beginPath();
    context.moveTo(x, baseY);
    context.quadraticCurveTo(x + Math.sin(time * 0.28 + index) * 36, 380, x + Math.cos(index) * 40, topY);
    context.stroke();
    for (let leaf = 0; leaf < 4; leaf += 1) {
      const y = 325 + leaf * 47 + (index % 4) * 12;
      context.fillStyle = index % 2 ? "rgba(117, 153, 99, .75)" : "rgba(183, 162, 107, .72)";
      context.beginPath();
      context.ellipse(x + (leaf % 2 ? 17 : -16), y, 23, 8, leaf % 2 ? -0.5 : 0.5, 0, Math.PI * 2);
      context.fill();
    }
  }
  for (let index = 0; index < 23; index += 1) {
    const x = (index * 139 + Math.sin(time * 0.5 + index) * 25) % 1024;
    const y = 120 + ((index * 71) % 340) + Math.cos(time * 0.7 + index) * 9;
    const glow = context.createRadialGradient(x, y, 0, x, y, 16);
    glow.addColorStop(0, "rgba(245, 211, 133, .95)");
    glow.addColorStop(1, "rgba(245, 211, 133, 0)");
    context.fillStyle = glow;
    context.fillRect(x - 16, y - 16, 32, 32);
  }
  drawLabel(context, "CHANNEL 04 / LIVE VISUAL", "The garden at night");
}

function drawVolume(context: CanvasRenderingContext2D, volume: number, muted: boolean) {
  const x = 716;
  const y = 486;
  context.fillStyle = "rgba(5, 12, 14, .78)";
  context.fillRect(x, y, 260, 54);
  context.fillStyle = "#f1f0e9";
  context.font = "600 17px Arial, sans-serif";
  context.fillText(muted ? "MUTED" : "VOLUME", x + 17, y + 23);
  context.fillStyle = "rgba(240, 240, 230, .24)";
  context.fillRect(x + 17, y + 35, 222, 5);
  context.fillStyle = "#9ee3c3";
  context.fillRect(x + 17, y + 35, muted ? 0 : 222 * volume / 100, 5);
}

function drawScreen(context: CanvasRenderingContext2D, props: ScreenProps, time: number, brightness: number) {
  context.fillStyle = "#020405";
  context.fillRect(0, 0, 1024, 576);
  if (!props.powered && brightness < 0.01) return;

  context.save();
  context.globalAlpha = brightness;
  if (props.mode === "ambient") {
    const glow = context.createLinearGradient(0, 0, 900, 576);
    glow.addColorStop(0, "#172d33");
    glow.addColorStop(0.65, "#203c3b");
    glow.addColorStop(1, "#6a6653");
    context.fillStyle = glow;
    context.fillRect(0, 0, 1024, 576);
    context.fillStyle = "rgba(245, 239, 218, .65)";
    context.font = "600 18px Arial, sans-serif";
    context.fillText("AMBIENT / ADDIS ABABA", 64, 82);
    const now = new Date();
    context.fillStyle = "#f4f1e7";
    context.font = "300 102px Arial, sans-serif";
    context.fillText(now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), 58, 280);
    context.fillStyle = "rgba(244, 241, 231, .75)";
    context.font = "500 23px Arial, sans-serif";
    context.fillText(now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }), 68, 324);
    context.fillStyle = "rgba(5, 17, 18, .46)";
    context.fillRect(648, 376, 312, 118);
    context.fillStyle = "#e9c990";
    context.font = "600 17px Arial, sans-serif";
    context.fillText("LOCAL WEATHER", 672, 411);
    context.fillStyle = "#f4f1e7";
    context.font = "500 24px Arial, sans-serif";
    context.fillText(props.weather ? `${props.weather.temperature}°C  /  ${props.weather.description}` : "Checking forecast...", 672, 453);
    context.fillStyle = "rgba(244, 241, 231, .58)";
    context.font = "400 13px Arial, sans-serif";
    context.fillText("Addis Ababa, Ethiopia", 672, 478);
  } else if (props.mode === "bars") {
    context.fillStyle = "#101318";
    context.fillRect(0, 0, 1024, 576);
    const barColors = ["#e7e7e7", "#e5d523", "#34c1d1", "#32b64c", "#d530bd", "#d73c30", "#284dd0"];
    const barWidth = 1024 / barColors.length;
    barColors.forEach((color, index) => {
      context.fillStyle = color;
      context.fillRect(index * barWidth, 0, barWidth + 1, 370);
    });
    context.fillStyle = "#252830";
    context.fillRect(0, 370, 1024, 206);
    ["#252830", "#e7e7e7", "#282b80", "#141414", "#4d4d4d", "#101010", "#dadada"].forEach((color, index) => {
      context.fillStyle = color;
      context.fillRect(index * barWidth, 405, barWidth + 1, 75);
    });
    context.fillStyle = "#e9edf0";
    context.font = "600 17px Arial, sans-serif";
    context.fillText("INPUT / DISPLAY CALIBRATION", 48, 535);
  } else {
    const drawChannel = [drawAurora, drawCoast, drawCity, drawGarden][props.channel];
    drawChannel(context, time);
  }
  context.restore();

  if (props.volumeVisible && brightness > 0.02) drawVolume(context, props.volume, props.muted);
}

function TvScreen(props: ScreenProps) {
  const canvas = useMemo(() => {
    const element = document.createElement("canvas");
    element.width = 1024;
    element.height = 576;
    return element;
  }, []);
  const texture = useMemo(() => {
    const screenTexture = new THREE.CanvasTexture(canvas);
    screenTexture.colorSpace = THREE.SRGBColorSpace;
    screenTexture.minFilter = THREE.LinearMipmapLinearFilter;
    screenTexture.magFilter = THREE.LinearFilter;
    return screenTexture;
  }, [canvas]);
  const clock = useRef(0);
  const frameTime = useRef(0);
  const brightness = useRef(0);

  useFrame((_, delta) => {
    clock.current += delta;
    frameTime.current += delta;
    brightness.current = THREE.MathUtils.damp(brightness.current, props.powered ? 1 : 0, 4.2, delta);
    if (frameTime.current < 1 / 24) return;
    frameTime.current = 0;
    const context = canvas.getContext("2d");
    if (!context) return;
    drawScreen(context, props, clock.current, brightness.current);
    texture.needsUpdate = true;
  });

  return (
    <mesh position={[0, 1.8, 0.047]}>
      <planeGeometry args={[2.39, 1.345]} />
      <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.17} metalness={0.02} toneMapped={false} />
    </mesh>
  );
}

function Rod({ start, end, radius, color }: { start: [number, number, number]; end: [number, number, number]; radius: number; color: string }) {
  const startVector = useMemo(() => new THREE.Vector3(...start), [start]);
  const endVector = useMemo(() => new THREE.Vector3(...end), [end]);
  const difference = useMemo(() => endVector.clone().sub(startVector), [endVector, startVector]);
  const center: [number, number, number] = [
    (start[0] + end[0]) / 2,
    (start[1] + end[1]) / 2,
    (start[2] + end[2]) / 2,
  ];
  const quaternion = useMemo(
    () => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), difference.clone().normalize()),
    [difference],
  );
  const geometry = useMemo(() => new THREE.CylinderGeometry(radius, radius, difference.length(), 12), [difference, radius]);
  return (
    <mesh position={center} quaternion={quaternion} geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color={color} metalness={0.82} roughness={0.27} />
    </mesh>
  );
}

function makeWalnutTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) return new THREE.CanvasTexture(canvas);
  context.fillStyle = "#805a3b";
  context.fillRect(0, 0, 512, 512);
  for (let index = 0; index < 240; index += 1) {
    const y = (index * 37) % 512;
    context.strokeStyle = index % 7 === 0 ? "rgba(40, 23, 14, .16)" : "rgba(227, 185, 133, .055)";
    context.lineWidth = index % 7 === 0 ? 2 : 1;
    context.beginPath();
    context.moveTo(0, y);
    context.bezierCurveTo(150, y + Math.sin(index) * 8, 340, y + Math.cos(index * 2) * 9, 512, y + Math.sin(index * 3) * 7);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  return texture;
}

function MediaConsole() {
  const woodTexture = useMemo(makeWalnutTexture, []);
  const wood = useMemo(
    () => new THREE.MeshStandardMaterial({ map: woodTexture, color: "#d3ad83", roughness: 0.42, metalness: 0.04 }),
    [woodTexture],
  );
  const darkInterior = useMemo(() => new THREE.MeshStandardMaterial({ color: "#201b18", roughness: 0.72 }), []);
  const metal = "#282d2c";

  return (
    <group>
      <RoundedBox args={[2.82, 0.12, 0.72]} radius={0.035} smoothness={5} position={[0, 0.96, 0]} castShadow receiveShadow material={wood} />
      <RoundedBox args={[2.72, 0.1, 0.66]} radius={0.025} smoothness={4} position={[0, 0.28, 0]} castShadow receiveShadow material={wood} />
      <RoundedBox args={[0.11, 0.59, 0.64]} radius={0.02} smoothness={4} position={[-1.31, 0.61, 0]} castShadow receiveShadow material={wood} />
      <RoundedBox args={[0.11, 0.59, 0.64]} radius={0.02} smoothness={4} position={[1.31, 0.61, 0]} castShadow receiveShadow material={wood} />
      <RoundedBox args={[0.1, 0.59, 0.61]} radius={0.016} smoothness={3} position={[-0.48, 0.61, 0]} castShadow receiveShadow material={wood} />
      <RoundedBox args={[0.1, 0.59, 0.61]} radius={0.016} smoothness={3} position={[0.48, 0.61, 0]} castShadow receiveShadow material={wood} />
      <RoundedBox args={[2.54, 0.025, 0.45]} radius={0.01} smoothness={3} position={[0, 0.61, -0.075]} receiveShadow material={darkInterior} />
      <RoundedBox args={[0.82, 0.055, 0.6]} radius={0.012} smoothness={3} position={[0, 0.53, 0]} castShadow receiveShadow material={wood} />

      <RoundedBox args={[0.73, 0.5, 0.045]} radius={0.018} smoothness={4} position={[-0.87, 0.61, 0.325]} castShadow receiveShadow material={wood} />
      <RoundedBox args={[0.73, 0.5, 0.045]} radius={0.018} smoothness={4} position={[0.87, 0.61, 0.325]} castShadow receiveShadow material={wood} />
      <mesh position={[-0.48, 0.61, 0.36]} castShadow>
        <sphereGeometry args={[0.018, 12, 10]} />
        <meshStandardMaterial color="#c6a579" metalness={0.8} roughness={0.22} />
      </mesh>
      <mesh position={[0.48, 0.61, 0.36]} castShadow>
        <sphereGeometry args={[0.018, 12, 10]} />
        <meshStandardMaterial color="#c6a579" metalness={0.8} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.7, 0.26]} castShadow>
        <boxGeometry args={[0.5, 0.08, 0.3]} />
        <meshStandardMaterial color="#171d1c" roughness={0.28} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.7, 0.416]}>
        <sphereGeometry args={[0.009, 10, 8]} />
        <meshBasicMaterial color="#64e29d" />
      </mesh>

      {[-1, 1].flatMap((side) => [-1, 1].map((depthSide) => (
        <group key={`${side}-${depthSide}`}>
          <Rod start={[side * 1.18, 0.29, depthSide * 0.23]} end={[side * 1.27, 0.06, depthSide * 0.28]} radius={0.022} color={metal} />
          <mesh position={[side * 1.27, 0.045, depthSide * 0.28]} castShadow>
            <cylinderGeometry args={[0.035, 0.04, 0.035, 12]} />
            <meshStandardMaterial color="#202625" metalness={0.7} roughness={0.32} />
          </mesh>
        </group>
      )))}
    </group>
  );
}

function PowerIndicator({ powered }: { powered: boolean }) {
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const onColor = useMemo(() => new THREE.Color("#83f0af"), []);
  const offColor = useMemo(() => new THREE.Color("#ed514c"), []);
  useFrame((_, delta) => {
    const material = materialRef.current;
    if (!material) return;
    const target = powered ? onColor : offColor;
    material.color.lerp(target, Math.min(1, delta * 7));
    material.emissive.lerp(target, Math.min(1, delta * 7));
    material.emissiveIntensity = THREE.MathUtils.damp(material.emissiveIntensity, powered ? 1.5 : 0.8, 7, delta);
  });
  return (
    <mesh position={[0, 1.075, 0.077]}>
      <sphereGeometry args={[0.013, 14, 12]} />
      <meshStandardMaterial ref={materialRef} color="#83f0af" emissive="#83f0af" emissiveIntensity={0} />
    </mesh>
  );
}

function ScreenGlow({ powered }: { powered: boolean }) {
  const lightRef = useRef<THREE.PointLight>(null);
  useFrame((_, delta) => {
    if (lightRef.current) lightRef.current.intensity = THREE.MathUtils.damp(lightRef.current.intensity, powered ? 5 : 0, 2.8, delta);
  });
  return <pointLight ref={lightRef} position={[0, 1.78, 0.42]} color="#a1e9cf" intensity={0} distance={3.1} decay={2} />;
}

function Television({ screen }: { screen: ScreenProps }) {
  return (
    <group>
      <RoundedBox args={[2.52, 1.48, 0.13]} radius={0.065} smoothness={7} position={[0, 1.8, -0.045]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#101415" roughness={0.24} metalness={0.42} clearcoat={0.55} clearcoatRoughness={0.18} />
      </RoundedBox>
      <TvScreen {...screen} />
      <mesh position={[0, 1.8, 0.051]}>
        <planeGeometry args={[2.39, 1.345]} />
        <meshPhysicalMaterial color="#d9efe8" transparent opacity={0.035} roughness={0.08} metalness={0.1} clearcoat={0.9} depthWrite={false} />
      </mesh>

      <Rod start={[-0.57, 1.12, -0.04]} end={[-0.88, 0.98, 0.22]} radius={0.022} color="#bdc3bd" />
      <Rod start={[-0.57, 1.12, -0.04]} end={[-0.88, 0.98, -0.25]} radius={0.022} color="#bdc3bd" />
      <Rod start={[0.57, 1.12, -0.04]} end={[0.88, 0.98, 0.22]} radius={0.022} color="#bdc3bd" />
      <Rod start={[0.57, 1.12, -0.04]} end={[0.88, 0.98, -0.25]} radius={0.022} color="#bdc3bd" />
      <RoundedBox args={[0.62, 0.025, 0.11]} radius={0.012} smoothness={3} position={[-0.88, 0.974, 0.22]} castShadow>
        <meshStandardMaterial color="#adb5b1" metalness={0.8} roughness={0.24} />
      </RoundedBox>
      <RoundedBox args={[0.62, 0.025, 0.11]} radius={0.012} smoothness={3} position={[0.88, 0.974, 0.22]} castShadow>
        <meshStandardMaterial color="#adb5b1" metalness={0.8} roughness={0.24} />
      </RoundedBox>
      <PowerIndicator powered={screen.powered} />
      <ScreenGlow powered={screen.powered} />
    </group>
  );
}

function RoomScene({ screen }: { screen: ScreenProps }) {
  const woodTexture = useMemo(makeWalnutTexture, []);
  const floor = useMemo(() => new THREE.MeshStandardMaterial({ color: "#17201c", roughness: 0.83, metalness: 0.02 }), []);

  return (
    <>
      <color attach="background" args={["#0d1714"]} />
      <fog attach="fog" args={["#0d1714", 9, 21]} />
      <ambientLight intensity={0.65} />
      <hemisphereLight args={["#dfe9e2", "#18231e", 1.05]} />
      <spotLight position={[3.5, 6, 4.2]} angle={0.52} penumbra={0.72} intensity={72} color="#ffe5c7" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.00015} />
      <directionalLight position={[-4, 3.5, 2]} intensity={1.4} color="#b7d8ce" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow material={floor}>
        <planeGeometry args={[80, 80]} />
      </mesh>
      <MediaConsole />
      <Television screen={screen} />
      <ContactShadows position={[0, 0.012, 0]} opacity={0.48} scale={5.5} blur={2.2} far={2.2} color="#050a08" />
      <Suspense fallback={null}><Environment preset="city" /></Suspense>
      <OrbitControls target={[0, 1.28, 0]} enableDamping dampingFactor={0.08} enablePan={false} minPolarAngle={0.72} maxPolarAngle={Math.PI / 2 - 0.05} minDistance={3.25} maxDistance={6.4} />
    </>
  );
}

function ResponsiveCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const portrait = size.width < size.height;
    camera.position.set(0, portrait ? 1.62 : 1.4, portrait ? 6.5 : 4.2);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = portrait ? 52 : 45;
      camera.updateProjectionMatrix();
    }
  }, [camera, size.height, size.width]);
  return null;
}

function RemoteButton({ label, className = "", onClick, pressed, children }: { label: string; className?: string; onClick: () => void; pressed?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" className={`tv-remote-button ${className}`} onClick={onClick} aria-label={label} aria-pressed={pressed} title={label}>
      {children}
    </button>
  );
}

export default function InteractiveTvScene() {
  const [mounted, setMounted] = useState(false);
  const [powered, setPowered] = useState(true);
  const [channel, setChannel] = useState(0);
  const [mode, setMode] = useState<TvMode>("channels");
  const [volume, setVolume] = useState(34);
  const [muted, setMuted] = useState(false);
  const [volumeVisible, setVolumeVisible] = useState(false);
  const [weather, setWeather] = useState<Weather | null>(null);
  const volumeTimer = useRef<number | null>(null);

  useEffect(() => {
    setMounted(true);
    let active = true;
    fetch("https://api.open-meteo.com/v1/forecast?latitude=9.03&longitude=38.74&current=temperature_2m,weather_code&timezone=Africa%2FAddis_Ababa")
      .then((response) => {
        if (!response.ok) throw new Error("Weather unavailable");
        return response.json() as Promise<{ current?: { temperature_2m?: number; weather_code?: number } }>;
      })
      .then((data) => {
        if (active && typeof data.current?.temperature_2m === "number") {
          setWeather({ temperature: Math.round(data.current.temperature_2m), description: weatherDescription(data.current.weather_code ?? -1) });
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
      if (volumeTimer.current) window.clearTimeout(volumeTimer.current);
    };
  }, []);

  const announceVolume = () => {
    setVolumeVisible(true);
    if (volumeTimer.current) window.clearTimeout(volumeTimer.current);
    volumeTimer.current = window.setTimeout(() => setVolumeVisible(false), 2300);
  };
  const changeVolume = (amount: number) => {
    setVolume((current) => THREE.MathUtils.clamp(current + amount, 0, 100));
    if (amount > 0) setMuted(false);
    announceVolume();
  };
  const screen: ScreenProps = { powered, channel, mode, volume, muted, volumeVisible, weather };
  const modeName = mode === "channels" ? channels[channel].name : mode === "ambient" ? "AMBIENT" : "COLOR BARS";

  return (
    <main className="smart-tv-page">
      <div className="smart-tv-stage" aria-label="Interactive smart television scene">
        {mounted && (
          <Canvas shadows camera={{ position: [0, 1.4, 4.2], fov: 45 }} dpr={[1, 1.65]} gl={{ antialias: true, powerPreference: "high-performance" }}>
            <ResponsiveCamera />
            <RoomScene screen={screen} />
          </Canvas>
        )}
      </div>

      <aside className="smart-tv-remote" aria-label="Smart TV remote control">
        <div className="smart-tv-remote-head">
          <span className="remote-status-light" data-powered={powered} />
          <span className="remote-current-mode">{modeName}</span>
        </div>
        <RemoteButton label={powered ? "Power off" : "Power on"} className={`remote-power ${powered ? "is-on" : ""}`} onClick={() => setPowered((current) => !current)} pressed={powered}>
          <Power size={18} strokeWidth={2.2} />
        </RemoteButton>

        <div className="remote-channel-control">
          <RemoteButton label="Channel down" className="remote-secondary" onClick={() => setChannel((current) => (current + channels.length - 1) % channels.length)}><Minus size={16} /></RemoteButton>
          <div className="remote-readout"><small>CHANNEL</small><strong>{String(channel + 1).padStart(2, "0")}</strong></div>
          <RemoteButton label="Channel up" className="remote-secondary" onClick={() => setChannel((current) => (current + 1) % channels.length)}><Plus size={16} /></RemoteButton>
        </div>

        <div className="remote-volume-control">
          <RemoteButton label="Volume down" className="remote-secondary" onClick={() => changeVolume(-5)}><Minus size={15} /></RemoteButton>
          <div className="remote-volume-readout">
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            <span>{muted ? "MUTED" : `${volume}%`}</span>
          </div>
          <RemoteButton label="Volume up" className="remote-secondary" onClick={() => changeVolume(5)}><Plus size={15} /></RemoteButton>
        </div>

        <RemoteButton label={muted ? "Unmute" : "Mute"} className={`remote-wide ${muted ? "remote-muted" : ""}`} onClick={() => { setMuted((current) => !current); announceVolume(); }} pressed={muted}>
          {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}<span>{muted ? "Unmute" : "Mute"}</span>
        </RemoteButton>
        <RemoteButton label="Input and ambient mode" className="remote-wide remote-input" onClick={() => setMode((current) => current === "channels" ? "ambient" : current === "ambient" ? "bars" : "channels")}>
          <MonitorPlay size={15} /><span>Input / Ambient</span><small>{mode === "channels" ? "LIVE" : mode === "ambient" ? "CLOCK" : "BARS"}</small>
        </RemoteButton>
        <div className="remote-volume-meter" aria-label={`Volume ${muted ? 0 : volume} percent`}><span style={{ width: `${muted ? 0 : volume}%` }} /></div>
      </aside>
    </main>
  );
}

function weatherDescription(code: number) {
  if (code === 0) return "Clear sky";
  if ([1, 2].includes(code)) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if ([45, 48].includes(code)) return "Fog";
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return "Rain showers";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "Snow";
  if ([95, 96, 99].includes(code)) return "Thunderstorms";
  return "Current conditions";
}
