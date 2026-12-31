"use client";

import { useState } from "react";
import { ArrowUpRight, ExternalLink, Github, GitBranch, Star } from "lucide-react";
import type { GithubProject } from "@/lib/github";

function ProjectPreview({ project }: { project: GithubProject }) {
  const [src, setSrc] = useState(project.screenshot_url);

  return (
    <img
      src={src}
      alt={`${project.name} project preview`}
      loading="lazy"
      onError={() => {
        if (src !== project.fallback_screenshot_url) {
          setSrc(project.fallback_screenshot_url);
        }
      }}
      className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
    />
  );
}

export default function Projects({ projects }: { projects: GithubProject[] }) {
  return (
    <section id="projects" className="site-section site-section-projects relative overflow-hidden py-24 sm:py-28">
      <div className="mx-auto mb-12 flex max-w-6xl flex-col items-center gap-6 px-5 text-center sm:px-7">
        <div className="inline-flex items-center gap-2 rounded-full border border-adwa-green/15 bg-white/65 px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[.18em] text-adwa-green shadow-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,.10)]" />
          Live from GitHub
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-terracotta">Selected work / 01—06</p>
          <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight text-adwa-green sm:text-5xl">Projects<span className="text-terracotta">.</span></h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-foreground/60 sm:text-base">
            A selection of things I’ve built, explored, and shipped. Project details stay in sync with my public GitHub repositories.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-adwa-green/10 bg-white/70 px-3.5 py-2 text-xs font-semibold text-adwa-green">
            <GitBranch size={13} /> {projects.length} {projects.length === 1 ? "repository" : "repositories"}
          </span>
          <a
            href="https://github.com/dagimdesalegn?tab=repositories"
            target="_blank"
            rel="noreferrer"
            className="portfolio-action portfolio-action-secondary inline-flex w-fit items-center gap-2"
          >
            Explore all repositories <Github size={14} /><ArrowUpRight size={13} />
          </a>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="tibeb-grid mx-auto max-w-3xl rounded-2xl border border-habesha-gold/30 bg-white/65 p-8 text-center shadow-tibeb sm:p-12">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-adwa-green text-habesha-gold">
            <Github size={23} />
          </div>
          <h3 className="mt-5 font-heading text-xl font-bold text-adwa-green">Projects are temporarily unavailable</h3>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-7 text-foreground/60">
            GitHub could not return the repository list right now. You can still explore the public projects directly on GitHub.
          </p>
          <a
            href="https://github.com/dagimdesalegn?tab=repositories"
            target="_blank"
            rel="noreferrer"
            className="portfolio-action mt-6 inline-flex items-center gap-2"
          >
            Browse GitHub <ArrowUpRight size={14} />
          </a>
        </div>
      ) : (
        <div className="mx-auto grid max-w-6xl auto-rows-[minmax(250px,auto)] grid-cols-1 gap-5 px-5 md:grid-cols-2 lg:grid-cols-3 sm:px-7">
          {projects.map((project, index) => (
            <article
              key={project.id}
              className={`${index === 0 ? "md:col-span-2" : ""} project-card group relative flex min-h-[360px] flex-col overflow-hidden rounded-2xl border border-habesha-gold/25 bg-white/80 p-4 shadow-[0_14px_44px_rgba(30,58,50,.07)] backdrop-blur transition duration-300 hover:-translate-y-1.5 hover:border-terracotta/45 hover:shadow-[0_26px_72px_rgba(30,58,50,.15)] sm:p-5`}
            >
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-habesha-gold/20 bg-adwa-green/5">
                <ProjectPreview project={project} />
                <div className="absolute inset-0 bg-gradient-to-t from-[#10251e]/65 via-transparent to-transparent opacity-70" />
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#10251e]/80 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[.16em] text-white backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Featured repository
                </span>
                <span className="absolute right-3 top-3 rounded-full border border-white/25 bg-black/35 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.12em] text-white backdrop-blur-md">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <span className="rounded-full bg-adwa-green/8 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[.15em] text-terracotta">
                  {project.language || "Software"}
                </span>
                {project.stargazers_count > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground/50">
                    <Star size={13} className="text-habesha-gold" /> {project.stargazers_count}
                  </span>
                )}
              </div>

              <div className="mt-4">
                <h3 className="font-heading text-2xl font-bold tracking-tight text-adwa-green sm:text-[1.7rem]">{project.name}</h3>
                <p className="mt-2 max-w-2xl text-sm leading-7 text-foreground/60">
                  {project.description || "A software project built with a focus on solving practical problems."}
                </p>
              </div>

              <div className="mt-auto pt-6">
                {project.topics?.filter((topic) => topic.trim().toLowerCase() !== "portfolio-featured").length > 0 && (
                  <div className="mb-5 flex flex-wrap gap-2">
                    {project.topics
                      .filter((topic) => topic.trim().toLowerCase() !== "portfolio-featured")
                      .slice(0, 5)
                      .map((topic) => (
                        <span key={topic} className="rounded-full border border-habesha-gold/30 bg-adwa-green/[.035] px-2.5 py-1 text-[10px] font-bold text-adwa-green/75">
                          {topic}
                        </span>
                      ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  {project.production_url && (
                    <a href={project.production_url} target="_blank" rel="noreferrer" className="portfolio-action inline-flex items-center gap-2">
                      <ExternalLink size={13} /> Live demo
                    </a>
                  )}
                  <a href={project.html_url} target="_blank" rel="noreferrer" className="portfolio-action portfolio-action-secondary inline-flex items-center gap-2">
                    <Github size={13} /> Source code <ArrowUpRight size={12} />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
