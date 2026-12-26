import { z } from "zod";

export const UtilityProviderSchema = z.enum([
  "CLP Power",
  "HK Electric",
  "On-Site Generation",
]);
export type UtilityProvider = z.infer<typeof UtilityProviderSchema>;

export const EarthingSystemSchema = z.enum(["TN-S", "TN-C-S", "TT"]);
export type EarthingSystem = z.infer<typeof EarthingSystemSchema>;

export const BusSectionSchema = z.enum(["A", "B", "ESSENTIAL"]);
export type BusSection = z.infer<typeof BusSectionSchema>;

export const SourceTypeSchema = z.enum([
  "utility_hv_tx",
  "utility_lv",
  "standby_generator",
]);
export type SourceType = z.infer<typeof SourceTypeSchema>;

export const HvBreakerTypeSchema = z.enum(["VCB", "SF6 RMU", "Fused Switch"]);
export type HvBreakerType = z.infer<typeof HvBreakerTypeSchema>;

export const IncomerBreakerTypeSchema = z.enum(["ACB", "MCCB"]);
export type IncomerBreakerType = z.infer<typeof IncomerBreakerTypeSchema>;

export const FeederBreakerTypeSchema = z.enum([
  "ACB",
  "MCCB",
  "MCB",
  "FUSE_SWITCH",
]);
export type FeederBreakerType = z.infer<typeof FeederBreakerTypeSchema>;

export const BusTopologyTypeSchema = z.enum([
  "single_bus",
  "split_bus_coupler",
  "ats_dual_source",
]);
export type BusTopologyType = z.infer<typeof BusTopologyTypeSchema>;

export const CouplerOrAtsTypeSchema = z.enum([
  "BUS_COUPLER_ACB",
  "ATS_4P_MOTORIZED",
]);
export type CouplerOrAtsType = z.infer<typeof CouplerOrAtsTypeSchema>;

export const DutyRoleSchema = z.enum([
  "Duty",
  "Assist",
  "Standby",
  "Continuous",
  "Intermittent",
  "Essential",
  "Spare",
]);
export type DutyRole = z.infer<typeof DutyRoleSchema>;

export const LoadTypeSchema = z.enum([
  "motor_pump",
  "motor_blower",
  "motor_screen",
  "motor_mixer",
  "motor_centrifuge",
  "capacitor_bank",
  "uv_disinfection",
  "ups_scada",
  "sub_db",
  "chemical_dosing",
  "spare",
]);
export type LoadType = z.infer<typeof LoadTypeSchema>;

export const PhaseConfigSchema = z.enum(["3P", "3P+N", "1P+N"]);
export type PhaseConfig = z.infer<typeof PhaseConfigSchema>;

export const StarterTypeSchema = z.enum([
  "VSD",
  "SOFT_STARTER",
  "STAR_DELTA",
  "DOL",
  "DIRECT_FEEDER",
  "PFC_CONTROLLER",
  "UPS_BYPASS",
  "SPARE",
]);
export type StarterType = z.infer<typeof StarterTypeSchema>;

export const ControlVoltageSchema = z.enum(["24VDC", "110VAC", "220VAC"]);
export type ControlVoltage = z.infer<typeof ControlVoltageSchema>;

export const DrawingMetadataSchema = z.object({
  drawingNo: z.string().min(1, "Drawing number is required"),
  revision: z.string().min(1).default("A"),
  title: z.string().min(1, "Drawing title is required"),
  plantName: z.string().min(1, "Plant name is required"),
  substationName: z.string().min(1, "Substation / MCC name is required"),
  utilityProvider: UtilityProviderSchema.default("CLP Power"),
  systemVoltageV: z.number().positive().default(380),
  hvVoltageKv: z.number().positive().optional(),
  frequencyHz: z.number().positive().default(50),
  earthingSystem: EarthingSystemSchema.default("TN-S"),
  faultLevelKa: z.number().positive().default(50),
  standard: z.string().min(1).default("EMSD CoP / BS 7671 / IEC 60617"),
  designer: z.string().min(1).default("DSD E&M Projects"),
  checker: z.string().min(1).default("RPE (Electrical)"),
  date: z.string().min(1).default("2026-12-26"),
});
export type DrawingMetadata = z.infer<typeof DrawingMetadataSchema>;

export const IncomingSourceSchema = z.object({
  id: z.string().min(1),
  tag: z.string().min(1),
  name: z.string().min(1),
  sourceType: SourceTypeSchema,
  hvVoltageKv: z.number().positive().optional(),
  lvVoltageV: z.number().positive().default(380),
  ratingKva: z.number().positive(),
  impedancePct: z.number().positive().max(25).optional(),
  vectorGroup: z.string().optional(),
  hvBreaker: z
    .object({
      type: HvBreakerTypeSchema,
      ratingA: z.number().positive(),
      faultKa: z.number().positive(),
    })
    .optional(),
  incomerBreaker: z.object({
    tag: z.string().min(1),
    type: IncomerBreakerTypeSchema,
    ratingA: z.number().positive(),
    poles: z.enum(["3P", "4P"]).default("4P"),
    faultKa: z.number().positive(),
    relays: z.array(z.string()).default([]),
  }),
  metering: z.array(z.string()).default([]),
  cableSpec: z.string().min(1),
  busSection: BusSectionSchema.default("A"),
});
export type IncomingSource = z.infer<typeof IncomingSourceSchema>;

export const BusTopologySchema = z.object({
  busbarRatingA: z.number().positive(),
  busbarSpec: z.string().min(1),
  topology: BusTopologyTypeSchema,
  couplerOrAts: z
    .object({
      tag: z.string().min(1),
      type: CouplerOrAtsTypeSchema,
      ratingA: z.number().positive(),
      interlockNote: z.string().min(1),
    })
    .optional(),
});
export type BusTopology = z.infer<typeof BusTopologySchema>;

export const ControlCircuitSchema = z.object({
  controlVoltage: ControlVoltageSchema.default("24VDC"),
  modes: z.array(z.string()).default(["Local", "Remote", "SCADA"]),
  hasEmergencyStop: z.boolean().default(true),
  hasThermalOverload: z.boolean().default(true),
  plcSignals: z.array(z.string()).default([]),
  interlockNote: z.string().optional(),
});
export type ControlCircuit = z.infer<typeof ControlCircuitSchema>;

export const FeederCircuitSchema = z.object({
  id: z.string().min(1),
  tag: z.string().min(1),
  name: z.string().min(1),
  processArea: z.string().min(1),
  busSection: BusSectionSchema.default("A"),
  dutyRole: DutyRoleSchema.default("Duty"),
  loadType: LoadTypeSchema,
  ratedKw: z.number().min(0),
  ratedKva: z.number().positive().optional(),
  ratedKvar: z.number().positive().optional(),
  phases: PhaseConfigSchema.default("3P"),
  voltageV: z.number().positive().default(380),
  powerFactor: z.number().min(0.1).max(1.0).default(0.85),
  efficiency: z.number().min(0.1).max(1.0).default(0.92),
  diversityFactor: z.number().min(0).max(1.0).default(1.0),
  starterType: StarterTypeSchema,
  breaker: z.object({
    tag: z.string().min(1),
    type: FeederBreakerTypeSchema,
    ratingA: z.number().positive(),
    poles: z.enum(["3P", "4P", "2P"]).default("3P"),
    faultKa: z.number().positive(),
  }),
  protection: z.array(z.string()).default([]),
  cable: z.object({
    spec: z.string().min(1),
    lengthM: z.number().positive().optional(),
  }),
  control: ControlCircuitSchema,
});
export type FeederCircuit = z.infer<typeof FeederCircuitSchema>;

export const CircuitSchematicSchema = z.object({
  id: z.string().min(1),
  metadata: DrawingMetadataSchema,
  sources: z.array(IncomingSourceSchema).min(1).max(2),
  bus: BusTopologySchema,
  feeders: z.array(FeederCircuitSchema).min(1),
});
export type CircuitSchematic = z.infer<typeof CircuitSchematicSchema>;
