import { NextRequest, NextResponse } from "next/server";
import type { Job } from "@ready-to-try/contracts";
import { requireUserEmail, userNamespace } from "@/lib/server/auth";
import { getProviderConfig } from "@/lib/server/config-store";
import { getDb } from "@/lib/server/db";
import {
  pollAvatarGeneration,
  pollTryOnGeneration,
} from "@/lib/server/provider-adapters";
import {
  assetUrl,
  downloadAsset,
  putGeneratedAsset,
} from "@/lib/server/storage";
import { jsonError } from "@/lib/server/api-response";

type JobRow = {
  id: string;
  kind: Job["kind"];
  status: Job["status"];
  providerId: string;
  providerConfigId: string;
  externalJobId: string | null;
  avatarId: string;
  resultKey: string | null;
  modelKey: string | null;
  error: string | null;
};

function toJob(row: JobRow, progress?: number): Job {
  return {
    id: row.id,
    kind: row.kind,
    status: row.status,
    error: row.error,
    resultUrl: row.resultKey ? assetUrl(row.resultKey) : null,
    modelUrl: row.modelKey ? assetUrl(row.modelKey) : null,
    progress: progress ?? null,
  };
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const userEmail = await requireUserEmail();
    const { id } = await context.params;
    let row = await getDb().prepare(
      `select id, kind, status, provider_id as providerId,
       provider_config_id as providerConfigId, external_job_id as externalJobId,
       avatar_id as avatarId, result_key as resultKey, model_key as modelKey, error
       from generation_jobs where id = ? and user_email = ?`,
    ).bind(id, userEmail).first<JobRow>();
    if (!row) return NextResponse.json({ detail: "未找到该任务。" }, { status: 404 });
    if (row.status !== "processing" || !row.externalJobId) return NextResponse.json(toJob(row));

    const config = await getProviderConfig(userEmail, row.kind, row.providerConfigId);
    if (!config) throw new Error("该任务使用的 AI 配置已被删除。");
    const runtimeConfig = {
      id: config.id,
      capability: config.capability,
      providerId: config.providerId,
      apiKey: config.apiKey,
      baseUrl: config.baseUrl,
      model: config.model,
    };
    const polled = row.kind === "avatar_3d"
      ? await pollAvatarGeneration(runtimeConfig, row.externalJobId)
      : await pollTryOnGeneration(runtimeConfig, row.externalJobId);

    if (polled.status === "failed") {
      await getDb().prepare(
        "update generation_jobs set status = 'failed', error = ?, updated_at = ? where id = ?",
      ).bind(polled.error, Date.now(), id).run();
      row = { ...row, status: "failed", error: polled.error };
      return NextResponse.json(toJob(row));
    }
    if (polled.status === "processing") {
      return NextResponse.json(toJob(row, polled.progress));
    }

    const downloaded = await downloadAsset(polled.url);
    if (row.kind === "avatar_3d") {
      const modelKey = `users/${userNamespace(userEmail)}/jobs/${id}/model.glb`;
      await putGeneratedAsset(modelKey, downloaded.bytes, "model/gltf-binary");
      await getDb().batch([
        getDb().prepare(
          "update generation_jobs set status = 'succeeded', model_key = ?, updated_at = ? where id = ?",
        ).bind(modelKey, Date.now(), id),
        getDb().prepare("update avatars set model_key = ? where id = ? and user_email = ?")
          .bind(modelKey, row.avatarId, userEmail),
      ]);
      row = { ...row, status: "succeeded", modelKey };
    } else {
      const contentType = downloaded.contentType.includes("jpeg") ? "image/jpeg" : "image/png";
      const resultKey = `users/${userNamespace(userEmail)}/jobs/${id}/result.${contentType === "image/jpeg" ? "jpg" : "png"}`;
      await putGeneratedAsset(resultKey, downloaded.bytes, contentType);
      await getDb().prepare(
        "update generation_jobs set status = 'succeeded', result_key = ?, updated_at = ? where id = ?",
      ).bind(resultKey, Date.now(), id).run();
      row = { ...row, status: "succeeded", resultKey };
    }
    return NextResponse.json(toJob(row));
  } catch (error) {
    return jsonError(error);
  }
}
