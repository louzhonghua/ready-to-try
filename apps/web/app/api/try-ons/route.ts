import { NextRequest, NextResponse } from "next/server";
import { requireUserEmail, userNamespace } from "@/lib/server/auth";
import { getProviderConfig } from "@/lib/server/config-store";
import { getDb } from "@/lib/server/db";
import { startTryOnGeneration } from "@/lib/server/provider-adapters";
import { assetUrl, putGeneratedAsset, readStoredInput } from "@/lib/server/storage";
import { jsonError } from "@/lib/server/api-response";

export async function POST(request: NextRequest) {
  try {
    const userEmail = await requireUserEmail();
    const body = await request.json() as { avatarId?: string; garmentId?: string };
    if (!body.avatarId || !body.garmentId) throw new Error("请选择数字人和服装。");
    const avatar = await getDb().prepare(
      "select source_key as sourceKey, source_type as sourceType from avatars where id = ? and user_email = ?",
    ).bind(body.avatarId, userEmail).first<{ sourceKey: string; sourceType: string }>();
    const garment = await getDb().prepare(
      "select image_key as imageKey, image_type as imageType from garments where id = ? and user_email = ?",
    ).bind(body.garmentId, userEmail).first<{ imageKey: string; imageType: string }>();
    if (!avatar) throw new Error("未找到该数字人。");
    if (!garment) throw new Error("未找到该服装。");
    const config = await getProviderConfig(userEmail, "try_on");
    if (!config) {
      return NextResponse.json(
        { detail: "请先在 AI 设置中配置并启用虚拟试衣服务。" },
        { status: 409 },
      );
    }
    const jobId = crypto.randomUUID();
    const started = await startTryOnGeneration(
      {
        id: config.id,
        capability: config.capability,
        providerId: config.providerId,
        apiKey: config.apiKey,
        baseUrl: config.baseUrl,
        model: config.model,
      },
      await readStoredInput(avatar.sourceKey, avatar.sourceType),
      await readStoredInput(garment.imageKey, garment.imageType),
    );
    let resultKey: string | null = null;
    if (started.mode === "complete") {
      const extension = started.contentType.includes("jpeg") ? "jpg" : "png";
      resultKey = `users/${userNamespace(userEmail)}/jobs/${jobId}/result.${extension}`;
      await putGeneratedAsset(resultKey, started.bytes, started.contentType);
    }
    const now = Date.now();
    await getDb().prepare(
      `insert into generation_jobs
       (id, user_email, kind, status, provider_id, provider_config_id,
        external_job_id, avatar_id, garment_id, result_key, created_at, updated_at, expires_at)
       values (?, ?, 'try_on', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      jobId,
      userEmail,
      started.mode === "complete" ? "succeeded" : "processing",
      config.providerId,
      config.id,
      started.mode === "async" ? started.externalJobId : null,
      body.avatarId,
      body.garmentId,
      resultKey,
      now,
      now,
      now + 24 * 60 * 60 * 1000,
    ).run();
    return NextResponse.json({
      id: jobId,
      kind: "try_on",
      status: started.mode === "complete" ? "succeeded" : "processing",
      error: null,
      resultUrl: resultKey ? assetUrl(resultKey) : null,
      modelUrl: null,
    }, { status: 202 });
  } catch (error) {
    return jsonError(error);
  }
}
