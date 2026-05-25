import { NextResponse } from "next/server";
import { authorized, errorResponse, readCode, readJson, unauthorized } from "@/lib/api";
import { updateActivation } from "@/lib/db";
import { logEvent } from "@/lib/logger";

export async function POST(request: Request) {
  if (!(await authorized())) return unauthorized();
  try {
    const body = await readJson(request);
    const activation = updateActivation(readCode(body.activationId)!, { status: "expired" });
    logEvent("SMS", "warning", "Da dung polling vi het thoi gian");
    return NextResponse.json({ ok: true, activation });
  } catch (error) {
    return errorResponse(error);
  }
}
