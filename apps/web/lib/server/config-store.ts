import type { AICapability, AIProviderConfig } from "@ready-to-try/contracts";
import { decryptSecret, encryptSecret } from "./crypto";
import { getDb } from "./db";
import { getRuntimeEnv } from "./runtime";

type ConfigRow = {
  id: string;
  userEmail: string;
  capability: AICapability;
  providerId: string;
  label: string;
  apiKeyCiphertext: string;
  apiKeyHint: string;
  baseUrl: string;
  model: string;
  optionsJson: string;
  active: number;
  updatedAt: number;
};

function selectColumns() {
  return `id, user_email as userEmail, capability, provider_id as providerId,
    label, api_key_ciphertext as apiKeyCiphertext, api_key_hint as apiKeyHint,
    base_url as baseUrl, model, options_json as optionsJson,
    active, updated_at as updatedAt`;
}

function toPublicConfig(row: ConfigRow): AIProviderConfig {
  return {
    id: row.id,
    capability: row.capability,
    providerId: row.providerId,
    label: row.label,
    baseUrl: row.baseUrl,
    model: row.model,
    hasApiKey: Boolean(row.apiKeyCiphertext),
    apiKeyHint: row.apiKeyHint,
    active: Boolean(row.active),
    updatedAt: new Date(row.updatedAt).toISOString(),
  };
}

export async function listProviderConfigs(userEmail: string): Promise<AIProviderConfig[]> {
  const rows = await getDb()
    .prepare(`select ${selectColumns()} from ai_provider_configs where user_email = ? order by capability, updated_at desc`)
    .bind(userEmail)
    .all<ConfigRow>();
  return rows.results.map(toPublicConfig);
}

export async function getProviderConfig(
  userEmail: string,
  capability: AICapability,
  configId?: string,
): Promise<(ConfigRow & { apiKey: string }) | null> {
  const query = configId
    ? `select ${selectColumns()} from ai_provider_configs where id = ? and user_email = ?`
    : `select ${selectColumns()} from ai_provider_configs where user_email = ? and capability = ? and active = 1 order by updated_at desc limit 1`;
  const row = configId
    ? await getDb().prepare(query).bind(configId, userEmail).first<ConfigRow>()
    : await getDb().prepare(query).bind(userEmail, capability).first<ConfigRow>();
  if (!row) return null;
  return {
    ...row,
    apiKey: await decryptSecret(row.apiKeyCiphertext, getRuntimeEnv().AI_CONFIG_ENCRYPTION_KEY),
  };
}

export async function saveProviderConfig(input: {
  userEmail: string;
  capability: AICapability;
  providerId: string;
  label: string;
  apiKey?: string;
  baseUrl: string;
  model: string;
}): Promise<AIProviderConfig> {
  const db = getDb();
  const existing = await db
    .prepare(`select ${selectColumns()} from ai_provider_configs where user_email = ? and capability = ? and provider_id = ?`)
    .bind(input.userEmail, input.capability, input.providerId)
    .first<ConfigRow>();

  const apiKey = input.apiKey?.trim();
  if (!apiKey && !existing) throw new Error("首次保存时必须填写 API Key。");
  const ciphertext = apiKey
    ? await encryptSecret(apiKey, getRuntimeEnv().AI_CONFIG_ENCRYPTION_KEY)
    : existing!.apiKeyCiphertext;
  const hint = apiKey ? `••••${apiKey.slice(-4)}` : existing!.apiKeyHint;
  const id = existing?.id ?? crypto.randomUUID();
  const now = Date.now();

  await db.batch([
    db.prepare("update ai_provider_configs set active = 0 where user_email = ? and capability = ?")
      .bind(input.userEmail, input.capability),
    db.prepare(
      `insert into ai_provider_configs
       (id, user_email, capability, provider_id, label, api_key_ciphertext, api_key_hint,
        base_url, model, options_json, active, created_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, '{}', 1, ?, ?)
       on conflict(user_email, capability, provider_id) do update set
        label = excluded.label,
        api_key_ciphertext = excluded.api_key_ciphertext,
        api_key_hint = excluded.api_key_hint,
        base_url = excluded.base_url,
        model = excluded.model,
        active = 1,
        updated_at = excluded.updated_at`,
    ).bind(
      id,
      input.userEmail,
      input.capability,
      input.providerId,
      input.label,
      ciphertext,
      hint,
      input.baseUrl.replace(/\/+$/, ""),
      input.model,
      now,
      now,
    ),
  ]);

  const row = await db
    .prepare(`select ${selectColumns()} from ai_provider_configs where id = ?`)
    .bind(id)
    .first<ConfigRow>();
  if (!row) throw new Error("保存 AI 配置失败。");
  return toPublicConfig(row);
}

export async function deleteProviderConfig(userEmail: string, configId: string): Promise<void> {
  await getDb().prepare("delete from ai_provider_configs where id = ? and user_email = ?").bind(configId, userEmail).run();
}
