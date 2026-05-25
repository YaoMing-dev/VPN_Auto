"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { Activation, DashboardLog, PriceOption, VpnStatus } from "@/types/dashboard";

type Config = {
  chromeProfileName: string;
  defaultCountry: string;
  defaultService: string;
  defaultOperator: string;
  pollIntervalMs: number;
  maxPollMinutes: number;
  vpnMode: "manual" | "command";
};

const baseConfig: Config = {
  chromeProfileName: "minhly",
  defaultCountry: "",
  defaultService: "",
  defaultOperator: "",
  pollIntervalMs: 5000,
  maxPollMinutes: 20,
  vpnMode: "manual",
};

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  const data = (await response.json()) as T & { message?: string };
  if (!response.ok) throw new Error(data.message || "Thao tác thất bại.");
  return data;
}

function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" }) {
  const styles = {
    primary: "bg-[var(--primary)] text-white hover:bg-[var(--primary-dark)]",
    secondary: "border border-[var(--border)] bg-white hover:bg-stone-50",
    danger: "border border-red-200 bg-red-50 text-[var(--danger)] hover:bg-red-100",
  };
  return (
    <button className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${styles[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

function Card({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-sm ${className}`}>
      <h2 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-[var(--muted)]">{title}</h2>
      {children}
    </section>
  );
}

function dbTime(value: string) {
  return new Date(value.includes("Z") ? value : `${value.replace(" ", "T")}Z`).getTime();
}

export function Dashboard() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [config, setConfig] = useState<Config>(baseConfig);
  const [balance, setBalance] = useState<string | null>(null);
  const [country, setCountry] = useState("");
  const [service, setService] = useState("");
  const [operator, setOperator] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [options, setOptions] = useState<PriceOption[]>([]);
  const [selected, setSelected] = useState<PriceOption | null>(null);
  const [activation, setActivation] = useState<Activation | null>(null);
  const [activations, setActivations] = useState<Activation[]>([]);
  const [logs, setLogs] = useState<DashboardLog[]>([]);
  const [vpn, setVpn] = useState<VpnStatus | null>(null);
  const [vpnLocation, setVpnLocation] = useState("");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);

  const refreshRecords = useCallback(async () => {
    const [historyResult, logResult] = await Promise.all([
      api<{ activations: Activation[] }>("/api/activations"),
      api<{ logs: DashboardLog[] }>("/api/logs"),
    ]);
    setActivations(historyResult.activations);
    setLogs(logResult.logs);
    setActivation((current) => current || historyResult.activations.find((item) => item.status === "waiting_sms") || null);
  }, []);

  const loadDashboard = useCallback(async () => {
    const [configResult, vpnResult] = await Promise.all([
      api<{ config: Config }>("/api/config"),
      api<{ vpn: VpnStatus }>("/api/vpn/status"),
    ]);
    setConfig(configResult.config);
    setCountry(configResult.config.defaultCountry);
    setService(configResult.config.defaultService);
    setOperator(configResult.config.defaultOperator);
    setVpn(vpnResult.vpn);
    setVpnLocation(vpnResult.vpn.location || "");
    await refreshRecords();
  }, [refreshRecords]);

  useEffect(() => {
    api<{ authenticated: boolean }>("/api/auth/session")
      .then(async (result) => {
        setAuthenticated(result.authenticated);
        if (result.authenticated) await loadDashboard();
      })
      .catch((cause: Error) => setError(cause.message))
      .finally(() => setChecking(false));
  }, [loadDashboard]);

  useEffect(() => {
    if (!activation || activation.status !== "waiting_sms") return;
    const timeoutAt = dbTime(activation.createdAt) + config.maxPollMinutes * 60_000;
    const timer = window.setTimeout(async () => {
      try {
        if (Date.now() >= timeoutAt) {
          const result = await api<{ activation: Activation }>("/api/hero/expire", {
            method: "POST",
            body: JSON.stringify({ activationId: activation.activationId }),
          });
          setActivation(result.activation);
          setNotice("Đã dừng chờ SMS do hết thời gian.");
          await refreshRecords();
          return;
        }
        const result = await api<{ activation: Activation }>("/api/hero/check-sms", {
          method: "POST",
          body: JSON.stringify({ activationId: activation.activationId }),
        });
        setActivation(result.activation);
        if (result.activation.status === "received") {
          setNotice("Đã nhận được OTP.");
          await refreshRecords();
        }
      } catch (cause) {
        setError((cause as Error).message);
      }
    }, config.pollIntervalMs);
    return () => window.clearTimeout(timer);
  }, [activation, config.maxPollMinutes, config.pollIntervalMs, refreshRecords]);

  useEffect(() => {
    if (!activation || activation.status !== "waiting_sms") return;
    const initial = window.setTimeout(() => setNow(Date.now()), 0);
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [activation]);

  const remaining = useMemo(() => {
    if (!activation || activation.status !== "waiting_sms" || now === 0) return null;
    const seconds = Math.max(
      0,
      Math.ceil((dbTime(activation.createdAt) + config.maxPollMinutes * 60_000 - now) / 1000),
    );
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  }, [activation, config.maxPollMinutes, now]);

  async function login(event: FormEvent) {
    event.preventDefault();
    setBusy("login");
    setError("");
    try {
      await api("/api/auth/login", { method: "POST", body: JSON.stringify({ password }) });
      setAuthenticated(true);
      setPassword("");
      await loadDashboard();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function action(name: string, task: () => Promise<void>) {
    setBusy(name);
    setError("");
    setNotice("");
    try {
      await task();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy("");
    }
  }

  async function findOptions() {
    await action("prices", async () => {
      const result = await api<{ options: PriceOption[] }>("/api/hero/prices", {
        method: "POST",
        body: JSON.stringify({ country, service, operator: operator || undefined }),
      });
      setOptions(result.options);
      setSelected(result.options[0] || null);
      setNotice(`Tìm thấy ${result.options.length} lựa chọn còn số.`);
      await refreshRecords();
    });
  }

  async function buy() {
    await action("buy", async () => {
      const choice = selected || { country, service, operator };
      const result = await api<{ activation: Activation }>("/api/hero/buy-number", {
        method: "POST",
        body: JSON.stringify({
          country: choice.country,
          service: choice.service,
          operator: choice.operator,
          maxPrice: maxPrice || selected?.price || undefined,
        }),
      });
      setActivation(result.activation);
      setNotice("Đã mua số. Bạn có thể copy số và thao tác thủ công trên Chrome.");
      await refreshRecords();
    });
  }

  async function copy(value: string | null) {
    if (value) {
      await navigator.clipboard.writeText(value);
      setNotice("Đã copy.");
    }
  }

  if (checking) return <main className="grid min-h-screen place-items-center text-[var(--muted)]">Đang tải...</main>;

  if (!authenticated) {
    return (
      <main className="grid min-h-screen place-items-center p-6">
        <form onSubmit={login} className="w-full max-w-sm rounded-3xl border border-[var(--border)] bg-white p-8 shadow-sm">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-[var(--primary)]">Local only</p>
          <h1 className="mb-2 text-2xl font-semibold">SMS Dashboard</h1>
          <p className="mb-7 text-sm text-[var(--muted)]">Đăng nhập bằng mật khẩu cấu hình trong `.env.local`.</p>
          <label className="mb-2 block text-sm font-medium">Mật khẩu</label>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          {error && <p className="mt-4 text-sm text-[var(--danger)]">{error}</p>}
          <Button type="submit" disabled={busy === "login"} className="mt-6 w-full">
            {busy === "login" ? "Đang đăng nhập..." : "Đăng nhập"}
          </Button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl p-5 sm:p-8">
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[var(--primary)]">127.0.0.1</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Local SMS Dashboard</h1>
        </div>
        <Button
          variant="secondary"
          onClick={() => action("logout", async () => {
            await api("/api/auth/logout", { method: "POST" });
            setAuthenticated(false);
          })}
        >
          Đăng xuất
        </Button>
      </header>
      {(error || notice) && (
        <div className={`mb-5 rounded-xl border p-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-800"}`}>
          {error || notice}
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Chrome profile">
          <p className="text-lg font-semibold">{config.chromeProfileName}</p>
          <p className="mt-2 text-sm text-[var(--muted)]">Mở Chrome và chọn profile này thủ công. Dashboard không điều khiển website.</p>
        </Card>
        <Card title="HeroSMS balance">
          <p className="mb-4 text-3xl font-semibold">{balance === null ? "--" : `$${balance}`}</p>
          <Button
            variant="secondary"
            disabled={busy === "balance"}
            onClick={() => action("balance", async () => {
              const result = await api<{ balance: string }>("/api/hero/balance");
              setBalance(result.balance);
              await refreshRecords();
            })}
          >
            Làm mới số dư
          </Button>
        </Card>
        <Card title="VPN local">
          <p className="font-semibold capitalize">{vpn?.mode || config.vpnMode} / {vpn?.status || "unknown"}</p>
          <p className="my-3 text-sm text-[var(--muted)]">{vpn?.message || "Chưa kiểm tra trạng thái."}</p>
          {config.vpnMode === "command" && (
            <div className="flex flex-wrap gap-2">
              <input className="mb-2" value={vpnLocation} onChange={(event) => setVpnLocation(event.target.value)} placeholder="Location, ví dụ sg" />
              <Button onClick={() => action("vpn", async () => setVpn((await api<{ vpn: VpnStatus }>("/api/vpn/connect", { method: "POST", body: JSON.stringify({ location: vpnLocation }) })).vpn))}>Connect</Button>
              <Button variant="secondary" onClick={() => action("vpn", async () => setVpn((await api<{ vpn: VpnStatus }>("/api/vpn/disconnect", { method: "POST" })).vpn))}>Disconnect</Button>
            </div>
          )}
        </Card>
        <Card title="New activation" className="lg:col-span-2">
          <div className="grid gap-3 sm:grid-cols-4">
            <input value={country} onChange={(event) => setCountry(event.target.value)} placeholder="Country code" />
            <input value={service} onChange={(event) => setService(event.target.value)} placeholder="Service code" />
            <input value={operator} onChange={(event) => setOperator(event.target.value)} placeholder="Operator (optional)" />
            <input value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="Max price" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" disabled={!country || !service || busy === "prices"} onClick={findOptions}>Tìm giá rẻ nhất</Button>
            <Button disabled={!country || !service || busy === "buy"} onClick={buy}>Mua số đã chọn</Button>
          </div>
          {options.length > 0 && (
            <div className="mt-5 overflow-x-auto rounded-xl border border-[var(--border)]">
              {options.map((option, index) => (
                <button
                  key={`${option.operator}-${option.price}-${index}`}
                  className={`flex w-full items-center justify-between border-b border-[var(--border)] p-3 text-left last:border-0 ${selected === option ? "bg-emerald-50" : "bg-white"}`}
                  onClick={() => setSelected(option)}
                >
                  <span>{option.country} / {option.service} / {option.operator}</span>
                  <span className="font-semibold">${option.price} · {option.available} số</span>
                </button>
              ))}
            </div>
          )}
        </Card>
        <Card title="Current activation">
          {!activation ? <p className="text-sm text-[var(--muted)]">Chưa có activation.</p> : (
            <div className="space-y-2 text-sm">
              <p><span className="text-[var(--muted)]">Status:</span> <strong>{activation.status}</strong></p>
              <p><span className="text-[var(--muted)]">ID:</span> {activation.activationId}</p>
              <p><span className="text-[var(--muted)]">Phone:</span> {activation.phone || "--"}</p>
              {remaining && <p><span className="text-[var(--muted)]">Còn lại:</span> {remaining}</p>}
              <div className="flex flex-wrap gap-2 pt-3">
                <Button variant="secondary" onClick={() => copy(activation.phone)}>Copy số</Button>
                {activation.status === "waiting_sms" && (
                  <Button variant="danger" onClick={() => action("cancel", async () => {
                    const result = await api<{ activation: Activation }>("/api/hero/cancel", { method: "POST", body: JSON.stringify({ activationId: activation.activationId }) });
                    setActivation(result.activation);
                    await refreshRecords();
                  })}>Hủy</Button>
                )}
              </div>
            </div>
          )}
        </Card>
        <Card title="SMS / OTP" className="lg:col-span-2">
          <p className="min-h-10 rounded-xl bg-stone-50 p-3 text-sm">{activation?.smsText || "Chưa nhận SMS."}</p>
          <div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--border)] bg-white p-3">
            <span className="text-xl font-semibold tracking-widest">{activation?.otpCode || "------"}</span>
            <Button variant="secondary" disabled={!activation?.otpCode} onClick={() => copy(activation?.otpCode || null)}>Copy OTP</Button>
          </div>
        </Card>
        <Card title="Recent history">
          <div className="space-y-2 text-sm">
            {activations.slice(0, 5).map((item) => (
              <button key={item.id} className="flex w-full justify-between rounded-lg bg-stone-50 p-2 text-left" onClick={() => setActivation(item)}>
                <span>{item.phone || item.activationId}</span><span>{item.status}</span>
              </button>
            ))}
            {!activations.length && <p className="text-[var(--muted)]">Chưa có dữ liệu.</p>}
          </div>
        </Card>
        <Card title="Logs" className="lg:col-span-3">
          <div className="overflow-x-auto text-sm">
            {logs.map((log) => (
              <div key={log.id} className="grid min-w-[560px] grid-cols-[160px_80px_90px_1fr] gap-3 border-b border-[var(--border)] py-2 last:border-0">
                <span className="text-[var(--muted)]">{log.createdAt}</span>
                <span>{log.type}</span>
                <span>{log.status}</span>
                <span>{log.message}</span>
              </div>
            ))}
            {!logs.length && <p className="text-[var(--muted)]">Chưa có log.</p>}
          </div>
        </Card>
      </div>
    </main>
  );
}
