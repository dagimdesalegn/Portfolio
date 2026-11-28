import InteractiveTvScene from "@/components/InteractiveTvScene";
import { getFeaturedGithubProjects } from "@/lib/github";
import { getSiteContent } from "@/lib/content";

export default async function HomePage() {
  const [projects, content] = await Promise.all([getFeaturedGithubProjects(), getSiteContent()]);

  return (
    <main className="min-h-screen">
      <InteractiveTvScene
        about={content.about}
        experience={content.experience}
        certificates={content.certificates}
        projects={projects}
        portfolio={content.portfolio}
      />
    </main>
  );
}
