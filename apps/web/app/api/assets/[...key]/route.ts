import { NextRequest, NextResponse } from "next/server";
import { requireUserEmail, userNamespace } from "@/lib/server/auth";
import { getRuntimeEnv } from "@/lib/server/runtime";
import { jsonError } from "@/lib/server/api-response";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ key: string[] }> },
) {
  try {
    const userEmail = await requireUserEmail();
    const { key: parts } = await context.params;
    const key = parts.map(decodeURIComponent).join("/");
    const expectedPrefix = `users/${userNamespace(userEmail)}/`;
    if (!key.startsWith(expectedPrefix)) {
      return NextResponse.json({ detail: "无权访问该文件。" }, { status: 403 });
    }
    const object = await getRuntimeEnv().UPLOADS.get(key);
    if (!object) return NextResponse.json({ detail: "文件不存在或已过期。" }, { status: 404 });
    return new NextResponse(object.body, {
      headers: {
        "Content-Type": object.httpMetadata?.contentType || "application/octet-stream",
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return jsonError(error);
  }
}
