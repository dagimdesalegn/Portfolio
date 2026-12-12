import crypto from "node:crypto";
import { cookies } from "next/headers";

export function createAdminToken(username: string, password: string) {
  return (
    crypto.createHmac("sha256", password || "admin").update(username).digest("hex") +
    "." +
    crypto.createHash("sha256").update(password).digest("hex")
  );
}

export function isAdmin() {
  const username = process.env.ADMIN_USERNAME || "";
  const password = process.env.ADMIN_PASSWORD || "";
  if (!username || !password) return false;

  const expected = createAdminToken(username, password);
  return cookies().get("portfolio_admin")?.value === expected;
}
