"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type ElementRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls, RoundedBox, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { Certificate, Experience, PortfolioSettings } from "@/lib/content";
import type { GithubProject } from "@/lib/github";
import { ArrowDown } from "lucide-react";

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
  projects: Map<number | string, HTMLImageElement>;
  certificates: Map<string, HTMLImageElement>;
};

const WALLPAPER_DURATION = 8;
const SCREEN_PAGE_DURATION = 6;
const SECTION_GAP_DURATION = 0.75;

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
  { label: "Telegram", href: "t.me/dagimdesalegn" },
  { label: "X", href: "x.com/dagim__desalegn" },
  { label: "Instagram", href: "instagram.com/dagiiyo" },
];

type ScreenPage = { channel: TvChannel; page: number };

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
  return [...new Set((data.portfolio?.skills ?? []).map((value) => value.trim()).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right));
}

function pageCount(data: TvPortfolioData, channel: TvChannel) {
  if (channel === "about") return 1;
  if (channel === "skills") return Math.max(1, Math.ceil(getSkills(data).length / 12));
  if (channel === "projects") return Math.max(1, data.projects.length);
  if (channel === "experience") return Math.max(1, data.experience.length);
  if (channel === "certificates") return Math.max(1, data.certificates.length);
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

function drawWallpaper(context: CanvasRenderingContext2D, image: HTMLImageElement | null) {
  context.fillStyle = "#101a15";
  context.fillRect(0, 0, 1024, 576);
  if (!image?.naturalWidth || !image.naturalHeight) return;

  const scale = Math.min(1024 / image.naturalWidth, 576 / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.drawImage(image, (1024 - width) / 2, (576 - height) / 2, width, height);
}

function drawContainedImage(context: CanvasRenderingContext2D, image: HTMLImageElement | undefined, x: number, y: number, width: number, height: number, label: string) {
  context.fillStyle = "#17231e";
  context.fillRect(x, y, width, height);
  context.strokeStyle = "rgba(218, 183, 124, .34)";
  context.lineWidth = 1;
  context.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);

  if (!image?.naturalWidth || !image.naturalHeight) {
    context.fillStyle = "#9bc7a8";
    context.font = "700 12px Arial, sans-serif";
    context.textAlign = "center";
    context.fillText(label, x + width / 2, y + height / 2);
    context.textAlign = "left";
    return;
  }

  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const imageWidth = image.naturalWidth * scale;
  const imageHeight = image.naturalHeight * scale;
  context.drawImage(image, x + (width - imageWidth) / 2, y + (height - imageHeight) / 2, imageWidth, imageHeight);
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

function drawPortfolioScreen(context: CanvasRenderingContext2D, props: ScreenProps, playlist: ScreenPage[], time: number, brightness: number, portrait: HTMLImageElement | null, assets: TvScreenAssets) {
  context.fillStyle = "#020504";
  context.fillRect(0, 0, 1024, 576);
  if (!props.powered && brightness < 0.01) return;
  context.save();
  context.globalAlpha = brightness;
  const slotDuration = SCREEN_PAGE_DURATION + SECTION_GAP_DURATION;
  const cycleDuration = WALLPAPER_DURATION + playlist.length * slotDuration;
  const cycleTime = time % cycleDuration;

  if (cycleTime < WALLPAPER_DURATION) {
    drawWallpaper(context, portrait);
    context.restore();
    return;
  }

  const sequenceTime = cycleTime - WALLPAPER_DURATION;
  const slotIndex = Math.floor(sequenceTime / slotDuration);
  const slotTime = sequenceTime % slotDuration;
  if (slotTime >= SCREEN_PAGE_DURATION) {
    context.restore();
    return;
  }

  const screenPage = playlist[slotIndex] ?? playlist[0];
  const channel = screenPage.channel;
  const page = screenPage.page;
  const pages = pageCount(props.data, channel);
  drawTopBar(context, channel, page, pages, time);

  if (channel === "about") {
    drawTitle(context, props.data.about.title || "About", props.data.about.eyebrow);
    context.fillStyle = "rgba(239, 236, 220, .83)";
    context.font = "400 17px Arial, sans-serif";
    wrapText(context, props.data.about.body, 52, 225, portrait ? 565 : 910, 23, 10);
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
  } else if (channel === "skills") {
    const skills = getSkills(props.data).slice(page * 12, page * 12 + 12);
    drawTitle(context, "Skills & technologies", "Configured skills from the portfolio");
    if (!skills.length) {
      drawRecord(context, "No skills listed", "", "No technology tags or experience tools are currently published.", 240, "#82bfa0");
    } else {
      skills.forEach((skill, index) => {
        const column = index % 3;
        const row = Math.floor(index / 3);
        const x = 48 + column * 310;
        const y = 211 + row * 72;
        context.fillStyle = "rgba(142, 194, 158, .09)";
        context.strokeStyle = "rgba(161, 206, 167, .28)";
        context.beginPath();
        context.roundRect(x, y, 292, 58, 9);
        context.fill();
        context.stroke();
        context.fillStyle = index % 2 ? "#d8ae79" : "#92c9a4";
        context.beginPath();
        context.arc(x + 27, y + 29, 15, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = "#14221b";
        context.font = "700 10px Arial, sans-serif";
        context.textAlign = "center";
        context.fillText(skill.slice(0, 2).toUpperCase(), x + 27, y + 33);
        context.textAlign = "left";
        context.fillStyle = "#e6eadb";
        context.font = "600 18px Arial, sans-serif";
        wrapText(context, skill, x + 53, y + 35, 223, 21, 1);
      });
    }
  } else if (channel === "projects") {
    drawTitle(context, "Selected projects", "Live repositories from GitHub");
    const project = props.data.projects[page];
    if (!project) {
      drawRecord(context, "No featured projects", "", "There are no public projects marked for this portfolio yet.", 244, "#82bfa0");
    } else {
      const top = 207;
      drawContainedImage(context, assets.projects.get(project.id), 48, top, 420, 272, "PROJECT PREVIEW");
      context.fillStyle = "#92c9a4";
      context.font = "700 11px Arial, sans-serif";
      context.letterSpacing = "1.5px";
      context.fillText(`REPOSITORY  ${String(page + 1).padStart(2, "0")}`, 508, top + 18);
      context.letterSpacing = "0px";
      context.fillStyle = "#efecdf";
      context.font = "600 29px Arial, sans-serif";
      wrapText(context, project.name, 508, top + 62, 460, 36, 2);
      context.fillStyle = "#d8ae79";
      context.font = "600 14px Arial, sans-serif";
      context.fillText(project.language || "Project", 508, top + 112);
      context.fillStyle = "rgba(235,234,220,.8)";
      context.font = "400 15px Arial, sans-serif";
      wrapText(context, project.description || project.topics.join(" · ") || "Public GitHub repository", 508, top + 148, 460, 22, 5);
      if (project.topics.length) {
        context.fillStyle = "rgba(146,201,164,.12)";
        context.beginPath();
        context.roundRect(508, top + 252, 460, 1, 0.5);
        context.fill();
        context.fillStyle = "rgba(168,213,179,.8)";
        context.font = "600 11px Arial, sans-serif";
        wrapText(context, project.topics.slice(0, 5).join("   /   "), 508, top + 271, 460, 16, 1);
      }
      context.fillStyle = "rgba(233,236,222,.55)";
      context.font = "500 12px Arial, sans-serif";
      context.fillText(`${project.stargazers_count} stars`, 508, 527);
    }
  } else if (channel === "experience") {
    drawTitle(context, "Experience", "Published professional roles");
    const item = props.data.experience[page];
    if (!item) {
      drawRecord(context, "No experience listed", "", "No work history is currently published.", 244, "#82bfa0");
    } else {
      context.fillStyle = "#92c9a4";
      context.font = "700 11px Arial, sans-serif";
      context.letterSpacing = "1.5px";
      context.fillText(`ROLE  ${String(page + 1).padStart(2, "0")}`, 50, 220);
      context.letterSpacing = "0px";
      context.fillStyle = "#efecdf";
      context.font = "600 31px Arial, sans-serif";
      wrapText(context, item.role, 50, 266, 900, 37, 2);
      context.fillStyle = "#d8ae79";
      context.font = "600 19px Arial, sans-serif";
      wrapText(context, item.company, 50, 307, 900, 25, 1);
      context.fillStyle = "rgba(168,213,179,.13)";
      context.beginPath();
      context.roundRect(50, 326, 924, 1, 0.5);
      context.fill();
      context.fillStyle = "rgba(233,236,222,.65)";
      context.font = "600 13px Arial, sans-serif";
      context.fillText([item.period, item.location].filter(Boolean).join("   /   "), 50, 353);
      context.fillStyle = "rgba(239,236,220,.82)";
      context.font = "400 16px Arial, sans-serif";
      wrapText(context, item.description, 50, 393, 910, 23, item.technologies?.length ? 5 : 6);
      if (item.technologies?.length) {
        context.fillStyle = "#92c9a4";
        context.font = "700 10px Arial, sans-serif";
        context.letterSpacing = "1.2px";
        context.fillText("TOOLS", 50, 531);
        context.letterSpacing = "0px";
        context.fillStyle = "rgba(233,236,222,.78)";
        context.font = "600 12px Arial, sans-serif";
        wrapText(context, item.technologies.join("   /   "), 104, 531, 850, 16, 1);
      }
    }
  } else if (channel === "certificates") {
    drawTitle(context, "Certificates", "Credentials and achievements");
    const item = props.data.certificates[page];
    if (!item) {
      drawRecord(context, "No certificates listed", "", "No certificates are currently published.", 244, "#82bfa0");
    } else {
      drawContainedImage(context, assets.certificates.get(item.id), 48, 207, 450, 286, "CERTIFICATE IMAGE");
      context.fillStyle = "#92c9a4";
      context.font = "700 11px Arial, sans-serif";
      context.letterSpacing = "1.5px";
      context.fillText(`CREDENTIAL  ${String(page + 1).padStart(2, "0")}`, 532, 224);
      context.letterSpacing = "0px";
      context.fillStyle = "#efecdf";
      context.font = "600 27px Arial, sans-serif";
      wrapText(context, item.title || "Certificate", 532, 271, 440, 34, 2);
      context.fillStyle = "#d8ae79";
      context.font = "600 16px Arial, sans-serif";
      wrapText(context, item.issuer || "Credential", 532, 326, 440, 21, 1);
      context.fillStyle = "rgba(233,236,222,.64)";
      context.font = "500 13px Arial, sans-serif";
      context.fillText(item.date || "", 532, 353);
      context.fillStyle = "rgba(239,236,220,.78)";
      context.font = "400 14px Arial, sans-serif";
      wrapText(context, item.description || "Verified learning milestone", 532, 389, 440, 20, 4);
      if (item.credentialId) {
        context.fillStyle = "#92c9a4";
        context.font = "700 10px Arial, sans-serif";
        context.letterSpacing = "1px";
        context.fillText("CREDENTIAL ID", 532, 487);
        context.letterSpacing = "0px";
        context.fillStyle = "rgba(233,236,222,.68)";
        context.font = "500 12px Arial, sans-serif";
        wrapText(context, item.credentialId, 532, 511, 440, 16, 2);
      }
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
  const { gl } = useThree();
  const canvas = useMemo(() => {
    const element = document.createElement("canvas");
    element.width = 1536;
    element.height = 864;
    return element;
  }, []);
  const texture = useMemo(() => {
    const value = new THREE.CanvasTexture(canvas);
    value.colorSpace = THREE.SRGBColorSpace;
    value.minFilter = THREE.LinearFilter;
    value.magFilter = THREE.LinearFilter;
    value.generateMipmaps = false;
    value.anisotropy = Math.min(gl.capabilities.getMaxAnisotropy(), 8);
    return value;
  }, [canvas, gl]);
  const [portrait, setPortrait] = useState<HTMLImageElement | null>(null);
  const assets = useRef<TvScreenAssets>({ projects: new Map(), certificates: new Map() });
  const playlist = useMemo(
    () => channels.flatMap(({ id }) => Array.from({ length: pageCount(props.data, id) }, (_, page) => ({ channel: id, page }))),
    [props.data],
  );
  const heroImageUrl = props.data.portfolio?.heroImageUrl?.trim() || "/assets/profile/1796051830594-1000106376.jpg";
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
    props.data.certificates.forEach((certificate) => {
      const fallbackUrl = certificate.credentialUrl
        ? `https://image.thum.io/get/width/1200/crop/900/noanimate/${certificate.credentialUrl}`
        : undefined;
      loadImage(`certificate:${certificate.id}`, certificate.imageUrl || fallbackUrl || "", fallbackUrl);
    });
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
    context.setTransform(canvas.width / 1024, 0, 0, canvas.height / 576, 0, 0);
    drawPortfolioScreen(context, props, playlist, elapsed.current, brightness.current, portrait, assets.current);
    texture.needsUpdate = true;
  });

  return (
    <mesh position={[0, 1.8, 0.047]}>
      <planeGeometry args={[2.39, 1.345]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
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
    camera.position.set(0, portraitViewport ? 1.75 : 1.4, portraitViewport ? 7.6 : 4.2);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = portraitViewport ? 46 : 45;
      camera.updateProjectionMatrix();
    }
  }, [camera, size.height, size.width]);
  return null;
}

function SceneContent({
  screen,
  models,
  lampEnabled,
}: {
  screen: ScreenProps;
  models: ModelAvailability;
  lampEnabled: boolean;
}) {
  const { size, gl, invalidate } = useThree();
  const portraitViewport = size.width < 620 || size.width < size.height;
  const sceneRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<OrbitControlsInstance>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const visibleRef = useRef(true);
  const motionEnabledRef = useRef(true);

  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    motionEnabledRef.current = !motionPreference.matches;
    const updateMotion = (event: MediaQueryListEvent) => {
      motionEnabledRef.current = !event.matches;
      invalidate();
    };
    const updatePointer = (event: PointerEvent) => {
      pointerRef.current.x = (event.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.y = (event.clientY / window.innerHeight - 0.5) * 2;
    };
    const stage = gl.domElement.parentElement;
    const observer = stage && typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => {
          visibleRef.current = entry.isIntersecting;
          if (entry.isIntersecting) invalidate();
        })
      : null;
    if (stage && observer) observer.observe(stage);
    window.addEventListener("pointermove", updatePointer, { passive: true });
    motionPreference.addEventListener("change", updateMotion);
    return () => {
      window.removeEventListener("pointermove", updatePointer);
      motionPreference.removeEventListener("change", updateMotion);
      observer?.disconnect();
    };
  }, [gl, invalidate]);

  useFrame((state, delta) => {
    if (!sceneRef.current || !visibleRef.current) return;
    const idleTurn = motionEnabledRef.current ? Math.sin(state.clock.elapsedTime * 0.18) * 0.18 : 0;
    const pointerTurn = motionEnabledRef.current ? pointerRef.current.x * 0.22 : 0;
    const damping = 1 - Math.exp(-3.2 * Math.min(delta, 0.05));
    sceneRef.current.rotation.y += (idleTurn + pointerTurn - sceneRef.current.rotation.y) * damping;
    const pointerTilt = motionEnabledRef.current ? -pointerRef.current.y * 0.035 : 0;
    sceneRef.current.rotation.x += (pointerTilt - sceneRef.current.rotation.x) * damping;
    invalidate();
  });

  return (
    <>
      <ResponsiveCamera />
      <RoomLighting lampEnabled={lampEnabled} />
      <group ref={sceneRef} position={[0, 0, 0]}>
        <RoomArchitecture hasModel={models.room} />
        <MediaConsole />
        <Television screen={screen} />
      </group>
      <ContactShadows position={[0, 0.014, 0]} opacity={0.44} scale={7} blur={2.5} far={3.2} color="#100d0b" />
            <OrbitControls ref={controlsRef} target={[0, 1.25, 0]} enableDamping dampingFactor={0.075} enablePan={false} enableZoom minPolarAngle={0.35} maxPolarAngle={Math.PI / 2 - 0.05} minAzimuthAngle={-Infinity} maxAzimuthAngle={Infinity} minDistance={portraitViewport ? 2 : 1.7} maxDistance={portraitViewport ? 9.5 : 8} />
    </>
  );
}

export default function InteractiveTvRuntime({ about, experience, certificates, projects, portfolio }: TvPortfolioData) {
  const models = useModelAvailability();
  const channel: TvChannel = "about";
  const page = 0;
  const powered = true;
  const volume = 34;
  const muted = false;
  const volumeVisible = false;
  const lampEnabled = true;
  const data = useMemo(() => ({ about, experience, certificates, projects, portfolio }), [about, experience, certificates, projects, portfolio]);
  const stageRef = useRef<HTMLDivElement>(null);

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
  const screen: ScreenProps = { data, channel, page, powered, volume, muted, volumeVisible };

  return (
    <div ref={stageRef} className="smart-tv-stage">
      <Canvas shadows frameloop="demand" camera={{ position: [0, 1.4, 4.2], fov: 45 }} dpr={[1, 1.75]} gl={{ antialias: true, powerPreference: "high-performance" }}>
        <SceneContent screen={screen} models={models} lampEnabled={lampEnabled} />
      </Canvas>
      <a className="tv-scroll-cue" href="#about" aria-label="Scroll to About section">
        <span>Explore portfolio</span>
        <span className="tv-scroll-cue-icon" aria-hidden="true"><ArrowDown size={16} /></span>
      </a>
    </div>
  );
}
