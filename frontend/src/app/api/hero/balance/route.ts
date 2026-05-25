import { NextResponse } from "next/server";
import { authorized, errorResponse, unauthorized } from "@/lib/api";
import { getBalance } from "@/lib/hero-sms";
import { logEvent } from "@/lib/logger";

export async function GET() {
  if (!(await authorized())) return unauthorized();
  try {
    const balance = await getBalance();
    logEvent("HERO", "success", "Da lay so du HeroSMS");
    return NextResponse.json({ ok: true, balance });
  } catch (error) {
    logEvent("HERO", "error", "Khong the lay so du HeroSMS");
    return errorResponse(error);
  }
}
