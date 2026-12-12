"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ArrowUpRight, Github, Instagram, Linkedin, Moon, Send, Sun, Twitter, Volume2, VolumeX } from "lucide-react";
import type { Certificate, Experience } from "@/lib/content";
import type { GithubProject } from "@/lib/github";

const RoomScene = dynamic(() => import("@/components/RoomScene"), { ssr: false });

const channels = [
  { name: "About", number: "01", href: "/assets/certificates/cv.pdf", focus: "chair" },
  { name: "Skills", number: "02", href: "https://github.com/dagimdesalegn", focus: "tv" },
  { name: "Projects", number: "03", href: "https://github.com/dagimdesalegn?tab=repositories", focus: "tv" },
  { name: "Experience", number: "04", href: "https://www.linkedin.com/in/dagimdesu/", focus: "dish" },
  { name: "Certificates", number: "05", href: "#resume", focus: "tv" },
  { name: "Contact", number: "06", href: "https://www.linkedin.com/in/dagimdesu/", focus: "tv" },
] as const;

type ChannelName = (typeof channels)[number]["name"];
type RoomHeroProps = {
  portfolio?: { heroImageUrl?: string; cvUrl?: string };
  about: { eyebrow: string; title: string; body: string };
  experience: Experience[];
  certificates: Certificate[];
  projects: GithubProject[];
};

function playTone(contextRef: { current: AudioContext | null }, kind: "click" | "static" | "servo") {
  const AudioContextType = window.AudioContext;
  if (!AudioContextType) return;
  const context = contextRef.current ?? new AudioContextType();
  contextRef.current = context;
  if (context.state === "suspended") void context.resume();

  const now = context.currentTime;
  if (kind === "static") {
    const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.16), context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) data[index] = (Math.random() * 2 - 1) * 0.14;
    const noise = context.createBufferSource();
    const gain = context.createGain();
    noise.buffer = buffer;
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    noise.connect(gain).connect(context.destination);
    noise.start(now);
    return;
  }

  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = kind === "servo" ? "sawtooth" : "triangle";
  oscillator.frequency.setValueAtTime(kind === "servo" ? 110 : 720, now);
  oscillator.frequency.exponentialRampToValueAtTime(kind === "servo" ? 190 : 420, now + (kind === "servo" ? 0.42 : 0.035));
  gain.gain.setValueAtTime(kind === "servo" ? 0.025 : 0.045, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + (kind === "servo" ? 0.45 : 0.055));
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + (kind === "servo" ? 0.46 : 0.06));
}

export default function RoomHero({ about, experience, certificates, projects, portfolio }: RoomHeroProps) {
  const [channel, setChannel] = useState<ChannelName>("About");
  const [hoveredChannel, setHoveredChannel] = useState<ChannelName | null>(null);
  const [mode, setMode] = useState<"night" | "day">("night");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [sceneUnavailable, setSceneUnavailable] = useState(false);
  const [rebooting, setRebooting] = useState(false);
  const [rebootKey, setRebootKey] = useState(0);
  const [signal, setSignal] = useState(0);
  const [gyro, setGyro] = useState({ x: 0, y: 0 });
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [staticBurst, setStaticBurst] = useState(false);
  const audioContext = useRef<AudioContext | null>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const powerPresses = useRef<number[]>([]);
  const rebootTimer = useRef<number | null>(null);
  const staticTimer = useRef<number | null>(null);
  const gyroListener = useRef<((event: DeviceOrientationEvent) => void) | null>(null);
  const selectChannelRef = useRef<(next: ChannelName) => void>(() => undefined);

  useEffect(() => {
    const storedMode = localStorage.getItem("room-mode");
    const initialMode = storedMode === "day" ? "day" : "night";
    setMode(initialMode);
    document.documentElement.dataset.roomMode = initialMode;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(motionPreference.matches);
    const updateMotion = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    motionPreference.addEventListener("change", updateMotion);
    return () => {
      motionPreference.removeEventListener("change", updateMotion);
      if (rebootTimer.current) clearTimeout(rebootTimer.current);
      if (staticTimer.current) clearTimeout(staticTimer.current);
      if (gyroListener.current) window.removeEventListener("deviceorientation", gyroListener.current);
      void audioContext.current?.close();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName ?? "")) return;
      const index = Number(event.key) - 1;
      if (index >= 0 && index < channels.length) {
        event.preventDefault();
        selectChannelRef.current(channels[index].name);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.roomMode = mode;
    localStorage.setItem("room-mode", mode);
  }, [mode]);

  const selectChannel = (next: ChannelName) => {
    setChannel(next);
    setHoveredChannel(next);
    setSignal(0);
    setStaticBurst(true);
    if (staticTimer.current) clearTimeout(staticTimer.current);
    staticTimer.current = window.setTimeout(() => setStaticBurst(false), 400);
    if (soundEnabled) playTone(audioContext, "static");
    if (next === "Experience") {
      if (soundEnabled) playTone(audioContext, "servo");
      window.setTimeout(() => setSignal(100), 700);
    }
  };
  selectChannelRef.current = selectChannel;

  const pressPower = () => {
    if (soundEnabled) playTone(audioContext, "click");
    const now = Date.now();
    powerPresses.current = [...powerPresses.current, now].filter((time) => now - time < 1800);
    if (powerPresses.current.length >= 3) {
      powerPresses.current = [];
      setRebooting(true);
      setRebootKey((value) => value + 1);
      if (rebootTimer.current) clearTimeout(rebootTimer.current);
      rebootTimer.current = window.setTimeout(() => setRebooting(false), 900);
    }
  };

  const enableGyro = async () => {
    if (gyroListener.current) {
      window.removeEventListener("deviceorientation", gyroListener.current);
      gyroListener.current = null;
      setGyroEnabled(false);
      setGyro({ x: 0, y: 0 });
      return;
    }
    if (!("DeviceOrientationEvent" in window)) return;
    const Orientation = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    if (Orientation.requestPermission && (await Orientation.requestPermission()) !== "granted") return;
    const listener = (event: DeviceOrientationEvent) => {
      setGyro({ x: Math.max(-1, Math.min(1, (event.gamma ?? 0) / 35)), y: Math.max(-1, Math.min(1, (event.beta ?? 0) / 45)) });
    };
    gyroListener.current = listener;
    setGyroEnabled(true);
    window.addEventListener("deviceorientation", listener, { passive: true });
  };

  const selected = channels.find((item) => item.name === channel) ?? channels[0];
  const aboutParagraphs = about.body.split(/\r?\n\s*\r?\n/).filter(Boolean);
  const screenAction = channel === "About"
    ? "Download CV"
    : channel === "Experience" || channel === "Contact"
      ? "Connect on LinkedIn"
      : channel === "Certificates" && certificates.some((item) => item.credentialUrl)
        ? "View credential"
        : channel === "Skills" || channel === "Projects"
          ? "Explore on GitHub"
          : "View resume";
  const screenHref = channel === "About"
    ? portfolio?.cvUrl?.trim() || selected.href
    : channel === "Certificates"
      ? certificates.find((item) => item.credentialUrl)?.credentialUrl || selected.href
      : selected.href;
  const screenExternal = screenHref.startsWith("http");

  return (
    <section id="top" className={`room-hero relative isolate min-h-[760px] overflow-hidden text-[#f4e4cc] ${mode === "day" ? "room-hero-day" : ""}`}>
      <div className="room-atmosphere" aria-hidden="true" />
      {!reducedMotion && !sceneUnavailable ? (
        <RoomScene channel={channel} hoveredChannel={hoveredChannel} mode={mode} gyro={gyro} rebootKey={rebootKey} screenRef={screenRef} onUnavailable={() => setSceneUnavailable(true)} />
      ) : (
        <div className="room-static-fallback" aria-hidden="true">
          <Image src={portfolio?.heroImageUrl || "/assets/profile/1796051830594-1000106376.jpg"} alt="" fill priority sizes="100vw" className="object-cover" />
        </div>
      )}

      <div className="room-topline">
        <a className="room-skip" href="#resume">Skip 3D <ArrowUpRight size={13} /></a>
        <button className="room-icon-control" type="button" onClick={() => setMode(mode === "night" ? "day" : "night")} aria-label={`Switch to ${mode === "night" ? "day" : "night"} mode`} title={`Switch to ${mode === "night" ? "day" : "night"} mode`}>
          {mode === "night" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      <div className="room-profile-orbit" aria-label="Dagim Desalegn portrait">
        <div className="room-profile-ring" aria-hidden="true"><span /><span /></div>
        <div className="room-profile-image">
          <Image src={portfolio?.heroImageUrl || "/assets/profile/1796051830594-1000106376.jpg"} alt="Dagim Desalegn" fill priority sizes="(max-width: 640px) 112px, 168px" />
        </div>
        <p>Based in Ethiopia</p>
      </div>

      <div className="room-copy">
        <p className="room-eyebrow"><span /> A little room of my own</p>
        <h1>Dagim<br />Desalegn<span>.</span></h1>
        <p className="room-role">Full-Stack Developer <i /> Ethiopia</p>
        <p className="room-intro">Thoughtful digital experiences, built with care and a little curiosity.</p>
        <div className="room-links">
          <a className="room-cv" href={portfolio?.cvUrl || "/assets/certificates/cv.pdf"} download="cv.pdf"><ArrowDownToLine size={15} /> Download CV</a>
          <a href="https://github.com/dagimdesalegn" aria-label="GitHub" target="_blank" rel="noreferrer"><Github size={16} /></a>
          <a href="https://www.linkedin.com/in/dagimdesu/" aria-label="LinkedIn" target="_blank" rel="noreferrer"><Linkedin size={16} /></a>
          <a href="https://x.com/dagim__desalegn/" aria-label="X" target="_blank" rel="noreferrer"><Twitter size={15} /></a>
          <a href="https://t.me/dagimdesalegn" aria-label="Telegram" target="_blank" rel="noreferrer"><Send size={15} /></a>
          <a href="https://www.instagram.com/dagiiyo/" aria-label="Instagram" target="_blank" rel="noreferrer"><Instagram size={16} /></a>
        </div>
      </div>

      <div ref={screenRef} className={`room-tv-overlay ${rebooting ? "room-tv-reboot" : ""} ${staticBurst ? "room-channel-zap" : ""}`} aria-live="polite" aria-atomic="true">
        <div className="room-tv-meta"><span>ON AIR</span><span>CH {selected.number}</span></div>
        <p className="room-tv-kicker">Dagim Desalegn / {selected.name}</p>
        <h2>{channel === "Experience" ? "Signal acquired" : channel === "About" ? about.title : selected.name}</h2>
        <p className="room-tv-copy">{channel === "About" ? aboutParagraphs[0] : channel === "Skills" ? "Computer Science graduate building useful, reliable web products with modern frontend and backend tools." : channel === "Projects" ? `${projects.length ? `${projects.length} selected projects` : "Selected projects"} from GitHub, including work built for real people and practical needs.` : channel === "Experience" ? `${experience.length} professional ${experience.length === 1 ? "role" : "roles"} acquired.` : channel === "Certificates" ? `${certificates.length} certificates and milestones in technology and computer science.` : "Let's make something useful together."}</p>
        {channel === "Experience" && <div className="room-signal" aria-label={`Satellite signal ${signal}%`}><span style={{ width: `${signal}%` }} /></div>}
        <a className="room-tv-link" href={screenHref} target={screenExternal ? "_blank" : undefined} rel={screenExternal ? "noreferrer" : undefined} download={channel === "About" ? "cv.pdf" : undefined}>{screenAction} <ArrowUpRight size={13} /></a>
        <span className="room-scanlines" aria-hidden="true" />
      </div>

      <div className="room-remote-wrap">
        <div className="room-remote-heading"><span>CHANNEL SELECTOR</span><span>01 - 06</span></div>
        <div className="room-remote" role="group" aria-label="Portfolio channels">
          <button type="button" className="room-power" onClick={pressPower} aria-label="Power, press three times to reboot"><span /> Power</button>
          <div className="room-remote-buttons">
            {channels.map((item, index) => <button key={item.name} type="button" className={channel === item.name ? "is-active" : ""} onPointerEnter={() => { setHoveredChannel(item.name); if (soundEnabled) playTone(audioContext, "click"); }} onPointerLeave={() => setHoveredChannel(null)} onFocus={() => setHoveredChannel(item.name)} onBlur={() => setHoveredChannel(null)} onClick={() => { if (soundEnabled) playTone(audioContext, "click"); selectChannel(item.name); }} aria-pressed={channel === item.name} aria-label={`Channel ${item.number}: ${item.name}`}><small>{index + 1}</small>{item.name}</button>)}
          </div>
        </div>
        <div className="room-control-foot">
          <button type="button" onClick={() => setSoundEnabled((value) => !value)} aria-label={soundEnabled ? "Mute ambient sound" : "Unmute ambient sound"}>{soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}{soundEnabled ? "Sound on" : "Sound off"}</button>
          <button type="button" className="room-gyro" onClick={enableGyro}>{gyroEnabled ? "Disable motion" : "Enable motion"}</button>
          <span>Use keys 1-6</span>
        </div>
      </div>

      <div className="room-caption"><span className="room-live-dot" /> A QUIET PLACE BETWEEN CHANNELS <span>VOL. 01</span></div>
      <div id="resume" className="sr-only" tabIndex={-1} aria-label="Dagim Desalegn resume">
        <h2>Resume: Dagim Desalegn, Full-Stack Developer</h2>
        <p>{about.title}. {about.body}</p>
        <h3>Experience</h3>
        {experience.map((item) => <p key={item.id}>{item.role} at {item.company}, {item.period}. {item.description} {item.location ?? ""}</p>)}
        <h3>Selected projects</h3>
        {projects.map((project) => <p key={project.id}>{project.name}. {project.description ?? ""} {project.language ?? ""}</p>)}
        <h3>Certificates</h3>
        {certificates.map((item) => <p key={item.id}>{item.title}, {item.issuer}, {item.date ?? ""}. {item.description ?? ""}</p>)}
      </div>

      {rebooting && <div className="room-reboot-flash" aria-hidden="true"><span /></div>}
    </section>
  );
}