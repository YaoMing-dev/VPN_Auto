import "server-only";

import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { Activation, ActivationStatus, DashboardLog, LogStatus, LogType } from "@/types/dashboard";

const dataDir = path.join(process.cwd(), "data");
let db: DatabaseSync | undefined;

function database() {
  if (db) return db;
  mkdirSync(dataDir, { recursive: true });
  const opened = new DatabaseSync(path.join(dataDir, "dashboard.sqlite"));
  opened.exec("PRAGMA busy_timeout = 5000;");
  opened.exec(`
    CREATE TABLE IF NOT EXISTS activations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      activation_id TEXT NOT NULL UNIQUE,
      phone TEXT,
      service TEXT NOT NULL,
      country TEXT NOT NULL,
      operator TEXT,
      status TEXT NOT NULL,
      sms_text TEXT,
      otp_code TEXT,
      price TEXT,
      error_message TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  db = opened;
  return opened;
}

type ActivationRow = {
  id: number;
  activation_id: string;
  phone: string | null;
  service: string;
  country: string;
  operator: string | null;
  status: ActivationStatus;
  sms_text: string | null;
  otp_code: string | null;
  price: string | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
};

function toActivation(row: ActivationRow): Activation {
  return {
    id: row.id,
    activationId: row.activation_id,
    phone: row.phone,
    service: row.service,
    country: row.country,
    operator: row.operator,
    status: row.status,
    smsText: row.sms_text,
    otpCode: row.otp_code,
    price: row.price,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function addLog(type: LogType, status: LogStatus, message: string) {
  database().prepare("INSERT INTO logs (type, status, message) VALUES (?, ?, ?)").run(type, status, message);
}

export function listLogs(limit = 40): DashboardLog[] {
  const rows = database()
    .prepare("SELECT id, type, message, status, created_at FROM logs ORDER BY id DESC LIMIT ?")
    .all(limit) as Array<{ id: number; type: LogType; message: string; status: LogStatus; created_at: string }>;
  return rows.map((row) => ({ ...row, createdAt: row.created_at }));
}

export function createActivation(input: {
  activationId: string;
  phone: string;
  service: string;
  country: string;
  operator?: string;
  price?: string | null;
}) {
  database().prepare(
    `INSERT INTO activations
       (activation_id, phone, service, country, operator, status, price)
     VALUES (?, ?, ?, ?, ?, 'waiting_sms', ?)`,
  ).run(input.activationId, input.phone, input.service, input.country, input.operator || null, input.price || null);
  return findActivation(input.activationId);
}

export function updateActivation(
  activationId: string,
  values: { status: ActivationStatus; smsText?: string | null; otpCode?: string | null; errorMessage?: string | null },
) {
  database().prepare(
    `UPDATE activations
       SET status = ?, sms_text = COALESCE(?, sms_text), otp_code = COALESCE(?, otp_code),
           error_message = ?, updated_at = CURRENT_TIMESTAMP
     WHERE activation_id = ?`,
  ).run(values.status, values.smsText ?? null, values.otpCode ?? null, values.errorMessage ?? null, activationId);
  return findActivation(activationId);
}

export function findActivation(activationId: string) {
  const row = database().prepare("SELECT * FROM activations WHERE activation_id = ?").get(activationId) as
    | ActivationRow
    | undefined;
  return row ? toActivation(row) : null;
}

export function listActivations(limit = 20) {
  const rows = database().prepare("SELECT * FROM activations ORDER BY id DESC LIMIT ?").all(limit) as ActivationRow[];
  return rows.map(toActivation);
}
