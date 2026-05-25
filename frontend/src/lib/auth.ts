import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { requireEnv } from "@/lib/env";

export const SESSION_COOKIE = "sms_dashboard_session";
const SESSION_SECONDS = 12 * 60 * 60;

function equalText(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function passwordMatches(password: string) {
  return equalText(password, requireEnv("APP_LOCAL_PASSWORD"));
}

export function createSessionToken() {
  const expires = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  const signature = createHmac("sha256", requireEnv("APP_SESSION_SECRET")).update(expires).digest("base64url");
  return `${expires}.${signature}`;
}

export async function hasSession() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return false;
  const [expires, signature] = token.split(".");
  if (!expires || !signature || Number(expires) < Math.floor(Date.now() / 1000)) return false;
  const expected = createHmac("sha256", requireEnv("APP_SESSION_SECRET")).update(expires).digest("base64url");
  return equalText(signature, expected);
}

export async function requireSession() {
  return hasSession();
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_SECONDS,
};
