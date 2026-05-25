import "server-only";

import { requireEnv } from "@/lib/env";
import { extractOtp } from "@/lib/otp-extractor";
import type { PriceOption } from "@/types/dashboard";

type Params = Record<string, string | undefined>;

async function callHero(action: string, params: Params = {}) {
  const baseUrl = process.env.HEROSMS_BASE_URL || "https://hero-sms.com/stubs/handler_api.php";
  const url = new URL(baseUrl);
  url.searchParams.set("api_key", requireEnv("HEROSMS_API_KEY"));
  url.searchParams.set("action", action);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }

  let response: Response;
  try {
    response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) });
  } catch {
    throw new Error("NETWORK_ERROR");
  }
  if (response.status === 401) throw new Error("BAD_KEY");
  if (response.status === 429 || response.status === 1020) {
    throw new Error("API_RATE_LIMIT");
  }
  if (response.status === 400) throw new Error("API_REQUEST_ERROR");
  if (!response.ok) throw new Error(`NETWORK_ERROR:${response.status}`);
  const body = (await response.text()).trim();
  if (/^1020\b/.test(body)) throw new Error("API_RATE_LIMIT");
  if (/^(BAD_KEY|NO_BALANCE|NO_NUMBERS|BAD_SERVICE|BAD_COUNTRY|NO_ACTIVATION|BAD_ACTION)/.test(body)) {
    throw new Error(body.split(":")[0]);
  }
  return body;
}

export async function getBalance() {
  const body = await callHero("getBalance");
  const match = body.match(/^ACCESS_BALANCE:([\d.]+)/);
  if (!match) throw new Error("UNKNOWN_RESPONSE");
  return match[1];
}

function collectPriceOptions(
  node: unknown,
  country: string,
  requestedService: string,
  operator: string,
): PriceOption[] {
  if (Array.isArray(node)) {
    return node.flatMap((item) => collectPriceOptions(item, country, requestedService, operator));
  }
  if (!node || typeof node !== "object") return [];
  const record = node as Record<string, unknown>;
  const directPrice = record.cost ?? record.price;
  const directCount = record.count ?? record.available ?? record.quantity;
  if (directPrice !== undefined && directCount !== undefined) {
    return [{
      country,
      service: requestedService,
      operator,
      price: String(directPrice),
      available: Number(directCount) || 0,
    }];
  }

  return Object.values(record).flatMap((value) => collectPriceOptions(value, country, requestedService, operator));
}

export async function getPrices(params: { country: string; service: string; operator?: string }) {
  const body = await callHero("getPrices", { country: params.country, service: params.service });
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    throw new Error("PRICES_NOT_SUPPORTED");
  }
  const options = collectPriceOptions(json, params.country, params.service, params.operator || "any")
    .filter((option) => option.available > 0 && Number.isFinite(Number(option.price)))
    .sort((left, right) => Number(left.price) - Number(right.price));
  if (!options.length) throw new Error("NO_NUMBERS");
  return options;
}

export async function buyNumber(params: {
  country: string;
  service: string;
  operator?: string;
  maxPrice?: string;
}) {
  const body = await callHero("getNumberV2", {
    country: params.country,
    service: params.service,
    operator: params.operator && params.operator !== "any" ? params.operator : undefined,
    maxPrice: params.maxPrice,
    fixedPrice: params.maxPrice ? "true" : undefined,
  });
  try {
    const result = JSON.parse(body) as {
      activationId?: string;
      phoneNumber?: string;
      activationCost?: number;
    };
    if (!result.activationId || !result.phoneNumber) throw new Error("UNKNOWN_RESPONSE");
    return {
      activationId: result.activationId,
      phone: result.phoneNumber,
      price: result.activationCost === undefined ? null : String(result.activationCost),
    };
  } catch (error) {
    if (error instanceof Error && error.message === "UNKNOWN_RESPONSE") throw error;
    throw new Error("UNKNOWN_RESPONSE");
  }
}

export async function checkSms(activationId: string) {
  const body = await callHero("getStatus", { id: activationId });
  if (body.startsWith("STATUS_WAIT")) return { status: "waiting_sms" as const, sms: null, otp: null };
  if (body.startsWith("STATUS_CANCEL")) return { status: "cancelled" as const, sms: null, otp: null };
  const code = body.match(/^STATUS_OK:(.+)$/)?.[1];
  if (!code) throw new Error("UNKNOWN_RESPONSE");
  try {
    const allSms = await callHero("getAllSms", { id: activationId, size: "1", page: "1" });
    const response = JSON.parse(allSms) as { data?: Array<{ text?: string; code?: string }> };
    const sms = response.data?.[0]?.text || code;
    return { status: "received" as const, sms, otp: response.data?.[0]?.code || extractOtp(sms) || code };
  } catch {
    return { status: "received" as const, sms: code, otp: extractOtp(code) || code };
  }
}

export async function cancelActivation(activationId: string) {
  await callHero("cancelActivation", { id: activationId });
  return { status: "cancelled" as const };
}
