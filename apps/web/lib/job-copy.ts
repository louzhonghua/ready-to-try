import type { Job } from "@ready-to-try/contracts";

export function jobStatusCopy(job: Job): string {
  if (job.status === "succeeded") return "生成完成";
  if (job.status === "failed") return "生成失败";
  if (typeof job.progress === "number") return `生成中 ${Math.round(job.progress)}%`;
  return job.status === "queued" ? "任务排队中" : "正在生成";
}

export function jobActionCopy(job: Job | null, defaultCopy: string): string {
  return job?.status === "failed" ? "重试生成" : defaultCopy;
}
