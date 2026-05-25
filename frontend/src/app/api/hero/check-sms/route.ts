import { NextResponse } from "next/server";
import { authorized, errorResponse, readCode, readJson, unauthorized } from "@/lib/api";
import { findActivation, updateActivation } from "@/lib/db";
import { checkSms } from "@/lib/hero-sms";
import { logEvent } from "@/lib/logger";
import { allowRequest } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!(await authorized())) return unauthorized();
  try {
    const body = await readJson(request);
    const activationId = readCode(body.activationId)!;
    if (!findActivation(activationId)) throw new Error("VALIDATION_ERROR");
    if (!allowRequest(`sms:${activationId}`, 1, 4900)) throw new Error("RATE_LIMIT");
    const result = await checkSms(activationId);
    const activation = updateActivation(activationId, {
      status: result.status,
      smsText: result.sms,
      otpCode: result.otp,
    });
    if (result.status === "received") logEvent("SMS", "success", "Da nhan OTP");
    return NextResponse.json({ ok: true, activation });
  } catch (error) {
    return errorResponse(error);
  }
}
