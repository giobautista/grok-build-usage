import { Action, ActionPanel, Cache, Color, Icon, Widget } from "@raycast/api";
import { useCachedPromise } from "@raycast/utils";
import { useEffect } from "react";
import { formatPercent, formatResetDate, periodLabel, usageColorName } from "../format";
import { fetchPlanUsage, SignedOutError, type UsageSnapshot } from "../usage";

const CACHE_KEY = "plan-usage-snapshot";
const cache = new Cache();

type WidgetState = {
  snapshot: UsageSnapshot | null;
  stale: boolean;
  signedOut: boolean;
  error: string | null;
};

export default function PlanUsage() {
  const { data, isLoading, revalidate } = useCachedPromise(loadUsageState, [], {
    keepPreviousData: true,
    onError: () => {},
  });

  useEffect(() => {
    const timer = setInterval(() => revalidate(), 60_000);
    return () => clearInterval(timer);
  }, [revalidate]);

  const snapshot = data?.snapshot ?? null;
  const stale = data?.stale ?? false;

  return (
    <Widget.Gauges
      isLoading={isLoading && !snapshot}
      actions={<UsageActions snapshot={snapshot} onRefresh={revalidate} />}
    >
      <Widget.EmptyState title={emptyTitle(data)} subtitle={emptySubtitle(data)} />
      {snapshot?.pools.map((pool) => {
        const color = gaugeColor(pool.usedPercent);
        return (
          <Widget.Gauges.Item
            key={pool.id}
            id={pool.id}
            title={pool.shortTitle}
            subtitle={pool.shortTitle}
            fraction={Math.min(Math.max(pool.usedPercent / 100, 0), 1)}
            value={formatPercent(pool.usedPercent)}
            icon={{ source: "cursor-cube.png", tintColor: color }}
            color={color}
            isStale={stale}
            tooltip={tooltipFor(snapshot, pool.title, pool.usedPercent, stale)}
          />
        );
      })}
    </Widget.Gauges>
  );
}

function UsageActions({ snapshot, onRefresh }: { snapshot: UsageSnapshot | null; onRefresh: () => void }) {
  return (
    <ActionPanel>
      <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={onRefresh} />
      <Action.OpenInBrowser title="Open Grok Usage" url="https://grok.com/dashboard" />
      {snapshot ? <Action.CopyToClipboard title="Copy Usage Summary" content={usageSummary(snapshot)} /> : null}
    </ActionPanel>
  );
}

async function loadUsageState(): Promise<WidgetState> {
  try {
    const snapshot = await fetchPlanUsage();
    cache.set(CACHE_KEY, JSON.stringify(snapshot));
    return { snapshot, stale: false, signedOut: false, error: null };
  } catch (error) {
    const cached = readCachedSnapshot();
    const signedOut = error instanceof SignedOutError;
    return {
      snapshot: cached,
      stale: cached !== null,
      signedOut,
      error: signedOut ? "Open Grok Build to refresh sign-in" : "Couldn't refresh usage",
    };
  }
}

function readCachedSnapshot(): UsageSnapshot | null {
  const raw = cache.get(CACHE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as UsageSnapshot;
  } catch {
    return null;
  }
}

function emptyTitle(data: WidgetState | undefined): string {
  if (data?.signedOut) {
    return "Signed out";
  }

  if (data?.error) {
    return "Couldn't load usage";
  }

  return "No usage yet";
}

function emptySubtitle(data: WidgetState | undefined): string {
  if (data?.signedOut) {
    return "Open Grok Build to refresh sign-in";
  }

  if (data?.error) {
    return data.error;
  }

  return "Usage will appear after Grok Build reports it";
}

function gaugeColor(usedPercent: number): Color {
  const name = usageColorName(usedPercent);
  if (name === "red") {
    return Color.Red;
  }

  if (name === "yellow") {
    return Color.Yellow;
  }

  return Color.PrimaryText;
}

function tooltipFor(snapshot: UsageSnapshot, title: string, usedPercent: number, stale: boolean): string {
  const parts = [title, `${formatPercent(usedPercent)} used`];
  if (snapshot.plan) {
    parts.unshift(snapshot.plan);
  }
  if (snapshot.resetsAt) {
    parts.push(`resets ${formatResetDate(snapshot.resetsAt)}`);
  }
  if (stale) {
    parts.push(`updated ${formatResetDate(snapshot.fetchedAt)}`);
  }
  return parts.join(" · ");
}

function usageSummary(snapshot: UsageSnapshot): string {
  const lines = [
    snapshot.plan ? `${snapshot.plan} · ${periodLabel(snapshot.period)}` : periodLabel(snapshot.period),
    ...snapshot.pools.map((pool) => `${pool.title}: ${formatPercent(pool.usedPercent)} used`),
  ];

  if (snapshot.resetsAt) {
    lines.push(`Resets ${formatResetDate(snapshot.resetsAt)}`);
  }

  return lines.join("\n");
}
