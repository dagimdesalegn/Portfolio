import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { GithubAdminError, getRepoFile, putRepoFile } from "@/lib/github-admin";
import fallback from "@/data/site-content.json";

export async function GET() {
  if (!isAdmin()) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const file = await getRepoFile("data/site-content.json");
    const content = JSON.parse(
      Buffer.from(file.content, "base64").toString("utf8")
    );

    return NextResponse.json(content);
  } catch {
    return NextResponse.json(fallback);
  }
}

export async function PUT(req: Request) {
  if (!isAdmin()) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const content = await req.json();
    if (!content || typeof content !== "object" || !Array.isArray(content.experience) || !Array.isArray(content.certificates)) {
      return NextResponse.json({ message: "Invalid portfolio content payload." }, { status: 400 });
    }

    const current = await getRepoFile("data/site-content.json");

    try {
      await putRepoFile(
        "data/site-content.json",
        JSON.stringify(content, null, 2) + "\n",
        "admin: update portfolio content",
        current.sha
      );
    } catch (error) {
      if (error instanceof GithubAdminError && error.message.includes("409")) {
        const latest = await getRepoFile("data/site-content.json");
        await putRepoFile(
          "data/site-content.json",
          JSON.stringify(content, null, 2) + "\n",
          "admin: update portfolio content",
          latest.sha
        );
      } else {
        throw error;
      }
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const status = error instanceof GithubAdminError ? error.status : 500;
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Save failed",
      },
      { status }
    );
  }
}
