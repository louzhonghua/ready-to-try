import { webcrypto } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret } from "./crypto";

describe("provider secret encryption", () => {
  beforeAll(() => {
    Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
  });

  it("round-trips a key without storing plaintext", async () => {
    const masterKey = "test-master-key-with-at-least-32-characters";
    const encrypted = await encryptSecret("sk-private-example", masterKey);

    expect(encrypted).toMatch(/^v1\./);
    expect(encrypted).not.toContain("sk-private-example");
    await expect(decryptSecret(encrypted, masterKey)).resolves.toBe("sk-private-example");
  });

  it("rejects short server encryption keys", async () => {
    await expect(encryptSecret("secret", "too-short")).rejects.toThrow("32");
  });

  it("cannot decrypt with a different server key", async () => {
    const encrypted = await encryptSecret("secret", "first-master-key-with-at-least-32-chars");
    await expect(
      decryptSecret(encrypted, "second-master-key-with-at-least-32-chars"),
    ).rejects.toThrow();
  });
});
