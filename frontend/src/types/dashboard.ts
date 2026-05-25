export type LogType = "AUTH" | "HERO" | "SMS" | "VPN" | "SYSTEM" | "ERROR";
export type LogStatus = "success" | "warning" | "error" | "info";
export type ActivationStatus =
  | "created"
  | "waiting_sms"
  | "received"
  | "cancelled"
  | "expired"
  | "failed";

export type PriceOption = {
  country: string;
  service: string;
  operator: string;
  price: string;
  available: number;
};

export type Activation = {
  id: number;
  activationId: string;
  phone: string | null;
  service: string;
  country: string;
  operator: string | null;
  status: ActivationStatus;
  smsText: string | null;
  otpCode: string | null;
  price: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DashboardLog = {
  id: number;
  type: LogType;
  message: string;
  status: LogStatus;
  createdAt: string;
};

export type VpnStatus = {
  mode: "manual" | "command";
  status: "connected" | "disconnected" | "unknown";
  location?: string | null;
  message?: string;
};
