import Image from "next/image";
import { Github, Instagram, Linkedin, Send, Twitter } from "lucide-react";

const socials = [
  { label: "GitHub", href: "https://github.com/dagimdesalegn", icon: Github },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/dagimdesu/", icon: Linkedin },
  { label: "Telegram", href: "https://t.me/dagimdesalegn", icon: Send },
  { label: "X", href: "https://x.com/dagim__desalegn/", icon: Twitter },
  { label: "Instagram", href: "https://www.instagram.com/dagiiyo/", icon: Instagram },
];

const navigation = [
  ["Home", "#top"],
  ["About", "#about"],
  ["Projects", "#projects"],
  ["Experience", "#experience"],
  ["Certificates", "#certificates"],
  ["Contact", "#contact"],
];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <a href="#top" className="site-footer-brand">
          <span className="site-footer-brand-image"><Image src="/profile.jpg" alt="" fill sizes="36px" /></span>
          <span><strong className="site-footer-brand-name">Dagim Desalegn</strong><small className="site-footer-brand-role">Full-Stack Developer</small></span>
        </a>
        <nav className="site-footer-nav" aria-label="Footer navigation">
          {navigation.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
        </nav>
        <div className="site-footer-socials" aria-label="Social links">
          {socials.map(({ label, href, icon: Icon }) => (
            <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label}><Icon size={15} /></a>
          ))}
        </div>
        <p className="site-footer-copy">© {new Date().getFullYear()} Dagim Desalegn</p>
      </div>
    </footer>
  );
}
