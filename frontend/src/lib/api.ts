import "server-only";

import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";

export async function authorized() {
  return requireSession();
}

export function unauthorized() {
  return NextResponse.json({ ok: false, message: "Vui long dang nhap." }, { status: 401 });
}

export function errorResponse(error: unknown, status = 400) {
  const code = error instanceof Error ? error.message.split(":")[0] : "INTERNAL_SERVER_ERROR";
  const messages: Record<string, string> = {
    MISSING_ENV: "Thieu cau hinh bat buoc trong .env.local.",
    BAD_KEY: "API key HeroSMS khong hop le.",
    NO_BALANCE: "Tai khoan HeroSMS khong du so du.",
    NO_NUMBERS: "Khong co so kha dung cho lua chon nay.",
    BAD_SERVICE: "Service khong hop le.",
    BAD_COUNTRY: "Country khong hop le.",
    NETWORK_ERROR: "Khong the ket noi toi HeroSMS.",
    API_RATE_LIMIT: "HeroSMS dang gioi han tan suat yeu cau. Vui long thu lai sau.",
    API_REQUEST_ERROR: "HeroSMS tu choi tham so yeu cau. Hay kiem tra country, service va operator.",
    UNKNOWN_RESPONSE: "HeroSMS tra ve dinh dang chua duoc ho tro.",
    PRICES_NOT_SUPPORTED: "Provider khong ho tro danh sach gia theo dinh dang hien tai.",
    VPN_MANUAL_MODE: "VPN dang o manual mode. Hay dieu khien bang ung dung VPN.",
    VPN_COMMAND_NOT_FOUND: "Chua cau hinh lenh VPN local.",
    VALIDATION_ERROR: "Du lieu nhap khong hop le.",
    RATE_LIMIT: "Thao tac qua nhanh. Vui long thu lai.",
  };
  return NextResponse.json({ ok: false, message: messages[code] || "Thao tac that bai.", code }, { status });
}

export async function readJson(request: Request) {
  try {
    return (await request.json()) as Record<string, unknown>;
  } catch {
    throw new Error("VALIDATION_ERROR");
  }
}

export function readCode(value: unknown, required = true) {
  if (!value && !required) return undefined;
  if (typeof value !== "string" || !/^[a-zA-Z0-9_-]{1,40}$/.test(value)) throw new Error("VALIDATION_ERROR");
  return value;
}
