import RoomHero from "@/components/RoomHero";
import { getFeaturedGithubProjects } from "@/lib/github";
import { getSiteContent } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [projects, content] = await Promise.all([getFeaturedGithubProjects(), getSiteContent()]);

  return (
    <main className="min-h-screen">
      <RoomHero about={content.about} experience={content.experience} certificates={content.certificates} projects={projects} />
    </main>
  );
}
