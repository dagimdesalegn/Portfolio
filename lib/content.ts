import fallback from "@/data/site-content.json";

export type Experience = {
  id: string;
  role: string;
  company: string;
  period: string;
  description: string;
  location?: string;
  technologies?: string[];
  visible?: boolean;
  order?: number;
};

export type Certificate = {
  id: string;
  title: string;
  issuer: string;
  description?: string;
  date?: string;
  credentialId?: string;
  credentialUrl?: string;
  imageUrl?: string;
  visible?: boolean;
  order?: number;
};

export type PortfolioProject = {
  id: string;
  name: string;
  description?: string;
  htmlUrl?: string;
  productionUrl?: string;
  screenshotUrl?: string;
  language?: string;
  topics?: string[];
  visible?: boolean;
  order?: number;
};

export type PortfolioSettings = {
  heroImageUrl: string;
  cvUrl: string;
  skills: string[];
};

export type SiteContent = {
  about: { eyebrow: string; title: string; body: string };
  experience: Experience[];
  certificates: Certificate[];
  projects?: PortfolioProject[];
  portfolio?: Partial<PortfolioSettings>;
};

export function normalizeSiteContent(value: Partial<SiteContent>): SiteContent {
  const defaults = fallback as SiteContent;
  return {
    about: { ...defaults.about, ...value.about },
    portfolio: {
      ...defaults.portfolio,
      ...value.portfolio,
      skills: value.portfolio?.skills ?? defaults.portfolio?.skills ?? [],
    },
    experience: (value.experience ?? []).filter(item => item.visible !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    certificates: (value.certificates ?? []).filter(item => item.visible !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
    projects: (value.projects ?? []).filter(item => item.visible !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
  };
}

export async function getSiteContent(): Promise<SiteContent> {
  const defaults = fallback as SiteContent;

  try {
    const { getAdminSupabase } = await import("@/lib/admin-supabase");
    const { data, error } = await getAdminSupabase()
      .from("portfolio_content")
      .select("content")
      .eq("id", "main")
      .maybeSingle();
    if (!error && data?.content) return normalizeSiteContent(data.content as Partial<SiteContent>);
  } catch {}

  const repo = process.env.GITHUB_REPO || "dagimdesalegn/Portfolio";
  const branch = process.env.GITHUB_BRANCH || "main";
  const url = `https://raw.githubusercontent.com/${repo}/${branch}/data/site-content.json?v=${Date.now()}`;
  try {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) return fallback as SiteContent;
    const content = (await response.json()) as Partial<SiteContent>;
    return normalizeSiteContent(content);
  } catch {
    return fallback as SiteContent;
  }
}
