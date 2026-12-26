import type { CircuitSchematic, FeederCircuit } from "@/lib/schema/circuit";

export interface FeederCalc {
  feederId: string;
  tag: string;
  flcA: number;
  apparentKva: number;
  demandKw: number;
  demandKva: number;
  breakerLoadPct: number;
}

export interface SystemSummary {
  feederCalcs: FeederCalc[];
  totalConnectedKw: number;
  maxDemandKw: number;
  maxDemandKva: number;
  maxDemandCurrentA: number;
  totalSourceCapacityKva: number;
  effectiveFirmCapacityKva: number;
  sourceUtilizationPct: number;
  busbarUtilizationPct: number;
  activeFeedersCount: number;
  standbyFeedersCount: number;
  spareFeedersCount: number;
}

export type ComplianceSeverity = "pass" | "warning" | "error";

export interface ComplianceCheck {
  id: string;
  code: string;
  severity: ComplianceSeverity;
  title: string;
  detail: string;
  feederTag?: string;
}

const SQRT3 = Math.sqrt(3);

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function calculateFeederFlcA(feeder: FeederCircuit): number {
  if (feeder.loadType === "spare" || feeder.starterType === "SPARE") {
    return 0;
  }

  const v = feeder.voltageV || 380;
  const isSinglePhase = feeder.phases === "1P+N";

  if (feeder.loadType === "capacitor_bank" && feeder.ratedKvar) {
    return round1((feeder.ratedKvar * 1000) / (SQRT3 * v));
  }

  if (feeder.ratedKva && feeder.ratedKva > 0) {
    const raw = isSinglePhase
      ? (feeder.ratedKva * 1000) / v
      : (feeder.ratedKva * 1000) / (SQRT3 * v);
    return round1(raw);
  }

  if (feeder.ratedKw <= 0) {
    return 0;
  }

  const denomFactor = feeder.powerFactor * feeder.efficiency;
  const raw = isSinglePhase
    ? (feeder.ratedKw * 1000) / (v * denomFactor)
    : (feeder.ratedKw * 1000) / (SQRT3 * v * denomFactor);

  return round1(raw);
}

export function calculateFeederApparentKva(feeder: FeederCircuit): number {
  if (feeder.loadType === "spare" || feeder.starterType === "SPARE") {
    return 0;
  }
  if (feeder.loadType === "capacitor_bank" && feeder.ratedKvar) {
    return round1(feeder.ratedKvar);
  }
  if (feeder.ratedKva && feeder.ratedKva > 0) {
    return round1(feeder.ratedKva);
  }
  if (feeder.ratedKw <= 0) {
    return 0;
  }
  return round1(feeder.ratedKw / (feeder.powerFactor * feeder.efficiency));
}

export function calculateSystemSummary(
  schematic: CircuitSchematic,
): SystemSummary {
  const feederCalcs: FeederCalc[] = [];

  let totalConnectedKw = 0;
  let maxDemandKw = 0;
  let maxDemandKva = 0;
  let activeFeedersCount = 0;
  let standbyFeedersCount = 0;
  let spareFeedersCount = 0;

  for (const feeder of schematic.feeders) {
    const flcA = calculateFeederFlcA(feeder);
    const apparentKva = calculateFeederApparentKva(feeder);

    const isSpare =
      feeder.loadType === "spare" ||
      feeder.starterType === "SPARE" ||
      feeder.dutyRole === "Spare";
    const isStandby = feeder.dutyRole === "Standby";
    const isCapacitor = feeder.loadType === "capacitor_bank";

    if (isSpare) {
      spareFeedersCount += 1;
    } else if (isStandby) {
      standbyFeedersCount += 1;
    } else if (!isCapacitor) {
      activeFeedersCount += 1;
    }

    const effectiveKw = isCapacitor ? 0 : feeder.ratedKw;
    totalConnectedKw += effectiveKw;

    const effectiveDiversity =
      isSpare || isStandby || isCapacitor ? 0 : feeder.diversityFactor;
    const demandKw = round1(effectiveKw * effectiveDiversity);
    const demandKva = isCapacitor
      ? 0
      : round1(apparentKva * effectiveDiversity);

    maxDemandKw += demandKw;
    maxDemandKva += demandKva;

    const breakerLoadPct =
      feeder.breaker.ratingA > 0
        ? round1((flcA / feeder.breaker.ratingA) * 100)
        : 0;

    feederCalcs.push({
      feederId: feeder.id,
      tag: feeder.tag,
      flcA,
      apparentKva,
      demandKw,
      demandKva,
      breakerLoadPct,
    });
  }

  totalConnectedKw = round1(totalConnectedKw);
  maxDemandKw = round1(maxDemandKw);
  maxDemandKva = round1(maxDemandKva);

  const sysV = schematic.metadata.systemVoltageV || 380;
  const maxDemandCurrentA = round1((maxDemandKva * 1000) / (SQRT3 * sysV));

  const totalSourceCapacityKva = round1(
    schematic.sources.reduce((acc, src) => acc + src.ratingKva, 0),
  );

  // For ATS dual source, only one source feeds the essential busbar at a time;
  // for split bus with coupler, normal running capacity is the sum of both transformers.
  const effectiveFirmCapacityKva =
    schematic.bus.topology === "ats_dual_source"
      ? round1(Math.max(...schematic.sources.map((s) => s.ratingKva)))
      : totalSourceCapacityKva;

  const sourceUtilizationPct =
    effectiveFirmCapacityKva > 0
      ? round1((maxDemandKva / effectiveFirmCapacityKva) * 100)
      : 0;

  // On split bus coupler, compare max demand against combined bus capability (2x section rating)
  const busCapacityA =
    schematic.bus.topology === "split_bus_coupler"
      ? schematic.bus.busbarRatingA * 2
      : schematic.bus.busbarRatingA;

  const busbarUtilizationPct =
    busCapacityA > 0 ? round1((maxDemandCurrentA / busCapacityA) * 100) : 0;

  return {
    feederCalcs,
    totalConnectedKw,
    maxDemandKw,
    maxDemandKva,
    maxDemandCurrentA,
    totalSourceCapacityKva,
    effectiveFirmCapacityKva,
    sourceUtilizationPct,
    busbarUtilizationPct,
    activeFeedersCount,
    standbyFeedersCount,
    spareFeedersCount,
  };
}

export function runEmsdComplianceChecks(
  schematic: CircuitSchematic,
  summary: SystemSummary,
): ComplianceCheck[] {
  const checks: ComplianceCheck[] = [];
  const calcMap = new Map(summary.feederCalcs.map((c) => [c.feederId, c]));

  // EMSD-01: Breaker vs FLC sizing
  let emsd01Issues = 0;
  for (const feeder of schematic.feeders) {
    if (
      feeder.loadType === "spare" ||
      feeder.starterType === "SPARE" ||
      feeder.dutyRole === "Spare"
    ) {
      continue;
    }
    const calc = calcMap.get(feeder.id);
    if (!calc) continue;

    const rating = feeder.breaker.ratingA;
    const flc = calc.flcA;
    const isDirectMotorStart =
      feeder.starterType === "DOL" || feeder.starterType === "STAR_DELTA";
    const minRecommended = flc * (isDirectMotorStart ? 1.25 : 1.15);

    if (rating < flc) {
      emsd01Issues += 1;
      checks.push({
        id: `emsd-01-${feeder.id}`,
        code: "EMSD-01",
        severity: "error",
        title: `Breaker Undersized on ${feeder.tag}`,
        detail: `${feeder.breaker.tag} (${rating}A) is below calculated FLC (${flc}A). Upsize breaker per EMSD CoP Code 5/9.`,
        feederTag: feeder.tag,
      });
    } else if (rating < minRecommended) {
      emsd01Issues += 1;
      checks.push({
        id: `emsd-01-${feeder.id}`,
        code: "EMSD-01",
        severity: "warning",
        title: `Tight Breaker Margin on ${feeder.tag}`,
        detail: `${feeder.breaker.tag} (${rating}A) vs FLC (${flc}A). Recommended ≥ ${round1(minRecommended)}A for ${feeder.starterType.replace("_", "-")} starting duty.`,
        feederTag: feeder.tag,
      });
    }
  }
  if (emsd01Issues === 0) {
    checks.push({
      id: "emsd-01-pass",
      code: "EMSD-01",
      severity: "pass",
      title: "Feeder Protective Device Sizing",
      detail:
        "All active feeder breakers meet or exceed FLC sizing margins (≥115% standard / ≥125% DOL & Y-Δ).",
    });
  }

  // EMSD-02: Busbar Capacity
  const effectiveBusA =
    schematic.bus.topology === "split_bus_coupler"
      ? schematic.bus.busbarRatingA * 2
      : schematic.bus.busbarRatingA;
  if (summary.maxDemandCurrentA > effectiveBusA) {
    checks.push({
      id: "emsd-02",
      code: "EMSD-02",
      severity: "error",
      title: "Busbar Ampacity Exceeded",
      detail: `Calculated max demand (${summary.maxDemandCurrentA}A) exceeds effective busbar rating (${effectiveBusA}A).`,
    });
  } else {
    checks.push({
      id: "emsd-02",
      code: "EMSD-02",
      severity: "pass",
      title: "Main Busbar Ampacity",
      detail: `Max demand ${summary.maxDemandCurrentA}A is within ${effectiveBusA}A effective busbar capacity (${summary.busbarUtilizationPct}% loaded).`,
    });
  }

  // EMSD-03: Source / Transformer Loading
  if (summary.sourceUtilizationPct > 100) {
    checks.push({
      id: "emsd-03",
      code: "EMSD-03",
      severity: "error",
      title: "Source / Transformer Overloaded",
      detail: `Simultaneous max demand (${summary.maxDemandKva} kVA) exceeds capacity (${summary.effectiveFirmCapacityKva} kVA, ${summary.sourceUtilizationPct}%).`,
    });
  } else if (summary.sourceUtilizationPct > 80) {
    checks.push({
      id: "emsd-03",
      code: "EMSD-03",
      severity: "warning",
      title: "High Source / Transformer Loading",
      detail: `Loading is ${summary.sourceUtilizationPct}% (${summary.maxDemandKva} / ${summary.effectiveFirmCapacityKva} kVA). Consider spare margin (>20%) for HK STP future growth.`,
    });
  } else {
    checks.push({
      id: "emsd-03",
      code: "EMSD-03",
      severity: "pass",
      title: "Source / Transformer Loading Margin",
      detail: `Loading is ${summary.sourceUtilizationPct}% (${summary.maxDemandKva} / ${summary.effectiveFirmCapacityKva} kVA), keeping healthy headroom.`,
    });
  }

  // EMSD-04: CLP / HKE Harmonic Mitigation for VSD >= 75 kW
  const harmonicKeywords = ["harmonic", "filter", "choke", "12-pulse", "afe"];
  let harmonicWarnings = 0;
  for (const feeder of schematic.feeders) {
    if (feeder.starterType === "VSD" && feeder.ratedKw >= 75) {
      const hasMitigation = feeder.protection.some((tag) =>
        harmonicKeywords.some((kw) => tag.toLowerCase().includes(kw)),
      );
      if (!hasMitigation) {
        harmonicWarnings += 1;
        checks.push({
          id: `emsd-04-${feeder.id}`,
          code: "EMSD-04",
          severity: "warning",
          title: `VSD Harmonic Mitigation Missing (${feeder.tag})`,
          detail: `${feeder.ratedKw} kW VSD lacks an explicit harmonic filter / choke tag. Verify THDi compliance with CLP / HKE Supply Rules.`,
          feederTag: feeder.tag,
        });
      }
    }
  }
  if (harmonicWarnings === 0) {
    checks.push({
      id: "emsd-04-pass",
      code: "EMSD-04",
      severity: "pass",
      title: "VSD Harmonic Compliance (CLP/HKE)",
      detail:
        "All VSD feeders rated ≥75 kW specify harmonic mitigation (or none are present).",
    });
  }

  // EMSD-05: Interlock Verification for Split Bus / ATS
  if (
    schematic.bus.topology === "split_bus_coupler" ||
    schematic.bus.topology === "ats_dual_source"
  ) {
    const hasInterlock =
      Boolean(schematic.bus.couplerOrAts?.interlockNote?.trim()) &&
      Boolean(schematic.bus.couplerOrAts?.tag?.trim());
    if (!hasInterlock) {
      checks.push({
        id: "emsd-05",
        code: "EMSD-05",
        severity: "error",
        title: "Missing Interlock Specification",
        detail: `Topology "${schematic.bus.topology}" requires a documented bus coupler or ATS interlock scheme.`,
      });
    } else {
      checks.push({
        id: "emsd-05",
        code: "EMSD-05",
        severity: "pass",
        title: "Dual-Source / Bus-Coupler Interlock",
        detail: `${schematic.bus.couplerOrAts?.tag}: ${schematic.bus.couplerOrAts?.interlockNote}`,
      });
    }
  } else {
    checks.push({
      id: "emsd-05",
      code: "EMSD-05",
      severity: "pass",
      title: "Bus Topology Interlock Check",
      detail:
        "Single-bus radial configuration — no bus-coupler/ATS paralleling interlock required.",
    });
  }

  // EMSD-06: Earthing System & LV Fault Level
  const lowFaultFeeders = schematic.feeders.filter(
    (f) => f.breaker.faultKa < 10,
  );
  if (!schematic.metadata.earthingSystem) {
    checks.push({
      id: "emsd-06",
      code: "EMSD-06",
      severity: "error",
      title: "Earthing System Unspecified",
      detail: "Specify TN-S, TN-C-S, or TT per EMSD CoP.",
    });
  } else if (lowFaultFeeders.length > 0) {
    for (const f of lowFaultFeeders) {
      checks.push({
        id: `emsd-06-${f.id}`,
        code: "EMSD-06",
        severity: "warning",
        title: `Low Breaking Capacity on ${f.tag}`,
        detail: `${f.breaker.tag} breaking capacity (${f.breaker.faultKa} kA) is below typical LV MCC minimum of 10 kA.`,
        feederTag: f.tag,
      });
    }
  } else {
    checks.push({
      id: "emsd-06",
      code: "EMSD-06",
      severity: "pass",
      title: "Earthing & Prospective Fault Rating",
      detail: `Earthing: ${schematic.metadata.earthingSystem}, Board rating: ${schematic.metadata.faultLevelKa} kA, all feeder breakers ≥10 kA Icu.`,
    });
  }

  return checks;
}
