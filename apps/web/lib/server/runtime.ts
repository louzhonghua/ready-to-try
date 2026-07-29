import { env } from "cloudflare:workers";

export type RuntimeEnv = {
  DB: D1Database;
  UPLOADS: R2Bucket;
  AI_CONFIG_ENCRYPTION_KEY: string;
};

export function getRuntimeEnv(): RuntimeEnv {
  const runtime = env as unknown as RuntimeEnv;
  if (!runtime.DB || !runtime.UPLOADS) {
    throw new Error("站点存储尚未完成配置，请稍后重试。");
  }
  return runtime;
}
