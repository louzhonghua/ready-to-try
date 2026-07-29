import { NextRequest, NextResponse } from "next/server";
import { requireUserEmail, userNamespace } from "@/lib/server/auth";
import { cleanupExpiredAssets, getDb } from "@/lib/server/db";
import { assetUrl } from "@/lib/server/storage";
import { getRuntimeEnv } from "@/lib/server/runtime";
import { jsonError } from "@/lib/server/api-response";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function GET() {
  try {
    const userEmail = await requireUserEmail();
    await cleanupExpiredAssets(userEmail);
    const rows = await getDb().prepare(
      `select id, name, source_key as sourceKey, model_key as modelKey, created_at as createdAt
       from avatars where user_email = ? order by created_at desc`,
    ).bind(userEmail).all<{
      id: string;
      name: string;
      sourceKey: string;
      modelKey: string | null;
      createdAt: number;
    }>();
    return NextResponse.json(rows.results.map((row: {
      id: string;
      name: string;
      sourceKey: string;
      modelKey: string | null;
      createdAt: number;
    }) => ({
      id: row.id,
      name: row.name,
      sourceUrl: assetUrl(row.sourceKey),
      modelUrl: row.modelKey ? assetUrl(row.modelKey) : null,
      createdAt: new Date(row.createdAt).toISOString(),
    })));
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const userEmail = await requireUserEmail();
    const form = await request.formData();
    const photo = form.get("photo");
    if (!(photo instanceof File)) throw new Error("请选择人物照片。");
    if (!allowedTypes.has(photo.type)) throw new Error("仅支持 JPG、PNG 或 WebP。");
    if (!photo.size || photo.size > 10 * 1024 * 1024) throw new Error("照片不能为空且不能超过 10 MB。");
    const id = crypto.randomUUID();
    const extension = photo.type === "image/png" ? "png" : photo.type === "image/webp" ? "webp" : "jpg";
    const key = `users/${userNamespace(userEmail)}/avatars/${id}/source.${extension}`;
    await getRuntimeEnv().UPLOADS.put(key, await photo.arrayBuffer(), {
      httpMetadata: { contentType: photo.type },
    });
    const now = Date.now();
    await getDb().prepare(
      `insert into avatars
       (id, user_email, name, source_key, source_type, created_at, expires_at)
       values (?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, userEmail, "我的数字人", key, photo.type, now, now + 24 * 60 * 60 * 1000).run();
    return NextResponse.json({
      id,
      name: "我的数字人",
      sourceUrl: assetUrl(key),
      modelUrl: null,
      createdAt: new Date(now).toISOString(),
    }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
