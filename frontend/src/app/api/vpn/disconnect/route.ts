import { NextResponse } from "next/server";
import { authorized, errorResponse, unauthorized } from "@/lib/api";
import { logEvent } from "@/lib/logger";
import { allowRequest } from "@/lib/rate-limit";
import { disconnectVpn } from "@/lib/vpn";

export async function POST() {
  if (!(await authorized())) return unauthorized();
  try {
    if (!allowRequest("vpn-action", 1, 5000)) throw new Error("RATE_LIMIT");
    const vpn = await disconnectVpn();
    logEvent("VPN", "success", "Da goi lenh ngat VPN local");
    return NextResponse.json({ ok: true, vpn });
  } catch (error) {
    return errorResponse(error);
  }
}
