import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { displayPercent, formatPercent, formatResetDate, usageColorName } from "./format";

describe("displayPercent", () => {
  it("shows a minimum of 1% once any usage has occurred", () => {
    assert.equal(displayPercent(0.2), 1);
  });

  it("keeps unused pools at 0%", () => {
    assert.equal(displayPercent(0), 0);
  });

  it("rounds remaining values to the nearest whole percent", () => {
    assert.equal(displayPercent(12.4), 12);
    assert.equal(displayPercent(12.6), 13);
  });
});

describe("formatPercent", () => {
  it("appends a percent sign to the displayed value", () => {
    assert.equal(formatPercent(0.2), "1%");
    assert.equal(formatPercent(0), "0%");
  });
});

describe("usageColorName", () => {
  it("keeps both pools on the default color below 50% used", () => {
    assert.equal(usageColorName(0), "primary");
    assert.equal(usageColorName(49.9), "primary");
  });

  it("turns yellow from 50% used", () => {
    assert.equal(usageColorName(50), "yellow");
  });

  it("turns red from 80% used", () => {
    assert.equal(usageColorName(80), "red");
  });
});

describe("formatResetDate", () => {
  it("formats a reset timestamp as a short local date", () => {
    assert.equal(formatResetDate("2027-01-13T13:22:27Z", "en-US", "UTC"), "Jan 13");
  });
});
