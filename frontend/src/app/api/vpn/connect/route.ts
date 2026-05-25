import { NextResponse } from "next/server";
import { authorized, errorResponse, readCode, readJson, unauthorized } from "@/lib/api";
import { logEvent } from "@/lib/logger";
import { allowRequest } from "@/lib/rate-limit";
import { connectVpn } from "@/lib/vpn";

export async function POST(request: Request) {
  if (!(await authorized())) return unauthorized();
  try {
    if (!allowRequest("vpn-action", 1, 5000)) throw new Error("RATE_LIMIT");
    const body = await readJson(request);
    const vpn = await connectVpn(readCode(body.location)!);
    logEvent("VPN", "success", "Da goi lenh ket noi VPN local");
    return NextResponse.json({ ok: true, vpn });
  } catch (error) {
    return errorResponse(error);
  }
}
