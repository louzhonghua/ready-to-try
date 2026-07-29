export const JOB_STATUSES = ["queued", "processing", "succeeded", "failed"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export type JobKind = "avatar_3d" | "try_on";

export interface Job {
  id: string;
  kind: JobKind;
  status: JobStatus;
  error?: string | null;
  resultUrl?: string | null;
  modelUrl?: string | null;
  progress?: number | null;
}

export interface Garment {
  id: string;
  name: string;
  category: "tops" | "dresses" | "outerwear";
  imageUrl: string;
  color: string;
  glbUrl?: string | null;
}

export interface Avatar {
  id: string;
  name: string;
  sourceUrl: string;
  modelUrl?: string | null;
  createdAt: string;
}

export type AICapability = "try_on" | "avatar_3d";

export interface AIProviderPreset {
  id: string;
  capability: AICapability;
  name: string;
  description: string;
  defaultBaseUrl: string;
  defaultModel: string;
  models: Array<{ id: string; name: string; description: string }>;
  recommended?: boolean;
  supportsCustomBaseUrl?: boolean;
}

export interface AIProviderConfig {
  id: string;
  capability: AICapability;
  providerId: string;
  label: string;
  baseUrl: string;
  model: string;
  hasApiKey: boolean;
  apiKeyHint: string;
  active: boolean;
  updatedAt: string;
}
