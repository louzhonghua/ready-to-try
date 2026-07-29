import { getRuntimeEnv } from "./runtime";

export type StoredInput = {
  bytes: Uint8Array;
  contentType: string;
  key: string;
};

export async function readStoredInput(key: string, contentType: string): Promise<StoredInput> {
  const object = await getRuntimeEnv().UPLOADS.get(key);
  if (!object) throw new Error("上传的素材已过期或不存在。");
  return {
    bytes: new Uint8Array(await object.arrayBuffer()),
    contentType: object.httpMetadata?.contentType || contentType,
    key,
  };
}

export async function putGeneratedAsset(
  key: string,
  bytes: ArrayBuffer | Uint8Array,
  contentType: string,
): Promise<string> {
  await getRuntimeEnv().UPLOADS.put(key, bytes, {
    httpMetadata: { contentType, cacheControl: "private, max-age=300" },
  });
  return key;
}

export function toDataUri(input: StoredInput): string {
  let binary = "";
  for (const byte of input.bytes) binary += String.fromCharCode(byte);
  return `data:${input.contentType};base64,${btoa(binary)}`;
}

export function assetUrl(key: string): string {
  return `/api/assets/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export async function downloadAsset(url: string): Promise<{ bytes: ArrayBuffer; contentType: string }> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`下载生成结果失败（${response.status}）。`);
  return {
    bytes: await response.arrayBuffer(),
    contentType: response.headers.get("content-type") || "application/octet-stream",
  };
}
