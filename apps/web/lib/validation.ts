const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 10 * 1024 * 1024;

export function validatePortrait(file: File): string | null {
  if (!ALLOWED_TYPES.includes(file.type)) return "请上传 JPG、PNG 或 WebP 格式的照片。";
  if (file.size > MAX_SIZE) return "图片不能超过 10 MB。";
  return null;
}
