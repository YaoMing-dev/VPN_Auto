import { NextResponse } from "next/server";
import { hasSession } from "@/lib/auth";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    return NextResponse.json({ ok: true, authenticated: await hasSession() });
  } catch (error) {
    return errorResponse(error, 503);
  }
}
