import { NextResponse } from "next/server";
import { authorized, errorResponse, readCode, readJson, unauthorized } from "@/lib/api";
import { updateActivation } from "@/lib/db";
import { cancelActivation } from "@/lib/hero-sms";
import { logEvent } from "@/lib/logger";

export async function POST(request: Request) {
  if (!(await authorized())) return unauthorized();
  try {
    const body = await readJson(request);
    const activationId = readCode(body.activationId)!;
    await cancelActivation(activationId);
    const activation = updateActivation(activationId, { status: "cancelled" });
    logEvent("SMS", "info", "Da huy activation");
    return NextResponse.json({ ok: true, activation });
  } catch (error) {
    return errorResponse(error);
  }
}
