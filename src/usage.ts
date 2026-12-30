import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

const DASHBOARD_BASE = "https://api2.cursor.sh/aiserver.v1.DashboardService";

export type UsagePeriod = "weekly" | "monthly";

export type UsagePool = {
  id: "spacex" | "other" | "overall";
  title: string;
  shortTitle: string;
  usedPercent: number;
};

export type UsageSnapshot = {
  plan: string | null;
  period: UsagePeriod | null;
  resetsAt: string | null;
  pools: UsagePool[];
  fetchedAt: string;
};

export type GrokSession = {
  token: string;
  expiresAt: string | null;
};

export class SignedOutError extends Error {
  constructor(message = "Open Grok Build to refresh sign-in") {
    super(message);
    this.name = "SignedOutError";
  }
}

export class UsageFetchError extends Error {
  constructor(message = "Couldn't load Grok Build usage") {
    super(message);
    this.name = "UsageFetchError";
  }
}

type PlanUsagePayload = {
  billingCycleEnd?: unknown;
  planUsage?: {
    autoPercentUsed?: unknown;
    apiPercentUsed?: unknown;
    totalPercentUsed?: unknown;
  };
};

type PlanInfoPayload = {
  planInfo?: {
    planName?: unknown;
    includedUsagePeriod?: unknown;
    includedUsageResetsAt?: unknown;
    billingCycleEnd?: unknown;
  };
};

export function authFilePath(): string {
  return join(process.env.GROK_HOME || join(homedir(), ".grok"), "auth.json");
}

export function readSessionFromAuthFile(auth: unknown): GrokSession | null {
  if (!auth || typeof auth !== "object") {
    return null;
  }

  const session = (auth as Record<string, unknown>)["cursor::session"];
  if (!session || typeof session !== "object") {
    return null;
  }

  const record = session as Record<string, unknown>;
  if (typeof record.key !== "string" || record.key.length === 0) {
    return null;
  }

  return {
    token: record.key,
    expiresAt: typeof record.expires_at === "string" ? record.expires_at : null,
  };
}

export function isSessionExpired(expiresAt: string | null, now = Date.now()): boolean {
  if (!expiresAt) {
    return false;
  }

  const expiresAtMs = Date.parse(expiresAt);
  return Number.isFinite(expiresAtMs) && expiresAtMs <= now;
}

export function mapPlanUsage(periodUsage: PlanUsagePayload, planInfo: PlanInfoPayload): UsageSnapshot {
  const plan = planInfo.planInfo ?? {};
  const usage = periodUsage.planUsage ?? {};
  const period = parsePeriod(plan.includedUsagePeriod);
  const resetsAt =
    toIsoTimestamp(period === "weekly" ? plan.includedUsageResetsAt : undefined) ??
    toIsoTimestamp(plan.billingCycleEnd) ??
    toIsoTimestamp(periodUsage.billingCycleEnd);

  const pools: UsagePool[] = [];
  const autoPercent = asPercent(usage.autoPercentUsed);
  const apiPercent = asPercent(usage.apiPercentUsed);

  if (autoPercent !== null) {
    pools.push({
      id: "spacex",
      title: "SpaceX Models",
      shortTitle: "SpaceX",
      usedPercent: autoPercent,
    });
  }

  if (apiPercent !== null) {
    pools.push({
      id: "other",
      title: "Other Models",
      shortTitle: "Other",
      usedPercent: apiPercent,
    });
  }

  if (pools.length === 0) {
    const totalPercent = asPercent(usage.totalPercentUsed);
    if (totalPercent !== null) {
      pools.push({
        id: "overall",
        title: "Plan Usage",
        shortTitle: "Plan",
        usedPercent: totalPercent,
      });
    }
  }

  return {
    plan: typeof plan.planName === "string" && plan.planName.length > 0 ? plan.planName : null,
    period,
    resetsAt,
    pools,
    fetchedAt: new Date().toISOString(),
  };
}

export async function loadGrokSession(): Promise<GrokSession> {
  let raw: string;
  try {
    raw = await readFile(authFilePath(), "utf8");
  } catch {
    throw new SignedOutError("Sign in to Grok Build on this Mac");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new SignedOutError("Sign in to Grok Build on this Mac");
  }

  const session = readSessionFromAuthFile(parsed);
  if (!session || isSessionExpired(session.expiresAt)) {
    throw new SignedOutError();
  }

  return session;
}

export async function fetchPlanUsage(): Promise<UsageSnapshot> {
  const session = await loadGrokSession();
  const [periodUsage, planInfo] = await Promise.all([
    dashboardPost<PlanUsagePayload>("GetCurrentPeriodUsage", session.token),
    dashboardPost<PlanInfoPayload>("GetPlanInfo", session.token),
  ]);

  const snapshot = mapPlanUsage(periodUsage, planInfo);
  if (snapshot.pools.length === 0) {
    throw new UsageFetchError("Grok Build did not report usage for this plan");
  }

  return snapshot;
}

async function dashboardPost<T>(method: string, token: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${DASHBOARD_BASE}/${method}`, {
      method: "POST",
      redirect: "error",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "Connect-Protocol-Version": "1",
        "x-cursor-client-type": "cli",
        "x-cursor-client-app": "cli",
        "x-cursor-app-domain": "agent",
      },
      body: "{}",
    });
  } catch {
    throw new UsageFetchError();
  }

  if (response.status === 401 || response.status === 403) {
    throw new SignedOutError();
  }

  if (!response.ok) {
    throw new UsageFetchError();
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new UsageFetchError();
  }
}

function asPercent(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }

  return value;
}

function parsePeriod(value: unknown): UsagePeriod | null {
  if (
    value === 2 ||
    value === "2" ||
    value === "WEEKLY" ||
    value === "INCLUDED_USAGE_PERIOD_WEEKLY" ||
    value === "weekly"
  ) {
    return "weekly";
  }

  if (
    value === 1 ||
    value === "1" ||
    value === "MONTHLY" ||
    value === "INCLUDED_USAGE_PERIOD_MONTHLY" ||
    value === "monthly"
  ) {
    return "monthly";
  }

  return null;
}

function toIsoTimestamp(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    const ms = value < 1e12 ? value * 1000 : value;
    return new Date(ms).toISOString();
  }

  if (typeof value === "string" && value.length > 0) {
    if (/^\d+$/.test(value)) {
      return toIsoTimestamp(Number(value));
    }

    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) {
      return new Date(parsed).toISOString();
    }
  }

  return null;
}
