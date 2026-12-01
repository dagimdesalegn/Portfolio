"use client";

import {
  Award,
  BriefcaseBusiness,
  Code2,
  FolderGit2,
  House,
  MessageCircle,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navRevealed, setNavRevealed] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.navSurface = "room";
    const sections = links
      .map(({ href }) => document.querySelector(href))
      .filter(Boolean) as HTMLElement[];

    const updateNavVisibility = () => {
      const stage = document.querySelector<HTMLElement>(".smart-tv-stage");
      const revealed = stage
        ? stage.getBoundingClientRect().bottom <= 0
        : window.scrollY > window.innerHeight * 0.8;
      setNavRevealed(revealed);
      if (!revealed) setMobileOpen(false);
    };
    updateNavVisibility();
    window.addEventListener("scroll", updateNavVisibility, { passive: true });
    window.addEventListener("resize", updateNavVisibility);

    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (visible) {
          setActive(`#${visible.target.id}`);
          document.documentElement.dataset.navSurface = visible.target.id === "top" ? "room" : "content";
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.05, 0.2, 0.5] },
    );

    sections.forEach((section) => observer?.observe(section));
    return () => {
      window.removeEventListener("scroll", updateNavVisibility);
      window.removeEventListener("resize", updateNavVisibility);
      observer?.disconnect();
      delete document.documentElement.dataset.navSurface;
    };
  }, []);

  const handleNavClick = () => setMobileOpen(false);

  return (
    <>
      <button
        type="button"
        className={`mobile-nav-toggle ${navRevealed ? "is-revealed" : ""}`}
        aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen((value) => !value)}
      >
        {mobileOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
      </button>

      {mobileOpen && <button type="button" className="mobile-nav-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}

      <aside className={`site-sidebar ${navRevealed ? "is-revealed" : ""} ${mobileOpen && navRevealed ? "is-mobile-open" : ""}`} aria-label="Portfolio navigation">
        <nav className="site-sidebar-nav" aria-label="Portfolio sections">
          {links.map(({ href, label, icon: Icon }) => (
            <a
              key={href}
              href={href}
              onClick={handleNavClick}
              className={`site-sidebar-link ${active === href ? "is-active" : ""}`}
              aria-current={active === href ? "location" : undefined}
              aria-label={label}
            >
              <span className="site-sidebar-icon">
                <Icon size={17} aria-hidden="true" />
              </span>
              <span className="site-sidebar-label">{label}</span>
              <span className="site-sidebar-tooltip" aria-hidden="true">{label}</span>
            </a>
          ))}
        </nav>
      </aside>
    </>
  );
}
