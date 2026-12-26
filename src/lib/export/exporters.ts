"use client";

import type { SldConversionResult } from "@/lib/engine/converter";
import type { SldLayout, SldRenderOptions } from "@/lib/engine/sld-layout";
import { buildStandaloneSldSvg } from "@/lib/engine/sld-svg-builder";

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sanitizeFilename(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase() || "hk-stp-sld";
}

export function exportSldToSvg(
  layout: SldLayout,
  options: SldRenderOptions,
  baseName: string,
): void {
  const svgString = buildStandaloneSldSvg(layout, options);
  const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
  triggerDownload(blob, `${sanitizeFilename(baseName)}.svg`);
}

async function renderSvgToCanvas(
  layout: SldLayout,
  options: SldRenderOptions,
  scale = 2,
): Promise<HTMLCanvasElement> {
  const svgString = buildStandaloneSldSvg(layout, options);
  const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () =>
        reject(new Error("Failed to rasterize SVG drawing onto canvas."));
      image.src = url;
    });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(layout.width * scale);
    canvas.height = Math.round(layout.height * scale);

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not acquire 2D canvas context.");
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function exportSldToPng(
  layout: SldLayout,
  options: SldRenderOptions,
  baseName: string,
  scale = 2,
): Promise<void> {
  const canvas = await renderSvgToCanvas(layout, options, scale);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error("Failed to encode PNG blob."));
      },
      "image/png",
      1.0,
    );
  });
  triggerDownload(blob, `${sanitizeFilename(baseName)}.png`);
}

export async function exportSldToPdf(
  result: SldConversionResult,
  layout: SldLayout,
  options: SldRenderOptions,
  paperSize: "a3" | "a4",
  baseName: string,
): Promise<void> {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: paperSize,
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 8;

  // Page 1: High-DPI rendered SLD drawing
  const canvas = await renderSvgToCanvas(layout, options, 2);
  const imgData = canvas.toDataURL("image/png");

  const availW = pageW - margin * 2;
  const availH = pageH - margin * 2;
  const aspect = layout.width / layout.height;

  let drawW = availW;
  let drawH = drawW / aspect;
  if (drawH > availH) {
    drawH = availH;
    drawW = drawH * aspect;
  }
  const offsetX = (pageW - drawW) / 2;
  const offsetY = (pageH - drawH) / 2;

  doc.addImage(imgData, "PNG", offsetX, offsetY, drawW, drawH, undefined, "FAST");

  // Page 2: Vector Feeder & Load Schedule + EMSD Compliance Summary
  doc.addPage(paperSize, "landscape");

  const { metadata } = result.schematic;
  const { summary, convertedFeeders, complianceChecks } = result;

  // Header bar
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, margin, pageW - margin * 2, 14, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(paperSize === "a3" ? 13 : 11);
  doc.text(
    `ELECTRICAL FEEDER & LOAD SCHEDULE — ${metadata.plantName.toUpperCase()}`,
    margin + 4,
    margin + 9,
  );
  doc.setFontSize(9);
  doc.text(
    `${metadata.drawingNo}  |  REV ${metadata.revision}  |  ${metadata.date}`,
    pageW - margin - 4,
    margin + 9,
    { align: "right" },
  );

  // Metadata strip
  let y = margin + 20;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, pageW - margin * 2, 13, "FD");
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(paperSize === "a3" ? 9 : 8);
  doc.text(
    `Substation: ${metadata.substationName}    |    Supply: ${metadata.utilityProvider} (${metadata.hvVoltageKv ? `${metadata.hvVoltageKv}kV/` : ""}${metadata.systemVoltageV}V ${metadata.frequencyHz}Hz ${metadata.earthingSystem}, ${metadata.faultLevelKa}kA 1s)    |    Standard: ${metadata.standard}`,
    margin + 4,
    y + 8,
  );

  y += 18;

  // Table columns (proportional widths)
  const tableW = pageW - margin * 2;
  const colFractions = [0.07, 0.16, 0.11, 0.07, 0.07, 0.06, 0.08, 0.1, 0.18, 0.1];
  const headers = [
    "Tag",
    "Equipment Name",
    "Process Area",
    "Duty",
    "Rating",
    "FLC (A)",
    "Starter",
    "Breaker",
    "Cable Specification",
    "Control",
  ];
  const rowH = paperSize === "a3" ? 8 : 6.8;

  const drawTableHeader = (topY: number) => {
    doc.setFillColor(3, 105, 161);
    doc.rect(margin, topY, tableW, rowH, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(paperSize === "a3" ? 8 : 7);
    let cx = margin;
    headers.forEach((h, idx) => {
      doc.text(h, cx + 1.5, topY + rowH - 2.3);
      cx += tableW * colFractions[idx];
    });
  };

  drawTableHeader(y);
  y += rowH;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(paperSize === "a3" ? 7.6 : 6.4);

  convertedFeeders.forEach((cf, rowIdx) => {
    if (y + rowH > pageH - 42) {
      doc.addPage(paperSize, "landscape");
      y = margin;
      drawTableHeader(y);
      y += rowH;
    }

    if (rowIdx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, tableW, rowH, "F");
    }
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + rowH, margin + tableW, y + rowH);

    doc.setTextColor(15, 23, 42);
    const cells = [
      cf.feeder.tag,
      cf.feeder.name.slice(0, 30),
      cf.feeder.processArea.slice(0, 18),
      cf.feeder.dutyRole,
      cf.loadPowerLabel,
      `${cf.calc.flcA}`,
      cf.starterLabel || "Direct",
      `${cf.feeder.breaker.ratingA}A ${cf.feeder.breaker.type}`,
      cf.cableLabel.slice(0, 34),
      cf.controlSummary,
    ];

    let cx = margin;
    cells.forEach((val, idx) => {
      doc.text(val, cx + 1.5, y + rowH - 2.2);
      cx += tableW * colFractions[idx];
    });

    y += rowH;
  });

  // Totals strip
  y += 5;
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(15, 118, 110);
  doc.rect(margin, y, tableW, 12, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(paperSize === "a3" ? 8.8 : 7.8);
  doc.setTextColor(15, 118, 110);
  doc.text(
    `TOTALS:  Connected = ${summary.totalConnectedKw} kW   |   Max Demand = ${summary.maxDemandKw} kW / ${summary.maxDemandKva} kVA / ${summary.maxDemandCurrentA} A   |   Source Utilization = ${summary.sourceUtilizationPct}% (${summary.effectiveFirmCapacityKva} kVA firm)   |   Busbar Loading = ${summary.busbarUtilizationPct}%`,
    margin + 3,
    y + 7.5,
  );

  y += 18;

  // EMSD CoP Compliance Summary
  doc.setFont("helvetica", "bold");
  doc.setFontSize(paperSize === "a3" ? 9.5 : 8.5);
  doc.setTextColor(15, 23, 42);
  doc.text("EMSD CoP / BS 7671 / CLP-HKE COMPLIANCE SUMMARY", margin, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(paperSize === "a3" ? 7.8 : 6.8);
  for (const check of complianceChecks.slice(0, 10)) {
    if (y > pageH - margin - 6) break;
    if (check.severity === "error") doc.setTextColor(185, 28, 28);
    else if (check.severity === "warning") doc.setTextColor(180, 83, 9);
    else doc.setTextColor(21, 128, 61);

    const badge = check.severity.toUpperCase().padEnd(7, " ");
    doc.text(`[${badge}] ${check.code} — ${check.title}: ${check.detail.slice(0, 120)}`, margin + 2, y);
    y += paperSize === "a3" ? 5 : 4.2;
  }

  doc.save(`${sanitizeFilename(baseName)}-${paperSize}.pdf`);
}
