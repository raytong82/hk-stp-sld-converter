"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Info } from "lucide-react";
import {
  HK_STP_PRESETS,
  type PresetOption,
} from "@/lib/presets/hk-stp-presets";
import type { CircuitSchematic } from "@/lib/schema/circuit";
import { convertCircuitToSld } from "@/lib/engine/converter";
import {
  computeSldLayout,
  DEFAULT_SLD_RENDER_OPTIONS,
  type SldRenderOptions,
} from "@/lib/engine/sld-layout";
import {
  exportSldToPdf,
  exportSldToPng,
  exportSldToSvg,
} from "@/lib/export/exporters";
import { TopToolbar, type ViewMode } from "@/components/TopToolbar";
import {
  CircuitEditorPanel,
  type LeftPanelTab,
} from "@/components/CircuitEditorPanel";
import { SldCanvasViewer } from "@/components/SldCanvasViewer";
import { DiagnosticsDrawer } from "@/components/DiagnosticsDrawer";
import { ImportModal } from "@/components/ImportModal";

export function StudioWorkspace() {
  const initialPreset = HK_STP_PRESETS[0];
  const [schematic, setSchematic] = useState<CircuitSchematic>(
    initialPreset.schematic,
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(
    initialPreset.id,
  );
  const [selectedFeederId, setSelectedFeederId] = useState<string>(
    initialPreset.schematic.feeders[0].id,
  );
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [leftTab, setLeftTab] = useState<LeftPanelTab>("visual");
  const [renderOptions, setRenderOptions] = useState<SldRenderOptions>(
    DEFAULT_SLD_RENDER_OPTIONS,
  );
  const [importOpen, setImportOpen] = useState(false);
  const [exportBusy, setExportBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "info"; text: string } | null>(
    null,
  );

  const showToast = (text: string, kind: "ok" | "info" = "ok") => {
    setToast({ text, kind });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4200);
  };

  const conversionResult = useMemo(
    () => convertCircuitToSld(schematic),
    [schematic],
  );
  const sldLayout = useMemo(
    () => computeSldLayout(conversionResult, renderOptions),
    [conversionResult, renderOptions],
  );

  const handleSelectPreset = (preset: PresetOption) => {
    setSchematic(preset.schematic);
    setActivePresetId(preset.id);
    setSelectedFeederId(preset.schematic.feeders[0].id);
    showToast(`Loaded preset: ${preset.plantShort} — ${preset.shortName}`, "info");
  };

  const handleUpdateSchematic = (next: CircuitSchematic) => {
    setSchematic(next);
    setActivePresetId(null);
  };

  const handleImportSchematic = (next: CircuitSchematic, notice: string) => {
    setSchematic(next);
    setActivePresetId(null);
    if (next.feeders[0]) {
      setSelectedFeederId(next.feeders[0].id);
    }
    showToast(notice, "ok");
  };

  const handleToggleOption = (key: keyof SldRenderOptions) => {
    setRenderOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleJumpToFeeder = (feederId: string) => {
    setSelectedFeederId(feederId);
    if (viewMode === "audit") {
      setViewMode("split");
    }
  };

  const baseFilename = `${schematic.metadata.drawingNo}-${schematic.metadata.revision}`;

  const handleExportSvg = () => {
    try {
      exportSldToSvg(sldLayout, renderOptions, baseFilename);
      showToast(`Exported standalone vector SVG (${baseFilename}.svg)`);
    } catch (e) {
      showToast(
        e instanceof Error ? e.message : "SVG export failed.",
        "info",
      );
    }
  };

  const handleExportPng = async () => {
    setExportBusy("PNG");
    try {
      await exportSldToPng(sldLayout, renderOptions, baseFilename, 2);
      showToast(`Exported High-DPI PNG (${baseFilename}.png)`);
    } catch (e) {
      showToast(
        e instanceof Error ? e.message : "PNG export failed.",
        "info",
      );
    } finally {
      setExportBusy(null);
    }
  };

  const handleExportPdf = async (paperSize: "a3" | "a4") => {
    setExportBusy(`PDF ${paperSize.toUpperCase()}`);
    try {
      await exportSldToPdf(
        conversionResult,
        sldLayout,
        renderOptions,
        paperSize,
        baseFilename,
      );
      showToast(
        `Exported ${paperSize.toUpperCase()} Landscape PDF (Drawing + Load Schedule).`,
      );
    } catch (e) {
      showToast(
        e instanceof Error ? e.message : "PDF export failed.",
        "info",
      );
    } finally {
      setExportBusy(null);
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-100">
      <TopToolbar
        presets={HK_STP_PRESETS}
        activePresetId={activePresetId}
        activeDrawingNo={schematic.metadata.drawingNo}
        activePlantName={schematic.metadata.plantName}
        viewMode={viewMode}
        exportBusy={exportBusy}
        onSelectPreset={handleSelectPreset}
        onChangeViewMode={setViewMode}
        onOpenImport={() => setImportOpen(true)}
        onExportSvg={handleExportSvg}
        onExportPng={handleExportPng}
        onExportPdfA3={() => handleExportPdf("a3")}
        onExportPdfA4={() => handleExportPdf("a4")}
      />

      {/* Main Split / Fullscreen / Audit Workspace */}
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {viewMode === "audit" ? (
          <DiagnosticsDrawer
            result={conversionResult}
            fullHeight
            onJumpToFeeder={handleJumpToFeeder}
          />
        ) : (
          <>
            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:flex-row">
              {viewMode === "split" && (
                <div className="flex h-[46%] min-h-0 min-w-0 w-full shrink-0 flex-col lg:h-full lg:w-[42%] lg:min-w-[420px] lg:max-w-[600px]">
                  <CircuitEditorPanel
                    schematic={schematic}
                    convertedFeeders={conversionResult.convertedFeeders}
                    selectedFeederId={selectedFeederId}
                    activeTab={leftTab}
                    onChangeTab={setLeftTab}
                    onSelectFeeder={setSelectedFeederId}
                    onUpdateSchematic={handleUpdateSchematic}
                  />
                </div>
              )}

              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                <SldCanvasViewer
                  layout={sldLayout}
                  options={renderOptions}
                  selectedFeederId={selectedFeederId}
                  onSelectFeeder={setSelectedFeederId}
                  onToggleOption={handleToggleOption}
                />
              </div>
            </div>

            <DiagnosticsDrawer
              result={conversionResult}
              onJumpToFeeder={handleJumpToFeeder}
            />
          </>
        )}
      </main>

      <ImportModal
        open={importOpen}
        currentSchematic={schematic}
        onClose={() => setImportOpen(false)}
        onImportSchematic={handleImportSchematic}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-12 right-4 z-50 flex max-w-md items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs font-medium text-white shadow-xl"
        >
          {toast.kind === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-400" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-sky-400" />
          )}
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
