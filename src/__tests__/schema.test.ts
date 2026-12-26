import { describe, expect, it } from "vitest";
import { CircuitSchematicSchema } from "@/lib/schema/circuit";
import {
  HK_STP_PRESETS,
  OFFLINE_SCAN_DEMO_SCHEMATIC,
} from "@/lib/presets/hk-stp-presets";

describe("CircuitSchematicSchema", () => {
  it("validates all built-in HK STP presets", () => {
    expect(HK_STP_PRESETS.length).toBe(4);
    for (const preset of HK_STP_PRESETS) {
      const parsed = CircuitSchematicSchema.safeParse(preset.schematic);
      expect(parsed.success, `Preset ${preset.id} failed validation`).toBe(true);
    }
  });

  it("validates the offline AI scan demo schematic", () => {
    const parsed = CircuitSchematicSchema.safeParse(OFFLINE_SCAN_DEMO_SCHEMATIC);
    expect(parsed.success).toBe(true);
  });

  it("rejects malformed schematics with clear Zod issues", () => {
    const bad = {
      id: "broken",
      metadata: {
        drawingNo: "",
        title: "Invalid",
        plantName: "Test STW",
        substationName: "MCC-1",
      },
      sources: [],
      bus: {
        busbarRatingA: -100,
        busbarSpec: "Bad",
        topology: "single_bus",
      },
      feeders: [],
    };
    const parsed = CircuitSchematicSchema.safeParse(bad);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues.length).toBeGreaterThanOrEqual(3);
    }
  });
});
