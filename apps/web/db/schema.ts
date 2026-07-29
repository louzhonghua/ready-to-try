import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const aiProviderConfigs = sqliteTable(
  "ai_provider_configs",
  {
    id: text("id").primaryKey(),
    userEmail: text("user_email").notNull(),
    capability: text("capability", { enum: ["try_on", "avatar_3d"] }).notNull(),
    providerId: text("provider_id").notNull(),
    label: text("label").notNull(),
    apiKeyCiphertext: text("api_key_ciphertext").notNull(),
    apiKeyHint: text("api_key_hint").notNull(),
    baseUrl: text("base_url").notNull(),
    model: text("model").notNull(),
    optionsJson: text("options_json").notNull().default("{}"),
    active: integer("active", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("provider_user_capability_provider_idx").on(
      table.userEmail,
      table.capability,
      table.providerId,
    ),
    index("provider_user_active_idx").on(table.userEmail, table.capability, table.active),
  ],
);

export const avatars = sqliteTable(
  "avatars",
  {
    id: text("id").primaryKey(),
    userEmail: text("user_email").notNull(),
    name: text("name").notNull().default("我的数字人"),
    sourceKey: text("source_key").notNull(),
    sourceType: text("source_type").notNull(),
    modelKey: text("model_key"),
    previewKey: text("preview_key"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("avatar_user_idx").on(table.userEmail, table.createdAt)],
);

export const garments = sqliteTable(
  "garments",
  {
    id: text("id").primaryKey(),
    userEmail: text("user_email").notNull(),
    name: text("name").notNull(),
    category: text("category", { enum: ["tops", "dresses", "outerwear"] }).notNull(),
    imageKey: text("image_key").notNull(),
    imageType: text("image_type").notNull(),
    color: text("color").notNull().default("#6d4aff"),
    glbKey: text("glb_key"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("garment_user_idx").on(table.userEmail, table.createdAt)],
);

export const generationJobs = sqliteTable(
  "generation_jobs",
  {
    id: text("id").primaryKey(),
    userEmail: text("user_email").notNull(),
    kind: text("kind", { enum: ["avatar_3d", "try_on"] }).notNull(),
    status: text("status", { enum: ["queued", "processing", "succeeded", "failed"] }).notNull(),
    providerId: text("provider_id").notNull(),
    providerConfigId: text("provider_config_id").notNull(),
    externalJobId: text("external_job_id"),
    avatarId: text("avatar_id").notNull(),
    garmentId: text("garment_id"),
    resultKey: text("result_key"),
    modelKey: text("model_key"),
    error: text("error"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    index("job_user_idx").on(table.userEmail, table.createdAt),
    index("job_status_idx").on(table.status, table.updatedAt),
  ],
);
