import { describe, expect, it } from "vitest";
import {
  calculateFeederFlcA,
  calculateSystemSummary,
  runEmsdComplianceChecks,
} from "@/lib/engine/electrical-calc";
import {
  HK_STP_PRESETS,
  INLET_RAW_SEWAGE_MCC,
} from "@/lib/presets/hk-stp-presets";
import type { CircuitSchematic, FeederCircuit } from "@/lib/schema/circuit";

describe("electrical-calc", () => {
  it("calculates 3-phase motor FLC accurately for 110kW raw sewage pump", () => {
    const pump = INLET_RAW_SEWAGE_MCC.feeders[0]; // 110kW, 380V, PF 0.88, Eff 0.94
    const flc = calculateFeederFlcA(pump);
    // 110000 / (sqrt(3) * 380 * 0.88 * 0.94) ≈ 202.0 A
    expect(flc).toBeGreaterThan(201);
    expect(flc).toBeLessThan(203);
  });

  it("calculates 1-phase load FLC accurately", () => {
    const singlePhaseFeeder: FeederCircuit = {
      id: "f-1p",
      tag: "LT-1",
      name: "1P Control Panel",
      processArea: "Room",
      busSection: "A",
      dutyRole: "Essential",
      loadType: "sub_db",
      ratedKw: 4.4,
      phases: "1P+N",
      voltageV: 220,
      powerFactor: 1.0,
      efficiency: 1.0,
      diversityFactor: 1.0,
      starterType: "DIRECT_FEEDER",
      breaker: { tag: "Q1", type: "MCB", ratingA: 32, poles: "2P", faultKa: 10 },
      protection: ["RCD 30mA"],
      cable: { spec: "3C x 4mm²" },
      control: {
        controlVoltage: "220VAC",
        modes: ["Local"],
        hasEmergencyStop: false,
        hasThermalOverload: false,
        plcSignals: [],
      },
    };
    expect(calculateFeederFlcA(singlePhaseFeeder)).toBeCloseTo(20.0, 1);
  });

  it("calculates capacitor bank FLC from ratedKvar", () => {
    const cap: FeederCircuit = {
      id: "f-cap",
      tag: "PFC-1",
      name: "250kVAr Cap Bank",
      processArea: "LV Room",
      busSection: "A",
      dutyRole: "Continuous",
      loadType: "capacitor_bank",
      ratedKw: 0,
      ratedKvar: 250,
      phases: "3P",
      voltageV: 380,
      powerFactor: 0.98,
      efficiency: 0.99,
      diversityFactor: 0,
      starterType: "PFC_CONTROLLER",
      breaker: { tag: "Q2", type: "MCCB", ratingA: 630, poles: "3P", faultKa: 50 },
      protection: ["7% Reactor"],
      cable: { spec: "3C x 150mm²" },
      control: {
        controlVoltage: "220VAC",
        modes: ["Auto"],
        hasEmergencyStop: true,
        hasThermalOverload: false,
        plcSignals: [],
      },
    };
    // 250000 / (sqrt(3) * 380) ≈ 379.8 A
    expect(calculateFeederFlcA(cap)).toBeCloseTo(379.8, 0);
  });

  it("excludes Standby feeders from max demand while retaining connected kW", () => {
    const summary = calculateSystemSummary(INLET_RAW_SEWAGE_MCC);
    // P-101A/B/C are 110kW each; P-101C is Standby so excluded from maxDemandKw
    expect(summary.standbyFeedersCount).toBe(1);
    expect(summary.totalConnectedKw).toBeGreaterThan(summary.maxDemandKw + 109);
  });

  it("passes all built-in HK STP presets with zero compliance errors", () => {
    for (const preset of HK_STP_PRESETS) {
      const summary = calculateSystemSummary(preset.schematic);
      const checks = runEmsdComplianceChecks(preset.schematic, summary);
      const errors = checks.filter((c) => c.severity === "error");
      expect(
        errors,
        `Preset ${preset.id} had errors: ${errors.map((e) => e.title).join(", ")}`,
      ).toHaveLength(0);
    }
  });

  it("flags undersized breakers, overloaded sources, and missing VSD harmonic filters", () => {
    const mutated: CircuitSchematic = JSON.parse(
      JSON.stringify(INLET_RAW_SEWAGE_MCC),
    );
    mutated.feeders[0].breaker.ratingA = 63; // way below ~202A FLC
    mutated.feeders[0].protection = ["O/L"]; // remove harmonic filter on 110kW VSD
    mutated.sources[0].ratingKva = 150; // force overload

    const summary = calculateSystemSummary(mutated);
    const checks = runEmsdComplianceChecks(mutated, summary);

    expect(
      checks.some((c) => c.code === "EMSD-01" && c.severity === "error"),
    ).toBe(true);
    expect(
      checks.some((c) => c.code === "EMSD-03" && c.severity === "error"),
    ).toBe(true);
    expect(
      checks.some((c) => c.code === "EMSD-04" && c.severity === "warning"),
    ).toBe(true);
  });
});
