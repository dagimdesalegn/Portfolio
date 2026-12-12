import { NextResponse } from "next/server";
import { createAdminToken } from "@/lib/admin-auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const username = String(body.username || "");
  const password = String(body.password || "");
  if (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD) {
    return NextResponse.json(
      { ok: false, message: "Admin credentials are not configured on the server." },
      { status: 503 }
    );
  }
  if (!username || username !== process.env.ADMIN_USERNAME || !password || password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ ok: false, message: "Invalid credentials." }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set("portfolio_admin", createAdminToken(username, password), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
