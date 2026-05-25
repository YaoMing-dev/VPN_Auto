import "server-only";

import { exec } from "node:child_process";
import { promisify } from "node:util";
import type { VpnStatus } from "@/types/dashboard";

const execAsync = promisify(exec);

function commandMode() {
  return process.env.VPN_MODE === "command";
}

async function runConfigured(command: string | undefined, location?: string) {
  if (!command?.trim()) throw new Error("VPN_COMMAND_NOT_FOUND");
  if (location && !/^[a-zA-Z0-9 _-]{1,40}$/.test(location)) throw new Error("VALIDATION_ERROR");
  const safeCommand = location ? command.replaceAll("{location}", location) : command;
  const { stdout } = await execAsync(safeCommand, { timeout: 10000, windowsHide: true });
  return stdout.trim();
}

export async function getVpnStatus(): Promise<VpnStatus> {
  if (!commandMode()) {
    return { mode: "manual", status: "unknown", message: "Kiem tra va dieu khien VPN bang ung dung da cai." };
  }
  const output = await runConfigured(process.env.VPN_STATUS_COMMAND);
  return {
    mode: "command",
    status: /connected/i.test(output) && !/disconnected/i.test(output) ? "connected" : "unknown",
    location: process.env.VPN_DEFAULT_LOCATION || null,
    message: output || undefined,
  };
}

export async function connectVpn(location: string): Promise<VpnStatus> {
  if (!commandMode()) throw new Error("VPN_MANUAL_MODE");
  await runConfigured(process.env.VPN_CONNECT_COMMAND, location);
  return { mode: "command", status: "connected", location };
}

export async function disconnectVpn(): Promise<VpnStatus> {
  if (!commandMode()) throw new Error("VPN_MANUAL_MODE");
  await runConfigured(process.env.VPN_DISCONNECT_COMMAND);
  return { mode: "command", status: "disconnected" };
}
