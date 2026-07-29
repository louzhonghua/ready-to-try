import { afterEach, describe, expect, it, vi } from "vitest";
import {
  pollAvatarGeneration,
  pollTryOnGeneration,
  startAvatarGeneration,
  startTryOnGeneration,
  testProviderConnection,
  type RuntimeProviderConfig,
} from "./provider-adapters";

const person = {
  bytes: new Uint8Array([1, 2, 3]),
  contentType: "image/jpeg",
  key: "person.jpg",
};
const garment = {
  bytes: new Uint8Array([4, 5, 6]),
  contentType: "image/png",
  key: "garment.png",
};

function config(overrides: Partial<RuntimeProviderConfig>): RuntimeProviderConfig {
  return {
    id: "config-1",
    capability: "try_on",
    providerId: "fashn",
    apiKey: "provider-secret",
    baseUrl: "https://provider.example/v1",
    model: "tryon-max",
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("AI provider adapters", () => {
  it("starts and completes a FASHN try-on job", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ id: "prediction-1" }))
      .mockResolvedValueOnce(jsonResponse({
        status: "completed",
        output: ["https://cdn.example/result.png"],
      }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(startTryOnGeneration(config({}), person, garment)).resolves.toEqual({
      mode: "async",
      externalJobId: "prediction-1",
    });
    await expect(pollTryOnGeneration(config({}), "prediction-1")).resolves.toEqual({
      status: "succeeded",
      url: "https://cdn.example/result.png",
    });

    const request = fetchMock.mock.calls[0];
    expect(request[0]).toBe("https://provider.example/v1/run");
    expect((request[1]?.headers as Record<string, string>).Authorization).toBe("Bearer provider-secret");
    const payload = JSON.parse(String(request[1]?.body));
    expect(payload.inputs.model_image).toMatch(/^data:image\/jpeg;base64,/);
    expect(payload.inputs.product_image).toMatch(/^data:image\/png;base64,/);
  });

  it("starts and polls a Meshy GLB generation job", async () => {
    const meshy = config({
      capability: "avatar_3d",
      providerId: "meshy",
      model: "latest",
    });
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(jsonResponse({ result: "mesh-task-1" }))
      .mockResolvedValueOnce(jsonResponse({
        status: "SUCCEEDED",
        progress: 100,
        model_urls: { glb: "https://cdn.example/avatar.glb" },
      })));

    await expect(startAvatarGeneration(meshy, person)).resolves.toEqual({
      mode: "async",
      externalJobId: "mesh-task-1",
    });
    await expect(pollAvatarGeneration(meshy, "mesh-task-1")).resolves.toEqual({
      status: "succeeded",
      url: "https://cdn.example/avatar.glb",
    });
  });

  it("returns provider errors without leaking the API key", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      jsonResponse({ message: "invalid credential" }, 401),
    ));

    await expect(testProviderConnection(config({}))).rejects.toThrow("invalid credential");
    await expect(testProviderConnection(config({}))).rejects.not.toThrow("provider-secret");
  });

  it("supports synchronous OpenAI-compatible image edits", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({
      data: [{ b64_json: btoa("image-result") }],
    })));
    const result = await startTryOnGeneration(config({
      providerId: "openai-compatible",
      model: "image-model",
    }), person, garment);

    expect(result.mode).toBe("complete");
    if (result.mode === "complete") {
      expect(result.contentType).toBe("image/png");
      expect(new TextDecoder().decode(result.bytes)).toBe("image-result");
    }
  });
});
