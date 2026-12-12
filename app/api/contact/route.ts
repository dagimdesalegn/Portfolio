import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/admin-supabase";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Please send a valid message." }, { status: 400 });
  }

  try {
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ ok: false, message: "Please complete every field." }, { status: 400 });
    }

    const fields = body as Record<string, unknown>;
    const name = typeof fields.name === "string" ? fields.name.trim() : "";
    const email = typeof fields.email === "string" ? fields.email.trim() : "";
    const message = typeof fields.message === "string" ? fields.message.trim() : "";

    if (!name || !email || !message) {
      return NextResponse.json({ ok: false, message: "Please complete every field." }, { status: 400 });
    }
    if (name.length > 80 || email.length > 160 || message.length > 3000) {
      return NextResponse.json({ ok: false, message: "One or more fields are too long." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ ok: false, message: "Please enter a valid email address." }, { status: 400 });
    }
    if (message.trim().length < 10) {
      return NextResponse.json({ ok: false, message: "Please add a little more detail to your message." }, { status: 400 });
    }

    const { error } = await getAdminSupabase()
      .from("contact_messages")
      .insert({ name, email, message });

    if (error) {
      console.error("Contact message insert failed:", { code: error.code, message: error.message });
      return NextResponse.json({ ok: false, message: "The message could not be sent." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, message: "Message sent successfully." });
  } catch (error) {
    console.error("Contact submission failed:", error instanceof Error ? error.message : "Unknown server error");
    return NextResponse.json({ ok: false, message: "The message could not be sent." }, { status: 500 });
  }
}
