const repo = () => process.env.GITHUB_REPO || "dagimdesalegn/Portfolio";
const branch = () => process.env.GITHUB_BRANCH || "main";

export class GithubAdminError extends Error {
  constructor(message: string, public status: number = 502) {
    super(message);
    this.name = "GithubAdminError";
  }
}

function auth() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) throw new GithubAdminError("GITHUB_TOKEN is not configured on the server.", 503);
  return { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" };
}

async function githubError(response: Response, operation: "GET" | "PUT") {
  const body = await response.text().catch(() => "");
  let detail = body;
  try {
    const parsed = JSON.parse(body) as { message?: string };
    detail = parsed.message || body;
  } catch {}

  if (response.status === 401 || response.status === 403) {
    return new GithubAdminError(`GitHub denied ${operation}: ${detail || "check repository and token permissions"}`, 503);
  }
  if (response.status === 404) {
    return new GithubAdminError(`GitHub ${operation} failed: repository or file was not found.`, 502);
  }
  return new GithubAdminError(`GitHub ${operation} failed (${response.status}): ${detail || response.statusText}`, 502);
}

export async function getRepoFile(path: string) {
  const response = await fetch(`https://api.github.com/repos/${repo()}/contents/${path}?ref=${encodeURIComponent(branch())}`, { headers: auth(), cache: "no-store" });
  if (!response.ok) throw await githubError(response, "GET");
  return response.json() as Promise<{content:string;sha:string}>;
}

export async function putRepoFile(path:string, content:Buffer|string, message:string, sha?:string) {
  const encoded=Buffer.from(content).toString("base64");
  const body:any={message,content:encoded,branch:branch()};
  if(sha) body.sha=sha;
  const response=await fetch(`https://api.github.com/repos/${repo()}/contents/${path}`,{method:"PUT",headers:auth(),body:JSON.stringify(body)});
  if (!response.ok) throw await githubError(response, "PUT");
  return response.json();
}
export function rawUrl(path:string){return `https://raw.githubusercontent.com/${repo()}/${branch()}/${path}`;}

export async function deleteRepoFile(path:string, message:string, sha:string) { const r=await fetch(`https://api.github.com/repos/${repo()}/contents/${path}`,{method:"DELETE",headers:auth(),body:JSON.stringify({message,sha,branch:branch()})}); if(!r.ok) throw new Error(`GitHub DELETE ${r.status}: ${await r.text()}`); return r.json(); }
