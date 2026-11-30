import Image from "next/image";
import { Github, Instagram, Linkedin, Send, Twitter } from "lucide-react";

const socials = [
  { label: "GitHub", href: "https://github.com/dagimdesalegn", icon: Github },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/dagimdesu/", icon: Linkedin },
  { label: "Telegram", href: "https://t.me/dagimdesalegn", icon: Send },
  { label: "X", href: "https://x.com/dagim__desalegn/", icon: Twitter },
  { label: "Instagram", href: "https://www.instagram.com/dagiiyo/", icon: Instagram },
];
const navigation = [["Home", "#top"], ["About", "#about"], ["Projects", "#projects"], ["Experience", "#experience"], ["Certificates", "#certificates"], ["Contact", "#contact"]];

export default function Footer() {
  return (
    <footer className="site-footer site-footer-clean">
      <div className="site-footer-inner">
        <div className="footer-main-row">
          <a href="#top" className="site-footer-brand">
            <span className="site-footer-brand-image"><Image src="/profile.jpg" alt="Dagim Desalegn" fill sizes="44px" /></span>
            <span><strong className="site-footer-brand-name">Dagim Desalegn</strong><small className="site-footer-brand-role">Full-Stack Developer</small></span>
          </a>
          <p className="footer-tagline">Building thoughtful, reliable digital experiences with modern technology.</p>
        </div>
        <div className="footer-links-row">
          <nav className="footer-link-group" aria-label="Footer navigation">
            <h3>Navigate</h3>
            {navigation.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <div className="footer-link-group">
            <h3>Connect</h3>
            {socials.map(({ label, href, icon: Icon }) => <a key={label} href={href} target="_blank" rel="noreferrer"><Icon size={15} />{label}</a>)}
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} Dagim Desalegn</p>
          <a href="#top">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}
