import { NextRequest, NextResponse } from "next/server";
import type { Garment } from "@ready-to-try/contracts";
import { requireUserEmail, userNamespace } from "@/lib/server/auth";
import { cleanupExpiredAssets, getDb } from "@/lib/server/db";
import { assetUrl } from "@/lib/server/storage";
import { getRuntimeEnv } from "@/lib/server/runtime";
import { jsonError } from "@/lib/server/api-response";

const categories = new Set(["tops", "dresses", "outerwear"]);
const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const colors = ["#efe6d6", "#342645", "#225cc8", "#a94e5c", "#347264"];

export async function GET() {
  try {
    const userEmail = await requireUserEmail();
    await cleanupExpiredAssets(userEmail);
    const rows = await getDb().prepare(
      `select id, name, category, image_key as imageKey, color, glb_key as glbKey
       from garments where user_email = ? order by created_at desc`,
    ).bind(userEmail).all<{
      id: string;
      name: string;
      category: Garment["category"];
      imageKey: string;
      color: string;
      glbKey: string | null;
    }>();
    return NextResponse.json(rows.results.map((row: {
      id: string;
      name: string;
      category: Garment["category"];
      imageKey: string;
      color: string;
      glbKey: string | null;
    }) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      imageUrl: assetUrl(row.imageKey),
      color: row.color,
      glbUrl: row.glbKey ? assetUrl(row.glbKey) : null,
    })));
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const userEmail = await requireUserEmail();
    const form = await request.formData();
    const image = form.get("image");
    const name = String(form.get("name") || "").trim();
    const category = String(form.get("category") || "");
    if (!(image instanceof File)) throw new Error("请选择服装图片。");
    if (!allowedTypes.has(image.type)) throw new Error("服装图片仅支持 JPG、PNG 或 WebP。");
    if (!image.size || image.size > 10 * 1024 * 1024) throw new Error("服装图片不能为空且不能超过 10 MB。");
    if (!name || name.length > 40) throw new Error("请填写 1–40 字的服装名称。");
    if (!categories.has(category)) throw new Error("请选择正确的服装分类。");
    const id = crypto.randomUUID();
    const extension = image.type === "image/png" ? "png" : image.type === "image/webp" ? "webp" : "jpg";
    const key = `users/${userNamespace(userEmail)}/garments/${id}/source.${extension}`;
    await getRuntimeEnv().UPLOADS.put(key, await image.arrayBuffer(), {
      httpMetadata: { contentType: image.type },
    });
    const now = Date.now();
    const color = colors[Math.floor(Math.random() * colors.length)];
    await getDb().prepare(
      `insert into garments
       (id, user_email, name, category, image_key, image_type, color, created_at, expires_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, userEmail, name, category, key, image.type, color, now, now + 24 * 60 * 60 * 1000).run();
    return NextResponse.json({
      id,
      name,
      category,
      imageUrl: assetUrl(key),
      color,
      glbUrl: null,
    }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
