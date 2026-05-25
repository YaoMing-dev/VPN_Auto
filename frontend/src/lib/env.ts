import "server-only";

function numberFromEnv(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export function publicConfig() {
  return {
    chromeProfileName: process.env.CHROME_PROFILE_NAME || "minhly",
    defaultCountry: process.env.DEFAULT_COUNTRY || "",
    defaultService: process.env.DEFAULT_SERVICE || "",
    defaultOperator: process.env.DEFAULT_OPERATOR || "",
    pollIntervalMs: Math.max(numberFromEnv("POLL_INTERVAL_MS", 5000), 5000),
    maxPollMinutes: numberFromEnv("MAX_POLL_MINUTES", 20),
    vpnMode: process.env.VPN_MODE === "command" ? "command" : "manual",
  } as const;
}

export function requireEnv(name: "APP_LOCAL_PASSWORD" | "APP_SESSION_SECRET" | "HEROSMS_API_KEY") {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`MISSING_ENV:${name}`);
  }
  return value;
}
