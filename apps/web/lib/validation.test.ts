import { describe, expect, it } from "vitest";
import { validatePortrait } from "./validation";

describe("validatePortrait", () => {
  it("accepts a supported portrait", () => expect(validatePortrait(new File(["a"], "portrait.jpg", { type: "image/jpeg" }))).toBeNull());
  it("rejects unsupported formats", () => expect(validatePortrait(new File(["a"], "portrait.gif", { type: "image/gif" }))).toContain("JPG"));
  it("rejects oversized images", () => expect(validatePortrait(new File([new Uint8Array(10 * 1024 * 1024 + 1)], "portrait.png", { type: "image/png" }))).toContain("10 MB"));
});
