import type { AICapability, AIProviderPreset } from "@ready-to-try/contracts";

export const AI_PROVIDER_PRESETS: AIProviderPreset[] = [
  {
    id: "fashn",
    capability: "try_on",
    name: "FASHN",
    description: "专用虚拟试衣模型，服装保真度高，适合电商与真实穿搭预览。",
    defaultBaseUrl: "https://api.fashn.ai/v1",
    defaultModel: "tryon-max",
    models: [
      { id: "tryon-max", name: "Try-On Max", description: "推荐，细节与服装一致性最佳" },
      { id: "tryon-v1.6", name: "Try-On v1.6", description: "稳定、速度快、成本更低" },
    ],
    recommended: true,
  },
  {
    id: "openai-image",
    capability: "try_on",
    name: "OpenAI",
    description: "使用 GPT Image 多图编辑生成试穿效果，适合自然语言控制穿搭细节。",
    defaultBaseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-image-1.5",
    models: [
      { id: "gpt-image-1.5", name: "GPT Image 1.5", description: "推荐，最高质量" },
      { id: "gpt-image-1", name: "GPT Image 1", description: "成熟稳定" },
      { id: "gpt-image-1-mini", name: "GPT Image 1 Mini", description: "更快、更经济" },
    ],
  },
  {
    id: "gemini-image",
    capability: "try_on",
    name: "Google Gemini",
    description: "使用 Gemini 原生图像编辑，支持人物与服装多参考图。",
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
    defaultModel: "gemini-3.1-flash-image",
    models: [
      { id: "gemini-3.1-flash-image", name: "Gemini 3.1 Flash Image", description: "推荐，质量、速度与成本均衡" },
      { id: "gemini-3.1-flash-lite-image", name: "Gemini 3.1 Flash Lite Image", description: "低延迟、低成本" },
      { id: "gemini-3-pro-image", name: "Gemini 3 Pro Image", description: "专业级复杂图像编辑" },
    ],
  },
  {
    id: "openai-compatible",
    capability: "try_on",
    name: "OpenAI 兼容接口",
    description: "适配支持 /images/edits 的第三方或自部署接口，可自定义地址和模型。",
    defaultBaseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-image-1.5",
    models: [{ id: "custom", name: "自定义模型", description: "填写服务商提供的模型 ID" }],
    supportsCustomBaseUrl: true,
  },
  {
    id: "meshy",
    capability: "avatar_3d",
    name: "Meshy",
    description: "从单张人物图生成 GLB，支持 A-Pose、纹理与 PBR。",
    defaultBaseUrl: "https://api.meshy.ai/openapi/v1",
    defaultModel: "latest",
    models: [
      { id: "latest", name: "Meshy 最新模型", description: "推荐，自动使用当前最佳模型" },
      { id: "meshy-6", name: "Meshy 6", description: "固定版本，结果更可复现" },
    ],
    recommended: true,
  },
  {
    id: "tripo",
    capability: "avatar_3d",
    name: "Tripo",
    description: "从人物图生成带纹理的 3D 模型，支持 GLB 与 PBR。",
    defaultBaseUrl: "https://openapi.tripo3d.ai/v3",
    defaultModel: "v3.1-20260211",
    models: [
      { id: "v3.1-20260211", name: "Tripo v3.1", description: "推荐，最新高质量模型" },
      { id: "v3.0-20250812", name: "Tripo v3.0", description: "稳定版本" },
    ],
  },
];

export function getProviderPreset(capability: AICapability, providerId: string) {
  return AI_PROVIDER_PRESETS.find(
    (provider) => provider.capability === capability && provider.id === providerId,
  );
}
