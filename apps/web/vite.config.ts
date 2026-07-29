import vinext from "vinext";
import { defineConfig } from "vite";
import { sites } from "./build/sites-vite-plugin";
import hostingConfig from "../../.openai/hosting.json";

const { d1, r2 } = hostingConfig;

export default defineConfig((async () => {
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    plugins: [
      vinext(),
      sites(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        config: {
          main: "./worker/index.ts",
          compatibility_date: "2026-07-29",
          compatibility_flags: ["nodejs_compat"],
          d1_databases: d1
            ? [{ binding: d1, database_name: "ready-to-try", database_id: "00000000-0000-4000-8000-000000000000" }]
            : [],
          r2_buckets: r2 ? [{ binding: r2, bucket_name: "ready-to-try-uploads" }] : [],
        },
      }),
    ],
  };
}) as never);
