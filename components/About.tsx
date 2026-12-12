
import { ArrowDownToLine, Github, Instagram, Linkedin, Send, Sparkles, Twitter } from "lucide-react";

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

        <div className="about-card about-reveal mt-8 grid items-center gap-7 rounded-xl border border-habesha-gold/25 bg-white/90 p-5 text-left shadow-tibeb backdrop-blur sm:p-8 md:grid-cols-[220px_1fr] lg:p-10">
          <div className="about-profile-column">
            <div className="about-profile-orbit" aria-label="Dagim Desalegn portrait">
              <div className="about-profile-ring" aria-hidden="true"><span /><span /></div>
              <div className="about-portrait-frame">
                <img src={heroImageUrl || "/assets/profile/1796051830594-1000106376.jpg"} alt="Dagim Desalegn" />
              </div>
            </div>
            <div className="about-social-actions" aria-label="Profile links">
              <a href={cvUrl || "/assets/certificates/cv.pdf"} download="Dagim-Desalegn-CV.pdf" className="about-cv-action"><ArrowDownToLine size={15} /> Download CV</a>
              <a href="https://github.com/dagimdesalegn" target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={16} /></a>
              <a href="https://www.linkedin.com/in/dagimdesu/" target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={16} /></a>
              <a href="https://x.com/dagim__desalegn/" target="_blank" rel="noreferrer" aria-label="X"><Twitter size={15} /></a>
              <a href="https://t.me/dagimdesalegn" target="_blank" rel="noreferrer" aria-label="Telegram"><Send size={15} /></a>
              <a href="https://www.instagram.com/dagiiyo/" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram size={16} /></a>
            </div>
          </div>
          <div className="space-y-5 text-base leading-8 text-[#26352f]">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}
