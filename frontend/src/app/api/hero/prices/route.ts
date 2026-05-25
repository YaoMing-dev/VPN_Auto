import { NextResponse } from "next/server";
import { authorized, errorResponse, readCode, readJson, unauthorized } from "@/lib/api";
import { getPrices } from "@/lib/hero-sms";
import { logEvent } from "@/lib/logger";
import { allowRequest } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!(await authorized())) return unauthorized();
  try {
    if (!allowRequest("prices", 1, 3000)) throw new Error("RATE_LIMIT");
    const body = await readJson(request);
    const options = await getPrices({
      country: readCode(body.country)!,
      service: readCode(body.service)!,
      operator: readCode(body.operator, false),
    });
    logEvent("HERO", "info", "Da tim option HeroSMS theo gia");
    return NextResponse.json({ ok: true, strategy: "cheapest", options });
  } catch (error) {
    return errorResponse(error);
  }
}
