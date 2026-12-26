"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  FileJson,
  Loader2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import {
  CircuitSchematicSchema,
  type CircuitSchematic,
} from "@/lib/schema/circuit";
import { OFFLINE_SCAN_DEMO_SCHEMATIC } from "@/lib/presets/hk-stp-presets";

interface ImportModalProps {
  open: boolean;
  currentSchematic: CircuitSchematic;
  onClose: () => void;
  onImportSchematic: (schematic: CircuitSchematic, notice: string) => void;
}

export function ImportModal({
  open,
  currentSchematic,
  onClose,
  onImportSchematic,
}: ImportModalProps) {
  const [tab, setTab] = useState<"ai" | "json">("ai");
  const [provider, setProvider] = useState<"gemini" | "openai">("gemini");
  const [apiKey, setApiKey] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jsonInput, setJsonInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleFileSelected = (selected: File | null) => {
    setError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    if (selected && selected.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(selected));
    } else {
      setPreviewUrl(null);
    }
  };

  const handleAiConvert = async () => {
    if (!file) {
      setError("Please select a PNG, JPEG, WebP, or PDF circuit diagram first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("provider", provider);
      if (apiKey.trim()) form.append("apiKey", apiKey.trim());

      const res = await fetch("/api/analyze", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || `Conversion failed (HTTP ${res.status}).`);
        return;
      }

      const validated = CircuitSchematicSchema.safeParse(data.schematic);
      if (!validated.success) {
        setError("Returned schematic did not match HK STP schema.");
        return;
      }

      onImportSchematic(
        validated.data,
        `AI Vision (${data.model}) extracted ${validated.data.feeders.length} feeders. Verify ratings before issue.`,
      );
      onClose();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Network error calling /api/analyze.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleOfflineDemo = () => {
    onImportSchematic(
      OFFLINE_SCAN_DEMO_SCHEMATIC,
      "Loaded Offline Sample Scan Demo: Kwun Tong Sewage Screening Plant MCC-S1 (4 feeders extracted).",
    );
    onClose();
  };

  const handleJsonImport = () => {
    setError(null);
    try {
      const parsed = JSON.parse(jsonInput);
      const validated = CircuitSchematicSchema.safeParse(parsed);
      if (!validated.success) {
        const issue = validated.error.issues[0];
        setError(
          `Schema validation failed at ${issue.path.join(".") || "root"}: ${issue.message}`,
        );
        return;
      }
      onImportSchematic(
        validated.data,
        `Imported netlist "${validated.data.metadata.drawingNo}" (${validated.data.feeders.length} feeders).`,
      );
      onClose();
    } catch (e) {
      setError(
        `Invalid JSON: ${e instanceof Error ? e.message : "parse error"}`,
      );
    }
  };

  const handleJsonFileUpload = async (selected: File | null) => {
    if (!selected) return;
    try {
      const text = await selected.text();
      setJsonInput(text);
      setError(null);
    } catch {
      setError("Could not read JSON file.");
    }
  };

  const handleDownloadCurrentJson = () => {
    const blob = new Blob([JSON.stringify(currentSchematic, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${currentSchematic.id}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-5 py-3.5 text-white">
          <div>
            <h2 id="import-modal-title" className="text-sm font-bold">
              Import Circuit Diagram / AI Vision Scan
            </h2>
            <p className="text-[11px] text-slate-300">
              Convert an image/PDF schematic with AI, run the offline scan demo, or import netlist JSON
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-5">
          <button
            type="button"
            onClick={() => {
              setTab("ai");
              setError(null);
            }}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition ${
              tab === "ai"
                ? "border-teal-600 text-teal-700"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Vision Upload (Image / PDF)
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("json");
              setError(null);
            }}
            className={`flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition ${
              tab === "json"
                ? "border-sky-600 text-sky-700"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileJson className="h-3.5 w-3.5" />
            JSON Netlist Import / Export
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5 text-xs">
          {error && (
            <div className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {tab === "ai" && (
            <>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropped = e.dataTransfer.files?.[0] ?? null;
                  handleFileSelected(dropped);
                }}
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-teal-500 hover:bg-teal-50/40"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  className="hidden"
                  onChange={(e) => handleFileSelected(e.target.files?.[0] ?? null)}
                />
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt="Schematic preview"
                    className="mb-2 max-h-32 rounded border border-slate-200 object-contain"
                  />
                ) : (
                  <Upload className="mb-2 h-7 w-7 text-slate-400" />
                )}
                {file ? (
                  <div>
                    <div className="font-semibold text-slate-900">{file.name}</div>
                    <div className="font-mono text-[10.5px] text-slate-500">
                      {(file.size / 1024).toFixed(1)} KB · {file.type || "unknown"}
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="font-semibold text-slate-700">
                      Drop PNG, JPG, WebP, or PDF circuit schematic here
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      or click to browse (max 10 MB)
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Vision Provider
                  </span>
                  <select
                    value={provider}
                    onChange={(e) =>
                      setProvider(e.target.value as "gemini" | "openai")
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-teal-500 focus:outline-none"
                  >
                    <option value="gemini">Gemini 2.5 Flash (Images &amp; PDF)</option>
                    <option value="openai">OpenAI GPT-4o (Images only)</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold text-slate-700">
                    API Key (Optional BYOK)
                  </span>
                  <input
                    type="password"
                    placeholder={
                      provider === "gemini"
                        ? "Leave blank if GEMINI_API_KEY set"
                        : "Leave blank if OPENAI_API_KEY set"
                    }
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 font-mono text-xs focus:border-teal-500 focus:outline-none"
                  />
                </label>
              </div>

              <p className="rounded-md bg-slate-100 px-3 py-2 text-[10.5px] text-slate-600">
                Used only for this request; never stored on server. Leave blank if a server env key is configured.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleOfflineDemo}
                  className="flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Try Offline Sample Scan Demo
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleAiConvert}
                  className="flex items-center gap-1.5 rounded-md bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Convert Diagram with AI
                </button>
              </div>
            </>
          )}

          {tab === "json" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="cursor-pointer rounded-md border border-slate-300 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100">
                  Upload .json File
                  <input
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) =>
                      handleJsonFileUpload(e.target.files?.[0] ?? null)
                    }
                  />
                </label>

                <button
                  type="button"
                  onClick={handleDownloadCurrentJson}
                  className="flex items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 font-semibold text-sky-800 hover:bg-sky-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Current JSON
                </button>
              </div>

              <textarea
                rows={9}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='Paste HK STP CircuitSchematic JSON here...'
                spellCheck={false}
                className="w-full rounded-md border border-slate-300 bg-slate-950 p-3 font-mono text-[11px] text-sky-100 focus:border-sky-500 focus:outline-none"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleJsonImport}
                  className="rounded-md bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700"
                >
                  Validate &amp; Import JSON
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
