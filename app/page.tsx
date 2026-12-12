import InteractiveTvScene from "@/components/InteractiveTvScene";
import About from "@/components/About";
import Certificates from "@/components/Certificates";
import Experience from "@/components/Experience";
import Footer from "@/components/Footer";
import Projects from "@/components/Projects";
import Contact from "@/components/Contact";
import Skills from "@/components/Skills";
import Navbar from "@/components/Navbar";
import { getFeaturedGithubProjects } from "@/lib/github";
import { getSiteContent } from "@/lib/content";

export default async function HomePage() {
  const [githubProjects, content] = await Promise.all([getFeaturedGithubProjects(), getSiteContent()]);
  const manualProjects = (content.projects ?? []).map((project) => ({
    id: project.id,
    name: project.name,
    description: project.description || null,
    html_url: project.htmlUrl || "",
    homepage: project.productionUrl || null,
    production_url: project.productionUrl || null,
    topics: project.topics || [],
    language: project.language || null,
    stargazers_count: 0,
    updated_at: "",
    screenshot_url: project.screenshotUrl || "",
    fallback_screenshot_url: project.screenshotUrl || "/assets/profile/1796051830594-1000106376.jpg",
  }));
  const projects = [...manualProjects, ...githubProjects];
  const skills = [...new Set((content.portfolio?.skills ?? []).map((skill) => skill.trim()).filter(Boolean))]
    .sort((left, right) => left.localeCompare(right));

  return (
    <div className="min-h-screen">
      <Navbar />
      <InteractiveTvScene
        about={content.about}
        experience={content.experience}
        certificates={content.certificates}
        projects={projects}
        portfolio={content.portfolio}
      >
        <About content={content.about} heroImageUrl={content.portfolio?.heroImageUrl} cvUrl={content.portfolio?.cvUrl} />
        <Skills skills={skills} />
        <Projects projects={projects} />
        <Experience items={content.experience} />
        <Certificates items={content.certificates} />
        <Contact />
        <Footer />
      </InteractiveTvScene>
    </div>
  );
}
