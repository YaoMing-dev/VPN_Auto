import "server-only";

import { addLog } from "@/lib/db";
import type { LogStatus, LogType } from "@/types/dashboard";

export function logEvent(type: LogType, status: LogStatus, message: string) {
  addLog(type, status, message.replaceAll(/(?:api[_ -]?key|password|token)\s*[:=]\s*\S+/gi, "[redacted]"));
}
