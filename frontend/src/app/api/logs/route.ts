import { NextResponse } from "next/server";
import { authorized, unauthorized } from "@/lib/api";
import { listLogs } from "@/lib/db";

export async function GET() {
  if (!(await authorized())) return unauthorized();
  return NextResponse.json({ ok: true, logs: listLogs() });
}
