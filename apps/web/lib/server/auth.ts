import { headers } from "next/headers";

export async function requireUserEmail(): Promise<string> {
  const requestHeaders = await headers();
  const email = requestHeaders.get("oai-authenticated-user-email");
  if (email) return email.trim().toLowerCase();

  if (process.env.NODE_ENV !== "production") {
    return requestHeaders.get("x-user-email")?.trim().toLowerCase() || "local@example.com";
  }

  throw new Response("请先登录后再使用该功能。", { status: 401 });
}

export function userNamespace(email: string): string {
  return email.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
}
