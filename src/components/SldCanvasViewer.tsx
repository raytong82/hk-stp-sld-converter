"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpenCheck,
  Cable,
  Maximize,
  PanelBottom,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  wrapTextLines,
  type FeederLayoutNode,
  type SldLayout,
  type SldRenderOptions,
  type SourceLayoutNode,
} from "@/lib/engine/sld-layout";

interface SldCanvasViewerProps {
  layout: SldLayout;
  options: SldRenderOptions;
  selectedFeederId: string | null;
  onSelectFeeder: (feederId: string) => void;
  onToggleOption: (key: keyof SldRenderOptions) => void;
}

const FONT_SANS = "Arial, Helvetica, sans-serif";
const FONT_MONO = "'Courier New', Consolas, monospace";

function dutyBadgeColors(role: string) {
  switch (role) {
    case "Duty":
      return { bg: "#e0f2fe", fg: "#0369a1", border: "#7dd3fc" };
    case "Assist":
      return { bg: "#ccfbf1", fg: "#0f766e", border: "#5eead4" };
    case "Standby":
      return { bg: "#fef3c7", fg: "#b45309", border: "#fcd34d" };
    case "Essential":
      return { bg: "#fee2e2", fg: "#b91c1c", border: "#fca5a5" };
    default:
      return { bg: "#f1f5f9", fg: "#475569", border: "#cbd5e1" };
  }
}

function SourceSymbol({ node, atsMode }: { node: SourceLayoutNode; atsMode: boolean }) {
  const { source, x, topY, hvBreakerY, txY, meteringY, incomerBreakerY, busJoinY } = node;
  const genY = atsMode ? topY + 26 : topY + 34;

  return (
    <g>
      {source.sourceType === "utility_hv_tx" && (
        <>
          <path d={`M ${x - 16} ${topY} L ${x} ${topY - 22} L ${x + 16} ${topY}`} fill="none" stroke="#0f172a" strokeWidth={2} />
          <line x1={x} y1={topY - 22} x2={x} y2={hvBreakerY - 12} stroke="#0f172a" strokeWidth={2} />
          <text x={x + 22} y={topY - 12} fontFamily={FONT_SANS} fontSize={11} fontWeight={700} fill="#0369a1">
            {source.hvVoltageKv ?? 11}kV UTILITY
          </text>
          <text x={x + 22} y={topY + 2} fontFamily={FONT_MONO} fontSize={9.5} fill="#475569">
            {source.tag} · {source.name}
          </text>

          <rect x={x - 9} y={hvBreakerY - 9} width={18} height={18} fill="#ffffff" stroke="#0f172a" strokeWidth={1.8} />
          <line x1={x - 5} y1={hvBreakerY - 5} x2={x + 5} y2={hvBreakerY + 5} stroke="#0f172a" strokeWidth={1.5} />
          <line x1={x + 5} y1={hvBreakerY - 5} x2={x - 5} y2={hvBreakerY + 5} stroke="#0f172a" strokeWidth={1.5} />
          {source.hvBreaker && (
            <>
              <text x={x - 16} y={hvBreakerY - 1} textAnchor="end" fontFamily={FONT_SANS} fontSize={9.5} fontWeight={700} fill="#0f172a">
                {source.hvBreaker.type}
              </text>
              <text x={x - 16} y={hvBreakerY + 11} textAnchor="end" fontFamily={FONT_MONO} fontSize={8.5} fill="#475569">
                {source.hvBreaker.ratingA}A / {source.hvBreaker.faultKa}kA
              </text>
            </>
          )}

          <line x1={x} y1={hvBreakerY + 9} x2={x} y2={txY - 26} stroke="#0f172a" strokeWidth={2} />
          <circle cx={x} cy={txY - 10} r={16} fill="#ffffff" stroke="#0f172a" strokeWidth={2} />
          <circle cx={x} cy={txY + 10} r={16} fill="none" stroke="#0f172a" strokeWidth={2} />
          <text x={x + 24} y={txY - 6} fontFamily={FONT_SANS} fontSize={10.5} fontWeight={700} fill="#0f172a">
            {source.ratingKva} kVA {source.vectorGroup ?? "Dyn11"}
          </text>
          <text x={x + 24} y={txY + 7} fontFamily={FONT_MONO} fontSize={9.5} fill="#334155">
            {source.hvVoltageKv ?? 11}kV / {source.lvVoltageV}V
            {source.impedancePct ? ` · Uk=${source.impedancePct}%` : ""}
          </text>
          <line x1={x} y1={txY + 26} x2={x} y2={incomerBreakerY - 14} stroke="#0f172a" strokeWidth={2} />
        </>
      )}

      {source.sourceType === "standby_generator" && (
        <>
          <circle cx={x} cy={genY} r={24} fill="#fefce8" stroke="#b45309" strokeWidth={2.2} />
          <text x={x} y={genY + 3} textAnchor="middle" fontFamily={FONT_SANS} fontSize={15} fontWeight={700} fill="#92400e">
            G
          </text>
          <text x={x} y={genY + 15} textAnchor="middle" fontFamily={FONT_MONO} fontSize={8.5} fill="#92400e">
            3~
          </text>
          <text x={x + 32} y={genY - 6} fontFamily={FONT_SANS} fontSize={10.5} fontWeight={700} fill="#92400e">
            {source.tag} DIESEL GEN
          </text>
          <text x={x + 32} y={genY + 7} fontFamily={FONT_MONO} fontSize={9.5} fill="#334155">
            {source.ratingKva} kVA · {source.lvVoltageV}V 50Hz
          </text>
          <text x={x + 32} y={genY + 19} fontFamily={FONT_SANS} fontSize={8.5} fill="#64748b">
            Acoustic · Auto-Start
          </text>
          <line x1={x} y1={genY + 24} x2={x} y2={incomerBreakerY - 14} stroke="#0f172a" strokeWidth={2} />
        </>
      )}

      {source.sourceType === "utility_lv" && (
        <>
          <path d={`M ${x - 16} ${topY} L ${x} ${topY - 22} L ${x + 16} ${topY}`} fill="none" stroke="#0369a1" strokeWidth={2} />
          <text x={x + 24} y={topY - 8} fontFamily={FONT_SANS} fontSize={10.5} fontWeight={700} fill="#0369a1">
            {source.tag} NORMAL LV
          </text>
          <text x={x + 24} y={topY + 6} fontFamily={FONT_MONO} fontSize={9.5} fill="#334155">
            {source.ratingKva} kVA · {source.lvVoltageV}V 50Hz
          </text>
          <line x1={x} y1={topY - 22} x2={x} y2={incomerBreakerY - 14} stroke="#0f172a" strokeWidth={2} />
        </>
      )}

      {/* CT & Metering */}
      <circle cx={x} cy={meteringY} r={7} fill="none" stroke="#0f766e" strokeWidth={1.6} />
      <line x1={x + 7} y1={meteringY} x2={x + 32} y2={meteringY} stroke="#0f766e" strokeWidth={1.3} />
      <rect x={x + 32} y={meteringY - 12} width={92} height={24} rx={3} fill="#f0fdfa" stroke="#0f766e" strokeWidth={1.3} />
      <text x={x + 78} y={meteringY + 3} textAnchor="middle" fontFamily={FONT_MONO} fontSize={8.5} fontWeight={700} fill="#0f766e">
        {source.metering.slice(0, 4).join("·") || "MTR"}
      </text>

      {/* Incomer ACB */}
      <line x1={x} y1={incomerBreakerY - 14} x2={x} y2={incomerBreakerY - 8} stroke="#0f172a" strokeWidth={2} />
      <rect x={x - 10} y={incomerBreakerY - 10} width={20} height={20} fill="#ffffff" stroke="#0f172a" strokeWidth={2.2} />
      <line x1={x - 6} y1={incomerBreakerY - 6} x2={x + 6} y2={incomerBreakerY + 6} stroke="#0f172a" strokeWidth={1.8} />
      <line x1={x + 6} y1={incomerBreakerY - 6} x2={x - 6} y2={incomerBreakerY + 6} stroke="#0f172a" strokeWidth={1.8} />
      <text x={x - 16} y={incomerBreakerY - 3} textAnchor="end" fontFamily={FONT_SANS} fontSize={10} fontWeight={700} fill="#0f172a">
        {source.incomerBreaker.tag} {source.incomerBreaker.type}
      </text>
      <text x={x - 16} y={incomerBreakerY + 9} textAnchor="end" fontFamily={FONT_MONO} fontSize={9} fill="#334155">
        {source.incomerBreaker.ratingA}A {source.incomerBreaker.poles} {source.incomerBreaker.faultKa}kA
      </text>
      {source.incomerBreaker.relays.length > 0 && (
        <text x={x + 16} y={incomerBreakerY + 4} fontFamily={FONT_MONO} fontSize={8.5} fill="#b45309">
          {source.incomerBreaker.relays.join(" ")}
        </text>
      )}

      {!atsMode ? (
        <>
          <line x1={x} y1={incomerBreakerY + 10} x2={x} y2={busJoinY} stroke="#0f172a" strokeWidth={2.4} />
          <circle cx={x} cy={busJoinY} r={4.5} fill="#0f172a" />
        </>
      ) : (
        <line x1={x} y1={incomerBreakerY + 10} x2={x} y2={busJoinY - 34} stroke="#0f172a" strokeWidth={2.2} />
      )}
    </g>
  );
}

function StarterSymbol({ node }: { node: FeederLayoutNode }) {
  const { x, starterY, converted } = node;
  const s = converted.starterSymbol;

  if (s === "VSD") {
    return (
      <g>
        <rect x={x - 24} y={starterY - 19} width={48} height={38} rx={3} fill="#eff6ff" stroke="#0369a1" strokeWidth={1.8} />
        <line x1={x - 24} y1={starterY + 19} x2={x + 24} y2={starterY - 19} stroke="#93c5fd" strokeWidth={1.2} />
        <text x={x - 11} y={starterY - 4} textAnchor="middle" fontFamily={FONT_MONO} fontSize={11} fontWeight={700} fill="#0369a1">~</text>
        <text x={x + 11} y={starterY + 11} textAnchor="middle" fontFamily={FONT_MONO} fontSize={11} fontWeight={700} fill="#0369a1">~</text>
        <text x={x + 30} y={starterY + 3} fontFamily={FONT_SANS} fontSize={9} fontWeight={700} fill="#0369a1">VSD</text>
      </g>
    );
  }
  if (s === "SOFT_STARTER") {
    return (
      <g>
        <rect x={x - 24} y={starterY - 17} width={48} height={34} rx={3} fill="#f0fdfa" stroke="#0f766e" strokeWidth={1.8} />
        <polygon points={`${x - 12},${starterY - 5} ${x - 2},${starterY} ${x - 12},${starterY + 5}`} fill="#0f766e" />
        <polygon points={`${x + 12},${starterY - 5} ${x + 2},${starterY} ${x + 12},${starterY + 5}`} fill="#0f766e" />
        <text x={x + 30} y={starterY + 3} fontFamily={FONT_SANS} fontSize={9} fontWeight={700} fill="#0f766e">SS</text>
      </g>
    );
  }
  if (s === "STAR_DELTA") {
    return (
      <g>
        <rect x={x - 22} y={starterY - 16} width={44} height={32} rx={3} fill="#fffbeb" stroke="#b45309" strokeWidth={1.8} />
        <text x={x} y={starterY + 4} textAnchor="middle" fontFamily={FONT_SANS} fontSize={12} fontWeight={700} fill="#92400e">Y-Δ</text>
        <text x={x + 28} y={starterY + 3} fontFamily={FONT_SANS} fontSize={8.5} fontWeight={700} fill="#92400e">STARTER</text>
      </g>
    );
  }
  if (s === "DOL") {
    return (
      <g>
        <rect x={x - 18} y={starterY - 15} width={36} height={30} rx={2} fill="#f8fafc" stroke="#334155" strokeWidth={1.6} />
        <line x1={x - 7} y1={starterY - 9} x2={x + 7} y2={starterY + 9} stroke="#334155" strokeWidth={1.5} />
        <line x1={x - 9} y1={starterY} x2={x + 9} y2={starterY} stroke="#334155" strokeWidth={1.3} />
        <text x={x + 24} y={starterY + 3} fontFamily={FONT_SANS} fontSize={9} fontWeight={700} fill="#334155">DOL</text>
      </g>
    );
  }
  if (s === "PFC") {
    return (
      <g>
        <rect x={x - 20} y={starterY - 14} width={40} height={28} rx={3} fill="#eef2ff" stroke="#4338ca" strokeWidth={1.6} />
        <text x={x} y={starterY + 4} textAnchor="middle" fontFamily={FONT_MONO} fontSize={9} fontWeight={700} fill="#4338ca">APFC</text>
      </g>
    );
  }
  if (s === "UPS") {
    return (
      <g>
        <rect x={x - 22} y={starterY - 14} width={44} height={28} rx={3} fill="#f5f3ff" stroke="#6d28d9" strokeWidth={1.6} />
        <text x={x} y={starterY + 4} textAnchor="middle" fontFamily={FONT_MONO} fontSize={8.5} fontWeight={700} fill="#6d28d9">BYPASS</text>
      </g>
    );
  }
  if (s === "SPARE") {
    return <line x1={x} y1={starterY - 18} x2={x} y2={starterY + 18} stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="5,4" />;
  }
  return <line x1={x} y1={starterY - 18} x2={x} y2={starterY + 18} stroke="#0f172a" strokeWidth={1.8} />;
}

function LoadSymbol({ node }: { node: FeederLayoutNode }) {
  const { x, loadY, converted } = node;
  const kind = converted.loadSymbol;

  if (kind === "CAPACITOR") {
    return (
      <g>
        <line x1={x} y1={loadY - 22} x2={x} y2={loadY - 6} stroke="#4338ca" strokeWidth={1.8} />
        <line x1={x - 16} y1={loadY - 6} x2={x + 16} y2={loadY - 6} stroke="#4338ca" strokeWidth={3} />
        <line x1={x - 16} y1={loadY + 5} x2={x + 16} y2={loadY + 5} stroke="#4338ca" strokeWidth={3} />
        <line x1={x} y1={loadY + 5} x2={x} y2={loadY + 18} stroke="#4338ca" strokeWidth={1.8} />
        <line x1={x - 10} y1={loadY + 18} x2={x + 10} y2={loadY + 18} stroke="#4338ca" strokeWidth={1.8} />
      </g>
    );
  }
  if (kind === "UV") {
    return (
      <g>
        <rect x={x - 22} y={loadY - 18} width={44} height={36} rx={4} fill="#ecfeff" stroke="#0891b2" strokeWidth={2} />
        <text x={x} y={loadY - 1} textAnchor="middle" fontFamily={FONT_SANS} fontSize={11} fontWeight={700} fill="#0e7490">UV</text>
        <path d={`M ${x - 12} ${loadY + 9} Q ${x - 6} ${loadY + 3}, ${x} ${loadY + 9} T ${x + 12} ${loadY + 9}`} fill="none" stroke="#0891b2" strokeWidth={1.5} />
      </g>
    );
  }
  if (kind === "UPS") {
    return (
      <g>
        <rect x={x - 24} y={loadY - 18} width={48} height={36} rx={4} fill="#f5f3ff" stroke="#6d28d9" strokeWidth={2} />
        <text x={x} y={loadY - 1} textAnchor="middle" fontFamily={FONT_SANS} fontSize={10.5} fontWeight={700} fill="#5b21b6">UPS</text>
        <text x={x} y={loadY + 11} textAnchor="middle" fontFamily={FONT_MONO} fontSize={8} fill="#6d28d9">AC/DC/AC</text>
      </g>
    );
  }
  if (kind === "SUB_DB") {
    return (
      <g>
        <rect x={x - 24} y={loadY - 16} width={48} height={32} rx={2} fill="#f8fafc" stroke="#0f172a" strokeWidth={2} />
        <line x1={x - 24} y1={loadY + 16} x2={x + 24} y2={loadY - 16} stroke="#cbd5e1" strokeWidth={1.5} />
        <text x={x} y={loadY + 4} textAnchor="middle" fontFamily={FONT_SANS} fontSize={10} fontWeight={700} fill="#0f172a">DB</text>
      </g>
    );
  }
  if (kind === "DOSING") {
    return (
      <g>
        <circle cx={x} cy={loadY} r={20} fill="#f0fdf4" stroke="#15803d" strokeWidth={2} />
        <text x={x} y={loadY + 2} textAnchor="middle" fontFamily={FONT_SANS} fontSize={12} fontWeight={700} fill="#166534">M</text>
        <text x={x} y={loadY + 13} textAnchor="middle" fontFamily={FONT_MONO} fontSize={7.5} fill="#166534">DOS</text>
      </g>
    );
  }
  if (kind === "SPARE") {
    return (
      <g>
        <line x1={x} y1={loadY - 22} x2={x} y2={loadY + 8} stroke="#94a3b8" strokeWidth={1.6} strokeDasharray="4,4" />
        <path d={`M ${x - 8} ${loadY + 2} L ${x} ${loadY + 12} L ${x + 8} ${loadY + 2}`} fill="none" stroke="#94a3b8" strokeWidth={1.6} />
        <text x={x} y={loadY + 26} textAnchor="middle" fontFamily={FONT_MONO} fontSize={8.5} fill="#64748b">FUTURE</text>
      </g>
    );
  }
  return (
    <g>
      <circle cx={x} cy={loadY} r={20} fill="#ffffff" stroke="#0f172a" strokeWidth={2} />
      <text x={x} y={loadY + 3} textAnchor="middle" fontFamily={FONT_SANS} fontSize={13} fontWeight={700} fill="#0f172a">M</text>
      <text x={x} y={loadY + 14} textAnchor="middle" fontFamily={FONT_MONO} fontSize={8} fill="#334155">3~</text>
    </g>
  );
}

export function SldCanvasViewer({
  layout,
  options,
  selectedFeederId,
  onSelectFeeder,
  onToggleOption,
}: SldCanvasViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.75);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  const fitToView = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 24;
    const sx = (rect.width - pad) / layout.width;
    const sy = (rect.height - pad) / layout.height;
    const next = Math.max(0.28, Math.min(1.15, Math.min(sx, sy)));
    setScale(next);
    setOffset({ x: 0, y: 0 });
  }, [layout.height, layout.width]);

  useEffect(() => {
    fitToView();
  }, [fitToView, layout.result.schematic.id]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
    }
    const delta = e.deltaY < 0 ? 1.08 : 0.92;
    setScale((prev) => Math.max(0.25, Math.min(2.5, prev * delta)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("[data-feeder-hit]")) return;
    setDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    setOffset({
      x: dragStart.current.ox + (e.clientX - dragStart.current.x),
      y: dragStart.current.oy + (e.clientY - dragStart.current.y),
    });
  };

  const handlePointerUp = () => setDragging(false);

  const { width, height, margin, footerTopY, busSegments, sources, coupler, feeders, result } = layout;
  const { metadata, bus } = result.schematic;
  const { summary } = result;
  const atsMode = bus.topology === "ats_dual_source";
  const innerW = width - margin * 2;
  const footerH = height - margin - footerTopY;
  const titleW = options.showTitleBlock ? 540 : 0;
  const legendW = options.showLegend ? innerW - titleW : 0;

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-slate-100">
      {/* Canvas Controls Bar */}
      <div className="no-print flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-1.5 text-xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.25, s - 0.12))}
            className="rounded border border-slate-200 p-1 text-slate-600 transition hover:bg-slate-100"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-12 text-center font-mono text-[11px] font-semibold text-slate-700">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.5, s + 0.12))}
            className="rounded border border-slate-200 p-1 text-slate-600 transition hover:bg-slate-100"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={fitToView}
            className="flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <Maximize className="h-3 w-3" />
            Fit
          </button>
          <span className="ml-2 hidden text-[10.5px] text-slate-500 xl:inline">
            Click any feeder column to inspect · Scroll to zoom · Drag to pan
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleOption("showCableAndProtection")}
            className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition ${
              options.showCableAndProtection
                ? "border-sky-300 bg-sky-50 text-sky-800"
                : "border-slate-200 bg-white text-slate-500"
            }`}
          >
            <Cable className="h-3 w-3" />
            Cable/Prot
          </button>
          <button
            type="button"
            onClick={() => onToggleOption("showLegend")}
            className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition ${
              options.showLegend
                ? "border-teal-300 bg-teal-50 text-teal-800"
                : "border-slate-200 bg-white text-slate-500"
            }`}
          >
            <BookOpenCheck className="h-3 w-3" />
            Legend
          </button>
          <button
            type="button"
            onClick={() => onToggleOption("showTitleBlock")}
            className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition ${
              options.showTitleBlock
                ? "border-teal-300 bg-teal-50 text-teal-800"
                : "border-slate-200 bg-white text-slate-500"
            }`}
          >
            <PanelBottom className="h-3 w-3" />
            Title Block
          </button>
        </div>
      </div>

      {/* Pan/Zoom Drafting Viewport */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`cad-grid-bg relative flex min-w-0 flex-1 items-center justify-center overflow-hidden ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <div
          style={{
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: "center center",
            transition: dragging ? "none" : "transform 120ms ease-out",
          }}
          className="shrink-0 shadow-xl ring-1 ring-slate-300"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox={`0 0 ${width} ${height}`}
            width={width}
            height={height}
            className="block bg-white"
            role="img"
            aria-label={`Single Line Diagram for ${metadata.plantName} ${metadata.substationName}`}
          >
            {/* Drawing sheet frame */}
            <rect x={0} y={0} width={width} height={height} fill="#ffffff" />
            <rect x={margin} y={margin} width={width - margin * 2} height={height - margin * 2} fill="none" stroke="#0f172a" strokeWidth={2} />
            <rect x={margin + 4} y={margin + 4} width={width - (margin + 4) * 2} height={height - (margin + 4) * 2} fill="none" stroke="#cbd5e1" strokeWidth={0.7} />

            {/* Top header */}
            <text x={margin + 16} y={margin + 24} fontFamily={FONT_SANS} fontSize={11.5} fontWeight={700} fill="#0f172a">
              {metadata.plantName.toUpperCase()} — {metadata.substationName.toUpperCase()}
            </text>
            <text x={width - margin - 16} y={margin + 24} textAnchor="end" fontFamily={FONT_MONO} fontSize={10} fontWeight={700} fill="#0369a1">
              {metadata.drawingNo} · REV {metadata.revision}
            </text>

            {/* Incoming Sources */}
            {sources.map((src) => (
              <SourceSymbol key={src.source.id} node={src} atsMode={atsMode} />
            ))}

            {/* ATS Changeover */}
            {atsMode && coupler && (
              <g>
                {sources.map((src) => {
                  const targetX = coupler.x + (src.x < coupler.x ? -46 : 46);
                  const topY = coupler.sourceTopY ?? coupler.y - 34;
                  return (
                    <g key={`ats-wire-${src.source.id}`}>
                      <line x1={src.x} y1={topY} x2={targetX} y2={topY} stroke="#0f172a" strokeWidth={2.2} />
                      <line x1={targetX} y1={topY} x2={targetX} y2={coupler.y - 20} stroke="#0f172a" strokeWidth={2.2} />
                    </g>
                  );
                })}
                <rect x={coupler.x - 74} y={coupler.y - 22} width={148} height={44} rx={4} fill="#fef3c7" stroke="#b45309" strokeWidth={2.2} />
                <text x={coupler.x} y={coupler.y - 3} textAnchor="middle" fontFamily={FONT_SANS} fontSize={11} fontWeight={700} fill="#92400e">
                  {coupler.tag} · 4P ATS
                </text>
                <text x={coupler.x} y={coupler.y + 11} textAnchor="middle" fontFamily={FONT_MONO} fontSize={8.5} fill="#78350f">
                  {coupler.ratingA}A MOTORIZED · BBM
                </text>
                <line x1={coupler.x} y1={coupler.y + 22} x2={coupler.x} y2={coupler.busJoinY ?? layout.busY} stroke="#0f172a" strokeWidth={2.6} />
                <circle cx={coupler.x} cy={coupler.busJoinY ?? layout.busY} r={4.5} fill="#0f172a" />
              </g>
            )}

            {/* Busbars */}
            {busSegments.map((seg) => (
              <g key={seg.id}>
                <line x1={seg.x1} y1={seg.y} x2={seg.x2} y2={seg.y} stroke="#0f172a" strokeWidth={5} strokeLinecap="square" />
                <text x={seg.x1} y={seg.y - 12} fontFamily={FONT_SANS} fontSize={10} fontWeight={700} fill="#0f172a">
                  {seg.label} ({seg.ratingA}A TPN · {seg.faultKa}kA 1s)
                </text>
              </g>
            ))}

            {/* Split Bus Coupler */}
            {bus.topology === "split_bus_coupler" &&
              coupler &&
              coupler.leftJoinX !== undefined &&
              coupler.rightJoinX !== undefined && (
                <g>
                  <line x1={coupler.leftJoinX} y1={coupler.y} x2={coupler.x - 14} y2={coupler.y} stroke="#0f172a" strokeWidth={2.6} strokeDasharray="4,3" />
                  <line x1={coupler.x + 14} y1={coupler.y} x2={coupler.rightJoinX} y2={coupler.y} stroke="#0f172a" strokeWidth={2.6} strokeDasharray="4,3" />
                  <rect x={coupler.x - 14} y={coupler.y - 14} width={28} height={28} fill="#fefce8" stroke="#b45309" strokeWidth={2.2} />
                  <line x1={coupler.x - 9} y1={coupler.y - 9} x2={coupler.x + 9} y2={coupler.y + 9} stroke="#b45309" strokeWidth={1.8} />
                  <line x1={coupler.x + 9} y1={coupler.y - 9} x2={coupler.x - 9} y2={coupler.y + 9} stroke="#b45309" strokeWidth={1.8} />
                  <text x={coupler.x} y={coupler.y - 24} textAnchor="middle" fontFamily={FONT_SANS} fontSize={9.5} fontWeight={700} fill="#92400e">
                    {coupler.tag} BUS COUPLER
                  </text>
                  <text x={coupler.x} y={coupler.y + 28} textAnchor="middle" fontFamily={FONT_MONO} fontSize={8.5} fill="#78350f">
                    {coupler.ratingA}A ACB (NO)
                  </text>
                  <text x={coupler.x} y={coupler.y + 40} textAnchor="middle" fontFamily={FONT_SANS} fontSize={7.5} fill="#92400e">
                    CASTELL 2-OF-3 INTERLOCK
                  </text>
                  {sources.length === 2 && (
                    <path
                      d={`M ${sources[0].x} ${sources[0].incomerBreakerY - 22} L ${sources[0].x} ${sources[0].incomerBreakerY - 34} L ${sources[1].x} ${sources[1].incomerBreakerY - 34} L ${sources[1].x} ${sources[1].incomerBreakerY - 22}`}
                      fill="none"
                      stroke="#b45309"
                      strokeWidth={1}
                      strokeDasharray="4,4"
                    />
                  )}
                </g>
              )}

            {/* Feeder Columns (clickable & highlightable) */}
            {feeders.map((node) => {
              const { x, busY, breakerY, protectionY, starterY, hashY, loadY, labelY, converted, columnHalfWidth } = node;
              const { feeder } = converted;
              const isSelected = feeder.id === selectedFeederId;
              const isSpare = converted.starterSymbol === "SPARE";
              const lineColor = isSpare ? "#94a3b8" : "#0f172a";
              const dash = isSpare ? "5,4" : undefined;
              const badge = dutyBadgeColors(feeder.dutyRole);
              const nameLines = wrapTextLines(feeder.name, 20).slice(0, 2);
              const infoY = labelY + 16 + nameLines.length * 10;
              const n = converted.conductorHashCount;
              const startOffset = -((n - 1) * 4.5) / 2;

              const protText = converted.protectionTags.slice(0, 2).join(" · ");
              const protTrunc = protText.length > 22 ? `${protText.slice(0, 20)}…` : protText;
              const cableTrunc = converted.cableLabel.length > 24 ? `${converted.cableLabel.slice(0, 22)}…` : converted.cableLabel;

              return (
                <g
                  key={feeder.id}
                  data-feeder-hit="true"
                  onClick={() => onSelectFeeder(feeder.id)}
                  style={{ cursor: "pointer" }}
                >
                  {/* Selection highlight box */}
                  <rect
                    x={x - columnHalfWidth}
                    y={busY + 8}
                    width={columnHalfWidth * 2}
                    height={376}
                    rx={6}
                    fill={isSelected ? "rgba(14, 165, 233, 0.08)" : "transparent"}
                    stroke={isSelected ? "#0284c7" : "transparent"}
                    strokeWidth={isSelected ? 1.8 : 0}
                    strokeDasharray={isSelected ? "5,3" : undefined}
                  />

                  <circle cx={x} cy={busY} r={3.8} fill={isSelected ? "#0284c7" : lineColor} />
                  <line x1={x} y1={busY} x2={x} y2={breakerY - 9} stroke={lineColor} strokeWidth={1.8} strokeDasharray={dash} />
                  <line x1={x} y1={breakerY + 9} x2={x} y2={starterY - 19} stroke={lineColor} strokeWidth={1.8} strokeDasharray={dash} />
                  <line x1={x} y1={starterY + 19} x2={x} y2={loadY - 20} stroke={lineColor} strokeWidth={1.8} strokeDasharray={dash} />

                  {/* Breaker */}
                  <rect x={x - 8} y={breakerY - 8} width={16} height={16} fill="#ffffff" stroke={lineColor} strokeWidth={1.8} />
                  <line x1={x - 4.5} y1={breakerY - 4.5} x2={x + 4.5} y2={breakerY + 4.5} stroke={lineColor} strokeWidth={1.4} />
                  <line x1={x + 4.5} y1={breakerY - 4.5} x2={x - 4.5} y2={breakerY + 4.5} stroke={lineColor} strokeWidth={1.4} />
                  <text x={x + 12} y={breakerY - 3} fontFamily={FONT_SANS} fontSize={9} fontWeight={700} fill="#0f172a">
                    {converted.breakerLabel}
                  </text>
                  <text x={x + 12} y={breakerY + 8} fontFamily={FONT_MONO} fontSize={8} fill="#475569">
                    {feeder.breaker.ratingA}A {feeder.breaker.poles}
                  </text>
                  <text x={x - 12} y={breakerY + 3} textAnchor="end" fontFamily={FONT_MONO} fontSize={8} fill="#64748b">
                    {feeder.breaker.faultKa}kA
                  </text>

                  {/* Protection Tag */}
                  {options.showCableAndProtection && converted.protectionTags.length > 0 && (
                    <>
                      <rect x={x - 62} y={protectionY - 10} width={124} height={16} rx={3} fill="#fff7ed" stroke="#fed7aa" strokeWidth={1} />
                      <text x={x} y={protectionY + 1} textAnchor="middle" fontFamily={FONT_MONO} fontSize={7.8} fill="#9a3412">
                        {protTrunc}
                      </text>
                    </>
                  )}

                  <StarterSymbol node={node} />

                  {/* Conductor hashes */}
                  {Array.from({ length: n }).map((_, i) => {
                    const hy = hashY + startOffset + i * 4.5;
                    return (
                      <line
                        key={i}
                        x1={x - 5.5}
                        y1={hy + 3.5}
                        x2={x + 5.5}
                        y2={hy - 3.5}
                        stroke={lineColor}
                        strokeWidth={1.3}
                      />
                    );
                  })}

                  {options.showCableAndProtection && (
                    <>
                      <text x={x + 10} y={hashY + 2} fontFamily={FONT_MONO} fontSize={7.2} fill="#475569">
                        {feeder.phases}
                      </text>
                      <text x={x} y={hashY + 20} textAnchor="middle" fontFamily={FONT_MONO} fontSize={7} fill="#64748b">
                        {cableTrunc}
                      </text>
                    </>
                  )}

                  <LoadSymbol node={node} />

                  <text x={x} y={labelY} textAnchor="middle" fontFamily={FONT_SANS} fontSize={10.5} fontWeight={700} fill="#0f172a">
                    {feeder.tag}
                  </text>
                  {nameLines.map((line, idx) => (
                    <text key={idx} x={x} y={labelY + 12 + idx * 10} textAnchor="middle" fontFamily={FONT_SANS} fontSize={8} fill="#475569">
                      {line}
                    </text>
                  ))}
                  <text x={x} y={infoY} textAnchor="middle" fontFamily={FONT_MONO} fontSize={8.5} fontWeight={700} fill="#0369a1">
                    {converted.loadPowerLabel} · {converted.loadFlcLabel}
                  </text>
                  <rect x={x - 32} y={infoY + 6} width={64} height={14} rx={3} fill={badge.bg} stroke={badge.border} strokeWidth={0.9} />
                  <text x={x} y={infoY + 16} textAnchor="middle" fontFamily={FONT_SANS} fontSize={7.5} fontWeight={700} fill={badge.fg}>
                    {feeder.dutyRole.toUpperCase()}
                  </text>
                  <text x={x} y={infoY + 30} textAnchor="middle" fontFamily={FONT_MONO} fontSize={7.5} fill="#64748b">
                    {converted.controlSummary}
                  </text>
                </g>
              );
            })}

            {/* Footer Legend */}
            {options.showLegend && legendW > 180 && (
              <g>
                <rect x={margin} y={footerTopY} width={legendW} height={footerH} fill="#f8fafc" stroke="#0f172a" strokeWidth={1.4} />
                <rect x={margin} y={footerTopY} width={legendW} height={24} fill="#0f172a" />
                <text x={margin + 12} y={footerTopY + 16} fontFamily={FONT_SANS} fontSize={10.5} fontWeight={700} fill="#ffffff">
                  IEC 60617 SYMBOL LEGEND &amp; GENERAL ENGINEERING NOTES
                </text>

                <g>
                  {[
                    { label: "ACB / MCCB", draw: (lx: number, sy: number) => <><rect x={lx} y={sy - 8} width={16} height={16} fill="#fff" stroke="#0f172a" strokeWidth={1.6} /><line x1={lx + 3} y1={sy - 5} x2={lx + 13} y2={sy + 5} stroke="#0f172a" strokeWidth={1.3} /><line x1={lx + 13} y1={sy - 5} x2={lx + 3} y2={sy + 5} stroke="#0f172a" strokeWidth={1.3} /></> },
                    { label: "Power TX", draw: (lx: number, sy: number) => <><circle cx={lx + 8} cy={sy - 4} r={7} fill="#fff" stroke="#0f172a" strokeWidth={1.4} /><circle cx={lx + 8} cy={sy + 5} r={7} fill="none" stroke="#0f172a" strokeWidth={1.4} /></> },
                    { label: "VSD Drive", draw: (lx: number, sy: number) => <><rect x={lx} y={sy - 8} width={22} height={16} rx={2} fill="#eff6ff" stroke="#0369a1" strokeWidth={1.4} /><line x1={lx} y1={sy + 8} x2={lx + 22} y2={sy - 8} stroke="#93c5fd" strokeWidth={1} /></> },
                    { label: "Soft Starter", draw: (lx: number, sy: number) => <><rect x={lx} y={sy - 8} width={22} height={16} rx={2} fill="#f0fdfa" stroke="#0f766e" strokeWidth={1.4} /><text x={lx + 11} y={sy + 3} textAnchor="middle" fontFamily={FONT_SANS} fontSize={8} fontWeight={700} fill="#0f766e">SS</text></> },
                    { label: "3~ Motor", draw: (lx: number, sy: number) => <><circle cx={lx + 10} cy={sy} r={10} fill="#fff" stroke="#0f172a" strokeWidth={1.5} /><text x={lx + 10} y={sy + 4} textAnchor="middle" fontFamily={FONT_SANS} fontSize={9} fontWeight={700} fill="#0f172a">M</text></> },
                    { label: "3P / 3P+N", draw: (lx: number, sy: number) => <><line x1={lx + 8} y1={sy - 8} x2={lx + 8} y2={sy + 8} stroke="#0f172a" strokeWidth={1.4} /><line x1={lx + 3} y1={sy} x2={lx + 13} y2={sy - 5} stroke="#0f172a" strokeWidth={1.1} /><line x1={lx + 3} y1={sy + 4} x2={lx + 13} y2={sy - 1} stroke="#0f172a" strokeWidth={1.1} /></> },
                  ].map((item, idx) => {
                    const ix = margin + 18 + idx * 116;
                    if (ix + 95 > margin + legendW) return null;
                    return (
                      <g key={item.label}>
                        {item.draw(ix, footerTopY + 50)}
                        <text x={ix + 28} y={footerTopY + 54} fontFamily={FONT_SANS} fontSize={9} fill="#1e293b">
                          {item.label}
                        </text>
                      </g>
                    );
                  })}
                </g>

                <text x={margin + 14} y={footerTopY + 86} fontFamily={FONT_SANS} fontSize={9} fill="#334155">
                  1. Supply: {metadata.utilityProvider}, {metadata.hvVoltageKv ? `${metadata.hvVoltageKv}kV / ` : ""}{metadata.systemVoltageV}V, 3-Phase, {metadata.frequencyHz}Hz, {metadata.earthingSystem} earthing, Fault Level {metadata.faultLevelKa}kA 1s.
                </text>
                <text x={margin + 14} y={footerTopY + 106} fontFamily={FONT_SANS} fontSize={9} fill="#334155">
                  2. Standards: {metadata.standard} &amp; HK DSD General Specification for E&amp;M Works.
                </text>
                <text x={margin + 14} y={footerTopY + 126} fontFamily={FONT_SANS} fontSize={9} fill="#334155">
                  3. Load Summary: Connected {summary.totalConnectedKw} kW | Max Demand {summary.maxDemandKw} kW ({summary.maxDemandKva} kVA / {summary.maxDemandCurrentA} A) | Source Utilization {summary.sourceUtilizationPct}%.
                </text>
                <text x={margin + 14} y={footerTopY + 146} fontFamily={FONT_SANS} fontSize={9} fill="#334155">
                  4. Control Legend: L = Local, R = Remote, S = SCADA, A = Auto, M = Manual. Verify site cable lengths &amp; fault study prior to construction.
                </text>
              </g>
            )}

            {/* Footer Title Block */}
            {options.showTitleBlock && (() => {
              const tx = width - margin - titleW;
              const ty = footerTopY;
              return (
                <g>
                  <rect x={tx} y={ty} width={titleW} height={footerH} fill="#ffffff" stroke="#0f172a" strokeWidth={1.6} />
                  <rect x={tx} y={ty} width={titleW} height={28} fill="#0f766e" />
                  <text x={tx + 12} y={ty + 18} fontFamily={FONT_SANS} fontSize={11} fontWeight={700} fill="#ffffff">
                    HONG KONG SEWAGE TREATMENT PLANT — ELECTRICAL SLD
                  </text>
                  <line x1={tx} y1={ty + 66} x2={tx + titleW} y2={ty + 66} stroke="#0f172a" strokeWidth={1} />
                  <line x1={tx} y1={ty + 108} x2={tx + titleW} y2={ty + 108} stroke="#0f172a" strokeWidth={1} />
                  <line x1={tx} y1={ty + 146} x2={tx + titleW} y2={ty + 146} stroke="#0f172a" strokeWidth={1} />
                  <line x1={tx + 280} y1={ty + 108} x2={tx + 280} y2={ty + footerH} stroke="#0f172a" strokeWidth={1} />
                  <line x1={tx + 430} y1={ty + 108} x2={tx + 430} y2={ty + footerH} stroke="#0f172a" strokeWidth={1} />

                  <text x={tx + 10} y={ty + 42} fontFamily={FONT_SANS} fontSize={8} fontWeight={700} fill="#64748b">PROJECT / PLANT</text>
                  <text x={tx + 10} y={ty + 58} fontFamily={FONT_SANS} fontSize={13} fontWeight={700} fill="#0f172a">{metadata.plantName}</text>

                  <text x={tx + 10} y={ty + 80} fontFamily={FONT_SANS} fontSize={8} fontWeight={700} fill="#64748b">DRAWING TITLE</text>
                  <text x={tx + 10} y={ty + 97} fontFamily={FONT_SANS} fontSize={11} fontWeight={700} fill="#0f172a">{metadata.title.slice(0, 66)}</text>

                  <text x={tx + 10} y={ty + 122} fontFamily={FONT_SANS} fontSize={7.5} fontWeight={700} fill="#64748b">SUBSTATION / SWITCHBOARD</text>
                  <text x={tx + 10} y={ty + 137} fontFamily={FONT_SANS} fontSize={9.5} fill="#0f172a">{metadata.substationName.slice(0, 38)}</text>

                  <text x={tx + 290} y={ty + 122} fontFamily={FONT_SANS} fontSize={7.5} fontWeight={700} fill="#64748b">SYSTEM</text>
                  <text x={tx + 290} y={ty + 137} fontFamily={FONT_MONO} fontSize={9} fill="#0f172a">
                    {metadata.systemVoltageV}V {metadata.frequencyHz}Hz {metadata.earthingSystem}
                  </text>

                  <text x={tx + 440} y={ty + 122} fontFamily={FONT_SANS} fontSize={7.5} fontWeight={700} fill="#64748b">SCALE</text>
                  <text x={tx + 440} y={ty + 137} fontFamily={FONT_MONO} fontSize={9.5} fontWeight={700} fill="#0f172a">N.T.S.</text>

                  <text x={tx + 10} y={ty + 160} fontFamily={FONT_SANS} fontSize={7.5} fontWeight={700} fill="#64748b">DRAWING NO.</text>
                  <text x={tx + 10} y={ty + 176} fontFamily={FONT_MONO} fontSize={11.5} fontWeight={700} fill="#0369a1">{metadata.drawingNo}</text>

                  <text x={tx + 290} y={ty + 160} fontFamily={FONT_SANS} fontSize={7.5} fontWeight={700} fill="#64748b">DESIGNED / CHECKED</text>
                  <text x={tx + 290} y={ty + 176} fontFamily={FONT_SANS} fontSize={9} fill="#0f172a">{metadata.designer.slice(0, 20)}</text>

                  <text x={tx + 440} y={ty + 160} fontFamily={FONT_SANS} fontSize={7.5} fontWeight={700} fill="#64748b">REV / DATE</text>
                  <text x={tx + 440} y={ty + 176} fontFamily={FONT_MONO} fontSize={9.5} fontWeight={700} fill="#0f172a">
                    {metadata.revision} · {metadata.date.slice(5)}
                  </text>
                </g>
              );
            })()}
          </svg>
        </div>
      </div>
    </div>
  );
}
