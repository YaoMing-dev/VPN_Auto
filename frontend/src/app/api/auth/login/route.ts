import { NextResponse } from "next/server";
import { createSessionToken, passwordMatches, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { errorResponse, readJson } from "@/lib/api";
import { logEvent } from "@/lib/logger";
import { allowRequest } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    if (!allowRequest("login", 5, 60_000)) throw new Error("RATE_LIMIT");
    const body = await readJson(request);
    if (typeof body.password !== "string" || !passwordMatches(body.password)) {
      logEvent("AUTH", "warning", "Dang nhap that bai");
      return NextResponse.json({ ok: false, message: "Mat khau khong dung." }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, createSessionToken(), sessionCookieOptions);
    logEvent("AUTH", "success", "Dang nhap local thanh cong");
    return response;
  } catch (error) {
    return errorResponse(error, 400);
  }
}
