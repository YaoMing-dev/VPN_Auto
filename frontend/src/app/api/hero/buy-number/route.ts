import { NextResponse } from "next/server";
import { authorized, errorResponse, readCode, readJson, unauthorized } from "@/lib/api";
import { createActivation } from "@/lib/db";
import { buyNumber } from "@/lib/hero-sms";
import { logEvent } from "@/lib/logger";
import { allowRequest } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!(await authorized())) return unauthorized();
  try {
    if (!allowRequest("buy-number", 1, 3000)) throw new Error("RATE_LIMIT");
    const body = await readJson(request);
    const country = readCode(body.country)!;
    const service = readCode(body.service)!;
    const operator = readCode(body.operator, false);
    const maxPrice =
      typeof body.maxPrice === "string" && /^\d+(?:\.\d{1,4})?$/.test(body.maxPrice)
        ? body.maxPrice
        : undefined;
    const result = await buyNumber({ country, service, operator, maxPrice });
    const activation = createActivation({ ...result, country, service, operator });
    logEvent("HERO", "success", "Da mua mot so activation");
    return NextResponse.json({ ok: true, activation });
  } catch (error) {
    logEvent("HERO", "error", "Mua so activation that bai");
    return errorResponse(error);
  }
}
