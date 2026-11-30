"use client";

import { Menu, X } from "lucide-react";
import { Award, BriefcaseBusiness, Code2, FolderGit2, House, MessageCircle, UserRound } from "lucide-react";
import { useEffect, useState } from "react";

const links = [
  { href: "#top", label: "Home", icon: House },
  { href: "#about", label: "About", icon: UserRound },
  { href: "#skills", label: "Skills", icon: Code2 },
  { href: "#projects", label: "Projects", icon: FolderGit2 },
  { href: "#experience", label: "Experience", icon: BriefcaseBusiness },
  { href: "#certificates", label: "Certificates", icon: Award },
  { href: "#contact", label: "Contact", icon: MessageCircle },
];

export default function Navbar() {
  const [active, setActive] = useState("#top");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const sections = links.map(({ href }) => document.querySelector(href)).filter(Boolean) as HTMLElement[];
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(`#${visible.target.id}`);
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.05, 0.2, 0.5] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  return (
    <aside className={`site-sidebar ${open ? "is-open" : ""}`} aria-label="Portfolio navigation">
      <button type="button" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="portfolio-sidebar-nav" onClick={() => setOpen((value) => !value)} className="site-sidebar-toggle">
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      <nav id="portfolio-sidebar-nav" className="site-sidebar-nav" aria-label="Portfolio sections" aria-hidden={!open}>
        {links.map(({ href, label, icon: Icon }) => (
          <a key={href} href={href} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} className={`site-sidebar-link ${active === href ? "is-active" : ""}`} aria-current={active === href ? "location" : undefined}>
            <Icon size={16} aria-hidden="true" />
            <span>{label}</span>
          </a>
        ))}
      </nav>
    </aside>
  );
}
