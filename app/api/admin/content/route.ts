import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { getRepoFile } from "@/lib/github-admin";
import fallback from "@/data/site-content.json";
import { getAdminSupabase } from "@/lib/admin-supabase";

export async function GET() {
  if (!isAdmin()) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const { data, error } = await getAdminSupabase()
      .from("portfolio_content")
      .select("content")
      .eq("id", "main")
      .maybeSingle();
    if (!error && data?.content) return NextResponse.json(data.content);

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

    try {
      const { error } = await getAdminSupabase()
        .from("portfolio_content")
        .upsert({ id: "main", content, updated_at: new Date().toISOString() }, { onConflict: "id" });
      if (error) throw new Error(`Supabase save failed: ${error.message}`);
      return NextResponse.json({ ok: true, storage: "supabase" });
    } catch (error) {
      return NextResponse.json(
        { message: error instanceof Error ? error.message : "Content could not be saved." },
        { status: 503 }
      );
    }
  } catch (error) {
    const status = 500;
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Save failed",
      },
      { status }
    );
  }
}
