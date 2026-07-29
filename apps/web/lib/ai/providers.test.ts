import { describe, expect, it } from "vitest";
import { AI_PROVIDER_PRESETS, getProviderPreset } from "./providers";

describe("AI provider presets", () => {
  it("offers friendly choices for both required capabilities", () => {
    expect(AI_PROVIDER_PRESETS.filter((item) => item.capability === "try_on").length).toBeGreaterThanOrEqual(4);
    expect(AI_PROVIDER_PRESETS.filter((item) => item.capability === "avatar_3d").length).toBeGreaterThanOrEqual(2);
  });

  it("has one recommended provider per capability", () => {
    for (const capability of ["try_on", "avatar_3d"] as const) {
      expect(AI_PROVIDER_PRESETS.filter((item) => item.capability === capability && item.recommended)).toHaveLength(1);
    }
  });

  it("uses current production defaults", () => {
    expect(getProviderPreset("try_on", "openai-image")?.defaultModel).toBe("gpt-image-1.5");
    expect(getProviderPreset("avatar_3d", "meshy")?.defaultModel).toBe("latest");
  });
});
