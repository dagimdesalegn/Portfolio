import Image from "next/image";
import { Sparkles, ArrowUpRight } from "lucide-react";

export default function About({
  content,
  heroImageUrl,
}: {
  content: { eyebrow: string; title: string; body: string };
  heroImageUrl?: string;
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
          <div className="about-portrait-frame relative mx-auto aspect-[4/5] w-full max-w-[220px] overflow-hidden rounded-xl border border-habesha-gold/45 bg-adwa-green">
            <Image src={heroImageUrl || "/profile.jpg"} alt="Dagim Desalegn" fill sizes="220px" className="object-cover" />
            <span className="absolute inset-3 rounded-lg border border-white/25" aria-hidden="true" />
          </div>
          <div className="space-y-5 text-base leading-8 text-[#26352f]">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <a href="https://www.linkedin.com/in/dagimdesu/" target="_blank" rel="noreferrer" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-adwa-green transition hover:text-terracotta">
            Connect on LinkedIn
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </section>
  );
}
