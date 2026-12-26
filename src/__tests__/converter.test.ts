import { describe, expect, it } from "vitest";
import {
  convertCircuitToSld,
  getConductorHashCount,
} from "@/lib/engine/converter";
import { HK_STP_PRESETS } from "@/lib/presets/hk-stp-presets";

describe("converter", () => {
  it("maps phase configurations to exact IEC conductor hash counts", () => {
    expect(getConductorHashCount("3P")).toBe(3);
    expect(getConductorHashCount("3P+N")).toBe(4);
    expect(getConductorHashCount("1P+N")).toBe(2);
  });

  it("converts all 4 HK STP presets with complete audit traces and control summaries", () => {
    for (const preset of HK_STP_PRESETS) {
      const result = convertCircuitToSld(preset.schematic);
      expect(result.convertedFeeders.length).toBe(
        preset.schematic.feeders.length,
      );
      expect(result.auditLog.some((e) => e.step === "SOURCE")).toBe(true);
      expect(result.auditLog.some((e) => e.step === "BUS")).toBe(true);
      expect(result.auditLog.some((e) => e.step === "CONDUCTOR")).toBe(true);
      expect(result.auditLog.some((e) => e.step === "SYMBOL")).toBe(true);
      expect(result.auditLog.some((e) => e.step === "CALC")).toBe(true);

      for (const cf of result.convertedFeeders) {
        expect(cf.conductorHashCount).toBe(
          getConductorHashCount(cf.feeder.phases),
        );
        expect(cf.controlSummary.length).toBeGreaterThan(0);
        expect(cf.multiLineWireCount).toBeGreaterThanOrEqual(
          cf.conductorHashCount + 1,
        );
      }
    }
  });
});
