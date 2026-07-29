import { access, cp, mkdir, rm } from "node:fs/promises";
import { resolve } from "node:path";
import type { Plugin } from "vite";

export function sites(): Plugin {
  let projectRoot = process.cwd();

  return {
    name: "ready-to-try-sites",
    apply: "build",
    configResolved(config) {
      projectRoot = config.root;
    },
    async closeBundle() {
      const outputDirectory = resolve(projectRoot, "dist", ".openai");
      const hostingConfig = resolve(projectRoot, "..", "..", ".openai", "hosting.json");
      const drizzleSource = resolve(projectRoot, "drizzle");
      await rm(outputDirectory, { recursive: true, force: true });
      await mkdir(outputDirectory, { recursive: true });
      await cp(hostingConfig, resolve(outputDirectory, "hosting.json"));
      try {
        await access(drizzleSource);
        await cp(drizzleSource, resolve(outputDirectory, "drizzle"), { recursive: true });
      } catch {
        // Database migrations are optional until a schema is introduced.
      }
    },
  };
}
