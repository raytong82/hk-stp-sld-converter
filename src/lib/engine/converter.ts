import {
  CircuitSchematicSchema,
  type CircuitSchematic,
  type FeederCircuit,
  type LoadType,
  type PhaseConfig,
  type StarterType,
} from "@/lib/schema/circuit";
import {
  calculateSystemSummary,
  runEmsdComplianceChecks,
  type ComplianceCheck,
  type FeederCalc,
  type SystemSummary,
} from "@/lib/engine/electrical-calc";

export type StarterSymbolKind =
  | "VSD"
  | "SOFT_STARTER"
  | "STAR_DELTA"
  | "DOL"
  | "PFC"
  | "UPS"
  | "DIRECT"
  | "SPARE";

export type LoadSymbolKind =
  | "MOTOR"
  | "CAPACITOR"
  | "UV"
  | "UPS"
  | "SUB_DB"
  | "DOSING"
  | "SPARE";

export interface ConvertedFeeder {
  feeder: FeederCircuit;
  calc: FeederCalc;
  conductorHashCount: number;
  conductorSummary: string;
  breakerLabel: string;
  breakerSubLabel: string;
  starterSymbol: StarterSymbolKind;
  starterLabel: string;
  protectionTags: string[];
  cableLabel: string;
  loadSymbol: LoadSymbolKind;
  loadPowerLabel: string;
  loadFlcLabel: string;
  controlSummary: string;
  multiLineWireCount: number;
}

export interface ConversionAuditEntry {
  id: string;
  step: "SOURCE" | "BUS" | "CONDUCTOR" | "CONTROL" | "SYMBOL" | "CALC";
  targetTag: string;
  fromDescription: string;
  toDescription: string;
}

export interface SldConversionResult {
  schematic: CircuitSchematic;
  convertedFeeders: ConvertedFeeder[];
  summary: SystemSummary;
  complianceChecks: ComplianceCheck[];
  auditLog: ConversionAuditEntry[];
}

export function getConductorHashCount(phases: PhaseConfig): number {
  switch (phases) {
    case "3P+N":
      return 4;
    case "1P+N":
      return 2;
    case "3P":
    default:
      return 3;
  }
}

function mapStarterSymbol(starterType: StarterType): {
  symbol: StarterSymbolKind;
  label: string;
} {
  switch (starterType) {
    case "VSD":
      return { symbol: "VSD", label: "VSD" };
    case "SOFT_STARTER":
      return { symbol: "SOFT_STARTER", label: "SS" };
    case "STAR_DELTA":
      return { symbol: "STAR_DELTA", label: "Y-Δ" };
    case "DOL":
      return { symbol: "DOL", label: "DOL" };
    case "PFC_CONTROLLER":
      return { symbol: "PFC", label: "APFC" };
    case "UPS_BYPASS":
      return { symbol: "UPS", label: "BYP" };
    case "SPARE":
      return { symbol: "SPARE", label: "SPARE" };
    case "DIRECT_FEEDER":
    default:
      return { symbol: "DIRECT", label: "" };
  }
}

function mapLoadSymbol(loadType: LoadType): LoadSymbolKind {
  switch (loadType) {
    case "capacitor_bank":
      return "CAPACITOR";
    case "uv_disinfection":
      return "UV";
    case "ups_scada":
      return "UPS";
    case "sub_db":
      return "SUB_DB";
    case "chemical_dosing":
      return "DOSING";
    case "spare":
      return "SPARE";
    case "motor_pump":
    case "motor_blower":
    case "motor_screen":
    case "motor_mixer":
    case "motor_centrifuge":
    default:
      return "MOTOR";
  }
}

function formatLoadPower(feeder: FeederCircuit): string {
  if (feeder.loadType === "spare" || feeder.starterType === "SPARE") {
    return "SPARE";
  }
  if (feeder.loadType === "capacitor_bank" && feeder.ratedKvar) {
    return `${feeder.ratedKvar} kVAr`;
  }
  if (feeder.ratedKva) {
    return `${feeder.ratedKva} kVA`;
  }
  return `${feeder.ratedKw} kW`;
}

function formatControlSummary(feeder: FeederCircuit): string {
  const shortModes = feeder.control.modes
    .map((m) => {
      const upper = m.toUpperCase();
      if (upper.startsWith("LOCAL")) return "L";
      if (upper.startsWith("REMOTE")) return "R";
      if (upper.startsWith("SCADA")) return "S";
      if (upper.startsWith("AUTO")) return "A";
      if (upper.startsWith("MANUAL")) return "M";
      return m.slice(0, 1).toUpperCase();
    })
    .join("/");

  if (feeder.starterType === "SPARE") return "—";
  return `${shortModes || "L"} · ${feeder.control.controlVoltage}`;
}

function compactCableLabel(spec: string, lengthM?: number): string {
  const shortened = spec
    .replace(/Cu\/XLPE\/SWA\/PVC/gi, "XLPE/SWA")
    .replace(/Cu\/XLPE\/SWA\/LSF/gi, "XLPE/LSF")
    .replace(/\(Screened VSD\)/gi, "SCR")
    .replace(/\(Screened\)/gi, "SCR")
    .replace(/\(Ex-d Gland\)/gi, "Ex-d")
    .replace(/Not Installed \(Future\)/gi, "Future Cable");

  const suffix = lengthM ? ` · ${lengthM}m` : "";
  return `${shortened}${suffix}`;
}

export function convertCircuitToSld(
  inputSchematic: CircuitSchematic,
): SldConversionResult {
  const schematic = CircuitSchematicSchema.parse(inputSchematic);
  const summary = calculateSystemSummary(schematic);
  const complianceChecks = runEmsdComplianceChecks(schematic, summary);
  const calcById = new Map(summary.feederCalcs.map((c) => [c.feederId, c]));

  const auditLog: ConversionAuditEntry[] = [];

  for (const src of schematic.sources) {
    auditLog.push({
      id: `audit-src-${src.id}`,
      step: "SOURCE",
      targetTag: src.tag,
      fromDescription:
        src.sourceType === "utility_hv_tx"
          ? `3-phase ${src.hvVoltageKv ?? 11}kV supply, ${src.ratingKva}kVA ${src.vectorGroup ?? "Dyn11"} TX + ${src.incomerBreaker.type} ${src.incomerBreaker.ratingA}A`
          : src.sourceType === "standby_generator"
            ? `3-phase ${src.lvVoltageV}V Diesel Generator (${src.ratingKva}kVA) + ${src.incomerBreaker.ratingA}A ACB`
            : `3-phase ${src.lvVoltageV}V Normal LV supply (${src.ratingKva}kVA) + ${src.incomerBreaker.ratingA}A ACB`,
      toDescription: `Single-line incoming riser with IEC symbol, CT metering (${src.metering.join(", ") || "Std"}), and relays (${src.incomerBreaker.relays.join(", ") || "None"})`,
    });
  }

  auditLog.push({
    id: "audit-bus-topology",
    step: "BUS",
    targetTag: schematic.bus.couplerOrAts?.tag ?? "MAIN BUS",
    fromDescription: `${schematic.bus.busbarSpec} (${schematic.bus.topology.replace(/_/g, " ")})`,
    toDescription:
      schematic.bus.topology === "split_bus_coupler"
        ? `Split horizontal Bus A / Bus B joined via ${schematic.bus.couplerOrAts?.tag ?? "BC-1"} with Castell interlock dashed link`
        : schematic.bus.topology === "ats_dual_source"
          ? `Dual incomers converging on ${schematic.bus.couplerOrAts?.tag ?? "ATS-1"} 4P motorized changeover above Essential Busbar`
          : `Consolidated horizontal single busbar (${schematic.bus.busbarRatingA}A, ${schematic.metadata.faultLevelKa}kA 1s)`,
  });

  const convertedFeeders: ConvertedFeeder[] = schematic.feeders.map((feeder) => {
    const calc = calcById.get(feeder.id) ?? {
      feederId: feeder.id,
      tag: feeder.tag,
      flcA: 0,
      apparentKva: 0,
      demandKw: 0,
      demandKva: 0,
      breakerLoadPct: 0,
    };

    const conductorHashCount = getConductorHashCount(feeder.phases);
    const starterMeta = mapStarterSymbol(feeder.starterType);
    const loadSymbol = mapLoadSymbol(feeder.loadType);
    const controlSummary = formatControlSummary(feeder);
    const powerWireCount = conductorHashCount + 1; // + PE
    const controlWireCount =
      feeder.control.plcSignals.length +
      (feeder.control.hasEmergencyStop ? 2 : 0) +
      (feeder.control.hasThermalOverload ? 2 : 0) +
      (feeder.starterType === "SPARE" ? 0 : 2);
    const multiLineWireCount = powerWireCount + controlWireCount;

    const breakerLabel = `${feeder.breaker.tag} ${feeder.breaker.type}`;
    const breakerSubLabel = `${feeder.breaker.ratingA}A ${feeder.breaker.poles} ${feeder.breaker.faultKa}kA`;

    auditLog.push({
      id: `audit-cond-${feeder.id}`,
      step: "CONDUCTOR",
      targetTag: feeder.tag,
      fromDescription: `${feeder.phases}+PE multi-line power wires (${powerWireCount} conductors)`,
      toDescription: `1 SLD line with ${conductorHashCount} slash hash mark${conductorHashCount > 1 ? "s" : ""} (${"/".repeat(conductorHashCount)})`,
    });

    auditLog.push({
      id: `audit-sym-${feeder.id}`,
      step: "SYMBOL",
      targetTag: feeder.tag,
      fromDescription: `${feeder.starterType.replace(/_/g, " ")} power stage + ${feeder.loadType.replace(/_/g, " ")}`,
      toDescription: `IEC 60617 ${starterMeta.symbol} block → ${loadSymbol} symbol (${formatLoadPower(feeder)}, ${calc.flcA}A FLC)`,
    });

    if (feeder.starterType !== "SPARE") {
      auditLog.push({
        id: `audit-ctrl-${feeder.id}`,
        step: "CONTROL",
        targetTag: feeder.tag,
        fromDescription: `${feeder.control.controlVoltage} control ladder (${controlWireCount} wires, ${feeder.control.plcSignals.length} PLC signals)`,
        toDescription: `Abstracted to badge "${controlSummary}"${feeder.control.hasEmergencyStop ? " + E-Stop" : ""}`,
      });
    }

    return {
      feeder,
      calc,
      conductorHashCount,
      conductorSummary: `${feeder.phases} (${"/".repeat(conductorHashCount)})`,
      breakerLabel,
      breakerSubLabel,
      starterSymbol: starterMeta.symbol,
      starterLabel: starterMeta.label,
      protectionTags: feeder.protection,
      cableLabel: compactCableLabel(feeder.cable.spec, feeder.cable.lengthM),
      loadSymbol,
      loadPowerLabel: formatLoadPower(feeder),
      loadFlcLabel: `${calc.flcA} A`,
      controlSummary,
      multiLineWireCount,
    };
  });

  auditLog.push({
    id: "audit-calc-summary",
    step: "CALC",
    targetTag: "SYSTEM",
    fromDescription: `${schematic.feeders.length} feeder circuits (${summary.activeFeedersCount} active, ${summary.standbyFeedersCount} standby, ${summary.spareFeedersCount} spare)`,
    toDescription: `Connected ${summary.totalConnectedKw} kW | Max Demand ${summary.maxDemandKw} kW (${summary.maxDemandKva} kVA / ${summary.maxDemandCurrentA} A) | Source ${summary.sourceUtilizationPct}%`,
  });

  return {
    schematic,
    convertedFeeders,
    summary,
    complianceChecks,
    auditLog,
  };
}
