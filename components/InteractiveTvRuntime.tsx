"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type ElementRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AdaptiveDpr, ContactShadows, Environment, OrbitControls, RoundedBox, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { Certificate, Experience, PortfolioSettings } from "@/lib/content";
import type { GithubProject } from "@/lib/github";
import { ArrowRight, ChevronLeft, ChevronRight, Expand, LampDesk, Minus, Power, Plus, Volume2, VolumeX, X } from "lucide-react";

type TvChannel = "about" | "skills" | "projects" | "experience" | "certificates" | "contact";
type ModelAvailability = { room: boolean };

type SocialLink = { label: string; href: string };
export type TvPortfolioData = {
  about: { eyebrow: string; title: string; body: string };
  experience: Experience[];
  certificates: Certificate[];
  projects: GithubProject[];
  portfolio?: Partial<PortfolioSettings>;
};

type CameraStop = { id: string; at: number; position: THREE.Vector3; target: THREE.Vector3 };
type OrbitControlsInstance = ElementRef<typeof OrbitControls>;

const cameraChapters = [
  { id: "top", position: [0, 1.4, 4.2], target: [0, 1.25, 0] },
  { id: "about", position: [-0.35, 1.55, 4.55], target: [-0.2, 1.3, -0.08] },
  { id: "projects", position: [0.55, 1.35, 4.65], target: [0.35, 1.2, -0.12] },
  { id: "experience", position: [0.85, 1.75, 4.55], target: [0.55, 1.48, -0.12] },
  { id: "certificates", position: [-0.65, 1.65, 4.8], target: [-0.3, 1.35, -0.18] },
  { id: "contact", position: [0, 1.5, 5.05], target: [0, 1.15, -0.3] },
] as const;

type ScreenProps = {
  data: TvPortfolioData;
  channel: TvChannel;
  page: number;
  powered: boolean;
  volume: number;
  muted: boolean;
  volumeVisible: boolean;
};

type TvScreenAssets = {
  projects: Map<number, HTMLImageElement>;
  certificates: Map<string, HTMLImageElement>;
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

const modelPaths = { room: "/models/living-room.glb" } as const;

function wrapText(context: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines: number) {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  let line = "";
  let lines = 0;
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width > maxWidth && line) {
      context.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      line = word;
      if (lines >= maxLines - 1) break;
    } else {
      line = candidate;
    }
  }
  if (line && lines < maxLines) {
    const shown = lines === maxLines - 1 && context.measureText(`${line}...`).width > maxWidth ? `${line.slice(0, Math.max(12, line.length - 4))}...` : line;
    context.fillText(shown, x, y + lines * lineHeight);
  }
}

function getSkills(data: TvPortfolioData) {
  const values = [
    ...(data.portfolio?.skills ?? []),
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

function playPowerChime(contextRef: { current: AudioContext | null }, poweredOn: boolean) {
  const context = contextRef.current ?? new window.AudioContext();
  contextRef.current = context;
  if (context.state === "suspended") void context.resume();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const now = context.currentTime;
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(poweredOn ? 460 : 330, now);
  oscillator.frequency.exponentialRampToValueAtTime(poweredOn ? 740 : 150, now + 0.24);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.035, now + 0.035);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.31);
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

function drawPortfolioScreen(context: CanvasRenderingContext2D, props: ScreenProps, time: number, brightness: number, portrait: HTMLImageElement | null, assets: TvScreenAssets) {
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
      context.font = "400 15px Arial, sans-serif";
      wrapText(context, paragraph, 52, 222 + index * 126, portrait ? 565 : 865, 25, 4);
    });
    if (portrait) {
      const sourceAspect = portrait.naturalWidth / portrait.naturalHeight;
      const target = { x: 682, y: 170, width: 270, height: 330 };
      const targetAspect = target.width / target.height;
      const source = sourceAspect > targetAspect
        ? { x: (portrait.naturalWidth - portrait.naturalHeight * targetAspect) / 2, y: 0, width: portrait.naturalHeight * targetAspect, height: portrait.naturalHeight }
        : { x: 0, y: (portrait.naturalHeight - portrait.naturalWidth / targetAspect) / 2, width: portrait.naturalWidth, height: portrait.naturalWidth / targetAspect };
      context.save();
      context.beginPath();
      context.roundRect(target.x, target.y, target.width, target.height, 13);
      context.clip();
      context.drawImage(portrait, source.x, source.y, source.width, source.height, target.x, target.y, target.width, target.height);
      const shade = context.createLinearGradient(target.x, target.y, target.x, target.y + target.height);
      shade.addColorStop(0.55, "rgba(7, 13, 10, 0)");
      shade.addColorStop(1, "rgba(7, 13, 10, .78)");
      context.fillStyle = shade;
      context.fillRect(target.x, target.y, target.width, target.height);
      context.restore();
      context.strokeStyle = "rgba(225, 233, 211, .35)";
      context.lineWidth = 1;
      context.beginPath();
      context.roundRect(target.x, target.y, target.width, target.height, 13);
      context.stroke();
      context.fillStyle = "#f1eddf";
      context.font = "600 15px Arial, sans-serif";
      context.fillText("DAGIM DESALEGN", target.x + 17, target.y + target.height - 23);
    }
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
      items.forEach((project, index) => {
        const top = 207 + index * 174;
        const preview = assets.projects.get(project.id);
        if (preview) {
          context.save();
          context.beginPath();
          context.roundRect(50, top, 300, 146, 8);
          context.clip();
          context.drawImage(preview, 50, top, 300, 146);
          context.restore();
        } else {
          context.fillStyle = "rgba(146, 201, 164, .08)";
          context.fillRect(50, top, 300, 146);
          context.fillStyle = "#92c9a4";
          context.font = "700 11px Arial, sans-serif";
          context.fillText("PROJECT PREVIEW", 68, top + 28);
          context.fillStyle = "rgba(239,236,220,.75)";
          context.font = "600 17px Arial, sans-serif";
          wrapText(context, project.name, 68, top + 65, 258, 22, 2);
        }
        context.fillStyle = index === 0 ? "#92c9a4" : "#d8ae79";
        context.fillRect(374, top, 3, 140);
        context.fillStyle = "#efecdf";
        context.font = "600 20px Arial, sans-serif";
        wrapText(context, project.name, 394, top + 22, 560, 25, 2);
        context.fillStyle = "#a8d5b3";
        context.font = "600 12px Arial, sans-serif";
        context.fillText(project.language ?? "Project", 394, top + 65);
        context.fillStyle = "rgba(235,234,220,.68)";
        context.font = "400 13px Arial, sans-serif";
        wrapText(context, project.description ?? project.topics.join(" / "), 394, top + 91, 560, 18, 3);
      });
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
      items.forEach((item, index) => {
        const top = 207 + index * 174;
        const image = assets.certificates.get(item.id);
        if (image) {
          context.save();
          context.beginPath();
          context.roundRect(50, top, 230, 146, 8);
          context.clip();
          const scale = Math.max(230 / image.naturalWidth, 146 / image.naturalHeight);
          const width = image.naturalWidth * scale;
          const height = image.naturalHeight * scale;
          context.drawImage(image, 50 + (230 - width) / 2, top + (146 - height) / 2, width, height);
          context.restore();
        } else {
          context.fillStyle = "rgba(146, 201, 164, .08)";
          context.fillRect(50, top, 230, 146);
          context.fillStyle = "#92c9a4";
          context.font = "700 11px Arial, sans-serif";
          context.fillText("CREDENTIAL", 68, top + 30);
        }
        context.fillStyle = index === 0 ? "#92c9a4" : "#d8ae79";
        context.fillRect(302, top, 3, 140);
        context.fillStyle = "#efecdf";
        context.font = "600 18px Arial, sans-serif";
        wrapText(context, item.title, 323, top + 23, 620, 23, 2);
        context.fillStyle = "#a8d5b3";
        context.font = "600 12px Arial, sans-serif";
        context.fillText(`${item.issuer}${item.date ? ` / ${item.date}` : ""}`, 323, top + 67);
        context.fillStyle = "rgba(235,234,220,.68)";
        context.font = "400 13px Arial, sans-serif";
        wrapText(context, item.description ?? item.credentialId ?? "", 323, top + 92, 610, 18, 3);
      });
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
  const [portrait, setPortrait] = useState<HTMLImageElement | null>(null);
  const assets = useRef<TvScreenAssets>({ projects: new Map(), certificates: new Map() });
  const heroImageUrl = props.data.portfolio?.heroImageUrl?.trim() || "/profile.jpg";
  const elapsed = useRef(0);
  const frameTime = useRef(0);
  const brightness = useRef(0);

  useEffect(() => {
    let active = true;
    const image = new Image();
    image.onload = () => { if (active) setPortrait(image); };
    image.crossOrigin = "anonymous";
    image.src = heroImageUrl;
    return () => { active = false; image.onload = null; };
  }, [heroImageUrl]);

  useEffect(() => {
    let active = true;
    assets.current = { projects: new Map(), certificates: new Map() };
    const loadImage = (key: string, url: string, fallbackUrl?: string, retrying = false) => {
      if (!url) return;
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => {
        if (!active) return;
        const separator = key.indexOf(":");
        const type = key.slice(0, separator);
        const id = key.slice(separator + 1);
        if (type === "project") assets.current.projects.set(Number(id), image);
        if (type === "certificate") assets.current.certificates.set(id, image);
      };
      image.onerror = () => {
        if (!retrying && fallbackUrl && fallbackUrl !== url) loadImage(key, fallbackUrl, undefined, true);
      };
      image.src = url;
    };
    props.data.projects.forEach((project) => loadImage(`project:${project.id}`, project.screenshot_url, project.fallback_screenshot_url));
    props.data.certificates.forEach((certificate) => loadImage(`certificate:${certificate.id}`, certificate.imageUrl ?? ""));
    return () => {
      active = false;
      assets.current = { projects: new Map(), certificates: new Map() };
    };
  }, [props.data.certificates, props.data.projects]);

  useFrame((_, delta) => {
    elapsed.current += delta;
    frameTime.current += delta;
    brightness.current = THREE.MathUtils.damp(brightness.current, props.powered ? 1 : 0, 4.2, delta);
    if (frameTime.current < 1 / 20) return;
    frameTime.current = 0;
    const context = canvas.getContext("2d");
    if (!context) return;
    drawPortfolioScreen(context, props, elapsed.current, brightness.current, portrait, assets.current);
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
  const [available, setAvailable] = useState<ModelAvailability>({ room: false });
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

function ModelAsset({ path }: { path: string }) {
  const { scene } = useGLTF(path);
  const object = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(clone);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = Math.min(9 / Math.max(size.x, 0.01), 4.2 / Math.max(size.y, 0.01), 9 / Math.max(size.z, 0.01));
    clone.scale.multiplyScalar(scale);
    clone.position.x -= center.x * scale;
    clone.position.z -= center.z * scale;
    clone.position.y -= bounds.min.y * scale;
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);
  return <primitive object={object} dispose={null} />;
}

function RoomArchitecture({ hasModel }: { hasModel: boolean }) {
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d4c6ad", roughness: 0.82 }), []);
  const floor = useMemo(() => new THREE.MeshStandardMaterial({ color: "#322d27", roughness: 0.72 }), []);
  const trim = useMemo(() => new THREE.MeshStandardMaterial({ color: "#74583f", roughness: 0.56 }), []);
  if (hasModel) return <Suspense fallback={null}><group position={[0, 0, -0.5]}><ModelAsset path={modelPaths.room} /></group></Suspense>;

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
    </group>
  );
}

function RoomLighting({ lampEnabled }: { lampEnabled: boolean }) {
  return (
    <>
      <ambientLight intensity={0.55} />
      <hemisphereLight args={["#eadfca", "#29251f", 0.9]} />
      <spotLight position={[3.5, 6.5, 4.8]} angle={0.58} penumbra={0.68} intensity={64} color="#ffe5c7" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.00015} />
      <directionalLight position={[-4, 4, 2]} intensity={1.3} color="#c7d7c8" />
      <RoomLamp enabled={lampEnabled} />
      <Suspense fallback={null}><Environment preset="apartment" background /></Suspense>
    </>
  );
}

function ResponsiveCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const portraitViewport = size.width < 620 || size.width < size.height;
    camera.position.set(portraitViewport ? 0.3 : 0, portraitViewport ? 1.55 : 1.4, 4.2);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = portraitViewport ? 105 : 45;
      camera.updateProjectionMatrix();
    }
  }, [camera, size.height, size.width]);
  return null;
}

function ScrollChoreography({
  stageRef,
  remoteRef,
  sceneRef,
  controlsRef,
}: {
  stageRef: MutableRefObject<HTMLDivElement | null>;
  remoteRef: MutableRefObject<HTMLElement | null>;
  sceneRef: MutableRefObject<THREE.Group | null>;
  controlsRef: MutableRefObject<OrbitControlsInstance | null>;
}) {
  const { camera, gl, invalidate } = useThree();
  const scrollY = useRef(0);
  const stops = useRef<CameraStop[]>([]);
  const visible = useRef(false);
  const reducedMotion = useRef(false);
  const desiredPosition = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());

  useEffect(() => {
    const refreshStops = () => {
      stops.current = cameraChapters.flatMap((chapter) => {
        const element = document.getElementById(chapter.id);
        if (!element) return [];
        return [{
          id: chapter.id,
          at: Math.max(0, window.scrollY + element.getBoundingClientRect().top),
          position: new THREE.Vector3(...chapter.position),
          target: new THREE.Vector3(...chapter.target),
        }];
      });
    };
    const updateScroll = () => {
      scrollY.current = window.scrollY;
      invalidate();
    };
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = motionPreference.matches;
    const updateMotionPreference = (event: MediaQueryListEvent) => {
      reducedMotion.current = event.matches;
      invalidate();
    };
    const stage = stageRef.current;
    const story = stage?.parentElement ?? null;
    const observer = typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(([entry]) => {
          visible.current = entry.isIntersecting;
          if (visible.current) invalidate();
        });
    if (observer && stage) observer.observe(stage);
    else visible.current = true;

    refreshStops();
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", refreshStops, { passive: true });
    motionPreference.addEventListener("change", updateMotionPreference);
    const resizeObserver = story && typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(refreshStops)
      : null;
    if (resizeObserver && story) resizeObserver.observe(story);

    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", refreshStops);
      motionPreference.removeEventListener("change", updateMotionPreference);
      observer?.disconnect();
      resizeObserver?.disconnect();
    };
  }, [invalidate, stageRef]);

  useFrame((state, delta) => {
    if (!visible.current) return;
    const currentStops = stops.current;
    if (!currentStops.length) return;
    const currentScroll = reducedMotion.current ? currentStops[0].at : scrollY.current;
    let nextIndex = currentStops.findIndex((stop, index) => index < currentStops.length - 1 && currentScroll < currentStops[index + 1].at);
    if (nextIndex < 0) nextIndex = currentStops.length - 1;
    const from = currentStops[nextIndex];
    const to = currentStops[Math.min(nextIndex + 1, currentStops.length - 1)];
    const distance = Math.max(1, to.at - from.at);
    const progress = THREE.MathUtils.clamp((currentScroll - from.at) / distance, 0, 1);
    desiredPosition.current.copy(from.position).lerp(to.position, progress);
    desiredTarget.current.copy(from.target).lerp(to.target, progress);
    const damping = 1 - Math.exp(-5.2 * Math.min(delta, 0.05));
    camera.position.lerp(desiredPosition.current, damping);
    controlsRef.current?.target.lerp(desiredTarget.current, damping);
    controlsRef.current?.update();

    const totalDistance = Math.max(1, currentStops[currentStops.length - 1].at - currentStops[0].at);
    const journey = THREE.MathUtils.clamp((currentScroll - currentStops[0].at) / totalDistance, 0, 1);
    if (sceneRef.current) {
      sceneRef.current.rotation.y += (Math.sin(journey * Math.PI) * 0.045 - sceneRef.current.rotation.y) * damping;
      sceneRef.current.rotation.x += (Math.sin(journey * Math.PI * 2) * 0.015 - sceneRef.current.rotation.x) * damping;
    }
    const heroEnd = Math.max(1, currentStops.find((stop) => stop.id === "about")?.at ?? window.innerHeight);
    if (remoteRef.current) {
      remoteRef.current.style.opacity = String(THREE.MathUtils.clamp(1 - scrollY.current / heroEnd, 0, 1));
      remoteRef.current.style.pointerEvents = scrollY.current >= heroEnd ? "none" : "auto";
    }
    state.invalidate();
  });

  return null;
}

function SceneContent({
  screen,
  models,
  lampEnabled,
  stageRef,
  remoteRef,
}: {
  screen: ScreenProps;
  models: ModelAvailability;
  lampEnabled: boolean;
  stageRef: MutableRefObject<HTMLDivElement | null>;
  remoteRef: MutableRefObject<HTMLElement | null>;
}) {
  const { size } = useThree();
  const portraitViewport = size.width < 620 || size.width < size.height;
  const sceneRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<OrbitControlsInstance>(null);
  return (
    <>
      <ResponsiveCamera />
      <ScrollChoreography stageRef={stageRef} remoteRef={remoteRef} sceneRef={sceneRef} controlsRef={controlsRef} />
      <RoomLighting lampEnabled={lampEnabled} />
      <group ref={sceneRef} position={portraitViewport ? [-0.7, 0, 0] : [0, 0, 0]}>
        <RoomArchitecture hasModel={models.room} />
        <MediaConsole />
        <Television screen={screen} />
      </group>
      <ContactShadows position={[0, 0.014, 0]} opacity={0.44} scale={7} blur={2.5} far={3.2} color="#100d0b" />
      <OrbitControls ref={controlsRef} target={portraitViewport ? [0.3, 1.25, 0] : [0, 1.25, 0]} enableDamping dampingFactor={0.075} enablePan={false} enableZoom={false} minPolarAngle={0.35} maxPolarAngle={Math.PI / 2 - 0.05} minAzimuthAngle={-Infinity} maxAzimuthAngle={Infinity} minDistance={3.1} maxDistance={4.2} />
      <AdaptiveDpr pixelated />
    </>
  );
}

function ProjectImage({ project }: { project: GithubProject }) {
  const [source, setSource] = useState(project.screenshot_url);
  const [failed, setFailed] = useState(false);
  if (failed) return <div className="tv-reader-image-empty" aria-label={`${project.name} preview unavailable`}>{project.language || "PROJECT"}</div>;
  return <img className="tv-reader-project-image" src={source} alt={`${project.name} live preview`} loading="lazy" onError={() => {
    if (source !== project.fallback_screenshot_url) setSource(project.fallback_screenshot_url);
    else setFailed(true);
  }} />;
}

function ChannelContent({ data, channel }: { data: TvPortfolioData; channel: TvChannel }) {
  if (channel === "about") {
    return (
      <div className="tv-fullscreen-about">
        <div><p className="tv-reader-kicker">{data.about.eyebrow}</p><h2>{data.about.title}</h2>{data.about.body.split(/\r?\n\s*\r?\n/).filter(Boolean).map((paragraph, index) => <p key={index}>{paragraph}</p>)}{data.portfolio?.cvUrl && <a className="tv-reader-cv" href={data.portfolio.cvUrl} target="_blank" rel="noreferrer" download>Open CV <ArrowRight size={16} /></a>}</div>
        <img src={data.portfolio?.heroImageUrl || "/profile.jpg"} alt="Dagim Desalegn" />
      </div>
    );
  }
  if (channel === "skills") {
    const skills = getSkills(data);
    return <><p className="tv-reader-intro">Technologies and tools gathered from published projects and experience.</p>{skills.length ? <ul className="tv-reader-skills">{skills.map((skill) => <li key={skill}>{skill}</li>)}</ul> : <p>No skills are published yet.</p>}</>;
  }
  if (channel === "projects") {
    return data.projects.length ? <div className="tv-reader-records tv-reader-projects">{data.projects.map((project) => <article key={project.id}><ProjectImage project={project} /><div><p className="tv-reader-kicker">{project.language || "Project"}</p><h2>{project.name}</h2><p>{project.description || project.topics.join(" / ")}</p><a href={project.production_url || project.html_url} target="_blank" rel="noreferrer">Open project <ArrowRight size={16} /></a></div></article>)}</div> : <p>No featured projects are published yet.</p>;
  }
  if (channel === "experience") {
    return data.experience.length ? <div className="tv-reader-records">{data.experience.map((item) => <article key={item.id}><div><p className="tv-reader-kicker">{item.company} / {item.period}</p><h2>{item.role}</h2><p>{item.description}</p>{item.technologies?.length ? <p className="tv-reader-meta">{item.technologies.join(" · ")}</p> : null}</div></article>)}</div> : <p>No experience is published yet.</p>;
  }
  if (channel === "certificates") {
    return data.certificates.length ? <div className="tv-reader-records tv-reader-certificates">{data.certificates.map((item) => <article key={item.id}>{item.imageUrl ? <img className="tv-reader-certificate-image" src={item.imageUrl} alt={`${item.title} certificate`} loading="lazy" /> : null}<div><p className="tv-reader-kicker">{item.issuer}{item.date ? ` / ${item.date}` : ""}</p><h2>{item.title}</h2><p>{item.description || item.credentialId}</p>{item.credentialUrl ? <a href={item.credentialUrl} target="_blank" rel="noreferrer">Verify <ArrowRight size={16} /></a> : null}</div></article>)}</div> : <p>No certificates are published yet.</p>;
  }
  return <div className="tv-reader-socials">{socialLinks.map((item) => <a key={item.label} href={`https://${item.href}`} target="_blank" rel="noreferrer">{item.label}<span>{item.href}</span><ArrowRight size={16} /></a>)}</div>;
}

function FullScreenReader({ data, channel, onClose }: { data: TvPortfolioData; channel: TvChannel; onClose: () => void }) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);
  return (
    <div className="tv-reader-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="tv-reader-dialog" role="dialog" aria-modal="true" aria-labelledby="tv-reader-title">
        <header className="tv-reader-header"><div><span className="tv-reader-kicker">DAGIM DESALEGN / TELEVISION</span><h1 id="tv-reader-title">{channels.find((item) => item.id === channel)?.label}</h1></div><button type="button" className="tv-reader-close" onClick={onClose} aria-label="Close fullscreen content"><X size={21} /></button></header>
        <div className="tv-reader-content"><ChannelContent data={data} channel={channel} /></div>
      </section>
    </div>
  );
}

function TvRemotePanel({ channel, powered, volume, muted, lampEnabled, onAction, remoteRef }: { channel: TvChannel; powered: boolean; volume: number; muted: boolean; lampEnabled: boolean; onAction: (action: string, channel?: TvChannel) => void; remoteRef: MutableRefObject<HTMLElement | null> }) {
  return (
    <aside ref={remoteRef} className="tv-control-remote" aria-label="Television remote control">
      <div className="tv-control-heading"><span className={`tv-control-power-light ${powered ? "is-on" : ""}`} /><span>REMOTE / 6 CHANNELS</span></div>
      <button type="button" className={`tv-control-power ${powered ? "is-on" : ""}`} onClick={() => onAction("power")} aria-pressed={powered}><Power size={18} /><span>{powered ? "Power off" : "Power on"}</span></button>
      <div className="tv-control-channel-grid" role="group" aria-label="Portfolio channels">
        {channels.map((item) => <button key={item.id} type="button" data-channel={item.id} className={`tv-control-channel ${channel === item.id ? "is-selected" : ""}`} onClick={() => onAction("channel", item.id)} aria-pressed={channel === item.id}><span>{item.number}</span><b>{item.label}</b></button>)}
      </div>
      <div className="tv-control-transport">
        <button type="button" onClick={() => onAction("previousPage")} aria-label="Previous screen page"><ChevronLeft size={17} /></button>
        <button type="button" onClick={() => onAction("nextPage")} aria-label="Next screen page"><ChevronRight size={17} /></button>
        <button type="button" onClick={() => onAction("volumeDown")} aria-label="Volume down"><Minus size={16} /></button>
        <button type="button" onClick={() => onAction("volumeUp")} aria-label="Volume up"><Plus size={16} /></button>
      </div>
      <div className="tv-control-volume"><span>{muted ? "MUTED" : "VOLUME"}</span><div><i style={{ width: `${muted ? 0 : volume}%` }} /></div><button type="button" onClick={() => onAction("mute")} aria-label={muted ? "Unmute" : "Mute"}>{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button></div>
      <button type="button" className="tv-control-fullscreen" onClick={() => onAction("fullscreen")}><Expand size={16} /><span>Read full screen</span></button>
      <button type="button" className={`tv-control-lamp ${lampEnabled ? "is-on" : ""}`} onClick={() => onAction("lamp")} aria-pressed={lampEnabled}><LampDesk size={16} /><span>Room light</span></button>
    </aside>
  );
}

export default function InteractiveTvRuntime({ about, experience, certificates, projects, portfolio }: TvPortfolioData) {
  const models = useModelAvailability();
  const [channel, setChannel] = useState<TvChannel>("about");
  const [page, setPage] = useState(0);
  const [powered, setPowered] = useState(true);
  const [volume, setVolume] = useState(34);
  const [muted, setMuted] = useState(false);
  const [volumeVisible, setVolumeVisible] = useState(false);
  const [lampEnabled, setLampEnabled] = useState(true);
  const [screenExpanded, setScreenExpanded] = useState(false);
  const volumeTimer = useRef<number | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const data = useMemo(() => ({ about, experience, certificates, projects, portfolio }), [about, experience, certificates, projects, portfolio]);
  const stageRef = useRef<HTMLDivElement>(null);
  const remoteRef = useRef<HTMLElement>(null);

  useEffect(() => {
    return () => {
      if (volumeTimer.current) window.clearTimeout(volumeTimer.current);
      void audioContext.current?.close();
    };
  }, []);

  useEffect(() => {
    const story = stageRef.current?.parentElement;
    if (!story) return;
    story.classList.add("motion-ready");
    const sections = Array.from(story.querySelectorAll<HTMLElement>(".site-section"));
    const cards = Array.from(story.querySelectorAll<HTMLElement>(".project-card, .about-card, .experience-card, .certificate-card"));
    const observer = typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) entry.target.classList.add("is-visible");
          });
        }, { threshold: 0.08, rootMargin: "0px 0px -8% 0px" });
    sections.forEach((section) => observer?.observe(section));
    if (!observer) sections.forEach((section) => section.classList.add("is-visible"));
    const tiltHandlers = cards.map((card) => {
      const onMove = (event: PointerEvent) => {
        const bounds = card.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        card.style.setProperty("--tilt-x", `${-y * 2.2}deg`);
        card.style.setProperty("--tilt-y", `${x * 2.2}deg`);
      };
      const reset = () => {
        card.style.removeProperty("--tilt-x");
        card.style.removeProperty("--tilt-y");
      };
      card.addEventListener("pointermove", onMove, { passive: true });
      card.addEventListener("pointerleave", reset, { passive: true });
      return () => {
        card.removeEventListener("pointermove", onMove);
        card.removeEventListener("pointerleave", reset);
      };
    });
    return () => {
      observer?.disconnect();
      tiltHandlers.forEach((removeHandlers) => removeHandlers());
      story.classList.remove("motion-ready");
    };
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
    if (action === "power") {
      playPowerChime(audioContext, !powered);
      if (!powered) {
        setChannel("about");
        setPage(0);
      }
      setPowered(!powered);
    }
    if (action === "channel" && requestedChannel) changeChannel(requestedChannel);
    if (action === "next") changeChannel(channels[(channels.findIndex((item) => item.id === channel) + 1) % channels.length].id);
    if (action === "previous") changeChannel(channels[(channels.findIndex((item) => item.id === channel) + channels.length - 1) % channels.length].id);
    if (action === "previousPage") changePage(-1);
    if (action === "nextPage") changePage(1);
    if (action === "fullscreen") setScreenExpanded(true);
    if (action === "volumeUp") { setVolume((current) => Math.min(100, current + 5)); setMuted(false); showVolume(); }
    if (action === "volumeDown") { setVolume((current) => Math.max(0, current - 5)); showVolume(); }
    if (action === "mute") { setMuted((current) => !current); showVolume(); }
    if (action === "lamp") setLampEnabled((current) => !current);
  };
  const screen: ScreenProps = { data, channel, page, powered, volume, muted, volumeVisible };

  return (
    <div ref={stageRef} className={`smart-tv-stage ${screenExpanded ? "tv-reader-open" : ""}`}>
        <Canvas shadows frameloop="demand" camera={{ position: [0, 1.4, 4.2], fov: 45 }} dpr={[1, 1.4]} gl={{ antialias: true, powerPreference: "high-performance" }}>
          <SceneContent screen={screen} models={models} lampEnabled={lampEnabled} stageRef={stageRef} remoteRef={remoteRef} />
        </Canvas>
        <TvRemotePanel channel={channel} powered={powered} volume={volume} muted={muted} lampEnabled={lampEnabled} onAction={onRemoteAction} remoteRef={remoteRef} />
        <a className="tv-scroll-cue" href="#about"><span>SCROLL TO EXPLORE</span><ArrowRight size={14} /></a>
        {screenExpanded && <FullScreenReader data={data} channel={channel} onClose={() => setScreenExpanded(false)} />}
        <nav className="tv-a11y-controls" aria-label="TV remote keyboard controls">
          {channels.map((item) => <button key={item.id} type="button" onClick={() => changeChannel(item.id)}>{item.label}</button>)}
        </nav>
    </div>
  );
}
