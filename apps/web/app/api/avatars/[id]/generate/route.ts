import { NextRequest, NextResponse } from "next/server";
import { requireUserEmail, userNamespace } from "@/lib/server/auth";
import { getProviderConfig } from "@/lib/server/config-store";
import { getDb } from "@/lib/server/db";
import { startAvatarGeneration } from "@/lib/server/provider-adapters";
import { assetUrl, putGeneratedAsset, readStoredInput } from "@/lib/server/storage";
import { jsonError } from "@/lib/server/api-response";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const userEmail = await requireUserEmail();
    const { id: avatarId } = await context.params;
    const avatar = await getDb().prepare(
      `select source_key as sourceKey, source_type as sourceType
       from avatars where id = ? and user_email = ?`,
    ).bind(avatarId, userEmail).first<{ sourceKey: string; sourceType: string }>();
    if (!avatar) throw new Error("未找到该数字人。");
    const config = await getProviderConfig(userEmail, "avatar_3d");
    if (!config) {
      return NextResponse.json(
        { detail: "请先在 AI 设置中配置并启用 3D 数字人服务。" },
        { status: 409 },
      );
    }
    const started = await startAvatarGeneration(
      {
        id: config.id,
        capability: config.capability,
        providerId: config.providerId,
        apiKey: config.apiKey,
        baseUrl: config.baseUrl,
        model: config.model,
      },
      await readStoredInput(avatar.sourceKey, avatar.sourceType),
    );
    const jobId = crypto.randomUUID();
    const now = Date.now();
    let modelKey: string | null = null;
    if (started.mode === "complete") {
      modelKey = `users/${userNamespace(userEmail)}/jobs/${jobId}/model.glb`;
      await putGeneratedAsset(modelKey, started.bytes, started.contentType);
    }
    await getDb().prepare(
      `insert into generation_jobs
       (id, user_email, kind, status, provider_id, provider_config_id,
        external_job_id, avatar_id, model_key, created_at, updated_at, expires_at)
       values (?, ?, 'avatar_3d', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      jobId,
      userEmail,
      started.mode === "complete" ? "succeeded" : "processing",
      config.providerId,
      config.id,
      started.mode === "async" ? started.externalJobId : null,
      avatarId,
      modelKey,
      now,
      now,
      now + 24 * 60 * 60 * 1000,
    ).run();
    if (modelKey) {
      await getDb().prepare(
        "update avatars set model_key = ? where id = ? and user_email = ?",
      ).bind(modelKey, avatarId, userEmail).run();
    }
    return NextResponse.json({
      id: jobId,
      kind: "avatar_3d",
      status: started.mode === "complete" ? "succeeded" : "processing",
      error: null,
      resultUrl: null,
      modelUrl: modelKey ? assetUrl(modelKey) : null,
    }, { status: 202 });
  } catch (error) {
    return jsonError(error);
  }
}
