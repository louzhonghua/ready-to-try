import { NextRequest, NextResponse } from "next/server";
import type { AICapability } from "@ready-to-try/contracts";
import { getProviderPreset } from "@/lib/ai/providers";
import { requireUserEmail } from "@/lib/server/auth";
import {
  deleteProviderConfig,
  listProviderConfigs,
  saveProviderConfig,
} from "@/lib/server/config-store";
import { jsonError } from "@/lib/server/api-response";

export async function GET() {
  try {
    return NextResponse.json(await listProviderConfigs(await requireUserEmail()));
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const userEmail = await requireUserEmail();
    const body = await request.json() as {
      capability?: AICapability;
      providerId?: string;
      apiKey?: string;
      baseUrl?: string;
      model?: string;
      label?: string;
    };
    if (!body.capability || !body.providerId) throw new Error("请选择 AI 能力和服务商。");
    const preset = getProviderPreset(body.capability, body.providerId);
    if (!preset) throw new Error("不支持该 AI 服务商。");
    const baseUrl = (body.baseUrl || preset.defaultBaseUrl).trim();
    const model = (body.model || preset.defaultModel).trim();
    if (!baseUrl.startsWith("https://") && process.env.NODE_ENV === "production") {
      throw new Error("线上环境仅允许 HTTPS API 地址。");
    }
    if (!model) throw new Error("请填写模型 ID。");
    const saved = await saveProviderConfig({
      userEmail,
      capability: body.capability,
      providerId: body.providerId,
      label: body.label?.trim() || preset.name,
      apiKey: body.apiKey,
      baseUrl,
      model,
    });
    return NextResponse.json(saved);
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) throw new Error("缺少配置 ID。");
    await deleteProviderConfig(await requireUserEmail(), id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}
