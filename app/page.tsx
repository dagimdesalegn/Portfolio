import InteractiveTvScene from "@/components/InteractiveTvScene";
import About from "@/components/About";
import Certificates from "@/components/Certificates";
import Experience from "@/components/Experience";
import Footer from "@/components/Footer";
import Projects from "@/components/Projects";
import TibebDivider from "@/components/TibebDivider";
import { getFeaturedGithubProjects } from "@/lib/github";
import { getSiteContent } from "@/lib/content";

export default async function HomePage() {
  const [projects, content] = await Promise.all([getFeaturedGithubProjects(), getSiteContent()]);

  return (
    <div className="min-h-screen">
      <InteractiveTvScene
        about={content.about}
        experience={content.experience}
        certificates={content.certificates}
        projects={projects}
        portfolio={content.portfolio}
      >
        <About content={content.about} />
        <TibebDivider />
        <Projects projects={projects} />
        <TibebDivider />
        <Experience items={content.experience} />
        <TibebDivider />
        <Certificates items={content.certificates} />
        <section id="contact" className="site-section site-section-contact relative overflow-hidden px-5 py-20 sm:px-7 sm:py-24">
          <div className="mx-auto max-w-4xl rounded-xl border border-habesha-gold/30 bg-white/75 p-7 shadow-tibeb backdrop-blur sm:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-terracotta">Contact</p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-adwa-green sm:text-4xl">Send a message</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-foreground/55">Have a project, opportunity, or idea? Share the details and I&apos;ll get back to you.</p>
            <nav aria-label="Contact links" className="mt-7 flex flex-wrap gap-3">
              <a href="https://github.com/dagimdesalegn" target="_blank" rel="noreferrer" className="rounded-lg bg-adwa-green px-4 py-3 text-xs font-bold text-white transition hover:bg-terracotta">GitHub</a>
              <a href="https://www.linkedin.com/in/dagimdesu/" target="_blank" rel="noreferrer" className="rounded-lg border border-adwa-green/20 bg-white/70 px-4 py-3 text-xs font-bold text-adwa-green transition hover:border-terracotta/50 hover:text-terracotta">LinkedIn</a>
              <a href="https://x.com/dagim__desalegn/" target="_blank" rel="noreferrer" className="rounded-lg border border-adwa-green/20 bg-white/70 px-4 py-3 text-xs font-bold text-adwa-green transition hover:border-terracotta/50 hover:text-terracotta">X</a>
              <a href="https://www.instagram.com/dagiiyo/" target="_blank" rel="noreferrer" className="rounded-lg border border-adwa-green/20 bg-white/70 px-4 py-3 text-xs font-bold text-adwa-green transition hover:border-terracotta/50 hover:text-terracotta">Instagram</a>
            </nav>
          </div>
        </section>
        <Footer />
      </InteractiveTvScene>
    </div>
  );
}
