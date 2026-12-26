import {
  DEFAULT_SLD_RENDER_OPTIONS,
  wrapTextLines,
  type FeederLayoutNode,
  type SldLayout,
  type SldRenderOptions,
  type SourceLayoutNode,
} from "@/lib/engine/sld-layout";

const FONT_SANS = "Arial, Helvetica, sans-serif";
const FONT_MONO = "'Courier New', Consolas, monospace";

function esc(value: string | number | undefined): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function dutyBadgeColors(role: string): { bg: string; fg: string; border: string } {
  switch (role) {
    case "Duty":
      return { bg: "#e0f2fe", fg: "#0369a1", border: "#7dd3fc" };
    case "Assist":
      return { bg: "#ccfbf1", fg: "#0f766e", border: "#5eead4" };
    case "Standby":
      return { bg: "#fef3c7", fg: "#b45309", border: "#fcd34d" };
    case "Essential":
      return { bg: "#fee2e2", fg: "#b91c1c", border: "#fca5a5" };
    case "Spare":
      return { bg: "#f1f5f9", fg: "#475569", border: "#cbd5e1" };
    default:
      return { bg: "#f1f5f9", fg: "#334155", border: "#cbd5e1" };
  }
}

function renderSource(node: SourceLayoutNode, atsMode: boolean): string {
  const { source, x, topY, hvBreakerY, txY, meteringY, incomerBreakerY, busJoinY } = node;
  const parts: string[] = [];

  if (source.sourceType === "utility_hv_tx") {
    // HV Utility supply arrow
    parts.push(`<path d="M ${x - 16} ${topY} L ${x} ${topY - 22} L ${x + 16} ${topY}" fill="none" stroke="#0f172a" stroke-width="2" />`);
    parts.push(`<line x1="${x}" y1="${topY - 22}" x2="${x}" y2="${hvBreakerY - 12}" stroke="#0f172a" stroke-width="2" />`);
    parts.push(`<text x="${x + 22}" y="${topY - 12}" font-family="${FONT_SANS}" font-size="11" font-weight="700" fill="#0369a1">${esc(source.hvVoltageKv ?? 11)}kV UTILITY</text>`);
    parts.push(`<text x="${x + 22}" y="${topY + 2}" font-family="${FONT_MONO}" font-size="9.5" fill="#475569">${esc(source.tag)} · ${esc(source.name)}</text>`);

    // HV Breaker symbol (square X)
    parts.push(`<rect x="${x - 9}" y="${hvBreakerY - 9}" width="18" height="18" fill="#ffffff" stroke="#0f172a" stroke-width="1.8" />`);
    parts.push(`<line x1="${x - 5}" y1="${hvBreakerY - 5}" x2="${x + 5}" y2="${hvBreakerY + 5}" stroke="#0f172a" stroke-width="1.5" />`);
    parts.push(`<line x1="${x + 5}" y1="${hvBreakerY - 5}" x2="${x - 5}" y2="${hvBreakerY + 5}" stroke="#0f172a" stroke-width="1.5" />`);
    if (source.hvBreaker) {
      parts.push(`<text x="${x - 16}" y="${hvBreakerY - 1}" text-anchor="end" font-family="${FONT_SANS}" font-size="9.5" font-weight="700" fill="#0f172a">${esc(source.hvBreaker.type)}</text>`);
      parts.push(`<text x="${x - 16}" y="${hvBreakerY + 11}" text-anchor="end" font-family="${FONT_MONO}" font-size="8.5" fill="#475569">${source.hvBreaker.ratingA}A / ${source.hvBreaker.faultKa}kA</text>`);
    }

    // Line to Transformer
    parts.push(`<line x1="${x}" y1="${hvBreakerY + 9}" x2="${x}" y2="${txY - 26}" stroke="#0f172a" stroke-width="2" />`);

    // IEC Power Transformer (two overlapping circles)
    parts.push(`<circle cx="${x}" cy="${txY - 10}" r="16" fill="#ffffff" stroke="#0f172a" stroke-width="2" />`);
    parts.push(`<circle cx="${x}" cy="${txY + 10}" r="16" fill="none" stroke="#0f172a" stroke-width="2" />`);
    parts.push(`<text x="${x + 24}" y="${txY - 6}" font-family="${FONT_SANS}" font-size="10.5" font-weight="700" fill="#0f172a">${source.ratingKva} kVA ${esc(source.vectorGroup ?? "Dyn11")}</text>`);
    parts.push(`<text x="${x + 24}" y="${txY + 7}" font-family="${FONT_MONO}" font-size="9.5" fill="#334155">${source.hvVoltageKv ?? 11}kV / ${source.lvVoltageV}V${source.impedancePct ? ` · Uk=${source.impedancePct}%` : ""}</text>`);

    // Line to Metering
    parts.push(`<line x1="${x}" y1="${txY + 26}" x2="${x}" y2="${incomerBreakerY - 14}" stroke="#0f172a" stroke-width="2" />`);
  } else if (source.sourceType === "standby_generator") {
    const genY = atsMode ? topY + 26 : topY + 34;
    parts.push(`<circle cx="${x}" cy="${genY}" r="24" fill="#fefce8" stroke="#b45309" stroke-width="2.2" />`);
    parts.push(`<text x="${x}" y="${genY + 3}" text-anchor="middle" font-family="${FONT_SANS}" font-size="15" font-weight="700" fill="#92400e">G</text>`);
    parts.push(`<text x="${x}" y="${genY + 15}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" fill="#92400e">3~</text>`);
    parts.push(`<text x="${x + 32}" y="${genY - 6}" font-family="${FONT_SANS}" font-size="10.5" font-weight="700" fill="#92400e">${esc(source.tag)} DIESEL GEN</text>`);
    parts.push(`<text x="${x + 32}" y="${genY + 7}" font-family="${FONT_MONO}" font-size="9.5" fill="#334155">${source.ratingKva} kVA · ${source.lvVoltageV}V 50Hz</text>`);
    parts.push(`<text x="${x + 32}" y="${genY + 19}" font-family="${FONT_SANS}" font-size="8.5" fill="#64748b">Acoustic · Auto-Start</text>`);
    parts.push(`<line x1="${x}" y1="${genY + 24}" x2="${x}" y2="${incomerBreakerY - 14}" stroke="#0f172a" stroke-width="2" />`);
  } else {
    // Utility LV feeder
    parts.push(`<path d="M ${x - 16} ${topY} L ${x} ${topY - 22} L ${x + 16} ${topY}" fill="none" stroke="#0369a1" stroke-width="2" />`);
    parts.push(`<text x="${x + 24}" y="${topY - 8}" font-family="${FONT_SANS}" font-size="10.5" font-weight="700" fill="#0369a1">${esc(source.tag)} NORMAL LV</text>`);
    parts.push(`<text x="${x + 24}" y="${topY + 6}" font-family="${FONT_MONO}" font-size="9.5" fill="#334155">${source.ratingKva} kVA · ${source.lvVoltageV}V 50Hz</text>`);
    parts.push(`<line x1="${x}" y1="${topY - 22}" x2="${x}" y2="${incomerBreakerY - 14}" stroke="#0f172a" stroke-width="2" />`);
  }

  // CT Ring & Metering branch
  parts.push(`<circle cx="${x}" cy="${meteringY}" r="7" fill="none" stroke="#0f766e" stroke-width="1.6" />`);
  parts.push(`<line x1="${x + 7}" y1="${meteringY}" x2="${x + 32}" y2="${meteringY}" stroke="#0f766e" stroke-width="1.3" />`);
  parts.push(`<rect x="${x + 32}" y="${meteringY - 12}" width="92" height="24" rx="3" fill="#f0fdfa" stroke="#0f766e" stroke-width="1.3" />`);
  parts.push(`<text x="${x + 78}" y="${meteringY + 3}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="700" fill="#0f766e">${esc(source.metering.slice(0, 4).join("·") || "MTR")}</text>`);

  // Incomer ACB symbol
  parts.push(`<line x1="${x}" y1="${incomerBreakerY - 14}" x2="${x}" y2="${incomerBreakerY - 8}" stroke="#0f172a" stroke-width="2" />`);
  parts.push(`<rect x="${x - 10}" y="${incomerBreakerY - 10}" width="20" height="20" fill="#ffffff" stroke="#0f172a" stroke-width="2.2" />`);
  parts.push(`<line x1="${x - 6}" y1="${incomerBreakerY - 6}" x2="${x + 6}" y2="${incomerBreakerY + 6}" stroke="#0f172a" stroke-width="1.8" />`);
  parts.push(`<line x1="${x + 6}" y1="${incomerBreakerY - 6}" x2="${x - 6}" y2="${incomerBreakerY + 6}" stroke="#0f172a" stroke-width="1.8" />`);
  parts.push(`<text x="${x - 16}" y="${incomerBreakerY - 3}" text-anchor="end" font-family="${FONT_SANS}" font-size="10" font-weight="700" fill="#0f172a">${esc(source.incomerBreaker.tag)} ${esc(source.incomerBreaker.type)}</text>`);
  parts.push(`<text x="${x - 16}" y="${incomerBreakerY + 9}" text-anchor="end" font-family="${FONT_MONO}" font-size="9" fill="#334155">${source.incomerBreaker.ratingA}A ${esc(source.incomerBreaker.poles)} ${source.incomerBreaker.faultKa}kA</text>`);
  if (source.incomerBreaker.relays.length > 0) {
    parts.push(`<text x="${x + 16}" y="${incomerBreakerY + 4}" font-family="${FONT_MONO}" font-size="8.5" fill="#b45309">${esc(source.incomerBreaker.relays.join(" "))}</text>`);
  }

  if (!atsMode) {
    // Straight drop to busbar + tap dot
    parts.push(`<line x1="${x}" y1="${incomerBreakerY + 10}" x2="${x}" y2="${busJoinY}" stroke="#0f172a" stroke-width="2.4" />`);
    parts.push(`<circle cx="${x}" cy="${busJoinY}" r="4.5" fill="#0f172a" />`);
  } else {
    // Drop to ATS elbow
    parts.push(`<line x1="${x}" y1="${incomerBreakerY + 10}" x2="${x}" y2="${busJoinY - 34}" stroke="#0f172a" stroke-width="2.2" />`);
  }

  return parts.join("\n");
}

function renderStarter(node: FeederLayoutNode): string {
  const { x, starterY, converted } = node;
  const s = converted.starterSymbol;

  if (s === "VSD") {
    return [
      `<rect x="${x - 24}" y="${starterY - 19}" width="48" height="38" rx="3" fill="#eff6ff" stroke="#0369a1" stroke-width="1.8" />`,
      `<line x1="${x - 24}" y1="${starterY + 19}" x2="${x + 24}" y2="${starterY - 19}" stroke="#93c5fd" stroke-width="1.2" />`,
      `<text x="${x - 11}" y="${starterY - 4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="#0369a1">~</text>`,
      `<text x="${x + 11}" y="${starterY + 11}" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="#0369a1">~</text>`,
      `<text x="${x + 30}" y="${starterY + 3}" font-family="${FONT_SANS}" font-size="9" font-weight="700" fill="#0369a1">VSD</text>`,
    ].join("\n");
  }

  if (s === "SOFT_STARTER") {
    return [
      `<rect x="${x - 24}" y="${starterY - 17}" width="48" height="34" rx="3" fill="#f0fdfa" stroke="#0f766e" stroke-width="1.8" />`,
      `<polygon points="${x - 12},${starterY - 5} ${x - 2},${starterY} ${x - 12},${starterY + 5}" fill="#0f766e" />`,
      `<polygon points="${x + 12},${starterY - 5} ${x + 2},${starterY} ${x + 12},${starterY + 5}" fill="#0f766e" />`,
      `<text x="${x + 30}" y="${starterY + 3}" font-family="${FONT_SANS}" font-size="9" font-weight="700" fill="#0f766e">SS</text>`,
    ].join("\n");
  }

  if (s === "STAR_DELTA") {
    return [
      `<rect x="${x - 22}" y="${starterY - 16}" width="44" height="32" rx="3" fill="#fffbeb" stroke="#b45309" stroke-width="1.8" />`,
      `<text x="${x}" y="${starterY + 4}" text-anchor="middle" font-family="${FONT_SANS}" font-size="12" font-weight="700" fill="#92400e">Y-Δ</text>`,
      `<text x="${x + 28}" y="${starterY + 3}" font-family="${FONT_SANS}" font-size="8.5" font-weight="700" fill="#92400e">STARTER</text>`,
    ].join("\n");
  }

  if (s === "DOL") {
    return [
      `<rect x="${x - 18}" y="${starterY - 15}" width="36" height="30" rx="2" fill="#f8fafc" stroke="#334155" stroke-width="1.6" />`,
      `<line x1="${x - 7}" y1="${starterY - 9}" x2="${x + 7}" y2="${starterY + 9}" stroke="#334155" stroke-width="1.5" />`,
      `<line x1="${x - 9}" y1="${starterY}" x2="${x + 9}" y2="${starterY}" stroke="#334155" stroke-width="1.3" />`,
      `<text x="${x + 24}" y="${starterY + 3}" font-family="${FONT_SANS}" font-size="9" font-weight="700" fill="#334155">DOL</text>`,
    ].join("\n");
  }

  if (s === "PFC") {
    return [
      `<rect x="${x - 20}" y="${starterY - 14}" width="40" height="28" rx="3" fill="#eef2ff" stroke="#4338ca" stroke-width="1.6" />`,
      `<text x="${x}" y="${starterY + 4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="9" font-weight="700" fill="#4338ca">APFC</text>`,
    ].join("\n");
  }

  if (s === "UPS") {
    return [
      `<rect x="${x - 22}" y="${starterY - 14}" width="44" height="28" rx="3" fill="#f5f3ff" stroke="#6d28d9" stroke-width="1.6" />`,
      `<text x="${x}" y="${starterY + 4}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="700" fill="#6d28d9">BYPASS</text>`,
    ].join("\n");
  }

  if (s === "SPARE") {
    return `<line x1="${x}" y1="${starterY - 18}" x2="${x}" y2="${starterY + 18}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5,4" />`;
  }

  return `<line x1="${x}" y1="${starterY - 18}" x2="${x}" y2="${starterY + 18}" stroke="#0f172a" stroke-width="1.8" />`;
}

function renderLoad(node: FeederLayoutNode): string {
  const { x, loadY, converted } = node;
  const kind = converted.loadSymbol;

  if (kind === "CAPACITOR") {
    return [
      `<line x1="${x}" y1="${loadY - 22}" x2="${x}" y2="${loadY - 6}" stroke="#4338ca" stroke-width="1.8" />`,
      `<line x1="${x - 16}" y1="${loadY - 6}" x2="${x + 16}" y2="${loadY - 6}" stroke="#4338ca" stroke-width="3" />`,
      `<line x1="${x - 16}" y1="${loadY + 5}" x2="${x + 16}" y2="${loadY + 5}" stroke="#4338ca" stroke-width="3" />`,
      `<line x1="${x}" y1="${loadY + 5}" x2="${x}" y2="${loadY + 18}" stroke="#4338ca" stroke-width="1.8" />`,
      `<line x1="${x - 10}" y1="${loadY + 18}" x2="${x + 10}" y2="${loadY + 18}" stroke="#4338ca" stroke-width="1.8" />`,
    ].join("\n");
  }

  if (kind === "UV") {
    return [
      `<rect x="${x - 22}" y="${loadY - 18}" width="44" height="36" rx="4" fill="#ecfeff" stroke="#0891b2" stroke-width="2" />`,
      `<text x="${x}" y="${loadY - 1}" text-anchor="middle" font-family="${FONT_SANS}" font-size="11" font-weight="700" fill="#0e7490">UV</text>`,
      `<path d="M ${x - 12} ${loadY + 9} Q ${x - 6} ${loadY + 3}, ${x} ${loadY + 9} T ${x + 12} ${loadY + 9}" fill="none" stroke="#0891b2" stroke-width="1.5" />`,
    ].join("\n");
  }

  if (kind === "UPS") {
    return [
      `<rect x="${x - 24}" y="${loadY - 18}" width="48" height="36" rx="4" fill="#f5f3ff" stroke="#6d28d9" stroke-width="2" />`,
      `<text x="${x}" y="${loadY - 1}" text-anchor="middle" font-family="${FONT_SANS}" font-size="10.5" font-weight="700" fill="#5b21b6">UPS</text>`,
      `<text x="${x}" y="${loadY + 11}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8" fill="#6d28d9">AC/DC/AC</text>`,
    ].join("\n");
  }

  if (kind === "SUB_DB") {
    return [
      `<rect x="${x - 24}" y="${loadY - 16}" width="48" height="32" rx="2" fill="#f8fafc" stroke="#0f172a" stroke-width="2" />`,
      `<line x1="${x - 24}" y1="${loadY + 16}" x2="${x + 24}" y2="${loadY - 16}" stroke="#cbd5e1" stroke-width="1.5" />`,
      `<text x="${x}" y="${loadY + 4}" text-anchor="middle" font-family="${FONT_SANS}" font-size="10" font-weight="700" fill="#0f172a">DB</text>`,
    ].join("\n");
  }

  if (kind === "DOSING") {
    return [
      `<circle cx="${x}" cy="${loadY}" r="20" fill="#f0fdf4" stroke="#15803d" stroke-width="2" />`,
      `<text x="${x}" y="${loadY + 2}" text-anchor="middle" font-family="${FONT_SANS}" font-size="12" font-weight="700" fill="#166534">M</text>`,
      `<text x="${x}" y="${loadY + 13}" text-anchor="middle" font-family="${FONT_MONO}" font-size="7.5" fill="#166534">DOS</text>`,
    ].join("\n");
  }

  if (kind === "SPARE") {
    return [
      `<line x1="${x}" y1="${loadY - 22}" x2="${x}" y2="${loadY + 8}" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="4,4" />`,
      `<path d="M ${x - 8} ${loadY + 2} L ${x} ${loadY + 12} L ${x + 8} ${loadY + 2}" fill="none" stroke="#94a3b8" stroke-width="1.6" />`,
      `<text x="${x}" y="${loadY + 26}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" fill="#64748b">FUTURE</text>`,
    ].join("\n");
  }

  // Default IEC 3-phase Motor
  return [
    `<circle cx="${x}" cy="${loadY}" r="20" fill="#ffffff" stroke="#0f172a" stroke-width="2" />`,
    `<text x="${x}" y="${loadY + 3}" text-anchor="middle" font-family="${FONT_SANS}" font-size="13" font-weight="700" fill="#0f172a">M</text>`,
    `<text x="${x}" y="${loadY + 14}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8" fill="#334155">3~</text>`,
  ].join("\n");
}

function renderFeeder(node: FeederLayoutNode, options: SldRenderOptions): string {
  const { x, busY, breakerY, protectionY, starterY, hashY, loadY, labelY, converted } = node;
  const { feeder } = converted;
  const isSpare = converted.starterSymbol === "SPARE";
  const lineColor = isSpare ? "#94a3b8" : "#0f172a";
  const dashAttr = isSpare ? ` stroke-dasharray="5,4"` : "";

  const parts: string[] = [];

  // Tap dot on busbar
  parts.push(`<circle cx="${x}" cy="${busY}" r="3.8" fill="${lineColor}" />`);

  // Vertical backbone line segments
  parts.push(`<line x1="${x}" y1="${busY}" x2="${x}" y2="${breakerY - 9}" stroke="${lineColor}" stroke-width="1.8"${dashAttr} />`);
  parts.push(`<line x1="${x}" y1="${breakerY + 9}" x2="${x}" y2="${starterY - 19}" stroke="${lineColor}" stroke-width="1.8"${dashAttr} />`);
  parts.push(`<line x1="${x}" y1="${starterY + 19}" x2="${x}" y2="${loadY - 20}" stroke="${lineColor}" stroke-width="1.8"${dashAttr} />`);

  // Feeder Breaker symbol
  parts.push(`<rect x="${x - 8}" y="${breakerY - 8}" width="16" height="16" fill="#ffffff" stroke="${lineColor}" stroke-width="1.8" />`);
  parts.push(`<line x1="${x - 4.5}" y1="${breakerY - 4.5}" x2="${x + 4.5}" y2="${breakerY + 4.5}" stroke="${lineColor}" stroke-width="1.4" />`);
  parts.push(`<line x1="${x + 4.5}" y1="${breakerY - 4.5}" x2="${x - 4.5}" y2="${breakerY + 4.5}" stroke="${lineColor}" stroke-width="1.4" />`);

  // Breaker label to left/right (compact centered inside column)
  parts.push(`<text x="${x + 12}" y="${breakerY - 3}" font-family="${FONT_SANS}" font-size="9" font-weight="700" fill="#0f172a">${esc(converted.breakerLabel)}</text>`);
  parts.push(`<text x="${x + 12}" y="${breakerY + 8}" font-family="${FONT_MONO}" font-size="8" fill="#475569">${feeder.breaker.ratingA}A ${esc(feeder.breaker.poles)}</text>`);
  parts.push(`<text x="${x - 12}" y="${breakerY + 3}" text-anchor="end" font-family="${FONT_MONO}" font-size="8" fill="#64748b">${feeder.breaker.faultKa}kA</text>`);

  // Protection tag pill
  if (options.showCableAndProtection && converted.protectionTags.length > 0) {
    const protText = converted.protectionTags.slice(0, 2).join(" · ");
    const truncated = protText.length > 22 ? `${protText.slice(0, 20)}…` : protText;
    parts.push(`<rect x="${x - 62}" y="${protectionY - 10}" width="124" height="16" rx="3" fill="#fff7ed" stroke="#fed7aa" stroke-width="1" />`);
    parts.push(`<text x="${x}" y="${protectionY + 1}" text-anchor="middle" font-family="${FONT_MONO}" font-size="7.8" fill="#9a3412">${esc(truncated)}</text>`);
  }

  // Starter block
  parts.push(renderStarter(node));

  // Conductor hash marks (/// for 3P, //// for 3P+N, // for 1P+N)
  const n = converted.conductorHashCount;
  const startOffset = -((n - 1) * 4.5) / 2;
  for (let i = 0; i < n; i++) {
    const hy = hashY + startOffset + i * 4.5;
    parts.push(`<line x1="${x - 5.5}" y1="${hy + 3.5}" x2="${x + 5.5}" y2="${hy - 3.5}" stroke="${lineColor}" stroke-width="1.3" />`);
  }

  // Compact Cable annotation
  if (options.showCableAndProtection) {
    const cLabel = converted.cableLabel.length > 24 ? `${converted.cableLabel.slice(0, 22)}…` : converted.cableLabel;
    parts.push(`<text x="${x + 10}" y="${hashY + 2}" font-family="${FONT_MONO}" font-size="7.2" fill="#475569">${esc(feeder.phases)}</text>`);
    parts.push(`<text x="${x}" y="${hashY + 20}" text-anchor="middle" font-family="${FONT_MONO}" font-size="7" fill="#64748b">${esc(cLabel)}</text>`);
  }

  // Load Symbol
  parts.push(renderLoad(node));

  // Bottom tag, name, rating, duty badge, control summary
  const badge = dutyBadgeColors(feeder.dutyRole);
  parts.push(`<text x="${x}" y="${labelY}" text-anchor="middle" font-family="${FONT_SANS}" font-size="10.5" font-weight="700" fill="#0f172a">${esc(feeder.tag)}</text>`);
  const nameLines = wrapTextLines(feeder.name, 20).slice(0, 2);
  nameLines.forEach((line, idx) => {
    parts.push(`<text x="${x}" y="${labelY + 12 + idx * 10}" text-anchor="middle" font-family="${FONT_SANS}" font-size="8" fill="#475569">${esc(line)}</text>`);
  });

  const infoY = labelY + 16 + nameLines.length * 10;
  parts.push(`<text x="${x}" y="${infoY}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" font-weight="700" fill="#0369a1">${esc(converted.loadPowerLabel)} · ${esc(converted.loadFlcLabel)}</text>`);

  // Duty badge
  parts.push(`<rect x="${x - 32}" y="${infoY + 6}" width="64" height="14" rx="3" fill="${badge.bg}" stroke="${badge.border}" stroke-width="0.9" />`);
  parts.push(`<text x="${x}" y="${infoY + 16}" text-anchor="middle" font-family="${FONT_SANS}" font-size="7.5" font-weight="700" fill="${badge.fg}">${esc(feeder.dutyRole.toUpperCase())}</text>`);

  // Control abstraction tag
  parts.push(`<text x="${x}" y="${infoY + 30}" text-anchor="middle" font-family="${FONT_MONO}" font-size="7.5" fill="#64748b">${esc(converted.controlSummary)}</text>`);

  return parts.join("\n");
}

function renderLegendAndTitleBlock(
  layout: SldLayout,
  options: SldRenderOptions,
): string {
  const { width, height, margin, footerTopY, result } = layout;
  const { schematic, summary } = result;
  const { metadata } = schematic;
  const parts: string[] = [];

  const innerW = width - margin * 2;
  const footerH = height - margin - footerTopY;
  const titleW = options.showTitleBlock ? 540 : 0;
  const legendW = options.showLegend ? innerW - titleW : 0;

  if (options.showLegend && legendW > 180) {
    const lx = margin;
    const ly = footerTopY;
    parts.push(`<rect x="${lx}" y="${ly}" width="${legendW}" height="${footerH}" fill="#f8fafc" stroke="#0f172a" stroke-width="1.4" />`);
    parts.push(`<rect x="${lx}" y="${ly}" width="${legendW}" height="24" fill="#0f172a" />`);
    parts.push(`<text x="${lx + 12}" y="${ly + 16}" font-family="${FONT_SANS}" font-size="10.5" font-weight="700" fill="#ffffff">IEC 60617 SYMBOL LEGEND &amp; GENERAL ENGINEERING NOTES</text>`);

    // Legend row 1: Symbols
    const sy = ly + 50;
    const symItems = [
      { label: "ACB / MCCB", draw: `<rect x="${lx + 20}" y="${sy - 8}" width="16" height="16" fill="#fff" stroke="#0f172a" stroke-width="1.6" /><line x1="${lx + 23}" y1="${sy - 5}" x2="${lx + 33}" y2="${sy + 5}" stroke="#0f172a" stroke-width="1.3"/><line x1="${lx + 33}" y1="${sy - 5}" x2="${lx + 23}" y2="${sy + 5}" stroke="#0f172a" stroke-width="1.3"/>` },
      { label: "Power TX", draw: `<circle cx="${lx + 140}" cy="${sy - 4}" r="7" fill="#fff" stroke="#0f172a" stroke-width="1.4"/><circle cx="${lx + 140}" cy="${sy + 5}" r="7" fill="none" stroke="#0f172a" stroke-width="1.4"/>` },
      { label: "VSD Drive", draw: `<rect x="${lx + 236}" y="${sy - 8}" width="22" height="16" rx="2" fill="#eff6ff" stroke="#0369a1" stroke-width="1.4"/><line x1="${lx + 236}" y1="${sy + 8}" x2="${lx + 258}" y2="${sy - 8}" stroke="#93c5fd" stroke-width="1"/>` },
      { label: "Soft Starter", draw: `<rect x="${lx + 350}" y="${sy - 8}" width="22" height="16" rx="2" fill="#f0fdfa" stroke="#0f766e" stroke-width="1.4"/><text x="${lx + 361}" y="${sy + 3}" text-anchor="middle" font-family="${FONT_SANS}" font-size="8" font-weight="700" fill="#0f766e">SS</text>` },
      { label: "3~ Motor", draw: `<circle cx="${lx + 472}" cy="${sy}" r="10" fill="#fff" stroke="#0f172a" stroke-width="1.5"/><text x="${lx + 472}" y="${sy + 4}" text-anchor="middle" font-family="${FONT_SANS}" font-size="9" font-weight="700" fill="#0f172a">M</text>` },
      { label: "3P / 3P+N", draw: `<line x1="${lx + 568}" y1="${sy - 8}" x2="${lx + 568}" y2="${sy + 8}" stroke="#0f172a" stroke-width="1.4"/><line x1="${lx + 563}" y1="${sy}" x2="${lx + 573}" y2="${sy - 5}" stroke="#0f172a" stroke-width="1.1"/><line x1="${lx + 563}" y1="${sy + 4}" x2="${lx + 573}" y2="${sy - 1}" stroke="#0f172a" stroke-width="1.1"/>` },
    ];
    symItems.forEach((item, idx) => {
      const tx = lx + 44 + idx * 116;
      if (tx + 55 < lx + legendW) {
        parts.push(item.draw);
        parts.push(`<text x="${tx}" y="${sy + 4}" font-family="${FONT_SANS}" font-size="9" fill="#1e293b">${esc(item.label)}</text>`);
      }
    });

    // Notes block
    const ny = ly + 86;
    const notes = [
      `1. Supply: ${metadata.utilityProvider}, ${metadata.hvVoltageKv ? `${metadata.hvVoltageKv}kV / ` : ""}${metadata.systemVoltageV}V, 3-Phase, ${metadata.frequencyHz}Hz, ${metadata.earthingSystem} earthing, Fault Level ${metadata.faultLevelKa}kA 1s.`,
      `2. Standards: ${metadata.standard} & HK DSD General Specification for E&M Works.`,
      `3. Load Summary: Connected ${summary.totalConnectedKw} kW | Max Demand ${summary.maxDemandKw} kW (${summary.maxDemandKva} kVA / ${summary.maxDemandCurrentA} A) | Source Utilization ${summary.sourceUtilizationPct}%.`,
      `4. Control Legend: L = Local, R = Remote, S = SCADA, A = Auto, M = Manual. Verify site cable lengths & fault study prior to construction.`,
    ];
    notes.forEach((n, idx) => {
      parts.push(`<text x="${lx + 14}" y="${ny + idx * 20}" font-family="${FONT_SANS}" font-size="9" fill="#334155">${esc(n)}</text>`);
    });
  }

  if (options.showTitleBlock) {
    const tx = width - margin - titleW;
    const ty = footerTopY;
    parts.push(`<rect x="${tx}" y="${ty}" width="${titleW}" height="${footerH}" fill="#ffffff" stroke="#0f172a" stroke-width="1.6" />`);
    parts.push(`<rect x="${tx}" y="${ty}" width="${titleW}" height="28" fill="#0f766e" />`);
    parts.push(`<text x="${tx + 12}" y="${ty + 18}" font-family="${FONT_SANS}" font-size="11" font-weight="700" fill="#ffffff">HONG KONG SEWAGE TREATMENT PLANT — ELECTRICAL SLD</text>`);

    // Row dividers
    parts.push(`<line x1="${tx}" y1="${ty + 66}" x2="${tx + titleW}" y2="${ty + 66}" stroke="#0f172a" stroke-width="1" />`);
    parts.push(`<line x1="${tx}" y1="${ty + 108}" x2="${tx + titleW}" y2="${ty + 108}" stroke="#0f172a" stroke-width="1" />`);
    parts.push(`<line x1="${tx}" y1="${ty + 146}" x2="${tx + titleW}" y2="${ty + 146}" stroke="#0f172a" stroke-width="1" />`);

    // Column dividers
    parts.push(`<line x1="${tx + 280}" y1="${ty + 108}" x2="${tx + 280}" y2="${ty + footerH}" stroke="#0f172a" stroke-width="1" />`);
    parts.push(`<line x1="${tx + 430}" y1="${ty + 108}" x2="${tx + 430}" y2="${ty + footerH}" stroke="#0f172a" stroke-width="1" />`);

    // Plant & Substation
    parts.push(`<text x="${tx + 10}" y="${ty + 42}" font-family="${FONT_SANS}" font-size="8" font-weight="700" fill="#64748b">PROJECT / PLANT</text>`);
    parts.push(`<text x="${tx + 10}" y="${ty + 58}" font-family="${FONT_SANS}" font-size="13" font-weight="700" fill="#0f172a">${esc(metadata.plantName)}</text>`);

    // Drawing title
    parts.push(`<text x="${tx + 10}" y="${ty + 80}" font-family="${FONT_SANS}" font-size="8" font-weight="700" fill="#64748b">DRAWING TITLE</text>`);
    const titleStr = metadata.title.length > 68 ? `${metadata.title.slice(0, 66)}…` : metadata.title;
    parts.push(`<text x="${tx + 10}" y="${ty + 97}" font-family="${FONT_SANS}" font-size="11" font-weight="700" fill="#0f172a">${esc(titleStr)}</text>`);

    // Row 3: Substation / System / Scale
    parts.push(`<text x="${tx + 10}" y="${ty + 122}" font-family="${FONT_SANS}" font-size="7.5" font-weight="700" fill="#64748b">SUBSTATION / SWITCHBOARD</text>`);
    parts.push(`<text x="${tx + 10}" y="${ty + 137}" font-family="${FONT_SANS}" font-size="9.5" fill="#0f172a">${esc(metadata.substationName.slice(0, 38))}</text>`);

    parts.push(`<text x="${tx + 290}" y="${ty + 122}" font-family="${FONT_SANS}" font-size="7.5" font-weight="700" fill="#64748b">SYSTEM</text>`);
    parts.push(`<text x="${tx + 290}" y="${ty + 137}" font-family="${FONT_MONO}" font-size="9" fill="#0f172a">${metadata.systemVoltageV}V ${metadata.frequencyHz}Hz ${esc(metadata.earthingSystem)}</text>`);

    parts.push(`<text x="${tx + 440}" y="${ty + 122}" font-family="${FONT_SANS}" font-size="7.5" font-weight="700" fill="#64748b">SCALE</text>`);
    parts.push(`<text x="${tx + 440}" y="${ty + 137}" font-family="${FONT_MONO}" font-size="9.5" font-weight="700" fill="#0f172a">N.T.S.</text>`);

    // Row 4: Drawing No / Designed & Checked / Rev
    parts.push(`<text x="${tx + 10}" y="${ty + 160}" font-family="${FONT_SANS}" font-size="7.5" font-weight="700" fill="#64748b">DRAWING NO.</text>`);
    parts.push(`<text x="${tx + 10}" y="${ty + 176}" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" fill="#0369a1">${esc(metadata.drawingNo)}</text>`);

    parts.push(`<text x="${tx + 290}" y="${ty + 160}" font-family="${FONT_SANS}" font-size="7.5" font-weight="700" fill="#64748b">DESIGNED / CHECKED</text>`);
    parts.push(`<text x="${tx + 290}" y="${ty + 176}" font-family="${FONT_SANS}" font-size="9" fill="#0f172a">${esc(metadata.designer.slice(0, 20))}</text>`);

    parts.push(`<text x="${tx + 440}" y="${ty + 160}" font-family="${FONT_SANS}" font-size="7.5" font-weight="700" fill="#64748b">REV / DATE</text>`);
    parts.push(`<text x="${tx + 440}" y="${ty + 176}" font-family="${FONT_MONO}" font-size="9.5" font-weight="700" fill="#0f172a">${esc(metadata.revision)} · ${esc(metadata.date.slice(5))}</text>`);
  }

  return parts.join("\n");
}

export function buildStandaloneSldSvg(
  layout: SldLayout,
  options: SldRenderOptions = DEFAULT_SLD_RENDER_OPTIONS,
): string {
  const { width, height, margin, busSegments, sources, coupler, feeders, result } = layout;
  const { metadata, bus } = result.schematic;
  const atsMode = bus.topology === "ats_dual_source";

  const chunks: string[] = [];

  chunks.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
  );
  // Explicit drafting sheet background & engineering frame
  chunks.push(`<rect x="0" y="0" width="${width}" height="${height}" fill="#ffffff" />`);
  chunks.push(`<rect x="${margin}" y="${margin}" width="${width - margin * 2}" height="${height - margin * 2}" fill="none" stroke="#0f172a" stroke-width="2" />`);
  chunks.push(`<rect x="${margin + 4}" y="${margin + 4}" width="${width - (margin + 4) * 2}" height="${height - (margin + 4) * 2}" fill="none" stroke="#cbd5e1" stroke-width="0.7" />`);

  // Sheet top header strip
  chunks.push(`<text x="${margin + 16}" y="${margin + 24}" font-family="${FONT_SANS}" font-size="11.5" font-weight="700" fill="#0f172a">${esc(metadata.plantName.toUpperCase())} — ${esc(metadata.substationName.toUpperCase())}</text>`);
  chunks.push(`<text x="${width - margin - 16}" y="${margin + 24}" text-anchor="end" font-family="${FONT_MONO}" font-size="10" font-weight="700" fill="#0369a1">${esc(metadata.drawingNo)} · REV ${esc(metadata.revision)}</text>`);

  // Incoming sources
  for (const src of sources) {
    chunks.push(renderSource(src, atsMode));
  }

  // ATS wiring & changeover block
  if (atsMode && coupler && sources.length > 0) {
    const { x, y, sourceTopY = y - 34, busJoinY = layout.busY } = coupler;
    for (const src of sources) {
      chunks.push(`<line x1="${src.x}" y1="${sourceTopY}" x2="${x + (src.x < x ? -46 : 46)}" y2="${sourceTopY}" stroke="#0f172a" stroke-width="2.2" />`);
      chunks.push(`<line x1="${x + (src.x < x ? -46 : 46)}" y1="${sourceTopY}" x2="${x + (src.x < x ? -46 : 46)}" y2="${y - 20}" stroke="#0f172a" stroke-width="2.2" />`);
    }
    chunks.push(`<rect x="${x - 74}" y="${y - 22}" width="148" height="44" rx="4" fill="#fef3c7" stroke="#b45309" stroke-width="2.2" />`);
    chunks.push(`<text x="${x}" y="${y - 3}" text-anchor="middle" font-family="${FONT_SANS}" font-size="11" font-weight="700" fill="#92400e">${esc(coupler.tag)} · 4P ATS</text>`);
    chunks.push(`<text x="${x}" y="${y + 11}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" fill="#78350f">${coupler.ratingA}A MOTORIZED · BBM</text>`);
    chunks.push(`<line x1="${x}" y1="${y + 22}" x2="${x}" y2="${busJoinY}" stroke="#0f172a" stroke-width="2.6" />`);
    chunks.push(`<circle cx="${x}" cy="${busJoinY}" r="4.5" fill="#0f172a" />`);
  }

  // Busbars
  for (const seg of busSegments) {
    chunks.push(`<line x1="${seg.x1}" y1="${seg.y}" x2="${seg.x2}" y2="${seg.y}" stroke="#0f172a" stroke-width="5" stroke-linecap="square" />`);
    chunks.push(`<text x="${seg.x1}" y="${seg.y - 12}" font-family="${FONT_SANS}" font-size="10" font-weight="700" fill="#0f172a">${esc(seg.label)} (${seg.ratingA}A TPN · ${seg.faultKa}kA 1s)</text>`);
  }

  // Split Bus Coupler ACB
  if (bus.topology === "split_bus_coupler" && coupler && coupler.leftJoinX !== undefined && coupler.rightJoinX !== undefined) {
    const { x, y, leftJoinX, rightJoinX } = coupler;
    chunks.push(`<line x1="${leftJoinX}" y1="${y}" x2="${x - 14}" y2="${y}" stroke="#0f172a" stroke-width="2.6" stroke-dasharray="4,3" />`);
    chunks.push(`<line x1="${x + 14}" y1="${y}" x2="${rightJoinX}" y2="${y}" stroke="#0f172a" stroke-width="2.6" stroke-dasharray="4,3" />`);
    chunks.push(`<rect x="${x - 14}" y="${y - 14}" width="28" height="28" fill="#fefce8" stroke="#b45309" stroke-width="2.2" />`);
    chunks.push(`<line x1="${x - 9}" y1="${y - 9}" x2="${x + 9}" y2="${y + 9}" stroke="#b45309" stroke-width="1.8" />`);
    chunks.push(`<line x1="${x + 9}" y1="${y - 9}" x2="${x - 9}" y2="${y + 9}" stroke="#b45309" stroke-width="1.8" />`);
    chunks.push(`<text x="${x}" y="${y - 24}" text-anchor="middle" font-family="${FONT_SANS}" font-size="9.5" font-weight="700" fill="#92400e">${esc(coupler.tag)} BUS COUPLER</text>`);
    chunks.push(`<text x="${x}" y="${y + 28}" text-anchor="middle" font-family="${FONT_MONO}" font-size="8.5" fill="#78350f">${coupler.ratingA}A ACB (NO)</text>`);
    chunks.push(`<text x="${x}" y="${y + 40}" text-anchor="middle" font-family="${FONT_SANS}" font-size="7.5" fill="#92400e">CASTELL 2-OF-3 INTERLOCK</text>`);
    // Interlock dashed arc linking incomers logically
    if (sources.length === 2) {
      chunks.push(`<path d="M ${sources[0].x} ${sources[0].incomerBreakerY - 22} L ${sources[0].x} ${sources[0].incomerBreakerY - 34} L ${sources[1].x} ${sources[1].incomerBreakerY - 34} L ${sources[1].x} ${sources[1].incomerBreakerY - 22}" fill="none" stroke="#b45309" stroke-width="1" stroke-dasharray="4,4" />`);
    }
  }

  // Feeders
  for (const feederNode of feeders) {
    chunks.push(renderFeeder(feederNode, options));
  }

  // Footer: Legend + HK DSD Title Block
  if (options.showLegend || options.showTitleBlock) {
    chunks.push(renderLegendAndTitleBlock(layout, options));
  }

  chunks.push(`</svg>`);
  return chunks.join("\n");
}
