import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { deleteRepoFile, getRepoFile, putRepoFile, rawUrl } from "@/lib/github-admin";

export const runtime = "nodejs";

type UploadKind = "certificate" | "hero" | "resume";

export async function POST(request: Request) {
  if (!isAdmin()) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ message: "No file was provided." }, { status: 400 });

  const requestedKind = form.get("kind");
  const kind: UploadKind = requestedKind === "hero" || requestedKind === "resume" ? requestedKind : "certificate";
  const isResume = kind === "resume";
  const acceptedImage = /^image\/(jpeg|png|webp)$/.test(file.type);
  if (isResume ? file.type !== "application/pdf" : !acceptedImage) {
    return NextResponse.json({ message: isResume ? "Choose a PDF file." : "Choose a JPG, PNG, or WebP image." }, { status: 400 });
  }
  const maximumSize = isResume ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
  if (file.size > maximumSize) {
    return NextResponse.json({ message: `File must be ${isResume ? "10" : "5"} MB or smaller.` }, { status: 400 });
  }

  const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-") || (isResume ? "resume.pdf" : "image");
  const directory = kind === "hero" ? "profile" : kind === "resume" ? "resume" : "certificates";
  const extension = isResume ? "pdf" : (file.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
  const path = kind === "hero"
    ? `public/assets/profile/hero.${extension}`
    : kind === "resume"
      ? "public/assets/resume/cv.pdf"
      : `public/assets/certificates/${Date.now()}-${safeName}`;

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    let existingSha: string | undefined;
    try {
      const existing = await getRepoFile(path);
      existingSha = existing.sha;
    } catch {
      existingSha = undefined;
    }
    await putRepoFile(path, bytes, `admin: replace ${kind} asset ${safeName}`, existingSha);

    if (kind === "certificate") {
      return NextResponse.json({ ok: true, url: `${rawUrl(path)}?v=${Date.now()}` });
    }

    // Keep the public content document in sync with the upload itself. This
    // makes hero/CV changes live even if the admin UI is refreshed before Save.
    const contentFile = await getRepoFile("data/site-content.json");
    const current = JSON.parse(Buffer.from(contentFile.content, "base64").toString("utf8"));
    const oldUrl = current?.portfolio?.[kind === "hero" ? "heroImageUrl" : "cvUrl"] as string | undefined;
    const publicUrl = `${rawUrl(path)}?v=${Date.now()}`;
    current.portfolio = {
      ...(current.portfolio ?? {}),
      heroImageUrl: current.portfolio?.heroImageUrl ?? "/assets/profile/1796051830594-1000106376.jpg",
      cvUrl: current.portfolio?.cvUrl ?? "/assets/certificates/cv.pdf",
      skills: current.portfolio?.skills ?? [],
      [kind === "hero" ? "heroImageUrl" : "cvUrl"]: publicUrl,
    };
    await putRepoFile("data/site-content.json", JSON.stringify(current, null, 2) + "\n", `admin: publish ${kind} asset`, contentFile.sha);

    // Remove the previous timestamped asset when it belongs to this repo.
    // The fixed replacement path above prevents future accumulation.
    if (oldUrl) {
      try {
        const marker = `/dagimdesalegn/Portfolio/main/`;
        const index = oldUrl.indexOf(marker);
        if (index >= 0) {
          const oldPath = oldUrl.slice(index + marker.length).split("?")[0];
          if (oldPath && oldPath !== path) {
            const oldFile = await getRepoFile(oldPath);
            await deleteRepoFile(oldPath, `admin: remove previous ${kind} asset`, oldFile.sha);
          }
        }
      } catch {
        // Cleanup is best-effort; the new asset and content are already live.
      }
    }

    return NextResponse.json({ ok: true, url: publicUrl, content: current });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Upload failed." }, { status: 500 });
  }
}
