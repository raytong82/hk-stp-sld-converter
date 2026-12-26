"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { SldConversionResult } from "@/lib/engine/converter";

export type DiagnosticsTab = "trace" | "schedule" | "compliance";

interface DiagnosticsDrawerProps {
  result: SldConversionResult;
  fullHeight?: boolean;
  onJumpToFeeder: (feederId: string) => void;
}

export function DiagnosticsDrawer({
  result,
  fullHeight = false,
  onJumpToFeeder,
}: DiagnosticsDrawerProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState<DiagnosticsTab>("schedule");

  const { summary, complianceChecks, auditLog, convertedFeeders } = result;
  const errorCount = complianceChecks.filter((c) => c.severity === "error").length;
  const warningCount = complianceChecks.filter((c) => c.severity === "warning").length;

  const isOpen = fullHeight || !collapsed;

  return (
    <section
      aria-label="Engineering diagnostics and load schedule"
      className={`no-print flex shrink-0 flex-col border-t border-slate-300 bg-white ${
        fullHeight ? "min-h-0 flex-1" : isOpen ? "h-[245px]" : "h-9"
      }`}
    >
      {/* Drawer Header / Tabs */}
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-slate-200 bg-slate-50 px-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setTab("trace");
              setCollapsed(false);
            }}
            className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-semibold transition ${
              tab === "trace" && isOpen
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-200"
            }`}
          >
            <ArrowRight className="h-3 w-3" />
            Conversion Trace ({auditLog.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("schedule");
              setCollapsed(false);
            }}
            className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-semibold transition ${
              tab === "schedule" && isOpen
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-200"
            }`}
          >
            <ClipboardList className="h-3 w-3" />
            Load Schedule ({convertedFeeders.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("compliance");
              setCollapsed(false);
            }}
            className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-semibold transition ${
              tab === "compliance" && isOpen
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-200"
            }`}
          >
            <ShieldCheck className="h-3 w-3" />
            EMSD CoP Checks
            {errorCount > 0 ? (
              <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                {errorCount}E
              </span>
            ) : warningCount > 0 ? (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                {warningCount}W
              </span>
            ) : (
              <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                OK
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 font-mono text-[10.5px] text-slate-600 md:flex">
            <span>
              MD: <strong className="text-slate-900">{summary.maxDemandKw} kW</strong>
            </span>
            <span>
              Imax:{" "}
              <strong className="text-sky-700">{summary.maxDemandCurrentA} A</strong>
            </span>
            <span>
              TX:{" "}
              <strong
                className={
                  summary.sourceUtilizationPct > 100
                    ? "text-rose-600"
                    : summary.sourceUtilizationPct > 80
                      ? "text-amber-600"
                      : "text-teal-700"
                }
              >
                {summary.sourceUtilizationPct}%
              </strong>
            </span>
          </div>

          {!fullHeight && (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="rounded p-1 text-slate-600 hover:bg-slate-200"
              aria-label={isOpen ? "Collapse diagnostics" : "Expand diagnostics"}
            >
              {isOpen ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      {isOpen && (
        <div className="cad-scroll min-h-0 flex-1 overflow-auto p-3">
          {tab === "schedule" && (
            <div className="space-y-3">
              {/* Summary KPIs */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase text-slate-500">
                    Connected Load
                  </div>
                  <div className="font-mono text-sm font-bold text-slate-900">
                    {summary.totalConnectedKw} kW
                  </div>
                </div>
                <div className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase text-sky-700">
                    Max Demand
                  </div>
                  <div className="font-mono text-sm font-bold text-sky-900">
                    {summary.maxDemandKw} kW ({summary.maxDemandKva} kVA)
                  </div>
                </div>
                <div className="rounded-md border border-teal-200 bg-teal-50 px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase text-teal-700">
                    Source Utilization
                  </div>
                  <div className="font-mono text-sm font-bold text-teal-900">
                    {summary.sourceUtilizationPct}% of {summary.effectiveFirmCapacityKva} kVA
                  </div>
                </div>
                <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase text-slate-500">
                    Busbar Loading
                  </div>
                  <div className="font-mono text-sm font-bold text-slate-900">
                    {summary.busbarUtilizationPct}% ({summary.maxDemandCurrentA} A)
                  </div>
                </div>
              </div>

              {/* Load Table */}
              <div className="overflow-x-auto rounded-md border border-slate-200">
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead className="bg-slate-900 text-[10px] uppercase tracking-wider text-slate-100">
                    <tr>
                      <th className="px-2.5 py-2">Tag</th>
                      <th className="px-2.5 py-2">Equipment</th>
                      <th className="px-2.5 py-2">Area</th>
                      <th className="px-2.5 py-2">Duty</th>
                      <th className="px-2.5 py-2 text-right">Rating</th>
                      <th className="px-2.5 py-2 text-right">FLC (A)</th>
                      <th className="px-2.5 py-2 text-right">Demand kW</th>
                      <th className="px-2.5 py-2">Starter</th>
                      <th className="px-2.5 py-2">Breaker</th>
                      <th className="px-2.5 py-2">Cable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {convertedFeeders.map((cf) => (
                      <tr
                        key={cf.feeder.id}
                        onClick={() => onJumpToFeeder(cf.feeder.id)}
                        className="cursor-pointer transition hover:bg-sky-50"
                      >
                        <td className="px-2.5 py-1.5 font-mono font-bold text-sky-700">
                          {cf.feeder.tag}
                        </td>
                        <td className="px-2.5 py-1.5 font-medium text-slate-900">
                          {cf.feeder.name}
                        </td>
                        <td className="px-2.5 py-1.5 text-slate-600">
                          {cf.feeder.processArea}
                        </td>
                        <td className="px-2.5 py-1.5">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                            {cf.feeder.dutyRole}
                          </span>
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-mono">
                          {cf.loadPowerLabel}
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-mono font-semibold">
                          {cf.calc.flcA}
                        </td>
                        <td className="px-2.5 py-1.5 text-right font-mono">
                          {cf.calc.demandKw}
                        </td>
                        <td className="px-2.5 py-1.5 font-mono text-[10.5px]">
                          {cf.starterLabel || "Direct"}
                        </td>
                        <td className="px-2.5 py-1.5 font-mono text-[10.5px]">
                          {cf.feeder.breaker.ratingA}A {cf.feeder.breaker.type}
                        </td>
                        <td className="px-2.5 py-1.5 font-mono text-[10px] text-slate-600">
                          {cf.cableLabel}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "trace" && (
            <div className="space-y-1.5">
              {auditLog.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px]"
                >
                  <span className="w-20 shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-center font-mono text-[9.5px] font-bold text-white">
                    {entry.step}
                  </span>
                  <span className="w-20 shrink-0 font-mono font-bold text-sky-700">
                    {entry.targetTag}
                  </span>
                  <span className="text-slate-600">{entry.fromDescription}</span>
                  <ArrowRight className="h-3 w-3 shrink-0 text-teal-600" />
                  <span className="font-medium text-slate-900">
                    {entry.toDescription}
                  </span>
                </div>
              ))}
            </div>
          )}

          {tab === "compliance" && (
            <div className="space-y-2">
              {complianceChecks.map((check) => {
                const matchedFeeder = check.feederTag
                  ? convertedFeeders.find((cf) => cf.feeder.tag === check.feederTag)
                  : undefined;

                return (
                  <div
                    key={check.id}
                    onClick={() => matchedFeeder && onJumpToFeeder(matchedFeeder.feeder.id)}
                    className={`flex items-start gap-2.5 rounded-md border px-3 py-2 text-[11px] ${
                      matchedFeeder ? "cursor-pointer hover:brightness-95" : ""
                    } ${
                      check.severity === "error"
                        ? "border-rose-200 bg-rose-50 text-rose-900"
                        : check.severity === "warning"
                          ? "border-amber-200 bg-amber-50 text-amber-900"
                          : "border-emerald-200 bg-emerald-50 text-emerald-900"
                    }`}
                  >
                    {check.severity === "error" ? (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    ) : check.severity === "warning" ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 font-bold">
                        <span className="font-mono text-[10px] underline-offset-2">
                          {check.code}
                        </span>
                        <span>{check.title}</span>
                      </div>
                      <div className="mt-0.5 opacity-90">{check.detail}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
