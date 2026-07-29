const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function exactBytes(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  return new Uint8Array(bytes);
}

async function deriveKey(secret: string): Promise<CryptoKey> {
  if (secret.length < 32) {
    throw new Error("AI_CONFIG_ENCRYPTION_KEY 至少需要 32 个字符。");
  }
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(secret));
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

export async function encryptSecret(value: string, masterSecret: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await deriveKey(masterSecret),
    encoder.encode(value),
  );
  return `v1.${bytesToBase64(iv)}.${bytesToBase64(new Uint8Array(encrypted))}`;
}

export async function decryptSecret(value: string, masterSecret: string): Promise<string> {
  const [version, ivPart, cipherPart] = value.split(".");
  if (version !== "v1" || !ivPart || !cipherPart) throw new Error("无法读取已保存的 API Key。");
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: exactBytes(base64ToBytes(ivPart)) },
    await deriveKey(masterSecret),
    exactBytes(base64ToBytes(cipherPart)),
  );
  return decoder.decode(plain);
}
