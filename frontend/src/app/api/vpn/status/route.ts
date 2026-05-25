import { NextResponse } from "next/server";
import { authorized, errorResponse, unauthorized } from "@/lib/api";
import { logEvent } from "@/lib/logger";
import { getVpnStatus } from "@/lib/vpn";

export async function GET() {
  if (!(await authorized())) return unauthorized();
  try {
    const vpn = await getVpnStatus();
    return NextResponse.json({ ok: true, vpn });
  } catch (error) {
    logEvent("VPN", "error", "Khong the kiem tra trang thai VPN");
    return errorResponse(error);
  }
}
