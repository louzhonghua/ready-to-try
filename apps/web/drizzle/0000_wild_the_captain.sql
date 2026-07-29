CREATE TABLE `ai_provider_configs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_email` text NOT NULL,
	`capability` text NOT NULL,
	`provider_id` text NOT NULL,
	`label` text NOT NULL,
	`api_key_ciphertext` text NOT NULL,
	`api_key_hint` text NOT NULL,
	`base_url` text NOT NULL,
	`model` text NOT NULL,
	`options_json` text DEFAULT '{}' NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `provider_user_capability_provider_idx` ON `ai_provider_configs` (`user_email`,`capability`,`provider_id`);--> statement-breakpoint
CREATE INDEX `provider_user_active_idx` ON `ai_provider_configs` (`user_email`,`capability`,`active`);--> statement-breakpoint
CREATE TABLE `avatars` (
	`id` text PRIMARY KEY NOT NULL,
	`user_email` text NOT NULL,
	`name` text DEFAULT '我的数字人' NOT NULL,
	`source_key` text NOT NULL,
	`source_type` text NOT NULL,
	`model_key` text,
	`preview_key` text,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `avatar_user_idx` ON `avatars` (`user_email`,`created_at`);--> statement-breakpoint
CREATE TABLE `garments` (
	`id` text PRIMARY KEY NOT NULL,
	`user_email` text NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`image_key` text NOT NULL,
	`image_type` text NOT NULL,
	`color` text DEFAULT '#6d4aff' NOT NULL,
	`glb_key` text,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `garment_user_idx` ON `garments` (`user_email`,`created_at`);--> statement-breakpoint
CREATE TABLE `generation_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`user_email` text NOT NULL,
	`kind` text NOT NULL,
	`status` text NOT NULL,
	`provider_id` text NOT NULL,
	`provider_config_id` text NOT NULL,
	`external_job_id` text,
	`avatar_id` text NOT NULL,
	`garment_id` text,
	`result_key` text,
	`model_key` text,
	`error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `job_user_idx` ON `generation_jobs` (`user_email`,`created_at`);--> statement-breakpoint
CREATE INDEX `job_status_idx` ON `generation_jobs` (`status`,`updated_at`);