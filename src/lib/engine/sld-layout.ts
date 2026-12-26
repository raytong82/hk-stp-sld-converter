import type { IncomingSource } from "@/lib/schema/circuit";
import type {
  ConvertedFeeder,
  SldConversionResult,
} from "@/lib/engine/converter";

export interface SldRenderOptions {
  showTitleBlock: boolean;
  showLegend: boolean;
  showCableAndProtection: boolean;
}

export const DEFAULT_SLD_RENDER_OPTIONS: SldRenderOptions = {
  showTitleBlock: true,
  showLegend: true,
  showCableAndProtection: true,
};

export interface SourceLayoutNode {
  source: IncomingSource;
  x: number;
  topY: number;
  hvBreakerY: number;
  txY: number;
  meteringY: number;
  incomerBreakerY: number;
  busJoinY: number;
  busSection: "A" | "B" | "ESSENTIAL";
}

export interface FeederLayoutNode {
  converted: ConvertedFeeder;
  x: number;
  busY: number;
  breakerY: number;
  protectionY: number;
  starterY: number;
  hashY: number;
  loadY: number;
  labelY: number;
  columnHalfWidth: number;
}

export interface BusSegment {
  id: "A" | "B" | "ESSENTIAL";
  label: string;
  x1: number;
  x2: number;
  y: number;
  ratingA: number;
  faultKa: number;
}

export interface CouplerLayoutNode {
  tag: string;
  type: "BUS_COUPLER_ACB" | "ATS_4P_MOTORIZED";
  ratingA: number;
  interlockNote: string;
  x: number;
  y: number;
  leftJoinX?: number;
  rightJoinX?: number;
  sourceTopY?: number;
  busJoinY?: number;
}

export interface SldLayout {
  width: number;
  height: number;
  margin: number;
  busY: number;
  footerTopY: number;
  busSegments: BusSegment[];
  sources: SourceLayoutNode[];
  coupler: CouplerLayoutNode | null;
  feeders: FeederLayoutNode[];
  result: SldConversionResult;
}

const MIN_WIDTH = 1400;
const BASE_HEIGHT = 990;
const MARGIN = 24;
const FEEDER_SPACING = 168;
const COUPLER_GAP = 168;
const BUS_Y = 388;

export function wrapTextLines(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0) return [""];

  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function computeSldLayout(
  result: SldConversionResult,
  options: SldRenderOptions = DEFAULT_SLD_RENDER_OPTIONS,
): SldLayout {
  const { schematic, convertedFeeders } = result;
  const topology = schematic.bus.topology;
  const showFooter = options.showTitleBlock || options.showLegend;
  const height = showFooter ? BASE_HEIGHT : 800;
  const footerTopY = 782;

  const busSegments: BusSegment[] = [];
  const feederNodes: FeederLayoutNode[] = [];
  const sourceNodes: SourceLayoutNode[] = [];
  let coupler: CouplerLayoutNode | null = null;
  let width = MIN_WIDTH;

  if (topology === "split_bus_coupler") {
    const feedersA = convertedFeeders.filter(
      (f) => f.feeder.busSection !== "B",
    );
    const feedersB = convertedFeeders.filter(
      (f) => f.feeder.busSection === "B",
    );

    const minSectionWidth = 420;
    const widthA = Math.max(
      minSectionWidth,
      Math.max(1, feedersA.length) * FEEDER_SPACING + 40,
    );
    const widthB = Math.max(
      minSectionWidth,
      Math.max(1, feedersB.length) * FEEDER_SPACING + 40,
    );

    const requiredInnerWidth = widthA + COUPLER_GAP + widthB + 120;
    width = Math.max(MIN_WIDTH, requiredInnerWidth + MARGIN * 2);

    const totalBusSpan = widthA + COUPLER_GAP + widthB;
    const startX = (width - totalBusSpan) / 2;
    const busAX1 = startX;
    const busAX2 = startX + widthA;
    const couplerX = busAX2 + COUPLER_GAP / 2;
    const busBX1 = busAX2 + COUPLER_GAP;
    const busBX2 = busBX1 + widthB;

    busSegments.push({
      id: "A",
      label: "BUS SECTION A",
      x1: busAX1,
      x2: busAX2,
      y: BUS_Y,
      ratingA: schematic.bus.busbarRatingA,
      faultKa: schematic.metadata.faultLevelKa,
    });
    busSegments.push({
      id: "B",
      label: "BUS SECTION B",
      x1: busBX1,
      x2: busBX2,
      y: BUS_Y,
      ratingA: schematic.bus.busbarRatingA,
      faultKa: schematic.metadata.faultLevelKa,
    });

    if (schematic.bus.couplerOrAts) {
      coupler = {
        tag: schematic.bus.couplerOrAts.tag,
        type: schematic.bus.couplerOrAts.type,
        ratingA: schematic.bus.couplerOrAts.ratingA,
        interlockNote: schematic.bus.couplerOrAts.interlockNote,
        x: couplerX,
        y: BUS_Y,
        leftJoinX: busAX2,
        rightJoinX: busBX1,
      };
    }

    const placeSectionFeeders = (items: ConvertedFeeder[], x1: number, x2: number) => {
      if (items.length === 0) return;
      const span = x2 - x1 - 40;
      const step =
        items.length === 1
          ? 0
          : Math.max(FEEDER_SPACING, span / items.length);
      const actualWidth = (items.length - 1) * step;
      const firstX = (x1 + x2 - actualWidth) / 2;

      items.forEach((converted, idx) => {
        feederNodes.push({
          converted,
          x: firstX + idx * step,
          busY: BUS_Y,
          breakerY: 446,
          protectionY: 494,
          starterY: 546,
          hashY: 616,
          loadY: 668,
          labelY: 706,
          columnHalfWidth: 74,
        });
      });
    };

    placeSectionFeeders(feedersA, busAX1, busAX2);
    placeSectionFeeders(feedersB, busBX1, busBX2);

    const srcA = schematic.sources.find((s) => s.busSection !== "B") ?? schematic.sources[0];
    const srcB = schematic.sources.find((s) => s.busSection === "B") ?? schematic.sources[1];

    if (srcA) {
      sourceNodes.push({
        source: srcA,
        x: (busAX1 + busAX2) / 2,
        topY: 82,
        hvBreakerY: 132,
        txY: 196,
        meteringY: 266,
        incomerBreakerY: 318,
        busJoinY: BUS_Y,
        busSection: "A",
      });
    }
    if (srcB) {
      sourceNodes.push({
        source: srcB,
        x: (busBX1 + busBX2) / 2,
        topY: 82,
        hvBreakerY: 132,
        txY: 196,
        meteringY: 266,
        incomerBreakerY: 318,
        busJoinY: BUS_Y,
        busSection: "B",
      });
    }
  } else {
    // single_bus or ats_dual_source
    const count = Math.max(1, convertedFeeders.length);
    const neededBusSpan = count * FEEDER_SPACING + 80;
    width = Math.max(MIN_WIDTH, neededBusSpan + MARGIN * 2 + 80);

    const busMargin = Math.max(70, (width - neededBusSpan) / 2);
    const busX1 = busMargin;
    const busX2 = width - busMargin;
    const busId = topology === "ats_dual_source" ? "ESSENTIAL" : "A";
    const busLabel =
      topology === "ats_dual_source"
        ? "ESSENTIAL SERVICES BUSBAR"
        : "MAIN LV BUSBAR";

    busSegments.push({
      id: busId,
      label: busLabel,
      x1: busX1,
      x2: busX2,
      y: BUS_Y,
      ratingA: schematic.bus.busbarRatingA,
      faultKa: schematic.metadata.faultLevelKa,
    });

    const usableSpan = busX2 - busX1 - 80;
    const step =
      count === 1 ? 0 : Math.max(FEEDER_SPACING, usableSpan / count);
    const totalFeederWidth = (count - 1) * step;
    const firstX = (busX1 + busX2 - totalFeederWidth) / 2;

    convertedFeeders.forEach((converted, idx) => {
      feederNodes.push({
        converted,
        x: firstX + idx * step,
        busY: BUS_Y,
        breakerY: 446,
        protectionY: 494,
        starterY: 546,
        hashY: 616,
        loadY: 668,
        labelY: 706,
        columnHalfWidth: 74,
      });
    });

    const centerX = width / 2;
    if (topology === "ats_dual_source") {
      const sCount = schematic.sources.length;
      const offset = sCount === 2 ? 230 : 0;
      const atsY = 308;

      schematic.sources.forEach((src, i) => {
        const x = sCount === 2 ? (i === 0 ? centerX - offset : centerX + offset) : centerX;
        sourceNodes.push({
          source: src,
          x,
          topY: 74,
          hvBreakerY: 120,
          txY: 162,
          meteringY: 204,
          incomerBreakerY: 238,
          busJoinY: atsY,
          busSection: "ESSENTIAL",
        });
      });

      if (schematic.bus.couplerOrAts) {
        coupler = {
          tag: schematic.bus.couplerOrAts.tag,
          type: schematic.bus.couplerOrAts.type,
          ratingA: schematic.bus.couplerOrAts.ratingA,
          interlockNote: schematic.bus.couplerOrAts.interlockNote,
          x: centerX,
          y: atsY,
          sourceTopY: 274,
          busJoinY: BUS_Y,
        };
      }
    } else {
      const sCount = schematic.sources.length;
      const offset = sCount === 2 ? 220 : 0;
      schematic.sources.forEach((src, i) => {
        const x = sCount === 2 ? (i === 0 ? centerX - offset : centerX + offset) : centerX;
        sourceNodes.push({
          source: src,
          x,
          topY: 82,
          hvBreakerY: 132,
          txY: 196,
          meteringY: 266,
          incomerBreakerY: 318,
          busJoinY: BUS_Y,
          busSection: src.busSection,
        });
      });
    }
  }

  return {
    width,
    height,
    margin: MARGIN,
    busY: BUS_Y,
    footerTopY,
    busSegments,
    sources: sourceNodes,
    coupler,
    feeders: feederNodes,
    result,
  };
}
