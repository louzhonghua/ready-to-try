import { NextResponse } from "next/server";

export function jsonError(error: unknown, fallbackStatus = 400) {
  if (error instanceof Response) return error;
  const message = error instanceof Error ? error.message : "请求处理失败，请稍后重试。";
  return NextResponse.json({ detail: message }, { status: fallbackStatus });
}
