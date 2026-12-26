"use client";

import { ArrowRight, Cpu, Layers } from "lucide-react";
import type { ConvertedFeeder } from "@/lib/engine/converter";

interface MultiLineCircuitViewerProps {
  convertedFeeders: ConvertedFeeder[];
  selectedFeederId: string;
  onSelectFeeder: (feederId: string) => void;
}

export function MultiLineCircuitViewer({
  convertedFeeders,
  selectedFeederId,
  onSelectFeeder,
}: MultiLineCircuitViewerProps) {
  const active =
    convertedFeeders.find((cf) => cf.feeder.id === selectedFeederId) ??
    convertedFeeders[0];

  if (!active) {
    return (
      <div className="p-6 text-center text-xs text-slate-500">
        No feeder circuits available.
      </div>
    );
  }

  const { feeder, calc, conductorHashCount, multiLineWireCount } = active;
  const isSinglePhase = feeder.phases === "1P+N";
  const hasNeutral = feeder.phases === "3P+N" || feeder.phases === "1P+N";
  const isSpare = feeder.starterType === "SPARE";

  const powerWires = conductorHashCount + 1; // phases (+ N) + PE
  const controlWires = Math.max(0, multiLineWireCount - powerWires);

  return (
    <div className="flex h-full flex-col">
      {/* Feeder Pill Strip */}
      <div className="cad-scroll flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-200 bg-slate-50 px-3 py-2">
        {convertedFeeders.map((cf) => {
          const isSelected = cf.feeder.id === active.feeder.id;
          return (
            <button
              key={cf.feeder.id}
              type="button"
              onClick={() => onSelectFeeder(cf.feeder.id)}
              className={`shrink-0 rounded-md border px-2 py-1 text-left transition ${
                isSelected
                  ? "border-sky-500 bg-sky-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-700 hover:border-sky-300 hover:bg-sky-50"
              }`}
            >
              <div className="font-mono text-[10.5px] font-bold">
                {cf.feeder.tag}
              </div>
              <div
                className={`text-[9.5px] ${
                  isSelected ? "text-sky-100" : "text-slate-500"
                }`}
              >
                {cf.loadPowerLabel} · {cf.starterLabel || "Direct"}
              </div>
            </button>
          );
        })}
      </div>

      {/* Conversion Reduction Banner */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-teal-200 bg-teal-50/90 px-3 py-2 text-[11px] text-teal-900">
        <div className="flex items-center gap-1.5 font-semibold">
          <Layers className="h-3.5 w-3.5 text-teal-700" />
          <span>{powerWires} power conductors</span>
          <span className="text-teal-600">+</span>
          <Cpu className="h-3.5 w-3.5 text-teal-700" />
          <span>{controlWires} control wires</span>
          <ArrowRight className="h-3.5 w-3.5 text-teal-700" />
          <span className="rounded bg-teal-700 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
            1 IEC SLD Feeder
          </span>
        </div>
        <span className="font-mono text-[10px] font-semibold text-teal-800">
          BS 7671 HK Colour Code
        </span>
      </div>

      {/* Multi-Line 3-Phase Power + Control Ladder SVG */}
      <div className="cad-scroll cad-grid-bg flex-1 overflow-auto p-3">
        <div className="rounded-lg border border-slate-200 bg-white p-2 shadow-sm">
          <svg
            viewBox="0 0 620 430"
            className="h-auto w-full"
            role="img"
            aria-label={`Multi-line circuit diagram for ${feeder.tag} ${feeder.name}`}
          >
            {/* Frame header */}
            <rect
              x="6"
              y="6"
              width="608"
              height="418"
              rx="4"
              fill="#ffffff"
              stroke="#cbd5e1"
              strokeWidth="1.2"
            />
            <rect x="6" y="6" width="608" height="28" rx="4" fill="#0f172a" />
            <text
              x="16"
              y="24"
              fill="#ffffff"
              fontSize="11"
              fontWeight="700"
              fontFamily="Arial, sans-serif"
            >
              INPUT MULTI-LINE CIRCUIT — {feeder.tag} ({feeder.name.slice(0, 34)})
            </text>
            <text
              x="604"
              y="24"
              textAnchor="end"
              fill="#7dd3fc"
              fontSize="9.5"
              fontFamily="monospace"
            >
              {feeder.voltageV}V · {feeder.phases} · {calc.flcA}A FLC
            </text>

            {/* Zone Divider */}
            <line
              x1="348"
              y1="42"
              x2="348"
              y2="394"
              stroke="#cbd5e1"
              strokeWidth="1"
              strokeDasharray="4,4"
            />
            <text
              x="18"
              y="52"
              fill="#334155"
              fontSize="9"
              fontWeight="700"
              fontFamily="Arial, sans-serif"
            >
              POWER CIRCUIT (BS 7671 HARMONIZED)
            </text>
            <text
              x="362"
              y="52"
              fill="#334155"
              fontSize="9"
              fontWeight="700"
              fontFamily="Arial, sans-serif"
            >
              CONTROL LADDER ({feeder.control.controlVoltage})
            </text>

            {/* Horizontal Busbars L1, L2, L3, N, PE */}
            {/* L1 Brown */}
            <line x1="28" y1="74" x2="326" y2="74" stroke="#92400e" strokeWidth="2.8" />
            <text x="16" y="77" fill="#92400e" fontSize="9" fontWeight="700" fontFamily="monospace">L1</text>

            {/* L2 Black (3-phase only) */}
            {!isSinglePhase && (
              <>
                <line x1="28" y1="90" x2="326" y2="90" stroke="#1e293b" strokeWidth="2.8" />
                <text x="16" y="93" fill="#1e293b" fontSize="9" fontWeight="700" fontFamily="monospace">L2</text>
              </>
            )}

            {/* L3 Grey (3-phase only) */}
            {!isSinglePhase && (
              <>
                <line x1="28" y1="106" x2="326" y2="106" stroke="#64748b" strokeWidth="2.8" />
                <text x="16" y="109" fill="#64748b" fontSize="9" fontWeight="700" fontFamily="monospace">L3</text>
              </>
            )}

            {/* Neutral Blue */}
            {hasNeutral && (
              <>
                <line x1="28" y1="122" x2="326" y2="122" stroke="#2563eb" strokeWidth="2.2" />
                <text x="16" y="125" fill="#2563eb" fontSize="9" fontWeight="700" fontFamily="monospace">N</text>
              </>
            )}

            {/* PE Green/Yellow */}
            <line x1="28" y1="138" x2="326" y2="138" stroke="#16a34a" strokeWidth="2.2" strokeDasharray="6,3" />
            <text x="14" y="141" fill="#16a34a" fontSize="9" fontWeight="700" fontFamily="monospace">PE</text>

            {/* Tap drops for power wires */}
            {(() => {
              const drops: Array<{ x: number; busY: number; color: string; term: string; dashed?: boolean }> = [];
              if (isSinglePhase) {
                drops.push({ x: 132, busY: 74, color: "#92400e", term: "L" });
                drops.push({ x: 186, busY: 122, color: "#2563eb", term: "N" });
                drops.push({ x: 240, busY: 138, color: "#16a34a", term: "PE", dashed: true });
              } else {
                drops.push({ x: 96, busY: 74, color: "#92400e", term: "U1" });
                drops.push({ x: 146, busY: 90, color: "#1e293b", term: "V1" });
                drops.push({ x: 196, busY: 106, color: "#64748b", term: "W1" });
                if (hasNeutral) {
                  drops.push({ x: 246, busY: 122, color: "#2563eb", term: "N" });
                  drops.push({ x: 290, busY: 138, color: "#16a34a", term: "PE", dashed: true });
                } else {
                  drops.push({ x: 256, busY: 138, color: "#16a34a", term: "PE", dashed: true });
                }
              }

              const liveDrops = drops.filter((d) => d.term !== "PE");
              const peDrop = drops.find((d) => d.term === "PE")!;
              const minX = liveDrops[0].x;
              const maxX = liveDrops[liveDrops.length - 1].x;
              const midX = (minX + maxX) / 2;

              return (
                <>
                  {/* Vertical conductor lines */}
                  {drops.map((d) => (
                    <g key={d.term}>
                      <circle cx={d.x} cy={d.busY} r="3.2" fill={d.color} />
                      <line
                        x1={d.x}
                        y1={d.busY}
                        x2={d.x}
                        y2={d.term === "PE" ? 330 : 168}
                        stroke={d.color}
                        strokeWidth={d.term === "PE" ? "1.8" : "2"}
                        strokeDasharray={d.dashed || isSpare ? "5,3" : undefined}
                      />
                      {d.term !== "PE" && (
                        <>
                          {/* Breaker open pole diagonal */}
                          <line x1={d.x - 5} y1={168} x2={d.x + 5} y2={176} stroke={d.color} strokeWidth="1.5" />
                          <line x1={d.x} y1={174} x2={d.x - 6} y2={194} stroke={d.color} strokeWidth="2.2" />
                          <line
                            x1={d.x}
                            y1={194}
                            x2={d.x}
                            y2={isSpare ? 305 : 228}
                            stroke={d.color}
                            strokeWidth="2"
                            strokeDasharray={isSpare ? "5,4" : undefined}
                          />
                        </>
                      )}
                    </g>
                  ))}

                  {/* Mechanical tie bar across breaker poles */}
                  <line
                    x1={minX - 6}
                    y1={184}
                    x2={maxX - 4}
                    y2={184}
                    stroke="#0f172a"
                    strokeWidth="1.2"
                    strokeDasharray="3,2"
                  />
                  <text
                    x="32"
                    y="182"
                    fill="#0f172a"
                    fontSize="9"
                    fontWeight="700"
                    fontFamily="Arial, sans-serif"
                  >
                    {feeder.breaker.tag}
                  </text>
                  <text
                    x="32"
                    y="194"
                    fill="#475569"
                    fontSize="8"
                    fontFamily="monospace"
                  >
                    {feeder.breaker.type} {feeder.breaker.ratingA}A
                  </text>

                  {/* Starter Stage Box */}
                  {!isSpare && (
                    <g>
                      <rect
                        x={minX - 18}
                        y={228}
                        width={maxX - minX + 36}
                        height={52}
                        rx="4"
                        fill={
                          feeder.starterType === "VSD"
                            ? "#eff6ff"
                            : feeder.starterType === "SOFT_STARTER"
                              ? "#f0fdfa"
                              : feeder.starterType === "STAR_DELTA"
                                ? "#fffbeb"
                                : "#f8fafc"
                        }
                        stroke={
                          feeder.starterType === "VSD"
                            ? "#0369a1"
                            : feeder.starterType === "SOFT_STARTER"
                              ? "#0f766e"
                              : feeder.starterType === "STAR_DELTA"
                                ? "#b45309"
                                : "#334155"
                        }
                        strokeWidth="1.6"
                      />
                      <text
                        x={midX}
                        y={248}
                        textAnchor="middle"
                        fill="#0f172a"
                        fontSize="10"
                        fontWeight="700"
                        fontFamily="Arial, sans-serif"
                      >
                        {feeder.starterType === "VSD"
                          ? "U1 · VSD INVERTER (AC→DC→AC)"
                          : feeder.starterType === "SOFT_STARTER"
                            ? "U1 · THYRISTOR SOFT STARTER"
                            : feeder.starterType === "STAR_DELTA"
                              ? "KM1 / KM2 / KM3 · Y-Δ STAGE"
                              : feeder.starterType === "DOL"
                                ? "KM1 CONTACTOR + F1 O/L"
                                : feeder.starterType === "PFC_CONTROLLER"
                                  ? "DETUNED 7% REACTOR + APFC"
                                  : feeder.starterType === "UPS_BYPASS"
                                    ? "STATIC + MAINT. BYPASS"
                                    : "DIRECT FEEDER OUTGOING"}
                      </text>
                      <text
                        x={midX}
                        y={266}
                        textAnchor="middle"
                        fill="#475569"
                        fontSize="8.5"
                        fontFamily="monospace"
                      >
                        {feeder.protection.slice(0, 3).join(" · ") || "Standard Protection"}
                      </text>

                      {/* Lines from starter to load terminals */}
                      {liveDrops.map((d) => (
                        <g key={`out-${d.term}`}>
                          <line x1={d.x} y1={280} x2={d.x} y2={330} stroke={d.color} strokeWidth="2" />
                          <circle cx={d.x} cy={330} r="3" fill="#ffffff" stroke="#0f172a" strokeWidth="1.3" />
                          <text
                            x={d.x}
                            y={322}
                            textAnchor="middle"
                            fill="#0f172a"
                            fontSize="7.5"
                            fontFamily="monospace"
                          >
                            {d.term}
                          </text>
                        </g>
                      ))}
                    </g>
                  )}

                  {/* PE terminal circle */}
                  <circle cx={peDrop.x} cy={330} r="3" fill="#ffffff" stroke="#16a34a" strokeWidth="1.4" />
                  <text
                    x={peDrop.x}
                    y={322}
                    textAnchor="middle"
                    fill="#16a34a"
                    fontSize="7.5"
                    fontFamily="monospace"
                  >
                    PE
                  </text>

                  {/* Load Enclosure at bottom */}
                  <rect
                    x={minX - 24}
                    y={330}
                    width={peDrop.x - minX + 46}
                    height={54}
                    rx="6"
                    fill={isSpare ? "#f8fafc" : "#f1f5f9"}
                    stroke={isSpare ? "#94a3b8" : "#0f172a"}
                    strokeWidth="1.8"
                    strokeDasharray={isSpare ? "5,4" : undefined}
                  />
                  <text
                    x={(minX + peDrop.x) / 2}
                    y={354}
                    textAnchor="middle"
                    fill="#0f172a"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="Arial, sans-serif"
                  >
                    {isSpare
                      ? "SPARE COMPARTMENT"
                      : `${feeder.tag} · ${active.loadPowerLabel}`}
                  </text>
                  <text
                    x={(minX + peDrop.x) / 2}
                    y={371}
                    textAnchor="middle"
                    fill="#0369a1"
                    fontSize="8.8"
                    fontFamily="monospace"
                  >
                    {isSpare
                      ? "Future cable provision"
                      : `${feeder.processArea} · PF ${feeder.powerFactor} · Eff ${Math.round(feeder.efficiency * 100)}%`}
                  </text>
                </>
              );
            })()}

            {/* Right Zone: Control Ladder */}
            {/* Top Rail (+24VDC / L) and Bottom Rail (0V / N) */}
            <line x1="364" y1="84" x2="594" y2="84" stroke="#b91c1c" strokeWidth="2" />
            <text x="364" y="76" fill="#b91c1c" fontSize="8.5" fontWeight="700" fontFamily="monospace">
              {feeder.control.controlVoltage === "24VDC" ? "+24VDC" : "L (CTRL)"}
            </text>

            <line x1="364" y1="312" x2="594" y2="312" stroke="#1e293b" strokeWidth="2" />
            <text x="364" y="326" fill="#1e293b" fontSize="8.5" fontWeight="700" fontFamily="monospace">
              {feeder.control.controlVoltage === "24VDC" ? "0VDC" : "N (CTRL)"}
            </text>

            {/* Rung 1: Main Start/Stop Control */}
            <line x1="418" y1="84" x2="418" y2="112" stroke="#334155" strokeWidth="1.5" />
            {/* FU1 Fuse */}
            <rect x="410" y="112" width="16" height="22" fill="#fff" stroke="#334155" strokeWidth="1.4" />
            <line x1="418" y1="112" x2="418" y2="134" stroke="#334155" strokeWidth="1.2" />
            <text x="432" y="126" fill="#475569" fontSize="8" fontFamily="monospace">FU1 2A</text>

            {/* E-Stop NC */}
            <line x1="418" y1="134" x2="418" y2="154" stroke="#334155" strokeWidth="1.5" />
            <line x1="418" y1="154" x2="426" y2="170" stroke={feeder.control.hasEmergencyStop ? "#b91c1c" : "#94a3b8"} strokeWidth="1.8" />
            <line x1="418" y1="170" x2="418" y2="184" stroke="#334155" strokeWidth="1.5" />
            <text x="432" y="165" fill={feeder.control.hasEmergencyStop ? "#b91c1c" : "#94a3b8"} fontSize="8" fontFamily="monospace">
              {feeder.control.hasEmergencyStop ? "E-STOP NC" : "LINK (NO E/S)"}
            </text>

            {/* O/L 95-96 */}
            <line x1="418" y1="184" x2="418" y2="196" stroke="#334155" strokeWidth="1.5" />
            <rect x="409" y="196" width="18" height="16" fill="#fff7ed" stroke={feeder.control.hasThermalOverload ? "#c2410c" : "#94a3b8"} strokeWidth="1.3" />
            <text x="418" y="207" textAnchor="middle" fill="#9a3412" fontSize="7" fontFamily="monospace">95</text>
            <text x="432" y="207" fill="#475569" fontSize="8" fontFamily="monospace">
              {feeder.control.hasThermalOverload ? "O/L 95-96" : "BYP O/L"}
            </text>

            {/* L/O/R Selector */}
            <line x1="418" y1="212" x2="418" y2="232" stroke="#334155" strokeWidth="1.5" />
            <rect x="403" y="232" width="30" height="20" rx="2" fill="#eff6ff" stroke="#0369a1" strokeWidth="1.3" />
            <text x="418" y="245" textAnchor="middle" fill="#0369a1" fontSize="7.5" fontWeight="700" fontFamily="monospace">L/R/S</text>
            <text x="438" y="245" fill="#475569" fontSize="7.8" fontFamily="monospace">
              {feeder.control.modes.join("/")}
            </text>

            {/* Coil KM1 */}
            <line x1="418" y1="252" x2="418" y2="274" stroke="#334155" strokeWidth="1.5" />
            <circle cx="418" cy="286" r="12" fill="#f0fdfa" stroke="#0f766e" strokeWidth="1.7" />
            <text x="418" y="289" textAnchor="middle" fill="#0f766e" fontSize="7.5" fontWeight="700" fontFamily="monospace">
              {feeder.starterType === "SPARE" ? "—" : "KM1"}
            </text>
            <line x1="418" y1="298" x2="418" y2="312" stroke="#334155" strokeWidth="1.5" />

            {/* PLC I/O Telemetry Box */}
            <rect x="506" y="108" width="94" height="178" rx="4" fill="#f8fafc" stroke="#0f766e" strokeWidth="1.4" />
            <rect x="506" y="108" width="94" height="22" rx="4" fill="#0f766e" />
            <text x="553" y="123" textAnchor="middle" fill="#ffffff" fontSize="8.5" fontWeight="700" fontFamily="Arial, sans-serif">
              SCADA / PLC I/O
            </text>
            {(feeder.control.plcSignals.length > 0
              ? feeder.control.plcSignals.slice(0, 6)
              : ["No active signals"]
            ).map((sig, idx) => (
              <g key={sig + idx}>
                <circle cx="514" cy={146 + idx * 22} r="2.5" fill="#0f766e" />
                <text
                  x="521"
                  y={149 + idx * 22}
                  fill="#1e293b"
                  fontSize="7.6"
                  fontFamily="monospace"
                >
                  {sig.slice(0, 15)}
                </text>
              </g>
            ))}

            {/* Interlock Note Footer */}
            <rect x="364" y="338" width="234" height="46" rx="4" fill="#fefce8" stroke="#fde047" strokeWidth="1" />
            <text x="374" y="354" fill="#854d0e" fontSize="8" fontWeight="700" fontFamily="Arial, sans-serif">
              CABLE &amp; INTERLOCK NOTE
            </text>
            <text x="374" y="367" fill="#713f12" fontSize="7.5" fontFamily="monospace">
              {feeder.cable.spec.slice(0, 40)}
            </text>
            <text x="374" y="378" fill="#854d0e" fontSize="7.3" fontFamily="Arial, sans-serif">
              {(feeder.control.interlockNote || "Standard EMSD CoP protection coordination").slice(0, 44)}
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
}
