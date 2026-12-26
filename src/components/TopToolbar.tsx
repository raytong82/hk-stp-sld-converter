"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Columns2,
  Download,
  FileImage,
  FileText,
  FileCode2,
  Loader2,
  Maximize2,
  TableProperties,
  Upload,
  Zap,
} from "lucide-react";
import type { PresetOption } from "@/lib/presets/hk-stp-presets";

export type ViewMode = "split" | "sld" | "audit";

interface TopToolbarProps {
  presets: PresetOption[];
  activePresetId: string | null;
  activeDrawingNo: string;
  activePlantName: string;
  viewMode: ViewMode;
  exportBusy: string | null;
  onSelectPreset: (preset: PresetOption) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onOpenImport: () => void;
  onExportSvg: () => void;
  onExportPng: () => void;
  onExportPdfA3: () => void;
  onExportPdfA4: () => void;
}

export function TopToolbar({
  presets,
  activePresetId,
  activeDrawingNo,
  activePlantName,
  viewMode,
  exportBusy,
  onSelectPreset,
  onChangeViewMode,
  onOpenImport,
  onExportSvg,
  onExportPng,
  onExportPdfA3,
  onExportPdfA4,
}: TopToolbarProps) {
  const [presetOpen, setPresetOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const presetRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        presetRef.current &&
        !presetRef.current.contains(event.target as Node)
      ) {
        setPresetOpen(false);
      }
      if (
        exportRef.current &&
        !exportRef.current.contains(event.target as Node)
      ) {
        setExportOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentPreset = presets.find((p) => p.id === activePresetId);

  return (
    <header className="no-print z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-700 bg-slate-900 px-3 text-slate-100 shadow-sm sm:px-4">
      {/* Brand + Preset Picker */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-teal-600 text-white shadow-inner">
            <Zap className="h-4.5 w-4.5" />
          </div>
          <div className="hidden leading-tight sm:block">
            <div className="text-xs font-bold tracking-wide text-white">
              HK STP → SLD STUDIO
            </div>
            <div className="font-mono text-[10px] text-teal-300">
              DSD · EMSD CoP · IEC 60617
            </div>
          </div>
        </div>

        <div className="hidden h-6 w-px bg-slate-700 md:block" />

        {/* Preset Selector Dropdown */}
        <div ref={presetRef} className="relative min-w-0">
          <button
            type="button"
            onClick={() => setPresetOpen((v) => !v)}
            className="flex max-w-[260px] items-center gap-2 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-left text-xs transition hover:border-sky-500 hover:bg-slate-750 sm:max-w-[330px]"
            aria-expanded={presetOpen}
            aria-haspopup="listbox"
          >
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-white">
                {currentPreset ? currentPreset.shortName : activePlantName}
              </div>
              <div className="truncate font-mono text-[10px] text-sky-300">
                {currentPreset
                  ? `${currentPreset.plantShort} · ${currentPreset.badge}`
                  : activeDrawingNo}
              </div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </button>

          {presetOpen && (
            <div
              role="listbox"
              className="absolute left-0 top-full z-50 mt-1.5 w-[340px] max-w-[90vw] rounded-lg border border-slate-200 bg-white p-1.5 text-slate-900 shadow-xl"
            >
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                HK Sewage Treatment Plant Presets
              </div>
              {presets.map((preset) => {
                const isSelected = preset.id === activePresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onSelectPreset(preset);
                      setPresetOpen(false);
                    }}
                    className={`w-full rounded-md px-2.5 py-2 text-left transition ${
                      isSelected
                        ? "bg-sky-50 ring-1 ring-sky-300"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {preset.shortName}
                      </span>
                      <span className="shrink-0 rounded bg-teal-50 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-teal-800 ring-1 ring-teal-200">
                        {preset.badge}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10.5px] font-semibold text-sky-700">
                      {preset.plantShort}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-[10.5px] text-slate-600">
                      {preset.description}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Center View Mode Switcher */}
      <nav
        aria-label="Workspace view mode"
        className="hidden items-center rounded-md border border-slate-700 bg-slate-800 p-0.5 lg:flex"
      >
        <button
          type="button"
          onClick={() => onChangeViewMode("split")}
          className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
            viewMode === "split"
              ? "bg-sky-600 text-white shadow-sm"
              : "text-slate-300 hover:bg-slate-700 hover:text-white"
          }`}
        >
          <Columns2 className="h-3.5 w-3.5" />
          Split View
        </button>
        <button
          type="button"
          onClick={() => onChangeViewMode("sld")}
          className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
            viewMode === "sld"
              ? "bg-sky-600 text-white shadow-sm"
              : "text-slate-300 hover:bg-slate-700 hover:text-white"
          }`}
        >
          <Maximize2 className="h-3.5 w-3.5" />
          SLD Fullscreen
        </button>
        <button
          type="button"
          onClick={() => onChangeViewMode("audit")}
          className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
            viewMode === "audit"
              ? "bg-sky-600 text-white shadow-sm"
              : "text-slate-300 hover:bg-slate-700 hover:text-white"
          }`}
        >
          <TableProperties className="h-3.5 w-3.5" />
          Audit &amp; Schedule
        </button>
      </nav>

      {/* Right Actions */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onOpenImport}
          className="flex items-center gap-1.5 rounded-md border border-teal-500/60 bg-teal-700/90 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-600"
        >
          <Upload className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Import / AI Scan</span>
          <span className="sm:hidden">Import</span>
        </button>

        {/* Export Dropdown */}
        <div ref={exportRef} className="relative">
          <button
            type="button"
            disabled={Boolean(exportBusy)}
            onClick={() => setExportOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-md border border-sky-500/70 bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-500 disabled:opacity-70"
            aria-expanded={exportOpen}
            aria-haspopup="menu"
          >
            {exportBusy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>{exportBusy ? `Exporting ${exportBusy}…` : "Export"}</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {exportOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full z-50 mt-1.5 w-56 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-900 shadow-xl"
            >
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Engineering Deliverables
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onExportSvg();
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs hover:bg-slate-100"
              >
                <FileCode2 className="h-4 w-4 text-sky-700" />
                <div>
                  <div className="font-semibold">SVG Vector</div>
                  <div className="text-[10px] text-slate-500">
                    Standalone CAD-ready .svg
                  </div>
                </div>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onExportPng();
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs hover:bg-slate-100"
              >
                <FileImage className="h-4 w-4 text-teal-700" />
                <div>
                  <div className="font-semibold">PNG High-DPI (2×)</div>
                  <div className="text-[10px] text-slate-500">
                    Presentation / report raster
                  </div>
                </div>
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onExportPdfA3();
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs hover:bg-slate-100"
              >
                <FileText className="h-4 w-4 text-rose-700" />
                <div>
                  <div className="font-semibold">PDF — A3 Landscape</div>
                  <div className="text-[10px] text-slate-500">
                    SLD + Load Schedule (DSD)
                  </div>
                </div>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setExportOpen(false);
                  onExportPdfA4();
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs hover:bg-slate-100"
              >
                <FileText className="h-4 w-4 text-amber-700" />
                <div>
                  <div className="font-semibold">PDF — A4 Landscape</div>
                  <div className="text-[10px] text-slate-500">
                    Compact SLD + Schedule
                  </div>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
