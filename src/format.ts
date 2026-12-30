export type UsageColorName = "primary" | "yellow" | "red";

export function displayPercent(usedPercent: number): number {
  if (!Number.isFinite(usedPercent) || usedPercent <= 0) {
    return 0;
  }

  if (usedPercent < 1) {
    return 1;
  }

  return Math.round(usedPercent);
}

export function formatPercent(usedPercent: number): string {
  return `${displayPercent(usedPercent)}%`;
}

export function usageColorName(usedPercent: number): UsageColorName {
  if (usedPercent >= 80) {
    return "red";
  }

  if (usedPercent >= 50) {
    return "yellow";
  }

  return "primary";
}

export function formatResetDate(resetsAt: string, locale = "en-US", timeZone?: string): string {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    timeZone,
  }).format(new Date(resetsAt));
}

export function periodLabel(period: "weekly" | "monthly" | null): string {
  if (period === "weekly") {
    return "Weekly";
  }

  if (period === "monthly") {
    return "Monthly";
  }

  return "Plan";
}
