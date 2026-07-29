import type { Garment, Job } from "@ready-to-try/contracts";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";
const demoHeaders = { "X-User-Id": "demo-user" };
const previewAvatars = new Map<string, string>();

function previewJob(kind: Job["kind"], resultUrl?: string): Job {
  return { id: `preview-${crypto.randomUUID()}`, kind, status: "succeeded", resultUrl: resultUrl ?? null, modelUrl: null };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { ...init, headers: { ...demoHeaders, ...init?.headers } });
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.detail ?? "请求失败，请重试");
  return response.json() as Promise<T>;
}

export const api = {
  garments: () => API_URL ? request<Garment[]>("/garments") : Promise.resolve([]),
  job: (id: string) => API_URL ? request<Job>(`/jobs/${id}`) : Promise.resolve(previewJob(id.includes("try") ? "try_on" : "avatar_3d")),
  async createAvatar(file: File) {
    if (!API_URL) {
      const id = crypto.randomUUID(); const sourceUrl = URL.createObjectURL(file);
      previewAvatars.set(id, sourceUrl); return { id, sourceUrl };
    }
    const body = new FormData(); body.append("photo", file);
    return request<{ id: string; sourceUrl: string }>("/avatars", { method: "POST", body });
  },
  generateAvatar: (avatarId: string) => API_URL ? request<Job>(`/avatars/${avatarId}/generate-3d`, { method: "POST" }) : Promise.resolve(previewJob("avatar_3d")),
  createTryOn: (avatarId: string, garmentId: string) => API_URL ? request<Job>("/try-ons", { method: "POST", body: JSON.stringify({ avatar_id: avatarId, garment_id: garmentId }), headers: { "Content-Type": "application/json" } }) : Promise.resolve(previewJob("try_on", previewAvatars.get(avatarId))),
};
