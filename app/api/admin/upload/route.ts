import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { putRepoFile, rawUrl } from "@/lib/github-admin";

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
  const path = `public/assets/${directory}/${Date.now()}-${safeName}`;

  try {
    await putRepoFile(path, Buffer.from(await file.arrayBuffer()), `admin: upload ${kind} asset ${safeName}`);
    return NextResponse.json({ ok: true, url: rawUrl(path) });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Upload failed." }, { status: 500 });
  }
}
