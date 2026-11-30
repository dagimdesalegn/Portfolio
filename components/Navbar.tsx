"use client";

import Image from "next/image";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

const links = [
  { href: "#about", label: "About" },
  { href: "#skills", label: "Skills" },
  { href: "#projects", label: "Projects" },
  { href: "#experience", label: "Experience" },
  { href: "#certificates", label: "Certificates" },
  { href: "#contact", label: "Contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("#projects");
  const [open, setOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const top = window.scrollY;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(top > 24);
      setScrollProgress(total > 0 ? Math.min(1, Math.max(0, top / total)) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    const sections = links.map(({ href }) => document.querySelector(href)).filter(Boolean) as HTMLElement[];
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

  const closeMenu = () => setOpen(false);

  return (
    <header className={`site-navbar fixed inset-x-0 top-0 z-50 border-b backdrop-blur-xl transition-colors ${scrolled ? "is-scrolled" : ""}`}>
      <div className="absolute left-0 top-0 h-[2px] origin-left bg-habesha-gold" style={{ width: `${scrollProgress * 100}%` }} />
      <nav className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-5 px-4 sm:px-6">
        <a href="#top" onClick={closeMenu} className="group flex shrink-0 items-center gap-3" aria-label="Dagim Desalegn home">
          <span className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg border border-habesha-gold/65 bg-adwa-green shadow-tibeb sm:h-10 sm:w-10 sm:rounded-xl">
            <Image src="/profile.jpg" alt="Dagim Desalegn" fill className="object-cover" sizes="40px" />
          </span>
          <span className="min-w-0 leading-tight">
            <span className={`site-brand-name block whitespace-nowrap font-heading text-xs font-extrabold tracking-tight sm:text-sm ${scrolled ? "text-adwa-green" : "text-white"}`}>Dagim Desalegn</span>
            <span className={`site-brand-role mt-0.5 block whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.08em] sm:text-[10px] ${scrolled ? "text-adwa-green/80" : "text-white/90"}`}>Full-Stack Developer</span>
          </span>
        </a>

        <div className="hidden items-center gap-2 md:ml-auto md:flex">
          {links.map((link) => {
            const isActive = active === link.href;
            return (
              <a key={link.href} href={link.href} className={`site-nav-link ${isActive ? "is-active" : ""}`}>
                {link.label}
              </a>
            );
          })}
        </div>

        <button type="button" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} onClick={() => setOpen((value) => !value)} className="site-nav-toggle grid h-10 w-10 shrink-0 place-items-center rounded-xl border md:hidden">
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {open && (
        <div className="site-mobile-nav mobile-nav-enter border-t border-habesha-gold/25 px-5 py-5 shadow-xl md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-2">
            {links.map((link) => (
              <a key={link.href} href={link.href} onClick={closeMenu} className={`site-mobile-nav-link rounded-xl border px-4 py-3 text-sm font-bold transition ${active === link.href ? "is-active" : ""}`}>
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
