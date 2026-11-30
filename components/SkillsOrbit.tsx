"use client";

import { useMemo } from "react";

type OrbitSkill = { name: string; icon: string | null };

const fallbackIcon = (name: string) => name.trim().slice(0, 1).toUpperCase();

function SkillCard({ skill, index }: { skill: OrbitSkill; index: number }) {
  return (
    <article className="skill-planet" style={{ ["--skill-delay" as string]: `${(index % 8) * -0.35}s` }}>
      <span className="skill-planet-orbit" aria-hidden="true" />
      <div className="skill-planet-card">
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
          <span data-fallback={skill.icon ? "true" : undefined} hidden={Boolean(skill.icon)}>{fallbackIcon(skill.name)}</span>
        </span>
        <span className="skill-planet-name">{skill.name}</span>
        <span className="skill-planet-status" aria-hidden="true">● ACTIVE</span>
      </div>
    </article>
  );
}

export default function SkillsOrbit({ skills, reducedMotion }: { skills: OrbitSkill[]; reducedMotion: boolean }) {
  const cards = useMemo(() => skills.map((skill, index) => ({ ...skill, index })), [skills]);
  const midpoint = Math.ceil(cards.length / 2);
  const topSkills = cards.slice(0, midpoint);
  const bottomSkills = cards.slice(midpoint);

  return (
    <div className={`skill-galaxy ${reducedMotion ? "is-reduced-motion" : ""}`} aria-label="Interactive skills constellation">
      <div className="skill-galaxy-skill-row skill-galaxy-skill-row-top">
        {topSkills.map((skill) => <SkillCard key={`${skill.name}-${skill.index}`} skill={skill} index={skill.index} />)}
      </div>

      <div className="skill-galaxy-core" aria-hidden="true">
        <div className="skill-galaxy-earth">
          <img src="/assets/earth-blue-marble.jpg" alt="" />
          <span />
        </div>
        <div className="skill-galaxy-core-label">GLOBAL TOOLKIT</div>
      </div>

      <div className="skill-galaxy-orbit skill-galaxy-orbit-a" aria-hidden="true" />
      <div className="skill-galaxy-orbit skill-galaxy-orbit-b" aria-hidden="true" />
      <div className="skill-galaxy-orbit skill-galaxy-orbit-c" aria-hidden="true" />

      <div className="skill-galaxy-skill-row skill-galaxy-skill-row-bottom">
        {bottomSkills.map((skill) => <SkillCard key={`${skill.name}-${skill.index}`} skill={skill} index={skill.index} />)}
      </div>

      {!reducedMotion && <span className="skill-galaxy-motion-label">ROTATING TECHNOLOGY CONSTELLATION</span>}
    </div>
  );
}
