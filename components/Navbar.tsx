"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

const links = [
  { href: "#top", label: "Home" },
  { href: "#about", label: "About" },
  { href: "#skills", label: "Skills" },
  { href: "#projects", label: "Projects" },
  { href: "#experience", label: "Experience" },
  { href: "#certificates", label: "Certificates" },
  { href: "#contact", label: "Contact" },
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
        {links.map((link) => (
          <a key={link.href} href={link.href} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} className={`site-sidebar-link ${active === link.href ? "is-active" : ""}`} aria-current={active === link.href ? "location" : undefined}>
            {link.label}
          </a>
        ))}
      </nav>
    </aside>
  );
}
