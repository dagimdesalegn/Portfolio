
import { ArrowDownToLine, Sparkles } from "lucide-react";
import { FaGithub, FaInstagram, FaLinkedinIn, FaTelegram } from "react-icons/fa6";
import { FaXTwitter } from "react-icons/fa6";

export default function About({
  content,
  heroImageUrl,
  cvUrl,
}: {
  content: { eyebrow: string; title: string; body: string };
  heroImageUrl?: string;
  cvUrl?: string;
}) {
  const paragraphs = content.body
    .split(/\r?\n\s*\r?\n/)
    .filter(Boolean);

  return (
    <section id="about" className="site-section site-section-about relative overflow-hidden py-20 sm:py-24">
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-adwa-green/20 bg-white px-4 py-2 text-sm font-medium text-adwa-green">
          <Sparkles className="h-4 w-4" />
          {content.eyebrow}
        </div>

        <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {content.title}
        </h2>

        <div className="about-card about-reveal mt-8 grid items-start gap-8 rounded-xl border border-habesha-gold/25 bg-white/90 p-5 text-center shadow-tibeb backdrop-blur sm:p-8 md:grid-cols-[260px_minmax(0,1fr)] lg:gap-12 lg:p-10">
          <div className="about-profile-column">
            <div className="about-profile-orbit" aria-label="Dagim Desalegn portrait">
              <div className="about-profile-ring about-profile-ring-outer" aria-hidden="true"><span /><span /></div>
              <div className="about-profile-ring about-profile-ring-inner" aria-hidden="true" />
              <div className="about-portrait-frame">
                <img src={heroImageUrl || "/assets/profile/1796051830594-1000106376.jpg"} alt="Dagim Desalegn" />
                <span className="about-portrait-status"><i /> Available</span>
              </div>
            </div>
            <div className="about-social-actions" aria-label="Profile links">
              <a className="social-github" href="https://github.com/dagimdesalegn" target="_blank" rel="noreferrer" aria-label="GitHub" title="GitHub"><FaGithub size={18} /></a>
              <a className="social-linkedin" href="https://www.linkedin.com/in/dagimdesu/" target="_blank" rel="noreferrer" aria-label="LinkedIn" title="LinkedIn"><FaLinkedinIn size={17} /></a>
              <a className="social-x" href="https://x.com/dagim__desalegn/" target="_blank" rel="noreferrer" aria-label="X" title="X"><FaXTwitter size={16} /></a>
              <a className="social-telegram" href="https://t.me/dagimdesalegn" target="_blank" rel="noreferrer" aria-label="Telegram" title="Telegram"><FaTelegram size={17} /></a>
              <a className="social-instagram" href="https://www.instagram.com/dagiiyo/" target="_blank" rel="noreferrer" aria-label="Instagram" title="Instagram"><FaInstagram size={17} /></a>
            </div>
            <a href={cvUrl || "/assets/certificates/cv.pdf"} download="Dagim-Desalegn-CV.pdf" className="about-cv-action" title="Download CV"><span>Download CV</span><ArrowDownToLine size={16} /></a>
          </div>
          <div className="about-text-content">
            {paragraphs.map((paragraph, index) => (
              <p className="about-text-card" key={index}>{paragraph}</p>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}
