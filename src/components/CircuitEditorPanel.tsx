"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Code2,
  Copy,
  CopyPlus,
  Eye,
  Plus,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import {
  CircuitSchematicSchema,
  type CircuitSchematic,
  type DutyRole,
  type FeederBreakerType,
  type FeederCircuit,
  type LoadType,
  type PhaseConfig,
  type StarterType,
} from "@/lib/schema/circuit";
import type { ConvertedFeeder } from "@/lib/engine/converter";
import { MultiLineCircuitViewer } from "@/components/MultiLineCircuitViewer";

export type LeftPanelTab = "visual" | "edit" | "json";

interface CircuitEditorPanelProps {
  schematic: CircuitSchematic;
  convertedFeeders: ConvertedFeeder[];
  selectedFeederId: string;
  activeTab: LeftPanelTab;
  onChangeTab: (tab: LeftPanelTab) => void;
  onSelectFeeder: (feederId: string) => void;
  onUpdateSchematic: (next: CircuitSchematic) => void;
}

const STARTER_OPTIONS: StarterType[] = [
  "VSD",
  "SOFT_STARTER",
  "STAR_DELTA",
  "DOL",
  "DIRECT_FEEDER",
  "PFC_CONTROLLER",
  "UPS_BYPASS",
  "SPARE",
];

const LOAD_TYPE_OPTIONS: Array<{ value: LoadType; label: string }> = [
  { value: "motor_pump", label: "Pump Motor" },
  { value: "motor_blower", label: "Blower / Fan Motor" },
  { value: "motor_screen", label: "Bar Screen / Grit" },
  { value: "motor_mixer", label: "Mixer / Agitator" },
  { value: "motor_centrifuge", label: "Centrifuge Motor" },
  { value: "chemical_dosing", label: "Chemical Dosing" },
  { value: "uv_disinfection", label: "UV Disinfection Bank" },
  { value: "ups_scada", label: "SCADA / PLC UPS" },
  { value: "sub_db", label: "Sub-DB (Lighting/Aux)" },
  { value: "capacitor_bank", label: "Capacitor Bank (PFC)" },
  { value: "spare", label: "Spare Feeder" },
];

const DUTY_OPTIONS: DutyRole[] = [
  "Duty",
  "Assist",
  "Standby",
  "Continuous",
  "Intermittent",
  "Essential",
  "Spare",
];

const BREAKER_TYPES: FeederBreakerType[] = ["ACB", "MCCB", "MCB", "FUSE_SWITCH"];
const PHASE_OPTIONS: PhaseConfig[] = ["3P", "3P+N", "1P+N"];

export function CircuitEditorPanel({
  schematic,
  convertedFeeders,
  selectedFeederId,
  activeTab,
  onChangeTab,
  onSelectFeeder,
  onUpdateSchematic,
}: CircuitEditorPanelProps) {
  const [editSection, setEditSection] = useState<"feeder" | "metadata" | "bus">(
    "feeder",
  );
  const [jsonText, setJsonText] = useState(() =>
    JSON.stringify(schematic, null, 2),
  );
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setJsonText(JSON.stringify(schematic, null, 2));
    setJsonError(null);
  }, [schematic]);

  const selectedFeeder =
    schematic.feeders.find((f) => f.id === selectedFeederId) ??
    schematic.feeders[0];

  const updateFeeder = (
    feederId: string,
    updater: (f: FeederCircuit) => FeederCircuit,
  ) => {
    const next: CircuitSchematic = {
      ...schematic,
      feeders: schematic.feeders.map((f) =>
        f.id === feederId ? updater(f) : f,
      ),
    };
    onUpdateSchematic(next);
  };

  const handleAddFeeder = () => {
    const nextNum = schematic.feeders.length + 1;
    const newId = `f-custom-${Date.now()}`;
    const newFeeder: FeederCircuit = {
      id: newId,
      tag: `P-${nextNum}01`,
      name: `New Sewage Pump ${nextNum}`,
      processArea: "Process Area",
      busSection: schematic.bus.topology === "ats_dual_source" ? "ESSENTIAL" : "A",
      dutyRole: "Duty",
      loadType: "motor_pump",
      ratedKw: 37,
      phases: "3P",
      voltageV: schematic.metadata.systemVoltageV,
      powerFactor: 0.86,
      efficiency: 0.92,
      diversityFactor: 1.0,
      starterType: "VSD",
      breaker: {
        tag: `Q${nextNum}01`,
        type: "MCCB",
        ratingA: 100,
        poles: "3P",
        faultKa: 36,
      },
      protection: ["O/L", "E/F 50N"],
      cable: {
        spec: "3C x 35mm² Cu/XLPE/SWA/PVC",
        lengthM: 30,
      },
      control: {
        controlVoltage: "24VDC",
        modes: ["Local", "Remote", "SCADA"],
        hasEmergencyStop: true,
        hasThermalOverload: true,
        plcSignals: ["DI: Run", "DI: Trip", "DO: Start/Stop"],
      },
    };
    onUpdateSchematic({
      ...schematic,
      feeders: [...schematic.feeders, newFeeder],
    });
    onSelectFeeder(newId);
  };

  const handleDuplicateFeeder = (feeder: FeederCircuit) => {
    const newId = `f-dup-${Date.now()}`;
    const clone: FeederCircuit = {
      ...JSON.parse(JSON.stringify(feeder)),
      id: newId,
      tag: `${feeder.tag}-B`,
      name: `${feeder.name} (Copy)`,
      breaker: { ...feeder.breaker, tag: `${feeder.breaker.tag}B` },
    };
    const idx = schematic.feeders.findIndex((f) => f.id === feeder.id);
    const nextFeeders = [...schematic.feeders];
    nextFeeders.splice(idx + 1, 0, clone);
    onUpdateSchematic({ ...schematic, feeders: nextFeeders });
    onSelectFeeder(newId);
  };

  const handleDeleteFeeder = (feederId: string) => {
    if (schematic.feeders.length <= 1) return;
    const nextFeeders = schematic.feeders.filter((f) => f.id !== feederId);
    onUpdateSchematic({ ...schematic, feeders: nextFeeders });
    if (selectedFeederId === feederId && nextFeeders[0]) {
      onSelectFeeder(nextFeeders[0].id);
    }
  };

  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      const result = CircuitSchematicSchema.safeParse(parsed);
      if (!result.success) {
        const first = result.error.issues[0];
        setJsonError(
          `Validation error at ${first.path.join(".") || "root"}: ${first.message}`,
        );
        return;
      }
      setJsonError(null);
      onUpdateSchematic(result.data);
      if (
        !result.data.feeders.some((f) => f.id === selectedFeederId) &&
        result.data.feeders[0]
      ) {
        onSelectFeeder(result.data.feeders[0].id);
      }
    } catch (e) {
      setJsonError(
        `Invalid JSON syntax: ${e instanceof Error ? e.message : "parse failed"}`,
      );
    }
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard denial in headless contexts
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col border-r border-slate-200 bg-white">
      {/* Sub-tabs */}
      <div className="flex shrink-0 items-center border-b border-slate-200 bg-slate-50 px-2 pt-1.5">
        <button
          type="button"
          onClick={() => onChangeTab("visual")}
          className={`flex items-center gap-1.5 rounded-t-md border-b-2 px-3 py-2 text-xs font-semibold transition ${
            activeTab === "visual"
              ? "border-sky-600 bg-white text-sky-700"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          Visual Circuit
        </button>
        <button
          type="button"
          onClick={() => onChangeTab("edit")}
          className={`flex items-center gap-1.5 rounded-t-md border-b-2 px-3 py-2 text-xs font-semibold transition ${
            activeTab === "edit"
              ? "border-sky-600 bg-white text-sky-700"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Edit Circuit
        </button>
        <button
          type="button"
          onClick={() => onChangeTab("json")}
          className={`flex items-center gap-1.5 rounded-t-md border-b-2 px-3 py-2 text-xs font-semibold transition ${
            activeTab === "json"
              ? "border-sky-600 bg-white text-sky-700"
              : "border-transparent text-slate-600 hover:text-slate-900"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          Netlist JSON
        </button>
      </div>

      {/* Tab Content */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {activeTab === "visual" && (
          <MultiLineCircuitViewer
            convertedFeeders={convertedFeeders}
            selectedFeederId={selectedFeederId}
            onSelectFeeder={onSelectFeeder}
          />
        )}

        {activeTab === "edit" && (
          <div className="cad-scroll flex h-full flex-col overflow-y-auto">
            {/* Section switcher */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
              <div className="flex gap-1">
                {(["feeder", "metadata", "bus"] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setEditSection(sec)}
                    className={`rounded px-2 py-1 text-[11px] font-semibold capitalize transition ${
                      editSection === sec
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {sec === "bus" ? "Sources & Bus" : sec === "metadata" ? "Drawing Info" : `Feeders (${schematic.feeders.length})`}
                  </button>
                ))}
              </div>
              {editSection === "feeder" && (
                <button
                  type="button"
                  onClick={handleAddFeeder}
                  className="flex items-center gap-1 rounded bg-teal-600 px-2 py-1 text-[11px] font-semibold text-white transition hover:bg-teal-700"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </button>
              )}
            </div>

            {editSection === "feeder" && selectedFeeder && (
              <div className="space-y-3 p-3 text-xs">
                {/* Feeder selector + quick actions */}
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Select feeder to edit"
                    value={selectedFeeder.id}
                    onChange={(e) => onSelectFeeder(e.target.value)}
                    className="flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-900 focus:border-sky-500 focus:outline-none"
                  >
                    {schematic.feeders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.tag} — {f.name} ({f.ratedKw} kW)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDuplicateFeeder(selectedFeeder)}
                    className="rounded border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-100"
                    title="Duplicate feeder"
                  >
                    <CopyPlus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={schematic.feeders.length <= 1}
                    onClick={() => handleDeleteFeeder(selectedFeeder.id)}
                    className="rounded border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                    title="Delete feeder"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Identity */}
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                      Equipment Tag
                    </span>
                    <input
                      type="text"
                      value={selectedFeeder.tag}
                      onChange={(e) =>
                        updateFeeder(selectedFeeder.id, (f) => ({
                          ...f,
                          tag: e.target.value,
                        }))
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono text-xs focus:border-sky-500 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                      Process Area
                    </span>
                    <input
                      type="text"
                      value={selectedFeeder.processArea}
                      onChange={(e) =>
                        updateFeeder(selectedFeeder.id, (f) => ({
                          ...f,
                          processArea: e.target.value,
                        }))
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs focus:border-sky-500 focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Equipment Name
                  </span>
                  <input
                    type="text"
                    value={selectedFeeder.name}
                    onChange={(e) =>
                      updateFeeder(selectedFeeder.id, (f) => ({
                        ...f,
                        name: e.target.value,
                      }))
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs focus:border-sky-500 focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                      Load Type
                    </span>
                    <select
                      value={selectedFeeder.loadType}
                      onChange={(e) =>
                        updateFeeder(selectedFeeder.id, (f) => ({
                          ...f,
                          loadType: e.target.value as LoadType,
                        }))
                      }
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs focus:border-sky-500 focus:outline-none"
                    >
                      {LOAD_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                      Duty Role
                    </span>
                    <select
                      value={selectedFeeder.dutyRole}
                      onChange={(e) =>
                        updateFeeder(selectedFeeder.id, (f) => ({
                          ...f,
                          dutyRole: e.target.value as DutyRole,
                          diversityFactor:
                            e.target.value === "Standby" ||
                            e.target.value === "Spare"
                              ? 0
                              : f.diversityFactor || 1.0,
                        }))
                      }
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs focus:border-sky-500 focus:outline-none"
                    >
                      {DUTY_OPTIONS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Power & Starter */}
                <div className="grid grid-cols-3 gap-2">
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                      Rated kW
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={selectedFeeder.ratedKw}
                      onChange={(e) =>
                        updateFeeder(selectedFeeder.id, (f) => ({
                          ...f,
                          ratedKw: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono text-xs focus:border-sky-500 focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                      Starter
                    </span>
                    <select
                      value={selectedFeeder.starterType}
                      onChange={(e) =>
                        updateFeeder(selectedFeeder.id, (f) => ({
                          ...f,
                          starterType: e.target.value as StarterType,
                        }))
                      }
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs focus:border-sky-500 focus:outline-none"
                    >
                      {STARTER_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s.replace("_", " ")}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                      Phases
                    </span>
                    <select
                      value={selectedFeeder.phases}
                      onChange={(e) =>
                        updateFeeder(selectedFeeder.id, (f) => ({
                          ...f,
                          phases: e.target.value as PhaseConfig,
                        }))
                      }
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs focus:border-sky-500 focus:outline-none"
                    >
                      {PHASE_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Breaker */}
                <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
                  <div className="mb-2 text-[10.5px] font-bold uppercase tracking-wide text-slate-600">
                    Protective Device &amp; Bus Section
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <label className="block">
                      <span className="mb-0.5 block text-[10px] text-slate-500">Tag</span>
                      <input
                        type="text"
                        value={selectedFeeder.breaker.tag}
                        onChange={(e) =>
                          updateFeeder(selectedFeeder.id, (f) => ({
                            ...f,
                            breaker: { ...f.breaker, tag: e.target.value },
                          }))
                        }
                        className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 font-mono text-xs"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-0.5 block text-[10px] text-slate-500">Type</span>
                      <select
                        value={selectedFeeder.breaker.type}
                        onChange={(e) =>
                          updateFeeder(selectedFeeder.id, (f) => ({
                            ...f,
                            breaker: {
                              ...f.breaker,
                              type: e.target.value as FeederBreakerType,
                            },
                          }))
                        }
                        className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs"
                      >
                        {BREAKER_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-0.5 block text-[10px] text-slate-500">Amps</span>
                      <input
                        type="number"
                        min={1}
                        value={selectedFeeder.breaker.ratingA}
                        onChange={(e) =>
                          updateFeeder(selectedFeeder.id, (f) => ({
                            ...f,
                            breaker: {
                              ...f.breaker,
                              ratingA: Math.max(1, Number(e.target.value) || 1),
                            },
                          }))
                        }
                        className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 font-mono text-xs"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-0.5 block text-[10px] text-slate-500">Bus</span>
                      <select
                        value={selectedFeeder.busSection}
                        onChange={(e) =>
                          updateFeeder(selectedFeeder.id, (f) => ({
                            ...f,
                            busSection: e.target.value as "A" | "B" | "ESSENTIAL",
                          }))
                        }
                        className="w-full rounded border border-slate-300 bg-white px-1.5 py-1 text-xs"
                      >
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="ESSENTIAL">ESS</option>
                      </select>
                    </label>
                  </div>
                </div>

                {/* Cable & Protection */}
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Cable Specification
                  </span>
                  <input
                    type="text"
                    value={selectedFeeder.cable.spec}
                    onChange={(e) =>
                      updateFeeder(selectedFeeder.id, (f) => ({
                        ...f,
                        cable: { ...f.cable, spec: e.target.value },
                      }))
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Protection Tags (comma-separated)
                  </span>
                  <input
                    type="text"
                    value={selectedFeeder.protection.join(", ")}
                    onChange={(e) =>
                      updateFeeder(selectedFeeder.id, (f) => ({
                        ...f,
                        protection: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      }))
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono text-xs focus:border-sky-500 focus:outline-none"
                  />
                </label>
              </div>
            )}

            {editSection === "metadata" && (
              <div className="space-y-3 p-3 text-xs">
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Plant Name
                  </span>
                  <input
                    type="text"
                    value={schematic.metadata.plantName}
                    onChange={(e) =>
                      onUpdateSchematic({
                        ...schematic,
                        metadata: {
                          ...schematic.metadata,
                          plantName: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Substation / Switchboard
                  </span>
                  <input
                    type="text"
                    value={schematic.metadata.substationName}
                    onChange={(e) =>
                      onUpdateSchematic({
                        ...schematic,
                        metadata: {
                          ...schematic.metadata,
                          substationName: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                    Drawing Title
                  </span>
                  <input
                    type="text"
                    value={schematic.metadata.title}
                    onChange={(e) =>
                      onUpdateSchematic({
                        ...schematic,
                        metadata: {
                          ...schematic.metadata,
                          title: e.target.value,
                        },
                      })
                    }
                    className="w-full rounded border border-slate-300 px-2 py-1.5 text-xs"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                      Drawing No.
                    </span>
                    <input
                      type="text"
                      value={schematic.metadata.drawingNo}
                      onChange={(e) =>
                        onUpdateSchematic({
                          ...schematic,
                          metadata: {
                            ...schematic.metadata,
                            drawingNo: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                      Revision
                    </span>
                    <input
                      type="text"
                      value={schematic.metadata.revision}
                      onChange={(e) =>
                        onUpdateSchematic({
                          ...schematic,
                          metadata: {
                            ...schematic.metadata,
                            revision: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono text-xs"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                      Utility Provider
                    </span>
                    <select
                      value={schematic.metadata.utilityProvider}
                      onChange={(e) =>
                        onUpdateSchematic({
                          ...schematic,
                          metadata: {
                            ...schematic.metadata,
                            utilityProvider: e.target.value as
                              | "CLP Power"
                              | "HK Electric"
                              | "On-Site Generation",
                          },
                        })
                      }
                      className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="CLP Power">CLP Power</option>
                      <option value="HK Electric">HK Electric</option>
                      <option value="On-Site Generation">On-Site Generation</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">
                      Fault Level (kA)
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={schematic.metadata.faultLevelKa}
                      onChange={(e) =>
                        onUpdateSchematic({
                          ...schematic,
                          metadata: {
                            ...schematic.metadata,
                            faultLevelKa: Math.max(1, Number(e.target.value) || 25),
                          },
                        })
                      }
                      className="w-full rounded border border-slate-300 px-2 py-1.5 font-mono text-xs"
                    />
                  </label>
                </div>
              </div>
            )}

            {editSection === "bus" && (
              <div className="space-y-3 p-3 text-xs">
                <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
                  <div className="mb-2 text-[10.5px] font-bold uppercase tracking-wide text-slate-600">
                    Busbar Configuration
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className="mb-1 block text-[10px] text-slate-500">
                        Busbar Rating (A)
                      </span>
                      <input
                        type="number"
                        min={100}
                        step={100}
                        value={schematic.bus.busbarRatingA}
                        onChange={(e) =>
                          onUpdateSchematic({
                            ...schematic,
                            bus: {
                              ...schematic.bus,
                              busbarRatingA: Math.max(
                                100,
                                Number(e.target.value) || 1000,
                              ),
                            },
                          })
                        }
                        className="w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[10px] text-slate-500">
                        Topology
                      </span>
                      <div className="rounded border border-slate-200 bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-700">
                        {schematic.bus.topology.replace(/_/g, " ")}
                      </div>
                    </label>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-600">
                    Incoming Sources ({schematic.sources.length})
                  </div>
                  {schematic.sources.map((src, idx) => (
                    <div
                      key={src.id}
                      className="rounded-md border border-slate-200 bg-white p-2.5"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-sky-700">
                          {src.tag}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                          {src.sourceType.replace(/_/g, " ")}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block">
                          <span className="mb-0.5 block text-[10px] text-slate-500">
                            Capacity (kVA)
                          </span>
                          <input
                            type="number"
                            min={50}
                            step={50}
                            value={src.ratingKva}
                            onChange={(e) => {
                              const nextSources = [...schematic.sources];
                              nextSources[idx] = {
                                ...src,
                                ratingKva: Math.max(
                                  50,
                                  Number(e.target.value) || 100,
                                ),
                              };
                              onUpdateSchematic({
                                ...schematic,
                                sources: nextSources,
                              });
                            }}
                            className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                          />
                        </label>
                        <label className="block">
                          <span className="mb-0.5 block text-[10px] text-slate-500">
                            Incomer ACB (A)
                          </span>
                          <input
                            type="number"
                            min={100}
                            step={50}
                            value={src.incomerBreaker.ratingA}
                            onChange={(e) => {
                              const nextSources = [...schematic.sources];
                              nextSources[idx] = {
                                ...src,
                                incomerBreaker: {
                                  ...src.incomerBreaker,
                                  ratingA: Math.max(
                                    100,
                                    Number(e.target.value) || 400,
                                  ),
                                },
                              };
                              onUpdateSchematic({
                                ...schematic,
                                sources: nextSources,
                              });
                            }}
                            className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "json" && (
          <div className="flex h-full flex-col">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
              <span className="text-[11px] font-semibold text-slate-600">
                CircuitSchematic JSON (Zod-validated)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={handleApplyJson}
                  className="rounded bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-700"
                >
                  Apply JSON
                </button>
              </div>
            </div>

            {jsonError && (
              <div className="flex shrink-0 items-start gap-2 border-b border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-800">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                <span>{jsonError}</span>
              </div>
            )}

            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              spellCheck={false}
              aria-label="Circuit netlist JSON editor"
              className="cad-scroll flex-1 resize-none bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-sky-100 focus:outline-none"
            />
          </div>
        )}
      </div>
    </div>
  );
}
