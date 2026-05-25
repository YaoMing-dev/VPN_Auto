import { NextResponse } from "next/server";
import { authorized, unauthorized } from "@/lib/api";
import { publicConfig } from "@/lib/env";

export async function GET() {
  if (!(await authorized())) return unauthorized();
  return NextResponse.json({ ok: true, config: publicConfig() });
}
