import { NextRequest, NextResponse } from "next/server";
import type { AICapability } from "@ready-to-try/contracts";
import { getProviderPreset } from "@/lib/ai/providers";
import { requireUserEmail } from "@/lib/server/auth";
import { getProviderConfig } from "@/lib/server/config-store";
import { testProviderConnection } from "@/lib/server/provider-adapters";
import { jsonError } from "@/lib/server/api-response";

export async function POST(request: NextRequest) {
  try {
    const userEmail = await requireUserEmail();
    const body = await request.json() as {
      configId?: string;
      capability?: AICapability;
      providerId?: string;
      apiKey?: string;
      baseUrl?: string;
      model?: string;
    };
    if (!body.capability || !body.providerId) throw new Error("请选择服务商。");
    const preset = getProviderPreset(body.capability, body.providerId);
    if (!preset) throw new Error("不支持该服务商。");
    const stored = body.configId
      ? await getProviderConfig(userEmail, body.capability, body.configId)
      : null;
    const apiKey = body.apiKey?.trim() || stored?.apiKey;
    if (!apiKey) throw new Error("请填写 API Key。");
    const models = await testProviderConnection({
      id: stored?.id || "test",
      capability: body.capability,
      providerId: body.providerId,
      apiKey,
      baseUrl: (body.baseUrl || stored?.baseUrl || preset.defaultBaseUrl).replace(/\/+$/, ""),
      model: body.model || stored?.model || preset.defaultModel,
    });
    return NextResponse.json({ ok: true, message: "连接成功", models: models.slice(0, 50) });
  } catch (error) {
    return jsonError(error);
  }
}
