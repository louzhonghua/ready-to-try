import type { AICapability } from "@ready-to-try/contracts";
import type { StoredInput } from "./storage";

export type RuntimeProviderConfig = {
  id: string;
  capability: AICapability;
  providerId: string;
  apiKey: string;
  baseUrl: string;
  model: string;
};

export type StartResult =
  | { mode: "async"; externalJobId: string }
  | { mode: "complete"; bytes: ArrayBuffer; contentType: string };

export type PollResult =
  | { status: "processing"; progress?: number }
  | { status: "failed"; error: string }
  | { status: "succeeded"; url: string; previewUrl?: string };

async function jsonRequest<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
  if (!response.ok) {
    const message = payload?.message || payload?.error || payload?.detail || `HTTP ${response.status}`;
    throw new Error(typeof message === "string" ? message : JSON.stringify(message));
  }
  return payload as T;
}

function bearer(apiKey: string): HeadersInit {
  return { Authorization: `Bearer ${apiKey}` };
}

function blobBytes(bytes: Uint8Array): ArrayBuffer {
  return new Uint8Array(bytes).buffer;
}

function toDataUri(input: StoredInput): string {
  let binary = "";
  for (const byte of input.bytes) binary += String.fromCharCode(byte);
  return `data:${input.contentType};base64,${btoa(binary)}`;
}

function tryOnPrompt() {
  return [
    "Create a photorealistic virtual try-on image.",
    "The first reference is the person and the second reference is the garment.",
    "Dress the same person in the exact garment while preserving identity, face, body shape, pose, background, lighting, garment color, logos, texture and construction.",
    "Return one natural full-body fashion photo. Do not add text or accessories.",
  ].join(" ");
}

export async function testProviderConnection(config: RuntimeProviderConfig): Promise<string[]> {
  const base = config.baseUrl.replace(/\/+$/, "");
  if (config.providerId === "gemini-image") {
    const data = await jsonRequest<{ models?: Array<{ name?: string }> }>(
      `${base}/models?key=${encodeURIComponent(config.apiKey)}`,
      { headers: { "x-goog-api-key": config.apiKey } },
    );
    return (data.models ?? []).map((model) => model.name?.replace(/^models\//, "")).filter(Boolean) as string[];
  }
  if (config.providerId === "fashn") {
    const data = await jsonRequest<{ credits?: number }>(`${base}/credits`, { headers: bearer(config.apiKey) });
    return [`余额 ${data.credits ?? "已验证"} credits`];
  }
  if (config.providerId === "meshy") {
    await jsonRequest(`${base}/image-to-3d?page_size=1`, { headers: bearer(config.apiKey) });
    return [config.model];
  }
  if (config.providerId === "tripo") {
    await jsonRequest(`${base}/tasks?limit=1`, { headers: bearer(config.apiKey) });
    return [config.model];
  }

  const data = await jsonRequest<{ data?: Array<{ id?: string }> }>(`${base}/models`, {
    headers: bearer(config.apiKey),
  });
  return (data.data ?? []).map((model) => model.id).filter(Boolean) as string[];
}

export async function startAvatarGeneration(
  config: RuntimeProviderConfig,
  person: StoredInput,
): Promise<StartResult> {
  const base = config.baseUrl.replace(/\/+$/, "");
  if (config.providerId === "meshy") {
    const data = await jsonRequest<{ result: string }>(`${base}/image-to-3d`, {
      method: "POST",
      headers: { ...bearer(config.apiKey), "Content-Type": "application/json" },
      body: JSON.stringify({
        image_url: toDataUri(person),
        model_type: "standard",
        ai_model: config.model,
        pose_mode: "a-pose",
        target_formats: ["glb"],
        enable_pbr: true,
        should_texture: true,
      }),
    });
    return { mode: "async", externalJobId: data.result };
  }

  if (config.providerId === "tripo") {
    const upload = new FormData();
    upload.append("file", new File([blobBytes(person.bytes)], "portrait.jpg", { type: person.contentType }));
    const uploaded = await jsonRequest<{ data?: { file_token?: string }; file_token?: string }>(
      `${base}/files/upload`,
      { method: "POST", headers: bearer(config.apiKey), body: upload },
    );
    const fileToken = uploaded.data?.file_token || uploaded.file_token;
    if (!fileToken) throw new Error("Tripo 未返回文件令牌。");
    const generated = await jsonRequest<{ data: { task_id: string } }>(
      `${base}/generation/image-to-model`,
      {
        method: "POST",
        headers: { ...bearer(config.apiKey), "Content-Type": "application/json" },
        body: JSON.stringify({
          input: fileToken,
          model: config.model,
          texture: true,
          pbr: true,
          texture_quality: "detailed",
          enable_image_autofix: true,
          orientation: "align_image",
        }),
      },
    );
    return { mode: "async", externalJobId: generated.data.task_id };
  }

  throw new Error("该服务商不支持 3D 数字人生成。");
}

export async function pollAvatarGeneration(
  config: RuntimeProviderConfig,
  externalJobId: string,
): Promise<PollResult> {
  const base = config.baseUrl.replace(/\/+$/, "");
  if (config.providerId === "meshy") {
    const data = await jsonRequest<{
      status: string;
      progress?: number;
      model_urls?: { glb?: string };
      thumbnail_url?: string;
      task_error?: { message?: string };
    }>(`${base}/image-to-3d/${encodeURIComponent(externalJobId)}`, {
      headers: bearer(config.apiKey),
    });
    if (data.status === "SUCCEEDED" && data.model_urls?.glb) {
      return { status: "succeeded", url: data.model_urls.glb, previewUrl: data.thumbnail_url };
    }
    if (["FAILED", "CANCELED"].includes(data.status)) {
      return { status: "failed", error: data.task_error?.message || `Meshy 任务${data.status}` };
    }
    return { status: "processing", progress: data.progress };
  }

  if (config.providerId === "tripo") {
    const response = await jsonRequest<{
      data: {
        status: string;
        progress?: number;
        output?: { model_url?: string; rendered_image_url?: string };
        message?: string;
      };
    }>(`${base}/tasks/${encodeURIComponent(externalJobId)}`, { headers: bearer(config.apiKey) });
    const data = response.data;
    if (data.status === "success" && data.output?.model_url) {
      return { status: "succeeded", url: data.output.model_url, previewUrl: data.output.rendered_image_url };
    }
    if (["failed", "cancelled", "banned"].includes(data.status)) {
      return { status: "failed", error: data.message || `Tripo 任务${data.status}` };
    }
    return { status: "processing", progress: data.progress };
  }

  throw new Error("无法查询该 3D 服务商的任务状态。");
}

export async function startTryOnGeneration(
  config: RuntimeProviderConfig,
  person: StoredInput,
  garment: StoredInput,
): Promise<StartResult> {
  const base = config.baseUrl.replace(/\/+$/, "");
  if (config.providerId === "fashn") {
    const data = await jsonRequest<{ id: string }>(`${base}/run`, {
      method: "POST",
      headers: { ...bearer(config.apiKey), "Content-Type": "application/json" },
      body: JSON.stringify({
        model_name: config.model,
        inputs: {
          product_image: toDataUri(garment),
          model_image: toDataUri(person),
          resolution: "1k",
          generation_mode: "balanced",
          output_format: "png",
        },
      }),
    });
    return { mode: "async", externalJobId: data.id };
  }

  if (config.providerId === "gemini-image") {
    const data = await jsonRequest<{
      output_image?: { data?: string; mime_type?: string };
      steps?: Array<{ content?: Array<{ type?: string; data?: string; mime_type?: string }> }>;
    }>(`${base}/interactions`, {
      method: "POST",
      headers: { "x-goog-api-key": config.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.model,
        input: [
          { type: "text", text: tryOnPrompt() },
          { type: "image", mime_type: person.contentType, data: toDataUri(person).split(",")[1] },
          { type: "image", mime_type: garment.contentType, data: toDataUri(garment).split(",")[1] },
        ],
        response_format: { type: "image", aspect_ratio: "3:4", image_size: "1K" },
      }),
    });
    const fallback = data.steps?.flatMap((step) => step.content ?? []).find((block) => block.type === "image");
    const encoded = data.output_image?.data || fallback?.data;
    if (!encoded) throw new Error("Gemini 未返回图像结果。");
    const binary = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
    return {
      mode: "complete",
      bytes: binary.buffer,
      contentType: data.output_image?.mime_type || fallback?.mime_type || "image/png",
    };
  }

  if (["openai-image", "openai-compatible"].includes(config.providerId)) {
    const form = new FormData();
    form.append("model", config.model);
    form.append("prompt", tryOnPrompt());
    form.append("image[]", new File([blobBytes(person.bytes)], "person.png", { type: person.contentType }));
    form.append("image[]", new File([blobBytes(garment.bytes)], "garment.png", { type: garment.contentType }));
    form.append("quality", "high");
    form.append("size", "1024x1536");
    form.append("output_format", "png");
    const data = await jsonRequest<{ data?: Array<{ b64_json?: string }> }>(`${base}/images/edits`, {
      method: "POST",
      headers: bearer(config.apiKey),
      body: form,
    });
    const encoded = data.data?.[0]?.b64_json;
    if (!encoded) throw new Error("图像模型未返回可用结果。");
    const binary = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
    return { mode: "complete", bytes: binary.buffer, contentType: "image/png" };
  }

  throw new Error("该服务商不支持虚拟试衣。");
}

export async function pollTryOnGeneration(
  config: RuntimeProviderConfig,
  externalJobId: string,
): Promise<PollResult> {
  const base = config.baseUrl.replace(/\/+$/, "");
  if (config.providerId !== "fashn") throw new Error("该试衣服务商不需要异步轮询。");
  const data = await jsonRequest<{
    status: string;
    output?: string[];
    error?: { message?: string } | string | null;
  }>(`${base}/status/${encodeURIComponent(externalJobId)}`, {
    headers: bearer(config.apiKey),
  });
  if (data.status === "completed" && data.output?.[0]) {
    return { status: "succeeded", url: data.output[0] };
  }
  if (data.status === "failed") {
    const error = typeof data.error === "string" ? data.error : data.error?.message;
    return { status: "failed", error: error || "FASHN 试穿任务失败。" };
  }
  return { status: "processing" };
}
