import { NextResponse } from "next/server";
import { getAdminSupabase } from "@/lib/admin-supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";

    if (!name || !email || !message) {
      return NextResponse.json({ ok: false, message: "Please complete every field." }, { status: 400 });
    }

    const { error } = await getAdminSupabase()
      .from("contact_messages")
      .insert({ name, email, message });

    if (error) {
      return NextResponse.json({ ok: false, message: "The message could not be sent." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, message: "Message sent successfully." });
  } catch {
    return NextResponse.json({ ok: false, message: "The message could not be sent." }, { status: 500 });
  }
}
