"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Code2 } from "lucide-react";

const SkillsOrbit = dynamic(() => import("@/components/SkillsOrbit"), { ssr: false });

const skillIcons: Record<string, string> = {
  "c": "c/c-original.svg",
  "c++": "cplusplus/cplusplus-original.svg",
  "c#": "csharp/csharp-original.svg",
  "css": "css3/css3-original.svg",
  "css3": "css3/css3-original.svg",
  "docker": "docker/docker-original.svg",
  "express": "express/express-original.svg",
  "figma": "figma/figma-original.svg",
  "firebase": "firebase/firebase-plain.svg",
  "git": "git/git-original.svg",
  "github": "github/github-original.svg",
  "go": "go/go-original.svg",
  "html": "html5/html5-original.svg",
  "html5": "html5/html5-original.svg",
  "java": "java/java-original.svg",
  "javascript": "javascript/javascript-original.svg",
  "js": "javascript/javascript-original.svg",
  "laravel": "laravel/laravel-original.svg",
  "mongodb": "mongodb/mongodb-original.svg",
  "mysql": "mysql/mysql-original.svg",
  "next.js": "nextjs/nextjs-original.svg",
  "nextjs": "nextjs/nextjs-original.svg",
  "node.js": "nodejs/nodejs-original.svg",
  "nodejs": "nodejs/nodejs-original.svg",
  "php": "php/php-original.svg",
  "postgresql": "postgresql/postgresql-original.svg",
  "python": "python/python-original.svg",
  "react": "react/react-original.svg",
  "rust": "rust/rust-original.svg",
  "supabase": "supabase/supabase-original.svg",
  "tailwind css": "tailwindcss/tailwindcss-original.svg",
  "tailwindcss": "tailwindcss/tailwindcss-original.svg",
  "three.js": "threejs/threejs-original.svg",
  "threejs": "threejs/threejs-original.svg",
  "typescript": "typescript/typescript-original.svg",
  "ts": "typescript/typescript-original.svg",
  "vite": "vite/vite-original.svg",
  "vue": "vuejs/vuejs-original.svg",
  "vue.js": "vuejs/vuejs-original.svg",
  "wordpress": "wordpress/wordpress-original.svg",
};

function getSkillIcon(skill: string) {
  const normalized = skill.trim().toLowerCase();
  const path = skillIcons[normalized];
  return path ? `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${path}` : null;
}

function SkillLogo({ skill }: { skill: string }) {
  const [failed, setFailed] = useState(false);
  const src = getSkillIcon(skill);

  if (!src || failed) return <Code2 aria-hidden="true" size={26} strokeWidth={1.7} />;
  return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} />;
}

export default function Skills({ skills }: { skills: string[] }) {
  const orbitElement = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(motionPreference.matches);
    const updateMotion = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    motionPreference.addEventListener("change", updateMotion);

    const element = orbitElement.current;
    const observer = element && typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "100px" })
      : null;
    if (element && observer) observer.observe(element);
    else setVisible(true);

    return () => {
      motionPreference.removeEventListener("change", updateMotion);
      observer?.disconnect();
    };
  }, []);

  return (
    <section id="skills" className="site-section site-section-skills relative overflow-hidden py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-7">
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">Tools of the trade</p>
          <h2 className="mt-2 font-heading text-3xl font-bold text-adwa-green sm:text-4xl">Skills & technologies</h2>
          <p className="mt-3 text-sm leading-7 text-foreground/65">Technologies used across my projects and experience.</p>
        </header>

        <div ref={orbitElement} className="skills-orbit" aria-hidden="true">
          {visible && <SkillsOrbit reducedMotion={reducedMotion} />}
        </div>

        {skills.length ? (
          <ul className="skills-grid">
            {skills.map((skill) => (
              <li className="skill-tile" key={skill}>
                <span className="skill-logo"><SkillLogo skill={skill} /></span>
                <span className="skill-name">{skill}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 text-center text-sm text-foreground/65">Skills will appear here as technologies are added to projects and experience.</p>
        )}
      </div>
    </section>
  );
}
