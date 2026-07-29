import type {
  AIProviderConfig,
  AIProviderPreset,
  Avatar,
  Garment,
  Job,
  AICapability,
} from "@ready-to-try/contracts";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { detail?: string } | null;
    throw new Error(payload?.detail || `请求失败（${response.status}）`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  providers: () => request<AIProviderPreset[]>("/api/providers"),
  configs: () => request<AIProviderConfig[]>("/api/ai-config"),
  saveConfig: (input: {
    capability: AICapability;
    providerId: string;
    apiKey?: string;
    baseUrl: string;
    model: string;
    label?: string;
  }) => request<AIProviderConfig>("/api/ai-config", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  }),
  testConfig: (input: {
    configId?: string;
    capability: AICapability;
    providerId: string;
    apiKey?: string;
    baseUrl: string;
    model: string;
  }) => request<{ ok: boolean; message: string; models: string[] }>("/api/ai-config/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  }),
  deleteConfig: (id: string) => request<{ ok: boolean }>(`/api/ai-config?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  }),
  avatars: () => request<Avatar[]>("/api/avatars"),
  garments: () => request<Garment[]>("/api/garments"),
  job: (id: string) => request<Job>(`/api/jobs/${encodeURIComponent(id)}`),
  async createAvatar(file: File) {
    const body = new FormData();
    body.append("photo", file);
    return request<Avatar>("/api/avatars", { method: "POST", body });
  },
  async createGarment(file: File, name: string, category: Garment["category"]) {
    const body = new FormData();
    body.append("image", file);
    body.append("name", name);
    body.append("category", category);
    return request<Garment>("/api/garments", { method: "POST", body });
  },
  generateAvatar: (avatarId: string) => request<Job>(
    `/api/avatars/${encodeURIComponent(avatarId)}/generate`,
    { method: "POST" },
  ),
  createTryOn: (avatarId: string, garmentId: string) => request<Job>("/api/try-ons", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ avatarId, garmentId }),
  }),
};
