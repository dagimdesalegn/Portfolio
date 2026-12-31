export type GithubProject = {
  id: number | string;
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  production_url: string | null;
  topics: string[];
  language: string | null;
  stargazers_count: number;
  updated_at: string;
  screenshot_url: string;
  fallback_screenshot_url: string;
};

type GithubRepository = {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  topics?: string[];
  language: string | null;
  stargazers_count: number;
  updated_at: string;
  fork: boolean;
  private?: boolean;
  archived?: boolean;
  disabled?: boolean;
};

type VercelProject = {
  id: string;
  name: string;
  link?: {
    type?: string;
    repo?: string;
  };
  targets?: {
    production?: {
      alias?: string[];
    };
  };
};

const FEATURED_TOPIC = "portfolio-featured";
const MAX_FEATURED_PROJECTS = 6;

function normalizeUrl(url: string | null | undefined): string | null {
  if (!url?.trim()) return null;
  const value = url.trim();
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function githubRepoKey(owner: string, repo: string) {
  return `${owner.toLowerCase()}/${repo.toLowerCase()}`;
}

function chooseProductionDomain(project: VercelProject): string | null {
  const aliases = project.targets?.production?.alias || [];
  const clean = aliases
    .map((value) => value.trim())
    .filter(Boolean)
    .filter((value) => !value.includes("-git-"))
    .sort((a, b) => a.length - b.length || a.localeCompare(b));

  return clean[0] ? `https://${clean[0]}` : null;
}

async function getVercelProductionDomains(owner: string, repositories: GithubRepository[]) {
  const token = process.env.VERCEL_TOKEN?.trim();
  if (!token) return new Map<string, string>();

  const teamId = process.env.VERCEL_TEAM_ID?.trim();
  const query = teamId ? `&teamId=${encodeURIComponent(teamId)}` : "";
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };

  try {
    const response = await fetch(
      `https://api.vercel.com/v9/projects?limit=100${query}`,
      { headers, next: { revalidate: 60, tags: ["vercel-projects"] } }
    );

    if (!response.ok) {
      console.warn(`[portfolio] Vercel project lookup returned ${response.status}; using GitHub homepage URLs.`);
      return new Map<string, string>();
    }

    const data = (await response.json()) as { projects?: VercelProject[] };
    const repoKeys = new Set(repositories.map((repo) => githubRepoKey(owner, repo.name)));
    const result = new Map<string, string>();

    for (const project of data.projects || []) {
      const linkedRepo = project.link?.type === "github" ? project.link.repo : null;
      if (linkedRepo && repoKeys.has(linkedRepo.toLowerCase())) {
        const domain = chooseProductionDomain(project);
        if (domain) result.set(linkedRepo.toLowerCase(), domain);
        continue;
      }

      const nameKey = githubRepoKey(owner, project.name);
      if (repoKeys.has(nameKey)) {
        const domain = chooseProductionDomain(project);
        if (domain) result.set(nameKey, domain);
      }
    }

    return result;
  } catch (error) {
    console.warn("[portfolio] Vercel project lookup failed; using GitHub homepage URLs.", error);
    return new Map<string, string>();
  }
}

function isPortfolioCandidate(repo: GithubRepository) {
  const excludedNames = new Set(["portfolio", "dagimdesalegn"]);
  return (
    !repo.fork &&
    !repo.private &&
    !repo.archived &&
    !repo.disabled &&
    !excludedNames.has(repo.name.toLowerCase())
  );
}

export async function getFeaturedGithubProjects(): Promise<GithubProject[]> {
  const username = process.env.GITHUB_USERNAME?.trim() || "dagimdesalegn";
  const token = process.env.GITHUB_TOKEN?.trim();

  try {
    const repositoriesUrl = `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated&type=owner`;
    const requestOptions = {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      next: { revalidate: 300, tags: ["github-projects"] },
    } as const;

    let response = await fetch(repositoriesUrl, requestOptions);

    // An expired or misconfigured token must not break public repository
    // discovery. Retry anonymously once so public projects remain available.
    if (response.status === 401 && token) {
      console.warn("[portfolio] GitHub token was rejected; retrying public repository lookup without authentication.");
      response = await fetch(repositoriesUrl, {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
        next: { revalidate: 300, tags: ["github-projects"] },
      });
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(`[portfolio] GitHub repositories request failed (${response.status}): ${detail.slice(0, 300)}`);
      return [];
    }

    const repositories = (await response.json()) as GithubRepository[];
    const candidates = repositories
      .filter(isPortfolioCandidate)
      .sort((a, b) => {
        const stars = b.stargazers_count - a.stargazers_count;
        return stars || new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      });

    // Keep explicitly tagged projects when available. If no repositories have
    // the topic, automatically showcase the strongest recent public projects.
    const tagged = candidates.filter((repo) =>
      repo.topics?.some((topic) => topic.trim().toLowerCase() === FEATURED_TOPIC)
    );
    const featured = (tagged.length ? tagged : candidates).slice(0, MAX_FEATURED_PROJECTS);

    if (!featured.length) {
      console.warn(`[portfolio] No eligible public repositories were returned for ${username}.`);
      return [];
    }

    const vercelDomains = await getVercelProductionDomains(username, featured);

    return featured.map((repo) => {
      const githubKey = githubRepoKey(username, repo.name);
      const productionUrl = vercelDomains.get(githubKey) || normalizeUrl(repo.homepage);
      const fallbackScreenshot = `https://opengraph.githubassets.com/1/${username}/${repo.name}`;
      const screenshotUrl = productionUrl
        ? `https://image.thum.io/get/width/1200/crop/900/noanimate/${productionUrl}`
        : fallbackScreenshot;

      return {
        id: repo.id,
        name: repo.name,
        description: repo.description,
        html_url: repo.html_url,
        homepage: productionUrl,
        production_url: productionUrl,
        topics: repo.topics || [],
        language: repo.language,
        stargazers_count: repo.stargazers_count,
        updated_at: repo.updated_at,
        screenshot_url: screenshotUrl,
        fallback_screenshot_url: fallbackScreenshot,
      };
    });
  } catch (error) {
    console.error("[portfolio] Unable to load GitHub featured projects.", error);
    return [];
  }
}
