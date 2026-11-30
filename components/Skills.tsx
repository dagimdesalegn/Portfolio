"use client";

const skillIcons: Record<string, string> = {
  "c": "c/c-original.svg", "c++": "cplusplus/cplusplus-original.svg", "c#": "csharp/csharp-original.svg",
  "css": "css3/css3-original.svg", "css3": "css3/css3-original.svg", "docker": "docker/docker-original.svg",
  "express": "express/express-original.svg", "figma": "figma/figma-original.svg", "firebase": "firebase/firebase-plain.svg",
  "git": "git/git-original.svg", "github": "github/github-original.svg", "go": "go/go-original.svg",
  "html": "html5/html5-original.svg", "html5": "html5/html5-original.svg", "java": "java/java-original.svg",
  "javascript": "javascript/javascript-original.svg", "js": "javascript/javascript-original.svg", "laravel": "laravel/laravel-original.svg",
  "mongodb": "mongodb/mongodb-original.svg", "mysql": "mysql/mysql-original.svg", "next.js": "nextjs/nextjs-original.svg",
  "nextjs": "nextjs/nextjs-original.svg", "node.js": "nodejs/nodejs-original.svg", "nodejs": "nodejs/nodejs-original.svg",
  "php": "php/php-original.svg", "postgresql": "postgresql/postgresql-original.svg", "python": "python/python-original.svg",
  "react": "react/react-original.svg", "rust": "rust/rust-original.svg", "supabase": "supabase/supabase-original.svg",
  "tailwind css": "tailwindcss/tailwindcss-original.svg", "tailwindcss": "tailwindcss/tailwindcss-original.svg",
  "three.js": "threejs/threejs-original.svg", "threejs": "threejs/threejs-original.svg", "typescript": "typescript/typescript-original.svg",
  "ts": "typescript/typescript-original.svg", "vite": "vite/vite-original.svg", "vue": "vuejs/vuejs-original.svg",
  "vue.js": "vuejs/vuejs-original.svg", "wordpress": "wordpress/wordpress-original.svg",
};

function getSkillIcon(skill: string) {
  const path = skillIcons[skill.trim().toLowerCase()];
  return path ? `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${path}` : null;
}

export default function Skills({ skills }: { skills: string[] }) {
  return (
    <section id="skills" className="site-section site-section-skills skills-section-clean">
      <div className="mx-auto max-w-6xl px-5 sm:px-7">
        <header className="mx-auto max-w-2xl text-center skills-grid-header">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-terracotta">Global toolkit</p>
          <h2 className="mt-2 font-heading text-3xl font-bold text-adwa-green sm:text-4xl">Skills &amp; technologies</h2>
          <p className="mt-3 text-sm leading-7 text-foreground/65">A practical toolkit I use to build fast, modern digital experiences.</p>
        </header>

        {skills.length ? (
          <div className="skills-grid" aria-label="Skills and technologies">
            {skills.map((skill, index) => {
              const icon = getSkillIcon(skill);
              return (
                <article className="skill-grid-card" key={`${skill}-${index}`} style={{ ["--skill-delay" as string]: `${(index % 10) * 70}ms` }}>
                  <div className="skill-grid-icon" aria-hidden="true">
                    {icon ? <img src={icon} alt="" loading="lazy" /> : <span>{skill.slice(0, 2).toUpperCase()}</span>}
                  </div>
                  <div className="skill-grid-copy">
                    <h3>{skill}</h3>
                    <span>Technology</span>
                  </div>
                  <span className="skill-grid-dot" aria-hidden="true" />
                </article>
              );
            })}
          </div>
        ) : (
          <div className="skills-globe-empty">No skills have been added yet.</div>
        )}
      </div>
    </section>
  );
}
