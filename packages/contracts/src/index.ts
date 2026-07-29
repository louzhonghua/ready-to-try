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
}

export interface Garment {
  id: string;
  name: string;
  category: "tops" | "dresses" | "outerwear";
  imageUrl: string;
  color: string;
  glbUrl?: string | null;
}
