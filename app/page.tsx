import InteractiveTvScene from "@/components/InteractiveTvScene";
import About from "@/components/About";
import Certificates from "@/components/Certificates";
import Experience from "@/components/Experience";
import Footer from "@/components/Footer";
import Projects from "@/components/Projects";
import Contact from "@/components/Contact";
import Skills from "@/components/Skills";
import { getFeaturedGithubProjects } from "@/lib/github";
import { getSiteContent } from "@/lib/content";

export default async function HomePage() {
  const [projects, content] = await Promise.all([getFeaturedGithubProjects(), getSiteContent()]);
  const skills = [...new Set([
    ...(content.portfolio?.skills ?? []),
    ...projects.flatMap((project) => [project.language ?? "", ...project.topics]),
    ...content.experience.flatMap((item) => item.technologies ?? []),
  ].map((skill) => skill.trim()).filter((skill) => skill && skill.toLowerCase() !== "portfolio-featured"))]
    .sort((left, right) => left.localeCompare(right));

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
        <Skills skills={skills} />
        <Projects projects={projects} />
        <Experience items={content.experience} />
        <Certificates items={content.certificates} />
        <Contact cvUrl={content.portfolio?.cvUrl} />
        <Footer />
      </InteractiveTvScene>
    </div>
  );
}
