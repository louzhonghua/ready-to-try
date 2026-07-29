import { NextResponse } from "next/server";
import { AI_PROVIDER_PRESETS } from "@/lib/ai/providers";

export async function GET() {
  return NextResponse.json(AI_PROVIDER_PRESETS);
}
