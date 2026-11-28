import InteractiveTvScene from "@/components/InteractiveTvScene";
import About from "@/components/About";
import Certificates from "@/components/Certificates";
import Experience from "@/components/Experience";
import Footer from "@/components/Footer";
import Projects from "@/components/Projects";
import Contact from "@/components/Contact";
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
        <About content={content.about} heroImageUrl={content.portfolio?.heroImageUrl} />
        <Projects projects={projects} />
        <Experience items={content.experience} />
        <Certificates items={content.certificates} />
        <Contact />
        <Footer />
      </InteractiveTvScene>
    </div>
  );
}
