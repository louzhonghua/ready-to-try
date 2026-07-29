import { getRuntimeEnv } from "./runtime";

export function getDb(): D1Database {
  return getRuntimeEnv().DB;
}

export async function cleanupExpiredAssets(userEmail: string): Promise<void> {
  const now = Date.now();
  const db = getDb();
  const bucket = getRuntimeEnv().UPLOADS;
  const [avatarRows, garmentRows, jobRows] = await Promise.all([
    db.prepare(
      "select source_key as sourceKey, model_key as modelKey, preview_key as previewKey from avatars where user_email = ? and expires_at < ?",
    ).bind(userEmail, now).all<{ sourceKey: string; modelKey: string | null; previewKey: string | null }>(),
    db.prepare(
      "select image_key as imageKey, glb_key as glbKey from garments where user_email = ? and expires_at < ?",
    ).bind(userEmail, now).all<{ imageKey: string; glbKey: string | null }>(),
    db.prepare(
      "select result_key as resultKey, model_key as modelKey from generation_jobs where user_email = ? and expires_at < ?",
    ).bind(userEmail, now).all<{ resultKey: string | null; modelKey: string | null }>(),
  ]);

  const keys = new Set<string>();
  for (const row of avatarRows.results) {
    keys.add(row.sourceKey);
    if (row.modelKey) keys.add(row.modelKey);
    if (row.previewKey) keys.add(row.previewKey);
  }
  for (const row of garmentRows.results) {
    keys.add(row.imageKey);
    if (row.glbKey) keys.add(row.glbKey);
  }
  for (const row of jobRows.results) {
    if (row.resultKey) keys.add(row.resultKey);
    if (row.modelKey) keys.add(row.modelKey);
  }
  if (keys.size) await bucket.delete([...keys]);

  await db.batch([
    db.prepare("delete from generation_jobs where user_email = ? and expires_at < ?").bind(userEmail, now),
    db.prepare("delete from avatars where user_email = ? and expires_at < ?").bind(userEmail, now),
    db.prepare("delete from garments where user_email = ? and expires_at < ?").bind(userEmail, now),
  ]);
}
