"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls, RoundedBox, useGLTF } from "@react-three/drei";
import { a, useSpring } from "@react-spring/three";
import * as THREE from "three";
import type { Certificate, Experience } from "@/lib/content";
import type { GithubProject } from "@/lib/github";

type TvChannel = "about" | "skills" | "projects" | "experience" | "certificates" | "contact";
type ModelAvailability = { room: boolean; reader: boolean; remote: boolean };

type SocialLink = { label: string; href: string };
export type TvPortfolioData = {
  about: { eyebrow: string; title: string; body: string };
  experience: Experience[];
  certificates: Certificate[];
  projects: GithubProject[];
};

type ScreenProps = {
  data: TvPortfolioData;
  channel: TvChannel;
  page: number;
  powered: boolean;
  volume: number;
  muted: boolean;
  volumeVisible: boolean;
};

const channels: { id: TvChannel; label: string; number: string }[] = [
  { id: "about", label: "About", number: "01" },
  { id: "skills", label: "Skills", number: "02" },
  { id: "projects", label: "Projects", number: "03" },
  { id: "experience", label: "Experience", number: "04" },
  { id: "certificates", label: "Certificates", number: "05" },
  { id: "contact", label: "Contact", number: "06" },
];

const socialLinks: SocialLink[] = [
  { label: "GitHub", href: "github.com/dagimdesalegn" },
  { label: "LinkedIn", href: "linkedin.com/in/dagimdesu" },
  { label: "X", href: "x.com/dagim__desalegn" },
  { label: "Instagram", href: "instagram.com/dagiiyo" },
];

const modelPaths = {
  room: "/models/living-room.glb",
  reader: "/models/person-reading-magazine.glb",
  remote: "/models/tv-remote.glb",
} as const;

function wrapText(context: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines: number) {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  let line = "";
  let lines = 0;
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (context.measureText(testLine).width > maxWidth && line) {
      context.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      line = word;
      if (lines >= maxLines - 1) break;
    } else {
      line = testLine;
    }
  }
  if (line && lines < maxLines) {
    const remaining = words.join(" ");
    const shown = lines === maxLines - 1 && context.measureText(`${line}...`).width > maxWidth ? `${line.slice(0, Math.max(12, line.length - 4))}...` : line;
    context.fillText(shown, x, y + lines * lineHeight);
    lines += 1;
    return { lines, hasMore: words.length > shown.split(" ").length || remaining.length > shown.length };
  }
  return { lines, hasMore: true };
}

function getSkills(data: TvPortfolioData) {
  const values = [
    ...data.projects.flatMap((project) => [project.language ?? "", ...project.topics]),
    ...data.experience.flatMap((item) => item.technologies ?? []),
  ];
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function pageCount(data: TvPortfolioData, channel: TvChannel) {
  if (channel === "about") return Math.max(1, Math.ceil(data.about.body.split(/\r?\n\s*\r?\n/).filter(Boolean).length / 2));
  if (channel === "skills") return Math.max(1, Math.ceil(getSkills(data).length / 15));
  if (channel === "projects") return Math.max(1, Math.ceil(data.projects.length / 2));
  if (channel === "experience") return Math.max(1, Math.ceil(data.experience.length / 2));
  if (channel === "certificates") return Math.max(1, Math.ceil(data.certificates.length / 2));
  return 1;
}

function drawTopBar(context: CanvasRenderingContext2D, channel: TvChannel, page: number, totalPages: number, time: number) {
  context.fillStyle = "#111b18";
  context.fillRect(0, 0, 1024, 576);
  const bloom = context.createRadialGradient(760, 205, 20, 760, 205, 530);
  bloom.addColorStop(0, "rgba(83, 130, 102, .18)");
  bloom.addColorStop(1, "rgba(12, 24, 19, 0)");
  context.fillStyle = bloom;
  context.fillRect(0, 0, 1024, 576);
  context.fillStyle = "rgba(244, 234, 212, .62)";
  context.font = "600 13px Arial, sans-serif";
  context.letterSpacing = "2.5px";
  context.fillText("DAGIM DESALEGN  /  PORTFOLIO", 48, 37);
  context.textAlign = "right";
  context.fillText(`${channels.findIndex((item) => item.id === channel) + 1}  /  ${String(totalPages).padStart(2, "0")}.${String(page + 1).padStart(2, "0")}`, 974, 37);
  context.textAlign = "left";
  context.letterSpacing = "0px";
  context.strokeStyle = "rgba(240, 233, 214, .18)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(48, 54);
  context.lineTo(976, 54);
  context.stroke();
  context.fillStyle = "#a4d5b1";
  context.font = "700 11px Arial, sans-serif";
  context.letterSpacing = "2px";
  context.fillText(channels.find((item) => item.id === channel)?.label.toUpperCase() ?? "PORTFOLIO", 48, 91);
  context.letterSpacing = "0px";
  context.fillStyle = "rgba(233, 236, 222, .42)";
  context.font = "500 12px Arial, sans-serif";
  context.textAlign = "right";
  context.fillText(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), 974, 91);
  context.textAlign = "left";
  context.fillStyle = `rgba(185, 218, 183, ${0.08 + (Math.sin(time * 1.2) + 1) * 0.035})`;
  context.fillRect(48, 103, 928, 1);
}

function drawTitle(context: CanvasRenderingContext2D, title: string, subtitle = "") {
  context.fillStyle = "#f2eee2";
  context.font = "600 31px Arial, sans-serif";
  context.fillText(title, 48, 151);
  if (subtitle) {
    context.fillStyle = "rgba(232, 232, 214, .62)";
    context.font = "400 15px Arial, sans-serif";
    context.fillText(subtitle, 50, 180);
  }
}

function drawRecord(context: CanvasRenderingContext2D, title: string, meta: string, body: string, y: number, accent: string) {
  context.fillStyle = "rgba(236, 234, 214, .055)";
  context.fillRect(48, y - 25, 928, 1);
  context.fillStyle = accent;
  context.fillRect(48, y - 9, 3, 54);
  context.fillStyle = "#efecdf";
  context.font = "600 19px Arial, sans-serif";
  wrapText(context, title, 66, y + 3, 700, 24, 1);
  context.fillStyle = "#a8d5b3";
  context.font = "600 12px Arial, sans-serif";
  context.textAlign = "right";
  wrapText(context, meta, 958, y + 3, 220, 17, 1);
  context.textAlign = "left";
  context.fillStyle = "rgba(235, 234, 220, .68)";
  context.font = "400 13px Arial, sans-serif";
  wrapText(context, body, 66, y + 27, 865, 18, 3);
}

function drawPortfolioScreen(context: CanvasRenderingContext2D, props: ScreenProps, time: number, brightness: number) {
  context.fillStyle = "#020504";
  context.fillRect(0, 0, 1024, 576);
  if (!props.powered && brightness < 0.01) return;

  context.save();
  context.globalAlpha = brightness;
  const pages = pageCount(props.data, props.channel);
  const page = Math.min(props.page, pages - 1);
  drawTopBar(context, props.channel, page, pages, time);

  if (props.channel === "about") {
    drawTitle(context, props.data.about.title || "About", props.data.about.eyebrow);
    const paragraphs = props.data.about.body.split(/\r?\n\s*\r?\n/).filter(Boolean);
    const visibleParagraphs = paragraphs.slice(page * 2, page * 2 + 2);
    visibleParagraphs.forEach((paragraph, index) => {
      context.fillStyle = "rgba(239, 236, 220, .83)";
      context.font = "400 17px Arial, sans-serif";
      wrapText(context, paragraph, 52, 231 + index * 138, 875, 29, 4);
    });
  } else if (props.channel === "skills") {
    const skills = getSkills(props.data).slice(page * 15, page * 15 + 15);
    drawTitle(context, "Skills and tools", "Extracted from the published project topics and experience records");
    if (!skills.length) {
      drawRecord(context, "No skills listed", "", "No technology tags or experience tools are currently published.", 240, "#82bfa0");
    } else {
      skills.forEach((skill, index) => {
        const column = index % 5;
        const row = Math.floor(index / 5);
        const x = 50 + column * 184;
        const y = 225 + row * 96;
        context.fillStyle = "rgba(142, 194, 158, .1)";
        context.strokeStyle = "rgba(161, 206, 167, .3)";
        context.beginPath();
        context.roundRect(x, y, 164, 58, 8);
        context.fill();
        context.stroke();
        context.fillStyle = "#e6eadb";
        context.font = "600 15px Arial, sans-serif";
        wrapText(context, skill, x + 13, y + 34, 138, 18, 1);
      });
    }
  } else if (props.channel === "projects") {
    drawTitle(context, "Selected projects", "Live repositories from the portfolio feature list");
    const items = props.data.projects.slice(page * 2, page * 2 + 2);
    if (!items.length) {
      drawRecord(context, "No featured projects", "", "There are no public projects marked for this portfolio yet.", 244, "#82bfa0");
    } else {
      items.forEach((project, index) => drawRecord(
        context,
        project.name,
        project.language ?? "Project",
        project.description ?? project.topics.join(" / "),
        244 + index * 158,
        index === 0 ? "#92c9a4" : "#d8ae79",
      ));
    }
  } else if (props.channel === "experience") {
    drawTitle(context, "Experience", "Published professional roles");
    const items = props.data.experience.slice(page * 2, page * 2 + 2);
    if (!items.length) {
      drawRecord(context, "No experience listed", "", "No work history is currently published.", 244, "#82bfa0");
    } else {
      items.forEach((item, index) => drawRecord(
        context,
        item.role,
        `${item.company} / ${item.period}`,
        item.description,
        244 + index * 158,
        index === 0 ? "#92c9a4" : "#d8ae79",
      ));
    }
  } else if (props.channel === "certificates") {
    drawTitle(context, "Certificates", "Credentials and achievements");
    const items = props.data.certificates.slice(page * 2, page * 2 + 2);
    if (!items.length) {
      drawRecord(context, "No certificates listed", "", "No certificates are currently published.", 244, "#82bfa0");
    } else {
      items.forEach((item, index) => drawRecord(
        context,
        item.title,
        `${item.issuer}${item.date ? ` / ${item.date}` : ""}`,
        item.description ?? item.credentialId ?? "",
        244 + index * 158,
        index === 0 ? "#92c9a4" : "#d8ae79",
      ));
    }
  } else {
    drawTitle(context, "Contact", "Public profiles currently linked from the portfolio");
    socialLinks.forEach((social, index) => {
      const y = 230 + index * 70;
      context.fillStyle = index % 2 ? "#d8ae79" : "#92c9a4";
      context.beginPath();
      context.arc(67, y - 4, 4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#f0ede0";
      context.font = "600 18px Arial, sans-serif";
      context.fillText(social.label, 86, y);
      context.fillStyle = "rgba(226, 232, 214, .62)";
      context.font = "400 14px Arial, sans-serif";
      context.fillText(social.href, 245, y);
    });
  }

  context.restore();
  if (props.volumeVisible && brightness > 0.02) {
    context.fillStyle = "rgba(6, 12, 10, .9)";
    context.fillRect(714, 494, 266, 52);
    context.fillStyle = "#e9eee2";
    context.font = "600 14px Arial, sans-serif";
    context.fillText(props.muted ? "MUTED" : `VOLUME  ${props.volume}%`, 732, 517);
    context.fillStyle = "rgba(234, 238, 227, .2)";
    context.fillRect(732, 528, 228, 5);
    context.fillStyle = "#9de0b7";
    context.fillRect(732, 528, props.muted ? 0 : 228 * props.volume / 100, 5);
  }
}

function TvScreen(props: ScreenProps) {
  const canvas = useMemo(() => {
    const element = document.createElement("canvas");
    element.width = 1024;
    element.height = 576;
    return element;
  }, []);
  const texture = useMemo(() => {
    const value = new THREE.CanvasTexture(canvas);
    value.colorSpace = THREE.SRGBColorSpace;
    value.minFilter = THREE.LinearMipmapLinearFilter;
    value.magFilter = THREE.LinearFilter;
    return value;
  }, [canvas]);
  const elapsed = useRef(0);
  const frameTime = useRef(0);
  const brightness = useRef(0);

  useFrame((_, delta) => {
    elapsed.current += delta;
    frameTime.current += delta;
    brightness.current = THREE.MathUtils.damp(brightness.current, props.powered ? 1 : 0, 4.2, delta);
    if (frameTime.current < 1 / 20) return;
    frameTime.current = 0;
    const context = canvas.getContext("2d");
    if (!context) return;
    drawPortfolioScreen(context, props, elapsed.current, brightness.current);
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

function createWalnutTexture() {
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

function useModelAvailability() {
  const [available, setAvailable] = useState<ModelAvailability>({ room: false, reader: false, remote: false });
  useEffect(() => {
    let active = true;
    const entries = Object.entries(modelPaths) as [keyof ModelAvailability, string][];
    void Promise.all(entries.map(async ([key, path]) => {
      try {
        const response = await fetch(path, { method: "HEAD", cache: "no-store" });
        return [key, response.ok] as const;
      } catch {
        return [key, false] as const;
      }
    })).then((results) => {
      if (active) setAvailable(Object.fromEntries(results) as ModelAvailability);
    });
    return () => { active = false; };
  }, []);
  return available;
}

function ModelAsset({ path, kind }: { path: string; kind: "room" | "reader" | "remote" }) {
  const { scene } = useGLTF(path);
  const object = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(clone);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = kind === "room"
      ? Math.min(9 / Math.max(size.x, 0.01), 4.2 / Math.max(size.y, 0.01), 9 / Math.max(size.z, 0.01))
      : kind === "reader" ? 1.7 / Math.max(size.y, 0.01) : 1.65 / Math.max(size.y, 0.01);
    clone.scale.multiplyScalar(scale);
    clone.position.x -= center.x * scale;
    clone.position.z -= center.z * scale;
    clone.position.y -= (kind === "room" ? bounds.min.y : center.y) * scale;
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [kind, scene]);
  return <primitive object={object} dispose={null} />;
}

function RoomArchitecture({ hasModel }: { hasModel: boolean }) {
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d4c6ad", roughness: 0.82 }), []);
  const floor = useMemo(() => new THREE.MeshStandardMaterial({ color: "#322d27", roughness: 0.72 }), []);
  const trim = useMemo(() => new THREE.MeshStandardMaterial({ color: "#74583f", roughness: 0.56 }), []);
  if (hasModel) return <Suspense fallback={null}><group position={[0, 0, -0.5]}><ModelAsset path={modelPaths.room} kind="room" /></group></Suspense>;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow material={floor}><planeGeometry args={[11, 11]} /></mesh>
      <RoundedBox args={[10.8, 4.5, 0.16]} radius={0.025} smoothness={3} position={[0, 2.24, -4.65]} receiveShadow material={wall} />
      <RoundedBox args={[0.16, 4.5, 9.4]} radius={0.025} smoothness={3} position={[-5.34, 2.24, 0]} receiveShadow material={wall} />
      <RoundedBox args={[0.16, 4.5, 9.4]} radius={0.025} smoothness={3} position={[5.34, 2.24, 0]} receiveShadow material={wall} />
      <RoundedBox args={[10.7, 0.08, 0.12]} radius={0.025} smoothness={3} position={[0, 0.14, -4.53]} receiveShadow material={trim} />
      <mesh position={[0, 2.55, -4.54]} receiveShadow>
        <boxGeometry args={[2.2, 1.1, 0.045]} />
        <meshStandardMaterial color="#31463b" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.55, -4.5]}>
        <boxGeometry args={[1.96, 0.86, 0.018]} />
        <meshStandardMaterial color="#526a55" roughness={0.95} />
      </mesh>
    </group>
  );
}

function MediaConsole() {
  const woodTexture = useMemo(createWalnutTexture, []);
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
  return <mesh position={[0, 1.075, 0.077]}><sphereGeometry args={[0.013, 14, 12]} /><meshStandardMaterial ref={materialRef} color="#83f0af" emissive="#83f0af" emissiveIntensity={0} /></mesh>;
}

function RoomLamp({ enabled }: { enabled: boolean }) {
  const light = useRef<THREE.PointLight>(null);
  useFrame((_, delta) => {
    if (light.current) light.current.intensity = THREE.MathUtils.damp(light.current.intensity, enabled ? 2.3 : 0.14, 5, delta);
  });
  return (
    <group position={[-3.4, 0, -2.8]}>
      <mesh position={[0, 0.75, 0]} castShadow><cylinderGeometry args={[0.06, 0.09, 1.45, 10]} /><meshStandardMaterial color="#342b23" roughness={0.55} /></mesh>
      <mesh position={[0, 1.65, 0]} castShadow><cylinderGeometry args={[0.2, 0.36, 0.4, 12, 1, true]} /><meshStandardMaterial color="#d2aa70" emissive="#d8954f" emissiveIntensity={enabled ? 0.65 : 0.05} side={THREE.DoubleSide} roughness={0.52} /></mesh>
      <pointLight ref={light} position={[0, 1.48, 0]} color="#ffbd77" intensity={0.14} distance={5} decay={2} />
    </group>
  );
}

function Television({ screen }: { screen: ScreenProps }) {
  const glow = useRef<THREE.PointLight>(null);
  useFrame((_, delta) => {
    if (glow.current) glow.current.intensity = THREE.MathUtils.damp(glow.current.intensity, screen.powered ? 4.2 : 0, 2.8, delta);
  });
  return (
    <group>
      <RoundedBox args={[2.52, 1.48, 0.13]} radius={0.065} smoothness={7} position={[0, 1.8, -0.045]} castShadow receiveShadow>
        <meshPhysicalMaterial color="#101415" roughness={0.24} metalness={0.42} clearcoat={0.55} clearcoatRoughness={0.18} />
      </RoundedBox>
      <TvScreen {...screen} />
      <mesh position={[0, 1.8, 0.051]}><planeGeometry args={[2.39, 1.345]} /><meshPhysicalMaterial color="#d9efe8" transparent opacity={0.035} roughness={0.08} metalness={0.1} clearcoat={0.9} depthWrite={false} /></mesh>
      <Rod start={[-0.57, 1.12, -0.04]} end={[-0.88, 0.98, 0.22]} radius={0.022} color="#bdc3bd" />
      <Rod start={[-0.57, 1.12, -0.04]} end={[-0.88, 0.98, -0.25]} radius={0.022} color="#bdc3bd" />
      <Rod start={[0.57, 1.12, -0.04]} end={[0.88, 0.98, 0.22]} radius={0.022} color="#bdc3bd" />
      <Rod start={[0.57, 1.12, -0.04]} end={[0.88, 0.98, -0.25]} radius={0.022} color="#bdc3bd" />
      <RoundedBox args={[0.62, 0.025, 0.11]} radius={0.012} smoothness={3} position={[-0.88, 0.974, 0.22]} castShadow><meshStandardMaterial color="#adb5b1" metalness={0.8} roughness={0.24} /></RoundedBox>
      <RoundedBox args={[0.62, 0.025, 0.11]} radius={0.012} smoothness={3} position={[0.88, 0.974, 0.22]} castShadow><meshStandardMaterial color="#adb5b1" metalness={0.8} roughness={0.24} /></RoundedBox>
      <PowerIndicator powered={screen.powered} />
      <pointLight ref={glow} position={[0, 1.78, 0.42]} color="#a1e9cf" intensity={0} distance={3.1} decay={2} />
    </group>
  );
}

function createKeyTexture(label: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (context) {
    context.clearRect(0, 0, 128, 64);
    context.fillStyle = "rgba(244, 239, 223, .96)";
    context.font = `700 ${label.length > 4 ? 17 : 23}px Arial, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(label, 64, 32, 118);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function RemoteKey({ label, x, y, color = "#353b38", onPress, onHover, ghost = false }: { label: string; x: number; y: number; color?: string; onPress: () => void; onHover: (value: boolean) => void; ghost?: boolean }) {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const animation = useSpring({
    position: [0, 0, pressed ? -0.035 : hovered ? 0.018 : 0],
    scale: hovered ? 1.06 : 1,
    config: { mass: 0.72, tension: 360, friction: 19 },
  });
  const labelTexture = useMemo(() => createKeyTexture(label), [label]);
  const setHover = (value: boolean) => {
    setHovered(value);
    onHover(value);
  };
  return (
    <a.group position={[x, y, 0.097]} position-z={animation.position.to((value) => value)} scale={animation.scale}>
      <RoundedBox
        args={[0.19, 0.13, 0.055]}
        radius={0.025}
        smoothness={4}
        castShadow={!ghost}
        onPointerOver={(event) => { event.stopPropagation(); setHover(true); }}
        onPointerOut={(event) => { event.stopPropagation(); setHover(false); setPressed(false); }}
        onPointerDown={(event) => { event.stopPropagation(); setPressed(true); }}
        onPointerUp={(event) => { event.stopPropagation(); setPressed(false); }}
        onClick={(event) => { event.stopPropagation(); onPress(); }}
      >
        <meshStandardMaterial color={ghost ? "#ffffff" : color} transparent={ghost} opacity={ghost ? 0.001 : 1} emissive={ghost ? "#000000" : hovered ? "#b0d7b6" : "#000000"} emissiveIntensity={hovered && !ghost ? 0.3 : 0} metalness={0.25} roughness={0.28} />
      </RoundedBox>
      {!ghost && <mesh position={[0, 0, 0.029]}><planeGeometry args={[0.145, 0.071]} /><meshBasicMaterial map={labelTexture} transparent toneMapped={false} /></mesh>}
    </a.group>
  );
}

function RemoteButtons({ onPress, activeChannel, powered, onHover, ghost = false }: { onPress: (action: string, channel?: TvChannel) => void; activeChannel: TvChannel; powered: boolean; onHover: (value: boolean) => void; ghost?: boolean }) {
  return (
    <>
      <RemoteKey label="PWR" x={0} y={0.62} color={powered ? "#54413c" : "#553b39"} onPress={() => onPress("power")} onHover={onHover} ghost={ghost} />
      <RemoteKey label="CH-" x={-0.15} y={0.43} onPress={() => onPress("previous")} onHover={onHover} ghost={ghost} />
      <RemoteKey label="CH+" x={0.15} y={0.43} onPress={() => onPress("next")} onHover={onHover} ghost={ghost} />
      {channels.map((item, index) => (
        <RemoteKey key={item.id} label={item.number} x={index % 2 === 0 ? -0.15 : 0.15} y={0.22 - Math.floor(index / 2) * 0.17} color={activeChannel === item.id ? "#497257" : "#414844"} onPress={() => onPress("channel", item.id)} onHover={onHover} ghost={ghost} />
      ))}
      <RemoteKey label="VOL-" x={-0.15} y={-0.36} onPress={() => onPress("volumeDown")} onHover={onHover} ghost={ghost} />
      <RemoteKey label="VOL+" x={0.15} y={-0.36} onPress={() => onPress("volumeUp")} onHover={onHover} ghost={ghost} />
      <RemoteKey label="MUTE" x={-0.15} y={-0.54} onPress={() => onPress("mute")} onHover={onHover} ghost={ghost} />
      <RemoteKey label="LAMP" x={0.15} y={-0.54} onPress={() => onPress("lamp")} onHover={onHover} ghost={ghost} />
      <RemoteKey label="INPUT" x={0} y={-0.73} onPress={() => onPress("input")} onHover={onHover} ghost={ghost} />
    </>
  );
}

function ProceduralRemote({ onPress, activeChannel, powered, onHover }: { onPress: (action: string, channel?: TvChannel) => void; activeChannel: TvChannel; powered: boolean; onHover: (value: boolean) => void }) {
  return (
    <group>
      <RoundedBox args={[0.72, 1.86, 0.14]} radius={0.16} smoothness={8} castShadow receiveShadow>
        <meshPhysicalMaterial color="#252a28" roughness={0.34} metalness={0.22} clearcoat={0.6} clearcoatRoughness={0.2} />
      </RoundedBox>
      <RoundedBox args={[0.62, 1.75, 0.055]} radius={0.13} smoothness={8} position={[0, 0, 0.072]}>
        <meshStandardMaterial color="#343a36" roughness={0.45} metalness={0.15} />
      </RoundedBox>
      <mesh position={[0, 0.78, 0.12]}><sphereGeometry args={[0.035, 14, 12]} /><meshStandardMaterial color={powered ? "#88e4ad" : "#ee6257"} emissive={powered ? "#55d88b" : "#c73c34"} emissiveIntensity={0.9} /></mesh>
      <RemoteButtons onPress={onPress} activeChannel={activeChannel} powered={powered} onHover={onHover} />
    </group>
  );
}

function LoadedRemote({ onPress, onHover, activeChannel, powered }: { onPress: (action: string, channel?: TvChannel) => void; onHover: (value: boolean) => void; activeChannel: TvChannel; powered: boolean }) {
  const { scene } = useGLTF(modelPaths.remote);
  const object = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(clone);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 1.7 / Math.max(size.y, size.x, size.z, 0.01);
    clone.scale.multiplyScalar(scale);
    clone.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
    return clone;
  }, [scene]);
  return (
    <group>
      <primitive object={object} dispose={null} />
      <RemoteButtons onPress={onPress} activeChannel={activeChannel} powered={powered} onHover={onHover} ghost />
    </group>
  );
}

function RemoteController({ available, activeChannel, powered, onPress }: { available: boolean; activeChannel: TvChannel; powered: boolean; onPress: (action: string, channel?: TvChannel) => void }) {
  const [hovered, setHovered] = useState(false);
  const spring = useSpring({
    positionX: hovered ? 2.05 : 2.15,
    positionY: hovered ? 1.4 : 1.22,
    positionZ: hovered ? 0.72 : 0.42,
    rotationX: hovered ? -0.13 : -0.04,
    rotationY: hovered ? -0.08 : -0.18,
    rotationZ: hovered ? 0.1 : 0,
    scale: hovered ? 1.04 : 1,
    config: { mass: 1.1, tension: 225, friction: 23 },
  });
  const handleHover = (value: boolean) => setHovered(value);
  return (
    <a.group position-x={spring.positionX} position-y={spring.positionY} position-z={spring.positionZ} rotation-x={spring.rotationX} rotation-y={spring.rotationY} rotation-z={spring.rotationZ} scale={spring.scale} onPointerOver={() => setHovered(true)} onPointerOut={() => setHovered(false)}>
      {available
        ? <Suspense fallback={<ProceduralRemote onPress={onPress} activeChannel={activeChannel} powered={powered} onHover={handleHover} />}><LoadedRemote onPress={onPress} onHover={handleHover} activeChannel={activeChannel} powered={powered} /></Suspense>
        : <ProceduralRemote onPress={onPress} activeChannel={activeChannel} powered={powered} onHover={handleHover} />}
    </a.group>
  );
}

function ReaderFallback() {
  const faceTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 160;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const image = new Image();
    image.onload = () => {
      const context = canvas.getContext("2d");
      if (!context) return;
      context.beginPath();
      context.ellipse(64, 80, 62, 78, 0, 0, Math.PI * 2);
      context.clip();
      context.drawImage(image, 298, 425, 300, 375, 0, 0, 128, 160);
      texture.needsUpdate = true;
    };
    image.src = "/profile.jpg";
    return texture;
  }, []);
  const fabric = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c96d4e", roughness: 0.76 }), []);
  const skin = useMemo(() => new THREE.MeshStandardMaterial({ color: "#8e573d", roughness: 0.92, flatShading: true }), []);
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: "#68452f", roughness: 0.58 }), []);
  return (
    <group position={[-2.25, 0, 0.5]}>
      <RoundedBox args={[0.95, 0.14, 0.8]} radius={0.09} smoothness={5} position={[0, 0.72, 0]} castShadow receiveShadow material={wood} />
      <RoundedBox args={[0.86, 0.82, 0.14]} radius={0.08} smoothness={5} position={[0, 1.1, -0.31]} castShadow receiveShadow material={wood} />
      <mesh position={[-0.36, 0.33, 0.22]} rotation={[0, 0, -0.08]} castShadow><cylinderGeometry args={[0.035, 0.045, 0.65, 8]} /><meshStandardMaterial color="#765c43" /></mesh>
      <mesh position={[0.36, 0.33, 0.22]} rotation={[0, 0, 0.08]} castShadow><cylinderGeometry args={[0.035, 0.045, 0.65, 8]} /><meshStandardMaterial color="#765c43" /></mesh>
      <group position={[0, 0.78, 0.04]}>
        <mesh position={[0, 0.55, 0]} rotation={[0.08, 0, -0.08]} castShadow><capsuleGeometry args={[0.27, 0.5, 5, 9]} /><meshStandardMaterial color={fabric.color} roughness={0.78} /></mesh>
        <mesh position={[0, 1.23, 0.01]} castShadow><icosahedronGeometry args={[0.22, 2]} /><primitive object={skin} attach="material" /></mesh>
        <mesh position={[0, 1.23, 0.205]}><planeGeometry args={[0.28, 0.35]} /><meshBasicMaterial map={faceTexture} transparent toneMapped={false} /></mesh>
        <mesh position={[0, 1.42, -0.015]} scale={[1.06, 0.58, 1]} castShadow><icosahedronGeometry args={[0.225, 1]} /><meshStandardMaterial color="#251d1a" flatShading roughness={1} /></mesh>
        <mesh position={[-0.24, 0.08, 0.2]} rotation={[0.2, 0, -0.3]} castShadow><capsuleGeometry args={[0.07, 0.4, 4, 7]} /><meshStandardMaterial color={fabric.color} /></mesh>
        <mesh position={[0.24, 0.08, 0.2]} rotation={[0.2, 0, 0.3]} castShadow><capsuleGeometry args={[0.07, 0.4, 4, 7]} /><meshStandardMaterial color={fabric.color} /></mesh>
        <mesh position={[-0.18, -0.22, 0.46]} rotation={[-0.1, 0, 0.1]} castShadow><capsuleGeometry args={[0.075, 0.4, 4, 7]} /><meshStandardMaterial color="#252725" roughness={0.84} /></mesh>
        <mesh position={[0.18, -0.25, 0.43]} rotation={[-0.08, 0, -0.12]} castShadow><capsuleGeometry args={[0.075, 0.4, 4, 7]} /><meshStandardMaterial color="#252725" roughness={0.84} /></mesh>
        <RoundedBox args={[0.44, 0.025, 0.3]} radius={0.014} smoothness={3} position={[0, 0.04, 0.57]} rotation={[0.05, 0, -0.14]} castShadow><meshStandardMaterial color="#e4d7bd" roughness={0.42} /></RoundedBox>
        <mesh position={[0.01, 0.058, 0.57]} rotation={[0.05, 0, -0.14]}><planeGeometry args={[0.4, 0.25]} /><meshStandardMaterial color="#b7674c" roughness={0.48} /></mesh>
      </group>
    </group>
  );
}

function Reader({ available }: { available: boolean }) {
  if (available) return <Suspense fallback={<ReaderFallback />}><group position={[-2.25, 0.05, 0.5]}><ModelAsset path={modelPaths.reader} kind="reader" /></group></Suspense>;
  return <ReaderFallback />;
}

function RoomLighting({ lampEnabled }: { lampEnabled: boolean }) {
  return (
    <>
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#eadfca", "#29251f", 0.9]} />
      <spotLight position={[3.5, 6.5, 4.8]} angle={0.58} penumbra={0.68} intensity={64} color="#ffe5c7" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.00015} />
      <directionalLight position={[-4, 4, 2]} intensity={1.3} color="#c7d7c8" />
      <RoomLamp enabled={lampEnabled} />
      <Suspense fallback={null}><Environment preset="apartment" /></Suspense>
    </>
  );
}

function SceneContent({ screen, models, lampEnabled, onRemoteAction }: { screen: ScreenProps; models: ModelAvailability; lampEnabled: boolean; onRemoteAction: (action: string, channel?: TvChannel) => void }) {
  return (
    <>
      <color attach="background" args={["#1a201b"]} />
      <fog attach="fog" args={["#1a201b", 10, 22]} />
      <RoomLighting lampEnabled={lampEnabled} />
      <RoomArchitecture hasModel={models.room} />
      <MediaConsole />
      <Television screen={screen} />
      <Reader available={models.reader} />
      <RemoteController available={models.remote} activeChannel={screen.channel} powered={screen.powered} onPress={onRemoteAction} />
      <ContactShadows position={[0, 0.014, 0]} opacity={0.44} scale={7} blur={2.5} far={3.2} color="#100d0b" />
      <OrbitControls target={[0, 1.25, 0]} enableDamping dampingFactor={0.075} enablePan={false} minPolarAngle={0.35} maxPolarAngle={Math.PI / 2 - 0.05} minAzimuthAngle={-Infinity} maxAzimuthAngle={Infinity} minDistance={3.1} maxDistance={4.2} />
    </>
  );
}

export default function InteractiveTvRuntime({ about, experience, certificates, projects }: TvPortfolioData) {
  const models = useModelAvailability();
  const [channel, setChannel] = useState<TvChannel>("about");
  const [page, setPage] = useState(0);
  const [powered, setPowered] = useState(true);
  const [volume, setVolume] = useState(34);
  const [muted, setMuted] = useState(false);
  const [volumeVisible, setVolumeVisible] = useState(false);
  const [lampEnabled, setLampEnabled] = useState(true);
  const volumeTimer = useRef<number | null>(null);
  const data = useMemo(() => ({ about, experience, certificates, projects }), [about, experience, certificates, projects]);

  useEffect(() => {
    return () => { if (volumeTimer.current) window.clearTimeout(volumeTimer.current); };
  }, []);

  const totalPages = pageCount(data, channel);
  const showVolume = () => {
    setVolumeVisible(true);
    if (volumeTimer.current) window.clearTimeout(volumeTimer.current);
    volumeTimer.current = window.setTimeout(() => setVolumeVisible(false), 2200);
  };
  const changeChannel = (next: TvChannel) => {
    setChannel(next);
    setPage(0);
  };
  const changePage = (amount: number) => setPage((current) => (current + amount + totalPages) % totalPages);
  const onRemoteAction = (action: string, requestedChannel?: TvChannel) => {
    if (action === "power") setPowered((current) => !current);
    if (action === "channel" && requestedChannel) changeChannel(requestedChannel);
    if (action === "next") changeChannel(channels[(channels.findIndex((item) => item.id === channel) + 1) % channels.length].id);
    if (action === "previous") changeChannel(channels[(channels.findIndex((item) => item.id === channel) + channels.length - 1) % channels.length].id);
    if (action === "input") changePage(1);
    if (action === "volumeUp") { setVolume((current) => Math.min(100, current + 5)); setMuted(false); showVolume(); }
    if (action === "volumeDown") { setVolume((current) => Math.max(0, current - 5)); showVolume(); }
    if (action === "mute") { setMuted((current) => !current); showVolume(); }
    if (action === "lamp") setLampEnabled((current) => !current);
  };
  const screen: ScreenProps = { data, channel, page, powered, volume, muted, volumeVisible };

  return (
    <main className="smart-tv-page" aria-label="Interactive television and portfolio">
      <div className="smart-tv-stage">
        <Canvas shadows camera={{ position: [0, 1.4, 4.2], fov: 45 }} dpr={[1, 1.65]} gl={{ antialias: true, powerPreference: "high-performance" }}>
          <SceneContent screen={screen} models={models} lampEnabled={lampEnabled} onRemoteAction={onRemoteAction} />
        </Canvas>
      </div>
      <nav className="tv-a11y-controls" aria-label="TV remote keyboard controls">
        {channels.map((item) => <button key={item.id} type="button" onClick={() => changeChannel(item.id)}>{item.label}</button>)}
      </nav>
      <div className="tv-scene-status" aria-live="polite">
        <span className={powered ? "tv-status-on" : "tv-status-off"} />
        <span>{channels.find((item) => item.id === channel)?.label}</span>
        {totalPages > 1 && <span>{page + 1} / {totalPages}</span>}
      </div>
    </main>
  );
}
