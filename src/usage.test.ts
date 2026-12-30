import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isSessionExpired, mapPlanUsage, readSessionFromAuthFile } from "./usage";

const periodUsage = {
  billingCycleEnd: "1799846547000",
  planUsage: {
    autoPercentUsed: 0.20444444444444446,
    apiPercentUsed: 0,
    totalPercentUsed: 0.20444444444444446,
  },
};

const planInfo = {
  planInfo: {
    planName: "Pro",
    includedUsagePeriod: "INCLUDED_USAGE_PERIOD_MONTHLY",
    includedUsageResetsAt: "1799846547000",
    billingCycleEnd: "1799846547000",
  },
};

describe("mapPlanUsage", () => {
  it("maps auto and API percents to SpaceX Models and Other Models", () => {
    const snapshot = mapPlanUsage(periodUsage, planInfo);

    assert.equal(snapshot.plan, "Pro");
    assert.equal(snapshot.period, "monthly");
    assert.equal(snapshot.resetsAt, "2027-01-13T13:22:27.000Z");
    assert.deepEqual(
      snapshot.pools.map((pool) => ({ id: pool.id, title: pool.title, usedPercent: pool.usedPercent })),
      [
        { id: "spacex", title: "SpaceX Models", usedPercent: 0.20444444444444446 },
        { id: "other", title: "Other Models", usedPercent: 0 },
      ],
    );
  });

  it("omits a pool when its percent is missing", () => {
    const snapshot = mapPlanUsage(
      {
        billingCycleEnd: "1799846547000",
        planUsage: { autoPercentUsed: 12 },
      },
      planInfo,
    );

    assert.deepEqual(
      snapshot.pools.map((pool) => pool.id),
      ["spacex"],
    );
  });

  it("falls back to one overall ring when both pool percents are missing", () => {
    const snapshot = mapPlanUsage(
      {
        billingCycleEnd: "1799846547000",
        planUsage: { totalPercentUsed: 42.5 },
      },
      planInfo,
    );

    assert.deepEqual(snapshot.pools, [
      {
        id: "overall",
        title: "Plan Usage",
        shortTitle: "Plan",
        usedPercent: 42.5,
      },
    ]);
  });
});

describe("readSessionFromAuthFile", () => {
  it("reads the Cursor session key and expiry without returning other fields", () => {
    const session = readSessionFromAuthFile({
      "cursor::session": {
        key: "session-token",
        expires_at: "2027-01-30T01:01:07Z",
        refresh_token: "should-not-be-returned",
        email: "hidden@example.com",
      },
    });

    assert.deepEqual(session, {
      token: "session-token",
      expiresAt: "2027-01-30T01:01:07Z",
    });
  });

  it("returns null when the Grok session is missing", () => {
    assert.equal(readSessionFromAuthFile({}), null);
  });
});

describe("isSessionExpired", () => {
  it("treats a past expiry as expired", () => {
    assert.equal(isSessionExpired("2026-01-01T00:00:00Z", Date.parse("2026-12-30T00:00:00Z")), true);
  });

  it("treats a future expiry as valid", () => {
    assert.equal(isSessionExpired("2027-01-30T01:01:07Z", Date.parse("2026-12-30T00:00:00Z")), false);
  });
});
